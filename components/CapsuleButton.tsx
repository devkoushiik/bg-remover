"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";

type CapsuleSize = "sm" | "md" | "lg";

interface CapsuleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  size?: CapsuleSize;
  loading?: boolean;
  icon?: ReactNode;
}

const SIZE_STYLES: Record<
  CapsuleSize,
  { outer: string; inner: string; pocket: string; arrow: string }
> = {
  sm: {
    outer: "p-[3px]",
    inner: "px-4 py-1 text-[15px]",
    pocket: "px-2",
    arrow: "h-4 w-4",
  },
  md: {
    outer: "p-[4px]",
    inner: "px-5 py-1.5 text-[17px]",
    pocket: "px-2.5",
    arrow: "h-4 w-4",
  },
  lg: {
    outer: "p-[5px]",
    inner: "px-8 py-2.5 text-[24px] leading-none",
    pocket: "px-3.5",
    arrow: "h-5 w-5",
  },
};

/**
 * Double-pill capsule CTA button matching the dark outlined outer frame,
 * solid neon-mint inner pill with italic serif label, and right-pocket arrow.
 */
export function CapsuleButton({
  children,
  size = "lg",
  loading = false,
  icon,
  className = "",
  type = "button",
  ...props
}: CapsuleButtonProps) {
  const styles = SIZE_STYLES[size];

  return (
    <button
      type={type}
      className={`group inline-flex items-center rounded-full border-[1.5px] border-[#05F283] bg-[#141618] transition-all duration-200 hover:shadow-[0_10px_28px_rgba(5,242,131,0.28)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${styles.outer} ${className}`}
      {...props}
    >
      <span
        className={`inline-flex items-center justify-center rounded-full bg-[#05F283] font-serif-italic italic tracking-[-0.01em] text-[#141618] transition-colors group-hover:bg-[#19ff94] ${styles.inner}`}
      >
        {children}
      </span>
      <span
        className={`inline-flex items-center justify-center text-[#05F283] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${styles.pocket}`}
      >
        {loading ? (
          <Loader2 className={`animate-spin ${styles.arrow}`} />
        ) : (
          icon ?? <ArrowUpRight className={styles.arrow} strokeWidth={2.25} />
        )}
      </span>
    </button>
  );
}
