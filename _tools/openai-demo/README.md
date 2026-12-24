# OpenAI export notebook

Reproduces `_posts/2026-11-15-reading-my-own-openai-export.markdown` and `assets/data/openai/overview.json` from a local OpenAI privacy export.

Raw export zips, CSVs, and JSON shards stay inside the git-ignored `_tools/openai-demo/cache/` directory. `assets/data/openai/overview.json` holds aggregated counts, dates, durations, model slugs, and topic totals, plus three finer items: prompt counts per half hour of each day, the eleven chat titles drawn in the figures (six long turns and five branching chats), and the date, amount, and billing state of each plan. Email addresses, physical addresses, phone numbers, IP addresses, birthdates, account/customer identifiers, and raw message text are never published.

## Run

```sh
python3 _tools/openai-demo/build_data.py
python3 _tools/openai-demo/verify.py
node _tools/openai-demo/verify-browser.cjs
```
