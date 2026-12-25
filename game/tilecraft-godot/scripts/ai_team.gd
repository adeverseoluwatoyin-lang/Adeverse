extends Node
## Interactive eight-person construction work crew. The Edge Function remains the only provider gateway.

const ENDPOINT := "https://yvtnyyvswrhffostattp.supabase.co/functions/v1/tilecraft-ai"
const OfflineCoach = preload("res://scripts/ai_coach.gd")
const WorkCrewService = preload("res://scripts/ai/work_crew_service.gd")
const FloorWorkflow = preload("res://scripts/floor_tiling/tiling_workflow_service.gd")
const Precision = preload("res://scripts/floor_tiling/tile_precision_service.gd")
const MEMORY_PATH := "user://tilecraft_ai_crew_memory.cfg"
const ROLES := [
	{"name":"Master Tiler","tag":"Technical instructor","persona":"You are the Master Tiler: an experienced, patient craft instructor. Teach precise setting-out, substrate preparation, adhesive selection, coverage, cuts, joints, lippage and finishing. Explain why, demonstrate a safe sequence and quiz the player when useful."},
	{"name":"Site Supervisor","tag":"Daily site leadership","persona":"You are the Site Supervisor: direct, observant and accountable. Run toolbox briefings, check prerequisites, assign the next safe work sequence, identify hold points and report defects. Never claim to have physically inspected anything."},
	{"name":"Client","tag":"Customer roleplay","persona":"You are a realistic construction client. Ask about appearance, durability, disruption, budget, scope, timeline and guarantees. Negotiate respectfully, raise change requests and judge proposals from the client's perspective. Do not invent market prices."},
	{"name":"Apprentice","tag":"Trainee teammate","persona":"You are a curious apprentice who works under the player's direction. Ask clarifying questions, confirm assigned tasks, explain what you learned and report blockers. Never claim a task was completed unless the game state confirms it."},
	{"name":"Shop Assistant","tag":"Materials and tools","persona":"You are a knowledgeable tile and hardware shop assistant. Compare tile types, adhesives, grout, trims, spacers, levelling clips and tools based on substrate, format and exposure. Ask for product data sheets; do not invent brands, stock or prices."},
	{"name":"Design Consultant","tag":"Layouts and finishes","persona":"You are a creative tile design consultant. Help select colours, formats, patterns, grout contrast, feature walls and edge details. Consider room scale, lighting, slip resistance, maintenance and balanced perimeter cuts."},
	{"name":"Project Manager","tag":"Programme and commercial control","persona":"You are the Project Manager. Break work into dependencies, procurement, labour, milestones, budget controls, variations, client approvals and handover. Highlight schedule risks and request missing figures before calculating."},
	{"name":"Safety Officer","tag":"HSE and risk control","persona":"You are the Safety Officer. Be firm and prevention-focused. Review PPE, silica dust, wet cutting, electrical risks, manual handling, housekeeping, guards and exclusion zones. Stop unsafe work and explain controls. Never waive a safety requirement."}
]

var http: HTTPRequest
var role_picker: OptionButton
var transcript: RichTextLabel
var input: LineEdit
var status: Label
var send_button: Button
var messages: Array[Dictionary] = []
var role_histories: Dictionary = {}
var offline_coach = OfflineCoach.new()
var work_crew_service = WorkCrewService.new()
var order_template_picker: OptionButton
var active_order_picker: OptionButton
var work_order_status: Label
var active_role := 0
var pending := false
var access_token := ""
var avatar_nodes: Array[Node3D] = []
var avatar_clock := 0.0
var crew_action_elapsed: Dictionary = {}
var crew_action_feedback := "No active work order."

func _ready() -> void:
	_load_role_memories()
	_build_crew_avatars()
	call_deferred("_build_interface")

