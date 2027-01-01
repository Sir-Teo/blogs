/* Figures 7–12 and master sync hub for "What my camera roll taught a diffusion model".
   Includes animated dual-route Ming architecture, draggable 3D LoRA spectral terrain,
   125,010-step loss & BF16 timestep collapse lab, 12-step denoising darkroom + synced
   flow-divergence chart, WebGL2 3D photographic CLIP galaxy (all 2,048 generated images),
   interactive confusion/ANOVA diagnostic, and novelty-vs-memorization CDF observatory. */
(function () {
  'use strict';

  const C0 = window.PhotoLoraCore;
  if (!C0) return;
  const {
    FAM_COLORS, SEED_COLORS, VIEW_SHORT, VIEW_COLORS,
    $, all, clamp, lerp, esc, fmtInt, reducedMotion,
    theme, rgba, mixHex, viridis, magma, fit, setupCanvas, observeWidth,
    whenNear, figureFailed, tileLoader, showPressed, makeShell, loadImage, sheetUrl, tileBgStyle, rankClass,
  } = C0;

  const rootMarker = document.querySelector('[data-photo-lora]');
  if (!rootMarker) return;
  const DATA_PATH = rootMarker.dataset.photoLora;

  // Helper to convert hex -> [r,g,b] in 0..1 for WebGL2
  function hexToRgb01(hex) {
    const h = hex.startsWith('#') ? hex.slice(1) : hex;
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }

  // =========================================================================
  // FIGURE 7: Ming Architecture, Joint DiT + LoRA Cross-Section & L4 VRAM (#pl-flow)
  // =========================================================================
  function buildArchitecture(fig, D) {
    const W = D.weights.components;
    const NODES = [
      {
        id: 'crop', title: 'Square Input', shape: '256×256×4', rx: 0.065, ry: 0.25, w: 96, h: 66, col: '#0155bf',
        desc: 'Center-cropped 256×256 RGB preview with an opaque alpha channel added for the VAE. 25,002 squares pack into a 2.63 GB tar.',
      },
      {
        id: 'vae', title: 'Qwen Image VAE', shape: '126.9M · 16×32×32', rx: 0.245, ry: 0.25, w: 128, h: 66, col: '#0155bf',
        desc: 'Frozen encoder maps 256×256×4 → 16×32×32 latent moments (×8.0064). A 2×2 patchify groups 64 values into each of 256 image tokens, projected to width 3,840.',
      },
      {
        id: 'imgref', title: 'Image Refiners', shape: '2 blocks · r=32', rx: 0.495, ry: 0.25, w: 126, h: 62, col: '#087353',
        desc: 'Two time-modulated blocks refine the 256 noisy image patches before concatenation. Both carry rank-32 LoRA updates (14 projections).',
      },
      {
        id: 'mllm', title: 'BailingMM2 MoE', shape: '17.0B · 256 experts', rx: 0.115, ry: 0.72, w: 140, h: 72, col: '#8a5700',
        desc: '20-layer MoE backbone (width 2,048 · 8 of 256 experts active per token) reads the “teophoto, …” caption and 256 learned queries. Quantized to NF4 during caching; absent during L4 training.',
      },
      {
        id: 'query', title: 'Query Route', shape: '256 q → 28L Qwen2', rx: 0.315, ry: 0.58, w: 124, h: 52, col: '#8a5700',
        desc: '16×16 learned image-query states pass through a 28-layer bidirectional Qwen2 connector (2,048 → 1,536 → 2,560).',
      },
      {
        id: 'text', title: 'Direct Text Route', shape: 'L5+12+20 → 3,840', rx: 0.315, ry: 0.85, w: 124, h: 52, col: '#8a5700',
        desc: 'Hidden states from layers 5, 12, and 20 concatenate to width 6,144, pass through RMSNorm and a linear projection to width 3,840.',
      },
      {
        id: 'ctxref', title: 'Context Refiners', shape: '2 blocks · r=32', rx: 0.495, ry: 0.72, w: 126, h: 62, col: '#087353',
        desc: 'Two context blocks refine the combined query + text stream with zero-masked alignment padding and rank-32 LoRA updates.',
      },
      {
        id: 'dit', title: '30 Joint DiT Blocks', shape: '6.15B + 79.4M LoRA', rx: 0.715, ry: 0.48, w: 146, h: 108, col: '#6d52b3',
        desc: 'Concatenates [image | context] tokens through 30 joint blocks (width 3,840 · 30 heads × 128 · Q/K norm · 3D RoPE 32/48/48 · FFN 10,240). Rank-32 LoRA covers 238 projections (1.29% of DiT).',
      },
      {
        id: 'decode', title: 'Velocity → Decode', shape: '×12 Euler → 256²', rx: 0.915, ry: 0.48, w: 112, h: 86, col: '#ad2111',
        desc: 'Final projection unpatchifies to velocity v = ε − z. Twelve Euler steps move σ from 1.0 → 0.0 reusing cached text features, then the frozen VAE decodes the 256×256 image.',
      },
    ];
    const EDGES = [
      ['crop', 'vae', '#0155bf'],
      ['vae', 'imgref', '#0155bf'],
      ['imgref', 'dit', '#087353'],
      ['mllm', 'query', '#8a5700'],
      ['mllm', 'text', '#8a5700'],
      ['query', 'ctxref', '#8a5700'],
      ['text', 'ctxref', '#8a5700'],
      ['ctxref', 'dit', '#087353'],
      ['dit', 'decode', '#6d52b3'],
    ];

    const PROJS = [
      { id: 'to_q', name: 'attention.to_q', short: 'Query (to_q)', din: 3840, dout: 3840, kind: 'attn' },
      { id: 'to_k', name: 'attention.to_k', short: 'Key (to_k)', din: 3840, dout: 3840, kind: 'attn' },
      { id: 'to_v', name: 'attention.to_v', short: 'Value (to_v)', din: 3840, dout: 3840, kind: 'attn' },
      { id: 'to_out', name: 'attention.to_out.0', short: 'Attn Out', din: 3840, dout: 3840, kind: 'attn' },
      { id: 'w1', name: 'feed_forward.w1', short: 'FF Gate (w1)', din: 3840, dout: 10240, kind: 'ffn' },
      { id: 'w3', name: 'feed_forward.w3', short: 'FF Up (w3)', din: 3840, dout: 10240, kind: 'ffn' },
      { id: 'w2', name: 'feed_forward.w2', short: 'FF Down (w2)', din: 10240, dout: 3840, kind: 'ffn' },
    ];

    const ui = makeShell(fig, [
      ['blue', 'Frozen VAE / Image'],
      ['amber', 'Frozen Text (NF4 Cached)'],
      ['teal', 'LoRA Refiners'],
      ['purple', '30 Joint DiT + 79.4M LoRA'],
    ], `
      <button type="button" data-mode="infer" aria-pressed="true">Dataflow &amp; Dual Route</button>
      <button type="button" data-mode="block" aria-pressed="false">Inside 1 DiT Block + LoRA</button>
      <button type="button" data-mode="split" aria-pressed="false">Split Training &amp; L4 VRAM</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    ui.stage.appendChild(box);

    let mode = 'infer';
    let selectedIdx = 7;
    let selProj = 5; // feed_forward.w3
    let animT = 0;
    let rafId = 0;

    function syncSubpills() {
      ui.subpills.hidden = false;
      if (mode === 'block') {
        ui.subpills.innerHTML = `<span class="pl-sublbl">Targeted projection (r=32)</span>` +
          PROJS.map((p, i) => `<button type="button" data-pr="${i}" aria-pressed="${i === selProj}">${esc(p.short)}</button>`).join('');
        all('button[data-pr]', ui.subpills).forEach(b => {
          b.onclick = () => { selProj = Number(b.dataset.pr); syncSubpills(); draw(); };
        });
      } else {
        ui.subpills.innerHTML = `<span class="pl-sublbl">Stage</span>` +
          NODES.map((n, i) => `<button type="button" data-n="${i}" aria-pressed="${i === selectedIdx}">${esc(n.title)}</button>`).join('');
        all('button[data-n]', ui.subpills).forEach(b => {
          b.onclick = () => selectNode(Number(b.dataset.n));
        });
      }
      showPressed(ui.subpills);
    }

    // Phones and small tablets: image route left, text route right, then the
    // shared blocks. The first three rows are the cached pass.
    const STACK_W = 720;
    const STACK_H = 474;
    const STACK_SPLIT = 226;
    function nodeRect(n, w, h) {
      if (w < STACK_W) {
        const col = (w - 44) / 2, right = col + 30;
        const [x, y, bw, bh] = {
          crop: [8, 28, col, 48],
          vae: [8, 132, col, 48],
          imgref: [8, 254, col, 48],
          mllm: [right, 28, col, 48],
          query: [right, 96, col, 48],
          text: [right, 164, col, 48],
          ctxref: [right, 254, col, 48],
          dit: [8, 332, w - 22, 48],
          decode: [8, 412, w - 22, 48],
        }[n.id];
        return { x, y, w: bw, h: bh, cx: x + bw / 2, cy: y + bh / 2 };
      }
      const bw = Math.min(n.w, w * 0.17);
      const cx = clamp(n.rx * w, bw / 2 + 6, w - bw / 2 - 6);
      const cy = n.ry * h;
      return { x: cx - bw / 2, y: cy - n.h / 2, w: bw, h: n.h, cx, cy };
    }

    // Bezier control points for one edge, and the direction its arrow points.
    function edgeCurve(aId, bId, a, b, stacked) {
      if (!stacked) {
        const mx = (a.x + a.w + b.x) / 2;
        return { p: [a.x + a.w, a.cy, mx, a.cy, mx, b.cy, b.x, b.cy], dir: [1, 0] };
      }
      if (bId === 'text') {
        const x = a.x + a.w;
        return { p: [x, a.cy, x + 14, a.cy, x + 14, b.cy, b.x + b.w, b.cy], dir: [-1, 0] };
      }
      if (aId === 'query') return { p: [a.x, a.cy, a.x - 16, a.cy, a.x - 16, b.cy, b.x, b.cy], dir: [1, 0] };
      const x0 = a.cx, y0 = a.y + a.h, x1 = bId === 'dit' ? a.cx : b.cx, my = (y0 + b.y) / 2;
      return { p: [x0, y0, x0, my, x1, my, x1, b.y], dir: [0, 1] };
    }

    function drawMiniIcon(ctx, n, r, C) {
      // Draw concrete tensor / layer motifs inside each node
      if (n.id === 'crop') {
        const sz = 20, x0 = r.cx - sz / 2, y0 = r.y + r.h - sz - 6;
        const pal = ['#3b6998', '#6b8e6b', '#d4a359', '#8c5a46', '#4a7c9b', '#a8b8c8', '#7c6a58', '#334e68', '#c88d55'];
        for (let rr = 0; rr < 3; rr++) {
          for (let cc = 0; cc < 3; cc++) {
            ctx.fillStyle = pal[(rr * 3 + cc) % pal.length];
            ctx.fillRect(x0 + cc * 6.6, y0 + rr * 6.6, 6, 6);
          }
        }
        ctx.strokeStyle = rgba(C.fg, 0.25); ctx.lineWidth = 0.8; ctx.strokeRect(x0, y0, sz, sz);
      } else if (n.id === 'vae') {
        // 3 stacked latent slices (16 x 32 x 32)
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = rgba(n.col, 0.14 + k * 0.12);
          ctx.strokeStyle = rgba(n.col, 0.55);
          ctx.lineWidth = 0.8;
          ctx.fillRect(r.cx - 18 + k * 5, r.y + r.h - 21 + k * 2, 22, 12);
          ctx.strokeRect(r.cx - 18 + k * 5, r.y + r.h - 21 + k * 2, 22, 12);
        }
      } else if (n.id === 'mllm') {
        // 256 routed experts (draw 16 micro-bars, 4 active in amber)
        const bx = r.cx - 32, by = r.y + r.h - 14;
        for (let k = 0; k < 16; k++) {
          const active = (k === 2 || k === 6 || k === 11 || k === 14);
          ctx.fillStyle = active ? n.col : rgba(C.fg3, 0.22);
          ctx.fillRect(bx + k * 4.1, by - (active ? 5 : 2), 2.8, active ? 10 : 7);
        }
      } else if (n.id === 'dit') {
        // Concatenated [img | ctx] bar + 6 stacked layer lines
        const bx = r.x + 12, bw = r.w - 24, by = r.y + r.h - 40;
        ctx.fillStyle = rgba('#0155bf', 0.28); ctx.fillRect(bx, by, bw * 0.42, 7);
        ctx.fillStyle = rgba('#8a5700', 0.28); ctx.fillRect(bx + bw * 0.42 + 2, by, bw * 0.58 - 2, 7);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        ctx.fillText('[256 img | ctx]', r.cx, by + 16);
        for (let k = 0; k < 5; k++) {
          ctx.fillStyle = rgba(n.col, 0.18 + k * 0.1);
          ctx.fillRect(bx + 6, by + 22 + k * 3.2, bw - 12, 1.8);
        }
      } else if (n.id === 'decode') {
        // Clean output frame gradient
        const sz = 20, x0 = r.cx - sz / 2, y0 = r.y + r.h - sz - 7;
        const g = ctx.createLinearGradient(x0, y0, x0 + sz, y0 + sz);
        g.addColorStop(0, '#60a5fa'); g.addColorStop(0.55, '#d97706'); g.addColorStop(1, '#334155');
        ctx.fillStyle = g; ctx.fillRect(x0, y0, sz, sz);
        ctx.strokeStyle = rgba(C.fg, 0.25); ctx.lineWidth = 0.8; ctx.strokeRect(x0, y0, sz, sz);
      }
    }

    function drawBlockView(ctx, w, h, C) {
      // Exploded view of 1 Joint DiT Block (left) + LoRA W + B*A decomposition (right)
      const stacked = w < 640;
      const leftW = stacked ? w - 24 : Math.round(w * 0.56);
      const rightX = stacked ? 12 : leftW + 24;
      const rightW = stacked ? w - 24 : w - rightX - 16;

      // Left: Block schematic
      ctx.font = `600 11.4px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText('One Joint DiT Block (repeated ×30 · width 3,840)', 14, 20);

      // Concatenated token stream header
      const bx = 18, bw = leftW - 28;
      ctx.fillStyle = rgba('#0155bf', 0.14); ctx.fillRect(bx, 34, bw * 0.44, 20);
      ctx.strokeStyle = rgba('#0155bf', 0.5); ctx.lineWidth = 1; ctx.strokeRect(bx, 34, bw * 0.44, 20);
      ctx.fillStyle = rgba('#8a5700', 0.14); ctx.fillRect(bx + bw * 0.44 + 4, 34, bw * 0.56 - 4, 20);
      ctx.strokeStyle = rgba('#8a5700', 0.5); ctx.strokeRect(bx + bw * 0.44 + 4, 34, bw * 0.56 - 4, 20);
      ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'center';
      ctx.fillStyle = '#0155bf'; ctx.fillText(fit(ctx, bw * 0.44 - 8, '256 Image Tokens (2×2 patch)', '256 image tokens'), bx + bw * 0.22, 47, bw * 0.44 - 8);
      ctx.fillStyle = '#8a5700'; ctx.fillText(fit(ctx, bw * 0.56 - 12, 'Context Tokens (256 Q + Text)', '256 query + text'), bx + bw * 0.72 + 2, 47, bw * 0.56 - 12);

      // Joint Attention Stage
      const attnY = 70, attnH = 104;
      ctx.fillStyle = rgba('#6d52b3', 0.06);
      ctx.strokeStyle = rgba('#6d52b3', 0.35);
      ctx.beginPath(); ctx.roundRect(bx, attnY, bw, attnH, 7); ctx.fill(); ctx.stroke();
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = '#6d52b3'; ctx.textAlign = 'left';
      ctx.fillText(fit(ctx, bw - 20, '30-Head Joint Attention · Q/K RMSNorm · 3D RoPE (32/48/48)', '30-Head Joint Attention · 3D RoPE'), bx + 10, attnY + 18);

      const hits = [];
      const qkvw = (bw - 38) / 4;
      PROJS.slice(0, 4).forEach((pr, i) => {
        const px = bx + 10 + i * (qkvw + 6), py = attnY + 32, ph = 54;
        const isSel = selProj === i;
        ctx.fillStyle = isSel ? rgba('#0155bf', 0.14) : C.bg;
        ctx.strokeStyle = isSel ? '#0155bf' : C.line2;
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(px, py, qkvw, ph, 5); ctx.fill(); ctx.stroke();
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'center';
        ctx.fillText(pr.short.split(' ')[0], px + qkvw / 2, py + 18);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = isSel ? '#0155bf' : C.fg3;
        ctx.fillText('3840→3840', px + qkvw / 2, py + 34, qkvw - 4);
        ctx.fillStyle = '#087353';
        ctx.fillText('LoRA r=32', px + qkvw / 2, py + 47, qkvw - 4);
        hits.push({ idx: i, x: px, y: py, w: qkvw, h: ph });
      });

      // SwiGLU FFN Stage
      const ffnY = 190, ffnH = 104;
      ctx.fillStyle = rgba('#087353', 0.06);
      ctx.strokeStyle = rgba('#087353', 0.35);
      ctx.beginPath(); ctx.roundRect(bx, ffnY, bw, ffnH, 7); ctx.fill(); ctx.stroke();
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = '#087353'; ctx.textAlign = 'left';
      ctx.fillText(fit(ctx, bw - 20, 'SwiGLU Feed-Forward Network (hidden width 10,240)', 'SwiGLU Feed-Forward (width 10,240)'), bx + 10, ffnY + 18);

      const ffw = (bw - 32) / 3;
      PROJS.slice(4, 7).forEach((pr, k) => {
        const i = k + 4;
        const px = bx + 10 + k * (ffw + 6), py = ffnY + 32, ph = 54;
        const isSel = selProj === i;
        ctx.fillStyle = isSel ? rgba('#0155bf', 0.14) : C.bg;
        ctx.strokeStyle = isSel ? '#0155bf' : C.line2;
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.beginPath(); ctx.roundRect(px, py, ffw, ph, 5); ctx.fill(); ctx.stroke();
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'center';
        ctx.fillText(pr.short, px + ffw / 2, py + 18);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = isSel ? '#0155bf' : C.fg3;
        ctx.fillText(`${pr.din}→${pr.dout}`, px + ffw / 2, py + 34);
        ctx.fillStyle = '#087353';
        ctx.fillText('LoRA r=32', px + ffw / 2, py + 47);
        hits.push({ idx: i, x: px, y: py, w: ffw, h: ph });
      });

      // Right: W + B * A Matrix Decomposition for selected projection
      const p = PROJS[selProj];
      const ry0 = stacked ? 314 : 20;
      ctx.font = `600 11.4px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText(fit(ctx, rightW, `Low-Rank Adapter Update: ${p.name}`, `LoRA: ${p.name}`), rightX, ry0);

      const boxY = ry0 + 20;
      const wSz = Math.min(92, rightW * 0.34);
      const tall = p.dout > p.din ? 1.18 : p.dout < p.din ? 0.62 : 1.0;
      const wW = wSz, wH = Math.round(wSz * tall);

      // Frozen W matrix
      ctx.fillStyle = C.subtle;
      ctx.strokeStyle = C.line2;
      ctx.lineWidth = 1.2;
      ctx.fillRect(rightX, boxY, wW, wH);
      ctx.strokeRect(rightX, boxY, wW, wH);
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'center';
      ctx.fillText('Frozen W', rightX + wW / 2, boxY + wH / 2 - 6);
      ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3;
      ctx.fillText(`${p.dout.toLocaleString()}×${p.din.toLocaleString()}`, rightX + wW / 2, boxY + wH / 2 + 10);

      // "+" sign
      const plusX = rightX + wW + 14;
      ctx.font = `700 16px ${C.sans}`; ctx.fillStyle = C.fg;
      ctx.fillText('+', plusX, boxY + wH / 2 + 4);

      // B (d_out x 32)
      const bX = plusX + 16, bW = 16, bH = wH;
      ctx.fillStyle = rgba('#087353', 0.24);
      ctx.strokeStyle = '#087353';
      ctx.fillRect(bX, boxY, bW, bH);
      ctx.strokeRect(bX, boxY, bW, bH);
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = '#087353';
      ctx.fillText('B', bX + bW / 2, boxY + bH / 2);

      // "×" sign
      const mulX = bX + bW + 10;
      ctx.font = `600 14px ${C.sans}`; ctx.fillStyle = C.fg3;
      ctx.fillText('×', mulX, boxY + bH / 2 + 3);

      // A (32 x d_in)
      const aX = mulX + 10, aW = wW, aH = 16;
      const aY = boxY + (wH - aH) / 2;
      ctx.fillStyle = rgba('#0155bf', 0.22);
      ctx.strokeStyle = '#0155bf';
      ctx.fillRect(aX, aY, aW, aH);
      ctx.strokeRect(aX, aY, aW, aH);
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = '#0155bf';
      ctx.fillText(`A (32×${p.din.toLocaleString()})`, aX + aW / 2, aY + aH + 13);

      // Parameter count readout box underneath
      const infoY = boxY + Math.max(wH, 92) + 26;
      const frozenN = p.din * p.dout;
      const loraN = 32 * (p.din + p.dout);
      const ratio = (100 * loraN / frozenN).toFixed(2);
      ctx.fillStyle = C.subtle;
      ctx.beginPath(); ctx.roundRect(rightX, infoY, rightW, 82, 6); ctx.fill();
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText(`Rank-32: 32 × (${p.din.toLocaleString()} + ${p.dout.toLocaleString()})`, rightX + 10, infoY + 20);
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = '#087353';
      ctx.fillText(`${fmtInt(loraN)} vs ${fmtInt(frozenN)} frozen (${ratio}%)`, rightX + 10, infoY + 42, rightW - 20);
      ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3;
      ctx.fillText('α/r = 1 · 2,334,720/block × 34 = 79.38M', rightX + 10, infoY + 64, rightW - 20);

      box._blockHits = hits;
      ui.out.innerHTML =
        `<span><strong>${esc(p.name)}</strong> (${p.dout.toLocaleString()}×${p.din.toLocaleString()}) · <strong>${fmtInt(loraN)}</strong> LoRA weights per block × 34 blocks = <strong>${fmtInt(loraN * 34)}</strong> total</span>` +
        `<span>All 238 projections = <strong>79,380,480</strong> BF16 values (1.29% of DiT)</span>`;
    }

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 760));
      const stacked = w < STACK_W;
      const graphH = stacked ? STACK_H : mode === 'split' ? 248 : 306;
      const h = mode === 'block' ? (w < 640 ? 570 : 316) : mode === 'split' ? graphH + (stacked ? 132 : 112) : graphH;
      const { ctx } = setupCanvas(box, h, {
        infer: 'Diagram. The square passes through the VAE and image refiners. The caption passes through BailingMM2, two text routes and the context refiners. Both meet in 30 joint transformer blocks, which predict a velocity for each of 12 steps.',
        block: 'Diagram of one joint transformer block and its seven LoRA projections: four in attention and three in the feed-forward network.',
        split: 'The same diagram split into two passes. The frozen encoders are cached first, so training needs a 12.31 GiB peak instead of all 49.23 GiB of stored weights.',
      }[mode]);
      ctx.clearRect(0, 0, w, h);

      if (mode === 'block') {
        box._rects = null;
        drawBlockView(ctx, w, h, C);
        return;
      }
      box._blockHits = null;

      // Split-training zone backdrops
      const heads = [];
      if (mode === 'split') {
        const splitX = Math.round(w * 0.405);
        const zones = stacked
          ? [[2, 4, w - 4, STACK_SPLIT - 8], [2, STACK_SPLIT + 2, w - 4, graphH - STACK_SPLIT - 6]]
          : [[4, 6, splitX - 9, graphH - 12], [splitX + 5, 6, w - splitX - 9, graphH - 12]];
        ctx.font = `600 11px ${C.mono}`;
        ctx.textAlign = 'left';
        [
          [C.amber, 'PASS 1 · FROZEN CACHE (12.69 GiB → 113.6 GB)', 'PASS 1 · CACHE (12.69 GiB peak)'],
          [C.teal, 'PASS 2 · L4 TRAINING (12.31 GiB peak · MLLM evicted)', 'PASS 2 · TRAINING (12.31 GiB peak)'],
        ].forEach(([col, ...texts], k) => {
          const [zx, zy, zw, zh] = zones[k];
          ctx.fillStyle = rgba(col, 0.06);
          ctx.fillRect(zx, zy, zw, zh);
          ctx.strokeStyle = rgba(col, 0.36);
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(zx, zy, zw, zh);
          ctx.setLineDash([]);
          heads.push([fit(ctx, zw - 12, ...texts), zx + 8, zy + 14, col]);
        });
      }

      const rects = {};
      NODES.forEach(n => { rects[n.id] = nodeRect(n, w, graphH); });

      // Draw edges + animated signal packets
      EDGES.forEach(([aId, bId, col], eIdx) => {
        const a = rects[aId], b = rects[bId];
        const { p: [x0, y0, cx0, cy0, cx1, cy1, x1, y1], dir: [ux, uy] } = edgeCurve(aId, bId, a, b, stacked);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(cx0, cy0, cx1, cy1, x1, y1);
        ctx.strokeStyle = rgba(col, 0.36);
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = rgba(col, 0.65);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - ux * 6 - uy * 3.5, y1 - uy * 6 - ux * 3.5);
        ctx.lineTo(x1 - ux * 6 + uy * 3.5, y1 - uy * 6 + ux * 3.5);
        ctx.closePath();
        ctx.fill();

        const u = (animT * 0.52 + eIdx * 0.17) % 1;
        const inv = 1 - u;
        const px = inv * inv * inv * x0 + 3 * inv * inv * u * cx0 + 3 * inv * u * u * cx1 + u * u * u * x1;
        const py = inv * inv * inv * y0 + 3 * inv * inv * u * cy0 + 3 * inv * u * u * cy1 + u * u * u * y1;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(col, 0.24);
        ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill();
      });

      // Zone headings go over the edges that cross them
      ctx.font = `600 11px ${C.mono}`;
      ctx.textAlign = 'left';
      heads.forEach(([text, x, y, col]) => {
        ctx.lineWidth = 5; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
        ctx.fillStyle = col;
        ctx.fillText(text, x, y);
      });

      // 12-step recurrence loop above decode → dit
      const dR = rects.dit, decR = rects.decode;
      ctx.save();
      ctx.setLineDash([3.5, 3]);
      ctx.strokeStyle = rgba(C.red, 0.58);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (stacked) {
        const x = dR.x + dR.w;
        ctx.moveTo(x, decR.cy);
        ctx.bezierCurveTo(x + 14, decR.cy, x + 14, dR.cy, x, dR.cy);
      } else {
        ctx.moveTo(decR.cx, decR.y);
        ctx.quadraticCurveTo((decR.cx + dR.cx) / 2, Math.max(12, dR.y - 34), dR.cx + 12, dR.y);
      }
      ctx.stroke();
      ctx.restore();
      ctx.font = `600 11px ${C.mono}`;
      ctx.fillStyle = C.red;
      if (stacked) {
        ctx.textAlign = 'right';
        ctx.fillText(fit(ctx, dR.w / 2 - 14, '×12 Euler steps (σ: 1→0)', '×12 steps (σ: 1→0)'), dR.x + dR.w - 2, (dR.y + dR.h + decR.y) / 2 + 4);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText('×12 Euler steps (σ: 1→0)', (decR.cx + dR.cx) / 2, Math.max(18, dR.y - 22));
      }

      // Draw nodes with concrete tensor motifs
      NODES.forEach((n, idx) => {
        const r = rects[n.id];
        const sel = idx === selectedIdx;
        ctx.fillStyle = sel ? rgba(n.col, 0.10) : C.bg;
        ctx.strokeStyle = sel ? n.col : C.line2;
        ctx.lineWidth = sel ? 2 : 1.1;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = n.col;
        ctx.beginPath();
        ctx.roundRect(r.x + 1, r.y + 1, r.w - 2, 3.5, [6, 6, 0, 0]);
        ctx.fill();

        const hasMotif = !stacked && ['crop', 'vae', 'mllm', 'dit', 'decode'].includes(n.id);
        const textY = hasMotif ? r.y + 16 : r.cy - 6;
        ctx.font = `600 ${stacked ? 12 : 11}px ${C.sans}`;
        ctx.fillStyle = C.fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.title, r.cx, textY, r.w - 8);

        ctx.font = `500 11px ${C.mono}`;
        ctx.fillStyle = sel ? n.col : C.fg3;
        ctx.fillText(n.shape, r.cx, textY + 15, r.w - 8);

        if (hasMotif) drawMiniIcon(ctx, n, r, C);
      });

      // VRAM Memory Budget Bar in split mode
      if (mode === 'split') {
        const by = graphH + 14;
        const padL = 12, padR = 12, bw = w - padL - padR;
        const totGiB = 49.23;
        const comps = [
          { lbl: 'MLLM 17.0B', short: 'MLLM', gib: W.mllm.bytes / (1024 ** 3), col: '#8a5700' },
          { lbl: 'DiT 6.15B', short: 'DiT', gib: W.transformer.bytes / (1024 ** 3), col: '#6d52b3' },
          { lbl: 'Connector 1.54B', short: 'Conn', gib: W.connector.bytes / (1024 ** 3), col: '#d48a1c' },
          { lbl: 'VAE+MLP', short: 'VAE', gib: (W.vae.bytes + W.mlp.bytes) / (1024 ** 3), col: '#0155bf' },
        ];
        ctx.font = `600 11px ${C.sans}`;
        ctx.fillStyle = C.fg;
        ctx.textAlign = 'left';
        const barTitle = 'Stored SafeTensors (49.23 GiB across 16 shards) vs. Colab L4 Limit (22.03 GiB)';
        const oneLine = w >= 680 && ctx.measureText(barTitle).width <= bw;
        ctx.fillText(oneLine ? barTitle : 'Stored weights (49.23 GiB in 16 shards)', padL, by + 6);
        if (!oneLine) ctx.fillText('against the Colab L4 limit (22.03 GiB)', padL, by + 21);

        let curX = padL;
        const barY = by + (oneLine ? 16 : 32), barH = 18;
        const l4X = padL + (22.03 / totGiB) * bw;
        comps.forEach(c => {
          const sw = (c.gib / totGiB) * bw;
          ctx.fillStyle = c.col;
          ctx.fillRect(curX, barY, Math.max(2, sw - 1), barH);
          ctx.font = `600 11px ${C.mono}`;
          // The limit line crosses the first segment, so its label sits left of the line.
          const room = curX < l4X ? l4X - curX : sw;
          const lbl = fit(ctx, room - 6, `${c.lbl} (${c.gib.toFixed(1)}G)`, `${c.short} ${c.gib.toFixed(1)}G`, c.short, '');
          if (lbl) {
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(lbl, curX + room / 2, barY + barH / 2 + 0.5);
          }
          curX += sw;
        });

        const peakX = padL + (12.31 / totGiB) * bw;
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(l4X, barY - 3); ctx.lineTo(l4X, barY + barH + 24); ctx.stroke();
        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = C.red;
        ctx.textAlign = 'left';
        ctx.fillText('L4 PyTorch cap: 22.03 GiB', l4X + 5, barY + barH + 14);
        const peakY = barY + barH + (oneLine ? 8 : 28);

        ctx.fillStyle = rgba(C.teal, 0.25);
        ctx.fillRect(padL, peakY, peakX - padL, 14);
        ctx.fillStyle = C.teal;
        ctx.fillRect(padL, peakY, 4, 14);
        ctx.font = `600 11px ${C.mono}`;
        ctx.fillStyle = C.teal;
        ctx.fillText(fit(ctx, (oneLine ? l4X : w) - padL - 14, 'Peak L4 training alloc: 12.31 GiB (BF16 DiT + grad ckpt)', 'Peak L4 training alloc: 12.31 GiB'), padL + 8, peakY + 7);

        ctx.font = `400 11px ${C.mono}`;
        ctx.fillStyle = C.fg3;
        ctx.textAlign = 'right';
        if (oneLine) ctx.fillText('Total stored: 49.23 GiB', w - padR, barY + barH + 14);
      }

      box._rects = rects;
      const cur = NODES[selectedIdx];
      ui.out.innerHTML =
        `<span><strong>${esc(cur.title)}</strong> <span class="mono">(${esc(cur.shape)})</span> — ${esc(cur.desc)}</span>`;
    }

    function selectNode(i) {
      selectedIdx = clamp(i, 0, NODES.length - 1);
      syncSubpills();
      draw();
    }

    box.addEventListener('click', ev => {
      const cvs = $('canvas.pl-main-cvs', box);
      if (!cvs) return;
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (mode === 'block' && box._blockHits) {
        box._blockHits.forEach(h => {
          if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            selProj = h.idx; syncSubpills(); draw();
          }
        });
        return;
      }
      if (!box._rects) return;
      NODES.forEach((n, i) => {
        const b = box._rects[n.id];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) selectNode(i);
      });
    });

    all('button[data-mode]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.mode;
        all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        syncSubpills();
        draw();
      };
    });

    let visible = false;
    if (!reducedMotion && typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible && !rafId) {
          let last = performance.now();
          const tick = now => {
            if (!visible) { rafId = 0; return; }
            animT += Math.max(0, now - last) / 1000;
            last = now;
            if (mode !== 'block') draw();
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        }
      }, { threshold: 0.05 }).observe(fig);
    }

    syncSubpills();
    observeWidth(box, draw);
    draw();
    return {
      setMode: m => {
        mode = m;
        all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
        syncSubpills();
        draw();
      },
      selectId: id => {
        const i = NODES.findIndex(n => n.id === id);
        if (i >= 0) {
          if (mode === 'block') { mode = 'infer'; all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); }
          selectNode(i);
        }
      },
    };
  }

  // =========================================================================
  // FIGURE 8: 238-Matrix LoRA Spectral Observatory & 3D Terrain (#pl-spectrum)
  // =========================================================================
  function buildSpectrum(fig, D) {
    const SP = D.spectra;
    const EX = D.vd.spectra_extra;
    const nBlocks = SP.blocks.length; // 34
    const nProjs = SP.labels.length;  // 7

    // Precompute p10, p50, p90 across all 238 matrices for rank 1..32
    const allCum = [];
    for (let b = 0; b < nBlocks; b++) {
      for (let p = 0; p < nProjs; p++) allCum.push(SP.blocks[b].projections[p].cumulative);
    }
    const pctBand = (q) => Array.from({ length: 32 }, (_, k) => {
      const vals = allCum.map(c => c[k]).sort((a, b) => a - b);
      return vals[Math.min(vals.length - 1, Math.floor(vals.length * q))];
    });
    const bandP10 = pctBand(0.1), bandP50 = pctBand(0.5), bandP90 = pctBand(0.9);
    const maxFrob = Math.max(...EX.blocks.flat().map(x => x.frob));
    const maxEff = Math.max(...SP.blocks.flatMap(b => b.projections.map(p => p.effective_rank)));

    const ui = makeShell(fig, [
      ['blue', 'Low rank (k₉₀ = 1)'],
      ['teal', 'Mid rank (2–6)'],
      ['amber', 'High rank (up to 14)'],
    ], `
      <button type="button" data-view="2d" aria-pressed="true">238-Matrix Heatmap + SVD</button>
      <button type="button" data-view="3d" aria-pressed="false">3D Spectral Terrain</button>
      <button type="button" data-view="depth" aria-pressed="false">Attention vs FFN Depth</button>
    `);

    ui.subpills.hidden = false;
    ui.subpills.innerHTML = `<span class="pl-sublbl">Color / height metric</span>` +
      [
        ['k90', 'k₉₀ Directions (1–14)'],
        ['eff', 'Effective Rank'],
        ['top1', 'Top-1 Energy Share (%)'],
        ['frob', 'Update Norm ||BA||_F'],
      ].map(([k, l], i) => `<button type="button" data-m="${k}" aria-pressed="${i === 0}">${l}</button>`).join('');

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    ui.stage.appendChild(box);

    let view = '2d'; // '2d' | '3d' | 'depth'
    let metric = 'k90';
    let selB = 33, selP = 6; // Joint Block 30 · FF Up (the rank-14 extreme!)
    let truncR = 1;
    let yaw = -0.52, pitch = 0.48;

    function getMetricVal(b, p) {
      const pr = SP.blocks[b].projections[p];
      const ex = EX.blocks[b][p];
      if (metric === 'k90') return { v: pr.k90, u: (pr.k90 - 1) / 13, fmt: `${pr.k90} dir` };
      if (metric === 'eff') return { v: pr.effective_rank, u: (pr.effective_rank - 1) / (maxEff - 1), fmt: `r_eff ${pr.effective_rank.toFixed(2)}` };
      if (metric === 'top1') return { v: ex.top1_pct, u: 1 - clamp((ex.top1_pct - 30) / 70, 0, 1), fmt: `${ex.top1_pct.toFixed(1)}% σ₁²` };
      return { v: ex.frob, u: clamp(ex.frob / maxFrob, 0, 1), fmt: `‖BA‖_F ${ex.frob.toFixed(2)}` };
    }

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 760));
      const stacked = w < 640;
      const h = view === '3d' ? 372 : (view === '2d' ? (stacked ? 470 : 300) : 292);
      const { ctx } = setupCanvas(box, h, {
        '2d': 'Heatmap of 238 trained matrices beside a cumulative energy curve. In 137 of them, one direction holds at least 90% of the energy.',
        '3d': 'The same 238 matrices as a 3D terrain. The last joint block\'s feed-forward up projection stands highest, at 14 directions.',
        depth: 'Line chart of the chosen metric across 34 blocks, one line for each of the seven projections.',
      }[view]);
      ctx.clearRect(0, 0, w, h);

      box.classList.toggle('orbit', view === '3d');

      if (view === '3d') {
        // Draggable 3D Spectral Skyscraper Sculpture (all 34 x 7 prisms!)
        const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.72);
        bgGrad.addColorStop(0, '#161e2e');
        bgGrad.addColorStop(1, '#090c12');
        ctx.fillStyle = bgGrad;
        ctx.beginPath();
        ctx.roundRect(0, 0, w, h, 10);
        ctx.fill();

        const cy0 = Math.cos(yaw), sy0 = Math.sin(yaw);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(w * 0.34, h * 0.56);
        const ox = w * 0.49, oy = h * 0.68;
        const proj = (x, y, z) => {
          const rx = x * cy0 - z * sy0;
          const rz = x * sy0 + z * cy0;
          const ry = y * cp - rz * sp;
          const rz2 = y * sp + rz * cp;
          const p = 3.5 / (3.5 + rz2);
          return { x: ox + rx * scale * p, y: oy - ry * scale * p, d: rz2 };
        };

        // Ground grid plate
        const gx0 = -1.18, gx1 = 1.18, gz0 = -0.58, gz1 = 0.58;
        const gPts = [proj(gx0, 0, gz0), proj(gx1, 0, gz0), proj(gx1, 0, gz1), proj(gx0, 0, gz1)];
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        gPts.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y));
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Build depth-sorted prisms (sort strictly by base camera depth back-to-front)
        const prisms = [];
        const dx = 2.26 / nBlocks;
        const dz = 1.06 / nProjs;
        for (let b = 0; b < nBlocks; b++) {
          for (let p = 0; p < nProjs; p++) {
            const mv = getMetricVal(b, p);
            const x = -1.13 + (b + 0.5) * dx;
            const z = -0.53 + (p + 0.5) * dz;
            const ht = 0.04 + mv.u * 0.72;
            const baseC = proj(x, 0, z);
            prisms.push({ b, p, x, z, ht, u: mv.u, d: baseC.d });
          }
        }
        prisms.sort((a, b) => b.d - a.d);

        const hw = dx * 0.42, hd = dz * 0.40;
        const screenHits = [];
        prisms.forEach(pr => {
          const isSel = pr.b === selB && pr.p === selP;
          const baseCol = isSel ? '#fbbf24' : viridis(pr.u);
          const m = baseCol.startsWith('#') ? hexToRgb01(baseCol).map(v => v * 255) : baseCol.match(/\d+/g).map(Number);
          const shade = f => `rgb(${clamp(Math.round(m[0] * f), 0, 255)},${clamp(Math.round(m[1] * f), 0, 255)},${clamp(Math.round(m[2] * f), 0, 255)})`;

          const b00 = proj(pr.x - hw, 0, pr.z - hd), b10 = proj(pr.x + hw, 0, pr.z - hd);
          const b11 = proj(pr.x + hw, 0, pr.z + hd), b01 = proj(pr.x - hw, 0, pr.z + hd);
          const t00 = proj(pr.x - hw, pr.ht, pr.z - hd), t10 = proj(pr.x + hw, pr.ht, pr.z - hd);
          const t11 = proj(pr.x + hw, pr.ht, pr.z + hd), t01 = proj(pr.x - hw, pr.ht, pr.z + hd);

          const face = (pts, col, stroke) => {
            ctx.beginPath();
            pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y));
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = isSel ? 1.5 : 0.4; ctx.stroke(); }
          };
          // Side faces (front-most two depending on yaw)
          face([b01, b11, t11, t01], shade(0.72), 'rgba(0,0,0,0.22)');
          face([b10, b11, t11, t10], shade(0.56), 'rgba(0,0,0,0.22)');
          face([b00, b01, t01, t00], shade(0.64), 'rgba(0,0,0,0.22)');
          face([b00, b10, t10, t00], shade(0.50), 'rgba(0,0,0,0.22)');
          // Top cap
          face([t00, t10, t11, t01], shade(1.08), isSel ? '#fff' : 'rgba(255,255,255,0.18)');
          screenHits.push({ b: pr.b, p: pr.p, x: (t00.x + t11.x) * 0.5, y: (t00.y + t11.y) * 0.5 });
        });

        // Axis labels in 3D space
        ctx.font = `500 11px ${C.mono}`;
        ctx.fillStyle = 'rgba(220,230,245,0.72)';
        ctx.textAlign = 'center';
        const lStart = proj(-1.13, 0, 0.72), lMid = proj(0, 0, 0.72), lEnd = proj(1.13, 0, 0.72);
        ctx.fillText('Refiners (Img/Ctx)', lStart.x, lStart.y);
        ctx.fillText('Joint 15', lMid.x, lMid.y);
        ctx.fillText('Joint 30', Math.min(lEnd.x, w - 32), lEnd.y);
        const lFF = proj(1.30, 0, 0.45), lQ = proj(1.30, 0, -0.45);
        ctx.fillText('FF Up', Math.min(lFF.x, w - 22), lFF.y);
        ctx.fillText('Query', Math.min(lQ.x, w - 22), lQ.y);

        // Callout for Joint 30 FF Up spire
        const peak = proj(-1.13 + 33.5 * dx, 0.04 + getMetricVal(33, 6).u * 0.72 + 0.06, -0.53 + 6.5 * dz);
        ctx.font = `600 11px ${C.sans}`;
        ctx.fillStyle = '#fde68a';
        ctx.textAlign = 'right';
        ctx.fillText('Joint 30 · FF Up (k₉₀ = 14)', clamp(peak.x - 10, 140, w - 14), Math.max(22, peak.y - 6));

        ctx.font = `400 11px ${C.mono}`;
        ctx.fillStyle = 'rgba(220,230,245,0.62)';
        ctx.textAlign = 'left';
        ctx.fillText('Drag to turn · tap a prism to inspect it', 12, 18);

        box._3dHits = screenHits;
      } else if (view === 'depth') {
        // Attention vs FFN Depth Profile across blocks 0..33
        const padL = 46, padR = 18, padT = stacked ? 40 : 24, padB = 38;
        const plotW = w - padL - padR, plotH = h - padT - padB;
        const xOf = b => padL + (b / (nBlocks - 1)) * plotW;
        const vals = Array.from({ length: nProjs }, (_, p) =>
          Array.from({ length: nBlocks }, (_, b) => getMetricVal(b, p).v)
        );
        const maxV = Math.max(...vals.flat()) * 1.08;
        const yOf = v => padT + plotH - (v / maxV) * plotH;

        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        for (let g = 0; g <= 4; g++) {
          const val = (maxV * g) / 4;
          const y = Math.round(yOf(val)) + 0.5;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(val >= 10 ? Math.round(val) : val.toFixed(1), padL - 6, y + 3);
        }

        // Refiner separator
        const refX = (xOf(3) + xOf(4)) * 0.5;
        ctx.fillStyle = rgba(C.blue, 0.05);
        ctx.fillRect(padL, padT, refX - padL, plotH);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        if (!stacked) ctx.fillText('Refiners', (padL + refX) / 2, padT + 12);

        const pCols = ['#0155bf', '#3b82f6', '#0ea5e9', '#14b8a6', '#d48a1c', '#d9583b', '#ad2111'];
        for (let p = 0; p < nProjs; p++) {
          ctx.beginPath();
          for (let b = 0; b < nBlocks; b++) {
            const x = xOf(b), y = yOf(vals[p][b]);
            if (b === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = p === selP ? pCols[p] : rgba(pCols[p], 0.45);
          ctx.lineWidth = p === selP ? 2.6 : 1.4;
          ctx.stroke();
        }
        // Highlight selected point
        const sx = xOf(selB), sy = yOf(vals[selP][selB]);
        ctx.fillStyle = pCols[selP];
        ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.bg; ctx.lineWidth = 1.6; ctx.stroke();

        // X ticks
        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [...(stacked ? [[1.5, 'Refiners']] : [[0, 'Img1'], [2, 'Ctx1'], [4, 'J1']]), [13, 'J10'], [23, 'J20'], [33, 'J30']].forEach(([b, lbl]) => {
          ctx.fillText(lbl, xOf(b), padT + plotH + 15);
        });
        // Legend strip top right
        let lx = stacked ? 8 : padL + 72, ly = 8;
        SP.labels.forEach((lbl, p) => {
          ctx.font = `${p === selP ? 600 : 400} 11px ${C.sans}`;
          if (lx + 12 + ctx.measureText(lbl).width > w) { lx = 8; ly += 15; }
          ctx.fillStyle = pCols[p];
          ctx.fillRect(lx, ly, 9, 3);
          ctx.fillStyle = p === selP ? C.fg : C.fg3;
          ctx.textAlign = 'left';
          ctx.fillText(lbl, lx + 12, ly + 5);
          lx += ctx.measureText(lbl).width + 24;
        });
        box._depthBox = { padL, padT, plotW, plotH };
      } else {
        // 2D Interactive 34×7 Heatmap (left) + Cumulative Energy & Scree Curve (right)
        const hm = stacked
          ? { x: 64, y: 26, w: w - 76, h: 176 }
          : { x: 64, y: 26, w: Math.round((w - 64 - 22 - 42) * 0.56), h: 222 };
        const cv = stacked
          ? { x: 44, y: 248, w: w - 60, h: 186 }
          : { x: hm.x + hm.w + 46, y: 26, w: w - (hm.x + hm.w + 46) - 14, h: 222 };

        const cw = hm.w / nBlocks, ch = hm.h / nProjs;
        for (let b = 0; b < nBlocks; b++) {
          for (let p = 0; p < nProjs; p++) {
            const mv = getMetricVal(b, p);
            ctx.fillStyle = viridis(mv.u);
            ctx.fillRect(hm.x + b * cw, hm.y + p * ch, cw - 0.6, ch - 0.8);
          }
        }
        // Refiner vertical dividers
        ctx.strokeStyle = C.bg; ctx.lineWidth = 1.6;
        [2, 4].forEach(idx => {
          const x = hm.x + idx * cw;
          ctx.beginPath(); ctx.moveTo(x, hm.y); ctx.lineTo(x, hm.y + hm.h); ctx.stroke();
        });
        // Selected cell highlight
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
        ctx.strokeRect(hm.x + selB * cw - 0.5, hm.y + selP * ch - 0.5, cw + 0.5, ch + 0.5);
        ctx.strokeStyle = '#0b0f17'; ctx.lineWidth = 1;
        ctx.strokeRect(hm.x + selB * cw - 2, hm.y + selP * ch - 2, cw + 3.5, ch + 3.5);

        // Heatmap labels
        ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        SP.labels.forEach((lbl, p) => ctx.fillText(lbl, hm.x - 7, hm.y + (p + 0.5) * ch));
        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [...(stacked ? [[2, 'Refiners']] : [[0.5, 'Img'], [2.5, 'Ctx'], [4.5, 'J1']]), [13.5, 'J10'], [23.5, 'J20'], [33.5, 'J30']].forEach(([b, l]) => {
          ctx.fillText(l, hm.x + b * cw, hm.y + hm.h + 13);
        });
        ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText('238 LoRA Matrices (34 blocks × 7 projections)', hm.x, hm.y - 12, hm.w);

        // Right panel: Cumulative Energy Curve (r=1..32) + draggable Rank Scrubber!
        const xOf = r => cv.x + ((r - 1) / 31) * cv.w;
        const yOf = pct => cv.y + cv.h - (pct / 100) * cv.h;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 25, 50, 75, 90, 100].forEach(pct => {
          const y = Math.round(yOf(pct)) + 0.5;
          ctx.save();
          if (pct === 90) { ctx.setLineDash([3, 3]); ctx.strokeStyle = C.amber; }
          ctx.beginPath(); ctx.moveTo(cv.x, y); ctx.lineTo(cv.x + cv.w, y); ctx.stroke();
          ctx.restore();
          ctx.font = `400 11px ${C.mono}`;
          ctx.fillStyle = pct === 90 ? C.amber : C.fg3;
          ctx.textAlign = 'right';
          ctx.fillText(`${pct}%`, cv.x - 5, y + 3);
        });

        // 10th–90th percentile band
        ctx.beginPath();
        for (let r = 1; r <= 32; r++) {
          const x = xOf(r), y = yOf(bandP90[r - 1] * 100);
          if (r === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        for (let r = 32; r >= 1; r--) ctx.lineTo(xOf(r), yOf(bandP10[r - 1] * 100));
        ctx.closePath();
        ctx.fillStyle = rgba(C.teal, 0.14);
        ctx.fill();

        // Median curve
        ctx.beginPath();
        for (let r = 1; r <= 32; r++) {
          const x = xOf(r), y = yOf(bandP50[r - 1] * 100);
          if (r === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = rgba(C.teal, 0.85);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Selected matrix curve
        const selCum = SP.blocks[selB].projections[selP].cumulative;
        ctx.beginPath();
        for (let r = 1; r <= 32; r++) {
          const x = xOf(r), y = yOf(selCum[r - 1] * 100);
          if (r === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = C.blue;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Miniature scree bars (top 12 singular values) tucked cleanly bottom-right
        const svs = EX.blocks[selB][selP].sv;
        const maxSv = Math.max(...svs, 1e-6);
        const sbX = cv.x + cv.w * 0.45, sbY = cv.y + cv.h - 10, sbW = cv.w * 0.51, sbH = 44;
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, sbW, 'Top 12 singular values (σ₁..σ₁₂)', 'Top 12 singular values', 'Top 12 σ'), sbX, sbY - sbH - 4);
        svs.forEach((sv, k) => {
          const bw = sbW / 12 - 2;
          const bh = Math.max(2, (sv / maxSv) * sbH);
          ctx.fillStyle = k < truncR ? C.blue : rgba(C.fg3, 0.35);
          ctx.fillRect(sbX + k * (sbW / 12), sbY - bh, bw, bh);
        });

        // Draggable rank truncation vertical cursor
        const tx = xOf(truncR), ty = yOf(selCum[truncR - 1] * 100);
        ctx.strokeStyle = rgba(C.fg, 0.45); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tx, cv.y); ctx.lineTo(tx, cv.y + cv.h); ctx.stroke();
        ctx.fillStyle = C.blue;
        ctx.beginPath(); ctx.arc(tx, ty, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.bg; ctx.lineWidth = 1.5; ctx.stroke();

        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [1, 8, 16, 24, 32].forEach(r => ctx.fillText(`r=${r}`, xOf(r), cv.y + cv.h + 14));
        ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(`Cumulative energy · ${SP.blocks[selB].name} · ${SP.labels[selP]}`, cv.x, cv.y - 12, cv.w);

        box._2dBoxes = { hm, cv };
      }

      const pr = SP.blocks[selB].projections[selP];
      const ex = EX.blocks[selB][selP];
      const pctAtR = (pr.cumulative[truncR - 1] * 100).toFixed(1);
      ui.out.innerHTML =
        `<span><strong>${esc(SP.blocks[selB].name)} · ${esc(SP.labels[selP])}</strong> · <span class="blue">k₉₀ = ${pr.k90}</span> · r_eff = <strong>${pr.effective_rank.toFixed(2)}</strong> · ‖BA‖_F = <strong>${ex.frob.toFixed(2)}</strong></span>` +
        `<span>Leading <strong>${truncR}/32</strong> dir retain <strong>${pctAtR}%</strong> energy (σ₁² = ${ex.top1_pct.toFixed(1)}% · global median 91.8%)</span>`;
    }

    let dragging3d = false, lastX = 0, lastY = 0, moved3d = false;
    box.addEventListener('pointerdown', ev => {
      if (view !== '3d') inspect(ev);
      if (view === '3d') {
        dragging3d = true; moved3d = false;
        lastX = ev.clientX; lastY = ev.clientY;
        box.setPointerCapture(ev.pointerId);
      }
    });
    const inspect = ev => {
      const cvs = $('canvas.pl-main-cvs', box);
      if (!cvs) return;
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (view === '3d') {
        if (!dragging3d) return;
        const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
        if (Math.hypot(dx, dy) > 2) moved3d = true;
        yaw += dx * 0.008;
        pitch = clamp(pitch + dy * 0.007, 0.16, 1.25);
        lastX = ev.clientX; lastY = ev.clientY;
        draw();
        return;
      }
      if (view === '2d' && box._2dBoxes) {
        const { hm, cv } = box._2dBoxes;
        if (x >= hm.x && x <= hm.x + hm.w && y >= hm.y && y <= hm.y + hm.h) {
          selB = clamp(Math.floor(((x - hm.x) / hm.w) * nBlocks), 0, nBlocks - 1);
          selP = clamp(Math.floor(((y - hm.y) / hm.h) * nProjs), 0, nProjs - 1);
          draw();
        } else if (x >= cv.x && x <= cv.x + cv.w && y >= cv.y && y <= cv.y + cv.h) {
          truncR = clamp(Math.round(1 + ((x - cv.x) / cv.w) * 31), 1, 32);
          draw();
        }
      } else if (view === 'depth' && box._depthBox) {
        const d = box._depthBox;
        if (x >= d.padL && x <= d.padL + d.plotW) {
          selB = clamp(Math.round(((x - d.padL) / d.plotW) * (nBlocks - 1)), 0, nBlocks - 1);
          draw();
        }
      }
    };
    box.addEventListener('pointermove', inspect);
    box.addEventListener('pointercancel', () => { dragging3d = false; });
    box.addEventListener('pointerup', ev => {
      if (view === '3d' && dragging3d && !moved3d && box._3dHits) {
        const cvs = $('canvas.pl-main-cvs', box);
        const r = cvs.getBoundingClientRect();
        const x = ev.clientX - r.left, y = ev.clientY - r.top;
        let best = null, bd = 24 ** 2;
        box._3dHits.forEach(pt => {
          const d = (pt.x - x) ** 2 + (pt.y - y) ** 2;
          if (d < bd) { bd = d; best = pt; }
        });
        if (best) { selB = best.b; selP = best.p; draw(); }
      }
      dragging3d = false;
    });

    all('button[data-view]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        view = btn.dataset.view;
        all('button[data-view]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });
    all('button[data-m]', ui.subpills).forEach(btn => {
      btn.onclick = () => {
        metric = btn.dataset.m;
        all('button[data-m]', ui.subpills).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });

    observeWidth(box, draw);
    draw();
    return {
      focus: (b, p, v) => {
        if (v) { view = v; all('button[data-view]', ui.actions).forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.view === view))); }
        if (b != null) selB = clamp(b, 0, nBlocks - 1);
        if (p != null) selP = clamp(p, 0, nProjs - 1);
        draw();
      },
    };
  }

  // =========================================================================
  // FIGURE 9: 125,010-Step Loss, BF16 Collapse & 289 Replay Lab (#pl-loss)
  // =========================================================================
  function buildLossLab(fig, D) {
    const M = D.measurements;
    const T = D.vd.training;
    const ui = makeShell(fig, [
      ['blue', 'Median weighted loss'],
      ['amber', 'Middle 80% (p10–p90)'],
      ['dash', 'Restart checkpoint (59,411)'],
    ], `
      <button type="button" data-mode="heat" aria-pressed="true">Loss × Timestep Heatmap</button>
      <button type="button" data-mode="bf16" aria-pressed="false">BF16 Collapse (267 / 1,488 zeros)</button>
      <button type="button" data-mode="replay" aria-pressed="false">289 Replayed Steps</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    ui.stage.appendChild(box);

    let mode = 'heat'; // 'heat' | 'bf16' | 'replay'
    let hoverWin = 59; // right near checkpoint 59,411
    let hoverBand = 10; // t = 500..550
    let hoverBf = T.bf16_points.length - 1; // t = 1000.0
    let hoverRep = 0;

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 760));
      const h = mode === 'heat' ? 378 : 308;
      const { ctx } = setupCanvas(box, h, {
        heat: 'Median loss stays near 0.67 across five epochs. A heatmap below shows that loss depends on the timestep, highest from 400 to 600.',
        bf16: 'Update counts for the 267 timesteps that survive BF16 rounding. Timestep 1,000 took 1,488 updates, all with zero loss.',
        replay: 'Loss difference for each of 289 replayed updates. The median is 0.000255 and five are exactly zero.',
      }[mode]);
      ctx.clearRect(0, 0, w, h);

      if (mode === 'bf16') {
        const pts = T.bf16_points; // [t, count, mean_loss, ulp, grid_mult]
        const padL = 52, padR = 18, padT = 26, padB = 38;
        const plotW = w - padL - padR, plotH = h - padT - padB;
        const maxCnt = 3200;
        const xOf = t => padL + (t / 1005) * plotW;
        const yOf = cnt => padT + plotH - (cnt / maxCnt) * plotH;

        // ULP regime background bands
        const regimes = [
          [0, 64, '0.25', rgba(C.slate, 0.04)],
          [64, 128, '0.5', rgba(C.blue, 0.04)],
          [128, 256, '1.0', rgba(C.teal, 0.05)],
          [256, 512, '2.0', rgba(C.amber, 0.05)],
          [512, 1005, '4.0', rgba(C.red, 0.05)],
        ];
        regimes.forEach(([a, b, ulp, fill]) => {
          const x0 = xOf(a), x1 = xOf(b);
          ctx.fillStyle = fill;
          ctx.fillRect(x0, padT, x1 - x0, plotH);
          if (x1 - x0 > 60) {
            ctx.font = `500 11px ${C.mono}`;
            ctx.fillStyle = C.fg3;
            ctx.textAlign = 'center';
            ctx.fillText(`ULP ${ulp}`, (x0 + x1) / 2, padT + 12);
          }
        });

        // Gridlines
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 1000, 2000, 3000].forEach(v => {
          const y = Math.round(yOf(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(fmtInt(v), padL - 6, y + 3);
        });

        // Spikes for all 267 surviving BF16 timesteps
        const ulpCol = u => u >= 4 ? C.blue : u >= 2 ? C.teal : u >= 1 ? C.amber : C.slate;
        pts.forEach(([t, cnt, meanL, ulp], i) => {
          const x = xOf(t), y = yOf(cnt);
          const isZero = t === 1000;
          const isHov = i === hoverBf;
          ctx.strokeStyle = isZero ? C.red : isHov ? C.fg : ulpCol(ulp);
          ctx.lineWidth = isZero ? 3.2 : isHov ? 2.6 : 1.7;
          ctx.beginPath(); ctx.moveTo(x, yOf(0)); ctx.lineTo(x, y); ctx.stroke();
          if (isZero || isHov) {
            ctx.fillStyle = isZero ? C.red : C.fg;
            ctx.beginPath(); ctx.arc(x, y, isZero ? 4.5 : 3.5, 0, Math.PI * 2); ctx.fill();
          }
        });

        // Annotation on t=1000 zero-loss endpoint in clear whitespace with leader line
        const zx = xOf(1000), zy = yOf(1488);
        const lx = xOf(815), ly = yOf(2460);
        ctx.strokeStyle = rgba(C.red, 0.6); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(lx + 4, ly + 4); ctx.lineTo(zx - 5, zy - 4); ctx.stroke();
        ctx.font = `600 11px ${C.sans}`;
        ctx.fillStyle = C.red;
        ctx.textAlign = 'right';
        ctx.fillText(fit(ctx, lx - padL - 4, 't = 1000: 12 indices → 1,488 zero-loss steps', 't = 1000: 1,488 zero-loss steps'), lx, ly);

        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [0, 200, 400, 600, 800, 1000].forEach(t => ctx.fillText(String(t), xOf(t), padT + plotH + 15));
        ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, plotW, 'All 267 Surviving BF16 Timesteps across 125,010 Updates (Shifted Grid Rounds 1,000 → 267)', '267 Surviving BF16 Timesteps, 125,010 Updates', 'Updates per Surviving BF16 Timestep'), padL, padT - 10);

        const cur = pts[hoverBf];
        const expected = Math.round(cur[4] * 125.01);
        ui.out.innerHTML =
          `<span><strong>BF16 t = ${cur[0]}</strong> (ULP ${cur[3]}) · Observed <strong>${fmtInt(cur[1])}</strong> draws (expected ~${fmtInt(expected)} from ${cur[4]} grid indices)</span>` +
          `<span>Mean weighted loss: <strong class="${cur[0] === 1000 ? 'red' : 'blue'}">${cur[2].toFixed(4)}</strong>${cur[0] === 1000 ? ' (exact zero weight at endpoint!)' : ''} · 60.8% land at t ≥ 800</span>`;
        box._bf = { padL, plotW };
        return;
      }

      if (mode === 'replay') {
        const rep = T.replay; // [step, t, loss1, loss2]
        const padL = 56, padR = 18, padT = 26, padB = 38;
        const plotW = w - padL - padR, plotH = h - padT - padB;
        const maxDiff = 0.0048;
        const xOf = i => padL + (i / (rep.length - 1)) * plotW;
        const yOf = d => padT + plotH - (d / maxDiff) * plotH;

        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 0.001, 0.002, 0.003, 0.004].forEach(v => {
          const y = Math.round(yOf(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(v.toFixed(3), padL - 6, y + 3);
        });

        // Median dashed line
        const medY = yOf(0.000255);
        ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = C.amber; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, medY); ctx.lineTo(padL + plotW, medY); ctx.stroke();
        ctx.restore();

        // Bars + dots for all 289 replayed updates
        rep.forEach(([step, t, l1, l2, isExact], i) => {
          const diff = Math.abs(l2 - l1);
          const x = xOf(i), y = yOf(diff);
          const exact = isExact === 1;
          ctx.strokeStyle = i === hoverRep ? C.fg : exact ? C.teal : rgba(C.blue, 0.48);
          ctx.lineWidth = i === hoverRep ? 2.2 : 1.1;
          ctx.beginPath(); ctx.moveTo(x, yOf(0)); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = exact ? C.teal : i === hoverRep ? C.red : C.blue;
          ctx.beginPath(); ctx.arc(x, y, exact ? 4.4 : i === hoverRep ? 4.5 : 2.1, 0, Math.PI * 2); ctx.fill();
        });

        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.amber; ctx.textAlign = 'right';
        ctx.lineWidth = 5; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
        ctx.strokeText('median |Δ| = 0.000255', padL + plotW, padT + 12);
        ctx.fillText('median |Δ| = 0.000255', padL + plotW, padT + 12);

        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [0, 72, 144, 216, 288].forEach(i => {
          const lbl = fmtInt(rep[i][0]);
          ctx.fillText(lbl, Math.min(xOf(i), w - 2 - ctx.measureText(lbl).width / 2), padT + plotH + 15);
        });
        ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, plotW, 'All 289 Replayed Updates (Steps 59,412 – 59,700): Identical Inputs & LR, Tiny Numeric Drift', 'All 289 Replayed Updates (Steps 59,412 – 59,700)', 'Loss Drift over 289 Replayed Updates'), padL, padT - 10);

        const r0 = rep[hoverRep];
        const diff = Math.abs(r0[3] - r0[2]);
        ui.out.innerHTML =
          `<span><strong>Step ${fmtInt(r0[0])}</strong> (t = ${r0[1]}) · Session 1: <strong>${r0[2].toFixed(5)}</strong> · Resumed: <strong>${r0[3].toFixed(5)}</strong> · <span class="${diff === 0 ? 'teal' : 'blue'}">|Δ| = ${diff.toFixed(6)}</span></span>` +
          `<span><strong>5 / 289</strong> exact matches · median <strong>0.000255</strong> · max <strong>0.00446</strong></span>`;
        box._rep = { padL, plotW };
        return;
      }

      // Default Mode: Top Median+IQR Curve + Bottom 20×125 Timestep Heatmap + Right Marginal Profile
      const padL = 48, rightProfileW = w < 560 ? 0 : 94, padR = 14 + rightProfileW;
      const plotW = w - padL - padR;
      const topY = 22, topH = 106;
      const botY = 152, botH = 190;
      const nWin = M.windows.length; // 125
      const xOfWin = j => padL + ((j + 0.5) / nWin) * plotW;
      const xOfStep = st => padL + (st / 125010) * plotW;

      // Top panel: Loss trajectory
      const yTop = v => topY + topH - (clamp(v, 0, 2.3) / 2.3) * topH;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      [0, 1, 2].forEach(v => {
        const y = Math.round(yTop(v)) + 0.5;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
        ctx.fillText(v.toFixed(1), padL - 6, y + 3);
      });
      // Epoch vertical dividers
      for (let e = 1; e < 5; e++) {
        const ex = Math.round(xOfStep(e * 25002)) + 0.5;
        ctx.strokeStyle = C.line;
        ctx.beginPath(); ctx.moveTo(ex, topY); ctx.lineTo(ex, topY + topH); ctx.stroke();
      }
      // p10-p90 ribbon
      ctx.beginPath();
      M.windows.forEach((win, j) => {
        const x = xOfWin(j), y = yTop(win.loss[2]);
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      for (let j = nWin - 1; j >= 0; j--) ctx.lineTo(xOfWin(j), yTop(M.windows[j].loss[0]));
      ctx.closePath();
      ctx.fillStyle = rgba(C.amber, 0.16);
      ctx.fill();

      // Median curve
      ctx.beginPath();
      M.windows.forEach((win, j) => {
        const x = xOfWin(j), y = yTop(win.loss[1]);
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = C.blue; ctx.lineWidth = 1.9; ctx.stroke();

      // Epoch mean labels
      ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
      M.epoch.forEach((ep, e) => {
        const cx = xOfStep((e + 0.5) * 25002);
        ctx.fillText(fit(ctx, plotW / 5 - 6, `E${e + 1}: ${ep.mean_loss.toFixed(3)}`, ep.mean_loss.toFixed(3)), cx, topY - 7);
      });

      // Bottom panel: 20×125 Timestep Heatmap (row 0 = t 0..50 at bottom, row 19 = t 950..1000 at top)
      const cellW = plotW / nWin;
      const cellH = botH / 20;
      ctx.fillStyle = '#0f131d';
      ctx.fillRect(padL, botY, plotW, botH);
      for (let k = 0; k < 20; k++) {
        const ry = botY + (19 - k) * cellH;
        for (let j = 0; j < nWin; j++) {
          const val = T.heat[k][j];
          if (val == null) continue;
          ctx.fillStyle = magma(clamp(val / 2.25, 0, 1));
          ctx.fillRect(padL + j * cellW, ry, cellW + 0.3, cellH + 0.3);
        }
      }

      // Y ticks on heatmap
      ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
      [0, 200, 400, 600, 800, 1000].forEach(t => {
        const y = botY + (1 - t / 1000) * botH;
        ctx.fillText(String(t), padL - 6, y + 3);
      });
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText(fit(ctx, plotW, 'Mean weighted loss by step & logged timestep (t = 0 → 1,000)', 'Mean weighted loss by step & timestep', 'Mean loss by step & timestep'), padL, botY - 8);

      // Restart line across both panels
      const rx = xOfStep(M.resume);
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(rx, topY); ctx.lineTo(rx, topY + topH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, botY); ctx.lineTo(rx, botY + botH); ctx.stroke();
      ctx.restore();

      // Hover crosshair
      const hx = xOfWin(hoverWin);
      const hy = botY + (19 - hoverBand + 0.5) * cellH;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, botY); ctx.lineTo(hx, botY + botH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, hy); ctx.lineTo(padL + plotW, hy); ctx.stroke();
      ctx.strokeStyle = C.fg; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, topY); ctx.lineTo(hx, topY + topH); ctx.stroke();

      // Right Marginal Profile: mean loss per timestep band
      if (rightProfileW > 0) {
        const px = padL + plotW + 12, pw = rightProfileW - 14;
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left';
        ctx.fillText('Mean by t', px, botY - 8);
        T.t_bands.forEach((tb, k) => {
          const ry = botY + (19 - k) * cellH;
          if (tb.mean == null) return;
          const bw = (tb.mean / 2.2) * pw;
          ctx.fillStyle = k === hoverBand ? C.blue : magma(clamp(tb.mean / 2.25, 0, 1));
          ctx.fillRect(px, ry + 1, Math.max(2, bw), cellH - 2);
        });
      }

      // X axis step labels
      ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
      [0, 25000, 50000, 75000, 100000, 125000].forEach(st => {
        ctx.fillText(st === 0 ? '0' : `${st / 1000}k`, Math.min(xOfStep(st), w - 14), botY + botH + 15);
      });

      const win = M.windows[hoverWin];
      const tb = T.t_bands[hoverBand];
      const cellVal = T.heat[hoverBand][hoverWin];
      ui.out.innerHTML =
        `<span><strong>Steps ${fmtInt(win.first)}–${fmtInt(win.last)}</strong> · median loss <strong>${win.loss[1]}</strong> (p10–p90: ${win.loss[0]}–${win.loss[2]}) · <strong>${win.seconds[1]} s/step</strong></span>` +
        `<span>Timestep <strong>${tb.lo}–${tb.hi}</strong>: window mean <strong>${cellVal != null ? cellVal.toFixed(3) : '—'}</strong> · global mean <span class="amber">${tb.mean != null ? tb.mean.toFixed(3) : '—'}</span> (${tb.share}% of draws)</span>`;
      box._heat = { padL, plotW, topY, topH, botY, botH };
    }

    const inspect = ev => {
      const cvs = $('canvas.pl-main-cvs', box);
      if (!cvs) return;
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (mode === 'heat' && box._heat) {
        const b = box._heat;
        if (x >= b.padL && x <= b.padL + b.plotW) {
          hoverWin = clamp(Math.floor(((x - b.padL) / b.plotW) * M.windows.length), 0, M.windows.length - 1);
          if (y >= b.botY && y <= b.botY + b.botH) {
            hoverBand = clamp(19 - Math.floor(((y - b.botY) / b.botH) * 20), 0, 19);
          }
          draw();
        }
      } else if (mode === 'bf16' && box._bf) {
        const b = box._bf;
        if (x >= b.padL && x <= b.padL + b.plotW) {
          const targetT = ((x - b.padL) / b.plotW) * 1005;
          let best = 0, bd = 1e9;
          T.bf16_points.forEach((pt, i) => {
            const d = Math.abs(pt[0] - targetT);
            if (d < bd) { bd = d; best = i; }
          });
          hoverBf = best;
          draw();
        }
      } else if (mode === 'replay' && box._rep) {
        const b = box._rep;
        if (x >= b.padL && x <= b.padL + b.plotW) {
          hoverRep = clamp(Math.round(((x - b.padL) / b.plotW) * (T.replay.length - 1)), 0, T.replay.length - 1);
          draw();
        }
      }
    };
    box.addEventListener('pointermove', inspect);
    box.addEventListener('pointerdown', inspect);

    all('button[data-mode]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.mode;
        all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });

    observeWidth(box, draw);
    draw();
    return {
      setMode: m => { mode = m; all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); draw(); },
    };
  }

  // =========================================================================
  // FIGURE 10A & 10B: 12-Step Denoising Darkroom (#pl-trace) + Synced Flow Chart (#pl-flow-chart)
  // =========================================================================
  function buildTracePair(traceFig, chartFig, D, dataPath) {
    const { atlas, trace } = D;
    const indices = trace.indices; // [0, 32, 64, 96, 128, 160, 192, 224]
    const sceneShort = [
      'Red bicycle', 'Mountain lake', 'Noodles', 'Black cat',
      'Reading chair', 'Winding train', 'Brass key', 'Cyclist',
    ];

    const state = { sceneIdx: 5, step: 12, view: 'side', split: 0.5, playing: false };
    let timer = null;
    const stripCache = new Map();
    let near = false;

    // --- 10A: Denoising Darkroom ---
    const uiT = makeShell(traceFig, [
      ['blue', 'Base Ming-Image-0.2'],
      ['amber', 'Photo-library LoRA (same seed 20261209)'],
    ], `
      <button type="button" data-v="side" aria-pressed="true">Side-by-Side</button>
      <button type="button" data-v="wipe" aria-pressed="false">Curtain Wipe</button>
      <button type="button" data-v="diff" aria-pressed="false">|LoRA − Base| Diff</button>
      <button type="button" data-play="1" class="run" aria-pressed="false">▶ Play 12 steps</button>
    `);

    uiT.subpills.hidden = false;
    uiT.subpills.innerHTML = `<span class="pl-sublbl">Matched scene</span>` +
      sceneShort.map((s, i) =>
        `<button type="button" data-sc="${i}" aria-pressed="${i === state.sceneIdx}"><span class="dot" style="background:${FAM_COLORS[i]}"></span>${esc(s)}</button>`
      ).join('');

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap';
    const stageInner = document.createElement('div');
    stageInner.className = 'pl-trace-stage';

    const mainRow = document.createElement('div');
    mainRow.className = 'pl-trace-main';
    const paneL = document.createElement('div');
    paneL.className = 'pl-trace-pane';
    paneL.innerHTML = `<div class="pl-trace-frame"><canvas width="512" height="512" role="img"></canvas></div><div class="pl-trace-lbl"><span class="tl-t">Base Ming</span><small class="tl-m"></small></div>`;
    const paneR = document.createElement('div');
    paneR.className = 'pl-trace-pane';
    paneR.innerHTML = `<div class="pl-trace-frame"><canvas width="512" height="512" role="img"></canvas></div><div class="pl-trace-lbl"><span class="tl-t">Photo-library LoRA</span><small class="tl-m"></small></div>`;
    mainRow.append(paneL, paneR);

    const sigmaRow = document.createElement('div');
    sigmaRow.className = 'pl-sigma-bar';
    sigmaRow.innerHTML = `<span class="sb-step">Step 12/12</span><input type="range" min="0" max="12" value="12" aria-label="Denoising solver step"><span class="sb-sig">σ = 0.000</span>`;
    const slider = $('input', sigmaRow);

    const film = document.createElement('div');
    film.className = 'pl-filmstrip';
    const filmBtns = Array.from({ length: 13 }, (_, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-film-btn';
      b.setAttribute('aria-pressed', String(k === 12));
      b.innerHTML = `<div class="fm-pair"><div class="fm-thumb fm-b"></div><div class="fm-thumb fm-l"></div></div><span class="fm-step">${k}</span>`;
      b.onclick = () => { stopPlay(); state.step = k; syncAll(); };
      film.appendChild(b);
      return b;
    });

    stageInner.append(mainRow, sigmaRow, film);
    wrap.appendChild(stageInner);
    uiT.stage.appendChild(wrap);

    // --- 10B: Synced Schedule + 8-Scene Divergence Chart ---
    let drawChart = () => {};
    if (chartFig) {
      const uiC = makeShell(chartFig, [
        ['blue', 'Noise coefficient σ(k)'],
        ['teal', 'Step jump |Δσ|'],
        ['red', 'Median Base↔LoRA cosine'],
      ], `
        <button type="button" data-jump="0" aria-pressed="false">Step 0 (noise)</button>
        <button type="button" data-jump="6" aria-pressed="false">Step 6 (0.969)</button>
        <button type="button" data-jump="11" aria-pressed="false">Step 10→11 leap</button>
        <button type="button" data-jump="12" aria-pressed="true">Step 12 (final)</button>
      `);
      const cbox = document.createElement('div');
      cbox.className = 'pl-canvas-box';
      uiC.stage.appendChild(cbox);

      drawChart = () => {
        const C = theme(chartFig);
        const w = Math.max(300, Math.round(cbox.getBoundingClientRect().width || 760));
        const stacked = w < 620;
        const h = stacked ? 440 : 254;
        const { ctx } = setupCanvas(cbox, h, 'Two line charts. Noise falls from one to zero in twelve unequal steps, with the largest drop, 0.355, at step 11. Median similarity between base and adapted images falls from 0.969 at step 6 to 0.761 at step 12.');
        ctx.clearRect(0, 0, w, h);

        const gap = 36;
        const p1 = stacked
          ? { x: 44, y: 24, w: w - 60, h: 170 }
          : { x: 44, y: 24, w: Math.round((w - 44 - 18 - gap) * 0.44), h: 186 };
        const p2 = stacked
          ? { x: 44, y: 236, w: w - 60, h: 170 }
          : { x: p1.x + p1.w + gap + 12, y: 24, w: w - (p1.x + p1.w + gap + 12) - 16, h: 186 };

        // Left: Noise schedule σ(k) + |Δσ| bars
        const x1 = k => p1.x + (k / 12) * p1.w;
        const y1 = v => p1.y + p1.h - v * p1.h;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 0.25, 0.5, 0.75, 1.0].forEach(v => {
          const y = Math.round(y1(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(p1.x, y); ctx.lineTo(p1.x + p1.w, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(v.toFixed(2), p1.x - 5, y + 3);
        });
        // Step jump bars
        for (let k = 1; k <= 12; k++) {
          const ds = trace.sigma[k - 1] - trace.sigma[k];
          const bx = x1(k - 0.5) - (p1.w / 24) * 0.75;
          const bw = (p1.w / 12) * 0.75;
          const bh = ds * p1.h;
          ctx.fillStyle = k === 11 ? rgba(C.amber, 0.45) : rgba(C.teal, 0.22);
          ctx.fillRect(bx, p1.y + p1.h - bh, bw, bh);
        }
        // σ curve
        ctx.beginPath();
        trace.sigma.forEach((s, k) => { if (k === 0) ctx.moveTo(x1(k), y1(s)); else ctx.lineTo(x1(k), y1(s)); });
        ctx.strokeStyle = C.blue; ctx.lineWidth = 2.2; ctx.stroke();
        trace.sigma.forEach((s, k) => {
          ctx.fillStyle = k === state.step ? C.red : C.blue;
          ctx.beginPath(); ctx.arc(x1(k), y1(s), k === state.step ? 5 : 2.8, 0, Math.PI * 2); ctx.fill();
        });
        // Active vertical hairline
        ctx.strokeStyle = rgba(C.fg, 0.4); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x1(state.step), p1.y); ctx.lineTo(x1(state.step), p1.y + p1.h); ctx.stroke();

        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.amber; ctx.textAlign = 'right';
        ctx.lineWidth = 4; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
        ctx.strokeText('Δσ = 0.355', x1(9.4), y1(0.31));
        ctx.fillText('Δσ = 0.355', x1(9.4), y1(0.31));
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText('12-step shifted noise schedule σ(k)', p1.x, p1.y - 9);
        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [0, 2, 4, 6, 8, 10, 12].forEach(k => ctx.fillText(String(k), x1(k), p1.y + p1.h + 14));

        // Right: 8 Base-vs-LoRA CLIP cosine trajectories + bold median
        const x2 = k => p2.x + (k / 12) * p2.w;
        const y2 = v => p2.y + p2.h - ((clamp(v, 0.55, 1.0) - 0.55) / 0.45) * p2.h;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0.6, 0.7, 0.8, 0.9, 1.0].forEach(v => {
          const y = Math.round(y2(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(p2.x, y); ctx.lineTo(p2.x + p2.w, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(v.toFixed(1), p2.x - 5, y + 3);
        });
        // All 8 scene tracks
        trace.cosine.forEach((arr, si) => {
          const isAct = si === state.sceneIdx;
          ctx.beginPath();
          arr.forEach((v, k) => { if (k === 0) ctx.moveTo(x2(k), y2(v)); else ctx.lineTo(x2(k), y2(v)); });
          ctx.strokeStyle = isAct ? FAM_COLORS[si] : rgba(C.slate, 0.32);
          ctx.lineWidth = isAct ? 2.6 : 1.15;
          ctx.stroke();
        });
        // Median heavy dashed/solid track
        ctx.beginPath();
        trace.median.forEach((v, k) => { if (k === 0) ctx.moveTo(x2(k), y2(v)); else ctx.lineTo(x2(k), y2(v)); });
        ctx.strokeStyle = C.red; ctx.lineWidth = 2.4; ctx.stroke();

        // Active step marker
        ctx.strokeStyle = rgba(C.fg, 0.4); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x2(state.step), p2.y); ctx.lineTo(x2(state.step), p2.y + p2.h); ctx.stroke();
        const curCos = trace.cosine[state.sceneIdx][state.step];
        ctx.fillStyle = FAM_COLORS[state.sceneIdx];
        ctx.beginPath(); ctx.arc(x2(state.step), y2(curCos), 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.bg; ctx.lineWidth = 1.6; ctx.stroke();

        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, p2.w, `Base ↔ LoRA CLIP cosine (active: ${sceneShort[state.sceneIdx]})`, `Base ↔ LoRA cosine · ${sceneShort[state.sceneIdx]}`), p2.x, p2.y - 9);
        ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
        [0, 2, 4, 6, 8, 10, 12].forEach(k => ctx.fillText(String(k), x2(k), p2.y + p2.h + 14));

        cbox._panels = { p1, p2 };
        all('button[data-jump]', uiC.actions).forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.jump) === state.step)));
        const delta = state.step > 0 ? (trace.sigma[state.step - 1] - trace.sigma[state.step]).toFixed(3) : '—';
        uiC.out.innerHTML =
          `<span><strong>Step ${state.step}/12</strong> · σ = <strong>${trace.sigma[state.step].toFixed(3)}</strong> (Δσ = ${delta}) · <strong>${esc(sceneShort[state.sceneIdx])}</strong> cosine = <strong style="color:color-mix(in srgb, ${FAM_COLORS[state.sceneIdx]} 60%, #000)">${curCos.toFixed(3)}</strong></span>` +
          `<span>8-pair median: <span class="red">${trace.median[state.step].toFixed(3)}</span> · Hover or drag chart to scrub darkroom above</span>`;
      };

      const scrubFromChart = ev => {
        if (!cbox._panels) return;
        const cvs = $('canvas.pl-main-cvs', cbox);
        const r = cvs.getBoundingClientRect();
        const x = ev.clientX - r.left, y = ev.clientY - r.top;
        const { p1, p2 } = cbox._panels;
        const p = (x >= p1.x && x <= p1.x + p1.w && y >= p1.y && y <= p1.y + p1.h) ? p1
          : (x >= p2.x && x <= p2.x + p2.w && y >= p2.y && y <= p2.y + p2.h) ? p2 : null;
        if (!p) return;
        stopPlay();
        state.step = clamp(Math.round(((x - p.x) / p.w) * 12), 0, 12);
        syncAll();
      };
      cbox.addEventListener('pointermove', ev => { if (ev.buttons || ev.pointerType !== 'touch') scrubFromChart(ev); });
      cbox.addEventListener('click', scrubFromChart);
      all('button[data-jump]', uiC.actions).forEach(btn => {
        btn.onclick = () => { stopPlay(); state.step = Number(btn.dataset.jump); syncAll(); };
      });
      observeWidth(cbox, drawChart);
    }

    function stopPlay() {
      if (timer) { clearInterval(timer); timer = null; }
      state.playing = false;
      const pb = $('button[data-play]', uiT.actions);
      if (pb) { pb.textContent = '▶ Play 12 steps'; pb.setAttribute('aria-pressed', 'false'); }
    }

    async function ensureStrips(scIdx) {
      const pIdx = indices[scIdx];
      const bUrl = `${dataPath}/traces/base-${pIdx}.webp`;
      const lUrl = `${dataPath}/traces/lora-${pIdx}.webp`;
      if (!stripCache.has(pIdx)) {
        const pair = await Promise.all([loadImage(bUrl), loadImage(lUrl)]);
        stripCache.set(pIdx, pair);
      }
      return stripCache.get(pIdx);
    }

    async function renderDarkroom() {
      const pIdx = indices[state.sceneIdx];
      const bUrl = `${dataPath}/traces/base-${pIdx}.webp`;
      const lUrl = `${dataPath}/traces/lora-${pIdx}.webp`;
      const k = state.step;

      slider.value = k;
      $('.sb-step', sigmaRow).textContent = `Step ${k}/12`;
      $('.sb-sig', sigmaRow).textContent = `σ = ${trace.sigma[k].toFixed(3)}`;

      const cos = trace.cosine[state.sceneIdx][k];
      uiT.out.innerHTML =
        `<span><strong>${esc(atlas.prompts[pIdx].scene)}</strong> · Step <strong>${k}/12</strong> · σ = <strong>${trace.sigma[k].toFixed(3)}</strong> · Base↔LoRA CLIP cosine <strong class="${cos < 0.75 ? 'amber' : 'teal'}">${cos.toFixed(3)}</strong></span>` +
        `<span>Seed ${trace.seed} · 8-pair median at step ${k}: <strong>${trace.median[k].toFixed(3)}</strong></span>`;

      filmBtns.forEach((btn, i) => {
        btn.setAttribute('aria-pressed', String(i === k));
        if (!near) return;
        const pos = `${(i * 100) / 12}% 0`;
        const tb = $('.fm-b', btn), tl = $('.fm-l', btn);
        tb.style.backgroundImage = `url("${bUrl}")`; tb.style.backgroundPosition = pos;
        tl.style.backgroundImage = `url("${lUrl}")`; tl.style.backgroundPosition = pos;
      });

      mainRow.classList.toggle('single', state.view === 'wipe');
      paneR.hidden = state.view === 'wipe';
      $('.pl-trace-frame', paneL).classList.toggle('wipe', state.view === 'wipe');

      if (!near) return;
      const [bImg, lImg] = await ensureStrips(state.sceneIdx);
      if (pIdx !== indices[state.sceneIdx] || k !== state.step) return; // a newer call draws instead
      const scene = atlas.prompts[pIdx].scene;
      const name = (pane, what) => $('canvas', pane).setAttribute('aria-label', `${what}, ${scene}, step ${k} of 12`);
      const cvsL = $('canvas', paneL), cvsR = $('canvas', paneR);
      const ctxL = cvsL.getContext('2d'), ctxR = cvsR.getContext('2d');

      if (state.view === 'side') {
        ctxL.drawImage(bImg, k * 256, 0, 256, 256, 0, 0, 512, 512);
        ctxR.drawImage(lImg, k * 256, 0, 256, 256, 0, 0, 512, 512);
        name(paneL, 'Base Ming');
        name(paneR, 'Photo-library LoRA');
        $('.tl-t', paneL).textContent = 'Base Ming-Image-0.2';
        $('.tl-m', paneL).textContent = `final CLIP rank #${trace.base_final_ranks[state.sceneIdx]}`;
        $('.tl-t', paneR).textContent = 'Photo-library LoRA';
        $('.tl-m', paneR).textContent = `final CLIP rank #${trace.lora_final_ranks[state.sceneIdx]}`;
      } else if (state.view === 'wipe') {
        const sx = Math.round(state.split * 512);
        ctxL.drawImage(lImg, k * 256, 0, 256, 256, 0, 0, 512, 512);
        ctxL.save();
        ctxL.beginPath(); ctxL.rect(0, 0, sx, 512); ctxL.clip();
        ctxL.drawImage(bImg, k * 256, 0, 256, 256, 0, 0, 512, 512);
        ctxL.restore();
        ctxL.strokeStyle = '#fff'; ctxL.lineWidth = 2.2;
        ctxL.beginPath(); ctxL.moveTo(sx, 0); ctxL.lineTo(sx, 512); ctxL.stroke();
        ctxL.fillStyle = '#0b0f17'; ctxL.beginPath(); ctxL.arc(sx, 256, 16, 0, Math.PI * 2); ctxL.fill();
        ctxL.strokeStyle = '#fff'; ctxL.lineWidth = 2; ctxL.stroke();
        ctxL.fillStyle = '#fff'; ctxL.font = '700 13px Inter, sans-serif'; ctxL.textAlign = 'center'; ctxL.textBaseline = 'middle';
        ctxL.fillText('‹ ›', sx, 256);
        name(paneL, 'Curtain comparison of base Ming and the photo-library LoRA');
        $('.tl-t', paneL).textContent = 'Base Ming (left)  ↔  Photo-library LoRA (right)';
        $('.tl-m', paneL).textContent = 'drag curtain across image';
      } else {
        // Side-by-side LoRA + |LoRA - Base| thermal difference heatmap
        ctxL.drawImage(lImg, k * 256, 0, 256, 256, 0, 0, 512, 512);
        const off1 = document.createElement('canvas'); off1.width = 256; off1.height = 256;
        const off2 = document.createElement('canvas'); off2.width = 256; off2.height = 256;
        off1.getContext('2d').drawImage(bImg, k * 256, 0, 256, 256, 0, 0, 256, 256);
        off2.getContext('2d').drawImage(lImg, k * 256, 0, 256, 256, 0, 0, 256, 256);
        const d1 = off1.getContext('2d').getImageData(0, 0, 256, 256).data;
        const d2 = off2.getContext('2d').getImageData(0, 0, 256, 256).data;
        const out = off1.getContext('2d').createImageData(256, 256);
        for (let i = 0; i < 65536; i++) {
          const df = (Math.abs(d1[i * 4] - d2[i * 4]) + Math.abs(d1[i * 4 + 1] - d2[i * 4 + 1]) + Math.abs(d1[i * 4 + 2] - d2[i * 4 + 2])) / (3 * 255);
          const col = magma(Math.pow(df * 1.8, 0.8));
          const m = col.match(/\d+/g);
          out.data[i * 4] = +m[0]; out.data[i * 4 + 1] = +m[1]; out.data[i * 4 + 2] = +m[2]; out.data[i * 4 + 3] = 255;
        }
        off1.getContext('2d').putImageData(out, 0, 0);
        ctxR.drawImage(off1, 0, 0, 512, 512);
        name(paneL, 'Photo-library LoRA');
        name(paneR, 'Pixel difference between LoRA and base');
        $('.tl-t', paneL).textContent = 'Photo-library LoRA';
        $('.tl-m', paneL).textContent = `step ${k} decoded`;
        $('.tl-t', paneR).textContent = '|LoRA − Base| Pixel Divergence';
        $('.tl-m', paneR).textContent = 'brighter = larger LoRA rewrite';
      }
    }

    function syncAll() {
      all('button[data-sc]', uiT.subpills).forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.sceneIdx)));
      showPressed(uiT.subpills);
      all('button[data-v]', uiT.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === state.view)));
      renderDarkroom().catch(() => figureFailed(traceFig));
      drawChart();
    }

    // Curtain drag on paneL
    let dragWipe = false;
    const frameL = $('.pl-trace-frame', paneL);
    const setWipe = ev => {
      if (state.view !== 'wipe') return;
      const r = frameL.getBoundingClientRect();
      state.split = clamp((ev.clientX - r.left) / r.width, 0.04, 0.96);
      renderDarkroom().catch(() => figureFailed(traceFig));
    };
    frameL.addEventListener('pointerdown', ev => { if (state.view === 'wipe') { dragWipe = true; frameL.setPointerCapture(ev.pointerId); setWipe(ev); } });
    frameL.addEventListener('pointermove', ev => { if (dragWipe) setWipe(ev); });
    ['pointerup', 'pointercancel'].forEach(type => frameL.addEventListener(type, () => { dragWipe = false; }));

    slider.oninput = () => { stopPlay(); state.step = Number(slider.value); syncAll(); };
    all('button[data-sc]', uiT.subpills).forEach(btn => {
      btn.onclick = () => { stopPlay(); state.sceneIdx = Number(btn.dataset.sc); syncAll(); };
    });
    all('button[data-v]', uiT.actions).forEach(btn => {
      btn.onclick = () => { state.view = btn.dataset.v; syncAll(); };
    });
    $('button[data-play]', uiT.actions).onclick = () => {
      if (state.playing) { stopPlay(); return; }
      if (state.step === 12) state.step = 0;
      state.playing = true;
      const pb = $('button[data-play]', uiT.actions);
      pb.textContent = '❚❚ Pause'; pb.setAttribute('aria-pressed', 'true');
      syncAll();
      timer = setInterval(() => {
        state.step++;
        syncAll();
        if (state.step >= 12) stopPlay();
      }, 520);
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlay(); });

    // Start on red bicycle (step 12) or train
    state.sceneIdx = 5; // Winding train — the star example in the prose!
    syncAll();
    whenNear(traceFig, () => { near = true; syncAll(); });

    return {
      jump: (scIdx, step, view) => {
        stopPlay();
        if (scIdx != null) state.sceneIdx = clamp(scIdx, 0, 7);
        if (step != null) state.step = clamp(step, 0, 12);
        if (view) state.view = view;
        syncAll();
      },
    };
  }

  // =========================================================================
  // FIGURE 11 (CROWN JEWEL): 3D WebGL2 Photographic CLIP Galaxy (#pl-map)
  // =========================================================================
  function buildGalaxy(fig, D, dataPath, hub) {
    const { atlas, neighbors, vd } = D;
    const N = 2048;
    const scenes = atlas.prompts.filter((_, i) => i % 4 === 0).map(r => r.scene);
    const galCos = neighbors.gallery_cosines;

    // Build 4 target 3D coordinate buffers (Float32Array[N*3])
    const posGalaxy = new Float32Array(N * 3);
    const posPca = new Float32Array(N * 3);
    const posCube = new Float32Array(N * 3);
    const posShell = new Float32Array(N * 3);
    const uvAttr = new Float32Array(N * 2);

    const cosMin = Math.min(...galCos), cosMax = Math.max(...galCos);
    for (let i = 0; i < N; i++) {
      // 1. 3D CLIP Galaxy (t-SNE X/Y + PC3 Z)
      const t = vd.galaxy.tsne3[i];
      posGalaxy[i * 3] = t[0] * 1.18;
      posGalaxy[i * 3 + 1] = t[1] * 0.92;
      posGalaxy[i * 3 + 2] = t[2] * 0.85;

      // 2. Exact 2D PCA Atlas (PC1 7.4% x PC2 5.5%)
      const p = vd.galaxy.pca3[i];
      posPca[i * 3] = p[0] * 1.25;
      posPca[i * 3 + 1] = p[1] * 0.95;
      posPca[i * 3 + 2] = 0.0;

      // 3. 64×4×8 Experimental Factorial Cube
      const subj = Math.floor(i / 32); // 0..63
      const fam = Math.floor(subj / 8); // 0..7
      const subInFam = subj % 8; // 0..7
      const cam = Math.floor(i / 8) % 4; // 0..3
      const seed = i % 8; // 0..7
      // Arrange as 8 family columns with crisp breathing gaps along X, 4 camera tiers along Y, 8 seeds + subjects along Z
      const gx = ((fam - 3.5) * 0.30) + ((subInFam - 3.5) * 0.031);
      const gy = (1.5 - cam) * 0.42;
      const gz = (seed - 3.5) * 0.24;
      posCube[i * 3] = gx;
      posCube[i * 3 + 1] = gy;
      posCube[i * 3 + 2] = gz;

      // 4. Library Similarity Shell (closest to real camera roll at glowing core, most novel on outer rim)
      const u = clamp((galCos[i] - cosMin) / (cosMax - cosMin), 0, 1);
      const radius = 0.14 + (1 - u) * 1.08;
      const theta = ((fam + (subInFam / 8) * 0.82) / 8) * Math.PI * 2 + (seed - 3.5) * 0.032;
      const phi = ((cam - 1.5) * 0.46) + (t[2] * 0.55);
      posShell[i * 3] = radius * Math.cos(phi) * Math.cos(theta);
      posShell[i * 3 + 1] = radius * Math.sin(phi);
      posShell[i * 3 + 2] = radius * Math.cos(phi) * Math.sin(theta);

      // UV offset into all-samples.webp (64 cols × 32 rows)
      const promptIdx = Math.floor(i / 8);
      const col = Math.floor(promptIdx / 32) * 8 + seed;
      const row = promptIdx % 32;
      uvAttr[i * 2] = col / 64.0;
      uvAttr[i * 2 + 1] = row / 32.0;
    }

    const LAYOUTS = {
      galaxy: { label: '3D CLIP Galaxy', arr: posGalaxy, yaw: 0.28, pitch: 0.22, dist: 2.85 },
      pca: { label: '2D PCA Atlas', arr: posPca, yaw: 0.0, pitch: 0.0, dist: 2.55 },
      cube: { label: '64×4×8 Tensor Cube', arr: posCube, yaw: 0.58, pitch: 0.36, dist: 3.15 },
      shell: { label: 'Library Distance Shell', arr: posShell, yaw: -0.45, pitch: 0.28, dist: 2.95 },
    };

    const TOUR_STOPS = [
      {
        title: 'Animals Continent (94.5% Top-1)',
        desc: 'Tightest visual island in 512-d space: 242 of 256 animal renders retrieve their exact requested subject first.',
        layout: 'galaxy', lens: 'family', sample: 768, yaw: -0.42, pitch: 0.24, dist: 2.05,
      },
      {
        title: 'The Blue-Sign Gravity Well',
        desc: 'Empty departure gates, bus stops, and laundromats collide in embedding space — 17 departure gates retrieve “a laundromat seen through glass.”',
        layout: 'galaxy', lens: 'rank', sample: 1376, yaw: 0.38, pitch: 0.18, dist: 1.92,
      },
      {
        title: 'Inside the 64 × 4 × 8 Tensor Cube',
        desc: 'Every voxel is one generated photograph: 8 families across X, 4 camera instructions along Y, and 8 shared Gaussian noise seeds deep in Z.',
        layout: 'cube', lens: 'seed', sample: 129, yaw: 0.72, pitch: 0.38, dist: 2.95,
      },
      {
        title: 'Closest to My Real Camera Roll (0.916)',
        desc: 'Sample #1204 (side-lit piano beside a curtain) glows at the core of the Library Shell — yet still falls below the 0.935 real-to-real median.',
        layout: 'shell', lens: 'library', sample: 1204, yaw: -0.35, pitch: 0.28, dist: 2.15,
      },
      {
        title: 'Exact 2D Principal Components (PC1 7.4% × PC2 5.5%)',
        desc: 'Flattened linearly back onto the top two singular vectors of all 2,048 embeddings — click any frame to fire 512-d visual twin arcs.',
        layout: 'pca', lens: 'family', sample: 1536, yaw: 0.0, pitch: 0.0, dist: 2.55,
      },
    ];

    const ui = makeShell(fig, atlas.families.map((f, i) => ['', f, FAM_COLORS[i]]), `
      <button type="button" data-lay="galaxy" aria-pressed="true">3D Galaxy</button>
      <button type="button" data-lay="pca" aria-pressed="false">2D PCA</button>
      <button type="button" data-lay="cube" aria-pressed="false">64×4×8 Cube</button>
      <button type="button" data-lay="shell" aria-pressed="false">Library Shell</button>
      <button type="button" data-tour="1" class="run" aria-pressed="false">✦ Fly Tour</button>
    `);

    ui.subpills.hidden = false;
    const renderLensPills = (activeLens) => {
      ui.subpills.innerHTML = `<span class="pl-sublbl">Lens</span>` +
        [
          ['family', '8 Families'],
          ['rank', 'CLIP Retrieval (#1 vs Miss)'],
          ['library', 'Library Similarity'],
          ['seed', 'Shared Noise Seed'],
          ['camera', 'Camera Phrase'],
        ].map(([k, l]) => `<button type="button" data-lens="${k}" aria-pressed="${k === activeLens}">${l}</button>`).join('');
      all('button[data-lens]', ui.subpills).forEach(btn => {
        btn.onclick = () => { setLens(btn.dataset.lens); };
      });
    };

    const wrap = document.createElement('div');
    wrap.className = 'pl-obs-wrap orbit';
    wrap.style.height = '510px';

    const glCvs = document.createElement('canvas');
    glCvs.style.width = '100%'; glCvs.style.height = '100%';
    const ovCvs = document.createElement('canvas');
    ovCvs.className = 'pl-obs-overlay';
    ovCvs.setAttribute('aria-hidden', 'true');
    glCvs.setAttribute('role', 'img');
    const nameLayout = () => glCvs.setAttribute('aria-label', `All 2,048 generated images arranged as ${{
      galaxy: 'a 3D map of CLIP similarity, where each subject family forms its own cluster',
      pca: 'a flat map of their first two principal components',
      cube: 'a cube of subject, camera phrase and seed',
      shell: 'a shell, with the images closest to my photo library at the center',
    }[curLayout]}.`);

    const hint = document.createElement('div');
    hint.className = 'pl-obs-hint';
    const noHover = window.matchMedia('(hover: none)').matches;
    function setHint() {
      const flat = curLayout === 'pca';
      hint.textContent = noHover
        ? (flat ? 'Pinch to zoom · tap a photo' : 'Drag to turn · pinch to zoom · tap a photo')
        : (flat ? 'Scroll to zoom · click a photo' : 'Drag to turn · scroll to zoom · click a photo');
    }

    const hud = document.createElement('div');
    hud.className = 'pl-obs-hud';
    hud.innerHTML = `<button type="button" data-h="in" title="Zoom in" aria-label="Zoom in">+</button><button type="button" data-h="out" title="Zoom out" aria-label="Zoom out">−</button><button type="button" data-h="reset" title="Reset view" aria-label="Reset view">↺</button>`;

    const tourBanner = document.createElement('div');
    tourBanner.className = 'pl-tour-banner';
    tourBanner.hidden = true;

    const card = document.createElement('div');
    card.className = 'pl-obs-card';
    card.hidden = true;

    wrap.append(glCvs, ovCvs, hint, hud, tourBanner, card);
    ui.stage.appendChild(wrap);

    // State
    let curLayout = 'galaxy';
    setHint();
    let curLens = 'family';
    nameLayout();
    let morph = 1.0;
    let fromPos = new Float32Array(posGalaxy);
    let toPos = new Float32Array(posGalaxy);
    const curPos = new Float32Array(posGalaxy);
    const colBuf = new Float32Array(N * 4); // r,g,b,alpha/highlight

    const isNarrow = () => (wrap.getBoundingClientRect().width || window.innerWidth) < 560;
    let yaw = 0.28, pitch = 0.22, dist = isNarrow() ? 3.7 : 2.85;
    let targetYaw = 0.28, targetPitch = 0.22, targetDist = dist;
    let pinnedIdx = -1;
    let hoveredIdx = -1;
    let selectedIdx = 0;
    let tourIdx = -1;
    let tourTimer = null;
    let hasTex = false;

    // WebGL2 Setup (graceful fallback to Canvas 2D if unavailable)
    const gl = glCvs.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    let prog = null, vao = null, posVbo = null, colVbo = null, tex = null, locs = {};

    if (gl) {
      const vsSrc = `#version 300 es
        precision highp float;
        layout(location=0) in vec3 a_pos;
        layout(location=1) in vec2 a_uv;
        layout(location=2) in vec4 a_col;
        uniform mat4 u_mvp;
        uniform float u_ptScale;
        uniform float u_selected;
        out vec2 v_uv;
        out vec4 v_col;
        out float v_sel;
        void main() {
          vec4 clip = u_mvp * vec4(a_pos, 1.0);
          gl_Position = clip;
          float idx = float(gl_VertexID);
          v_sel = abs(idx - u_selected) < 0.5 ? 1.0 : 0.0;
          float sz = (u_ptScale / max(0.55, clip.w)) * (v_sel > 0.5 ? 1.75 : (0.85 + 0.35 * a_col.a));
          gl_PointSize = clamp(sz, 7.0, 56.0);
          v_uv = a_uv;
          v_col = a_col;
        }`;
      const fsSrc = `#version 300 es
        precision highp float;
        in vec2 v_uv;
        in vec4 v_col;
        in float v_sel;
        uniform sampler2D u_tex;
        uniform float u_hasTex;
        out vec4 outColor;
        void main() {
          vec2 p = gl_PointCoord;
          // Crisp rounded square tile with subtle semantic ring
          vec2 d = abs(p - 0.5);
          float edge = max(d.x, d.y);
          if (edge > 0.495) discard;
          float border = v_sel > 0.5 ? 0.36 : 0.415;
          vec3 col;
          if (edge > border) {
            col = v_sel > 0.5 ? vec3(0.99, 0.78, 0.22) : v_col.rgb;
          } else if (u_hasTex > 0.5) {
            vec2 tileUV = v_uv + vec2(p.x / 64.0, p.y / 32.0);
            vec3 img = texture(u_tex, tileUV).rgb;
            col = mix(img, img * (0.65 + 0.5 * v_col.rgb), 0.14);
          } else {
            col = v_col.rgb;
          }
          float alpha = v_sel > 0.5 ? 1.0 : (0.30 + 0.70 * v_col.a);
          outColor = vec4(col, alpha);
        }`;
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        return sh;
      };
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      posVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
      gl.bufferData(gl.ARRAY_BUFFER, curPos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      const uvVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvVbo);
      gl.bufferData(gl.ARRAY_BUFFER, uvAttr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

      colVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
      gl.bufferData(gl.ARRAY_BUFFER, colBuf, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);

      gl.bindVertexArray(null);
      locs = {
        mvp: gl.getUniformLocation(prog, 'u_mvp'),
        ptScale: gl.getUniformLocation(prog, 'u_ptScale'),
        selected: gl.getUniformLocation(prog, 'u_selected'),
        tex: gl.getUniformLocation(prog, 'u_tex'),
        hasTex: gl.getUniformLocation(prog, 'u_hasTex'),
      };
    }

    function updateColors() {
      for (let i = 0; i < N; i++) {
        let rgb = [0.6, 0.7, 0.9], a = 1.0;
        if (curLens === 'family') {
          rgb = hexToRgb01(FAM_COLORS[Math.floor(i / 256)]);
          a = 0.95;
        } else if (curLens === 'rank') {
          const r = atlas.points[i][2];
          if (r === 1) { rgb = hexToRgb01('#10b981'); a = 0.45; }
          else if (r <= 5) { rgb = hexToRgb01('#f59e0b'); a = 0.95; }
          else { rgb = hexToRgb01('#f43f5e'); a = 1.0; }
        } else if (curLens === 'library') {
          const u = clamp((galCos[i] - 0.68) / (0.916 - 0.68), 0, 1);
          const mc = magma(u).match(/\d+/g).map(v => +v / 255);
          rgb = mc;
          a = 0.35 + 0.65 * u;
        } else if (curLens === 'seed') {
          rgb = hexToRgb01(SEED_COLORS[i % 8]);
          a = (pinnedIdx >= 0 && (i % 8) !== (pinnedIdx % 8)) ? 0.22 : 0.95;
        } else {
          rgb = hexToRgb01(VIEW_COLORS[Math.floor(i / 8) % 4]);
          a = 0.92;
        }
        colBuf[i * 4] = rgb[0];
        colBuf[i * 4 + 1] = rgb[1];
        colBuf[i * 4 + 2] = rgb[2];
        colBuf[i * 4 + 3] = a;
      }
      if (gl && colVbo) {
        gl.bindBuffer(gl.ARRAY_BUFFER, colVbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, colBuf);
      }
    }

    function setLens(l) {
      curLens = l;
      renderLensPills(curLens);
      if (curLens === 'family') ui.setLegend(atlas.families.map((f, i) => ['', f, FAM_COLORS[i]]));
      else if (curLens === 'rank') ui.setLegend([['teal', '#1 Match (1,768)'], ['amber', 'Top-5 (202)'], ['red', 'Miss >5 (78)']]);
      else if (curLens === 'library') ui.setLegend([['purple', 'Novel (~0.65)'], ['amber', 'Median (0.798)'], ['red', 'Closest to library (0.916)']]);
      else if (curLens === 'seed') ui.setLegend(atlas.seeds.map((s, i) => ['', String(s), SEED_COLORS[i]]));
      else ui.setLegend(VIEW_SHORT.map((v, i) => ['', v, VIEW_COLORS[i]]));
      updateColors();
    }

    function setLayout(key, customCam) {
      if (!LAYOUTS[key]) return;
      curLayout = key;
      nameLayout(); setHint();
      fromPos.set(curPos);
      toPos.set(LAYOUTS[key].arr);
      morph = reducedMotion ? 1.0 : 0.0;
      if (customCam) {
        targetYaw = customCam.yaw; targetPitch = customCam.pitch; targetDist = customCam.dist * (isNarrow() ? 1.28 : 1);
      } else {
        targetYaw = LAYOUTS[key].yaw; targetPitch = LAYOUTS[key].pitch; targetDist = LAYOUTS[key].dist * (isNarrow() ? 1.28 : 1);
      }
      all('button[data-lay]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lay === curLayout)));
    }

    // Matrix math (column-major for WebGL2)
    function computeMVP(aspect) {
      const fov = 42 * Math.PI / 180;
      const f = 1 / Math.tan(fov / 2);
      const near = 0.08, far = 30.0;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const ex = dist * cp * sy, ey = dist * sp, ez = dist * cp * cy;
      // LookAt(eye, 0, up=(0,1,0))
      const zx = ex / dist, zy = ey / dist, zz = ez / dist;
      let xx = zz, xy = 0, xz = -zx;
      const xl = Math.hypot(xx, xy, xz) || 1;
      xx /= xl; xy /= xl; xz /= xl;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;

      const view = [
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * ex + xy * ey + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1,
      ];
      const nf = 1 / (near - far);
      const proj = [
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
      ];
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] =
            proj[0 * 4 + r] * view[c * 4 + 0] +
            proj[1 * 4 + r] * view[c * 4 + 1] +
            proj[2 * 4 + r] * view[c * 4 + 2] +
            proj[3 * 4 + r] * view[c * 4 + 3];
        }
      }
      return out;
    }

    function projectPoint(i, mvp, w, h) {
      const x = curPos[i * 3], y = curPos[i * 3 + 1], z = curPos[i * 3 + 2];
      const cx = mvp[0] * x + mvp[4] * y + mvp[8] * z + mvp[12];
      const cy = mvp[1] * x + mvp[5] * y + mvp[9] * z + mvp[13];
      const cw = mvp[3] * x + mvp[7] * y + mvp[11] * z + mvp[15];
      if (cw <= 0.1) return null;
      return { x: (cx / cw * 0.5 + 0.5) * w, y: (0.5 - cy / cw * 0.5) * h, w: cw };
    }

    function renderCard(idx, isPinned) {
      if (idx < 0) { card.hidden = true; return; }
      const row = atlas.prompts[Math.floor(idx / 8)];
      const pt = atlas.points[idx];
      const cos = galCos[idx];
      const famIdx = Math.floor(idx / 256);
      const twins = vd.galaxy.twins[idx];
      card.hidden = false;
      card.classList.toggle('pinned', isPinned);
      card.innerHTML = `
        <button type="button" class="oc-close" aria-label="Close specimen card" ${isPinned ? '' : 'hidden'}>×</button>
        <div class="oc-main">
          <div class="oc-thumb"></div>
          <div class="oc-info">
            <div class="oc-top"><span class="oc-dot" style="background:${FAM_COLORS[famIdx]}"></span><span>${esc(row.scene)}</span></div>
            <div class="oc-meta">${esc(row.family)} · ${esc(VIEW_SHORT[Math.floor(idx / 8) % 4])} · seed ${atlas.seeds[idx % 8]}</div>
            <div class="oc-sub ${pt[2] > 1 ? 'warn' : ''}">${pt[2] === 1 ? `CLIP #1/64 · lib cos ${cos.toFixed(3)}` : `CLIP #${pt[2]}/64 → ${esc(scenes[pt[3]])} · lib ${cos.toFixed(3)}`}</div>
            ${isPinned ? `<div class="oc-actions"><button type="button" class="oc-open-btn js-open-gal">Open in Light Table ↑</button></div>` : ''}
          </div>
        </div>
        ${isPinned ? `<div class="pl-twins-wrap"><div class="pl-twins-lbl"><span>4 Closest Cross-Subject 512-d Twins</span><span>click to hop</span></div><div class="pl-twins-grid"></div></div>` : ''}
      `;
      tileBgStyle($('.oc-thumb', card), dataPath, idx);
      if (isPinned) {
        $('.oc-close', card).onclick = () => { pinnedIdx = -1; card.hidden = true; updateColors(); };
        $('.js-open-gal', card).onclick = () => hub.openSample(idx, { scroll: true });
        const tg = $('.pl-twins-grid', card);
        twins.forEach(([tIdx, sim1000]) => {
          const tRow = atlas.prompts[Math.floor(tIdx / 8)];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'pl-twin-btn';
          b.innerHTML = `<div class="tw-img"></div><div class="tw-meta"><span class="tw-name">${esc(tRow.scene.replace(/^an?\s+/i, '').split(' ').slice(0, 2).join(' '))}</span><span class="tw-sim">.${String(sim1000).padStart(3, '0')}</span></div>`;
          tileBgStyle($('.tw-img', b), dataPath, tIdx);
          b.onclick = () => pinSample(tIdx);
          tg.appendChild(b);
        });
      }
    }

    function pinSample(idx) {
      pinnedIdx = clamp(idx, 0, N - 1);
      selectedIdx = pinnedIdx;
      updateColors();
      renderCard(pinnedIdx, true);
      hub.syncSample(pinnedIdx);
    }

    function stopTour() {
      if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
      tourIdx = -1;
      tourBanner.hidden = true;
      const tb = $('button[data-tour]', ui.actions);
      if (tb) { tb.textContent = '✦ Fly Tour'; tb.setAttribute('aria-pressed', 'false'); }
    }

    function stepTour(i) {
      if (i >= TOUR_STOPS.length) { stopTour(); return; }
      tourIdx = i;
      const st = TOUR_STOPS[i];
      setLayout(st.layout, { yaw: st.yaw, pitch: st.pitch, dist: st.dist });
      setLens(st.lens);
      pinSample(st.sample);
      tourBanner.hidden = false;
      card.hidden = wrap.clientWidth < 620; // on a phone the banner and the card would hide the map between them
      tourBanner.innerHTML = `<div class="tb-step">GUIDED 3D TOUR · STOP ${i + 1} / ${TOUR_STOPS.length}</div><div class="tb-title">${esc(st.title)}</div><div class="tb-desc">${esc(st.desc)}</div>`;
      tourTimer = setTimeout(() => stepTour(i + 1), 5400);
    }

    let lastMvp = null;
    function frame() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      const r = wrap.getBoundingClientRect();
      const w = Math.max(300, Math.round(r.width || 760));
      const h = Math.max(360, Math.round(r.height || 510));
      if (glCvs.width !== Math.round(w * dpr) || glCvs.height !== Math.round(h * dpr)) {
        glCvs.width = Math.round(w * dpr); glCvs.height = Math.round(h * dpr);
        ovCvs.width = Math.round(w * dpr); ovCvs.height = Math.round(h * dpr);
      }

      // Smooth morph & camera damping
      if (morph < 1.0) {
        morph = Math.min(1.0, morph + 0.045);
        const e = morph < 0.5 ? 2 * morph * morph : 1 - Math.pow(-2 * morph + 2, 2) / 2;
        for (let i = 0; i < N * 3; i++) curPos[i] = lerp(fromPos[i], toPos[i], e);
        if (gl && posVbo) {
          gl.bindBuffer(gl.ARRAY_BUFFER, posVbo);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, curPos);
        }
      }
      yaw = lerp(yaw, targetYaw, 0.12);
      pitch = lerp(pitch, targetPitch, 0.12);
      dist = lerp(dist, targetDist, 0.12);

      const mvp = computeMVP(w / h);
      lastMvp = { mvp, w, h };

      const activeFocus = pinnedIdx >= 0 ? pinnedIdx : (hoveredIdx >= 0 ? hoveredIdx : selectedIdx);

      if (gl && prog) {
        gl.viewport(0, 0, glCvs.width, glCvs.height);
        gl.clearColor(0.043, 0.058, 0.090, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(prog);
        gl.uniformMatrix4fv(locs.mvp, false, mvp);
        gl.uniform1f(locs.ptScale, Math.min(w, h) * 0.082 * dpr);
        gl.uniform1f(locs.selected, activeFocus);
        gl.uniform1f(locs.hasTex, hasTex ? 1.0 : 0.0);
        if (hasTex && tex) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.uniform1i(locs.tex, 0);
        }
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.POINTS, 0, N);
        gl.bindVertexArray(null);
      } else {
        // Graceful Canvas 2D 3D fallback
        const ctx = glCvs.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#0b0f17';
        ctx.fillRect(0, 0, w, h);
        const pts = [];
        for (let i = 0; i < N; i++) {
          const p = projectPoint(i, mvp, w, h);
          if (p) pts.push({ i, x: p.x, y: p.y, w: p.w });
        }
        pts.sort((a, b) => b.w - a.w);
        pts.forEach(pt => {
          const sz = clamp(24 / pt.w, 4, 22);
          ctx.fillStyle = `rgb(${Math.round(colBuf[pt.i * 4] * 255)},${Math.round(colBuf[pt.i * 4 + 1] * 255)},${Math.round(colBuf[pt.i * 4 + 2] * 255)})`;
          ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
        });
      }

      // 2D HUD Overlay: Family Centroids, Glowing 3D Visual Twin Filaments, Active Ring
      const octx = ovCvs.getContext('2d');
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, w, h);

      // Subtle axes in 2D PCA mode
      if (curLayout === 'pca') {
        octx.font = `500 11px ${theme(fig).mono}`;
        octx.fillStyle = 'rgba(215,226,245,0.55)';
        octx.textAlign = 'right';
        octx.fillText(`PC1 (${(atlas.variance[0] * 100).toFixed(1)}%) →`, w - 16, h / 2 - 8);
        octx.textAlign = 'left';
        octx.fillText(`PC2 (${(atlas.variance[1] * 100).toFixed(1)}%) ↑`, w / 2 + 8, 66);
      }

      // Subtle glowing family labels in 3D Galaxy & PCA
      if (curLayout === 'galaxy' || curLayout === 'pca') {
        octx.font = `600 11px ${theme(fig).sans}`;
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        for (let f = 0; f < 8; f++) {
          let sx = 0, sy = 0, sz = 0;
          for (let k = 0; k < 256; k++) {
            const idx = f * 256 + k;
            sx += curPos[idx * 3]; sy += curPos[idx * 3 + 1]; sz += curPos[idx * 3 + 2];
          }
          sx /= 256; sy /= 256; sz /= 256;
          const cx = mvp[0] * sx + mvp[4] * sy + mvp[8] * sz + mvp[12];
          const cy = mvp[1] * sx + mvp[5] * sy + mvp[9] * sz + mvp[13];
          const cw = mvp[3] * sx + mvp[7] * sy + mvp[11] * sz + mvp[15];
          if (cw > 0.2) {
            const px = (cx / cw * 0.5 + 0.5) * w, py = (0.5 - cy / cw * 0.5) * h;
            octx.fillStyle = 'rgba(9,12,18,0.68)';
            const tw = octx.measureText(atlas.families[f]).width + 12;
            octx.beginPath(); octx.roundRect(px - tw / 2, py - 9, tw, 18, 9); octx.fill();
            octx.strokeStyle = rgba(FAM_COLORS[f], 0.72); octx.lineWidth = 1; octx.stroke();
            octx.fillStyle = '#f2f6fd';
            octx.fillText(atlas.families[f], px, py);
          }
        }
      }

      // Glowing 3D Visual Twin Filaments for pinned (or hovered) specimen
      if (activeFocus >= 0) {
        const p0 = projectPoint(activeFocus, mvp, w, h);
        if (p0) {
          const twins = vd.galaxy.twins[activeFocus];
          twins.forEach(([tIdx, sim1000], rank) => {
            const p1 = projectPoint(tIdx, mvp, w, h);
            if (!p1) return;
            const mx = (p0.x + p1.x) * 0.5;
            const my = (p0.y + p1.y) * 0.5 - Math.min(72, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 0.22);
            octx.beginPath();
            octx.moveTo(p0.x, p0.y);
            octx.quadraticCurveTo(mx, my, p1.x, p1.y);
            octx.strokeStyle = rank === 0 ? 'rgba(251,191,36,0.88)' : 'rgba(96,195,255,0.65)';
            octx.lineWidth = rank === 0 ? 2.1 : 1.35;
            octx.stroke();
            octx.fillStyle = rank === 0 ? '#fbbf24' : '#67c8ff';
            octx.beginPath(); octx.arc(p1.x, p1.y, 4, 0, Math.PI * 2); octx.fill();
          });
          octx.strokeStyle = '#fbbf24';
          octx.lineWidth = 2.2;
          octx.beginPath(); octx.arc(p0.x, p0.y, 13, 0, Math.PI * 2); octx.stroke();
        }
      }

      const showIdx = activeFocus >= 0 ? activeFocus : 0;
      const row = atlas.prompts[Math.floor(showIdx / 8)];
      ui.out.innerHTML =
        `<span><strong>${esc(LAYOUTS[curLayout].label)}</strong> · All 2,048 generated photos in 512-d CLIP space · <span class="teal">86.3% #1</span> / <strong>96.2% top-5</strong></span>` +
        `<span>Active: <strong>${esc(row.scene)}</strong> (seed ${atlas.seeds[showIdx % 8]} · CLIP #${atlas.points[showIdx][2]} · lib ${galCos[showIdx].toFixed(3)})</span>`;
    }

    // Load texture atlas (all-samples.webp) directly into WebGL2 GPU memory
    whenNear(fig, () => loadImage(`${dataPath}/all-samples.webp`).then(img => {
      if (gl) {
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        hasTex = true;
      }
      frame();
    }).catch(() => figureFailed(fig)));

    // Hit testing in screen space
    function pickNearest(clientX, clientY) {
      if (!lastMvp) return -1;
      const r = wrap.getBoundingClientRect();
      const x = clientX - r.left, y = clientY - r.top;
      let best = -1, bestD = 18 ** 2;
      for (let i = 0; i < N; i++) {
        const p = projectPoint(i, lastMvp.mvp, lastMvp.w, lastMvp.h);
        if (!p) continue;
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    // Drag orbit + click pick + wheel zoom
    let drag = false, moved = false, lx = 0, ly = 0, pinch = 0;
    const touches = new Map();
    const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const zoomBy = f => { targetDist = clamp(targetDist * f, 1.05, 5.2); };
    wrap.addEventListener('pointerdown', ev => {
      if (ev.target.closest('button, .pl-obs-card')) return;
      stopTour();
      wrap.setPointerCapture(ev.pointerId);
      touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (touches.size === 2) { drag = false; pinch = spread(); return; }
      drag = true; moved = false; lx = ev.clientX; ly = ev.clientY;
    });
    wrap.addEventListener('pointermove', ev => {
      if (touches.has(ev.pointerId)) touches.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (touches.size === 2) {
        const d = spread();
        if (pinch && d) zoomBy(pinch / d);
        pinch = d;
        return;
      }
      if (drag) {
        const dx = ev.clientX - lx, dy = ev.clientY - ly;
        if (Math.hypot(dx, dy) > 3) moved = true;
        targetYaw -= dx * 0.007;
        targetPitch = clamp(targetPitch + dy * 0.006, -1.25, 1.25);
        lx = ev.clientX; ly = ev.clientY;
        return;
      }
      if (ev.pointerType === 'touch' || pinnedIdx >= 0) return;
      const hit = pickNearest(ev.clientX, ev.clientY);
      if (hit !== hoveredIdx) {
        hoveredIdx = hit;
        renderCard(hit, false);
      }
    });
    wrap.addEventListener('pointerup', ev => {
      if (drag && !moved) {
        const hit = pickNearest(ev.clientX, ev.clientY);
        if (hit >= 0) pinSample(hit);
      }
      drag = false;
      touches.delete(ev.pointerId);
    });
    wrap.addEventListener('pointercancel', ev => { drag = false; touches.delete(ev.pointerId); });
    wrap.addEventListener('wheel', ev => {
      ev.preventDefault();
      stopTour();
      zoomBy(1 + Math.sign(ev.deltaY) * 0.11);
    }, { passive: false });

    all('button[data-h]', hud).forEach(b => {
      b.onclick = () => {
        stopTour();
        const a = b.dataset.h;
        if (a === 'in') zoomBy(0.8);
        else if (a === 'out') zoomBy(1.25);
        else setLayout(curLayout);
      };
    });

    all('button[data-lay]', ui.actions).forEach(b => {
      b.onclick = () => { stopTour(); setLayout(b.dataset.lay); };
    });
    $('button[data-tour]', ui.actions).onclick = () => {
      if (tourIdx >= 0) { stopTour(); return; }
      const tb = $('button[data-tour]', ui.actions);
      tb.textContent = '■ Stop Tour'; tb.setAttribute('aria-pressed', 'true');
      stepTour(0);
    };

    // Run RAF loop smoothly while visible
    let running = false;
    const loop = () => {
      if (!running) return;
      if (!drag && tourIdx < 0 && curLayout !== 'pca' && !reducedMotion) {
        targetYaw += 0.0012;
      }
      frame();
      requestAnimationFrame(loop);
    };
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(entries => {
        const vis = entries[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(loop); }
        else if (!vis) { running = false; }
      }, { threshold: 0.02 }).observe(fig);
    } else {
      running = true; requestAnimationFrame(loop);
    }

    setLens('family');
    frame();

    return {
      mark: idx => { selectedIdx = idx; },
      flyTo: (idx, layout, lens) => {
        stopTour();
        if (layout) setLayout(layout);
        if (lens) setLens(lens);
        pinSample(idx);
        targetDist = 1.95;
      },
      startTour: () => {
        stopTour();
        const tb = $('button[data-tour]', ui.actions);
        tb.textContent = '■ Stop Tour'; tb.setAttribute('aria-pressed', 'true');
        stepTour(0);
      },
      setMode: (layout, lens) => {
        stopTour();
        if (layout) setLayout(layout);
        if (lens) setLens(lens);
      },
    };
  }

  // =========================================================================
  // FIGURE 12A: Interactive Confusion Matrix & ANOVA Decomposition (#pl-retrieval)
  // =========================================================================
  function buildRetrieval(fig, D, dataPath, hub) {
    const { atlas, vd, compression } = D;
    const fams = atlas.families;
    const ui = makeShell(fig, [
      ['teal', 'Diagonal family match (91.5%)'],
      ['red', 'Off-diagonal confusion (click cell to inspect photos)'],
    ], `
      <button type="button" data-v="main" aria-pressed="true">5 Main Factors</button>
      <button type="button" data-v="full" aria-pressed="false">Full 8-Term ANOVA</button>
      <button type="button" data-v="webp" aria-pressed="false">PNG vs WebP Audit</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    const setTile = tileLoader(fig, dataPath);
    const strip = document.createElement('div');
    strip.className = 'pl-strip';
    ui.stage.append(box, strip);

    let rightView = 'main';
    let selR = 5, selC = 0; // Transit -> Street (41) — the Laundromat gravity well!

    function renderConfusionStrip() {
      const key = `${selR}-${selC}`;
      const info = vd.galaxy.confusion_top[key];
      const count = atlas.confusion[selR][selC];
      if (!info || !info.samples.length) {
        const acc = atlas.by_family[selR];
        strip.innerHTML = `<div class="pl-strip-head"><span><strong>${esc(fams[selR])} → ${esc(fams[selC])}</strong> (${count} of 256 images)</span><span>Exact subject Top-1: <strong>${(acc[0] * 100).toFixed(1)}%</strong> · Top-5: <strong>${(acc[1] * 100).toFixed(1)}%</strong> · Click any off-diagonal cell to inspect misclassified photos</span></div>`;
        return;
      }
      const topSummary = info.pairs.slice(0, 3).map(p => `${p.count}× ${p.req.replace(/^an?\s+/i, '')} → ${p.pred.replace(/^an?\s+/i, '')}`).join(' · ');
      strip.innerHTML = `<div class="pl-strip-head"><span><strong>Confusion Drill-Down: ${esc(fams[selR])} → ${esc(fams[selC])} (${count} images)</strong></span><span>${esc(topSummary)}</span></div><div class="pl-strip-grid"></div>`;
      const g = $('.pl-strip-grid', strip);
      const subjects = atlas.prompts.filter((_, i) => i % 4 === 0).map(r => r.scene);
      info.samples.forEach(idx => {
        const row = atlas.prompts[Math.floor(idx / 8)];
        const pt = atlas.points[idx];
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pl-mini-card';
        card.innerHTML = `<div class="mc-img"></div><span class="mc-lbl" title="${esc(row.scene)}">${esc(row.scene.replace(/^an?\s+/i, ''))}</span><span class="mc-val bad">→ ${esc((window.zhT || String)(subjects[pt[3]]).replace(/^an?\s+/i, '').split(' ').slice(0, 2).join(' '))}</span>`;
        setTile($('.mc-img', card), idx);
        card.onclick = () => hub.openSample(idx, { scroll: true });
        g.appendChild(card);
      });
    }

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 760));
      const stacked = w < 640;
      const h = stacked ? 578 : 302;
      const { ctx } = setupCanvas(box, h, 'Confusion matrix of requested and retrieved families, strongest on the diagonal, with its largest error at Transit read as Street, 41 images. ' + (rightView === 'webp'
        ? 'Beside it, top-1 matches are 1,782 on PNG and 1,768 on WebP.'
        : 'Beside it, bars split embedding variance: interactions 52.1%, subject 42.0%, seed 3.7% and camera phrase 2.2%.'));
      ctx.clearRect(0, 0, w, h);

      const matSize = stacked ? Math.min(256, w - 92) : 230;
      const mx = 74, my = 24;
      const cell = matSize / 8;

      ctx.font = `600 11.2px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText('8×8 Family Confusion Matrix (256/row)', mx, my - 10);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const val = atlas.confusion[r][c];
          const x = mx + c * cell, y = my + r * cell;
          if (r === c) {
            ctx.fillStyle = mixHex('#e8f4f0', '#0e7c62', clamp((val - 160) / 96, 0.15, 1));
          } else if (val > 0) {
            ctx.fillStyle = mixHex('#fdf2ec', '#c53626', clamp(val / 42, 0.14, 1));
          } else {
            ctx.fillStyle = C.subtle;
          }
          ctx.fillRect(x + 0.6, y + 0.6, cell - 1.2, cell - 1.2);
          if (val > 0) {
            ctx.font = `${r === c || val >= 10 ? 600 : 400} 11px ${C.mono}`;
            ctx.fillStyle = (r === c && val > 210) || (r !== c && val >= 22) ? '#ffffff' : C.fg;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(val), x + cell / 2, y + cell / 2);
          }
        }
      }
      // Selected cell ring
      ctx.strokeStyle = C.blue; ctx.lineWidth = 2.2;
      ctx.strokeRect(mx + selC * cell + 0.5, my + selR * cell + 0.5, cell - 1, cell - 1);

      // Row & Col labels
      ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      fams.forEach((f, r) => ctx.fillText(f, mx - 7, my + (r + 0.5) * cell));
      ctx.textAlign = 'center';
      fams.forEach((f, c) => {
        ctx.save();
        ctx.translate(mx + (c + 0.5) * cell, my + matSize + 10);
        ctx.rotate(-0.62);
        ctx.textAlign = 'right';
        ctx.fillText(f, 0, 0);
        ctx.restore();
      });

      // Right Panel: Variance Decomposition or PNG/WebP Audit
      const rx = stacked ? 16 : mx + matSize + 36;
      const ry = stacked ? my + matSize + 76 : my;
      const rw = stacked ? w - 32 : w - rx - 16;

      if (rightView === 'webp') {
        ctx.font = `600 11.4px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText('Lossless PNG vs. Gallery WebP Retrieval Sensitivity', rx, ry - 10, rw);
        const rows = [
          { lbl: 'Top-1 exact subject (PNG)', v: compression.top1, tot: 2048, col: C.blue },
          { lbl: 'Top-1 exact subject (WebP)', v: 1768, tot: 2048, col: C.teal },
          { lbl: 'Top-5 subject match (PNG)', v: compression.top5, tot: 2048, col: C.blue },
          { lbl: 'Top-5 subject match (WebP)', v: 1970, tot: 2048, col: C.teal },
        ];
        rows.forEach((item, i) => {
          const y = ry + 14 + i * 44;
          const pct = (100 * item.v / item.tot);
          ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left';
          ctx.fillText(item.lbl, rx, y);
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'right';
          ctx.fillText(`${fmtInt(item.v)} (${pct.toFixed(1)}%)`, rx + rw, y);
          ctx.fillStyle = C.subtle; ctx.fillRect(rx, y + 7, rw, 11);
          ctx.fillStyle = item.col; ctx.fillRect(rx, y + 7, (pct / 100) * rw, 11);
        });
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.amber; ctx.textAlign = 'left';
        const flips = `${compression.changed_first_choice} single-image rank-1 flips`;
        const paired = `median paired cosine ${compression.median_paired_cosine.toFixed(4)}`;
        if (ctx.measureText(`${flips} · ${paired}`).width <= rw) {
          ctx.fillText(`${flips} · ${paired}`, rx, ry + 206);
        } else {
          ctx.fillText(flips, rx, ry + 202);
          ctx.fillText(paired, rx, ry + 218);
        }
      } else {
        const vp = atlas.variance_partition; // [between_fam, within_fam, camera, seed, interactions]
        const inter = atlas.interactions;
        const bars = rightView === 'main'
          ? [
            ['Interactions (all combos)', vp[4] * 100, C.purple],
            ['Subject within family', vp[1] * 100, C.blue],
            ['Between 8 families', vp[0] * 100, C.teal],
            ['Seed main effect', vp[3] * 100, C.amber],
            ['Camera phrase main effect', vp[2] * 100, C.red],
          ]
          : [
            ['Subject × Camera × Seed', inter.three_way * 100, C.purple],
            ['Subject within family', vp[1] * 100, C.blue],
            ['Subject × Seed interaction', inter.subject_seed * 100, '#c026d3'],
            ['Between 8 families', vp[0] * 100, C.teal],
            ['Subject × Camera', inter.subject_camera * 100, '#0ea5e9'],
            ['Seed main effect', vp[3] * 100, C.amber],
            ['Camera phrase main effect', vp[2] * 100, C.red],
            ['Camera × Seed', inter.camera_seed * 100, C.slate],
          ];
        ctx.font = `600 11.4px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.fillText(rightView === 'main' ? '512-d Embedding Variance Partition (100%)' : 'Full 8-Term Factorial ANOVA Decomposition', rx, ry - 10);

        const maxP = Math.max(...bars.map(b => b[1]));
        const stepY = rightView === 'main' ? 42 : 28;
        bars.forEach(([lbl, pct, col], i) => {
          const y = ry + 10 + i * stepY;
          const bw = ((rw - 56) * pct) / maxP;
          ctx.font = `500 11px ${C.sans}`;
          ctx.fillStyle = C.fg2; ctx.textAlign = 'left';
          ctx.fillText(lbl, rx, y + 6);
          ctx.fillStyle = C.subtle;
          ctx.fillRect(rx, y + 11, rw - 48, rightView === 'main' ? 12 : 9);
          ctx.fillStyle = col;
          ctx.fillRect(rx, y + 11, Math.max(3, bw), rightView === 'main' ? 12 : 9);
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
          ctx.fillText(`${pct.toFixed(1)}%`, rx + Math.max(3, bw) + 6, y + (rightView === 'main' ? 20 : 18));
        });
      }

      box._mat = { mx, my, matSize, cell };
      ui.out.innerHTML =
        `<span><strong>${esc(fams[selR])} → ${esc(fams[selC])}:</strong> <strong>${atlas.confusion[selR][selC]}</strong> of 256 renders · Overall family Top-1 <strong>${(atlas.family_top1 * 100).toFixed(1)}%</strong> · Exact subject <strong>86.3%</strong></span>` +
        `<span>Interactions explain <span class="purple">52.1%</span> of 512-d variance (Subject × Seed alone = <strong>18.0%</strong>)</span>`;
    }

    box.addEventListener('click', ev => {
      if (!box._mat) return;
      const cvs = $('canvas.pl-main-cvs', box);
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left, y = ev.clientY - r.top;
      const m = box._mat;
      if (x >= m.mx && x <= m.mx + m.matSize && y >= m.my && y <= m.my + m.matSize) {
        selC = clamp(Math.floor((x - m.mx) / m.cell), 0, 7);
        selR = clamp(Math.floor((y - m.my) / m.cell), 0, 7);
        draw();
        renderConfusionStrip();
      }
    });

    all('button[data-v]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        rightView = btn.dataset.v;
        all('button[data-v]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });

    observeWidth(box, draw);
    draw();
    renderConfusionStrip();
    return {
      selectCell: (r, c, rv) => {
        selR = clamp(r, 0, 7); selC = clamp(c, 0, 7);
        if (rv) { rightView = rv; all('button[data-v]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === rightView))); }
        draw(); renderConfusionStrip();
      },
    };
  }

  // =========================================================================
  // FIGURE 12B: Novelty vs Memorization CDF & Specimen Strip (#pl-neighbors)
  // =========================================================================
  function buildNeighbors(fig, D, dataPath, hub) {
    const { atlas, neighbors, vd } = D;
    const NC = vd.neighbors_cdf;
    const ui = makeShell(fig, [
      ['blue', 'Generated → Closest real crop (median 0.798)'],
      ['amber', 'Real crop → Distinct real crop (median 0.935)'],
      ['red', 'Max generated: #1204 Piano (0.916)'],
    ], `
      <button type="button" data-mode="cdf" aria-pressed="true">Cumulative CDF</button>
      <button type="button" data-mode="pdf" aria-pressed="false">Density Overlap</button>
      <button type="button" data-mode="fam" aria-pressed="false">By 8 Families</button>
    `);

    const box = document.createElement('div');
    box.className = 'pl-canvas-box';
    const setTile = tileLoader(fig, dataPath);
    const strip = document.createElement('div');
    strip.className = 'pl-strip';
    ui.stage.append(box, strip);

    let mode = 'cdf';
    let stripKind = 'closest'; // 'closest' | 'novel'
    let thresh = 0.85;

    function renderSpecimenStrip() {
      const list = stripKind === 'closest' ? vd.galaxy.top_closest.slice(0, 8) : vd.galaxy.top_novel.slice(0, 8);
      strip.innerHTML = `
        <div class="pl-strip-head">
          <span><strong>${stripKind === 'closest' ? 'Top 8 Closest Generated Outputs to Real Archive' : 'Top 8 Most Distant / Novel Generated Outputs'}</strong></span>
          <span class="pl-actions pills">
            <button type="button" data-sk="closest" aria-pressed="${stripKind === 'closest'}">Closest (0.916 ↓)</button>
            <button type="button" data-sk="novel" aria-pressed="${stripKind === 'novel'}">Most novel (0.649 ↑)</button>
          </span>
        </div>
        <div class="pl-strip-grid"></div>
      `;
      all('button[data-sk]', strip).forEach(b => {
        b.onclick = () => { stripKind = b.dataset.sk; renderSpecimenStrip(); };
      });
      const g = $('.pl-strip-grid', strip);
      list.forEach(([idx, cos]) => {
        const row = atlas.prompts[Math.floor(idx / 8)];
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'pl-mini-card';
        card.innerHTML = `<div class="mc-img"></div><span class="mc-lbl" title="${esc(row.scene)}">${esc(row.scene.replace(/^an?\s+/i, ''))}</span><span class="mc-val ${cos > 0.90 ? 'warn' : ''}">${cos.toFixed(3)} cos</span>`;
        setTile($('.mc-img', card), idx);
        card.onclick = () => hub.openSample(idx, { scroll: true });
        g.appendChild(card);
      });
    }

    function interpAt(xs, ys, x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
      const idx = Math.floor(((x - xs[0]) / (xs[xs.length - 1] - xs[0])) * (xs.length - 1));
      const t = (x - xs[idx]) / (xs[idx + 1] - xs[idx]);
      return lerp(ys[idx], ys[idx + 1], clamp(t, 0, 1));
    }

    function draw() {
      const C = theme(fig);
      const w = Math.max(300, Math.round(box.getBoundingClientRect().width || 760));
      const h = 278;
      const { ctx } = setupCanvas(box, h, mode === 'fam'
        ? 'Box plots of nearest training-photo similarity for eight families. Every family median is below the real-photo median of 0.935.'
        : 'Two distributions of nearest-photo similarity. Generated images have a median of 0.798 and a maximum of 0.916. Real photos have a median of 0.935.');
      ctx.clearRect(0, 0, w, h);

      if (mode === 'fam') {
        const narrow = w < 560;
        const padL = 82, padR = 58, padT = 40, padB = 34;
        const plotW = w - padL - padR, plotH = h - padT - padB;
        const xOf = v => padL + ((clamp(v, 0.62, 0.98) - 0.62) / 0.36) * plotW;

        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        (narrow ? [0.65, 0.75, 0.85, 0.95] : [0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95]).forEach(v => {
          const x = Math.round(xOf(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + plotH); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
          ctx.fillText(v.toFixed(2), x, padT + plotH + 15);
        });
        // Real-to-real median benchmark
        const rx = xOf(0.9355);
        ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = C.amber; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(rx, padT); ctx.lineTo(rx, padT + plotH); ctx.stroke();
        ctx.restore();
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.amber; ctx.textAlign = narrow ? 'right' : 'center';
        ctx.fillText('Real→Real 0.935', narrow ? rx + 6 : rx, padT - 7);
        ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
        ctx.fillText('median', w - 4, padT - 7);

        const fams = [...vd.galaxy.family_neighbors].sort((a, b) => b.p50 - a.p50);
        const rowH = plotH / fams.length;
        fams.forEach((f, i) => {
          const cy = padT + (i + 0.5) * rowH;
          const origIdx = atlas.families.indexOf(f.family);
          const col = FAM_COLORS[origIdx];
          ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(f.family, padL - 10, cy);
          // p10-p90 whisker
          ctx.strokeStyle = rgba(col, 0.48); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(xOf(f.p10), cy); ctx.lineTo(xOf(f.p90), cy); ctx.stroke();
          // p25-p75 box
          ctx.fillStyle = rgba(col, 0.28);
          ctx.fillRect(xOf(f.p25), cy - 6, xOf(f.p75) - xOf(f.p25), 12);
          ctx.strokeStyle = col; ctx.lineWidth = 1.4;
          ctx.strokeRect(xOf(f.p25), cy - 6, xOf(f.p75) - xOf(f.p25), 12);
          // Median dot + max pip
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(xOf(f.p50), cy, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.red;
          ctx.beginPath(); ctx.arc(xOf(f.max), cy, 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(f.p50.toFixed(3), w - 4, cy);
        });
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(fit(ctx, w - 12, 'Nearest Training-Photo Cosine by Family (p10–p90, IQR, median, max)', 'Nearest Training-Photo Cosine by Family'), narrow ? 4 : padL, 13);
        ui.out.innerHTML =
          `<span><strong>Highest family median:</strong> ${esc(fams[0].family)} (<strong>${fams[0].p50.toFixed(3)}</strong>) · <strong>Most novel family:</strong> ${esc(fams[fams.length - 1].family)} (<strong>${fams[fams.length - 1].p50.toFixed(3)}</strong>)</span>` +
          `<span><strong>0</strong> exact pixel matches across all 24,068 distinct training crops</span>`;
        return;
      }

      const padL = 48, padR = 20, padT = 24, padB = 36;
      const plotW = w - padL - padR, plotH = h - padT - padB;
      const xOf = v => padL + ((clamp(v, 0.52, 1.0) - 0.52) / 0.48) * plotW;

      let drawMargin = () => {};
      if (mode === 'pdf') {
        const maxY = Math.ceil(Math.max(...NC.real_pdf, ...NC.gen_pdf) / 5) * 5;
        const yOf = v => padT + plotH - (v / maxY) * plotH;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        for (let g = 0; g <= 4; g++) {
          const val = (maxY * g) / 4;
          const y = Math.round(yOf(val)) + 0.5;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(`${val.toFixed(0)}%`, padL - 6, y + 3);
        }
        const drawArea = (vals, col) => {
          ctx.beginPath();
          ctx.moveTo(xOf(NC.pdf_edges[0]), yOf(0));
          vals.forEach((v, i) => {
            const cx = (NC.pdf_edges[i] + NC.pdf_edges[i + 1]) * 0.5;
            ctx.lineTo(xOf(cx), yOf(v));
          });
          ctx.lineTo(xOf(NC.pdf_edges[NC.pdf_edges.length - 1]), yOf(0));
          ctx.closePath();
          ctx.fillStyle = rgba(col, 0.22); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
        };
        drawArea(NC.real_pdf, C.amber);
        drawArea(NC.gen_pdf, C.blue);
      } else {
        const yOf = v => padT + plotH - (v / 100) * plotH;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 25, 50, 75, 100].forEach(v => {
          const y = Math.round(yOf(v)) + 0.5;
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
          ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(`${v}%`, padL - 6, y + 3);
        });
        // Shaded novelty gap ribbon between the two CDFs
        ctx.beginPath();
        NC.xs.forEach((x, i) => { if (i === 0) ctx.moveTo(xOf(x), yOf(NC.gen_cdf[i])); else ctx.lineTo(xOf(x), yOf(NC.gen_cdf[i])); });
        for (let i = NC.xs.length - 1; i >= 0; i--) ctx.lineTo(xOf(NC.xs[i]), yOf(NC.real_cdf[i]));
        ctx.closePath();
        ctx.fillStyle = rgba(C.blue, 0.08);
        ctx.fill();

        const drawCurve = (ys, col) => {
          ctx.beginPath();
          NC.xs.forEach((x, i) => { if (i === 0) ctx.moveTo(xOf(x), yOf(ys[i])); else ctx.lineTo(xOf(x), yOf(ys[i])); });
          ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
        };
        drawCurve(NC.real_cdf, C.amber);
        drawCurve(NC.gen_cdf, C.blue);

        // Median horizontal 50% bridge
        const gx50 = xOf(0.7976), rx50 = xOf(0.9355), y50 = yOf(50);
        ctx.strokeStyle = C.fg; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(gx50, y50); ctx.lineTo(rx50, y50); ctx.stroke();
        drawMargin = () => {
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'center';
          const mid = (gx50 + rx50) / 2;
          const margin = fit(ctx, 2 * (w - 6 - mid), '−0.138 median novelty margin', 'medians −0.138');
          ctx.lineWidth = 4; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
          ctx.strokeText(margin, mid, y50 - 7);
          ctx.fillText(margin, mid, y50 - 7);
        };
      }

      // Max generated landmark pin (0.9163) with clean halo
      const mx = xOf(0.9163);
      ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = C.red; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(mx, padT); ctx.lineTo(mx, padT + plotH); ctx.stroke();
      ctx.restore();

      // Interactive threshold scrubber
      const tx = xOf(thresh);
      ctx.strokeStyle = rgba(C.fg, 0.55); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tx, padT); ctx.lineTo(tx, padT + plotH); ctx.stroke();

      // Labels go over the vertical lines that cross them
      drawMargin();
      ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'right';
      ctx.lineWidth = 3.5; ctx.strokeStyle = C.bg; ctx.lineJoin = 'round';
      ctx.strokeText('Max gen: 0.916 (#1204)', mx - 6, padT + 22);
      ctx.fillStyle = C.red;
      ctx.fillText('Max gen: 0.916 (#1204)', mx - 6, padT + 22);

      ctx.font = `400 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center';
      [0.55, 0.65, 0.75, 0.85, 0.95, ...(w < 560 ? [] : [1.0])].forEach(v => ctx.fillText(v.toFixed(2), xOf(v), padT + plotH + 15));
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left';
      ctx.fillText(mode === 'cdf'
        ? fit(ctx, plotW, 'Cumulative share with nearest training-photo similarity ≤ x (scrub to inspect)', 'Share with nearest-photo similarity ≤ x', 'Share at or below similarity x')
        : fit(ctx, plotW, 'Nearest training-photo cosine density (Generated vs. Real Library)', 'Nearest training-photo cosine density'), padL, padT - 9);

      const gShare = interpAt(NC.xs, NC.gen_cdf, thresh);
      const rShare = interpAt(NC.xs, NC.real_cdf, thresh);
      ui.out.innerHTML =
        `<span><strong>Threshold cos ≤ ${thresh.toFixed(3)}:</strong> <span class="blue">${gShare.toFixed(1)}%</span> of generated outputs (${(100 - gShare).toFixed(1)}% above) vs. <span class="amber">${rShare.toFixed(1)}%</span> of real crops (${(100 - rShare).toFixed(1)}% above)</span>` +
        `<span>Exact RGB pixel matches against 24,068 distinct training crops: <strong class="teal">0</strong></span>`;
      box._cdf = { padL, plotW };
    }

    const inspect = ev => {
      if (mode === 'fam' || !box._cdf) return;
      const cvs = $('canvas.pl-main-cvs', box);
      const r = cvs.getBoundingClientRect();
      const x = ev.clientX - r.left;
      if (x >= box._cdf.padL && x <= box._cdf.padL + box._cdf.plotW) {
        thresh = clamp(0.52 + ((x - box._cdf.padL) / box._cdf.plotW) * 0.48, 0.52, 1.0);
        draw();
      }
    };
    box.addEventListener('pointermove', inspect);
    box.addEventListener('pointerdown', inspect);

    all('button[data-mode]', ui.actions).forEach(btn => {
      btn.onclick = () => {
        mode = btn.dataset.mode;
        all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        draw();
      };
    });

    observeWidth(box, draw);
    draw();
    renderSpecimenStrip();
    return {
      setMode: m => { mode = m; all('button[data-mode]', ui.actions).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); draw(); },
    };
  }

  // =========================================================================
  // BOOTSTRAP & CROSS-FIGURE STORY TRIGGER HUB
  // =========================================================================
  async function readJSON(name) {
    const res = await fetch(`${DATA_PATH}/${name}`);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${name}`);
    return res.json();
  }

  async function init() {
    const [atlas, vd, measurements, spectra, neighbors, trace, timeline, weights, compression] = await Promise.all([
      readJSON('atlas.json'),
      readJSON('visual-data.json'),
      readJSON('measurements.json'),
      readJSON('spectra.json'),
      readJSON('neighbors.json'),
      readJSON('trace-analysis.json'),
      readJSON('timeline.json'),
      readJSON('weights.json'),
      readJSON('compression.json'),
    ]);
    const D = { atlas, vd, measurements, spectra, neighbors, trace, timeline, weights, compression };

    const apis = {};
    const hub = {
      syncSample(idx) {
        if (apis.wall) apis.wall.mark(idx);
        if (apis.galaxy) apis.galaxy.mark(idx);
      },
      openSample(idx, opts = {}) {
        if (apis.gallery) apis.gallery.choose(idx, opts);
        this.syncSample(idx);
        if (opts.scroll) {
          const g = document.getElementById('pl-gallery');
          if (g) g.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      },
      flyToGalaxy(idx) {
        const m = document.getElementById('pl-map');
        if (m) m.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        if (apis.galaxy) apis.galaxy.flyTo(idx);
      },
    };

    const byId = id => document.getElementById(id);
    // One at a time, so the page stays responsive while thirteen figures are built.
    await window.inTurns([
      () => { if (byId('pl-hero')) apis.hero = C0.buildHero(byId('pl-hero'), D, DATA_PATH); },
      () => { if (byId('pl-wall')) apis.wall = C0.buildWall(byId('pl-wall'), D, DATA_PATH, hub); },
      () => { if (byId('pl-gallery')) apis.gallery = C0.buildGallery(byId('pl-gallery'), D, DATA_PATH, hub); },
      () => { if (byId('pl-noise')) apis.noise = C0.buildNoiseLab(byId('pl-noise'), D, DATA_PATH, hub); },
      () => { if (byId('pl-data')) apis.data = C0.buildDatasetLab(byId('pl-data'), D); },
      () => { if (byId('pl-timeline')) apis.timeline = C0.buildTimeline(byId('pl-timeline'), D); },
      () => { if (byId('pl-flow')) apis.flow = buildArchitecture(byId('pl-flow'), D); },
      () => { if (byId('pl-spectrum')) apis.spectrum = buildSpectrum(byId('pl-spectrum'), D); },
      () => { if (byId('pl-loss')) apis.loss = buildLossLab(byId('pl-loss'), D); },
      () => { if (byId('pl-trace')) apis.trace = buildTracePair(byId('pl-trace'), byId('pl-flow-chart'), D, DATA_PATH); },
      () => { if (byId('pl-map')) apis.galaxy = buildGalaxy(byId('pl-map'), D, DATA_PATH, hub); },
      () => { if (byId('pl-retrieval')) apis.retrieval = buildRetrieval(byId('pl-retrieval'), D, DATA_PATH, hub); },
      () => { if (byId('pl-neighbors')) apis.neighbors = buildNeighbors(byId('pl-neighbors'), D, DATA_PATH, hub); },
    ], build => build());

    // Honor URL ?sample=N deep link
    const params = new URLSearchParams(location.search);
    const fromLink = Number(params.get('sample'));
    if (params.has('sample') && Number.isInteger(fromLink) && fromLink >= 0 && fromLink < 2048) {
      hub.openSample(fromLink, { scroll: false });
    }

    // Wire [data-open-sample] links (backward-compatible with existing post links!)
    all('[data-open-sample]').forEach(a => {
      a.addEventListener('click', ev => {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
        ev.preventDefault();
        const opts = { scroll: true };
        if (a.dataset.openMode) opts.mode = a.dataset.openMode;
        hub.openSample(Number(a.dataset.openSample), opts);
      });
    });

    // Wire inline story trigger links <a class="act" href="#..." data-do="...">
    const actionsMap = {
      'hero-floating': () => apis.hero && apis.hero.select(0),
      'hero-dog': () => apis.hero && apis.hero.select(10),
      'hero-noodles': () => apis.hero && apis.hero.select(11),
      'wall-misses': () => apis.wall && apis.wall.setLens('misses'),
      'wall-seed-10': () => apis.wall && apis.wall.setLens('seed', 1),
      'wall-library': () => apis.wall && apis.wall.setLens('library'),
      'noise-edges': () => apis.noise && apis.noise.select('sign', 'edges'),
      'noise-frame': () => apis.noise && apis.noise.select('frame', 'curtain'),
      'noise-gate': () => apis.noise && apis.noise.select('gate', 'curtain'),
      'data-census': () => apis.data && apis.data.setTab('census'),
      'data-p10': () => apis.data && apis.data.inspectCrop(57),
      'timeline-overlap': () => apis.timeline && apis.timeline.setZoom('overlap'),
      'timeline-restart': () => apis.timeline && apis.timeline.setZoom('restart'),
      'flow-split': () => apis.flow && apis.flow.setMode('split'),
      'flow-dit': () => apis.flow && apis.flow.selectId('dit'),
      'spec-3d': () => apis.spectrum && apis.spectrum.focus(33, 6, '3d'),
      'spec-j30': () => apis.spectrum && apis.spectrum.focus(33, 6, '2d'),
      'loss-bf16': () => apis.loss && apis.loss.setMode('bf16'),
      'loss-replay': () => apis.loss && apis.loss.setMode('replay'),
      'trace-train': () => apis.trace && apis.trace.jump(5, 12, 'wipe'),
      'trace-cat': () => apis.trace && apis.trace.jump(3, 12, 'wipe'),
      'trace-diff': () => apis.trace && apis.trace.jump(5, 12, 'diff'),
      'galaxy-tour': () => apis.galaxy && apis.galaxy.startTour(),
      'galaxy-cube': () => apis.galaxy && apis.galaxy.setMode('cube', 'seed'),
      'galaxy-shell': () => apis.galaxy && apis.galaxy.flyTo(1204, 'shell', 'library'),
      'galaxy-gate': () => apis.galaxy && apis.galaxy.flyTo(1376, 'galaxy', 'rank'),
      'ret-transit': () => apis.retrieval && apis.retrieval.selectCell(5, 0, 'full'),
      'ret-webp': () => apis.retrieval && apis.retrieval.selectCell(5, 0, 'webp'),
      'nbr-families': () => apis.neighbors && apis.neighbors.setMode('fam'),
    };
    doLink = name => { if (actionsMap[name]) actionsMap[name](); };
    if (early) doLink(early);
  }

  // A link pressed before the data is here still goes to its figure, and does its job once the figure can.
  let doLink = null, early = '';
  all('a.act[data-do]').forEach(a => {
    a.addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      const el = document.getElementById((a.getAttribute('href') || '').slice(1));
      if (!el) return;
      ev.preventDefault();
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      if (doLink) doLink(a.dataset.do); else early = a.dataset.do;
    });
  });

  init().catch(err => {
    console.error('Photo-LoRA visualization init error:', err);
    all('figure.pl:not(.ready)').forEach(figureFailed);
  });
})();

// "Which one has seen my photos?", the first figure. The finished pictures come in one small sheet (pairs.webp, cut from
// the trace strips by _tools/photo-finetune/pairs.py); the strips with all 13 states load only when the slider is used.
(function () {
  'use strict';
  const fig = document.getElementById('pl-pair');
  if (!fig) return;
  const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => zh ? cn : en;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const src = fig.dataset.src, body = fig.querySelector('.plp-body');
  // column in the sheet, index of the prompt, and whether the trained model is shown on the left
  const PAIRS = [
    [5, 160, 1, 'a train winding around a bend', '正在过弯的火车'], [3, 96, 0, 'a black cat on a windowsill', '窗台上的黑猫'],
    [0, 0, 0, 'a red bicycle beside a brick wall', '砖墙边的红色自行车'], [1, 32, 1, 'a mountain lake edged with pines', '松林环绕的山间湖泊'],
    [4, 128, 0, 'a reading chair beside a lamp', '台灯旁的阅读椅'], [2, 64, 1, 'a bowl of noodles with scallions', '撒了葱花的一碗面'],
    [6, 192, 1, 'a scratched brass key on slate', '石板上有划痕的黄铜钥匙'], [7, 224, 0, 'a cyclist rounding a bend', '正在过弯的骑行者'],
  ];
  const load = url => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error(url)); i.src = url; });
  const strips = new Map();
  const strip = id => { if (!strips.has(id)) { const p = Promise.all(['base', 'lora'].map(k => load(`${src}/traces/${k}-${id}.webp`))); p.catch(() => strips.delete(id)); strips.set(id, p); } return strips.get(id); };

  load(`${src}/pairs.webp`).then(sheet => {
    let at = 0, done = false, step = 12, right = 0, turn = 0, moved = false; // moved: the slider has been used on this pair
    const ask = el('p', 'plp-prompt'), two = el('div', 'plp-two');
    const panes = [0, 1].map(side => {
      const b = el('button', 'plp-pane'), c = el('canvas'), t = el('span', 'plp-name');
      b.type = 'button'; c.width = c.height = 512; c.setAttribute('aria-hidden', 'true'); b.append(c, t);
      b.addEventListener('click', () => answer(side)); two.append(b); return { b, c, t };
    });
    const say = el('p', 'q-say'); say.setAttribute('role', 'status');
    const slide = el('label', 'q-slide'), range = el('input');
    range.type = 'range'; range.min = 0; range.max = 12; range.value = 12;
    slide.append(el('span', '', L('Noise', '噪声')), range, el('span', '', L('Picture', '图片')));
    const bar = el('div', 'q-bar'), next = el('button', 'q-go'), score = el('span', 'q-label');
    next.type = 'button'; bar.append(next, score);
    body.replaceChildren(ask, two, say, slide, bar);

    const trained = side => (side === 0) === !!PAIRS[at][2];
    async function draw() {
      const mine = ++turn, [col, id] = PAIRS[at], k = step;
      let from = null;
      if (k < 12) {
        try { from = await strip(id); } catch (e) { if (mine === turn) say.textContent = L('The steps could not load. Move the slider to try again.', '中间步骤没能加载。再拖一下滑块试试。'); return; }
        if (mine !== turn) return;
      }
      panes.forEach((p, side) => {
        const g = p.c.getContext('2d'), row = trained(side) ? 1 : 0;
        if (from) g.drawImage(from[row], k * 256, 0, 256, 256, 0, 0, 512, 512); else g.drawImage(sheet, col * 256, row * 256, 256, 256, 0, 0, 512, 512);
      });
      if (!done || !moved) return;
      if (k === 0) say.textContent = L('Before the first step. Both sides are the same noise.', '还没开始的时候，两边是同一片噪声。');
      else say.textContent = k < 12 ? L(`After step ${k} of 12.`, `走完第 ${k} 步，共 12 步。`) : L('After the last step, the finished pictures.', '走完最后一步，就是成图。');
    }
    function show() {
      const p = PAIRS[at];
      ask.textContent = L(`“a photograph of ${p[3]}, eye-level framing in soft overcast light”`, `“一张照片：${p[4]}，平视取景，阴天柔光”`);
      panes.forEach((x, side) => {
        x.b.disabled = done; x.b.classList.toggle('mine', done && trained(side));
        x.t.textContent = done ? (trained(side) ? L('Trained on my photos', '用我的照片训练过') : L('Never saw them', '没看过我的照片')) : side ? L('The right one', '右边这张') : L('The left one', '左边这张');
      });
      slide.style.visibility = done ? '' : 'hidden'; next.style.visibility = done ? '' : 'hidden';
      next.textContent = at + 1 < PAIRS.length ? L('Next pair', '下一对') : L('Start again', '从头再来');
      const n = at + (done ? 1 : 0); score.textContent = n ? L(`${right} of ${n} right`, `猜对 ${right} / ${n}`) : '';
      if (!done) say.textContent = L('Which one comes from the model that has seen my photos? Tap it.', '哪一张出自看过我照片的模型？点它。');
      draw();
    }
    function answer(side) {
      if (done) return;
      const ok = trained(side), left = trained(0);
      done = true; if (ok) right++;
      show();
      say.textContent = L(`${ok ? 'Right' : 'No'}, the ${left ? 'left' : 'right'} one has seen my photos. Drag the slider back to the noise that both started from.`, `${ok ? '对了' : '不对'}，${left ? '左' : '右'}边这张出自看过我照片的模型。把滑块拖回去，看看两边共同的起点。`);
      next.focus({ preventScroll: true });
    }
    range.addEventListener('input', () => { step = Number(range.value); moved = true; range.setAttribute('aria-valuetext', L(`step ${step} of 12`, `第 ${step} 步，共 12 步`)); draw(); });
    next.addEventListener('click', () => {
      if (at + 1 < PAIRS.length) at++; else at = right = 0;
      done = moved = false; step = 12; range.value = 12; show(); panes[0].b.focus({ preventScroll: true });
    });
    fig.classList.add('ready');
    show();
  }).catch(err => { console.error(err); window.figureFailed(fig); });
})();
