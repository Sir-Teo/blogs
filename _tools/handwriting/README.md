# A handwriting reader that has never seen handwriting

Code behind [the post](../../_posts/2027-01-01-a-handwriting-reader-that-has-never-seen-handwriting.markdown). Work in a copy of this folder, since the scripts write next to themselves. Python 3.13 with numpy 2.6, torch 2.16 and ziglang.

Put two things under `data/`:

- `hanzi-writer-data/`: the npm package [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) 2.0.1, unpacked. This is all the readers learn from. Arphic Public License.
- `scut/onHCCTestDB-*/`: the zip files of [IME_Test](https://github.com/HCIILAB/IME_Test), unpacked. Only used for scores. The lab offers them for academic research usage, so don't add them, or anything learned from them, to this repository.

```sh
bash build.sh
python3 prepare.py                               # all.npz (diagrams), test.npz (real drawings), chars.json
OUT=rules.npz PARTS=.8 AUG='[.7,1.1,1.6]' python3 fit_rules.py 70
python3 train.py S path.pt 65                    # the path network, 65 minutes on two cores
python3 train.py A picture.pt 65                 # the picture network
python3 export.py rules .012 .5                  # rules.bin
python3 export.py path path.pt                   # path.bin
python3 export.py picture picture.pt             # picture.bin
python3 exam.py rules.bin,path.bin,picture.bin .07 .4   # 9,000 practice drawings from parts 1 to 4
python3 final_exam.py                            # part 5, and assets/data/handwriting/scores.json
```

The networks in the post were taught in two stretches: the first 33 minutes or so with `setparts(.7)`, no `bend`, and lessons up to 1.6, then the rest as `train.py` stands. The path network also began from 1,500 steps of an earlier try. So a new run won't give the same files.

- `scribble.h` and `ink.c` invent the handwriting and prepare a drawing. `hl.c` holds the measurements from the heuristic learning runs, including some that were dropped.
- `open.c` is the engine the page runs.
- `climb.py` holds the rounds of the two runs, from their logs. `page_data.py` writes `strokes.json` and `readers.json`.
