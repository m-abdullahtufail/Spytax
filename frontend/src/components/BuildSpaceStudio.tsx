"use client";

import React, { useEffect, useState } from "react";
import {
  AIActionItem,
  apiDownload,
  apiRequest,
  AssetItem,
  CostEstimation,
  MaterialItem,
  ModelVersionItem,
  PlacedObjectItem,
  ProjectDetail,
  ProjectSummaryItem,
  SpaceItem,
} from "@/lib/api";
import { FloorPlan2D } from "@/components/FloorPlan2D";
import { Scene3DCanvas } from "@/components/Scene3DCanvas";
import { TownshipPlannerWorkspace } from "@/components/TownshipPlannerWorkspace";
import { RoomPhotoRedesign } from "@/components/RoomPhotoRedesign";
import { ProjectMoodboard } from "@/components/ProjectMoodboard";
import { PlanGeometryReview } from "@/components/PlanGeometryReview";
import {
  LoadingArchitecture,
  AssetPreviewRender,
  MaterialSphereSwatch,
  ArchitecturalThumbnail,
} from "@/components/VisualArchitectureElements";
import {
  DashboardModuleView,
  MyProjectsModuleView,
  Conversion2DTo3DModuleView,
  NewProjectWizardModal,
} from "@/components/PremiumDesignModules";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle,
  Bell,
  Box,
  Building2,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileCode2,
  FolderKanban,
  Footprints,
  GitCompare,
  HelpCircle,
  History,
  Home,
  ImagePlus,
  Lamp,
  Layers,
  LayoutDashboard,
  Lock,
  Map,
  Maximize,
  Maximize2,
  MessageSquare,
  Minimize,
  MousePointer,
  Move,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  RefreshCw,
  RotateCw,
  Ruler,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sofa,
  Sparkles,
  SplitSquareVertical,
  Trash2,
  Trees,
  Undo2,
  Upload,
  UserCheck,
  Wand2,
  X,
  XCircle,
} from "lucide-react";

export type NavModuleKey =
  | "DASHBOARD"
  | "MY_PROJECTS"
  | "DESIGNER_3D"
  | "PLANS_2D"
  | "CONVERSION_2D_3D"
  | "WALKTHROUGH"
  | "AI_ASSISTANT"
  | "INTERIOR_DESIGN"
  | "EXTERIOR_DESIGN"
  | "FURNITURE"
  | "MATERIALS"
  | "LIGHTING"
  | "DECORATIONS"
  | "TEMPLATES"
  | "SITE_PLOT"
  | "TOWNSHIP"
  | "VERSIONS"
  | "REVIEWS"
  | "COLLABORATION"
  | "MOODBOARD"
  | "REPORTS_EXPORTS"
  | "SETTINGS"
  | "HELP";

const ROLE_OPTIONS = [
  { code: "ARCHITECT", label: "Architect / Designer (Full Edit)", user: "Ar. Zara Khan" },
  { code: "SOCIETY_PLANNER", label: "Developer / Society Planner (Township & Building)", user: "Kamran Pasha (Planner)" },
  { code: "CUSTOMER", label: "Customer / Property Owner (Owner Edit)", user: "Tariq Mahmood" },
  { code: "INTERIOR_DESIGNER", label: "Interior Designer (Finishes & Furniture Only)", user: "Sana Mir" },
  { code: "STRUCTURAL_ENGINEER", label: "Structural Engineer (Read & Review Only)", user: "Engr. Bilal Qureshi (PE)" },
  { code: "VISITOR", label: "Visitor / Public Demo (Read-Only)", user: "Guest Reviewer" },
];

