"""
Township & Housing-Society Master Planner Service (Section 5.3, 6.10 FR-100..FR-106).
Manages surveyed site boundaries, blocks, plots, primary boulevards, access streets,
parks/playgrounds, commercial markaz, civic facilities, and conceptual utility corridors.
Supports alternative layout comparison (FR-104) and deterministic land-use schedules (FR-103).
"""
from typing import Any, Dict, List
from django.db import transaction
from core.models import (
    GovernanceStatusChoices,
    Organization,
    Project,
    Site,
    TownshipParcel,
    TownshipPlan,
)


def calculate_township_schedule(township: TownshipPlan, alternative_key: str = None) -> Dict[str, Any]:
    """
    FR-103, FR-104: Deterministically calculate plot, road, open-space, commercial,
    and civic land-use areas and percentages, plus identify geometric/planning conflicts.
    """
    alt = alternative_key or township.active_alternative
    parcels = list(township.parcels.filter(alternative_key=alt))

    total_site_sqft = round(township.site_width_ft * township.site_depth_ft, 2)
    area_by_use: Dict[str, float] = {
        TownshipParcel.LandUseType.RESIDENTIAL_PLOT: 0.0,
        TownshipParcel.LandUseType.COMMERCIAL_PLOT: 0.0,
        TownshipParcel.LandUseType.PARK_OPEN_SPACE: 0.0,
        TownshipParcel.LandUseType.COMMUNITY_FACILITY: 0.0,
        TownshipParcel.LandUseType.PRIMARY_ROAD: 0.0,
        TownshipParcel.LandUseType.SECONDARY_STREET: 0.0,
    }

    counts_by_use: Dict[str, int] = {k: 0 for k in area_by_use}
    conflicts: List[Dict[str, str]] = []

    for p in parcels:
        if p.land_use == TownshipParcel.LandUseType.UTILITY_CORRIDOR:
            continue
        area = round(p.width * p.depth, 2)
        if p.calculated_area_sqft != area:
            p.calculated_area_sqft = area
            p.save(update_fields=["calculated_area_sqft"])
        if p.land_use in area_by_use:
            area_by_use[p.land_use] += area
            counts_by_use[p.land_use] += 1

        # Check site boundary overrun conflict
        if p.x < 0 or p.z < 0 or (p.x + p.width) > township.site_width_ft + 1.0 or (p.z + p.depth) > township.site_depth_ft + 1.0:
            conflicts.append({
                "parcel_code": p.code,
                "name": p.name,
                "issue": f"Parcel extends outside surveyed site boundary ({township.site_width_ft}'×{township.site_depth_ft}').",
            })
        elif p.has_conflict and p.conflict_note:
            conflicts.append({
                "parcel_code": p.code,
                "name": p.name,
                "issue": p.conflict_note,
            })

    roads_total = area_by_use[TownshipParcel.LandUseType.PRIMARY_ROAD] + area_by_use[TownshipParcel.LandUseType.SECONDARY_STREET]
    pct = lambda a: round((a / total_site_sqft) * 100.0, 1) if total_site_sqft > 0 else 0.0

    land_use_percentages = {
        "RESIDENTIAL_PLOT": pct(area_by_use[TownshipParcel.LandUseType.RESIDENTIAL_PLOT]),
        "COMMERCIAL_PLOT": pct(area_by_use[TownshipParcel.LandUseType.COMMERCIAL_PLOT]),
        "PARK_OPEN_SPACE": pct(area_by_use[TownshipParcel.LandUseType.PARK_OPEN_SPACE]),
        "COMMUNITY_FACILITY": pct(area_by_use[TownshipParcel.LandUseType.COMMUNITY_FACILITY]),
        "PRIMARY_ROAD": pct(area_by_use[TownshipParcel.LandUseType.PRIMARY_ROAD]),
        "SECONDARY_STREET": pct(area_by_use[TownshipParcel.LandUseType.SECONDARY_STREET]),
        "ROADS_TOTAL": pct(roads_total),
    }

    return {
        "alternative_key": alt,
        "site_width_ft": township.site_width_ft,
        "site_depth_ft": township.site_depth_ft,
        "total_site_sqft": total_site_sqft,
        "total_area_kanals": round(total_site_sqft / 4500.0, 2),
        "crs_epsg": township.crs_epsg,
        "survey_source": township.survey_source,
        "survey_status": township.survey_status,
        "plot_counts": counts_by_use,
        "total_residential_plots": counts_by_use[TownshipParcel.LandUseType.RESIDENTIAL_PLOT],
        "total_commercial_plots": counts_by_use[TownshipParcel.LandUseType.COMMERCIAL_PLOT],
        "area_by_use_sqft": {k: round(v, 1) for k, v in area_by_use.items()},
        "land_use_percentages": land_use_percentages,
        "conflicts": conflicts,
        "disclaimer": (
            "Conceptual Township Master Plan Schedule (Section 5.3 & 6.10). "
            "Utility corridors are conceptual reservations only — not detailed civil/MEP engineering."
        ),
    }


