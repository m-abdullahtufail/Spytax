"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import {
  LevelItem,
  MaterialItem,
  PlacedObjectItem,
  SiteItem,
  SpaceItem,
  StructuralMEPData,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Camera,
  Eye,
  Footprints,
  Layers,
  Maximize2,
  Moon,
  Move,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Sparkles,
  Sun,
  Tag,
  Wrench,
} from "lucide-react";

interface Scene3DCanvasProps {
  site: SiteItem;
  levels: LevelItem[];
  activeLevelNumber: number | "ALL";
  materials: MaterialItem[];
  roofStyle?: string;
  exteriorWallMaterialId?: string;
  structuralMep?: StructuralMEPData;
  showStructuralMep?: boolean;
  onToggleStructuralMep?: () => void;
  selectedSpaceId: string | null;
  selectedObjectId: string | null;
  onSelectSpace: (spaceId: string) => void;
  onSelectObject: (objectId: string, spaceId: string | null) => void;
  onMoveObjectCommit?: (objectId: string, newX: number, newZ: number, newRotationY: number) => void;
  units: string;
  forceWalkthrough?: boolean;
  onWalkthroughModeChange?: (active: boolean) => void;
  showCommentPins?: boolean;
  comments?: Array<{ id: string; author_name: string; target_label: string; body: string; target_id?: string }>;
}

interface CollisionBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  label: string;
}

interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  bumpScale: number;
  clearcoat: number;
}

const pbrBaseCache = new Map<string, { colorCanvas: HTMLCanvasElement; bumpCanvas: HTMLCanvasElement; bumpScale: number; clearcoat: number }>();

function buildPBRCanvases(category: string, baseHex: string, materialId = "") {
  const key = `${category}_${baseHex}_${materialId}`;
  if (pbrBaseCache.has(key)) {
    return pbrBaseCache.get(key)!;
  }

  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d")!;

  // Base neutral height on bump map
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  ctx.fillStyle = baseHex || "#e2e8f0";
  ctx.fillRect(0, 0, size, size);

  let bumpScale = 0.04;
  let clearcoat = 0.1;

  if (category === "WOOD" || materialId.includes("wood")) {
    bumpScale = 0.055;
    clearcoat = 0.38;
    const isDarkWalnut = materialId.includes("walnut") || baseHex.toLowerCase() === "#6e4b32";
    const plankH = 64;
    for (let row = 0; row < size / plankH; row++) {
      const y = row * plankH;
      const stagger = (row % 2) * 128 + ((row * 53) % 64);

      // Subtle per-plank tone variation
      ctx.fillStyle = row % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(0, y, size, plankH);

      // Wood grain fiber lines inside plank
      ctx.strokeStyle = isDarkWalnut ? "rgba(30,15,5,0.28)" : "rgba(95,55,20,0.22)";
      ctx.lineWidth = 1.4;
      bctx.strokeStyle = "#686868";
      bctx.lineWidth = 1.2;
      for (let g = 0; g < 9; g++) {
        const gy = y + 6 + g * 6.5;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + ((g % 2 === 0 ? 4 : -4)), 340, gy - 3, size, gy);
        ctx.stroke();

        bctx.beginPath();
        bctx.moveTo(0, gy);
        bctx.bezierCurveTo(170, gy + 3, 340, gy - 3, size, gy);
        bctx.stroke();
      }

      // Natural wood knots
      const knotX = (stagger + 96) % (size - 40) + 20;
      const knotY = y + plankH / 2;
      ctx.strokeStyle = "rgba(45,22,8,0.26)";
      ctx.beginPath();
      ctx.ellipse(knotX, knotY, 14, 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Recessed dark plank seam lines (horizontal + staggered vertical joints)
      ctx.strokeStyle = "rgba(15,10,5,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.moveTo(stagger % size, y);
      ctx.lineTo(stagger % size, y + plankH);
      ctx.moveTo((stagger + 256) % size, y);
      ctx.lineTo((stagger + 256) % size, y + plankH);
      ctx.stroke();

      bctx.strokeStyle = "#181818";
      bctx.lineWidth = 4;
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.moveTo(stagger % size, y);
      bctx.lineTo(stagger % size, y + plankH);
      bctx.moveTo((stagger + 256) % size, y);
      bctx.lineTo((stagger + 256) % size, y + plankH);
      bctx.stroke();
    }
  } else if (category === "MARBLE" || materialId.includes("marble")) {
    bumpScale = 0.032;
    clearcoat = 0.78;
    const isDarkMarble = materialId.includes("nero") || baseHex.toLowerCase() === "#3a3f45";

    // Soft mineral clouds
    for (let c = 0; c < 18; c++) {
      const cx = (c * 97) % size;
      const cy = (c * 151) % size;
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 110);
      grad.addColorStop(0, isDarkMarble ? "rgba(255,255,255,0.06)" : "rgba(148,163,184,0.14)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Organic primary & secondary marble veins
    for (let v = 0; v < 14; v++) {
      const startX = (v * 73) % size;
      const endX = ((v + 3) * 113) % size;
      ctx.strokeStyle = isDarkMarble
        ? v % 3 === 0
          ? "rgba(251,191,36,0.34)"
          : "rgba(241,245,249,0.38)"
        : v % 4 === 0
        ? "rgba(180,145,95,0.25)"
        : "rgba(100,116,139,0.32)";
      ctx.lineWidth = v % 2 === 0 ? 2.6 : 1.1;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(
        (startX + 120) % size,
        160,
        (endX + 260) % size,
        340,
        endX,
        size
      );
      ctx.stroke();
    }

    // Large-format 256px polished marble slab joints
    ctx.strokeStyle = isDarkMarble ? "rgba(15,23,42,0.65)" : "rgba(148,163,184,0.45)";
    ctx.lineWidth = 2.5;
    bctx.strokeStyle = "#222222";
    bctx.lineWidth = 3.5;
    for (let i = 0; i <= size; i += 256) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i, size);
      bctx.moveTo(0, i);
      bctx.lineTo(size, i);
      bctx.stroke();
    }
  } else if (category === "FLOOR_TILE" || materialId.includes("tile")) {
    bumpScale = 0.065;
    clearcoat = 0.22;
    const tileStep = 128;

    // Per-tile natural stone/terracotta tonal variation & speckles
    for (let tx = 0; tx < size; tx += tileStep) {
      for (let ty = 0; ty < size; ty += tileStep) {
        ctx.fillStyle = (tx + ty) % 256 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.045)";
        ctx.fillRect(tx + 3, ty + 3, tileStep - 6, tileStep - 6);
      }
    }
    for (let s = 0; s < 420; s++) {
      ctx.fillStyle = s % 2 === 0 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)";
      ctx.fillRect((s * 43) % size, (s * 89) % size, 3, 3);
    }

    // Deep recessed mortar grout joints
    ctx.strokeStyle = "rgba(30,41,59,0.55)";
    ctx.lineWidth = 4;
    bctx.strokeStyle = "#121212";
    bctx.lineWidth = 5;
    for (let i = 0; i <= size; i += tileStep) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i, size);
      bctx.moveTo(0, i);
      bctx.lineTo(size, i);
      bctx.stroke();
    }
  } else if (category === "EXTERIOR" && (materialId.includes("grass") || baseHex.toLowerCase() === "#4d8b55")) {
    // Lush Bermuda Lawn Turf with mowing stripes & grass blades
    bumpScale = 0.08;
    clearcoat = 0.0;
    for (let stripe = 0; stripe < size; stripe += 64) {
      ctx.fillStyle = (stripe / 64) % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(stripe, 0, 64, size);
    }
    for (let b = 0; b < 1600; b++) {
      const gx = (b * 59) % size;
      const gy = (b * 97) % size;
      ctx.strokeStyle = b % 3 === 0 ? "#65a30d" : b % 2 === 0 ? "#15803d" : "#166534";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + ((b % 5) - 2), gy - 7);
      ctx.stroke();

      bctx.fillStyle = b % 2 === 0 ? "#a8a8a8" : "#555555";
      bctx.fillRect(gx, gy, 2, 5);
    }
  } else if (category === "EXTERIOR" || materialId.includes("stucco")) {
    // Architectural Travertine Stone Cladding / Ashlar Masonry
    bumpScale = 0.07;
    clearcoat = 0.05;
    const blockH = 64;
    for (let row = 0; row < size / blockH; row++) {
      const y = row * blockH;
      const offset = (row % 2) * 128;
      ctx.fillStyle = row % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)";
      ctx.fillRect(0, y, size, blockH);

      ctx.strokeStyle = "rgba(51,65,85,0.38)";
      ctx.lineWidth = 3;
      bctx.strokeStyle = "#222222";
      bctx.lineWidth = 4;

      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.moveTo(offset, y);
      ctx.lineTo(offset, y + blockH);
      ctx.moveTo(offset + 256, y);
      ctx.lineTo(offset + 256, y + blockH);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(size, y);
      bctx.moveTo(offset, y);
      bctx.lineTo(offset, y + blockH);
      bctx.moveTo(offset + 256, y);
      bctx.lineTo(offset + 256, y + blockH);
      bctx.stroke();
    }
  } else if (category === "WALL_PAINT") {
    // Venetian plaster / fine architectural stucco wall finish
    bumpScale = 0.025;
    clearcoat = 0.08;
    for (let p = 0; p < 600; p++) {
      const px = (p * 67) % size;
      const py = (p * 109) % size;
      ctx.fillStyle = p % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.025)";
      ctx.fillRect(px, py, 12, 8);
      bctx.fillStyle = p % 2 === 0 ? "#8a8a8a" : "#767676";
      bctx.fillRect(px, py, 8, 6);
    }
  } else if (category === "FABRIC") {
    // Woven bouclé / linen upholstery weave
    bumpScale = 0.045;
    clearcoat = 0.0;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 2;
    bctx.strokeStyle = "#9c9c9c";
    bctx.lineWidth = 2;
    for (let i = 0; i < size; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i, size);
      bctx.stroke();
    }
  } else if (category === "RUG_PATTERN") {
    // Woven Oriental / Geometric Architectural Rug Pattern
    bumpScale = 0.06;
    clearcoat = 0.0;
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, size - 48, size - 48);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, size - 96, size - 96);

    // Center geometric diamond medallion
    ctx.fillStyle = "rgba(245, 158, 11, 0.28)";
    ctx.beginPath();
    ctx.moveTo(size / 2, 96);
    ctx.lineTo(size - 96, size / 2);
    ctx.lineTo(size / 2, size - 96);
    ctx.lineTo(96, size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (category === "ASPHALT") {
    bumpScale = 0.07;
    clearcoat = 0.05;
    for (let a = 0; a < 1400; a++) {
      ctx.fillStyle = a % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.18)";
      const ax = (a * 41) % size;
      const ay = (a * 83) % size;
      ctx.fillRect(ax, ay, 3, 3);
      bctx.fillStyle = a % 2 === 0 ? "#a0a0a0" : "#505050";
      bctx.fillRect(ax, ay, 3, 3);
    }
  }

  const entry = { colorCanvas, bumpCanvas, bumpScale, clearcoat };
  pbrBaseCache.set(key, entry);
  return entry;
}

