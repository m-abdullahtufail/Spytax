"""
CAD (DXF) & 3D Web/BIM (OBJ, glTF 2.0) Exporters (Section 6.9 FR-085, Section 14).
Generates tested exchange artifacts directly from the authoritative structured PostgreSQL model.
Includes model version, conceptual/unverified status, and source metadata (FR-086).
"""
import json
import base64
import math
import struct
from io import BytesIO
from typing import Any, Dict, List
from core.models import Material, Project
from reportlab.lib.pagesizes import landscape, letter
from reportlab.pdfgen import canvas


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
    Generate a self-contained glTF scene with visible room shells, object boxes, and township massing.
    Room shells have a floor and four walls; openings and detailed furniture meshes remain conceptual.
    """
    nodes: List[Dict[str, Any]] = []

    face_vertices = [
        (((-0.5, -0.5, 0.5), (0.5, -0.5, 0.5), (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5)), (0, 0, 1)),
        (((0.5, -0.5, -0.5), (-0.5, -0.5, -0.5), (-0.5, 0.5, -0.5), (0.5, 0.5, -0.5)), (0, 0, -1)),
        (((0.5, -0.5, 0.5), (0.5, -0.5, -0.5), (0.5, 0.5, -0.5), (0.5, 0.5, 0.5)), (1, 0, 0)),
        (((-0.5, -0.5, -0.5), (-0.5, -0.5, 0.5), (-0.5, 0.5, 0.5), (-0.5, 0.5, -0.5)), (-1, 0, 0)),
        (((-0.5, 0.5, 0.5), (0.5, 0.5, 0.5), (0.5, 0.5, -0.5), (-0.5, 0.5, -0.5)), (0, 1, 0)),
        (((-0.5, -0.5, -0.5), (0.5, -0.5, -0.5), (0.5, -0.5, 0.5), (-0.5, -0.5, 0.5)), (0, -1, 0)),
    ]
    positions, normals, indices = [], [], []
    for face_number, (vertices, normal) in enumerate(face_vertices):
        positions.extend(value for vertex in vertices for value in vertex)
        normals.extend(value for _ in vertices for value in normal)
        base = face_number * 4
        indices.extend((base, base + 1, base + 2, base, base + 2, base + 3))

    position_bytes = struct.pack(f"<{len(positions)}f", *positions)
    normal_bytes = struct.pack(f"<{len(normals)}f", *normals)
    index_bytes = struct.pack(f"<{len(indices)}H", *indices)
    binary = position_bytes + normal_bytes + index_bytes
    buffer_views = [
        {"buffer": 0, "byteOffset": 0, "byteLength": len(position_bytes), "target": 34962},
        {"buffer": 0, "byteOffset": len(position_bytes), "byteLength": len(normal_bytes), "target": 34962},
        {"buffer": 0, "byteOffset": len(position_bytes) + len(normal_bytes), "byteLength": len(index_bytes), "target": 34963},
    ]
    accessors = [
        {"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [-0.5, -0.5, -0.5], "max": [0.5, 0.5, 0.5]},
        {"bufferView": 1, "componentType": 5126, "count": 24, "type": "VEC3"},
        {"bufferView": 2, "componentType": 5123, "count": 36, "type": "SCALAR", "min": [0], "max": [23]},
    ]
    materials, meshes, mesh_for_color = [], [], {}

    def mesh_for(hex_color: str) -> int:
        color = hex_color if isinstance(hex_color, str) and len(hex_color) == 7 and hex_color.startswith("#") else "#D6D3D1"
        if color not in mesh_for_color:
            try:
                rgb = [int(color[offset:offset + 2], 16) / 255.0 for offset in (1, 3, 5)]
            except ValueError:
                rgb = [0.84, 0.83, 0.82]
            material_index = len(materials)
            materials.append({"name": f"BuildSpace {color}", "pbrMetallicRoughness": {"baseColorFactor": [*rgb, 1.0], "metallicFactor": 0.0, "roughnessFactor": 0.82}})
            mesh_for_color[color] = len(meshes)
            meshes.append({"name": f"Box mesh {color}", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": material_index, "mode": 4}]})
        return mesh_for_color[color]

    def add_box(name: str, translation: List[float], scale: List[float], color: str, extras: Dict[str, Any], rotation_y: float = 0.0):
        if not all(math.isfinite(float(value)) and float(value) > 0 for value in scale):
            return
        radians = math.radians(rotation_y)
        node = {
            "name": name,
            "mesh": mesh_for(color),
            "translation": [round(float(value), 4) for value in translation],
            "scale": [round(float(value), 4) for value in scale],
            "extras": extras,
        }
        if rotation_y:
            node["rotation"] = [0.0, round(math.sin(radians / 2.0), 6), 0.0, round(math.cos(radians / 2.0), 6)]
        nodes.append(node)

    if project.project_type == Project.ProjectType.TOWNSHIP and hasattr(project, "township_plan"):
        township = project.township_plan
        for parcel in township.parcels.filter(alternative_key=township.active_alternative):
            height = max(0.5, parcel.height_3d)
            add_box(
                f"{parcel.code} — {parcel.name}",
                [parcel.x + parcel.width / 2.0, height / 2.0, parcel.z + parcel.depth / 2.0],
                [parcel.width, height, parcel.depth], parcel.color_hex,
                {"stable_id": str(parcel.id), "land_use": parcel.land_use, "block": parcel.block_name, "area_sqft": parcel.calculated_area_sqft, "color_hex": parcel.color_hex},
            )
    else:
        material_colors = {material.id: material.color_hex for material in Material.objects.all()}
        for building in project.buildings.all():
            for level in building.levels.prefetch_related("spaces", "placed_objects").all():
                for space in level.spaces.all():
                    wall_thickness = max(0.12, min(0.25, min(space.width, space.depth) * 0.025))
                    wall_height = max(0.1, space.height)
                    wall_color = material_colors.get(space.wall_material_id, "#E7E5E4")
                    floor_color = material_colors.get(space.floor_material_id, "#B8A58E")
                    room_extras = {"stable_id": str(space.id), "level_number": level.level_number, "room_type": space.room_type, "calculated_area": space.calculated_area, "units": project.units}
                    center_x, center_z = space.x + space.width / 2.0, space.z + space.depth / 2.0
                    add_box(f"{space.name} floor", [center_x, level.elevation + 0.05, center_z], [space.width, 0.1, space.depth], floor_color, {**room_extras, "element_type": "FLOOR"})
                    add_box(f"{space.name} north wall", [center_x, level.elevation + wall_height / 2.0, space.z + space.depth - wall_thickness / 2.0], [space.width, wall_height, wall_thickness], wall_color, {**room_extras, "element_type": "WALL"})
                    add_box(f"{space.name} south wall", [center_x, level.elevation + wall_height / 2.0, space.z + wall_thickness / 2.0], [space.width, wall_height, wall_thickness], wall_color, {**room_extras, "element_type": "WALL"})
                    add_box(f"{space.name} east wall", [space.x + space.width - wall_thickness / 2.0, level.elevation + wall_height / 2.0, center_z], [wall_thickness, wall_height, space.depth], wall_color, {**room_extras, "element_type": "WALL"})
                    add_box(f"{space.name} west wall", [space.x + wall_thickness / 2.0, level.elevation + wall_height / 2.0, center_z], [wall_thickness, wall_height, space.depth], wall_color, {**room_extras, "element_type": "WALL"})
                for obj in level.placed_objects.all():
                    dimensions = [obj.width * obj.scale_x, obj.height * obj.scale_y, obj.depth * obj.scale_z]
                    center_y = level.elevation + obj.y + dimensions[1] / 2.0
                    add_box(
                        f"Asset: {obj.name}", [obj.x, center_y, obj.z], dimensions, obj.color_hex,
                        {"stable_id": str(obj.id), "asset_id": obj.asset_id, "rotation_y_deg": obj.rotation_y, "geometry": "box placeholder"}, obj.rotation_y,
                    )

    return {
        "asset": {
            "version": "2.0",
            "generator": "AI BuildSpace Deterministic glTF 2.0 Geometry Exporter",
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
        "meshes": meshes,
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(binary), "uri": "data:application/octet-stream;base64," + base64.b64encode(binary).decode("ascii")}],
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


def export_project_pdf(project: Project) -> bytes:
    """Render conceptual 2D plan sheets from the saved, structured building model."""
    output = BytesIO()
    page_width, page_height = landscape(letter)
    pdf = canvas.Canvas(output, pagesize=(page_width, page_height), pageCompression=1)
    pdf.setTitle(f"{project.name} — Conceptual Plan")

    sheet_levels = []
    for building in project.buildings.all():
        for level in building.levels.prefetch_related("spaces").all():
            sheet_levels.append((f"{building.name} · {level.name}", list(level.spaces.all()), False))

    if not sheet_levels and project.project_type == Project.ProjectType.TOWNSHIP and hasattr(project, "township_plan"):
        township = project.township_plan
        parcels = list(township.parcels.filter(alternative_key=township.active_alternative))
        if parcels:
            sheet_levels.append((f"Township — {township.active_alternative}", parcels, True))

    if not sheet_levels:
        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(48, page_height - 54, project.name)
        pdf.setFont("Helvetica", 11)
        pdf.drawString(48, page_height - 78, "No structured rooms or active township parcels are available for a plan sheet.")
        pdf.showPage()

    for title, plan_items, is_township in sheet_levels:
        if is_township:
            xs = [p.x for p in plan_items]
            zs = [p.z for p in plan_items]
            width = max((p.x + p.width for p in plan_items), default=1) - min(xs, default=0)
            depth = max((p.z + p.depth for p in plan_items), default=1) - min(zs, default=0)
            origin_x, origin_z = min(xs, default=0), min(zs, default=0)
        else:
            spaces = plan_items
            xs = [space.x for space in spaces]
            zs = [space.z for space in spaces]
            width = max((space.x + space.width for space in spaces), default=1) - min(xs, default=0)
            depth = max((space.z + space.depth for space in spaces), default=1) - min(zs, default=0)
            site = getattr(project, "site", None)
            width = max(width, site.width if site else 1)
            depth = max(depth, site.length if site else 1)
            origin_x, origin_z = 0.0, 0.0

        width = max(width, 1.0)
        depth = max(depth, 1.0)
        margin_left, margin_bottom = 58.0, 58.0
        available_width, available_height = page_width - 116.0, page_height - 140.0
        scale = min(available_width / width, available_height / depth)
        plan_width, plan_height = width * scale, depth * scale
        plan_x = margin_left + max(0, (available_width - plan_width) / 2)
        plan_y = margin_bottom + max(0, (available_height - plan_height) / 2)

        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(48, page_height - 38, project.name[:90])
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(48, page_height - 58, f"{title} — Conceptual Plan")
        pdf.setFont("Helvetica", 8)
        pdf.drawRightString(page_width - 48, page_height - 42, f"Status: {project.get_governance_status_display()}")
        pdf.drawRightString(page_width - 48, page_height - 54, f"Units: {project.units} · Scale: diagrammatic")

        pdf.setLineWidth(1.2)
        pdf.setStrokeColorRGB(0.12, 0.17, 0.23)
        pdf.rect(plan_x, plan_y, plan_width, plan_height, stroke=1, fill=0)
        pdf.setFont("Helvetica", 7)
        pdf.drawString(plan_x, plan_y - 11, f"Plan extent: {width:.2f} × {depth:.2f} {project.units}")

        for item in plan_items:
            item_x, item_z = item.x - origin_x, item.z - origin_z
            x = plan_x + item_x * scale
            y = plan_y + (depth - item_z - item.depth) * scale
            w, h = item.width * scale, item.depth * scale
            if w <= 0 or h <= 0:
                continue
            pdf.setFillColorRGB(0.91, 0.94, 0.97)
            pdf.setStrokeColorRGB(0.18, 0.27, 0.38)
            pdf.setLineWidth(0.8)
            pdf.rect(x, y, w, h, stroke=1, fill=1)
            if w >= 34 and h >= 20:
                font_size = max(5.5, min(8.0, w / 11))
                pdf.setFillColorRGB(0.08, 0.12, 0.18)
                pdf.setFont("Helvetica-Bold", font_size)
                pdf.drawCentredString(x + w / 2, y + h / 2 + 3, item.name[:28])
                pdf.setFont("Helvetica", max(5, font_size - 1))
                if is_township:
                    detail = f"{item.width:g} × {item.depth:g} {project.units}"
                else:
                    detail = f"{item.width:g} × {item.depth:g} {project.units} · {item.calculated_area:g} sq. {project.units}"
                pdf.drawCentredString(x + w / 2, y + h / 2 - 7, detail[:48])

        pdf.setFillColorRGB(0.25, 0.29, 0.34)
        pdf.setFont("Helvetica", 7)
        pdf.drawString(48, 24, "Conceptual output generated from the saved structured model. Verify dimensions, geometry, and code compliance with a qualified professional.")
        pdf.drawRightString(page_width - 48, 24, f"{project.location_city[:50]} · {project.id}")
        pdf.showPage()

    pdf.save()
    return output.getvalue()
