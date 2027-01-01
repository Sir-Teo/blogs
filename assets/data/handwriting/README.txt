Readers and stroke diagrams for "A handwriting reader that has never seen handwriting"

rules.bin, path.bin, picture.bin and strokes.json are derived from the stroke data of hanzi-writer-data 2.0.1
(https://github.com/chanind/hanzi-writer-data), which comes from Make Me a Hanzi and the fonts
AR PL KaitiM GB and AR PL UKai, Copyright (C) 1999 Arphic Technology Co., Ltd.

CHANGED on 1 January 2027 by Teo:
  strokes.json    the middle lines of the strokes of a few characters, evened out, scaled and rounded
  rules.bin       averages and directions worked out from distorted copies of the middle lines
  path.bin        a small neural network taught on distorted copies of the middle lines
  picture.bin     a small neural network taught on pictures of distorted copies of the middle lines

You may copy, change and share these four files under the Arphic Public License, in ARPHICPL.TXT. There is no warranty.
The code that made them is in _tools/handwriting of https://github.com/Sir-Teo/blogs.

readers.json lists the characters, and how common each is in jieba's word list (MIT License, Copyright (c) 2013 Sun Junyi),
with traditional forms through OpenCC (Apache License 2.0).
climb.json and scores.json are test results. engine.wasm is compiled from _tools/handwriting/open.c.
