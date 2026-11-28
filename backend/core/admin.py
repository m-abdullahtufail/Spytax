from django.contrib import admin
from core.models import (
    AIAction,
    Asset,
    Building,
    Comment,
    EditOperation,
    Element,
    Level,
    Material,
    ModelVersion,
    Organization,
    PlacedObject,
    Project,
    Site,
    Space,
)

admin.site.register(Organization)
admin.site.register(Project)
admin.site.register(Site)
admin.site.register(Building)
admin.site.register(Level)
admin.site.register(Space)
admin.site.register(Element)
admin.site.register(PlacedObject)
admin.site.register(Material)
admin.site.register(Asset)
admin.site.register(ModelVersion)
admin.site.register(EditOperation)
admin.site.register(AIAction)
admin.site.register(Comment)
