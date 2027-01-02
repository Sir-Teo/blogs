# Part 3 of "Language models from zero": https://teozeng.dev/blogs/2027/01/02/giving-every-letter-a-place-on-a-map.html
import math, torch
import torch.nn.functional as F
torch.manual_seed(1)

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))
number = {c: i for i, c in enumerate(symbols)}
memory = 6

def examples(lines):
    X, Y = [], []
    for line in lines:
        s = [number[c] for c in "\n" * memory + line + "\n"]
        for i in range(memory, len(s)):
            X.append(s[i-memory:i])          # six letters
            Y.append(s[i])                   # the one that came next
    return torch.tensor(X), torch.tensor(Y)

test_X, test_Y = examples(lines[::10])
train_X, train_Y = examples([l for i, l in enumerate(lines) if i % 10])
print("questions", tuple(train_X.shape), "answers", tuple(train_Y.shape))

place = torch.randn(82, 8) * 0.5             # eight coordinates per symbol
W1 = torch.randn(6 * 8, 512) * 0.3           # from coordinates to detectors
b1 = torch.zeros(512)
W2 = torch.randn(512, 82)                    # from detectors to scores
b2 = torch.zeros(82)
model = [place, W1, b1, W2, b2]

def scores(X):
    x = place[X].view(len(X), 6 * 8)         # look up six places, side by side
    h = torch.tanh(x @ W1 + b1)              # what do the detectors see?
    return h @ W2 + b2                       # a score for every symbol

def exam(X, Y):
    with torch.no_grad():
        return F.cross_entropy(scores(X), Y).item() / math.log(2)

print(sum(p.numel() for p in model), "numbers to learn")
print(f"before training: {exam(test_X, test_Y):.2f}")

W2 *= 0.01
print(f"with quiet scores: {exam(test_X, test_Y):.2f}")

for p in model: p.requires_grad = True       # keep a tape for these
steps, rate = 20000, 0.003
adam = torch.optim.Adam(model)
for step in range(1, steps + 1):
    i = torch.randint(len(train_X), (256,))
    cost = F.cross_entropy(scores(train_X[i]), train_Y[i])
    adam.zero_grad()
    cost.backward()
    adam.param_groups[0]["lr"] = rate * (1 - step / steps)
    adam.step()
    if step % 5000 == 0:
        print(f"step {step:5}   {exam(test_X, test_Y):.2f}")
print(f"on text it learned from: {exam(train_X, train_Y):.2f}")

def nearest(c):
    away = (place - place[number[c]]).norm(dim=1)
    return " ".join(symbols[i] for i in away.argsort()[1:5])

for c in "7aTw,e": print(c, "is closest to", nearest(c))

def write(start="", length=200):
    text = "\n" * memory + start
    while len(text) < length:
        X = torch.tensor([[number[c] for c in text[-memory:]]])
        chances = F.softmax(scores(X)[0], dim=0)
        text += symbols[torch.multinomial(chances, 1)]
        if text[-1] == "\n": break
    return text.strip("\n")

print(write("The "))
