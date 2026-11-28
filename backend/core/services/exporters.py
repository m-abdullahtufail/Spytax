"""
CAD (DXF) & 3D Web/BIM (OBJ, glTF 2.0) Exporters (Section 6.9 FR-085, Section 14).
Generates tested exchange artifacts directly from the authoritative structured PostgreSQL model.
Includes model version, conceptual/unverified status, and source metadata (FR-086).
"""
import json
from typing import Any, Dict, List
from core.models import Project


def export_project_dxf(project: Project) -> str:
    """
    Generate a standard ASCII AutoCAD DXF (R12/LT2 compatible) drawing containing
    layered 2D polylines (`LWPOLYLINE` / `LINE` / `TEXT`) for Site Boundary, Room Spaces,
    or Township Parcels.
    """
    lines: List[str] = [
        "0", "SECTION",
        "2", "HEADER",
        "9", "$ACADVER",
        "1", "AC1009",
        "0", "ENDSEC",
        "0", "SECTION",
        "2", "ENTITIES",
    ]

    def add_rect(layer: str, x: float, z: float, w: float, d: float):
        pts = [
            (x, z),
            (x + w, z),
            (x + w, z + d),
            (x, z + d),
        ]
        for i in range(4):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % 4]
            lines.extend([
                "0", "LINE",
                "8", layer,
                "10", f"{x1:.2f}",
                "20", f"{y1:.2f}",
                "30", "0.0",
                "11", f"{x2:.2f}",
                "21", f"{y2:.2f}",
                "31", "0.0",
            ])

    def add_text(layer: str, x: float, z: float, text: str, height: float = 1.2):
        lines.extend([
            "0", "TEXT",
            "8", layer,
            "10", f"{x:.2f}",
            "20", f"{z:.2f}",
            "30", "0.0",
            "40", f"{height:.2f}",
            "1", text,
        ])

    add_text("0_GOVERNANCE_NOTE", 0.0, -6.0, f"AI BUILDSPACE v2.0 - {project.name} - STATUS: {project.governance_status} (UNVERIFIED)", 1.5)

    if project.project_type == Project.ProjectType.TOWNSHIP and hasattr(project, "township_plan"):
        tp = project.township_plan
        add_rect("SITE_BOUNDARY", 0.0, 0.0, tp.site_width_ft, tp.site_depth_ft)
        for p in tp.parcels.filter(alternative_key=tp.active_alternative):
            add_rect(f"TWN_{p.land_use}", p.x, p.z, p.width, p.depth)
            add_text(f"TWN_{p.land_use}_LABEL", p.x + 2.0, p.z + p.depth / 2.0, f"{p.code} ({p.calculated_area_sqft} sf)", 2.5)
    else:
        site = getattr(project, "site", None)
        if site:
            add_rect("SITE_BOUNDARY", 0.0, 0.0, site.width, site.length)
        for b in project.buildings.all():
            for lvl in b.levels.all():
                layer_prefix = f"LVL_{lvl.level_number}"
                for sp in lvl.spaces.all():
                    add_rect(f"{layer_prefix}_ROOMS", sp.x, sp.z, sp.width, sp.depth)
                    add_text(
                        f"{layer_prefix}_TEXT",
                        sp.x + 1.0,
                        sp.z + sp.depth / 2.0,
                        f"{sp.name} ({sp.width}'x{sp.depth}'={sp.calculated_area}sf)",
                        0.9,
                    )

    lines.extend(["0", "ENDSEC", "0", "EOF"])
    return "\n".join(lines)


