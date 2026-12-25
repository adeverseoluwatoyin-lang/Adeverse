extends RefCounted
## Canonical game-mode definitions used by menus and gameplay.

const CAREER := "CAREER"
const FREE_BUILD := "FREE BUILD"
const BUSINESS := "BUSINESS"

static func all_modes() -> PackedStringArray:
	return PackedStringArray([CAREER, FREE_BUILD, BUSINESS])

static func is_valid_mode(mode: String) -> bool:
	return all_modes().has(mode.strip_edges().to_upper())

static func normalise(mode: String) -> String:
	var candidate := mode.strip_edges().to_upper()
	return candidate if is_valid_mode(candidate) else CAREER

static func starting_page(mode: String) -> String:
	match normalise(mode):
		CAREER:
			return "CONSTRUCTION"
		FREE_BUILD:
			return "SITE"
		BUSINESS:
			return "BUSINESS"
		_:
			return "CONSTRUCTION"

static func can_access_page(mode: String, page: String) -> bool:
	var selected := normalise(mode)
	if page.strip_edges().to_upper() == "BUSINESS":
		return selected == BUSINESS
	return page.strip_edges().to_upper() in ["SITE", "CONSTRUCTION", "AI TEAM"]
