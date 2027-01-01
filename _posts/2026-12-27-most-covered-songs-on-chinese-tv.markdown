---
layout: post
title: "Which song do Chinese variety shows cover most?"
summary: "I left out every pair of shows. Only one of 72,771 pairs changed the winner."
description: >-
  Ying Shan Hong led with 161 covers across 47 shows. I tried dropping every pair
  of Chinese variety shows. Just one pair put a different song on top.
date: 2026-12-27 19:10:00 -0500
image: /assets/social/most-covered-songs-on-chinese-tv.png
tags: [music, Chinese TV, variety shows, Mandopop, CCTV, covers, karaoke, 综艺, 映山红, 月亮代表我的心]
excerpt: >-
  I counted covers on 382 Chinese variety shows. I could take out any single
  show and get the same winner. Taking out two was a different story.
styles:
  - /assets/css/quiet.css
  - /assets/css/variety-covers.css
scripts:
  - /assets/js/variety-covers.js
---

I deleted all 7,387 song entries for 民歌中国, the biggest show in my spreadsheet. *Ying Shan Hong* (映山红) still won. I put them back and deleted the next show. Same winner. I tried all 382 shows.

Then I tried taking them out two at a time.

Of the 72,771 pairs, **only one gave me a different winner**. Both shows are switched on below. Turn off one, then the other, and watch the gap between the two songs.

<figure class="fig wide quiet vc" id="vc-duet" data-no-zh data-src="{{ '/assets/data/variety-covers/charts.json' | relative_url }}">
  <div></div>
  <figcaption>Each line is one likely cover. Lines that meet on the inside come from the same show. Both rings have room for 180 performances. The counts describe the records I found, with some shows much better documented than others.</figcaption>
</figure>