export function BuildSpaceStudio() {
  const [projectsList, setProjectsList] = useState<ProjectSummaryItem[]>([]);
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error" | "warning"; text: string } | null>(null);
  const [selectedCostTier, setSelectedCostTier] = useState<"ECONOMY" | "STANDARD" | "LUXURY">("STANDARD");
  const [showStructuralMep, setShowStructuralMep] = useState<boolean>(false);
  const [planFile, setPlanFile] = useState<File | null>(null);
  const [planScale, setPlanScale] = useState("16");
  const [planLevel, setPlanLevel] = useState("0");

  // Active User Role & Presentation Mode (Section 3, FR-081)
  const [activeRole, setActiveRole] = useState<string>("ARCHITECT");
  const [presentationMode, setPresentationMode] = useState<boolean>(false);

  // Section 6 Application Shell & Navigation Module State
  const [activeNavModule, setActiveNavModule] = useState<NavModuleKey>("DESIGNER_3D");
  const [leftNavCollapsed, setLeftNavCollapsed] = useState<boolean>(false);
  const [bottomTrayOpen, setBottomTrayOpen] = useState<boolean>(true);
  const [bottomTrayCategory, setBottomTrayCategory] = useState<
    "FURNITURE" | "MATERIALS" | "LIGHTING" | "DECORATION" | "LANDSCAPING" | "STYLES"
  >("FURNITURE");
  const [globalSearch, setGlobalSearch] = useState<string>("");

  // Viewport & Floor Controls (FR-042)
  const [viewMode, setViewMode] = useState<"SPLIT" | "3D" | "2D">("3D");
  const [activeLevelNumber, setActiveLevelNumber] = useState<number | "ALL">("ALL");
  const [activeRightTab, setActiveRightTab] = useState<string>("properties");
  const [leftSidebarOpen, setLeftSidebarOpen] = useState<boolean>(true);

  // Section 3-5 Desktop Architectural Workspace State (AI_BuildSpace_UI_Specification.md)
  const [workspaceMode, setWorkspaceMode] = useState<"3D" | "2D" | "BLUEPRINT">("3D");
  const [activeTool, setActiveTool] = useState<
    | "SELECT"
    | "MOVE"
    | "ROTATE"
    | "SCALE"
    | "ROOM"
    | "FURNITURE"
    | "LIGHTING"
    | "MATERIALS"
    | "RENDER"
    | "WALKTHROUGH"
    | "MEASURE"
    | "EXPORT"
  >("SELECT");
  const [projectExplorerOpen, setProjectExplorerOpen] = useState<boolean>(true);
  const [projectExplorerSearch, setProjectExplorerSearch] = useState<string>("");
  const [expandedFloors, setExpandedFloors] = useState<Record<string, boolean>>({ "0": true, "1": true });
  const [expandedTreeCategories, setExpandedTreeCategories] = useState<Record<string, boolean>>({
    furniture: false,
    materials: false,
    textures: false,
    lighting: false,
    decorations: false,
  });
  const [furnitureDrawerOpen, setFurnitureDrawerOpen] = useState<boolean>(true);
  const [furnitureCategory, setFurnitureCategory] = useState<string>("ALL");
  const [furnitureSearch, setFurnitureSearch] = useState<string>("");
  const [boqModalOpen, setBoqModalOpen] = useState<boolean>(false);
  const [cameraPerspective, setCameraPerspective] = useState<"PERSPECTIVE" | "ORTHO" | "FRONT" | "ISO">("PERSPECTIVE");
  const [measureOverlayActive, setMeasureOverlayActive] = useState<boolean>(false);
  const [dayNightMode, setDayNightMode] = useState<"DAY" | "NIGHT">("DAY");
  const [walkthroughActive, setWalkthroughActive] = useState(false);
  const [gizmoTransformMode, setGizmoTransformMode] = useState<"translate" | "rotate" | "scale">("translate");

  // Selection State (FR-060)
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  // Inspector Local Form State
  const [roomWidthInput, setRoomWidthInput] = useState<string>("");
  const [roomDepthInput, setRoomDepthInput] = useState<string>("");
  const [roomNameInput, setRoomNameInput] = useState<string>("");

  // Asset Library Filter & Custom Upload (FR-066, FR-068)
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<string>("ALL");
  const [assetSearch, setAssetSearch] = useState<string>("");
  const [favoriteAssetIds, setFavoriteAssetIds] = useState<string[]>([
    "asset-sofa-lshape",
    "asset-king-bed",
    "asset-chandelier-halo",
  ]);
  const [customAssetName, setCustomAssetName] = useState<string>("");
  const [customAssetW, setCustomAssetW] = useState<string>("5");
  const [customAssetD, setCustomAssetD] = useState<string>("2.5");
  const [customAssetH, setCustomAssetH] = useState<string>("3");

  // AI Assistant Prompt State (FR-070..FR-079)
  const [aiPrompt, setAiPrompt] = useState<string>("");
  const [autoExecuteLowImpact, setAutoExecuteLowImpact] = useState<boolean>(true);

  // Version Snapshot & Diff State (FR-006)
  const [versionLabel, setVersionLabel] = useState<string>("");
  const [diffResult, setDiffResult] = useState<{
    version_a: ModelVersionItem;
    version_b: ModelVersionItem;
    gross_area_delta: number;
    object_count_delta: number;
    room_diffs: Array<{
      code: string;
      name: string;
      change: string;
      old_area?: number;
      new_area?: number;
      area_delta: number;
      old_floor?: string;
      new_floor?: string;
    }>;
  } | null>(null);

  // Review Comment State (FR-082)
  const [commentBody, setCommentBody] = useState<string>("");

  // New Project Wizard Modal State
  const [showNewProjectModal, setShowNewProjectModal] = useState<boolean>(false);
  const [wizTypology, setWizTypology] = useState<string>("RESIDENTIAL_HOUSE");
  const [wizName, setWizName] = useState<string>("Lahore Gulberg 1 Kanal Residence");
  const [wizWidth, setWizWidth] = useState<string>("50");
  const [wizLength, setWizLength] = useState<string>("90");
  const [wizFloors, setWizFloors] = useState<string>("2");
  const [wizBeds, setWizBeds] = useState<string>("5");

  const currentRoleObj = ROLE_OPTIONS.find((r) => r.code === activeRole) || ROLE_OPTIONS[0];

  const showNotice = (type: "success" | "error" | "warning", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  };

  const loadWorkspace = async (targetProjectId?: string) => {
    try {
      setLoading(true);
      const [catalogRes, projectsRes] = await Promise.all([
        apiRequest<{ assets: AssetItem[]; materials: MaterialItem[] }>("/catalog/"),
        apiRequest<ProjectSummaryItem[]>("/projects/"),
      ]);
      setAssets(catalogRes.assets);
      setMaterials(catalogRes.materials);
      setProjectsList(projectsRes);

      if (projectsRes.length > 0) {
        const chosenId = targetProjectId || projectsRes[0].id;
        const detail = await apiRequest<ProjectDetail>(`/projects/${chosenId}/`);
        setProject(detail);
        const firstSpace = detail.buildings[0]?.levels[0]?.spaces.find(
          (s) => s.room_type === "LOUNGE"
        ) || detail.buildings[0]?.levels[0]?.spaces[0];
        if (firstSpace) {
          setSelectedSpaceId(firstSpace.id);
          setRoomNameInput(firstSpace.name);
          setRoomWidthInput(String(firstSpace.width));
          setRoomDepthInput(String(firstSpace.depth));
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to connect to Django API";
      showNotice("error", msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const building = project?.buildings[0];
  const levels = building?.levels || [];
  const allSpaces: SpaceItem[] = levels.flatMap((l) => l.spaces);
  const allObjects: PlacedObjectItem[] = levels.flatMap((l) => l.placed_objects);

  const selectedSpace = allSpaces.find((s) => s.id === selectedSpaceId) || null;
  const selectedObject = allObjects.find((o) => o.id === selectedObjectId) || null;

  useEffect(() => {
    if (selectedSpace) {
      setRoomNameInput(selectedSpace.name);
      setRoomWidthInput(String(selectedSpace.width));
      setRoomDepthInput(String(selectedSpace.depth));
    }
  }, [selectedSpaceId, project]);

  const handleSelectSpace = (spaceId: string) => {
    setSelectedSpaceId(spaceId);
    setSelectedObjectId(null);
  };

  const handleSelectObject = (objectId: string, spaceId: string | null) => {
    setSelectedObjectId(objectId);
    if (spaceId) setSelectedSpaceId(spaceId);
  };

  const sendEditCommand = async (payload: Record<string, unknown>, successMsg?: string) => {
    if (!project) return;
    try {
      setBusyMessage("Validating with Django Geometry Engine...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/edit/`,
        {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            presentation_mode: presentationMode,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      if (updated.last_edit_warnings && updated.last_edit_warnings.length > 0) {
        showNotice("warning", updated.last_edit_warnings.join(" | "));
      } else if (successMsg) {
        showNotice("success", successMsg);
      }
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Edit rejected by server validation.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleSubmitAI = async (customPrompt?: string) => {
    if (!project) return;
    const text = (customPrompt ?? aiPrompt).trim();
    if (!text) return;
    try {
      setBusyMessage("AI Orchestrator planning allowlisted tool calls...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/ai/propose/`,
        {
          method: "POST",
          body: JSON.stringify({
            prompt: text,
            selected_space_id: selectedSpaceId,
            selected_object_id: selectedObjectId,
            reference_item_ids: project.moodboard_items.filter((item) => item.selected_for_ai).map((item) => item.id),
            auto_execute_low_impact: autoExecuteLowImpact,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      setAiPrompt("");
      const latest = updated.latest_ai_action;
      if (latest?.status === "BLOCKED") {
        showNotice("error", latest.explanation);
      } else if (latest?.requires_confirmation && latest.status === "PROPOSED") {
        showNotice("warning", "High-impact AI proposal ready: Please confirm or reject before execution (FR-075).");
      } else {
        showNotice("success", latest?.explanation || "AI operation confirmed.");
      }
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "AI request failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleConfirmAI = async (action: AIActionItem, decision: "APPROVE" | "REJECT") => {
    if (!project) return;
    try {
      setBusyMessage(decision === "APPROVE" ? "Executing confirmed AI tool..." : "Rejecting AI proposal...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/ai/${action.id}/confirm/`,
        {
          method: "POST",
          body: JSON.stringify({ decision }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice(
        decision === "APPROVE" ? "success" : "warning",
        updated.latest_ai_action?.explanation || `Proposal ${decision.toLowerCase()}d.`
      );
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Confirmation failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleCreateVersion = async () => {
    if (!project) return;
    try {
      setBusyMessage("Saving immutable version snapshot...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/versions/`,
        {
          method: "POST",
          body: JSON.stringify({
            mode: "CREATE",
            label: versionLabel.trim() || `v${project.versions.length + 1}.0 — Design Revision`,
            description: `Saved by ${currentRoleObj.user} (${activeRole})`,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      setVersionLabel("");
      showNotice("success", "Saved new named version snapshot (FR-006).");
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to create version.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleCompareLatestVersions = async () => {
    if (!project || project.versions.length < 2) {
      showNotice("warning", "Save at least 2 versions to run a version comparison.");
      return;
    }
    try {
      const vNewest = project.versions[0];
      const vBaseline = project.versions[project.versions.length - 1];
      const res = await apiRequest<typeof diffResult>(
        `/projects/${project.id}/versions/`,
        {
          method: "POST",
          body: JSON.stringify({
            mode: "COMPARE",
            version_a_id: vBaseline.id,
            version_b_id: vNewest.id,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setDiffResult(res);
      showNotice("success", `Comparing v${vBaseline.version_number} vs v${vNewest.version_number}`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Comparison failed.");
    }
  };

  const handleRestoreVersion = async (ver: ModelVersionItem) => {
    if (!project) return;
    try {
      setBusyMessage(`Restoring model state from v${ver.version_number}...`);
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/versions/`,
        {
          method: "POST",
          body: JSON.stringify({
            mode: "RESTORE",
            version_id: ver.id,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice("success", `Restored v${ver.version_number} as a new non-destructive revision (Section 11.2).`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Version restore failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleAddComment = async () => {
    if (!project || !commentBody.trim()) return;
    try {
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/comments/`,
        {
          method: "POST",
          body: JSON.stringify({
            target_type: selectedObject ? "OBJECT" : selectedSpace ? "SPACE" : "PROJECT",
            target_id: selectedObject?.id || selectedSpace?.id || "",
            target_label: selectedObject?.name || selectedSpace?.name || "General Project",
            body: commentBody.trim(),
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      setCommentBody("");
      showNotice("success", "Added review note (FR-082).");
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to post comment.");
    }
  };

  const handleResetDemo = async () => {
    try {
      setBusyMessage("Resetting Demonstration Baseline...");
      const updated = await apiRequest<ProjectDetail>(
        "/projects/reset-demo/",
        {
          method: "POST",
          body: JSON.stringify({ project_type: project?.project_type || "RESIDENTIAL" }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      setDiffResult(null);
      showNotice("success", `Reset '${updated.name}' to clean baseline.`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to reset demo.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleChangeCostTier = async (tier: "ECONOMY" | "STANDARD" | "LUXURY") => {
    if (!project) return;
    setSelectedCostTier(tier);
    try {
      const costRes = await apiRequest<CostEstimation>(
        `/projects/${project.id}/cost/`,
        {
          method: "POST",
          body: JSON.stringify({ tier }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject({ ...project, cost_estimation: costRes });
      showNotice("success", `Recalculated BOQ & Cost Estimate using ${tier} PKR unit rates.`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to update cost tier.");
    }
  };

  const handleExportCADOr3D = async (fmt: "pdf" | "ifc" | "dxf" | "obj" | "gltf") => {
    if (!project) return;
    try {
      setBusyMessage(`Generating ${fmt.toUpperCase()} export from authoritative model...`);
      const res = await apiDownload(
        `/projects/${project.id}/export/?export_format=${fmt}`,
        activeRole,
        currentRoleObj.user
      );
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice("success", `Downloaded ${res.filename} — conceptual output; verify compatibility before production use.`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleTownshipCommand = async (payload: Record<string, unknown>, successMsg?: string) => {
    if (!project) return;
    try {
      setBusyMessage("Updating Township Master Plan & recalculating land-use schedule...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/township/`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      if (successMsg) showNotice("success", successMsg);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Township command failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleCreateNewProject = async () => {
    try {
      setBusyMessage(`Generating parametric 2D/3D model (${wizTypology})...`);
      const created = await apiRequest<ProjectDetail>(
        "/projects/",
        {
          method: "POST",
          body: JSON.stringify({
            typology: wizTypology,
            name: wizName,
            plot_width: parseFloat(wizWidth),
            plot_length: parseFloat(wizLength),
            floor_count: parseInt(wizFloors, 10),
            bedrooms: parseInt(wizBeds, 10),
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setShowNewProjectModal(false);
      await loadWorkspace(created.id);
      showNotice("success", `Generated structured 2D/3D model for '${created.name}'!`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Project creation failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleApplyStyleTheme = async (themeId: string) => {
    if (!project) return;
    try {
      setBusyMessage("Applying 1-Click Interior/Exterior Design Alternative Theme...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/style-theme/`,
        {
          method: "POST",
          body: JSON.stringify({ theme_id: themeId }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice("success", `Applied design alternative theme: ${updated.style_preference}`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Style theme failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleManageShareLink = async (action: "CREATE" | "REVOKE", linkId?: string) => {
    if (!project) return;
    try {
      setBusyMessage(action === "CREATE" ? "Generating revocable client presentation link..." : "Revoking share link...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/share-links/`,
        {
          method: "POST",
          body: JSON.stringify({ action, link_id: linkId }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice(
        "success",
        action === "CREATE"
          ? "Created revocable Client Presentation Share Link (FR-080)."
          : "Revoked Client Presentation Share Link."
      );
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Share link update failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleRequestProReview = async (professionalId: string) => {
    if (!project) return;
    try {
      setBusyMessage("Assigning Verified Professional Reviewer...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/request-review/`,
        {
          method: "POST",
          body: JSON.stringify({ professional_id: professionalId }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice("success", "Assigned verified PCATP/PEC specialist! Project status updated to Under Professional Review.");
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to request review.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleApplyLayoutAlternative = async (layoutKey: string) => {
    if (!project) return;
    try {
      setBusyMessage("Switching conceptual 2D/3D layout alternative (FR-030)...");
      const updated = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/layout-alternative/`,
        {
          method: "POST",
          body: JSON.stringify({ layout_key: layoutKey }),
        },
        activeRole,
        currentRoleObj.user
      );
      setProject(updated);
      showNotice("success", `Applied conceptual 2D/3D layout alternative (${layoutKey}) & recalculated schedule!`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Layout switch failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDuplicateProject = async () => {
    if (!project) return;
    try {
      setBusyMessage("Duplicating project hierarchy & version baseline (FR-004)...");
      const cloned = await apiRequest<ProjectDetail>(
        `/projects/${project.id}/duplicate/`,
        { method: "POST", body: JSON.stringify({}) },
        activeRole,
        currentRoleObj.user
      );
      await loadWorkspace(cloned.id);
      showNotice("success", `Duplicated project as '${cloned.name}' (FR-004)!`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Failed to duplicate project.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleCreateCustomAsset = async () => {
    if (!customAssetName.trim()) return;
    try {
      setBusyMessage("Registering approved custom 3D asset (FR-068)...");
      const created = await apiRequest<AssetItem>(
        "/catalog/custom-asset/",
        {
          method: "POST",
          body: JSON.stringify({
            name: customAssetName.trim(),
            category: "FURNITURE",
            width: parseFloat(customAssetW) || 4.0,
            depth: parseFloat(customAssetD) || 2.5,
            height: parseFloat(customAssetH) || 3.0,
          }),
        },
        activeRole,
        currentRoleObj.user
      );
      setAssets((prev) => [created, ...prev]);
      setFavoriteAssetIds((prev) => [created.id, ...prev]);
      setCustomAssetName("");
      showNotice("success", `Added approved custom 3D asset '${created.name}' to catalog (FR-068)!`);
    } catch (err: unknown) {
      showNotice("error", err instanceof Error ? err.message : "Custom asset upload failed.");
    } finally {
      setBusyMessage(null);
    }
  };

  const handleExportSummaryJSON = () => {
    if (!project) return;
    const report = {
      product: "AI BuildSpace v2.0",
      exported_at: new Date().toISOString(),
      governance_status: project.governance_status_display,
      disclaimer: project.area_schedule.disclaimer,
      project_name: project.name,
      location: project.location_city,
      site: project.site,
      area_schedule: project.area_schedule,
      assumptions_and_warnings: project.assumptions_and_warnings,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "_")}_Schedule_Report.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice("success", "Exported Project Summary & Area Schedule Report (FR-084, FR-086).");
  };

  const handleExportPrintableDossier = () => {
    if (!project) return;
    const latestVer = project.versions[0];
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${project.name} — AI BuildSpace v2.0 Executive Dossier</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; line-height: 1.45; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  h2 { margin-top: 24px; font-size: 15px; border-bottom: 2px solid #cbd5e1; padding-bottom: 4px; }
  .badge { display: inline-block; background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 700; }
  .disclaimer { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px 14px; font-size: 12px; margin: 14px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${project.name}</h1>
  <div><strong>Location:</strong> ${project.location_city} | <strong>Authority:</strong> ${project.authority_jurisdiction} | <strong>Model Version:</strong> v${latestVer?.version_number || 1}.0 (${latestVer?.label || "Baseline"})</div>
  <div style="margin-top:6px;"><span class="badge">Governance Status: ${project.governance_status_display} (FR-086)</span></div>
  <div class="disclaimer"><strong>Mandatory Engineering Governance Disclaimer (Section 15 & FR-086):</strong> ${project.area_schedule.disclaimer}</div>

  <h2>1. Site & Area Schedule Summary (FR-084)</h2>
  <table>
    <tr><th>Plot Dimensions</th><td>${project.site.width}' × ${project.site.length}' (${project.area_schedule.plot_area} sq.${project.units})</td><th>Ground Footprint</th><td>${project.area_schedule.ground_footprint_area} sq.${project.units} (${project.area_schedule.site_coverage_percent}%)</td></tr>
    <tr><th>Total Covered Area</th><td>${project.area_schedule.total_covered_area} sq.${project.units}</td><th>Floor Area Ratio (FAR)</th><td>${project.area_schedule.floor_area_ratio}</td></tr>
  </table>

  <h2>2. Deterministic Room Schedule</h2>
  <table>
    <thead><tr><th>Code</th><th>Room Name</th><th>Floor</th><th>Type</th><th>Dimensions</th><th>Area (sq.${project.units})</th><th>Floor / Wall Material</th></tr></thead>
    <tbody>
      ${project.area_schedule.rooms
        .map(
          (r) =>
            `<tr><td>${r.code}</td><td>${r.name}</td><td>${r.level_name}</td><td>${r.room_type}</td><td>${r.width}' × ${r.depth}' × ${r.height}'</td><td><strong>${r.area}</strong></td><td>${r.floor_material_id} / ${r.wall_material_id}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>

  ${
    project.cost_estimation
      ? `<h2>3. Preliminary BOQ & PKR Cost Range (${project.cost_estimation.selected_tier} Tier — Section 20)</h2>
  <div><strong>Estimated Range:</strong> ${project.cost_estimation.cost_range_pkr.formatted_range} | <strong>Source:</strong> ${project.cost_estimation.rate_source} (${project.cost_estimation.rate_effective_date})</div>
  <table>
    <thead><tr><th>Code</th><th>BOQ Item</th><th>Quantity</th><th>Unit Rate (PKR)</th><th>Selected Tier Cost (PKR)</th></tr></thead>
    <tbody>
      ${project.cost_estimation.boq_lines
        .map(
          (b) =>
            `<tr><td>${b.code}</td><td>${b.label}</td><td>${b.quantity.toLocaleString()} ${b.unit}</td><td>${b.unit_rate_pkr.toLocaleString()}</td><td>${b.selected_tier_cost_pkr.toLocaleString()}</td></tr>`
        )
        .join("")}
    </tbody>
  </table>`
      : ""
  }

  <h2>4. Recorded Assumptions & Warnings</h2>
  <ul>${project.assumptions_and_warnings.map((w) => `<li>${w}</li>`).join("")}</ul>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "_")}_Executive_Dossier_Print.html`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice("success", "Exported Print-Ready Executive Architectural Dossier (FR-084, FR-086, Section 14)!");
  };

  const handlePlaceFurnitureAsset = (asset: AssetItem) => {
    const targetSpace = selectedSpace || levels[0]?.spaces[0];
    if (!targetSpace) {
      showNotice("warning", "Please select a room to place furniture into.");
      return;
    }
    sendEditCommand(
      {
        command: "PLACE_ASSET",
        space_id: targetSpace.id,
        asset_id: asset.id,
        x: targetSpace.x + targetSpace.width / 2,
        z: targetSpace.z + targetSpace.depth / 2,
      },
      `Placed ${asset.name} in ${targetSpace.name}`
    );
  };

  const handleExportBoqCsv = () => {
    if (!project?.cost_estimation?.boq_lines) return;
    const headers = ["Division Code", "Line Item Description", "Quantity", "Unit", "Unit Rate (PKR)", "Line Total (PKR)"];
    const rows = project.cost_estimation.boq_lines.map((l) => [
      `"${l.code}"`,
      `"${l.label}"`,
      l.quantity,
      `"${l.unit}"`,
      l.unit_rate_pkr,
      l.selected_tier_cost_pkr,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${project.name.replace(/\s+/g, "_")}_BOQ_Detailed.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotice("success", "Exported detailed Bill of Quantities (CSV)!");
  };

  if (loading) {
    return (
      <LoadingArchitecture message="Synchronizing PostgreSQL Structured Model, Deterministic Geometry Engine & Three.js PBR Scene..." />
    );
  }

  if (!project) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#05070B] text-white gap-3 p-4">
        <AlertTriangle className="h-10 w-10 text-[#FF2638]" />
        <div className="text-base font-bold">Could not load project from Django API</div>
        {toast && <div className="text-xs text-[#FF4D57]">{toast.text}</div>}
        <Button onClick={() => loadWorkspace()}>
          <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
        </Button>
      </div>
    );
  }

  const filteredAssets = assets.filter((a) => {
    const matchCat =
      assetCategoryFilter === "ALL"
        ? true
        : assetCategoryFilter === "FAVORITES"
        ? favoriteAssetIds.includes(a.id)
        : a.category === assetCategoryFilter;
    const matchSearch =
      !assetSearch ||
      a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
      a.subcategory.toLowerCase().includes(assetSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const isTownship = project.project_type === "TOWNSHIP";
  const residentialProj = projectsList.find((p) => p.project_type === "RESIDENTIAL");
  const townshipProj = projectsList.find((p) => p.project_type === "TOWNSHIP");

  const handleSelectNavModule = (mod: NavModuleKey) => {
    setActiveNavModule(mod);
    if (mod !== "WALKTHROUGH") setWalkthroughActive(false);
    if (mod === "TOWNSHIP") {
      if (!isTownship && townshipProj) {
        loadWorkspace(townshipProj.id);
      }
      return;
    }
    if (isTownship && residentialProj && !["DASHBOARD", "MY_PROJECTS"].includes(mod)) {
      loadWorkspace(residentialProj.id);
    }

    switch (mod) {
      case "DESIGNER_3D":
        setWalkthroughActive(false);
        setViewMode("3D");
        setPresentationMode(false);
        break;
      case "PLANS_2D":
        setViewMode("2D");
        setPresentationMode(false);
        break;
      case "WALKTHROUGH":
        setWalkthroughActive(true);
        setWorkspaceMode("3D");
        setViewMode("3D");
        setPresentationMode(false);
        showNotice("success", "Walkthrough active — use WASD or arrow keys to explore, and drag to look around.");
        break;
      case "AI_ASSISTANT":
        setViewMode("SPLIT");
        setPresentationMode(false);
        setActiveRightTab("ai");
        break;
      case "INTERIOR_DESIGN":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("ai");
        setFurnitureDrawerOpen(true);
        break;
      case "EXTERIOR_DESIGN":
        setViewMode("3D");
        setActiveLevelNumber("ALL");
        setPresentationMode(false);
        setActiveRightTab("properties");
        break;
      case "FURNITURE":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("properties");
        setFurnitureDrawerOpen(true);
        break;
      case "MATERIALS":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("properties");
        break;
      case "LIGHTING":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("properties");
        break;
      case "DECORATIONS":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("properties");
        setFurnitureDrawerOpen(true);
        break;
      case "TEMPLATES":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("ai");
        break;
      case "SITE_PLOT":
        setViewMode("3D");
        setPresentationMode(false);
        setActiveRightTab("properties");
        break;
      case "VERSIONS":
        setPresentationMode(false);
        setActiveRightTab("share");
        break;
      case "REVIEWS":
      case "COLLABORATION":
        setPresentationMode(false);
        setActiveRightTab("share");
        break;
      case "MOODBOARD":
        setPresentationMode(false);
        setActiveRightTab("ai");
        break;
      case "REPORTS_EXPORTS":
        setPresentationMode(false);
        setActiveRightTab("cost");
        break;
      case "SETTINGS":
        setPresentationMode(false);
        setActiveRightTab("share");
        break;
      case "HELP":
        showNotice("success", "Tip: Click any room in 2D or 3D to inspect dimensions, swap PBR materials, or drag furniture with the red 3D gizmo.");
        break;
      default:
        break;
    }
  };

  const NAV_SECTIONS: Array<{
    group: string;
    items: Array<{ id: NavModuleKey; label: string; icon: React.ReactNode; badge?: string }>;
  }> = [
    {
      group: "Workspace",
      items: [
        { id: "DASHBOARD", label: "Dashboard", icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
        { id: "MY_PROJECTS", label: "My Projects", icon: <FolderKanban className="h-3.5 w-3.5" />, badge: String(projectsList.length) },
        { id: "DESIGNER_3D", label: "3D Designer", icon: <Box className="h-3.5 w-3.5" />, badge: "PBR" },
        { id: "PLANS_2D", label: "2D Plans", icon: <Layers className="h-3.5 w-3.5" /> },
        { id: "CONVERSION_2D_3D", label: "2D → 3D Conversion", icon: <Wand2 className="h-3.5 w-3.5" /> },
        { id: "WALKTHROUGH", label: "Walkthrough", icon: <Compass className="h-3.5 w-3.5" /> },
      ],
    },
    {
      group: "Design",
      items: [
        { id: "AI_ASSISTANT", label: "AI Assistant", icon: <Sparkles className="h-3.5 w-3.5" /> },
        { id: "INTERIOR_DESIGN", label: "Interior Design", icon: <Home className="h-3.5 w-3.5" /> },
        { id: "EXTERIOR_DESIGN", label: "Exterior Design", icon: <Building2 className="h-3.5 w-3.5" /> },
        { id: "FURNITURE", label: "Furniture", icon: <Sofa className="h-3.5 w-3.5" /> },
        { id: "MATERIALS", label: "Materials", icon: <Palette className="h-3.5 w-3.5" /> },
        { id: "LIGHTING", label: "Lighting", icon: <Lamp className="h-3.5 w-3.5" /> },
        { id: "DECORATIONS", label: "Decorations", icon: <Trees className="h-3.5 w-3.5" /> },
        { id: "TEMPLATES", label: "Templates", icon: <SplitSquareVertical className="h-3.5 w-3.5" /> },
      ],
    },
    {
      group: "Planning",
      items: [
        { id: "SITE_PLOT", label: "Site / Plot", icon: <Move className="h-3.5 w-3.5" /> },
        { id: "TOWNSHIP", label: "Township Planner", icon: <Map className="h-3.5 w-3.5" /> },
      ],
    },
    {
      group: "Management",
      items: [
        { id: "VERSIONS", label: "Versions", icon: <History className="h-3.5 w-3.5" />, badge: `v${project.versions[0]?.version_number || 1}` },
        { id: "REVIEWS", label: "Reviews", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
        { id: "COLLABORATION", label: "Collaboration", icon: <MessageSquare className="h-3.5 w-3.5" />, badge: String(project.comments.length) },
        { id: "MOODBOARD", label: "Mood Board", icon: <ImagePlus className="h-3.5 w-3.5" />, badge: String(project.moodboard_items.length) },
        { id: "REPORTS_EXPORTS", label: "Reports & Exports", icon: <Calculator className="h-3.5 w-3.5" /> },
      ],
    },
    {
      group: "System",
      items: [
        { id: "SETTINGS", label: "Settings", icon: <Settings className="h-3.5 w-3.5" /> },
        { id: "HELP", label: "Help", icon: <HelpCircle className="h-3.5 w-3.5" /> },
      ],
    },
  ];

  const isDedicatedPageModule =
    activeNavModule === "DASHBOARD" ||
    activeNavModule === "MY_PROJECTS" ||
    activeNavModule === "CONVERSION_2D_3D";

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#090D16] text-[#F7F8FC]">
      {/* SECTION 4: TOP APPLICATION HEADER (58–62px) */}
      <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-[#283449] bg-[#111827] px-4 select-none z-30">
        {/* Left: Brand Identity + Project Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF1738] text-white font-black text-xs shadow-[0_0_16px_rgba(255,23,56,0.5)]">
              AB
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-[#F7F8FC]">AI BuildSpace</div>
              <div className="text-[10px] text-[#748197] leading-none">Architectural Intelligence</div>
            </div>
          </div>

          <div className="h-5 w-[1px] bg-[#283449] mx-1" />

          {/* Project dropdown / switcher */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#748197]">Project</span>
            <ChevronRight className="h-3 w-3 text-[#748197]" />
            <select
              value={project.id}
              onChange={(e) => loadWorkspace(e.target.value)}
              className="rounded-lg border border-[#283449] bg-[#182131] px-2.5 py-1 text-xs font-semibold text-[#F7F8FC] focus:border-[#FF1738] focus:outline-none cursor-pointer"
            >
              {projectsList.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#182131] text-white">
                  {p.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowNewProjectModal(true)}
              className="flex items-center gap-1 rounded-lg border border-[#283449] bg-[#182131] px-2 py-1 text-xs font-medium text-[#AAB4C5] hover:border-[#FF1738] hover:text-white transition"
              title="Create New Project"
            >
              <Plus className="h-3 w-3" />
              <span className="hidden sm:inline">New</span>
            </button>
          </div>
        </div>

        {/* Center: Segmented workspace mode selector */}
        <div className="flex items-center rounded-xl border border-[#283449] bg-[#182131] p-1">
          <button
            onClick={() => {
              setWorkspaceMode("3D");
              setViewMode("3D");
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              workspaceMode === "3D"
                ? "bg-[#FF1738] text-white shadow-[0_0_14px_rgba(255,23,56,0.35)]"
                : "text-[#AAB4C5] hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>3D View</span>
          </button>
          <button
            onClick={() => {
              setWorkspaceMode("2D");
              setViewMode("2D");
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              workspaceMode === "2D"
                ? "bg-[#FF1738] text-white shadow-[0_0_14px_rgba(255,23,56,0.35)]"
                : "text-[#AAB4C5] hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>2D Plan</span>
          </button>
          <button
            onClick={() => {
              setWorkspaceMode("BLUEPRINT");
              setViewMode("2D");
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              workspaceMode === "BLUEPRINT"
                ? "bg-[#FF1738] text-white shadow-[0_0_14px_rgba(255,23,56,0.35)]"
                : "text-[#AAB4C5] hover:text-white hover:bg-white/[0.04]"
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>Blueprint</span>
          </button>
        </div>

        {/* Right: Auto Saved, Notification, Fullscreen, Role, Avatar */}
        <div className="flex items-center gap-2.5">
          {/* Auto Saved Status */}
          <div className="flex items-center gap-1.5 rounded-full border border-[#18D99A]/30 bg-[#18D99A]/10 px-2.5 py-1 text-xs font-medium text-[#18D99A]">
            <Check className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Auto Saved</span>
          </div>

          {/* Notification Bell */}
          <button
            onClick={() => {
              setActiveRightTab("share");
            }}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#283449] bg-[#182131] text-[#AAB4C5] hover:text-white hover:border-[#FF1738]/50 transition"
            title="Notifications & Activity"
          >
            <Bell className="h-3.5 w-3.5" />
            {project.comments.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF1738] text-[9px] font-bold text-white">
                {project.comments.length}
              </span>
            )}
          </button>

          {/* Fullscreen Expand Control */}
          <button
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#283449] bg-[#182131] text-[#AAB4C5] hover:text-white transition"
            title="Toggle Fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>

          {/* Server-Enforced Role Selector */}
          <div className="hidden lg:flex items-center gap-1 rounded-lg border border-[#283449] bg-[#182131] px-2 py-1 text-xs text-[#AAB4C5]">
            <UserCheck className="h-3.5 w-3.5 text-[#18D99A]" />
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value)}
              className="bg-transparent text-xs font-medium text-[#F7F8FC] focus:outline-none cursor-pointer"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.code} value={r.code} className="bg-[#182131] text-white">
                  {r.label.split(" (")[0]}
                </option>
              ))}
            </select>
          </div>

          {/* User Avatar */}
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#202B3D] border border-[#283449] text-xs font-bold text-[#F7F8FC]"
            title={`Logged in: ${currentRoleObj.user}`}
          >
            AT
          </div>
        </div>
      </header>

      {/* SECTION 5: MODELING TOOLBAR (70–76px) */}
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#283449] bg-[#111827]/90 px-4 backdrop-blur-md z-20 overflow-x-auto select-none">
        <div className="flex items-center gap-1">
          {[
            { id: "SELECT", label: "Select", icon: <MousePointer className="h-4 w-4" />, shortcut: "V" },
            { id: "MOVE", label: "Move", icon: <Move className="h-4 w-4" />, shortcut: "M" },
            { id: "ROTATE", label: "Rotate", icon: <RotateCw className="h-4 w-4" />, shortcut: "R" },
            { id: "SCALE", label: "Scale", icon: <Maximize className="h-4 w-4" />, shortcut: "S" },
          ].map((tool) => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveTool(tool.id as any);
                if (tool.id === "MOVE") setGizmoTransformMode("translate");
                if (tool.id === "ROTATE") setGizmoTransformMode("rotate");
                if (tool.id === "SCALE") setGizmoTransformMode("scale");
                if (!selectedObject && tool.id !== "SELECT") {
                  showNotice("warning", `Click any 3D object to ${tool.label.toLowerCase()} with the Three.js gizmo.`);
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 h-14 w-16 rounded-xl transition ${
                activeTool === tool.id
                  ? "bg-[#FF1738] text-white shadow-[0_0_16px_rgba(255,23,56,0.35)]"
                  : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
              }`}
              title={`${tool.label} (${tool.shortcut})`}
            >
              {tool.icon}
              <span className="text-[11px] font-medium">{tool.label}</span>
            </button>
          ))}

          <div className="h-8 w-[1px] bg-[#283449] mx-1.5" />

          {[
            { id: "ROOM", label: "Room", icon: <Home className="h-4 w-4" />, shortcut: "Space" },
            { id: "FURNITURE", label: "Furniture", icon: <Sofa className="h-4 w-4" />, shortcut: "F" },
            { id: "LIGHTING", label: "Lighting", icon: <Lamp className="h-4 w-4" />, shortcut: "L" },
            { id: "MATERIALS", label: "Materials", icon: <Palette className="h-4 w-4" />, shortcut: "B" },
          ].map((tool) => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveTool(tool.id as any);
                if (tool.id === "ROOM") {
                  setActiveRightTab("properties");
                  if (!selectedSpaceId && levels[0]?.spaces[0]) {
                    handleSelectSpace(levels[0].spaces[0].id);
                  }
                }
                if (tool.id === "FURNITURE") setFurnitureDrawerOpen(true);
                if (tool.id === "LIGHTING") {
                  setDayNightMode((m) => (m === "DAY" ? "NIGHT" : "DAY"));
                  showNotice("success", dayNightMode === "DAY" ? "Night Architectural Lighting Active" : "Daylight 5500K Active");
                }
                if (tool.id === "MATERIALS") setActiveRightTab("properties");
              }}
              className={`flex flex-col items-center justify-center gap-1 h-14 w-16 rounded-xl transition ${
                activeTool === tool.id
                  ? "bg-[#FF1738] text-white shadow-[0_0_16px_rgba(255,23,56,0.35)]"
                  : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
              }`}
              title={`${tool.label} (${tool.shortcut})`}
            >
              {tool.icon}
              <span className="text-[11px] font-medium">{tool.label}</span>
            </button>
          ))}

          <div className="h-8 w-[1px] bg-[#283449] mx-1.5" />

          {[
            { id: "RENDER", label: "Render", icon: <Camera className="h-4 w-4" />, shortcut: "P" },
            { id: "WALKTHROUGH", label: "Walkthrough", icon: <Footprints className="h-4 w-4" />, shortcut: "W" },
            { id: "MEASURE", label: "Measure", icon: <Ruler className="h-4 w-4" />, shortcut: "T" },
            { id: "EXPORT", label: "Export", icon: <Download className="h-4 w-4" />, shortcut: "E" },
          ].map((tool) => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveTool(tool.id as any);
                if (tool.id === "RENDER") {
                  showNotice("success", "Photo-realistic 4K raytrace preview rendered!");
                }
                if (tool.id === "WALKTHROUGH") {
                  setWorkspaceMode("3D");
                  setViewMode("3D");
                  setWalkthroughActive(true);
                  showNotice("success", "Walkthrough (WASD) mode active! Use W, A, S, D to explore rooms.");
                }
                if (tool.id === "MEASURE") {
                  setMeasureOverlayActive((m) => !m);
                  showNotice("success", !measureOverlayActive ? "Measurement Tape Overlay Activated" : "Measurement Tape Hidden");
                }
                if (tool.id === "EXPORT") {
                  setActiveRightTab("share");
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 h-14 w-16 rounded-xl transition ${
                activeTool === tool.id
                  ? "bg-[#FF1738] text-white shadow-[0_0_16px_rgba(255,23,56,0.35)]"
                  : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
              }`}
              title={`${tool.label} (${tool.shortcut})`}
            >
              {tool.icon}
              <span className="text-[11px] font-medium">{tool.label}</span>
            </button>
          ))}
        </div>

        {/* Quick Level Selector Pill */}
        <div className="flex items-center gap-1 rounded-xl border border-[#283449] bg-[#182131] p-1">
          <button
            onClick={() => setActiveLevelNumber("ALL")}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              activeLevelNumber === "ALL"
                ? "bg-[#FF1738] text-white"
                : "text-[#AAB4C5] hover:text-white"
            }`}
          >
            All Floors
          </button>
          {levels.map((lvl) => (
            <button
              key={lvl.id}
              onClick={() => setActiveLevelNumber(lvl.level_number)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                activeLevelNumber === lvl.level_number
                  ? "bg-[#FF1738] text-white"
                  : "text-[#AAB4C5] hover:text-white"
              }`}
            >
              {lvl.name}
            </button>
          ))}
        </div>
      </div>

        {/* Live Toast / Validation Banner */}
        {(toast || busyMessage) && (
          <div
            className={`flex items-center justify-between px-4 py-1.5 text-xs font-medium border-b ${
              busyMessage
                ? "bg-[#0D1017] border-[#FF2638]/40 text-white"
                : toast?.type === "error"
                ? "bg-[#FF4D57]/15 border-[#FF4D57]/40 text-[#FF4D57]"
                : toast?.type === "warning"
                ? "bg-[#F5B84B]/15 border-[#F5B84B]/40 text-[#F5B84B]"
                : "bg-[#35D07F]/15 border-[#35D07F]/40 text-[#35D07F]"
            }`}
          >
            <div className="flex items-center gap-2">
              {busyMessage ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#FF2638]" />
              ) : toast?.type === "error" ? (
                <XCircle className="h-3.5 w-3.5 text-[#FF4D57]" />
              ) : toast?.type === "warning" ? (
                <AlertTriangle className="h-3.5 w-3.5 text-[#F5B84B]" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#35D07F]" />
              )}
              <span>{busyMessage || toast?.text}</span>
            </div>
            {toast && (
              <button onClick={() => setToast(null)} className="text-[11px] underline opacity-80 hover:opacity-100">
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* DEDICATED MODULE VIEWS (Sections 7, 8, 12) OR 3D/2D STUDIO WORKSPACE */}
        {activeNavModule === "DASHBOARD" ? (
          <DashboardModuleView
            project={project}
            projectsList={projectsList}
            materials={materials}
            onSelectProject={(projectId) => {
              loadWorkspace(projectId);
            }}
            onOpenModule={(mod) => handleSelectNavModule(mod as NavModuleKey)}
            onOpenNewProjectWizard={() => setShowNewProjectModal(true)}
            onDuplicateProject={handleDuplicateProject}
          />
        ) : activeNavModule === "MY_PROJECTS" ? (
          <MyProjectsModuleView
            project={project}
            projectsList={projectsList}
            onSelectProject={(projectId) => {
              loadWorkspace(projectId);
            }}
            onOpenModule={(mod) => handleSelectNavModule(mod as NavModuleKey)}
            onOpenNewProjectWizard={() => setShowNewProjectModal(true)}
            onDuplicateProject={handleDuplicateProject}
            onResetDemo={handleResetDemo}
          />
        ) : activeNavModule === "CONVERSION_2D_3D" ? (
          <Conversion2DTo3DModuleView
            project={project}
            levels={levels}
            activeLevelNumber={activeLevelNumber}
            materials={materials}
            selectedSpaceId={selectedSpaceId}
            selectedObjectId={selectedObjectId}
            onSelectSpace={handleSelectSpace}
            onSelectObject={handleSelectObject}
            onOpen3DDesigner={() => {
              setActiveNavModule("DESIGNER_3D");
              setViewMode("3D");
            }}
          />
        ) : isTownship ? (
          <TownshipPlannerWorkspace
            project={project}
            viewMode={viewMode}
            presentationMode={presentationMode}
            onTownshipCommand={handleTownshipCommand}
          />
        ) : (
          <div className="flex flex-1 overflow-hidden min-h-0">
            {/* SECTION 6.1: FAR-LEFT ICON RAIL (52px) */}
            <aside className="flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-[#283449] bg-[#111827] py-3 select-none z-20">
              <div className="flex flex-col items-center gap-3">
                <button
                  onClick={() => handleSelectNavModule("DASHBOARD")}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    (activeNavModule as string) === "DASHBOARD"
                      ? "bg-[#FF1738] text-white shadow-[0_0_12px_rgba(255,23,56,0.4)]"
                      : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
                  }`}
                  title="Dashboard & Portfolio"
                >
                  <LayoutDashboard className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setActiveNavModule("DESIGNER_3D");
                    setWorkspaceMode("3D");
                    setViewMode("3D");
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    activeNavModule === "DESIGNER_3D" && workspaceMode === "3D"
                      ? "bg-[#FF1738] text-white shadow-[0_0_12px_rgba(255,23,56,0.4)]"
                      : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
                  }`}
                  title="3D Architectural Workspace"
                >
                  <Box className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setActiveNavModule("PLANS_2D");
                    setWorkspaceMode("2D");
                    setViewMode("2D");
                  }}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    activeNavModule === "PLANS_2D" || workspaceMode === "2D"
                      ? "bg-[#FF1738] text-white shadow-[0_0_12px_rgba(255,23,56,0.4)]"
                      : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
                  }`}
                  title="2D CAD Floor Plans"
                >
                  <Layers className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleSelectNavModule("TOWNSHIP")}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    isTownship
                      ? "bg-[#FF1738] text-white shadow-[0_0_12px_rgba(255,23,56,0.4)]"
                      : "text-[#AAB4C5] hover:bg-[#182131] hover:text-white"
                  }`}
                  title="Township Master Planner"
                >
                  <Map className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setFurnitureDrawerOpen(true);
                    setActiveTool("FURNITURE");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-white transition"
                  title="3D Furniture Library"
                >
                  <Sofa className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setActiveRightTab("share");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-white transition"
                  title="CAD/BIM Exports & Settings"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button
                  onClick={() => setProjectExplorerOpen((o) => !o)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#283449] bg-[#182131] text-[#AAB4C5] hover:text-white hover:border-[#FF1738]/50 transition"
                  title={projectExplorerOpen ? "Collapse Project Explorer" : "Expand Project Explorer"}
                >
                  {projectExplorerOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
                </button>
              </div>
            </aside>

            {/* SECTION 6.2: PROJECT EXPLORER (215px, collapsible) */}
            {projectExplorerOpen && (
              <aside className="flex w-[215px] shrink-0 flex-col border-r border-[#283449] bg-[#111827] overflow-hidden select-none z-10">
                {/* Explorer Header */}
                <div className="flex items-center justify-between border-b border-[#283449] px-3 py-2.5 bg-[#182131]/60">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="h-3.5 w-3.5 text-[#FF1738]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#F7F8FC]">Project Explorer</span>
                  </div>
                  <button
                    onClick={() => setProjectExplorerOpen(false)}
                    className="rounded p-1 text-[#748197] hover:bg-white/[0.06] hover:text-white transition"
                    title="Collapse Explorer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Search Input */}
                <div className="border-b border-[#283449] p-2 bg-[#111827]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-2 h-3 w-3 text-[#748197]" />
                    <input
                      value={projectExplorerSearch}
                      onChange={(e) => setProjectExplorerSearch(e.target.value)}
                      placeholder="Search elements..."
                      className="h-7 w-full rounded-lg border border-[#283449] bg-[#182131] pl-7 pr-2 text-xs text-[#F7F8FC] placeholder:text-[#748197] focus:border-[#FF1738] focus:outline-none"
                    />
                    {projectExplorerSearch && (
                      <button
                        onClick={() => setProjectExplorerSearch("")}
                        className="absolute right-2 top-2 text-[10px] text-[#748197] hover:text-white"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Tree Structure */}
                <div className="flex-1 overflow-y-auto p-2 space-y-2 text-xs">
                  {/* FLOORS Category */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-1.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#748197]">
                      <span>Floors</span>
                      <span className="text-[10px] font-semibold text-[#FF1738]">{levels.length} Levels</span>
                    </div>
                    {levels.map((lvl) => {
                      const isLvlOpen = expandedFloors[String(lvl.level_number)] ?? true;
                      return (
                        <div key={lvl.id} className="rounded-lg bg-[#182131]/40 border border-[#283449]/50 overflow-hidden">
                          <div
                            onClick={() => {
                              setActiveLevelNumber(lvl.level_number);
                              setExpandedFloors((prev) => ({ ...prev, [String(lvl.level_number)]: !isLvlOpen }));
                            }}
                            className={`flex cursor-pointer items-center justify-between px-2 py-1.5 hover:bg-[#182131] transition ${
                              activeLevelNumber === lvl.level_number ? "bg-[#182131] border-l-2 border-[#FF1738]" : ""
                            }`}
                          >
                            <div className="flex items-center gap-1.5 truncate">
                              {isLvlOpen ? <ChevronDown className="h-3 w-3 text-[#748197]" /> : <ChevronRight className="h-3 w-3 text-[#748197]" />}
                              <span className="font-semibold text-[#F7F8FC] truncate">{lvl.name}</span>
                            </div>
                            <span className="text-[10px] text-[#748197]">+{lvl.elevation}&apos;</span>
                          </div>

                          {isLvlOpen && (
                            <div className="space-y-0.5 px-1 pb-1 pt-0.5">
                              {lvl.spaces
                                .filter((sp) => !projectExplorerSearch || sp.name.toLowerCase().includes(projectExplorerSearch.toLowerCase()))
                                .map((sp) => {
                                  const isSel = sp.id === selectedSpaceId;
                                  return (
                                    <button
                                      key={sp.id}
                                      onClick={() => handleSelectSpace(sp.id)}
                                      className={`flex w-full items-center justify-between rounded px-2 py-1 text-left transition ${
                                        isSel
                                          ? "bg-[#FF1738] text-white font-semibold shadow-[0_0_10px_rgba(255,23,56,0.3)]"
                                          : "text-[#AAB4C5] hover:bg-[#182131] hover:text-[#F7F8FC]"
                                      }`}
                                    >
                                      <span className="truncate">{sp.name}</span>
                                      <span className={`text-[10px] ${isSel ? "text-white/80" : "text-[#748197]"}`}>
                                        {sp.calculated_area} sf
                                      </span>
                                    </button>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* FURNITURE Category */}
                  <div className="rounded-lg bg-[#182131]/30 border border-[#283449]/40 p-2">
                    <div
                      onClick={() => {
                        setExpandedTreeCategories((prev) => ({ ...prev, furniture: !prev.furniture }));
                        setFurnitureDrawerOpen(true);
                      }}
                      className="flex cursor-pointer items-center justify-between text-[#AAB4C5] hover:text-white"
                    >
                      <div className="flex items-center gap-2">
                        <Sofa className="h-3.5 w-3.5 text-[#FF1738]" />
                        <span className="font-semibold">Furniture</span>
                      </div>
                      <span className="rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-[#AAB4C5]">
                        {levels.flatMap((l) => l.spaces).reduce((acc, sp) => acc + sp.placed_objects.length, 0)} items
                      </span>
                    </div>
                  </div>

                  {/* MATERIALS Category */}
                  <div className="rounded-lg bg-[#182131]/30 border border-[#283449]/40 p-2">
                    <div
                      onClick={() => {
                        setActiveRightTab("properties");
                        setExpandedTreeCategories((prev) => ({ ...prev, materials: !prev.materials }));
                      }}
                      className="flex cursor-pointer items-center justify-between text-[#AAB4C5] hover:text-white"
                    >
                      <div className="flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-amber-400" />
                        <span className="font-semibold">Materials</span>
                      </div>
                      <span className="rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-[#AAB4C5]">
                        {materials.length} Types
                      </span>
                    </div>
                  </div>

                  {/* TEXTURES Category */}
                  <div className="rounded-lg bg-[#182131]/30 border border-[#283449]/40 p-2">
                    <div className="flex cursor-pointer items-center justify-between text-[#AAB4C5] hover:text-white">
                      <div className="flex items-center gap-2">
                        <Palette className="h-3.5 w-3.5 text-sky-400" />
                        <span className="font-semibold">Textures</span>
                      </div>
                      <span className="rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-[#AAB4C5]">
                        PBR Dual-Ch
                      </span>
                    </div>
                  </div>

                  {/* LIGHTING Category */}
                  <div className="rounded-lg bg-[#182131]/30 border border-[#283449]/40 p-2">
                    <div
                      onClick={() => setDayNightMode((m) => (m === "DAY" ? "NIGHT" : "DAY"))}
                      className="flex cursor-pointer items-center justify-between text-[#AAB4C5] hover:text-white"
                    >
                      <div className="flex items-center gap-2">
                        <Lamp className="h-3.5 w-3.5 text-yellow-400" />
                        <span className="font-semibold">Lighting</span>
                      </div>
                      <span className="rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-yellow-300">
                        {dayNightMode === "DAY" ? "Day 5500K" : "Night Warm"}
                      </span>
                    </div>
                  </div>

                  {/* DECORATIONS Category */}
                  <div className="rounded-lg bg-[#182131]/30 border border-[#283449]/40 p-2">
                    <div className="flex cursor-pointer items-center justify-between text-[#AAB4C5] hover:text-white">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="font-semibold">Decorations</span>
                      </div>
                      <span className="rounded bg-[#182131] px-1.5 py-0.5 text-[10px] text-[#AAB4C5]">
                        Staged
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            )}

            {/* SECTION 7: CENTRAL 3D VIEWPORT (>60% flex-1) */}
            <main className="relative flex flex-1 flex-col overflow-hidden bg-[#090D16] min-w-0">
              {/* Top-Left Perspective Selector */}
              <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-xl border border-[#283449] bg-[#111827]/90 px-3 py-1.5 backdrop-blur-md shadow-lg select-none">
                <Compass className="h-3.5 w-3.5 text-[#FF1738]" />
                <select
                  value={cameraPerspective}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setCameraPerspective(val);
                    showNotice("success", `Camera perspective: ${val}`);
                  }}
                  className="bg-transparent text-xs font-semibold text-[#F7F8FC] focus:outline-none cursor-pointer"
                >
                  <option value="PERSPECTIVE" className="bg-[#182131] text-white">Perspective (45°)</option>
                  <option value="ORTHO" className="bg-[#182131] text-white">Top-Down Ortho</option>
                  <option value="FRONT" className="bg-[#182131] text-white">Front Elevation</option>
                  <option value="ISO" className="bg-[#182131] text-white">Isometric (30°)</option>
                </select>
              </div>

              {/* Top-Right 3D Axis Orientation Gizmo */}
              <div className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#283449] bg-[#111827]/85 backdrop-blur-md shadow-lg select-none pointer-events-none">
                <div className="relative h-8 w-8 flex items-center justify-center">
                  <div className="absolute top-0 text-[9px] font-black text-[#FF1738]">Y</div>
                  <div className="absolute right-0 text-[9px] font-black text-[#18D99A]">X</div>
                  <div className="absolute bottom-0 text-[9px] font-black text-sky-400">Z</div>
                  <div className="h-1.5 w-1.5 rounded-full bg-white/70" />
                </div>
              </div>

              {/* Right Floating Control Stack */}
              <div className="absolute right-4 top-20 z-10 flex flex-col gap-1.5 rounded-2xl border border-[#283449] bg-[#111827]/90 p-1.5 backdrop-blur-md shadow-xl select-none">
                <button
                  onClick={() => showNotice("success", "Zoom In (Use Mouse Wheel for smooth CAD zoom)")}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-white transition"
                  title="Zoom In"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => showNotice("success", "Zoom Out (Use Mouse Wheel for smooth CAD zoom)")}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-white transition"
                  title="Zoom Out"
                >
                  <Minimize className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setSelectedSpaceId(null);
                    setSelectedObjectId(null);
                    showNotice("success", "Framed complete architectural model in view");
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-white transition"
                  title="Fit Model to View"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <div className="h-[1px] w-full bg-[#283449] my-0.5" />
                <button
                  onClick={() => {
                    const modes: Array<"translate" | "rotate" | "scale"> = ["translate", "rotate", "scale"];
                    const next = modes[(modes.indexOf(gizmoTransformMode) + 1) % modes.length];
                    setGizmoTransformMode(next);
                    showNotice("success", `3D Gizmo Mode: ${next.toUpperCase()}`);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-[#FF1738] transition font-bold text-xs"
                  title={`Transform Gizmo Mode: ${gizmoTransformMode.toUpperCase()}`}
                >
                  {gizmoTransformMode === "translate" ? "T" : gizmoTransformMode === "rotate" ? "R" : "S"}
                </button>
                <button
                  onClick={() => setDayNightMode((m) => (m === "DAY" ? "NIGHT" : "DAY"))}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#AAB4C5] hover:bg-[#182131] hover:text-yellow-400 transition"
                  title={`Toggle Lighting: ${dayNightMode === "DAY" ? "Night" : "Day"}`}
                >
                  <Lamp className="h-4 w-4" />
                </button>
              </div>

              {/* Bottom-Left Navigation Helper */}
              <div className="absolute bottom-4 left-4 z-10 hidden sm:flex items-center gap-2 rounded-full border border-[#283449] bg-[#111827]/90 px-3.5 py-1 backdrop-blur-md text-[11px] font-medium text-[#AAB4C5] shadow-lg select-none">
                <span className="flex items-center gap-1"><strong className="text-[#F7F8FC]">Orbit:</strong> Drag</span>
                <span className="text-[#748197]">|</span>
                <span className="flex items-center gap-1"><strong className="text-[#F7F8FC]">Pan:</strong> Shift + Drag</span>
                <span className="text-[#748197]">|</span>
                <span className="flex items-center gap-1"><strong className="text-[#F7F8FC]">Zoom:</strong> Scroll</span>
              </div>

              {/* Viewport Canvas Container */}
              <div className="relative flex-1 overflow-hidden">
                {workspaceMode === "3D" ? (
                  <div className="h-full w-full">
                    <Scene3DCanvas
                      site={project.site}
                      levels={levels}
                      activeLevelNumber={activeLevelNumber}
                      materials={materials}
                      structuralMep={project.structural_mep}
                      showStructuralMep={showStructuralMep}
                      onToggleStructuralMep={() => setShowStructuralMep((v) => !v)}
                      selectedSpaceId={selectedSpaceId}
                      selectedObjectId={selectedObjectId}
                      onSelectSpace={handleSelectSpace}
                      onSelectObject={handleSelectObject}
                      onMoveObjectCommit={(objId, nx, nz, nrot) =>
                        sendEditCommand(
                          { command: "MOVE_OBJECT", object_id: objId, x: nx, z: nz, rotation_y: nrot },
                          `Updated 3D transform via Three.js Gizmo (${nx}', ${nz}', ${nrot}°)`
                        )
                      }
                      units={project.units}
                      forceWalkthrough={walkthroughActive}
                      onWalkthroughModeChange={setWalkthroughActive}
                      roofStyle={building?.roof_style}
                      comments={project.comments}
                    />
                  </div>
                ) : (
                  <div className="h-full w-full">
                    <FloorPlan2D
                      site={project.site}
                      levels={levels}
                      activeLevelNumber={activeLevelNumber}
                      materials={materials}
                      structuralMep={project.structural_mep}
                      showStructuralMep={showStructuralMep}
                      onToggleStructuralMep={() => setShowStructuralMep((v) => !v)}
                      selectedSpaceId={selectedSpaceId}
                      selectedObjectId={selectedObjectId}
                      onSelectSpace={handleSelectSpace}
                      onSelectObject={handleSelectObject}
                      onMoveObjectCommit={(objId, nx, nz) =>
                        sendEditCommand(
                          { command: "MOVE_OBJECT", object_id: objId, x: nx, z: nz },
                          `Moved furniture to (${nx}', ${nz}') in 2D Plan`
                        )
                      }
                      onResizeRoomCommit={(sp, nw, nd) =>
                        sendEditCommand(
                          {
                            command: "RESIZE_ROOM",
                            space_id: sp.id,
                            name: sp.name,
                            width: nw,
                            depth: nd,
                            x: sp.x,
                            z: sp.z,
                          },
                          `Resized ${sp.name} to ${nw}'×${nd}' via 2D CAD Handle`
                        )
                      }
                      onConvertTo3D={() => {
                        setActiveNavModule("CONVERSION_2D_3D");
                      }}
                      units={project.units}
                    />
                  </div>
                )}
              </div>

              {/* SECTION 9: BOTTOM FURNITURE LIBRARY DRAWER (185–195px) */}
              <div
                className={`border-t border-[#283449] bg-[#111827] backdrop-blur-md transition-all duration-200 flex flex-col z-20 ${
                  furnitureDrawerOpen ? "h-[192px]" : "h-9"
                }`}
              >
                {/* Drawer Header Row */}
                <div className="flex h-9 shrink-0 items-center justify-between border-b border-[#283449]/80 px-3 bg-[#182131]/80 select-none">
                  <div className="flex items-center gap-2">
                    <Sofa className="h-4 w-4 text-[#FF1738]" />
                    <span className="text-xs font-bold text-[#F7F8FC]">Furniture Library</span>
                    <span className="rounded bg-[#FF1738]/20 px-1.5 py-0.2 text-[10px] font-bold text-[#FF1738] border border-[#FF1738]/30">
                      {filteredAssets.length}
                    </span>
                  </div>

                  {/* Category Filters */}
                  {furnitureDrawerOpen && (
                    <div className="hidden lg:flex items-center gap-1 overflow-x-auto py-0.5">
                      {[
                        { id: "ALL", label: "All" },
                        { id: "SOFA", label: "Sofas" },
                        { id: "TABLE", label: "Tables" },
                        { id: "BED", label: "Beds" },
                        { id: "CHAIR", label: "Chairs" },
                        { id: "CABINET", label: "Cabinets" },
                        { id: "DECOR", label: "Decor" },
                        { id: "LIGHTING", label: "Lighting" },
                        { id: "OUTDOOR", label: "Outdoor" },
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setFurnitureCategory(cat.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                            furnitureCategory === cat.id
                              ? "bg-[#FF1738] text-white shadow-[0_0_10px_rgba(255,23,56,0.35)]"
                              : "text-[#AAB4C5] hover:bg-[#202B3D] hover:text-white"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Search & Collapse */}
                  <div className="flex items-center gap-2">
                    {furnitureDrawerOpen && (
                      <div className="relative w-44">
                        <Search className="pointer-events-none absolute left-2 top-1.5 h-3 w-3 text-[#748197]" />
                        <input
                          value={furnitureSearch}
                          onChange={(e) => setFurnitureSearch(e.target.value)}
                          placeholder="Search furniture..."
                          className="h-6 w-full rounded-lg border border-[#283449] bg-[#111827] pl-6 pr-2 text-[11px] text-[#F7F8FC] placeholder:text-[#748197] focus:border-[#FF1738] focus:outline-none"
                        />
                      </div>
                    )}
                    <button
                      onClick={() => setFurnitureDrawerOpen((o) => !o)}
                      className="flex items-center gap-1 rounded-lg border border-[#283449] bg-[#111827] px-2 py-1 text-[10px] font-medium text-[#AAB4C5] hover:text-white hover:border-[#FF1738]/40 transition"
                    >
                      {furnitureDrawerOpen ? (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          <span>Collapse</span>
                        </>
                      ) : (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          <span>Expand Library</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Drawer Scrollable Content */}
                {furnitureDrawerOpen && (
                  <div className="relative flex-1 flex items-center overflow-hidden px-3 bg-[#090D16]/50">
                    <div
                      id="furniture-scroll-track"
                      className="flex h-full items-center gap-3 overflow-x-auto py-2 scroll-smooth"
                    >
                      {filteredAssets
                        .filter((a) => {
                          if (furnitureCategory === "ALL") return true;
                          if (furnitureCategory === "SOFA") return a.name.toLowerCase().includes("sofa") || a.subcategory.toLowerCase().includes("sofa");
                          if (furnitureCategory === "TABLE") return a.name.toLowerCase().includes("table") || a.name.toLowerCase().includes("desk");
                          if (furnitureCategory === "BED") return a.name.toLowerCase().includes("bed");
                          if (furnitureCategory === "CHAIR") return a.name.toLowerCase().includes("chair") || a.name.toLowerCase().includes("stool");
                          if (furnitureCategory === "CABINET") return a.name.toLowerCase().includes("cabinet") || a.name.toLowerCase().includes("wardrobe") || a.name.toLowerCase().includes("unit");
                          if (furnitureCategory === "DECOR") return a.category === "DECORATION" || a.name.toLowerCase().includes("rug") || a.name.toLowerCase().includes("plant");
                          if (furnitureCategory === "LIGHTING") return a.category === "LIGHTING" || a.name.toLowerCase().includes("lamp") || a.name.toLowerCase().includes("light");
                          if (furnitureCategory === "OUTDOOR") return a.category === "LANDSCAPING" || a.name.toLowerCase().includes("tree") || a.name.toLowerCase().includes("pool");
                          return true;
                        })
                        .filter((a) => !furnitureSearch || a.name.toLowerCase().includes(furnitureSearch.toLowerCase()))
                        .map((asset) => (
                          <div
                            key={asset.id}
                            className="flex h-[142px] w-[148px] shrink-0 flex-col justify-between rounded-xl border border-[#283449] bg-[#182131] p-2 hover:border-[#FF1738]/50 hover:shadow-[0_0_15px_rgba(255,23,56,0.2)] transition group"
                          >
                            <div className="flex h-[68px] w-full items-center justify-center rounded-lg bg-[#111827] overflow-hidden">
                              <AssetPreviewRender
                                primitive={asset.geometry_primitive}
                                colorHex={asset.default_color_hex}
                                category={asset.category}
                                className="h-12 w-12"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[#F7F8FC] group-hover:text-[#FF1738] transition">
                                {asset.name}
                              </div>
                              <div className="truncate text-[10px] text-[#748197]">
                                {asset.width}&apos;×{asset.depth}&apos; • {asset.subcategory}
                              </div>
                            </div>
                            <button
                              onClick={() => handlePlaceFurnitureAsset(asset)}
                              className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#FF1738] py-1 text-[11px] font-semibold text-white hover:bg-[#E30F2F] shadow-[0_0_10px_rgba(255,23,56,0.3)] transition"
                            >
                              <Plus className="h-3 w-3" /> Place
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </main>

        {/* SECTION 8: RIGHT PERSISTENT PANEL (330–350px) */}
        {!presentationMode && (
          <aside className="flex w-[340px] shrink-0 flex-col border-l border-[#283449] bg-[#111827] overflow-hidden select-none z-10">
            <Tabs value={activeRightTab} onValueChange={setActiveRightTab} className="flex h-full flex-col">
              <div className="border-b border-[#283449] p-2 bg-[#182131]/60">
                <TabsList className="grid w-full grid-cols-4 bg-[#111827] p-1 rounded-xl">
                  <TabsTrigger
                    value="properties"
                    className="data-[state=active]:bg-[#FF1738] data-[state=active]:text-white text-xs font-semibold py-1.5 rounded-lg transition"
                  >
                    Properties
                  </TabsTrigger>
                  <TabsTrigger
                    value="cost"
                    className="data-[state=active]:bg-[#FF1738] data-[state=active]:text-white text-xs font-semibold py-1.5 rounded-lg transition"
                  >
                    Cost
                  </TabsTrigger>
                  <TabsTrigger
                    value="ai"
                    className="data-[state=active]:bg-[#FF1738] data-[state=active]:text-white text-xs font-semibold py-1.5 rounded-lg transition"
                  >
                    AI Assistant
                  </TabsTrigger>
                  <TabsTrigger
                    value="share"
                    className="data-[state=active]:bg-[#FF1738] data-[state=active]:text-white text-xs font-semibold py-1.5 rounded-lg transition"
                  >
                    Share
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* TAB 1: PROPERTIES (Section 8.1) */}
              <TabsContent value="properties" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                {/* Project Details Card */}
                <div className="rounded-xl border border-[#283449] bg-[#182131] p-3 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden border border-[#283449] bg-[#111827]">
                      <ArchitecturalThumbnail
                        variant={
                          project.project_type === "COMMERCIAL"
                            ? "COMMERCIAL"
                            : project.project_type === "TOWNSHIP"
                            ? "TOWNSHIP"
                            : "RESIDENTIAL"
                        }
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#F7F8FC] truncate">{project.name}</span>
                        <button
                          onClick={() => {
                            const newName = window.prompt("Edit Project Name:", project.name);
                            if (newName && newName.trim()) {
                              setProject({ ...project, name: newName.trim() });
                              showNotice("success", `Updated project name to "${newName.trim()}"`);
                            }
                          }}
                          className="text-[11px] font-semibold text-[#FF1738] hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="text-xs text-[#AAB4C5]">
                        {project.project_type === "RESIDENTIAL" ? "Luxury Residential Design" : "Township Master Plan"}
                      </div>
                      <div className="text-[10px] text-[#748197]">{project.authority_jurisdiction}</div>
                    </div>
                  </div>
                </div>

                {/* Project Stats Card */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-[#283449] bg-[#182131] p-2">
                    <div className="text-[10px] text-[#748197]">Built-up Area</div>
                    <div className="text-xs font-bold text-[#F7F8FC]">{project.area_schedule.total_covered_area} sq ft</div>
                  </div>
                  <div className="rounded-xl border border-[#283449] bg-[#182131] p-2">
                    <div className="text-[10px] text-[#748197]">Floors</div>
                    <div className="text-xs font-bold text-[#FF1738]">{levels.length} Floors</div>
                  </div>
                  <div className="rounded-xl border border-[#283449] bg-[#182131] p-2">
                    <div className="text-[10px] text-[#748197]">Rooms</div>
                    <div className="text-xs font-bold text-[#18D99A]">{project.area_schedule.rooms.length} Rooms</div>
                  </div>
                </div>
                {/* Selected Placed Object Inspector */}
                {selectedObject ? (
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="blue">3D Scene Object</Badge>
                        <button
                          onClick={() => setSelectedObjectId(null)}
                          className="text-[11px] text-slate-400 hover:text-white"
                        >
                          Switch to Room
                        </button>
                      </div>
                      <CardTitle className="mt-1">{selectedObject.name}</CardTitle>
                      <div className="text-[11px] text-slate-400">
                        Room: {selectedObject.space_name} • Size: {selectedObject.width}&apos;×
                        {selectedObject.depth}&apos;×{selectedObject.height}&apos;
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="text-xs font-medium text-slate-300">
                        Transform Controls (Position: {selectedObject.x}&apos;, {selectedObject.z}&apos; | Rot:{" "}
                        {selectedObject.rotation_y}°)
                      </div>

                      {/* Directional Nudge Controls */}
                      <div className="grid grid-cols-4 gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            sendEditCommand({
                              command: "MOVE_OBJECT",
                              object_id: selectedObject.id,
                              x: selectedObject.x - 1.5,
                              z: selectedObject.z,
                            })
                          }
                        >
                          ← West
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            sendEditCommand({
                              command: "MOVE_OBJECT",
                              object_id: selectedObject.id,
                              x: selectedObject.x + 1.5,
                              z: selectedObject.z,
                            })
                          }
                        >
                          East →
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            sendEditCommand({
                              command: "MOVE_OBJECT",
                              object_id: selectedObject.id,
                              x: selectedObject.x,
                              z: selectedObject.z - 1.5,
                            })
                          }
                        >
                          ↑ North
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            sendEditCommand({
                              command: "MOVE_OBJECT",
                              object_id: selectedObject.id,
                              x: selectedObject.x,
                              z: selectedObject.z + 1.5,
                            })
                          }
                        >
                          ↓ South
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "MOVE_OBJECT",
                                object_id: selectedObject.id,
                                rotation_y: (selectedObject.rotation_y + 45) % 360,
                              },
                              "Rotated object +45°"
                            )
                          }
                        >
                          <RotateCw className="h-3.5 w-3.5" /> Rotate 45°
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "DUPLICATE_OBJECT",
                                object_id: selectedObject.id,
                              },
                              "Duplicated object (FR-061)"
                            )
                          }
                        >
                          <Copy className="h-3.5 w-3.5" /> Duplicate
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            sendEditCommand(
                              {
                                command: "DELETE_OBJECT",
                                object_id: selectedObject.id,
                              },
                              "Removed object from scene"
                            );
                            setSelectedObjectId(null);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {/* Object Finish Swatches */}
                      <div className="pt-2 border-t border-slate-800">
                        <div className="mb-1.5 text-xs font-medium text-slate-300">Object Material / Finish</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {materials.slice(0, 6).map((mat) => (
                            <button
                              key={mat.id}
                              onClick={() =>
                                sendEditCommand(
                                  {
                                    command: "APPLY_MATERIAL",
                                    target_type: "OBJECT",
                                    target_id: selectedObject.id,
                                    material_id: mat.id,
                                  },
                                  `Applied ${mat.name} to ${selectedObject.name}`
                                )
                              }
                              className="flex items-center gap-2 rounded border border-slate-800 bg-slate-950 p-1.5 text-left text-[11px] hover:border-amber-500/50"
                            >
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                                style={{ backgroundColor: mat.color_hex }}
                              />
                              <span className="truncate">{mat.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : null}

                {/* Selected Room / Space Inspector */}
                {selectedSpace && (
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="default">{selectedSpace.code}</Badge>
                        <span className="text-xs font-bold text-amber-400">
                          {selectedSpace.calculated_area} sq.{project.units}
                        </span>
                      </div>
                      <CardTitle className="mt-1">{selectedSpace.name}</CardTitle>
                      <div className="text-[11px] text-slate-400">
                        {selectedSpace.level_name} • Type: {selectedSpace.room_type}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {/* Parametric Room Dimensions Editor (FR-013, FR-035) */}
                      <div className="space-y-2 rounded-md border border-slate-800 bg-slate-950/70 p-2.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                          <span>Parametric Room Dimensions</span>
                          <Move className="h-3.5 w-3.5 text-amber-400" />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Room Label</label>
                          <Input
                            value={roomNameInput}
                            onChange={(e) => setRoomNameInput(e.target.value)}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400">
                              Width ({project.units})
                            </label>
                            <Input
                              type="number"
                              step="0.5"
                              value={roomWidthInput}
                              onChange={(e) => setRoomWidthInput(e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400">
                              Depth ({project.units})
                            </label>
                            <Input
                              type="number"
                              step="0.5"
                              value={roomDepthInput}
                              onChange={(e) => setRoomDepthInput(e.target.value)}
                            />
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="w-full"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "RESIZE_ROOM",
                                space_id: selectedSpace.id,
                                name: roomNameInput,
                                width: parseFloat(roomWidthInput),
                                depth: parseFloat(roomDepthInput),
                                x: selectedSpace.x,
                                z: selectedSpace.z,
                              },
                              `Updated ${roomNameInput} geometry and recalculated area schedule.`
                            )
                          }
                        >
                          Apply Geometry & Recalculate 2D/3D
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "TOGGLE_ROOM_FURNISHED",
                                space_id: selectedSpace.id,
                              },
                              selectedSpace.placed_objects.length > 0
                                ? `Cleared ${selectedSpace.name} to Unfurnished Shell (FR-043).`
                                : `Auto-furnished ${selectedSpace.name} from room template (FR-043 / FR-044).`
                            )
                          }
                        >
                          {selectedSpace.placed_objects.length > 0
                            ? "Switch to Unfurnished Shell (FR-043)"
                            : "Auto-Furnish Room Template (FR-044)"}
                        </Button>
                      </div>

                      {/* Floor Surface Material Swatches (FR-069 & Section 15 3D Lit Spheres) */}
                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Palette className="h-3.5 w-3.5 text-[#FF2638]" /> Floor Surface PBR Finish
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {materials
                            .filter((m) => ["MARBLE", "WOOD", "FLOOR_TILE", "EXTERIOR"].includes(m.category))
                            .map((mat) => {
                              const active = selectedSpace.floor_material_id === mat.id;
                              return (
                                <button
                                  key={mat.id}
                                  onClick={() =>
                                    sendEditCommand(
                                      {
                                        command: "APPLY_MATERIAL",
                                        target_type: "SPACE",
                                        target_id: selectedSpace.id,
                                        surface: "floor",
                                        material_id: mat.id,
                                      },
                                      `Applied ${mat.name} to ${selectedSpace.name} floor.`
                                    )
                                  }
                                  className={`flex items-center gap-2 rounded-xl border p-1.5 text-left text-[11px] transition ${
                                    active
                                      ? "border-[#FF2638] bg-[#FF2638]/15 text-white font-semibold shadow-[0_0_12px_rgba(255,38,56,0.2)]"
                                      : "border-white/[0.08] bg-[#080A0F] text-[#A7AFBC] hover:border-white/[0.2] hover:text-white"
                                  }`}
                                >
                                  <MaterialSphereSwatch
                                    colorHex={mat.color_hex}
                                    category={mat.category}
                                    roughness={mat.roughness}
                                    className="h-6 w-6"
                                  />
                                  <span className="truncate">{mat.name}</span>
                                </button>
                              );
                            })}
                        </div>
                      </div>

                      {/* Wall Paint / Cladding Swatches */}
                      <div>
                        <div className="mb-1.5 text-xs font-semibold text-white">
                          Wall Paint &amp; Cladding PBR Finish
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {materials
                            .filter((m) => ["WALL_PAINT", "EXTERIOR", "MARBLE"].includes(m.category))
                            .map((mat) => {
                              const active = selectedSpace.wall_material_id === mat.id;
                              return (
                                <button
                                  key={mat.id}
                                  onClick={() =>
                                    sendEditCommand(
                                      {
                                        command: "APPLY_MATERIAL",
                                        target_type: "SPACE",
                                        target_id: selectedSpace.id,
                                        surface: "wall",
                                        material_id: mat.id,
                                      },
                                      `Applied ${mat.name} to ${selectedSpace.name} walls.`
                                    )
                                  }
                                  className={`flex items-center gap-2 rounded-xl border p-1.5 text-left text-[11px] transition ${
                                    active
                                      ? "border-[#FF2638] bg-[#FF2638]/15 text-white font-semibold shadow-[0_0_12px_rgba(255,38,56,0.2)]"
                                      : "border-white/[0.08] bg-[#080A0F] text-[#A7AFBC] hover:border-white/[0.2] hover:text-white"
                                  }`}
                                >
                                  <MaterialSphereSwatch
                                    colorHex={mat.color_hex}
                                    category={mat.category}
                                    roughness={mat.roughness}
                                    className="h-6 w-6"
                                  />
                                  <span className="truncate">{mat.name}</span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* FR-040, FR-041 & Section 4.2: Building Exterior Facade, Roof Style & Renovation Extension */}
                {building && (
                  <Card className="border-slate-800 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-xs text-amber-300">
                          Exterior Façade, Roof & Renovation (FR-040 / Sec 4.2)
                        </CardTitle>
                        <Badge variant="outline">{building.roof_style}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2.5 text-xs">
                      <div>
                        <label className="text-[10px] text-slate-400">Roof Architectural Style (FR-040)</label>
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          {["FLAT_PARAPET", "SOLAR_PERGOLA_ROOF", "PITCHED_SLATE_GABLE", "COURTYARD_SKYLIGHT"].map(
                            (rs) => (
                              <button
                                key={rs}
                                onClick={() =>
                                  sendEditCommand(
                                    {
                                      command: "UPDATE_BUILDING_EXTERIOR",
                                      roof_style: rs,
                                      exterior_wall_material: building.exterior_wall_material,
                                    },
                                    `Updated building roof style to '${rs}' (FR-040).`
                                  )
                                }
                                className={`rounded border px-2 py-1 text-[10px] font-semibold transition ${
                                  building.roof_style === rs
                                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                                    : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
                                }`}
                              >
                                {rs.replace(/_/g, " ")}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="pt-1 border-t border-slate-800 space-y-1.5">
                        <div className="text-[10px] font-semibold uppercase text-slate-400">
                          Renovation & Floor Extension Workflows (Section 4.2)
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "ADD_RENOVATION_EXTENSION",
                                extension_type: "PENTHOUSE_MUMTY",
                              },
                              "Added Penthouse & Rooftop Solar Deck Floor Extension (Section 4.2)!"
                            )
                          }
                        >
                          <Plus className="h-3.5 w-3.5 text-amber-400" /> Add Penthouse & Solar Deck Floor Extension
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full justify-start"
                          onClick={() =>
                            sendEditCommand(
                              {
                                command: "ADD_RENOVATION_EXTENSION",
                                extension_type: "REAR_SUNROOM_ANNEX",
                              },
                              "Added Ground Floor Rear Sunroom Extension (Section 4.2)!"
                            )
                          }
                        >
                          <Plus className="h-3.5 w-3.5 text-emerald-400" /> Add Rear Glass Sunroom & Study Extension
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* TAB 2: SEARCHABLE ASSET LIBRARY (FR-065..FR-068) */}
              <TabsContent value="assets" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                <div className="space-y-2">
                  <Input
                    placeholder="Search sofas, beds, islands, lighting, cars..."
                    value={assetSearch}
                    onChange={(e) => setAssetSearch(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-1">
                    {["ALL", "FAVORITES", "FURNITURE", "KITCHEN_BATH", "LIGHTING", "DECORATION", "STRUCTURE"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setAssetCategoryFilter(cat)}
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold transition ${
                          assetCategoryFilter === cat
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        {cat === "FAVORITES" ? "★ FAVORITES" : cat.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] text-slate-400">
                  Target Room:{" "}
                  <span className="font-semibold text-amber-300">
                    {selectedSpace?.name || "Select a room first"}
                  </span>
                </div>

                <div className="space-y-2">
                  {filteredAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#080A0F] p-2.5 hover:border-[#FF2638]/50 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AssetPreviewRender
                          primitive={asset.geometry_primitive}
                          category={asset.category}
                          colorHex={asset.default_color_hex}
                          className="h-11 w-11 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-white">{asset.name}</div>
                          <div className="text-[10px] text-[#A7AFBC]">
                            {asset.subcategory} • {asset.width}&apos;×{asset.depth}&apos;×{asset.height}&apos; •{" "}
                            {asset.style}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            setFavoriteAssetIds((prev) =>
                              prev.includes(asset.id) ? prev.filter((id) => id !== asset.id) : [...prev, asset.id]
                            )
                          }
                          className={`rounded px-1.5 py-1 text-xs ${
                            favoriteAssetIds.includes(asset.id) ? "text-[#FF2638]" : "text-[#6D7582] hover:text-white"
                          }`}
                          title="Toggle Favorite Asset (FR-068)"
                        >
                          ★
                        </button>
                        <Button
                          size="sm"
                          disabled={!selectedSpace}
                          onClick={() => {
                            if (!selectedSpace) return;
                            sendEditCommand(
                              {
                                command: "PLACE_ASSET",
                                asset_id: asset.id,
                                space_id: selectedSpace.id,
                                level_id: selectedSpace.level,
                              },
                              `Placed '${asset.name}' in ${selectedSpace.name}`
                            );
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" /> Place
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* FR-068: Approved Custom 3D Asset Upload */}
                <Card className="border-slate-800 bg-slate-950">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs text-amber-300">
                      Approved Custom 3D Asset Upload (FR-068)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Input
                      placeholder="Custom Asset Name (e.g., Chinioti Carved Console)"
                      value={customAssetName}
                      onChange={(e) => setCustomAssetName(e.target.value)}
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <Input
                        type="number"
                        placeholder="W (ft)"
                        value={customAssetW}
                        onChange={(e) => setCustomAssetW(e.target.value)}
                      />
                      <Input
                        type="number"
                        placeholder="D (ft)"
                        value={customAssetD}
                        onChange={(e) => setCustomAssetD(e.target.value)}
                      />
                      <Input
                        type="number"
                        placeholder="H (ft)"
                        value={customAssetH}
                        onChange={(e) => setCustomAssetH(e.target.value)}
                      />
                    </div>
                    <Button size="sm" variant="outline" className="w-full" onClick={handleCreateCustomAsset}>
                      <Upload className="h-3.5 w-3.5" /> Register Custom Asset in Catalog
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* TAB 3: CONTROLLED AI DESIGN ASSISTANT (FR-070..FR-079, Section 10) */}
              <TabsContent value="ai" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                {activeNavModule === "MOODBOARD" && (
                  <ProjectMoodboard
                    projectId={project.id}
                    items={project.moodboard_items}
                    role={activeRole}
                    userName={currentRoleObj.user}
                    onProjectUpdated={setProject}
                  />
                )}
                {activeNavModule === "INTERIOR_DESIGN" && (
                  <RoomPhotoRedesign projectId={project.id} themes={project.style_themes || []} onProjectUpdated={setProject} />
                )}
                <Card className="border-amber-500/30 bg-slate-950/90">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-1.5 text-amber-400">
                        <Sparkles className="h-4 w-4" /> Controlled AI Design Assistant
                      </CardTitle>
                      <Badge variant="emerald">10-Stage Tool Gateway</Badge>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Context: <strong className="text-slate-200">{selectedSpace?.name || "Entire Project"}</strong>.
                      Executes only allowlisted Django tools with deterministic geometry verification.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {/* 4 Suggested Action Pills (Section 8.3) */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-semibold text-slate-400">Suggested Architectural Actions:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => setAiPrompt("Optimize room layout and spatial circulation according to bylaws")}
                          className="rounded-lg border border-[#283449] bg-[#182131] px-2 py-1.5 text-left text-[11px] text-[#AAB4C5] hover:border-[#FF1738] hover:text-white transition"
                        >
                          ⚡ Optimize layout
                        </button>
                        <button
                          onClick={() => setAiPrompt("Suggest luxury Italian Carrara marble and warm teak wall finishes")}
                          className="rounded-lg border border-[#283449] bg-[#182131] px-2 py-1.5 text-left text-[11px] text-[#AAB4C5] hover:border-[#FF1738] hover:text-white transition"
                        >
                          🎨 Suggest materials
                        </button>
                        <button
                          onClick={() => setAiPrompt(`Auto-furnish ${selectedSpace?.name || 'Grand Family Lounge'} with modern contemporary furniture`)}
                          className="rounded-lg border border-[#283449] bg-[#182131] px-2 py-1.5 text-left text-[11px] text-[#AAB4C5] hover:border-[#FF1738] hover:text-white transition"
                        >
                          🛋️ Furnish selected room
                        </button>
                        <button
                          onClick={() => setAiPrompt("Explain primary cost drivers and provide value engineering suggestions")}
                          className="rounded-lg border border-[#283449] bg-[#182131] px-2 py-1.5 text-left text-[11px] text-[#AAB4C5] hover:border-[#FF1738] hover:text-white transition"
                        >
                          💰 Explain cost
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="e.g., 'Apply walnut wood floor to the Grand Family Lounge' or 'Expand the Chef Kitchen dimensions'"
                      className="w-full rounded-md border border-slate-700 bg-slate-900 p-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                    <p className="text-[9px] leading-relaxed text-slate-500">When configured, submitting sends your prompt, project summary, and selected reference titles and notes to the OpenAI model. Stored image files are not included in AI requests.</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoExecuteLowImpact}
                          onChange={(e) => setAutoExecuteLowImpact(e.target.checked)}
                          className="rounded border-slate-700"
                        />
                        Auto-execute low-impact material/object edits
                      </label>
                    </div>
                    <Button size="sm" className="w-full" onClick={() => handleSubmitAI()}>
                      <Send className="h-3.5 w-3.5" /> Submit to AI Orchestrator
                    </Button>

                    {/* Quick Demo Prompts (Section 22) */}
                    <div className="pt-2 border-t border-slate-800 space-y-1">
                      <div className="text-[10px] font-semibold uppercase text-slate-400">
                        One-Click Section 22 Demo Prompts:
                      </div>
                      {[
                        "Apply warm oak parquet flooring to the Grand Family Lounge",
                        "Place a Brass Halo Chandelier in the Grand Family Lounge",
                        "Expand the Chef Kitchen dimensions by 2 ft (High-Impact Confirmation Gate)",
                        "Calculate deterministic room area schedule",
                      ].map((sample) => (
                        <button
                          key={sample}
                          onClick={() => handleSubmitAI(sample)}
                          className="block w-full rounded border border-slate-800 bg-slate-900/70 px-2 py-1 text-left text-[11px] text-slate-300 hover:border-amber-500/40 hover:text-white"
                        >
                          → {sample}
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* FR-030: Conceptual 2D/3D Building Layout Alternatives */}
                {project.layout_alternatives && project.layout_alternatives.length > 0 && (
                  <Card className="border-emerald-500/30 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-1.5 text-emerald-400 text-xs">
                          <Layers className="h-3.5 w-3.5" /> Conceptual 2D/3D Layout Alternatives (FR-030)
                        </CardTitle>
                        <Badge variant="emerald">3 Options</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-1.5">
                      {project.layout_alternatives.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => handleApplyLayoutAlternative(opt.id)}
                          className="flex flex-col rounded border border-slate-800 bg-slate-900/80 p-2 text-left transition hover:border-emerald-500/60"
                        >
                          <span className="text-xs font-semibold text-slate-100">{opt.label}</span>
                          <span className="text-[10px] text-slate-400">{opt.description}</span>
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Phase 4: 1-Click Interior/Exterior Design Alternative Style Themes (Section 4.2) */}
                {project.style_themes && project.style_themes.length > 0 && (
                  <Card className="border-sky-500/30 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-1.5 text-sky-400 text-xs">
                          <Palette className="h-3.5 w-3.5" /> 1-Click Design Alternative Themes
                        </CardTitle>
                        <Badge variant="blue">{project.style_preference}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-1.5">
                      {project.style_themes.map((th) => (
                        <button
                          key={th.id}
                          onClick={() => handleApplyStyleTheme(th.id)}
                          className="flex flex-col rounded border border-slate-800 bg-slate-900/80 p-2 text-left transition hover:border-sky-500/60"
                        >
                          <span className="text-xs font-semibold text-slate-100">{th.label}</span>
                          <span className="text-[10px] text-slate-400">{th.description}</span>
                        </button>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* AI Action History & Confirmation Cards */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300">
                    AI Proposals & Allowlisted Tool Audit Log
                  </div>
                  {project.ai_actions.map((act) => (
                    <div
                      key={act.id}
                      className={`rounded-lg border p-2.5 text-xs space-y-2 ${
                        act.status === "PROPOSED"
                          ? "border-amber-500 bg-amber-950/25"
                          : act.status === "BLOCKED"
                          ? "border-red-500/60 bg-red-950/20"
                          : "border-slate-800 bg-slate-950/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Badge
                          variant={
                            act.status === "EXECUTED"
                              ? "emerald"
                              : act.status === "PROPOSED"
                              ? "default"
                              : "destructive"
                          }
                        >
                          {act.status}
                        </Badge>
                        <span className="text-[10px] text-slate-400">{act.actor_name}</span>
                      </div>
                      <div className="font-medium text-slate-100">&ldquo;{act.user_prompt}&rdquo;</div>
                      <div className="text-[11px] text-slate-300">{act.explanation}</div>

                      {act.proposed_tool_calls.length > 0 && (
                        <div className="rounded bg-slate-900 p-1.5 font-mono text-[10px] text-sky-300">
                          {act.proposed_tool_calls.map((tc, idx) => (
                            <div key={idx}>
                              tool: {tc.tool}({JSON.stringify(tc.parameters)})
                            </div>
                          ))}
                        </div>
                      )}

                      {act.status === "PROPOSED" && (
                        <div className="space-y-1.5 pt-1">
                          {act.high_impact_reason && (
                            <div className="text-[11px] text-amber-300 flex items-center gap-1">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              {act.high_impact_reason}
                            </div>
                          )}
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => handleConfirmAI(act, "APPROVE")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm & Execute
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="flex-1"
                              onClick={() => handleConfirmAI(act, "REJECT")}
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* TAB 3.5: PHASE 2 PRELIMINARY BOQ & COST ESTIMATION (Section 4.2 & 20) */}
              <TabsContent value="cost" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                {project.cost_estimation && (
                  <>
                    <Card className="border-amber-500/30 bg-slate-950">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="flex items-center gap-1.5 text-amber-400">
                            <Calculator className="h-4 w-4" /> Preliminary BOQ & Cost Range
                          </CardTitle>
                          <Badge variant="default">{project.cost_estimation.selected_tier}</Badge>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Source: {project.cost_estimation.rate_source} (Eff:{" "}
                          {project.cost_estimation.rate_effective_date})
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2.5 text-xs">
                        {/* Finish Tier Switcher */}
                        <div className="grid grid-cols-3 gap-1">
                          {(["ECONOMY", "STANDARD", "LUXURY"] as const).map((tier) => (
                            <Button
                              key={tier}
                              size="sm"
                              variant={selectedCostTier === tier ? "default" : "outline"}
                              onClick={() => handleChangeCostTier(tier)}
                            >
                              {tier}
                            </Button>
                          ))}
                        </div>

                        <div className="rounded-md border border-slate-800 bg-slate-900/90 p-2.5 space-y-1">
                          <div className="text-[10px] text-slate-400">
                            Selected Tier Estimate ({project.cost_estimation.total_covered_area_sqft} sq.ft @ PKR{" "}
                            {project.cost_estimation.cost_per_sqft_pkr.toLocaleString()}/sf)
                          </div>
                          <div className="text-base font-extrabold text-emerald-400">
                            PKR {(project.cost_estimation.grand_total_selected_pkr / 1_000_000).toFixed(2)} Million
                          </div>
                          <div className="text-[11px] text-amber-300 font-medium">
                            Range: {project.cost_estimation.cost_range_pkr.formatted_range}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Confidence: {project.cost_estimation.confidence_level}
                          </div>
                        </div>

                        {/* Primary View BOQ Action (Section 8.2 & Flow C) */}
                        <button
                          onClick={() => setBoqModalOpen(true)}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF1738] py-2.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(255,23,56,0.35)] hover:bg-[#E30F2F] transition"
                        >
                          <Calculator className="h-4 w-4" /> View Itemized BOQ Schedule
                        </button>

                        {/* Category Cost Breakdown (Section 8.2) */}
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-semibold text-slate-300">Category Cost Breakdown</div>
                          {[
                            { name: "Civil & Grey Structure", percent: 42, color: "bg-[#FF1738]" },
                            { name: "Finishing, Marble & Tiles", percent: 28, color: "bg-amber-400" },
                            { name: "Joinery, Windows & Doors", percent: 14, color: "bg-sky-400" },
                            { name: "MEP, Electrical & HVAC", percent: 10, color: "bg-emerald-400" },
                            { name: "Interior Decor & Fixtures", percent: 6, color: "bg-purple-400" },
                          ].map((cat) => (
                            <div key={cat.name} className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>{cat.name}</span>
                                <span className="font-semibold text-white">{cat.percent}%</span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                                <div className={`h-full ${cat.color} rounded-full`} style={{ width: `${cat.percent}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* BOQ Line Items */}
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-semibold text-slate-300">
                            Deterministic Quantity Takeoff (BOQ)
                          </div>
                          {project.cost_estimation.boq_lines.map((line) => (
                            <div
                              key={line.code}
                              className="rounded border border-slate-800 bg-slate-900/50 p-2 text-[11px] space-y-0.5"
                            >
                              <div className="font-semibold text-slate-100">{line.label}</div>
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>
                                  Qty: <strong className="text-slate-200">{line.quantity.toLocaleString()}</strong>{" "}
                                  {line.unit} @ PKR {line.unit_rate_pkr.toLocaleString()}
                                </span>
                                <span className="font-bold text-amber-300">
                                  PKR {(line.selected_tier_cost_pkr / 1_000_000).toFixed(2)}M
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Cost Disclaimers (Section 20) */}
                        <div className="rounded border border-amber-500/30 bg-amber-950/20 p-2 text-[10px] text-amber-200/90 space-y-1">
                          <div className="font-bold">Mandatory Cost Assumptions & Disclaimers:</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {project.cost_estimation.assumptions.map((a, idx) => (
                              <li key={idx}>{a}</li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>

              {/* TAB 4: VERSION HISTORY, COMPARISON & AUDIT LOG (FR-006, FR-007) */}
              <TabsContent value="versions" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5">
                      <History className="h-4 w-4 text-amber-400" /> Save Named Version Snapshot
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Input
                      placeholder="e.g., v2.0 — Client Approved Lounge & Oak Finish"
                      value={versionLabel}
                      onChange={(e) => setVersionLabel(e.target.value)}
                    />
                    <div className="flex gap-1.5">
                      <Button size="sm" className="flex-1" onClick={handleCreateVersion}>
                        Save Version
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleCompareLatestVersions}>
                        <GitCompare className="h-3.5 w-3.5" /> Compare Diff
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Version Comparison Output */}
                {diffResult && (
                  <Card className="border-sky-500/40 bg-sky-950/20">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sky-300 text-xs">
                          Diff: v{diffResult.version_a.version_number} vs v{diffResult.version_b.version_number}
                        </CardTitle>
                        <button
                          onClick={() => setDiffResult(null)}
                          className="text-[10px] text-slate-400 hover:text-white"
                        >
                          Close
                        </button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1.5 text-xs">
                      <div>
                        Gross Area Delta:{" "}
                        <strong className="text-amber-300">
                          {diffResult.gross_area_delta >= 0 ? "+" : ""}
                          {diffResult.gross_area_delta} sq.{project.units}
                        </strong>{" "}
                        | Objects Delta:{" "}
                        <strong className="text-sky-300">
                          {diffResult.object_count_delta >= 0 ? "+" : ""}
                          {diffResult.object_count_delta}
                        </strong>
                      </div>
                      {diffResult.room_diffs.length === 0 ? (
                        <div className="text-[11px] text-slate-400">
                          No room area or finish differences between these versions.
                        </div>
                      ) : (
                        diffResult.room_diffs.map((rd) => (
                          <div
                            key={rd.code}
                            className="rounded border border-slate-800 bg-slate-950 p-1.5 text-[11px]"
                          >
                            <div className="font-semibold text-white">
                              {rd.name} ({rd.change})
                            </div>
                            {rd.old_area !== rd.new_area && (
                              <div>
                                Area: {rd.old_area} → <strong>{rd.new_area} sf</strong> ({rd.area_delta} sf)
                              </div>
                            )}
                            {rd.old_floor !== rd.new_floor && (
                              <div>
                                Floor: {rd.old_floor} → <strong className="text-amber-300">{rd.new_floor}</strong>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Saved Versions List */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300">Saved Snapshots</div>
                  {project.versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="default">v{ver.version_number}.0</Badge>
                        <span className="text-[10px] text-slate-400">
                          {ver.total_gross_area} sf • {ver.placed_object_count} objects
                        </span>
                      </div>
                      <div className="font-semibold text-slate-100">{ver.label}</div>
                      <div className="text-[11px] text-slate-400">{ver.description}</div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500">By {ver.author_name}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestoreVersion(ver)}
                        >
                          Restore State
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recent Edit Operations Audit Trail */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <div className="text-xs font-semibold text-slate-300">
                    Immutable Revision Audit Log (FR-007)
                  </div>
                  {project.edit_operations.slice(0, 8).map((op) => (
                    <div
                      key={op.id}
                      className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-amber-300">{op.operation_type}</span>
                        <span className="text-[10px] text-slate-400">{op.actor_name}</span>
                      </div>
                      <div className="text-slate-300">{op.validation_message}</div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* TAB 4: SHARE & EXPORTS (Section 8.4) */}
              <TabsContent value="share" className="flex-1 overflow-y-auto p-3 space-y-3 mt-0">
                {/* CAD & BIM Export Actions Card */}
                <Card className="border-[#283449] bg-[#182131]">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-xs text-white">
                      <Download className="h-4 w-4 text-[#FF1738]" /> Industry CAD & BIM Exports
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExportCADOr3D("pdf")}
                        className="text-xs justify-start border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Download className="h-3.5 w-3.5 mr-1.5 text-sky-400" /> Plan PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExportCADOr3D("dxf")}
                        className="text-xs justify-start border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <FileCode2 className="h-3.5 w-3.5 mr-1.5 text-[#FF1738]" /> 2D DXF CAD
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExportCADOr3D("ifc")}
                        className="text-xs justify-start border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Layers className="h-3.5 w-3.5 mr-1.5 text-cyan-400" /> IFC 4.3 BIM
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExportCADOr3D("obj")}
                        className="text-xs justify-start border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Box className="h-3.5 w-3.5 mr-1.5 text-amber-400" /> 3D OBJ Mesh
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleExportCADOr3D("gltf")}
                        className="text-xs justify-start border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Box className="h-3.5 w-3.5 mr-1.5 text-emerald-400" /> GLTF 2.0 PBR
                      </Button>
                    </div>
                    <div className="flex gap-1.5 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportBoqCsv}
                        className="flex-1 text-xs border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Calculator className="h-3.5 w-3.5 mr-1 text-emerald-400" /> Export BOQ (CSV)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportPrintableDossier}
                        className="flex-1 text-xs border-[#283449] bg-[#111827] hover:bg-[#202B3D] text-slate-200"
                      >
                        <Printer className="h-3.5 w-3.5 mr-1 text-sky-400" /> Print Dossier
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                {/* Automated Authority Bylaw Rule Engine (FR-105, FR-106) */}
                {project.structural_mep && (
                  <Card className="border-cyan-500/30 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-1.5 text-cyan-400 text-xs">
                          Structural & MEP Coordination (Phase 4)
                        </CardTitle>
                        <Button
                          size="sm"
                          variant={showStructuralMep ? "default" : "outline"}
                          onClick={() => setShowStructuralMep((v) => !v)}
                        >
                          {showStructuralMep ? "2D/3D Overlay: ON" : "Show 2D/3D Overlay"}
                        </Button>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {project.structural_mep.summary.column_count} RCC Columns •{" "}
                        {project.structural_mep.summary.beam_count} Beams •{" "}
                        {project.structural_mep.summary.mep_node_count} MEP Risers/Units
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                      {project.structural_mep.coordination_warnings.map((w) => (
                        <div
                          key={w.code}
                          className="rounded border border-amber-500/30 bg-amber-950/20 p-2 text-[11px] space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-amber-300">{w.code}</span>
                            <Badge variant="default">{w.discipline}</Badge>
                          </div>
                          <div className="text-slate-200">{w.message}</div>
                        </div>
                      ))}
                      <div className="text-[10px] text-slate-500">{project.structural_mep.disclaimer}</div>
                    </CardContent>
                  </Card>
                )}

                {project.bylaw_evaluation && (
                  <Card className="border-emerald-500/30 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-1.5 text-emerald-400 text-xs">
                          <ShieldCheck className="h-4 w-4" /> Authority Bylaw Rule Engine (FR-105)
                        </CardTitle>
                        <Badge variant="emerald">
                          {project.bylaw_evaluation.summary.passed}/{project.bylaw_evaluation.summary.total_checks} Pass
                        </Badge>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {project.bylaw_evaluation.rule_set.authority_name} • v
                        {project.bylaw_evaluation.rule_set.version} (Eff:{" "}
                        {project.bylaw_evaluation.rule_set.effective_date})
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                      {project.bylaw_evaluation.results.map((r) => (
                        <div
                          key={r.id}
                          className="rounded border border-slate-800 bg-slate-900/70 p-2 text-[11px] space-y-0.5"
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
                            Measured: <strong>{r.measured_value}</strong> | Limit: {r.required_threshold}
                          </div>
                          <div className="text-[10px] text-slate-400">{r.notes}</div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Professional Governance Status, FR-037 Interior Gate & Warnings (Section 15) */}
                <Card className="border-amber-500/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-amber-300">
                      <ShieldCheck className="h-4 w-4" /> Professional Governance & Interior Gate (FR-037)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-300">
                        Evidence Status: <strong>{project.governance_status_display}</strong>
                      </span>
                      <Badge variant={project.is_ready_for_interior ? "emerald" : "outline"}>
                        {project.is_ready_for_interior ? "Shell Approved for Interior" : "Pending Shell Review"}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={async () => {
                        try {
                          const updated = await apiRequest<ProjectDetail>(
                            `/projects/${project.id}/`,
                            {
                              method: "PATCH",
                              body: JSON.stringify({
                                is_ready_for_interior: !project.is_ready_for_interior,
                              }),
                            },
                            activeRole,
                            currentRoleObj.user
                          );
                          setProject(updated);
                          showNotice(
                            "success",
                            updated.is_ready_for_interior
                              ? "3D Shell reviewed and marked Ready for Interior Design (FR-037)."
                              : "Reverted 3D Shell to Pending Shell Review."
                          );
                        } catch (err: unknown) {
                          showNotice("error", err instanceof Error ? err.message : "Failed to update interior gate.");
                        }
                      }}
                    >
                      {project.is_ready_for_interior
                        ? "Re-Open 3D Shell Review Gate (FR-037)"
                        : "Confirm 3D Shell Ready for Interior Design (FR-037)"}
                    </Button>
                    <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-400">
                      {project.assumptions_and_warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Section 14: Published Format Compatibility Matrix */}
                {project.compatibility_matrix && (
                  <Card className="border-slate-800 bg-slate-950">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-1.5 text-xs text-slate-200">
                        <FileCheck2 className="h-4 w-4 text-amber-400" /> Format Compatibility Matrix (Section 14)
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                      {project.compatibility_matrix.map((fmt) => (
                        <div
                          key={fmt.format}
                          className="rounded border border-slate-800 bg-slate-900/70 p-2 text-[10px] space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-amber-300">{fmt.format}</span>
                            <Badge variant="outline">{fmt.direction}</Badge>
                          </div>
                          <div className="text-slate-300">
                            <strong>Standard:</strong> {fmt.standard}
                          </div>
                          <div className="text-slate-400">
                            <strong>Fidelity:</strong> {fmt.fidelity}
                          </div>
                          <div className="text-slate-500">
                            <strong>Scope Limit:</strong> {fmt.limitations}
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Section 11, 17, 21.2: Pilot Telemetry & Background Worker Job Queue */}
                {project.pilot_telemetry && (
                  <Card className="border-slate-800 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-xs text-sky-400">
                          Pilot Telemetry & Worker Jobs (Section 11 & 21.2)
                        </CardTitle>
                        <Badge variant="emerald">
                          {project.pilot_telemetry.model_quality_metrics.geometry_validation_pass_rate}% Valid
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 text-[11px]">
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="rounded border border-slate-800 bg-slate-900 p-1.5">
                          <div className="text-[10px] text-slate-400">2D/3D Sync Status</div>
                          <div className="font-semibold text-emerald-400">
                            {project.pilot_telemetry.model_quality_metrics.sync_2d_3d_status}
                          </div>
                        </div>
                        <div className="rounded border border-slate-800 bg-slate-900 p-1.5">
                          <div className="text-[10px] text-slate-400">Edits / Revisions</div>
                          <div className="font-semibold text-amber-300">
                            {project.pilot_telemetry.usability_metrics.supported_edits_completed} Edits •{" "}
                            {project.pilot_telemetry.usability_metrics.versions_saved} Versions
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase text-slate-400">
                          Asynchronous Worker Job Queue (Section 11)
                        </div>
                        {project.pilot_telemetry.background_jobs.map((jb) => (
                          <div
                            key={jb.id}
                            className="rounded border border-slate-800 bg-slate-900/70 p-1.5 text-[10px] space-y-0.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-slate-200">{jb.job_type}</span>
                              <span className="text-emerald-400 font-semibold">
                                {jb.status} ({jb.duration_ms}ms)
                              </span>
                            </div>
                            <div className="text-slate-400">{jb.detail}</div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Phase 4: Verified Professional Marketplace (Section 3, 15, 24) */}
                {project.marketplace_professionals && (
                  <Card className="border-emerald-500/30 bg-slate-950">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-1.5 text-emerald-400 text-xs">
                          <UserCheck className="h-4 w-4" /> Verified Professional Marketplace
                        </CardTitle>
                        <Badge variant="emerald">PCATP / PEC</Badge>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Engage a licensed Architect, Structural Engineer, MEP Engineer, or Surveyor for formal review.
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {project.marketplace_professionals.map((pro) => (
                        <div
                          key={pro.id}
                          className="rounded border border-slate-800 bg-slate-900/70 p-2 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-white">{pro.name}</span>
                            <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-300">
                              {pro.verified_badge}
                            </Badge>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {pro.firm} • {pro.city} • ★ {pro.rating} ({pro.review_turnaround_hours}h SLA)
                          </div>
                          <div className="text-[10px] text-slate-300">{pro.specialization}</div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="font-semibold text-amber-300">{pro.fee_pkr}</span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRequestProReview(pro.id)}
                            >
                              Request Review
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* FR-080, FR-081: Revocable Client Presentation Share Links */}
                <Card className="border-sky-500/30 bg-slate-950">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-1.5 text-sky-400 text-xs">
                        <Eye className="h-4 w-4" /> Client Presentation Share Links (FR-080)
                      </CardTitle>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleManageShareLink("CREATE")}
                      >
                        <Plus className="h-3 w-3" /> New Link
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-xs">
                    {(project.share_links || []).map((lnk) => (
                      <div
                        key={lnk.id}
                        className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 p-2 text-[11px]"
                      >
                        <div>
                          <div className="font-mono font-semibold text-sky-300">
                            /share/{lnk.token}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Scope: {lnk.permission_scope} •{" "}
                            {lnk.is_active ? (
                              <span className="text-emerald-400 font-semibold">ACTIVE</span>
                            ) : (
                              <span className="text-red-400 font-semibold">REVOKED</span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          {lnk.is_active && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(`/share/${lnk.token}`, "_blank")}
                                title="Open Read-Only Client Presentation View"
                              >
                                <Eye className="h-3.5 w-3.5" /> Open
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  navigator.clipboard?.writeText(
                                    `${window.location.origin}/share/${lnk.token}`
                                  );
                                  showNotice("success", `Copied client share URL '/share/${lnk.token}' to clipboard.`);
                                }}
                                title="Copy Share Link"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleManageShareLink("REVOKE", lnk.id)}
                              >
                                Revoke
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Imported Source Plan & Scale Calibration Status (FR-020..FR-026) */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-sky-400" /> Source Plan & Scale Calibration
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {project.source_files.map((sf) => (
                      <div key={sf.id} className="rounded border border-slate-800 bg-slate-950 p-2 space-y-1">
                        <div className="font-semibold text-slate-100">{sf.file_name}</div>
                        <div className="text-[10px] text-slate-400">
                          Format: {sf.file_format} • Scale: {sf.scale_px_per_unit} px/{project.units} • Status:{" "}
                          <span className="text-emerald-400">{sf.processing_status}</span>
                        </div>
                        {sf.file && <a className="text-[10px] text-sky-300 underline" href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/projects/${project.id}/plans/${sf.id}/download/`} download={sf.file_name}>Download original plan</a>}
                        {sf.file && <PlanGeometryReview project={project} asset={sf} role={activeRole} userName={currentRoleObj.user} onProjectUpdated={setProject} />}
                        {sf.uncertain_detections.map((d) => (
                          <div key={d.id} className="rounded bg-amber-950/40 p-1.5 text-[10px] text-amber-200">
                            <strong>Detection Flag ({Math.round(d.confidence * 100)}%):</strong> {d.element} —{" "}
                            {d.note}
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="space-y-2 rounded border border-slate-800 bg-slate-950 p-2">
                      <label className="block text-[10px] text-slate-300">Plan image (PNG, JPEG, WebP; max 10 MB)
                        <input className="mt-1 block w-full text-[10px] text-slate-400 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-slate-100" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setPlanFile(event.target.files?.[0] || null)} />
                      </label>
                      <label className="block text-[10px] text-slate-300">Floor
                        <select className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100" value={planLevel} onChange={(event) => setPlanLevel(event.target.value)}>
                          {project.buildings.flatMap((building) => building.levels).map((level) => <option key={level.id} value={level.level_number}>{level.name}</option>)}
                        </select>
                      </label>
                      <label className="block text-[10px] text-slate-300">Scale (image pixels per {project.units})
                        <Input className="mt-1" type="number" min="0.0001" step="any" value={planScale} onChange={(event) => setPlanScale(event.target.value)} />
                      </label>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        disabled={!planFile || !planScale || Number(planScale) <= 0 || Boolean(busyMessage)}
                        onClick={async () => {
                        try {
                          if (!planFile) return;
                          setBusyMessage("Uploading plan image and saving scale assumptions...");
                          const body = new FormData();
                          body.append("file", planFile);
                          body.append("assigned_level_number", planLevel);
                          body.append("scale_px_per_unit", planScale);
                          const updated = await apiRequest<ProjectDetail>(
                            `/projects/${project.id}/plans/`,
                            {
                              method: "POST",
                              body,
                            },
                            activeRole,
                            currentRoleObj.user
                          );
                          setProject(updated);
                          setPlanFile(null);
                          showNotice("success", "Plan image stored. Scale is recorded as an assumption; review geometry and model links before relying on it.");
                        } catch (err: unknown) {
                          showNotice("error", err instanceof Error ? err.message : "Upload failed.");
                        } finally {
                          setBusyMessage(null);
                        }
                      }}
                    >
                        <Upload className="h-3.5 w-3.5" /> Upload & Save Scale Assumption
                    </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Collaboration & Engineering Review Comments (FR-082, FR-083) */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 text-emerald-400" /> Professional Review Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <Input
                      placeholder={`Comment on ${selectedObject?.name || selectedSpace?.name || "Project"}...`}
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                    />
                    <Button size="sm" className="w-full" onClick={handleAddComment}>
                      Post Review Note ({currentRoleObj.user})
                    </Button>

                    <div className="space-y-2 pt-1">
                      {project.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded border border-slate-800 bg-slate-950 p-2 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-200">{c.author_name}</span>
                            <Badge variant={c.review_status === "APPROVED" ? "emerald" : "default"}>
                              {c.review_status}
                            </Badge>
                          </div>
                          <div className="text-[10px] text-amber-300">Target: {c.target_label}</div>
                          <div className="text-[11px] text-slate-300">{c.body}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </aside>
        )}
          </div>
        )}

      {/* SECTION 9: 7-STEP NEW PROJECT SETUP WIZARD WITH LIVE 3D PLOT MASSING PREVIEW */}
      <NewProjectWizardModal
        open={showNewProjectModal}
        onClose={() => setShowNewProjectModal(false)}
        wizTypology={wizTypology}
        setWizTypology={setWizTypology}
        wizName={wizName}
        setWizName={setWizName}
        wizWidth={wizWidth}
        setWizWidth={setWizWidth}
        wizLength={wizLength}
        setWizLength={setWizLength}
        wizFloors={wizFloors}
        setWizFloors={setWizFloors}
        wizBeds={wizBeds}
        setWizBeds={setWizBeds}
        onCreateProject={handleCreateNewProject}
      />

      {/* DETAILED ITEMIZED BOQ SCHEDULE MODAL (Section 8.2 & Flow C) */}
      {boqModalOpen && project.cost_estimation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-[#283449] bg-[#111827] shadow-2xl overflow-hidden text-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#283449] bg-[#182131] px-6 py-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-[#FF1738]" />
                  <h3 className="text-base font-bold text-white">
                    Detailed Itemized Bill of Quantities (BOQ)
                  </h3>
                  <span className="rounded-full bg-[#FF1738]/20 border border-[#FF1738]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF1738]">
                    {project.cost_estimation.selected_tier} TIER
                  </span>
                </div>
                <p className="text-xs text-[#AAB4C5]">
                  {project.name} • {project.cost_estimation.total_covered_area_sqft} sq.ft covered area • Rate source: {project.cost_estimation.rate_source}
                </p>
              </div>
              <button
                onClick={() => setBoqModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#202B3D] hover:text-white transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#283449] bg-[#111827] px-6 py-3">
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-1.5">
                  <div className="text-[10px] text-emerald-400/80">Grand Total Estimate</div>
                  <div className="text-sm font-black text-emerald-400">
                    PKR {(project.cost_estimation.grand_total_selected_pkr / 1_000_000).toFixed(2)} Million
                  </div>
                </div>
                <div className="rounded-lg border border-[#283449] bg-[#182131] px-3 py-1.5">
                  <div className="text-[10px] text-slate-400">Rate / Sq.Ft</div>
                  <div className="text-sm font-bold text-amber-300">
                    PKR {project.cost_estimation.cost_per_sqft_pkr.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportBoqCsv}
                  className="gap-1.5 text-xs border-[#283449] bg-[#182131] hover:bg-[#202B3D] text-slate-200"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-400" /> Export CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="gap-1.5 text-xs border-[#283449] bg-[#182131] hover:bg-[#202B3D] text-slate-200"
                >
                  <Printer className="h-3.5 w-3.5 text-sky-400" /> Print Schedule
                </Button>
              </div>
            </div>

            {/* BOQ Items Table */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#283449] text-[11px] font-semibold text-[#AAB4C5] uppercase">
                    <th className="pb-2.5">Code</th>
                    <th className="pb-2.5">Description</th>
                    <th className="pb-2.5 text-right">Quantity</th>
                    <th className="pb-2.5 text-center">Unit</th>
                    <th className="pb-2.5 text-right">Unit Rate (PKR)</th>
                    <th className="pb-2.5 text-right">Total Cost (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#283449]/60">
                  {project.cost_estimation.boq_lines.map((line) => (
                    <tr key={line.code} className="hover:bg-[#182131]/50 transition">
                      <td className="py-2.5 font-mono text-[11px] font-bold text-slate-300">{line.code}</td>
                      <td className="py-2.5 font-medium text-white">{line.label}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-200">
                        {line.quantity.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-center text-slate-400">{line.unit}</td>
                      <td className="py-2.5 text-right text-slate-300">
                        {line.unit_rate_pkr.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-bold text-amber-300">
                        PKR {line.selected_tier_cost_pkr.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-[#283449] bg-[#182131] px-6 py-3">
              <span className="text-[11px] text-slate-400">
                Confidence: <strong className="text-white">{project.cost_estimation.confidence_level}</strong> • Effective Date: {project.cost_estimation.rate_effective_date}
              </span>
              <Button
                size="sm"
                onClick={() => setBoqModalOpen(false)}
                className="bg-[#FF1738] hover:bg-[#E30F2F] text-xs font-semibold text-white px-5"
              >
                Close Schedule
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
