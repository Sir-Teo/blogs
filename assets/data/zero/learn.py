# Part 2 of "Language models from zero": https://teozeng.dev/blogs/2027/01/02/teaching-a-number-which-way-to-move.html
import math, random

lines = open("blog.txt").read().split("\n")[:-1]
symbols = sorted(set("\n".join(lines)))

def pairs(lines):
    found = []
    for line in lines:
        s = "\n" + line + "\n"
        found += zip(s, s[1:])
    return found

test = pairs(lines[::10])
train = pairs([l for i, l in enumerate(lines) if i % 10])
print(len(train), "pairs, and the first few are", train[:3])

def cost(score):                     # u came after q 241 times out of 253
    u = math.exp(score) / (math.exp(score) + 81)
    other = 1 / (math.exp(score) + 81)
    return -(241 * math.log2(u) + 12 * math.log2(other)) / 253

score = 0.0
for step in range(6):
    slope = (cost(score + 0.001) - cost(score)) / 0.001
    print(f"score {score:5.2f}   cost {cost(score):.2f}   slope {slope:+.2f}")
    score -= 3 * slope

tape = []                            # every number, in the order it was made

class Value:
    def __init__(self, data, parents=(), rates=()):
        self.data = data             # the number
        self.slope = 0.0             # how fast the cost moves when it moves
        self.parents = parents       # the numbers it was made from
        self.rates = rates           # how fast it moves when each of those moves
        tape.append(self)

    def __add__(self, other):
        return Value(self.data + other.data, (self, other), (1, 1))

    def __sub__(self, other):
        return Value(self.data - other.data, (self, other), (1, -1))

    def __mul__(self, other):
        return Value(self.data * other.data, (self, other), (other.data, self.data))

    def exp(self):
        return Value(math.exp(self.data), (self,), (math.exp(self.data),))

    def log(self):
        return Value(math.log(self.data), (self,), (1 / self.data,))

def backward(cost):
    cost.slope = 1.0
    for value in reversed(tape):
        for parent, rate in zip(value.parents, value.rates):
            parent.slope += value.slope * rate

u, i = Value(1.0), Value(2.0)
backward((u.exp() + i.exp()).log() - u)
print(f"slopes {u.slope:+.3f} and {i.slope:+.3f}")

def by_hand(u, i): return math.log(math.exp(u) + math.exp(i)) - u
print(f"nudged {(by_hand(1.001, 2) - by_hand(1, 2)) / 0.001:+.3f}",
      f"and {(by_hand(1, 2.001) - by_hand(1, 2)) / 0.001:+.3f}")

table = {a: {b: Value(0.0) for b in symbols} for a in symbols}

def exam(pairs):
    chances = {}
    for a, row in table.items():
        total = sum(math.exp(v.data) for v in row.values())
        chances[a] = {b: math.exp(v.data) / total for b, v in row.items()}
    return -sum(math.log2(chances[a][b]) for a, b in pairs) / len(pairs)

steps, size = 2000, 256
random.seed(1)
print(f"step    0   {exam(test):.2f}")
for step in range(1, steps + 1):
    tape.clear()
    cost, totals = Value(0.0), {}
    for a, b in random.choices(train, k=size):
        if a not in totals:          # add up each row only once
            total = Value(0.0)
            for v in table[a].values(): total = total + v.exp()
            totals[a] = total.log()
        cost = cost + totals[a] - table[a][b]
    backward(cost * Value(1 / size / math.log(2)))

    rate = 60 * (1 - step / steps)
    for row in table.values():
        for v in row.values():
            v.data -= rate * v.slope
            v.slope = 0.0
    if step % 400 == 0: print(f"step {step:4}   {exam(test):.2f}")

row = {b: math.exp(v.data) for b, v in table["q"].items()}
print(f"after q, u: {row['u'] / sum(row.values()):.0%}")
