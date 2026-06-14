import { useCallback, useEffect, useRef, useState } from "react";
import type { FileRejection } from "react-dropzone";
import type { EnhanceResponse, PhotoItem } from "../types";
import { edgeFunctionUrl, isSupabaseConfigured, publicAnonKey } from "../lib/supabase";

const MAX_FILES = 20;
const CONCURRENCY = 2;

function createItem(file: File): PhotoItem {
  return {
    id: crypto.randomUUID(),
    file,
    previewUrl: URL.createObjectURL(file),
    status: "ready",
    progress: 0,
  };
}

function explainRejection(rejection: FileRejection) {
  const code = rejection.errors[0]?.code;
  if (code === "file-too-large") return `${rejection.file.name} is larger than 10 MB.`;
  if (code === "file-invalid-type") return `${rejection.file.name} is not a JPG, PNG, or WEBP image.`;
  if (code === "too-many-files") return `You can add up to ${MAX_FILES} photos at once.`;
  return `${rejection.file.name} could not be added.`;
}

export function usePhotoProcessor() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [message, setMessage] = useState<{ type: "error" | "success" | "info"; text: string } | null>(null);
  const photosRef = useRef(photos);
  const runningRef = useRef(0);
  const stoppingRef = useRef(false);
  const activeRef = useRef(false);
  const claimedRef = useRef(new Set<string>());

  useEffect(() => { photosRef.current = photos; }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), []);

  const updatePhoto = useCallback((id: string, patch: Partial<PhotoItem>) => {
    setPhotos((current) => current.map((photo) => photo.id === id ? { ...photo, ...patch } : photo));
  }, []);

  const processOne = useCallback((photo: PhotoItem) => new Promise<void>((resolve) => {
    const form = new FormData();
    form.append("image", photo.file);
    form.append("sessionId", sessionStorage.getItem("fine-tune-session") || "");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", edgeFunctionUrl);
    xhr.setRequestHeader("apikey", publicAnonKey);
    xhr.setRequestHeader("Authorization", `Bearer ${publicAnonKey}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) updatePhoto(photo.id, { progress: Math.round((event.loaded / event.total) * 38), status: "uploading" });
    };
    xhr.upload.onload = () => updatePhoto(photo.id, { progress: 42, status: "processing" });
    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText) as EnhanceResponse & { error?: string };
        if (xhr.status < 200 || xhr.status >= 300 || !payload.enhancedUrl) throw new Error(payload.error || "Enhancement failed.");
        updatePhoto(photo.id, { enhancedUrl: payload.enhancedUrl, progress: 100, status: "complete", error: undefined });
      } catch (error) {
        updatePhoto(photo.id, { status: "error", progress: 0, error: error instanceof Error ? error.message : "Enhancement failed." });
      } finally {
        resolve();
      }
    };
    xhr.onerror = () => {
      updatePhoto(photo.id, { status: "error", progress: 0, error: "Network error. Check your connection and try again." });
      resolve();
    };
    xhr.send(form);
  }), [updatePhoto]);

  const pumpQueue = useCallback(async () => {
    if (stoppingRef.current || !activeRef.current) return;
    const candidate = photosRef.current.find((photo) => photo.status === "ready" && !claimedRef.current.has(photo.id));
    if (!candidate || runningRef.current >= CONCURRENCY) return;
    claimedRef.current.add(candidate.id);
    runningRef.current += 1;
    updatePhoto(candidate.id, { status: "uploading", progress: 2 });
    await processOne(candidate);
    runningRef.current -= 1;
    claimedRef.current.delete(candidate.id);
    window.setTimeout(() => {
      pumpQueue();
      if (!photosRef.current.some((photo) => ["ready", "uploading", "processing"].includes(photo.status))) {
        activeRef.current = false;
        const completed = photosRef.current.filter((photo) => photo.status === "complete").length;
        if (completed) setMessage({ type: "success", text: `${completed} ${completed === 1 ? "photo is" : "photos are"} polished and ready to download.` });
      }
    }, 0);
  }, [processOne, updatePhoto]);

  useEffect(() => {
    const freeSlots = CONCURRENCY - runningRef.current;
    if (freeSlots > 0) Array.from({ length: freeSlots }).forEach(() => pumpQueue());
  }, [photos, pumpQueue]);

  const addFiles = useCallback((files: File[]) => {
    const available = MAX_FILES - photosRef.current.length;
    const accepted = files.slice(0, available);
    if (files.length > available) setMessage({ type: "error", text: `Only ${available} more ${available === 1 ? "photo" : "photos"} can be added.` });
    if (accepted.length) {
      setPhotos((current) => [...current, ...accepted.map(createItem)]);
      setMessage({ type: "info", text: `${accepted.length} ${accepted.length === 1 ? "photo added" : "photos added"}. Review them, then start fine-tuning.` });
    }
  }, []);

  const handleRejections = useCallback((rejections: FileRejection[]) => {
    setMessage({ type: "error", text: rejections.map(explainRejection).slice(0, 3).join(" ") });
  }, []);

  const start = useCallback(() => {
    if (!isSupabaseConfigured) {
      setMessage({ type: "error", text: "Supabase is not configured. Add the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables." });
      return;
    }
    const sessionId = sessionStorage.getItem("fine-tune-session") || crypto.randomUUID();
    sessionStorage.setItem("fine-tune-session", sessionId);
    stoppingRef.current = false;
    activeRef.current = true;
    setMessage({ type: "info", text: "Your photos are uploading securely. Keep this tab open while Fine-Tune works." });
    setPhotos((current) => current.map((photo) => photo.status === "error" ? photo : photo.status === "complete" ? photo : { ...photo, status: "ready", progress: 0 }));
    window.setTimeout(pumpQueue, 0);
  }, [pumpQueue]);

  const retry = useCallback((id: string) => {
    activeRef.current = true;
    updatePhoto(id, { status: "ready", progress: 0, error: undefined });
    window.setTimeout(pumpQueue, 0);
  }, [pumpQueue, updatePhoto]);

  const remove = useCallback((id: string) => {
    setPhotos((current) => {
      const target = current.find((photo) => photo.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return current.filter((photo) => photo.id !== id);
    });
  }, []);

  const clear = useCallback(() => {
    if (photosRef.current.some((photo) => photo.status === "uploading" || photo.status === "processing")) return;
    photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    activeRef.current = false;
    claimedRef.current.clear();
    setPhotos([]);
    setMessage(null);
  }, []);

  const isProcessing = photos.some((photo) => photo.status === "uploading" || photo.status === "processing");
  return { photos, message, setMessage, addFiles, handleRejections, start, retry, remove, clear, isProcessing, maxFiles: MAX_FILES };
}
