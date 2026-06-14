import { AlertCircle, Check, Download, LoaderCircle, RotateCcw, Trash2 } from "lucide-react";
import type { PhotoItem } from "../types";
import { cn, formatBytes } from "../lib/utils";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";

interface PhotoCardProps {
  photo: PhotoItem;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onDownload: (photo: PhotoItem) => void;
  onCompare?: (photo: PhotoItem) => void;
}

const labels: Record<PhotoItem["status"], string> = {
  ready: "Ready",
  uploading: "Uploading",
  processing: "Fine-tuning",
  complete: "Complete",
  error: "Needs attention",
};

export function PhotoCard({ photo, onRemove, onRetry, onDownload, onCompare }: PhotoCardProps) {
  const busy = photo.status === "uploading" || photo.status === "processing";

  return (
    <article className="group overflow-hidden rounded-[1.4rem] border border-ink/8 bg-white shadow-card transition-transform hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        <img
          src={photo.enhancedUrl || photo.previewUrl}
          alt={photo.file.name}
          className={cn("h-full w-full object-cover transition duration-700", busy && "scale-105 blur-[2px] opacity-65")}
        />
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-ink/10 backdrop-blur-[1px]">
            <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/90 px-5 py-4 shadow-xl backdrop-blur">
              <LoaderCircle className="h-6 w-6 animate-spin text-coral" />
              <span className="text-xs font-bold text-ink">{labels[photo.status]}</span>
            </div>
          </div>
        )}
        <span
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold shadow-sm backdrop-blur",
            photo.status === "complete" && "bg-ink text-white",
            photo.status === "error" && "bg-red-600 text-white",
            photo.status === "ready" && "bg-white/90 text-ink",
            busy && "bg-coral text-white",
          )}
        >
          {photo.status === "complete" && <Check className="h-3 w-3" />}
          {photo.status === "error" && <AlertCircle className="h-3 w-3" />}
          {labels[photo.status]}
        </span>
        {!busy && photo.status !== "complete" && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Remove ${photo.file.name}`}
            onClick={() => onRemove(photo.id)}
            className="absolute right-3 top-3 h-9 w-9 bg-white/90 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-ink" title={photo.file.name}>{photo.file.name}</p>
            <p className="mt-1 text-xs font-medium text-ink/45">{formatBytes(photo.file.size)}</p>
          </div>
          {photo.status === "complete" && (
            <Button type="button" variant="ghost" size="icon" className="-mr-2 -mt-1 shrink-0" onClick={() => onDownload(photo)} aria-label={`Download ${photo.file.name}`}>
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
        {busy && <Progress value={photo.progress} className="mt-4" />}
        {photo.status === "error" && (
          <div className="mt-3">
            <p className="line-clamp-2 text-xs leading-5 text-red-700">{photo.error}</p>
            <Button type="button" variant="ghost" size="sm" onClick={() => onRetry(photo.id)} className="mt-1 -ml-3 text-red-700 hover:bg-red-50">
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </Button>
          </div>
        )}
        {photo.status === "complete" && onCompare && (
          <Button type="button" variant="outline" size="sm" onClick={() => onCompare(photo)} className="mt-3 w-full">
            Compare before & after
          </Button>
        )}
      </div>
    </article>
  );
}
