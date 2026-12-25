extends Node3D
## TileCraft training site. Gameplay presentation delegates to focused services.

const GRID_X := 8
const GRID_Z := 8
const TILE_SIZE := 0.72
const JOINT := 0.025
const TilePatternService = preload("res://scripts/floor_tiling/tile_pattern_service.gd")
const ModeConfig = preload("res://scripts/core/tilecraft_mode_config.gd")
const PlayerControllerScript = preload("res://scripts/player/player_controller.gd")
const GameplaySaveService = preload("res://scripts/saving/gameplay_save_service.gd")
const MobileInputService = preload("res://scripts/player/mobile_input_service.gd")
const TileTargetingService = preload("res://scripts/floor_tiling/tile_targeting_service.gd")
const TilingWorkflowService = preload("res://scripts/floor_tiling/tiling_workflow_service.gd")
const QualityInspectionService = preload("res://scripts/floor_tiling/quality_inspection_service.gd")
const FloorQualityService = preload("res://scripts/floor_tiling/floor_quality_service.gd")
const TilePrecisionService = preload("res://scripts/floor_tiling/tile_precision_service.gd")
const TileCuttingService = preload("res://scripts/floor_tiling/tile_cutting_service.gd")
const GroutWorkflowService = preload("res://scripts/floor_tiling/grout_workflow_service.gd")
const WallTilingPlayableScript = preload("res://scripts/wall_tiling/wall_tiling_playable.gd")

var camera: Camera3D
var camera_pivot: Node3D
var spring_arm: SpringArm3D
var camera_pitch := -0.22
var player: CharacterBody3D
var player_controller: Node
var installed := 0
var swept_count := 0
var adhesive_count := 0
var tile_materials: Array[Material] = []
var tile_nodes: Array[MeshInstance3D] = []
var hud_label: Label
var help_label: Label
var status_label: Label
var mouse_captured := false
var selected_tool := "BROOM"
const Coach = preload("res://scripts/ai_coach.gd")
const BusinessSim = preload("res://scripts/business_simulation.gd")
const ConstructionSim = preload("res://scripts/construction_simulation.gd")
var construction_sim = ConstructionSim.new()
var construction_status: Label
var environment_brief_label: Label
var business_sim = BusinessSim.new()
const AI_GATEWAY_URL := "https://yvtnyyvswrhffostattp.supabase.co/functions/v1/tilecraft-ai"
var coach := Coach.new()
var coach_label: Label
var ai_role_picker: OptionButton
var ai_question_input: LineEdit
var ai_http: HTTPRequest
var ai_access_token := ""
var ai_request_pending := false
var business_inputs: Dictionary = {}
var quote_output: Label
var economy_output: Label
var contract_status: Label
var current_quote := 0.0
var contract_accepted := false
var simulated_cash := 250000.0
var contract_revenue := 0.0
var contract_cost := 0.0
var customer_name_input: LineEdit
var customer_type_picker: OptionButton
var property_type_picker: OptionButton
var contract_reference := 1001
var accepted_customer := ""
var inventory_picker: OptionButton
var inventory_quantity: SpinBox
var inventory_unit_cost: SpinBox
var inventory_output: Label
var expense_category_picker: OptionButton
var expense_amount: SpinBox
var expense_note: LineEdit
var worker_name: LineEdit
var worker_pay: SpinBox
var business_activity_output: Label
var supplier_picker: OptionButton
var game_day_input: SpinBox
var worker_role_input: LineEdit
var environment_prop_root: Node3D
var environment_picker_ref: OptionButton
var construction_career_label: Label
var current_construction_contract_id := ""
var autosave_elapsed := 0.0
var business_desk_panel: Control
var construction_desk_panel: Control
var gameplay_hud_panel: Control
var gameplay_nav_panel: Control
var character_left_leg: MeshInstance3D
var character_right_leg: MeshInstance3D
var character_left_arm: MeshInstance3D
var character_right_arm: MeshInstance3D
var character_time := 0.0
var character_visual: Node3D
var current_mode := "CAREER"
var mode_objective_label: Label
var cut_width_input: SpinBox
var wall_tiling: Node
var career_training_rewarded := false

func _mode_save_suffix() -> String:
	return current_mode.strip_edges().to_lower().replace(" ", "_")

func _business_save_path() -> String:
	return "user://tilecraft_business_%s.cfg" % _mode_save_suffix()

func _construction_save_path() -> String:
	return "user://tilecraft_construction_%s.cfg" % _mode_save_suffix()

func _ready() -> void:
	var start_config := ConfigFile.new()
	if start_config.load("user://tilecraft_start.cfg") == OK:
		current_mode = ModeConfig.normalise(str(start_config.get_value("session", "mode", "CAREER")))
	_setup_input()
	if not business_sim.load_state(_business_save_path()) and current_mode == "BUSINESS":
		business_sim.load_state("user://tilecraft_business.cfg")
	if not construction_sim.load_state(_construction_save_path()) and current_mode == "CAREER":
		construction_sim.load_state("user://tilecraft_construction.cfg")
	if not construction_sim.active_contracts.is_empty():
		current_construction_contract_id = str(construction_sim.active_contracts.back().get("id", ""))
	simulated_cash = business_sim.cash
	_build_materials()
	_build_site()
	_load_game_progress()
	_build_player()
	wall_tiling = Node3D.new()
	wall_tiling.name = "PlayableWallTiling"
	wall_tiling.set_script(WallTilingPlayableScript)
	wall_tiling.set("mode_name", current_mode)
	add_child(wall_tiling)
	_build_hud()
	_apply_mode_start_page()
	if environment_picker_ref != null:
		for i in environment_picker_ref.item_count:
			if environment_picker_ref.get_item_text(i) == construction_sim.environment:
				environment_picker_ref.select(i)
	_apply_environment_visuals()
	ai_http = HTTPRequest.new()
	ai_http.timeout = 60.0
	ai_http.request_completed.connect(_on_ai_request_completed)
	add_child(ai_http)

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


