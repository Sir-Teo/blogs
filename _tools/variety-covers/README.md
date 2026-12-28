# Chinese variety show covers · 综艺重唱记录

Snapshot of 27 December 2026. These are public programme and release credits. The archive is uneven across broadcasters, years and series. Some records contain only a short excerpt. This chart estimates likely covers in the sample. It cannot measure national totals or how often producers chose a song.

2026 年 12 月 27 日整理。各台、各年、各档节目资料完整程度不同，部分记录只涉及片段。统计的是样本中推定的翻唱次数，无法推算全国总量或选歌概率。详细口径和检索限制见 README.txt。

## Reproduce the results · 复核方法

Unzip credits.zip. In the extracted folder run `python3 verify_counts.py` to verify all three charts, coverage and sensitivity tables. Run `python3 build.py` to recreate charts.json and sources.json and test all single and paired deletions across 450 candidate works. Python 3 standard library only. In the Jekyll repository run `python3 _tools/variety-covers/build.py --check` to compare both files with the committed versions. These tests take the recorded classifications as given. They do not establish the identity of a performance.

解压后在同一文件夹内运行 `python3 verify_counts.py`，核对三份榜单、节目覆盖与敏感性分析。运行 `python3 build.py`，生成两个图表数据文件，并对 450 首候选作品逐一测试删除任意一档或两档节目后的结果。仅需 Python 3 标准库。脚本沿用逐条判定，不重新识别歌曲。

## Files · 文件

- performances.csv contains 89,217 song records. Each duet or ensemble counts once. Distinct performances can count separately. In large CCTV indexes an identical show, title and credited line-up generally counts once across years to limit reruns. This can lose real repeats. Spelling differences and reused footage can inflate counts.
- shows.csv lists 382 series. coverage.csv also includes 90 excluded leads or programme segments. See gaps.csv for exclusions, cctv-directory.csv, cctv-extra.csv and mgtv.csv for search limits.
- top100.csv ranks by likely covers, breadth100.csv by unique shows and other50.csv by likely covers outside the CCTV group. Ranks use competition ranking, so ties can extend the table. sensitivity.csv compares alternative counting rules. titles.csv aggregates normalised title strings. imitations.csv and father-notes.csv document specific review cases.
- 主表收录 89,217 条曲目记录，合唱一次算一条。央视大批量索引按同节目、同名、同阵容尽量去重，可能漏掉真实返场，阵容写法不同或跨节目复用录像又可能重复。三榜依次按翻唱次数、节目覆盖面和去掉央视后的翻唱次数排名，保留并列。完整文件目录见 README.txt。

## performances.csv · 字段

| 字段 | Meaning |
| --- | --- |
| 记录号 | Snapshot-specific row ID |
| 节目系列 | Series used for grouping seasons |
| 季或年份 / 期次或表位 | Season or year and episode, clip or source table locator |
| 输入曲名 / 曲名 / 规范检索键 | Input title, cleaned title and matching key. Input may already be simplified or split from a medley |
| 演唱者或组合 | Credited singer or line-up |
| 来源版本署名 | Version credited in the source row, where present |
| 高频作品 / 参考歌手或版本 | Reviewed work and reference artist or version, sometimes the best-known recording |
| 分类 / 判定依据 | Classification and evidence. Only 其他歌手 counts as a cover. 本行有版本署名 indicates direct version credit. 同名推定 infers identity from the title |
| 榜单名次 / 对照榜名次 / 覆盖榜名次 | Rank by performances, outside CCTV and by show count, respectively. Blanks are outside that chart |
| 联唱或组曲 / 央视节目 | Medley flag and CCTV group flag |
| 资料批次 / 来源类型 | Collection batch and source type |
| 节目来源 / 补证链接 | Primary record URL and supplementary evidence |

66,607 records were left unclassified. No one unresolved title key in that group reaches a chart threshold on its own. Of the 8,344 likely covers in the main chart, 448 list a reference version directly. A match by title can be wrong and a reference artist may not be the earliest performer.

66,607 条未判定。其中特定检索键的条数单独不足以入榜。主榜 8,344 次推定翻唱中有 448 次在原表列出版本。仅凭同名推定可能误判，参考歌手也未必是首唱。

## Sources · 来源

The programme and release pages, press accounts and Wikipedia articles are linked row by row. Adaptations of tables by the Chinese, Cantonese and English Wikipedia contributors include script conversion, normalisation and reclassification and are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Other rights remain with their respective holders. See README.txt for the Chinese source note.
