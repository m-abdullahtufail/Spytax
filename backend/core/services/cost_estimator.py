"""
Preliminary Quantities (BOQ) & Cost Range Estimation Engine (Section 4.2, Section 20).
Computes deterministic building quantities from the authoritative structured model
and applies dated Pakistan market unit-rate ranges (PKR) with explicit assumptions and disclaimers.
Never guarantees contractor quotations.
"""
from typing import Any, Dict, List
from core.models import Element, Project, Space
from core.services.geometry import calculate_project_schedule

# Dated Unit Rate Schedule — Pakistan Construction Market (November 2026 Baseline, Islamabad/Lahore)
UNIT_RATES_PKR_NOV_2026 = {
    "source": "Pakistan Engineering & Builders Market Survey Index (Q4 2026 — Islamabad / Rawalpindi / Lahore)",
    "effective_date": "2026-11-01",
    "currency": "PKR",
    "items": {
        "RCC_CONCRETE_CUFT": {
            "label": "Reinforced Cement Concrete (1:2:4 Slabs, Beams, Columns & Footings)",
            "unit": "cu.ft",
            "rate_economy": 1150.0,
            "rate_standard": 1350.0,
            "rate_luxury": 1580.0,
        },
        "STEEL_REBAR_KG": {
            "label": "Grade-60 Deformed Steel Reinforcement Bars",
            "unit": "kg",
            "rate_economy": 275.0,
            "rate_standard": 290.0,
            "rate_luxury": 310.0,
        },
        "BRICK_MASONRY_SQFT": {
            "label": "First-Class Clay Brick / Block Masonry Superstructure Walls",
            "unit": "sq.ft (wall area)",
            "rate_economy": 420.0,
            "rate_standard": 510.0,
            "rate_luxury": 620.0,
        },
        "PLASTER_PAINT_SQFT": {
            "label": "Internal & External Cement Plaster + Primer + 3-Coat Emulsion / Stucco",
            "unit": "sq.ft",
            "rate_economy": 165.0,
            "rate_standard": 240.0,
            "rate_luxury": 380.0,
        },
        "FLOORING_FINISH_SQFT": {
            "label": "Flooring Finish (Porcelain Tile / Ziarat Marble / Engineered Wood)",
            "unit": "sq.ft",
            "rate_economy": 480.0,
            "rate_standard": 890.0,
            "rate_luxury": 1650.0,
        },
        "DOORS_WINDOWS_UNIT": {
            "label": "Solid Wood Doors & Double-Glazed Aluminum Windows",
            "unit": "opening",
            "rate_economy": 48000.0,
            "rate_standard": 78000.0,
            "rate_luxury": 135000.0,
        },
        "KITCHEN_BATH_FITOUT": {
            "label": "Kitchen Cabinetry, Countertops & Sanitary Fixtures Allowance",
            "unit": "room",
            "rate_economy": 380000.0,
            "rate_standard": 690000.0,
            "rate_luxury": 1350000.0,
        },
        "MEP_SERVICES_SQFT": {
            "label": "Preliminary MEP (Concealed Copper Wiring, PPR Plumbing, HVAC Conduit)",
            "unit": "sq.ft (covered)",
            "rate_economy": 620.0,
            "rate_standard": 880.0,
            "rate_luxury": 1290.0,
        },
    },
}


