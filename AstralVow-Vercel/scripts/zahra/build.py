from pathlib import Path

character = "Zahra"
skill = "Solar Flare"
costume = "Heliograph"
animation_fps = 60
accessories = {
    "Halo": ("Head", (0, .145, 1.645)),
    "Spear": ("Spine", (0, -.295, .85)),
    "Corona": ("Spear", (.827, -.295, .85)),
}
builder = Path(__file__).resolve().parents[1] / "character_builder.py"
exec(compile(builder.read_text(), str(builder), "exec"))
