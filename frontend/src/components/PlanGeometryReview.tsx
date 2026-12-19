"use client";

import { useState } from "react";
import { apiRequest, PlanRoomCandidate, ProjectDetail, SurveyAssetItem } from "@/lib/api";
import { Button } from "@/components/ui/button";

interface Props {
  project: ProjectDetail;
  asset: SurveyAssetItem;
  role: string;
  userName: string;
  onProjectUpdated: (project: ProjectDetail) => void;
}

const roomTypes: PlanRoomCandidate["room_type"][] = ["LOUNGE", "BEDROOM", "KITCHEN", "BATHROOM", "PARKING", "OUTDOOR", "CORRIDOR", "DINING"];

export function PlanGeometryReview({ project, asset, role, userName, onProjectUpdated }: Props) {
  const [rooms, setRooms] = useState<PlanRoomCandidate[]>(asset.analysis_data?.rooms || []);
  const [warnings, setWarnings] = useState<string[]>(asset.analysis_data?.warnings || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
  const floorRooms = project.buildings.flatMap((building) => building.levels)
    .filter((level) => level.level_number === asset.assigned_level_number)
    .flatMap((level) => level.spaces || []);

  const analyze = async () => {
    setBusy(true); setError("");
    try {
      const result = await apiRequest<{ rooms: PlanRoomCandidate[]; warnings?: string[] }>(
        `/projects/${project.id}/plans/${asset.id}/analyze/`, { method: "POST", body: JSON.stringify({}) }, role, userName,
      );
      setRooms(result.rooms || []); setWarnings(result.warnings || []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Plan analysis failed.");
    } finally { setBusy(false); }
  };

  const updateRoom = (index: number, update: Partial<PlanRoomCandidate>) =>
    setRooms((current) => current.map((room, i) => i === index ? { ...room, ...update } : room));

  const apply = async () => {
    if (!rooms.some((room) => room.selected)) return setError("Select at least one room to apply.");
    if (!window.confirm("Apply these reviewed room footprints to the 3D model? This will change the project geometry.")) return;
    setBusy(true); setError("");
    try {
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/plans/${asset.id}/apply/`,
        { method: "POST", body: JSON.stringify({ confirmed: true, rooms }) }, role, userName,
      );
      onProjectUpdated(updated);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not apply reviewed plan geometry.");
    } finally { setBusy(false); }
  };

  return <div className="space-y-2 rounded border border-slate-800 bg-slate-950/70 p-2">
    <div className="flex items-center justify-between gap-2">
      <div className="text-[10px] text-amber-200">AI image analysis sends this plan to your configured provider. Results are estimates; verify dimensions and scale.</div>
      <Button size="sm" variant="outline" disabled={busy} onClick={analyze}>{busy ? "Working…" : rooms.length ? "Re-analyze" : "Analyze plan"}</Button>
    </div>
    <img className="max-h-52 w-full rounded border border-slate-800 object-contain" src={`${apiBase}/projects/${project.id}/plans/${asset.id}/download/?inline=1`} alt={`Preview of ${asset.file_name}`} />
    {warnings.map((warning, i) => <div key={i} className="text-[10px] text-amber-300">{warning}</div>)}
    {rooms.map((room, index) => <div key={room.id} className="grid grid-cols-2 gap-1 rounded border border-slate-800 p-2 text-[10px] sm:grid-cols-4">
      <label className="col-span-2 flex items-center gap-1 text-slate-200 sm:col-span-4"><input type="checkbox" checked={room.selected} onChange={(e) => updateRoom(index, { selected: e.target.checked })} /> Include • {Math.round(room.confidence * 100)}% confidence</label>
      <input className="rounded bg-slate-900 p-1 text-slate-100" aria-label="Room name" value={room.name} onChange={(e) => updateRoom(index, { name: e.target.value })} />
      <select className="rounded bg-slate-900 p-1 text-slate-100" value={room.room_type} onChange={(e) => updateRoom(index, { room_type: e.target.value as PlanRoomCandidate["room_type"] })}>{roomTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select>
      {(["x", "z", "width", "depth"] as const).map((key) => <label key={key} className="text-slate-400">{key} ({project.units})<input className="mt-0.5 w-full rounded bg-slate-900 p-1 text-slate-100" type="number" min="0" step="0.1" value={room[key]} onChange={(e) => updateRoom(index, { [key]: Number(e.target.value) })} /></label>)}
      <label className="col-span-2 text-slate-400 sm:col-span-4">Link existing floor room or add new
        <select className="mt-0.5 w-full rounded bg-slate-900 p-1 text-slate-100" value={room.target_space_id || ""} onChange={(e) => updateRoom(index, { target_space_id: e.target.value })}>
          <option value="">Create a new room</option>{floorRooms.map((space) => <option key={space.id} value={space.id}>{space.name} ({space.code})</option>)}
        </select>
      </label>
    </div>)}
    {rooms.length > 0 && <Button size="sm" disabled={busy} onClick={apply}>Review and apply selected rooms</Button>}
    {error && <div role="alert" className="text-[10px] text-rose-300">{error}</div>}
  </div>;
}
