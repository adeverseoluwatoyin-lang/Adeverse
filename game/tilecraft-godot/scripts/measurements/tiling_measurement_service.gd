extends RefCounted
## Deterministic quantity calculations. Units are metres and square metres.

static func floor_area(length_m: float, width_m: float) -> Dictionary:
	if length_m <= 0.0 or width_m <= 0.0:
		return {"ok": false, "message": "Room length and width must both be greater than zero."}
	return {
		"ok": true,
		"length_m": length_m,
		"width_m": width_m,
		"area_m2": length_m * width_m
	}

static func tile_quantity(area_m2: float, tile_length_mm: float, tile_width_mm: float, waste_percent: float = 10.0) -> Dictionary:
	if area_m2 <= 0.0 or tile_length_mm <= 0.0 or tile_width_mm <= 0.0:
		return {"ok": false, "message": "Area and both tile dimensions must be greater than zero."}
	if waste_percent < 0.0 or waste_percent > 50.0:
		return {"ok": false, "message": "Waste allowance must be between 0% and 50%."}

	var tile_area_m2 := (tile_length_mm / 1000.0) * (tile_width_mm / 1000.0)
	var net_tiles := int(ceil(area_m2 / tile_area_m2))
	var order_tiles := int(ceil(float(net_tiles) * (1.0 + waste_percent / 100.0)))
	return {
		"ok": true,
		"area_m2": area_m2,
		"tile_area_m2": tile_area_m2,
		"net_tiles": net_tiles,
		"waste_percent": waste_percent,
		"order_tiles": order_tiles,
		"extra_tiles": order_tiles - net_tiles
	}
