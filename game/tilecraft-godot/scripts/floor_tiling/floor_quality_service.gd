extends RefCounted
## Aggregates per-tile inspection results into a floor handover decision.

const QualityInspection = preload("res://scripts/floor_tiling/quality_inspection_service.gd")

static func inspect_floor(bays: Array, expected_tiles: int) -> Dictionary:
	if expected_tiles <= 0:
		return {"ok": false, "passed": false, "message": "Expected tile count must be positive."}
	var installed_count := 0
	var passed_count := 0
	var total_score := 0.0
	var failures: Array[String] = []
	for bay in bays:
		if not bay is MeshInstance3D:
			continue
		if not bool(bay.get_meta("installed", false)):
			continue
		installed_count += 1
		var result: Dictionary = QualityInspection.assess_bay(bay)
		if bool(result.get("passed", false)):
			passed_count += 1
		else:
			var x := int(bay.get_meta("grid_x", -1))
			var z := int(bay.get_meta("grid_z", -1))
			failures.append("Bay (%d, %d): %s" % [x, z, str(result.get("message", "Inspection failed."))])
		total_score += float(result.get("score", 0.0))
	var average := total_score / float(installed_count) if installed_count > 0 else 0.0
	var complete := installed_count == expected_tiles
	var passed := complete and passed_count == expected_tiles
	return {
		"ok": true,
		"passed": passed,
		"complete": complete,
		"installed_count": installed_count,
		"passed_count": passed_count,
		"failed_count": installed_count - passed_count,
		"average_score": snappedf(average, 0.1),
		"failures": failures,
		"message": "Floor inspection %s — %d/%d tiles passed; average %.1f/100." % ["PASSED" if passed else "FAILED", passed_count, expected_tiles, average]
	}
