from django.core.management.base import BaseCommand
from core.services.rules_engine import ensure_rulesets_seeded
from core.services.seeder import seed_flagship_demo_project
from core.services.township import seed_flagship_township_project


class Command(BaseCommand):
    help = "Seeds the AI BuildSpace Asset Catalogue, Section 22 Residential Demo, and Phase 3 Township Demo."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Force reset the flagship demo projects.")

    def handle(self, *args, **options):
        ensure_rulesets_seeded()
        res_proj = seed_flagship_demo_project(force_reset=options.get("reset", False))
        twn_proj = seed_flagship_township_project(force_reset=options.get("reset", False))
        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded Residential Demo: {res_proj.name} ({res_proj.id}) | Township Demo: {twn_proj.name} ({twn_proj.id})"
            )
        )
