# Part 1 of "Language models from zero": https://teozeng.dev/blogs/2027/01/02/counting-letters-until-they-talk.html
import math, random
from collections import Counter, defaultdict

lines = open("blog.txt").read().split("\n")[:-1]
test = lines[::10]                                   # every tenth paragraph
train = [l for i, l in enumerate(lines) if i % 10]   # all the others
symbols = sorted(set("\n".join(lines)))
print(len(train), "to learn from,", len(test), "for the exam,",
      len(symbols), "symbols")

def learn(n):
    table = defaultdict(Counter)
    for line in train:
        s = "\n" * n + line + "\n"         # a line break marks both ends
        for i in range(n, len(s)):
            table[s[i-n:i]][s[i]] += 1     # this letter came after those n
    return table

table = learn(1)
print(table["q"].most_common(3))
print(table["t"].most_common(3))

def write(table, n, length=150):
    text = "\n" * n
    while len(text) < length:
        row = table[text[-n:]]
        text += random.choices(list(row), row.values())[0]
        if text[-1] == "\n": text += "\n" * (n-1)
    return text.strip("\n")

random.seed(3)
print(write(table, 1))

def chance(table, before, letter):
    row = table.get(before, {})
    total = sum(row.values()) + 0.01 * len(symbols)
    return (row.get(letter, 0) + 0.01) / total

def exam(table, n, lines):
    total = letters = 0
    for line in lines:
        s = "\n" * n + line + "\n"
        for i in range(n, len(s)):
            total += -math.log2(chance(table, s[i-n:i], s[i]))
            letters += 1
    return total / letters

print(round(math.log2(len(symbols)), 2), "if every symbol is equally likely")
print(round(exam(table, 1, test), 2), "after remembering one letter")

for n in range(1, 8):
    table = learn(n)
    print(n, "letters:", f"{exam(table, n, train):.2f} learned,",
          f"{exam(table, n, test):.2f} new")
