import type { ExportFormat, ExportResolution } from "./types";

let preloadPromise: Promise<void> | null = null;
let onnxConfigured = false;

/**
 * Shared config used by both preload() and removeBackground() so @imgly/background-removal's
 * internal memoized session cache hits 100% (JSON.stringify ignores the progress callback).
 */
const BASE_REMOVAL_CONFIG = {
  model: "isnet_quint8" as const,
  device: "gpu" as const,
  output: {
    format: "image/png" as const,
    quality: 1,
  },
};

function formatProgressLabel(key: string): string {
  if (key.startsWith("fetch:")) {
    return "Loading AI model...";
  }
  if (key.includes("inference") || key.startsWith("compute:")) {
    return "Removing background...";
  }
  return "Refining edges...";
}

/**
 * Downscales oversized images (>2048px) before AI matting so decoding, mask resizing,
 * and PNG encoding stay fast while still exceeding 1920px HD output.
 */
async function prepareInputSource(source: Blob | string): Promise<Blob | string> {
  if (typeof window === "undefined") return source;
  try {
    const objectUrl =
      typeof source === "string" ? source : URL.createObjectURL(source);
    try {
      const img = await loadHtmlImage(objectUrl);
      const maxEdge = Math.max(img.naturalWidth, img.naturalHeight);
      if (maxEdge <= 2048 || maxEdge === 0) {
        return source;
      }
      const scale = 2048 / maxEdge;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return source;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const resizedBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.94),
      );
      return resizedBlob ?? source;
    } finally {
      if (typeof source !== "string") {
        URL.revokeObjectURL(objectUrl);
      }
    }
  } catch {
    return source;
  }
}

async function configureOnnxRuntime(): Promise<void> {
  if (onnxConfigured) return;
  onnxConfigured = true;
  try {
    const [webgpuMod, wasmMod] = await Promise.all([
      import("onnxruntime-web/webgpu").catch(() => null),
      import("onnxruntime-web").catch(() => null),
    ]);
    for (const mod of [webgpuMod?.default, wasmMod?.default]) {
      if (!mod) continue;
      mod.env.logLevel = "error";
      const originalCreate = mod.InferenceSession.create;
      mod.InferenceSession.create = function (
        this: unknown,
        model: unknown,
        options?: Record<string, unknown>,
        ...rest: unknown[]
      ) {
        const mergedOptions =
          options && typeof options === "object"
            ? { logSeverityLevel: 3, ...options }
            : { logSeverityLevel: 3 };
        return (originalCreate as (...args: unknown[]) => Promise<unknown>).call(
          this,
          model,
          mergedOptions,
          ...rest,
        );
      } as typeof mod.InferenceSession.create;
    }
  } catch {
    // Ignore if runtime configuration fails
  }
}

/**
 * Quietly preloads the @imgly/background-removal WebGPU/WASM/ONNX session in the browser
 * so the first user upload runs immediately.
 */
export function preloadBackgroundModel(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!preloadPromise) {
    preloadPromise = configureOnnxRuntime()
      .then(() => import("@imgly/background-removal"))
      .then(({ preload }) => preload(BASE_REMOVAL_CONFIG))
      .catch(() => {
        preloadPromise = null;
      });
  }
  return preloadPromise;
}

/**
 * Runs real in-browser AI background removal (WebGPU when available, multi-threaded SIMD WASM fallback).
 */
export async function runBackgroundRemoval(
  source: Blob | string,
  onProgress?: (percent: number, label: string) => void,
): Promise<Blob> {
  const [, { removeBackground }, prepared] = await Promise.all([
    configureOnnxRuntime(),
    import("@imgly/background-removal"),
    prepareInputSource(source),
  ]);

  const blob = await removeBackground(prepared, {
    ...BASE_REMOVAL_CONFIG,
    progress: (key, current, total) => {
      if (!onProgress) return;
      const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
      const isFetch = key.startsWith("fetch:");
      const percent = isFetch ? Math.round(ratio * 55) : Math.round(55 + ratio * 45);
      onProgress(percent, formatProgressLabel(key));
    },
  });

  return blob;
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image."));
    img.src = src;
  });
}

/**
 * Computes target output dimensions for Low (640w), Medium (1280w), HD (1920w), and Original.
 */
export function computeExportDimensions(
  origWidth: number,
  origHeight: number,
  resolution: ExportResolution,
): { width: number; height: number } {
  const safeW = Math.max(1, origWidth);
  const safeH = Math.max(1, origHeight);

  const widthMap: Record<ExportResolution, number | null> = {
    low: 640,
    medium: 1280,
    hd: 1920,
    original: null,
  };

  const targetW = widthMap[resolution];
  if (!targetW) {
    return { width: safeW, height: safeH };
  }

  return {
    width: targetW,
    height: Math.max(1, Math.round(targetW * (safeH / safeW))),
  };
}

/**
 * Exports the transparent cutout at the requested resolution tier and format.
 */
export async function exportCutoutBlob(
  cutoutUrl: string,
  format: ExportFormat,
  quality = 0.96,
  resolution: ExportResolution = "hd",
): Promise<Blob> {
  const cutoutImg = await loadHtmlImage(cutoutUrl);
  const fullW = cutoutImg.naturalWidth || 1024;
  const fullH = cutoutImg.naturalHeight || 1024;
  const target = computeExportDimensions(fullW, fullH, resolution);

  const canvas = document.createElement("canvas");
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, target.width, target.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cutoutImg, 0, 0, target.width, target.height);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to export image."));
      },
      format,
      quality,
    );
  });
}
