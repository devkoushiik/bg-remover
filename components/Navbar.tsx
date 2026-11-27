"use client";

import { Layers, Sparkles } from "lucide-react";
import { CapsuleButton } from "./CapsuleButton";

interface NavbarProps {
  mode: "landing" | "studio";
  itemCount: number;
  onNavigateHome: () => void;
  onNavigateStudio: () => void;
  onTriggerUpload: () => void;
}

export function Navbar({
  mode,
  itemCount,
  onNavigateHome,
  onNavigateStudio,
  onTriggerUpload,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1160px] items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="group flex shrink-0 items-center gap-2 text-left focus:outline-none sm:gap-2.5"
          >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800 text-white shadow-xs transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
                <Layers className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
                <span className="font-display text-[18px] font-bold tracking-tight sm:text-[22px]">
                  <span className="text-[#454545]">remove</span>
                  <span className="text-[#9ca3af]">bg</span>
                </span>
              </button>

                <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
                  {itemCount > 0 && mode === "landing" && (
                    <button
                      type="button"
                      onClick={onNavigateStudio}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#454545] transition-colors hover:border-[#0F70E6]/30 hover:bg-[#0F70E6]/5 hover:text-[#0F70E6] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#0F70E6] sm:h-4 sm:w-4" />
                      <span>Studio ({itemCount})</span>
                    </button>
                  )}
                  {mode === "studio" && (
                    <button
                      type="button"
                      onClick={onNavigateHome}
                      className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium text-[#575757] transition-colors hover:bg-slate-100 sm:px-4 sm:py-2 sm:text-sm"
                    >
                      <span className="min-[390px]:hidden">New</span>
                      <span className="hidden min-[390px]:inline">New Upload</span>
                    </button>
                  )}
                  <CapsuleButton size="sm" onClick={onTriggerUpload}>
                    <span className="sm:hidden">Upload</span>
                    <span className="hidden sm:inline">Upload Image</span>
                  </CapsuleButton>
                </div>
              </div>
            </header>
            );
}
