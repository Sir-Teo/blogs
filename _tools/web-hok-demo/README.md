# Honor of Kings bot matches

Everything behind `letting-ten-bots-play-honor-of-kings`.

1. Copy the `web/` folder of [web-honor-of-kings](https://github.com/Sir-Teo/web-honor-of-kings) into a work folder. Never run the next step on the game itself.
2. `node patch.mjs`, in the work folder: adds notes to the copy that say which line of its list each bot stopped at. It changes no decision; compare one match before and after.
3. `node sim.mjs PART PARTS 0 300 OUT`: plays drafts 0 to 299, each twice with sides swapped. `node sim.mjs PART PARTS 0 0 OUT x 40` plays the first 40 against Easy and Hard opponents. OUT must start with `run`. Run several parts side by side. Results are written after every match, and it can be stopped at any time.
4. `node dodge.mjs`: fires four skills at a bot from growing distances. `shots.bin` holds each shot: whether it hit, when, and where the bot walked. `node map.mjs map.bin` writes the ground plan.
5. `node record.mjs DRAFT MIRROR OUT`: records one match for the first figure.
6. `python3 build.py WORK_FOLDER` (needs numpy): writes `assets/data/web-hok/` and prints the numbers used in the text.
