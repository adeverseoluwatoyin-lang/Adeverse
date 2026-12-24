extends RefCounted
class_name TileCraftBusinessSimulation
## Deterministic business rules. All currency is simulated game currency.

const STARTING_CASH := 250000.0
const GROUT_DENSITY_KG_M3 := 1600.0

var cash: float = STARTING_CASH
var inventory: Dictionary = {
	"tile_boxes": 0,
	"adhesive_bags": 0,
	"grout_bags": 0,
	"spacer_packs": 0,
	"leveling_clip_packs": 0,
	"waterproofing_units": 0,
	"tools": 0
}
var transactions: Array[Dictionary] = []
var total_expenses := 0.0
var total_income := 0.0
var suppliers: Array[Dictionary] = [
	{"name": "ProTile Wholesale", "rating": 5, "lead_days": 2},
	{"name": "BuildRight Materials", "rating": 4, "lead_days": 1},
	{"name": "PrimeFix Supplies", "rating": 4, "lead_days": 3}
]
var purchase_orders: Array[Dictionary] = []
var workforce: Array[Dictionary] = []

func calculate_quote(data: Dictionary) -> Dictionary:
	var area := maxf(float(data.get("area_m2", 0.0)), 0.0)
	var waste := clampf(float(data.get("waste_percent", 10.0)), 0.0, 50.0) / 100.0
	var tile_price := maxf(float(data.get("tile_price_m2", 0.0)), 0.0)
	var adhesive_coverage := maxf(float(data.get("adhesive_coverage_m2", 4.0)), 0.1)
	var adhesive_price := maxf(float(data.get("adhesive_bag_price", 0.0)), 0.0)
	var tile_width := maxf(float(data.get("tile_width_mm", 600.0)), 1.0)
	var tile_height := maxf(float(data.get("tile_height_mm", 600.0)), 1.0)
	var joint_width := maxf(float(data.get("joint_width_mm", 3.0)), 0.0)
	var grout_depth := maxf(float(data.get("grout_depth_mm", 8.0)), 0.0)
	var grout_bag_kg := maxf(float(data.get("grout_bag_kg", 5.0)), 0.1)
	var grout_bag_price := maxf(float(data.get("grout_bag_price", 0.0)), 0.0)
	var labour_rate := maxf(float(data.get("labour_per_m2", 0.0)), 0.0)
	var transport := maxf(float(data.get("transport", 0.0)), 0.0)
	var overhead_rate := clampf(float(data.get("overhead_percent", 0.0)), 0.0, 100.0) / 100.0
	var margin_rate := clampf(float(data.get("profit_percent", 0.0)), 0.0, 200.0) / 100.0

	var ordered_area := area * (1.0 + waste)
	var tile_cost := ordered_area * tile_price
	var adhesive_bags := int(ceil(area / adhesive_coverage))
	var adhesive_cost := adhesive_bags * adhesive_price
	# Approximate grout kg/m²: ((L+W)/(L*W))*joint*depth*density.
	var grout_kg_per_m2 := ((tile_width + tile_height) / (tile_width * tile_height)) * joint_width * grout_depth * (GROUT_DENSITY_KG_M3 / 1000.0)
	var grout_kg := grout_kg_per_m2 * area
	var grout_bags := int(ceil(grout_kg / grout_bag_kg))
	var grout_cost := grout_bags * grout_bag_price
	var labour_cost := area * labour_rate
	var direct_cost := tile_cost + adhesive_cost + grout_cost + labour_cost + transport
	var overhead_cost := direct_cost * overhead_rate
	var cost_total := direct_cost + overhead_cost
	var profit := cost_total * margin_rate
	return {
		"area_m2": area,
		"tile_order_m2": ordered_area,
		"tile_cost": tile_cost,
		"adhesive_bags": adhesive_bags,
		"adhesive_cost": adhesive_cost,
		"grout_kg": grout_kg,
		"grout_bags": grout_bags,
		"grout_cost": grout_cost,
		"labour_cost": labour_cost,
		"transport_cost": transport,
		"direct_cost": direct_cost,
		"overhead_cost": overhead_cost,
		"cost_total": cost_total,
		"profit": profit,
		"quotation": cost_total + profit
	}