function getPBRTextureSet(
  category: string,
  baseHex: string,
  repeatX = 3,
  repeatY = 3,
  materialId = ""
): PBRTextureSet {
  const base = buildPBRCanvases(category, baseHex, materialId);

  const map = new THREE.CanvasTexture(base.colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(Math.max(0.5, repeatX), Math.max(0.5, repeatY));
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(base.bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(Math.max(0.5, repeatX), Math.max(0.5, repeatY));
  bumpMap.anisotropy = 8;

  return {
    map,
    bumpMap,
    bumpScale: base.bumpScale,
    clearcoat: base.clearcoat,
  };
}

function createRoomLabelSprite(
  title: string,
  subtitle: string,
  isSelected: boolean
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = isSelected ? "rgba(255, 38, 56, 0.94)" : "rgba(13, 16, 23, 0.88)";
  ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 12, 488, 116, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 33px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title.slice(0, 26), 256, 62);

  ctx.fillStyle = isSelected ? "#ffe4e6" : "#A7AFBC";
  ctx.font = "600 24px Inter, system-ui, sans-serif";
  ctx.fillText(subtitle, 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.2, 1.95, 1);
  return sprite;
}

function createCommentPinSprite(author: string, body: string, index: number): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 136;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "rgba(17, 21, 29, 0.95)";
  ctx.strokeStyle = "#FF2638";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 460, 116, 20);
  ctx.fill();
  ctx.stroke();

  // Red Pin Circle
  ctx.fillStyle = "#FF2638";
  ctx.beginPath();
  ctx.arc(54, 68, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 26px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`#${index + 1}`, 54, 77);

  ctx.textAlign = "left";
  ctx.fillStyle = "#FF2638";
  ctx.font = "bold 24px Inter, system-ui, sans-serif";
  ctx.fillText(author.slice(0, 22), 96, 54);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "500 22px Inter, system-ui, sans-serif";
  ctx.fillText(body.slice(0, 28) + (body.length > 28 ? "…" : ""), 96, 92);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(6.8, 1.9, 1);
  return sprite;
}

