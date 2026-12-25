extends RefCounted
## Training-site tile quality assessment. Measurements are simulated sample readings,
## not substitutes for real site inspection, standards or manufacturer tolerances.

const PASS_SCORE := 80.0
const MAX_COVERAGE := 100.0

static func assess_bay(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("installed", false)):
		return {"ok": false, "passed": false, "message": "Install and seat the tile before final inspection."}
	var coverage := clampf(float(bay.get_meta("coverage", 0)), 0.0, MAX_COVERAGE)
	var alignment_error := maxf(0.0, float(bay.get_meta("alignment_deviation_mm", 0.0)))
	var joint_error := maxf(0.0, float(bay.get_meta("joint_deviation_mm", 0.0)))
	var lippage := maxf(0.0, float(bay.get_meta("lippage_mm", 0.0)))
	var level_ok := bool(bay.get_meta("level_checked", false))
	var cut_edge_error := maxf(0.0, float(bay.get_meta("cut_edge_deviation_mm", 0.0)))
	var coverage_score := coverage * 0.20
	var alignment_score := clampf(1.0 - alignment_error / 3.0, 0.0, 1.0) * 15.0
	var joint_score := clampf(1.0 - joint_error / 3.0, 0.0, 1.0) * 15.0
	var lippage_score := clampf(1.0 - lippage / 2.0, 0.0, 1.0) * 10.0
	var substrate_score := 20.0 if level_ok else 0.0
	var cut_score := clampf(1.0 - cut_edge_error / 3.0, 0.0, 1.0) * 10.0
	var grout_score := 10.0 if bool(bay.get_meta("grout_applied", false)) else 0.0
	var total := snappedf(coverage_score + alignment_score + joint_score + lippage_score + substrate_score + cut_score + grout_score, 0.1)
	var issues: Array[String] = []
	if coverage < 90.0:
		issues.append("Mortar coverage below 90%.")
	if alignment_error > 1.5:
		issues.append("Tile alignment needs correction.")
	if joint_error > 1.5:
		issues.append("Grout joint width is inconsistent.")
	if lippage > 1.0:
		issues.append("Tile edges have excessive lippage.")
	if not level_ok:
		issues.append("Substrate level inspection is missing.")
	if bool(bay.get_meta("tile_cut", false)) and cut_edge_error > 1.0:
		issues.append("Cut edge is rough or outside the training tolerance; recut and finish the edge.")
	if not bool(bay.get_meta("grout_applied", false)):
		issues.append("Grout has not been applied to the joints.")
	if not bool(bay.get_meta("grout_cleaned", false)):
		issues.append("Tile faces still need final grout-haze cleaning.")
	var spacer_width := float(bay.get_meta("joint_width_mm", 0.0))
	var grout_width := float(bay.get_meta("grout_joint_width_mm", 0.0))
	if spacer_width <= 0.0 or grout_width <= 0.0 or absf(spacer_width - grout_width) > 0.1:
		issues.append("Grout width does not match the spacer-set joint width.")
	var passed := total >= PASS_SCORE and issues.is_empty()
	var grade := "A" if total >= 95.0 else ("B" if total >= 85.0 else ("C" if passed else "REWORK"))
	return {
		"ok": true,
		"passed": passed,
		"score": total,
		"grade": grade,
		"coverage_score": snappedf(coverage_score, 0.1),
		"alignment_score": snappedf(alignment_score, 0.1),
		"joint_score": snappedf(joint_score, 0.1),
		"lippage_score": snappedf(lippage_score, 0.1),
		"substrate_score": substrate_score,
		"cut_edge_score": snappedf(cut_score, 0.1),
		"grout_score": grout_score,
		"issues": issues,
		"message": "Quality %s — %.1f/100." % [grade, total]
	}
