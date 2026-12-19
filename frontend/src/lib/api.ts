export interface MaterialItem {
  id: string;
  name: string;
  category: string;
  color_hex: string;
  roughness: number;
  metalness: number;
  opacity: number;
  texture_scale: number;
  description: string;
}

export interface AssetItem {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  style: string;
  default_color_hex: string;
  width: number;
  depth: number;
  height: number;
  compatible_room_types: string[];
  geometry_primitive: string;
  metadata: Record<string, unknown>;
}

export interface PlacedObjectItem {
  id: string;
  level: string;
  level_number: number;
  space: string | null;
  space_name: string;
  asset: string;
  asset_detail: AssetItem;
  name: string;
  x: number;
  y: number;
  z: number;
  rotation_y: number;
  scale_x: number;
  scale_y: number;
  scale_z: number;
  width: number;
  depth: number;
  height: number;
  color_hex: string;
  material_id: string;
  updated_at: string;
}

export interface SpaceItem {
  id: string;
  level: string;
  level_number: number;
  level_name: string;
  code: string;
  name: string;
  room_type: "LOUNGE" | "BEDROOM" | "KITCHEN" | "BATHROOM" | "PARKING" | "OUTDOOR" | "CORRIDOR" | "DINING";
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  calculated_area: number;
  floor_material_id: string;
  wall_material_id: string;
  ceiling_material_id: string;
  is_furnished: boolean;
  uncertainty_flag: boolean;
  notes: string;
  placed_objects: PlacedObjectItem[];
}

export interface ElementItem {
  id: string;
  level: string;
  space: string | null;
  name: string;
  element_type: "WALL" | "DOOR" | "WINDOW" | "SLAB" | "STAIR" | "COLUMN" | "ROOF";
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  rotation_y: number;
  material_id: string;
  is_structural: boolean;
}

export interface LevelItem {
  id: string;
  building: string;
  name: string;
  level_number: number;
  elevation: number;
  floor_to_floor_height: number;
  is_visible: boolean;
  is_locked: boolean;
  spaces: SpaceItem[];
  elements: ElementItem[];
  placed_objects: PlacedObjectItem[];
}

export interface BuildingItem {
  id: string;
  project: string;
  name: string;
  typology: string;
  floor_count: number;
  total_height: number;
  exterior_wall_material: string;
  roof_style: string;
  levels: LevelItem[];
}

export interface SiteItem {
  id: string;
  plot_label: string;
  width: number;
  length: number;
  plot_area: number;
  shape: string;
  orientation_deg: number;
  setback_front: number;
  setback_rear: number;
  setback_left: number;
  setback_right: number;
  coordinate_reference: string;
  verification_status: string;
}

export interface SurveyAssetItem {
  id: string;
  file_name: string;
  file: string;
  download_url: string;
  file_format: string;
  assigned_level_number: number;
  scale_px_per_unit: number;
  rotation_deg: number;
  processing_status: string;
  analysis_data: PlanAnalysisData;
  uncertain_detections: Array<{
    id: string;
    element: string;
    confidence: number;
    status: string;
    note: string;
  }>;
  uploaded_at: string;
}

export interface PlanRoomCandidate {
  id: string;
  name: string;
  room_type: SpaceItem["room_type"];
  x: number;
  z: number;
  width: number;
  depth: number;
  confidence: number;
  selected: boolean;
  target_space_id: string;
}

export interface PlanAnalysisData {
  image_width_px?: number;
  image_height_px?: number;
  units?: string;
  scale_px_per_unit?: number;
  model?: string;
  rooms?: PlanRoomCandidate[];
  warnings?: string[];
  reviewed?: boolean;
}

export interface MoodBoardItem {
  id: string;
  item_type: "IMAGE" | "NOTE" | "LINK";
  title: string;
  notes: string;
  source_url: string;
  image: string;
  download_url: string;
  selected_for_ai: boolean;
  created_at: string;
  updated_at: string;
}

export interface ModelVersionItem {
  id: string;
  version_number: number;
  label: string;
  description: string;
  author_name: string;
  author_role: string;
  total_gross_area: number;
  room_count: number;
  placed_object_count: number;
  created_at: string;
}

export interface EditOperationItem {
  id: string;
  actor_name: string;
  actor_role: string;
  operation_type: string;
  target_id: string;
  target_name: string;
  before_state: Record<string, unknown>;
  after_state: Record<string, unknown>;
  validation_status: string;
  validation_message: string;
  is_undone: boolean;
  created_at: string;
}

export interface AIActionItem {
  id: string;
  user_prompt: string;
  resolved_context: Record<string, string>;
  proposed_tool_calls: Array<{
    tool: string;
    parameters: Record<string, unknown>;
  }>;
  requires_confirmation: boolean;
  high_impact_reason: string;
  status: "PROPOSED" | "EXECUTED" | "REJECTED" | "BLOCKED";
  status_display: string;
  explanation: string;
  execution_result: Record<string, unknown>;
  actor_name: string;
  created_at: string;
}

