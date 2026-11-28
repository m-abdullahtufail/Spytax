"use client";

import React, { useEffect, useState } from "react";
import {
  LevelItem,
  MaterialItem,
  ProjectDetail,
  ProjectSummaryItem,
} from "@/lib/api";
import { FloorPlan2D } from "@/components/FloorPlan2D";
import { Scene3DCanvas } from "@/components/Scene3DCanvas";
import {
  ArchitecturalThumbnail,
  GlassButton,
  GlassPanel,
  LivePlotMassingPreview3D,
} from "@/components/VisualArchitectureElements";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ArrowRight,
  Box,
  Building2,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  FileUp,
  Footprints,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";

/**
 * SECTION 7: DASHBOARD MODULE — Architectural Command Center
 */
export function DashboardModuleView({
  project,
  projectsList,
  materials,
  onSelectProject,
  onOpenModule,
  onOpenNewProjectWizard,
  onDuplicateProject,
}: {
  project: ProjectDetail;
  projectsList: ProjectSummaryItem[];
  materials: MaterialItem[];
  onSelectProject: (id: string) => void;
  onOpenModule: (mod: string) => void;
  onOpenNewProjectWizard: () => void;
  onDuplicateProject: () => void;
}) {
  const levels = project.buildings[0]?.levels || [];

  return (
    <div className="h-full w-full overflow-y-auto bg-[#05070B] p-6 space-y-6">
      {/* Hero Command Center Banner */}
      <div className="relative overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-r from-[#0D1017] via-[#11151D] to-[#080A0F] p-7 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#FF2638]/15 blur-3xl" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF2638]/40 bg-[#FF2638]/10 px-3 py-1 text-xs font-semibold text-[#FF2638]">
              <Sparkles className="h-3.5 w-3.5" /> AI BuildSpace v2.0 • Architectural Command Center
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Good evening, Abdullah
            </h1>
            <p className="text-sm text-[#A7AFBC] leading-relaxed">
              Your structured 2D/3D architectural models, deterministic geometry engine, multi-channel PBR
              materials, and AI design co-pilot are synchronized and ready.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button size="lg" onClick={onOpenNewProjectWizard}>
              <Plus className="h-4 w-4" /> New Project
            </Button>
            <Button size="lg" variant="secondary" onClick={() => onOpenModule("DESIGNER_3D")}>
              <Box className="h-4 w-4 text-[#FF2638]" /> Open 3D Designer
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Actions Strip (Section 7) */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#A7AFBC]">
            Quick Architectural Actions
          </h2>
          <span className="text-[11px] text-[#6D7582]">Direct launch into specialized 3D workspaces</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          {[
            {
              title: "New Building",
              sub: "7-Step Parametric 3D Wizard",
              icon: Building2,
              action: onOpenNewProjectWizard,
              accent: true,
            },
            {
              title: "Upload Plan",
              sub: "PDF / CAD Blueprint Overlay",
              icon: Upload,
              action: () => onOpenModule("SITE_PLOT"),
              accent: false,
            },
            {
              title: "Open 3D Designer",
              sub: "Interactive WebGL Studio",
              icon: Box,
              action: () => onOpenModule("DESIGNER_3D"),
              accent: false,
            },
            {
              title: "AI Design",
              sub: "Architectural Co-Pilot",
              icon: Wand2,
              action: () => onOpenModule("AI_ASSISTANT"),
              accent: false,
            },
            {
              title: "Start Walkthrough",
              sub: "First-Person WASD Tour",
              icon: Footprints,
              action: () => onOpenModule("WALKTHROUGH"),
              accent: false,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={item.action}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-[18px] border p-4 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                  item.accent
                    ? "border-[#FF2638]/50 bg-gradient-to-br from-[#FF2638]/20 to-[#0D1017] shadow-[0_0_25px_rgba(255,38,56,0.25)]"
                    : "border-white/[0.08] bg-[#0D1017]/90 hover:border-[#FF2638]/50 hover:shadow-[0_0_24px_rgba(255,38,56,0.2)]"
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#151A23] border border-white/10 group-hover:border-[#FF2638]/50 group-hover:bg-[#FF2638]/20 transition">
                  <Icon className="h-5 w-5 text-[#FF2638]" />
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-white group-hover:text-[#FF2638] transition">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#A7AFBC]">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Flagship Project Live 3D Hero Preview + Project Cards Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Cols: Architectural Project Cards (Section 7) */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#A7AFBC]">
              Recent Architectural Projects ({projectsList.length})
            </h2>
            <button
              onClick={() => onOpenModule("MY_PROJECTS")}
              className="text-xs font-semibold text-[#FF2638] hover:underline"
            >
              View All Projects →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectsList.map((p) => {
              const isCurrent = p.id === project.id;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    onSelectProject(p.id);
                    onOpenModule("DESIGNER_3D");
                  }}
                  className={`group relative cursor-pointer overflow-hidden rounded-[20px] border transition-all duration-300 hover:-translate-y-1 ${
                    isCurrent
                      ? "border-[#FF2638]/70 bg-[#0D1017] shadow-[0_0_30px_rgba(255,38,56,0.25)]"
                      : "border-white/[0.08] bg-[#0D1017]/90 hover:border-[#FF2638]/60 hover:shadow-[0_0_28px_rgba(255,38,56,0.22)]"
                  }`}
                >
                  <div className="relative">
                    <ArchitecturalThumbnail
                      variant={p.project_type === "TOWNSHIP" ? "TOWNSHIP" : "RESIDENTIAL"}
                      floors={2}
                      className="h-44 w-full"
                    />
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <Badge variant={p.project_type === "TOWNSHIP" ? "emerald" : "default"}>
                        {p.project_type}
                      </Badge>
                      {isCurrent && <Badge variant="outline">Active Model</Badge>}
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 backdrop-blur-[2px] transition-opacity duration-200 group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#FF2638] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(255,38,56,0.6)]">
                        Open Project <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white group-hover:text-[#FF2638] transition">
                          {p.name}
                        </h3>
                        <div className="flex items-center gap-1 text-[11px] text-[#A7AFBC]">
                          <MapPin className="h-3 w-3 text-[#FF2638]" /> {p.location_city}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-2.5 text-[11px]">
                      <div>
                        <span className="text-[#6D7582] block">Plot / Authority</span>
                        <span className="font-semibold text-white">
                          {isCurrent
                            ? `${project.area_schedule.plot_area.toLocaleString()} sq.ft`
                            : p.authority_jurisdiction}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6D7582] block">Floors</span>
                        <span className="font-semibold text-white">
                          {p.project_type === "TOWNSHIP" ? "Masterplan" : "2 Floors (G+1)"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#6D7582] block">Status</span>
                        <span className="font-semibold text-[#F5B84B]">Conceptual</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 5 Cols: Live Interactive 3D Hero Preview of Active Building */}
        <div className="xl:col-span-5 flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#A7AFBC]">
              Live 3D Scene Preview — {project.name}
            </h2>
            <Button size="sm" onClick={() => onOpenModule("DESIGNER_3D")}>
              Expand Full 3D Studio
            </Button>
          </div>
          <div className="relative h-[410px] w-full overflow-hidden rounded-[20px] border border-white/10 shadow-[0_18px_45px_rgba(0,0,0,0.75)]">
            <Scene3DCanvas
              site={project.site}
              levels={levels}
              activeLevelNumber="ALL"
              materials={materials}
              selectedSpaceId={null}
              selectedObjectId={null}
              onSelectSpace={() => onOpenModule("DESIGNER_3D")}
              onSelectObject={() => onOpenModule("DESIGNER_3D")}
              units={project.units}
              roofStyle={project.buildings[0]?.roof_style}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * SECTION 8: MY PROJECTS MODULE — Project Management & Gallery
 */
export function MyProjectsModuleView({
  project,
  projectsList,
  onSelectProject,
  onOpenModule,
  onOpenNewProjectWizard,
  onDuplicateProject,
  onResetDemo,
}: {
  project: ProjectDetail;
  projectsList: ProjectSummaryItem[];
  onSelectProject: (id: string) => void;
  onOpenModule: (mod: string) => void;
  onOpenNewProjectWizard: () => void;
  onDuplicateProject: () => void;
  onResetDemo: () => void;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "RESIDENTIAL" | "TOWNSHIP">("ALL");

  const filtered = projectsList.filter((p) => {
    const matchType = typeFilter === "ALL" || p.project_type === typeFilter;
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.location_city.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#05070B]">
      {/* Left Filter Rail (Section 8) */}
      <aside className="flex w-72 flex-col border-r border-white/[0.08] bg-[#080A0F] p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-white">My Projects</h2>
          <p className="text-xs text-[#A7AFBC]">
            Manage residential buildings, commercial developments &amp; township masterplans.
          </p>
        </div>

        <Button className="w-full" onClick={onOpenNewProjectWizard}>
          <Plus className="h-4 w-4" /> Create New Project
        </Button>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#A7AFBC]">
            Search Projects
          </label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#6D7582]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or city..."
              className="pl-8"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#A7AFBC]">
            Project Typology
          </label>
          <div className="space-y-1">
            {[
              { id: "ALL", label: "All Architectural Projects" },
              { id: "RESIDENTIAL", label: "Level 1: Building Designer" },
              { id: "TOWNSHIP", label: "Level 2: Township Planner" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id as typeof typeFilter)}
                className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-xs font-medium transition ${
                  typeFilter === t.id
                    ? "bg-[#FF2638]/20 text-white border border-[#FF2638]/50 shadow-[0_0_15px_rgba(255,38,56,0.25)]"
                    : "text-[#A7AFBC] hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <GlassPanel className="mt-auto p-3.5 space-y-2">
          <div className="text-xs font-bold text-white">Active Project Actions</div>
          <div className="text-[11px] text-[#A7AFBC] truncate">{project.name}</div>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <Button size="sm" variant="outline" onClick={onDuplicateProject}>
              <Copy className="h-3.5 w-3.5" /> Duplicate
            </Button>
            <Button size="sm" variant="outline" onClick={onResetDemo}>
              <RefreshCw className="h-3.5 w-3.5" /> Reset Demo
            </Button>
          </div>
        </GlassPanel>
      </aside>

      {/* Center Project Gallery Grid */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">Architectural Portfolio Gallery</h1>
            <p className="text-xs text-[#A7AFBC]">
              Showing {filtered.length} structured projects stored in PostgreSQL / SQLite WAL
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const isActive = p.id === project.id;
            return (
              <div
                key={p.id}
                className={`group relative flex flex-col overflow-hidden rounded-[20px] border transition-all duration-300 hover:-translate-y-1 ${
                  isActive
                    ? "border-[#FF2638] bg-[#0D1017] shadow-[0_0_32px_rgba(255,38,56,0.28)]"
                    : "border-white/[0.08] bg-[#0D1017]/90 hover:border-[#FF2638]/60"
                }`}
              >
                <div className="relative">
                  <ArchitecturalThumbnail
                    variant={p.project_type === "TOWNSHIP" ? "TOWNSHIP" : "RESIDENTIAL"}
                    floors={2}
                    className="h-48 w-full"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <Badge variant={p.project_type === "TOWNSHIP" ? "emerald" : "default"}>
                      {p.project_type}
                    </Badge>
                    <Badge variant="outline">v{project.versions.length || 1}.0</Badge>
                  </div>

                  {/* Hover Actions Overlay (Section 8: View, Open, Duplicate) */}
                  <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/65 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                    <Button
                      size="sm"
                      onClick={() => {
                        onSelectProject(p.id);
                        onOpenModule(p.project_type === "TOWNSHIP" ? "TOWNSHIP" : "DESIGNER_3D");
                      }}
                    >
                      <Box className="h-3.5 w-3.5" /> Open 3D
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        onSelectProject(p.id);
                        onOpenModule("PLANS_2D");
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" /> 2D Plan
                    </Button>
                    <Button size="sm" variant="outline" onClick={onDuplicateProject}>
                      <Copy className="h-3.5 w-3.5" /> Clone
                    </Button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-white">{p.name}</h3>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#A7AFBC]">
                      <MapPin className="h-3.5 w-3.5 text-[#FF2638]" /> {p.location_city}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-[#11151D] p-2.5 text-[11px]">
                    <div>
                      <span className="text-[#6D7582] block">Area / Auth</span>
                      <span className="font-bold text-white">
                        {isActive
                          ? `${project.area_schedule.plot_area.toLocaleString()} sf`
                          : p.authority_jurisdiction}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6D7582] block">Floors</span>
                      <span className="font-bold text-white">G + 1</span>
                    </div>
                    <div>
                      <span className="text-[#6D7582] block">Governance</span>
                      <span className="font-bold text-[#F5B84B]">Conceptual</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

/**
 * SECTION 12: 2D → 3D CONVERSION MODULE
 * Split comparison (Left: 2D Plan | Center: Animated 6-Stage Conversion Pipeline | Right: Generated 3D Building)
 */
export function Conversion2DTo3DModuleView({
  project,
  levels,
  activeLevelNumber,
  materials,
  selectedSpaceId,
  selectedObjectId,
  onSelectSpace,
  onSelectObject,
  onOpen3DDesigner,
}: {
  project: ProjectDetail;
  levels: LevelItem[];
  activeLevelNumber: number | "ALL";
  materials: MaterialItem[];
  selectedSpaceId: string | null;
  selectedObjectId: string | null;
  onSelectSpace: (id: string) => void;
  onSelectObject: (id: string, spaceId: string | null) => void;
  onOpen3DDesigner: () => void;
}) {
  const [activeStage, setActiveStage] = useState(5);
  const [isReconverting, setIsReconverting] = useState(false);

  const stages = [
    { step: 1, label: "Plan Analysis", detail: `${project.site.width}'×${project.site.length}' boundary & setbacks` },
    { step: 2, label: "Geometry Recognition", detail: "Wall axes, corners & door/window openings" },
    { step: 3, label: "Room Structure", detail: `${project.area_schedule.rooms.length} enclosed spatial polygons` },
    { step: 4, label: "Building Generation", detail: `${levels.length} extruded levels (${project.area_schedule.total_covered_area} sq.ft)` },
    { step: 5, label: "Materials & PBR", detail: "Multi-channel marble, oak, walnut & stucco textures" },
    { step: 6, label: "3D Ready", detail: "Synchronized WebGL scene graph live" },
  ];

  const triggerConversionSequence = () => {
    setIsReconverting(true);
    setActiveStage(0);
  };

  useEffect(() => {
    if (!isReconverting) return;
    if (activeStage < 5) {
      const t = setTimeout(() => setActiveStage((s) => s + 1), 480);
      return () => clearTimeout(t);
    } else {
      setIsReconverting(false);
    }
  }, [isReconverting, activeStage]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#05070B]">
      {/* Top Conversion Progress Pipeline Bar (Section 12) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0D1017] px-5 py-3">
        <div className="flex items-center gap-2">
          <Badge variant="default">2D → 3D Conversion Engine</Badge>
          <span className="text-xs font-bold text-white">
            Deterministic Plan-to-3D Extrusion Pipeline
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stages.map((st, idx) => {
            const done = idx <= activeStage;
            const current = idx === activeStage && isReconverting;
            return (
              <div key={st.step} className="flex items-center gap-1.5">
                <div
                  className={`flex items-center gap-1.5 rounded-[9px] border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    current
                      ? "border-[#FF2638] bg-[#FF2638] text-white shadow-[0_0_18px_rgba(255,38,56,0.6)]"
                      : done
                      ? "border-[#35D07F]/40 bg-[#35D07F]/15 text-[#35D07F]"
                      : "border-white/10 bg-[#11151D] text-[#6D7582]"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{st.label}</span>
                </div>
                {idx < stages.length - 1 && <ArrowRight className="h-3 w-3 text-[#6D7582]" />}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={triggerConversionSequence}>
            <RefreshCw className={`h-3.5 w-3.5 ${isReconverting ? "animate-spin text-[#FF2638]" : ""}`} />
            Run Pipeline Animation
          </Button>
          <Button size="sm" onClick={onOpen3DDesigner}>
            Open Full 3D Designer →
          </Button>
        </div>
      </div>

      {/* Split Comparison Body: Left 2D Plan | Center Conversion Spine | Right 3D Model */}
      <div className="relative grid flex-1 grid-cols-1 lg:grid-cols-12 overflow-hidden">
        <div className="h-full lg:col-span-5 border-r border-white/[0.08] overflow-hidden">
          <FloorPlan2D
            site={project.site}
            levels={levels}
            activeLevelNumber={activeLevelNumber}
            materials={materials}
            selectedSpaceId={selectedSpaceId}
            selectedObjectId={selectedObjectId}
            onSelectSpace={onSelectSpace}
            onSelectObject={onSelectObject}
            units={project.units}
          />
        </div>

        {/* Center Floating Animated Conversion Indicator Badge */}
        <div className="pointer-events-none absolute left-[41.6%] top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 lg:flex flex-col items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FF2638] bg-[#080A0F] shadow-[0_0_32px_rgba(255,38,56,0.75)]">
            <ArrowRight className="h-6 w-6 text-[#FF2638]" />
          </div>
          <span className="mt-1.5 rounded-full bg-[#0D1017]/95 border border-[#FF2638]/50 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-lg">
            LIVE SYNC
          </span>
        </div>

        <div className="h-full lg:col-span-7 overflow-hidden">
          <Scene3DCanvas
            site={project.site}
            levels={levels}
            activeLevelNumber={activeLevelNumber}
            materials={materials}
            selectedSpaceId={selectedSpaceId}
            selectedObjectId={selectedObjectId}
            onSelectSpace={onSelectSpace}
            onSelectObject={onSelectObject}
            units={project.units}
            roofStyle={project.buildings[0]?.roof_style}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * SECTION 9: 7-STEP VISUAL NEW PROJECT / PROJECT SETUP WIZARD
 * Left: Step-by-step inputs | Right: Live 3D Plot/Building Massing Preview
 */
export function NewProjectWizardModal({
  open,
  onClose,
  wizTypology,
  setWizTypology,
  wizName,
  setWizName,
  wizWidth,
  setWizWidth,
  wizLength,
  setWizLength,
  wizFloors,
  setWizFloors,
  wizBeds,
  setWizBeds,
  onCreateProject,
}: {
  open: boolean;
  onClose: () => void;
  wizTypology: string;
  setWizTypology: (v: string) => void;
  wizName: string;
  setWizName: (v: string) => void;
  wizWidth: string;
  setWizWidth: (v: string) => void;
  wizLength: string;
  setWizLength: (v: string) => void;
  wizFloors: string;
  setWizFloors: (v: string) => void;
  wizBeds: string;
  setWizBeds: (v: string) => void;
  onCreateProject: () => void;
}) {
  const [step, setStep] = useState(1);
  const [orientation, setOrientation] = useState("0° North-Facing");
  const [roadAccess, setRoadAccess] = useState("40 ft Front Boulevard");
  const [floorHeight, setFloorHeight] = useState("11");

  if (!open) return null;

  const steps = [
    { num: 1, title: "Project Info" },
    { num: 2, title: "Plot" },
    { num: 3, title: "Requirements" },
    { num: 4, title: "Floors & Rooms" },
    { num: 5, title: "Plan Upload" },
    { num: 6, title: "Review" },
    { num: 7, title: "Generate 3D" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="flex h-[620px] w-full max-w-5xl flex-col overflow-hidden rounded-[22px] border border-white/15 bg-[#080A0F] shadow-[0_25px_80px_rgba(0,0,0,0.9)]">
        {/* Top Modal Header & 7-Step Bar */}
        <div className="border-b border-white/10 bg-[#0D1017] px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF2638]">
                Parametric Project Setup Wizard (Section 9)
              </div>
              <h2 className="text-lg font-bold text-white">
                Create New Structured 2D/3D Architectural Project
              </h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#A7AFBC] hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {steps.map((s) => (
              <button
                key={s.num}
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-xs font-semibold transition ${
                  step === s.num
                    ? "bg-[#FF2638] text-white shadow-[0_0_16px_rgba(255,38,56,0.5)]"
                    : step > s.num
                    ? "bg-[#35D07F]/15 text-[#35D07F] border border-[#35D07F]/30"
                    : "bg-[#11151D] text-[#A7AFBC] border border-white/5"
                }`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/30 text-[10px]">
                  {s.num}
                </span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Wizard Body: Left Inputs + Right Live 3D Plot/Building Preview */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 overflow-hidden p-6 gap-6">
          <div className="lg:col-span-6 flex flex-col justify-between overflow-y-auto pr-2 space-y-4">
            <div className="space-y-4">
              {step === 1 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Step 1: Project Information &amp; Typology</h3>
                  <div>
                    <label className="text-xs text-[#A7AFBC] block mb-1">Project Name</label>
                    <Input value={wizName} onChange={(e) => setWizName(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-[#A7AFBC] block mb-1">Architectural Typology</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "RESIDENTIAL_HOUSE", label: "Luxury Residential Villa" },
                        { id: "COMMERCIAL_OFFICE", label: "Commercial Office Hub" },
                        { id: "RESTAURANT_HOSPITALITY", label: "Fine-Dining Restaurant" },
                        { id: "BOUTIQUE_HOTEL", label: "Boutique Hotel Suites" },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setWizTypology(t.id)}
                          className={`rounded-[12px] border p-3 text-left text-xs font-semibold transition ${
                            wizTypology === t.id
                              ? "border-[#FF2638] bg-[#FF2638]/15 text-white shadow-[0_0_16px_rgba(255,38,56,0.25)]"
                              : "border-white/10 bg-[#11151D] text-[#A7AFBC] hover:text-white"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Step 2: Plot Dimensions, Orientation &amp; Road Access</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Plot Front Width (ft)</label>
                      <Input type="number" value={wizWidth} onChange={(e) => setWizWidth(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Plot Depth / Length (ft)</label>
                      <Input type="number" value={wizLength} onChange={(e) => setWizLength(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Solar Orientation</label>
                      <Input value={orientation} onChange={(e) => setOrientation(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Front Road Access</label>
                      <Input value={roadAccess} onChange={(e) => setRoadAccess(e.target.value)} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { label: "5 Marla (25'×45')", w: "25", l: "45" },
                      { label: "10 Marla (35'×65')", w: "35", l: "65" },
                      { label: "1 Kanal (50'×90')", w: "50", l: "90" },
                      { label: "2 Kanal (75'×120')", w: "75", l: "120" },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setWizWidth(preset.w);
                          setWizLength(preset.l);
                        }}
                        className="rounded-lg border border-white/10 bg-[#151A23] px-2.5 py-1 text-[11px] font-medium text-[#A7AFBC] hover:border-[#FF2638] hover:text-white"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Step 3: Building Setbacks &amp; Bylaws Envelope</h3>
                  <p className="text-xs text-[#A7AFBC]">
                    Setbacks are automatically enforced by the deterministic geometry engine and checked against LDA/CDA bylaws.
                  </p>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-[12px] border border-white/10 bg-[#11151D] p-3">
                      <span className="text-[#A7AFBC] block">Front Setback</span>
                      <span className="text-sm font-bold text-white">10.0 ft (Mandatory)</span>
                    </div>
                    <div className="rounded-[12px] border border-white/10 bg-[#11151D] p-3">
                      <span className="text-[#A7AFBC] block">Rear Setback</span>
                      <span className="text-sm font-bold text-white">7.0 ft (Ventilation)</span>
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Step 4: Floors, Story Height &amp; Room Program</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Number of Floors</label>
                      <Input type="number" min={1} max={5} value={wizFloors} onChange={(e) => setWizFloors(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Floor Height (ft)</label>
                      <Input type="number" value={floorHeight} onChange={(e) => setFloorHeight(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-[#A7AFBC] block mb-1">Primary Rooms</label>
                      <Input type="number" min={2} max={10} value={wizBeds} onChange={(e) => setWizBeds(e.target.value)} />
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">Step 5: Optional Reference Plan / Survey Upload</h3>
                  <div className="flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-white/15 bg-[#11151D]/60 p-8 text-center">
                    <FileUp className="h-8 w-8 text-[#FF2638] mb-2" />
                    <div className="text-xs font-bold text-white">
                      Drop 2D CAD (.DXF / .DWG), PDF Blueprint or Plot Survey Image
                    </div>
                    <div className="mt-1 text-[11px] text-[#A7AFBC]">
                      Or proceed with AI Parametric 2D/3D Layout Generation
                    </div>
                  </div>
                </div>
              )}

              {(step === 6 || step === 7) && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-white">
                    Step {step}: Review Architectural Program &amp; Generate 3D Model
                  </h3>
                  <div className="rounded-[14px] border border-[#FF2638]/40 bg-[#FF2638]/10 p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#A7AFBC]">Project Name:</span>
                      <span className="font-bold text-white">{wizName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A7AFBC]">Typology:</span>
                      <span className="font-bold text-[#FF2638]">{wizTypology}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A7AFBC]">Plot Dimensions:</span>
                      <span className="font-bold text-white">
                        {wizWidth}&apos; × {wizLength}&apos; ({parseFloat(wizWidth || "0") * parseFloat(wizLength || "0")} sq.ft)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A7AFBC]">Storeys &amp; Program:</span>
                      <span className="font-bold text-white">
                        {wizFloors} Floors • {wizBeds} Primary Suites/Zones
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Step Navigation Buttons */}
            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <Button
                variant="outline"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
              >
                ← Previous Step
              </Button>
              <div className="flex items-center gap-2">
                {step < 7 && (
                  <Button variant="secondary" onClick={() => setStep((s) => Math.min(7, s + 1))}>
                    Next Step →
                  </Button>
                )}
                <Button onClick={onCreateProject}>
                  <Sparkles className="h-3.5 w-3.5" /> Generate Structured 3D Model
                </Button>
              </div>
            </div>
          </div>

          {/* Right Live 3D Plot/Building Preview (Section 9) */}
          <div className="lg:col-span-6 h-full">
            <LivePlotMassingPreview3D
              width={parseFloat(wizWidth) || 50}
              length={parseFloat(wizLength) || 90}
              floors={parseInt(wizFloors, 10) || 2}
              bedrooms={parseInt(wizBeds, 10) || 5}
              typology={wizTypology}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
