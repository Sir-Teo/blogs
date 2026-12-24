#!/usr/bin/env python3
"""
Live localhost:4000 visual & interactive QA verifier for v2 of
"Reading the whole NBA in 2.76 million rows".
Tests the actual _tools/serve.cjs output at desktop (1440px) & mobile (390px),
exercises all interactive buttons, 3D animations, and inline story links,
and captures crisp HiDPI screenshots for visual inspection.
"""

import base64
import json
import os
import socket
import struct
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
URL = "http://127.0.0.1:4000/blogs/2026/12/02/reading-the-whole-nba-in-2-76-million-rows.html"
QA_DIR = Path("/Users/teo/.gemini/antigravity/brain/43143087-c0b5-48d6-980d-68a56517384a/qa_v2")
QA_DIR.mkdir(parents=True, exist_ok=True)


class CDPClient:
    def __init__(self, ws_url: str):
        rest = ws_url[5:]
        host_port, path = rest.split("/", 1)
        host, port = host_port.split(":")
        self.sock = socket.create_connection((host, int(port)), timeout=15)
        key = base64.b64encode(os.urandom(16)).decode()
        self.sock.sendall(
            f"GET /{path} HTTP/1.1\r\nHost: {host_port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode()
        )
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.sock.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.msg_id = 0
        self.events = []

    def _recv_exact(self, n):
        while len(self.buf) < n:
            c = self.sock.recv(65536)
            if not c:
                raise EOFError()
            self.buf += c
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _recv_frame(self):
        while True:
            b1, b2 = self._recv_exact(2)
            op, ln = b1 & 0x0F, b2 & 0x7F
            if ln == 126:
                ln = struct.unpack("!H", self._recv_exact(2))[0]
            elif ln == 127:
                ln = struct.unpack("!Q", self._recv_exact(8))[0]
            pl = self._recv_exact(ln)
            if op == 0x8:
                raise EOFError()
            if op == 0x9:
                self._send_raw(pl, 0xA)
                continue
            if op == 0x1:
                return pl.decode("utf-8")

    def _send_raw(self, data, op=0x1):
        mask = os.urandom(4)
        hdr = bytearray([0x80 | op])
        n = len(data)
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126)
            hdr.extend(struct.pack("!H", n))
        else:
            hdr.append(0x80 | 127)
            hdr.extend(struct.pack("!Q", n))
        hdr.extend(mask)
        self.sock.sendall(bytes(hdr) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def send(self, method, params=None):
        self.msg_id += 1
        mid = self.msg_id
        self._send_raw(json.dumps({"id": mid, "method": method, "params": params or {}}).encode())
        while True:
            msg = json.loads(self._recv_frame())
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(msg["error"])
                return msg.get("result", {})
            self.events.append(msg)

    def eval_js(self, expr):
        r = self.send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if "exceptionDetails" in r:
            raise RuntimeError(r["exceptionDetails"])
        return r.get("result", {}).get("value")

    def snap(self, sel, out_path: Path):
        self.eval_js(f"document.querySelector({json.dumps(sel)}).scrollIntoView({{block:'center'}});")
        time.sleep(0.35)
        box = self.eval_js(f"""(() => {{
            const el = document.querySelector({json.dumps(sel)});
            const r = el.getBoundingClientRect();
            return {{x: Math.max(0, r.left + window.scrollX - 10), y: Math.max(0, r.top + window.scrollY - 10), w: r.width + 20, h: r.height + 20}};
        }})()""")
        shot = self.send("Page.captureScreenshot", {
            "format": "png",
            "captureBeyondViewport": True,
            "clip": {"x": box["x"], "y": box["y"], "width": box["w"], "height": box["h"], "scale": 1},
        })
        out_path.write_bytes(base64.b64decode(shot["data"]))
        print(f"  Captured {out_path.name} ({box['w']:.0f}x{box['h']:.0f})")

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


def main():
    dbg_port = 9234
    ud = tempfile.mkdtemp(prefix="nba_qa_v2_")
    proc = subprocess.Popen(
        [CHROME, "--headless=new", "--disable-gpu", f"--remote-debugging-port={dbg_port}", f"--user-data-dir={ud}", "--window-size=1440,960", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        targets = None
        for _ in range(40):
            try:
                targets = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{dbg_port}/json", timeout=1).read())
                if targets:
                    break
            except Exception:
                time.sleep(0.15)
        ws = [t["webSocketDebuggerUrl"] for t in targets if t.get("type") == "page"][0]
        cdp = CDPClient(ws)
        cdp.send("Page.enable")
        cdp.send("Runtime.enable")
        cdp.send("Network.enable")
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 960, "deviceScaleFactor": 2, "mobile": False})
        cdp.send("Page.navigate", {"url": URL})
        time.sleep(2.4)

        chk = cdp.eval_js("""(() => {
            const ids = ['nba-league','nba-shots','nba-impact','nba-archetypes','nba-cap'];
            return {
                overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
                scrollW: document.documentElement.scrollWidth,
                winW: window.innerWidth,
                katex: document.querySelectorAll('.katex').length,
                katexErr: document.querySelectorAll('.katex-error').length,
                tocItems: document.querySelectorAll('.left-toc-list li').length,
                proseW: Math.round(document.querySelector('.post-content').getBoundingClientRect().width),
                figs: ids.map(id => {
                    const e = document.getElementById(id);
                    return {id, ready: e.classList.contains('ready'), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height)};
                })
            };
        })()""")
        print("LIVE SERVER DESKTOP (1440px) CHECK:", json.dumps(chk, indent=2))

        # Capture Hero Top
        shot_top = cdp.send("Page.captureScreenshot", {"format": "png", "clip": {"x": 0, "y": 0, "width": 1440, "height": 960, "scale": 1}})
        (QA_DIR / "v2_00_hero.png").write_bytes(base64.b64decode(shot_top["data"]))
        print("  Captured v2_00_hero.png")

        # Figure 1: Efficiency + Luck Drift + 12-Year Shift + Synergy
        cdp.snap("#nba-league", QA_DIR / "v2_01a_league.png")
        cdp.eval_js("document.querySelector('#nba-league [data-luck]').click();")
        time.sleep(0.5)
        cdp.snap("#nba-league", QA_DIR / "v2_01b_league_luck.png")
        cdp.eval_js("document.querySelector('#nba-league [data-tab=\"hist\"]').click();")
        time.sleep(0.25)
        cdp.snap("#nba-league", QA_DIR / "v2_01c_league_hist.png")

        # Figure 2: 3D Isometric Hardwood Shot Topography + LeBron 3D + Shot-Making
        cdp.snap("#nba-shots", QA_DIR / "v2_02a_shots_3d_league.png")
        cdp.eval_js("document.querySelector('#nba-shots [data-star=\"LeBron James\"]').click();")
        time.sleep(0.75)
        cdp.snap("#nba-shots", QA_DIR / "v2_02b_shots_3d_lebron.png")
        cdp.eval_js("document.querySelector('#nba-shots [data-v=\"smoe\"]').click();")
        time.sleep(0.3)
        cdp.snap("#nba-shots", QA_DIR / "v2_02c_shots_smoe.png")

        # Figure 3: 3D Impact Sculpture + Age 19->42 Generational Arch + 8-Metric Matrix + Daily
        cdp.snap("#nba-impact", QA_DIR / "v2_03a_impact_3d_epm.png")
        cdp.eval_js("document.querySelector('#nba-impact [data-m=\"age\"]').click();")
        time.sleep(0.95)
        cdp.snap("#nba-impact", QA_DIR / "v2_03b_impact_3d_age.png")
        cdp.eval_js("document.querySelector('#nba-impact [data-m=\"matrix\"]').click();")
        time.sleep(0.3)
        cdp.snap("#nba-impact", QA_DIR / "v2_03c_impact_matrix.png")
        cdp.eval_js("document.querySelector('#nba-impact [data-m=\"daily\"]').click();")
        time.sleep(0.35)
        cdp.snap("#nba-impact", QA_DIR / "v2_03d_impact_daily.png")

        # Figure 4: 7 Behavioral Worlds Constellation + Switchability Halo Rings
        cdp.snap("#nba-archetypes", QA_DIR / "v2_04a_worlds.png")
        cdp.eval_js("document.querySelector('#nba-archetypes [data-t=\"defense\"]').click();")
        time.sleep(0.3)
        cdp.snap("#nba-archetypes", QA_DIR / "v2_04b_defense.png")

        # Figure 5: $221.7M Apron Wall + Elastic Contract Surplus Field
        cdp.snap("#nba-cap", QA_DIR / "v2_05a_cap_wall.png")
        cdp.eval_js("document.querySelector('#nba-cap [data-c=\"market\"]').click();")
        time.sleep(0.3)
        cdp.snap("#nba-cap", QA_DIR / "v2_05b_cap_market.png")

        # Mobile (390px) overflow & visual check
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True})
        time.sleep(0.5)
        mob = cdp.eval_js("({overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, scrollW: document.documentElement.scrollWidth, winW: window.innerWidth})")
        print("MOBILE (390px) CHECK:", json.dumps(mob))
        cdp.eval_js("document.querySelector('#nba-shots [data-v=\"court3d\"]').click();")
        time.sleep(0.4)
        cdp.snap("#nba-shots", QA_DIR / "v2_mob_shots_3d.png")

        # Check runtime exceptions / failed network requests
        errs = [e for e in cdp.events if e.get("method") == "Runtime.exceptionThrown"]
        fails = [e for e in cdp.events if e.get("method") == "Network.loadingFailed" and "fonts.g" not in str(e)]
        print(f"CONSOLE EXCEPTIONS: {len(errs)}, NETWORK FAILS: {len(fails)}")
        if errs:
            print("EXCEPTIONS:", json.dumps(errs[:3], indent=2))
        if fails:
            print("FAILS:", json.dumps(fails[:3], indent=2))
        cdp.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
