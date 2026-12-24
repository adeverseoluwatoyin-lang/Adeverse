extends SceneTree

const Measurements = preload("res://scripts/measurements/tiling_measurement_service.gd")
const Modes = preload("res://scripts/core/tilecraft_mode_config.gd")
const Patterns = preload("res://scripts/floor_tiling/tile_pattern_service.gd")

func _initialize() -> void:
	var room := Measurements.floor_area(4.0, 5.0)
	assert(room.ok)
	assert(is_equal_approx(room.area_m2, 20.0))
	assert(not Measurements.floor_area(0.0, 5.0).ok)

	var quantity := Measurements.tile_quantity(24.0, 600.0, 600.0, 10.0)
	assert(quantity.ok)
	assert(quantity.net_tiles == 67)
	assert(quantity.order_tiles == 74)
	assert(quantity.extra_tiles == 7)
	assert(not Measurements.tile_quantity(24.0, 0.0, 600.0).ok)
	assert(not Measurements.tile_quantity(24.0, 600.0, 600.0, 60.0).ok)

	assert(Modes.is_valid_mode("CAREER"))
	assert(Modes.is_valid_mode("FREE BUILD"))
	assert(Modes.is_valid_mode("BUSINESS"))
	assert(Modes.normalise("unknown") == Modes.CAREER)
	assert(Modes.starting_page(Modes.CAREER) == "CONSTRUCTION")
	assert(Modes.starting_page(Modes.FREE_BUILD) == "SITE")
	assert(Modes.starting_page(Modes.BUSINESS) == "BUSINESS")

	assert(Patterns.supported_patterns().size() == 6)
	assert(Patterns.supported_patterns().has("Herringbone"))
	print("TILECRAFT TILING SERVICES TESTS: ALL PASSED")
	quit(0)
