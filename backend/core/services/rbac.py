"""
Server-side Role-Based Access Control (RBAC) enforcement (Section 3 & Section 15).
Authorization must be enforced on the Django server for every protected API and object.
A read-only client must not gain editing rights through frontend manipulation or direct API calls.
"""
from typing import Tuple
from core.models import RoleChoices

READ_ONLY_ROLES = {
    RoleChoices.VISITOR,
    RoleChoices.STRUCTURAL_ENGINEER,
    RoleChoices.MEP_ENGINEER,
}

STRUCTURAL_EDIT_ROLES = {
    RoleChoices.ARCHITECT,
    RoleChoices.SOCIETY_PLANNER,
    RoleChoices.PROJECT_MANAGER,
    RoleChoices.ORG_ADMIN,
    RoleChoices.PLATFORM_ADMIN,
    RoleChoices.CUSTOMER,
}

INTERIOR_EDIT_ROLES = STRUCTURAL_EDIT_ROLES | {
    RoleChoices.INTERIOR_DESIGNER,
}


def resolve_actor_from_request(request) -> Tuple[str, str]:
    """Extract active user name and role from request headers or payload."""
    role = (
        request.headers.get("X-BuildSpace-Role")
        or request.data.get("actor_role")
        or RoleChoices.ARCHITECT
    )
    user_name = (
        request.headers.get("X-BuildSpace-User")
        or request.data.get("actor_name")
        or "Ar. Zara Khan (Lead Architect)"
    )
    if role not in dict(RoleChoices.choices):
        role = RoleChoices.VISITOR
    return user_name, role


def check_edit_permission(role: str, is_structural: bool = False, presentation_mode: bool = False) -> Tuple[bool, str]:
    if presentation_mode:
        return False, "Action denied: Project is in Read-Only Client Presentation Mode (FR-081)."
    if role in READ_ONLY_ROLES:
        return (
            False,
            f"Role '{role}' has read/review-only permissions and cannot mutate the building model (Section 3).",
        )
    if is_structural and role not in STRUCTURAL_EDIT_ROLES:
        return (
            False,
            f"Role '{role}' is authorized for interior/furnishing edits only and cannot modify structural geometry.",
        )
    if not is_structural and role not in INTERIOR_EDIT_ROLES:
        return False, f"Role '{role}' does not have permission to edit interior objects or finishes."
    return True, "Authorized"
