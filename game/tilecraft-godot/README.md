# TileCraft Simulator — Pro Tiler Sim

A standalone Godot 4 game project inside ADEVERSE. It is being developed as one shared game codebase with separate Android and browser delivery targets. It does not replace the existing React/Three.js Tiling Workshop.

## Current playable prototype
- 3D training room, first-person character, movement, jump and mouse look.
- 8 × 8 training floor with 64 tile bays.
- Tool selection: broom, spirit level, notched trowel, tile placement and rubber mallet.
- Ordered workflow: sweep → inspect level → spread adhesive → place tile → seat and check coverage.
- Deterministic hidden mortar-coverage results: below 90% fails and requires lifting/reapplying; 90% or higher passes.
- HUD progress for swept bays, adhesive bays and installed tiles.
- Godot headless validation runs automatically on pushes and pull requests touching this project.

## Run locally
1. Install Godot 4.4 or newer.
2. Import this folder as a project.
3. Open `project.godot` and run the main scene.

## Desktop controls
- Right-click or left-click to capture the mouse.
- WASD to move; mouse to look; Space to jump.
- Keys 1–5 select Broom, Level, Trowel, Tile and Mallet.
- Left-click a floor bay to use the selected tool.
- Escape releases the mouse.

## Delivery targets
- **Android:** export a standalone APK/AAB from the same Godot project. Android export templates and signing configuration will be added when the project is ready for device testing.
- **Website:** export a browser build (HTML5/WebAssembly) and integrate its generated files into ADEVERSE. Browser compatibility and performance will be tested separately; the current prototype is not yet published as a playable web build.
- **Shared gameplay:** both targets will use the same game scenes and deterministic gameplay rules. Platform-specific input and performance settings may differ.

## Development roadmap
1. First-person training site and tool workflow (in progress).
2. Surface heatmap, levelling/repair, adhesive mixing and pot-life.
3. Spacers, tile alignment, cutting, grouting and cleaning.
4. Quality inspection, contracts, supply shop and career progression.
5. Residential, commercial, outdoor, institutional and luxury environments.
6. Mobile touch controls, optimisation, Android export and browser export testing.
7. AI clients, supervisor, instructor and worker dialogue.

Measurements, physics, quality scoring and safety checks remain deterministic game systems. AI is limited to dialogue, coaching and scenario assistance; it cannot invent measurements or override safety rules.

## AI system status
The first in-game mentor entry point is now present. It gives contextual, offline coaching based on the current tool and training progress. This is a deterministic local coaching prototype, not yet a live generative AI connection.

Planned AI roles:
- **Master Tiler / Instructor:** explain techniques, material choices and safe workflows.
- **Site Supervisor:** guide job sequencing and raise checklist reminders.
- **Client:** discuss requirements, budgets, deadlines and change requests.
- **Apprentice / Workers:** receive tasks and report progress.
- **Shop Assistant:** explain product differences and stock choices.
- **Design Consultant:** discuss patterns, finishes and visual combinations.

The game engine remains authoritative for dimensions, quantities, physics, tile coverage, inspections and safety rules. Any future language-model integration will be optional, routed through a secure ADEVERSE server/Edge Function, and must not expose provider secrets in Android or browser builds. The game must remain playable if the AI service is unavailable.
