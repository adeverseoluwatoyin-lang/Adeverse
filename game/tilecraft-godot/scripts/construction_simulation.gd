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
var powder_kg := 0.0
var water_litres := 0.0
var mixing_seconds := 0.0
var adhesive_slaked := false
var adhesive_remixed := false
var selected_notch := ""
var back_buttered := false
var cut_tool := ""
var cut_safety_checked := false
var project_day := 1
var project_deadline := 0
var project_milestones: Array[String] = []
var material_waste_percent := 0.0


func get_environment_brief() -> Dictionary:
	var briefs := {
		"Training Workshop": {"focus": "Foundations, tool handling and repeatable workmanship.", "checks": ["Clean and sound substrate", "Straight reference lines", "Consistent joints and lippage", "Coverage and final inspection"], "risk": "Keep walkways clear and store tools safely."},
		"Bathroom": {"focus": "Wet-area tiling with drainage and waterproofing.", "checks": ["Two compatible waterproofing coats", "Corners, penetrations and drain sealed", "Falls toward drain verified", "Slip resistance and movement joints"], "risk": "Never tile over uncured waterproofing or an unverified wet-area substrate."},
		"Kitchen": {"focus": "Kitchen floor and splash-zone finishes.", "checks": ["Grease-free substrate", "Water-resistant detailing at sink", "Cabinet and appliance transitions", "Movement joints at perimeters"], "risk": "Protect finished cabinets and isolate work around water and electricity."},
		"Office": {"focus": "Occupied workplace floor installation.", "checks": ["Furniture and services protected", "Flatness across long sightlines", "Doorway and threshold transitions", "Safe staged access"], "risk": "Control dust, noise and access for building occupants."},
		"Commercial Hall": {"focus": "Large-format public flooring and traffic durability.", "checks": ["Set-out from primary sightlines", "Batch and shade consistency", "Movement joints and transitions", "High-traffic slip and wear suitability"], "risk": "Plan barriers, curing time and safe pedestrian diversions."},
		"Outdoor Patio": {"focus": "Exterior paving, drainage and weather exposure.", "checks": ["Stable exterior-rated base", "Positive drainage away from buildings", "Frost and weather suitability where relevant", "Exterior movement joints"], "risk": "Do not trap water beneath paving or create falls toward the building."},
		"School": {"focus": "Durable, maintainable institutional flooring.", "checks": ["Safe slip resistance", "Robust transitions and edges", "Low-maintenance grout selection", "Phased work and access control"], "risk": "Keep students and staff outside the active work zone."},
		"Hospital": {"focus": "Hygienic, cleanable healthcare finishes.", "checks": ["Approved hygienic finish system", "Sealed and cleanable junction details", "Low-porosity grout and tile suitability", "Infection-control work-zone plan"], "risk": "Follow facility infection-control and approved material requirements."},
		"Luxury Residence": {"focus": "Premium finish, alignment and material presentation.", "checks": ["Dry layout and vein/shade planning", "Symmetrical cuts at visible edges", "Consistent joint width and lippage", "Surface protection after installation"], "risk": "Confirm natural-stone compatibility and sealing requirements before installation."}
	}
	return briefs.get(environment, briefs["Training Workshop"])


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

func execute_tile_cut(cut_type: String, tile_width_mm: float, tile_height_mm: float, cut_width_mm: float, cut_height_mm: float, blade_speed_rpm: float, edge_finished: bool) -> Dictionary:
	if not cut_safety_checked or cut_tool.is_empty():
		return {"ok": false, "reason": "Complete the cutting-station safety checklist first."}
	if not ["Straight", "L-cut", "U-cut", "Circle", "Notch"].has(cut_type):
		return {"ok": false, "reason": "Select a supported cut geometry."}
	if tile_width_mm <= 0.0 or tile_height_mm <= 0.0 or cut_width_mm <= 0.0 or cut_height_mm <= 0.0 or cut_width_mm > tile_width_mm or cut_height_mm > tile_height_mm:
		return {"ok": false, "reason": "Cut dimensions must fit within the measured tile."}
	if cut_tool == "Manual snap cutter" and cut_type != "Straight":
		return {"ok": false, "reason": "A snap cutter is for suitable straight cuts; use an appropriate saw for shaped cuts."}
	if cut_tool == "Wet tile saw" and (blade_speed_rpm < 2500.0 or blade_speed_rpm > 6000.0):
		return {"ok": false, "reason": "Check wet-saw blade speed against the machine and blade rating."}
	if cut_tool == "Angle grinder" and (blade_speed_rpm < 7000.0 or blade_speed_rpm > 13000.0):
		return {"ok": false, "reason": "Check grinder speed against the blade rating and tool manual."}
	if not edge_finished:
		return {"ok": false, "reason": "Finish and inspect the cut edge before installation."}
	tiles_cut += 1
	cuts_accepted += 1
	return {"ok": true, "accepted": true, "tool": cut_tool, "cut_type": cut_type, "cut_size_mm": Vector2(cut_width_mm, cut_height_mm)}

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



