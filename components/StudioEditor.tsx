"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Download,
  Loader2,
  MoveHorizontal,
  Plus,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { computeExportDimensions, exportCutoutBlob } from "@/lib/bg-remover";
import {
  EXPORT_TIERS,
  type EditorItem,
  type ExportFormat,
  type ExportResolution,
} from "@/lib/types";
import { CapsuleButton } from "./CapsuleButton";

interface StudioEditorProps {
  items: EditorItem[];
  activeId: string;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onTriggerUpload: () => void;
  onRerunAI: (id: string) => void;
}

export function StudioEditor({
  items,
  activeId,
  onSelectItem,
  onRemoveItem,
  onTriggerUpload,
  onRerunAI,
}: StudioEditorProps) {
  const activeItem = items.find((i) => i.id === activeId) ?? items[0];

  const [compareMode, setCompareMode] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("image/png");
  const [exportResolution, setExportResolution] = useState<ExportResolution>("hd");
  const [exportQuality, setExportQuality] = useState(96);
  const [isExporting, setIsExporting] = useState<ExportResolution | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClick);
    return () => window.removeEventListener("mousedown", handleClick);
  }, [exportOpen]);

  const triggerDownload = async (
    targetItem: EditorItem,
    format: ExportFormat = exportFormat,
    resolution: ExportResolution = exportResolution,
    qualityOverride?: number,
  ) => {
    if (!targetItem.cutoutUrl) return;
    setIsExporting(resolution);
    try {
      const quality =
        format === "image/png" ? 1 : (qualityOverride ?? exportQuality / 100);
      const blob = await exportCutoutBlob(
        targetItem.cutoutUrl,
        format,
        quality,
        resolution,
      );
      const ext =
        format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp";
      const baseName = targetItem.name.replace(/\.[^.]+$/, "");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}-removebg-${resolution}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadAll = async () => {
    const readyItems = items.filter((i) => i.status === "ready" && i.cutoutUrl);
    for (const item of readyItems) {
      await triggerDownload(item, exportFormat, exportResolution);
    }
    setExportOpen(false);
  };

  const handleCopyClipboard = async () => {
    if (!activeItem?.cutoutUrl) return;
    try {
      const blob = await exportCutoutBlob(
        activeItem.cutoutUrl,
        "image/png",
        1,
        "hd",
      );
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      // Clipboard API may be blocked if permission denied
    }
    setExportOpen(false);
  };

  if (!activeItem) return null;

  const readyCount = items.filter((i) => i.status === "ready").length;

  return (
      <section className="min-h-[calc(100vh-56px)] bg-[#f8fafc] px-3 pb-10 pt-4 sm:min-h-[calc(100vh-64px)] sm:px-6 sm:pb-12 sm:pt-6 lg:px-8">
        <div className="mx-auto flex max-w-[960px] flex-col items-center">
          {/* Minimal Floating Toolbar */}
            <div className="relative z-30 flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-200/80 bg-white px-2 py-1.5 shadow-[0_8px_32px_rgba(15,23,42,0.08)] sm:gap-1.5 sm:rounded-full sm:px-2.5">
              <button
                type="button"
                title="Compare Before / After"
                disabled={activeItem.status !== "ready"}
                onClick={() => setCompareMode((prev) => !prev)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 sm:px-3.5 sm:text-[13px] ${
                  compareMode
                    ? "bg-[#0F70E6]/10 text-[#0F70E6]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#454545]"
                }`}
              >
            <Columns2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Compare</span>
          </button>

          <div className="hidden h-5 w-px bg-slate-200 min-[390px]:block" />

          {/* Download Split Button */}
          <div ref={exportMenuRef} className="relative flex items-center gap-1">
            <CapsuleButton
              size="sm"
              loading={isExporting !== null}
              disabled={activeItem.status !== "ready" || isExporting !== null}
              onClick={() => triggerDownload(activeItem, exportFormat, exportResolution)}
            >
              Download {EXPORT_TIERS.find((t) => t.id === exportResolution)?.label ?? "HD"}
            </CapsuleButton>
            <button
              type="button"
              aria-label="Export options"
              disabled={activeItem.status !== "ready"}
              onClick={() => setExportOpen((o) => !o)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#454545] transition-colors hover:border-[#05F283] hover:bg-[#141618] hover:text-[#05F283] disabled:opacity-50"
            >
              <ChevronDown className="h-4 w-4" />
            </button>

            {exportOpen && (
              <div className="fixed left-1/2 top-32 z-40 w-[min(18rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 sm:translate-x-0">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Export Format
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "image/png", label: "PNG" },
                      { id: "image/jpeg", label: "JPG" },
                      { id: "image/webp", label: "WebP" },
                    ] as const
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setExportFormat(fmt.id)}
                      className={`rounded-xl py-1.5 text-xs font-semibold transition-all ${
                exportFormat === fmt.id
                  ? "bg-[#0F70E6] text-white"
                  : "bg-slate-100 text-[#454545] hover:bg-slate-200"
              }`}
                    >
              {fmt.label}
            </button>
                  ))}
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">
            Resolution
          </p>
          <div className="mt-2 space-y-1.5">
            {EXPORT_TIERS.map((tier) => {
              const dims = computeExportDimensions(
                activeItem.width,
                activeItem.height,
                tier.id,
              );
              const isSelected = exportResolution === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    setExportResolution(tier.id);
                    setExportQuality(Math.round(tier.defaultQuality * 100));
                    setExportOpen(false);
                    triggerDownload(
                      activeItem,
                      exportFormat,
                      tier.id,
                      tier.defaultQuality,
                    );
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${isSelected
                      ? "border-[#0F70E6]/40 bg-[#0F70E6]/[0.06]"
                      : "border-slate-100 bg-slate-50/70 hover:bg-slate-100"
                    }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#454545]">
                        {tier.label}
                      </span>
                      {tier.id === "hd" && (
                        <span className="rounded-md bg-[#0F70E6] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          1920px
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {dims.width} × {dims.height} px
                    </p>
                  </div>
                  <Download className="h-3.5 w-3.5 shrink-0 text-[#0F70E6]" />
                </button>
              );
            })}
          </div>

          {exportFormat !== "image/png" && (
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-500">
                <span>Compression Quality</span>
                <span>{exportQuality}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={exportQuality}
                onChange={(e) => setExportQuality(Number(e.target.value))}
                className="w-full accent-[#0F70E6]"
              />
            </div>
          )}

          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={handleCopyClipboard}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#454545] hover:bg-slate-100"
            >
              <span>Copy HD PNG to Clipboard</span>
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            </button>

            {readyCount > 1 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="flex w-full items-center justify-between rounded-xl bg-[#0F70E6]/10 px-3 py-2 text-xs font-semibold text-[#0F70E6] hover:bg-[#0F70E6]/15"
              >
                <span>
                  Download All ({readyCount}) · {exportResolution.toUpperCase()}
                </span>
                <Download className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
            )}
      </div>
    </div>

        {
    copiedToast && (
      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
        <Check className="h-3.5 w-3.5" />
        Copied HD PNG to clipboard
      </div>
    )
  }

  {/* Main Cutout Stage */ }
    <div className="relative mt-4 flex min-h-[280px] w-full max-w-[740px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-[0_16px_54px_rgba(15,23,42,0.08)] sm:mt-6 sm:min-h-[420px] sm:rounded-3xl sm:p-3 lg:min-h-[460px]">
      <div
        className="relative inline-flex max-h-[56vh] max-w-full items-center justify-center overflow-hidden rounded-xl checkerboard transition-transform duration-150 sm:max-h-[540px] sm:rounded-2xl"
        style={{ transform: `scale(${zoom})` }}
      >
        {activeItem.status !== "ready" && (
          <div className="relative flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeItem.originalUrl}
              alt={activeItem.name}
              className="max-h-[54vh] w-auto object-contain opacity-45 blur-[2px] sm:max-h-[520px]"
            />
              <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-6">
                {activeItem.status === "error" ? (
                    <div className="w-full max-w-[260px] rounded-2xl border border-red-100 bg-white/95 p-4 text-center shadow-lg sm:max-w-xs sm:p-5">
                      <AlertCircle className="mx-auto h-7 w-7 text-red-500 sm:h-8 sm:w-8" />
                      <p className="mt-2 text-sm font-bold text-[#454545]">
                        Could not remove background
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {activeItem.errorMessage ?? "Unexpected processing error."}
                      </p>
                      <button
                        type="button"
                        onClick={() => onRerunAI(activeItem.id)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0F70E6] px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                    ) : (
                      <div className="w-full max-w-[240px] rounded-2xl border border-slate-100 bg-white/95 p-4 text-center shadow-xl backdrop-blur-md sm:w-64 sm:p-5">
                        <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0F70E6] sm:h-8 sm:w-8" />
                        <p className="mt-3 text-sm font-bold text-[#454545]">
                          {activeItem.progressLabel || "Removing background..."}
                        </p>
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#0F70E6] transition-all duration-300"
                            style={{ width: `${Math.max(8, activeItem.progress)}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] font-medium text-slate-400">
                          {activeItem.progress}%
                        </p>
                      </div>
                  )}
                    </div>
                  </div>
                )}

                {activeItem.status === "ready" && activeItem.cutoutUrl && (
                  <div className="relative flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeItem.cutoutUrl}
                      alt={`${activeItem.name} cutout`}
                      className="block max-h-[54vh] max-w-full object-contain sm:max-h-[520px]"
                    />

                    {compareMode && (
                      <>
                        <div
                          className="pointer-events-none absolute inset-0 overflow-hidden"
                          style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={activeItem.originalUrl}
                            alt="Original before removal"
                            className="h-full w-full object-contain"
                          />
                          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            Original
                          </span>
                        </div>

                        <div
                          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)]"
                          style={{ left: `${compareSplit}%` }}
                        >
                          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#454545] shadow-md">
                            <MoveHorizontal className="h-4 w-4" />
                          </div>
                        </div>

                        <input
                          type="range"
                          min={2}
                          max={98}
                          value={compareSplit}
                          onChange={(e) => setCompareSplit(Number(e.target.value))}
                          aria-label="Compare before and after"
                          className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
                        />
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Zoom Controls */}
                <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-0.5 rounded-full border border-slate-200 bg-white/95 px-1.5 py-1 text-xs font-semibold text-[#454545] shadow-sm backdrop-blur-sm sm:bottom-4 sm:left-4 sm:gap-1 sm:px-2">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                    className="rounded-full p-1 hover:bg-slate-100"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="min-w-[38px] text-center hover:text-[#0F70E6] sm:min-w-[42px]"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                    className="rounded-full p-1 hover:bg-slate-100"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Quick Resolution Download Pills */}
              {activeItem.status === "ready" && (
                  <div className="mt-4 grid w-full max-w-[740px] grid-cols-2 gap-2 sm:mt-5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center">
                    {EXPORT_TIERS.map((tier) => {
                      const dims = computeExportDimensions(
                        activeItem.width,
                        activeItem.height,
                        tier.id,
                      );
                      const busy = isExporting === tier.id;
                      const isHd = tier.id === "hd";
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          disabled={isExporting !== null}
                          onClick={() => {
                            setExportResolution(tier.id);
                            setExportQuality(Math.round(tier.defaultQuality * 100));
                            triggerDownload(
                              activeItem,
                              exportFormat,
                              tier.id,
                              tier.defaultQuality,
                            );
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all disabled:opacity-50 sm:gap-2 sm:px-4 ${
                            isHd
                              ? "border-[1.5px] border-[#05F283] bg-[#141618] text-[#05F283] shadow-sm hover:bg-[#1e2124]"
                              : "border border-slate-200 bg-white text-[#454545] shadow-2xs hover:border-[#05F283] hover:text-[#141618]"
                          }`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{tier.label}</span>
                  <span
                      className = {`truncate text-[10px] font-medium sm:text-[11px] ${isHd ? "text-[#05F283]/80" : "text-slate-400"
                        }`}
                  >
                    {dims.width}×{dims.height}
                  </span>
                </button>
              );
            })}
            </div>
        )}

            {/* Bottom Filmstrip Queue */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5 sm:gap-3">
                <button
                  type="button"
                  title="Add more images"
                  onClick={onTriggerUpload}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#454545] shadow-xs transition-all hover:border-[#0F70E6] hover:text-[#0F70E6] sm:h-14 sm:w-14"
                >
                  <Plus className="h-5 w-5" />
                </button>

                {items.map((item) => {
                  const isSelected = item.id === activeItem.id;
                  return (
                    <div key={item.id} className="group relative">
                      <button
                        type="button"
                        onClick={() => onSelectItem(item.id)}
                        className={`relative h-12 w-12 overflow-hidden rounded-2xl border-2 bg-white checkerboard-sm transition-all sm:h-14 sm:w-14 ${
                          isSelected
                            ? "border-[#0F70E6] ring-2 ring-[#0F70E6]/25"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.cutoutUrl ?? item.originalUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                  {item.status !== "ready" && item.status !== "error" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-white/75">
                      <Loader2 className="h-4 w-4 animate-spin text-[#0F70E6]" />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemoveItem(item.id)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow-sm sm:hidden sm:group-hover:flex"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