def _populate_alternative_a(tp: TownshipPlan):
    """Alternative A: Central 80-ft Main Spine Boulevard with North/South Residential Blocks & Markaz."""
    alt = "ALT_A_BOULEVARD"
    parcels = []

    # 1. Central Main Boulevard (80 ft wide across 600 ft width at Z=185..265)
    parcels.append((
        "RD-BLVD-01", "80' Jinnah Main Boulevard", "Infrastructure",
        TownshipParcel.LandUseType.PRIMARY_ROAD, "80 ft Dual Carriageway",
        0, 185, 600, 80, 0.4, "#334155", "", False, ""
    ))
    # Cross Access Streets (40 ft wide)
    parcels.append((
        "RD-STR-01", "40' Block A/B Access Street", "Infrastructure",
        TownshipParcel.LandUseType.SECONDARY_STREET, "40 ft Internal Street",
        0, 70, 600, 35, 0.35, "#475569", "", False, ""
    ))
    parcels.append((
        "RD-STR-02", "40' Block C/D Access Street", "Infrastructure",
        TownshipParcel.LandUseType.SECONDARY_STREET, "40 ft Internal Street",
        0, 340, 600, 35, 0.35, "#475569", "", False, ""
    ))

    # 2. Block A — 10 Marla Residential Row (North Front: Z=0..70)
    for i in range(12):
        parcels.append((
            f"BLK-A-{i + 1:02d}", f"Plot A-{i + 1} (10 Marla)", "Block A (Overseas)",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "10 Marla (35'×70')",
            i * 36.0 + 10.0, 0.0, 34.0, 68.0, 22.0, "#38bdf8", "", False, ""
        ))

    # 3. Central Jamia Mosque & Community School (North-East corner Z=0..70, X=450..595)
    parcels.append((
        "CIV-MOSQ-01", "Grand Jamia Mosque & Library", "Civic Sector",
        TownshipParcel.LandUseType.COMMUNITY_FACILITY, "Civic Plot",
        450.0, 0.0, 145.0, 68.0, 36.0, "#a855f7", "", False, ""
    ))

    # 4. Block B — 1 Kanal Executive Villas + Central Family Park (Z=105..185)
    for i in range(6):
        parcels.append((
            f"BLK-B-{i + 1:02d}", f"Plot B-{i + 1} (1 Kanal Villa)", "Block B (Executive)",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "1 Kanal (50'×80')",
            i * 52.0 + 10.0, 106.0, 50.0, 76.0, 26.0, "#0ea5e9", "", False, ""
        ))

    # Central Botanical Park & Playground (Z=106..182, X=325..475)
    parcels.append((
        "PRK-CEN-01", "Margalla Central Family Park & Jogging Track", "Green Belt",
        TownshipParcel.LandUseType.PARK_OPEN_SPACE, "Central Park",
        325.0, 106.0, 150.0, 76.0, 1.2, "#22c55e", "", False, ""
    ))

    # Commercial Markaz facing Main Boulevard (Z=106..182, X=480..595)
    for i in range(3):
        parcels.append((
            f"COM-MKZ-{i + 1:02d}", f"Markaz Plaza Plot M-{i + 1}", "Commercial Markaz",
            TownshipParcel.LandUseType.COMMERCIAL_PLOT, "Commercial (36'×76')",
            480.0 + i * 38.0, 106.0, 36.0, 76.0, 52.0, "#f59e0b", "", False, ""
        ))

    # 5. Block C — South Boulevard Row + Neighborhood Park (Z=265..340)
    parcels.append((
        "PRK-STH-02", "South Sector Linear Eco-Park", "Green Belt",
        TownshipParcel.LandUseType.PARK_OPEN_SPACE, "Sector Park",
        10.0, 268.0, 150.0, 70.0, 1.2, "#16a34a", "", False, ""
    ))
    for i in range(8):
        parcels.append((
            f"BLK-C-{i + 1:02d}", f"Plot C-{i + 1} (10 Marla)", "Block C",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "10 Marla (35'×70')",
            170.0 + i * 36.0, 268.0, 34.0, 70.0, 22.0, "#38bdf8", "", False, ""
        ))
    parcels.append((
        "CIV-SCH-02", "Community Primary School & Dispensary", "Civic Sector",
        TownshipParcel.LandUseType.COMMUNITY_FACILITY, "School & Clinic",
        465.0, 268.0, 130.0, 70.0, 28.0, "#c084fc", "", False, ""
    ))

    # 6. Block D — 5 Marla Compact Housing Row (Z=375..450)
    for i in range(18):
        parcels.append((
            f"BLK-D-{i + 1:02d}", f"Plot D-{i + 1} (5 Marla)", "Block D",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "5 Marla (25'×70')",
            10.0 + i * 32.0, 377.0, 30.0, 70.0, 20.0, "#60a5fa", "", False, ""
        ))

    # 7. Conceptual Utility & Infrastructure Corridors (FR-102)
    parcels.append((
        "UTL-WTR-01", "Conceptual 12\" Potable Water Trunk Line", "Utilities",
        TownshipParcel.LandUseType.UTILITY_CORRIDOR, "Water Main Reservation",
        0.0, 195.0, 600.0, 6.0, 2.0, "#06b6d4", "WATER_MAIN", False, ""
    ))
    parcels.append((
        "UTL-ELC-02", "Conceptual 11kV Underground Electric & Fiber Trench", "Utilities",
        TownshipParcel.LandUseType.UTILITY_CORRIDOR, "Electric/Fiber Corridor",
        0.0, 252.0, 600.0, 6.0, 2.0, "#eab308", "MV_ELECTRIC", False, ""
    ))
    parcels.append((
        "UTL-SWR-03", "Conceptual Gravity Storm & Sewer Trunk Outfall", "Utilities",
        TownshipParcel.LandUseType.UTILITY_CORRIDOR, "Sewer/Drainage Corridor",
        588.0, 0.0, 8.0, 450.0, 2.0, "#10b981", "STORM_DRAIN", True,
        "Requires verified downstream Nallah/CDA trunk outfall invert level check."
    ))

    for code, name, blk, luse, cat, x, z, w, d, h3d, col, utype, conf, cnote in parcels:
        TownshipParcel.objects.create(
            township=tp,
            alternative_key=alt,
            code=code,
            name=name,
            block_name=blk,
            land_use=luse,
            plot_category=cat,
            x=x,
            z=z,
            width=w,
            depth=d,
            height_3d=h3d,
            color_hex=col,
            utility_type=utype,
            has_conflict=conf,
            conflict_note=cnote,
        )


