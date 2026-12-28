"""Refresh the inventory in docs/VOICE_STATUS.md without touching recordings."""
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

project = Path(__file__).resolve().parents[1]
root = project / "public/assets/audio/voices"
tracker = project / "docs/VOICE_STATUS.md"
cast = json.loads((root / "cast.json").read_text(encoding="utf-8"))["characters"]


def status(path):
    if not path.exists():
        return "missing"
    if not path.stat().st_size:
        return "empty"
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-xerror", "-i", str(path),
         "-f", "s16le", "-ar", "16000", "-ac", "1", "-"],
        stdout=subprocess.PIPE,
    )
    return "broken" if result.returncode or not any(result.stdout) else "playable"


counts = Counter()
rows = []
expected = None
for name in sorted(cast, key=lambda key: (key == "aurelia", key)):
    folder = root / name
    sheet = (folder / "README.md").read_text(encoding="utf-8")
    events = re.findall(r"^\| `([\w-]+)\.mp3`", sheet, re.M)
    if expected is None:
        expected = set(events)
    if not events or set(events) != expected or len(events) != len(expected):
        raise ValueError(f"Check recording sheet for {name}")
    slots = {event: status(folder / (event + ".mp3")) for event in events}
    counts.update(slots.values())
    ready = [key for key, value in slots.items() if value == "playable"]
    broken = [key for key, value in slots.items() if value == "broken"]
    link = f"[{name.title()}](../public/assets/audio/voices/{name}/README.md)"
    rows.append(f"| {link} | {cast[name]['name']} | {', '.join(ready) or '—'} "
                f"| {len(events) - len(ready)} | {', '.join(broken) or '—'} |")

summary = (f"**{counts['playable']} of {sum(counts.values())} playable** · "
           f"{counts['missing']} missing · {counts['empty']} empty · {counts['broken']} broken")
table = [summary, "", "Each name links to the full script. Only decoded clips with nonzero audio count.",
         "", "| Fighter | Voice | Playable events | Remaining | Broken events |",
         "| --- | --- | --- | ---: | --- |", *rows]
before, rest = tracker.read_text(encoding="utf-8").split("<!-- inventory -->")
_, after = rest.split("<!-- end inventory -->")
tracker.write_text(before + "<!-- inventory -->\n" + "\n".join(table)
                   + "\n<!-- end inventory -->" + after, encoding="utf-8")
print(summary)
