#!/usr/bin/env python3
"""Compare a Chinese post with its English original: python3 _tools/zh/check.py [slug ...]"""
import glob, os, re, subprocess, sys, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bad = 0

def split(path):
    _, head, body = open(path, encoding='utf8').read().split('---\n', 2)
    return head, body

def ids(body):
    out = re.findall(r'\sid="([^"]+)"', re.sub(r'\{: ?id="[^"]+"\}', '', body))
    return sorted(out)

def headings(body):
    body = re.sub(r'```.*?```', '', body, flags=re.S)
    # An id that starts with a digit has to stand on the next line: {: id="532-days"}
    body = re.sub(r'^(#{2,4} .+)\n\{: ?id="([\w-]+)"\}', r'\1 {#\2}', body, flags=re.M)
    return re.findall(r'^(#{2,4}) (.+)$', body, flags=re.M)

def auto_id(t):
    t = re.sub(r'\{%.*?%\}|\{\{.*?\}\}|<[^>]+>', '', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'No')
    return re.sub(r'[^\w\- ]', '', re.sub(r'[*`\[\]]|\(.*?\)', '', t).strip().lower()).replace(' ', '-')

for en in sorted(glob.glob(ROOT + '/_posts/*.markdown')):
    m = re.match(r'(\d+)-(\d+)-(\d+)-(.+)', os.path.basename(en)); slug = m[4][:-9]
    if sys.argv[1:] and slug not in sys.argv[1:]: continue
    zh = f'{ROOT}/_zh/{m[1]}/{m[2]}/{m[3]}/{m[4]}'; out = []
    if not os.path.exists(zh): print('MISSING', slug); bad += 1; continue
    (eh, eb), (zh_, zb) = split(en), split(zh)
    for key in ('date', 'series', 'image'):
        a, b = (re.search(rf'^{key}:.*$', h, re.M) for h in (eh, zh_))
        if (a and a[0]) != (b and b[0]): out.append(f'front matter "{key}" differs')
    for key in ('styles', 'scripts'):
        a, b = (re.findall(r'^\s+- (/assets/\S+)', (re.search(rf'^{key}:\n((?:\s+- .*\n?)+)', h, re.M) or [0, ''])[1], re.M) for h in (eh, zh_))
        if a != b: out.append(f'{key} differ: {a} / {b}')
    if ids(eb) != ids(zb): out.append('ids differ: ' + str(sorted(set(ids(eb)) ^ set(ids(zb)))))
    for name, rx in {'figures': r'<figure', 'data attributes': r'\sdata-(?!label|title|tip)[\w-]+(?:="[^"]*")?', 'code blocks': r'```.*?```', 'display math': r'\$\$.*?\$\$', 'outside links': r'https?://[^\s)"<>`\u3000-\u9fff\uff00-\uffef]+', 'hash links': r'\]\(#([^)]+)\)|href="#([^"]+)"', 'images': r'src="[^"]+"', 'posts linked': r'post_url [\w-]+'}.items():
        bare = lambda x: re.sub(r'```python\n.*?```', lambda m: re.sub(r'[ \t]+# .*', '', m[0]), x, flags=re.S)    # comments in Python may be translated
        a, b = (sorted(map(str, re.findall(rx, bare(x.replace('/assets/data/zh/', '/assets/data/')), re.S))) for x in (eb, zb))
        if a != b:
            extra, lost = [x for x in b if x not in a][:3], [x for x in a if x not in b][:3]
            out.append(f'{name}: {len(a)} in English, {len(b)} in Chinese; lost {lost}, new {extra}')
    he, hz = headings(eb), headings(zb)
    if [h for h, _ in he] != [h for h, _ in hz]: out.append(f'headings: {len(he)} / {len(hz)}')
    else:
        for (_, a), (_, b) in zip(he, hz):
            want = re.search(r'\{#([\w-]+)\}', a); want = want[1] if want else auto_id(a); got = re.search(r'\{#([\w-]+)\}', b)
            if re.search(r'\{#\d', b) and f'id="{got[1]}"}}' not in zb: out.append(f'heading "{b}": an id that starts with a digit must stand on the next line')
            if not got or got[1] != want: out.append(f'heading "{b}" needs {{#{want}}}')
    strip = lambda s: re.sub(r'<[^>]+>|\{%.*?%\}|\{\{.*?\}\}|\{#.*?\}|\]\([^)]*\)|```.*?```', ' ', s, flags=re.S)
    num = lambda s: re.findall(r'\d(?:[\d,]*\d)?(?:\.\d+)?', strip(s))
    lost = [n for n in set(num(eb)) if len(n) > 1 and n not in set(num(zb))]
    if lost: out.append('numbers not found in Chinese (fine when written another way): ' + ', '.join(sorted(lost)[:25]))
    if re.search(r'post_url', zb) and re.search(r'baseurl \}\}\{% post_url', zb): out.append('a post link goes to the English page; write {{ site.baseurl }}/zh{% post_url … %}')
    left = [l for l in re.sub(r'```.*?```', '', zb, flags=re.S).split('\n') if len(re.findall(r'[A-Za-z]{3,}', strip(l))) > 9 and not re.search('[一-鿿]', l)]
    if left: out.append('lines still in English: ' + ' | '.join(x[:80] for x in left[:4]))
    for ch, why in {'，，': '', '。。': '', ' ，': 'space before a mark', ' 。': 'space before a mark'}.items():
        if ch in zb: out.append(f'odd punctuation "{ch}" {why}')
    if re.search(r'[一-鿿],|[一-鿿]\.(\s|$)|[一-鿿];', strip(zb)): out.append('half-width punctuation after Chinese: ' + str(re.findall(r'.{0,8}[一-鿿][,;](?!\d).{0,5}', strip(zb))[:4]))
    if out: bad += 1; print(slug); [print('  -', x) for x in out]
    else: print('ok', slug)
for f in glob.glob(ROOT + '/assets/js/zh/*.js'):
    r = subprocess.run(['node', '-e', '''
const src=require("fs").readFileSync(process.argv[1],"utf8");let n=0,bad=[];
global.zhWords=o=>{for(const k in o){n++;const v=o[k];if(typeof v!=="string"){bad.push("not text: "+k);continue}
for(const m of (k.match(/<\\d+>/g)||[]))if(!v.includes(m))bad.push("lost "+m+": "+k);for(const m of (v.match(/<\\d+>/g)||[]))if(!k.includes(m))bad.push("new "+m+": "+k);
for(const m of (v.match(/\\{[a-z]\\}/g)||[]))if(!k.includes(m))bad.push("new "+m+": "+k);
const a=(k.match(/#/g)||[]).length,b=[...v.matchAll(/#(\\d*)/g)].map(x=>+x[1]).filter(Boolean);if(b.some(x=>x>a&&!k.includes("#"+x)))bad.push("no such number: "+k)}};
global.window=global;eval(src);console.log(n+" words"+(bad.length?"\\n  "+bad.slice(0,20).join("\\n  "):""));if(bad.length)process.exit(1)''', f], capture_output=True, text=True)
    if r.returncode: bad += 1; print(os.path.basename(f), r.stdout, r.stderr[-400:])
sys.exit(bool(bad))
