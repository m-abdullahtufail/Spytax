"""
Parametric Residential Layout & Section 22 Demonstration Seeder.
Implements FR-030..FR-037 and Section 22:
"Two-Story Residential House — Interactive Design Experience"
Sample input: two floors, four bedrooms, family lounge, kitchen, bathrooms, parking and a small outdoor area.
"""
import uuid
from django.db import transaction
from core.models import (
    AIAction,
    Asset,
    Building,
    Comment,
    EditOperation,
    GovernanceStatusChoices,
    Level,
    Material,
    ModelVersion,
    Organization,
    PlacedObject,
    Project,
    ProjectMember,
    RoleChoices,
    ShareLink,
    Site,
    Space,
    SurveyAsset,
)
from core.services.ai_agent import build_version_snapshot
from core.services.geometry import regenerate_level_elements


STARTER_MATERIALS = [
    {
        "id": "mat-marble-carrara",
        "name": "Carrara White Vein Marble",
        "category": "MARBLE",
        "color_hex": "#F1EFEA",
        "roughness": 0.18,
        "metalness": 0.08,
        "description": "Polished Italian-style white marble slab flooring.",
    },
    {
        "id": "mat-marble-nero",
        "name": "Ziarat Grey / Nero Marble",
        "category": "MARBLE",
        "color_hex": "#3A3F45",
        "roughness": 0.22,
        "metalness": 0.10,
        "description": "Pakistani Ziarat dark grey honed stone tile.",
    },
    {
        "id": "mat-wood-oak",
        "name": "Natural Warm Oak Parquet",
        "category": "WOOD",
        "color_hex": "#C89B6E",
        "roughness": 0.42,
        "metalness": 0.04,
        "description": "Engineered herringbone oak timber flooring.",
    },
    {
        "id": "mat-wood-walnut",
        "name": "Smoked Kashmiri Walnut",
        "category": "WOOD",
        "color_hex": "#6E4B32",
        "roughness": 0.38,
        "metalness": 0.05,
        "description": "Rich dark walnut architectural timber finish.",
    },
    {
        "id": "mat-tile-slate",
        "name": "Matte Porcelain Slate Tile",
        "category": "FLOOR_TILE",
        "color_hex": "#8B939C",
        "roughness": 0.55,
        "metalness": 0.05,
        "description": "Non-slip porcelain tile for kitchens, baths, and car porch.",
    },
    {
        "id": "mat-tile-terracotta",
        "name": "Multani Terracotta Courtyard Tile",
        "category": "FLOOR_TILE",
        "color_hex": "#C26D4F",
        "roughness": 0.68,
        "metalness": 0.02,
        "description": "Warm clay paver tile for outdoor terraces and verandas.",
    },
    {
        "id": "mat-grass-lawn",
        "name": "Landscaped Bermuda Turf",
        "category": "EXTERIOR",
        "color_hex": "#4D8B55",
        "roughness": 0.88,
        "metalness": 0.0,
        "description": "Soft natural lawn grass for outdoor setback garden.",
    },
    {
        "id": "mat-paint-ivory",
        "name": "Warm Silk Ivory Wall Paint",
        "category": "WALL_PAINT",
        "color_hex": "#F7F4EB",
        "roughness": 0.72,
        "metalness": 0.0,
        "description": "Low-VOC washable interior emulsion in warm ivory.",
    },
    {
        "id": "mat-paint-sage",
        "name": "Margalla Sage Green Accent",
        "category": "WALL_PAINT",
        "color_hex": "#9DB29E",
        "roughness": 0.70,
        "metalness": 0.0,
        "description": "Calming botanical sage wall paint for bedrooms and lounges.",
    },
    {
        "id": "mat-paint-sand",
        "name": "Thar Desert Sandstone Paint",
        "category": "WALL_PAINT",
        "color_hex": "#DFC9AE",
        "roughness": 0.74,
        "metalness": 0.0,
        "description": "Warm sand tone for contemporary living spaces.",
    },
    {
        "id": "mat-paint-white",
        "name": "Architectural Crisp White",
        "category": "WALL_PAINT",
        "color_hex": "#FFFFFF",
        "roughness": 0.80,
        "metalness": 0.0,
        "description": "Ceiling and gallery white finish.",
    },
    {
        "id": "mat-stucco-warm",
        "name": "Exterior Travertine Stucco & Stone",
        "category": "EXTERIOR",
        "color_hex": "#E5DCCB",
        "roughness": 0.78,
        "metalness": 0.02,
        "description": "Weather-resistant textured façade finish.",
    },
    {
        "id": "mat-glass-clear",
        "name": "Double-Glazed Low-E Architectural Glass",
        "category": "GLASS",
        "color_hex": "#93C5FD",
        "roughness": 0.08,
        "metalness": 0.15,
        "opacity": 0.42,
        "description": "Solar-control tempered window glazing.",
    },
]


