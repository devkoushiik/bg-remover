export type ProcessingStatus = "queued" | "processing" | "ready" | "error";

export interface EditorItem {
  id: string;
  name: string;
  width: number;
  height: number;
  originalUrl: string;
  cutoutUrl: string | null;
  status: ProcessingStatus;
  progress: number;
  progressLabel: string;
  errorMessage: string | null;
}

export type ExportFormat = "image/png" | "image/jpeg" | "image/webp";

export type ExportResolution = "low" | "medium" | "hd" | "original";

export interface ExportTierInfo {
  id: ExportResolution;
  label: string;
  targetWidth: number | null;
  defaultQuality: number;
}

export const EXPORT_TIERS: ExportTierInfo[] = [
  { id: "low", label: "Low", targetWidth: 640, defaultQuality: 0.78 },
  { id: "medium", label: "Medium", targetWidth: 1280, defaultQuality: 0.88 },
  { id: "hd", label: "HD", targetWidth: 1920, defaultQuality: 0.96 },
  { id: "original", label: "Original", targetWidth: null, defaultQuality: 1 },
];