## Interactive training checks for adhesive preparation, trowel technique and cutting.
## Values are training thresholds only; always follow the actual product data sheet.
func measure_adhesive_components(powder: float, water: float) -> Dictionary:
	if powder <= 0.0 or water <= 0.0:
		return {"ok": false, "reason": "Measure positive powder and clean water quantities."}
	var ratio := water / powder
	if ratio < 0.20 or ratio > 0.40:
		return {"ok": false, "reason": "Measured water-to-powder ratio is outside the training range."}
	powder_kg = powder
	water_litres = water
	adhesive_ratio = ratio
	adhesive_mixed = false
	adhesive_slaked = false
	adhesive_remixed = false
	return {"ok": true, "ratio": snappedf(ratio, 0.01), "powder_kg": powder_kg, "water_litres": water_litres}

func mix_with_paddle(duration_seconds: float, correct_speed: bool) -> Dictionary:
	if powder_kg <= 0.0 or water_litres <= 0.0:
		return {"ok": false, "reason": "Measure powder and water first."}
	if duration_seconds < 120.0 or duration_seconds > 600.0 or not correct_speed:
		return {"ok": false, "reason": "Use the product-specified mixing speed and duration (training range: 2–10 minutes)."}
	mixing_seconds = duration_seconds
	adhesive_mixed = true
	return {"ok": true, "message": "Initial mix complete. Allow the product-specified slake time."}

func slake_and_remix(slake_minutes: float, remix_seconds: float) -> Dictionary:
	if not adhesive_mixed:
		return {"ok": false, "reason": "Mix the adhesive before slaking."}
	if slake_minutes < 5.0 or slake_minutes > 20.0 or remix_seconds < 30.0 or remix_seconds > 120.0:
		return {"ok": false, "reason": "Follow the adhesive data sheet for slake and remix times."}
	adhesive_slaked = true
	adhesive_remixed = true
	return {"ok": true, "message": "Slake and remix sequence completed."}

func select_trowel_notch(notch: String, tile_back_buttered: bool) -> Dictionary:
	if not ["6 mm square", "8 mm square", "10 mm square", "12 mm square", "U-notch", "V-notch"].has(notch):
		return {"ok": false, "reason": "Select a supported trowel notch."}
	selected_notch = notch
	back_buttered = tile_back_buttered
	return {"ok": true, "notch": selected_notch, "back_buttered": back_buttered}

func validate_trowel_installation(tile_area_m2: float, coverage_percent: float, ridges_collapsed: bool) -> Dictionary:
	if selected_notch.is_empty():
		return {"ok": false, "reason": "Select a suitable trowel notch first."}
	if tile_area_m2 >= 0.09 and not back_buttered:
		return {"ok": false, "reason": "Training check: back-butter this large-format tile where required by its specification."}
	if coverage_percent < 90.0 or not ridges_collapsed:
		return {"ok": false, "reason": "Lift and reset the tile; achieve the required coverage and collapse trowel ridges."}
	return {"ok": true, "message": "Trowel and coverage check passed."}