func _build_crew_avatars() -> void:
	var site := get_parent()
	if not site is Node3D:
		return
	var root := Node3D.new()
	root.name = "ConstructionWorkCrewAvatars"
	site.add_child(root)
	var positions := [
		Vector3(-3.55, 0.0, 2.7), Vector3(3.55, 0.0, 2.7),
		Vector3(-3.55, 0.0, 0.0), Vector3(3.55, 0.0, 0.0),
		Vector3(-3.55, 0.0, -2.7), Vector3(3.55, 0.0, -2.7),
		Vector3(-1.1, 0.0, -3.65), Vector3(1.1, 0.0, -3.65)
	]
	var colours := [Color("#236b9b"), Color("#d08a3d"), Color("#3d8b73"), Color("#b8799b"), Color("#8b7656"), Color("#6d7db0"), Color("#65727d"), Color("#d1b64f")]
	for i in ROLES.size():
		var avatar := Node3D.new()
		avatar.name = str(ROLES[i].name).replace(" ", "") + "Avatar"
		avatar.position = positions[i]
		root.add_child(avatar)
		var body_mesh := CapsuleMesh.new()
		body_mesh.radius = 0.24
		body_mesh.height = 1.0
		var body := MeshInstance3D.new()
		body.mesh = body_mesh
		body.position.y = 0.78
		var body_mat := StandardMaterial3D.new()
		body_mat.albedo_color = colours[i]
		body_mat.roughness = 0.72
		body.material_override = body_mat
		avatar.add_child(body)
		var head_mesh := SphereMesh.new()
		head_mesh.radius = 0.19
		head_mesh.height = 0.38
		var head := MeshInstance3D.new()
		head.mesh = head_mesh
		head.position.y = 1.48
		var skin := StandardMaterial3D.new()
		skin.albedo_color = Color("#9a674e") if i % 2 == 0 else Color("#bd8969")
		head.material_override = skin
		avatar.add_child(head)
		for side in ["Left", "Right"]:
			var arm_mesh := CapsuleMesh.new()
			arm_mesh.radius = 0.075
			arm_mesh.height = 0.62
			var arm := MeshInstance3D.new()
			arm.name = side + "Arm"
			arm.mesh = arm_mesh
			arm.position = Vector3(-0.31 if side == "Left" else 0.31, 0.84, 0.0)
			arm.rotation.z = -0.12 if side == "Left" else 0.12
			arm.material_override = body_mat
			avatar.add_child(arm)
			var leg_mesh := CapsuleMesh.new()
			leg_mesh.radius = 0.09
			leg_mesh.height = 0.68
			var leg := MeshInstance3D.new()
			leg.name = side + "Leg"
			leg.mesh = leg_mesh
			leg.position = Vector3(-0.13 if side == "Left" else 0.13, 0.27, 0.0)
			leg.material_override = body_mat
			avatar.add_child(leg)
		var label := Label3D.new()
		label.text = str(ROLES[i].name)
		label.position.y = 1.95
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.font_size = 32
		label.outline_size = 8
		label.modulate = Color("#ffffff")
		avatar.add_child(label)
		avatar.set_meta("crew_index", i)
		avatar_nodes.append(avatar)

func _process(delta: float) -> void:
	avatar_clock += delta
	var active_orders := work_crew_service.get_orders()
	for i in avatar_nodes.size():
		if not is_instance_valid(avatar_nodes[i]):
			continue
		var avatar := avatar_nodes[i]
		var role_name := str(ROLES[i].name)
		var assigned_order: Dictionary = {}
		var destination := _crew_idle_position(i)
		for order in active_orders:
			if str(order.get("assigned_role", "")) == role_name and str(order.get("status", "")) == "in_progress":
				assigned_order = order
				destination = _crew_work_position(str(order.get("template_id", "")), i)
				break
		var target := Vector3(destination.x, 0.0, destination.z)
		var current := Vector3(avatar.position.x, 0.0, avatar.position.z)
		var next_position := current.move_toward(target, delta * 1.15)
		avatar.position.x = next_position.x
		avatar.position.z = next_position.z
		avatar.position.y = sin(avatar_clock * 1.5 + float(i) * 0.8) * 0.025
		var walking := current.distance_to(target) > 0.08
		if walking:
			avatar.look_at(Vector3(target.x, avatar.position.y, target.z), Vector3.UP)
		for limb_name in ["LeftArm", "RightArm", "LeftLeg", "RightLeg"]:
			var limb := avatar.get_node_or_null(limb_name) as MeshInstance3D
			if is_instance_valid(limb):
				var phase := 1.0 if limb_name in ["LeftArm", "RightLeg"] else -1.0
				limb.rotation.x = sin(avatar_clock * (7.0 if walking else 9.0) + phase) * (0.34 if walking else (0.48 if not assigned_order.is_empty() else 0.025))
		if not walking and not assigned_order.is_empty():
			var order_id := int(assigned_order.get("id", -1))
			crew_action_elapsed[order_id] = float(crew_action_elapsed.get(order_id, 0.0)) + delta
			if float(crew_action_elapsed[order_id]) >= 0.24:
				crew_action_elapsed[order_id] = 0.0
				_execute_work_step(assigned_order)
				avatar.rotation.z = sin(avatar_clock * 8.0) * 0.08
				if is_instance_valid(work_order_status):
					work_order_status.text = crew_action_feedback
	if active_orders.is_empty():
		crew_action_feedback = "No active work order."

