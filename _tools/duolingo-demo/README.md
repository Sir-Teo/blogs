# Duolingo export notebook

Reproduces `_posts/2026-11-09-reading-my-own-duolingo-export.markdown` and `assets/data/duolingo/overview.json` from a local Duolingo privacy export.

Raw export CSV/JSON files stay inside the git-ignored `_tools/duolingo-demo/cache/` directory. Only aggregated counts, dates, league tiers, and two months of path step times are written to `assets/data/duolingo/overview.json`. Contact details, account and device identifiers, IP addresses, birthdates, and avatar inferences are never published. `verify.py` checks for them against the git-ignored list that `_tools/privacy.py` loads.

`inventory.csv` writes a 12-hour clock without AM or PM, so the build keeps only each item's UTC date and a count per clock hour. `duration()` allows for the lost half of the day when it measures a boost.

The raw export was not at hand when `duration()` was added. The published file was corrected from its own fields instead, and 36 items from the 12 o'clock hour stayed `other`. A rebuild from the raw file will probably move many of them to `boost` and raise the boost count in the post.

## Run

```sh
python3 _tools/duolingo-demo/build_data.py
python3 _tools/duolingo-demo/verify.py
bundle exec jekyll build
node _tools/duolingo-demo/verify-browser.cjs
```
