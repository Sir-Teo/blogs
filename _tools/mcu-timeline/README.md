# MCU timeline

Data and build script for the post "Every branch of the MCU, on one timeline".

```bash
python3 _tools/mcu-timeline/frames.py   # only after adding pictures; needs Pillow
python3 _tools/mcu-timeline/build.py    # writes assets/data/mcu-timeline.json
```

`build.py` checks everything it reads and exits 1 on a dangling or repeated link, a moment outside its reality, an unknown name, a thin description, or a title, character or reality with no text.

## Files in `data/`

Every line is one entry, with fields split by `|`. Lines starting with `#` are comments.

| File | One line is |
| --- | --- |
| `sources.txt` | a title: code, name, release date, kind, shelf |
| `titles.txt` | its facts: who made it, length, summary, cast as `name code=actor;…` |
| `events-*.txt` | a moment: date, reality, importance 1 to 3, title code, what happens in a few words, who is there, the full description, options |
| `strands.txt` | a reality with its own line: name, lane, colour, parent, dates, how it ends |
| `realities.txt` | its description, how it starts, how it ends |
| `branches.txt` | `>` starts a group of small branches and ties it to a moment; each line under it is one world: name, number, ending, description |
| `people.txt`, `profiles.txt` | characters, objects and places, and their pages |
| `stories.txt` | guided storylines: `>` starts one with its code, name, colour and introduction; each line under it is a moment and how it leads on |
| `chapters.txt` | the story: `!` title and introduction; `>` starts a chapter with its id, short name, title, dates, axis start, picture moment and `spoiler`; every line under it is a paragraph, with `[moment id\|words]`, `[who:code\|words]` and `[title:code\|words]` |
| `videos.txt` | a YouTube video used for pictures: id, title code, name, channel |
| `overview.txt` | moments that get a card first when the whole map is in view |
| `frames.json` | written by `frames.py` |

Options of a moment, separated by `;`:

- `id=` names it, so others can link to it
- `to=a,b` what it causes
- `d=` the date as shown, when it isn't the sorting date
- `pic=VIDEOID/FRAME` a still, 0 to 3 (an entry in `frames.json` with six numbers was cropped by hand: zoom, large version, brightness, measured zoom, and the point to zoom in on)
- `back=1` it causes something earlier, through time travel
- `spoiler=1` belongs to *Avengers: Doomsday*, hidden until the reader asks

Inside each title, lines are in the order the title tells them. The page prints them in that order as its story.

## The page

`assets/js/mcu-timeline.js` draws five figures from the two data files: `#mcu-tree`, `#mcu-story`, `#mcu-walk`, `#mcu-worlds` and `#mcu-loops`. What the story and the walks share with the Genshin post is in `assets/js/story-kit.js` and `assets/css/story-kit.css`. The figures follow `_tools/quiet-figures.md`: nothing scrolls inside the page, and the tree turns on its side on a phone.

Links in the text open a place with `data-mt`: `story:c7`, `tale:loki`, `title:eg`, `follow:steve`, `group:falling`, `told:eg`, `web`, `loop:a|b`, `tales`, `titles`, `worlds`.

The twelve chapter pictures are drawn by `assets/js/mcu-art.js`. They are plain shapes, with no logos, costumes or faces. Keep it that way.

`pic` and `videos.txt` now only give a moment its "Watch the clip" link. Nothing loads from YouTube until a reader presses it. `frames.py`, `frames.json` and `overview.txt` served the first version of the page, which showed stills on a map.