function buildProceduralFurnitureGroup(obj: PlacedObjectItem, isSelected: boolean): THREE.Group {
  const group = new THREE.Group();
  const prim = obj.asset_detail?.geometry_primitive || "SOFA";
  const baseHex = obj.color_hex || "#8C6D53";

  const fabricPBR = getPBRTextureSet("FABRIC", baseHex, 2, 2);
  const woodPBR = getPBRTextureSet("WOOD", "#5c3a21", 2, 2, "mat-wood-walnut");
  const marbleTopPBR = getPBRTextureSet("MARBLE", "#F1EFEA", 1.5, 1.5, "mat-marble-carrara");

  const mainMat = new THREE.MeshPhysicalMaterial({
    map: fabricPBR.map,
    bumpMap: fabricPBR.bumpMap,
    bumpScale: fabricPBR.bumpScale,
    color: new THREE.Color("#ffffff"),
    roughness: 0.52,
    metalness: 0.04,
    emissive: isSelected ? new THREE.Color("#FF2638") : new THREE.Color("#000000"),
    emissiveIntensity: isSelected ? 0.35 : 0.0,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    map: marbleTopPBR.map,
    bumpMap: marbleTopPBR.bumpMap,
    bumpScale: marbleTopPBR.bumpScale,
    color: new THREE.Color("#ffffff"),
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.65,
  });
  const woodLegMat = new THREE.MeshPhysicalMaterial({
    map: woodPBR.map,
    bumpMap: woodPBR.bumpMap,
    bumpScale: woodPBR.bumpScale,
    color: new THREE.Color("#ffffff"),
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.3,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#1e293b"),
    roughness: 0.2,
    metalness: 0.65,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#fbbf24"),
    roughness: 0.2,
    metalness: 0.85,
  });

  const w = obj.width;
  const d = obj.depth;
  const h = obj.height;

  if (prim === "SOFA") {
    // Base seat + plush cushions + backrest + L-chaise + throw pillows + coffee table
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.38, d * 0.72), mainMat);
    seat.position.set(0, h * 0.22, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    group.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.58, d * 0.2), mainMat);
    backrest.position.set(0, h * 0.52, -d * 0.32);
    backrest.castShadow = true;
    group.add(backrest);

    const chaise = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, h * 0.38, d * 0.48), mainMat);
    chaise.position.set(-w * 0.32, h * 0.22, d * 0.26);
    chaise.castShadow = true;
    group.add(chaise);

    // Throw pillows
    [-w * 0.32, 0, w * 0.32].forEach((px) => {
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.18, h * 0.26, d * 0.12),
        accentMat
      );
      pillow.position.set(px, h * 0.52, -d * 0.18);
      pillow.rotation.x = 0.2;
      pillow.castShadow = true;
      group.add(pillow);
    });
  } else if (prim === "BED") {
    // Bed frame + mattress + duvet + headboard + 2 pillows + 2 nightstands
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.28, d), woodLegMat);
    frame.position.set(0, h * 0.14, 0);
    frame.castShadow = true;
    group.add(frame);

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.24, d * 0.88), accentMat);
    mattress.position.set(0, h * 0.38, d * 0.03);
    mattress.castShadow = true;
    group.add(mattress);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(w * 0.93, h * 0.25, d * 0.52), mainMat);
    blanket.position.set(0, h * 0.39, d * 0.2);
    blanket.castShadow = true;
    group.add(blanket);

    const headboard = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 1.05, d * 0.1), woodLegMat);
    headboard.position.set(0, h * 0.52, -d * 0.45);
    headboard.castShadow = true;
    group.add(headboard);

    [-w * 0.22, w * 0.22].forEach((px) => {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, h * 0.14, d * 0.18), accentMat);
      pillow.position.set(px, h * 0.54, -d * 0.26);
      pillow.castShadow = true;
      group.add(pillow);
    });
  } else if (prim === "DINING_TABLE" || prim === "DESK" || prim === "KITCHEN_ISLAND") {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.1, d), accentMat);
    top.position.set(0, h * 0.94, 0);
    top.castShadow = true;
    group.add(top);

    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(w * (prim === "KITCHEN_ISLAND" ? 0.92 : 0.62), h * 0.88, d * 0.7),
      woodLegMat
    );
    pedestal.position.set(0, h * 0.44, 0);
    pedestal.castShadow = true;
    group.add(pedestal);

    // Add chairs around dining table or desk
    if (prim === "DINING_TABLE") {
      [-w * 0.28, w * 0.28].forEach((cx) => {
        [-d * 0.58, d * 0.58].forEach((cz) => {
          const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(1.4, h * 0.52, 1.4), woodLegMat);
          chairSeat.position.set(cx, h * 0.26, cz);
          chairSeat.castShadow = true;
          group.add(chairSeat);
        });
      });
    }
  } else if (prim === "LAMP" || obj.asset_detail?.category === "LIGHTING") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 0.42, 0.14, 12, 32), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 6.8, 0);
    group.add(ring);

    const glow = new THREE.PointLight("#fde68a", 0.9, 18);
    glow.position.set(0, 6.2, 0);
    group.add(glow);
  } else if (prim === "CAR") {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.45, d), mainMat);
    chassis.position.set(0, h * 0.34, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, h * 0.4, d * 0.52), darkMat);
    cabin.position.set(0, h * 0.72, -d * 0.04);
    cabin.castShadow = true;
    group.add(cabin);

    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.55, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    [
      [-w * 0.48, d * 0.3],
      [w * 0.48, d * 0.3],
      [-w * 0.48, -d * 0.3],
      [w * 0.48, -d * 0.3],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.position.set(wx, 0.95, wz);
      wheel.castShadow = true;
      group.add(wheel);
    });
  } else if (prim === "TREE") {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.36, h * 0.45, 10),
      woodLegMat
    );
    trunk.position.set(0, h * 0.22, 0);
    trunk.castShadow = true;
    group.add(trunk);

    const foliagePBR = getPBRTextureSet("EXTERIOR", "#2e7d32", 2, 2, "mat-grass-lawn");
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(w * 0.68, 1),
      new THREE.MeshStandardMaterial({
        map: foliagePBR.map,
        bumpMap: foliagePBR.bumpMap,
        bumpScale: 0.08,
        roughness: 0.75,
      })
    );
    foliage.position.set(0, h * 0.68, 0);
    foliage.castShadow = true;
    group.add(foliage);
  } else if (prim === "RUG") {
    const rugPBR = getPBRTextureSet("RUG_PATTERN", baseHex, 1, 1);
    const rugMat = new THREE.MeshStandardMaterial({
      map: rugPBR.map,
      bumpMap: rugPBR.bumpMap,
      bumpScale: rugPBR.bumpScale,
      roughness: 0.85,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), rugMat);
    rug.position.set(0, 0.04, 0);
    rug.receiveShadow = true;
    group.add(rug);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodLegMat);
    box.position.set(0, h / 2, 0);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  }

  if (isSelected) {
    const outlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.35, h + 0.35, d + 0.35));
    const outlineMat = new THREE.LineBasicMaterial({ color: "#FF2638" });
    const wireframe = new THREE.LineSegments(outlineGeo, outlineMat);
    wireframe.position.set(0, h / 2, 0);
    group.add(wireframe);
  }

  return group;
}