func buy_stock(item: String, quantity: int, unit_cost: float) -> Dictionary:
	if not inventory.has(item):
		return {"ok": false, "message": "Unknown inventory item."}
	if quantity <= 0 or unit_cost < 0.0:
		return {"ok": false, "message": "Enter a positive quantity and a valid unit cost."}
	var total := float(quantity) * unit_cost
	if total > cash:
		return {"ok": false, "message": "Insufficient business cash for this purchase."}
	cash -= total
	inventory[item] = int(inventory[item]) + quantity
	total_expenses += total
	transactions.append({"type": "STOCK PURCHASE", "item": item, "quantity": quantity, "amount": total})
	return {"ok": true, "message": "Stock purchased.", "amount": total}

func record_expense(category: String, amount: float, note: String = "") -> Dictionary:
	if category.strip_edges().is_empty() or amount <= 0.0:
		return {"ok": false, "message": "Enter an expense category and an amount above zero."}
	if amount > cash:
		return {"ok": false, "message": "Insufficient business cash for this expense."}
	cash -= amount
	total_expenses += amount
	transactions.append({"type": "EXPENSE", "category": category, "note": note, "amount": amount})
	return {"ok": true, "message": "Expense recorded.", "amount": amount}

func pay_worker(worker_name: String, amount: float) -> Dictionary:
	if worker_name.strip_edges().is_empty():
		return {"ok": false, "message": "Enter the worker's name."}
	var result := record_expense("PAYROLL", amount, worker_name)
	if bool(result.get("ok", false)):
		result["message"] = "Worker paid and payroll recorded."
	return result

func receive_income(source: String, amount: float) -> Dictionary:
	if source.strip_edges().is_empty() or amount <= 0.0:
		return {"ok": false, "message": "Enter an income source and amount above zero."}
	cash += amount
	total_income += amount
	transactions.append({"type": "INCOME", "source": source, "amount": amount})
	return {"ok": true, "message": "Income received.", "amount": amount}

func register_supplier(name: String, lead_days: int = 2, rating: int = 3) -> Dictionary:
	var clean_name := name.strip_edges()
	if clean_name.is_empty() or lead_days < 0 or rating < 1 or rating > 5:
		return {"ok": false, "message": "Enter a supplier name, valid lead time and rating from 1 to 5."}
	for supplier in suppliers:
		if str(supplier.get("name", "")).to_lower() == clean_name.to_lower():
			return {"ok": false, "message": "This supplier is already registered."}
	suppliers.append({"name": clean_name, "lead_days": lead_days, "rating": rating})
	return {"ok": true, "message": "Supplier registered."}

func place_supplier_order(supplier_name: String, item: String, quantity: int, unit_cost: float, game_day: int) -> Dictionary:
	if not inventory.has(item) or quantity <= 0 or unit_cost < 0.0:
		return {"ok": false, "message": "Check the stock item, quantity and unit cost."}
	var supplier_found := false
	var lead_days := 0
	for supplier in suppliers:
		if str(supplier.get("name", "")).to_lower() == supplier_name.strip_edges().to_lower():
			supplier_found = true
			lead_days = int(supplier.get("lead_days", 2))
			break
	if not supplier_found:
		return {"ok": false, "message": "Register or select a known supplier first."}
	var total := float(quantity) * unit_cost
	if total > cash:
		return {"ok": false, "message": "Insufficient cash to place this supplier order."}
	cash -= total
	total_expenses += total
	var order_id := "PO-%04d" % (purchase_orders.size() + 1)
	purchase_orders.append({"id": order_id, "supplier": supplier_name.strip_edges(), "item": item, "quantity": quantity, "amount": total, "ordered_day": game_day, "due_day": game_day + lead_days, "status": "IN TRANSIT"})
	transactions.append({"type": "SUPPLIER ORDER", "order_id": order_id, "supplier": supplier_name.strip_edges(), "item": item, "quantity": quantity, "amount": total})
	return {"ok": true, "message": "%s placed. Expected delivery: game day %d." % [order_id, game_day + lead_days], "order_id": order_id}

func receive_due_orders(game_day: int) -> int:
	var received := 0
	for order in purchase_orders:
		if str(order.get("status", "")) == "IN TRANSIT" and int(order.get("due_day", 999999)) <= game_day:
			var item := str(order.get("item", ""))
			if inventory.has(item):
				inventory[item] = int(inventory[item]) + int(order.get("quantity", 0))
				order["status"] = "DELIVERED"
				received += 1
				transactions.append({"type": "STOCK DELIVERY", "order_id": str(order.get("id", "")), "item": item, "quantity": int(order.get("quantity", 0)), "amount": 0.0})
	return received

