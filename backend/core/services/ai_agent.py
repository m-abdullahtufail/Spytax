"""
Controlled AI Design Assistant & Allowlisted Tool Gateway (Section 6.8 & Section 10).
Implements the 10-stage pipeline:
1. Receive -> 2. Resolve context -> 3. Plan -> 4. Check capability -> 5. Validate
-> 6. Confirm (for high-impact/broad changes) -> 7. Execute -> 8. Verify -> 9. Explain -> 10. Audit.
"""
from typing import Any, Dict, List
from django.db import transaction
from core.models import (
    AIAction,
    Asset,
    EditOperation,
    Level,
    Material,
    ModelVersion,
    PlacedObject,
    Project,
    Space,
)
from core.services.geometry import (
    GeometryValidationError,
    calculate_project_schedule,
    regenerate_level_elements,
    validate_object_placement,
    validate_room_resize,
)

ALLOWLISTED_TOOLS = {
    "get_project_context": "Retrieve authorized project metadata and plot summary.",
    "list_rooms": "Retrieve room identifiers, dimensions, and floor assignments.",
    "search_assets": "Search approved furniture, lighting, and material catalogue.",
    "propose_object_placement": "Validate and place an approved 3D asset inside a room.",
    "apply_material": "Apply a validated material/finish to a room floor or wall surface.",
    "move_object": "Move or rotate an existing placed object within room boundaries.",
    "resize_room": "Modify room width/depth and deterministically recalculate floor areas.",
    "create_version": "Save an immutable named version snapshot of the current model.",
    "calculate_room_area": "Execute deterministic geometry area calculation.",
}


def build_version_snapshot(project: Project) -> Dict[str, Any]:
    """Serialize authoritative model state for version snapshot storage."""
    schedule = calculate_project_schedule(project)
    placed = []
    for b in project.buildings.all():
        for lvl in b.levels.all():
            for obj in lvl.placed_objects.select_related("asset", "space").all():
                placed.append({
                    "id": str(obj.id),
                    "name": obj.name,
                    "asset_id": obj.asset_id,
                    "level_number": lvl.level_number,
                    "space_id": str(obj.space_id) if obj.space_id else None,
                    "space_name": obj.space.name if obj.space else "",
                    "x": obj.x,
                    "y": obj.y,
                    "z": obj.z,
                    "rotation_y": obj.rotation_y,
                    "width": obj.width,
                    "depth": obj.depth,
                    "height": obj.height,
                    "color_hex": obj.color_hex,
                    "material_id": obj.material_id,
                })
    return {
        "schedule": schedule,
        "placed_objects": placed,
    }