def _populate_alternative_b(tp: TownshipPlan):
    """Alternative B: Eco-Courtyard Master Plan (Higher Green Open Space + Perimeter Ring Road)."""
    alt = "ALT_B_COURTYARD"
    parcels = []

    # Ring Boulevard + Central Grand Botanical Courtyard
    parcels.append((
        "RD-RING-01", "70' Central Eco-Boulevard", "Infrastructure",
        TownshipParcel.LandUseType.PRIMARY_ROAD, "70 ft Ring Road",
        0, 200, 600, 70, 0.4, "#334155", "", False, ""
    ))
    parcels.append((
        "RD-CROSS-02", "50' North-South Spine Avenue", "Infrastructure",
        TownshipParcel.LandUseType.SECONDARY_STREET, "50 ft Spine Road",
        270, 0, 60, 450, 0.35, "#475569", "", False, ""
    ))
    parcels.append((
        "PRK-GRAND-01", "Grand Central Botanical Sanctuary & Lake (22 Kanals)", "Green Heart",
        TownshipParcel.LandUseType.PARK_OPEN_SPACE, "Central Sanctuary Park",
        160.0, 90.0, 280.0, 105.0, 1.5, "#10b981", "", False, ""
    ))

    # North West & North East Residential Clusters
    for i in range(6):
        parcels.append((
            f"ALT2-NW-{i + 1:02d}", f"Courtyard Villa NW-{i + 1}", "NW Eco Block",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "10 Marla Villa",
            15.0 + i * 40.0, 10.0, 38.0, 72.0, 22.0, "#38bdf8", "", False, ""
        ))
    for i in range(6):
        parcels.append((
            f"ALT2-NE-{i + 1:02d}", f"Courtyard Villa NE-{i + 1}", "NE Eco Block",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "10 Marla Villa",
            340.0 + i * 40.0, 10.0, 38.0, 72.0, 22.0, "#38bdf8", "", False, ""
        ))

    # South Residential Clusters & Civic Hub
    for i in range(12):
        parcels.append((
            f"ALT2-STH-{i + 1:02d}", f"Garden Plot S-{i + 1}", "South Garden Block",
            TownshipParcel.LandUseType.RESIDENTIAL_PLOT, "10 Marla",
            15.0 + i * 46.0, 280.0, 42.0, 75.0, 22.0, "#0ea5e9", "", False, ""
        ))

    parcels.append((
        "ALT2-CIV-01", "Eco-Community Center, Mosque & Wellness Clinic", "Civic Hub",
        TownshipParcel.LandUseType.COMMUNITY_FACILITY, "Civic Hub",
        15.0, 365.0, 240.0, 75.0, 32.0, "#a855f7", "", False, ""
    ))
    parcels.append((
        "ALT2-COM-01", "Pedestrian Retail & Café Promenade", "Commercial",
        TownshipParcel.LandUseType.COMMERCIAL_PLOT, "Retail Promenade",
        340.0, 365.0, 240.0, 75.0, 44.0, "#f59e0b", "", False, ""
    ))

    for code, name, blk, luse, cat, x, z, w, d, h3d, col, utype, conf, cnote in parcels:
        TownshipParcel.objects.create(
            township=tp,
            alternative_key=alt,
            code=code,
            name=name,
            block_name=blk,
            land_use=luse,
            plot_category=cat,
            x=x,
            z=z,
            width=w,
            depth=d,
            height_3d=h3d,
            color_hex=col,
            utility_type=utype,
            has_conflict=conf,
            conflict_note=cnote,
        )


