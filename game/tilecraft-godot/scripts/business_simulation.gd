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
	return true