func prepare_cutting_station(tool: String, eye_protection: bool, hearing_protection: bool, dust_or_water_control: bool, stable_support: bool) -> Dictionary:
	if not ["Manual snap cutter", "Wet tile saw", "Angle grinder"].has(tool):
		return {"ok": false, "reason": "Choose a supported tile-cutting tool."}
	if not eye_protection or not stable_support:
		return {"ok": false, "reason": "Eye protection and stable tile support are mandatory."}
	if tool == "Angle grinder" and (not hearing_protection or not dust_or_water_control):
		return {"ok": false, "reason": "Use hearing protection and suitable dust extraction/wet control for grinder work."}
	if tool == "Wet tile saw" and not dust_or_water_control:
		return {"ok": false, "reason": "Wet saw water management and electrical safety checks are required."}
	cut_tool = tool
	cut_safety_checked = true
	return {"ok": true, "message": "Cutting station safety checklist passed."}

func calculate_pattern_position(index: int, tile_width_mm: float, tile_height_mm: float, joint_mm: float) -> Vector2:
	if index < 0 or tile_width_mm <= 0.0 or tile_height_mm <= 0.0 or joint_mm < 0.0:
		return Vector2.ZERO
	var col := index % 8
	var row := int(index / 8)
	var x := float(col) * (tile_width_mm + joint_mm)
	var y := float(row) * (tile_height_mm + joint_mm)
	match pattern:
		"Brick Bond":
			x += (tile_width_mm + joint_mm) * 0.5 if row % 2 == 1 else 0.0
		"Diagonal":
			var rotated := Vector2(x, y).rotated(PI / 4.0)
			x = rotated.x
			y = rotated.y
		"Herringbone":
			if (col + row) % 2 == 1:
				x += tile_width_mm * 0.5
				y -= tile_height_mm * 0.5
		"Basketweave":
			x += tile_width_mm * 0.5 if (row / 2) % 2 == 1 else 0.0
		"Hexagonal":
			x += (tile_width_mm + joint_mm) * 0.5 if row % 2 == 1 else 0.0
	return Vector2(x, y)

func start_contract_schedule(deadline_days: int) -> Dictionary:
	if deadline_days <= 0:
		return {"ok": false, "reason": "Deadline must be at least one day."}
	project_day = 1
	project_deadline = deadline_days
	project_milestones.clear()
	return {"ok": true, "day": project_day, "deadline": project_deadline}

func record_project_milestone(milestone: String) -> Dictionary:
	if project_deadline <= 0:
		return {"ok": false, "reason": "Start a project schedule first."}
	if milestone.strip_edges().is_empty():
		return {"ok": false, "reason": "Milestone name cannot be empty."}
	if not project_milestones.has(milestone):
		project_milestones.append(milestone)
	return {"ok": true, "milestones": project_milestones.duplicate(), "days_remaining": maxi(project_deadline - project_day + 1, 0)}

func advance_project_day(days: int = 1) -> Dictionary:
	if project_deadline <= 0 or days <= 0:
		return {"ok": false, "reason": "Start a schedule and advance by at least one day."}
	project_day += days
	return {"ok": true, "day": project_day, "deadline": project_deadline, "overdue": project_day > project_deadline}

func estimate_material_quantities(area_m2: float, tile_width_mm: float, tile_height_mm: float, waste_percent: float, adhesive_coverage_m2_per_bag: float, grout_kg_per_m2: float) -> Dictionary:
	if area_m2 <= 0.0 or tile_width_mm <= 0.0 or tile_height_mm <= 0.0 or adhesive_coverage_m2_per_bag <= 0.0 or grout_kg_per_m2 <= 0.0 or waste_percent < 0.0 or waste_percent > 50.0:
		return {"ok": false, "reason": "Enter valid area, tile dimensions, waste, adhesive coverage and grout consumption."}
	var tile_area := (tile_width_mm / 1000.0) * (tile_height_mm / 1000.0)
	var tile_count := int(ceil(area_m2 / tile_area * (1.0 + waste_percent / 100.0)))
	var adhesive_bags := int(ceil(area_m2 / adhesive_coverage_m2_per_bag))
	var grout_kg := area_m2 * grout_kg_per_m2
	return {"ok": true, "tile_count": tile_count, "adhesive_bags": adhesive_bags, "grout_kg": snappedf(grout_kg, 0.1), "area_m2": area_m2, "waste_percent": waste_percent}