def plan_ai_request(
    project: Project,
    user_prompt: str,
    selected_space_id: str = None,
    selected_object_id: str = None,
    actor_name: str = "Ar. Zara Khan",
    auto_execute_low_impact: bool = False,
) -> AIAction:
    """
    Stages 1-6: Receive natural language prompt, resolve context, check security boundaries,
    and generate structured allowlisted tool calls.
    """
    prompt_lower = user_prompt.lower().strip()

    # Safety boundary check (Section 10.2)
    forbidden_patterns = ["drop table", "delete from", "rm -rf", "os.system", "eval(", "bypass", "override permission"]
    if any(pat in prompt_lower for pat in forbidden_patterns):
        return AIAction.objects.create(
            project=project,
            user_prompt=user_prompt,
            resolved_context={"security_gate": "REJECTED_UNTRUSTED_INPUT"},
            proposed_tool_calls=[],
            requires_confirmation=False,
            high_impact_reason="Blocked by Section 10.2 AI Safety Boundary: Untrusted command/SQL injection pattern detected.",
            status=AIAction.ActionStatus.BLOCKED,
            explanation=(
                "Request blocked by AI BuildSpace Safety Gateway (Section 10.2). "
                "Prompt content cannot execute arbitrary SQL/code or override tool schemas."
            ),
            actor_name=actor_name,
        )

    # Resolve target room context
    target_space: Space | None = None
    if selected_space_id:
        target_space = Space.objects.filter(id=selected_space_id, level__building__project=project).first()

    if not target_space:
        all_spaces = Space.objects.filter(level__building__project=project).select_related("level")
        for sp in all_spaces:
            if sp.name.lower() in prompt_lower or sp.room_type.lower() in prompt_lower:
                target_space = sp
                break
        if not target_space:
            if "kitchen" in prompt_lower:
                target_space = all_spaces.filter(room_type=Space.RoomType.KITCHEN).first()
            elif "master" in prompt_lower or "bedroom" in prompt_lower:
                target_space = all_spaces.filter(room_type=Space.RoomType.BEDROOM).first()
            elif "lounge" in prompt_lower or "living" in prompt_lower:
                target_space = all_spaces.filter(room_type=Space.RoomType.LOUNGE).first()
            elif "bath" in prompt_lower:
                target_space = all_spaces.filter(room_type=Space.RoomType.BATHROOM).first()
            elif "porch" in prompt_lower or "parking" in prompt_lower or "garage" in prompt_lower:
                target_space = all_spaces.filter(room_type=Space.RoomType.PARKING).first()
            else:
                target_space = all_spaces.first()

    resolved_context = {
        "project_id": str(project.id),
        "project_name": project.name,
        "target_space_id": str(target_space.id) if target_space else None,
        "target_space_name": target_space.name if target_space else "Unresolved",
        "level_name": target_space.level.name if target_space else "Ground Floor",
        "selected_object_id": selected_object_id,
    }

    proposed_tools: List[Dict[str, Any]] = []
    requires_confirmation = False
    high_impact_reason = ""
    explanation = ""

    # Intent 1: Apply material / finish change (FR-069, Section 22)
    if any(k in prompt_lower for k in ["marble", "wood", "oak", "walnut", "tile", "paint", "wall", "floor", "finish", "color", "colour", "travertine", "terrazzo", "emerald", "sage", "warm"]):
        surface = "floor" if "floor" in prompt_lower or "marble" in prompt_lower or "tile" in prompt_lower or "oak" in prompt_lower else "wall"
        chosen_mat = Material.objects.filter(id="mat-marble-carrara").first()
        if "walnut" in prompt_lower or ("wood" in prompt_lower and "oak" not in prompt_lower):
            chosen_mat = Material.objects.filter(id="mat-wood-walnut").first() or chosen_mat
        elif "oak" in prompt_lower or "parquet" in prompt_lower:
            chosen_mat = Material.objects.filter(id="mat-wood-oak").first() or chosen_mat
        elif "terrazzo" in prompt_lower or "grey" in prompt_lower or "slate" in prompt_lower:
            chosen_mat = Material.objects.filter(id="mat-tile-slate").first() or chosen_mat
        elif "sage" in prompt_lower or "green" in prompt_lower or "olive" in prompt_lower:
            chosen_mat = Material.objects.filter(id="mat-paint-sage").first() or chosen_mat
        elif "terracotta" in prompt_lower or "warm" in prompt_lower or "sand" in prompt_lower:
            chosen_mat = Material.objects.filter(id="mat-paint-sand").first() or chosen_mat
        elif "ivory" in prompt_lower or "white" in prompt_lower:
            chosen_mat = Material.objects.filter(id="mat-paint-ivory").first() or chosen_mat

        mat_id = chosen_mat.id if chosen_mat else "mat-marble-carrara"
        mat_name = chosen_mat.name if chosen_mat else "Carrara White Marble"

        proposed_tools.append({
            "tool": "apply_material",
            "parameters": {
                "space_id": str(target_space.id) if target_space else "",
                "space_name": target_space.name if target_space else "",
                "surface": surface,
                "material_id": mat_id,
                "material_name": mat_name,
            },
        })
        explanation = (
            f"Proposed allowlisted tool `apply_material` on **{target_space.name if target_space else 'Room'}** "
            f"({surface} surface → **{mat_name}** `{mat_id}`)."
        )

    # Intent 2: Place furniture / asset from catalogue (FR-073)
    if any(k in prompt_lower for k in ["add", "place", "put", "insert", "furnish", "sofa", "bed", "table", "dining", "island", "desk", "wardrobe", "lamp", "plant", "car", "tv", "rug"]):
        asset_obj = Asset.objects.first()
        if "bed" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-king-bed").first() or asset_obj
        elif "dining" in prompt_lower or "table" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-dining-8").first() or asset_obj
        elif "island" in prompt_lower or "kitchen" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-kitchen-island").first() or asset_obj
        elif "desk" in prompt_lower or "study" in prompt_lower or "office" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-exec-desk").first() or asset_obj
        elif "wardrobe" in prompt_lower or "closet" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-wardrobe").first() or asset_obj
        elif "lamp" in prompt_lower or "light" in prompt_lower or "chandelier" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-chandelier").first() or asset_obj
        elif "tv" in prompt_lower or "media" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-tv-console").first() or asset_obj
        elif "plant" in prompt_lower or "tree" in prompt_lower:
            asset_obj = Asset.objects.filter(id="asset-indoor-palm").first() or asset_obj
        else:
            asset_obj = Asset.objects.filter(id="asset-sofa-lshape").first() or asset_obj

        if target_space and asset_obj:
            px = round(target_space.x + target_space.width / 2.0, 1)
            pz = round(target_space.z + target_space.depth / 2.0, 1)
            proposed_tools.append({
                "tool": "propose_object_placement",
                "parameters": {
                    "space_id": str(target_space.id),
                    "space_name": target_space.name,
                    "level_id": str(target_space.level_id),
                    "asset_id": asset_obj.id,
                    "asset_name": asset_obj.name,
                    "x": px,
                    "z": pz,
                    "rotation_y": 0.0,
                },
            })
            explanation += (
                f" Proposed `propose_object_placement` to place **{asset_obj.name}** at center of "
                f"**{target_space.name}** ({px}', {pz}')."
            )

    # Intent 3: Resize room / structural layout edit (High-impact -> requires confirmation FR-075)
    if any(k in prompt_lower for k in ["expand", "resize", "widen", "extend", "enlarge", "increase", "dimensions"]):
        requires_confirmation = True
        high_impact_reason = "Structural room boundary modification affects floor slab geometry and total area schedule (FR-075)."
        if target_space:
            new_w = round(min(target_space.width + 2.0, 24.0), 1)
            new_d = round(min(target_space.depth + 2.0, 24.0), 1)
            proposed_tools.append({
                "tool": "resize_room",
                "parameters": {
                    "space_id": str(target_space.id),
                    "space_name": target_space.name,
                    "old_width": target_space.width,
                    "old_depth": target_space.depth,
                    "new_width": new_w,
                    "new_depth": new_d,
                },
            })
            explanation = (
                f"High-impact structural proposal: Resize **{target_space.name}** from "
                f"{target_space.width}'×{target_space.depth}' ({target_space.calculated_area} sq.ft) to "
                f"**{new_w}'×{new_d}' ({round(new_w * new_d, 2)} sq.ft)**. Requires explicit user confirmation."
            )

    # Intent 4: Save version snapshot
    if "version" in prompt_lower or "snapshot" in prompt_lower or "checkpoint" in prompt_lower:
        proposed_tools.append({
            "tool": "create_version",
            "parameters": {
                "project_id": str(project.id),
                "label": f"AI Checkpoint — {user_prompt[:36]}",
                "description": f"Created via AI Assistant command: {user_prompt}",
            },
        })
        explanation += " Proposed `create_version` to save an immutable model checkpoint."

    # Default fallback if purely analytical or area calculation question
    if not proposed_tools:
        proposed_tools.append({
            "tool": "calculate_room_area",
            "parameters": {
                "project_id": str(project.id),
                "space_id": str(target_space.id) if target_space else None,
                "space_name": target_space.name if target_space else "All Rooms",
            },
        })
        explanation = (
            f"Prepared deterministic geometry calculation (`calculate_room_area`) for "
            f"**{target_space.name if target_space else project.name}**."
        )

    action = AIAction.objects.create(
        project=project,
        user_prompt=user_prompt,
        resolved_context=resolved_context,
        proposed_tool_calls=proposed_tools,
        requires_confirmation=requires_confirmation,
        high_impact_reason=high_impact_reason,
        status=AIAction.ActionStatus.PROPOSED,
        explanation=explanation.strip(),
        actor_name=actor_name,
    )

    if auto_execute_low_impact and not requires_confirmation:
        execute_ai_action(action, actor_name=actor_name)

    return action