def calculate_project_boq_and_cost(project: Project, tier: str = "STANDARD") -> Dict[str, Any]:
    """
    Deterministic quantity takeoff & preliminary cost range calculation.
    Tier options: ECONOMY, STANDARD, LUXURY.
    """
    tier_upper = tier.upper()
    schedule = calculate_project_schedule(project)
    total_covered_sqft = schedule["total_covered_area"]

    # Aggregate deterministic wall, slab, opening and room quantities
    wall_area_sqft = 0.0
    opening_count = 0
    kitchen_bath_count = 0

    for b in project.buildings.all():
        for lvl in b.levels.all():
            for sp in lvl.spaces.all():
                if sp.room_type in (Space.RoomType.KITCHEN, Space.RoomType.BATHROOM):
                    kitchen_bath_count += 1
                if sp.room_type not in (Space.RoomType.OUTDOOR, Space.RoomType.PARKING):
                    perimeter = 2.0 * (sp.width + sp.depth)
                    wall_area_sqft += perimeter * sp.height * 0.72  # Net of shared partitions & openings
                    opening_count += 2  # 1 door + 1 window average per enclosed space

    # Structural concrete volume (6" slab + beams/columns + foundation allowance = ~0.85 cu.ft per covered sq.ft)
    concrete_cuft = round(total_covered_sqft * 0.85, 1)
    # Steel reinforcement (~3.6 kg per cu.ft of RCC)
    steel_kg = round(concrete_cuft * 3.6, 0)
    wall_area_sqft = round(wall_area_sqft, 1)
    plaster_paint_sqft = round(wall_area_sqft * 2.0 + total_covered_sqft, 1)
    flooring_sqft = round(schedule["total_indoor_habitable_area"] * 1.08, 1)  # +8% wastage/skirting
    placed_furniture_count = sum(lvl["object_count"] for lvl in schedule["levels"])

    quantities = {
        "RCC_CONCRETE_CUFT": concrete_cuft,
        "STEEL_REBAR_KG": steel_kg,
        "BRICK_MASONRY_SQFT": wall_area_sqft,
        "PLASTER_PAINT_SQFT": plaster_paint_sqft,
        "FLOORING_FINISH_SQFT": flooring_sqft,
        "DOORS_WINDOWS_UNIT": opening_count,
        "KITCHEN_BATH_FITOUT": max(1, kitchen_bath_count),
        "MEP_SERVICES_SQFT": round(total_covered_sqft, 1),
    }

    boq_lines: List[Dict[str, Any]] = []
    total_economy = 0.0
    total_standard = 0.0
    total_luxury = 0.0

    for key, qty in quantities.items():
        meta = UNIT_RATES_PKR_NOV_2026["items"][key]
        cost_eco = round(qty * meta["rate_economy"])
        cost_std = round(qty * meta["rate_standard"])
        cost_lux = round(qty * meta["rate_luxury"])

        total_economy += cost_eco
        total_standard += cost_std
        total_luxury += cost_lux

        selected_rate = (
            meta["rate_economy"]
            if tier_upper == "ECONOMY"
            else meta["rate_luxury"]
            if tier_upper == "LUXURY"
            else meta["rate_standard"]
        )
        selected_cost = (
            cost_eco
            if tier_upper == "ECONOMY"
            else cost_lux
            if tier_upper == "LUXURY"
            else cost_std
        )

        boq_lines.append({
            "code": key,
            "label": meta["label"],
            "quantity": qty,
            "unit": meta["unit"],
            "unit_rate_pkr": selected_rate,
            "selected_tier_cost_pkr": selected_cost,
            "range_low_pkr": cost_eco,
            "range_high_pkr": cost_lux,
        })

    # Furniture & Interior Loose Asset Allowance
    furniture_allowance_pkr = placed_furniture_count * (
        145000 if tier_upper == "ECONOMY" else 390000 if tier_upper == "LUXURY" else 235000
    )

    selected_total_pkr = (
        total_economy
        if tier_upper == "ECONOMY"
        else total_luxury
        if tier_upper == "LUXURY"
        else total_standard
    )

    return {
        "project_id": str(project.id),
        "project_name": project.name,
        "selected_tier": tier_upper,
        "currency": "PKR",
        "rate_source": UNIT_RATES_PKR_NOV_2026["source"],
        "rate_effective_date": UNIT_RATES_PKR_NOV_2026["effective_date"],
        "total_covered_area_sqft": total_covered_sqft,
        "boq_lines": boq_lines,
        "structural_and_finishes_total_pkr": round(selected_total_pkr),
        "furniture_fitout_allowance_pkr": round(furniture_allowance_pkr),
        "grand_total_selected_pkr": round(selected_total_pkr + furniture_allowance_pkr),
        "cost_range_pkr": {
            "economy_low_pkr": round(total_economy),
            "standard_mid_pkr": round(total_standard),
            "luxury_high_pkr": round(total_luxury),
            "formatted_range": (
                f"PKR {total_economy / 1_000_000:.2f}M – PKR {total_luxury / 1_000_000:.2f}M "
                f"(Mid: PKR {total_standard / 1_000_000:.2f}M)"
            ),
        },
        "cost_per_sqft_pkr": round(selected_total_pkr / total_covered_sqft) if total_covered_sqft > 0 else 0,
        "confidence_level": "CONCEPTUAL_ORDER_OF_MAGNITUDE (±15%–20%)",
        "assumptions": [
            "Quantities are deterministically derived from 3D floor slabs, room perimeters, and opening counts.",
            "Soil bearing capacity assumed at 1.5 tons/sq.ft for strip/raft foundation; geotechnical investigation required.",
            "Excludes land acquisition cost, authority scrutiny fees, solar PV array, and external utility connection charges.",
            "Section 20 Risk Mitigation: Preliminary cost range only — never a guaranteed contractor tender price.",
        ],
    }
