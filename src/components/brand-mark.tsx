export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5" aria-label="Fine-Tune home">
      <span className="relative grid h-9 w-9 place-items-center rounded-full bg-coral text-white shadow-md shadow-coral/20">
        <span className="h-3.5 w-3.5 rotate-45 rounded-[4px] border-2 border-white" />
        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-sand" />
      </span>
      <span className="font-display text-xl font-extrabold tracking-[-0.04em] text-ink">Fine-Tune</span>
    </div>
  );
}
