import { ImagePlus, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface UploadZoneProps {
  disabled?: boolean;
  remaining: number;
  onFiles: (files: File[]) => void;
  onRejections: (rejections: FileRejection[]) => void;
}

export function UploadZone({ disabled, remaining, onFiles, onRejections }: UploadZoneProps) {
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxSize: 10 * 1024 * 1024,
    maxFiles: Math.max(remaining, 1),
    noClick: true,
    noKeyboard: true,
    disabled: disabled || remaining === 0,
    onDropAccepted: onFiles,
    onDropRejected: onRejections,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "group relative overflow-hidden rounded-[2rem] border-2 border-dashed border-ink/15 bg-white/70 p-6 transition-all sm:p-10",
        isDragActive && "scale-[1.01] border-coral bg-coral-light/25 shadow-soft",
        disabled && "opacity-60",
      )}
    >
      <input {...getInputProps()} />
      <div className="absolute -right-12 -top-14 h-40 w-40 rounded-full bg-coral-light/45 blur-2xl" />
      <div className="relative flex flex-col items-center text-center">
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-ink text-white shadow-xl shadow-ink/15 transition-transform group-hover:-rotate-3 group-hover:scale-105">
          {isDragActive ? <ImagePlus className="h-7 w-7" /> : <Upload className="h-7 w-7" />}
        </div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {isDragActive ? "Drop them right here" : "Bring your photos to life"}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-ink/60 sm:text-base">
          Drag and drop up to {remaining} {remaining === 1 ? "photo" : "photos"}, or choose files from your device.
        </p>
        <Button className="mt-6" variant="coral" size="lg" type="button" onClick={open} disabled={disabled || remaining === 0}>
          <Sparkles className="h-4 w-4" /> Choose photos
        </Button>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-ink/45">
          <span>JPG, PNG, WEBP</span>
          <span className="hidden h-1 w-1 rounded-full bg-ink/25 sm:block" />
          <span>10 MB max each</span>
          <span className="hidden h-1 w-1 rounded-full bg-ink/25 sm:block" />
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Private temporary storage</span>
        </div>
      </div>
    </div>
  );
}