@transaction.atomic
def seed_flagship_township_project(force_reset: bool = False) -> Project:
    """
    Create or return the Phase 3 Flagship Township Demonstration Project:
    'Margalla Green Enclave — Housing Society Master Plan (60 Kanals)'
    """
    twn_name = "Margalla Green Enclave — Township & Society Master Plan (60 Kanals)"
    existing = Project.objects.filter(name=twn_name).first()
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
        name=twn_name,
        description=(
            "Phase 3 Township & Society Planner Demonstration (Section 5.3 & 6.10): "
            "60-Kanal (600 ft × 450 ft = 270,000 sq.ft) housing society master plan with residential blocks "
            "(5 Marla, 10 Marla, 1 Kanal), Commercial Markaz, Central Parks, Jamia Mosque, Community School, "
            "80' Main Boulevard, and conceptual Water/Electric/Drainage utility corridors."
        ),
        organization=org,
        owner_name="Margalla Developers Consortium",
        project_type=Project.ProjectType.TOWNSHIP,
        location_city="Zone IV / Park Road Corridor, Islamabad",
        authority_jurisdiction="CDA / PHATA Private Housing Scheme Planning Standards (2026)",
        units=Project.UnitSystem.FEET,
        governance_status=GovernanceStatusChoices.CONCEPTUAL,
        style_preference="Sustainable Walkable Pakistani Housing Society",
        budget_pkr_estimate="PKR 1.45B – 1.85B (Conceptual Infrastructure & Site Development)",
        assumptions_and_warnings=[
            "Conceptual Township Master Plan (FR-102, FR-106): Does not constitute LOP (Layout Plan) approval or NOC.",
            "Outer parcel boundary (600'×450' = 60 Kanals) referenced to UTM Zone 43N (EPSG:32643).",
            "Conceptual utility corridors indicate spatial reservation only; signed hydrology, electrical load, and sewerage engineering required.",
        ],
    )

    Site.objects.create(
        project=project,
        plot_label="Surveyed Site Parcel #09 — 60 Kanals (600' × 450')",
        width=600.0,
        length=450.0,
        shape="RECTANGULAR",
        orientation_deg=0.0,
        setback_front=20.0,
        setback_rear=15.0,
        setback_left=15.0,
        setback_right=15.0,
        coordinate_reference="EPSG:32643 (WGS84 / UTM Zone 43N)",
        verification_status="Boundary Total-Station Survey Verified; Internal Subdivision Conceptual",
    )

    tp = TownshipPlan.objects.create(
        project=project,
        site_width_ft=600.0,
        site_depth_ft=450.0,
        total_area_kanals=60.0,
        crs_epsg="EPSG:32643 (UTM Zone 43N — Pakistan)",
        survey_source="Surveyor General / Licensed Total Station Survey (Oct 2026)",
        survey_status="BOUNDARY_SURVEY_VERIFIED",
        active_alternative="ALT_A_BOULEVARD",
    )

    _populate_alternative_a(tp)
    _populate_alternative_b(tp)

    return project
