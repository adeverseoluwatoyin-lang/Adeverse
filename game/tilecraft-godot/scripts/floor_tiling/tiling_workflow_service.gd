extends RefCounted
## Deterministic floor-bay workflow rules. Visual presentation and career/business
## rewards remain in the site scene; this service owns valid state transitions.

static func sweep(bay: MeshInstance3D) -> Dictionary:
	if bool(bay.get_meta("swept", false)):
		return {"ok": false, "message": "This bay is already clean."}
	bay.set_meta("swept", true)
	return {"ok": true, "message": "Dust cleared. Substrate is ready for a level inspection."}

static func inspect_level(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("swept", false)):
		return {"ok": false, "message": "Sweep first. Dust can hide substrate defects."}
	var x := int(bay.get_meta("grid_x", 0))
	var z := int(bay.get_meta("grid_z", 0))
	var deviation := (x * 3 + z * 5) % 7
	bay.set_meta("level_checked", true)
	bay.set_meta("level_ok", deviation > 1)
	if deviation <= 1:
		return {"ok": true, "level_ok": false, "message": "LEVEL CHECK: LOW SPOT detected. A real job needs patching or levelling before tiling."}
	return {"ok": true, "level_ok": true, "message": "LEVEL CHECK: within this training bay's tolerance. Adhesive can be applied."}

static func apply_adhesive(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("swept", false)):
		return {"ok": false, "message": "Preparation required: sweep this bay first."}
	if bool(bay.get_meta("installed", false)):
		return {"ok": false, "message": "This tile is already installed."}
	var added := not bool(bay.get_meta("adhesive", false))
	bay.set_meta("adhesive", true)
	bay.set_meta("tile_placed", false)
	return {"ok": true, "added": added, "message": "Adhesive spread. In the full workflow, notch direction and open time will matter."}

static func place_tile(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("adhesive", false)):
		return {"ok": false, "message": "No adhesive. Sweep and trowel this bay before placing a tile."}
	if bool(bay.get_meta("installed", false)):
		return {"ok": false, "message": "Already installed. Inspect it with the mallet."}
	bay.set_meta("tile_placed", true)
	return {"ok": true, "message": "Tile placed. Use the rubber mallet to seat it and test mortar coverage."}

static func seat_tile(bay: MeshInstance3D) -> Dictionary:
	if bool(bay.get_meta("installed", false)):
		return {"ok": false, "message": "This tile is already installed. Use INSPECT or precision tools; do not seat it twice."}
	if not bool(bay.get_meta("tile_placed", false)):
		return {"ok": false, "message": "Place a tile first."}
	if not bool(bay.get_meta("spacers_inserted", false)):
		return {"ok": false, "message": "Fit tile spacers and set the grout joint before seating."}
	var x := int(bay.get_meta("grid_x", 0))
	var z := int(bay.get_meta("grid_z", 0))
	var attempt := int(bay.get_meta("coverage_rework_attempts", 0))
	var coverage := mini(100, 86 + ((x * 7 + z * 11) % 15) + attempt * 5)
	bay.set_meta("coverage", coverage)
	if coverage < 90:
		bay.set_meta("coverage_rework_attempts", attempt + 1)
		bay.set_meta("tile_placed", false)
		return {"ok": true, "installed": false, "coverage": coverage, "message": "HOLLOW SOUND — %d%% coverage. Lift tile, add adhesive and reset it." % coverage}
	bay.set_meta("installed", true)
	return {"ok": true, "installed": true, "coverage": coverage, "message": "SOLID SEAT — %d%% coverage." % coverage}
