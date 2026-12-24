extends RefCounted
## Simulated straight cuts for the training site's standard 720 mm tile.
const TILE_SIZE_MM := 720.0
const MIN_OFFCUT_MM := 50.0

static func cut_tile(bay: MeshInstance3D, finished_width_mm: float) -> Dictionary:
	if not bool(bay.get_meta("tile_placed", false)):
		return {"ok": false, "message": "Place a tile on adhesive before cutting."}
	if bool(bay.get_meta("installed", false)):
		return {"ok": false, "message": "An installed tile cannot be cut in place. Lift and replace it first."}
	if finished_width_mm < MIN_OFFCUT_MM or finished_width_mm > TILE_SIZE_MM:
		return {"ok": false, "message": "Cut width must be between 50 mm and 720 mm."}
	var offcut := TILE_SIZE_MM - finished_width_mm
	bay.set_meta("tile_cut", finished_width_mm < TILE_SIZE_MM)
	bay.set_meta("cut_width_mm", finished_width_mm)
	bay.set_meta("offcut_width_mm", offcut)
	bay.set_meta("cut_waste_m2", (offcut * TILE_SIZE_MM) / 1000000.0)
	bay.set_meta("cut_edge_deviation_mm", 0.4 if offcut > 0.0 else 0.0)
	bay.set_meta("cut_edge_deviation_mm", 0.4 if offcut > 0.0 else 0.0)
	return {"ok": true, "finished_width_mm": finished_width_mm, "offcut_width_mm": offcut, "message": "Tile cut to %.0f mm. Offcut: %.0f mm (%.3f m² simulated waste)." % [finished_width_mm, offcut, float(bay.get_meta("cut_waste_m2", 0.0))]}
