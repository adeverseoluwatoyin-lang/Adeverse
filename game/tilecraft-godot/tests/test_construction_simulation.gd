extends SceneTree

const Construction = preload("res://scripts/construction_simulation.gd")

func _initialize() -> void:
	var sim = Construction.new()
	assert(not sim.mix_adhesive(0.3, 60.0)["ok"])
	assert(sim.select_environment("Bathroom")["ok"])
	var bathroom_brief: Dictionary = sim.get_environment_brief()
	assert(str(bathroom_brief.get("focus", "")).contains("Wet-area"))
	assert((bathroom_brief.get("checks", []) as Array).size() >= 4)
	for site_name in Construction.ENVIRONMENTS:
		assert(sim.select_environment(site_name)["ok"])
		var site_brief: Dictionary = sim.get_environment_brief()
		assert(not str(site_brief.get("focus", "")).is_empty())
		assert((site_brief.get("checks", []) as Array).size() >= 3)
	assert(sim.select_finish("Porcelain", "Herringbone")["ok"])
	assert(sim.prepare_surface(true, 2.0, true)["ok"])
	assert(not sim.apply_waterproofing(1, 100.0, true, true)["ok"])
	assert(sim.apply_waterproofing(2, 100.0, true, true)["ok"])
	assert(not sim.record_moisture_test(8.0)["ok"])
	assert(sim.record_moisture_test(3.0)["ok"])
	assert(sim.mix_adhesive(0.3, 60.0)["ok"])
	assert(not sim.place_tile(85.0, true, true, 0.2)["ok"])
	assert(sim.place_tile(96.0, true, true, 0.4)["ok"])
	assert(sim.record_tile_cut("L-cut", 95.0, true)["ok"])
	assert(not sim.finish_grout(90.0, true, true)["ok"])
	assert(sim.finish_grout(98.0, true, true)["ok"])
	var report: Dictionary = sim.inspect_project(true, true, true, 100.0)
	assert(report["passed"])
	var contract: Dictionary = sim.accept_contract("Test Client", "Bathroom", 24.0, 14, 450000.0)
	assert(contract["ok"])
	assert(not sim.complete_contract(contract["contract"]["id"], false, true)["ok"])
	assert(sim.complete_contract(contract["contract"]["id"], true, true)["ok"])
	assert(sim.reputation >= 15)

	# Measured adhesive mixing, slaking and remixing.
	assert(sim.measure_adhesive_components(20.0, 6.0)["ok"])
	assert(sim.mix_with_paddle(180.0, true)["ok"])
	assert(sim.slake_and_remix(10.0, 60.0)["ok"])
	assert(sim.select_trowel_notch("10 mm square", true)["ok"])
	assert(sim.validate_trowel_installation(0.36, 95.0, true)["ok"])
	# Cutting safety: grinder requires eye/ear protection and dust/water control.
	assert(not sim.prepare_cutting_station("Angle grinder", true, false, true, true)["ok"])
	assert(sim.prepare_cutting_station("Angle grinder", true, true, true, true)["ok"])
	assert(sim.execute_tile_cut("L-cut", 600.0, 600.0, 300.0, 300.0, 9000.0, true)["ok"])
	# Pattern geometry and material take-off.
	assert(sim.select_finish("Porcelain", "Brick Bond")["ok"])
	var first: Vector2 = sim.calculate_pattern_position(0, 600.0, 600.0, 3.0)
	var second_row: Vector2 = sim.calculate_pattern_position(8, 600.0, 600.0, 3.0)
	assert(first.x != second_row.x)
	var takeoff: Dictionary = sim.estimate_material_quantities(24.0, 600.0, 600.0, 10.0, 4.0, 0.25)
	assert(takeoff["ok"] and takeoff["tile_count"] == 74 and takeoff["adhesive_bags"] == 6)
	# Contract programme and milestones.
	assert(sim.start_contract_schedule(14)["ok"])
	assert(sim.record_project_milestone("Substrate preparation")["ok"])
	assert(sim.advance_project_day(15)["overdue"])

	# Offline persistence survives a fresh simulation instance.
	assert(sim.save_state("user://tilecraft_construction_test.cfg"))
	var restored = Construction.new()
	assert(restored.load_state("user://tilecraft_construction_test.cfg"))
	assert(restored.career_xp == sim.career_xp)
	assert(restored.reputation == sim.reputation)
	assert(restored.environment == sim.environment)
	assert(restored.pattern == sim.pattern)
	assert(restored.completed_contracts.size() == sim.completed_contracts.size())


	print("TILECRAFT CONSTRUCTION TESTS: ALL PASSED")
	quit(0)
