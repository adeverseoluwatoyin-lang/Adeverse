extends Control
## Landscape page-based TileCraft front end. Each game mode has its own page.

const GAME_SCENE := "res://scenes/main.tscn"
var page_root: Control
var selected_mode := "CAREER"
var page_stack: VBoxContainer

func _ready() -> void:
	_show_main_menu()

func _make_page(title_text: String, subtitle_text: String) -> VBoxContainer:
	if is_instance_valid(page_root):
		page_root.queue_free()
	page_root = Control.new()
	page_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(page_root)
	var bg := ColorRect.new()
	bg.color = Color("#101b24")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	page_root.add_child(bg)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 64)
	margin.add_theme_constant_override("margin_right", 64)
	margin.add_theme_constant_override("margin_top", 42)
	margin.add_theme_constant_override("margin_bottom", 42)
	page_root.add_child(margin)
	page_stack = VBoxContainer.new()
	page_stack.add_theme_constant_override("separation", 20)
	margin.add_child(page_stack)
	var title := Label.new()
	title.text = title_text
	title.add_theme_font_size_override("font_size", 36)
	title.add_theme_color_override("font_color", Color("#ffffff"))
	page_stack.add_child(title)
	var subtitle := Label.new()
	subtitle.text = subtitle_text
	subtitle.add_theme_font_size_override("font_size", 17)
	subtitle.add_theme_color_override("font_color", Color("#b6c6ce"))
	page_stack.add_child(subtitle)
	return page_stack

func _show_main_menu() -> void:
	var stack := _make_page("TILECRAFT", "THE CONSTRUCTION LIFE SIMULATOR  •  LANDSCAPE EDITION")
	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stack.add_child(spacer)
	_add_menu_button(stack, "CAREER MODE", "Start your journey, learn the trade and build your reputation.", func(): _show_mode_page("CAREER"))
	_add_menu_button(stack, "FREE BUILD MODE", "Practise and create without career pressure.", func(): _show_mode_page("FREE BUILD"))
	_add_menu_button(stack, "BUSINESS MODE", "Manage customers, projects, materials and your company.", func(): _show_mode_page("BUSINESS"))
	var footer := Label.new()
	footer.text = "Choose a mode to open its dedicated page. No crowded all-in-one menu."
	footer.add_theme_color_override("font_color", Color("#f0c16b"))
	stack.add_child(footer)

func _add_menu_button(parent: VBoxContainer, heading: String, detail: String, action: Callable) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 20)
	parent.add_child(row)
	var button := Button.new()
	button.text = heading + "   →"
	button.custom_minimum_size = Vector2(280, 68)
	button.add_theme_font_size_override("font_size", 19)
	button.pressed.connect(action)
	row.add_child(button)
	var description := Label.new()
	description.text = detail
	description.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	description.add_theme_font_size_override("font_size", 16)
	description.add_theme_color_override("font_color", Color("#d5e0e5"))
	row.add_child(description)

func _show_mode_page(mode: String) -> void:
	selected_mode = mode
	var detail := ""
	match mode:
		"CAREER":
			detail = "Accept your first job, learn on site, complete objectives and earn a reputation."
		"FREE BUILD":
			detail = "Enter a practice environment. Experiment with tools, tile patterns and room finishes."
		"BUSINESS":
			detail = "Run a tiling company: quote work, hire staff, buy stock and manage contracts."
	var stack := _make_page(mode + " MODE", detail)
	var info := Label.new()
	info.text = "THIS MODE HAS ITS OWN WORKSPACE\n\nYou will enter the world with the relevant objectives and tools. Other management pages remain separate and can be opened from the in-game navigation."
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	info.size_flags_vertical = Control.SIZE_EXPAND_FILL
	info.add_theme_font_size_override("font_size", 20)
	info.add_theme_color_override("font_color", Color("#e1e9ed"))
	stack.add_child(info)
	var actions := HBoxContainer.new()
	actions.add_theme_constant_override("separation", 16)
	stack.add_child(actions)
	var back := Button.new()
	back.text = "← BACK TO MODES"
	back.custom_minimum_size = Vector2(220, 58)
	back.pressed.connect(_show_main_menu)
	actions.add_child(back)
	var enter := Button.new()
	enter.text = "ENTER " + mode + "  →"
	enter.custom_minimum_size = Vector2(280, 58)
	enter.pressed.connect(_begin_loading)
	actions.add_child(enter)

func _begin_loading() -> void:
	var stack := _make_page("PREPARING " + selected_mode, "Please wait while TileCraft prepares your game.")
	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stack.add_child(spacer)
	var status := Label.new()
	status.text = "Checking saved progress..."
	status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stack.add_child(status)
	var progress := ProgressBar.new()
	progress.custom_minimum_size = Vector2(650, 22)
	progress.max_value = 100
	stack.add_child(progress)
	var hint := Label.new()
	hint.text = "TIP: Follow the highlighted objective when you arrive."
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_color_override("font_color", Color("#f0c16b"))
	stack.add_child(hint)
	var config := ConfigFile.new()
	config.set_value("session", "mode", selected_mode)
	config.save("user://tilecraft_start.cfg")
	var steps := [["Loading profile...", 20], ["Preparing location...", 42], ["Loading equipment...", 64], ["Preparing workers and objectives...", 86], ["Entering world...", 100]]
	for step in steps:
		status.text = step[0]
		var tween := create_tween()
		tween.tween_property(progress, "value", float(step[1]), 0.45)
		await tween.finished
	get_tree().change_scene_to_file(GAME_SCENE)
