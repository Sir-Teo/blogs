"""Audit assets/data/duolingo/overview.json against the post prose and privacy rules."""
import json
import re
from collections import Counter
from datetime import date
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from privacy import private_tokens  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "assets" / "data" / "duolingo" / "overview.json"
POST = ROOT / "_posts" / "2026-11-09-reading-my-own-duolingo-export.markdown"

d = json.loads(DATA.read_text())
raw = DATA.read_text()
post = POST.read_text()

# 1. Privacy: no identifiers or sensitive attributes in the published JSON.
# Generic patterns are listed here; personal values live in a git-ignored local file.
FORBIDDEN = ["@", "masculine", "feminine"] + private_tokens("duolingo")
for token in FORBIDDEN:
    assert token not in raw.lower(), f"Privacy check failed on token: {token}"

# 2. League totals and milestones.
weeks = d["weeks"]
assert len(weeks) == 151
assert sum(w["xp"] for w in weeks) == 128780
assert sum(w["xp"] for w in weeks if w["week"].startswith("2024")) == 99018
assert sum(w["xp"] for w in weeks if w["week"].startswith("2025")) == 18630
assert sum(w["xp"] for w in weeks if w["week"].startswith("2026")) == 11132
peak = max(weeks, key=lambda w: w["xp"])
assert (peak["week"], peak["xp"]) == ("2024-07-01", 5833)

league_weeks = [w for w in weeks if w["kind"] == "league"]
results = Counter(w.get("result") for w in league_weeks)
assert results["up"] == 53 and results["down"] == 44 and results["stay"] == 49
amethyst_weeks = sum(1 for w in league_weeks if w["tier"] == 6)
assert amethyst_weeks == 34

# First climb: 9 promotions in a row from 2024-01-09 to 2024-03-11, 40,705 XP across 10 weeks.
climb = [w for w in league_weeks if "2024-01-09" <= w["week"] <= "2024-03-11"]
assert len(climb) == 10 and sum(w["xp"] for w in climb) == 40705
assert [w["tier"] for w in climb] == list(range(10))

# Second climb into Diamond: 5,272 XP in Mar 2024 vs 266 XP in Sep 2026.
w_mar24 = next(w for w in league_weeks if w["week"] == "2024-03-04")
w_sep26 = next(w for w in league_weeks if w["week"] == "2026-09-27")
assert w_mar24["xp"] == 5272 and w_sep26["xp"] == 266

# Diamond: one week each in March 2024, July 2024 and January 2026, then October 2026.
assert [w["week"] for w in league_weeks if w["tier"] == 9] == [
    "2024-03-11", "2024-07-08", "2026-01-05", "2026-10-05", "2026-10-19"]
assert sum(w["xp"] > 5000 for w in climb) == 3

# 3. Store items and active days, by UTC date. Times of day must stay out of the file.
events = d["events"]
assert len(events) == 1266
assert all(re.fullmatch(r"\d{4}-\d\d-\d\d", e["t"]) for e in events)
assert len(d["clockHours"]) == 12 and sum(d["clockHours"]) == 1266
non_sub = [e for e in events if e["kind"] != "subscription"]
assert len(non_sub) == 1263
boosts = [e for e in events if e["kind"] == "boost"]
assert len(boosts) == 1025 and all(0 < e["min"] <= 60 for e in boosts)
assert sum(e["min"] in (10, 15, 30) for e in boosts) > len(boosts) / 2
by_month = Counter(e["t"][:7] for e in boosts)
assert by_month.most_common(1) == [("2024-02", 150)]
assert [e["t"] for e in events if e["kind"] == "streak"] == ["2026-11-09"] * 2

days = d["days"]
assert days == Counter(e["t"] for e in non_sub)
assert len(days) == 532
assert max(days.items(), key=lambda kv: kv[1]) == ("2024-02-04", 18)

sorted_days = sorted(date.fromisoformat(k) for k in days)
best = cur = 1
best_end = sorted_days[0]
for a, b in zip(sorted_days, sorted_days[1:]):
    cur = cur + 1 if (b - a).days == 1 else 1
    if cur > best:
        best, best_end = cur, b
assert (best, best_end.isoformat()) == (33, "2024-03-13")

# Path steps carry real timestamps: 80% between 8 pm and 5 am, 27 in the 11 pm hour.
hours = Counter(int(c["t"][11:13]) for c in d["path"]["credits"])
night = sum(v for h, v in hours.items() if h >= 20 or h < 5)
assert hours[23] == 27 and night == 70 and round(night / 88 * 100) == 80

# 4. Courses, path, and tracked skills.
courses = {c["name"]: c["xp"] for c in d["courses"]}
assert len(courses) == 8
assert courses["Spanish"] == 125265 and courses["French"] == 2110 and courses["Chinese"] == 180
total_course_xp = sum(v for v in courses.values() if v)
assert total_course_xp == 127555
assert round(courses["Spanish"] / total_course_xp * 100, 1) == 98.2

assert len(d["path"]["credits"]) == 88 and d["path"]["section"] == 5
k = d["knowledge"]
assert len(k) == 73
seen = sum(x["seen"] for x in k)
right = sum(x["right"] for x in k)
assert seen == 432 and right == 375 and round(right / seen * 100) == 87

# The four promotions from Obsidian into Diamond that the intro and the ladder name.
assert [(w["week"], w["xp"]) for w in d["weeks"] if w.get("result") == "up" and w["tier"] == 8] == [
    ("2024-03-04", 5272), ("2024-07-01", 5833), ("2025-12-28", 2637), ("2026-09-27", 266)]

# 5. Prose action links resolve to real figures.
fig_ids = set(re.findall(r'<figure[^>]+id="([^"]+)"', post))
assert fig_ids == {
    "duo-run", "duo-ladder", "duo-calendar", "duo-clock",
    "duo-receipts", "duo-courses", "duo-now",
}
for target in re.findall(r'<a class="act" href="#([^"]+)"', post):
    assert target in fig_ids, f"Broken action target: #{target}"

print("All privacy, arithmetic, and prose-link assertions passed.")