func consume_stock(requirements: Dictionary) -> Dictionary:
	for item in requirements:
		var quantity := int(requirements[item])
		if not inventory.has(item) or quantity < 0:
			return {"ok": false, "message": "Invalid stock requirement: %s." % str(item)}
		if int(inventory[item]) < quantity:
			return {"ok": false, "message": "Insufficient %s. Need %d; available %d." % [str(item).replace("_", " "), quantity, int(inventory[item])]}
	for item in requirements:
		inventory[item] = int(inventory[item]) - int(requirements[item])
	transactions.append({"type": "STOCK CONSUMED", "requirements": requirements.duplicate(true), "amount": 0.0})
	return {"ok": true, "message": "Required materials issued from inventory."}

func inventory_reorder_alerts(threshold: int = 5) -> Array[String]:
	var alerts: Array[String] = []
	for item in inventory:
		if int(inventory[item]) <= threshold:
			alerts.append("%s is low (%d remaining)." % [str(item).replace("_", " ").capitalize(), int(inventory[item])])
	return alerts

func hire_worker(name: String, role: String, skill_level: int = 1, daily_wage: float = 0.0) -> Dictionary:
	var clean_name := name.strip_edges()
	if clean_name.is_empty() or role.strip_edges().is_empty() or skill_level < 1 or skill_level > 5 or daily_wage < 0.0:
		return {"ok": false, "message": "Enter a worker name, role, skill level 1–5 and valid wage."}
	for worker in workforce:
		if str(worker.get("name", "")).to_lower() == clean_name.to_lower():
			return {"ok": false, "message": "This worker is already on the team."}
	workforce.append({"name": clean_name, "role": role.strip_edges(), "skill_level": skill_level, "daily_wage": daily_wage, "experience": 0})
	return {"ok": true, "message": "%s joined as %s." % [clean_name, role.strip_edges()]}

func train_worker(name: String, experience_points: int = 10) -> Dictionary:
	if experience_points <= 0:
		return {"ok": false, "message": "Training points must be above zero."}
	for worker in workforce:
		if str(worker.get("name", "")).to_lower() == name.strip_edges().to_lower():
			worker["experience"] = int(worker.get("experience", 0)) + experience_points
			var new_level := mini(5, 1 + int(int(worker["experience"]) / 50))
			worker["skill_level"] = maxi(int(worker.get("skill_level", 1)), new_level)
			return {"ok": true, "message": "%s trained. Skill level: %d/5." % [name, int(worker["skill_level"])]}
	return {"ok": false, "message": "Worker not found."}

func inventory_summary() -> String:
	var lines := PackedStringArray(["INVENTORY ON HAND"])
	for item in inventory:
		lines.append("%s: %d" % [str(item).replace("_", " ").capitalize(), int(inventory[item])])
	return "\n".join(lines)

func financial_summary() -> String:
	return "Cash: ₦%.2f\nIncome recorded: ₦%.2f\nExpenses recorded: ₦%.2f\nNet movement: ₦%.2f" % [cash, total_income, total_expenses, total_income - total_expenses]

func save_state(path: String = "user://tilecraft_business.cfg") -> bool:
	var config := ConfigFile.new()
	config.set_value("business", "cash", cash)
	config.set_value("business", "inventory", inventory)
	config.set_value("business", "transactions", transactions)
	config.set_value("business", "total_expenses", total_expenses)
	config.set_value("business", "total_income", total_income)
	config.set_value("business", "suppliers", suppliers)
	config.set_value("business", "purchase_orders", purchase_orders)
	config.set_value("business", "workforce", workforce)
	return config.save(path) == OK

func load_state(path: String = "user://tilecraft_business.cfg") -> bool:
	var config := ConfigFile.new()
	if config.load(path) != OK:
		return false
	cash = float(config.get_value("business", "cash", STARTING_CASH))
	inventory = config.get_value("business", "inventory", inventory)
	transactions.clear()
	var saved_transactions: Array = config.get_value("business", "transactions", [])
	for entry in saved_transactions:
		if entry is Dictionary:
			transactions.append(entry)
	total_expenses = float(config.get_value("business", "total_expenses", 0.0))
	total_income = float(config.get_value("business", "total_income", 0.0))
	suppliers.clear()
	for supplier in config.get_value("business", "suppliers", suppliers):
		if supplier is Dictionary:
			suppliers.append(supplier)
	purchase_orders.clear()
	for order in config.get_value("business", "purchase_orders", []):
		if order is Dictionary:
			purchase_orders.append(order)
	workforce.clear()
	for worker in config.get_value("business", "workforce", []):
		if worker is Dictionary:
			workforce.append(worker)
	return true
