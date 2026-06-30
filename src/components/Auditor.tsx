"use client";

import { useState } from "react";
import { SAMPLE_LISTING } from "@/lib/sample";

interface PhotoNote {
  photo_number: number;
  is_weak: boolean;
  comment: string;
}
interface ActionItem {
  priority: "HIGH" | "MEDIUM" | "LOW";
  action: string;
}
interface Audit {
  estimated_impact: string;
  photos: PhotoNote[];
  title_score: number;
  description_score: number;
  suggested_title: string;
  missing_keywords: string[];
  copy_suggestions: string[];
  action_summary: ActionItem[];
}

const MAX_PHOTOS = 8;

// Downscale client-side to keep payload and AI cost reasonable.
function resizeToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1024;
        let { width, height } = img;
        if (width > max || height > max) {
          const scale = max / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function scoreColor(score: number): string {
  if (score >= 7) return "text-emerald-400";
  if (score >= 4) return "text-amber-400";
  return "text-rose-400";
}

function priorityClasses(p: string): string {
  if (p === "HIGH") return "bg-rose-500/90";
  if (p === "MEDIUM") return "bg-amber-500/90";
  return "bg-emerald-500/90";
}

export function Auditor() {
  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audit, setAudit] = useState<Audit | null>(null);

  async function addFiles(files: FileList | null) {
    if (!files) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(files).slice(0, room);
    try {
      const urls = await Promise.all(picked.map(resizeToDataUrl));
      setPhotos((p) => [...p, ...urls]);
    } catch {
      setError("Could not read one of those images. Use JPG, PNG, or WebP.");
    }
  }

  function removePhoto(i: number) {
    setPhotos((p) => p.filter((_, idx) => idx !== i));
  }

  async function loadSample() {
    setError(null);
    try {
      const urls = await Promise.all(
        SAMPLE_LISTING.photos.map(async (p) => {
          const blob = await (await fetch(p)).blob();
          const file = new File([blob], p.split("/").pop() || "photo.jpg", {
            type: blob.type || "image/jpeg",
          });
          return resizeToDataUrl(file);
        }),
      );
      setPhotos(urls);
      setTitle(SAMPLE_LISTING.title);
      setDescription(SAMPLE_LISTING.description);
    } catch {
      setError("Could not load the sample. Try uploading your own photos.");
    }
  }

  async function run() {
    if (photos.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, photos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Audit failed.");
      setAudit(data.audit as Audit);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setAudit(null);
    setError(null);
  }

  if (audit) {
    return (
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={reset}
          className="self-start text-sm font-medium text-indigo-300 hover:underline"
        >
          Audit another listing
        </button>

        {audit.estimated_impact && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
              Estimated impact
            </p>
            <p className="mt-1 text-sm text-slate-100">{audit.estimated_impact}</p>
          </div>
        )}

        {/* Photo analysis */}
        <section>
          <h2 className="mb-3 text-lg font-semibold text-white">Photo analysis</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {audit.photos.map((note) => {
              const src = photos[note.photo_number - 1];
              return (
                <div
                  key={note.photo_number}
                  className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900/50"
                >
                  {src && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={src}
                      alt={`Photo ${note.photo_number}`}
                      className={`h-44 w-full object-cover ${
                        note.is_weak ? "ring-2 ring-rose-500" : ""
                      }`}
                    />
                  )}
                  <div className="px-3 py-2">
                    <span
                      className={`text-xs font-semibold ${
                        note.is_weak ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      Photo #{note.photo_number} {note.is_weak ? "· needs work" : "· good"}
                    </span>
                    <p className="mt-1 text-sm text-slate-300">{note.comment}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Copy analysis */}
        <section className="rounded-xl border border-slate-700 bg-slate-900/50 p-4">
          <h2 className="mb-3 text-lg font-semibold text-white">Copy analysis</h2>
          <div className="flex gap-8 text-sm">
            <div>
              <span className="text-slate-400">Title</span>
              <span className={`ml-2 font-bold ${scoreColor(audit.title_score)}`}>
                {audit.title_score}/10
              </span>
            </div>
            <div>
              <span className="text-slate-400">Description</span>
              <span className={`ml-2 font-bold ${scoreColor(audit.description_score)}`}>
                {audit.description_score}/10
              </span>
            </div>
          </div>

          {audit.suggested_title && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-100">Suggested title</p>
              <p className="mt-1 text-sm italic text-indigo-300">
                &ldquo;{audit.suggested_title}&rdquo;
              </p>
            </div>
          )}

          {audit.missing_keywords.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-100">Missing keywords</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {audit.missing_keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          {audit.copy_suggestions.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-100">Description improvements</p>
              <ul className="mt-2 flex flex-col gap-2">
                {audit.copy_suggestions.map((s, i) => (
                  <li key={i} className="text-sm text-slate-300">
                    <span className="mr-1 font-semibold text-indigo-300">{i + 1}.</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Action summary */}
        {audit.action_summary.length > 0 && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-white">Action summary</h2>
            <ul className="flex flex-col gap-2">
              {audit.action_summary.map((a, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 shrink-0 rounded px-2 py-0.5 text-xs font-bold text-white ${priorityClasses(
                      a.priority,
                    )}`}
                  >
                    {a.priority}
                  </span>
                  <span className="text-sm text-slate-200">{a.action}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {error && <p className="text-sm text-rose-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Upload */}
      <div>
        <label
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-600 bg-slate-900/40 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-slate-900/70 ${
            photos.length >= MAX_PHOTOS ? "pointer-events-none opacity-50" : "cursor-pointer"
          }`}
        >
          <span className="text-2xl">🏠</span>
          <span className="font-medium text-slate-100">
            {photos.length >= MAX_PHOTOS ? "Photo limit reached" : "Add listing photos"}
          </span>
          <span className="text-xs text-slate-400">
            JPG, PNG, or WebP · up to {MAX_PHOTOS}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {photos.length > 0 && (
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {photos.map((src, i) => (
              <div key={i} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Photo ${i + 1}`}
                  className="h-16 w-full rounded-lg object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-xs text-white opacity-0 transition group-hover:opacity-100"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {photos.length === 0 && (
          <button
            type="button"
            onClick={() => void loadSample()}
            className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-indigo-300 transition hover:border-indigo-400 hover:text-white"
          >
            Or try it instantly with a sample listing
          </button>
        )}
      </div>

      {/* Title + description */}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Listing title (optional, but recommended)"
        className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-indigo-400"
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Listing description (optional)"
        rows={4}
        className="resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-indigo-400"
      />

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        type="button"
        onClick={run}
        disabled={busy || photos.length === 0}
        className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-40"
      >
        {busy ? "Analyzing your listing…" : "Run the AI audit"}
      </button>
    </div>
  );
}