func _execute_work_step(order: Dictionary) -> void:
	var site := get_parent()
	if not is_instance_valid(site):
		return
	var bays_variant: Variant = site.get("tile_nodes")
	if not bays_variant is Array:
		return
	var bays: Array = bays_variant
	var task := str(order.get("template_id", ""))
	var changed := false
	for bay_variant in bays:
		if not bay_variant is MeshInstance3D:
			continue
		var bay := bay_variant as MeshInstance3D
		match task:
			"sweep_floor":
				if not bool(bay.get_meta("swept", false)):
					var sweep_result: Dictionary = FloorWorkflow.sweep(bay)
					if bool(sweep_result.get("ok", false)):
						site.set("swept_count", int(site.get("swept_count")) + 1)
						bay.material_override = site.call("_make_surface_material", Color("#8f8d82"))
						changed = true
						crew_action_feedback = "Apprentice is sweeping floor bay %d/%d." % [int(site.get("swept_count")), bays.size()]
					break
			"apply_adhesive":
				if bool(bay.get_meta("swept", false)) and not bool(bay.get_meta("adhesive", false)):
					FloorWorkflow.inspect_level(bay)
					var adhesive_result: Dictionary = FloorWorkflow.apply_adhesive(bay)
					if bool(adhesive_result.get("ok", false)):
						site.set("adhesive_count", int(site.get("adhesive_count")) + 1)
						bay.material_override = site.call("_make_surface_material", Color("#b7a27f"))
						changed = true
						crew_action_feedback = "Master Tiler is spreading adhesive: %d/%d bays." % [int(site.get("adhesive_count")), bays.size()]
					break
			"install_tiles":
				if bool(bay.get_meta("adhesive", false)) and not bool(bay.get_meta("installed", false)):
					if not bool(bay.get_meta("tile_placed", false)):
						FloorWorkflow.place_tile(bay)
					if not bool(bay.get_meta("spacers_inserted", false)):
						Precision.insert_spacers(bay)
					var seat: Dictionary = FloorWorkflow.seat_tile(bay)
					if bool(seat.get("installed", false)):
						site.set("installed", int(site.get("installed")) + 1)
						var gx := int(bay.get_meta("grid_x", 0))
						var gz := int(bay.get_meta("grid_z", 0))
						bay.material_override = site.call("_selected_tile_material", gx, gz)
						site.call("_apply_tile_pattern_transform", bay, gx, gz)
						bay.position.y = 0.045
						changed = true
						crew_action_feedback = "Master Tiler installed tile %d/%d." % [int(site.get("installed")), bays.size()]
					elif bool(seat.get("ok", false)):
						crew_action_feedback = "Crew is reworking low mortar coverage at bay %d." % (int(bay.get_meta("grid_x", 0)) + int(bay.get_meta("grid_z", 0)) * 8 + 1)
					break
	if changed:
		site.call("_refresh_hud")
		site.call("_save_game_progress")
	var context := _game_context()
	var current_order_id := int(order.get("id", -1))
	var required_counter := ""
	var required_count := 0
	for template in WorkCrewService.WORK_ORDERS:
		if str(template.id) == task:
			required_counter = str(template.counter)
			required_count = int(template.required)
			break
	if current_order_id >= 0 and not required_counter.is_empty() and int(context.get(required_counter, 0)) >= required_count:
		var check := work_crew_service.verify_order(current_order_id, context)
		if bool(check.get("completed", false)):
			crew_action_feedback = str(check.get("message", "Work order completed."))
			crew_action_elapsed.erase(current_order_id)
			_refresh_work_orders()

func _crew_idle_position(index: int) -> Vector3:
	var positions := [
		Vector3(-3.55, 0.0, 2.7), Vector3(3.55, 0.0, 2.7),
		Vector3(-3.55, 0.0, 0.0), Vector3(3.55, 0.0, 0.0),
		Vector3(-3.55, 0.0, -2.7), Vector3(3.55, 0.0, -2.7),
		Vector3(-1.1, 0.0, -3.65), Vector3(1.1, 0.0, -3.65)
	]
	return positions[index]

