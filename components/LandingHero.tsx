"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import { ArrowRight, Link2, X } from "lucide-react";
import { SAMPLE_IMAGES, type SampleImage } from "@/lib/samples";
import { CapsuleButton } from "./CapsuleButton";

interface LandingHeroProps {
  onTriggerUpload: () => void;
  onFilesSelected: (files: File[]) => void;
  onSampleSelected: (sample: SampleImage) => void;
  onUrlSubmitted: (url: string) => Promise<void>;
  urlError: string | null;
  isFetchingUrl: boolean;
}

export function LandingHero({
  onTriggerUpload,
  onFilesSelected,
  onSampleSelected,
  onUrlSubmitted,
  urlError,
  isFetchingUrl,
}: LandingHeroProps) {
  const [isCardDragging, setIsCardDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlValue, setUrlValue] = useState("");

  const handleCardDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCardDragging(true);
  };

  const handleCardDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCardDragging(false);
  };

  const handleCardDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsCardDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (files.length > 0) {
      onFilesSelected(files);
    }
  };

  const handleUrlFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = urlValue.trim();
    if (!trimmed) return;
    await onUrlSubmitted(trimmed);
  };

  return (
    <section className="flex min-h-[calc(100vh-64px)] items-center bg-white py-12">
      <div className="mx-auto grid w-full max-w-[1080px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Column: Clean Title */}
        <div className="lg:col-span-6">
          <h1 className="font-display text-[44px] font-bold leading-[1.08] tracking-tight text-[#454545] sm:text-[58px]">
            Remove Image Background
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 text-lg font-semibold text-[#454545] sm:text-[21px]">
            <span>100% Automatically and</span>
            <span className="inline-flex items-center rounded-full bg-[#0F70E6] px-4 py-0.5 text-base font-bold text-white sm:text-lg">
              Free
            </span>
          </div>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-500">
            Processed privately in your browser. Download transparent cutouts in Low,
            Medium, 1920px HD, or Original size.
          </p>
        </div>

        {/* Right Column: Upload Card + Samples */}
        <div className="lg:col-span-6">
          <div
            onDragOver={handleCardDragOver}
            onDragLeave={handleCardDragLeave}
            onDrop={handleCardDrop}
            className={`relative rounded-[28px] bg-white px-6 py-12 text-center transition-all sm:px-12 sm:py-16 ${
              isCardDragging
                ? "border-2 border-dashed border-[#0F70E6] bg-[#0F70E6]/[0.03] shadow-[0_18px_60px_rgba(15,112,230,0.16)] scale-[1.01]"
                : "border border-slate-100 shadow-[0_16px_64px_rgba(15,23,42,0.08)]"
            }`}
          >
            <CapsuleButton size="lg" onClick={onTriggerUpload}>
              Upload Image
            </CapsuleButton>

            <p className="mt-5 text-[17px] font-semibold text-[#454545]">
              or drop a file,
            </p>
            <p className="mt-1 text-sm text-slate-500">
              paste image or{" "}
              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="font-semibold text-[#454545] underline decoration-slate-400 underline-offset-2 transition-colors hover:text-[#0F70E6] hover:decoration-[#0F70E6]"
              >
                URL
              </button>
            </p>

            {showUrlInput && (
              <form
                onSubmit={handleUrlFormSubmit}
                className="mx-auto mt-5 max-w-md rounded-2xl border border-slate-200 bg-slate-50/80 p-2"
              >
                <div className="flex items-center gap-2">
                  <Link2 className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="url"
                    value={urlValue}
                    onChange={(e) => setUrlValue(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className="w-full bg-transparent text-sm text-[#454545] placeholder:text-slate-400 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={isFetchingUrl || !urlValue.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#0F70E6] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0c5ec4] disabled:opacity-50"
                  >
                    {isFetchingUrl ? "Loading..." : "Go"}
                    {!isFetchingUrl && <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label="Close URL input"
                    onClick={() => setShowUrlInput(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {urlError && (
                  <p className="mt-2 px-2 text-left text-xs font-medium text-red-600">
                    {urlError}
                  </p>
                )}
              </form>
            )}
          </div>

          {/* Sample Thumbnails Row */}
          <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="text-sm font-semibold leading-snug text-[#454545]">
              <p>No image?</p>
              <p>Try one of these:</p>
            </div>
            <div className="flex items-center gap-2.5">
              {SAMPLE_IMAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  title={`Try ${sample.label}`}
                  onClick={() => onSampleSelected(sample)}
                  className="group relative h-14 w-14 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#0F70E6] focus:outline-none focus:ring-2 focus:ring-[#0F70E6]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sample.src}
                    alt={sample.label}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
