"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  loadHtmlImage,
  preloadBackgroundModel,
  runBackgroundRemoval,
} from "@/lib/bg-remover";
import type { SampleImage } from "@/lib/samples";
import type { EditorItem } from "@/lib/types";
import { GlobalDropOverlay } from "./GlobalDropOverlay";
import { LandingHero } from "./LandingHero";
import { Navbar } from "./Navbar";
import { StudioEditor } from "./StudioEditor";

export function BgRemoverApp() {
  const [mode, setMode] = useState<"landing" | "studio">("landing");
  const [items, setItems] = useState<EditorItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  // Warm up server-side BiRefNet Lite background removal model immediately on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      preloadBackgroundModel();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const processItem = useCallback(async (id: string, sourceBlobOrUrl: Blob | string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "processing",
              progress: 8,
              progressLabel: "Loading AI model...",
              errorMessage: null,
            }
          : item,
      ),
    );

    try {
      const resultBlob = await runBackgroundRemoval(sourceBlobOrUrl, (percent, label) => {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, progress: percent, progressLabel: label }
              : item,
          ),
        );
      });

      const cutoutUrl = URL.createObjectURL(resultBlob);
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.cutoutUrl) {
            URL.revokeObjectURL(item.cutoutUrl);
          }
          return {
            ...item,
            status: "ready",
            progress: 100,
            progressLabel: "Done",
            cutoutUrl,
          };
        }),
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to segment image.";
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: "error", errorMessage: message }
            : item,
        ),
      );
    }
  }, []);

  const enqueueFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((f) => f.type.startsWith("image/"));
      if (imageFiles.length === 0) return;

      const created: { item: EditorItem; file: File }[] = [];

      for (const file of imageFiles) {
        const id = crypto.randomUUID();
        const originalUrl = URL.createObjectURL(file);
        let width = 1024;
        let height = 1024;
        try {
          const img = await loadHtmlImage(originalUrl);
          width = img.naturalWidth || 1024;
          height = img.naturalHeight || 1024;
        } catch {
          // Fallback dimensions if metadata read fails
        }

        created.push({
          file,
          item: {
            id,
            name: file.name || "image.png",
            width,
            height,
            originalUrl,
            cutoutUrl: null,
            status: "queued",
            progress: 0,
            progressLabel: "Queued...",
            errorMessage: null,
          },
        });
      }

      setItems((prev) => [...prev, ...created.map((c) => c.item)]);
      setActiveId(created[0].item.id);
      setMode("studio");

      for (const entry of created) {
        await processItem(entry.item.id, entry.file);
      }
    },
    [processItem],
  );

  const handleSampleSelected = useCallback(
    async (sample: SampleImage) => {
      const id = crypto.randomUUID();
      let width = 1000;
      let height = 800;
      try {
        const img = await loadHtmlImage(sample.src);
        width = img.naturalWidth || 1000;
        height = img.naturalHeight || 800;
      } catch {
        // Fallback dimensions
      }

      const newItem: EditorItem = {
        id,
        name: `${sample.id}.jpg`,
        width,
        height,
        originalUrl: sample.src,
        cutoutUrl: null,
        status: "queued",
        progress: 0,
        progressLabel: "Queued...",
        errorMessage: null,
      };

      setItems((prev) => [...prev, newItem]);
      setActiveId(id);
      setMode("studio");

      const res = await fetch(sample.src);
      const blob = await res.blob();
      await processItem(id, blob);
    },
    [processItem],
  );

  const handleUrlSubmitted = useCallback(
    async (rawUrl: string) => {
      setUrlError(null);
      setIsFetchingUrl(true);
      try {
        const proxyRes = await fetch(
          `/api/fetch-image?url=${encodeURIComponent(rawUrl)}`,
        );
        if (!proxyRes.ok) {
          const payload = (await proxyRes.json().catch(() => null)) as {
            error?: string;
          } | null;
          setUrlError(payload?.error ?? "Unable to load image from URL.");
          return;
        }
        const blob = await proxyRes.blob();
        const ext = blob.type.split("/")[1]?.split(";")[0] || "png";
        const file = new File([blob], `url-image.${ext}`, { type: blob.type });
        await enqueueFiles([file]);
      } catch {
        setUrlError("Network error while fetching the image URL.");
      } finally {
        setIsFetchingUrl(false);
      }
    },
    [enqueueFiles],
  );

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsGlobalDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsGlobalDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsGlobalDragging(false);
      const dropped = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (dropped.length > 0) {
        enqueueFiles(dropped);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const clipboardItems = Array.from(e.clipboardData?.items ?? []);
      const imageFiles = clipboardItems
        .filter((item) => item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((f): f is File => f !== null);
      if (imageFiles.length > 0) {
        e.preventDefault();
        enqueueFiles(imageFiles);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);

    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
    };
  }, [enqueueFiles]);

  const handleRerunAI = useCallback(
    async (id: string) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      const res = await fetch(target.originalUrl);
      const blob = await res.blob();
      await processItem(id, blob);
    },
    [items, processItem],
  );

  const handleRemoveItem = useCallback(
    (id: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        if (next.length === 0) {
          setActiveId("");
          setMode("landing");
        } else if (id === activeId) {
          setActiveId(next[0].id);
        }
        return next;
      });
    },
    [activeId],
  );

  return (
    <div className="min-h-screen bg-white">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) {
            enqueueFiles(files);
          }
          e.target.value = "";
        }}
      />

      <GlobalDropOverlay visible={isGlobalDragging} />

      <Navbar
        mode={mode}
        itemCount={items.length}
        onNavigateHome={() => setMode("landing")}
        onNavigateStudio={() => items.length > 0 && setMode("studio")}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      {mode === "studio" && items.length > 0 ? (
        <main>
          <StudioEditor
            items={items}
            activeId={activeId}
            onSelectItem={setActiveId}
            onRemoveItem={handleRemoveItem}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onRerunAI={handleRerunAI}
          />
        </main>
      ) : (
        <main>
          <LandingHero
            onTriggerUpload={() => fileInputRef.current?.click()}
            onFilesSelected={enqueueFiles}
            onSampleSelected={handleSampleSelected}
            onUrlSubmitted={handleUrlSubmitted}
            urlError={urlError}
            isFetchingUrl={isFetchingUrl}
          />
        </main>
      )}
    </div>
  );
}