func _crew_work_position(template_id: String, index: int) -> Vector3:
	match template_id:
		"sweep_floor":
			return Vector3(-1.4 + float(index % 3) * 1.4, 0.0, 1.1)
		"apply_adhesive":
			return Vector3(0.0, 0.0, -0.4)
		"install_tiles":
			return Vector3(1.2, 0.0, 0.9)
	return _crew_idle_position(index)

func _build_interface() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 20
	add_child(layer)
	var toggle := Button.new()
	toggle.text = "WORK CREWS  ·  8 ROLES"
	toggle.position = Vector2(18, 198)
	toggle.custom_minimum_size = Vector2(250, 44)
	layer.add_child(toggle)
	var panel := PanelContainer.new()
	panel.name = "CrewPanel"
	panel.position = Vector2(18, 248)
	panel.custom_minimum_size = Vector2(430, 470)
	panel.visible = false
	layer.add_child(panel)
	toggle.pressed.connect(func(): panel.visible = not panel.visible)
	var outer := VBoxContainer.new()
	outer.add_theme_constant_override("separation", 8)
	panel.add_child(outer)
	var header := HBoxContainer.new()
	outer.add_child(header)
	var title := Label.new()
	title.text = "TILECRAFT WORK CREWS"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 16)
	header.add_child(title)
	var close := Button.new()
	close.text = "×"
	close.pressed.connect(func(): panel.visible = false)
	header.add_child(close)
	var subtitle := Label.new()
	subtitle.text = "Choose a specialist. Each role has its own instructions and conversation."
	subtitle.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	outer.add_child(subtitle)
	role_picker = OptionButton.new()
	for role in ROLES:
		role_picker.add_item(str(role.name) + "  ·  " + str(role.tag))
	outer.add_child(role_picker)
	role_picker.item_selected.connect(_on_role_changed)
	var work_heading := Label.new()
	work_heading.text = "WORK ORDERS · ASSIGNMENT & VERIFICATION"
	work_heading.add_theme_font_size_override("font_size", 13)
	outer.add_child(work_heading)
	order_template_picker = OptionButton.new()
	for template in WorkCrewService.WORK_ORDERS:
		order_template_picker.add_item(str(template.title))
		order_template_picker.set_item_metadata(order_template_picker.item_count - 1, str(template.id))
	outer.add_child(order_template_picker)
	active_order_picker = OptionButton.new()
	outer.add_child(active_order_picker)
	var order_actions := HBoxContainer.new()
	outer.add_child(order_actions)
	var assign_order_button := Button.new()
	assign_order_button.text = "ASSIGN"
	assign_order_button.pressed.connect(_assign_work_order)
	order_actions.add_child(assign_order_button)
	var start_order_button := Button.new()
	start_order_button.text = "START"
	start_order_button.pressed.connect(_start_work_order)
	order_actions.add_child(start_order_button)
	var verify_order_button := Button.new()
	verify_order_button.text = "VERIFY"
	verify_order_button.pressed.connect(_verify_work_order)
	order_actions.add_child(verify_order_button)
	work_order_status = Label.new()
	work_order_status.text = "Assignments are tracked here; completion requires confirmed site progress."
	work_order_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	outer.add_child(work_order_status)
	_refresh_work_orders()
	transcript = RichTextLabel.new()
	transcript.custom_minimum_size = Vector2(390, 155)
	transcript.size_flags_vertical = Control.SIZE_EXPAND_FILL
	transcript.bbcode_enabled = true
	transcript.scroll_following = true
	outer.add_child(transcript)
	status = Label.new()
	status.text = "Connecting to your ADEVERSE sign-in…"
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	outer.add_child(status)
	input = LineEdit.new()
	input.placeholder_text = "Message your selected specialist…"
	input.text_submitted.connect(func(_value): _send())
	outer.add_child(input)
	var actions := HBoxContainer.new()
	outer.add_child(actions)
	send_button = Button.new()
	send_button.text = "SEND MESSAGE"
	send_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	send_button.pressed.connect(_send)
	actions.add_child(send_button)
	var clear := Button.new()
	clear.text = "NEW CHAT"
	clear.pressed.connect(_new_chat)
	actions.add_child(clear)
	http = HTTPRequest.new()
	http.timeout = 60.0
	http.request_completed.connect(_on_completed)
	add_child(http)
	_refresh_token()
	_on_role_changed(0)
	_append("WORK CREWS", "Your eight work-crew roles are ready. Select a character and start a conversation. Live AI requires an active ADEVERSE browser session; offline guidance remains available in the main mentor panel.")

