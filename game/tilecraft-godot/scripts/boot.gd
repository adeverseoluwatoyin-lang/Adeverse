extends Control
## Landscape-first TileCraft front end: organised home, mode selection and loading transition.

const GAME_SCENE := "res://scenes/main.tscn"
var selected_mode := "CAREER"
var page_root: Control
var loading_panel: PanelContainer
var loading_status: Label
var progress_bar: ProgressBar
var start_button: Button
var mode_label: Label

func _ready() -> void:
	_build_home()

func _base() -> Control:
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(root)
	return root

func _build_home() -> void:
	page_root = _base()
	var bg := ColorRect.new()
	bg.color = Color("#101b24")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	page_root.add_child(bg)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 54)
	margin.add_theme_constant_override("margin_right", 54)
	margin.add_theme_constant_override("margin_top", 34)
	margin.add_theme_constant_override("margin_bottom", 34)
	page_root.add_child(margin)
	var layout := VBoxContainer.new()
	layout.add_theme_constant_override("separation", 18)
	margin.add_child(layout)
	var top := HBoxContainer.new()
	layout.add_child(top)
	var brand := Label.new()
	brand.text = "TILECRAFT"
	brand.add_theme_font_size_override("font_size", 38)
	brand.add_theme_color_override("font_color", Color("#f4f0e8"))
	top.add_child(brand)
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(spacer)
	var edition := Label.new()
	edition.text = "THE CONSTRUCTION LIFE SIMULATOR"
	edition.add_theme_color_override("font_color", Color("#9db3bf"))
	edition.add_theme_font_size_override("font_size", 15)
	top.add_child(edition)
	var headline := Label.new()
	headline.text = "BUILD YOUR NAME.\nBUILD YOUR WORLD."
	headline.add_theme_font_size_override("font_size", 34)
	headline.add_theme_color_override("font_color", Color("#ffffff"))
	layout.add_child(headline)
	var subtitle := Label.new()
	subtitle.text = "Choose how you want to enter the world. You can change direction as your career grows."
	subtitle.add_theme_font_size_override("font_size", 16)
	subtitle.add_theme_color_override("font_color", Color("#b6c6ce"))
	layout.add_child(subtitle)
	var modes := HBoxContainer.new()
	modes.size_flags_vertical = Control.SIZE_EXPAND_FILL
	modes.add_theme_constant_override("separation", 14)
	layout.add_child(modes)
	_add_mode_card(modes, "CAREER", "Start from the bottom. Learn the trade, take contracts and grow your reputation.", "CAREER")
	_add_mode_card(modes, "FREE BUILD", "Explore the workshop and practise construction without career pressure.", "FREE BUILD")
	_add_mode_card(modes, "BUSINESS", "Focus on customers, contracts, materials and running your company.", "BUSINESS")
	var bottom := HBoxContainer.new()
	bottom.add_theme_constant_override("separation", 16)
	layout.add_child(bottom)
	mode_label = Label.new()
	mode_label.text = "SELECTED: CAREER"
	mode_label.add_theme_color_override("font_color", Color("#f0c16b"))
	mode_label.add_theme_font_size_override("font_size", 16)
	bottom.add_child(mode_label)
	var fill := Control.new()
	fill.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bottom.add_child(fill)
	var guide := Label.new()
	guide.text = "LANDSCAPE CONTROLS  •  TOUCH FRIENDLY"
	guide.add_theme_color_override("font_color", Color("#91a6b1"))
	bottom.add_child(guide)
	start_button = Button.new()
	start_button.text = "ENTER TILECRAFT  →"
	start_button.custom_minimum_size = Vector2(240, 58)
	start_button.add_theme_font_size_override("font_size", 18)
	start_button.pressed.connect(_begin_loading)
	layout.add_child(start_button)

func _add_mode_card(parent: HBoxContainer, title_text: String, description: String, mode: String) -> void:
	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#1d303d")
	style.border_color = Color("#365365")
	style.set_border_width_all(2)
	style.set_corner_radius_all(14)
	style.content_margin_left = 18
	style.content_margin_right = 18
	style.content_margin_top = 18
	style.content_margin_bottom = 18
	card.add_theme_stylebox_override("panel", style)
	parent.add_child(card)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	card.add_child(box)
	var heading := Label.new()
	heading.text = title_text
	heading.add_theme_font_size_override("font_size", 22)
	heading.add_theme_color_override("font_color", Color("#f0c16b"))
	box.add_child(heading)
	var body := Label.new()
	body.text = description
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.add_theme_font_size_override("font_size", 16)
	body.add_theme_color_override("font_color", Color("#d5e0e5"))
	box.add_child(body)
	var choose := Button.new()
	choose.text = "SELECT MODE"
	choose.custom_minimum_size.y = 46
	choose.pressed.connect(func():
		selected_mode = mode
		mode_label.text = "SELECTED: " + mode
		for child in parent.get_children():
			var panel_style := child.get_theme_stylebox("panel").duplicate() as StyleBoxFlat
			panel_style.border_color = Color("#f0c16b") if child == card else Color("#365365")
			child.add_theme_stylebox_override("panel", panel_style)
	)
	box.add_child(choose)

func _begin_loading() -> void:
	page_root.queue_free()
	var root := _base()
	var bg := ColorRect.new()
	bg.color = Color("#101b24")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(bg)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(center)
	var stack := VBoxContainer.new()
	stack.custom_minimum_size = Vector2(620, 250)
	stack.add_theme_constant_override("separation", 18)
	center.add_child(stack)
	var title := Label.new()
	title.text = "PREPARING YOUR WORLD"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 30)
	title.add_theme_color_override("font_color", Color("#ffffff"))
	stack.add_child(title)
	loading_status = Label.new()
	loading_status.text = "Checking your saved career..."
	loading_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	loading_status.add_theme_color_override("font_color", Color("#b6c6ce"))
	stack.add_child(loading_status)
	progress_bar = ProgressBar.new()
	progress_bar.custom_minimum_size.y = 20
	progress_bar.min_value = 0
	progress_bar.max_value = 100
	progress_bar.value = 0
	stack.add_child(progress_bar)
	var hint := Label.new()
	hint.text = "TIP: Follow the highlighted objective when you enter the site."
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_color_override("font_color", Color("#f0c16b"))
	stack.add_child(hint)
	var config := ConfigFile.new()
	config.set_value("session", "mode", selected_mode)
	config.save("user://tilecraft_start.cfg")
	_run_loading_steps()

func _run_loading_steps() -> void:
	var steps := [
		["Checking saved progress...", 18],
		["Preparing construction site...", 38],
		["Loading tools and materials...", 60],
		["Preparing characters and work systems...", 82],
		["Almost ready...", 100]
	]
	for step in steps:
		loading_status.text = step[0]
		var tween := create_tween()
		tween.tween_property(progress_bar, "value", float(step[1]), 0.42)
		await tween.finished
		await get_tree().create_timer(0.16).timeout
	get_tree().change_scene_to_file(GAME_SCENE)
