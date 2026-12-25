extends SceneTree

const WorkCrew = preload("res://scripts/ai/work_crew_service.gd")

func _initialize() -> void:
	var service = WorkCrew.new()
	var denied: Dictionary = service.create_order("install_tiles", "Client")
	assert(not denied.ok)
	var created: Dictionary = service.create_order("sweep_floor", "Apprentice")
	assert(created.ok)
	var order_id := int(created.order.id)
	assert(not service.create_order("sweep_floor", "Site Supervisor").ok)
	assert(not service.verify_order(order_id, {"swept_bays":64}).ok)
	assert(service.start_order(order_id).ok)
	var early: Dictionary = service.verify_order(order_id, {"swept_bays":12})
	assert(not early.ok and not early.completed)
	assert(str(early.order.status) == "in_progress")
	var passed: Dictionary = service.verify_order(order_id, {"swept_bays":64})
	assert(passed.ok and passed.completed)
	assert(str(passed.order.status) == "completed")
	assert(service.get_orders().size() == 1)
	print("TILECRAFT WORK CREW SERVICE TESTS: ALL PASSED")
	quit(0)
