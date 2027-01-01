# Teyvat story atlas

Run `python3 _tools/teyvat/build.py` from the repository root after editing the stories. The build is offline. Commit the rebuilt `assets/data/teyvat.json` alongside the source files. Check the counts in the post against the printed totals.

* `stories.txt` groups retellings by type under lines starting with a hash. Each row is `region|quest IDs|display title|recap`. Use commas for IDs and `~~` for paragraph breaks. The first ID is also the permanent story link, so keep it stable. Region numbers run from 0 (Mondstadt) to 7 (Snezhnaya) in map order.
* `paths.txt` contains a name and a space-separated list of primary IDs, separated by a pipe. Article links refer to path positions starting at zero. The reserved sequence `HISTORY` inserts the complete list of history entries.
* `shorts.txt` uses the story format for shorter grouped accounts. Space-separated ranges include the last ID. For example, `73697-702` ends at 73702. The compiler checks that each catalogue ID belongs to exactly one account.
* `connections.txt` gives each main chapter a related story and a reason to read it. Use `origin|destination|note` with primary IDs or history slugs.
* `hangouts.txt` groups alternative outcomes under `# questID guide`. Numerical guides refer to GameWith articles. Each line below the heading is `choice|result`. The reader lets visitors compare multiple outcomes at once.
* `people.json` maps portrait slots to quest IDs using speaker names and selected aliases from the transcript indexes. Its order matches the local portrait sheet, 12 columns by 11 rows, with 96-pixel cells filled left to right. The original HoYoverse icon identifiers correspond to [Project Amber](https://gi.yatta.moe/assets/UI/UI_AvatarIcon_Ambor.png). Keep the sheet and data in sync. The region landscapes use two columns and four rows in map order.
* `history.txt` uses `region|Teyvatica lore slug|era|display title|recap|related primary ID`. Each entry points to a quest where that history resurfaces. Relative order is editorial.
* `assets/data/teyvat-quests.json` is the static English 7.3 catalogue. It combines quest IDs, titles, chapter labels, selected speakers and links from [Teyvatica](https://teyvatica.com/dialogue) with entries and subquest names from [Project Amber](https://gi.yatta.moe/api/v2/en/quest). No dialogue is bundled. For new entries check IDs and chapter names against the released game and patch notes. The slug is the final segment of a Teyvatica dialogue URL. Entries without a slug need `"aza":true` to link to AZA's numeric quest URL. Set it only after opening `https://genshin.aza.gg/quest/<id>?l=en`, because most of those pages do not exist. Entries with neither show a plain title. A record can be an alternative, commission or fragment. No release order is implied by numeric ID or subquest metadata.

The page opens a recap at `#quest-1707`. The older `#teyvat-1707`, `#teyvat-q1707` and `#teyvat-three-moons` still work.

## The wiki, the timeline and the story

`python3 _tools/teyvat/build_wiki.py` compiles the files in `wiki/` into `assets/data/teyvat-wiki.json` (names, dates and links) and `assets/data/teyvat-wiki-text.json` (everything there is to read). Run it after `build.py`, because it checks quest links against the atlas. It stops on any link that leads nowhere and on any cause that comes after its effect. Never edit the two outputs by hand. Check the counts in the post against the printed totals.

* `pages.txt` lists every page as `id|kind|nation`. Its order is the order in the list on the page.
* `entries.json` holds the text of each page: `one` is a single sentence, `facts` are label and value pairs, `body` uses `~~` between paragraphs, `told` lists atlas quest IDs and `src` lists the Genshin Impact Wiki pages the text was checked against.
* `events.json` holds the timeline. `era` is a code from `eras.txt`. `sort` orders events within an era: years before the Traveler wakes for the past, version numbers for the game itself. `lanes` starts with the row the event sits in. `imp` is 3 for a turning point, 2 for a main event and 1 for the rest. `to` lists the later events it caused. `sure` is `stated`, `inferred` or `disputed`.
* `chapters.txt` is the story. Lines starting with `!` are the introduction. A line `>id|title|when|picture` opens a chapter, where the picture is a region number as above.
* `start.txt` lists the pages offered first.

In any text, `[[id]]` or `[[id|words]]` links a page. In chapters, `[event:id|words]` links an event and gives it a number.

The page accepts `#story-c5`, `#event-t05-durin`, `#wiki-venti`, `#quest-1707` and `#timeline`.

## The page

`assets/js/teyvat.js` draws five figures: `#gi-time` (every event, and why), `#gi-story`, `#gi-wiki`, `#gi-quests` and `#gnoses`. What the story and the walks share with the MCU post is in `assets/js/story-kit.js` and `assets/css/story-kit.css`. The figures follow `_tools/quiet-figures.md`: nothing scrolls inside the page, and the timeline turns on its side on a phone.

The five questions above the timeline are in `ASK` at the top of the script, each with its chain of causes, latest first. Every step has to be a link in `events.json`, so check them after you change one.

The fifteen chapter pictures are drawn by `assets/js/teyvat-art.js` from plain shapes, with no characters and no emblems. Keep it that way. The page no longer uses the portrait sheet or the region landscapes.

Links in the text open a place with `data-gi`: `ask:0`, `event:<id>`, `story:c6`, `wiki:<id>`, `quest:<id>`, `thread:0`.
