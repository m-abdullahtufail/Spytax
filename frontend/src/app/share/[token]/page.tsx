"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiRequest, MaterialItem, ProjectDetail } from "@/lib/api";
import { FloorPlan2D } from "@/components/FloorPlan2D";
import { Scene3DCanvas } from "@/components/Scene3DCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Box, Eye, Layers, Lock, SplitSquareVertical } from "lucide-react";

export default function ClientShareViewerPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<"SPLIT" | "3D" | "2D">("SPLIT");
  const [activeLevelNumber, setActiveLevelNumber] = useState<number | "ALL">("ALL");
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  useEffect(() => {
    async function resolveShare() {
      try {
        setLoading(true);
        const [shareData, catData] = await Promise.all([
          apiRequest<ProjectDetail>(`/share/${token}/`, {}, "VISITOR", "Client Reviewer"),
          apiRequest<{ materials: MaterialItem[] }>("/catalog/", {}, "VISITOR", "Client Reviewer"),
        ]);
        setProject(shareData);
        setMaterials(catData.materials);
        const firstSpace = shareData.buildings[0]?.levels[0]?.spaces[0];
        if (firstSpace) setSelectedSpaceId(firstSpace.id);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "This client presentation link has expired or been revoked."
        );
      } finally {
        setLoading(false);
      }
    }
    if (token) resolveShare();
  }, [token]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 text-slate-100 gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
        <div className="text-sm font-semibold">Loading Client Presentation View (FR-080 / FR-081)...</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 text-slate-100 gap-3 p-6 text-center">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <div className="text-base font-bold">Client Share Link Unavailable</div>
        <div className="max-w-md text-xs text-slate-400">{error}</div>
        <Button onClick={() => (window.location.href = "/")}>Return to Main Studio</Button>
      </div>
    );
  }

  const building = project.buildings[0];
  const levels = building?.levels || [];

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 font-black text-sm">
            AB
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">{project.name}</span>
              <Badge variant="emerald" className="flex items-center gap-1">
                <Lock className="h-3 w-3" /> Read-Only Client Presentation (FR-081)
              </Badge>
              <Badge variant="outline" className="border-amber-500/40 text-amber-300">
                {project.governance_status_display}
              </Badge>
            </div>
            <div className="text-[11px] text-slate-400">
              Token: <span className="font-mono text-sky-400">{token}</span> • {project.location_city} • Total Covered:{" "}
              <strong className="text-amber-300">
                {project.area_schedule.total_covered_area} sq.{project.units}
              </strong>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-slate-800 bg-slate-950 p-0.5">
            <button
              onClick={() => setViewMode("SPLIT")}
              className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === "SPLIT" ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              <SplitSquareVertical className="h-3.5 w-3.5" /> 2D + 3D
            </button>
            <button
              onClick={() => setViewMode("3D")}
              className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === "3D" ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D Walkthrough
            </button>
            <button
              onClick={() => setViewMode("2D")}
              className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                viewMode === "2D" ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> 2D Plan
            </button>
          </div>

          <div className="flex items-center rounded-md border border-slate-800 bg-slate-950 p-0.5">
            <button
              onClick={() => setActiveLevelNumber("ALL")}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                activeLevelNumber === "ALL" ? "bg-sky-500 text-slate-950 font-semibold" : "text-slate-400"
              }`}
            >
              All Floors
            </button>
            {levels.map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => setActiveLevelNumber(lvl.level_number)}
                className={`rounded px-2.5 py-1 text-xs font-medium ${
                  activeLevelNumber === lvl.level_number ? "bg-sky-500 text-slate-950 font-semibold" : "text-slate-400"
                }`}
              >
                {lvl.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {(viewMode === "SPLIT" || viewMode === "2D") && (
          <div className={`${viewMode === "SPLIT" ? "w-5/12 border-r border-slate-800" : "w-full"} h-full`}>
            <FloorPlan2D
              site={project.site}
              levels={levels}
              activeLevelNumber={activeLevelNumber}
              materials={materials}
              selectedSpaceId={selectedSpaceId}
              selectedObjectId={selectedObjectId}
              onSelectSpace={setSelectedSpaceId}
              onSelectObject={(oid, sid) => {
                setSelectedObjectId(oid);
                if (sid) setSelectedSpaceId(sid);
              }}
              units={project.units}
            />
          </div>
        )}
        {(viewMode === "SPLIT" || viewMode === "3D") && (
          <div className={`${viewMode === "SPLIT" ? "w-7/12" : "w-full"} h-full`}>
            <Scene3DCanvas
              site={project.site}
              levels={levels}
              activeLevelNumber={activeLevelNumber}
              materials={materials}
              selectedSpaceId={selectedSpaceId}
              selectedObjectId={selectedObjectId}
              onSelectSpace={setSelectedSpaceId}
              onSelectObject={(oid, sid) => {
                setSelectedObjectId(oid);
                if (sid) setSelectedSpaceId(sid);
              }}
              units={project.units}
            />
          </div>
        )}
      </main>

      <footer className="flex items-center justify-between border-t border-slate-800 bg-slate-900 px-4 py-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <Eye className="h-3.5 w-3.5 text-emerald-400" />
          <span>{project.area_schedule.disclaimer}</span>
        </div>
        <span>AI BuildSpace v2.0 Client Presentation Portal</span>
      </footer>
    </div>
  );
}
