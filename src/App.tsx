import { AlertCircle, ArrowDown, CheckCircle2, Download, Images, LockKeyhole, Sparkles, WandSparkles, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { BrandMark } from "./components/brand-mark";
import { CompareModal } from "./components/compare-modal";
import { PhotoCard } from "./components/photo-card";
import { UploadZone } from "./components/upload-zone";
import { Button } from "./components/ui/button";
import { Progress } from "./components/ui/progress";
import { usePhotoProcessor } from "./hooks/use-photo-processor";
import { safeFilename } from "./lib/utils";
import type { PhotoItem } from "./types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const processor = usePhotoProcessor();
  const [comparison, setComparison] = useState<PhotoItem | null>(null);
  const [zipping, setZipping] = useState(false);
  const complete = useMemo(() => processor.photos.filter((photo) => photo.status === "complete" && photo.enhancedUrl), [processor.photos]);
  const totalProgress = processor.photos.length
    ? Math.round(processor.photos.reduce((sum, photo) => sum + photo.progress, 0) / processor.photos.length)
    : 0;
  const hasReady = processor.photos.some((photo) => photo.status === "ready" || photo.status === "error");

  const downloadPhoto = useCallback(async (photo: PhotoItem) => {
    if (!photo.enhancedUrl) return;
    try {
      const response = await fetch(photo.enhancedUrl);
      if (!response.ok) throw new Error("The temporary download link has expired. Process the photo again.");
      downloadBlob(await response.blob(), safeFilename(photo.file.name));
    } catch (error) {
      processor.setMessage({ type: "error", text: error instanceof Error ? error.message : "Download failed." });
    }
  }, [processor]);

  const downloadAll = useCallback(async () => {
    if (!complete.length) return;
    setZipping(true);
    processor.setMessage({ type: "info", text: "Packaging your enhanced photos into one ZIP file..." });
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      await Promise.all(complete.map(async (photo, index) => {
        const response = await fetch(photo.enhancedUrl!);
        if (!response.ok) throw new Error("One or more temporary links expired. Reprocess those photos and try again.");
        zip.file(`${String(index + 1).padStart(2, "0")}-${safeFilename(photo.file.name)}`, await response.blob());
      }));
      downloadBlob(await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } }), "fine-tune-enhanced-photos.zip");
      processor.setMessage({ type: "success", text: "Your ZIP file is ready." });
    } catch (error) {
      processor.setMessage({ type: "error", text: error instanceof Error ? error.message : "Could not create the ZIP file." });
    } finally {
      setZipping(false);
    }
  }, [complete, processor]);

  return (
    <div className="min-h-screen overflow-hidden bg-paper text-ink">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <BrandMark />
        <a href="#studio" className="hidden text-sm font-bold text-ink/65 transition hover:text-ink sm:block">Open studio <ArrowDown className="ml-1 inline h-4 w-4" /></a>
      </header>

      <main>
        <section className="relative mx-auto max-w-7xl px-5 pb-14 pt-10 sm:px-8 sm:pb-20 sm:pt-16 lg:px-10 lg:pt-20">
          <div className="absolute -left-28 top-20 h-72 w-72 rounded-full bg-sage/45 blur-3xl" />
          <div className="absolute -right-20 -top-10 h-80 w-80 rounded-full bg-coral-light/55 blur-3xl" />
          <div className="relative grid items-center gap-12 lg:grid-cols-[1.08fr_.92fr]">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-ink/65 shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-coral" /> AI photo finishing studio
              </div>
              <h1 className="max-w-3xl font-display text-[clamp(3.5rem,9vw,7.3rem)] font-black leading-[0.86] tracking-[-0.075em] text-ink">
                Every photo,<br /><span className="relative text-coral">fine-tuned.<span className="absolute -bottom-2 left-1 h-2 w-[96%] rounded-full bg-coral-light -z-10" /></span>
              </h1>
              <p className="mt-8 max-w-xl text-lg font-medium leading-8 text-ink/60 sm:text-xl">
                Make your photos publication-ready in seconds. Better light, richer colour, crisp detail, and a polished finish, without the editing marathon.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="coral" size="lg"><a href="#studio"><WandSparkles className="h-5 w-5" /> Fine-tune my photos</a></Button>
                <span className="inline-flex items-center gap-2 px-3 text-sm font-bold text-ink/50"><LockKeyhole className="h-4 w-4" /> No account needed</span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-lg pb-10 pt-4 lg:ml-auto">
              <div className="absolute -left-8 top-24 z-10 rotate-[-7deg] rounded-2xl bg-ink px-5 py-4 text-white shadow-xl sm:-left-12">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">One click</p>
                <p className="mt-1 font-display text-lg font-extrabold">From good to glowing.</p>
              </div>
              <div className="animate-float overflow-hidden rounded-[2.5rem] border-[10px] border-white bg-sand shadow-soft">
                <div className="relative aspect-[4/5] bg-[radial-gradient(circle_at_35%_25%,#ffe4d5_0,transparent_34%),linear-gradient(145deg,#d1decb,#f2e4cf_52%,#f38a6f)]">
                  <div className="absolute left-[22%] top-[22%] h-[45%] w-[55%] rounded-[48%_52%_42%_58%/42%_42%_58%_58%] bg-ink/85 shadow-2xl" />
                  <div className="absolute left-[30%] top-[29%] h-[34%] w-[41%] rounded-[45%] bg-[#9a5a3d] shadow-inner" />
                  <div className="absolute bottom-0 left-[14%] h-[43%] w-[72%] rounded-t-[50%] bg-coral" />
                  <div className="absolute left-[39%] top-[41%] h-2 w-2 rounded-full bg-white/90 shadow-[34px_0_0_rgba(255,255,255,.9)]" />
                  <div className="absolute left-[47%] top-[51%] h-2 w-10 rounded-full border-b-2 border-white/80" />
                  <div className="absolute bottom-5 right-5 rounded-full bg-white/90 px-4 py-2 text-xs font-black text-ink shadow-lg backdrop-blur">Publication ready ✓</div>
                </div>
              </div>
              <div className="absolute -bottom-1 right-0 rotate-3 rounded-2xl border border-ink/10 bg-white px-5 py-4 shadow-xl sm:-right-6">
                <div className="flex gap-1"><span className="h-2 w-8 rounded-full bg-coral" /><span className="h-2 w-5 rounded-full bg-sage" /><span className="h-2 w-3 rounded-full bg-sand" /></div>
                <p className="mt-2 text-xs font-extrabold">Light · Detail · Colour</p>
              </div>
            </div>
          </div>
        </section>

        <section id="studio" className="relative border-y border-ink/8 bg-[#f7efe4] py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral-dark">Your editing room</p>
                <h2 className="mt-2 font-display text-4xl font-black tracking-[-0.045em] sm:text-5xl">Drop. Polish. Publish.</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-ink/55">Fine-Tune securely processes your originals and gives you crisp, professionally polished images ready for web, print, or social.</p>
            </div>

            <UploadZone
              disabled={processor.isProcessing}
              remaining={processor.maxFiles - processor.photos.length}
              onFiles={processor.addFiles}
              onRejections={processor.handleRejections}
            />

            {processor.message && (
              <div className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 text-sm font-semibold ${processor.message.type === "error" ? "border-red-200 bg-red-50 text-red-800" : processor.message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-ink/10 bg-white/70 text-ink/65"}`} role="status">
                {processor.message.type === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                <span className="flex-1">{processor.message.text}</span>
                <button onClick={() => processor.setMessage(null)} aria-label="Dismiss message"><X className="h-4 w-4" /></button>
              </div>
            )}

            {processor.photos.length > 0 && (
              <div className="mt-10">
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2"><Images className="h-5 w-5 text-coral" /><h3 className="font-display text-xl font-extrabold">Your photos <span className="text-ink/35">{processor.photos.length}/{processor.maxFiles}</span></h3></div>
                    {processor.isProcessing && <div className="mt-3 flex items-center gap-3"><Progress value={totalProgress} className="w-40" /><span className="text-xs font-bold text-ink/45">{totalProgress}% overall</span></div>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" onClick={processor.clear} disabled={processor.isProcessing}>Clear all</Button>
                    {complete.length > 0 && <Button variant="outline" onClick={downloadAll} disabled={zipping}><Download className="h-4 w-4" /> {zipping ? "Creating ZIP..." : `Download all (${complete.length})`}</Button>}
                    {hasReady && <Button variant="coral" onClick={processor.start} disabled={processor.isProcessing}><WandSparkles className="h-4 w-4" /> {processor.isProcessing ? "Fine-tuning..." : "Fine-tune photos"}</Button>}
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {processor.photos.map((photo) => (
                    <PhotoCard key={photo.id} photo={photo} onRemove={processor.remove} onRetry={processor.retry} onDownload={downloadPhoto} onCompare={setComparison} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
          <div className="grid gap-10 rounded-[2.5rem] bg-ink p-7 text-white shadow-soft sm:p-12 lg:grid-cols-[.8fr_1.2fr] lg:p-16">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-coral-light">The fine print</p>
              <h2 className="mt-4 font-display text-4xl font-black tracking-[-0.045em] sm:text-5xl">Private by design.<br />Simple by choice.</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["01", "No sign-up", "Open the studio and start. No profile, password, or inbox clutter."],
                ["02", "Short-lived files", "Private signed links expire automatically. Storage cleanup can remove files after 24 hours."],
                ["03", "You stay in control", "Preview the result, compare it with the original, and download only what you need."],
              ].map(([number, title, body]) => (
                <div key={number} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <span className="font-display text-sm font-black text-coral-light">{number}</span>
                  <h3 className="mt-8 font-display text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/55">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <BrandMark />
          <p className="text-sm font-semibold text-ink/45">Powered by Hoganam Ltd</p>
        </div>
      </footer>

      <CompareModal photo={comparison} onClose={() => setComparison(null)} onDownload={downloadPhoto} />
    </div>
  );
}
