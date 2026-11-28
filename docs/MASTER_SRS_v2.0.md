# AI BUILDSPACE — MASTER SOFTWARE REQUIREMENTS SPECIFICATION & TECHNICAL ARCHITECTURE

**Unified product, engineering, architecture, delivery and governance specification**
**Version 2.0 | 4 November 2026**
**Status:** Consolidated development baseline
*Confidential — Internal Product & Development Document*

## Document Control

| Field | Definition |
| --- | --- |
| Product name | AI BuildSpace (working title) |
| Document type | Master SRS, Product Definition and Technical Architecture |
| Version | 2.0 — consolidated edition |
| Source baseline | AI Real Estate 3D Platform SRS v1.1; AI BuildSpace Project Blueprint; AI BuildSpace Software Documentation |
| Primary audience | Founder/product owner, software architect, frontend/backend/3D/AI engineers, QA, architects and engineering reviewers |
| Initial market | Pakistan pilot; architecture should permit international expansion |
| Primary release | Residential building-design MVP |
| Future expansion | Multi-building projects, township and housing-society planning |
| Technology decisions | Django backend; Next.js frontend; shadcn/ui components; PostgreSQL database; Three.js 3D engine |
| Document status | Unified baseline. Decisions explicitly marked TBD require product/technical approval. |

---

## 1. Product Summary and Vision

AI BuildSpace is an AI-assisted architecture, real-estate design and interactive 3D platform. It enables property owners, architects, interior designers, builders and developers to describe a project, provide plot information or architectural drawings, generate a structured conceptual building model, explore it in 3D, and refine it through direct editing or controlled AI-assisted actions.

The platform has two connected product levels:
- **Building Designer** — create and edit an individual house, apartment building, office, shop, hotel, restaurant or other supported building.
- **Township & Society Planner** — plan a larger site containing blocks, plots, roads, parks, facilities, land-use zones and conceptual utility corridors. This is a later product phase.

The core product principle is an **editable, data-rich model** rather than a static image or a single uneditable mesh. Buildings, floors, rooms, walls, openings, furniture, materials and other elements must retain stable identities, properties and relationships.

## 2. Product Goals and Differentiators

- Convert supported plot information and 2D architectural plans into structured, navigable 3D building models.
- Support exterior visualization, floor-by-floor interior design and immersive first-person walkthroughs.
- Allow users to select, move, rotate, replace, duplicate, remove and configure supported scene objects.
- Provide searchable furniture, materials, lighting, decoration, doors/windows and architectural asset libraries.
- Use AI to interpret requests, propose edits and invoke approved platform operations while users retain control.
- Keep supported 2D plans, structured model data, and the Three.js scene synchronized.
- Support project versions, comparison, comments, client presentation and controlled sharing.
- Expand over time into township planning, preliminary quantity/cost estimation, professional review and BIM interoperability.

## 3. Users, Roles and Authorization

| Role | Typical permissions |
| --- | --- |
| Visitor | View public product information and demonstrations. |
| Customer / Property Owner | Create own projects, enter requirements, inspect models, edit permitted options, comment and share. |
| Architect / Designer | Create and revise layouts, rooms, building elements, finishes and design documentation. |
| Interior Designer | Manage room layouts, furniture, materials, lighting and decoration within assigned scope. |
| Structural Engineer | Review structural aspects and record professional findings; no automatic certification. |
| MEP Engineer | Review mechanical, electrical and plumbing coordination. |
| Surveyor | Upload and verify site boundaries, levels and survey inputs. |
| Developer / Society Planner | Manage site projects, plots, roads, facilities, alternatives and planning layers when enabled. |
| Project Manager | Invite members, assign tasks, coordinate review and manage project stages. |
| Organization Administrator | Manage organization membership, roles, settings and billing where implemented. |
| Platform Administrator | Manage platform-wide configuration, global assets, operational access and audit processes. |

## 8. Confirmed Technology Stack

| Layer | Selected technology | Responsibility |
| --- | --- | --- |
| Frontend application | Next.js (React) | Dashboard, project wizard, design workspace, review, sharing and client presentation UI. |
| UI component system | shadcn/ui | Accessible, composable interface components, forms, dialogs, menus, panels and navigation. |
| 3D rendering | Three.js | WebGL scene rendering, cameras, lighting, materials, raycasting, selection, transforms, walkthrough and asset visualization. |
| Backend | Django | Business logic, authentication, authorization, project APIs, workflows, validation orchestration, asset metadata, versioning and administration. |
| API layer | Django REST Framework | Versioned REST endpoints, serializers, permissions and API schema. |
| Primary database | PostgreSQL | Relational source of truth for users, organizations, projects, structured model metadata, permissions, versions, AI actions and audit records. |
| Geometry processing | Python geometry service | Deterministic dimensions, room areas, constraints, parametric relationships and geometry validation. |
| AI integration | LLM behind Django-controlled orchestration | Intent extraction, action planning, design explanations and tool selection under strict validation. |

## 22. First Demonstration Specification

**Demonstration: Two-Story Residential House — Interactive Design Experience**
- Sample input: two floors, four bedrooms, family lounge, kitchen, bathrooms, parking and a small outdoor area.
- Demonstrate plot dimensions and room requirements entry.
- Generate a conceptual floor plan and show assumptions/warnings.
- Convert the selected plan into an editable 3D model.
- Show exterior orbit view, interior walkthrough and floor switching.
- Select a room and an object; apply a finish change and one supported layout edit.
- Show updated 2D/3D views and recalculated room areas.
- Save a version and compare it with the previous state.
- Use clearly labeled sample data; do not imply construction readiness.
