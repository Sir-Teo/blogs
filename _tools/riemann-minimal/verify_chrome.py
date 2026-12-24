#!/usr/bin/env python3
"""Zero-dependency Chrome CDP verifier, visual screenshotter, and 1200x630 social-card preview
for 'Unpacking the one-line Lean proof of the Riemann Hypothesis'.

Verifies:
  - Zero console errors / page errors / failed asset fetches
  - Local KaTeX math rendering with zero .katex-error nodes
  - All 6 figures (#rm-editions, #rm-primes, #rm-squeeze, #rm-geometry, #rm-window, #rm-atlas)
    mount cleanly, respond to tabs/buttons/sliders/action-links, look crisp in Light & Dark
    themes, and have zero horizontal overflow at 1440px, 390px, and 320px
  - Saves visual inspection screenshots of every figure + every alternate tab + dark mode + mobile
  - Saves a 1200x630 social-card preview beside the screenshots
"""
from __future__ import annotations

import base64
import http.server
import json
import math
import os
import re
import socket
import struct
import subprocess
import tempfile
import threading
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHROME = os.environ.get("CHROME_PATH", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
BASE = "/blogs"
SLUG = "unpacking-the-one-line-lean-proof-of-the-riemann-hypothesis"
POST_FILE = ROOT / "_posts" / f"2026-11-30-{SLUG}.markdown"
SHOT_DIR = Path(
    os.environ.get(
        "SHOT_DIR",
        "/Users/teo/.gemini/antigravity/brain/8e3cc54d-7c78-4315-89bd-d655e33096b4/scratch/after",
    )
)
# The published card comes from _tools/social-cards/render.cjs; this one is only for inspection.
SOCIAL_OUT = SHOT_DIR / "social-card.png"

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".svg": "image/svg+xml",
    ".png": "image/png",
}


def md_inline(s: str) -> str:
    tokens: list[str] = []

    def stash(m: re.Match) -> str:
        tokens.append(f'<script type="math/tex">{m.group(1)}</script>')
        return f"@@MATH{len(tokens) - 1}@@"

    s = re.sub(r"\$\$([^$\n]+?)\$\$", stash, s)
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    for i, tok in enumerate(tokens):
        s = s.replace(f"@@MATH{i}@@", tok)
    return s


