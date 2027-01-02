from pathlib import Path

character = "Vesper"
skill = "Crimson Reap"
costume = "Bloodrose"
accessories = {'BladeR':('HandR',(-.32,-.295,.85)), 'BladeL':('HandL',(.32,-.295,.85))}
builder = Path(__file__).resolve().parents[1] / "character_builder.py"
exec(compile(builder.read_text(), str(builder), "exec"))
