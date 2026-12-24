# Christmas Day forecasts

Data for `forecasting-five-games-on-christmas-day`. The engine, StatsEye, is a private repository; these scripts import it
and only read from it. Run them with its Python from its folder, with this folder on `PYTHONPATH`.

1. `news.py ARCHIVE news.json`: the league's injury report, or ESPN's list for teams that have not filed.
2. `forecast.py record record.json`: the season so far, asked half an hour before each game (about a minute).
3. `forecast.py games news.json games.json`: the five games, players, in/out, and 3,000 simulated games each.
4. `market.py market.json`: betting lines and market prices, drawn on the page and never used by the forecasts.
5. `node names.cjs games.json names_zh.json`: Chinese names (own additions in `names_zh.json` here).
6. `build.py FOLDER [results.json]`: writes `assets/data/nba-christmas/`.

`results.json` is `{"<game id>": [home, away]}`; with it the page shows final scores beside the forecasts.
After a new run, check every number in both language versions of the post against the data.
