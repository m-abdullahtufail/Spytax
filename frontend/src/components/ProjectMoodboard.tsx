"use client";

import { useState } from "react";
import { MoodBoardItem, ProjectDetail, apiRequest } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";

interface ProjectMoodboardProps {
  projectId: string;
  items: MoodBoardItem[];
  role: string;
  userName: string;
  onProjectUpdated: (project: ProjectDetail) => void;
}

export function ProjectMoodboard({ projectId, items, role, userName, onProjectUpdated }: ProjectMoodboardProps) {
  const [kind, setKind] = useState<"NOTE" | "IMAGE" | "LINK">("NOTE");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

  const submit = async () => {
    if (!title.trim()) return setError("Add a title for this reference.");
    if (kind === "IMAGE" && !image) return setError("Choose an image to save.");
    setBusy(true);
    setError("");
    try {
      let body: BodyInit;
      if (kind === "IMAGE") {
        const form = new FormData();
        form.append("item_type", kind);
        form.append("title", title.trim());
        form.append("notes", notes.trim());
        if (image) form.append("image", image);
        body = form;
      } else {
        body = JSON.stringify({ item_type: kind, title: title.trim(), notes: notes.trim(), source_url: sourceUrl.trim() });
      }
      const updated = await apiRequest<ProjectDetail>(`/projects/${projectId}/moodboard/`, { method: "POST", body }, role, userName);
      onProjectUpdated(updated);
      setTitle("");
      setNotes("");
      setSourceUrl("");
      setImage(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save this reference.");
    } finally {
      setBusy(false);
    }
  };

  const updateItem = async (item: MoodBoardItem, action: "select" | "delete") => {
    setBusy(true);
    setError("");
    try {
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${projectId}/moodboard/${item.id}/`,
        action === "delete"
          ? { method: "DELETE" }
          : { method: "PATCH", body: JSON.stringify({ selected_for_ai: !item.selected_for_ai }) },
        role,
        userName
      );
      onProjectUpdated(updated);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update this reference.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-sky-400/25 bg-slate-950/90 p-3">
      <header>
        <h3 className="text-xs font-bold text-white">Project Mood Board</h3>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">Saved references stay with this project. Select notes or images to attach their titles and descriptions to a future AI proposal.</p>
      </header>

      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
        <label className="block text-[10px] font-semibold text-slate-300">Reference type
          <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100">
            <option value="NOTE">Design note</option><option value="IMAGE">Image reference</option><option value="LINK">External link</option>
          </select>
        </label>
        <Input aria-label="Reference title" value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Warm oak and sage palette" />
        {kind === "IMAGE" && <label className="block text-[10px] text-slate-400">PNG, JPEG, or WebP · max 10 MB
          <input className="mt-1 block w-full text-[10px] file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-slate-100" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImage(event.target.files?.[0] || null)} />
        </label>}
        {kind === "LINK" && <Input aria-label="Reference URL" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://example.com/reference" />}
        <textarea aria-label="Reference notes" value={notes} maxLength={4000} onChange={(event) => setNotes(event.target.value)} rows={2} placeholder="What should the designer notice?" className="w-full resize-y rounded-md border border-slate-700 bg-slate-950 p-2 text-[11px] text-slate-100 placeholder:text-slate-500" />
        <Button size="sm" className="w-full" disabled={busy} onClick={submit}>
          {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />} Save reference
        </Button>
      </div>

      {error && <p role="alert" className="rounded border border-rose-500/30 bg-rose-950/30 p-2 text-[10px] text-rose-200">{error}</p>}
      {items.length === 0 ? <p className="rounded-lg border border-dashed border-slate-700 p-4 text-center text-[11px] text-slate-500">No saved references yet.</p> : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/70">
              {item.image && <img src={`${apiBase}${item.download_url}?inline=1`} alt={item.title} className="max-h-44 w-full bg-black object-contain" />}
              <div className="space-y-2 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><div className="truncate text-[11px] font-semibold text-white">{item.title}</div><div className="mt-0.5 text-[9px] uppercase tracking-wide text-sky-300">{item.item_type}</div></div>
                  <button type="button" aria-label={`Delete ${item.title}`} disabled={busy} onClick={() => updateItem(item, "delete")} className="rounded p-1 text-slate-500 hover:bg-rose-950/40 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                {item.notes && <p className="whitespace-pre-wrap text-[10px] leading-relaxed text-slate-300">{item.notes}</p>}
                {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="block truncate text-[10px] text-sky-300 underline">{item.source_url}</a>}
                <label className="flex items-center gap-2 text-[10px] text-slate-300"><input type="checkbox" checked={item.selected_for_ai} disabled={busy} onChange={() => updateItem(item, "select")} /> Include title and notes with next AI proposal</label>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[9px] leading-relaxed text-slate-500">Current AI proposals receive selected reference titles and notes. Image files are saved for review, but the current proposal engine does not analyze image pixels.</p>
    </section>
  );
}