STARTER_ASSETS = [
    {
        "id": "asset-sofa-lshape",
        "name": "L-Shape Modular Lounge Sofa",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Seating",
        "style": "Contemporary",
        "default_color_hex": "#C2A88E",
        "width": 8.5,
        "depth": 5.5,
        "height": 2.8,
        "compatible_room_types": ["LOUNGE"],
        "geometry_primitive": "SOFA",
    },
    {
        "id": "asset-tv-console",
        "name": "Walnut Media Wall & 75\" OLED Console",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Media",
        "style": "Contemporary",
        "default_color_hex": "#5C4028",
        "width": 7.0,
        "depth": 1.6,
        "height": 4.5,
        "compatible_room_types": ["LOUNGE", "BEDROOM"],
        "geometry_primitive": "TV_UNIT",
    },
    {
        "id": "asset-king-bed",
        "name": "Upholstered King Bed + Nightstands",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Bedroom",
        "style": "Luxury Contemporary",
        "default_color_hex": "#8D7B68",
        "width": 6.8,
        "depth": 7.2,
        "height": 3.6,
        "compatible_room_types": ["BEDROOM"],
        "geometry_primitive": "BED",
    },
    {
        "id": "asset-wardrobe",
        "name": "Floor-to-Ceiling Sliding Wardrobe",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Storage",
        "style": "Minimalist",
        "default_color_hex": "#7D6349",
        "width": 6.5,
        "depth": 2.0,
        "height": 8.0,
        "compatible_room_types": ["BEDROOM"],
        "geometry_primitive": "WARDROBE",
    },
    {
        "id": "asset-dining-8",
        "name": "8-Seater Marble & Walnut Dining Table",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Dining",
        "style": "Contemporary",
        "default_color_hex": "#A47E5B",
        "width": 7.5,
        "depth": 4.0,
        "height": 2.6,
        "compatible_room_types": ["LOUNGE", "DINING", "KITCHEN"],
        "geometry_primitive": "DINING_TABLE",
    },
    {
        "id": "asset-kitchen-island",
        "name": "Quartz Waterfall Kitchen Island & Hob",
        "category": Asset.AssetCategory.KITCHEN_BATH,
        "subcategory": "Kitchen",
        "style": "Modern Chef",
        "default_color_hex": "#E2DFD7",
        "width": 7.0,
        "depth": 3.5,
        "height": 3.0,
        "compatible_room_types": ["KITCHEN"],
        "geometry_primitive": "KITCHEN_ISLAND",
    },
    {
        "id": "asset-bath-vanity",
        "name": "Floating Double Vanity & Frameless Mirror",
        "category": Asset.AssetCategory.KITCHEN_BATH,
        "subcategory": "Bathroom",
        "style": "Spa Modern",
        "default_color_hex": "#D8D2C7",
        "width": 4.2,
        "depth": 2.0,
        "height": 3.2,
        "compatible_room_types": ["BATHROOM"],
        "geometry_primitive": "BATH_VANITY",
    },
    {
        "id": "asset-exec-desk",
        "name": "Architect Study Desk & Ergonomic Chair",
        "category": Asset.AssetCategory.FURNITURE,
        "subcategory": "Study / Office",
        "style": "Modern",
        "default_color_hex": "#7E5A3B",
        "width": 5.0,
        "depth": 2.6,
        "height": 2.6,
        "compatible_room_types": ["BEDROOM", "LOUNGE"],
        "geometry_primitive": "DESK",
    },
    {
        "id": "asset-chandelier",
        "name": "Brass Halo Ring Pendant Chandelier",
        "category": Asset.AssetCategory.LIGHTING,
        "subcategory": "Ceiling Light",
        "style": "Warm Luxe",
        "default_color_hex": "#D4AF37",
        "width": 3.2,
        "depth": 3.2,
        "height": 1.8,
        "compatible_room_types": ["LOUNGE", "DINING", "BEDROOM"],
        "geometry_primitive": "LAMP",
    },
    {
        "id": "asset-persian-rug",
        "name": "Hand-Knotted Lahore Geometric Area Rug",
        "category": Asset.AssetCategory.DECORATION,
        "subcategory": "Textiles",
        "style": "Heritage Contemporary",
        "default_color_hex": "#9E473B",
        "width": 9.0,
        "depth": 6.5,
        "height": 0.12,
        "compatible_room_types": ["LOUNGE", "BEDROOM"],
        "geometry_primitive": "RUG",
    },
    {
        "id": "asset-indoor-palm",
        "name": "Architectural Olive / Kentia Planter",
        "category": Asset.AssetCategory.DECORATION,
        "subcategory": "Greenery",
        "style": "Biophilic",
        "default_color_hex": "#3E7A49",
        "width": 2.4,
        "depth": 2.4,
        "height": 5.5,
        "compatible_room_types": ["LOUNGE", "OUTDOOR", "PARKING"],
        "geometry_primitive": "TREE",
    },
    {
        "id": "asset-sedan-car",
        "name": "Executive Hybrid SUV (Scale Reference)",
        "category": Asset.AssetCategory.STRUCTURE,
        "subcategory": "Site / Parking",
        "style": "Modern",
        "default_color_hex": "#2B3A4A",
        "width": 6.4,
        "depth": 15.2,
        "height": 5.0,
        "compatible_room_types": ["PARKING"],
        "geometry_primitive": "CAR",
    },
    {
        "id": "asset-french-door",
        "name": "Double Teak & Glass Entrance Door",
        "category": Asset.AssetCategory.DOORS_WINDOWS,
        "subcategory": "Doors",
        "style": "Contemporary",
        "default_color_hex": "#6B4423",
        "width": 4.5,
        "depth": 0.8,
        "height": 8.0,
        "compatible_room_types": ["LOUNGE", "PARKING", "CORRIDOR"],
        "geometry_primitive": "WARDROBE",
    },
]


