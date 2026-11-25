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
      <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onNavigateHome}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-white shadow-xs transition-transform group-hover:scale-105">
            <Layers className="h-5 w-5" />
          </span>
          <span className="font-display text-[22px] font-bold tracking-tight">
            <span className="text-[#454545]">remove</span>
            <span className="text-[#9ca3af]">bg</span>
          </span>
        </button>

        <div className="flex items-center gap-3">
          {itemCount > 0 && mode === "landing" && (
            <button
              type="button"
              onClick={onNavigateStudio}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-[#454545] transition-colors hover:border-[#0F70E6]/30 hover:bg-[#0F70E6]/5 hover:text-[#0F70E6]"
            >
              <Sparkles className="h-4 w-4 text-[#0F70E6]" />
              Studio ({itemCount})
            </button>
          )}
          {mode === "studio" && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full px-4 py-2 text-sm font-medium text-[#575757] transition-colors hover:bg-slate-100"
            >
              New Upload
            </button>
          )}
          <CapsuleButton size="sm" onClick={onTriggerUpload}>
            Upload Image
          </CapsuleButton>
        </div>
      </div>
    </header>
  );
}
