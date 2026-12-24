extends RefCounted
## Local, deterministic coaching layer for the TileCraft prototype.
## This is an offline mentor foundation, not a connected generative AI model.
## It never calculates measurements or changes inspection/safety results.

func answer(context: Dictionary) -> String:
	var installed: int = int(context.get("installed", 0))
	var swept: int = int(context.get("swept", 0))
	var adhesive: int = int(context.get("adhesive", 0))
	var tool: String = str(context.get("selected_tool", "BROOM"))

	if installed >= 64:
		return "Excellent work. The training floor is complete. Next, inspect the finish, joints and lippage before handing over a real project."
	if tool == "BROOM":
		if swept == 0:
			return "Start with surface preparation. Sweep dust and loose debris away before you inspect or apply any bonding material."
		return "Preparation matters. Make sure the substrate is clean, sound and dry. A broom cannot repair cracks, weak concrete or moisture problems."
	if tool == "LEVEL":
		return "Use a straightedge or spirit level to find high and low spots. Correct substrate defects before tiling; do not rely on thick adhesive to hide an uneven floor."
	if tool == "TROWEL":
		if swept == 0:
			return "Do not spread adhesive over dust. Clean and prepare the substrate first."
		return "Choose a suitable notched trowel for the tile and substrate. Comb consistent ridges in one direction, respect open time and check coverage by lifting a test tile."
	if tool == "TILE":
		if adhesive == 0:
			return "Do not place a tile on a dry substrate. Apply the correct adhesive with the right notch size and observe its open time."
		return "Lower the tile carefully, use spacers or a levelling system, and keep joints consistent. Large-format tiles may need back-buttering."
	if tool == "MALLET":
		return "Seat tiles gently with a rubber mallet and verify lippage and coverage. A hollow sound can indicate poor contact; lift and correct the tile before the adhesive cures."
	if swept < 64:
		return "Work in a clean, repeatable sequence: prepare, inspect, apply adhesive, place, align and verify each bay."
	return "Keep checking substrate condition, adhesive coverage, alignment and joint consistency. Never skip waterproofing or movement joints where the specification requires them."