def ensure_catalog_seeded():
    if Material.objects.count() >= len(STARTER_MATERIALS) and Asset.objects.count() >= len(STARTER_ASSETS):
        return
    for mat_data in STARTER_MATERIALS:
        Material.objects.update_or_create(id=mat_data["id"], defaults=mat_data)
    for asset_data in STARTER_ASSETS:
        Asset.objects.update_or_create(id=asset_data["id"], defaults=asset_data)


@transaction.atomic
def seed_flagship_demo_project(force_reset: bool = False) -> Project:
    """
    Create or return the Section 22 Flagship Demonstration Project:
    'Two-Story Residential House — Interactive Design Experience'
    """
    ensure_catalog_seeded()

    demo_name = "Two-Story Residential House — Pakistan Pilot (10 Marla)"
    existing = Project.objects.filter(name=demo_name).first()
    if existing and not force_reset:
        return existing
    if existing and force_reset:
        existing.delete()

    org, _ = Organization.objects.get_or_create(
        slug="atelier-indus-architects",
        defaults={
            "name": "Atelier Indus Architecture & Urbanism (Islamabad Pilot Partner)",
            "country": "Pakistan",
            "city": "Islamabad",
        },
    )

    project = Project.objects.create(
        name=demo_name,
        description=(
            "Section 22 Flagship Demonstration: Two-story residential house on a 35 ft × 65 ft (10 Marla) plot "
            "featuring 4 bedrooms, double-height family lounge, open & wet kitchen, 4 bathrooms, 2-car porch, "
            "and front landscaped lawn. Synchronized 2D plan + interactive Three.js 3D shell & walkthrough."
        ),
        organization=org,
        owner_name="Tariq Mahmood (Property Owner)",
        project_type=Project.ProjectType.RESIDENTIAL,
        location_city="Sector E, DHA Phase 2, Islamabad",
        authority_jurisdiction="DHA Islamabad Residential Bylaws (Conceptual Reference)",
        units=Project.UnitSystem.FEET,
        governance_status=GovernanceStatusChoices.CONCEPTUAL,
        is_ready_for_interior=True,
        style_preference="Contemporary Pakistani Courtyard & Warm Timber",
        budget_pkr_estimate="PKR 34.5M – 39.0M (Conceptual Estimate, Oct 2026 Rates)",
        assumptions_and_warnings=[
            "Conceptual Design Baseline (Section 15 & 22): Not construction-ready or authority-approved.",
            "Plot boundary (35.0 ft × 65.0 ft = 2,275 sq.ft) entered from owner allotment letter; topographic survey verification pending.",
            "Wall thickness assumed at 9 inches (0.75 ft) exterior and 4.5 inches interior partition for preliminary area schedule.",
            "Structural slab thickness (6 in) and column grid require PE-registered Structural Engineer sign-off prior to tender.",
        ],
    )

    # Team members across roles (Section 3)
    members = [
        ("Ar. Zara Khan", "zara.khan@atelierindus.pk", RoleChoices.ARCHITECT, True, True, True),
        ("Tariq Mahmood", "tariq.owner@client.pk", RoleChoices.CUSTOMER, False, True, False),
        ("Sana Mir", "sana.interiors@atelierindus.pk", RoleChoices.INTERIOR_DESIGNER, False, True, False),
        ("Engr. Bilal Qureshi (PE)", "bilal.struct@consult.pk", RoleChoices.STRUCTURAL_ENGINEER, False, False, True),
    ]
    for name, email, role, edit_s, edit_i, approve in members:
        ProjectMember.objects.create(
            project=project,
            user_display_name=name,
            email=email,
            role=role,
            can_edit_structure=edit_s,
            can_edit_interior=edit_i,
            can_approve_review=approve,
        )

    Site.objects.create(
        project=project,
        plot_label="Plot #142, Street 11 — 10 Marla (35' × 65')",
        width=35.0,
        length=65.0,
        shape="RECTANGULAR",
        orientation_deg=15.0,
        setback_front=12.0,
        setback_rear=5.0,
        setback_left=4.0,
        setback_right=0.0,
        verification_status="Scale-Calibrated Architectural Plan + Owner Dimensions",
    )

    SurveyAsset.objects.create(
        project=project,
        file_name="DHA_Plot142_Ground_and_First_Floor_Plan_v2.pdf",
        file_format="PDF",
        assigned_level_number=0,
        scale_px_per_unit=16.0,
        rotation_deg=0.0,
        processing_status="REVIEWED_AND_CONFIRMED",
        uncertain_detections=[
            {
                "id": "det-stair-headroom",
                "element": "Central Staircase Winders (GF -> FF)",
                "confidence": 0.78,
                "status": "USER_REVIEWED",
                "note": "Clear headroom verified at 7.5 ft minimum during shell review.",
            }
        ],
    )

    building = Building.objects.create(
        project=project,
        name="Plot 142 Main Residence",
        typology="Two-Story Detached Family House (4-Bed)",
        floor_count=2,
        total_height=22.0,
        exterior_wall_material="mat-stucco-warm",
        roof_style="FLAT_PARAPET",
    )

    # Level 0: Ground Floor (Elevation 0.0 ft)
    gf = Level.objects.create(
        building=building,
        name="Ground Floor",
        level_number=0,
        elevation=0.0,
        floor_to_floor_height=11.0,
        is_visible=True,
    )

    # Level 1: First Floor (Elevation 11.0 ft)
    ff = Level.objects.create(
        building=building,
        name="First Floor",
        level_number=1,
        elevation=11.0,
        floor_to_floor_height=11.0,
        is_visible=True,
    )

    # Ground Floor Spaces (Plot is X: 0..35 ft, Z: 0..65 ft from Front-Left)
    gf_spaces_data = [
        ("GF-EXT-01", "Front Landscaped Lawn", Space.RoomType.OUTDOOR, 0.0, 0.0, 17.0, 14.0, 4.0, "mat-grass-lawn", "mat-stucco-warm", False),
        ("GF-PRK-01", "Covered Car Porch (2 Cars)", Space.RoomType.PARKING, 17.0, 0.0, 18.0, 16.0, 11.0, "mat-tile-slate", "mat-stucco-warm", False),
        ("GF-LNG-01", "Grand Family Lounge & Dining", Space.RoomType.LOUNGE, 2.0, 16.0, 19.0, 22.0, 11.0, "mat-marble-carrara", "mat-paint-ivory", False),
        ("GF-KIT-01", "Chef Kitchen & Breakfast Bar", Space.RoomType.KITCHEN, 21.0, 16.0, 12.0, 16.0, 11.0, "mat-marble-nero", "mat-paint-sand", False),
        ("GF-COR-01", "Central Stair & Lift Lobby", Space.RoomType.CORRIDOR, 21.0, 32.0, 12.0, 8.0, 11.0, "mat-marble-carrara", "mat-paint-ivory", True),
        ("GF-BED-01", "Ground Master Suite (Bed 1)", Space.RoomType.BEDROOM, 2.0, 38.0, 16.0, 16.0, 11.0, "mat-wood-oak", "mat-paint-sage", False),
        ("GF-BTH-01", "Master En-Suite Bath 1", Space.RoomType.BATHROOM, 2.0, 54.0, 9.0, 7.0, 11.0, "mat-tile-slate", "mat-paint-white", False),
        ("GF-BED-02", "Guest / Parents Bedroom (Bed 2)", Space.RoomType.BEDROOM, 18.0, 40.0, 15.0, 14.0, 11.0, "mat-wood-oak", "mat-paint-ivory", False),
        ("GF-BTH-02", "Guest Attach Bath 2", Space.RoomType.BATHROOM, 24.0, 54.0, 9.0, 7.0, 11.0, "mat-tile-slate", "mat-paint-white", False),
    ]

    gf_space_map = {}
    for code, name, rtype, x, z, w, d, h, fmat, wmat, uflag in gf_spaces_data:
        sp = Space.objects.create(
            level=gf,
            code=code,
            name=name,
            room_type=rtype,
            x=x,
            z=z,
            width=w,
            depth=d,
            height=h,
            floor_material_id=fmat,
            wall_material_id=wmat,
            uncertainty_flag=uflag,
        )
        gf_space_map[code] = sp

    # First Floor Spaces (Elevation 11.0 ft)
    ff_spaces_data = [
        ("FF-TER-01", "Front Pergola Sun Terrace", Space.RoomType.OUTDOOR, 17.0, 2.0, 16.0, 14.0, 4.0, "mat-tile-terracotta", "mat-stucco-warm", False),
        ("FF-LNG-02", "Upper Family TV Lounge", Space.RoomType.LOUNGE, 2.0, 16.0, 19.0, 20.0, 11.0, "mat-wood-oak", "mat-paint-sand", False),
        ("FF-COR-02", "Upper Stair Landing & Study Nook", Space.RoomType.CORRIDOR, 21.0, 16.0, 12.0, 16.0, 11.0, "mat-marble-carrara", "mat-paint-ivory", False),
        ("FF-BED-03", "Premier Master Bedroom (Bed 3)", Space.RoomType.BEDROOM, 2.0, 36.0, 16.0, 18.0, 11.0, "mat-wood-walnut", "mat-paint-sage", False),
        ("FF-BTH-03", "Premier Spa Bathroom 3", Space.RoomType.BATHROOM, 2.0, 54.0, 9.0, 7.0, 11.0, "mat-marble-nero", "mat-paint-white", False),
        ("FF-BED-04", "Children / Studio Bedroom (Bed 4)", Space.RoomType.BEDROOM, 18.0, 36.0, 15.0, 18.0, 11.0, "mat-wood-oak", "mat-paint-ivory", False),
        ("FF-BTH-04", "En-Suite Bathroom 4", Space.RoomType.BATHROOM, 24.0, 54.0, 9.0, 7.0, 11.0, "mat-tile-slate", "mat-paint-white", False),
    ]

    ff_space_map = {}
    for code, name, rtype, x, z, w, d, h, fmat, wmat, uflag in ff_spaces_data:
        sp = Space.objects.create(
            level=ff,
            code=code,
            name=name,
            room_type=rtype,
            x=x,
            z=z,
            width=w,
            depth=d,
            height=h,
            floor_material_id=fmat,
            wall_material_id=wmat,
            uncertainty_flag=uflag,
        )
        ff_space_map[code] = sp

    # Generate deterministic 3D structural elements (walls, slabs, doors, windows)
    regenerate_level_elements(gf)
    regenerate_level_elements(ff)

    # Seed Placed Objects (Furniture, Fixtures, Vehicles, Trees)
    placements = [
        (gf, gf_space_map["GF-LNG-01"], "asset-sofa-lshape", "Main Family L-Sofa", 9.0, 24.0, 0.0),
        (gf, gf_space_map["GF-LNG-01"], "asset-persian-rug", "Lahore Heritage Lounge Rug", 9.5, 25.0, 0.0),
        (gf, gf_space_map["GF-LNG-01"], "asset-tv-console", "Lounge Media Wall", 9.0, 17.5, 0.0),
        (gf, gf_space_map["GF-LNG-01"], "asset-dining-8", "8-Seater Family Dining Table", 14.5, 32.5, 90.0),
        (gf, gf_space_map["GF-KIT-01"], "asset-kitchen-island", "Waterfall Quartz Island", 27.0, 24.0, 0.0),
        (gf, gf_space_map["GF-BED-01"], "asset-king-bed", "Ground Master King Bed", 10.0, 45.5, 0.0),
        (gf, gf_space_map["GF-BED-01"], "asset-wardrobe", "Master Built-in Wardrobe", 15.0, 41.0, 90.0),
        (gf, gf_space_map["GF-BTH-01"], "asset-bath-vanity", "Master Double Vanity", 6.5, 57.5, 0.0),
        (gf, gf_space_map["GF-BED-02"], "asset-king-bed", "Guest Suite Queen Bed", 25.5, 47.0, 0.0),
        (gf, gf_space_map["GF-PRK-01"], "asset-sedan-car", "Owner Hybrid SUV", 26.0, 8.0, 0.0),
        (gf, gf_space_map["GF-EXT-01"], "asset-indoor-palm", "Courtyard Olive Tree", 6.5, 6.5, 0.0),
        (ff, ff_space_map["FF-LNG-02"], "asset-sofa-lshape", "Upper Lounge Sectional", 10.0, 25.0, 0.0),
        (ff, ff_space_map["FF-COR-02"], "asset-exec-desk", "Architect Home Study Desk", 27.0, 24.0, 0.0),
        (ff, ff_space_map["FF-BED-03"], "asset-king-bed", "Premier Suite King Bed", 10.0, 45.0, 0.0),
        (ff, ff_space_map["FF-BED-03"], "asset-wardrobe", "Premier Walk-in Wardrobe", 15.0, 40.0, 90.0),
        (ff, ff_space_map["FF-BED-04"], "asset-king-bed", "Studio Suite Bed", 25.5, 45.0, 0.0),
    ]

    for lvl, sp, asset_id, custom_name, px, pz, rot in placements:
        asset_obj = Asset.objects.get(id=asset_id)
        PlacedObject.objects.create(
            level=lvl,
            space=sp,
            asset=asset_obj,
            name=custom_name,
            x=px,
            y=0.0,
            z=pz,
            rotation_y=rot,
            width=asset_obj.width,
            depth=asset_obj.depth,
            height=asset_obj.height,
            color_hex=asset_obj.default_color_hex,
        )

    # Create Initial Version v1.0 Snapshot
    snap_v1 = build_version_snapshot(project)
    ModelVersion.objects.create(
        project=project,
        version_number=1,
        label="v1.0 — Reviewed 2D Plan & Initial 3D Shell Baseline",
        description="Initial 10 Marla two-story residential shell generated from scale-calibrated plan and room schedule.",
        author_name="Ar. Zara Khan",
        author_role=RoleChoices.ARCHITECT,
        snapshot_data=snap_v1,
        total_gross_area=snap_v1["schedule"]["total_covered_area"],
        room_count=len(snap_v1["schedule"]["rooms"]),
        placed_object_count=len(snap_v1["placed_objects"]),
    )

    # Seed Audit History & Comments
    EditOperation.objects.create(
        project=project,
        actor_name="Ar. Zara Khan",
        actor_role=RoleChoices.ARCHITECT,
        operation_type="GENERATE_3D_SHELL",
        target_id=str(building.id),
        target_name=building.name,
        before_state={"status": "2D_PLAN_CALIBRATED"},
        after_state={"levels": 2, "rooms": 16, "total_covered_area": snap_v1["schedule"]["total_covered_area"]},
        validation_status="VALIDATED",
        validation_message="Deterministic 3D shell generated and marked ready for interior design (FR-037).",
    )

    Comment.objects.create(
        project=project,
        target_type="SPACE",
        target_id=str(gf_space_map["GF-LNG-01"].id),
        target_label="Grand Family Lounge & Dining (Ground Floor)",
        author_name="Tariq Mahmood (Property Owner)",
        author_role=RoleChoices.CUSTOMER,
        body="Can we try warm oak or Ziarat marble flooring in the Family Lounge and check how it looks in first-person walkthrough?",
        review_status="OPEN",
    )

    Comment.objects.create(
        project=project,
        target_type="LEVEL",
        target_id=str(gf.id),
        target_label="Ground Floor Structural Grid",
        author_name="Engr. Bilal Qureshi (PE Structural)",
        author_role=RoleChoices.STRUCTURAL_ENGINEER,
        body="Preliminary span of 19 ft in the Grand Family Lounge is feasible with a 9\"×18\" concealed RCC drop beam. Formal structural design required before municipal submission.",
        review_status="APPROVED",
    )

    ShareLink.objects.create(
        project=project,
        token="demo-pakistan-pilot-10marla-share",
        permission_scope="PRESENTATION_READ_ONLY",
        start_viewpoint="WALKTHROUGH_ENTRANCE",
        is_active=True,
    )

    AIAction.objects.create(
        project=project,
        user_prompt="Apply Carrara White Vein Marble to the Grand Family Lounge floor and place an 8-seater dining table.",
        resolved_context={
            "project_name": project.name,
            "target_space_name": "Grand Family Lounge & Dining",
            "level_name": "Ground Floor",
        },
        proposed_tool_calls=[
            {
                "tool": "apply_material",
                "parameters": {
                    "space_name": "Grand Family Lounge & Dining",
                    "surface": "floor",
                    "material_id": "mat-marble-carrara",
                },
            }
        ],
        requires_confirmation=False,
        status=AIAction.ActionStatus.EXECUTED,
        explanation="Confirmed via allowlisted tool `apply_material`: Applied Carrara White Vein Marble to Grand Family Lounge & Dining floor.",
        actor_name="Ar. Zara Khan",
    )

    return project
