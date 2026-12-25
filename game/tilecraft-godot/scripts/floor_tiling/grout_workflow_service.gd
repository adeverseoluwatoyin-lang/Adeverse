extends RefCounted
## Simulated training workflow for filling and cleaning tile joints.

static func apply_grout(bay: MeshInstance3D, joint_width_mm: float = 3.0, grout_depth_mm: float = 8.0) -> Dictionary:
	if not bool(bay.get_meta("installed", false)):
		return {"ok": false, "message": "Install and seat the tile before grouting."}
	if not bool(bay.get_meta("spacers_inserted", false)):
		return {"ok": false, "message": "Fit and verify tile spacers before grouting."}
	if bool(bay.get_meta("grout_applied", false)):
		return {"ok": false, "message": "Grout is already applied. Clean the tile face before inspection."}
	var spacer_width := float(bay.get_meta("joint_width_mm", 0.0))
	if spacer_width <= 0.0 or absf(spacer_width - joint_width_mm) > 0.1:
		return {"ok": false, "message": "Grout width must match the installed spacer width (%.1f mm)." % spacer_width}
	if joint_width_mm < 2.0 or joint_width_mm > 8.0 or grout_depth_mm < 2.0 or grout_depth_mm > 20.0:
		return {"ok": false, "message": "Training limits: joint 2–8 mm; grout depth 2–20 mm."}
	bay.set_meta("grout_applied", true)
	bay.set_meta("grout_cleaned", false)
	bay.set_meta("grout_joint_width_mm", joint_width_mm)
	bay.set_meta("grout_depth_mm", grout_depth_mm)
	return {"ok": true, "message": "Grout worked into the joints. Allow the simulated set period, then use CLEAN."}

static func clean_grout(bay: MeshInstance3D) -> Dictionary:
	if not bool(bay.get_meta("grout_applied", false)):
		return {"ok": false, "message": "Apply grout to the joints before cleaning."}
	if bool(bay.get_meta("grout_cleaned", false)):
		return {"ok": false, "message": "This tile surface is already cleaned."}
	bay.set_meta("grout_cleaned", true)
	return {"ok": true, "message": "Tile face cleaned. Grout joints remain filled; ready for final inspection."}

static func estimate_quantity_kg(area_m2: float, tile_width_mm: float, tile_height_mm: float, joint_width_mm: float, grout_depth_mm: float, density_kg_l: float = 1.6) -> Dictionary:
	if area_m2 <= 0.0 or tile_width_mm <= 0.0 or tile_height_mm <= 0.0:
		return {"ok": false, "message": "Area and tile dimensions must be positive."}
	if joint_width_mm < 2.0 or joint_width_mm > 8.0 or grout_depth_mm <= 0.0 or density_kg_l <= 0.0:
		return {"ok": false, "message": "Check joint width, grout depth and grout density."}
	var joint_length_m_per_m2 := (1000.0 / tile_width_mm) + (1000.0 / tile_height_mm)
	var volume_l := area_m2 * joint_length_m_per_m2 * (joint_width_mm / 1000.0) * (grout_depth_mm / 1000.0) * 1000.0
	var quantity_kg := volume_l * density_kg_l
	return {"ok": true, "quantity_kg": quantity_kg, "volume_l": volume_l, "message": "Estimated grout: %.2f kg before site-specific waste allowance." % quantity_kg}
