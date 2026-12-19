# AI BuildSpace (v2.0 Consolidated Baseline — Phases 0 to 4)

**AI-Assisted Architecture, Real-Estate Design, OpenBIM & Township Master Planning Platform**

This monorepo implements the complete **Master Software Requirements Specification & Technical Architecture (v2.0)** for **AI BuildSpace** across all roadmap phases:
- **Level 1 — Building Designer (Phases 1, 2 & 4)**: Residential Villas, Commercial Offices, Restaurants/Cafés, and Boutique Hotels with synchronized 2D CAD Blueprints + 3D Three.js PBR Viewports, First-Person WASD Walkthrough with Collision Detection, 10-Stage Controlled AI Tool Gateway, Preliminary BOQ & PKR Cost Range Estimator, Structural & MEP Coordination Layer, Authority Bylaw Rule Engine, and OpenBIM (`IFC4`, `DXF`, `glTF 2.0`, `OBJ`) exports.
- **Level 2 — Township & Society Master Planner (Phase 3)**: 60-Kanal Flagship Township (*Margalla Green Enclave*) with blocks, residential/commercial plots, primary/secondary roads, parks, community facilities, utility corridors, layout alternative comparison (`ALT_A_BOULEVARD` vs `ALT_B_COURTYARD`), and synchronized 2D GIS + 3D urban massing viewer.

---

## Confirmed Technology Stack (Section 8)

| Layer | Technology | Location |
| --- | --- | --- |
| **Frontend Application** | Next.js 15 (React 19, TypeScript) | `frontend/` |
| **UI Component System** | shadcn/ui + Tailwind CSS | `frontend/src/components/ui/` |
| **3D Rendering Engine** | Three.js (WebGL PBR, Orbit + WASD Walkthrough, 3D TransformControls Gizmos) | `frontend/src/components/Scene3DCanvas.tsx` |
| **Synchronized 2D Plan** | Interactive SVG CAD Blueprint, Drag/Resize Handles, 2-Pt Scale Ruler & MEP Overlay | `frontend/src/components/FloorPlan2D.tsx` |
| **Township 2D/3D Studio** | Synchronized 2D GIS Land-Use Map + 3D Urban Massing Viewer | `frontend/src/components/TownshipPlannerWorkspace.tsx` |
| **Client Share Portal** | Dedicated Read-Only Presentation Route (`/share/[token]`) | `frontend/src/app/share/[token]/page.tsx` |
| **Backend & RBAC Gateway** | Django + Django REST Framework (`/api/v1/`) | `backend/` |
| **Deterministic Geometry** | Python Parametric Geometry, Collision & Area Solver | `backend/core/services/geometry.py` |
| **Controlled AI Gateway** | 10-Stage Allowlisted Tool Gateway & High-Impact Confirmation | `backend/core/services/ai_agent.py` |
| **BOQ & Cost Estimator** | Preliminary Quantity Takeoff & PKR Cost Range Engine (`ECONOMY`, `STANDARD`, `LUXURY`) | `backend/core/services/cost_estimator.py` |
| **Authority Bylaw Engine** | Versioned `CDA` / `DHA` Residential & Township Bylaw Evaluator | `backend/core/services/rules_engine.py` |
| **OpenBIM & CAD Exporters** | `IFC4` (`ISO-10303-21`), AutoCAD `DXF`, `glTF 2.0`, and Wavefront `OBJ` | `backend/core/services/exporters.py` |
| **Structural & MEP Layer** | RCC Column/Beam Grid & Plumbing/HVAC/Electrical 2D/3D Coordination | `backend/core/services/mep_structural.py` |
| **Enterprise & Marketplace** | Multi-Typology Generator, Style Themes, Layout Alternatives & PCATP/PEC Marketplace | `backend/core/services/enterprise.py` |
| **Primary Database** | PostgreSQL 16 / PostGIS (`docker-compose.yml`) + WAL-enabled SQLite dev store | `backend/buildspace/settings.py` |

---

## Quick Start

### Optional: Enable AI room-photo redesign

The Interior Design workspace can generate a room concept from a text brief or redesign an uploaded room photo with the OpenAI Images API. The AI Assistant can propose allowlisted model actions through the OpenAI Responses API. Set `OPENAI_API_KEY` in the backend environment to opt in; requests are sent only after a user submits a prompt. Choose models with `OPENAI_IMAGE_MODEL` (default: `gpt-image-2.6-flare`) and `OPENAI_LLM_MODEL` (default: `gpt-6.2-sol`). Keep the key server-side; do not add it to a `NEXT_PUBLIC_*` frontend variable. Provider requests may incur charges.

