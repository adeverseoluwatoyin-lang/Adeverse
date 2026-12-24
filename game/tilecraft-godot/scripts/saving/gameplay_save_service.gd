extends RefCounted
## Owns local save-file serialization for the active TileCraft gameplay session.

const SAVE_PATH := "user://tilecraft_gameplay.cfg"
const SECTION := "gameplay"

static func save_session(data: Dictionary) -> Error:
	var config := ConfigFile.new()
	for key in data:
		config.set_value(SECTION, key, data[key])
	return config.save(SAVE_PATH)

static func load_session() -> Dictionary:
	var config := ConfigFile.new()
	if config.load(SAVE_PATH) != OK:
		return {}
	var result: Dictionary = {}
	for key in config.get_section_keys(SECTION):
		result[key] = config.get_value(SECTION, key)
	return result