func _apply_environment_visuals() -> void:
	var floor_colours := {
		"Training Workshop": Color("#777b7c"), "Bathroom": Color("#b8c7c8"),
		"Kitchen": Color("#c8c2b6"), "Office": Color("#8b8174"),
		"Commercial Hall": Color("#9a9da1"), "Outdoor Patio": Color("#827b68"),
		"School": Color("#b7b0a0"), "Hospital": Color("#dce3e2"),
		"Luxury Residence": Color("#c7b69b")
	}
	var wall_colours := {
		"Training Workshop": Color("#c5c2b9"), "Bathroom": Color("#e3eeee"),
		"Kitchen": Color("#e7e1d5"), "Office": Color("#c5c1b8"),
		"Commercial Hall": Color("#c4c8cc"), "Outdoor Patio": Color("#b8b4a8"),
		"School": Color("#e4dfcf"), "Hospital": Color("#f2f5f2"),
		"Luxury Residence": Color("#eee3d2")
	}
	for node in get_children():
		if node is MeshInstance3D and node.name == "EnvironmentFloor":
			(node as MeshInstance3D).material_override = _make_surface_material(floor_colours.get(construction_sim.environment, Color("#777b7c")))
		elif node is MeshInstance3D and str(node.name).begins_with("EnvironmentWall"):
			(node as MeshInstance3D).material_override = _make_surface_material(wall_colours.get(construction_sim.environment, Color("#c5c2b9")))
	if is_instance_valid(environment_prop_root):
		environment_prop_root.queue_free()
	environment_prop_root = Node3D.new()
	environment_prop_root.name = "EnvironmentProps"
	add_child(environment_prop_root)
	var prop_colour := Color("#9ca8aa")
	match construction_sim.environment:
		"Bathroom":
			# Vanity, basin, mirror, shower tray and glazed shower screen.
			_box(environment_prop_root, Vector3(1.35, 0.82, 0.58), Vector3(-2.65, 0.41, -2.85), Color("#f3f5f2"))
			_box(environment_prop_root, Vector3(1.42, 0.10, 0.66), Vector3(-2.65, 0.86, -2.85), Color("#dce5e5"))
			_box(environment_prop_root, Vector3(1.0, 1.15, 0.08), Vector3(-2.65, 1.55, -3.35), Color("#91b9c4"))
			_box(environment_prop_root, Vector3(1.45, 0.12, 1.25), Vector3(2.45, 0.16, -2.65), Color("#d8dfe0"))
			_box(environment_prop_root, Vector3(0.05, 2.1, 1.25), Vector3(1.72, 1.15, -2.65), Color("#a9d0d6"))
			_box(environment_prop_root, Vector3(0.52, 0.42, 0.72), Vector3(2.95, 0.30, -3.45), Color("#f7f7f2"))
			_box(environment_prop_root, Vector3(0.52, 0.48, 0.18), Vector3(2.95, 0.70, -3.70), Color("#f7f7f2"))
			_box(environment_prop_root, Vector3(0.18, 0.06, 0.18), Vector3(2.95, 0.08, -2.65), Color("#687b80"))
		"Kitchen":
			# Base units, countertop, wall cabinets, sink and tall refrigerator.
			_box(environment_prop_root, Vector3(2.9, 0.88, 0.62), Vector3(-2.45, 0.44, -2.95), Color("#dedbd2"))
			_box(environment_prop_root, Vector3(3.0, 0.12, 0.72), Vector3(-2.45, 0.94, -2.95), Color("#555f62"))
			_box(environment_prop_root, Vector3(2.7, 0.65, 0.32), Vector3(-2.45, 2.25, -3.72), Color("#e9e4d8"))
			_box(environment_prop_root, Vector3(0.75, 1.9, 0.72), Vector3(2.85, 0.95, -3.0), Color("#c4c8c5"))
			_box(environment_prop_root, Vector3(0.58, 0.04, 0.34), Vector3(-2.0, 1.02, -2.95), Color("#9aaeb0"))
			_box(environment_prop_root, Vector3(0.04, 0.32, 0.04), Vector3(-2.0, 1.18, -3.12), Color("#78888b"))
		"Office":
			for i in 3:
				_box(environment_prop_root, Vector3(1.35, 0.72, 0.72), Vector3(-2.8 + i * 2.2, 0.36, -2.85), Color("#a99b88"))
				_box(environment_prop_root, Vector3(1.38, 0.08, 0.76), Vector3(-2.8 + i * 2.2, 0.76, -2.85), Color("#505b65"))
				_box(environment_prop_root, Vector3(0.58, 0.48, 0.08), Vector3(-2.8 + i * 2.2, 1.10, -3.10), Color("#303b46"))
				_box(environment_prop_root, Vector3(0.55, 0.55, 0.52), Vector3(-2.8 + i * 2.2, 0.28, -1.95), Color("#596a75"))
		"Commercial Hall":
			for i in 4:
				_box(environment_prop_root, Vector3(0.34, 2.8, 0.34), Vector3(-3.1 + i * 2.0, 1.4, -3.15), Color("#b8bec1"))
			_box(environment_prop_root, Vector3(2.4, 1.0, 0.55), Vector3(0.0, 0.5, -2.9), Color("#7d9298"))
			_box(environment_prop_root, Vector3(2.5, 0.10, 0.62), Vector3(0.0, 1.05, -2.9), Color("#d7dadd"))
		"School":
			for i in 3:
				_box(environment_prop_root, Vector3(1.3, 0.12, 0.72), Vector3(-2.6 + i * 2.2, 0.72, -2.8), Color("#b28d62"))
				_box(environment_prop_root, Vector3(0.10, 0.65, 0.10), Vector3(-3.1 + i * 2.2, 0.35, -2.55), Color("#606b70"))
				_box(environment_prop_root, Vector3(0.10, 0.65, 0.10), Vector3(-2.1 + i * 2.2, 0.35, -2.55), Color("#606b70"))
			_box(environment_prop_root, Vector3(3.0, 1.4, 0.08), Vector3(0.0, 1.8, -3.88), Color("#365b54"))
		"Hospital":
			for i in 2:
				_box(environment_prop_root, Vector3(1.5, 0.32, 2.0), Vector3(-2.0 + i * 3.5, 0.55, -2.65), Color("#e5eceb"))
				_box(environment_prop_root, Vector3(1.5, 0.08, 2.0), Vector3(-2.0 + i * 3.5, 0.76, -2.65), Color("#f7f8f5"))
				_box(environment_prop_root, Vector3(1.55, 0.9, 0.08), Vector3(-2.0 + i * 3.5, 1.18, -3.55), Color("#dce7e7"))
			_box(environment_prop_root, Vector3(1.4, 0.9, 0.08), Vector3(0.0, 1.5, -3.88), Color("#9bb9c1"))
		"Outdoor Patio":
			# Raised planters, perimeter posts and a pergola canopy.
			for i in 4:
				_box(environment_prop_root, Vector3(0.75, 0.72, 0.75), Vector3(-3.0 + i * 2.0, 0.36, -2.9), Color("#71866d"))
				_box(environment_prop_root, Vector3(0.62, 0.12, 0.62), Vector3(-3.0 + i * 2.0, 0.78, -2.9), Color("#566e4e"))
			for i in 3:
				_box(environment_prop_root, Vector3(0.12, 2.6, 0.12), Vector3(-3.3 + i * 3.3, 1.3, -3.65), Color("#806b50"))
			_box(environment_prop_root, Vector3(6.8, 0.14, 0.22), Vector3(0.0, 2.65, -3.65), Color("#806b50"))
		"Luxury Residence":
			_box(environment_prop_root, Vector3(2.7, 0.58, 0.95), Vector3(-2.5, 0.29, -2.85), Color("#b6a18b"))
			_box(environment_prop_root, Vector3(2.7, 0.12, 0.98), Vector3(-2.5, 0.64, -2.85), Color("#e7e0d4"))
			_box(environment_prop_root, Vector3(1.2, 1.8, 0.12), Vector3(2.9, 0.9, -3.8), Color("#7e9ba1"))
			_box(environment_prop_root, Vector3(1.5, 0.22, 0.85), Vector3(0.0, 0.36, -1.85), Color("#9c8064"))
			_box(environment_prop_root, Vector3(2.0, 0.08, 1.2), Vector3(0.0, 0.52, -1.85), Color("#e4d7c5"))
			_box(environment_prop_root, Vector3(0.10, 2.4, 0.10), Vector3(-3.6, 1.2, -3.7), Color("#b69b70"))

func _build_site() -> void:
	var room_floor := _box(self, Vector3(8.4, 0.2, 8.4), Vector3(0, -0.12, 0), Color("#777b7c"))
	room_floor.name = "EnvironmentFloor"
	var back_wall := _box(self, Vector3(8.4, 3.2, 0.16), Vector3(0, 1.5, -4.1), Color("#c5c2b9"))
	back_wall.name = "EnvironmentWallBack"
	var left_wall := _box(self, Vector3(0.16, 3.2, 8.4), Vector3(-4.1, 1.5, 0), Color("#b7b5ad"))
	left_wall.name = "EnvironmentWallLeft"
	var right_wall := _box(self, Vector3(0.16, 3.2, 8.4), Vector3(4.1, 1.5, 0), Color("#b7b5ad"))
	right_wall.name = "EnvironmentWallRight"
	for x in GRID_X:
		for z in GRID_Z:
			var bay := _box(self, Vector3(TILE_SIZE - JOINT, 0.025, TILE_SIZE - JOINT), Vector3((x - 3.5) * TILE_SIZE, 0.015, (z - 3.5) * TILE_SIZE), Color("#a58e70"), false)
			bay.name = "Bay_%d_%d" % [x, z]
			bay.set_meta("grid_x", x)
			bay.set_meta("grid_z", z)
			bay.set_meta("swept", false)
			bay.set_meta("adhesive", false)
			bay.set_meta("tile_placed", false)
			bay.set_meta("installed", false)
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

func _character_capsule(parent: Node3D, radius: float, height: float, at: Vector3, colour: Color) -> MeshInstance3D:
	var mesh := CapsuleMesh.new()
	mesh.radius = radius
	mesh.height = height
	var part := MeshInstance3D.new()
	part.mesh = mesh
	var material := StandardMaterial3D.new()
	material.albedo_color = colour
	material.roughness = 0.72
	part.material_override = material
	part.position = at
	parent.add_child(part)
	return part

func _build_character_visual() -> void:
	character_visual = Node3D.new()
	character_visual.name = "VisiblePlayerCharacter"
	player.add_child(character_visual)
	# A readable third-person worker avatar: hard hat, face, work shirt, trousers, boots and moving limbs.
	_character_capsule(character_visual, 0.34, 0.78, Vector3(0, 1.05, 0), Color("#176b83"))
	_character_capsule(character_visual, 0.105, 0.64, Vector3(-0.39, 1.06, 0), Color("#d9a36d"))
	_character_capsule(character_visual, 0.105, 0.64, Vector3(0.39, 1.06, 0), Color("#d9a36d"))
	character_left_arm = character_visual.get_child(1) as MeshInstance3D
	character_right_arm = character_visual.get_child(2) as MeshInstance3D
	var head := SphereMesh.new()
	head.radius = 0.22
	head.height = 0.44
	var head_part := MeshInstance3D.new()
	head_part.mesh = head
	var skin := StandardMaterial3D.new()
	skin.albedo_color = Color("#b87950")
	head_part.material_override = skin
	head_part.position = Vector3(0, 1.62, 0)
	character_visual.add_child(head_part)
	var hat := SphereMesh.new()
	hat.radius = 0.25
	hat.height = 0.16
	var hat_part := MeshInstance3D.new()
	hat_part.mesh = hat
	var hat_material := StandardMaterial3D.new()
	hat_material.albedo_color = Color("#f0bd38")
	hat_part.material_override = hat_material
	hat_part.position = Vector3(0, 1.83, 0)
	character_visual.add_child(hat_part)
	character_left_leg = _character_capsule(character_visual, 0.13, 0.72, Vector3(-0.17, 0.39, 0), Color("#263b4d"))
	character_right_leg = _character_capsule(character_visual, 0.13, 0.72, Vector3(0.17, 0.39, 0), Color("#263b4d"))
	_character_capsule(character_visual, 0.15, 0.18, Vector3(-0.17, 0.06, -0.06), Color("#25292c"))
	_character_capsule(character_visual, 0.15, 0.18, Vector3(0.17, 0.06, -0.06), Color("#25292c"))

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0, 0.0, 3.0)
	add_child(player)
	var collider := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.32
	capsule.height = 1.7
	collider.shape = capsule
	collider.position.y = 0.85
	player.add_child(collider)
	_build_character_visual()
	camera_pivot = Node3D.new()
	camera_pivot.name = "CameraPivot"
	camera_pivot.position = Vector3(0, 1.42, 0)
	camera_pivot.rotation.x = camera_pitch
	player.add_child(camera_pivot)
	spring_arm = SpringArm3D.new()
	spring_arm.name = "CameraSpringArm"
	spring_arm.spring_length = 5.2
	spring_arm.margin = 0.18
	spring_arm.collision_mask = 1
	camera_pivot.add_child(spring_arm)
	camera = Camera3D.new()
	camera.name = "ThirdPersonCamera"
	camera.current = true
	spring_arm.add_child(camera)
	player_controller = Node.new()
	player_controller.name = "PlayerController"
	player_controller.set_script(PlayerControllerScript)
	add_child(player_controller)
	player_controller.call("configure", player, camera_pivot, character_left_leg, character_right_leg, character_left_arm, character_right_arm, camera_pitch)
	var saved_data: Dictionary = GameplaySaveService.load_session(current_mode)
	var saved_position: Variant = saved_data.get("player_position", null)
	var saved_rotation: Variant = saved_data.get("player_rotation", null)
	if saved_position is Vector3:
		player.position = saved_position
	if saved_rotation is Vector3:
		player.rotation = saved_rotation

