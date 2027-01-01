#!/usr/bin/env python3
"""Audit assets/data/google/overview.json against the post prose, privacy rules, and self-containment."""
import json
import re
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from privacy import private_tokens  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "assets" / "data" / "google" / "overview.json"
POST = ROOT / "_posts" / "2026-11-24-reading-my-own-google-export.markdown"

d = json.loads(DATA.read_text())
raw = DATA.read_text()
post = POST.read_text()

# 1. Privacy firewall + self-containment (no cross-post comparisons!)
# Generic patterns are listed here; personal values live in a git-ignored local file.
FORBIDDEN = ["@", "utm_", "gad_source", "doubleclick.net", "duolingo", "openai", "chatgpt"] + private_tokens("google")
for label, blob in [("overview.json", raw), ("post.markdown", post)]:
    low = blob.lower()
    for token in FORBIDDEN:
        assert token not in low, f"Privacy/self-containment check failed in {label} on token: {token}"
    assert not re.search(r"\b\d{1,3}(?:\.\d{1,3}){3}\b", blob), f"IPv4 pattern found in {label}"
    assert not re.search(r"[0-9a-f]{1,4}:[0-9a-f]{1,4}:[0-9a-f]{1,4}:", low), f"IPv6 pattern found in {label}"

assert "{% post_url" not in post, "Post should remain self-contained without cross-post links"

# 2. Core archive totals and cross-checks.
t = d["totals"]
assert t["files"] == 7
assert t["watchRows"] == 7270
assert t["organicWatched"] == 3353
assert t["organicYT"] == 2727 and t["organicYTM"] == 626
assert t["watchAds"] == 3906 and round(t["watchAdShare"] * 100, 1) == 53.7
assert t["searchRows"] == 3742 and t["realSearches"] == 496 and t["searchAds"] == 3244
assert round(t["searchAdShare"] * 100, 1) == 86.7
assert t["adOverlap"] == 3189
assert t["adClicks"] == 7 and round(t["adCtr"] * 100, 2) == 0.18
assert t["selfViews"] == 179 and t["selfViewsNov"] == 147
assert t["uniqueChannels"] == 1076 and t["oneOffChannels"] == 787
assert round(t["oneOffChannels"] / t["uniqueChannels"] * 100, 1) == 73.1
assert round(t["uniqueYTVideos"] / t["organicYT"] * 100, 1) == 91.8
assert t["uniqueYTMTracks"] == 468 and round((1 - t["uniqueYTMTracks"] / t["organicYTM"]) * 100, 1) == 25.2
assert t["activeDays"] == 355 and t["spanDays"] == 531 and t["longestStreak"] == 58
assert t["sessions"] == 854 and t["searchSessions"] == 231 and t["feedSessions"] == 623
assert round(t["feedSessions"] / t["sessions"] * 100, 1) == 73.0
assert t["preOct19Rate"] == 4.33 and t["postOct19Rate"] == 33.61
assert t["logins"] == 2058 and t["bgLogins"] == 1390 and t["mapsBgLogins"] == 1019
assert round(t["bgLogins"] / t["logins"] * 100, 1) == 67.5
assert t["distinctRawGeos"] == 53
assert t["accessRows"] == 212345 and t["accessDays"] == 28 and t["accessUniqueIps"] == 642
assert round(t["accessOtherShare"] * 100, 1) == 91.6
assert round(t["accessRowShareAll"] * 100, 1) == 94.2
assert t["accessMaxPerSec"] == 64 and t["accessSec64Count"] == 15
assert t["devicesRows"] == 39

# 3. Monthly & October switch checks.
months = {m["m"]: m for m in d["months"]}
assert len(months) == 18
assert months["2026-03"]["adRatio"] == 0.1
assert months["2026-09"]["adRatio"] == 3.76
assert round(months["2026-09"]["zhShare"] * 100, 1) == 71.0
assert months["2026-11"]["wAds"] == 0
assert d["octSwitch"]["peakAdDay"] == {"d": "2026-10-11", "ads": 106, "yt": 11}
assert d["octSwitch"]["gapAfterLastAdSec"] == 149
assert len(d["octSwitch"]["burst"]) == 6

# 4. Rhythm, starfield, 672-hour grid, and sessions.
sf = d["rhythm"]["starfield"]
assert len(sf["yt"]) == 2727 * 2 and len(sf["ytm"]) == 626 * 2 and len(sf["ads"]) == 3906 * 2
clocks = d["rhythm"]["clocks"]
assert set(clocks.keys()) == {"yt", "ytRawEst", "ytm", "search", "ads", "tv", "humanAccess", "machineAccess"}
assert sum(clocks["yt"]) == 2727 and clocks["yt"][0] == 317 and clocks["yt"][4] == 0 and clocks["yt"][5] == 0
assert sum(clocks["ytm"]) == 626 and round((clocks["ytm"][16] + clocks["ytm"][17]) / 626 * 100, 1) == 35.0
assert sum(clocks["tv"][1:9]) == 0 and clocks["tv"][19] == 1049

S = d["sessions"]
assert S["ytmMedianSec"] == 178 and round(S["ytmSongWindowShare"] * 100, 1) == 49.5
assert round(S["ytUnder60Share"] * 100, 1) == 39.2
assert S["searchAvgLen"] == 6.07 and S["feedAvgLen"] == 3.13
assert len(S["xrays"]) == 6
assert [x["n"] for x in S["xrays"][:4]] == [39, 42, 48, 30]
assert S["xrays"][2]["date"] == "2026-02-27" and round(S["xrays"][3]["durMin"]) == 9
assert "Russell Westbrook" in S["xrays"][0]["items"][-1]["title"]

assert len(d["accessLog"]["grid"]) == 28 and all(len(r) == 24 for r in d["accessLog"]["grid"])
day = {x["d"]: x for x in d["accessLog"]["daily"]}
assert day["2026-11-01"]["linux"] == 34231 and "34,231 requests" in post
assert day["2026-11-04"]["blank"] + day["2026-11-05"]["blank"] == 50288
hr = d["accessLog"]["hourly"]
assert round(sum(hr["human"][2:7]) / sum(hr["human"]) * 100, 1) == 0.8
assert round(sum(hr["machine"][2:7]) / sum(hr["machine"]) * 100, 1) == 17.6

# Login and retention windows.
assert d["geo"]["firstLogin"] == "2026-02-26" and "from February 26 through November 23" in post
hz = {h["days"]: h for h in d["account"]["horizons"]}
assert {k: h["rows"] for k, h in hz.items()} == {28: 212345, 270: 2058, 531: 11012, 3120: 28}
assert hz[270]["span"].startswith("Feb 26")

# 5. Prose action links resolve cleanly to real figures.
fig_ids = set(re.findall(r'<figure[^>]+id="([^"]+)"', post))
assert fig_ids == {
    "goog-rows", "goog-ads", "goog-culture", "goog-rhythm", "goog-sessions",
    "goog-geo", "goog-pings", "goog-account",
}
acts = re.findall(r'<a class="act" href="#([^"]+)"', post)
assert len(acts) >= 14, f"Expected >=14 action links, found {len(acts)}"
for target in acts:
    assert target in fig_ids, f"Broken action target: #{target}"

print("All privacy, self-containment, arithmetic, starfield, 672-hour grid, and prose-link assertions passed.")