def export_project_obj(project: Project) -> str:
    """
    Generate a Wavefront OBJ 3D mesh file of all extruded spaces/parcels and placed objects (Section 14).
    """
    out: List[str] = [
        f"# AI BuildSpace v2.0 3D OBJ Export",
        f"# Project: {project.name}",
        f"# Governance Status: {project.governance_status} (Conceptual - Not for Construction)",
        f"# Units: {project.units}",
        "",
    ]
    vertex_offset = 1

    def append_box(name: str, cx: float, cy: float, cz: float, w: float, h: float, d: float):
        nonlocal vertex_offset
        hx, hy, hz = w / 2.0, h / 2.0, d / 2.0
        verts = [
            (cx - hx, cy - hy, cz - hz),
            (cx + hx, cy - hy, cz - hz),
            (cx + hx, cy + hy, cz - hz),
            (cx - hx, cy + hy, cz - hz),
            (cx - hx, cy - hy, cz + hz),
            (cx + hx, cy - hy, cz + hz),
            (cx + hx, cy + hy, cz + hz),
            (cx - hx, cy + hy, cz + hz),
        ]
        out.append(f"o {name.replace(' ', '_')}")
        for vx, vy, vz in verts:
            out.append(f"v {vx:.3f} {vy:.3f} {vz:.3f}")
        faces = [
            (0, 1, 2, 3),
            (4, 7, 6, 5),
            (0, 4, 5, 1),
            (1, 5, 6, 2),
            (2, 6, 7, 3),
            (4, 0, 3, 7),
        ]
        for a, b, c, d_idx in faces:
            out.append(
                f"f {vertex_offset + a} {vertex_offset + b} {vertex_offset + c} {vertex_offset + d_idx}"
            )
        vertex_offset += 8

    if project.project_type == Project.ProjectType.TOWNSHIP and hasattr(project, "township_plan"):
        tp = project.township_plan
        for p in tp.parcels.filter(alternative_key=tp.active_alternative):
            append_box(
                f"{p.code}_{p.name}",
                p.x + p.width / 2.0,
                p.height_3d / 2.0,
                p.z + p.depth / 2.0,
                p.width,
                max(0.5, p.height_3d),
                p.depth,
            )
    else:
        for b in project.buildings.all():
            for lvl in b.levels.all():
                for sp in lvl.spaces.all():
                    append_box(
                        f"L{lvl.level_number}_{sp.code}_{sp.name}_Slab",
                        sp.x + sp.width / 2.0,
                        lvl.elevation + 0.25,
                        sp.z + sp.depth / 2.0,
                        sp.width,
                        0.5,
                        sp.depth,
                    )
                for obj in lvl.placed_objects.all():
                    append_box(
                        f"L{lvl.level_number}_Obj_{obj.name}",
                        obj.x,
                        lvl.elevation + 0.5 + obj.height / 2.0,
                        obj.z,
                        obj.width,
                        obj.height,
                        obj.depth,
                    )

    return "\n".join(out)


def export_project_gltf_scene(project: Project) -> Dict[str, Any]:
    """
    Generate a structured glTF 2.0 scene hierarchy JSON with authoritative extras metadata (FR-085, Section 14).
    Preserves stable IDs, room/parcel dimensions, and governance disclaimers.
    """
    nodes: List[Dict[str, Any]] = []

    if project.project_type == Project.ProjectType.TOWNSHIP and hasattr(project, "township_plan"):
        tp = project.township_plan
        for p in tp.parcels.filter(alternative_key=tp.active_alternative):
            nodes.append({
                "name": f"{p.code} — {p.name}",
                "translation": [round(p.x + p.width / 2.0, 2), round(p.height_3d / 2.0, 2), round(p.z + p.depth / 2.0, 2)],
                "scale": [p.width, max(0.5, p.height_3d), p.depth],
                "extras": {
                    "stable_id": str(p.id),
                    "land_use": p.land_use,
                    "block": p.block_name,
                    "area_sqft": p.calculated_area_sqft,
                    "color_hex": p.color_hex,
                },
            })
    else:
        for b in project.buildings.all():
            for lvl in b.levels.all():
                for sp in lvl.spaces.all():
                    nodes.append({
                        "name": f"Room: {sp.name} ({sp.code})",
                        "translation": [round(sp.x + sp.width / 2.0, 2), lvl.elevation, round(sp.z + sp.depth / 2.0, 2)],
                        "scale": [sp.width, sp.height, sp.depth],
                        "extras": {
                            "stable_id": str(sp.id),
                            "level_number": lvl.level_number,
                            "room_type": sp.room_type,
                            "calculated_area_sqft": sp.calculated_area,
                            "floor_material_id": sp.floor_material_id,
                            "wall_material_id": sp.wall_material_id,
                        },
                    })
                for obj in lvl.placed_objects.all():
                    nodes.append({
                        "name": f"Asset: {obj.name}",
                        "translation": [obj.x, lvl.elevation + obj.y, obj.z],
                        "scale": [obj.width * obj.scale_x, obj.height * obj.scale_y, obj.depth * obj.scale_z],
                        "extras": {
                            "stable_id": str(obj.id),
                            "asset_id": obj.asset_id,
                            "rotation_y_deg": obj.rotation_y,
                            "color_hex": obj.color_hex,
                        },
                    })

    return {
        "asset": {
            "version": "2.0",
            "generator": "AI BuildSpace v2.0 Deterministic glTF Scene Exporter",
            "copyright": "Conceptual Architectural Output — Requires Qualified Professional Verification",
        },
        "scene": 0,
        "scenes": [
            {
                "name": project.name,
                "nodes": list(range(len(nodes))),
                "extras": {
                    "project_id": str(project.id),
                    "governance_status": project.governance_status,
                    "units": project.units,
                    "location": project.location_city,
                },
            }
        ],
        "nodes": nodes,
    }


