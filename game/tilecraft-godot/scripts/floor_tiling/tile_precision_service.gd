extends RefCounted
## Precision controls for the training site's simulated tile joints and seating.

const MIN_JOINT_MM := 2.0
const MAX_JOINT_MM := 8.0
const TARGET_JOINT_MM := 3.0

static func insert_spacers(bay: MeshInstance3D, joint_width_mm: float = TARGET_JOINT_MM) -> Dictionary:
	if not bool(bay.get_meta("tile_placed", false)):
		return {"ok": false, "message": "Place the tile on fresh adhesive before fitting spacers."}
	if joint_width_mm < MIN_JOINT_MM or joint_width_mm > MAX_JOINT_MM:
		return {"ok": false, "message": "Joint width must be between 2 mm and 8 mm."}
	bay.set_meta("spacers_inserted", true)
	bay.set_meta("joint_width_mm", joint_width_mm)
	var deviation := absf(joint_width_mm - TARGET_JOINT_MM)
	bay.set_meta("joint_deviation_mm", deviation)
	return {"ok": true, "joint_width_mm": joint_width_mm, "message": "Spacers fitted. Joint: %.1f mm (training target %.1f mm)." % [joint_width_mm, TARGET_JOINT_MM]}

static func correct_alignment(bay: MeshInstance3D, correction_mm: float = 0.5) -> Dictionary:
	if not bool(bay.get_meta("tile_placed", false)):
		return {"ok": false, "message": "Place a tile before correcting its alignment."}
	var current := maxf(0.0, float(bay.get_meta("alignment_deviation_mm", 0.0)))
	var corrected := maxf(0.0, current - clampf(correction_mm, 0.1, 1.0))
	bay.set_meta("alignment_deviation_mm", corrected)
	return {"ok": true, "deviation_mm": corrected, "message": "Alignment adjusted. Remaining deviation: %.1f mm." % corrected}

static func apply_leveling_clip(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("tile_placed", false)):
		return {"ok": false, "message": "Place a tile before fitting a levelling clip."}
	bay.set_meta("levelling_clip_fitted", true)
	var lippage := maxf(0.0, float(bay.get_meta("lippage_mm", 0.0)))
	lippage = maxf(0.0, lippage - 0.4)
	bay.set_meta("lippage_mm", lippage)
	return {"ok": true, "lippage_mm": lippage, "message": "Levelling clip fitted. Simulated edge lippage: %.1f mm." % lippage}
