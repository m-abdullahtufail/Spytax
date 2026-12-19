"""
AI BuildSpace Core Data Model — PostgreSQL (Section 11 of Master SRS v2.0).
Hierarchy: Project -> Site/Plot -> Building -> Levels/Floors -> Spaces/Rooms -> Elements & PlacedObjects.
Every model object retains a stable unique ID, typed object category, explicit units, and parent relationship.
"""
import uuid
from django.contrib.auth.models import User
from django.db import models


class RoleChoices(models.TextChoices):
    VISITOR = "VISITOR", "Visitor"
    CUSTOMER = "CUSTOMER", "Customer / Property Owner"
    ARCHITECT = "ARCHITECT", "Architect / Designer"
    INTERIOR_DESIGNER = "INTERIOR_DESIGNER", "Interior Designer"
    STRUCTURAL_ENGINEER = "STRUCTURAL_ENGINEER", "Structural Engineer"
    MEP_ENGINEER = "MEP_ENGINEER", "MEP Engineer"
    SURVEYOR = "SURVEYOR", "Surveyor"
    SOCIETY_PLANNER = "SOCIETY_PLANNER", "Developer / Society Planner"
    PROJECT_MANAGER = "PROJECT_MANAGER", "Project Manager"
    ORG_ADMIN = "ORG_ADMIN", "Organization Administrator"
    PLATFORM_ADMIN = "PLATFORM_ADMIN", "Platform Administrator"


class GovernanceStatusChoices(models.TextChoices):
    CONCEPTUAL = "CONCEPTUAL", "Conceptual — Unverified"
    PRELIMINARY = "PRELIMINARY", "Preliminary Design"
    UNDER_REVIEW = "UNDER_REVIEW", "Under Professional Review"
    PROFESSIONALLY_CHECKED = "PROFESSIONALLY_CHECKED", "Professionally Checked"
    SUBMITTED = "SUBMITTED", "Submitted for Approval"
    APPROVED = "APPROVED", "Approved by Authority"
    CONSTRUCTION_DOC = "CONSTRUCTION_DOC", "Construction Documentation"


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    country = models.CharField(max_length=100, default="Pakistan")
    city = models.CharField(max_length=100, default="Islamabad")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return self.name


class Membership(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memberships")
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=40, choices=RoleChoices.choices, default=RoleChoices.ARCHITECT)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "organization")


class Project(models.Model):
    class ProjectType(models.TextChoices):
        RESIDENTIAL = "RESIDENTIAL", "Residential Building"
        COMMERCIAL = "COMMERCIAL", "Commercial / Office"
        HOSPITALITY = "HOSPITALITY", "Hotel / Restaurant"
        TOWNSHIP = "TOWNSHIP", "Township & Society Master Plan (Phase 3)"

    class UnitSystem(models.TextChoices):
        FEET = "ft", "Feet & Inches (ft)"
        METERS = "m", "Metric (m)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    organization = models.ForeignKey(
        Organization, on_delete=models.SET_NULL, null=True, blank=True, related_name="projects"
    )
    owner_name = models.CharField(max_length=150, default="Tariq Mahmood (Property Owner)")
    project_type = models.CharField(
        max_length=32, choices=ProjectType.choices, default=ProjectType.RESIDENTIAL
    )
    location_city = models.CharField(max_length=120, default="DHA Phase 2, Islamabad")
    authority_jurisdiction = models.CharField(max_length=120, default="CDA / DHA Islamabad Residential Bylaws")
    units = models.CharField(max_length=10, choices=UnitSystem.choices, default=UnitSystem.FEET)
    governance_status = models.CharField(
        max_length=36,
        choices=GovernanceStatusChoices.choices,
        default=GovernanceStatusChoices.CONCEPTUAL,
    )
    is_ready_for_interior = models.BooleanField(default=True)
    style_preference = models.CharField(max_length=100, default="Contemporary Pakistani Courtyard & Lounge")
    budget_pkr_estimate = models.CharField(max_length=100, default="PKR 32M - 38M (Conceptual Range, Unverified)")
    assumptions_and_warnings = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.name} ({self.get_governance_status_display()})"