func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	var panel := PanelContainer.new()
	gameplay_hud_panel = panel
	panel.position = Vector2(18, 18)
	panel.custom_minimum_size = Vector2(430, 172)
	layer.add_child(panel)
	var box := VBoxContainer.new()
	panel.add_child(box)
	var title := Label.new()
	title.text = "TILECRAFT  /  " + current_mode + " MODE"
	title.add_theme_font_size_override("font_size", 18)
	box.add_child(title)
	mode_objective_label = Label.new()
	mode_objective_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	mode_objective_label.add_theme_color_override("font_color", Color("#f0c16b"))
	box.add_child(mode_objective_label)
	hud_label = Label.new()
	box.add_child(hud_label)
	status_label = Label.new()
	status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(status_label)
	var cut_row := HBoxContainer.new()
	var cut_caption := Label.new()
	cut_caption.text = "CUT WIDTH (mm)"
	cut_row.add_child(cut_caption)
	cut_width_input = SpinBox.new()
	cut_width_input.min_value = 50
	cut_width_input.max_value = TileCuttingService.TILE_SIZE_MM
	cut_width_input.step = 10
	cut_width_input.value = 300
	cut_width_input.custom_minimum_size.x = 110
	cut_row.add_child(cut_width_input)
	box.add_child(cut_row)
	help_label = Label.new()
	help_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(help_label)
	coach_label = Label.new()
	coach_label.text = "TILECRAFT AI: Choose a specialist and ask a question."
	coach_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(coach_label)
	ai_role_picker = OptionButton.new()
	for role in ["Master Tiler", "Site Supervisor", "Client", "Apprentice", "Shop Assistant", "Design Consultant", "Project Manager", "Safety Officer"]:
		ai_role_picker.add_item(role)
	box.add_child(ai_role_picker)
	ai_question_input = LineEdit.new()
	ai_question_input.placeholder_text = "Ask about tiling, materials, site work..."
	ai_question_input.text_submitted.connect(func(_text): _ask_ai_mentor())
	box.add_child(ai_question_input)
	var ask_coach := Button.new()
	ask_coach.text = "SEND TO TILECRAFT AI"
	ask_coach.pressed.connect(_ask_ai_mentor)
	box.add_child(ask_coach)
	_build_business_desk(layer)
	_build_construction_desk(layer)
	_build_gameplay_navigation(layer)
	var crosshair := Label.new()
	crosshair.text = "+"
	crosshair.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	crosshair.add_theme_font_size_override("font_size", 26)
	layer.add_child(crosshair)
	if DisplayServer.is_touchscreen_available():
		_build_touch_controls(layer)
	_refresh_mode_objective()
	_refresh_hud()

func _build_gameplay_navigation(layer: CanvasLayer) -> void:
	var bar := PanelContainer.new()
	bar.position = Vector2(18, 200)
	bar.custom_minimum_size = Vector2(190, 0)
	layer.add_child(bar)
	gameplay_nav_panel = bar
	var menu := VBoxContainer.new()
	menu.add_theme_constant_override("separation", 8)
	bar.add_child(menu)
	var heading := Label.new()
	heading.text = "GAME PAGES"
	heading.add_theme_font_size_override("font_size", 16)
	menu.add_child(heading)
	for page in ["SITE", "CONSTRUCTION", "BUSINESS", "AI TEAM"]:
		var button := Button.new()
		button.text = page
		button.disabled = not ModeConfig.can_access_page(current_mode, page)
		if button.disabled:
			button.tooltip_text = "This office is available in Business Mode."
		button.custom_minimum_size.y = 44
		button.pressed.connect(func(): _show_gameplay_page(page))
		menu.add_child(button)

func _apply_mode_start_page() -> void:
	current_mode = ModeConfig.normalise(current_mode)
	_show_gameplay_page(ModeConfig.starting_page(current_mode))
	_refresh_mode_objective()

func _refresh_mode_objective() -> void:
	if not is_instance_valid(mode_objective_label):
		return
	var wall_completed := int(wall_tiling.call("get_completed_count")) if is_instance_valid(wall_tiling) else 0
	match current_mode:
		"CAREER":
			mode_objective_label.text = "CAREER · %s · %d XP · %d reputation\\nFloor installation: %d/64  |  Wall installation: %d/24\\nNext: finish grout, pass quality inspection and complete handover." % [construction_sim.career_level, construction_sim.career_xp, construction_sim.reputation, installed, wall_completed]
		"FREE BUILD":
			mode_objective_label.text = "FREE BUILD · CREATIVE WORKSPACE\\n%s · %s · %s\\nExperiment with floor and wall layouts, materials and finishes. Projects save independently; no customer contract is required." % [construction_sim.environment, construction_sim.material, construction_sim.pattern]
		"BUSINESS":
			var contract_line := "No active customer contract." if not contract_accepted else "Contract #%d · %s · quoted %s" % [contract_reference, accepted_customer, _money(contract_revenue)]
			mode_objective_label.text = "BUSINESS · COMPANY OPERATIONS\\nAvailable cash: %s\\n%s\\nNext: manage procurement, labour, costs and customer handover." % [_money(business_sim.cash), contract_line]
		_:
			mode_objective_label.text = "Follow the highlighted task and explore the site."

func _show_gameplay_page(page: String) -> void:
	if not ModeConfig.can_access_page(current_mode, page):
		if is_instance_valid(status_label):
			status_label.text = "The Business Office is available only in Business Mode."
		return
	if is_instance_valid(gameplay_hud_panel):
		gameplay_hud_panel.visible = page == "SITE" or page == "AI TEAM"
	if is_instance_valid(construction_desk_panel):
		construction_desk_panel.visible = page == "CONSTRUCTION"
	if is_instance_valid(business_desk_panel):
		business_desk_panel.visible = page == "BUSINESS"
	if is_instance_valid(gameplay_nav_panel):
		gameplay_nav_panel.visible = true
	if is_instance_valid(coach_label):
		coach_label.visible = page == "AI TEAM"
	if is_instance_valid(ai_role_picker):
		ai_role_picker.visible = page == "AI TEAM"
	if is_instance_valid(ai_question_input):
		ai_question_input.visible = page == "AI TEAM"
	if is_instance_valid(gameplay_hud_panel) and page == "AI TEAM":
		gameplay_hud_panel.visible = true
		gameplay_hud_panel.position = Vector2(230, 90)
	elif is_instance_valid(gameplay_hud_panel):
		gameplay_hud_panel.position = Vector2(18, 18)

func _build_business_desk(layer: CanvasLayer) -> void:
	var panel := PanelContainer.new()
	business_desk_panel = panel
	panel.position = Vector2(470, 18)
	panel.custom_minimum_size = Vector2(370, 560)
	layer.add_child(panel)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(350, 540)
	panel.add_child(scroll)
	var box := VBoxContainer.new()
	box.custom_minimum_size.x = 340
	scroll.add_child(box)
	var title := Label.new()
	title.text = "TILECRAFT BUSINESS HQ"
	title.add_theme_font_size_override("font_size", 18)
	box.add_child(title)
	var subtitle := Label.new()
	subtitle.text = "ECONOMY MODE  •  CONTRACT & CUSTOMER DESK"
	box.add_child(subtitle)
	var customer_title := Label.new()
	customer_title.text = "CUSTOMER MODE"
	customer_title.add_theme_font_size_override("font_size", 16)
	box.add_child(customer_title)
	customer_name_input = LineEdit.new()
	customer_name_input.placeholder_text = "Customer / company name"
	customer_name_input.text = "Walk-in Customer"
	box.add_child(customer_name_input)
	customer_type_picker = OptionButton.new()
	for customer_type in ["Budget-conscious homeowner", "Standard homeowner", "Luxury homeowner", "Commercial client", "Property developer"]:
		customer_type_picker.add_item(customer_type)
	box.add_child(customer_type_picker)
	property_type_picker = OptionButton.new()
	for property_type in ["Residential bathroom", "Kitchen", "Living room", "Office / commercial", "Outdoor patio", "School / hospital"]:
		property_type_picker.add_item(property_type)
	box.add_child(property_type_picker)
	var contract_title := Label.new()
	contract_title.text = "CONTRACT TERMS"
	contract_title.add_theme_font_size_override("font_size", 16)
	box.add_child(contract_title)
	_add_business_input(box, "Completion deadline (game days)", "deadline", 14.0, 1.0, 365.0)
	_add_business_input(box, "Customer deposit (%)", "deposit", 40.0, 0.0, 100.0)
	_add_business_input(box, "Project floor area (m²)", "area", 46.0, 1.0, 10000.0)
	_add_business_input(box, "Tile price per m² (₦)", "tile_price", 8500.0, 0.0, 10000000.0)
	_add_business_input(box, "Tile waste allowance (%)", "waste", 10.0, 0.0, 50.0)
	_add_business_input(box, "Adhesive bag price (₦)", "adhesive_price", 9500.0, 0.0, 1000000.0)
	_add_business_input(box, "Adhesive coverage per bag (m²)", "adhesive_coverage", 4.0, 0.5, 20.0)
	_add_business_input(box, "Tile width (mm)", "tile_width", 600.0, 50.0, 3000.0)
	_add_business_input(box, "Tile height (mm)", "tile_height", 600.0, 50.0, 3000.0)
	_add_business_input(box, "Grout joint width (mm)", "joint_width", 3.0, 0.0, 30.0)
	_add_business_input(box, "Grout depth (mm)", "grout_depth", 8.0, 1.0, 50.0)
	_add_business_input(box, "Grout bag size (kg)", "grout_bag_kg", 5.0, 0.5, 50.0)
	_add_business_input(box, "Grout bag price (₦)", "grout_bag_price", 4500.0, 0.0, 1000000.0)
	_add_business_input(box, "Labour per m² (₦)", "labour_rate", 5000.0, 0.0, 1000000.0)
	_add_business_input(box, "Transport & logistics (₦)", "transport", 15000.0, 0.0, 10000000.0)
	_add_business_input(box, "Overhead (%)", "overhead", 8.0, 0.0, 100.0)
	_add_business_input(box, "Target profit margin (%)", "margin", 20.0, 0.0, 200.0)
	_add_business_input(box, "Customer budget (₦)", "budget", 900000.0, 0.0, 1000000000.0)
	var calculate := Button.new()
	calculate.text = "CALCULATE PROJECT QUOTATION"
	calculate.pressed.connect(_calculate_project_quote)
	box.add_child(calculate)
	quote_output = Label.new()
	quote_output.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(quote_output)
	var accept := Button.new()
	accept.text = "OFFER / ACCEPT CONTRACT"
	accept.pressed.connect(_accept_project_contract)
	box.add_child(accept)
	contract_status = Label.new()
	contract_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(contract_status)
	var ledger_title := Label.new()
	ledger_title.text = "BUSINESS ECONOMY LEDGER"
	ledger_title.add_theme_font_size_override("font_size", 16)
	box.add_child(ledger_title)
	economy_output = Label.new()
	economy_output.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(economy_output)
	_build_inventory_and_expenses(box)
	_refresh_economy_ledger()
	quote_output.text = "Enter project details and calculate a quotation."
	contract_status.text = "No contract accepted yet."

