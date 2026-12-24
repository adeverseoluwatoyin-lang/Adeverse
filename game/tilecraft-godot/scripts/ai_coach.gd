extends RefCounted
## Offline role-based dialogue prototype. No external service or API key is required.
## The game remains authoritative for measurements, quantities, inspections and safety.

func answer(context: Dictionary) -> String:
	return answer_role("Master Tiler", "What should I do next?", context)

func answer_role(role: String, question: String, context: Dictionary) -> String:
	var q := question.to_lower()
	var installed: int = int(context.get("installed", 0))
	var swept: int = int(context.get("swept", 0))
	var adhesive: int = int(context.get("adhesive", 0))
	var tool: String = str(context.get("selected_tool", "BROOM"))

	if _has_any(q, ["hello", "hi", "good morning", "who are you"]):
		return _greeting(role)
	if _has_any(q, ["price", "cost", "quote", "budget", "charge"]):
		return _pricing_reply(role)
	if _has_any(q, ["how many", "quantity", "calculate", "area", "measurement", "measure"]):
		return "I can explain the method, but the game's estimator must calculate quantities from verified dimensions. Measure length × width, subtract areas that are excluded, then add a realistic cutting/waste allowance. Never guess site dimensions."
	if _has_any(q, ["waterproof", "leak", "shower", "bathroom"]):
		return "For wet areas, use a compatible waterproofing system on the specified substrate, treat corners and pipe penetrations with the system's accessories, respect curing times, and complete the required water test before tiling. Follow the product data sheet and local code."
	if _has_any(q, ["adhesive", "cement", "mortar", "thinset", "glue"]):
		return "Choose adhesive for the tile type, substrate and exposure. Measure clean water accurately, mix to the manufacturer's ratio, allow the stated slake time, remix if directed, and never add water after the mix has started to set. Observe pot life and open time."
	if _has_any(q, ["grout", "joint", "haze"]):
		return "Use grout suited to the joint width and exposure. Pack joints fully, hold the float diagonally, clean at the correct time with a well-wrung sponge, and remove haze using the product guidance without washing grout out."
	if _has_any(q, ["cut", "saw", "hole", "outlet", "pipe"]):
		return "Measure and mark twice, support the tile, and choose a cutter suited to the material and cut. Use a wet saw for many porcelain cuts; use the appropriate hole saw for penetrations. Wear eye, hearing and respiratory protection as required."
	if _has_any(q, ["safety", "ppe", "dust", "protect", "danger"]):
		return "Safety first: use suitable eye, hearing, hand, knee and respiratory protection; control silica dust with wet cutting or approved extraction; keep cables and walkways clear; and isolate tools before changing blades."
	if _has_any(q, ["pattern", "design", "herringbone", "chevron", "colour", "color"]):
		return "Before fixing, dry-lay a sample area, establish a centreline and check the perimeter cuts. Herringbone and chevron need accurate setting-out; balance visible cuts and confirm the client-approved sample before installation."
	if _has_any(q, ["next", "start", "begin", "what should", "help me"]):
		return _next_step(role, installed, swept, adhesive, tool)

	match role:
		"Master Tiler":
			return "A professional finish starts with a sound, clean and flat substrate. Set out reference lines, choose a compatible system, keep adhesive coverage high, maintain consistent joints and inspect lippage as you work."
		"Site Supervisor":
			return "Site sequence: confirm drawings and scope, inspect substrate and moisture, protect adjacent finishes, verify materials and batch numbers, brief the team, then record hold-point inspections before covering critical work."
		"Client":
			return "I want a neat, durable finish with consistent joints and clean edges. Please explain the tile options, expected programme, what is included in the quote and how you will protect the rest of my property."
		"Apprentice":
			return "I'm ready to help. Give me one clear task at a time, tell me the quality standard, and check my work before the next stage. I won't cover work that has not been inspected."
		"Shop Assistant":
			return "Tell me the tile material, size, substrate and whether the area is wet or outdoors. I can help compare suitable adhesives, grout, trims and tools, but always confirm compatibility against the manufacturer's technical sheet."
		"Design Consultant":
			return "Let's choose the tile, pattern, grout colour and edge finish together. A dry layout and sample board will help us check scale, lighting, slip resistance and perimeter cuts before committing."
		"Project Manager":
			return "Break the job into survey, procurement, preparation, installation, curing, grouting and handover. Track labour, delivery dates, dependencies, variations and inspection sign-offs before promising a completion date."
		"Safety Officer":
			return "Pause and assess the task before work starts. Check PPE, ventilation, dust control, wet-area electrical risks, lifting technique, housekeeping and tool guards. Stop work if an unsafe condition cannot be controlled."
	return "Tell me the site type, tile material and the problem you are trying to solve. I will guide the next practical step."

func _next_step(role: String, installed: int, swept: int, adhesive: int, tool: String) -> String:
	if installed >= 64:
		return "The practice floor is complete. Move to a final inspection: check lippage, joints, surface cleanliness and any hollow-sounding areas before handover."
	if swept == 0 or tool == "BROOM":
		return "Begin with preparation. Sweep a bay, then inspect the substrate for cracks, contamination, moisture and level defects."
	if swept > 0 and adhesive == 0:
		return "Inspect the prepared substrate with the level. Correct defects first; then select and mix a compatible adhesive."
	if adhesive > 0 and installed == 0:
		return "Place a tile carefully, align it with spacers, seat it evenly and verify coverage. Lift a test tile to confirm transfer before continuing."
	return "Continue one bay at a time: prepare, inspect, spread adhesive, place, align, seat and verify. Keep the work area clean and record defects rather than hiding them."

func _greeting(role: String) -> String:
	return "Hello. I'm your TileCraft %s. Ask me about the job, tools, materials, quality or safe work practices." % role

func _pricing_reply(role: String) -> String:
	if role == "Client":
		return "Please provide a measured scope, tile selection, substrate condition, pattern, trims and location. I expect a written quote that separates materials, labour, preparation, waste, exclusions and variations."
	return "Build a transparent quote from verified measurements, material specifications, preparation needs, labour, trims, delivery, waste allowance and contingency. Confirm local rates and exclusions with the client before work begins."

func _has_any(value: String, terms: Array) -> bool:
	for term in terms:
		if value.contains(str(term)):
			return true
	return false
