from pathlib import Path

character = "Lyra"
skill = "Astral Nova"
costume = "Moonweave"
accessories = {'Hat':('Head',(0,0,1.76)), 'Staff':('HandR',(-.32,-.295,.85))}
builder = Path(__file__).resolve().parents[1] / "character_builder.py"
exec(compile(builder.read_text(), str(builder), "exec"))