func _build_inventory_and_expenses(box: VBoxContainer) -> void:
	var inventory_title := Label.new()
	inventory_title.text = "HARDWARE SHOP & INVENTORY"
	inventory_title.add_theme_font_size_override("font_size", 16)
	box.add_child(inventory_title)
	inventory_picker = OptionButton.new()
	var inventory_names := [
		["tile_boxes", "Tile boxes"],
		["adhesive_bags", "Tile adhesive bags"],
		["grout_bags", "Grout bags"],
		["spacer_packs", "Tile spacer packs"],
		["leveling_clip_packs", "Tile levelling clip packs"],
		["waterproofing_units", "Waterproofing units"],
		["tools", "Tools & equipment"]
	]
	for item in inventory_names:
		inventory_picker.add_item(item[1])
		inventory_picker.set_item_metadata(inventory_picker.item_count - 1, item[0])
	box.add_child(inventory_picker)
	inventory_quantity = SpinBox.new()
	inventory_quantity.min_value = 1
	inventory_quantity.max_value = 10000
	inventory_quantity.value = 1
	inventory_quantity.prefix = "Qty "
	box.add_child(inventory_quantity)
	inventory_unit_cost = SpinBox.new()
	inventory_unit_cost.min_value = 0
	inventory_unit_cost.max_value = 100000000
	inventory_unit_cost.step = 100
	inventory_unit_cost.value = 5000
	inventory_unit_cost.prefix = "₦ per unit "
	box.add_child(inventory_unit_cost)
	var purchase_button := Button.new()
	purchase_button.text = "PURCHASE & ADD TO STOCK"
	purchase_button.pressed.connect(_purchase_inventory)
	box.add_child(purchase_button)
	inventory_output = Label.new()
	inventory_output.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(inventory_output)
	var supply_title := Label.new()
	supply_title.text = "SUPPLIERS & PURCHASE ORDERS"
	supply_title.add_theme_font_size_override("font_size", 16)
	box.add_child(supply_title)
	supplier_picker = OptionButton.new()
	for supplier in business_sim.suppliers:
		supplier_picker.add_item(str(supplier.get("name", "Supplier")))
	box.add_child(supplier_picker)
	game_day_input = SpinBox.new()
	game_day_input.min_value = 0
	game_day_input.max_value = 99999
	game_day_input.value = 1
	game_day_input.prefix = "Game day "
	box.add_child(game_day_input)
	var supplier_order_button := Button.new()
	supplier_order_button.text = "ORDER SELECTED STOCK FROM SUPPLIER"
	supplier_order_button.pressed.connect(_place_supplier_order)
	box.add_child(supplier_order_button)
	var delivery_button := Button.new()
	delivery_button.text = "CHECK & RECEIVE DUE DELIVERIES"
	delivery_button.pressed.connect(_receive_supplier_deliveries)
	box.add_child(delivery_button)
	var workforce_title := Label.new()
	workforce_title.text = "WORKFORCE & SKILLS"
	workforce_title.add_theme_font_size_override("font_size", 16)
	box.add_child(workforce_title)
	worker_role_input = LineEdit.new()
	worker_role_input.placeholder_text = "Role (e.g. Apprentice / Tiler)"
	box.add_child(worker_role_input)
	var hire_button := Button.new()
	hire_button.text = "HIRE NAMED WORKER"
	hire_button.pressed.connect(_hire_worker)
	box.add_child(hire_button)
	var train_button := Button.new()
	train_button.text = "TRAIN SELECTED WORKER (+50 XP)"
	train_button.pressed.connect(_train_worker)
	box.add_child(train_button)
	var expense_title := Label.new()
	expense_title.text = "EXPENSES & STAFF PAYROLL"
	expense_title.add_theme_font_size_override("font_size", 16)
	box.add_child(expense_title)
	expense_category_picker = OptionButton.new()
	for category in ["Fuel & transport", "Equipment maintenance", "Site preparation", "Utilities", "Marketing", "Other operating cost"]:
		expense_category_picker.add_item(category)
	box.add_child(expense_category_picker)
	expense_amount = SpinBox.new()
	expense_amount.min_value = 1
	expense_amount.max_value = 100000000
	expense_amount.step = 100
	expense_amount.value = 5000
	expense_amount.prefix = "₦ "
	box.add_child(expense_amount)
	expense_note = LineEdit.new()
	expense_note.placeholder_text = "Expense note (optional)"
	box.add_child(expense_note)
	var expense_button := Button.new()
	expense_button.text = "RECORD BUSINESS EXPENSE"
	expense_button.pressed.connect(_record_business_expense)
	box.add_child(expense_button)
	worker_name = LineEdit.new()
	worker_name.placeholder_text = "Worker / apprentice name"
	box.add_child(worker_name)
	worker_pay = SpinBox.new()
	worker_pay.min_value = 1
	worker_pay.max_value = 100000000
	worker_pay.step = 100
	worker_pay.value = 15000
	worker_pay.prefix = "₦ payroll "
	box.add_child(worker_pay)
	var payroll_button := Button.new()
	payroll_button.text = "PAY WORKER"
	payroll_button.pressed.connect(_pay_worker)
	box.add_child(payroll_button)
	business_activity_output = Label.new()
	business_activity_output.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(business_activity_output)
	_refresh_business_outputs()

func _place_supplier_order() -> void:
	business_sim.cash = simulated_cash
	var item_key := str(inventory_picker.get_item_metadata(inventory_picker.selected))
	var supplier_name := supplier_picker.get_item_text(supplier_picker.selected)
	var result: Dictionary = business_sim.place_supplier_order(supplier_name, item_key, int(inventory_quantity.value), inventory_unit_cost.value, int(game_day_input.value))
	business_activity_output.text = str(result.get("message", "Order failed."))
	if bool(result.get("ok", false)):
		simulated_cash = business_sim.cash
	_refresh_business_outputs()
	_refresh_economy_ledger()

func _receive_supplier_deliveries() -> void:
	var count: int = business_sim.receive_due_orders(int(game_day_input.value))
	business_activity_output.text = "%d supplier order(s) received on game day %d." % [count, int(game_day_input.value)]
	_refresh_business_outputs()

func _hire_worker() -> void:
	var result: Dictionary = business_sim.hire_worker(worker_name.text, worker_role_input.text, 1, worker_pay.value)
	business_activity_output.text = str(result.get("message", "Hiring failed."))
	if bool(result.get("ok", false)):
		worker_name.clear()
		worker_role_input.clear()
	_refresh_business_outputs()

func _train_worker() -> void:
	var result: Dictionary = business_sim.train_worker(worker_name.text, 50)
	business_activity_output.text = str(result.get("message", "Training failed."))
	_refresh_business_outputs()

func _purchase_inventory() -> void:
	business_sim.cash = simulated_cash
	var item_key := str(inventory_picker.get_item_metadata(inventory_picker.selected))
	var result: Dictionary = business_sim.buy_stock(item_key, int(inventory_quantity.value), inventory_unit_cost.value)
	business_activity_output.text = str(result.get("message", "Purchase failed."))
	if bool(result.get("ok", false)):
		simulated_cash = business_sim.cash
	_refresh_business_outputs()
	_refresh_economy_ledger()

func _record_business_expense() -> void:
	business_sim.cash = simulated_cash
	var result: Dictionary = business_sim.record_expense(expense_category_picker.get_item_text(expense_category_picker.selected), expense_amount.value, expense_note.text)
	business_activity_output.text = str(result.get("message", "Expense failed."))
	if bool(result.get("ok", false)):
		simulated_cash = business_sim.cash
		expense_note.clear()
	_refresh_business_outputs()
	_refresh_economy_ledger()

func _pay_worker() -> void:
	business_sim.cash = simulated_cash
	var result: Dictionary = business_sim.pay_worker(worker_name.text, worker_pay.value)
	business_activity_output.text = str(result.get("message", "Payroll failed."))
	if bool(result.get("ok", false)):
		simulated_cash = business_sim.cash
		worker_name.clear()
	_refresh_business_outputs()
	_refresh_economy_ledger()

func _refresh_business_outputs() -> void:
	business_sim.cash = simulated_cash
	business_sim.save_state(_business_save_path())
	if inventory_output != null:
		inventory_output.text = business_sim.inventory_summary() + "\n\nLOW-STOCK ALERTS\n" + ("\n".join(business_sim.inventory_reorder_alerts()) if not business_sim.inventory_reorder_alerts().is_empty() else "No low-stock alerts.")
	if business_activity_output != null:
		business_activity_output.text = business_sim.financial_summary()

func _add_business_input(parent: VBoxContainer, caption: String, key: String, initial: float, minimum: float, maximum: float) -> void:
	var label := Label.new()
	label.text = caption
	parent.add_child(label)
	var field := SpinBox.new()
	field.min_value = minimum
	field.max_value = maximum
	field.step = 1.0
	field.value = initial
	field.custom_minimum_size.x = 320
	parent.add_child(field)
	business_inputs[key] = field

func _money(value: float) -> String:
	return "₦" + String.num(value, 2).replace(",", "")