export interface CommentItem {
  id: string;
  target_type: string;
  target_id: string;
  target_label: string;
  author_name: string;
  author_role: string;
  role_display: string;
  body: string;
  review_status: "OPEN" | "APPROVED" | "CHANGE_REQUESTED" | "RESOLVED";
  created_at: string;
}

export interface AreaSchedule {
  units: string;
  plot_area: number;
  ground_footprint_area: number;
  total_covered_area: number;
  total_indoor_habitable_area: number;
  site_coverage_percent: number;
  floor_area_ratio: number;
  levels: Array<{
    level_id: string;
    level_number: number;
    name: string;
    elevation: number;
    total_area: number;
    space_count: number;
    object_count: number;
  }>;
  rooms: Array<{
    id: string;
    code: string;
    name: string;
    level_name: string;
    level_number: number;
    room_type: string;
    width: number;
    depth: number;
    height: number;
    area: number;
    floor_material_id: string;
    wall_material_id: string;
    uncertainty_flag: boolean;
  }>;
  governance_status: string;
  disclaimer: string;
}

export interface CostBOQLine {
  code: string;
  label: string;
  quantity: number;
  unit: string;
  unit_rate_pkr: number;
  selected_tier_cost_pkr: number;
  range_low_pkr: number;
  range_high_pkr: number;
}

export interface CostEstimation {
  project_id: string;
  project_name: string;
  selected_tier: "ECONOMY" | "STANDARD" | "LUXURY";
  currency: string;
  rate_source: string;
  rate_effective_date: string;
  total_covered_area_sqft: number;
  boq_lines: CostBOQLine[];
  structural_and_finishes_total_pkr: number;
  furniture_fitout_allowance_pkr: number;
  grand_total_selected_pkr: number;
  cost_range_pkr: {
    economy_low_pkr: number;
    standard_mid_pkr: number;
    luxury_high_pkr: number;
    formatted_range: string;
  };
  cost_per_sqft_pkr: number;
  confidence_level: string;
  assumptions: string[];
}

export interface BylawValidationResult {
  id: string;
  rule_code: string;
  rule_description: string;
  measured_value: string;
  required_threshold: string;
  status: "PASS" | "WARNING" | "VIOLATION" | "UNVERIFIED";
  status_display: string;
  requires_professional_review: boolean;
  notes: string;
}

export interface BylawEvaluation {
  rule_set: {
    id: string;
    jurisdiction: string;
    authority_name: string;
    document_title: string;
    version: string;
    effective_date: string;
  };
  summary: {
    total_checks: number;
    passed: number;
    warnings: number;
    violations: number;
    unverified: number;
  };
  results: BylawValidationResult[];
}

export interface TownshipParcelItem {
  id: string;
  township: string;
  alternative_key: string;
  code: string;
  name: string;
  block_name: string;
  land_use:
    | "RESIDENTIAL_PLOT"
    | "COMMERCIAL_PLOT"
    | "PARK_OPEN_SPACE"
    | "COMMUNITY_FACILITY"
    | "PRIMARY_ROAD"
    | "SECONDARY_STREET"
    | "UTILITY_CORRIDOR";
  land_use_display: string;
  plot_category: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height_3d: number;
  calculated_area_sqft: number;
  color_hex: string;
  utility_type: string;
  has_conflict: boolean;
  conflict_note: string;
}

export interface TownshipPlanItem {
  id: string;
  project: string;
  site_width_ft: number;
  site_depth_ft: number;
  total_area_kanals: number;
  crs_epsg: string;
  survey_source: string;
  survey_status: string;
  active_alternative: "ALT_A_BOULEVARD" | "ALT_B_COURTYARD";
  parcels: TownshipParcelItem[];
  updated_at: string;
}

export interface TownshipSchedule {
  alternative_key: string;
  site_width_ft: number;
  site_depth_ft: number;
  total_site_sqft: number;
  total_area_kanals: number;
  crs_epsg: string;
  survey_source: string;
  survey_status: string;
  plot_counts: Record<string, number>;
  total_residential_plots: number;
  total_commercial_plots: number;
  area_by_use_sqft: Record<string, number>;
  land_use_percentages: Record<string, number>;
  conflicts: Array<{ parcel_code: string; name: string; issue: string }>;
  disclaimer: string;
}

export interface ProjectSummaryItem {
  id: string;
  name: string;
  description: string;
  owner_name: string;
  project_type: "RESIDENTIAL" | "COMMERCIAL" | "HOSPITALITY" | "TOWNSHIP";
  location_city: string;
  authority_jurisdiction: string;
  units: string;
  governance_status: string;
  governance_status_display: string;
}

