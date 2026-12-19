from rest_framework import serializers
from core.models import (
    AIAction,
    Asset,
    Building,
    Comment,
    EditOperation,
    Element,
    Level,
    Material,
    MoodBoardItem,
    ModelVersion,
    PlacedObject,
    Project,
    ProjectMember,
    RuleSet,
    ShareLink,
    Site,
    Space,
    SurveyAsset,
    TownshipParcel,
    TownshipPlan,
    ValidationResult,
)


class MaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Material
        fields = "__all__"


class AssetSerializer(serializers.ModelSerializer):
    class Meta:
        model = Asset
        fields = "__all__"


class ElementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Element
        fields = "__all__"


class PlacedObjectSerializer(serializers.ModelSerializer):
    asset_detail = AssetSerializer(source="asset", read_only=True)
    space_name = serializers.CharField(source="space.name", read_only=True, default="")
    level_number = serializers.IntegerField(source="level.level_number", read_only=True)

    class Meta:
        model = PlacedObject
        fields = [
            "id",
            "level",
            "level_number",
            "space",
            "space_name",
            "asset",
            "asset_detail",
            "name",
            "x",
            "y",
            "z",
            "rotation_y",
            "scale_x",
            "scale_y",
            "scale_z",
            "width",
            "depth",
            "height",
            "color_hex",
            "material_id",
            "updated_at",
        ]


class SpaceSerializer(serializers.ModelSerializer):
    level_number = serializers.IntegerField(source="level.level_number", read_only=True)
    level_name = serializers.CharField(source="level.name", read_only=True)
    placed_objects = PlacedObjectSerializer(many=True, read_only=True)

    class Meta:
        model = Space
        fields = [
            "id",
            "level",
            "level_number",
            "level_name",
            "code",
            "name",
            "room_type",
            "x",
            "z",
            "width",
            "depth",
            "height",
            "calculated_area",
            "floor_material_id",
            "wall_material_id",
            "ceiling_material_id",
            "is_furnished",
            "uncertainty_flag",
            "notes",
            "placed_objects",
        ]


class LevelSerializer(serializers.ModelSerializer):
    spaces = SpaceSerializer(many=True, read_only=True)
    elements = ElementSerializer(many=True, read_only=True)
    placed_objects = PlacedObjectSerializer(many=True, read_only=True)

    class Meta:
        model = Level
        fields = [
            "id",
            "building",
            "name",
            "level_number",
            "elevation",
            "floor_to_floor_height",
            "is_visible",
            "is_locked",
            "spaces",
            "elements",
            "placed_objects",
        ]


class BuildingSerializer(serializers.ModelSerializer):
    levels = LevelSerializer(many=True, read_only=True)

    class Meta:
        model = Building
        fields = [
            "id",
            "project",
            "name",
            "typology",
            "floor_count",
            "total_height",
            "exterior_wall_material",
            "roof_style",
            "levels",
        ]


class SiteSerializer(serializers.ModelSerializer):
    plot_area = serializers.FloatField(read_only=True)

    class Meta:
        model = Site
        fields = "__all__"


class SurveyAssetSerializer(serializers.ModelSerializer):
    download_url = serializers.SerializerMethodField()

    def get_download_url(self, obj):
        return f"/api/v1/projects/{obj.project_id}/plans/{obj.id}/download/"

    class Meta:
        model = SurveyAsset
        fields = "__all__"


class MoodBoardItemSerializer(serializers.ModelSerializer):
    download_url = serializers.SerializerMethodField()

    def get_download_url(self, obj):
        return f"/api/v1/projects/{obj.project_id}/moodboard/{obj.id}/download/" if obj.image else ""

    class Meta:
        model = MoodBoardItem
        fields = "__all__"
        read_only_fields = ["project", "created_at", "updated_at", "download_url"]


class ProjectMemberSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = ProjectMember
        fields = "__all__"


class ModelVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ModelVersion
        fields = "__all__"


class EditOperationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EditOperation
        fields = "__all__"


class AIActionSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = AIAction
        fields = "__all__"


class CommentSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_author_role_display", read_only=True)

    class Meta:
        model = Comment
        fields = "__all__"


class ShareLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShareLink
        fields = "__all__"


class RuleSetSerializer(serializers.ModelSerializer):
    class Meta:
        model = RuleSet
        fields = "__all__"


class ValidationResultSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = ValidationResult
        fields = "__all__"


class TownshipParcelSerializer(serializers.ModelSerializer):
    land_use_display = serializers.CharField(source="get_land_use_display", read_only=True)

    class Meta:
        model = TownshipParcel
        fields = "__all__"


class TownshipPlanSerializer(serializers.ModelSerializer):
    parcels = TownshipParcelSerializer(many=True, read_only=True)

    class Meta:
        model = TownshipPlan
        fields = [
            "id",
            "project",
            "site_width_ft",
            "site_depth_ft",
            "total_area_kanals",
            "crs_epsg",
            "survey_source",
            "survey_status",
            "active_alternative",
            "parcels",
            "updated_at",
        ]


class ProjectSummarySerializer(serializers.ModelSerializer):
    governance_status_display = serializers.CharField(source="get_governance_status_display", read_only=True)
    site = SiteSerializer(read_only=True)

    class Meta:
        model = Project
        fields = [
            "id",
            "name",
            "description",
            "owner_name",
            "project_type",
            "location_city",
            "authority_jurisdiction",
            "units",
            "governance_status",
            "governance_status_display",
            "is_ready_for_interior",
            "style_preference",
            "budget_pkr_estimate",
            "site",
            "created_at",
            "updated_at",
        ]


class ProjectDetailSerializer(serializers.ModelSerializer):
    governance_status_display = serializers.CharField(source="get_governance_status_display", read_only=True)
    site = SiteSerializer(read_only=True)
    source_files = SurveyAssetSerializer(many=True, read_only=True)
    moodboard_items = MoodBoardItemSerializer(many=True, read_only=True)
    buildings = BuildingSerializer(many=True, read_only=True)
    township_plan = TownshipPlanSerializer(read_only=True)
    validation_results = ValidationResultSerializer(many=True, read_only=True)
    members = ProjectMemberSerializer(many=True, read_only=True)
    versions = ModelVersionSerializer(many=True, read_only=True)
    edit_operations = EditOperationSerializer(many=True, read_only=True)
    ai_actions = AIActionSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    share_links = ShareLinkSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = [
            "id",
            "name",
            "description",
            "owner_name",
            "project_type",
            "location_city",
            "authority_jurisdiction",
            "units",
            "governance_status",
            "governance_status_display",
            "is_ready_for_interior",
            "style_preference",
            "budget_pkr_estimate",
            "assumptions_and_warnings",
            "site",
            "source_files",
            "moodboard_items",
            "buildings",
            "township_plan",
            "validation_results",
            "members",
            "versions",
            "edit_operations",
            "ai_actions",
            "comments",
            "share_links",
            "created_at",
            "updated_at",
        ]