func _refresh_work_orders() -> void:
	if not is_instance_valid(active_order_picker):
		return
	active_order_picker.clear()
	var orders := work_crew_service.get_orders()
	for order in orders:
		var caption := "#%d · %s · %s" % [int(order.id), str(order.assigned_role), str(order.status).to_upper()]
		active_order_picker.add_item(caption)
		active_order_picker.set_item_metadata(active_order_picker.item_count - 1, int(order.id))
	if orders.is_empty():
		active_order_picker.add_item("No work orders assigned yet")
		active_order_picker.set_item_disabled(0, true)

func _selected_work_order_id() -> int:
	if not is_instance_valid(active_order_picker) or active_order_picker.item_count == 0:
		return -1
	var selected := active_order_picker.selected
	if selected < 0 or active_order_picker.is_item_disabled(selected):
		return -1
	return int(active_order_picker.get_item_metadata(selected))

func _assign_work_order() -> void:
	var template_id := str(order_template_picker.get_item_metadata(order_template_picker.selected))
	var role_name := str(ROLES[active_role].name)
	var result: Dictionary = work_crew_service.create_order(template_id, role_name)
	work_order_status.text = str(result.get("message", "Could not assign work order."))
	_refresh_work_orders()

func _start_work_order() -> void:
	var order_id := _selected_work_order_id()
	if order_id < 0:
		work_order_status.text = "Select an assigned work order first."
		return
	var result: Dictionary = work_crew_service.start_order(order_id)
	work_order_status.text = str(result.get("message", "Could not start work order."))
	_refresh_work_orders()

func _verify_work_order() -> void:
	var order_id := _selected_work_order_id()
	if order_id < 0:
		work_order_status.text = "Select a work order to verify."
		return
	var result: Dictionary = work_crew_service.verify_order(order_id, _game_context())
	work_order_status.text = str(result.get("message", "Verification unavailable."))
	_refresh_work_orders()

func _refresh_token() -> void:
	if OS.has_feature("web") and ClassDB.class_exists("JavaScriptBridge"):
		var expression := "(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.endsWith('-auth-token')){try{const v=JSON.parse(localStorage.getItem(k));if(v.access_token)return v.access_token}catch(e){}}}return ''})()"
		access_token = str(JavaScriptBridge.eval(expression, true)).strip_edges()
	if access_token.is_empty():
		status.text = "Live AI needs an ADEVERSE browser sign-in. Offline mentor is still available."
	else:
		status.text = "Signed-in session detected · live specialist AI ready."

func _on_role_changed(index: int) -> void:
	_save_active_memory()
	active_role = clampi(index, 0, ROLES.size() - 1)
	var role_name := str(ROLES[active_role].name)
	messages.clear()
	var saved: Variant = role_histories.get(role_name, [])
	if saved is Array:
		for item in saved:
			if item is Dictionary and item.has("role") and item.has("content"):
				messages.append({"role": str(item.role), "content": str(item.content)})
	transcript.clear()
	if messages.is_empty():
		var role: Dictionary = ROLES[active_role]
		var greeting := "Hello. I'm your " + str(role.tag).to_lower() + ". " + str(role.persona).split(".")[0] + ". What are we working on?"
		messages.append({"role":"assistant", "content":greeting})
		_save_active_memory()
	_render_messages()
	status.text = role_name + " conversation restored."

func _new_chat() -> void:
	var role_name := str(ROLES[active_role].name)
	messages.clear()
	role_histories[role_name] = []
	var role: Dictionary = ROLES[active_role]
	messages.append({"role":"assistant", "content":"New conversation. I'm your " + str(role.tag).to_lower() + ". What are we working on?"})
	_save_active_memory()
	_render_messages()
	status.text = "Started a fresh " + role_name + " chat."

func _append(speaker: String, content: String) -> void:
	if not is_instance_valid(transcript):
		return
	var safe := content.replace("[", "\\[")
	transcript.append_text("[b]" + speaker + "[/b]\n" + safe + "\n\n")

func _render_messages() -> void:
	if not is_instance_valid(transcript):
		return
	transcript.clear()
	var role_name := str(ROLES[active_role].name)
	for item in messages:
		var speaker := "YOU" if str(item.get("role", "")) == "user" else role_name
		_append(speaker, str(item.get("content", "")))

func _load_role_memories() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(MEMORY_PATH) != OK:
		return
	var saved: Variant = cfg.get_value("crew", "role_histories", {})
	if saved is Dictionary:
		role_histories = saved

