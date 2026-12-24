# TILECRAFT Architecture

TILECRAFT is a tiling-first construction simulator. The game loop centres on entering a real 3D work area, measuring a surface, preparing it, installing tiles, finishing the work and passing inspection. Construction and business systems support that core loop.

## Architecture rules

- `scenes/` owns reusable Godot scene composition; scripts should not manufacture every screen and world object inside one controller.
- `scripts/core/` owns mode definitions, scene transitions and shared lifecycle rules.
- `scripts/player/` owns movement, camera and animation only.
- `scripts/construction/` owns building/site tasks and structural work.
- `scripts/floor_tiling/` and `scripts/wall_tiling/` own surface-specific installation rules.
- `scripts/measurements/` owns deterministic dimensions and quantity calculations.
- `scripts/materials/` and `scripts/tools/` own catalogues, usage and constraints.
- `scripts/quality_control/` owns inspection rules; UI must not invent pass/fail results.
- `scripts/projects/` owns project objectives, schedules and milestones.
- `scripts/business/` owns contracts, stock, workforce and simulated finances.
- `scripts/npc/` owns character behaviours and navigation.
- `scripts/ui/` owns presentation and input surfaces.
- `scripts/saving/` owns persistence and save-version migration.
- `scripts/ai/` is optional assistance only. The simulation remains playable without network access.

## Current migration status

The existing prototype is preserved while responsibilities are extracted incrementally. The original `site.gd` remains the active scene coordinator for now; it is not yet fully split into the target modules. Tile pattern positioning is now delegated to `scripts/floor_tiling/tile_pattern_service.gd`. Mode validation and initial-page routing are delegated to `scripts/core/tilecraft_mode_config.gd`. Reusable room-area and tile-quantity calculations are provided by `scripts/measurements/tiling_measurement_service.gd`.

Do not delete or rename legacy scripts until all call sites have been migrated and Godot validation has passed.

## Performance and loading rules

1. Load only the selected mode's active scene and required shared resources.
2. Keep UI presentation separate from simulation state.
3. Reuse packed scenes for repeated tiles, fixtures, workers and tools.
4. Avoid per-frame work for off-screen or inactive NPCs.
5. Use bounded pools or chunked loading for large sites.
6. Save on meaningful state changes and at safe checkpoints; avoid rewriting the full world every frame.
7. Keep measurements, quantities and inspection deterministic and independent of AI.
8. Run headless Godot validation after every structural migration and test Android and Web exports separately.

## Release acceptance

- Main menu opens and all three modes route to their intended first page.
- Player is visible, controllable and camera collision is stable.
- Floor tiling workflow enforces preparation → adhesive → placement → seating/coverage.
- Tile patterns and materials display consistently after save/load.
- Measurement calculations reject invalid dimensions and return deterministic quantities.
- Construction/business panels do not overlap the gameplay view.
- Saves survive scene changes and application restart.
- Android and browser exports complete, then receive actual runtime testing.
