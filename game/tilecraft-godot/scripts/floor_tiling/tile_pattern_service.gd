extends RefCounted
## Pure tile-layout rules shared by floor and wall tiling.
## This service does not own scene nodes or save data.

static func apply_layout(tile: MeshInstance3D, grid_x: int, grid_z: int, tile_size: float, pattern: String) -> void:
	if not is_instance_valid(tile) or tile_size <= 0.0:
		return

	tile.rotation = Vector3.ZERO
	tile.scale = Vector3.ONE
	tile.position.x = (float(grid_x) - 3.5) * tile_size
	tile.position.z = (float(grid_z) - 3.5) * tile_size

	match pattern:
		"Brick Bond":
			if grid_z % 2 == 1:
				tile.position.x += tile_size * 0.22
		"Diagonal":
			tile.rotation.y = PI / 4.0
		"Herringbone":
			tile.rotation.y = PI / 2.0 if (grid_x + grid_z) % 2 == 1 else 0.0
		"Basketweave":
			tile.rotation.y = PI / 2.0 if (int(grid_x / 2) + int(grid_z / 2)) % 2 == 1 else 0.0
		"Hexagonal":
			tile.scale = Vector3(0.94, 1.0, 0.94)
		_:
			pass

static func supported_patterns() -> PackedStringArray:
	return PackedStringArray([
		"Straight", "Brick Bond", "Diagonal",
		"Herringbone", "Basketweave", "Hexagonal"
	])
