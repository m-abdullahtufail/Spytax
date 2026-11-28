"use client";

import React, { useEffect, useState } from "react";

/**
 * Reusable Glass Panel & Glass Button (Sections 3, 5, 32)
 */
export function GlassPanel({
  children,
  className = "",
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={`rounded-[16px] border ${
        glow
          ? "border-[#FF2638]/55 shadow-[0_0_28px_rgba(255,38,56,0.28)]"
          : "border-white/[0.08] shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
      } bg-[#0D1017]/75 backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

export function GlassButton({
  children,
  active = false,
  onClick,
  title,
  className = "",
  disabled = false,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  title?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={title}
      className={`inline-flex items-center justify-center gap-1.5 rounded-[9px] border px-2.5 py-1.5 text-xs font-medium transition-all duration-200 disabled:opacity-40 ${
        active
          ? "border-[#FF2638] bg-[#FF2638]/20 text-white shadow-[0_0_18px_rgba(255,38,56,0.45)]"
          : "border-white/[0.08] bg-[#11151D]/80 text-[#A7AFBC] hover:border-white/20 hover:bg-[#151A23] hover:text-white"
      } ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Section 27: LoadingArchitecture
 * Animated wireframe building, floor slabs appearing, walls rising, red scanning laser, geometry nodes & progress %.
 */
export function LoadingArchitecture({
  message = "Synchronizing Structured 3D Model...",
}: {
  message?: string;
}) {
  const [progress, setProgress] = useState(38);
  const [stageIndex, setStageIndex] = useState(0);

  const stages = [
    "Analyzing site & floor plan geometry",
    "Synthesizing parametric room adjacency graph",
    "Extruding structural slabs, walls & openings",
    "Compiling multi-channel PBR textures & lighting",
    "3D Architectural Scene Ready",
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((p) => (p >= 96 ? 64 : p + 7));
      setStageIndex((s) => (s + 1) % stages.length);
    }, 550);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#05070B] text-white select-none">
      <div className="relative flex h-64 w-80 items-center justify-center overflow-hidden rounded-[22px] border border-white/10 bg-[#080A0F] shadow-[0_0_60px_rgba(255,38,56,0.18)]">
        {/* Background Perspective Architectural Grid */}
        <svg viewBox="0 0 320 240" className="h-full w-full">
          <defs>
            <linearGradient id="wireGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF2638" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.35" />
            </linearGradient>
            <radialGradient id="floorGlow" cx="50%" cy="55%" r="50%">
              <stop offset="0%" stopColor="#FF2638" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#05070B" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="160" cy="135" r="110" fill="url(#floorGlow)" />

          {/* Isometric Site Grid Lines */}
          <g stroke="rgba(255,255,255,0.07)" strokeWidth="1">
            <line x1="30" y1="165" x2="160" y2="215" />
            <line x1="70" y1="145" x2="200" y2="195" />
            <line x1="110" y1="125" x2="240" y2="175" />
            <line x1="150" y1="105" x2="280" y2="155" />
            <line x1="290" y1="165" x2="160" y2="215" />
            <line x1="250" y1="145" x2="120" y2="195" />
            <line x1="210" y1="125" x2="80" y2="175" />
          </g>

          {/* Ground Floor Slab */}
          <polygon
            points="160,192 78,156 160,122 242,156"
            fill="rgba(255,38,56,0.12)"
            stroke="#FF2638"
            strokeWidth="1.8"
          />

          {/* Rising Wireframe Columns & Walls */}
          <g stroke="url(#wireGlow)" strokeWidth="1.5" fill="rgba(255,255,255,0.03)">
            <polygon points="78,156 78,96 160,132 160,192" />
            <polygon points="242,156 242,96 160,132 160,192" />
            {/* Second Story Cantilever Mass */}
            <polygon
              points="160,132 68,92 152,58 248,94"
              fill="rgba(255,38,56,0.18)"
              stroke="#FF2638"
              strokeWidth="2"
            />
            <polygon points="68,92 68,54 160,92 160,132" />
            <polygon points="248,94 248,56 160,92 160,132" />
            {/* Roof Slab */}
            <polygon
              points="160,92 68,54 152,24 248,56"
              fill="rgba(255,255,255,0.08)"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>

          {/* Glowing Geometry Nodes */}
          {[
            [160, 192],
            [78, 156],
            [242, 156],
            [160, 132],
            [68, 92],
            [248, 94],
            [160, 92],
            [152, 24],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.5"
              fill="#FF2638"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          ))}
        </svg>

        {/* Animated Red Laser Scanning Line */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#FF2638]/25 to-transparent animate-scanline" />
      </div>

      <div className="mt-6 flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#FF2638] animate-ping" />
        <span className="text-sm font-bold tracking-wide text-white">{message}</span>
        <span className="rounded-md bg-[#FF2638]/20 border border-[#FF2638]/40 px-2 py-0.5 text-xs font-bold text-[#FF2638]">
          {progress}%
        </span>
      </div>
      <div className="mt-1.5 text-xs text-[#A7AFBC]">{stages[stageIndex]}</div>

      {/* Progress Bar */}
      <div className="mt-4 h-1.5 w-72 overflow-hidden rounded-full bg-[#11151D] border border-white/10">
        <div
          className="h-full bg-gradient-to-r from-[#C91528] to-[#FF2638] transition-all duration-500 shadow-[0_0_14px_#FF2638]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

/**
 * High-Detail Architectural 3D Perspective Render Thumbnail (Sections 7, 8, 18, 19, 32, 34)
 * Generates a cinematic dark/red/warm-lit architectural render tailored to project typology or style.
 */
export function ArchitecturalThumbnail({
  variant = "RESIDENTIAL",
  styleLabel = "Modern",
  floors = 2,
  className = "h-44 w-full",
}: {
  variant?: "RESIDENTIAL" | "COMMERCIAL" | "TOWNSHIP" | "INTERIOR" | "EXTERIOR";
  styleLabel?: string;
  floors?: number;
  className?: string;
}) {
  const isTownship = variant === "TOWNSHIP";
  const isInterior = variant === "INTERIOR";

  return (
    <div
      className={`relative overflow-hidden bg-[#080A0F] select-none group ${className}`}
    >
      <svg
        viewBox="0 0 400 220"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
      >
        <defs>
          <linearGradient id={`sky_${variant}_${styleLabel}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#05070B" />
            <stop offset="55%" stopColor="#0D1322" />
            <stop offset="100%" stopColor="#161B26" />
          </linearGradient>
          <radialGradient id="warmInteriorGlow" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#F5B84B" stopOpacity="0.65" />
            <stop offset="65%" stopColor="#FF2638" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#05070B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="poolReflect" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#F5B84B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#05070B" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Cinematic Night/Dusk Sky */}
        <rect width="400" height="220" fill={`url(#sky_${variant}_${styleLabel})`} />
        <circle cx="210" cy="125" r="130" fill="url(#warmInteriorGlow)" />

        {/* Subtle Architectural Grid Horizon */}
        <line x1="0" y1="168" x2="400" y2="168" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

        {isTownship ? (
          /* Aerial 3D Township Masterplan Visualization */
          <g>
            <polygon points="30,185 195,110 375,165 205,215" fill="#0F1722" stroke="#35D07F" strokeWidth="1.2" />
            {/* Arterial Spine Road with Red Glow */}
            <line x1="75" y1="195" x2="320" y2="132" stroke="#FF2638" strokeWidth="4" strokeOpacity="0.75" />
            {/* 3D Massing Blocks */}
            {[
              [110, 148, 26, 22, "#35D07F"],
              [148, 138, 28, 28, "#38bdf8"],
              [192, 125, 32, 36, "#F5B84B"],
              [240, 142, 30, 26, "#FF2638"],
              [155, 168, 34, 20, "#e2e8f0"],
              [205, 158, 36, 28, "#38bdf8"],
            ].map(([bx, by, bw, bh, col], i) => (
              <g key={i}>
                <rect
                  x={Number(bx)}
                  y={Number(by) - Number(bh)}
                  width={Number(bw)}
                  height={Number(bh)}
                  rx="2"
                  fill="#151A23"
                  stroke={String(col)}
                  strokeWidth="1.3"
                />
                <rect
                  x={Number(bx) + 4}
                  y={Number(by) - Number(bh) + 5}
                  width={Number(bw) - 8}
                  height="4"
                  fill={String(col)}
                  fillOpacity="0.6"
                />
              </g>
            ))}
          </g>
        ) : isInterior ? (
          /* Realistic 3D Interior Perspective Room Render */
          <g>
            {/* Room Perspective Walls & Floor */}
            <polygon points="0,0 400,0 320,55 80,55" fill="#0B0E15" />
            <polygon points="0,220 400,220 320,155 80,155" fill="#171B24" />
            <polygon points="0,0 80,55 80,155 0,220" fill="#10141D" />
            <polygon points="400,0 320,55 320,155 400,220" fill="#10141D" />
            <rect x="80" y="55" width="240" height="100" fill="#151A24" stroke="rgba(255,255,255,0.12)" />
            {/* Panoramic Window with Warm Sunset Light */}
            <rect x="115" y="68" width="170" height="72" fill="rgba(245,184,75,0.18)" stroke="#F5B84B" strokeWidth="1.4" />
            <line x1="200" y1="68" x2="200" y2="140" stroke="#151A24" strokeWidth="3" />
            {/* Designer Halo Chandelier */}
            <line x1="200" y1="20" x2="200" y2="48" stroke="#F5B84B" strokeWidth="1.5" />
            <ellipse cx="200" cy="50" rx="34" ry="6" fill="none" stroke="#F5B84B" strokeWidth="2.5" />
            {/* Luxury Sectional Sofa & Marble Table */}
            <rect x="110" y="136" width="180" height="26" rx="4" fill="#262C3A" stroke="rgba(255,255,255,0.18)" />
            <rect x="150" y="166" width="100" height="14" rx="2" fill="#E2E8F0" />
            <line x1="80" y1="55" x2="320" y2="55" stroke="#FF2638" strokeWidth="1.5" strokeOpacity="0.7" />
          </g>
        ) : (
          /* Modern Cantilevered 3D Architectural Villa Render */
          <g>
            {/* Ground Lawn & Reflecting Pool */}
            <polygon points="0,168 400,168 400,220 0,220" fill="#090D14" />
            <polygon points="150,176 355,176 385,212 115,212" fill="url(#poolReflect)" stroke="rgba(255,255,255,0.15)" />

            {/* Ground Story Travertine & Glass Volume */}
            <rect x="78" y="114" width="235" height="54" fill="#161B24" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
            {/* Warm Lit Floor-to-Ceiling Glazing */}
            <rect x="122" y="120" width="172" height="44" fill="rgba(245,184,75,0.28)" stroke="#F5B84B" strokeWidth="1.2" />
            <line x1="178" y1="120" x2="178" y2="164" stroke="#0D1017" strokeWidth="3" />
            <line x1="236" y1="120" x2="236" y2="164" stroke="#0D1017" strokeWidth="3" />

            {/* Upper Cantilevered Volume */}
            {floors >= 2 && (
              <g>
                <rect x="62" y="62" width="268" height="52" fill="#1E2532" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
                {/* Cantilever Overhang Red Accent LED Strip */}
                <line x1="62" y1="114" x2="330" y2="114" stroke="#FF2638" strokeWidth="2.2" />
                {/* Upper Glazing */}
                <rect x="92" y="70" width="145" height="36" fill="rgba(245,184,75,0.34)" stroke="#F5B84B" strokeWidth="1.1" />
                {/* Vertical Timber Louver Screen */}
                {[252, 260, 268, 276, 284, 292, 300].map((lx) => (
                  <line key={lx} x1={lx} y1="66" x2={lx} y2="110" stroke="#C89B6E" strokeWidth="2.2" />
                ))}
                {/* Flat Roof Overhang Slab */}
                <rect x="52" y="54" width="288" height="8" fill="#E2E8F0" />
              </g>
            )}

            {/* Architectural Cypress / Olive Trees */}
            <circle cx="52" cy="142" r="20" fill="#143325" stroke="#35D07F" strokeWidth="0.8" />
            <circle cx="354" cy="138" r="24" fill="#143325" stroke="#35D07F" strokeWidth="0.8" />
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070B] via-transparent to-transparent opacity-80" />
    </div>
  );
}

/**
 * Realistic 3D Studio Preview Thumbnail for Furniture, Lighting & Architectural Assets (Sections 14 & 15)
 */
export function AssetPreviewRender({
  primitive = "SOFA",
  colorHex = "#8C6D53",
  category = "FURNITURE",
  className = "h-28 w-full",
}: {
  primitive?: string;
  colorHex?: string;
  category?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-[12px] bg-[radial-gradient(circle_at_50%_35%,#1E2534_0%,#080A0F_85%)] border border-white/[0.06] ${className}`}
    >
      <svg viewBox="0 0 160 110" className="h-full w-full">
        {/* Soft Studio Floor Shadow */}
        <ellipse cx="80" cy="88" rx="48" ry="11" fill="rgba(0,0,0,0.65)" />
        <ellipse cx="80" cy="88" rx="34" ry="6" fill="rgba(255,38,56,0.12)" />

        {primitive === "SOFA" ? (
          <g>
            <rect x="28" y="42" width="104" height="24" rx="6" fill={colorHex} stroke="rgba(255,255,255,0.22)" />
            <rect x="24" y="54" width="112" height="24" rx="5" fill={colorHex} stroke="rgba(255,255,255,0.3)" />
            <rect x="28" y="64" width="34" height="22" rx="4" fill={colorHex} stroke="#FFFFFF" strokeOpacity="0.25" />
            <rect x="42" y="46" width="18" height="12" rx="3" fill="#E2E8F0" />
            <rect x="98" y="46" width="18" height="12" rx="3" fill="#E2E8F0" />
          </g>
        ) : primitive === "BED" ? (
          <g>
            <rect x="34" y="28" width="92" height="24" rx="4" fill="#4E3524" stroke="rgba(255,255,255,0.2)" />
            <rect x="38" y="48" width="84" height="34" rx="5" fill="#F1F5F9" />
            <rect x="38" y="60" width="84" height="24" rx="5" fill={colorHex} />
            <rect x="48" y="44" width="26" height="10" rx="3" fill="#FFFFFF" />
            <rect x="86" y="44" width="26" height="10" rx="3" fill="#FFFFFF" />
          </g>
        ) : primitive === "DINING_TABLE" || primitive === "DESK" || primitive === "KITCHEN_ISLAND" ? (
          <g>
            <polygon points="26,52 80,38 134,52 80,66" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
            <rect x="44" y="56" width="8" height="30" fill="#4E3524" />
            <rect x="108" y="56" width="8" height="30" fill="#4E3524" />
            <rect x="64" y="58" width="32" height="26" rx="2" fill={colorHex} opacity="0.85" />
          </g>
        ) : primitive === "LAMP" || category === "LIGHTING" ? (
          <g>
            <circle cx="80" cy="54" r="32" fill="rgba(245,184,75,0.22)" />
            <line x1="80" y1="10" x2="80" y2="46" stroke="#F5B84B" strokeWidth="2" />
            <ellipse cx="80" cy="50" rx="34" ry="10" fill="none" stroke="#F5B84B" strokeWidth="4" />
            <ellipse cx="80" cy="50" rx="34" ry="10" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
          </g>
        ) : primitive === "TREE" ? (
          <g>
            <rect x="75" y="58" width="10" height="28" fill="#5C3A21" />
            <circle cx="80" cy="44" r="24" fill="#2E7D32" stroke="#35D07F" strokeWidth="1.2" />
            <circle cx="68" cy="50" r="16" fill="#1B5E20" />
            <circle cx="92" cy="48" r="16" fill="#388E3C" />
          </g>
        ) : primitive === "CAR" ? (
          <g>
            <rect x="28" y="54" width="104" height="22" rx="6" fill={colorHex} stroke="rgba(255,255,255,0.3)" />
            <polygon points="46,54 62,36 104,36 118,54" fill="#1E293B" stroke="rgba(255,255,255,0.3)" />
            <circle cx="50" cy="78" r="10" fill="#090D16" stroke="#94A3B8" strokeWidth="3" />
            <circle cx="110" cy="78" r="10" fill="#090D16" stroke="#94A3B8" strokeWidth="3" />
          </g>
        ) : (
          <g>
            <polygon points="40,68 80,48 120,68 80,88" fill={colorHex} stroke="#FF2638" strokeWidth="1.5" />
            <polygon points="48,68 80,52 112,68 80,84" fill="none" stroke="#F5B84B" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * 3D-Lit PBR Material Sphere & Surface Swatch (Section 16)
 */
export function MaterialSphereSwatch({
  colorHex,
  category,
  roughness,
  className = "h-16 w-16",
}: {
  colorHex: string;
  category: string;
  roughness: number;
  className?: string;
}) {
  const isGlossy = roughness < 0.35;
  return (
    <div
      className={`relative flex items-center justify-center rounded-[12px] bg-[#080A0F] border border-white/10 overflow-hidden shrink-0 ${className}`}
    >
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <defs>
          <radialGradient id={`sph_${colorHex.replace("#", "")}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isGlossy ? "0.85" : "0.35"} />
            <stop offset="35%" stopColor={colorHex} stopOpacity="1" />
            <stop offset="100%" stopColor="#05070B" stopOpacity="0.95" />
          </radialGradient>
        </defs>
        <ellipse cx="40" cy="68" rx="24" ry="5" fill="rgba(0,0,0,0.65)" />
        <circle
          cx="40"
          cy="38"
          r="26"
          fill={`url(#sph_${colorHex.replace("#", "")})`}
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1"
        />
        {category === "MARBLE" && (
          <path
            d="M 22 30 Q 38 42 58 26 M 26 48 Q 42 38 56 46"
            fill="none"
            stroke="rgba(100,116,139,0.5)"
            strokeWidth="1.4"
          />
        )}
        {category === "WOOD" && (
          <path
            d="M 18 32 L 62 32 M 16 40 L 64 40 M 20 48 L 60 48"
            fill="none"
            stroke="rgba(40,20,5,0.4)"
            strokeWidth="1.2"
          />
        )}
      </svg>
    </div>
  );
}

/**
 * Live 3D Plot & Massing Preview for the 7-Step New Project Setup Wizard (Section 9)
 */
export function LivePlotMassingPreview3D({
  width,
  length,
  floors,
  bedrooms,
  typology,
}: {
  width: number;
  length: number;
  floors: number;
  bedrooms: number;
  typology: string;
}) {
  const safeW = Math.max(20, Math.min(120, width || 50));
  const safeL = Math.max(30, Math.min(160, length || 90));
  const safeFloors = Math.max(1, Math.min(6, floors || 2));

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[18px] border border-white/10 bg-[#080A0F] p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FF2638]">
            Live Parametric 3D Plot &amp; Massing Preview
          </div>
          <div className="text-sm font-bold text-white">
            {safeW}&apos; × {safeL}&apos; Site ({safeW * safeL} sq.ft) • {safeFloors} Floors
          </div>
        </div>
        <span className="rounded-full border border-[#35D07F]/40 bg-[#35D07F]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#35D07F]">
          Real-Time Geometry
        </span>
      </div>

      <div className="my-auto flex items-center justify-center py-4">
        <svg viewBox="0 0 360 250" className="h-60 w-full">
          {/* Isometric Plot Boundary */}
          <polygon
            points="180,222 44,158 180,96 316,158"
            fill="#0F141E"
            stroke="#FF2638"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
          {/* Setback Build Envelope */}
          <polygon
            points="180,204 76,156 180,110 284,156"
            fill="rgba(53,208,127,0.08)"
            stroke="#35D07F"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* Stacked 3D Building Floors */}
          {Array.from({ length: safeFloors }).map((_, idx) => {
            const dy = idx * 24;
            return (
              <g key={idx} transform={`translate(0, -${dy})`}>
                <polygon
                  points="180,192 92,152 180,114 268,152"
                  fill="#1A2230"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="1.2"
                />
                <polygon
                  points="92,152 92,128 180,168 180,192"
                  fill="#141A24"
                  stroke="rgba(255,255,255,0.25)"
                  strokeWidth="1"
                />
                <polygon
                  points="268,152 268,128 180,168 180,192"
                  fill="#1F2838"
                  stroke="rgba(255,255,255,0.25)"
                  strokeWidth="1"
                />
                <polygon
                  points="180,168 92,128 180,90 268,128"
                  fill={idx === safeFloors - 1 ? "#263042" : "#18202C"}
                  stroke="#FF2638"
                  strokeWidth="1.4"
                />
              </g>
            );
          })}

          {/* Dimension Labels on Plot Edges */}
          <text x="95" y="202" fill="#FF2638" fontSize="11" fontWeight="700">
            W: {safeW} ft
          </text>
          <text x="248" y="202" fill="#38bdf8" fontSize="11" fontWeight="700">
            L: {safeL} ft
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center text-xs">
        <div className="rounded-[10px] bg-[#11151D] p-2">
          <div className="text-[10px] text-[#A7AFBC]">Est. Covered Area</div>
          <div className="font-bold text-white">
            {Math.round(safeW * safeL * 0.58 * safeFloors).toLocaleString()} sq.ft
          </div>
        </div>
        <div className="rounded-[10px] bg-[#11151D] p-2">
          <div className="text-[10px] text-[#A7AFBC]">Program</div>
          <div className="font-bold text-white">{bedrooms} Rooms / Zones</div>
        </div>
        <div className="rounded-[10px] bg-[#11151D] p-2">
          <div className="text-[10px] text-[#A7AFBC]">Typology</div>
          <div className="font-bold text-[#FF2638] truncate">{typology.replace("_", " ")}</div>
        </div>
      </div>
    </div>
  );
}
