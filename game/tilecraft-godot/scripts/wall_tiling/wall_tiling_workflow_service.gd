extends RefCounted
## Deterministic wall-surface workflow and quality gates.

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
	var column := int(wall.get_meta("wall_column", 0))
	var row := int(wall.get_meta("wall_row", 0))
	wall.set_meta("wall_tile_placed", true)
	wall.set_meta("wall_coverage_percent", 90 + ((column * 7 + row * 11) % 11))
	wall.set_meta("wall_alignment_deviation_mm", 0.3 + float((column + row * 2) % 5) * 0.25)
	wall.set_meta("wall_lippage_mm", 0.4 + float((column * 2 + row) % 5) * 0.25)
	wall.set_meta("wall_joint_width_mm", 3.0)
	wall.set_meta("wall_grouted", false)
	wall.set_meta("wall_installed", false)
	return {"ok":true,"message":"Wall tile placed. Inspect alignment, coverage and lippage before grouting."}

static func correct_alignment(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"message":"Place a wall tile before alignment correction."}
	var deviation := float(wall.get_meta("wall_alignment_deviation_mm", 0.0))
	wall.set_meta("wall_alignment_deviation_mm", maxf(0.0, deviation - 0.5))
	return {"ok":true,"message":"Wall alignment corrected. Remaining deviation: %.2f mm." % float(wall.get_meta("wall_alignment_deviation_mm"))}

static func apply_levelling_clip(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"message":"Place a wall tile before fitting a levelling clip."}
	var lippage := float(wall.get_meta("wall_lippage_mm", 0.0))
	wall.set_meta("wall_lippage_mm", maxf(0.0, lippage - 0.4))
	wall.set_meta("wall_clip_fitted", true)
	return {"ok":true,"message":"Wall levelling clip fitted. Remaining lippage: %.2f mm." % float(wall.get_meta("wall_lippage_mm"))}

static func assess_quality(wall: Node) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"passed":false,"score":0.0,"issues":["Place a wall tile first."]}
	var coverage := float(wall.get_meta("wall_coverage_percent", 0.0))
	var alignment := float(wall.get_meta("wall_alignment_deviation_mm", 99.0))
	var lippage := float(wall.get_meta("wall_lippage_mm", 99.0))
	var joint := float(wall.get_meta("wall_joint_width_mm", 0.0))
	var score := 0.0
	var issues: Array[String] = []
	if coverage >= 95.0:
		score += 25.0
	elif coverage >= 90.0:
		score += 18.0
	else:
		issues.append("Adhesive coverage is below the training target.")
	if alignment <= 1.0:
		score += 25.0
	else:
		issues.append("Correct wall tile alignment.")
	if lippage <= 1.0:
		score += 20.0
	else:
		issues.append("Reduce wall tile lippage.")
	if joint >= 2.0 and joint <= 8.0:
		score += 15.0
	else:
		issues.append("Wall joint must be 2–8 mm.")
	if bool(wall.get_meta("wall_substrate_ok", false)) and bool(wall.get_meta("wall_prepared", false)):
		score += 15.0
	else:
		issues.append("Substrate inspection and preparation are incomplete.")
	var passed := score >= 80.0 and issues.is_empty()
	return {"ok":true,"passed":passed,"score":score,"grade":"A" if score >= 95.0 else ("B" if score >= 85.0 else ("C" if score >= 80.0 else "REWORK")),"issues":issues,"message":"Wall quality %.0f/100 · %s." % [score, "PASS" if passed else "REWORK REQUIRED"]}

static func finish_tile(wall: Node, joint_width_mm: float = 3.0) -> Dictionary:
	if not is_instance_valid(wall) or not bool(wall.get_meta("wall_tile_placed", false)):
		return {"ok":false,"message":"Place the wall tile before finishing."}
	if joint_width_mm < 2.0 or joint_width_mm > 8.0:
		return {"ok":false,"message":"Wall grout joint must be between 2 and 8 mm."}
	if bool(wall.get_meta("wall_installed", false)):
		return {"ok":false,"message":"This wall tile is already finished."}
	wall.set_meta("wall_joint_width_mm", joint_width_mm)
	var assessment := assess_quality(wall)
	if not bool(assessment.get("passed", false)):
		return {"ok":false,"assessment":assessment,"message":str(assessment.get("message", "Wall quality check failed.")) + " " + ", ".join(PackedStringArray(assessment.get("issues", [])))}
	wall.set_meta("wall_grouted", true)
	wall.set_meta("wall_installed", true)
	return {"ok":true,"assessment":assessment,"message":"Wall tile passed quality inspection and was finished. " + str(assessment.get("message", ""))}