export interface StructuralMEPData {
  structural_columns: Array<{
    id: string;
    level_number: number;
    x: number;
    y: number;
    z: number;
    width: number;
    depth: number;
    height: number;
    label: string;
  }>;
  structural_beams: Array<{
    id: string;
    level_number: number;
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    y: number;
    span_ft: number;
    section: string;
  }>;
  mep_nodes: Array<{
    id: string;
    discipline: "PLUMBING" | "HVAC" | "ELECTRICAL";
    system: string;
    level_number: number;
    space_name: string;
    x: number;
    y: number;
    z: number;
    color_hex: string;
  }>;
  mep_lines: Array<{
    id: string;
    discipline: "PLUMBING" | "HVAC" | "ELECTRICAL";
    level_number: number;
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    y: number;
    color_hex: string;
    label: string;
  }>;
  coordination_warnings: Array<{
    code: string;
    discipline: string;
    severity: string;
    space_name: string;
    level_name: string;
    message: string;
  }>;
  summary: {
    column_count: number;
    beam_count: number;
    mep_node_count: number;
    warning_count: number;
  };
  disclaimer: string;
}

export interface StyleThemeItem {
  id: string;
  label: string;
  description: string;
  name?: string;
  lounge_floor?: string;
  lounge_wall?: string;
  bedroom_floor?: string;
  bedroom_wall?: string;
  kitchen_floor?: string;
  bath_floor?: string;
  exterior_wall?: string;
  furniture_hex?: string;
}

export interface MarketplaceProfessionalItem {
  id: string;
  name: string;
  firm: string;
  role: string;
  verified_badge: string;
  city: string;
  specialization: string;
  rating: number;
  review_turnaround_hours: number;
  fee_pkr: string;
}

export interface ShareLinkItem {
  id: string;
  token: string;
  permission_scope: string;
  start_viewpoint: string;
  is_active: boolean;
  created_at: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  owner_name: string;
  project_type: "RESIDENTIAL" | "COMMERCIAL" | "HOSPITALITY" | "TOWNSHIP";
  location_city: string;
  authority_jurisdiction: string;
  units: string;
  governance_status: string;
  governance_status_display: string;
  is_ready_for_interior: boolean;
  style_preference: string;
  budget_pkr_estimate: string;
  assumptions_and_warnings: string[];
  site: SiteItem;
  source_files: SurveyAssetItem[];
  moodboard_items: MoodBoardItem[];
  buildings: BuildingItem[];
  township_plan?: TownshipPlanItem;
  township_schedule?: TownshipSchedule;
  township_alt_a_schedule?: TownshipSchedule;
  township_alt_b_schedule?: TownshipSchedule;
  cost_estimation?: CostEstimation;
  bylaw_evaluation?: BylawEvaluation;
  structural_mep?: StructuralMEPData;
  style_themes?: StyleThemeItem[];
  marketplace_professionals?: MarketplaceProfessionalItem[];
  layout_alternatives?: Array<{
    id: string;
    label: string;
    description: string;
    lounge_width_ratio: number;
  }>;
  compatibility_matrix?: Array<{
    format: string;
    direction: string;
    standard: string;
    fidelity: string;
    limitations: string;
  }>;
  pilot_telemetry?: {
    usability_metrics: {
      concept_generation_time_sec: number;
      supported_edits_completed: number;
      versions_saved: number;
    };
    model_quality_metrics: {
      editable_rooms_percent: number;
      geometry_validation_pass_rate: number;
      sync_2d_3d_status: string;
    };
    operations_metrics: {
      api_availability: string;
      ai_actions_total: number;
      ai_actions_executed: number;
      ai_safety_blocks: number;
    };
    background_jobs: Array<{
      id: string;
      job_type: string;
      status: string;
      duration_ms: number;
      worker: string;
      detail: string;
    }>;
  };
  share_links?: ShareLinkItem[];
  versions: ModelVersionItem[];
  edit_operations: EditOperationItem[];
  ai_actions: AIActionItem[];
  comments: CommentItem[];
  area_schedule: AreaSchedule;
  last_edit_warnings?: string[];
  latest_ai_action?: AIActionItem;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  role: string = "ARCHITECT",
  userName: string = "Ar. Zara Khan"
): Promise<T> {
  const isMultipart = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(!isMultipart ? { "Content-Type": "application/json" } : {}),
    "X-BuildSpace-Role": role,
    "X-BuildSpace-User": userName,
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `API Error (${res.status})`);
  }
  return data as T;
}

export async function apiDownload(
  endpoint: string,
  role: string = "ARCHITECT",
  userName: string = "Ar. Zara Khan"
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { "X-BuildSpace-Role": role, "X-BuildSpace-User": userName },
  });
  if (!res.ok) {
    let message = `Download failed (${res.status}).`;
    try {
      const data = await res.json();
      message = data.error || message;
    } catch {
      // Keep the HTTP message when the server did not return JSON.
    }
    throw new Error(message);
  }
  const disposition = res.headers.get("content-disposition") || "";
  const encodedFilename = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const quotedFilename = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  const filename = encodedFilename ? decodeURIComponent(encodedFilename) : quotedFilename || "buildspace-download";
  return { blob: await res.blob(), filename };
}
