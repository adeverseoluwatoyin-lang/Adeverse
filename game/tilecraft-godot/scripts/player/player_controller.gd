extends Node
## Owns third-person locomotion and avatar locomotion animation.
## Gameplay interactions and persistence remain outside this controller.

var actor: CharacterBody3D
var camera_pivot: Node3D
var left_leg: MeshInstance3D
var right_leg: MeshInstance3D
var left_arm: MeshInstance3D
var right_arm: MeshInstance3D
var camera_pitch := -0.22
var walk_speed := 4.2
var sprint_speed := 6.0
var acceleration := 18.0
var braking := 22.0
var gravity := 22.0
var jump_velocity := 5.0
var animation_clock := 0.0

func configure(
	player_actor: CharacterBody3D,
	pivot: Node3D,
	leg_left: MeshInstance3D,
	leg_right: MeshInstance3D,
	arm_left: MeshInstance3D,
	arm_right: MeshInstance3D,
	initial_pitch: float = -0.22
) -> void:
	actor = player_actor
	camera_pivot = pivot
	left_leg = leg_left
	right_leg = leg_right
	left_arm = arm_left
	right_arm = arm_right
	camera_pitch = initial_pitch
	if is_instance_valid(camera_pivot):
		camera_pivot.rotation.x = camera_pitch

func rotate_camera(relative: Vector2, sensitivity: float = 0.0025) -> void:
	if not is_instance_valid(actor) or not is_instance_valid(camera_pivot):
		return
	actor.rotate_y(-relative.x * sensitivity)
	camera_pitch = clampf(camera_pitch - relative.y * sensitivity * 0.88, -0.95, 0.25)
	camera_pivot.rotation.x = camera_pitch

func _physics_process(delta: float) -> void:
	if not is_instance_valid(actor):
		return
	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var movement_direction := (actor.global_transform.basis * Vector3(input_vector.x, 0.0, input_vector.y)).normalized()
	var target_speed := sprint_speed if Input.is_key_pressed(KEY_SHIFT) else walk_speed
	var target_velocity := movement_direction * target_speed
	var rate := acceleration if movement_direction.length_squared() > 0.001 else braking

	actor.velocity.x = move_toward(actor.velocity.x, target_velocity.x, rate * delta)
	actor.velocity.z = move_toward(actor.velocity.z, target_velocity.z, rate * delta)

	if not actor.is_on_floor():
		actor.velocity.y -= gravity * delta
	else:
		actor.velocity.y = -0.1

	if Input.is_action_just_pressed("jump") and actor.is_on_floor():
		actor.velocity.y = jump_velocity

	actor.move_and_slide()

func _process(delta: float) -> void:
	animation_clock += delta
	if not is_instance_valid(left_leg) or not is_instance_valid(right_leg):
		return
	var moving := Vector2(
		Input.get_axis("move_left", "move_right"),
		Input.get_axis("move_forward", "move_back")
	).length() > 0.1
	var swing := sin(animation_clock * 9.0) * 0.48 if moving else 0.0
	left_leg.rotation.x = swing
	right_leg.rotation.x = -swing
	if is_instance_valid(left_arm):
		left_arm.rotation.x = -swing * 0.65
	if is_instance_valid(right_arm):
		right_arm.rotation.x = swing * 0.65