func _calculate_project_quote() -> void:
	if contract_accepted:
		contract_status.text = "An active contract is locked. Complete or close this job before preparing another quotation."
		return
	var area: float = business_inputs["area"].value
	var customer_name := customer_name_input.text.strip_edges()
	if customer_name.is_empty():
		customer_name = "Walk-in Customer"
	var quote: Dictionary = business_sim.calculate_quote({
		"area_m2": area,
		"waste_percent": business_inputs["waste"].value,
		"tile_price_m2": business_inputs["tile_price"].value,
		"adhesive_coverage_m2": business_inputs["adhesive_coverage"].value,
		"adhesive_bag_price": business_inputs["adhesive_price"].value,
		"tile_width_mm": business_inputs["tile_width"].value,
		"tile_height_mm": business_inputs["tile_height"].value,
		"joint_width_mm": business_inputs["joint_width"].value,
		"grout_depth_mm": business_inputs["grout_depth"].value,
		"grout_bag_kg": business_inputs["grout_bag_kg"].value,
		"grout_bag_price": business_inputs["grout_bag_price"].value,
		"labour_per_m2": business_inputs["labour_rate"].value,
		"transport": business_inputs["transport"].value,
		"overhead_percent": business_inputs["overhead"].value,
		"profit_percent": business_inputs["margin"].value
	})
	current_quote = float(quote["quotation"])
	contract_cost = float(quote["cost_total"])
	var budget: float = business_inputs["budget"].value
	quote_output.text = "CUSTOMER QUOTATION\nClient: %s\nClient profile: %s\nProperty: %s\nMeasured area: %.2f m² | Tile order incl. waste: %.2f m²\nTiles: %s\nAdhesive: %d bags — %s\nGrout: %.2f kg / %d bags — %s\nLabour: %s\nTransport: %s\nOverhead: %s\nTarget profit: %s\nTOTAL QUOTATION: %s\nCustomer budget: %s\n%s" % [customer_name, customer_type_picker.get_item_text(customer_type_picker.selected), property_type_picker.get_item_text(property_type_picker.selected), area, float(quote["tile_order_m2"]), _money(float(quote["tile_cost"])), int(quote["adhesive_bags"]), _money(float(quote["adhesive_cost"])), float(quote["grout_kg"]), int(quote["grout_bags"]), _money(float(quote["grout_cost"])), _money(float(quote["labour_cost"])), _money(float(quote["transport_cost"])), _money(float(quote["overhead_cost"])), _money(float(quote["profit"])), _money(current_quote), _money(budget), "Within budget." if current_quote <= budget else "Above budget — negotiate scope, materials or price."]
	contract_status.text = "Quotation prepared. Discuss terms with the customer before accepting."

func _accept_project_contract() -> void:
	if installed >= GRID_X * GRID_Z:
		contract_status.text = "The training floor is already complete. Reset the training project before accepting a new simulated contract."
		return
	if current_quote <= 0.0:
		contract_status.text = "Calculate the quotation first."
		return
	var budget: float = business_inputs["budget"].value
	if current_quote > budget:
		contract_status.text = "CUSTOMER DECLINED: quotation exceeds the stated budget. Revise the proposal or negotiate."
		return
	if contract_accepted:
		contract_status.text = "This contract has already been accepted."
		return
	if simulated_cash < contract_cost:
		contract_status.text = "WORKING CAPITAL WARNING: available cash is below estimated project cost. Secure more capital, reduce scope or negotiate supplier credit before accepting."
		return
	contract_accepted = true
	contract_revenue = current_quote
	accepted_customer = customer_name_input.text.strip_edges()
	if accepted_customer.is_empty():
		accepted_customer = "Walk-in Customer"
	var deposit_rate: float = business_inputs["deposit"].value / 100.0
	var deposit_due := contract_revenue * deposit_rate
	business_sim.cash = simulated_cash
	var cost_result: Dictionary = business_sim.record_expense("Project cost reservation", contract_cost, "Contract TC-%d" % contract_reference)
	if not bool(cost_result.get("ok", false)):
		contract_accepted = false
		contract_status.text = "Could not reserve project costs: " + str(cost_result.get("message", "Unknown error"))
		return
	if deposit_due > 0.0:
		business_sim.receive_income("Customer contract deposit", deposit_due)
	simulated_cash = business_sim.cash
	contract_reference += 1
	contract_status.text = "CONTRACT TC-%d ACCEPTED\nCustomer: %s\nDeadline: %d game days\nDeposit received: %s\nProject costs reserved: %s\nBalance due after final inspection: %s\nStatus: ACTIVE." % [contract_reference - 1, accepted_customer, int(business_inputs["deadline"].value), _money(deposit_due), _money(contract_cost), _money(contract_revenue - deposit_due)]
	_refresh_business_outputs()
	_refresh_economy_ledger()

func _refresh_economy_ledger() -> void:
	if economy_output == null:
		return
	var expected_profit := contract_revenue - contract_cost
	economy_output.text = "Opening business cash: ₦250,000.00\nAvailable cash: %s\nActive customer: %s\nContract value: %s\nProject costs reserved: %s\nProjected contract profit: %s\nCompleted tiles: %d/64.\n%s\nAll figures are simulated game currency." % [_money(simulated_cash), accepted_customer if contract_accepted else "None", _money(contract_revenue), _money(contract_cost if contract_accepted else 0.0), _money(expected_profit if contract_accepted else 0.0), installed, business_sim.financial_summary()]

func _build_touch_controls(layer: CanvasLayer) -> void:
	MobileInputService.build_controls(layer, _select_tool, _use_selected_tool)

func _select_tool(tool_name: String) -> void:
	selected_tool = tool_name
	_refresh_hud()

func _refresh_hud() -> void:
	_refresh_mode_objective()
	hud_label.text = "Installed: %d/64   Swept: %d/64   Adhesive: %d/64" % [installed, swept_count, adhesive_count]
	status_label.text = "SELECTED TOOL: %s  |  %s" % [selected_tool, _tool_hint()]
	help_label.text = "FLOOR: Broom → Level → Trowel → Tile → Mallet → Spacers → Grout → Clean → Inspect.\nWALL: aim at the back wall; Level → Broom → Trowel → Tile → Align / Clip → Inspect → Grout.\nWASD move • Shift sprint • Mouse/right-side drag look • Left click/WORK interact • Esc release mouse"

func _tool_hint() -> String:
	match selected_tool:
		"BROOM":
			return "Sweep dust from the selected floor bay."
		"LEVEL":
			return "Inspect the substrate before applying adhesive."
		"TROWEL":
			return "Spread adhesive after sweeping the bay."
		"TILE":
			return "Place a tile onto a bay with fresh adhesive."
		"MALLET":
			return "Seat the tile and test hidden mortar coverage."
		"SPACER":
			return "Fit 3 mm spacers and establish consistent grout joints."
		"CLIP":
			return "Fit a levelling clip to reduce tile-edge lippage."
		"ALIGN":
			return "Fine-adjust the tile position to reduce alignment deviation."
		"INSPECT":
			return "Run the final floor inspection and approve project handover."
		"CUT":
			return "Cut the placed tile to the width selected in CUT WIDTH (mm)."
		"GROUT":
			return "Fill the installed tile joints with grout."
		"CLEAN":
			return "Clean grout haze from the tile face after the simulated set period."
	return ""

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1: selected_tool = "BROOM"
			KEY_2: selected_tool = "LEVEL"
			KEY_3: selected_tool = "TROWEL"
			KEY_4: selected_tool = "TILE"
			KEY_5: selected_tool = "MALLET"
			KEY_6: selected_tool = "SPACER"
			KEY_7: selected_tool = "CLIP"
			KEY_8: selected_tool = "ALIGN"
			KEY_9: selected_tool = "INSPECT"
			KEY_0: selected_tool = "CUT"
			KEY_G: selected_tool = "GROUT"
			KEY_C: selected_tool = "CLEAN"
			KEY_ESCAPE:
				mouse_captured = false
				Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		_refresh_hud()
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_RIGHT and event.pressed:
			mouse_captured = true
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		elif event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			if mouse_captured:
				_use_selected_tool()
			else:
				mouse_captured = true
				Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	if event is InputEventMouseMotion and mouse_captured and is_instance_valid(player_controller):
		player_controller.call("rotate_camera", event.relative, 0.0025)
	if event is InputEventScreenDrag and event.position.x > get_viewport().get_visible_rect().size.x * 0.35 and is_instance_valid(player_controller):
		player_controller.call("rotate_camera", event.relative, 0.004)


func _process(delta: float) -> void:
	autosave_elapsed += delta
	if autosave_elapsed >= 8.0:
		autosave_elapsed = 0.0
		_save_game_progress()

func _save_game_progress() -> void:
	var bays: Array[Dictionary] = []
	for bay in tile_nodes:
		bays.append({
			"swept": bool(bay.get_meta("swept", false)),
			"adhesive": bool(bay.get_meta("adhesive", false)),
			"tile_placed": bool(bay.get_meta("tile_placed", false)),
			"installed": bool(bay.get_meta("installed", false)),
			"coverage": int(bay.get_meta("coverage", 0)),
			"coverage_rework_attempts": int(bay.get_meta("coverage_rework_attempts", 0)),
			"level_checked": bool(bay.get_meta("level_checked", false)),
			"level_ok": bool(bay.get_meta("level_ok", false)),
			"alignment_deviation_mm": float(bay.get_meta("alignment_deviation_mm", 0.0)),
			"joint_deviation_mm": float(bay.get_meta("joint_deviation_mm", 0.0)),
			"joint_width_mm": float(bay.get_meta("joint_width_mm", 0.0)),
			"spacers_inserted": bool(bay.get_meta("spacers_inserted", false)),
			"levelling_clip_fitted": bool(bay.get_meta("levelling_clip_fitted", false)),
			"lippage_mm": float(bay.get_meta("lippage_mm", 0.0)),
			"tile_cut": bool(bay.get_meta("tile_cut", false)),
			"cut_width_mm": float(bay.get_meta("cut_width_mm", 0.0)),
			"offcut_width_mm": float(bay.get_meta("offcut_width_mm", 0.0)),
			"cut_waste_m2": float(bay.get_meta("cut_waste_m2", 0.0)),
			"cut_edge_deviation_mm": float(bay.get_meta("cut_edge_deviation_mm", 0.0)),
			"grout_applied": bool(bay.get_meta("grout_applied", false)),
			"grout_cleaned": bool(bay.get_meta("grout_cleaned", false)),
			"grout_joint_width_mm": float(bay.get_meta("grout_joint_width_mm", 0.0)),
			"grout_depth_mm": float(bay.get_meta("grout_depth_mm", 0.0)),
			"grid_x": int(bay.get_meta("grid_x", 0)),
			"grid_z": int(bay.get_meta("grid_z", 0))
		})
	var data := {
		"bays": bays,
		"installed": installed,
		"swept_count": swept_count,
		"adhesive_count": adhesive_count,
		"selected_tool": selected_tool,
		"environment": construction_sim.environment,
		"material": construction_sim.material,
		"pattern": construction_sim.pattern,
		"current_mode": current_mode,
		"contract_accepted": contract_accepted,
		"contract_revenue": contract_revenue,
		"contract_cost": contract_cost,
		"accepted_customer": accepted_customer,
		"contract_reference": contract_reference,
		"career_training_rewarded": career_training_rewarded
	}
	if is_instance_valid(player):
		data["player_position"] = player.position
		data["player_rotation"] = player.rotation
	GameplaySaveService.save_session(data, current_mode)

