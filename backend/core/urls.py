from django.urls import path
from core import views

urlpatterns = [
    path("meta/", views.api_health_and_meta, name="api_meta"),
    path("catalog/", views.catalog_list, name="catalog_list"),
    path("projects/", views.project_list_create, name="project_list_create"),
    path("projects/reset-demo/", views.reset_demo_project, name="reset_demo_project"),
    path("projects/<uuid:project_id>/", views.project_detail, name="project_detail"),
    path("projects/<uuid:project_id>/edit/", views.execute_edit_command, name="execute_edit_command"),
    path("projects/<uuid:project_id>/ai/propose/", views.ai_assistant_propose, name="ai_assistant_propose"),
    path("projects/<uuid:project_id>/ai/<uuid:action_id>/confirm/", views.ai_assistant_confirm, name="ai_assistant_confirm"),
    path("projects/<uuid:project_id>/versions/", views.version_create_or_compare, name="version_create_or_compare"),
    path("projects/<uuid:project_id>/comments/", views.comment_create_or_update, name="comment_create_or_update"),
    path("projects/<uuid:project_id>/plans/", views.plan_upload_and_calibrate, name="plan_upload_and_calibrate"),
    path("projects/<uuid:project_id>/cost/", views.project_cost_estimation, name="project_cost_estimation"),
    path("projects/<uuid:project_id>/export/", views.project_export_format, name="project_export_format"),
    path("projects/<uuid:project_id>/township/", views.township_command, name="township_command"),
    path("projects/<uuid:project_id>/style-theme/", views.project_apply_style_theme, name="project_apply_style_theme"),
    path("projects/<uuid:project_id>/layout-alternative/", views.project_apply_layout_alternative, name="project_apply_layout_alternative"),
    path("projects/<uuid:project_id>/duplicate/", views.project_duplicate, name="project_duplicate"),
    path("projects/<uuid:project_id>/share-links/", views.project_manage_share_links, name="project_manage_share_links"),
    path("projects/<uuid:project_id>/request-review/", views.project_request_professional_review, name="project_request_professional_review"),
    path("catalog/custom-asset/", views.catalog_create_custom_asset, name="catalog_create_custom_asset"),
    path("share/<str:token>/", views.public_share_link_resolve, name="public_share_link_resolve"),
    path("newsletter/subscriptions/", views.newsletter_subscribe, name="newsletter_subscribe"),
    path("newsletter/confirm/", views.newsletter_confirm, name="newsletter_confirm"),
    path("newsletter/unsubscribe/", views.newsletter_unsubscribe, name="newsletter_unsubscribe"),
]
