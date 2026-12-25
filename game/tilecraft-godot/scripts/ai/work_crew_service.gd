extends RefCounted
## Deterministic work-order tracking for construction crews.
## Crew dialogue can suggest work, but only measured game state can verify completion.

const WORK_ORDERS := [
	{"id":"sweep_floor","title":"Sweep and prepare all floor bays","role":"Apprentice","counter":"swept_bays","required":64},
	{"id":"apply_adhesive","title":"Apply adhesive to all floor bays","role":"Master Tiler","counter":"adhesive_bays","required":64},
	{"id":"install_tiles","title":"Install all 64 floor tiles","role":"Master Tiler","counter":"installed_tiles","required":64}
]

const SAVE_PATH := "user://tilecraft_work_orders.cfg"

var _next_id := 1
var _orders: Array[Dictionary] = []

func _init() -> void:
	load_orders()

func save_orders() -> Error:
	var config := ConfigFile.new()
	config.set_value("work_orders", "next_id", _next_id)
	config.set_value("work_orders", "orders", _orders)
	return config.save(SAVE_PATH)

func load_orders() -> void:
	var config := ConfigFile.new()
	if config.load(SAVE_PATH) != OK:
		return
	_next_id = maxi(1, int(config.get_value("work_orders", "next_id", 1)))
	var stored: Variant = config.get_value("work_orders", "orders", [])
	_orders.clear()
	if stored is Array:
		for item in stored:
			if item is Dictionary and item.has("id") and item.has("template_id"):
				_orders.append(item.duplicate(true))

func create_order(template_id: String, assigned_role: String) -> Dictionary:
	var template := _template(template_id)
	if template.is_empty():
		return {"ok":false,"message":"Unknown work order."}
	if not _role_can_take(assigned_role, template_id):
		return {"ok":false,"message":"That role is not authorised for this work order."}
	for order in _orders:
		if str(order.get("template_id","")) == template_id and str(order.get("status","")) != "completed":
			return {"ok":false,"message":"An active work order already exists for this task."}
	var order := {
		"id":_next_id,
		"template_id":template_id,
		"title":str(template.title),
		"assigned_role":assigned_role,
		"status":"assigned",
		"created_at":Time.get_unix_time_from_system(),
		"blocker":""
	}
	_next_id += 1
	_orders.append(order)
	save_orders()
	return {"ok":true,"order":order.duplicate(true),"message":"Work order assigned to %s." % assigned_role}

func start_order(order_id: int) -> Dictionary:
	var order := _find(order_id)
	if order.is_empty():
		return {"ok":false,"message":"Work order not found."}
	if str(order.status) != "assigned":
		return {"ok":false,"message":"Only an assigned work order can be started."}
	order.status = "in_progress"
	save_orders()
	return {"ok":true,"order":order.duplicate(true),"message":"%s started. Work progress will be verified against the live site." % order.title}

func verify_order(order_id: int, game_state: Dictionary) -> Dictionary:
	var order := _find(order_id)
	if order.is_empty():
		return {"ok":false,"message":"Work order not found."}
	if str(order.status) != "in_progress":
		return {"ok":false,"message":"Start this work order before requesting verification."}
	var template := _template(str(order.template_id))
	var actual := int(game_state.get(str(template.counter), 0))
	var required := int(template.required)
	if actual < required:
		order.blocker = "%d of %d bays confirmed. The crew cannot report completion yet." % [actual, required]
		save_orders()
		return {"ok":false,"completed":false,"order":order.duplicate(true),"message":order.blocker}
	order.status = "completed"
	order.blocker = ""
	order.completed_at = Time.get_unix_time_from_system()
	save_orders()
	return {"ok":true,"completed":true,"order":order.duplicate(true),"message":"Verified by the game: %s (%d/%d)." % [order.title, actual, required]}

func get_orders() -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for order in _orders:
		result.append(order.duplicate(true))
	return result

func get_order(order_id: int) -> Dictionary:
	return _find(order_id).duplicate(true)

func _find(order_id: int) -> Dictionary:
	for order in _orders:
		if int(order.get("id",-1)) == order_id:
			return order
	return {}

func _template(template_id: String) -> Dictionary:
	for template in WORK_ORDERS:
		if str(template.id) == template_id:
			return template
	return {}

func _role_can_take(role: String, template_id: String) -> bool:
	match template_id:
		"sweep_floor":
			return role in ["Apprentice","Site Supervisor"]
		"apply_adhesive","install_tiles":
			return role in ["Master Tiler","Apprentice","Site Supervisor"]
	return false
