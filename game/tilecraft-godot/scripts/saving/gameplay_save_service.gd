extends RefCounted
## Owns local save-file serialization for independent game-mode projects.

const LEGACY_SAVE_PATH := "user://tilecraft_gameplay.cfg"
const SECTION := "gameplay"

static func _path_for_mode(mode: String) -> String:
	var safe_mode := mode.strip_edges().to_lower().replace(" ", "_")
	if safe_mode.is_empty():
		safe_mode = "career"
	return "user://tilecraft_%s_gameplay.cfg" % safe_mode

static func save_session(data: Dictionary, mode: String = "CAREER") -> Error:
	var config := ConfigFile.new()
	for key in data:
		config.set_value(SECTION, key, data[key])
	config.set_value(SECTION, "save_version", 2)
	config.set_value(SECTION, "saved_mode", mode)
	config.set_value(SECTION, "saved_at_unix", Time.get_unix_time_from_system())
	return config.save(_path_for_mode(mode))

static func load_session(mode: String = "CAREER") -> Dictionary:
	var config := ConfigFile.new()
	var error := config.load(_path_for_mode(mode))
	# Migrate the original shared save into Career Mode only; never leak it into
	# Free Build or Business Mode.
	if error != OK and mode.strip_edges().to_upper() == "CAREER":
		error = config.load(LEGACY_SAVE_PATH)
	if error != OK:
		return {}
	var result: Dictionary = {}
	for key in config.get_section_keys(SECTION):
		result[key] = config.get_value(SECTION, key)
	return result
