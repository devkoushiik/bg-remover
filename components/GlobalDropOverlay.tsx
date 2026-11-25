"use client";

import { UploadCloud } from "lucide-react";

interface GlobalDropOverlayProps {
  visible: boolean;
}

export function GlobalDropOverlay({ visible }: GlobalDropOverlayProps) {
  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0F70E6]/92 p-6 backdrop-blur-sm transition-opacity">
      <div className="flex h-full max-h-[460px] w-full max-w-[780px] flex-col items-center justify-center rounded-3xl border-4 border-dashed border-white/80 px-6 text-center text-white">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-white/15">
          <UploadCloud className="h-10 w-10 text-white" />
        </div>
        <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Drop image anywhere
        </h2>
        <p className="mt-3 text-lg text-white/85">
          Drop single or multiple photos to remove backgrounds automatically
        </p>
      </div>
    </div>
  );
}
