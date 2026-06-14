export type PhotoStatus = "ready" | "uploading" | "processing" | "complete" | "error";

export interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  enhancedUrl?: string;
  status: PhotoStatus;
  progress: number;
  error?: string;
}

export interface EnhanceResponse {
  originalUrl: string;
  enhancedUrl: string;
  expiresIn: number;
}