export function Scene3DCanvas({
  site,
  levels,
  activeLevelNumber,
  materials,
  roofStyle = "FLAT_PARAPET",
  structuralMep,
  showStructuralMep = false,
  onToggleStructuralMep,
  selectedSpaceId,
  selectedObjectId,
  onSelectSpace,
  onSelectObject,
  onMoveObjectCommit,
  units,
  forceWalkthrough = false,
  onWalkthroughModeChange,
  showCommentPins = false,
  comments = [],
}: Scene3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [walkthroughMode, setWalkthroughMode] = useState(forceWalkthrough);
  const [gizmoMode, setGizmoMode] = useState<"translate" | "rotate" | "scale">("translate");
  const [lightingPreset, setLightingPreset] = useState<"DAYLIGHT" | "GOLDEN_HOUR" | "EVENING">("DAYLIGHT");
  const [cutawayWalls, setCutawayWalls] = useState(true);
  const [showRoomLabels, setShowRoomLabels] = useState(true);
  const [explodedView, setExplodedView] = useState(false);
  const [hudRoomLabel, setHudRoomLabel] = useState<string>("Exterior Overview");
  const [hudFloorLabel, setHudFloorLabel] = useState<string>("All Floors");
  const [collisionAlert, setCollisionAlert] = useState<string | null>(null);

  useEffect(() => {
    setWalkthroughMode(forceWalkthrough);
    onWalkthroughModeChange?.(forceWalkthrough);
  }, [forceWalkthrough]);

  // Preserve camera position across state updates so editing never resets the user's view
  const savedCameraPosRef = useRef<THREE.Vector3 | null>(null);
  const savedTargetPosRef = useRef<THREE.Vector3 | null>(null);

  // Refs for mutable walkthrough camera state
  const walkthroughRef = useRef(false);
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const collisionBoxesRef = useRef<CollisionBox[]>([]);
  const spacesLookupRef = useRef<SpaceItem[]>([]);

  useEffect(() => {
    walkthroughRef.current = walkthroughMode;
  }, [walkthroughMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    const bgColors = {
      DAYLIGHT: "#0b1528",
      GOLDEN_HOUR: "#1e162a",
      EVENING: "#050811",
    };
    scene.background = new THREE.Color(bgColors[lightingPreset]);
    scene.fog = new THREE.FogExp2(bgColors[lightingPreset], 0.0038);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 600);
    const centerX = site.width / 2;
    const centerZ = site.length / 2;

    if (savedCameraPosRef.current && !walkthroughMode) {
      camera.position.copy(savedCameraPosRef.current);
    } else {
      camera.position.set(centerX + 36, 34, centerZ + 44);
    }
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightingPreset === "DAYLIGHT" ? 1.12 : lightingPreset === "GOLDEN_HOUR" ? 1.05 : 0.85;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    if (savedTargetPosRef.current && !walkthroughMode) {
      controls.target.copy(savedTargetPosRef.current);
    } else {
      controls.target.set(centerX, 6, centerZ);
    }
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 5;
    controls.maxDistance = 200;
    controlsRef.current = controls;

    // Save camera position whenever user orbits
    controls.addEventListener("change", () => {
      if (!walkthroughRef.current) {
        savedCameraPosRef.current = camera.position.clone();
        savedTargetPosRef.current = controls.target.clone();
      }
    });

    // Lighting Setup
    const hemiLight = new THREE.HemisphereLight(
      lightingPreset === "DAYLIGHT" ? "#ffffff" : lightingPreset === "GOLDEN_HOUR" ? "#fed7aa" : "#93c5fd",
      "#1e293b",
      lightingPreset === "EVENING" ? 0.5 : 0.92
    );
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(
      lightingPreset === "GOLDEN_HOUR" ? "#fb923c" : "#fffbeb",
      lightingPreset === "EVENING" ? 0.55 : 1.45
    );
    dirLight.position.set(site.width + 35, 62, site.length + 28);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 220;
    const d = 60;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Ground & Architectural Context Platform
    const groundGeo = new THREE.PlaneGeometry(280, 280);
    const groundMat = new THREE.MeshStandardMaterial({ color: "#090f1d", roughness: 0.95 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(centerX, -0.4, centerZ);
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(180, 36, "#1e293b", "#0f172a");
    gridHelper.position.set(centerX, -0.32, centerZ);
    scene.add(gridHelper);

    // Front Access Street Road & Sidewalk (North Edge Z < 0) with Asphalt PBR Texture
    const asphaltPBR = getPBRTextureSet("ASPHALT", "#1e293b", (site.width + 40) / 8, 2);
    const roadMesh = new THREE.Mesh(
      new THREE.BoxGeometry(site.width + 40, 0.2, 14),
      new THREE.MeshStandardMaterial({
        map: asphaltPBR.map,
        bumpMap: asphaltPBR.bumpMap,
        bumpScale: asphaltPBR.bumpScale,
        roughness: 0.88,
      })
    );
    roadMesh.position.set(centerX, -0.25, -8.5);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Concrete Sidewalk Curb along plot front
    const curbPBR = getPBRTextureSet("FLOOR_TILE", "#94a3b8", site.width / 4, 1);
    const curbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(site.width + 20, 0.28, 2.2),
      new THREE.MeshStandardMaterial({
        map: curbPBR.map,
        bumpMap: curbPBR.bumpMap,
        bumpScale: 0.04,
        roughness: 0.75,
      })
    );
    curbMesh.position.set(centerX, -0.15, -0.8);
    curbMesh.receiveShadow = true;
    scene.add(curbMesh);

    // Dashed road centerline
    for (let rx = -10; rx < site.width + 15; rx += 7) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 0.22, 0.35),
        new THREE.MeshBasicMaterial({ color: "#fbbf24" })
      );
      stripe.position.set(rx, -0.22, -8.5);
      scene.add(stripe);
    }

    // Site Plot Base Plinth & Low Perimeter Boundary Wall with Travertine Stone PBR Texture
    const plinthPBR = getPBRTextureSet("EXTERIOR", "#475569", site.width / 8, site.length / 8, "mat-stucco-warm");
    const plotPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(site.width + 1.2, 0.35, site.length + 1.2),
      new THREE.MeshStandardMaterial({
        map: plinthPBR.map,
        bumpMap: plinthPBR.bumpMap,
        bumpScale: plinthPBR.bumpScale,
        roughness: 0.78,
      })
    );
    plotPlinth.position.set(centerX, -0.18, centerZ);
    plotPlinth.receiveShadow = true;
    scene.add(plotPlinth);

    const matMap = new Map(materials.map((m) => [m.id, m]));
    const pickableMeshes: THREE.Object3D[] = [];
    const collisionBoxes: CollisionBox[] = [];
    const allSpaces: SpaceItem[] = [];
    let selectedObjGroupForGizmo: THREE.Group | null = null;
    let selectedObjMetaForGizmo: PlacedObjectItem | null = null;

    // Build Level / Space / Element / Object Hierarchy (FR-034, Section 13)
    levels.forEach((level) => {
      if (activeLevelNumber !== "ALL" && level.level_number !== activeLevelNumber) {
        return;
      }

      const effectiveElevation = level.elevation + (explodedView ? level.level_number * 9.0 : 0.0);
      const levelGroup = new THREE.Group();
      levelGroup.name = `Level_${level.level_number}`;

      level.spaces.forEach((space) => {
        allSpaces.push(space);
        const isSpaceSelected = space.id === selectedSpaceId;
        const floorMatInfo = matMap.get(space.floor_material_id);
        const wallMatInfo = matMap.get(space.wall_material_id);

        // 1. Multi-Channel PBR Textured Room Floor Slab (World-Space UV Scaled)
        const floorPBR = getPBRTextureSet(
          floorMatInfo?.category || "MARBLE",
          floorMatInfo?.color_hex || "#e2e8f0",
          space.width / 6,
          space.depth / 6,
          space.floor_material_id
        );
        const slabGeo = new THREE.BoxGeometry(space.width, 0.45, space.depth);
        const slabMat = new THREE.MeshPhysicalMaterial({
          map: floorPBR.map,
          bumpMap: floorPBR.bumpMap,
          bumpScale: floorPBR.bumpScale,
          color: new THREE.Color("#ffffff"),
          roughness: floorMatInfo?.roughness ?? 0.32,
          metalness: floorMatInfo?.metalness ?? 0.06,
          clearcoat: floorPBR.clearcoat,
          clearcoatRoughness: 0.14,
          emissive: isSpaceSelected ? new THREE.Color("#FF2638") : new THREE.Color("#000000"),
          emissiveIntensity: isSpaceSelected ? 0.22 : 0.0,
        });
        const slabMesh = new THREE.Mesh(slabGeo, slabMat);
        slabMesh.position.set(
          space.x + space.width / 2,
          effectiveElevation + 0.225,
          space.z + space.depth / 2
        );
        slabMesh.receiveShadow = true;
        slabMesh.userData = {
          pickType: "SPACE",
          spaceId: space.id,
          spaceName: space.name,
          levelNumber: level.level_number,
        };
        levelGroup.add(slabMesh);
        pickableMeshes.push(slabMesh);

        // Outdoor Garden Stepping Pavers when room_type is OUTDOOR
        if (space.room_type === "OUTDOOR") {
          const paverPBR = getPBRTextureSet("MARBLE", "#e2e8f0", 1, 1, "mat-marble-carrara");
          const paverMat = new THREE.MeshStandardMaterial({
            map: paverPBR.map,
            bumpMap: paverPBR.bumpMap,
            bumpScale: 0.04,
            roughness: 0.4,
          });
          for (let px = space.x + 3; px < space.x + space.width - 3; px += 3.2) {
            const paver = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.6), paverMat);
            paver.position.set(px, effectiveElevation + 0.48, space.z + space.depth / 2);
            paver.receiveShadow = true;
            levelGroup.add(paver);
          }
        }

        // Floating 3D Room Name & Area Callout Sprite
        if (showRoomLabels && !walkthroughMode) {
          const labelSprite = createRoomLabelSprite(
            space.name,
            `${space.calculated_area} sq.${units} • ${space.width}'×${space.depth}'`,
            isSpaceSelected
          );
          labelSprite.position.set(
            space.x + space.width / 2,
            effectiveElevation + (cutawayWalls ? 5.6 : space.height + 1.8),
            space.z + space.depth / 2
          );
          levelGroup.add(labelSprite);
        }

        // Selected Room Glowing Red Outline Highlight (Section 29)
        if (isSpaceSelected) {
          const highlightGeo = new THREE.EdgesGeometry(
            new THREE.BoxGeometry(space.width + 0.2, 0.7, space.depth + 0.2)
          );
          const highlightLine = new THREE.LineSegments(
            highlightGeo,
            new THREE.LineBasicMaterial({ color: "#FF2638" })
          );
          highlightLine.position.copy(slabMesh.position);
          levelGroup.add(highlightLine);
        }

        // Warm interior point light per enclosed room
        if (space.room_type !== "OUTDOOR") {
          const roomLight = new THREE.PointLight(
            "#fef3c7",
            lightingPreset === "EVENING" ? 1.05 : 0.4,
            24
          );
          roomLight.position.set(
            space.x + space.width / 2,
            effectiveElevation + space.height - 1.5,
            space.z + space.depth / 2
          );
          levelGroup.add(roomLight);
        }

        // 2. Room Walls / Columns / Doors / Windows with Venetian Plaster & Travertine Stone PBR Texture
        const wallHeight =
          space.room_type === "OUTDOOR"
            ? 3.2
            : cutawayWalls && !walkthroughMode
            ? space.height * 0.42
            : space.height;

        const wallThickness = 0.55;
        const wallPBR = getPBRTextureSet(
          wallMatInfo?.category || "WALL_PAINT",
          wallMatInfo?.color_hex || "#f8fafc",
          space.width / 5,
          wallHeight / 4,
          space.wall_material_id
        );
        const wallMat = new THREE.MeshPhysicalMaterial({
          map: wallPBR.map,
          bumpMap: wallPBR.bumpMap,
          bumpScale: wallPBR.bumpScale,
          color: new THREE.Color("#ffffff"),
          roughness: wallMatInfo?.roughness ?? 0.65,
          metalness: 0.02,
          clearcoat: wallPBR.clearcoat,
        });
        const wallCapMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(isSpaceSelected ? "#f59e0b" : "#334155"),
          roughness: 0.45,
        });
        const skirtingPBR = getPBRTextureSet("WOOD", "#5c3a21", 3, 1, "mat-wood-walnut");
        const skirtingMat = new THREE.MeshStandardMaterial({
          map: skirtingPBR.map,
          bumpMap: skirtingPBR.bumpMap,
          bumpScale: 0.04,
          roughness: 0.4,
        });

        if (space.room_type === "PARKING") {
          const colPositions = [
            [space.x + 0.8, space.z + 0.8],
            [space.x + space.width - 0.8, space.z + 0.8],
          ];
          colPositions.forEach(([cx, cz]) => {
            const colMesh = new THREE.Mesh(
              new THREE.BoxGeometry(1.15, wallHeight, 1.15),
              wallMat
            );
            colMesh.position.set(cx, effectiveElevation + wallHeight / 2, cz);
            colMesh.castShadow = true;
            colMesh.receiveShadow = true;
            levelGroup.add(colMesh);
          });
        } else {
          const doorWidth = 3.4;
          const sideWallWidth = Math.max(1.0, (space.width - doorWidth) / 2);

          const wallSegments = [
            { x: space.x + sideWallWidth / 2, z: space.z, w: sideWallWidth, d: wallThickness },
            { x: space.x + space.width - sideWallWidth / 2, z: space.z, w: sideWallWidth, d: wallThickness },
            { x: space.x + space.width / 2, z: space.z + space.depth, w: space.width, d: wallThickness },
            { x: space.x, z: space.z + space.depth / 2, w: wallThickness, d: space.depth },
            { x: space.x + space.width, z: space.z + space.depth / 2, w: wallThickness, d: space.depth },
          ];

          wallSegments.forEach((seg) => {
            const wMesh = new THREE.Mesh(
              new THREE.BoxGeometry(seg.w, wallHeight, seg.d),
              wallMat
            );
            wMesh.position.set(seg.x, effectiveElevation + wallHeight / 2, seg.z);
            wMesh.castShadow = true;
            wMesh.receiveShadow = true;
            wMesh.userData = {
              pickType: "SPACE",
              spaceId: space.id,
              spaceName: space.name,
            };
            levelGroup.add(wMesh);
            pickableMeshes.push(wMesh);

            // 3D Wood Baseboard Skirting along bottom of interior walls
            if (space.room_type !== "OUTDOOR") {
              const skirtMesh = new THREE.Mesh(
                new THREE.BoxGeometry(seg.w + 0.08, 0.36, seg.d + 0.08),
                skirtingMat
              );
              skirtMesh.position.set(seg.x, effectiveElevation + 0.63, seg.z);
              levelGroup.add(skirtMesh);
            }

            // Crisp dark top wall cap in cutaway mode for architectural blueprint clarity
            if (cutawayWalls && !walkthroughMode) {
              const capMesh = new THREE.Mesh(
                new THREE.BoxGeometry(seg.w + 0.04, 0.14, seg.d + 0.04),
                wallCapMat
              );
              capMesh.position.set(seg.x, effectiveElevation + wallHeight + 0.07, seg.z);
              levelGroup.add(capMesh);
            }

            if (space.room_type !== "OUTDOOR") {
              collisionBoxes.push({
                minX: seg.x - seg.w / 2 - 0.6,
                maxX: seg.x + seg.w / 2 + 0.6,
                minY: effectiveElevation,
                maxY: effectiveElevation + space.height,
                minZ: seg.z - seg.d / 2 - 0.6,
                maxZ: seg.z + seg.d / 2 + 0.6,
                label: `${space.name} Wall`,
              });
            }
          });

          // 3D Textured Walnut Door Panel & Brass Handle at North Opening
          if (space.room_type !== "OUTDOOR") {
            const doorH = Math.min(7.0, wallHeight * 0.92);
            const doorPBR = getPBRTextureSet("WOOD", "#78350f", 1.5, 2.5, "mat-wood-walnut");
            const doorGroup = new THREE.Group();
            const doorPanel = new THREE.Mesh(
              new THREE.BoxGeometry(doorWidth * 0.85, doorH, 0.18),
              new THREE.MeshPhysicalMaterial({
                map: doorPBR.map,
                bumpMap: doorPBR.bumpMap,
                bumpScale: 0.05,
                roughness: 0.42,
                clearcoat: 0.35,
              })
            );
            doorPanel.castShadow = true;
            doorGroup.add(doorPanel);

            // Brass door handle
            const handleMesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.38, 0.12, 0.36),
              new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.88, roughness: 0.18 })
            );
            handleMesh.position.set(doorWidth * 0.32, 0, 0);
            doorGroup.add(handleMesh);

            doorGroup.position.set(
              space.x + space.width / 2 - 0.5,
              effectiveElevation + doorH / 2 + 0.2,
              space.z + 0.8
            );
            doorGroup.rotation.y = Math.PI / 6;
            levelGroup.add(doorGroup);
          }

          // Architectural Mullioned Glazed Window on South/Exterior wall
          if (space.room_type !== "BATHROOM" && space.room_type !== "OUTDOOR") {
            const winW = Math.min(5.6, space.width * 0.44);
            const winH = Math.min(4.4, wallHeight * 0.58);
            const winMesh = new THREE.Mesh(
              new THREE.BoxGeometry(winW, winH, wallThickness + 0.22),
              new THREE.MeshPhysicalMaterial({
                color: "#93c5fd",
                transparent: true,
                opacity: 0.48,
                roughness: 0.08,
                metalness: 0.15,
                clearcoat: 0.9,
              })
            );
            winMesh.position.set(
              space.x + space.width / 2,
              effectiveElevation + Math.min(wallHeight * 0.6, 5.5),
              space.z + space.depth
            );
            levelGroup.add(winMesh);
          }
        }
      });

      // 3. Placed Objects (Furniture, Fixtures, Vehicles, Trees)
      level.placed_objects.forEach((obj) => {
        const isObjSelected = obj.id === selectedObjectId;
        const objGroup = buildProceduralFurnitureGroup(obj, isObjSelected);
        objGroup.position.set(obj.x, effectiveElevation + 0.45 + obj.y, obj.z);
        objGroup.rotation.y = THREE.MathUtils.degToRad(obj.rotation_y || 0);
        objGroup.scale.set(obj.scale_x || 1, obj.scale_y || 1, obj.scale_z || 1);

        if (isObjSelected) {
          selectedObjGroupForGizmo = objGroup;
          selectedObjMetaForGizmo = obj;
        }

        objGroup.traverse((child) => {
          child.userData = {
            pickType: "OBJECT",
            objectId: obj.id,
            spaceId: obj.space,
            objectName: obj.name,
          };
          if (child instanceof THREE.Mesh) {
            pickableMeshes.push(child);
          }
        });

        levelGroup.add(objGroup);

        if (obj.asset_detail?.geometry_primitive !== "RUG" && obj.asset_detail?.geometry_primitive !== "LAMP") {
          collisionBoxes.push({
            minX: obj.x - obj.width / 2 - 0.3,
            maxX: obj.x + obj.width / 2 + 0.3,
            minY: effectiveElevation,
            maxY: effectiveElevation + obj.height + 1.0,
            minZ: obj.z - obj.depth / 2 - 0.3,
            maxZ: obj.z + obj.depth / 2 + 0.3,
            label: obj.name,
          });
        }
      });

      scene.add(levelGroup);
    });

    // 3.5 Roof / Solar Pergola Canopy when Full-Height Walls are shown (FR-040)
    if (!cutawayWalls && activeLevelNumber === "ALL" && levels.length > 0) {
      const topLevel = levels[levels.length - 1];
      const topY = topLevel.elevation + topLevel.floor_to_floor_height + (explodedView ? topLevel.level_number * 9.0 : 0);
      const roofGroup = new THREE.Group();
      const roofW = site.width - 4;
      const roofD = site.length - 14;

      const roofPBR = getPBRTextureSet("FLOOR_TILE", "#cbd5e1", roofW / 6, roofD / 6);
      const roofSlab = new THREE.Mesh(
        new THREE.BoxGeometry(roofW, 0.6, roofD),
        new THREE.MeshStandardMaterial({
          map: roofPBR.map,
          bumpMap: roofPBR.bumpMap,
          bumpScale: roofPBR.bumpScale,
          roughness: 0.68,
        })
      );
      roofSlab.position.set(centerX, topY, centerZ + 4);
      roofSlab.castShadow = true;
      roofSlab.receiveShadow = true;
      roofGroup.add(roofSlab);

      if (roofStyle === "SOLAR_PERGOLA_ROOF") {
        const panelMat = new THREE.MeshStandardMaterial({
          color: "#1e3a8a",
          roughness: 0.2,
          metalness: 0.7,
        });
        for (let pz = centerZ - 10; pz <= centerZ + 14; pz += 7) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(roofW * 0.65, 0.15, 4.8), panelMat);
          panel.position.set(centerX, topY + 2.8, pz);
          panel.rotation.x = 0.22;
          panel.castShadow = true;
          roofGroup.add(panel);
        }
      }
      scene.add(roofGroup);
    }

    // 4. Phase 4 Structural & MEP 3D Coordination Overlay
    if (showStructuralMep && structuralMep) {
      const mepGroup = new THREE.Group();
      mepGroup.name = "Structural_MEP_Overlay";

      const colMat = new THREE.MeshStandardMaterial({
        color: "#f43f5e",
        roughness: 0.4,
        metalness: 0.25,
      });
      const beamMat = new THREE.MeshStandardMaterial({
        color: "#fb7185",
        roughness: 0.5,
        metalness: 0.2,
        transparent: true,
        opacity: 0.82,
      });

      structuralMep.structural_columns.forEach((col) => {
        if (activeLevelNumber !== "ALL" && col.level_number !== activeLevelNumber) return;
        const cMesh = new THREE.Mesh(
          new THREE.BoxGeometry(col.width, col.height, col.depth),
          colMat
        );
        cMesh.position.set(col.x, col.y + col.height / 2, col.z);
        mepGroup.add(cMesh);
      });

      structuralMep.structural_beams.forEach((bm) => {
        if (activeLevelNumber !== "ALL" && bm.level_number !== activeLevelNumber) return;
        const dx = bm.x2 - bm.x1;
        const dz = bm.z2 - bm.z1;
        const len = Math.hypot(dx, dz);
        const bMesh = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, 0.8), beamMat);
        bMesh.position.set((bm.x1 + bm.x2) / 2, bm.y - 0.5, (bm.z1 + bm.z2) / 2);
        bMesh.rotation.y = -Math.atan2(dz, dx);
        mepGroup.add(bMesh);
      });

      structuralMep.mep_nodes.forEach((nd) => {
        if (activeLevelNumber !== "ALL" && nd.level_number !== activeLevelNumber) return;
        const nMat = new THREE.MeshStandardMaterial({
          color: nd.color_hex,
          emissive: nd.color_hex,
          emissiveIntensity: 0.35,
        });
        const nMesh = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 14), nMat);
        nMesh.position.set(nd.x, nd.y, nd.z);
        mepGroup.add(nMesh);
      });

      structuralMep.mep_lines.forEach((ln) => {
        if (activeLevelNumber !== "ALL" && ln.level_number !== activeLevelNumber) return;
        const pts = [
          new THREE.Vector3(ln.x1, ln.y, ln.z1),
          new THREE.Vector3(ln.x2, ln.y, ln.z2),
        ];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({ color: ln.color_hex });
        mepGroup.add(new THREE.Line(lineGeo, lineMat));
      });

      scene.add(mepGroup);
    }

    // 4.5 3D Collaboration Comment Pins (Section 22: Show comment pins directly in the 3D scene)
    if (showCommentPins && comments.length > 0) {
      const pinGroup = new THREE.Group();
      comments.forEach((cm, idx) => {
        const matchedSpace = allSpaces.find((s) => s.id === cm.target_id || s.name === cm.target_label);
        const px = matchedSpace ? matchedSpace.x + matchedSpace.width / 2 : site.width / 2 + (idx - 1) * 8;
        const pz = matchedSpace ? matchedSpace.z + matchedSpace.depth / 2 : site.length / 2;
        const py = (matchedSpace ? matchedSpace.level_number * 11.0 : 0) + 9.2 + (idx % 3) * 1.6;

        const pinSprite = createCommentPinSprite(cm.author_name, cm.body, idx);
        pinSprite.position.set(px, py, pz);
        pinGroup.add(pinSprite);
      });
      scene.add(pinGroup);
    }

    // Attach 3D TransformControls Gizmo to Selected Object (FR-061, FR-063, Section 10 & 29)
    let transformControls: TransformControls | null = null;
    if (selectedObjGroupForGizmo && selectedObjMetaForGizmo && !walkthroughMode && onMoveObjectCommit) {
      transformControls = new TransformControls(camera, renderer.domElement);
      transformControls.setMode(gizmoMode);
      transformControls.setTranslationSnap(0.5);
      transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
      if (gizmoMode === "translate") {
        transformControls.showY = false;
      } else if (gizmoMode === "rotate") {
        transformControls.showX = false;
        transformControls.showZ = false;
      }
      transformControls.attach(selectedObjGroupForGizmo);
      const helper = transformControls.getHelper();
      scene.add(helper);

      const targetObj = selectedObjGroupForGizmo as THREE.Group;
      const targetMeta = selectedObjMetaForGizmo as PlacedObjectItem;

      transformControls.addEventListener("dragging-changed", (event) => {
        controls.enabled = !event.value;
        if (!event.value) {
          const finalX = Math.round(targetObj.position.x * 2) / 2;
          const finalZ = Math.round(targetObj.position.z * 2) / 2;
          const finalRot = Math.round(THREE.MathUtils.radToDeg(targetObj.rotation.y)) % 360;
          onMoveObjectCommit(
            targetMeta.id,
            finalX,
            finalZ,
            finalRot < 0 ? finalRot + 360 : finalRot
          );
        }
      });
    }

    collisionBoxesRef.current = collisionBoxes;
    spacesLookupRef.current = allSpaces;

    if (walkthroughMode) {
      const startLevelElev = activeLevelNumber === 1 ? 11.0 : 0.0;
      camera.position.set(11.0, startLevelElev + 5.4, 15.0);
      yawRef.current = Math.PI;
      pitchRef.current = 0;
      controls.enabled = false;
    } else {
      controls.enabled = true;
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: MouseEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: MouseEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(pickableMeshes, false);

      if (intersects.length > 0) {
        const hit = intersects[0].object.userData;
        if (hit.pickType === "OBJECT" && hit.objectId) {
          onSelectObject(hit.objectId, hit.spaceId || null);
        } else if (hit.pickType === "SPACE" && hit.spaceId) {
          onSelectSpace(hit.spaceId);
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!walkthroughRef.current || e.buttons !== 1) return;
      yawRef.current -= e.movementX * 0.004;
      pitchRef.current = Math.max(
        -Math.PI / 3,
        Math.min(Math.PI / 3, pitchRef.current - e.movementY * 0.004)
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.isContentEditable || target?.matches("input, textarea, select, [role='textbox']")) return;
      if (walkthroughRef.current && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      keysPressedRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.code] = false;
    };

    renderer.domElement.addEventListener("mousedown", handlePointerDown);
    renderer.domElement.addEventListener("mouseup", handlePointerUp);
    renderer.domElement.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let animId = 0;
    const walkthroughClock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const frameSeconds = Math.min(walkthroughClock.getDelta(), 0.05);

      if (walkthroughRef.current) {
        const moveSpeed = 7.0 * frameSeconds;
        const forward = new THREE.Vector3(
          -Math.sin(yawRef.current),
          0,
          -Math.cos(yawRef.current)
        ).normalize();
        const right = new THREE.Vector3(
          Math.cos(yawRef.current),
          0,
          -Math.sin(yawRef.current)
        ).normalize();

        const delta = new THREE.Vector3();
        if (keysPressedRef.current["KeyW"] || keysPressedRef.current["ArrowUp"]) {
          delta.addScaledVector(forward, moveSpeed);
        }
        if (keysPressedRef.current["KeyS"] || keysPressedRef.current["ArrowDown"]) {
          delta.addScaledVector(forward, -moveSpeed);
        }
        if (keysPressedRef.current["KeyA"] || keysPressedRef.current["ArrowLeft"]) {
          delta.addScaledVector(right, -moveSpeed);
        }
        if (keysPressedRef.current["KeyD"] || keysPressedRef.current["ArrowRight"]) {
          delta.addScaledVector(right, moveSpeed);
        }

        if (delta.lengthSq() > 0) {
          delta.normalize().multiplyScalar(moveSpeed);
          const candidate = camera.position.clone().add(delta);
          const hitBox = collisionBoxesRef.current.find(
            (b) =>
              candidate.x >= b.minX &&
              candidate.x <= b.maxX &&
              candidate.y >= b.minY &&
              candidate.y <= b.maxY &&
              candidate.z >= b.minZ &&
              candidate.z <= b.maxZ
          );

          if (!hitBox) {
            camera.position.copy(candidate);
            setCollisionAlert(null);
          } else {
            setCollisionAlert(`Collision Boundary: ${hitBox.label}`);
          }

          const currentSpace = spacesLookupRef.current.find(
            (sp) =>
              camera.position.x >= sp.x &&
              camera.position.x <= sp.x + sp.width &&
              camera.position.z >= sp.z &&
              camera.position.z <= sp.z + sp.depth &&
              Math.abs(camera.position.y - (sp.level_number * 11.0 + 5.4)) < 5.5
          );
          if (currentSpace) {
            setHudFloorLabel(currentSpace.level_name);
            setHudRoomLabel(`${currentSpace.name} (${currentSpace.calculated_area} sq.${units})`);
          } else {
            setHudRoomLabel("Site Exterior / Corridor");
          }
        }

        const lookTarget = new THREE.Vector3(
          camera.position.x - Math.sin(yawRef.current) * Math.cos(pitchRef.current),
          camera.position.y + Math.sin(pitchRef.current),
          camera.position.z - Math.cos(yawRef.current) * Math.cos(pitchRef.current)
        );
        camera.lookAt(lookTarget);
      } else {
        controls.update();
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      if (transformControls) {
        transformControls.detach();
        transformControls.dispose();
      }
      renderer.domElement.removeEventListener("mousedown", handlePointerDown);
      renderer.domElement.removeEventListener("mouseup", handlePointerUp);
      renderer.domElement.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [
    site,
    levels,
    activeLevelNumber,
    materials,
    roofStyle,
    selectedSpaceId,
    selectedObjectId,
    walkthroughMode,
    gizmoMode,
    lightingPreset,
    cutawayWalls,
    showRoomLabels,
    explodedView,
    showStructuralMep,
    structuralMep,
    showCommentPins,
    comments,
    units,
    onSelectObject,
    onSelectSpace,
    onMoveObjectCommit,
  ]);

  const jumpToGuidedView = (
    preset: "EXTERIOR" | "LOUNGE" | "MASTER_BED" | "UPPER_TERRACE" | "FOCUS_SELECTED" | "TOP" | "FRONT" | "SIDE"
  ) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setWalkthroughMode(false);

    if (preset === "FOCUS_SELECTED") {
      const sp = spacesLookupRef.current.find((s) => s.id === selectedSpaceId);
      if (sp) {
        const elev = sp.level_number * 11.0;
        cam.position.set(sp.x + sp.width / 2 + 14, elev + 18, sp.z + sp.depth / 2 + 16);
        ctrl.target.set(sp.x + sp.width / 2, elev + 2, sp.z + sp.depth / 2);
      }
    } else if (preset === "TOP") {
      cam.position.set(site.width / 2, 92, site.length / 2 + 0.1);
      ctrl.target.set(site.width / 2, 0, site.length / 2);
    } else if (preset === "FRONT") {
      cam.position.set(site.width / 2, 16, -38);
      ctrl.target.set(site.width / 2, 8, site.length / 2);
    } else if (preset === "SIDE") {
      cam.position.set(site.width + 58, 18, site.length / 2);
      ctrl.target.set(site.width / 2, 8, site.length / 2);
    } else if (preset === "EXTERIOR") {
      cam.position.set(site.width / 2 + 36, 34, site.length / 2 + 44);
      ctrl.target.set(site.width / 2, 6, site.length / 2);
    } else if (preset === "LOUNGE") {
      cam.position.set(11, 14, 14);
      ctrl.target.set(11, 3, 27);
    } else if (preset === "MASTER_BED") {
      cam.position.set(10, 14, 36);
      ctrl.target.set(10, 3, 46);
    } else if (preset === "UPPER_TERRACE") {
      cam.position.set(25, 22, -4);
      ctrl.target.set(24, 13, 12);
    }
    ctrl.update();
    savedCameraPosRef.current = cam.position.clone();
    savedTargetPosRef.current = ctrl.target.clone();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#05070B] select-none">
      {/* Three.js WebGL Mount Point */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Floating Glass Toolbar (Section 10) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-[14px] border border-white/[0.08] bg-[#0D1017]/80 p-1.5 backdrop-blur-xl shadow-[0_14px_34px_rgba(0,0,0,0.75)]">
          <Button
            size="sm"
            variant={walkthroughMode ? "default" : "outline"}
            onClick={() => setWalkthroughMode((v) => {
              const next = !v;
              onWalkthroughModeChange?.(next);
              return next;
            })}
          >
            <Footprints className="h-3.5 w-3.5" />
            {walkthroughMode ? "Exit Walkthrough" : "Walkthrough (WASD)"}
          </Button>

          {!walkthroughMode && (
            <>
              <Button
                size="sm"
                variant={cutawayWalls ? "secondary" : "outline"}
                onClick={() => setCutawayWalls((v) => !v)}
                title="Switch between Dollhouse Cutaway and Full Exterior Building with Roof"
              >
                <Layers className="h-3.5 w-3.5 text-[#FF2638]" />
                {cutawayWalls ? "Dollhouse Cutaway" : "Full Building + Roof"}
              </Button>

              <Button
                size="sm"
                variant={showRoomLabels ? "secondary" : "outline"}
                onClick={() => setShowRoomLabels((v) => !v)}
                title="Toggle Floating 3D Room Name & Area Tags"
              >
                <Tag className="h-3.5 w-3.5 text-[#35D07F]" />
                {showRoomLabels ? "3D Labels: ON" : "3D Labels"}
              </Button>

              {levels.length > 1 && activeLevelNumber === "ALL" && (
                <Button
                  size="sm"
                  variant={explodedView ? "default" : "outline"}
                  onClick={() => setExplodedView((v) => !v)}
                  title="Vertically separate floors to inspect all levels simultaneously"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {explodedView ? "Exploded: ON" : "Explode Floors"}
                </Button>
              )}
            </>
          )}

          {onToggleStructuralMep && (
            <Button
              size="sm"
              variant={showStructuralMep ? "default" : "outline"}
              onClick={onToggleStructuralMep}
              title="Toggle 3D Structural RCC Grid & MEP Services Layer"
            >
              <Wrench className="h-3.5 w-3.5" />
              {showStructuralMep ? "BIM MEP: ON" : "BIM MEP"}
            </Button>
          )}

          {!walkthroughMode && selectedObjectId && (
            <>
              <Button
                size="sm"
                variant={gizmoMode === "translate" ? "default" : "outline"}
                onClick={() => setGizmoMode("translate")}
              >
                <Move className="h-3.5 w-3.5" /> Move
              </Button>
              <Button
                size="sm"
                variant={gizmoMode === "rotate" ? "default" : "outline"}
                onClick={() => setGizmoMode("rotate")}
              >
                <RotateCw className="h-3.5 w-3.5" /> Rotate
              </Button>
              <Button
                size="sm"
                variant={gizmoMode === "scale" ? "default" : "outline"}
                onClick={() => setGizmoMode("scale")}
              >
                <Maximize2 className="h-3.5 w-3.5" /> Scale
              </Button>
            </>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setLightingPreset((p) =>
                p === "DAYLIGHT" ? "GOLDEN_HOUR" : p === "GOLDEN_HOUR" ? "EVENING" : "DAYLIGHT"
              )
            }
          >
            {lightingPreset === "EVENING" ? (
              <Moon className="h-3.5 w-3.5 text-indigo-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[#F5B84B]" />
            )}
            {lightingPreset === "DAYLIGHT"
              ? "Daylight"
              : lightingPreset === "GOLDEN_HOUR"
              ? "Golden Hour"
              : "Night"}
          </Button>
        </div>

        {/* Camera Presets: Orbit, Top, Front, Side, Focus Room & Snap PNG (Section 10) */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-[14px] border border-white/[0.08] bg-[#0D1017]/80 p-1.5 backdrop-blur-xl shadow-[0_14px_34px_rgba(0,0,0,0.75)]">
          <Camera className="ml-1 mr-1 h-3.5 w-3.5 text-[#FF2638]" />
          {selectedSpaceId && (
            <Button size="sm" variant="default" onClick={() => jumpToGuidedView("FOCUS_SELECTED")}>
              <Maximize2 className="h-3 w-3" /> Focus Room
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => jumpToGuidedView("EXTERIOR")}>
            Orbit
          </Button>
          <Button size="sm" variant="ghost" onClick={() => jumpToGuidedView("TOP")}>
            Top
          </Button>
          <Button size="sm" variant="ghost" onClick={() => jumpToGuidedView("FRONT")}>
            Front
          </Button>
          <Button size="sm" variant="ghost" onClick={() => jumpToGuidedView("SIDE")}>
            Side
          </Button>
          <Button size="sm" variant="ghost" onClick={() => jumpToGuidedView("LOUNGE")}>
            Lounge
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const canvasEl = mountRef.current?.querySelector("canvas");
              if (!canvasEl) return;
              const dataUrl = canvasEl.toDataURL("image/png");
              const a = document.createElement("a");
              a.href = dataUrl;
              a.download = `AI_BuildSpace_3D_Render_${lightingPreset}.png`;
              a.click();
            }}
            title="Capture High-Resolution 3D Render Snapshot (Section 14)"
          >
            Snap PNG
          </Button>
        </div>
      </div>

      {/* Walkthrough HUD Indicator (Section 20, FR-046, FR-051, FR-053) */}
      {walkthroughMode && (
        <div className="pointer-events-none absolute inset-x-0 bottom-12 flex flex-col items-center gap-2">
          {collisionAlert && (
            <div className="flex items-center gap-1.5 rounded-[10px] border border-[#FF2638]/60 bg-[#0D1017]/95 px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_0_24px_rgba(255,38,56,0.4)]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#FF2638]" />
              {collisionAlert} (Collision Active)
            </div>
          )}
          <div className="flex items-center gap-3 rounded-full border border-white/10 bg-[#0D1017]/95 px-5 py-2 text-xs text-white backdrop-blur-xl shadow-2xl">
            <Badge variant="emerald">{hudFloorLabel}</Badge>
            <span className="font-semibold text-white">{hudRoomLabel}</span>
            <span className="text-white/20">|</span>
            <span className="text-[11px] text-[#A7AFBC]">
              Move: <kbd className="rounded bg-[#151A23] px-1.5 py-0.5 text-[#FF2638] font-bold">W A S D</kbd> or Arrows • Look: Drag Mouse
            </span>
          </div>
        </div>
      )}

      {/* Bottom Status Bar */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between text-[11px] text-[#A7AFBC]">
        <div className="pointer-events-auto flex items-center gap-2 rounded-[10px] border border-white/[0.08] bg-[#0D1017]/80 px-3 py-1 backdrop-blur-xl">
          <Eye className="h-3.5 w-3.5 text-[#FF2638]" />
          <span>
            Left-Drag: Orbit • Right-Drag: Pan • Scroll: Zoom • Click any room or 3D furniture to inspect
          </span>
        </div>
        <button
          onClick={() => jumpToGuidedView("EXTERIOR")}
          className="pointer-events-auto flex items-center gap-1 rounded-[10px] border border-white/[0.08] bg-[#0D1017]/80 px-3 py-1 text-white hover:border-[#FF2638]/50 transition"
        >
          <RotateCcw className="h-3 w-3 text-[#FF2638]" /> Reset Camera
        </button>
      </div>
    </div>
  );
}
