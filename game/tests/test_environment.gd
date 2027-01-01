extends GutTest


func test_vector_clamp_keeps_marker_inside_bounds() -> void:
	var minimum := Vector2(48, 150)
	var maximum := Vector2(1232, 610)
	assert_eq(Vector2(-20, 900).clamp(minimum, maximum), Vector2(48, 610))