func _load_game_progress() -> void:
	var saved_data: Dictionary = GameplaySaveService.load_session(current_mode)
	if saved_data.is_empty():
		return
	var saved_bays: Array = saved_data.get("bays", [])
	if saved_bays.size() != tile_nodes.size():
		return
	installed = 0
	swept_count = 0
	adhesive_count = 0
	for i in tile_nodes.size():
		var bay: MeshInstance3D = tile_nodes[i]
		var saved: Dictionary = saved_bays[i]
		for key in ["swept", "adhesive", "tile_placed", "installed", "coverage", "coverage_rework_attempts", "level_checked", "level_ok", "alignment_deviation_mm", "joint_deviation_mm", "joint_width_mm", "spacers_inserted", "levelling_clip_fitted", "lippage_mm", "tile_cut", "cut_width_mm", "offcut_width_mm", "cut_waste_m2", "cut_edge_deviation_mm", "grout_applied", "grout_cleaned", "grout_joint_width_mm", "grout_depth_mm"]:
			bay.set_meta(key, saved.get(key, 0 if key in ["coverage", "coverage_rework_attempts"] else false))
		if bay.get_meta("swept", false):
			swept_count += 1
		if bay.get_meta("adhesive", false):
			adhesive_count += 1
		if bool(bay.get_meta("tile_cut", false)):
			var saved_width := float(bay.get_meta("cut_width_mm", 720.0))
			if bay.mesh is BoxMesh:
				var saved_mesh := bay.mesh as BoxMesh
				saved_mesh.size.x = saved_width / 1000.0 - JOINT
			bay.position.x = (float(bay.get_meta("grid_x")) - 3.5) * TILE_SIZE - (TILE_SIZE - saved_width / 1000.0) / 2.0
		if bay.get_meta("installed", false):
			installed += 1
			var x: int = bay.get_meta("grid_x")
			var z: int = bay.get_meta("grid_z")
			bay.material_override = _selected_tile_material(x, z)
			_apply_tile_pattern_transform(bay, x, z)
			bay.position.y = 0.045
		elif bay.get_meta("tile_placed", false):
			bay.position.y = 0.045
		else:
			bay.position.y = 0.015
	selected_tool = str(saved_data.get("selected_tool", "BROOM"))
	contract_accepted = bool(saved_data.get("contract_accepted", false))
	contract_revenue = float(saved_data.get("contract_revenue", 0.0))
	contract_cost = float(saved_data.get("contract_cost", 0.0))
	accepted_customer = str(saved_data.get("accepted_customer", ""))
	contract_reference = int(saved_data.get("contract_reference", 1001))
	career_training_rewarded = bool(saved_data.get("career_training_rewarded", false))

func _get_target_bay() -> MeshInstance3D:
	return TileTargetingService.get_target_bay(camera, player, get_world_3d(), tile_nodes, GRID_X, GRID_Z, TILE_SIZE)

func _use_selected_tool() -> void:
	if is_instance_valid(wall_tiling) and bool(wall_tiling.call("try_use", camera, player, selected_tool)):
		_refresh_hud()
		_save_game_progress()
		return
	var bay := _get_target_bay()
	if bay == null:
		status_label.text = "Aim at a floor bay inside the training area."
		return
	match selected_tool:
		"BROOM":
			_sweep_bay(bay)
		"LEVEL":
			_inspect_level(bay)
		"TROWEL":
			_apply_adhesive(bay)
		"TILE":
			_place_tile(bay)
		"MALLET":
			_seat_tile(bay)
		"SPACER":
			var spacer_result: Dictionary = TilePrecisionService.insert_spacers(bay)
			status_label.text = str(spacer_result.get("message", "Spacer fitting failed."))
		"CLIP":
			var clip_result: Dictionary = TilePrecisionService.apply_leveling_clip(bay)
			status_label.text = str(clip_result.get("message", "Levelling clip failed."))
		"ALIGN":
			var alignment_result: Dictionary = TilePrecisionService.correct_alignment(bay)
			status_label.text = str(alignment_result.get("message", "Alignment correction failed."))
		"INSPECT":
			_run_final_inspection()
		"GROUT":
			_apply_grout(bay)
		"CLEAN":
			_clean_grout(bay)
		"CUT":
			_cut_tile(bay)
	_refresh_hud()
	_save_game_progress()

func _sweep_bay(bay: MeshInstance3D) -> void:
	var result: Dictionary = TilingWorkflowService.sweep(bay)
	status_label.text = str(result.get("message", "Sweep failed."))
	if not bool(result.get("ok", false)):
		return
	swept_count += 1
	bay.material_override = _make_surface_material(Color("#8f8d82"))

func _inspect_level(bay: MeshInstance3D) -> void:
	var result: Dictionary = TilingWorkflowService.inspect_level(bay)
	status_label.text = str(result.get("message", "Level inspection failed."))

func _apply_adhesive(bay: MeshInstance3D) -> void:
	var result: Dictionary = TilingWorkflowService.apply_adhesive(bay)
	status_label.text = str(result.get("message", "Adhesive application failed."))
	if not bool(result.get("ok", false)):
		return
	if bool(result.get("added", false)):
		adhesive_count += 1
	bay.material_override = _make_surface_material(Color("#b7a27f"))

func _place_tile(bay: MeshInstance3D) -> void:
	var result: Dictionary = TilingWorkflowService.place_tile(bay)
	status_label.text = str(result.get("message", "Tile placement failed."))
	if not bool(result.get("ok", false)):
		return
	var x: int = bay.get_meta("grid_x")
	var z: int = bay.get_meta("grid_z")
	bay.set_meta("alignment_deviation_mm", 0.2 + float((x * 2 + z) % 5) * 0.1)
	bay.set_meta("joint_deviation_mm", 0.2 + float((x + z * 3) % 4) * 0.1)
	bay.set_meta("lippage_mm", 0.5 + float((x * 3 + z) % 5) * 0.2)
	bay.material_override = tile_materials[0]
	bay.position.y = 0.045

func _apply_grout(bay: MeshInstance3D) -> void:
	var spacer_width := float(bay.get_meta("joint_width_mm", 3.0))
	var result: Dictionary = GroutWorkflowService.apply_grout(bay, spacer_width, 8.0)
	status_label.text = str(result.get("message", "Grouting failed."))
	if bool(result.get("ok", false)):
		bay.set_meta("grout_colour", "Cement Grey")
		_save_game_progress()

func _clean_grout(bay: MeshInstance3D) -> void:
	var result: Dictionary = GroutWorkflowService.clean_grout(bay)
	status_label.text = str(result.get("message", "Cleaning failed."))
	if bool(result.get("ok", false)):
		_save_game_progress()

func _cut_tile(bay: MeshInstance3D) -> void:
	var width_mm := float(cut_width_input.value) if is_instance_valid(cut_width_input) else 300.0
	var result: Dictionary = TileCuttingService.cut_tile(bay, width_mm)
	status_label.text = str(result.get("message", "Tile cutting failed."))
	if not bool(result.get("ok", false)):
		return
	if bay.mesh is BoxMesh:
		var tile_mesh := bay.mesh as BoxMesh
		tile_mesh.size.x = width_mm / 1000.0 - JOINT
		bay.position.x = (float(bay.get_meta("grid_x")) - 3.5) * TILE_SIZE - (TILE_SIZE - width_mm / 1000.0) / 2.0

func _seat_tile(bay: MeshInstance3D) -> void:
	var result: Dictionary = TilingWorkflowService.seat_tile(bay)
	status_label.text = str(result.get("message", "Tile seating failed."))
	if not bool(result.get("ok", false)):
		return
	var coverage := int(result.get("coverage", 0))
	if not bool(result.get("installed", false)):
		bay.position.y = 0.015
		bay.material_override = _make_surface_material(Color("#c58b45"))
		return
	var x: int = bay.get_meta("grid_x")
	var z: int = bay.get_meta("grid_z")
	installed += 1
	bay.material_override = _selected_tile_material(x, z)
	_apply_tile_pattern_transform(bay, x, z)
	bay.set_meta("finish_material", construction_sim.material)
	bay.set_meta("laying_pattern", construction_sim.pattern)
	var inspection: Dictionary = QualityInspectionService.assess_bay(bay)
	var quality_message := str(inspection.get("message", "Quality assessment unavailable."))
	if not bool(inspection.get("passed", false)):
		var issues: Array = inspection.get("issues", [])
		if not issues.is_empty():
			quality_message += " Issues: " + ", ".join(PackedStringArray(issues))
	status_label.text = "SOLID SEAT — %d%% coverage. %s / %s. %s" % [coverage, construction_sim.material, construction_sim.pattern, quality_message]
	if installed == GRID_X * GRID_Z:
		status_label.text = "All 64 tiles installed. Select INSPECT for final quality approval."
		_save_game_progress()

