# Part 4 of "Language models from zero": https://teozeng.dev/blogs/2027/01/02/building-a-gpt-that-writes-like-this-blog.html
import math, torch
import torch.nn as nn
import torch.nn.functional as F
torch.manual_seed(1)

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))
number = {c: i for i, c in enumerate(symbols)}

def encode(text): return torch.tensor([number[c] for c in text])
def decode(ids): return "".join(symbols[i] for i in ids)

test = "\n" + "\n".join(lines[::10]) + "\n"
train = "\n" + "\n".join(l for i, l in enumerate(lines) if i % 10) + "\n"

class Attention(nn.Module):
    def __init__(self, width, heads, memory):
        super().__init__()
        self.heads = heads
        self.query = nn.Linear(width, width, bias=False)   # what am I looking for?
        self.key = nn.Linear(width, width, bias=False)     # what am I?
        self.value = nn.Linear(width, width, bias=False)   # what do I pass on?
        self.mix = nn.Linear(width, width)
        self.register_buffer("future", torch.ones(memory, memory).triu(1).bool())

    def forward(self, x):
        batch, time, width = x.shape
        def split(y):                                      # one slice per head
            return y.view(batch, time, self.heads, -1).transpose(1, 2)
        q, k, v = split(self.query(x)), split(self.key(x)), split(self.value(x))
        match = q @ k.transpose(2, 3) / math.sqrt(width // self.heads)
        match = match.masked_fill(self.future[:time, :time], -math.inf)
        share = F.softmax(match, dim=-1)
        return self.mix((share @ v).transpose(1, 2).reshape(batch, time, width))

class Block(nn.Module):
    def __init__(self, width, heads, memory, drop):
        super().__init__()
        self.look = Attention(width, heads, memory)
        self.think = nn.Sequential(nn.Linear(width, 4 * width), nn.GELU(),
                                   nn.Linear(4 * width, width))
        self.norm1, self.norm2 = nn.LayerNorm(width), nn.LayerNorm(width)
        self.drop = nn.Dropout(drop)

    def forward(self, x):
        x = x + self.drop(self.look(self.norm1(x)))        # gather from the past
        return x + self.drop(self.think(self.norm2(x)))    # work on it alone

class GPT(nn.Module):
    def __init__(self, symbols, width=128, heads=4, layers=4, memory=128, drop=0.1):
        super().__init__()
        self.memory = memory
        self.symbol = nn.Embedding(symbols, width)         # which letter
        self.place = nn.Embedding(memory, width)           # how far along
        self.blocks = nn.Sequential(*[Block(width, heads, memory, drop)
                                      for _ in range(layers)])
        self.norm = nn.LayerNorm(width)
        self.scores = nn.Linear(width, symbols)
        for p in self.parameters():
            if p.dim() == 2: nn.init.normal_(p, std=0.02)  # start quiet

    def forward(self, ids):
        x = self.symbol(ids) + self.place(torch.arange(ids.shape[1]))
        return self.scores(self.norm(self.blocks(x)))

def fit(model, ids, steps, rate, report):
    adam = torch.optim.AdamW(model.parameters())
    for step in range(1, steps + 1):
        starts = torch.randint(len(ids) - model.memory, (32,))
        window = torch.stack([ids[i:i + model.memory + 1] for i in starts])
        scores = model(window[:, :-1])
        cost = F.cross_entropy(scores.flatten(0, 1), window[:, 1:].flatten())
        adam.zero_grad()
        cost.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        adam.param_groups[0]["lr"] = rate * min(step / 100, 1 - step / steps)
        adam.step()
        if step % (steps // 5) == 0: report(step)

@torch.no_grad()
def exam(model, ids):
    model.eval()                                           # dropout off
    half, total = model.memory // 2, 0.0
    for i in range(0, len(ids) - 1, half):
        start = max(0, i - half)
        window = ids[start:i + half + 1]
        scores = model(window[None, :-1])[0]
        costs = F.cross_entropy(scores, window[1:], reduction="none")
        total += costs[i - start:].sum().item()
    model.train()
    return total / math.log(2)                             # questions in all

@torch.no_grad()
def write(model, ids, length=300, heat=0.8):
    model.eval()
    while len(ids) < length:
        scores = model(ids[None, -model.memory:])[0, -1]
        chances = F.softmax(scores / heat, dim=0)
        ids = torch.cat([ids, torch.multinomial(chances, 1)])
        if ids[-1] == 0: break                             # a line break
    model.train()
    return ids

if __name__ == "__main__":
    model = GPT(len(symbols))
    print(sum(p.numel() for p in model.parameters()), "numbers to learn")
    exam_ids = encode(test)
    def report(step):
        print(f"step {step}   {exam(model, exam_ids) / (len(exam_ids) - 1):.2f}", flush=True)
    fit(model, encode(train), steps=5000, rate=0.005, report=report)
    torch.save(model.state_dict(), "gpt.pt")
    for start in ["The ", "I ", "In Minecraft"]:
        print(decode(write(model, encode("\n" + start))).strip())
