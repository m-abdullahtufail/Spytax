"use client";

import React, { useRef, useState } from "react";
import {
  LevelItem,
  MaterialItem,
  PlacedObjectItem,
  SiteItem,
  SpaceItem,
  StructuralMEPData,
} from "@/lib/api";
import { AlertTriangle, Compass, Hand, Layers, Maximize2, Ruler, Wrench } from "lucide-react";

interface FloorPlan2DProps {
  site: SiteItem;
  levels: LevelItem[];
  activeLevelNumber: number | "ALL";
  materials: MaterialItem[];
  structuralMep?: StructuralMEPData;
  showStructuralMep?: boolean;
  onToggleStructuralMep?: () => void;
  selectedSpaceId: string | null;
  selectedObjectId: string | null;
  onSelectSpace: (spaceId: string) => void;
  onSelectObject: (objectId: string, spaceId: string | null) => void;
  onMoveObjectCommit?: (objectId: string, newX: number, newZ: number) => void;
  onResizeRoomCommit?: (space: SpaceItem, newWidth: number, newDepth: number) => void;
  onConvertTo3D?: () => void;
  units: string;
}

export function FloorPlan2D({
  site,
  levels,
  activeLevelNumber,
  materials,
  structuralMep,
  showStructuralMep = false,
  onToggleStructuralMep,
  selectedSpaceId,
  selectedObjectId,
  onSelectSpace,
  onSelectObject,
  onMoveObjectCommit,
  onResizeRoomCommit,
  onConvertTo3D,
  units,
}: FloorPlan2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingObj, setDraggingObj] = useState<{
    id: string;
    x: number;
    z: number;
  } | null>(null);
  const [resizingSpace, setResizingSpace] = useState<{
    space: SpaceItem;
    width: number;
    depth: number;
  } | null>(null);
  const [showBlueprintUnderlay, setShowBlueprintUnderlay] = useState<boolean>(false);
  const [underlayOpacity, setUnderlayOpacity] = useState<number>(0.45);
  const [measureMode, setMeasureMode] = useState<boolean>(false);
  const [measurePts, setMeasurePts] = useState<Array<{ x: number; z: number }>>([]);

  const targetLevel =
    activeLevelNumber === "ALL"
      ? levels.find((l) => l.level_number === 0) || levels[0]
      : levels.find((l) => l.level_number === activeLevelNumber) || levels[0];

  if (!targetLevel) {
    return <div className="p-6 text-xs text-slate-400">No floor plan level available.</div>;
  }

  const matMap = new Map(materials.map((m) => [m.id, m]));
  const padding = 48;
  const scale = 11.5; // pixels per foot
  const svgWidth = site.width * scale + padding * 2;
  const svgHeight = site.length * scale + padding * 2;

  const clientToPlotCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, z: 0 };
    const rect = svg.getBoundingClientRect();
    const px = clientX - rect.left - padding;
    const py = clientY - rect.top - padding;
    // Snap to 0.5 ft grid (FR-063)
    const snap = (v: number) => Math.round(v * 2) / 2;
    return {
      x: Math.max(1, Math.min(site.width - 1, snap(px / scale))),
      z: Math.max(1, Math.min(site.length - 1, snap(py / scale))),
    };
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingObj) {
      const pt = clientToPlotCoords(e.clientX, e.clientY);
      setDraggingObj({ ...draggingObj, x: pt.x, z: pt.z });
    } else if (resizingSpace) {
      const pt = clientToPlotCoords(e.clientX, e.clientY);
      const nw = Math.max(5.0, Math.round((pt.x - resizingSpace.space.x) * 2) / 2);
      const nd = Math.max(5.0, Math.round((pt.z - resizingSpace.space.z) * 2) / 2);
      setResizingSpace({ ...resizingSpace, width: nw, depth: nd });
    }
  };

  const handleSvgMouseUp = () => {
    if (draggingObj) {
      onMoveObjectCommit?.(draggingObj.id, draggingObj.x, draggingObj.z);
      setDraggingObj(null);
    }
    if (resizingSpace) {
      onResizeRoomCommit?.(resizingSpace.space, resizingSpace.width, resizingSpace.depth);
      setResizingSpace(null);
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-[#080A0F] overflow-hidden select-none">
      {/* Top 2D Plan Header Bar */}
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0D1017]/95 px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-[#FF2638]" />
          <span className="font-semibold text-white">
            2D Architectural Plan — {targetLevel.name} (Elev: +{targetLevel.elevation}{units})
          </span>
          <span className="rounded bg-[#151A23] border border-white/10 px-1.5 py-0.5 text-[10px] text-[#A7AFBC]">
            Plot: {site.width}{units} × {site.length}{units} ({site.plot_area} sq.{units})
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-[#A7AFBC]">
          {onConvertTo3D && (
            <button
              onClick={onConvertTo3D}
              className="flex items-center gap-1 rounded-[8px] bg-[#FF2638] px-2.5 py-1 text-[11px] font-semibold text-white shadow-[0_0_16px_rgba(255,38,56,0.4)] hover:bg-[#e01e2f] transition"
            >
              Convert to 3D →
            </button>
          )}
          {onToggleStructuralMep && (
            <button
              onClick={onToggleStructuralMep}
              className={`flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[10px] font-semibold border transition ${
                showStructuralMep
                  ? "border-[#FF2638] bg-[#FF2638]/20 text-white"
                  : "border-white/10 bg-[#151A23] text-[#A7AFBC]"
              }`}
            >
              <Wrench className="h-3 w-3 text-[#FF2638]" />
              {showStructuralMep ? "MEP & Structural: ON" : "MEP & Structural"}
            </button>
          )}
          <button
            onClick={() => setShowBlueprintUnderlay((v) => !v)}
            className={`flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[10px] font-semibold border transition ${
              showBlueprintUnderlay
                ? "border-[#F5B84B] bg-[#F5B84B]/20 text-[#F5B84B]"
                : "border-white/10 bg-[#151A23] text-[#A7AFBC]"
            }`}
          >
            {showBlueprintUnderlay ? "CAD Underlay: ON" : "Source Plan Overlay"}
          </button>
          <button
            onClick={() => {
              setMeasureMode((m) => !m);
              setMeasurePts([]);
            }}
            className={`flex items-center gap-1 rounded-[8px] px-2 py-0.5 text-[10px] font-semibold border transition ${
              measureMode
                ? "border-[#35D07F] bg-[#35D07F]/20 text-[#35D07F]"
                : "border-white/10 bg-[#151A23] text-[#A7AFBC]"
            }`}
          >
            <Ruler className="h-3 w-3 text-[#35D07F]" />
            {measureMode ? "Click 2 Points" : "Scale Ruler"}
          </button>
          <span className="flex items-center gap-1 text-white">
            <Compass className="h-3.5 w-3.5 text-[#FF2638]" /> N {site.orientation_deg}°
          </span>
        </div>
      </div>

      {/* Main SVG Blueprint Viewport */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-[radial-gradient(#1A202A_1px,transparent_1px)] [background-size:16px_16px]">
        <svg
          ref={svgRef}
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          onMouseMove={handleSvgMouseMove}
          onMouseUp={handleSvgMouseUp}
          onMouseLeave={handleSvgMouseUp}
          onClick={(e) => {
            if (measureMode) {
              const pt = clientToPlotCoords(e.clientX, e.clientY);
              setMeasurePts((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
            }
          }}
          className="rounded-lg border border-slate-800 bg-slate-950/95 shadow-2xl"
        >
          <defs>
            <pattern id="grid" width={scale * 5} height={scale * 5} patternUnits="userSpaceOnUse">
              <path
                d={`M ${scale * 5} 0 L 0 0 0 ${scale * 5}`}
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.75"
              />
            </pattern>
            {/* Architectural 2D Floor Surface Texture Patterns */}
            <pattern id="tex-marble" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
              <path d="M 0 12 Q 18 24 44 8 M 10 44 Q 26 28 44 36" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            </pattern>
            <pattern id="tex-wood" width="36" height="12" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="36" y2="0" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
              <line x1="18" y1="0" x2="18" y2="6" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
              <line x1="0" y1="6" x2="36" y2="6" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
              <line x1="32" y1="6" x2="32" y2="12" stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
            </pattern>
            <pattern id="tex-tile" width="22" height="22" patternUnits="userSpaceOnUse">
              <path d="M 22 0 L 0 0 0 22" fill="none" stroke="rgba(15,23,42,0.45)" strokeWidth="1.2" />
            </pattern>
            <pattern id="tex-grass" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 3 12 L 5 7 M 9 14 L 11 9 M 13 6 L 14 2" stroke="rgba(134,239,172,0.35)" strokeWidth="1.1" />
            </pattern>
          </defs>

          <rect width={svgWidth} height={svgHeight} fill="url(#grid)" />

          {/* Top Dimension Callout (Plot Width) */}
          <g transform={`translate(${padding}, ${padding - 20})`}>
            <line x1={0} y1={0} x2={site.width * scale} y2={0} stroke="#38bdf8" strokeWidth={1.2} />
            <line x1={0} y1={-5} x2={0} y2={5} stroke="#38bdf8" strokeWidth={1.5} />
            <line
              x1={site.width * scale}
              y1={-5}
              x2={site.width * scale}
              y2={5}
              stroke="#38bdf8"
              strokeWidth={1.5}
            />
            <text
              x={(site.width * scale) / 2}
              y={-6}
              textAnchor="middle"
              fill="#38bdf8"
              fontSize="11"
              fontWeight="600"
            >
              PLOT WIDTH: {site.width} {units}
            </text>
          </g>

          {/* Left Dimension Callout (Plot Length) */}
          <g transform={`translate(${padding - 20}, ${padding})`}>
            <line x1={0} y1={0} x2={0} y2={site.length * scale} stroke="#38bdf8" strokeWidth={1.2} />
            <line x1={-5} y1={0} x2={5} y2={0} stroke="#38bdf8" strokeWidth={1.5} />
            <line
              x1={-5}
              y1={site.length * scale}
              x2={5}
              y2={site.length * scale}
              stroke="#38bdf8"
              strokeWidth={1.5}
            />
            <text
              x={-10}
              y={(site.length * scale) / 2}
              textAnchor="middle"
              fill="#38bdf8"
              fontSize="11"
              fontWeight="600"
              transform={`rotate(-90, -10, ${(site.length * scale) / 2})`}
            >
              PLOT DEPTH: {site.length} {units}
            </text>
          </g>

          {/* Plot Site Boundary */}
          <g transform={`translate(${padding}, ${padding})`}>
            <rect
              x={0}
              y={0}
              width={site.width * scale}
              height={site.length * scale}
              fill="#0f172a"
              stroke="#64748b"
              strokeWidth={2}
              strokeDasharray="6 3"
            />

            {/* Setback Dashed Envelope */}
            <rect
              x={site.setback_left * scale}
              y={site.setback_front * scale}
              width={Math.max(10, (site.width - site.setback_left - site.setback_right) * scale)}
              height={Math.max(10, (site.length - site.setback_front - site.setback_rear) * scale)}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={1}
              strokeDasharray="4 4"
              opacity={0.45}
            />

            {/* Rooms / Spaces */}
            {targetLevel.spaces.map((space: SpaceItem) => {
              const isSelected = space.id === selectedSpaceId;
              const isResizingThis = resizingSpace?.space.id === space.id;
              const dispW = isResizingThis ? resizingSpace.width : space.width;
              const dispD = isResizingThis ? resizingSpace.depth : space.depth;
              const dispArea = Math.round(dispW * dispD * 10) / 10;

              const floorMat = matMap.get(space.floor_material_id);
              const rx = space.x * scale;
              const ry = space.z * scale;
              const rw = dispW * scale;
              const rh = dispD * scale;

              return (
                <g
                  key={space.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSpace(space.id);
                  }}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <rect
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    fill={floorMat?.color_hex || "#1e293b"}
                    fillOpacity={isSelected ? 0.56 : 0.34}
                    stroke={isSelected ? "#FF2638" : space.uncertainty_flag ? "#F5B84B" : "#cbd5e1"}
                    strokeWidth={isSelected ? 3.4 : 2}
                  />
                  {/* Architectural Surface Texture Pattern Overlay */}
                  <rect
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    fill={
                      floorMat?.category === "WOOD"
                        ? "url(#tex-wood)"
                        : floorMat?.category === "FLOOR_TILE"
                        ? "url(#tex-tile)"
                        : floorMat?.category === "EXTERIOR"
                        ? "url(#tex-grass)"
                        : "url(#tex-marble)"
                    }
                    pointerEvents="none"
                  />

                  {/* Door Arc Indicator on North Wall */}
                  {space.room_type !== "OUTDOOR" && space.room_type !== "PARKING" && (
                    <path
                      d={`M ${rx + rw * 0.42} ${ry} A ${rw * 0.14} ${rw * 0.14} 0 0 1 ${
                        rx + rw * 0.56
                      } ${ry + rw * 0.14} L ${rx + rw * 0.42} ${ry}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1.3}
                    />
                  )}

                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 - 8}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={Math.max(9, Math.min(12, rw / 12))}
                    fontWeight="700"
                  >
                    {space.name}
                  </text>

                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 + 7}
                    textAnchor="middle"
                    fill="#fcd34d"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {dispW}&apos; × {dispD}&apos; ({dispArea} sq.{units})
                  </text>

                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 + 20}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="8.5"
                  >
                    {floorMat?.name || space.floor_material_id}
                  </text>

                  {/* Interactive Bottom-Right Corner Resize Handle for Selected Room */}
                  {isSelected && onResizeRoomCommit && (
                    <g
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setResizingSpace({ space, width: space.width, depth: space.depth });
                      }}
                      className="cursor-nwse-resize"
                    >
                      <rect
                        x={rx + rw - 6}
                        y={ry + rh - 6}
                        width={12}
                        height={12}
                        rx={2}
                        fill="#f59e0b"
                        stroke="#020617"
                        strokeWidth={1.5}
                      />
                    </g>
                  )}

                  {space.uncertainty_flag && (
                    <g transform={`translate(${rx + rw - 20}, ${ry + 6})`}>
                      <circle cx={7} cy={7} r={7} fill="#ea580c" />
                      <text x={7} y={10.5} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">
                        !
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Placed Objects (Draggable in 2D Plan) */}
            {targetLevel.placed_objects.map((obj: PlacedObjectItem) => {
              const isObjSelected = obj.id === selectedObjectId;
              const isDraggingThis = draggingObj?.id === obj.id;
              const curX = isDraggingThis ? draggingObj.x : obj.x;
              const curZ = isDraggingThis ? draggingObj.z : obj.z;

              const ox = (curX - obj.width / 2) * scale;
              const oy = (curZ - obj.depth / 2) * scale;
              const ow = obj.width * scale;
              const oh = obj.depth * scale;
              const cx = curX * scale;
              const cy = curZ * scale;

              return (
                <g
                  key={obj.id}
                  transform={`rotate(${obj.rotation_y}, ${cx}, ${cy})`}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onSelectObject(obj.id, obj.space);
                    if (onMoveObjectCommit) {
                      setDraggingObj({ id: obj.id, x: obj.x, z: obj.z });
                    }
                  }}
                  className="cursor-move"
                >
                  <rect
                    x={ox}
                    y={oy}
                    width={ow}
                    height={oh}
                    rx={3}
                    fill={obj.color_hex || "#a8a29e"}
                    fillOpacity={isDraggingThis ? 0.95 : 0.85}
                    stroke={isObjSelected ? "#38bdf8" : "#0f172a"}
                    strokeWidth={isObjSelected ? 2.5 : 1.2}
                  />
                  <text
                    x={cx}
                    y={cy + 3}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="8"
                    fontWeight="600"
                    style={{ textShadow: "0px 1px 2px #000" }}
                  >
                    {obj.name.slice(0, 14)}
                  </text>
                </g>
              );
            })}

            {/* Source Architectural CAD Underlay Overlay (FR-024) */}
            {showBlueprintUnderlay && (
              <g opacity={underlayOpacity} pointerEvents="none">
                <rect
                  x={0}
                  y={0}
                  width={site.width * scale}
                  height={site.length * scale}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={3}
                />
                {targetLevel.spaces.map((sp) => (
                  <g key={`cad-${sp.id}`}>
                    <rect
                      x={sp.x * scale - 2}
                      y={sp.z * scale - 2}
                      width={sp.width * scale + 4}
                      height={sp.depth * scale + 4}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={1.5}
                      strokeDasharray="6 2"
                    />
                    <line
                      x1={sp.x * scale}
                      y1={(sp.z + sp.depth / 2) * scale}
                      x2={(sp.x + sp.width) * scale}
                      y2={(sp.z + sp.depth / 2) * scale}
                      stroke="#38bdf8"
                      strokeWidth={0.8}
                      strokeDasharray="2 2"
                    />
                  </g>
                ))}
                <text x={8} y={site.length * scale - 8} fill="#38bdf8" fontSize="9" fontWeight="bold">
                  SOURCE DRAWING UNDERLAY: DHA_Plot142_Calibrated_v2.pdf (16.0 px/{units})
                </text>
              </g>
            )}

            {/* Structural Columns, Beams & MEP Services Overlay (Phase 4) */}
            {showStructuralMep && structuralMep && (
              <g pointerEvents="none">
                {structuralMep.structural_beams
                  .filter((b) => b.level_number === targetLevel.level_number)
                  .map((bm) => (
                    <line
                      key={bm.id}
                      x1={bm.x1 * scale}
                      y1={bm.z1 * scale}
                      x2={bm.x2 * scale}
                      y2={bm.z2 * scale}
                      stroke="#f43f5e"
                      strokeWidth={2.5}
                      strokeDasharray="5 3"
                    />
                  ))}
                {structuralMep.mep_lines
                  .filter((l) => l.level_number === targetLevel.level_number)
                  .map((ln) => (
                    <line
                      key={ln.id}
                      x1={ln.x1 * scale}
                      y1={ln.z1 * scale}
                      x2={ln.x2 * scale}
                      y2={ln.z2 * scale}
                      stroke={ln.color_hex}
                      strokeWidth={2}
                      strokeDasharray="3 2"
                    />
                  ))}
                {structuralMep.structural_columns
                  .filter((c) => c.level_number === targetLevel.level_number)
                  .map((col) => (
                    <rect
                      key={col.id}
                      x={(col.x - 0.55) * scale}
                      y={(col.z - 0.55) * scale}
                      width={1.1 * scale}
                      height={1.1 * scale}
                      fill="#f43f5e"
                      stroke="#ffffff"
                      strokeWidth={1}
                    />
                  ))}
                {structuralMep.mep_nodes
                  .filter((n) => n.level_number === targetLevel.level_number)
                  .map((nd) => (
                    <g key={nd.id} transform={`translate(${nd.x * scale}, ${nd.z * scale})`}>
                      <circle r={6} fill={nd.color_hex} stroke="#020617" strokeWidth={1.5} />
                      <text y={3} textAnchor="middle" fill="#020617" fontSize="7" fontWeight="900">
                        {nd.discipline[0]}
                      </text>
                    </g>
                  ))}
              </g>
            )}

            {/* 2-Point Scale Calibration Ruler Overlay (FR-022) */}
            {measurePts.length > 0 && (
              <g pointerEvents="none">
                {measurePts.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x * scale}
                    cy={pt.z * scale}
                    r={5}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                ))}
                {measurePts.length === 2 && (
                  <>
                    <line
                      x1={measurePts[0].x * scale}
                      y1={measurePts[0].z * scale}
                      x2={measurePts[1].x * scale}
                      y2={measurePts[1].z * scale}
                      stroke="#10b981"
                      strokeWidth={2.5}
                    />
                    <rect
                      x={((measurePts[0].x + measurePts[1].x) / 2) * scale - 44}
                      y={((measurePts[0].z + measurePts[1].z) / 2) * scale - 12}
                      width={88}
                      height={18}
                      rx={4}
                      fill="#064e3b"
                      stroke="#10b981"
                    />
                    <text
                      x={((measurePts[0].x + measurePts[1].x) / 2) * scale}
                      y={((measurePts[0].z + measurePts[1].z) / 2) * scale + 1}
                      textAnchor="middle"
                      fill="#ecfdf5"
                      fontSize="9.5"
                      fontWeight="bold"
                    >
                      {Math.hypot(
                        measurePts[1].x - measurePts[0].x,
                        measurePts[1].z - measurePts[0].z
                      ).toFixed(2)}{" "}
                      {units}
                    </text>
                  </>
                )}
              </g>
            )}

            <text
              x={(site.width * scale) / 2}
              y={-8}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              letterSpacing="2"
            >
              ▲ STREET / FRONT ROAD ACCESS ▲
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom 2D Legend & Status */}
      <div className="flex items-center justify-between border-t border-slate-800/80 bg-slate-900/90 px-3 py-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-400/30" /> Selected Room (Drag Corner to Resize)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-sky-400 bg-sky-400/40" /> Drag Furniture to Reposition
          </span>
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3 w-3 text-orange-400" /> AI Detection Review Flag (FR-025)
          </span>
        </div>
        <span className="flex items-center gap-1 text-slate-300">
          <Hand className="h-3 w-3 text-amber-400" /> Interactive 2D CAD Drag & Corner Resize Enabled
        </span>
      </div>
    </div>
  );
}