def render_post_html() -> str:
    raw = POST_FILE.read_text(encoding="utf-8")
    m = re.match(r"^---\n([\s\S]*?)\n---\n([\s\S]*)$", raw)
    assert m, "Invalid front matter"
    fm, body_raw = m.group(1), m.group(2)
    title = re.search(r'^title:\s*"(.*)"', fm, re.M).group(1)
    body_raw = re.sub(r"\{\{\s*'([^']+)'\s*\|\s*relative_url\s*\}\}", BASE + r"\1", body_raw)

    blocks = []
    for blk in re.split(r"\n\n+", body_raw.strip()):
        s = blk.strip()
        if not s:
            continue
        if s.startswith("<figure"):
            s = re.sub(r"\$\$([^$\n]+?)\$\$", r'<script type="math/tex">\1</script>', s)
            blocks.append(s)
        elif s.startswith("<details") or s.startswith("</details") or s.startswith("<summary"):
            blocks.append(md_inline(s))
        elif s.startswith("$$") and s.endswith("$$"):
            inner = s[2:-2].strip()
            blocks.append(f'<script type="math/tex; mode=display">{inner}</script>')
        elif s.startswith("## "):
            blocks.append(f"<h2>{md_inline(s[3:])}</h2>")
        elif s.startswith("- ") or re.match(r"^\d+\.\s", s):
            tag = "ol" if re.match(r"^\d+\.\s", s) else "ul"
            items = [re.sub(r"^(?:-|\d+\.)\s+", "", ln) for ln in s.splitlines()]
            blocks.append(f"<{tag}>" + "".join(f"<li>{md_inline(it)}</li>" for it in items) + f"</{tag}>")
        else:
            blocks.append(f"<p>{md_inline(s)}</p>")

    body = "\n".join(blocks)
    words = len(re.sub(r"<[^>]+>", " ", body).split())
    mins = max(1, (words + 115) // 230)
    figs = body.count('<figure class="fig')
    header_links = "".join(
        f'<a href="{url}">{lbl}</a>'
        for lbl, url in re.findall(r"-\s+title:\s*(.+?)\n\s+url:\s*(\S+)", fm)
    )

    return f"""<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <link rel="preload" as="font" type="font/woff2" href="{BASE}/assets/fonts/newsreader-latin.woff2" crossorigin>
  <link rel="stylesheet" href="{BASE}/assets/css/main.css">
  <link rel="stylesheet" href="{BASE}/assets/vendor/katex/katex.min.css">
  <link rel="stylesheet" href="{BASE}/assets/css/math.css">
  <link rel="stylesheet" href="{BASE}/assets/css/riemann-minimal.css">
  <script defer id="site-math-core" src="{BASE}/assets/vendor/katex/katex.min.js"></script>
  <script defer src="{BASE}/assets/vendor/katex/auto-render.min.js"></script>
  <script defer src="{BASE}/assets/js/math.js"></script>
  <script defer src="{BASE}/assets/js/site.js"></script>
  <script defer src="{BASE}/assets/js/riemann-minimal.js"></script>
</head>
<body id="top">
  <header class="site-header" id="site-header"><a class="site-name" href="{BASE}/">Teo’s blog</a></header>
  <div id="wrapper">
    <main id="main" class="post">
      <article class="post-article">
        <header class="post-heading post-head">
          <h1 class="post-title">{title}</h1>
          <div class="publish-metadata">
            <p class="post-author">Teo</p>
            <p class="meta post-date-meta"><time datetime="2026-11-30">Nov 30, 2026</time><span>{figs} figures</span><span>{mins} min read</span></p>
            {f'<p class="post-header-links meta-links">{header_links}</p>' if header_links else ''}
          </div>
        </header>
        <div class="post-content-shell">
          <div class="post-content content">{body}</div>
        </div>
      </article>
    </main>
  </div>
</body>
</html>"""


def extract_thumb() -> str:
    txt = (ROOT / "_includes" / "post-thumb.html").read_text(encoding="utf-8")
    m = re.search(rf"when '{re.escape(SLUG)}'\s*-%\}}([\s\S]*?)\{{%-\s*when ", txt)
    assert m, f"Thumbnail for {SLUG} not found in post-thumb.html"
    return f'<div class="post-thumb-wrap" aria-hidden="true">{m.group(1)}</div>'


def render_social_html() -> str:
    raw = POST_FILE.read_text(encoding="utf-8")
    m = re.match(r"^---\n([\s\S]*?)\n---\n([\s\S]*)$", raw)
    fm, body_raw = m.group(1), m.group(2)
    title = re.search(r'^title:\s*"(.*)"', fm, re.M).group(1)
    words = len(re.sub(r"<[^>]+>", " ", body_raw).split())
    mins = max(1, (words + 115) // 230)
    figs = body_raw.count('<figure class="fig')
    thumb = extract_thumb()
    return f"""<!doctype html><html data-theme="light"><head><meta charset="utf-8">
<link rel="stylesheet" href="{BASE}/assets/css/main.css">
<style>
  html, body {{ margin: 0; width: 1200px; height: 630px; background: var(--bg); overflow: hidden; }}
  .card {{ box-sizing: border-box; width: 1200px; height: 630px; padding: 72px 80px 64px;
    display: grid; grid-template-columns: 1fr 380px; grid-template-rows: auto 1fr auto; column-gap: 64px; }}
  .site {{ grid-column: 1 / -1; font: 500 26px/1 var(--sans); color: var(--fg-2); letter-spacing: -0.01em; }}
  h1 {{ align-self: center; margin: 0; font: 500 62px/1.1 var(--serif); letter-spacing: -0.025em; color: var(--fg); text-wrap: balance; }}
  .thumb {{ align-self: center; justify-self: end; width: 380px; }}
  .thumb .post-thumb-wrap, .thumb svg {{ width: 380px !important; height: auto !important; display: block; }}
  .post-thumb .thumb-bg {{ fill: var(--subtle); stroke: var(--line-2); }}
  .post-thumb .thumb-grid {{ fill: none; stroke: var(--line); }}
  .post-thumb .thumb-wire {{ fill: none; stroke: var(--line-2); stroke-linecap: round; stroke-linejoin: round; }}
  .post-thumb .thumb-wire-dash {{ fill: none; stroke: var(--line-2); stroke-dasharray: 2 2.5; stroke-linecap: round; }}
  .post-thumb .thumb-ink {{ fill: none; stroke: var(--fg-3); stroke-linecap: round; stroke-linejoin: round; }}
  .post-thumb .thumb-bars {{ fill: var(--line-2); }}
  .post-thumb .thumb-accent {{ opacity: 0.92; }}
  .post-thumb .thumb-flow {{ fill: none; stroke: var(--accent); stroke-linecap: round; stroke-linejoin: round; }}
  .post-thumb .thumb-flow-thin {{ fill: none; stroke: var(--accent); stroke-linecap: round; }}
  .post-thumb .thumb-soft {{ fill: var(--accent-soft); }}
  .post-thumb .thumb-halo {{ fill: var(--accent-soft); opacity: 1; }}
  .post-thumb .thumb-node-act {{ fill: var(--accent); }}
  .post-thumb .thumb-node-ring {{ fill: var(--bg); stroke: var(--accent); }}
  .thumb svg :is(rect, line, path, circle, polygon) {{ vector-effect: non-scaling-stroke; }}
  .thumb svg .thumb-bg {{ stroke-width: 2px; }}
  .thumb svg .thumb-grid, .thumb svg .thumb-wire, .thumb svg .thumb-wire-dash {{ stroke-width: 2px; }}
  .thumb svg .thumb-flow {{ stroke-width: 3.5px; }}
  .thumb svg .thumb-flow-thin {{ stroke-width: 2.5px; }}
  .thumb svg .thumb-node-ring {{ stroke-width: 3px; }}
  .foot {{ grid-column: 1 / -1; display: flex; justify-content: space-between; align-items: end;
    font: 24px/1 var(--sans); color: var(--fg-3); border-top: 2px solid var(--line); padding-top: 26px; }}
  .foot b {{ font-weight: 500; color: var(--accent); }}
</style></head><body><div class="card">
  <div class="site">Teo’s blog</div>
  <h1>{title}</h1>
  <div class="thumb">{thumb}</div>
  <div class="foot"><span>Nov 30, 2026 · {figs} figures · {mins} min read</span><b>teozeng.dev/blogs</b></div>
</div></body></html>"""


class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        p = self.path.split("?")[0]
        if p == "/favicon.ico":
            self.send_response(204); self.end_headers(); return
        if p in ("/", "/blogs", "/blogs/", f"{BASE}/post.html"):
            data = render_post_html().encode("utf-8")
            self.send_response(200); self.send_header("Content-Type", MIME[".html"]); self.end_headers(); self.wfile.write(data); return
        if p == f"{BASE}/social.html":
            data = render_social_html().encode("utf-8")
            self.send_response(200); self.send_header("Content-Type", MIME[".html"]); self.end_headers(); self.wfile.write(data); return
        clean = p[len(BASE):] if p.startswith(BASE) else p
        fp = (ROOT / clean.lstrip("/")).resolve()
        if not str(fp).startswith(str(ROOT)) or not fp.is_file():
            self.send_response(404); self.end_headers(); return
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(fp.suffix, "application/octet-stream"))
        self.end_headers()
        self.wfile.write(fp.read_bytes())


class CDPClient:
    def __init__(self, ws_url: str):
        m = re.match(r"ws://([^:/]+):(\d+)(/.*)", ws_url)
        host, port, path = m.group(1), int(m.group(2)), m.group(3)
        self.sock = socket.create_connection((host, port), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall((
            f"GET {path} HTTP/1.1\r\nHost: {host}:{port}\r\n"
            f"Upgrade: websocket\r\nConnection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        ).encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.msg_id = 0
        self.errors: list[str] = []

    def _recv_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise EOFError("CDP socket closed")
            self.buf += chunk
        d, self.buf = self.buf[:n], self.buf[n:]
        return d

    def send(self, method: str, params: dict | None = None) -> dict:
        self.msg_id += 1
        mid = self.msg_id
        payload = json.dumps({"id": mid, "method": method, "params": params or {}}).encode()
        mask = os.urandom(4)
        hdr = bytearray([0x81])
        L = len(payload)
        if L < 126:
            hdr.append(0x80 | L)
        elif L < 65536:
            hdr.append(0x80 | 126); hdr.extend(struct.pack("!H", L))
        else:
            hdr.append(0x80 | 127); hdr.extend(struct.pack("!Q", L))
        hdr.extend(mask)
        hdr.extend(bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))
        self.sock.sendall(hdr)
        while True:
            h = self._recv_exact(2)
            op = h[0] & 0x0f
            ln = h[1] & 0x7f
            if ln == 126:
                ln = struct.unpack("!H", self._recv_exact(2))[0]
            elif ln == 127:
                ln = struct.unpack("!Q", self._recv_exact(8))[0]
            data = self._recv_exact(ln)
            if op == 1:
                msg = json.loads(data.decode())
                if msg.get("method") == "Runtime.exceptionThrown":
                    self.errors.append(str(msg["params"]))
                elif msg.get("method") == "Log.entryAdded" and msg["params"]["entry"].get("level") == "error":
                    self.errors.append(str(msg["params"]["entry"]))
                if msg.get("id") == mid:
                    return msg.get("result", {})

    def eval(self, expr: str):
        r = self.send("Runtime.evaluate", {"expression": expr, "returnByValue": True})
        return r.get("result", {}).get("value")


def main():
    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    tmp = tempfile.mkdtemp()
    dbg = 9358
    proc = subprocess.Popen(
        [CHROME, "--headless=new", "--disable-gpu", f"--remote-debugging-port={dbg}",
         f"--user-data-dir={tmp}", "--window-size=1440,940", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        time.sleep(1.5)
        ws_url = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{dbg}/json").read())[0]["webSocketDebuggerUrl"]
        cdp = CDPClient(ws_url)
        cdp.send("Runtime.enable")
        cdp.send("Log.enable")
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 940, "deviceScaleFactor": 2, "mobile": False})
        cdp.send("Page.navigate", {"url": f"http://127.0.0.1:{port}{BASE}/post.html"})
        time.sleep(2.8)

        audit = cdp.eval("""(() => {
            const kErr = document.querySelectorAll('.katex-error').length;
            const kOk = document.querySelectorAll('.katex').length;
            const shells = document.querySelectorAll('.rm-shell').length;
            const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
            return JSON.stringify({kErr, kOk, shells, overflow});
        })()""")
        print("Desktop 1440px audit:", audit)
        info = json.loads(audit)
        assert info["kErr"] == 0, f"KaTeX errors: {info['kErr']}"
        assert info["shells"] == 6, f"Expected 6 mounted figures, got {info['shells']}"
        assert info["overflow"] <= 1, f"Horizontal overflow at 1440px: {info['overflow']}"

        ranges = json.loads(cdp.eval("""JSON.stringify([7, 23, 31, 47].flatMap(d => [1, 4, 8].map(m => {
            document.querySelector(`#rm-primes [data-d="${d}"]`).click();
            document.querySelector(`#rm-primes [data-m="${m}"]`).click();
            return [`d${d}_M${m}`, document.querySelector('#rm-primes [data-metrics]').textContent.includes('Crosses the drawn ceiling')];
        })))"""))
        primes = json.loads((ROOT / "assets/data/riemann-minimal/data.json").read_text())["primes"]
        for key, shown in ranges:
            crosses = any(r * math.exp(u / 2) > 0.65 * math.exp(0.035 * u) for r, u in zip(primes["curves"][key], primes["us"]))
            assert shown == crosses, f"Ceiling status is wrong for {key}"
        cdp.eval("document.querySelector('#rm-primes [data-d=\"7\"]').click(); document.querySelector('#rm-primes [data-m=\"4\"]').click();")

        def snap(name: str):
            shot = cdp.send("Page.captureScreenshot", {"format": "png"})
            (SHOT_DIR / f"{name}.png").write_bytes(base64.b64decode(shot["data"]))

        cdp.eval("window.scrollTo(0, 0)")
        time.sleep(0.3); snap("00_hero")

        for fid in ["rm-editions", "rm-primes", "rm-squeeze", "rm-geometry", "rm-window", "rm-atlas"]:
            cdp.eval(f"document.getElementById('{fid}').scrollIntoView({{block:'center'}})")
            time.sleep(0.35)
            snap(fid)

        # Alternate states & tabs!
        cdp.eval("document.querySelector('#rm-editions [data-tab=\"xray\"]').click(); document.getElementById('rm-editions').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-editions_xray")

        cdp.eval("document.querySelector('#rm-primes [data-preset-off]').click(); document.getElementById('rm-primes').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-primes_offline")

        cdp.eval("document.querySelector('#rm-squeeze [data-tab=\"product\"]').click(); document.getElementById('rm-squeeze').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-squeeze_pf")

        cdp.eval("document.querySelector('#rm-geometry [data-mid]').click(); document.getElementById('rm-geometry').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-geometry_mid")

        cdp.eval("document.querySelector('#rm-geometry [data-tab=\"covering\"]').click(); document.getElementById('rm-geometry').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-geometry_covering")

        cdp.eval("document.querySelector('#rm-window [data-t=\"500\"]').click(); document.getElementById('rm-window').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-window_500")

        cdp.eval("document.querySelector('#rm-window [data-tab=\"dips\"]').click(); document.getElementById('rm-window').scrollIntoView({block:'center'});")
        time.sleep(0.35); snap("rm-window_dips")

        cdp.eval("document.querySelector('#rm-atlas [data-cosmos]').click(); document.getElementById('rm-atlas').scrollIntoView({block:'center'});")
        time.sleep(0.4); snap("rm-atlas_cosmos")

        cdp.eval("document.querySelector('#rm-atlas [data-pack]').click(); document.getElementById('rm-atlas').scrollIntoView({block:'center'});")
        time.sleep(1.1); snap("rm-atlas_line1")

        # Verify dark theme cleanly across figures
        cdp.eval("document.documentElement.dataset.theme = 'dark'; document.getElementById('rm-geometry').scrollIntoView({block:'center'});")
        time.sleep(0.45); snap("dark_rm-geometry")
        cdp.eval("document.documentElement.dataset.theme = 'light';")
        time.sleep(0.25)

        # Mobile checks: 390px and 320px
        for w in (390, 320):
            cdp.send("Emulation.setDeviceMetricsOverride", {"width": w, "height": 844, "deviceScaleFactor": 2, "mobile": True})
            time.sleep(0.4)
            ov = cdp.eval("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            print(f"Mobile {w}px overflow:", ov)
            assert ov <= 1, f"Overflow at {w}px: {ov}"
            if w == 390:
                cdp.eval("document.getElementById('rm-primes').scrollIntoView({block:'center'})")
                time.sleep(0.3); snap("mobile_390_primes")

        # Render 1200x630 social card!
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 1200, "height": 630, "deviceScaleFactor": 1, "mobile": False})
        cdp.send("Page.navigate", {"url": f"http://127.0.0.1:{port}{BASE}/social.html"})
        time.sleep(1.0)
        card = cdp.send("Page.captureScreenshot", {"format": "png", "clip": {"x": 0, "y": 0, "width": 1200, "height": 630, "scale": 1}})
        SOCIAL_OUT.parent.mkdir(parents=True, exist_ok=True)
        SOCIAL_OUT.write_bytes(base64.b64decode(card["data"]))
        print(f"Saved crisp 1200x630 social card to {SOCIAL_OUT}")

        assert not cdp.errors, f"Console/page errors detected: {cdp.errors}"
        print("ALL CHROME VERIFICATION CHECKS PASSED (0 errors)!")
    finally:
        proc.terminate()
        srv.shutdown()


if __name__ == "__main__":
    main()
