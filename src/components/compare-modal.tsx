import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { PhotoItem } from "../types";
import { Button } from "./ui/button";

interface CompareModalProps {
  photo: PhotoItem | null;
  onClose: () => void;
  onDownload: (photo: PhotoItem) => void;
}

export function CompareModal({ photo, onClose, onDownload }: CompareModalProps) {
  const [split, setSplit] = useState(50);

  useEffect(() => {
    if (!photo) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [photo, onClose]);

  if (!photo?.enhancedUrl) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-3 backdrop-blur-md sm:p-6" role="dialog" aria-modal="true" aria-label="Before and after comparison">
      <div className="w-full max-w-5xl overflow-hidden rounded-[1.75rem] bg-paper shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4 sm:px-6">
          <div>
            <p className="font-display text-lg font-extrabold text-ink">See the fine difference</p>
            <p className="text-xs text-ink/50">Drag the slider to compare</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close comparison"><X className="h-5 w-5" /></Button>
        </div>
        <div className="relative mx-auto aspect-[4/3] max-h-[68vh] overflow-hidden bg-ink">
          <img src={photo.enhancedUrl} alt="Enhanced" className="absolute inset-0 h-full w-full object-contain" />
          <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${split}%` }}>
            <img src={photo.previewUrl} alt="Original" className="h-full max-w-none object-contain" style={{ width: "min(100vw, 64rem)" }} />
          </div>
          <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-xl" style={{ left: `${split}%` }}>
            <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-black text-ink shadow-xl">↔</span>
          </div>
          <span className="absolute left-4 top-4 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">Before</span>
          <span className="absolute right-4 top-4 rounded-full bg-coral px-3 py-1.5 text-xs font-bold text-white">After</span>
          <input
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(event) => setSplit(Number(event.target.value))}
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            aria-label="Comparison position"
          />
        </div>
        <div className="flex justify-end p-4 sm:p-5">
          <Button variant="coral" onClick={() => onDownload(photo)}><Download className="h-4 w-4" /> Download enhanced</Button>
        </div>
      </div>
    </div>
  );
}