func save_state(path: String = "user://tilecraft_construction.cfg") -> bool:
	var config := ConfigFile.new()
	config.set_value("career", "xp", career_xp)
	config.set_value("career", "level", career_level)
	config.set_value("career", "reputation", reputation)
	config.set_value("projects", "active_contracts", active_contracts)
	config.set_value("projects", "completed_contracts", completed_contracts)
	config.set_value("projects", "day", project_day)
	config.set_value("projects", "deadline", project_deadline)
	config.set_value("projects", "milestones", project_milestones)
	config.set_value("site", "environment", environment)
	config.set_value("site", "material", material)
	config.set_value("site", "pattern", pattern)
	config.set_value("workflow", "surface_clean", surface_clean)
	config.set_value("workflow", "surface_level", surface_level)
	config.set_value("workflow", "surface_primed", surface_primed)
	config.set_value("workflow", "waterproofed", waterproofed)
	config.set_value("workflow", "moisture_percent", moisture_percent)
	config.set_value("workflow", "adhesive_mixed", adhesive_mixed)
	config.set_value("workflow", "adhesive_ratio", adhesive_ratio)
	config.set_value("workflow", "adhesive_pot_life", adhesive_pot_life_minutes)
	config.set_value("workflow", "adhesive_elapsed", adhesive_elapsed_minutes)
	config.set_value("workflow", "tiles_placed", tiles_placed)
	config.set_value("workflow", "tiles_cut", tiles_cut)
	config.set_value("workflow", "cuts_accepted", cuts_accepted)
	config.set_value("workflow", "spacers_used", spacers_used)
	config.set_value("workflow", "clips_used", clips_used)
	config.set_value("workflow", "grouted", grouted)
	config.set_value("workflow", "haze_cleaned", haze_cleaned)
	config.set_value("workflow", "inspection", inspection)
	return config.save(path) == OK

func load_state(path: String = "user://tilecraft_construction.cfg") -> bool:
	var config := ConfigFile.new()
	if config.load(path) != OK:
		return false
	career_xp = int(config.get_value("career", "xp", 0))
	career_level = str(config.get_value("career", "level", "Beginner"))
	reputation = int(config.get_value("career", "reputation", 0))
	active_contracts = config.get_value("projects", "active_contracts", [])
	completed_contracts = config.get_value("projects", "completed_contracts", [])
	project_day = int(config.get_value("projects", "day", 1))
	project_deadline = int(config.get_value("projects", "deadline", 0))
	project_milestones = config.get_value("projects", "milestones", [])
	environment = str(config.get_value("site", "environment", "Training Workshop"))
	material = str(config.get_value("site", "material", "Ceramic"))
	pattern = str(config.get_value("site", "pattern", "Straight"))
	surface_clean = bool(config.get_value("workflow", "surface_clean", false))
	surface_level = bool(config.get_value("workflow", "surface_level", false))
	surface_primed = bool(config.get_value("workflow", "surface_primed", false))
	waterproofed = bool(config.get_value("workflow", "waterproofed", false))
	moisture_percent = float(config.get_value("workflow", "moisture_percent", 0.0))
	adhesive_mixed = bool(config.get_value("workflow", "adhesive_mixed", false))
	adhesive_ratio = float(config.get_value("workflow", "adhesive_ratio", 0.0))
	adhesive_pot_life_minutes = float(config.get_value("workflow", "adhesive_pot_life", 0.0))
	adhesive_elapsed_minutes = float(config.get_value("workflow", "adhesive_elapsed", 0.0))
	tiles_placed = int(config.get_value("workflow", "tiles_placed", 0))
	tiles_cut = int(config.get_value("workflow", "tiles_cut", 0))
	cuts_accepted = int(config.get_value("workflow", "cuts_accepted", 0))
	spacers_used = int(config.get_value("workflow", "spacers_used", 0))
	clips_used = int(config.get_value("workflow", "clips_used", 0))
	grouted = bool(config.get_value("workflow", "grouted", false))
	haze_cleaned = bool(config.get_value("workflow", "haze_cleaned", false))
	inspection = config.get_value("workflow", "inspection", {})
	_update_career()
	return true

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
