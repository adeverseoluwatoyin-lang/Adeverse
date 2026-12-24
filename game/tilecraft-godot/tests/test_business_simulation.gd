extends SceneTree

const Business = preload("res://scripts/business_simulation.gd")

func _initialize() -> void:
	var business = Business.new()
	_test_quote_math(business)
	_test_stock_purchase(business)
	_test_expense_and_payroll(business)
	_test_income(business)
	_test_supplier_and_inventory_flow(business)
	_test_workforce_progression(business)
	_test_save_and_restore(business)
	print("TILECRAFT BUSINESS TESTS: ALL PASSED")
	quit(0)

func _test_quote_math(business: RefCounted) -> void:
	var quote: Dictionary = business.calculate_quote({
		"area_m2": 20.0,
		"waste_percent": 10.0,
		"tile_price_m2": 10000.0,
		"adhesive_coverage_m2": 4.0,
		"adhesive_bag_price": 8000.0,
		"tile_width_mm": 600.0,
		"tile_height_mm": 600.0,
		"joint_width_mm": 3.0,
		"grout_depth_mm": 8.0,
		"grout_bag_kg": 5.0,
		"grout_bag_price": 2500.0,
		"labour_per_m2": 5000.0,
		"transport": 10000.0,
		"overhead_percent": 10.0,
		"profit_percent": 20.0
	})
	assert(is_equal_approx(float(quote["tile_order_m2"]), 22.0))
	assert(int(quote["adhesive_bags"]) == 5)
	assert(int(quote["grout_bags"]) >= 1)
	assert(float(quote["quotation"]) > float(quote["cost_total"]))
	assert(float(quote["quotation"]) > 0.0)

func _test_stock_purchase(business: RefCounted) -> void:
	var before: float = business.cash
	var result: Dictionary = business.buy_stock("adhesive_bags", 3, 10000.0)
	assert(bool(result["ok"]))
	assert(int(business.inventory["adhesive_bags"]) == 3)
	assert(is_equal_approx(business.cash, before - 30000.0))
	var rejected: Dictionary = business.buy_stock("adhesive_bags", 1, 999999999.0)
	assert(not bool(rejected["ok"]))
	assert(int(business.inventory["adhesive_bags"]) == 3)

func _test_expense_and_payroll(business: RefCounted) -> void:
	var before: float = business.cash
	var result: Dictionary = business.record_expense("Fuel", 5000.0, "Delivery")
	assert(bool(result["ok"]))
	assert(is_equal_approx(business.cash, before - 5000.0))
	var payroll: Dictionary = business.pay_worker("Tunde", 12000.0)
	assert(bool(payroll["ok"]))
	var rejected: Dictionary = business.pay_worker("", 100.0)
	assert(not bool(rejected["ok"]))

func _test_income(business: RefCounted) -> void:
	var before: float = business.cash
	var result: Dictionary = business.receive_income("Test contract deposit", 25000.0)
	assert(bool(result["ok"]))
	assert(is_equal_approx(business.cash, before + 25000.0))

func _test_supplier_and_inventory_flow(business: RefCounted) -> void:
	var registration: Dictionary = business.register_supplier("Test Supplier", 2, 5)
	assert(bool(registration["ok"]))
	assert(not bool(business.register_supplier("test supplier", 2, 5)["ok"]))
	var before: float = business.cash
	var order: Dictionary = business.place_supplier_order("Test Supplier", "tile_boxes", 12, 1000.0, 10)
	assert(bool(order["ok"]))
	assert(is_equal_approx(business.cash, before - 12000.0))
	assert(int(business.inventory["tile_boxes"]) == 0)
	assert(business.receive_due_orders(11) == 0)
	assert(business.receive_due_orders(12) == 1)
	assert(int(business.inventory["tile_boxes"]) == 12)
	var failed_consume: Dictionary = business.consume_stock({"tile_boxes": 13, "adhesive_bags": 1})
	assert(not bool(failed_consume["ok"]))
	assert(int(business.inventory["tile_boxes"]) == 12)
	var consumed: Dictionary = business.consume_stock({"tile_boxes": 4})
	assert(bool(consumed["ok"]))
	assert(int(business.inventory["tile_boxes"]) == 8)
	assert(business.inventory_reorder_alerts(8).size() > 0)

func _test_workforce_progression(business: RefCounted) -> void:
	var hired: Dictionary = business.hire_worker("Musa", "Apprentice", 1, 2500.0)
	assert(bool(hired["ok"]))
	assert(not bool(business.hire_worker("musa", "Tiler", 1, 3000.0)["ok"]))
	var trained: Dictionary = business.train_worker("Musa", 100)
	assert(bool(trained["ok"]))
	assert(int(business.workforce[0]["skill_level"]) == 3)
	assert(not bool(business.train_worker("Unknown", 10)["ok"]))

func _test_save_and_restore(source: RefCounted) -> void:
	var save_path := "user://tilecraft_business_test.cfg"
	assert(source.save_state(save_path))
	var restored = Business.new()
	assert(restored.load_state(save_path))
	assert(is_equal_approx(restored.cash, source.cash))
	assert(restored.inventory == source.inventory)
	assert(restored.transactions.size() == source.transactions.size())
	assert(restored.purchase_orders.size() == source.purchase_orders.size())
	assert(restored.workforce.size() == source.workforce.size())
	assert(restored.suppliers.size() == source.suppliers.size())
	DirAccess.remove_absolute(ProjectSettings.globalize_path(save_path))