class ProjectMember(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="members")
    user_display_name = models.CharField(max_length=150)
    email = models.EmailField()
    role = models.CharField(max_length=40, choices=RoleChoices.choices, default=RoleChoices.ARCHITECT)
    can_edit_structure = models.BooleanField(default=True)
    can_edit_interior = models.BooleanField(default=True)
    can_approve_review = models.BooleanField(default=False)


class Site(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name="site")
    plot_label = models.CharField(max_length=100, default="10 Marla Residential Plot (35 ft × 65 ft)")
    width = models.FloatField(default=35.0, help_text="Plot width in project canonical units (ft)")
    length = models.FloatField(default=65.0, help_text="Plot length/depth in project canonical units (ft)")
    shape = models.CharField(max_length=50, default="RECTANGULAR")
    orientation_deg = models.FloatField(default=0.0, help_text="North orientation in degrees")
    setback_front = models.FloatField(default=10.0)
    setback_rear = models.FloatField(default=5.0)
    setback_left = models.FloatField(default=4.0)
    setback_right = models.FloatField(default=0.0)
    coordinate_reference = models.CharField(max_length=80, default="EPSG:4326 / Local Site Grid")
    verification_status = models.CharField(max_length=60, default="User-Supplied Plot Dimensions (Unverified Survey)")

    @property
    def plot_area(self) -> float:
        return round(self.width * self.length, 2)


class SurveyAsset(models.Model):
    """FR-020..FR-026: Uploaded architectural plan or survey drawing."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="source_files")
    file_name = models.CharField(max_length=255)
    file = models.FileField(upload_to="source_plans/%Y/%m/", blank=True)
    file_format = models.CharField(max_length=30, default="PDF")
    assigned_level_number = models.IntegerField(default=0)
    scale_px_per_unit = models.FloatField(default=12.5)
    rotation_deg = models.FloatField(default=0.0)
    processing_status = models.CharField(max_length=40, default="REVIEWED")
    uncertain_detections = models.JSONField(default=list, blank=True)
    analysis_data = models.JSONField(default=dict, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)


class MoodBoardItem(models.Model):
    """Persistent project references and notes for review and future design prompts."""
    class ItemType(models.TextChoices):
        IMAGE = "IMAGE", "Image Reference"
        NOTE = "NOTE", "Design Note"
        LINK = "LINK", "External Reference Link"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="moodboard_items")
    item_type = models.CharField(max_length=12, choices=ItemType.choices, default=ItemType.NOTE)
    title = models.CharField(max_length=160)
    notes = models.TextField(blank=True, default="")
    source_url = models.URLField(blank=True, default="")
    image = models.ImageField(upload_to="moodboard/%Y/%m/", blank=True)
    selected_for_ai = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at", "-created_at"]


class Building(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="buildings")
    name = models.CharField(max_length=150, default="Main Residence")
    typology = models.CharField(max_length=80, default="Two-Story Detached Family House")
    floor_count = models.IntegerField(default=2)
    total_height = models.FloatField(default=22.0)
    exterior_wall_material = models.CharField(max_length=80, default="mat-stucco-warm")
    roof_style = models.CharField(max_length=60, default="FLAT_PARAPET")


class Level(models.Model):
    """Floor / Basement / Roof level (Section 11)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    building = models.ForeignKey(Building, on_delete=models.CASCADE, related_name="levels")
    name = models.CharField(max_length=100)
    level_number = models.IntegerField(default=0, help_text="0=Ground, 1=First Floor, 2=Roof")
    elevation = models.FloatField(default=0.0)
    floor_to_floor_height = models.FloatField(default=11.0)
    is_visible = models.BooleanField(default=True)
    is_locked = models.BooleanField(default=False)

    class Meta:
        ordering = ["level_number"]

    def __str__(self) -> str:
        return f"{self.name} (Elev: {self.elevation}')"


