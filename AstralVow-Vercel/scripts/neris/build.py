from pathlib import Path

character = "Neris"
skill = "Stormseeker"
costume = "Windward"
animation_fps = 60
accessories = {
    "WingL": ("Spine", (.135, .116, 1.235)),
    "WingR": ("Spine", (-.135, .116, 1.235)),
    "Bow": ("Spine", (.32, -.295, .85)),
    "Nock": ("Bow", (.32, -.155, .91)),
    "Arrow": ("Nock", (.32, -.155, .91)),
}
builder = Path(__file__).resolve().parents[1] / "character_builder.py"
exec(compile(builder.read_text(), str(builder), "exec"))
