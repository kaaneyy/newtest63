from pathlib import Path

character = "Bruna"
# Extra samples keep both wrists on the shaft through the rapid downswing.
animation_fps = 60
skill = "Stonehaven"
costume = "Kilnplate"
accessories = {
    "Hammer": ("Spine", (0, -.295, .85)),
    "Hair": ("Head", (0, .12, 1.81)),
}
builder = Path(__file__).resolve().parents[1] / "character_builder.py"
exec(compile(builder.read_text(), str(builder), "exec"))