class Material(models.Model):
    """Finish/material metadata and PBR rendering properties (FR-069, Section 11)."""
    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=60, default="WALL_PAINT")  # WALL_PAINT, FLOOR_TILE, WOOD, MARBLE, GLASS, EXTERIOR
    color_hex = models.CharField(max_length=16, default="#F4F1EA")
    roughness = models.FloatField(default=0.65)
    metalness = models.FloatField(default=0.05)
    opacity = models.FloatField(default=1.0)
    texture_scale = models.FloatField(default=1.0)
    description = models.CharField(max_length=255, blank=True, default="")

    def __str__(self) -> str:
        return f"{self.name} ({self.color_hex})"


class Asset(models.Model):
    """Searchable Asset Catalogue item (FR-065..FR-068, Section 11)."""
    class AssetCategory(models.TextChoices):
        FURNITURE = "FURNITURE", "Furniture"
        MATERIALS = "MATERIALS", "Materials"
        LIGHTING = "LIGHTING", "Lighting"
        DECORATION = "DECORATION", "Decoration"
        DOORS_WINDOWS = "DOORS_WINDOWS", "Doors & Windows"
        KITCHEN_BATH = "KITCHEN_BATH", "Kitchen & Bathroom"
        STRUCTURE = "STRUCTURE", "Architecture / Structure"

    id = models.CharField(max_length=64, primary_key=True)
    name = models.CharField(max_length=140)
    category = models.CharField(max_length=40, choices=AssetCategory.choices, default=AssetCategory.FURNITURE)
    subcategory = models.CharField(max_length=60, default="Seating")
    style = models.CharField(max_length=60, default="Contemporary")
    default_color_hex = models.CharField(max_length=16, default="#8C6D53")
    width = models.FloatField(default=3.0)
    depth = models.FloatField(default=3.0)
    height = models.FloatField(default=2.8)
    compatible_room_types = models.JSONField(default=list, blank=True)
    geometry_primitive = models.CharField(
        max_length=50,
        default="SOFA",
        help_text="Procedural 3D mesh generator key for Three.js runtime (SOFA, BED, DINING_TABLE, KITCHEN_ISLAND, CAR, TREE, WARDROBE, DESK, LAMP, RUG, TV_UNIT, BATH_VANITY)",
    )
    metadata = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"{self.name} [{self.category}]"


class Space(models.Model):
    """Room or functional zone on a Level (FR-031, FR-043, Section 11)."""
    class RoomType(models.TextChoices):
        LOUNGE = "LOUNGE", "Family Lounge / Living"
        BEDROOM = "BEDROOM", "Bedroom"
        KITCHEN = "KITCHEN", "Kitchen"
        BATHROOM = "BATHROOM", "Bathroom"
        PARKING = "PARKING", "Car Porch / Parking"
        OUTDOOR = "OUTDOOR", "Outdoor Lawn / Terrace"
        CORRIDOR = "CORRIDOR", "Corridor / Stair Lobby"
        DINING = "DINING", "Dining Room"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name="spaces")
    code = models.CharField(max_length=32, default="GF-RM-01")
    name = models.CharField(max_length=120)
    room_type = models.CharField(max_length=32, choices=RoomType.choices, default=RoomType.LOUNGE)
    # 2D/3D origin in plot coordinates (feet from Front-Left corner of plot, X=width axis, Z=depth axis)
    x = models.FloatField(default=0.0)
    z = models.FloatField(default=0.0)
    width = models.FloatField(default=12.0)
    depth = models.FloatField(default=14.0)
    height = models.FloatField(default=11.0)
    calculated_area = models.FloatField(default=168.0)
    floor_material_id = models.CharField(max_length=64, default="mat-marble-carrara")
    wall_material_id = models.CharField(max_length=64, default="mat-paint-ivory")
    ceiling_material_id = models.CharField(max_length=64, default="mat-paint-white")
    is_furnished = models.BooleanField(default=True)
    uncertainty_flag = models.BooleanField(default=False)
    notes = models.CharField(max_length=255, blank=True, default="")

    def save(self, *args, **kwargs):
        self.calculated_area = round(float(self.width) * float(self.depth), 2)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.name} ({self.width}'×{self.depth}' = {self.calculated_area} sq.ft)"


