extends RefCounted
class_name TileCraftConstructionSimulation
## Deterministic construction workflow. AI may advise, but never changes these results.

const ENVIRONMENTS := ["Training Workshop", "Bathroom", "Kitchen", "Office", "Commercial Hall", "Outdoor Patio", "School", "Hospital", "Luxury Residence"]
const MATERIALS := ["Ceramic", "Porcelain", "Marble", "Granite", "Mosaic", "Terrazzo", "Natural Stone"]
const PATTERNS := ["Straight", "Brick Bond", "Herringbone", "Diagonal", "Basketweave", "Hexagonal"]

var environment := "Training Workshop"
var material := "Ceramic"
var pattern := "Straight"
var surface_clean := false
var surface_level := false
var surface_primed := false
var waterproofed := false
var moisture_percent := 0.0
var adhesive_mixed := false
var adhesive_ratio := 0.0
var adhesive_pot_life_minutes := 0.0
var adhesive_elapsed_minutes := 0.0
var tiles_placed := 0
var tiles_cut := 0
var cuts_accepted := 0
var spacers_used := 0
var clips_used := 0
var grouted := false
var haze_cleaned := false
var inspection: Dictionary = {}
var career_xp := 0
var career_level := "Beginner"
var reputation := 0
var active_contracts: Array[Dictionary] = []
var completed_contracts: Array[Dictionary] = []

func select_environment(value: String) -> Dictionary:
	if not ENVIRONMENTS.has(value):
		return {"ok": false, "reason": "Unknown environment."}
	environment = value
	_reset_workflow()
	return {"ok": true, "environment": environment}

func select_finish(tile_material: String, tile_pattern: String) -> Dictionary:
	if not MATERIALS.has(tile_material) or not PATTERNS.has(tile_pattern):
		return {"ok": false, "reason": "Choose a supported tile material and laying pattern."}
	material = tile_material
	pattern = tile_pattern
	return {"ok": true, "material": material, "pattern": pattern}

func prepare_surface(clean: bool, level_deviation_mm: float, primer_applied: bool) -> Dictionary:
	if not clean:
		return {"ok": false, "reason": "Remove dust, oil and loose material first."}
	if absf(level_deviation_mm) > 3.0:
		return {"ok": false, "reason": "Surface is out of tolerance. Screed or repair before tiling."}
	if not primer_applied:
		return {"ok": false, "reason": "Apply the compatible primer and allow it to cure."}
	surface_clean = true
	surface_level = true
	surface_primed = true
	return {"ok": true, "message": "Surface preparation passed."}

func apply_waterproofing(coats: int, coverage_percent: float, corners_sealed: bool, drain_sealed: bool) -> Dictionary:
	if environment not in ["Bathroom", "Kitchen", "Hospital"]:
		waterproofed = true
		return {"ok": true, "message": "Waterproofing not mandatory for this dry-area scenario."}
	if coats < 2 or coverage_percent < 100.0 or not corners_sealed or not drain_sealed:
		return {"ok": false, "reason": "Waterproofing requires two complete coats, full coverage, sealed corners and sealed penetrations/drains."}
	waterproofed = true
	return {"ok": true, "message": "Waterproofing inspection passed."}

func record_moisture_test(moisture: float) -> Dictionary:
	if moisture < 0.0 or moisture > 100.0:
		return {"ok": false, "reason": "Moisture reading must be between 0 and 100%."}
	moisture_percent = moisture
	if moisture > 5.0:
		return {"ok": false, "reason": "Substrate moisture is too high; dry and retest against product/site specification."}
	return {"ok": true, "moisture_percent": moisture_percent}

func mix_adhesive(water_to_powder_ratio: float, pot_life_minutes: float) -> Dictionary:
	if not surface_clean or not surface_level or not surface_primed:
		return {"ok": false, "reason": "Prepare, level and prime the substrate first."}
	if environment in ["Bathroom", "Kitchen", "Hospital"] and not waterproofed:
		return {"ok": false, "reason": "Complete waterproofing inspection before adhesive work."}
	if moisture_percent > 5.0:
		return {"ok": false, "reason": "Moisture test has not passed."}
	if water_to_powder_ratio < 0.20 or water_to_powder_ratio > 0.40:
		return {"ok": false, "reason": "Mix ratio is outside the training range; follow the product data sheet."}
	if pot_life_minutes < 20.0 or pot_life_minutes > 240.0:
		return {"ok": false, "reason": "Enter a realistic pot life from the product data sheet."}
	adhesive_ratio = water_to_powder_ratio
	adhesive_pot_life_minutes = pot_life_minutes
	adhesive_elapsed_minutes = 0.0
	adhesive_mixed = true
	return {"ok": true, "message": "Adhesive mixed. Track pot life and discard expired material."}

func advance_work_time(minutes: float) -> void:
	adhesive_elapsed_minutes = minf(adhesive_elapsed_minutes + maxf(minutes, 0.0), adhesive_pot_life_minutes + 1.0)