func _run_final_inspection() -> void:
	var result: Dictionary = FloorQualityService.inspect_floor(tile_nodes, GRID_X * GRID_Z)
	status_label.text = str(result.get("message", "Final floor inspection unavailable."))
	if not bool(result.get("passed", false)):
		status_label.text += " Correct failed bays using ALIGN, SPACER or CLIP, then inspect again."
		return
	status_label.text += " Training floor approved for handover."
	if current_mode == "CAREER" and not career_training_rewarded:
		construction_sim.career_xp += 100
		construction_sim.reputation += 5
		construction_sim.call("_update_career")
		construction_sim.save_state(_construction_save_path())
		career_training_rewarded = true
		status_label.text += " Career reward: +100 XP and +5 reputation."
	if contract_accepted:
		var deposit_rate: float = business_inputs["deposit"].value / 100.0
		var final_balance := contract_revenue * (1.0 - deposit_rate)
		business_sim.cash = simulated_cash
		if final_balance > 0.0:
			business_sim.receive_income("Customer final contract payment", final_balance)
		simulated_cash = business_sim.cash
		contract_accepted = false
		contract_status.text = "PROJECT COMPLETED & TRAINING INSPECTION PASSED\nCustomer: %s\nFinal payment received: %s\nContract closed. This is a training simulation, not a real customer transaction." % [accepted_customer, _money(final_balance)]
		contract_revenue = 0.0
		contract_cost = 0.0
		accepted_customer = ""
		_refresh_business_outputs()
		_refresh_economy_ledger()
	_save_game_progress()

func _selected_tile_material(x: int, z: int) -> Material:
	var palette := {
		"Ceramic": [Color("#d9d2c6"), Color("#c9c0b2"), Color("#e7e0d4")],
		"Porcelain": [Color("#e4e5e3"), Color("#cbd2d3"), Color("#f1f0eb")],
		"Marble": [Color("#e8e3d9"), Color("#b9b9b4"), Color("#d8d1c5")],
		"Granite": [Color("#777c7d"), Color("#96928a"), Color("#5d6265")],
		"Mosaic": [Color("#7ca9a4"), Color("#c5a36f"), Color("#8d9bb1")],
		"Terrazzo": [Color("#d4c9b7"), Color("#b9c3bd"), Color("#d7d8d2")],
		"Natural Stone": [Color("#a99a82"), Color("#8d897d"), Color("#c0b39c")]
	}
	var colours: Array = palette.get(construction_sim.material, palette["Ceramic"])
	var mat := StandardMaterial3D.new()
	mat.albedo_color = colours[(x * 3 + z) % colours.size()]
	mat.roughness = 0.32 if construction_sim.material in ["Marble", "Granite"] else 0.58
	return mat

func _apply_tile_pattern_transform(tile: MeshInstance3D, x: int, z: int) -> void:
	TilePatternService.apply_layout(tile, x, z, TILE_SIZE, construction_sim.pattern)

func _make_surface_material(colour: Color) -> Material:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = colour
	mat.roughness = 0.88
	return mat

## The ADEVERSE website can provide the signed-in Supabase access token at runtime.
## Never hard-code or save a user's access token in the game project.
func configure_ai_session(access_token: String) -> void:
	ai_access_token = access_token.strip_edges()

func clear_ai_session() -> void:
	ai_access_token = ""

func _ask_ai_mentor() -> void:
	if ai_request_pending:
		coach_label.text = "TILECRAFT AI: Please wait for the current reply."
		return
	var context := {"installed": installed, "swept": swept_count, "adhesive": adhesive_count, "selected_tool": selected_tool}
	var question := ai_question_input.text.strip_edges()
	var role := ai_role_picker.get_item_text(ai_role_picker.selected)
	if question.is_empty():
		question = "What should I do next on this training site?"
	ai_question_input.clear()
	if ai_access_token.is_empty():
		coach_label.text = role.to_upper() + " (OFFLINE MENTOR): " + coach.answer_role(role, question, context) + "\nSign in through ADEVERSE to enable live AI chat."
		return
	var headers := PackedStringArray([
		"Content-Type: application/json",
		"Authorization: Bearer " + ai_access_token
	])
	var payload := {
		"message": question,
		"role": role,
		"game_state": context
	}
	ai_request_pending = true
	coach_label.text = role.to_upper() + ": Thinking..."
	var error := ai_http.request(AI_GATEWAY_URL, headers, HTTPClient.METHOD_POST, JSON.stringify(payload))
	if error != OK:
		ai_request_pending = false
		coach_label.text = "TILECRAFT AI: Could not start the request. Offline mentor remains available."