class Element(models.Model):
    """Architectural element: Wall, Slab, Door, Window, Stair, Column, Roof (Section 11)."""
    class ElementType(models.TextChoices):
        WALL = "WALL", "Wall"
        DOOR = "DOOR", "Door"
        WINDOW = "WINDOW", "Window"
        SLAB = "SLAB", "Floor / Ceiling Slab"
        STAIR = "STAIR", "Staircase"
        COLUMN = "COLUMN", "Structural Column"
        ROOF = "ROOF", "Roof / Parapet"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name="elements")
    space = models.ForeignKey(
        Space, on_delete=models.SET_NULL, null=True, blank=True, related_name="elements"
    )
    name = models.CharField(max_length=120)
    element_type = models.CharField(max_length=24, choices=ElementType.choices, default=ElementType.WALL)
    x = models.FloatField(default=0.0)
    y = models.FloatField(default=0.0)
    z = models.FloatField(default=0.0)
    width = models.FloatField(default=10.0)
    height = models.FloatField(default=11.0)
    depth = models.FloatField(default=0.75)
    rotation_y = models.FloatField(default=0.0)
    material_id = models.CharField(max_length=64, default="mat-paint-ivory")
    is_structural = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)


class PlacedObject(models.Model):
    """Furniture, fixture, lighting or decor item placed inside a Space (FR-060..FR-064, Section 11)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    level = models.ForeignKey(Level, on_delete=models.CASCADE, related_name="placed_objects")
    space = models.ForeignKey(
        Space, on_delete=models.CASCADE, null=True, blank=True, related_name="placed_objects"
    )
    asset = models.ForeignKey(Asset, on_delete=models.PROTECT, related_name="placements")
    name = models.CharField(max_length=140)
    x = models.FloatField(default=0.0, help_text="X position in plot feet")
    y = models.FloatField(default=0.0, help_text="Elevation offset relative to level")
    z = models.FloatField(default=0.0, help_text="Z position in plot feet")
    rotation_y = models.FloatField(default=0.0, help_text="Rotation around Y axis in degrees")
    scale_x = models.FloatField(default=1.0)
    scale_y = models.FloatField(default=1.0)
    scale_z = models.FloatField(default=1.0)
    width = models.FloatField(default=3.0)
    depth = models.FloatField(default=3.0)
    height = models.FloatField(default=2.8)
    color_hex = models.CharField(max_length=16, default="#8C6D53")
    material_id = models.CharField(max_length=64, default="mat-wood-walnut")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.name} @ ({self.x}, {self.z})"


class ModelVersion(models.Model):
    """Immutable named snapshot of project model state (FR-006, Section 11.2)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="versions")
    version_number = models.IntegerField(default=1)
    label = models.CharField(max_length=150)
    description = models.TextField(blank=True, default="")
    author_name = models.CharField(max_length=120, default="Ar. Zara Khan")
    author_role = models.CharField(max_length=40, default=RoleChoices.ARCHITECT)
    snapshot_data = models.JSONField(default=dict)
    total_gross_area = models.FloatField(default=0.0)
    room_count = models.IntegerField(default=0)
    placed_object_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-version_number", "-created_at"]


