"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { apiRequest, ProjectDetail, StyleThemeItem } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Camera, Download, ImagePlus, LoaderCircle, Sparkles } from "lucide-react";

interface RoomPhotoRedesignProps {
  projectId: string;
  themes: StyleThemeItem[];
  onProjectUpdated: (project: ProjectDetail) => void;
}

export function RoomPhotoRedesign({ projectId, themes, onProjectUpdated }: RoomPhotoRedesignProps) {
  const orderedThemes = useMemo(() => [...themes].sort((a, b) => a.label.localeCompare(b.label)), [themes]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [mode, setMode] = useState<"EDIT" | "GENERATE">("EDIT");
  const [scope, setScope] = useState("interior room");
  const [style, setStyle] = useState("Contemporary Modern");
  const [instructions, setInstructions] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [comparison, setComparison] = useState(50);
  const [isSavingReference, setIsSavingReference] = useState(false);

  useEffect(() => () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  const comparisonSource = mode === "EDIT" ? photoUrl : "";

  const selectPhoto = (file?: File) => {
    setError("");
    setResultUrl("");
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setPhoto(null);
      setPhotoUrl("");
      setError("PNG, JPEG, ya WebP image select karein.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhoto(null);
      setPhotoUrl("");
      setError("Image 10 MB se chhoti honi chahiye.");
      return;
    }
    setPhoto(file);
    setPhotoUrl(URL.createObjectURL(file));
  };

  const generate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === "EDIT" && !photo) {
      setError("Pehle apne room ki photo upload karein.");
      return;
    }
    if (mode === "GENERATE" && !instructions.trim()) {
      setError("Room ke liye apni requirement likhein.");
      return;
    }
    setIsGenerating(true);
    setError("");
    try {
      const body = new FormData();
      body.append("mode", mode);
      body.append("scope", scope);
      if (mode === "EDIT" && photo) body.append("image", photo);
      body.append("style", style);
      body.append("instructions", instructions);
      const result = await apiRequest<{ image_base64: string; mime_type: string; model: string }>(
        `/projects/${projectId}/image-redesign/`,
        { method: "POST", body }
      );
      setResultUrl(`data:${result.mime_type};base64,${result.image_base64}`);
      setComparison(50);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Room redesign complete nahi ho saka. Dobara koshish karein.");
    } finally {
      setIsGenerating(false);
    }
  };

  const saveToMoodboard = async () => {
    if (!resultUrl) return;
    setIsSavingReference(true);
    setError("");
    try {
      const imageBlob = await (await fetch(resultUrl)).blob();
      const form = new FormData();
      form.append("item_type", "IMAGE");
      form.append("title", `${style} ${scope} concept`.slice(0, 160));
      form.append("notes", `AI visual concept. ${instructions.trim()}`.slice(0, 4000));
      form.append("image", new File([imageBlob], "buildspace-concept.png", { type: "image/png" }));
      const updated = await apiRequest<ProjectDetail>(`/projects/${projectId}/moodboard/`, { method: "POST", body: form });
      onProjectUpdated(updated);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the concept to this project's mood board.");
    } finally {
      setIsSavingReference(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-violet-400/25 bg-gradient-to-br from-[#17152a] via-[#111827] to-[#101522]">
      <div className="flex items-start gap-2.5 border-b border-white/[0.07] px-3 py-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-400/15 text-violet-200">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-xs font-bold text-white">Room Photo Redesign</h3>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">Apni photo se style concepts banayein, phir before/after compare karein.</p>
        </div>
      </div>

      <form onSubmit={generate} className="space-y-3 p-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950/70 p-1">
          {([["EDIT", "Redesign a photo"], ["GENERATE", "Create from brief"]] as const).map(([value, label]) => (
            <button key={value} type="button" onClick={() => { setMode(value); setError(""); setResultUrl(""); }} className={`rounded-md px-2 py-1.5 text-[10px] font-semibold transition ${mode === value ? "bg-violet-400/20 text-violet-100" : "text-slate-400 hover:text-white"}`}>{label}</button>
          ))}
        </div>

        {mode === "EDIT" && <label className="group flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-600 bg-slate-950/60 p-2.5 transition hover:border-violet-300/70">
          {photoUrl ? (
            <img src={photoUrl} alt="Uploaded room" className="h-14 w-20 rounded object-cover" />
          ) : (
            <span className="flex h-14 w-20 items-center justify-center rounded bg-slate-800 text-violet-200"><ImagePlus className="h-5 w-5" /></span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-semibold text-slate-100">{photo?.name || "Room photo upload karein"}</span>
            <span className="mt-1 block text-[10px] text-slate-400">PNG, JPEG, WebP · max 10 MB</span>
          </span>
          <Camera className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-violet-200" />
          <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => selectPhoto(e.target.files?.[0])} />
        </label>}

        <label className="block text-[10px] font-semibold text-slate-300">
          Kya design karna hai?
          <select value={scope} onChange={(e) => setScope(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-[11px] text-slate-100 outline-none focus:border-violet-300">
            {["interior room", "kitchen", "bathroom", "home exterior", "building facade", "garden and landscape", "office or restaurant", "townhouse or villa"].map((item) => <option key={item} value={item}>{item.replace(/\b\w/g, (c) => c.toUpperCase())}</option>)}
          </select>
        </label>

        <label className="block text-[10px] font-semibold text-slate-300">
          Design style
          <select value={style} onChange={(e) => setStyle(e.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-[11px] text-slate-100 outline-none focus:border-violet-300">
            <option value="Contemporary Modern">Contemporary Modern</option>
            {orderedThemes.map((theme) => <option key={theme.id} value={theme.label}>{theme.label}</option>)}
            <option value="Custom direction">Custom direction</option>
          </select>
        </label>

        <label className="block text-[10px] font-semibold text-slate-300">
          {mode === "EDIT" ? "Photo mein kya badalna hai?" : "Kaisa room design karna hai?"}
          <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={2} maxLength={1200} placeholder={mode === "EDIT" ? "Misal: light oak cabinets, warm lighting, sage green accent wall…" : "Misal: 5×4 m living room, warm Japandi style, family of four; north wall par window rahe…"} className="mt-1.5 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-[11px] font-normal text-slate-100 outline-none placeholder:text-slate-500 focus:border-violet-300" />
        </label>

        {error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/10 px-2.5 py-2 text-[10px] text-rose-200">{error}</p>}

        <Button size="sm" type="submit" disabled={isGenerating || (mode === "EDIT" && !photo) || (mode === "GENERATE" && !instructions.trim())} className="w-full bg-violet-500 text-white hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50">
          {isGenerating ? <><LoaderCircle className="h-3.5 w-3.5 animate-spin" /> Design ban raha hai…</> : <><Sparkles className="h-3.5 w-3.5" /> {mode === "EDIT" ? "Redesign this room" : "Create room concept"}</>}
        </Button>

        {resultUrl && (
          <div className="space-y-2 pt-1">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-black">
              {comparisonSource && <img src={comparisonSource} alt="Original room" className="absolute inset-0 h-full w-full object-contain" />}
              <img src={resultUrl} alt="AI visual design concept" className="absolute inset-0 h-full w-full object-contain" style={comparisonSource ? { clipPath: `inset(0 ${100 - comparison}% 0 0)` } : undefined} />
              {comparisonSource && <><span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-1 text-[9px] text-white">Redesign</span><span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-1 text-[9px] text-white">Original</span></>}
            </div>
            {comparisonSource && <input aria-label="Before and after comparison" type="range" min="5" max="95" value={comparison} onChange={(e) => setComparison(Number(e.target.value))} className="w-full accent-violet-400" />}
            <div className="flex items-center justify-between text-[9px] text-slate-400"><span>AI visual concept · not an editable 3D model</span><a href={resultUrl} download="buildspace-room-concept.png" className="inline-flex items-center gap-1 text-violet-200 hover:text-white"><Download className="h-3 w-3" /> Download</a></div>
            <Button size="sm" type="button" variant="outline" disabled={isSavingReference} onClick={saveToMoodboard} className="w-full">
              {isSavingReference ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />} Save concept to project mood board
            </Button>
          </div>
        )}
        <p className="text-[9px] leading-relaxed text-slate-500">Yeh AI visual concept hai, measured 3D model ya construction drawing nahi. Image generation ke liye backend mein OpenAI API key configure honi chahiye.</p>
      </form>
    </section>
  );
}
