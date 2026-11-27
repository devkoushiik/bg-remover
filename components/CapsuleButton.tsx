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
    outer: "p-[2.5px] sm:p-[3px]",
    inner: "px-3 py-1 text-[13px] sm:px-4 sm:text-[15px]",
    pocket: "px-1.5 sm:px-2",
    arrow: "h-3.5 w-3.5 sm:h-4 sm:w-4",
  },
  md: {
    outer: "p-[3px] sm:p-[4px]",
    inner: "px-4 py-1.5 text-[15px] sm:px-5 sm:text-[17px]",
    pocket: "px-2 sm:px-2.5",
    arrow: "h-4 w-4",
  },
  lg: {
    outer: "p-[4px] sm:p-[5px]",
    inner: "px-5 py-2 text-[19px] leading-none sm:px-8 sm:py-2.5 sm:text-[24px]",
    pocket: "px-2.5 sm:px-3.5",
    arrow: "h-4 w-4 sm:h-5 sm:w-5",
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
      className={`group inline-flex shrink-0 items-center rounded-full border-[1.5px] border-[#05F283] bg-[#141618] transition-all duration-200 hover:shadow-[0_10px_28px_rgba(5,242,131,0.28)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${styles.outer} ${className}`}
      {...props}
    >
      <span
        className={`inline-flex items-center justify-center whitespace-nowrap rounded-full bg-[#05F283] font-serif-italic italic tracking-[-0.01em] text-[#141618] transition-colors group-hover:bg-[#19ff94] ${styles.inner}`}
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
