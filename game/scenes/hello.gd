extends Node2D

const CONFIG = preload("res://data/hello.json")

var marker: Vector2
var target: Vector2
var bounds: Rect2


func _ready() -> void:
	var start: Array = CONFIG.data["start"]
	marker = Vector2(start[0], start[1])
	target = marker
	var limits: Array = CONFIG.data["bounds"]
	bounds = Rect2(limits[0], limits[1], limits[2], limits[3])


func _physics_process(delta: float) -> void:
	var direction := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	var step: float = CONFIG.data["speed"] * delta
	if direction != Vector2.ZERO:
		marker += direction * step
		target = marker
	else:
		marker = marker.move_toward(target, step)
	marker = marker.clamp(bounds.position, bounds.end)
	queue_redraw()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		target = get_global_mouse_position().clamp(bounds.position, bounds.end)
	elif event is InputEventScreenTouch and event.pressed:
		target = get_canvas_transform().affine_inverse() * event.position
		target = target.clamp(bounds.position, bounds.end)


func _draw() -> void:
	var radius: float = CONFIG.data["marker_radius"]
	draw_circle(marker, radius * 2.0, Color(0.65, 0.91, 1.0, 0.16))
	draw_circle(marker, radius, Color("a7e9ff"))
	draw_circle(marker, radius * 0.4, Color.WHITE)
