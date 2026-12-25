extends RefCounted
## Deterministic wall-tile positioning. Local wall plane is X/Y; wall normal is Z.

static func apply_layout(tile: Node3D, grid_x: int, grid_y: int, tile_width: float, tile_height: float, pattern: String) -> void:
	if not is_instance_valid(tile) or tile_width <= 0.0 or tile_height <= 0.0:
		return
	tile.position = Vector3(float(grid_x) * tile_width, float(grid_y) * tile_height, 0.0)
	tile.rotation = Vector3.ZERO
	tile.scale = Vector3.ONE
	match pattern:
		"Brick Bond":
			if grid_y % 2 == 1:
				tile.position.x += tile_width * 0.5
		"Diagonal":
			tile.rotation.z = PI / 4.0
		"Herringbone":
			tile.rotation.z = PI / 2.0 if (grid_x + grid_y) % 2 == 1 else 0.0
		"Basketweave":
			tile.rotation.z = PI / 2.0 if (int(grid_x / 2) + int(grid_y / 2)) % 2 == 1 else 0.0
		_:
			pass

static func supported_patterns() -> PackedStringArray:
	return PackedStringArray(["Straight", "Brick Bond", "Diagonal", "Herringbone", "Basketweave"])
