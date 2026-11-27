import type { ExportFormat, ExportResolution } from "./types";

type ProgressListener = (percent: number, label: string) => void;

let warmupStarted = false;

/**
 * Downscales oversized images (>2048px) before AI matting so upload, decoding,
 * and PNG encoding stay fast while still exceeding 1920px HD output.
 */
async function prepareUploadBlob(source: Blob | string): Promise<Blob> {
  let rawBlob: Blob;
  if (typeof source === "string") {
    const res = await fetch(source);
    if (!res.ok) {
      throw new Error("Failed to read source image.");
    }
    rawBlob = await res.blob();
  } else {
    rawBlob = source;
  }

  if (typeof window === "undefined") return rawBlob;

  const rawUrl = URL.createObjectURL(rawBlob);
  try {
    const img = await loadHtmlImage(rawUrl);
    const maxEdge = Math.max(img.naturalWidth, img.naturalHeight);
    if (maxEdge <= 2048 || maxEdge === 0) {
      return rawBlob;
    }

    const scale = 2048 / maxEdge;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawBlob;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const resizedBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    return resizedBlob ?? rawBlob;
  } catch {
    return rawBlob;
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

/**
 * Quietly warms the server-side BiRefNet Lite model on mount
 * so the first user upload runs without cold-start delay.
 */
export function preloadBackgroundModel(): Promise<void> {
  if (typeof window === "undefined" || warmupStarted) return Promise.resolve();
  warmupStarted = true;
  return fetch("/api/remove-bg")
    .then(() => undefined)
    .catch(() => undefined);
}

/**
 * Removes background using our free Next.js BiRefNet Lite API (/api/remove-bg).
 */
export async function runBackgroundRemoval(
  source: Blob | string,
  onProgress?: ProgressListener,
): Promise<Blob> {
  onProgress?.(10, "Preparing image...");
  const uploadBlob = await prepareUploadBlob(source);

  onProgress?.(28, "Removing background...");

  let progressTick = 28;
  const intervalId =
    typeof window !== "undefined" && onProgress
      ? window.setInterval(() => {
          progressTick = Math.min(88, progressTick + 6);
          onProgress(
            progressTick,
            progressTick < 48 ? "Loading AI model..." : "Removing background...",
          );
        }, 600)
      : null;

  try {
    const formData = new FormData();
    formData.append("image", uploadBlob, "input.png");

    const response = await fetch("/api/remove-bg", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(payload?.error ?? `Server error (${response.status}).`);
    }

    onProgress?.(94, "Finalizing transparent cutout...");
    return await response.blob();
  } finally {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
    }
  }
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