func _on_ai_request_completed(result: int, response_code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	ai_request_pending = false
	if result != HTTPRequest.RESULT_SUCCESS or response_code < 200 or response_code >= 300:
		coach_label.text = "TILECRAFT AI: Live service unavailable (%d). Check your sign-in or connection; try again later." % response_code
		return
	var response_text := body.get_string_from_utf8()
	var final_answer := ""
	for raw_line in response_text.split("\n"):
		var parsed: Variant = JSON.parse_string(raw_line)
		if parsed is Dictionary and parsed.get("type") == "done":
			final_answer = str(parsed.get("answer", ""))
	if final_answer.is_empty():
		coach_label.text = "TILECRAFT AI: The service returned an unreadable reply. Offline mentor remains available."
	else:
		coach_label.text = final_answer



func _refresh_environment_brief() -> void:
	if not is_instance_valid(environment_brief_label):
		return
	var brief: Dictionary = construction_sim.get_environment_brief()
	var checks: Array = brief.get("checks", [])
	var checklist := ""
	for item in checks:
		checklist += "\n• " + str(item)
	environment_brief_label.text = "SITE BRIEF — %s\n%s\nQUALITY CHECKS:%s\nSAFETY: %s" % [construction_sim.environment.to_upper(), brief.get("focus", ""), checklist, brief.get("risk", "Work safely and follow product instructions.")]

func _build_construction_desk(layer: CanvasLayer) -> void:
	var panel := PanelContainer.new()
	construction_desk_panel = panel
	panel.position = Vector2(860, 18)
	panel.custom_minimum_size = Vector2(390, 560)
	layer.add_child(panel)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(370, 540)
	panel.add_child(scroll)
	var box := VBoxContainer.new()
	box.custom_minimum_size.x = 360
	scroll.add_child(box)
	var heading := Label.new()
	heading.text = "PRO CONSTRUCTION CENTRE"
	heading.add_theme_font_size_override("font_size", 18)
	box.add_child(heading)
	var environment_picker := OptionButton.new()
	environment_picker_ref = environment_picker
	for item in ConstructionSim.ENVIRONMENTS:
		environment_picker.add_item(item)
	box.add_child(environment_picker)
	environment_picker.item_selected.connect(func(index: int):
		var result: Dictionary = construction_sim.select_environment(environment_picker.get_item_text(index))
		_apply_environment_visuals()
		_refresh_environment_brief()
		_show_construction_result(result)
	)
	environment_brief_label = Label.new()
	environment_brief_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(environment_brief_label)
	_refresh_environment_brief()
	var finish_picker := OptionButton.new()
	for item in ConstructionSim.MATERIALS:
		finish_picker.add_item(item)
	box.add_child(finish_picker)
	var pattern_picker := OptionButton.new()
	for item in ConstructionSim.PATTERNS:
		pattern_picker.add_item(item)
	box.add_child(pattern_picker)
	var select_finish_button := Button.new()
	select_finish_button.text = "APPLY TILE MATERIAL & PATTERN"
	select_finish_button.pressed.connect(func():
		_show_construction_result(construction_sim.select_finish(finish_picker.get_item_text(finish_picker.selected), pattern_picker.get_item_text(pattern_picker.selected)))
	)
	box.add_child(select_finish_button)
	_add_construction_action(box, "1 • PREPARE / LEVEL / PRIME SURFACE", func(): return construction_sim.prepare_surface(true, 2.0, true))
	_add_construction_action(box, "2 • WATERPROOFING INSPECTION", func(): return construction_sim.apply_waterproofing(2, 100.0, true, true))
	_add_construction_action(box, "3 • MOISTURE TEST (3%)", func(): return construction_sim.record_moisture_test(3.0))
	_add_construction_action(box, "4 • MIX ADHESIVE (30% RATIO)", func(): return construction_sim.mix_adhesive(0.30, 60.0))
	_add_construction_action(box, "5 • PLACE TILE + SPACERS + CLIPS", func(): return construction_sim.place_tile(96.0, true, true, 0.4))
	_add_construction_action(box, "6 • RECORD PRECISION L-CUT", func(): return construction_sim.record_tile_cut("L-cut", 95.0, true))
	_add_construction_action(box, "7 • GROUT & CLEAN HAZE", func(): return construction_sim.finish_grout(98.0, true, true))
	_add_construction_action(box, "8 • PROFESSIONAL SITE INSPECTION", func(): return construction_sim.inspect_project(true, true, true, 100.0))
	construction_status = Label.new()
	construction_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	construction_status.text = "Choose an environment, then complete the workflow in order. Training actions use sample readings; real work must follow product data sheets and site codes."
	box.add_child(construction_status)

	construction_career_label = Label.new()
	construction_career_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	construction_career_label.text = "CAREER: %s | XP: %d | REPUTATION: %d\nActive projects: %d | Completed projects: %d" % [construction_sim.career_level, construction_sim.career_xp, construction_sim.reputation, construction_sim.active_contracts.size(), construction_sim.completed_contracts.size()]
	box.add_child(construction_career_label)

	# Advanced practical stations: adhesive mixer, trowel, cutting safety and quantity take-off.
	var station_title := Label.new()
	station_title.text = "ADVANCED PRACTICAL STATIONS"
	station_title.add_theme_font_size_override("font_size", 16)
	box.add_child(station_title)
	var powder_input := SpinBox.new()
	powder_input.min_value = 1
	powder_input.max_value = 100
	powder_input.value = 20
	powder_input.prefix = "Powder kg "
	box.add_child(powder_input)
	var water_input := SpinBox.new()
	water_input.min_value = 0.2
	water_input.max_value = 40
	water_input.step = 0.1
	water_input.value = 6
	water_input.prefix = "Water L "
	box.add_child(water_input)
	var measure_button := Button.new()
	measure_button.text = "MEASURE ADHESIVE COMPONENTS"
	measure_button.pressed.connect(func(): _show_construction_result(construction_sim.measure_adhesive_components(powder_input.value, water_input.value)))
	box.add_child(measure_button)
	var mixing_time_input := SpinBox.new()
	mixing_time_input.min_value = 30
	mixing_time_input.max_value = 900
	mixing_time_input.value = 180
	mixing_time_input.prefix = "Mixing seconds "
	box.add_child(mixing_time_input)
	var correct_speed_check := CheckBox.new()
	correct_speed_check.text = "Mixer speed matches product instructions"
	correct_speed_check.button_pressed = true
	box.add_child(correct_speed_check)
	var mix_button := Button.new()
	mix_button.text = "MIX MEASURED ADHESIVE WITH PADDLE"
	mix_button.pressed.connect(func(): _show_construction_result(construction_sim.mix_with_paddle(mixing_time_input.value, correct_speed_check.button_pressed)))
	box.add_child(mix_button)
	var slake_button := Button.new()
	slake_button.text = "SLAKE 10 MIN + REMIX"
	slake_button.pressed.connect(func(): _show_construction_result(construction_sim.slake_and_remix(10.0, 60.0)))
	box.add_child(slake_button)
	var notch_picker := OptionButton.new()
	for notch in ["6 mm square", "8 mm square", "10 mm square", "12 mm square", "U-notch", "V-notch"]:
		notch_picker.add_item(notch)
	box.add_child(notch_picker)
	var back_butter_check := CheckBox.new()
	back_butter_check.text = "Back-butter tile where required"
	back_butter_check.button_pressed = true
	box.add_child(back_butter_check)
	var notch_button := Button.new()
	notch_button.text = "SET TROWEL NOTCH & BACK-BUTTER"
	notch_button.pressed.connect(func(): _show_construction_result(construction_sim.select_trowel_notch(notch_picker.get_item_text(notch_picker.selected), back_butter_check.button_pressed)))
	box.add_child(notch_button)
	var trowel_button := Button.new()
	trowel_button.text = "CHECK RIDGE COLLAPSE & 95% COVERAGE"
	trowel_button.pressed.connect(func(): _show_construction_result(construction_sim.validate_trowel_installation(0.36, 95.0, true)))
	box.add_child(trowel_button)
	var cut_tool_picker := OptionButton.new()
	for tool_name in ["Manual snap cutter", "Wet tile saw", "Angle grinder"]:
		cut_tool_picker.add_item(tool_name)
	box.add_child(cut_tool_picker)
	var cut_safety_button := Button.new()
	cut_safety_button.text = "RUN CUTTING-STATION SAFETY CHECK"
	cut_safety_button.pressed.connect(func(): _show_construction_result(construction_sim.prepare_cutting_station(cut_tool_picker.get_item_text(cut_tool_picker.selected), true, true, true, true)))
	box.add_child(cut_safety_button)

	var cut_type_picker := OptionButton.new()
	for cut_type in ["Straight", "L-cut", "U-cut", "Circle", "Notch"]:
		cut_type_picker.add_item(cut_type)
	box.add_child(cut_type_picker)
	var cut_width_input := SpinBox.new()
	cut_width_input.min_value = 1
	cut_width_input.max_value = 3000
	cut_width_input.value = 300
	cut_width_input.prefix = "Cut width mm "
	box.add_child(cut_width_input)
	var cut_height_input := SpinBox.new()
	cut_height_input.min_value = 1
	cut_height_input.max_value = 3000
	cut_height_input.value = 300
	cut_height_input.prefix = "Cut height mm "
	box.add_child(cut_height_input)
	var blade_speed_input := SpinBox.new()
	blade_speed_input.min_value = 500
	blade_speed_input.max_value = 20000
	blade_speed_input.value = 9000
	blade_speed_input.prefix = "Blade speed RPM "
	box.add_child(blade_speed_input)
	var edge_finish_check := CheckBox.new()
	edge_finish_check.text = "Cut edge finished and inspected"
	edge_finish_check.button_pressed = true
	box.add_child(edge_finish_check)
	var execute_cut_button := Button.new()
	execute_cut_button.text = "EXECUTE MEASURED TILE CUT"
	execute_cut_button.pressed.connect(func():
		_show_construction_result(construction_sim.execute_tile_cut(cut_type_picker.get_item_text(cut_type_picker.selected), 600.0, 600.0, cut_width_input.value, cut_height_input.value, blade_speed_input.value, edge_finish_check.button_pressed))
	)
	box.add_child(execute_cut_button)
	var takeoff_area := SpinBox.new()
	takeoff_area.min_value = 1
	takeoff_area.max_value = 100000
	takeoff_area.value = 24
	takeoff_area.prefix = "Floor area m² "
	box.add_child(takeoff_area)
	var takeoff_button := Button.new()
	takeoff_button.text = "CALCULATE TILE / ADHESIVE / GROUT TAKE-OFF"
	takeoff_button.pressed.connect(func():
		var result: Dictionary = construction_sim.estimate_material_quantities(takeoff_area.value, 600.0, 600.0, 10.0, 4.0, 0.25)
		_show_construction_result(result)
		if result.get("ok", false):
			construction_status.text += "\nTiles incl. waste: %d | Adhesive bags: %d | Grout: %.1f kg" % [result["tile_count"], result["adhesive_bags"], result["grout_kg"]]
	)
	box.add_child(takeoff_button)
	var schedule_button := Button.new()
	schedule_button.text = "START 14-DAY PROJECT SCHEDULE"
	schedule_button.pressed.connect(func(): _show_construction_result(construction_sim.start_contract_schedule(14)))
	box.add_child(schedule_button)
	var milestone_button := Button.new()
	milestone_button.text = "RECORD SUBSTRATE PREPARATION MILESTONE"
	milestone_button.pressed.connect(func(): _show_construction_result(construction_sim.record_project_milestone("Substrate preparation")))
	box.add_child(milestone_button)
	var advance_day_button := Button.new()
	advance_day_button.text = "ADVANCE PROJECT BY 1 DAY"
	advance_day_button.pressed.connect(func(): _show_construction_result(construction_sim.advance_project_day(1)))
	box.add_child(advance_day_button)

	var project_heading := Label.new()
	project_heading.text = "CLIENT CONTRACT & PROJECT MANAGEMENT"
	project_heading.add_theme_font_size_override("font_size", 16)
	box.add_child(project_heading)
	var project_client_input := LineEdit.new()
	project_client_input.placeholder_text = "Client / company name"
	project_client_input.text = "Walk-in Client"
	box.add_child(project_client_input)
	var project_type_picker := OptionButton.new()
	for project_type in ["Bathroom renovation", "Kitchen flooring", "Office fit-out", "Commercial flooring", "Outdoor patio", "School facility", "Hospital facility", "Luxury residence"]:
		project_type_picker.add_item(project_type)
	box.add_child(project_type_picker)
	var project_area_input := SpinBox.new()
	project_area_input.min_value = 1
	project_area_input.max_value = 100000
	project_area_input.value = 24
	project_area_input.prefix = "Project area m² "
	box.add_child(project_area_input)
	var project_days_input := SpinBox.new()
	project_days_input.min_value = 1
	project_days_input.max_value = 365
	project_days_input.value = 14
	project_days_input.prefix = "Deadline days "
	box.add_child(project_days_input)
	var project_budget_input := SpinBox.new()
	project_budget_input.min_value = 1000
	project_budget_input.max_value = 1000000000
	project_budget_input.step = 1000
	project_budget_input.value = 450000
	project_budget_input.prefix = "Contract budget ₦ "
	box.add_child(project_budget_input)
	var accept_project_button := Button.new()
	accept_project_button.text = "ACCEPT NEW CONSTRUCTION CONTRACT"
	accept_project_button.pressed.connect(func():
		var result: Dictionary = construction_sim.accept_contract(project_client_input.text, project_type_picker.get_item_text(project_type_picker.selected), project_area_input.value, int(project_days_input.value), project_budget_input.value)
		if result.get("ok", false):
			current_construction_contract_id = str(result["contract"]["id"])
			construction_sim.start_contract_schedule(int(project_days_input.value))
			result["message"] = "Contract %s accepted. Project schedule started." % current_construction_contract_id
		_show_construction_result(result)
	)
	box.add_child(accept_project_button)
	var complete_project_button := Button.new()
	complete_project_button.text = "CLOSE CONTRACT AFTER PASSED INSPECTION"
	complete_project_button.pressed.connect(func():
		if current_construction_contract_id.is_empty():
			_show_construction_result({"ok": false, "reason": "Accept a construction contract first."})
		else:
			var passed := bool(construction_sim.inspection.get("passed", false))
			_show_construction_result(construction_sim.complete_contract(current_construction_contract_id, passed, construction_sim.project_day <= construction_sim.project_deadline))
			if passed:
				current_construction_contract_id = ""
	)
	box.add_child(complete_project_button)

func _add_construction_action(parent: VBoxContainer, caption: String, action: Callable) -> void:
	var button := Button.new()
	button.text = caption
	button.pressed.connect(func(): _show_construction_result(action.call()))
	parent.add_child(button)

func _show_construction_result(result: Dictionary) -> void:
	if construction_status == null:
		return
	var message := str(result.get("message", result.get("reason", "Action recorded.")))
	if result.has("score"):
		message += "\nInspection: %s%% — %s" % [str(result["score"]), "PASSED" if result["passed"] else "FAILED"]
	construction_status.text = ("SUCCESS: " if result.get("ok", result.get("passed", false)) else "ACTION REQUIRED: ") + message
	construction_sim.save_state(_construction_save_path())
	if construction_career_label != null:
		construction_career_label.text = "CAREER: %s | XP: %d | REPUTATION: %d\nActive projects: %d | Completed projects: %d\nSchedule: Day %d / %d" % [construction_sim.career_level, construction_sim.career_xp, construction_sim.reputation, construction_sim.active_contracts.size(), construction_sim.completed_contracts.size(), construction_sim.project_day, construction_sim.project_deadline]