class EditOperation(models.Model):
    """Audit log of every direct or AI-assisted model operation (FR-007, Section 9.3, Section 11)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="edit_operations")
    actor_name = models.CharField(max_length=120, default="Ar. Zara Khan")
    actor_role = models.CharField(max_length=40, default=RoleChoices.ARCHITECT)
    operation_type = models.CharField(max_length=60)  # MOVE_OBJECT, APPLY_MATERIAL, RESIZE_ROOM, PLACE_ASSET, DELETE_OBJECT, AI_TOOL_EXEC
    target_id = models.CharField(max_length=80, blank=True, default="")
    target_name = models.CharField(max_length=150, blank=True, default="")
    before_state = models.JSONField(default=dict, blank=True)
    after_state = models.JSONField(default=dict, blank=True)
    validation_status = models.CharField(max_length=32, default="VALIDATED")
    validation_message = models.TextField(blank=True, default="")
    is_undone = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class AIAction(models.Model):
    """Controlled AI Assistant 10-stage pipeline proposal and execution record (FR-070..FR-079, Section 10)."""
    class ActionStatus(models.TextChoices):
        PROPOSED = "PROPOSED", "Proposed — Awaiting User Confirmation"
        EXECUTED = "EXECUTED", "Confirmed & Executed via Allowlisted Tool"
        REJECTED = "REJECTED", "Rejected by User"
        BLOCKED = "BLOCKED", "Blocked by Validation / Safety Gate"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="ai_actions")
    user_prompt = models.TextField()
    resolved_context = models.JSONField(default=dict, blank=True)
    proposed_tool_calls = models.JSONField(default=list, blank=True)
    requires_confirmation = models.BooleanField(default=False)
    high_impact_reason = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(max_length=24, choices=ActionStatus.choices, default=ActionStatus.PROPOSED)
    explanation = models.TextField(blank=True, default="")
    execution_result = models.JSONField(default=dict, blank=True)
    actor_name = models.CharField(max_length=120, default="Ar. Zara Khan")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Comment(models.Model):
    """Collaboration review note linked to project, floor, room or object (FR-082, FR-083)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="comments")
    target_type = models.CharField(max_length=30, default="SPACE")  # PROJECT, LEVEL, SPACE, OBJECT
    target_id = models.CharField(max_length=80, blank=True, default="")
    target_label = models.CharField(max_length=150, default="General Project")
    author_name = models.CharField(max_length=120)
    author_role = models.CharField(max_length=40, choices=RoleChoices.choices, default=RoleChoices.ARCHITECT)
    body = models.TextField()
    review_status = models.CharField(max_length=32, default="OPEN")  # OPEN, APPROVED, CHANGE_REQUESTED, RESOLVED
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class ShareLink(models.Model):
    """Revocable client presentation share link (FR-080, FR-081)."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="share_links")
    token = models.CharField(max_length=64, unique=True)
    permission_scope = models.CharField(max_length=32, default="PRESENTATION_READ_ONLY")
    start_viewpoint = models.CharField(max_length=60, default="WALKTHROUGH_ENTRANCE")
    is_active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class RuleSet(models.Model):
    """
    FR-105, FR-106 & Section 11: Jurisdiction, authority, regulation source,
    rule-set version and effective date for automated architectural & township checks.
    """
    id = models.CharField(max_length=64, primary_key=True)
    jurisdiction = models.CharField(max_length=120, default="Islamabad Capital Territory")
    authority_name = models.CharField(max_length=150, default="CDA / DHA Islamabad")
    document_title = models.CharField(max_length=200, default="Residential & Society Planning Bylaws (2026 Edition)")
    version = models.CharField(max_length=40, default="2026.1")
    effective_date = models.CharField(max_length=40, default="2026-01-01")
    rules_definition = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"{self.authority_name} — {self.document_title} (v{self.version})"


class ValidationResult(models.Model):
    """
    FR-105, FR-106 & Section 11: Recorded result of an automated rule check against a Project.
    Never implies statutory approval; explicitly flags UNVERIFIED or REQUIRES_PROFESSIONAL_REVIEW.
    """
    class CheckStatus(models.TextChoices):
        PASS = "PASS", "Pass (Within Preliminary Parameter)"
        WARNING = "WARNING", "Warning — Deviation Flagged for Review"
        VIOLATION = "VIOLATION", "Conflict / Exceeds Bylaw Threshold"
        UNVERIFIED = "UNVERIFIED", "Unverified — Requires Manual Engineer Check"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="validation_results")
    rule_set = models.ForeignKey(RuleSet, on_delete=models.SET_NULL, null=True, blank=True)
    rule_code = models.CharField(max_length=50)
    rule_description = models.CharField(max_length=255)
    measured_value = models.CharField(max_length=100)
    required_threshold = models.CharField(max_length=100)
    status = models.CharField(max_length=24, choices=CheckStatus.choices, default=CheckStatus.PASS)
    requires_professional_review = models.BooleanField(default=True)
    notes = models.TextField(blank=True, default="")
    evaluated_at = models.DateTimeField(auto_now=True)


class TownshipPlan(models.Model):
    """
    Section 5.3 & 6.10 (FR-100..FR-106): Township & Housing-Society Master Planner container.
    Supports site survey boundaries, layout alternatives, blocks, plots, roads, parks, and conceptual utility corridors.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.OneToOneField(Project, on_delete=models.CASCADE, related_name="township_plan")
    site_width_ft = models.FloatField(default=600.0)
    site_depth_ft = models.FloatField(default=450.0)
    total_area_kanals = models.FloatField(default=60.0)
    crs_epsg = models.CharField(max_length=64, default="EPSG:32643 (UTM Zone 43N — Pakistan)")
    survey_source = models.CharField(max_length=200, default="Total Station Topographic Survey (Verified Boundary, Conceptual Internal Grid)")
    survey_status = models.CharField(max_length=60, default="BOUNDARY_SURVEY_VERIFIED")
    active_alternative = models.CharField(
        max_length=40,
        default="ALT_A_BOULEVARD",
        help_text="ALT_A_BOULEVARD (Central Spine Boulevard) or ALT_B_COURTYARD (Clustered Green Courtyards)",
    )
    updated_at = models.DateTimeField(auto_now=True)


