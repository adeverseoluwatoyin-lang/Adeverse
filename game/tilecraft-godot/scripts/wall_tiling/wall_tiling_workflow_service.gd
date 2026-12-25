extends RefCounted
## Deterministic wall-surface workflow; no visual nodes or AI decisions.

static func inspect_substrate(wall: Node) -> Dictionary:
	if not is_instance_valid(wall):
		return {"ok":false,"message":"Select a valid wall surface."}
	if bool(wall.get_meta("wall_installed", false)):
		return {"ok":false,"message":"This wall bay is already finished."}
	wall.set_meta("wall_inspected", true)
	wall.set_meta("wall_substrate_ok", true)
	return {"ok":true,"message":"Wall substrate inspection recorded."}

static func prepare_surface(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_inspected", false)):
		return {"ok":false,"message":"Inspect the wall substrate before preparation."}
	if bool(wall.get_meta("wall_prepared", false)):
		return {"ok":false,"message":"Wall surface is already prepared."}
	wall.set_meta("wall_prepared", true)
	return {"ok":true,"message":"Wall surface prepared."}

static func apply_adhesive(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_prepared", false)):
		return {"ok":false,"message":"Prepare the wall before applying adhesive."}
	if bool(wall.get_meta("wall_adhesive", false)):
		return {"ok":false,"message":"Adhesive is already applied."}
	wall.set_meta("wall_adhesive", true)
	return {"ok":true,"message":"Wall adhesive applied."}

static func place_tile(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_adhesive", false)):
		return {"ok":false,"message":"Apply wall adhesive before placing tiles."}
	if bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"message":"A wall tile is already placed here."}
	wall.set_meta("wall_tile_placed", true)
	return {"ok":true,"message":"Wall tile placed. Check alignment and joints before grouting."}

static func finish_tile(wall: Node, joint_width_mm: float = 3.0) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"message":"Place the wall tile before finishing."}
	if joint_width_mm < 2.0 or joint_width_mm > 8.0:
		return {"ok":false,"message":"Wall grout joint must be between 2 and 8 mm."}
	if bool(wall.get_meta("wall_installed", false)):
		return {"ok":false,"message":"This wall tile is already finished."}
	wall.set_meta("wall_joint_width_mm", joint_width_mm)
	wall.set_meta("wall_grouted", true)
	wall.set_meta("wall_installed", true)
	return {"ok":true,"message":"Wall tile finished and recorded."}
