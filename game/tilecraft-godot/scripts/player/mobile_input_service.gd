extends RefCounted
## Builds the touch control layer used by the Android gameplay scene.

static func build_controls(layer: CanvasLayer, select_tool: Callable, work_action: Callable) -> void:
	var dpad := Control.new()
	dpad.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	layer.add_child(dpad)
	_add_move_button(dpad, "▲", "move_forward", Vector2(88, -190))
	_add_move_button(dpad, "◀", "move_left", Vector2(18, -122))
	_add_move_button(dpad, "▼", "move_back", Vector2(88, -122))
	_add_move_button(dpad, "▶", "move_right", Vector2(158, -122))

	var jump := Button.new()
	jump.text = "JUMP"
	jump.position = Vector2(-104, -188)
	jump.size = Vector2(84, 58)
	jump.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	jump.button_down.connect(func(): Input.action_press("jump"))
	jump.button_up.connect(func(): Input.action_release("jump"))
	layer.add_child(jump)

	var work := Button.new()
	work.text = "WORK"
	work.position = Vector2(-104, -118)
	work.size = Vector2(84, 58)
	work.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	work.pressed.connect(work_action)
	layer.add_child(work)

	var tool_names := ["BROOM", "LEVEL", "TROWEL", "TILE", "MALLET", "SPACER", "CLIP", "ALIGN", "INSPECT", "CUT", "GROUT", "CLEAN"]
	for i in tool_names.size():
		var tool_button := Button.new()
		tool_button.text = str(i + 1)
		tool_button.custom_minimum_size = Vector2(52, 48)
		tool_button.tooltip_text = tool_names[i]
		tool_button.position = Vector2(-342 + (i % 6) * 57, 18 + int(i / 6) * 54)
		tool_button.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
		tool_button.size = Vector2(52, 48)
		tool_button.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
		tool_button.pressed.connect(select_tool.bind(tool_names[i]))
		layer.add_child(tool_button)

static func _add_move_button(parent: Control, caption: String, action: String, offset: Vector2) -> void:
	var button := Button.new()
	button.text = caption
	button.position = offset
	button.size = Vector2(64, 64)
	button.button_down.connect(func(): Input.action_press(action))
	button.button_up.connect(func(): Input.action_release(action))
	parent.add_child(button)
