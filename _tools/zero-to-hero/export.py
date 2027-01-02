"""Run a program of the series and save the model it trained for the browser.

    python3 _tools/zero-to-hero/export.py embed|gpt|pieces|assistant

Writes assets/data/zero/<name>.bin: one byte per weight with one scale per row, vectors as 32-bit floats. assets/js/zero-kit.js
reads it, and check.cjs compares the browser's numbers with the ones saved here in <name>.check.json (not published).
"""
import contextlib, json, os, runpy, struct, sys, torch
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "assets/data/zero"
CHECK = Path(__file__).resolve().parent / "checks"


def squeeze(t):
    """What the browser will get back for this tensor."""
    if t.dim() == 1: return t.clone()
    s = t.abs().amax(1, keepdim=True).clamp(min=1e-9) / 127
    return (t / s).round().clamp(-127, 127) * s


def save(name, tensors, **head):
    body = b""
    for t in tensors.values():
        t = t.detach().float()
        if t.dim() == 1: body += t.numpy().astype("<f4").tobytes()
        else:
            s = t.abs().amax(1, keepdim=True).clamp(min=1e-9) / 127
            body += s.numpy().astype("<f4").tobytes() + (t / s).round().clamp(-127, 127).to(torch.int8).numpy().tobytes()
    head = json.dumps({**head, "tensors": [[k, list(t.shape)] for k, t in tensors.items()]}).encode()
    (DATA / f"{name}.bin").write_bytes(struct.pack("<I", len(head)) + head + body)
    print(name + ".bin", len(body) // 1000, "KB")


def save_gpt(name, model, **head):
    state = {k: v for k, v in model.state_dict().items() if not k.endswith("future")}
    at = model.blocks[0].look
    save(name, state, width=model.symbol.weight.shape[1], heads=at.heads, layers=len(model.blocks), memory=model.memory, vocab=model.symbol.weight.shape[0], **head)
    for k, v in state.items(): v.copy_(squeeze(v))


class Both:
    """Print, and keep what was printed for programs.py to compare with the post."""
    def __init__(self, path): self.file = open(path, "w")
    def write(self, s): self.file.write(s); self.file.flush(); sys.__stdout__.write(s)
    def flush(self): sys.__stdout__.flush()


if __name__ == "__main__":
    name = sys.argv[1]; os.chdir(DATA); sys.path.insert(0, str(DATA)); CHECK.mkdir(exist_ok=True)
    with contextlib.redirect_stdout(Both(CHECK / (name + ".txt"))): g = runpy.run_path(name + ".py", run_name="__main__")
    if name == "embed":
        save(name, dict(zip(["place", "W1", "b1", "W2", "b2"], [g["place"], g["W1"].T, g["b1"], g["W2"].T, g["b2"]])), memory=6, width=8, hidden=512, symbols=g["symbols"])
        with torch.no_grad():
            for p in g["model"][:1]: p.copy_(squeeze(p))
            g["W1"].copy_(squeeze(g["W1"].T).T); g["W2"].copy_(squeeze(g["W2"].T).T)
        print("after squeezing:", round(g["exam"](g["test_X"], g["test_Y"]), 3))
        text = "The model learn"; X = torch.tensor([[g["number"][c] for c in text[-6:]]])
        (CHECK / "embed.json").write_text(json.dumps({"text": text, "p": torch.softmax(g["scores"](X)[0], 0).tolist()}))
    if name == "gpt":
        m, ids = g["model"], g["encode"]("\nThe model learned to ")
        save_gpt(name, m); print("after squeezing:", round(g["exam"](m, g["exam_ids"]) / (len(g["exam_ids"]) - 1), 3)); m.eval()
        with torch.no_grad(): (CHECK / "gpt.json").write_text(json.dumps({"ids": ids.tolist(), "scores": m(ids[None])[0, -1].tolist()}))
    if name == "pieces":
        m, text, order = g["model"], "\nThe model learned to ", {p: i for i, p in enumerate(g["pieces"])}
        merges = [[order[pair[0]], order[pair[1]]] for pair, new in g["merges"]]
        save_gpt(name, m, symbols=g["symbols"], merges=merges); print("after squeezing:", round(g["exam"](m, g["exam_ids"]) / g["letters"], 3)); m.eval()
        counts, t = [], g["train"]
        for pair, new in g["merges"]: counts.append(sum(a + b == pair for a, b in zip(t, t[1:]))); t = t.replace(pair, new)
        (DATA / "merges.json").write_text(json.dumps({"symbols": g["symbols"], "merges": merges, "counts": counts}, ensure_ascii=False, separators=(",", ":")))
        ids = g["encode"](text)
        with torch.no_grad(): (CHECK / "pieces.json").write_text(json.dumps({"text": text, "ids": ids.tolist(), "scores": m(ids[None])[0, -1].tolist()}))