class TownshipParcel(models.Model):
    """
    FR-101, FR-102: Individual zone, block, plot, road segment, park, community facility,
    or conceptual utility corridor in a TownshipPlan.
    """
    class LandUseType(models.TextChoices):
        RESIDENTIAL_PLOT = "RESIDENTIAL_PLOT", "Residential Plot"
        COMMERCIAL_PLOT = "COMMERCIAL_PLOT", "Commercial / Markaz Plot"
        PARK_OPEN_SPACE = "PARK_OPEN_SPACE", "Park / Playground / Green Belt"
        COMMUNITY_FACILITY = "COMMUNITY_FACILITY", "Mosque / School / Civic Facility"
        PRIMARY_ROAD = "PRIMARY_ROAD", "Main Boulevard / Primary Road"
        SECONDARY_STREET = "SECONDARY_STREET", "Internal Access Street"
        UTILITY_CORRIDOR = "UTILITY_CORRIDOR", "Conceptual Utility / Drainage Corridor"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    township = models.ForeignKey(TownshipPlan, on_delete=models.CASCADE, related_name="parcels")
    alternative_key = models.CharField(max_length=40, default="ALT_A_BOULEVARD")
    code = models.CharField(max_length=40)
    name = models.CharField(max_length=140)
    block_name = models.CharField(max_length=60, default="Block A")
    land_use = models.CharField(max_length=32, choices=LandUseType.choices, default=LandUseType.RESIDENTIAL_PLOT)
    plot_category = models.CharField(max_length=50, default="10 Marla (35'×65')")
    x = models.FloatField(default=0.0)
    z = models.FloatField(default=0.0)
    width = models.FloatField(default=35.0)
    depth = models.FloatField(default=65.0)
    height_3d = models.FloatField(default=22.0, help_text="Conceptual massing extrusion height in 3D view")
    calculated_area_sqft = models.FloatField(default=2275.0)
    color_hex = models.CharField(max_length=16, default="#38bdf8")
    utility_type = models.CharField(
        max_length=40,
        blank=True,
        default="",
        help_text="WATER_MAIN, MV_ELECTRIC, STORM_DRAIN, SEWER_TRUNK when land_use=UTILITY_CORRIDOR",
    )
    has_conflict = models.BooleanField(default=False)
    conflict_note = models.CharField(max_length=255, blank=True, default="")

    def save(self, *args, **kwargs):
        self.calculated_area_sqft = round(float(self.width) * float(self.depth), 2)
        super().save(*args, **kwargs)


class NewsletterSubscriber(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending Confirmation"
        CONFIRMED = "confirmed", "Confirmed"
        UNSUBSCRIBED = "unsubscribed", "Unsubscribed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    role = models.CharField(max_length=60, blank=True, null=True)
    consent_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(blank=True, null=True)
    unsubscribed_at = models.DateTimeField(blank=True, null=True)
    source = models.CharField(max_length=100, default="marketing-home")
    locale = models.CharField(max_length=10, default="en")
    token_hash = models.CharField(max_length=128, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.email} ({self.status})"


