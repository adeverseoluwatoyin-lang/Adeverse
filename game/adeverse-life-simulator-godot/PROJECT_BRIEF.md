# ADEVERSE — Real World Life Simulator
## Godot 4 Project Design Brief

This is a separate life-simulation game. Do not merge its scenes or gameplay with the existing TileCraft construction simulator.

### Core concept
One individual, multiple lives, unlimited possibilities. Build a world of purposeful experiences, not decorative empty spaces. Every visible object should have a gameplay purpose.

### World hierarchy
World > District > Building > Room > Interaction

Load only the active district. Load building interiors as separate scenes and unload the previous district/interior when appropriate.

### District rollout order
1. Home District: player residence, one street, small shops.
2. Academic District: academic hall, library, science lab.
3. Work District: executive tower, creative studio.
4. Social District: Lagos Social Garden, café, hangout area.
5. Travel District: London, Paris and Dubai as separate travel maps.

Build one district at a time. Do not create all districts in the first release.

### First playable MVP — strict scope
- One street.
- Player house with bedroom, living room, bathroom and kitchen.
- One academic building.
- One social spot.

Do not add extra cities or buildings until this MVP runs smoothly.

### Core gameplay loop
Wake up > check phone for daily mission > go to school/work > earn money or knowledge > eat, rest and socialise > unlock an item/place > sleep and save.

Free roaming is allowed, but daily missions should provide clear direction.

### Five priority interactions
1. Door: open/close with animation and sound.
2. Sit/Sleep: sit on chairs and lie on beds; resting advances time and restores energy.
3. Phone: in-game phone for map, missions, money, contacts and travel.
4. Vehicle: enter, drive, park and exit. Implement after the MVP foundation is stable.
5. NPC Talk: approach an NPC, interact, and open dialogue.

Characters must move and collide convincingly. Prevent floating, wall clipping and unintended pass-through.

### UI
Keep the HUD minimal: health/energy, money, time and mini-map. The in-game phone is the main menu. Avoid overcrowding the screen.

### Performance
Use street chunk loading. Load interiors separately. Avoid heavy non-interactive objects. Prioritise smooth gameplay over visual complexity.

### Required Godot folder structure
```
res://
  scenes/
    world/
    districts/
    buildings/
    interiors/
    player/
    npc/
    vehicles/
    ui/
  scripts/
    autoload/
    player/
    systems/
  assets/
    models/
    textures/
    audio/
    animations/
```

### Scene architecture
Do not build the game in one giant scene.
- Main.tscn: persistent root containing the player, UI and currently loaded district.
- HomeDistrict.tscn
- AcademicDistrict.tscn
- SocialDistrict.tscn
- PlayerHouse_Interior.tscn
- AcademicHall_Interior.tscn

Use scene changes or controlled scene instancing for doors/interiors. Unload inactive districts and interiors.

### Autoload singletons
- GameManager.gd: time, day, money, energy and save/load.
- MissionManager.gd: daily missions and objectives.
- InteractionManager.gd: shared interaction prompts and dispatch.

### Player scene contract
Player.tscn should use CharacterBody3D with:
- CollisionShape3D
- MeshInstance3D or Skeleton3D character visual
- AnimationPlayer
- SpringArm3D with Camera3D
- RayCast3D for interaction detection

Support keyboard/controller input and mobile touch controls as appropriate. Use deliberate collision layers and masks.

### Shared interaction contract
Use one base Interactable.gd contract. The player aims at/approaches an interactable, the RayCast detects it, the UI displays a contextual prompt, and the object handles the interaction. Door, Bed, Chair, Car and NPC should extend or implement this shared contract rather than inventing unrelated interaction systems.

### Collision layer plan
- Layer 1: World / Buildings
- Layer 2: Player
- Layer 3: NPC
- Layer 4: Vehicle
- Layer 5: Interactable

### Implementation order
1. Establish clean project folders, autoloads and scene transitions.
2. Build the Home District street and house exterior.
3. Build the separate house interior.
4. Implement a working animated door transition.
5. Implement bed sleep, time advancement and energy restoration.
6. Implement the phone UI with Map, Mission and Money.
7. Add the academic building and one social spot only after the home loop works.
8. Add NPCs and vehicles after collision, movement and performance are stable.

### Acceptance criteria for the first playable build
- Player is visibly third-person and controllable.
- Player cannot walk through walls/floors and does not float.
- Exterior/interior transitions work and do not duplicate or lose the player.
- Door opens/closes with animation and sound.
- Bed interaction advances the game clock and restores energy.
- Phone opens/closes and displays map, mission and money.
- Daily mission gives the player a clear next action.
- Save/load preserves time, money, energy and mission progress.
- Only the active district/interior is loaded.
- Performance is smooth on the target Android device before scope expands.

**Final rule: Quality over quantity. One small district that feels real is better than a large empty world.**
