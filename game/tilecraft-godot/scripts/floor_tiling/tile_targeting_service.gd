extends RefCounted
## Resolves the floor bay under the centre of the active gameplay camera.

static func get_target_bay(camera: Camera3D, actor: CharacterBody3D, world: World3D, tile_nodes: Array, grid_x: int, grid_z: int, tile_size: float, max_distance: float = 7.0) -> MeshInstance3D:
	if not is_instance_valid(camera) or not is_instance_valid(actor) or world == null:
		return null
	var origin := camera.global_position
	var end := origin + -camera.global_transform.basis.z * max_distance
	var query := PhysicsRayQueryParameters3D.create(origin, end)
	query.exclude = [actor.get_rid()]
	var hit := world.direct_space_state.intersect_ray(query)
	if hit.is_empty():
		return null
	var point: Vector3 = hit.position
	var x := int(round(point.x / tile_size + float(grid_x - 1) / 2.0))
	var z := int(round(point.z / tile_size + float(grid_z - 1) / 2.0))
	if x < 0 or x >= grid_x or z < 0 or z >= grid_z:
		return null
	var index := z * grid_x + x
	if index < 0 or index >= tile_nodes.size():
		return null
	return tile_nodes[index] as MeshInstance3D