### Option A: Local Development (Immediate Run)

1. **Start the Django Backend (`http://localhost:8000`)**:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe manage.py migrate
   .\.venv\Scripts\python.exe manage.py seed_buildspace
   .\.venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
   ```

2. **Start the Next.js + Three.js Frontend (`http://localhost:3000`)**:
   ```powershell
   cd frontend
   npm run dev
   ```

3. **Run Backend Unit & Integration Tests (`8/8` Test Suites)**:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe manage.py test core
   ```

### Option B: Full Docker + PostgreSQL 16 / PostGIS Stack

```powershell
docker compose up --build
```
*(Sets `USE_POSTGRES=true` and provisions `postgis/postgis:16-3.4` on port `5432`, Django API on port `8000`, and Next.js on port `3000`.)*

---

## Versioned REST API Contract (`/api/v1/`)

- `GET /api/v1/meta/` — System health, RBAC roles, governance statuses, and allowlisted AI tools.
- `GET /api/v1/catalog/` & `POST /api/v1/catalog/custom-asset/` — Searchable 3D asset catalog, PBR materials, and custom 3D asset upload (`FR-065..FR-069`).
- `GET / POST /api/v1/projects/` — List all projects or generate a new Residential, Commercial Office, Restaurant/Café, or Boutique Hotel project (`FR-004`, `FR-044`).
- `GET / PATCH / DELETE /api/v1/projects/<id>/` — Enriched project payload including `area_schedule`, `cost_estimation`, `bylaw_evaluation`, `structural_mep`, `style_themes`, `layout_alternatives`, `compatibility_matrix`, and `pilot_telemetry`.
- `POST /api/v1/projects/<id>/edit/` — Validated edit commands (`RESIZE_ROOM`, `APPLY_MATERIAL`, `PLACE_ASSET`, `MOVE_OBJECT`, `DUPLICATE_OBJECT`, `DELETE_OBJECT`, `UNDO_LAST`, `REDO_LAST`, `TOGGLE_LEVEL_LOCK`, `TOGGLE_ROOM_FURNISHED`, `UPDATE_BUILDING_EXTERIOR`, `ADD_RENOVATION_EXTENSION`).
- `POST /api/v1/projects/<id>/ai/propose/` & `POST /api/v1/projects/<id>/ai/<action_id>/confirm/` — 10-Stage Controlled AI Orchestrator (`Section 10`).
- `POST /api/v1/projects/<id>/versions/` — Create, compare diff, or non-destructively restore named model versions (`FR-006`).
- `POST /api/v1/projects/<id>/cost/` — Recalculate BOQ & PKR cost ranges across `ECONOMY`, `STANDARD`, and `LUXURY` tiers.
- `POST /api/v1/projects/<id>/plans/` — Store a PNG, JPEG, or WebP plan image (10 MB maximum) with a user-entered floor and scale assumption. The original image can be downloaded from the returned source record. This flow does not infer or convert geometry; uploaded geometry remains unreviewed until a real conversion workflow is configured.
- `GET /api/v1/projects/<id>/export/?export_format=pdf|ifc|dxf|obj|gltf` — Download a conceptual plan PDF or generated IFC, DXF, OBJ, or glTF file directly (`FR-085`). These conceptual exports still require compatibility review in the target CAD/BIM application.
- `GET|POST /api/v1/projects/<id>/moodboard/` and `PATCH|DELETE /api/v1/projects/<id>/moodboard/<item-id>/` — Save project images, notes, and links, select references for an AI proposal, or remove saved items.
- `POST /api/v1/projects/<id>/style-theme/` & `POST /api/v1/projects/<id>/layout-alternative/` — 1-click AI interior/exterior style themes and conceptual layout alternatives (`FR-030`).
- `POST /api/v1/projects/<id>/duplicate/` — Deep project duplication (`FR-004`).
- `POST /api/v1/projects/<id>/share-links/` & `GET /api/v1/share/<token>/` — Create, resolve, and revoke Client Presentation Share Links (`FR-080`, `FR-081`).
- `POST /api/v1/projects/<id>/request-review/` — Engage verified PCATP/PEC professionals from the marketplace (`Section 15 & 24`).
- `POST /api/v1/projects/<id>/township/` — Switch township layout alternatives (`ALT_A_BOULEVARD` vs `ALT_B_COURTYARD`), edit parcels, or create new plots/parks/roads (`FR-100..FR-106`).
