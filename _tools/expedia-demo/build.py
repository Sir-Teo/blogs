"""From the repo root, run python3 _tools/expedia-demo/build.py (requires openpyxl).
Keep both original files in the ignored _tools/private/expedia directory.
"""
import json
from collections import defaultdict
from datetime import date
from io import BytesIO
from pathlib import Path
from statistics import median
from zipfile import ZipFile

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets/data/expedia/planning.json"


def read_itineraries():
    with ZipFile(ROOT / "_tools/private/expedia/export.zip") as archive:
        name, = [n for n in archive.namelist() if Path(n).name.startswith("Booking_Itin") and n.endswith(".xlsx")]
        sheet = load_workbook(BytesIO(archive.read(name)), read_only=True, data_only=True).active
        rows = sheet.iter_rows(max_col=5, values_only=True)
        assert next(rows) == ("itin number", "transaction type", "transaction date", "booking date", "start date")
        grouped = defaultdict(list)
        for key, code, _, booked, start in rows:
            assert key and code in (100, 101) and booked <= start
            grouped[key].append((booked.date(), start.date(), code))
    assert sum(map(len, grouped.values())) == 112 and len(grouped) == 73
    for entries in grouped.values():
        booked, = {b for b, _, _ in entries}
        yield booked, min(s for _, s, _ in entries), any(c == 101 for _, _, c in entries)


def build():
    records = list(read_itineraries())
    assert max(b for b, _, _ in records) == date(2026, 10, 27)
    assert sum(flag for _, _, flag in records) == 10
    result = []
    for year in range(2023, 2027):
        leads = sorted((s-b).days for b, s, _ in records if b.year == year)
        result.append(dict(year=year, leads=leads))
    assert [len(y['leads']) for y in result] == [11, 15, 21, 24]
    assert [median(y['leads']) for y in result] == [6, 9, 21, 50]
    return result


if __name__ == "__main__":
    data = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n")
