# McDonald's export post toolchain

Zero-dependency stdlib Python scripts that build and verify the interactive figures for [`_posts/2026-11-25-reading-my-own-mcdonalds-export.markdown`](../../_posts/2026-11-25-reading-my-own-mcdonalds-export.markdown).

- `build_data.py --scratch <folder>` — parses the raw McDonald's Access & Portability PDF extraction and Mixpanel CSVs (kept outside git), enforces the privacy firewall (strips PII and folds Greater Boston suburbs into `Greater Boston, MA`), and writes the cleaned orders to `assets/data/mcdonalds/overview.json`.
- `verify.py` — audits `overview.json` and the post markdown for privacy leaks, exact arithmetic invariants across all seven figures, prose style rules, and action link wiring. The personal values it looks for live in the git-ignored `_tools/private/blocklist.json`; without that file those checks are skipped with a warning.
- `verify_chrome.py` — launches headless Chrome over raw CDP, exercises all seven interactive figures, toggles, session replays, and inline action links at 1440px, 390px, and 320px in light and dark themes, checks zero SVG text overlap/clipping, and renders `assets/social/reading-my-own-mcdonalds-export.png`. Set `CHROME` if Chrome is not in the macOS default location.

`assets/data/mcdonalds/states.json` (the outlines behind the map) is the `us_states` part of `assets/data/photos/world_geo.json` without Alaska, Hawaii and the smallest islands.
