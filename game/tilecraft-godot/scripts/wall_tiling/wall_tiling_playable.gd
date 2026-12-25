extends Node3D
## Playable wall-tiling bays embedded in the training room's back wall.

const Workflow = preload("res://scripts/wall_tiling/wall_tiling_workflow_service.gd")
const Layout = preload("res://scripts/wall_tiling/wall_tile_layout_service.gd")
var mode_name := "CAREER"

func _save_path() -> String:
	return "user://tilecraft_wall_%s_progress.cfg" % mode_name.strip_edges().to_lower().replace(" ", "_")
const COLUMNS := 6
const ROWS := 4
const TILE_WIDTH := 0.60
const TILE_HEIGHT := 0.60
const JOINT_GAP := 0.018
const MAX_DISTANCE := 9.0

var wall_bays: Array[MeshInstance3D] = []
var progress_label: Label3D
var action_label: Label3D

func _ready() -> void:
	_build_wall_grid()
	_load_progress()
	_update_progress_label()

func _build_wall_grid() -> void:
	var root := Node3D.new()
	root.name = "WallTileGrid"
	root.position = Vector3(-1.8, 0.42, -4.005)
	add_child(root)
	for row in ROWS:
		for column in COLUMNS:
			var bay := MeshInstance3D.new()
			bay.name = "WallBay_%d_%d" % [column, row]
			var mesh := BoxMesh.new()
			mesh.size = Vector3(TILE_WIDTH - JOINT_GAP, TILE_HEIGHT - JOINT_GAP, 0.035)
			bay.mesh = mesh
			bay.position = Vector3(column * TILE_WIDTH, row * TILE_HEIGHT, 0.0)
			bay.material_override = _surface_material(Color("#aab6b8"))
			bay.set_meta("wall_column", column)
			bay.set_meta("wall_row", row)
			root.add_child(bay)
			var body := StaticBody3D.new()
			body.name = "WallBayCollider_%d_%d" % [column, row]
			body.position = bay.position + Vector3(0.0, 0.0, 0.025)
			var collision := CollisionShape3D.new()
			var shape := BoxShape3D.new()
			shape.size = Vector3(TILE_WIDTH - 0.025, TILE_HEIGHT - 0.025, 0.10)
			collision.shape = shape
			body.add_child(collision)
			body.set_meta("wall_bay", bay)
			root.add_child(body)
			wall_bays.append(bay)
	progress_label = Label3D.new()
	progress_label.text = "WALL TILING · 0/24"
	progress_label.position = Vector3(0.0, ROWS * TILE_HEIGHT + 0.22, 0.02)
	progress_label.font_size = 32
	progress_label.outline_size = 8
	progress_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	root.add_child(progress_label)
	action_label = Label3D.new()
	action_label.text = "LEVEL → BROOM → TROWEL → TILE → ALIGN / CLIP → INSPECT → GROUT"
	action_label.position = Vector3(0.0, -0.28, 0.04)
	action_label.font_size = 18
	action_label.outline_size = 5
	action_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	root.add_child(action_label)

func try_use(camera: Camera3D, actor: CharacterBody3D, tool_name: String) -> bool:
	if not is_instance_valid(camera) or not is_instance_valid(actor):
		return false
	var origin := camera.global_position
	var query := PhysicsRayQueryParameters3D.create(origin, origin + -camera.global_transform.basis.z * MAX_DISTANCE)
	query.exclude = [actor.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty():
		return false
	var collider: Object = hit.get("collider")
	if not collider is StaticBody3D or not collider.has_meta("wall_bay"):
		return false
	var bay: MeshInstance3D = collider.get_meta("wall_bay")
	var result: Dictionary = {}
	match tool_name:
		"LEVEL":
			result = Workflow.inspect_substrate(bay)
		"BROOM":
			result = Workflow.prepare_surface(bay)
		"TROWEL":
			result = Workflow.apply_adhesive(bay)
		"TILE":
			result = Workflow.place_tile(bay)
			if bool(result.get("ok", false)):
				bay.material_override = _surface_material(Color("#e5e1d8"))
				bay.position.z = 0.025
		"ALIGN":
			result = Workflow.correct_alignment(bay)
		"CLIP":
			result = Workflow.apply_levelling_clip(bay)
		"INSPECT":
			result = Workflow.assess_quality(bay)
			result["message"] = str(result.get("message", "Wall inspection unavailable.")) + (" " + ", ".join(PackedStringArray(result.get("issues", []))) if not bool(result.get("passed", false)) else "")
		"GROUT":
			result = Workflow.finish_tile(bay, 3.0)
			if bool(result.get("ok", false)):
				bay.material_override = _surface_material(Color("#c9c5bb"))
		_:
			return true
	if is_instance_valid(action_label):
		action_label.text = str(result.get("message", "Wall task attempted."))
	_update_progress_label()
	_save_progress()
	return true

func get_completed_count() -> int:
	var completed := 0
	for bay in wall_bays:
		if bool(bay.get_meta("wall_installed", false)):
			completed += 1
	return completed

func _update_progress_label() -> void:
	var completed := get_completed_count()
	if is_instance_valid(progress_label):
		progress_label.text = "WALL TILING · %d/%d FINISHED" % [completed, COLUMNS * ROWS]

func _save_progress() -> void:
	var config := ConfigFile.new()
	var states: Array[Dictionary] = []
	for bay in wall_bays:
		var state: Dictionary = {}
		for key in ["wall_inspected", "wall_substrate_ok", "wall_prepared", "wall_adhesive", "wall_tile_placed", "wall_coverage_percent", "wall_alignment_deviation_mm", "wall_lippage_mm", "wall_joint_width_mm", "wall_clip_fitted", "wall_grouted", "wall_installed"]:
			state[key] = bay.get_meta(key, false)
		states.append(state)
	config.set_value("wall", "bays", states)
	config.save(_save_path())

func _load_progress() -> void:
	var config := ConfigFile.new()
	if config.load(_save_path()) != OK:
		return
	var states: Array = config.get_value("wall", "bays", [])
	if states.size() != wall_bays.size():
		return
	for index in wall_bays.size():
		var state: Dictionary = states[index]
		var bay := wall_bays[index]
		for key in state:
			bay.set_meta(key, state[key])
		if bool(bay.get_meta("wall_tile_placed", false)):
			bay.position.z = 0.025
			bay.material_override = _surface_material(Color("#e5e1d8"))
		if bool(bay.get_meta("wall_installed", false)):
			bay.material_override = _surface_material(Color("#c9c5bb"))
	if is_instance_valid(action_label):
		action_label.text = "Loaded saved wall project. Continue the installation sequence."

func _surface_material(colour: Color) -> Material:
	var material := StandardMaterial3D.new()
	material.albedo_color = colour
	material.roughness = 0.48
	return material