def export_project_ifc(project: Project) -> str:
    """
    Generate an ISO-10303-21 (STEP Physical File) OpenBIM IFC4 model (FR-085, Section 14, Section 18 Phase 4).
    Preserves IfcProject -> IfcSite -> IfcBuilding -> IfcBuildingStorey -> IfcSpace / IfcWallStandardCase /
    IfcSlab / IfcFurnishingElement hierarchy with explicit governance status and dimensions.
    """
    site = getattr(project, "site", None)
    plot_w = site.width if site else 35.0
    plot_l = site.length if site else 65.0

    step_lines: List[str] = [
        "ISO-10303-21;",
        "HEADER;",
        f"FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0]', 'AI BuildSpace Conceptual OpenBIM Export - Status: {project.governance_status}'),'2;1');",
        f"FILE_NAME('{project.name.replace(' ', '_')}.ifc','2026-11-05T00:35:00',('AI BuildSpace v2.0'),('Atelier Indus Architecture & Engineering'),'AI BuildSpace Deterministic BIM Exporter','AI BuildSpace v2.0','Conceptual - Unverified');",
        "FILE_SCHEMA(('IFC4'));",
        "ENDSEC;",
        "DATA;",
        "#1=IFCPERSON($,'Khan','Zara',$,$,$,$,$);",
        "#2=IFCORGANIZATION($,'AI BuildSpace Platform','Conceptual Architectural & Engineering BIM System',$,$);",
        "#3=IFCPERSONANDORGANIZATION(#1,#2,$);",
        "#4=IFCAPPLICATION(#2,'2.0','AI BuildSpace OpenBIM Exporter','AIBS_IFC4');",
        "#5=IFCOWNERHISTORY(#3,#4,$,.ADDED.,$,#3,#4,1793820000);",
        "#6=IFCDIRECTION((1.,0.,0.));",
        "#7=IFCDIRECTION((0.,0.,1.));",
        "#8=IFCCARTESIANPOINT((0.,0.,0.));",
        "#9=IFCAXIS2PLACEMENT3D(#8,#7,#6);",
        "#10=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#9,$);",
        "#11=IFCSIUNIT(*,.LENGTHUNIT.,$,.FOOT.);",
        "#12=IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_FOOT.);",
        "#13=IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_FOOT.);",
        "#14=IFCUNITASSIGNMENT((#11,#12,#13));",
        f"#15=IFCPROJECT('{str(project.id)[:22]}',#5,'{project.name}','{project.get_governance_status_display()} - Conceptual Only',$,$,$,(#10),#14);",
        f"#16=IFCSITE('SITE_{str(project.id)[:16]}',#5,'Plot Boundary ({plot_w}x{plot_l} ft)','{project.location_city}',$,#9,$,$,.ELEMENT.,$,$,$,$,$);",
        "#17=IFCRELAGGREGATES('REL_PROJ_SITE',#5,$,$,#15,(#16));",
    ]

    eid = 20
    building_refs = []

    for b in project.buildings.all():
        b_id = eid
        eid += 1
        building_refs.append(f"#{b_id}")
        step_lines.append(
            f"#{b_id}=IFCBUILDING('BLD_{str(b.id)[:16]}',#5,'{b.name}','{b.typology}',$,#9,$,$,.ELEMENT.,$,$,$);"
        )

        storey_refs = []
        for lvl in b.levels.all():
            s_id = eid
            eid += 1
            storey_refs.append(f"#{s_id}")
            step_lines.append(
                f"#{s_id}=IFCBUILDINGSTOREY('LVL_{str(lvl.id)[:16]}',#5,'{lvl.name}','Elevation +{lvl.elevation} ft',$,#9,$,$,.ELEMENT.,{lvl.elevation:.2f});"
            )

            space_refs = []
            element_refs = []

            for sp in lvl.spaces.all():
                sp_id = eid
                qto_id = eid + 1
                prop_area_id = eid + 2
                rel_qto_id = eid + 3
                slab_id = eid + 4
                wall_id = eid + 5
                eid += 6

                space_refs.append(f"#{sp_id}")
                element_refs.extend([f"#{slab_id}", f"#{wall_id}"])

                step_lines.extend([
                    f"#{sp_id}=IFCSPACE('SPC_{sp.code}',#5,'{sp.code}','{sp.name} ({sp.width}x{sp.depth} ft)',$,#9,$,'{sp.name}',.ELEMENT.,.INTERNAL.,$);",
                    f"#{prop_area_id}=IFCQUANTITYAREA('GrossFloorArea','Deterministic Room Area',$,{sp.calculated_area:.2f},$);",
                    f"#{qto_id}=IFCELEMENTQUANTITY('QTO_{sp.code}',#5,'Qto_SpaceBaseQuantities',$,$,(#{prop_area_id}));",
                    f"#{rel_qto_id}=IFCRELDEFINESBYPROPERTIES('REL_QTO_{sp.code}',#5,$,$,(#{sp_id}),#{qto_id});",
                    f"#{slab_id}=IFCSLAB('SLB_{sp.code}',#5,'{sp.name} Floor Slab','Material: {sp.floor_material_id}',$,#9,$,$,.FLOOR.);",
                    f"#{wall_id}=IFCWALLSTANDARDCASE('WAL_{sp.code}',#5,'{sp.name} Perimeter Walls','Material: {sp.wall_material_id}',$,#9,$,$);",
                ])

            for obj in lvl.placed_objects.all():
                f_id = eid
                eid += 1
                element_refs.append(f"#{f_id}")
                step_lines.append(
                    f"#{f_id}=IFCFURNISHINGELEMENT('FURN_{str(obj.id)[:14]}',#5,'{obj.name}','Pos ({obj.x},{obj.z}) Size ({obj.width}x{obj.depth}x{obj.height})',$,#9,$,$);"
                )

            if space_refs:
                rel_sp = eid
                eid += 1
                step_lines.append(
                    f"#{rel_sp}=IFCRELAGGREGATES('REL_LVL_SPC_{lvl.level_number}',#5,$,$,#{s_id},({','.join(space_refs)}));"
                )
            if element_refs:
                rel_el = eid
                eid += 1
                step_lines.append(
                    f"#{rel_el}=IFCRELCONTAINEDINSPATIALSTRUCTURE('REL_CONTAIN_{lvl.level_number}',#5,$,$,({','.join(element_refs)}),#{s_id});"
                )

        if storey_refs:
            rel_st = eid
            eid += 1
            step_lines.append(
                f"#{rel_st}=IFCRELAGGREGATES('REL_BLD_LVLS',#5,$,$,#{b_id},({','.join(storey_refs)}));"
            )

    if building_refs:
        rel_b = eid
        eid += 1
        step_lines.append(
            f"#{rel_b}=IFCRELAGGREGATES('REL_SITE_BLDS',#5,$,$,#16,({','.join(building_refs)}));"
        )

    step_lines.extend(["ENDSEC;", "END-ISO-10303-21;"])
    return "\n".join(step_lines)