func place_tile(coverage_percent: float, spacer_installed: bool, clip_installed: bool, lippage_mm: float) -> Dictionary:
	if not adhesive_mixed or adhesive_elapsed_minutes >= adhesive_pot_life_minutes:
		return {"ok": false, "reason": "Mix fresh adhesive before placing tiles."}
	if coverage_percent < 90.0:
		return {"ok": false, "reason": "Adhesive coverage below 90%; lift, correct coverage and reset the tile."}
	if not spacer_installed or not clip_installed:
		return {"ok": false, "reason": "Install spacers and suitable levelling clips before accepting the tile."}
	if lippage_mm > 1.0:
		return {"ok": false, "reason": "Excessive lippage. Adjust the tile while adhesive is workable."}
	tiles_placed += 1
	spacers_used += 1
	clips_used += 1
	return {"ok": true, "tiles_placed": tiles_placed}

func record_tile_cut(cut_type: String, edge_quality: float, dimensions_accurate: bool) -> Dictionary:
	if not ["Straight", "L-cut", "U-cut", "Circle", "Notch"].has(cut_type):
		return {"ok": false, "reason": "Unsupported cut type."}
	tiles_cut += 1
	if edge_quality >= 80.0 and dimensions_accurate:
		cuts_accepted += 1
		return {"ok": true, "accepted": true}
	return {"ok": false, "accepted": false, "reason": "Cut needs safer setup, accurate marking or edge finishing."}

func finish_grout(joint_filled_percent: float, haze_removed: bool, movement_joints_open: bool) -> Dictionary:
	if tiles_placed <= 0:
		return {"ok": false, "reason": "Install tiles before grouting."}
	if joint_filled_percent < 95.0 or not movement_joints_open:
		return {"ok": false, "reason": "Fill joints consistently and keep movement/perimeter joints clear."}
	grouted = true
	haze_cleaned = haze_removed
	return {"ok": haze_cleaned, "reason": "" if haze_cleaned else "Grout haze remains; clean using the product-approved method."}

func inspect_project(drainage_ok: bool, waterproofing_ok: bool, expansion_joints_ok: bool, cleanliness_percent: float) -> Dictionary:
	var score := 0.0
	var checks := {
		"surface_preparation": surface_clean and surface_level and surface_primed,
		"waterproofing": waterproofed and waterproofing_ok,
		"moisture": moisture_percent <= 5.0,
		"tile_installation": tiles_placed > 0,
		"cut_quality": tiles_cut == 0 or cuts_accepted == tiles_cut,
		"grouting": grouted and haze_cleaned,
		"drainage": drainage_ok,
		"expansion_joints": expansion_joints_ok,
		"cleanliness": cleanliness_percent >= 90.0
	}
	for key in checks:
		if checks[key]:
			score += 100.0 / float(checks.size())
	var passed: bool = score >= 90.0 and bool(checks["surface_preparation"]) and bool(checks["tile_installation"]) and bool(checks["grouting"])
	inspection = {"score": snappedf(score, 0.1), "passed": passed, "checks": checks}
	if passed:
		career_xp += 100
		reputation += 5
		_update_career()
	return inspection

func accept_contract(client: String, project_type: String, area_m2: float, deadline_days: int, budget: float) -> Dictionary:
	if client.strip_edges().is_empty() or area_m2 <= 0.0 or deadline_days <= 0 or budget <= 0.0:
		return {"ok": false, "reason": "Contract needs a client, positive area, deadline and budget."}
	var contract := {"id": "TC-%04d" % (active_contracts.size() + completed_contracts.size() + 1), "client": client, "type": project_type, "area_m2": area_m2, "deadline_days": deadline_days, "budget": budget, "status": "Active"}
	active_contracts.append(contract)
	return {"ok": true, "contract": contract}

func complete_contract(contract_id: String, passed_inspection: bool, on_time: bool) -> Dictionary:
	for i in active_contracts.size():
		if active_contracts[i]["id"] == contract_id:
			if not passed_inspection:
				return {"ok": false, "reason": "A contract cannot be completed before passing inspection."}
			var contract: Dictionary = active_contracts[i]
			contract["status"] = "Completed"
			contract["on_time"] = on_time
			completed_contracts.append(contract)
			active_contracts.remove_at(i)
			career_xp += 250 if on_time else 150
			reputation += 10 if on_time else 4
			_update_career()
			return {"ok": true, "contract": contract}
	return {"ok": false, "reason": "Active contract not found."}

func _update_career() -> void:
	if career_xp >= 5000: career_level = "Business Owner"
	elif career_xp >= 3500: career_level = "Specialist"
	elif career_xp >= 2500: career_level = "Contractor"
	elif career_xp >= 1700: career_level = "Senior Tiler"
	elif career_xp >= 1000: career_level = "Professional"
	elif career_xp >= 500: career_level = "Junior Tiler"
	elif career_xp >= 200: career_level = "Apprentice"

func _reset_workflow() -> void:
	surface_clean = false
	surface_level = false
	surface_primed = false
	waterproofed = false
	moisture_percent = 0.0
	adhesive_mixed = false
	adhesive_elapsed_minutes = 0.0
	tiles_placed = 0
	tiles_cut = 0
	cuts_accepted = 0
	spacers_used = 0
	clips_used = 0
	grouted = false
	haze_cleaned = false
	inspection = {}
