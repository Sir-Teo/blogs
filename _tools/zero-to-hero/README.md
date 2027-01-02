# Building a language model, zero to hero

The post has six chapters, and each one is a program. The code in a chapter is the program, the `text` blocks are what it
prints, and everything a figure shows was made by one of these scripts.

| File | What it does |
| --- | --- |
| `corpus.py` | Collects the English paragraphs of the blog into `assets/data/zero/blog.txt`. Running it again after new posts would change every number in the post, so don't, unless you mean to retrain everything. |
| `programs.py write` | Takes the `python` blocks out of each chapter and writes them to `assets/data/zero/<name>.py`, which readers can download. |
| `programs.py run count learn` | Runs the quick programs in an empty folder and compares what they print with the post. |
| `programs.py saved` | Compares the long ones with the output that `export.py` kept in `checks/`. |
| `programs.py zh` | Checks that the code in the Chinese post is the same, apart from comments. |
| `export.py embed\|gpt\|pieces\|assistant` | Runs a program, keeps its output and writes the trained model for the browser. |
| `record.py` | Extra runs for the figures of chapter 3: the map, the learning rates and the large model. |
| `parts.py` | Chapter 4's model with one part missing, and chapter 5's with other numbers of pieces. |
| `check.cjs` | Asks the browser code the same question as PyTorch and compares the answers. |

Names: `count`, `learn`, `embed`, `gpt`, `pieces`, `assistant`, which are also the ids of the chapters. `pieces` needs `gpt`, and `assistant` needs both.

After changing the code:

```sh
python3 _tools/zero-to-hero/programs.py write
python3 _tools/zero-to-hero/export.py gpt        # 15 to 60 minutes, depending on the machine
python3 _tools/zero-to-hero/programs.py saved
node _tools/zero-to-hero/check.cjs
```

Needs PyTorch, apart from chapters 1 and 2. `*.pt` files are left behind by the programs and are not part of the site.
