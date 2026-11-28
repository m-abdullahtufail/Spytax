"""
Structural & MEP Coordination Service (Section 3, 4.2, 18, 19).
Deterministically generates conceptual Structural Grid (RCC Columns, Primary Drop Beams)
and MEP Building Services (Main Distribution Board, Electrical Conduits, Cold/Hot PPR Water Supply,
Soil/Waste Drainage Stack, and Split/Ducted HVAC Units) from the authoritative building model,
and detects spatial/clash coordination warnings for Structural and MEP Engineer review.
"""
from typing import Any, Dict, List
from core.models import Level, Project, Space


def generate_structural_mep_coordination(project: Project) -> Dict[str, Any]:
    """
    Generate 2D/3D structural & MEP coordination elements and clash/span review findings
    without implying signed engineering certification (Section 3 & 15).
    """
    structural_columns: List[Dict[str, Any]] = []
    structural_beams: List[Dict[str, Any]] = []
    mep_nodes: List[Dict[str, Any]] = []
    mep_lines: List[Dict[str, Any]] = []
    coordination_warnings: List[Dict[str, Any]] = []

    for building in project.buildings.all():
        for level in building.levels.all():
            lvl_num = level.level_number
            elev = level.elevation

            for sp in level.spaces.all():
                if sp.room_type == Space.RoomType.OUTDOOR:
                    continue

                # 1. Corner Structural RCC Columns (9"x18" / 0.75'x1.2') at room structural intersections
                corners = [
                    (sp.x, sp.z),
                    (sp.x + sp.width, sp.z),
                    (sp.x, sp.z + sp.depth),
                    (sp.x + sp.width, sp.z + sp.depth),
                ]
                for cx, cz in corners:
                    col_key = f"L{lvl_num}-COL-{int(round(cx))}-{int(round(cz))}"
                    if not any(c["id"] == col_key for c in structural_columns):
                        structural_columns.append({
                            "id": col_key,
                            "level_number": lvl_num,
                            "x": round(cx, 2),
                            "y": elev,
                            "z": round(cz, 2),
                            "width": 1.1,
                            "depth": 1.1,
                            "height": sp.height,
                            "label": f"RCC Column C({int(round(cx))},{int(round(cz))})",
                        })

                # 2. Primary Perimeter & Span RCC Drop Beams
                structural_beams.append({
                    "id": f"L{lvl_num}-BM-N-{sp.code}",
                    "level_number": lvl_num,
                    "x1": sp.x,
                    "z1": sp.z,
                    "x2": sp.x + sp.width,
                    "z2": sp.z,
                    "y": elev + sp.height - 0.6,
                    "span_ft": sp.width,
                    "section": "9\"×18\" RCC Beam",
                })
                structural_beams.append({
                    "id": f"L{lvl_num}-BM-S-{sp.code}",
                    "level_number": lvl_num,
                    "x1": sp.x,
                    "z1": sp.z + sp.depth,
                    "x2": sp.x + sp.width,
                    "z2": sp.z + sp.depth,
                    "y": elev + sp.height - 0.6,
                    "span_ft": sp.width,
                    "section": "9\"×18\" RCC Beam",
                })

                # Structural Span Check (> 18 ft clear span flagged for PE Structural Engineer)
                max_span = max(sp.width, sp.depth)
                if max_span >= 18.0:
                    coordination_warnings.append({
                        "code": f"STR-SPAN-{sp.code}",
                        "discipline": "STRUCTURAL",
                        "severity": "REVIEW_REQUIRED",
                        "space_name": sp.name,
                        "level_name": level.name,
                        "message": (
                            f"Long clear span of {max_span} ft in '{sp.name}' requires PE Structural Engineer "
                            "reinforcement detailing & deflection check (concealed drop beam or waffle slab)."
                        ),
                    })

                cx_room = round(sp.x + sp.width / 2.0, 2)
                cz_room = round(sp.z + sp.depth / 2.0, 2)

                # 3. MEP Services — Plumbing & Drainage Stacks (Kitchens & Bathrooms)
                if sp.room_type in (Space.RoomType.BATHROOM, Space.RoomType.KITCHEN):
                    stack_x = round(sp.x + 1.5, 2)
                    stack_z = round(sp.z + sp.depth - 1.5, 2)
                    mep_nodes.append({
                        "id": f"MEP-PLB-{sp.code}",
                        "discipline": "PLUMBING",
                        "system": "4\" uPVC Soil/Waste Riser + PPR Hot/Cold Supply",
                        "level_number": lvl_num,
                        "space_name": sp.name,
                        "x": stack_x,
                        "y": elev + sp.height / 2.0,
                        "z": stack_z,
                        "color_hex": "#06b6d4",
                    })
                    # Connect to main rear plumbing trench (Z = plot rear)
                    mep_lines.append({
                        "id": f"MEP-PIPE-{sp.code}",
                        "discipline": "PLUMBING",
                        "level_number": lvl_num,
                        "x1": stack_x,
                        "z1": stack_z,
                        "x2": stack_x,
                        "z2": sp.z + sp.depth,
                        "y": elev + 0.3,
                        "color_hex": "#06b6d4",
                        "label": "PPR Water & Drainage Run",
                    })

                # 4. MEP Services — HVAC Split / Ceiling Cassette Units (Lounges & Bedrooms)
                if sp.room_type in (Space.RoomType.LOUNGE, Space.RoomType.BEDROOM, Space.RoomType.DINING):
                    btu_tons = 2.0 if sp.calculated_area >= 260 else 1.5
                    ac_x = cx_room
                    ac_z = round(sp.z + sp.depth - 0.8, 2)
                    mep_nodes.append({
                        "id": f"MEP-HVAC-{sp.code}",
                        "discipline": "HVAC",
                        "system": f"{btu_tons} Ton Inverter HVAC Indoor Fan Coil + Refrigerant Drain",
                        "level_number": lvl_num,
                        "space_name": sp.name,
                        "x": ac_x,
                        "y": elev + sp.height - 1.8,
                        "z": ac_z,
                        "color_hex": "#10b981",
                    })
                    mep_lines.append({
                        "id": f"MEP-DUCT-{sp.code}",
                        "discipline": "HVAC",
                        "level_number": lvl_num,
                        "x1": ac_x,
                        "z1": ac_z,
                        "x2": cx_room,
                        "z2": cz_room,
                        "y": elev + sp.height - 0.8,
                        "color_hex": "#10b981",
                        "label": f"{btu_tons}T Supply Air Throw",
                    })

                # 5. MEP Services — Electrical Sub-Distribution & Lighting Circuit
                if sp.room_type != Space.RoomType.PARKING:
                    db_x = round(sp.x + 1.2, 2)
                    db_z = round(sp.z + 1.2, 2)
                    mep_nodes.append({
                        "id": f"MEP-ELC-{sp.code}",
                        "discipline": "ELECTRICAL",
                        "system": "Concealed PVC Conduit Circuit + Ceiling Luminaires",
                        "level_number": lvl_num,
                        "space_name": sp.name,
                        "x": cx_room,
                        "y": elev + sp.height - 0.5,
                        "z": cz_room,
                        "color_hex": "#f59e0b",
                    })
                    mep_lines.append({
                        "id": f"MEP-WIRE-{sp.code}",
                        "discipline": "ELECTRICAL",
                        "level_number": lvl_num,
                        "x1": db_x,
                        "z1": db_z,
                        "x2": cx_room,
                        "z2": cz_room,
                        "y": elev + sp.height - 0.4,
                        "color_hex": "#f59e0b",
                        "label": "2.5mm² Cu Lighting & Power Conduit",
                    })

    # Check vertical wet-stack alignment between Ground Floor and First Floor bathrooms
    gf_baths = [n for n in mep_nodes if n["discipline"] == "PLUMBING" and n["level_number"] == 0]
    ff_baths = [n for n in mep_nodes if n["discipline"] == "PLUMBING" and n["level_number"] == 1]
    for ff_node in ff_baths:
        aligned = any(abs(ff_node["x"] - gf_node["x"]) < 4.0 and abs(ff_node["z"] - gf_node["z"]) < 4.0 for gf_node in gf_baths)
        if not aligned and gf_baths:
            coordination_warnings.append({
                "code": f"MEP-STACK-{ff_node['id']}",
                "discipline": "MEP_PLUMBING",
                "severity": "CLASH_WARNING",
                "space_name": ff_node["space_name"],
                "level_name": "First Floor",
                "message": (
                    f"Upper wet stack in '{ff_node['space_name']}' is horizontally offset from Ground Floor soil stack; "
                    "requires false-ceiling offset pipe coordination above Ground Floor."
                ),
            })

    return {
        "structural_columns": structural_columns,
        "structural_beams": structural_beams,
        "mep_nodes": mep_nodes,
        "mep_lines": mep_lines,
        "coordination_warnings": coordination_warnings,
        "summary": {
            "column_count": len(structural_columns),
            "beam_count": len(structural_beams),
            "mep_node_count": len(mep_nodes),
            "warning_count": len(coordination_warnings),
        },
        "disclaimer": (
            "Conceptual Structural & MEP Coordination Model (Section 3, 4.2 & 15). "
            "For interdisciplinary clash & routing review only — not a signed PE structural or MEP shop drawing."
        ),
    }
