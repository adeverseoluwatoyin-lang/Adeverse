extends Node3D
## First playable construction-site prototype.

const GRID_X := 8
const GRID_Z := 8
const TILE_SIZE := 0.72
const JOINT := 0.025

var camera: Camera3D
var player: CharacterBody3D
var installed := 0
var tile_materials: Array[Material] = []
var tile_nodes: Array[MeshInstance3D] = []
var hud_label: Label
var help_label: Label
var mouse_captured := false

func _ready() -> void:
	_setup_input()
	_build_materials()
	_build_site()
	_build_player()
	_build_hud()

func _setup_input() -> void:
	var keys := {"move_forward": KEY_W, "move_back": KEY_S, "move_left": KEY_A, "move_right": KEY_D, "jump": KEY_SPACE}
	for action in keys:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
			var event := InputEventKey.new()
			event.physical_keycode = keys[action]
			InputMap.action_add_event(action, event)

func _build_materials() -> void:
	for colour in [Color("#c9c1b2"), Color("#777f86"), Color("#b9a17c"), Color("#e3e0d8")]:
		var mat := StandardMaterial3D.new()
		mat.albedo_color = colour
		mat.roughness = 0.42
		tile_materials.append(mat)

func _box(parent: Node3D, size: Vector3, pos: Vector3, colour: Color, collision := true) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = colour
	mat.roughness = 0.8
	instance.material_override = mat
	instance.position = pos
	parent.add_child(instance)
	if collision:
		var body := StaticBody3D.new()
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = size
		shape.shape = box
		body.add_child(shape)
		body.position = pos
		parent.add_child(body)
	return instance

func _build_site() -> void:
	_box(self, Vector3(8.4, 0.2, 8.4), Vector3(0, -0.12, 0), Color("#777b7c"))
	_box(self, Vector3(8.4, 3.2, 0.16), Vector3(0, 1.5, -4.1), Color("#c5c2b9"))
	_box(self, Vector3(0.16, 3.2, 8.4), Vector3(-4.1, 1.5, 0), Color("#b7b5ad"))
	_box(self, Vector3(0.16, 3.2, 8.4), Vector3(4.1, 1.5, 0), Color("#b7b5ad"))
	for x in GRID_X:
		for z in GRID_Z:
			var bay := _box(self, Vector3(TILE_SIZE - JOINT, 0.025, TILE_SIZE - JOINT), Vector3((x - 3.5) * TILE_SIZE, 0.015, (z - 3.5) * TILE_SIZE), Color("#a58e70"), false)
			bay.name = "Bay_%d_%d" % [x, z]
			tile_nodes.append(bay)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-48, -28, 0)
	light.light_energy = 1.25
	light.shadow_enabled = true
	add_child(light)
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_SKY
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#aeb9c3")
	environment.ambient_light_energy = 0.55
	env.environment = environment
	add_child(env)
	_box(self, Vector3(0.8, 0.8, 0.8), Vector3(-3.1, 0.4, -2.8), Color("#d28a35"))
	_box(self, Vector3(0.9, 0.06, 0.9), Vector3(3.0, 0.04, -2.7), Color("#555b60"))

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0, 1.0, 3.0)
	add_child(player)
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.32
	capsule.height = 1.7
	collider.shape = capsule
	collider.position.y = 0.85
	player.add_child(collider)
	camera = Camera3D.new()
	camera.position.y = 1.55
	camera.current = true
	player.add_child(camera)

func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var panel := PanelContainer.new()
	panel.position = Vector2(18, 18)
	panel.custom_minimum_size = Vector2(340, 116)
	layer.add_child(panel)
	var box := VBoxContainer.new()
	panel.add_child(box)
	var title := Label.new()
	title.text = "TILECRAFT  /  TRAINING SITE"
	title.add_theme_font_size_override("font_size", 18)
	box.add_child(title)
	hud_label = Label.new()
	hud_label.text = "Installed tiles: 0 / 64"
	box.add_child(hud_label)
	help_label = Label.new()
	help_label.text = "WASD move • Mouse look • Click a floor bay to tile • Esc releases mouse"
	box.add_child(help_label)
	var crosshair := Label.new()
	crosshair.text = "+"
	crosshair.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	crosshair.add_theme_font_size_override("font_size", 26)
	layer.add_child(crosshair)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_RIGHT and event.pressed:
			mouse_captured = true
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		elif event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			if mouse_captured:
				_try_install_tile()
			else:
				mouse_captured = true
				Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	if event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		mouse_captured = false
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	if event is InputEventMouseMotion and mouse_captured:
		player.rotate_y(-event.relative.x * 0.0025)
		camera.rotate_x(-event.relative.y * 0.0025)
		camera.rotation.x = clamp(camera.rotation.x, -1.35, 1.35)

func _physics_process(delta: float) -> void:
	var input := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var direction := (player.transform.basis * Vector3(input.x, 0, input.y)).normalized()
	if not player.is_on_floor():
		player.velocity.y -= 22.0 * delta
	else:
		player.velocity.y = 0
	if Input.is_action_just_pressed("jump") and player.is_on_floor():
		player.velocity.y = 5.0
	player.velocity.x = direction.x * 4.2
	player.velocity.z = direction.z * 4.2
	player.move_and_slide()

func _try_install_tile() -> void:
	var origin := camera.global_position
	var end := origin + -camera.global_transform.basis.z * 7.0
	var query := PhysicsRayQueryParameters3D.create(origin, end)
	query.exclude = [player.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(query)
	if hit.is_empty():
		return
	var point: Vector3 = hit.position
	var x := int(round(point.x / TILE_SIZE + 3.5))
	var z := int(round(point.z / TILE_SIZE + 3.5))
	if x < 0 or x >= GRID_X or z < 0 or z >= GRID_Z:
		return
	var bay := tile_nodes[z * GRID_X + x]
	if bay.get_meta("tiled", false):
		return
	bay.set_meta("tiled", true)
	bay.material_override = tile_materials[0]
	bay.position.y = 0.045
	installed += 1
	hud_label.text = "Installed tiles: %d / 64" % installed
	if installed == 64:
		help_label.text = "Practice floor complete! Next: prep, adhesive mixing and quality inspection."