@transaction.atomic
def execute_ai_action(action: AIAction, actor_name: str = "Ar. Zara Khan") -> AIAction:
    """
    Stages 7-10: Execute allowlisted tools transactionally, verify results via geometry service,
    explain confirmed outcomes, and write audit records.
    """
    if action.status == AIAction.ActionStatus.BLOCKED:
        return action

    project = action.project
    executed_results = []

    for call in action.proposed_tool_calls:
        tool_name = call.get("tool")
        params = call.get("parameters", {})

        if tool_name not in ALLOWLISTED_TOOLS:
            raise GeometryValidationError(f"Tool '{tool_name}' is not in the allowlisted gateway.")

        if tool_name == "apply_material":
            space = Space.objects.select_for_update().get(id=params["space_id"], level__building__project=project)
            surface = params.get("surface", "floor")
            mat_id = params["material_id"]
            before = {"floor_material_id": space.floor_material_id, "wall_material_id": space.wall_material_id}
            if surface == "floor":
                space.floor_material_id = mat_id
            else:
                space.wall_material_id = mat_id
            space.save()
            regenerate_level_elements(space.level)

            EditOperation.objects.create(
                project=project,
                actor_name=actor_name,
                operation_type="AI_APPLY_MATERIAL",
                target_id=str(space.id),
                target_name=space.name,
                before_state=before,
                after_state={"floor_material_id": space.floor_material_id, "wall_material_id": space.wall_material_id},
                validation_status="VALIDATED",
                validation_message=f"AI tool apply_material updated {surface} to {mat_id}.",
            )
            executed_results.append({
                "tool": tool_name,
                "status": "CONFIRMED",
                "summary": f"Applied {params.get('material_name', mat_id)} to {space.name} {surface}.",
            })

        elif tool_name == "propose_object_placement":
            space = Space.objects.get(id=params["space_id"], level__building__project=project)
            asset = Asset.objects.get(id=params["asset_id"])
            x = float(params["x"])
            z = float(params["z"])
            _, warnings = validate_object_placement(space.level, space, x, z, asset.width, asset.depth)
            placed = PlacedObject.objects.create(
                level=space.level,
                space=space,
                asset=asset,
                name=asset.name,
                x=x,
                y=0.0,
                z=z,
                rotation_y=float(params.get("rotation_y", 0.0)),
                width=asset.width,
                depth=asset.depth,
                height=asset.height,
                color_hex=asset.default_color_hex,
            )
            EditOperation.objects.create(
                project=project,
                actor_name=actor_name,
                operation_type="AI_PLACE_ASSET",
                target_id=str(placed.id),
                target_name=placed.name,
                before_state={},
                after_state={"x": x, "z": z, "space": space.name, "asset_id": asset.id},
                validation_status="VALIDATED",
                validation_message="; ".join(warnings) if warnings else "Placement verified within room boundaries.",
            )
            executed_results.append({
                "tool": tool_name,
                "status": "CONFIRMED",
                "placed_object_id": str(placed.id),
                "warnings": warnings,
                "summary": f"Placed '{asset.name}' in {space.name} at ({x}', {z}').",
            })

        elif tool_name == "resize_room":
            space = Space.objects.select_for_update().get(id=params["space_id"], level__building__project=project)
            new_w = float(params["new_width"])
            new_d = float(params["new_depth"])
            _, warnings = validate_room_resize(space, new_w, new_d)
            before = {"width": space.width, "depth": space.depth, "area": space.calculated_area}
            space.width = new_w
            space.depth = new_d
            space.save()
            regenerate_level_elements(space.level)

            EditOperation.objects.create(
                project=project,
                actor_name=actor_name,
                operation_type="AI_RESIZE_ROOM",
                target_id=str(space.id),
                target_name=space.name,
                before_state=before,
                after_state={"width": space.width, "depth": space.depth, "area": space.calculated_area},
                validation_status="VALIDATED",
                validation_message="; ".join(warnings) if warnings else "Room resize validated and 3D shell regenerated.",
            )
            executed_results.append({
                "tool": tool_name,
                "status": "CONFIRMED",
                "new_area": space.calculated_area,
                "warnings": warnings,
                "summary": f"Resized {space.name} to {new_w}'×{new_d}' ({space.calculated_area} sq.ft).",
            })

        elif tool_name == "create_version":
            latest = project.versions.first()
            next_num = (latest.version_number + 1) if latest else 1
            snap = build_version_snapshot(project)
            ver = ModelVersion.objects.create(
                project=project,
                version_number=next_num,
                label=params.get("label", f"v{next_num}.0 Checkpoint"),
                description=params.get("description", "Saved via AI Assistant"),
                author_name=actor_name,
                snapshot_data=snap,
                total_gross_area=snap["schedule"]["total_covered_area"],
                room_count=len(snap["schedule"]["rooms"]),
                placed_object_count=len(snap["placed_objects"]),
            )
            executed_results.append({
                "tool": tool_name,
                "status": "CONFIRMED",
                "version_id": str(ver.id),
                "summary": f"Created version v{ver.version_number}: {ver.label}.",
            })

        elif tool_name == "calculate_room_area":
            sched = calculate_project_schedule(project)
            executed_results.append({
                "tool": tool_name,
                "status": "CONFIRMED",
                "total_covered_area": sched["total_covered_area"],
                "site_coverage_percent": sched["site_coverage_percent"],
                "summary": (
                    f"Deterministic geometry calculation complete: Total Covered Area = "
                    f"{sched['total_covered_area']} sq.ft ({sched['site_coverage_percent']}% plot coverage)."
                ),
            })

    action.status = AIAction.ActionStatus.EXECUTED
    action.execution_result = {"results": executed_results}
    action.explanation = " | ".join(r["summary"] for r in executed_results)
    action.save()
    return action
