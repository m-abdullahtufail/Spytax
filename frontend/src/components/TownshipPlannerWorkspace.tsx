"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ProjectDetail, TownshipParcelItem } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  GitCompare,
  Layers,
  MapPin,
  Plus,
  ShieldCheck,
  Trees,
  Zap,
} from "lucide-react";

interface TownshipPlannerWorkspaceProps {
  project: ProjectDetail;
  viewMode: "SPLIT" | "3D" | "2D";
  presentationMode: boolean;
  onTownshipCommand: (payload: Record<string, unknown>, successMsg?: string) => Promise<void>;
}

export function TownshipPlannerWorkspace({
  project,
  viewMode,
  presentationMode,
  onTownshipCommand,
}: TownshipPlannerWorkspaceProps) {
  const tp = project.township_plan;
  const sched = project.township_schedule;
  const altASched = project.township_alt_a_schedule;
  const altBSched = project.township_alt_b_schedule;
  const bylaws = project.bylaw_evaluation;

  const activeAlt = tp?.active_alternative || "ALT_A_BOULEVARD";
  const allParcels = (tp?.parcels || []).filter((p) => p.alternative_key === activeAlt);

  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(
    allParcels[0]?.id || null
  );
  const [showUtilityLayer, setShowUtilityLayer] = useState<boolean>(true);
  const [filterLandUse, setFilterLandUse] = useState<string>("ALL");

  // Parcel Inspector Inputs
  const selectedParcel = allParcels.find((p) => p.id === selectedParcelId) || allParcels[0] || null;
  const [pName, setPName] = useState<string>("");
  const [pWidth, setPWidth] = useState<string>("");
  const [pDepth, setPDepth] = useState<string>("");
  const [pLandUse, setPLandUse] = useState<string>("RESIDENTIAL_PLOT");

  useEffect(() => {
    if (selectedParcel) {
      setPName(selectedParcel.name);
      setPWidth(String(selectedParcel.width));
      setPDepth(String(selectedParcel.depth));
      setPLandUse(selectedParcel.land_use);
    }
  }, [selectedParcel?.id, activeAlt]);

  // Three.js 3D Urban Massing Canvas Ref
  const mount3DRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mount3DRef.current;
    if (!container || !tp || viewMode === "2D") return;

    const w = container.clientWidth || 700;
    const h = container.clientHeight || 550;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070c18");
    scene.fog = new THREE.FogExp2("#070c18", 0.0009);

    const camera = new THREE.PerspectiveCamera(48, w / h, 1, 2500);
    const cx = tp.site_width_ft / 2;
    const cz = tp.site_depth_ft / 2;
    camera.position.set(cx + 320, 340, cz + 420);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(cx, 0, cz);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

    scene.add(new THREE.HemisphereLight("#ffffff", "#1e293b", 0.85));
    const sun = new THREE.DirectionalLight("#fef3c7", 1.3);
    sun.position.set(cx + 250, 450, cz + 200);
    sun.castShadow = true;
    scene.add(sun);

    // Base Surveyed Site Terrain Pad
    const sitePad = new THREE.Mesh(
      new THREE.BoxGeometry(tp.site_width_ft + 20, 2, tp.site_depth_ft + 20),
      new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.9 })
    );
    sitePad.position.set(cx, -1, cz);
    sitePad.receiveShadow = true;
    scene.add(sitePad);

    const pickables: THREE.Object3D[] = [];

    allParcels.forEach((p) => {
      if (p.land_use === "UTILITY_CORRIDOR" && !showUtilityLayer) return;
      if (filterLandUse !== "ALL" && p.land_use !== filterLandUse) return;

      const isSel = p.id === selectedParcel?.id;
      const extrudeH = Math.max(0.6, p.height_3d);

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(p.color_hex),
        roughness: p.land_use.includes("ROAD") ? 0.85 : 0.45,
        metalness: p.land_use === "COMMERCIAL_PLOT" ? 0.25 : 0.05,
        transparent: p.land_use === "UTILITY_CORRIDOR",
        opacity: p.land_use === "UTILITY_CORRIDOR" ? 0.78 : 1.0,
        emissive: isSel ? new THREE.Color("#f59e0b") : new THREE.Color("#000000"),
        emissiveIntensity: isSel ? 0.35 : 0.0,
      });

      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.width - 1.2, extrudeH, p.depth - 1.2), mat);
      mesh.position.set(
        p.x + p.width / 2,
        p.land_use === "UTILITY_CORRIDOR" ? 3.5 : extrudeH / 2,
        p.z + p.depth / 2
      );
      mesh.castShadow = extrudeH > 2;
      mesh.receiveShadow = true;
      mesh.userData = { parcelId: p.id };
      scene.add(mesh);
      pickables.push(mesh);

      // Add trees on Parks & Green Belts
      if (p.land_use === "PARK_OPEN_SPACE") {
        for (let tx = p.x + 18; tx < p.x + p.width - 15; tx += 32) {
          for (let tz = p.z + 18; tz < p.z + p.depth - 15; tz += 28) {
            const canopy = new THREE.Mesh(
              new THREE.SphereGeometry(6.5, 10, 8),
              new THREE.MeshStandardMaterial({ color: "#15803d", roughness: 0.7 })
            );
            canopy.position.set(tx, 9, tz);
            canopy.castShadow = true;
            scene.add(canopy);
          }
        }
      }
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (e: MouseEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: MouseEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0 && hits[0].object.userData.parcelId) {
        setSelectedParcelId(hits[0].object.userData.parcelId);
      }
    };

    renderer.domElement.addEventListener("mousedown", onDown);
    renderer.domElement.addEventListener("mouseup", onUp);

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("mousedown", onDown);
      renderer.domElement.removeEventListener("mouseup", onUp);
      renderer.dispose();
    };
  }, [tp, activeAlt, selectedParcel?.id, showUtilityLayer, filterLandUse, viewMode]);

  if (!tp || !sched) {
    return <div className="p-6 text-xs text-slate-400">Township Master Plan data not found.</div>;
  }

  const scale2D = 0.88;
  const pad2D = 32;
  const svgW = tp.site_width_ft * scale2D + pad2D * 2;
  const svgH = tp.site_depth_ft * scale2D + pad2D * 2;

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Left Sidebar: Land-Use Schedule & Alternative Switcher (FR-103, FR-104) */}
      <aside className="flex w-72 flex-col border-r border-slate-800 bg-slate-900/70 overflow-y-auto p-3 space-y-3">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Township Master Planner
            </span>
            <Badge variant="emerald">{sched.total_area_kanals} Kanals</Badge>
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            CRS: {tp.crs_epsg} • Site: {tp.site_width_ft}&apos;×{tp.site_depth_ft}&apos;
          </div>
        </div>

        {/* Layout Alternative Switcher (FR-104) */}
        <Card className="border-slate-800 bg-slate-950/90">
          <CardHeader className="p-2.5 pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs">
              <GitCompare className="h-3.5 w-3.5 text-sky-400" /> Master Plan Alternatives (FR-104)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2.5 pt-1 space-y-1.5">
            <Button
              size="sm"
              variant={activeAlt === "ALT_A_BOULEVARD" ? "default" : "outline"}
              className="w-full justify-start text-left"
              onClick={() =>
                onTownshipCommand(
                  { command: "SWITCH_ALTERNATIVE", alternative_key: "ALT_A_BOULEVARD" },
                  "Switched to Alternative A: 80' Spine Boulevard Layout"
                )
              }
            >
              Alt A: 80&apos; Spine Boulevard ({altASched?.total_residential_plots || 44} Plots)
            </Button>
            <Button
              size="sm"
              variant={activeAlt === "ALT_B_COURTYARD" ? "default" : "outline"}
              className="w-full justify-start text-left"
              onClick={() =>
                onTownshipCommand(
                  { command: "SWITCH_ALTERNATIVE", alternative_key: "ALT_B_COURTYARD" },
                  "Switched to Alternative B: Central Botanical Sanctuary Layout"
                )
              }
            >
              Alt B: Eco-Courtyard Sanctuary ({altBSched?.total_residential_plots || 24} Plots)
            </Button>
          </CardContent>
        </Card>

        {/* Deterministic Land-Use Breakdown (FR-103) */}
        <Card className="border-slate-800 bg-slate-950/90">
          <CardHeader className="p-2.5 pb-1.5">
            <CardTitle className="text-xs">Land-Use Area Schedule (FR-103)</CardTitle>
          </CardHeader>
          <CardContent className="p-2.5 pt-1 space-y-2 text-xs">
            {[
              { key: "RESIDENTIAL_PLOT", label: "Residential Plots", color: "bg-sky-400" },
              { key: "COMMERCIAL_PLOT", label: "Commercial Markaz", color: "bg-amber-400" },
              { key: "PARK_OPEN_SPACE", label: "Parks & Green Space", color: "bg-emerald-500" },
              { key: "COMMUNITY_FACILITY", label: "Mosque / School / Civic", color: "bg-purple-400" },
              { key: "ROADS_TOTAL", label: "Boulevards & Streets", color: "bg-slate-400" },
            ].map((item) => {
              const pctVal = sched.land_use_percentages[item.key] || 0;
              return (
                <div key={item.key} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-semibold text-white">{pctVal}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className={`h-full ${item.color}`} style={{ width: `${Math.min(100, pctVal)}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Layer Filters & Conceptual Utility Corridors Toggle (FR-102) */}
        <div className="space-y-1.5">
          <Button
            size="sm"
            variant={showUtilityLayer ? "secondary" : "outline"}
            className="w-full"
            onClick={() => setShowUtilityLayer((v) => !v)}
          >
            <Zap className="h-3.5 w-3.5 text-cyan-400" />
            {showUtilityLayer ? "Hide Utility Corridors (FR-102)" : "Show Utility Corridors (FR-102)"}
          </Button>
          <div className="flex flex-wrap gap-1 pt-1">
            {["ALL", "RESIDENTIAL_PLOT", "COMMERCIAL_PLOT", "PARK_OPEN_SPACE", "COMMUNITY_FACILITY"].map((lu) => (
              <button
                key={lu}
                onClick={() => setFilterLandUse(lu)}
                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                  filterLandUse === lu
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {lu === "ALL" ? "ALL ZONES" : lu.replace("_PLOT", "").replace("_OPEN_SPACE", "")}
              </button>
            ))}
          </div>
        </div>

        {/* Geometric & Infrastructure Conflicts Flagged (FR-104) */}
        {sched.conflicts.length > 0 && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-2.5 text-[11px] space-y-1">
            <div className="flex items-center gap-1 font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" /> Planning Review Flags ({sched.conflicts.length})
            </div>
            {sched.conflicts.map((c, idx) => (
              <div key={idx} className="text-amber-200/90">
                • <strong>{c.parcel_code}:</strong> {c.issue}
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Center 2D GIS Master Plan & 3D Urban Massing Viewports */}
      <main className="flex flex-1 overflow-hidden">
        {(viewMode === "SPLIT" || viewMode === "2D") && (
          <div
            className={`flex flex-col bg-slate-950 border-r border-slate-800 ${
              viewMode === "SPLIT" ? "w-1/2" : "w-full"
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                2D Site Master Plan — {activeAlt}
              </span>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Compass className="h-3.5 w-3.5 text-sky-400" /> {tp.crs_epsg}
              </span>
            </div>
            <div className="flex-1 overflow-auto flex items-center justify-center p-4">
              <svg
                width={svgW}
                height={svgH}
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="rounded-lg border border-slate-800 bg-slate-950 shadow-2xl"
              >
                <g transform={`translate(${pad2D}, ${pad2D})`}>
                  <rect
                    x={0}
                    y={0}
                    width={tp.site_width_ft * scale2D}
                    height={tp.site_depth_ft * scale2D}
                    fill="#0b1120"
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="8 4"
                  />

                  {allParcels.map((p: TownshipParcelItem) => {
                    if (p.land_use === "UTILITY_CORRIDOR" && !showUtilityLayer) return null;
                    if (filterLandUse !== "ALL" && p.land_use !== filterLandUse) return null;
                    const isSel = p.id === selectedParcel?.id;

                    return (
                      <g
                        key={p.id}
                        onClick={() => setSelectedParcelId(p.id)}
                        className="cursor-pointer hover:opacity-90"
                      >
                        <rect
                          x={p.x * scale2D}
                          y={p.z * scale2D}
                          width={p.width * scale2D}
                          height={p.depth * scale2D}
                          fill={p.color_hex}
                          fillOpacity={p.land_use === "UTILITY_CORRIDOR" ? 0.55 : isSel ? 0.85 : 0.45}
                          stroke={isSel ? "#ffffff" : p.has_conflict ? "#ef4444" : p.color_hex}
                          strokeWidth={isSel ? 2.5 : 1}
                          strokeDasharray={p.land_use === "UTILITY_CORRIDOR" ? "4 2" : undefined}
                        />
                        {p.width * scale2D > 26 && p.depth * scale2D > 18 && (
                          <text
                            x={(p.x + p.width / 2) * scale2D}
                            y={(p.z + p.depth / 2) * scale2D + 3}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize="8.5"
                            fontWeight="700"
                          >
                            {p.code}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>
          </div>
        )}

        {(viewMode === "SPLIT" || viewMode === "3D") && (
          <div className={`relative flex flex-col bg-slate-950 ${viewMode === "SPLIT" ? "w-1/2" : "w-full"}`}>
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                <Trees className="h-3.5 w-3.5 text-emerald-400" />
                3D Urban Massing, Parks & Infrastructure Corridors
              </span>
              <Badge variant="blue">Click any Plot / Block / Park</Badge>
            </div>
            <div ref={mount3DRef} className="flex-1 w-full h-full" />
          </div>
        )}
      </main>

      {/* Right Sidebar: Selected Parcel Inspector & Authority Bylaw Compliance (FR-105, FR-106) */}
      {!presentationMode && (
        <aside className="flex w-96 flex-col border-l border-slate-800 bg-slate-900/80 overflow-y-auto p-3 space-y-3">
          {selectedParcel && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant="default">{selectedParcel.code}</Badge>
                  <span className="text-xs font-bold text-amber-400">
                    {selectedParcel.calculated_area_sqft} sq.ft
                  </span>
                </div>
                <CardTitle className="mt-1">{selectedParcel.name}</CardTitle>
                <div className="text-[11px] text-slate-400">
                  {selectedParcel.block_name} • {selectedParcel.land_use_display}
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400">Parcel Name</label>
                  <Input value={pName} onChange={(e) => setPName(e.target.value)} />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Land-Use Zone Category</label>
                  <select
                    value={pLandUse}
                    onChange={(e) => setPLandUse(e.target.value)}
                    className="h-8 w-full rounded-md border border-slate-700 bg-slate-950 px-2 text-xs text-slate-100"
                  >
                    <option value="RESIDENTIAL_PLOT">Residential Plot</option>
                    <option value="COMMERCIAL_PLOT">Commercial / Markaz Plot</option>
                    <option value="PARK_OPEN_SPACE">Park / Playground / Green Belt</option>
                    <option value="COMMUNITY_FACILITY">Mosque / School / Civic Facility</option>
                    <option value="PRIMARY_ROAD">Main Boulevard / Primary Road</option>
                    <option value="UTILITY_CORRIDOR">Conceptual Utility Corridor</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400">Width (ft)</label>
                    <Input type="number" value={pWidth} onChange={(e) => setPWidth(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Depth (ft)</label>
                    <Input type="number" value={pDepth} onChange={(e) => setPDepth(e.target.value)} />
                  </div>
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    onTownshipCommand(
                      {
                        command: "UPDATE_PARCEL",
                        parcel_id: selectedParcel.id,
                        name: pName,
                        land_use: pLandUse,
                        width: parseFloat(pWidth),
                        depth: parseFloat(pDepth),
                      },
                      `Updated parcel ${selectedParcel.code} and recalculated society land-use schedule.`
                    )
                  }
                >
                  Update Parcel & Recalculate Land-Use
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    onTownshipCommand(
                      {
                        command: "CREATE_PARCEL",
                        land_use: "PARK_OPEN_SPACE",
                        name: "New Pocket Park",
                        width: 60,
                        depth: 70,
                        x: 20,
                        z: 190,
                      },
                      "Added new Pocket Park parcel to active layout."
                    )
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add New Park / Plot Parcel
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Township Authority Bylaw Checks (FR-105, FR-106) */}
          {bylaws && (
            <Card className="border-slate-800">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <ShieldCheck className="h-4 w-4" /> Authority Planning Rule Engine (FR-105)
                </CardTitle>
                <div className="text-[10px] text-slate-400">
                  {bylaws.rule_set.authority_name} • v{bylaws.rule_set.version} (Eff:{" "}
                  {bylaws.rule_set.effective_date})
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {bylaws.results.map((r) => (
                  <div
                    key={r.id}
                    className="rounded border border-slate-800 bg-slate-950 p-2 text-[11px] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-200">{r.rule_code}</span>
                      <Badge
                        variant={
                          r.status === "PASS"
                            ? "emerald"
                            : r.status === "UNVERIFIED"
                            ? "outline"
                            : "destructive"
                        }
                      >
                        {r.status}
                      </Badge>
                    </div>
                    <div className="font-medium text-slate-100">{r.rule_description}</div>
                    <div className="text-[10px] text-amber-300">
                      Measured: <strong>{r.measured_value}</strong> | Required: {r.required_threshold}
                    </div>
                    <div className="text-[10px] text-slate-400">{r.notes}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </aside>
      )}
    </div>
  );
}