By one measure, *The Moon Represents My Heart* (月亮代表我的心) wins easily. It turned up on 53 shows, six more than *Ying Shan Hong*. I found it on [Happy Camp](https://www.mgtv.com/b/327224/6569713.html) with Xie Na and Zhang Yishan, and on [歌声与微笑](https://tv.cctv.com/2011/07/17/VIDEOKAyfSvLcChjtyOLImrH110717.shtml) with a choir.

But a show can go back to the same song a lot. On 民歌中国 alone, I counted 26 covers of *Ying Shan Hong*, a [song from a 1974 film](https://heucec.hrbeu.edu.cn/2021/0414/c12161a267324/page.htm). I counted just five of *Moon* there. Take that show out and the lead shrinks by 21.

## How to erase a lead of 29

The next biggest swing belongs to 天天把歌唱. It accounts for 22 covers of *Ying Shan Hong* and eight of *Moon*. Removing both shows costs the leader 48 performances and the runner-up 13. *Moon* wins by six.

There was one other close call. Try <a class="act" href="#vc-pairs" data-tab="1">Tie</a>, then <a class="act" href="#vc-pairs" data-tab="2">By one</a>. Both pairs drop 民歌中国. Changing the second show by a single net cover is enough to settle it.

<figure class="fig wide quiet vc" id="vc-pairs" data-no-zh>
  <div></div>
  <figcaption>Every possible pair of shows, grouped by the lead left between the two songs. Each step up the vertical scale multiplies the number of pairs by ten. Pick a bar to see an example.</figcaption>
</figure>

I reran the ranking for all 450 candidate songs. None overtook both leaders. The tallest bar is the 48,461 pairs that left the gap exactly where it started. Most shows in the archive had no entry for either song.

## How big is a show?

I started with episode guides and music releases. Then I found the programme archives at [China Central Television](https://tv.cctv.com/lm/), or CCTV. An episode page there can give me [a whole running order with the singers' names](https://tv.cctv.com/2011/12/16/VIDEIeXKodpXlAcuTfBX15Ro111216.shtml). For some older regional shows, all I could find was the title of one clip.

That left me with an awkward unit of measurement. Both a single clip and years of daily broadcasts count as one show. Switch from <a class="act" href="#vc-map" data-tab="0">Song entries</a> to <a class="act" href="#vc-map" data-tab="1">Shows</a> and watch how much space CCTV gives up.

<figure class="fig wide quiet vc" id="vc-map" data-no-zh>
  <div></div>
  <figcaption>One rectangle per series. The first view sizes it by all the song entries I found, including originals. The second gives every series equal space. Pick a show to see its contribution.</figcaption>
</figure>

CCTV accounts for 105 of the 382 series but two thirds of all the entries. I tried setting those series aside. A third song won the remaining chart, Sandy Lam's *At Least I Still Have You* (至少还有你). Its 32 covers include [a duet on 你好，星期六](https://www.mgtv.com/b/718406/23467823.html).

I can't tell from these numbers how often a producer chose a song. The chart also measures how well someone kept the programme notes.

## Two songs with the same name

Counting titles alone gave me a different winner again. 我爱你中国 (*I Love You, China*) came up 170 times.

Here's the problem in a single season of *The Voice of China*. Ping An sang the song associated with [Ye Peiying](https://ent.sina.com.cn/y/2014-07-29/09344182611.shtml). Liang Bo sang [Wang Feng's song](https://blog.creaders.net/u/269/201211/130121.html) in the final. The same title went into my spreadsheet twice. Even a comma wouldn't have told me which song I had.

Try <a class="act" href="#vc-titles" data-tab="1">Check the credits</a>. The orange dots are the entries I couldn't assign to a particular song.

<figure class="fig wide quiet vc" id="vc-titles" data-no-zh>
  <div></div>
  <figcaption>Each dot is one entry. A blue dot counts toward a cover of an identified or inferred work. The seven blue dots for 我爱你中国 split four to Ye's song and three to Wang's.</figcaption>
</figure>

I treated less ambiguous titles differently. For *Ying Shan Hong*, I set aside seven performances credited to Deng Yuhua herself. Of the 161 I counted as covers, **only six** named the reference version in the source table. For the others I inferred the song from its title. That's the biggest assumption in this chart.

## Find a song

Try <a class="act" href="#vc-chart" data-tab="1">One per show</a>. *Moon* goes to number one with 53 shows and *Ying Shan Hong* slips to fourth. Open either row to see where the performances came from.

<figure class="fig wide quiet vc" id="vc-chart" data-no-zh data-src="{{ '/assets/data/variety-covers/sources.json' | relative_url }}">
  <div></div>
  <figcaption>Top 100 by covers or by distinct shows, and top 50 after setting CCTV aside. Ties stay in. A row opens to the credited performers, episode or clip identifiers and links to the sources.</figcaption>
</figure>

If I were picking a song for a variety show, I'd want to know where it had already been sung. I keep coming back to the distance between that [Beijing choir](https://tv.cctv.com/2011/07/17/VIDEOKAyfSvLcChjtyOLImrH110717.shtml) and the two people on *Happy Camp*. That's what I like about counting each show once. A song has to find its way onto another stage to move up.

<details class="methods" markdown="1">
<summary>What I counted, what I missed, and the data</summary>

I assembled 89,217 entries from 30,211 source URLs for mainland Chinese television, streaming shows and co-productions. The dates run from 1998 to 2026. The two earliest entries come from retrospective clip titles. The coverage is uneven. I found fewer than ten entries for 125 series. The data includes a separate list of 90 leads, seasons and programmes left out, including compilations.

I used programme descriptions, clip titles, published set lists, press reports and release catalogues. I didn't listen to every performance. A duet counts once. Two contestants singing separately can count twice. I included identifiable short excerpts and parts of medleys. In the large CCTV archives I generally kept one entry per show, song and credited line-up even across years, to avoid counting reruns. That can lose real return performances. The same footage can also turn up on two shows.

I normalised titles and matched them to reference performers, sometimes using a well-known version recorded years after the first release. I excluded those performers' own appearances and unresolved versions. I worked through high-frequency titles first. I left 66,607 entries unclassified. No single unclassified title reached the cutoff for any of these three charts. Of 8,344 covers in the main chart, 448 had a reference version in the original table. The rest depend on inference or supplementary sources. The pair test holds these judgements fixed.

[Download the source tables and checks (ZIP, 3.4 MB)]({{ '/assets/data/variety-covers/credits.zip' | relative_url }}). The bilingual column guide and Python scripts explain how to reproduce the counts and the pair test. The figures use the same snapshot, dated December 27, 2026.

</details>

<p class="credit">Sources include CCTV, Mango TV, QQ Music, Apple Music, Baidu Baike, news archives and contributors to the Chinese, Cantonese and English editions of Wikipedia. The files link to individual sources. Adapted Wikipedia material is available under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