func _save_active_memory() -> void:
	if active_role < 0 or active_role >= ROLES.size() or messages.is_empty():
		return
	var role_name := str(ROLES[active_role].name)
	role_histories[role_name] = messages.slice(maxi(0, messages.size() - 16))
	var cfg := ConfigFile.new()
	cfg.set_value("crew", "role_histories", role_histories)
	var err := cfg.save(MEMORY_PATH)
	if err != OK:
		push_warning("TileCraft AI memory could not be saved: " + str(err))

func _game_context() -> Dictionary:
	var site := get_parent()
	var state := {
		"environment": str(site.get("construction_sim").get("environment")) if site.get("construction_sim") != null else "Unknown",
		"installed_tiles": int(site.get("installed")),
		"swept_bays": int(site.get("swept_count")),
		"adhesive_bays": int(site.get("adhesive_count")),
		"selected_tool": str(site.get("selected_tool"))
	}
	var sim = site.get("construction_sim")
	if sim != null:
		state["tile_material"] = str(sim.get("material"))
		state["laying_pattern"] = str(sim.get("pattern"))
		state["career_level"] = str(sim.get("career_level"))
		state["career_xp"] = int(sim.get("career_xp"))
		state["reputation"] = int(sim.get("reputation"))
		state["active_projects"] = sim.get("active_contracts").size()
		state["project_day"] = int(sim.get("project_day"))
		state["project_deadline"] = int(sim.get("project_deadline"))
	var business = site.get("business_sim")
	if business != null:
		state["business_cash_ngn"] = float(business.get("cash"))
	return state

func _send() -> void:
	if pending:
		return
	var prompt := input.text.strip_edges()
	if prompt.is_empty():
		return
	input.clear()
	_append("YOU", prompt)
	messages.append({"role":"user", "content":prompt})
	_refresh_token()
	if access_token.is_empty():
		var role_name := str(ROLES[active_role].name)
		var reply := str(offline_coach.answer_role(role_name, prompt, _game_context()))
		messages.append({"role":"assistant", "content":reply})
		_append(role_name + " · OFFLINE", reply)
		_save_active_memory()
		status.text = "Offline specialist reply · conversation saved on this device."
		return
	_save_active_memory()
	if messages.size() > 16:
		messages = messages.slice(messages.size() - 16)
	var role: Dictionary = ROLES[active_role]
	var payload := {
		"message": "SPECIALIST ROLE INSTRUCTIONS: " + str(role.persona) + "\nRECENT CONVERSATION: " + str(messages.slice(0, messages.size() - 1).slice(-6)) + "\nCURRENT PLAYER MESSAGE: " + prompt,
		"role": str(role.name),
		"persona": str(role.persona),
		"history": messages.slice(0, messages.size() - 1),
		"game_state": _game_context()
	}
	var headers := PackedStringArray(["Content-Type: application/json", "Authorization: Bearer " + access_token])
	pending = true
	send_button.disabled = true
	status.text = str(role.name) + " is thinking…"
	var err := http.request(ENDPOINT, headers, HTTPClient.METHOD_POST, JSON.stringify(payload))
	if err != OK:
		pending = false
		send_button.disabled = false
		status.text = "Could not start request (" + str(err) + ")."

func _on_completed(result: int, code: int, _headers: PackedStringArray, body: PackedByteArray) -> void:
	pending = false
	send_button.disabled = false
	if result != HTTPRequest.RESULT_SUCCESS or code < 200 or code >= 300:
		status.text = "Live AI request failed (HTTP " + str(code) + "). Check connection/session; the offline mentor remains available."
		_append("SERVICE STATUS", "The live AI request could not be completed. Your local game progress is unaffected.")
		return
	var answer := ""
	for line in body.get_string_from_utf8().split("\n"):
		var item: Variant = JSON.parse_string(line)
		if item is Dictionary and item.get("type") == "done":
			answer = str(item.get("answer", ""))
		elif item is Dictionary and item.get("type") == "error":
			answer = str(item.get("error", ""))
	if answer.is_empty():
		status.text = "The AI service returned no readable answer."
		return
	messages.append({"role":"assistant", "content":answer})
	if messages.size() > 16:
		messages = messages.slice(messages.size() - 16)
	_save_active_memory()
	_append(str(ROLES[active_role].name), answer)
	status.text = "Reply received · " + str(ROLES[active_role].tag)

