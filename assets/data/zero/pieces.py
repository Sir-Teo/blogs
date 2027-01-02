# Part 5 of "Language models from zero": https://teozeng.dev/blogs/2027/01/02/cutting-text-into-pieces-a-model-can-read.html
import torch
from collections import Counter
from gpt import GPT, fit, exam, write, symbols, train, test

text, merges = train, []
meaning = {c: c for c in symbols}                # what each piece stands for
for i in range(942):
    pairs = Counter(zip(text, text[1:]))
    a, b = max((p for p in pairs if "\n" not in p), key=pairs.get)
    new = chr(1000 + i)                          # a character the blog never uses
    meaning[new] = meaning[a] + meaning[b]
    merges.append((a + b, new))
    text = text.replace(a + b, new)
    if i < 5 or i % 200 == 199:
        print(f"{i + 1:4}  {pairs[a, b]:5} times  {meaning[new]!r}")
print(len(train), "letters became", len(text), "pieces")

pieces = list(meaning)
number = {p: i for i, p in enumerate(pieces)}

def encode(text):
    for pair, new in merges: text = text.replace(pair, new)
    return torch.tensor([number[c] for c in text])

def decode(ids): return "".join(meaning[pieces[i]] for i in ids)

def show(text): return " ".join(repr(meaning[pieces[i]])[1:-1].replace(" ", "_") for i in encode(text))

for s in ["A cannon jumps over a piece to capture.", "strawberry", "1234 + 5678 = 6912"]:
    print(show(s))

if __name__ == "__main__":
    model = GPT(len(pieces))
    print(sum(p.numel() for p in model.parameters()), "numbers to learn")
    exam_ids, letters = encode(test), len(test) - 1
    def report(step):
        print(f"step {step}   {exam(model, exam_ids) / letters:.2f}", flush=True)
    torch.manual_seed(1)
    fit(model, encode(train), steps=5000, rate=0.005, report=report)
    torch.save(model.state_dict(), "pieces.pt")
    for start in ["The ", "I ", "In Minecraft"]:
        print(decode(write(model, encode("\n" + start), length=100)).strip())
