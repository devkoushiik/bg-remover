"use client";

import { UploadCloud } from "lucide-react";

interface GlobalDropOverlayProps {
  visible: boolean;
}

export function GlobalDropOverlay({ visible }: GlobalDropOverlayProps) {
  if (!visible) return null;

  return (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0F70E6]/92 p-4 backdrop-blur-sm transition-opacity sm:p-6">
            <div className="flex h-full max-h-[420px] w-full max-w-[780px] flex-col items-center justify-center rounded-3xl border-4 border-dashed border-white/80 px-4 text-center text-white sm:max-h-[460px] sm:px-6">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 sm:mb-5 sm:h-20 sm:w-20">
                <UploadCloud className="h-8 w-8 text-white sm:h-10 sm:w-10" />
              </div>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-5xl">
                  Drop image anywhere
                </h2>
                  <p className="mt-2.5 text-sm text-white/85 sm:mt-3 sm:text-lg">
                    Drop single or multiple photos to remove backgrounds automatically
                  </p>
                </div>
            </div>
            );
}
