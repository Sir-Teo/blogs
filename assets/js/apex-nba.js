/* The figures of "Predicting every NBA game before Vegas closes" (APEX-NBA).
   Pure HiDPI Canvas, 3D orbital projection, spring-animated 240-min simplex bars,
   16-branch 2^q scenario rug, CLV order-flow tape, Bézier survival streams,
   and royal-gold LeBron (★) thread — zero third-party libraries. */
(function () {
  'use strict';

  const ROOT_IDS = ['apex-call', 'apex-backtest', 'apex-kalman', 'apex-lab', 'apex-playoffs', 'apex-title'];
  if (!document.getElementById(ROOT_IDS[0])) return;

  // ----------------------------------------------------------------- helpers
  const $ = (s, e = document) => e.querySelector(s);
  const all = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sgn = (v, d = 1) => (v == null || Number.isNaN(v)) ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Number(v)).toFixed(d)}`;
  const fmtSpread = (homeMargin, homeAb, awayAb) => {
    const sp = -homeMargin;
    if (Math.abs(sp) < 0.05) return 'PK';
    return sp < 0 ? `${homeAb} −${Math.abs(sp).toFixed(1)}` : `${awayAb} −${Math.abs(sp).toFixed(1)}`;
  };
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
  const POINT = touch ? 'tap' : 'hover';

  const files = {}; // two figures can read the same file
  function loadJSON(url) {
    return files[url] || (files[url] = fetch(url).then(res => {
      if (!res.ok) throw new Error(`${res.status} for ${url}`);
      return res.json();
    }));
  }

  // Hover with a mouse; tap or drag sideways with a finger, where the last
  // reading stays up after the finger lifts.
  function onInspect(canvas, inspect, clear) {
    canvas.addEventListener('pointermove', inspect);
    canvas.addEventListener('pointerdown', inspect);
    canvas.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') clear(); });
  }

  // Read the new readout aloud after a button, link or canvas press, but not
  // while the pointer is only moving.
  function announce(fig) {
    const status = $('.ax-status', fig), readout = $('.ax-readout', fig);
    if (!status || !readout) return;
    clearTimeout(status.timer);
    status.timer = setTimeout(() => { status.textContent = readout.textContent.replace(/\s+/g, ' ').trim(); }, 400);
  }

  function theme(fig) {
    const cs = getComputedStyle(fig);
    const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
    return {
      bg: get('--bg', '#ffffff'),
      subtle: get('--subtle', '#f3f3f2'),
      fg: get('--fg', '#282828'),
      fg2: get('--fg-2', '#504945'),
      fg3: get('--fg-3', '#676767'),
      line: get('--line', '#e6e5e3'),
      line2: get('--line-2', '#cfcecb'),
      blue: get('--a-blue', '#0155bf'),
      teal: get('--a-teal', '#087353'),
      amber: get('--a-amber', '#8a5700'),
      gold: get('--a-gold', '#8a5700'),
      red: get('--a-red', '#ad2111'),
      slate: get('--a-slate', '#647080'),
      purple: get('--a-purple', '#6d52b3'),
      sans: get('--font-sans', 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'),
      mono: get('--font-mono', '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'),
    };
  }

  function rgba(hex, a) {
    if (!hex || !hex.startsWith('#')) return hex || `rgba(40,40,40,${a})`;
    const h = hex.length === 4
      ? [parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16), parseInt(hex[3] + hex[3], 16)]
      : [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    return `rgba(${h[0]},${h[1]},${h[2]},${a})`;
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawGoldDiamond(ctx, x, y, r, C, active = false) {
    ctx.beginPath();
    ctx.arc(x, y, r + (active ? 5.2 : 3.4), 0, Math.PI * 2);
    if (active) { ctx.fillStyle = rgba(C.gold, 0.16); ctx.fill(); }
    ctx.strokeStyle = rgba(C.gold, active ? 0.72 : 0.45);
    ctx.lineWidth = active ? 1.4 : 1.05;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.2);
    ctx.lineTo(x + r * 1.12, y);
    ctx.lineTo(x, y + r * 1.2);
    ctx.lineTo(x - r * 1.12, y);
    ctx.closePath();
    ctx.fillStyle = C.gold;
    ctx.fill();
    ctx.strokeStyle = C.bg;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  function drawSphere3D(ctx, x, y, r, baseCol, bgCol, alpha = 0.92, ring = false) {
    const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, rgba(baseCol, Math.min(1, alpha + 0.06)));
    g.addColorStop(1, rgba(baseCol, alpha * 0.82));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    if (ring) {
      ctx.strokeStyle = bgCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  function haloText(ctx, text, x, y, fill, bg, align = 'left', baseline = 'middle', font = null) {
    if (font) ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = bg;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  // ----------------------------------------------------------------- exact Student-t math
  function logGamma(z) {
    const p = [
      676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1;
    let x = 0.99999999999980993;
    for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
    const t = z + p.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  function betacf(a, b, x) {
    const MAXIT = 120, EPS = 3e-10, FPMIN = 1e-30;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }

  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }

  function studentTCDF(z, nu = 17.9) {
    if (!Number.isFinite(z)) return z > 0 ? 1 : 0;
    const x = nu / (nu + z * z);
    const p = 0.5 * ibeta(x, nu / 2, 0.5);
    return z >= 0 ? 1 - p : p;
  }

  function studentTPDF(z, nu = 17.9) {
    const c = Math.exp(logGamma((nu + 1) / 2) - logGamma(nu / 2)) / Math.sqrt(nu * Math.PI);
    return c * Math.pow(1 + (z * z) / nu, -(nu + 1) / 2);
  }

  // Exact 240-Minute Simplex Rotation Solver (exact port of feature_pipeline.py)
  function solve240Minutes(roster, probs, isPlayoff = false) {
    if (!roster || !roster.length) {
      return { off: -1.5, def: -1.0, net: -2.5, top5: -2.5, star1: -1.0, spacing: 0.35, epm_net: -2.5, allocMap: {} };
    }
    const cands = roster.map((p, i) => ({ p, prob: probs[i], bm: p.bm })).sort((a, b) => b.bm - a.bm).slice(0, 13);
    const capMax = isPlayoff ? 43.0 : 39.5;
    const healthyM = [], rawM = [];
    for (let rk = 0; rk < cands.length; rk++) {
      const bm = cands[rk].bm;
      let hm = bm;
      if (isPlayoff) {
        if (rk === 0) hm = Math.min(capMax, bm + 3.4);
        else if (rk <= 4) hm = Math.min(capMax, bm + 2.6);
        else if (rk <= 6) hm = Math.min(capMax, bm + 0.8);
        else if (rk === 7) hm = Math.max(0, bm * 0.78);
        else if (rk === 8) hm = Math.max(0, bm * 0.45);
        else hm = Math.max(0, bm * 0.12);
      }
      healthyM.push(hm);
      rawM.push(hm * cands[rk].prob);
    }

    const lostRole = [0, 0, 0];
    let lostUsg = 0;
    for (let i = 0; i < cands.length; i++) {
      const lost = Math.max(0, healthyM[i] - rawM[i]);
      lostRole[cands[i].p.role] += lost;
      if (cands[i].p.usg >= 0.24) lostUsg += (lost / 48) * (cands[i].p.usg - 0.18);
    }
    const lostSum = lostRole[0] + lostRole[1] + lostRole[2];
    const alloc = rawM.slice();

    for (let it = 0; it < 5; it++) {
      let tot = 0;
      for (let i = 0; i < alloc.length; i++) tot += alloc[i];
      if (Math.abs(tot - 240) < 0.2) break;
      const def = 240 - tot;
      if (def > 0) {
        const w = new Array(cands.length).fill(0);
        let ws = 0;
        for (let i = 0; i < cands.length; i++) {
          const head = Math.max(0, capMax * cands[i].prob - alloc[i]);
          if (head <= 0.05) continue;
          const rAff = 1 + 0.65 * (lostRole[cands[i].p.role] / (lostSum + 1));
          w[i] = head * (0.4 + alloc[i] / 25) * rAff;
          ws += w[i];
        }
        if (ws < 1e-6) {
          for (let i = 0; i < cands.length; i++) { w[i] = Math.max(0.01, cands[i].prob); ws += w[i]; }
        }
        for (let i = 0; i < cands.length; i++) alloc[i] = Math.min(capMax, alloc[i] + def * (w[i] / ws));
      } else {
        const sc = 240 / Math.max(1, tot);
        for (let i = 0; i < alloc.length; i++) alloc[i] *= sc;
      }
    }

    let totA = alloc.reduce((a, b) => a + b, 0);
    let replMin = Math.max(0, 240 - totA);
    if (totA > 240.5) {
      const sc = 240 / totA;
      for (let i = 0; i < alloc.length; i++) alloc[i] *= sc;
      replMin = 0;
    }

    let wO = replMin * -1.8, wD = replMin * -0.9, wSp = replMin * 0.34;
    let eO = replMin * -1.8, eD = replMin * -0.9;
    let creatorsShare = 0, nonShooterShare = 0;
    const pNets = [];
    const allocMap = {};
    for (let i = 0; i < cands.length; i++) {
      const m = alloc[i];
      const p = cands[i].p;
      allocMap[p.id] = m;
      if (m <= 0.01) continue;
      const fPen = 0.035 * Math.pow(Math.max(0, m - 36), 1.35);
      wO += m * (p.o - fPen * 0.6);
      wD += m * (p.d - fPen * 0.4);
      wSp += m * p.par3;
      if (p.usg >= 0.255) creatorsShare += m / 48;
      if (p.par3 < 0.20) nonShooterShare += m / 48;
      eO += m * p.eo;
      eD += m * p.ed;
      pNets.push([m, p.o + p.d]);
    }
    const usgPen = 1.65 * Math.pow(lostUsg, 1.25);
    const spacingPen = 0.90 * Math.pow(Math.max(0, nonShooterShare - 1.35), 1.4);
    const creatorPen = 0.55 * Math.pow(Math.max(0, creatorsShare - 2.20), 1.3);

    pNets.sort((a, b) => b[1] - a[1]);
    const star1 = pNets.length ? pNets[0][1] : -1.0;
    const top5 = pNets.slice(0, 5).reduce((s, x) => s + x[1], 0);

    const off = (wO / 48) - usgPen - spacingPen - creatorPen;
    const def = wD / 48;
    const epmNet = (eO / 48) - usgPen - spacingPen - creatorPen + (eD / 48);
    return { off, def, net: off + def, top5, star1, spacing: wSp / 240, epm_net: epmNet, allocMap };
  }

  const isListedOut = raw => raw === 'Out' || raw === 'Doubtful';

  // Exact single-game + full 2^q binary scenario branches (returns ALL branches for the live scenario rug!)
  function scoreMatchup(engine, awayAb, homeAb, awaySt, homeSt, opts = {}) {
    const at = engine.teams[awayAb], ht = engine.teams[homeAb];
    const M = engine.model;
    const isPO = !!opts.isPlayoff;
    const aB2B = isPO ? 0 : (opts.aB2B ? 1 : 0);
    const hB2B = isPO ? 0 : (opts.hB2B ? 1 : 0);
    const muAdj = opts.muAdj || 0;
    const totAdj = opts.totAdj || 0;
    const sigmaBase = opts.sigmaBase || (isPO ? 11.45 : 11.95);

    // A player the injury report lists out keeps the trained 0.5% chance of
    // playing; one the reader rules out is certain, like an OUT scenario branch.
    const stProb = (st, p) => (st === 'OUT'
      ? (isListedOut(p[opts.injField || 'i3']) ? (isPO ? 0.002 : 0.005) : 0)
      : (st === 'GTD' ? (isPO ? 0.469 : 0.450) : 1.0));
    const hHlth = solve240Minutes(ht.roster, ht.roster.map(() => 1.0), isPO);
    const aHlth = solve240Minutes(at.roster, at.roster.map(() => 1.0), isPO);

    function evalBranch(hProbs, aProbs) {
      const hRot = solve240Minutes(ht.roster, hProbs, isPO);
      const aRot = solve240Minutes(at.roster, aProbs, isPO);
      const expPace = isPO
        ? (Math.min(ht.pace, at.pace) + 0.35 * Math.abs(ht.pace - at.pace) - 2.6)
        : (99.4 + 0.52 * (ht.pace - 99.4) + 0.48 * (at.pace - 99.4) - 0.55 * (hB2B + aB2B));
      const row = {
        conf_net_diff: hRot.net - aRot.net,
        conf_off_diff: hRot.off - aRot.off,
        conf_def_diff: hRot.def - aRot.def,
        conf_off_sum: hRot.off + aRot.off - hRot.def - aRot.def,
        conf_inj_delta_diff: (hRot.net - hHlth.net) - (aRot.net - aHlth.net),
        conf_star1_diff: hRot.star1 - aRot.star1,
        conf_top5_diff: hRot.top5 - aRot.top5,
        t_xnet_diff: (ht.xoff - ht.xdef) - (at.xoff - at.xdef),
        t_xoff_sum: (ht.xoff + at.xoff + ht.xdef + at.xdef) * 0.5,
        t_ng_net_diff: ht.ng - at.ng,
        t_coach_res_diff: ht.coach - at.coach,
        t_luck_diff: ht.luck - at.luck,
        t_3p_luck_diff: (ht.fg3 - 0.362) - (at.fg3 - 0.362),
        t_opp3p_luck_diff: (0.362 - ht.ofg3) - (0.362 - at.ofg3),
        clash_orb: (ht.orb - at.drb + 0.5) - (at.orb - ht.drb + 0.5),
        clash_tov: (at.tov * ht.stl) - (ht.tov * at.stl),
        clash_rim: (ht.rim * (0.06 - at.blk)) - (at.rim * (0.06 - ht.blk)),
        clash_3p_var: (ht.par3 + at.par3) * 0.5,
        spacing_diff: hRot.spacing - aRot.spacing,
        rest_diff: aB2B - hB2B, b2b_diff: aB2B - hB2B, h_b2b: hB2B, a_b2b: aB2B,
        g4_diff: 0, g6_diff: 0, miles_diff: 0, east_tz_diff: 0,
        is_altitude: ht.alt, alt_short_rest: ht.alt * aB2B,
        dyn_hca: ht.hca, neutral_site: 0,
        is_playoff: isPO ? 1 : 0, playoff_round: isPO ? 2 : 0,
        ser_delta_prior: 0, is_elim_home: 0, is_elim_away: 0,
        exp_pace: expPace, gp_min: Math.min(ht.gp, at.gp),
      };
      let muA = M.s_int;
      for (let i = 0; i < M.s_cols.length; i++) {
        muA += M.s_coef[i] * (((row[M.s_cols[i]] || 0) - M.s_mean[i]) / (M.s_scale[i] || 1));
      }
      const paceS = clamp(expPace / 100, 0.90, 1.06);
      const mu = muA + 0.55 * ((hRot.epm_net - aRot.epm_net) - (hRot.net - aRot.net)) * paceS + muAdj;

      let tot = M.t_int;
      for (let i = 0; i < M.t_cols.length; i++) {
        tot += M.t_coef[i] * (((row[M.t_cols[i]] || 0) - M.t_mean[i]) / (M.t_scale[i] || 1));
      }
      tot += totAdj;
      const pWin = studentTCDF(mu / sigmaBase, M.df_t);
      return { mu, tot, pWin, sigma: sigmaBase, expPace, hRot, aRot };
    }

    const unc = [];
    ht.roster.forEach((p, idx) => { if (homeSt[idx] === 'GTD') unc.push({ side: 'H', idx, p, prob: stProb('GTD') }); });
    at.roster.forEach((p, idx) => { if (awaySt[idx] === 'GTD') unc.push({ side: 'A', idx, p, prob: stProb('GTD') }); });
    unc.sort((a, b) => b.p.bm - a.p.bm);
    const topUnc = unc.slice(0, 4);

    const baseHProbs = homeSt.map((st, i) => stProb(st, ht.roster[i]));
    const baseAProbs = awaySt.map((st, i) => stProb(st, at.roster[i]));
    const expRes = evalBranch(baseHProbs, baseAProbs);

    let mu = expRes.mu, pWin = expRes.pWin, tot = expRes.tot, sigma = expRes.sigma;
    let branchAllIn = null, branchAllOut = null;
    const branches = [];

    if (topUnc.length > 0) {
      const k = topUnc.length, nB = 1 << k;
      let wSum = 0, muMix = 0, pMix = 0, totMix = 0, sigAcc = 0;
      for (let mask = 0; mask < nB; mask++) {
        let w = 1;
        const hp = baseHProbs.slice(), ap = baseAProbs.slice();
        const tags = [];
        const overrides = [];
        for (let b = 0; b < k; b++) {
          const isIn = (mask >> b) & 1;
          const u = topUnc[b];
          w *= isIn ? u.prob : (1 - u.prob);
          if (u.side === 'H') hp[u.idx] = isIn ? 1.0 : 0.0;
          else ap[u.idx] = isIn ? 1.0 : 0.0;
          tags.push(`${u.p.sn}:${isIn ? 'IN' : 'OUT'}`);
          overrides.push({ side: u.side, idx: u.idx, st: isIn ? 'IN' : 'OUT' });
        }
        const br = evalBranch(hp, ap);
        wSum += w; muMix += w * br.mu; pMix += w * br.pWin; totMix += w * br.tot;
        sigAcc += w * (br.sigma * br.sigma + br.mu * br.mu);
        branches.push({ w, mu: br.mu, pWin: br.pWin, desc: tags.join(' · '), overrides, isAllIn: mask === nB - 1, isAllOut: mask === 0 });
        if (mask === 0) branchAllOut = br;
        if (mask === nB - 1) branchAllIn = br;
      }
      mu = muMix / wSum;
      pWin = pMix / wSum;
      tot = totMix / wSum;
      sigma = Math.sqrt(Math.max(100, sigAcc / wSum - mu * mu));
      branches.forEach(b => { b.w /= wSum; });
    }

    const drivers = {
      talent: expRes.hRot.epm_net - expRes.aRot.epm_net,
      inj: ((expRes.hRot.net - hHlth.net) - (expRes.aRot.net - aHlth.net)) * 0.85,
      luck: -0.55 * (ht.luck - at.luck),
      rest: 1.65 * (aB2B - hB2B),
      hca: ht.hca,
    };

    return {
      mu, pWin, tot, sigma, df: M.df_t,
      expPace: expRes.expPace,
      homePts: (tot + mu) * 0.5,
      awayPts: (tot - mu) * 0.5,
      drivers,
      hAlloc: expRes.hRot.allocMap,
      aAlloc: expRes.aRot.allocMap,
      nGtd: topUnc.length,
      branches,
      allIn: branchAllIn,
      allOut: branchAllOut,
    };
  }

  // Correlated 7-game series simulator + exact naive independent baseline for comparison
  function sim7GameSeries(gHiMargin, gLoMargin, sigmaG = 11.45, tau = 4.2, nSims = 12000) {
    let seed = Math.abs(Math.round((gHiMargin * 97 + gLoMargin * 53 + 1337) * 100)) >>> 0 || 42;
    const rand = () => {
      seed = (seed + 0x6D2B79F5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const randn = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
    const randT14 = () => {
      const z = randn();
      let c2 = 0;
      for (let i = 0; i < 14; i++) { const g = randn(); c2 += g * g; }
      return z / Math.sqrt(c2 / 14);
    };

    const gSigma = Math.sqrt(Math.max(40, sigmaG * sigmaG - tau * tau));
    const isHiHome = [true, true, false, false, true, false, true];
    let hiWins = 0;
    const dist = { H4: 0, H5: 0, H6: 0, H7: 0, L7: 0, L6: 0, L5: 0, L4: 0 };

    for (let s = 0; s < nSims; s++) {
      const deltaS = randn() * tau;
      let hw = 0, lw = 0;
      for (let g = 0; g < 7; g++) {
        const mu = (isHiHome[g] ? gHiMargin : -gLoMargin) + deltaS;
        if (mu + randT14() * gSigma * 0.925 > 0) hw++; else lw++;
        if (hw === 4 || lw === 4) break;
      }
      if (hw === 4) { hiWins++; dist['H' + (hw + lw)]++; }
      else dist['L' + (hw + lw)]++;
    }
    const pct = {};
    for (const k of Object.keys(dist)) pct[k] = (dist[k] / nSims) * 100;

    // Exact naive independent binomial-tree distribution (tau = 0) to visualize the correlation tail lift!
    const pH = studentTCDF(gHiMargin / sigmaG, 14);
    const pA = 1 - studentTCDF(gLoMargin / sigmaG, 14);
    const ind = { H4: 0, H5: 0, H6: 0, H7: 0, L7: 0, L6: 0, L5: 0, L4: 0 };
    const walk = (g, hw, lw, prob) => {
      if (hw === 4) { ind['H' + g] += prob * 100; return; }
      if (lw === 4) { ind['L' + g] += prob * 100; return; }
      const p = isHiHome[g] ? pH : pA;
      walk(g + 1, hw + 1, lw, prob * p);
      walk(g + 1, hw, lw + 1, prob * (1 - p));
    };
    walk(0, 0, 0, 1);

    return {
      hiPct: (hiWins / nSims) * 100,
      loPct: ((nSims - hiWins) / nSims) * 100,
      pGameHi: pH * 100,
      pGameLo: pA * 100,
      dist: pct,
      ind,
      lens: { 4: pct.H4 + pct.L4, 5: pct.H5 + pct.L5, 6: pct.H6 + pct.L6, 7: pct.H7 + pct.L7 },
    };
  }

  // Action registry for inline <a class="act"> prose triggers
  const actions = {}, waiting = {}; // waiting: a link pressed before its figure has loaded
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.act');
    if (!a) return;
    const id = (a.getAttribute('href') || '').replace(/^#/, '');
    if (ROOT_IDS.includes(id) && !actions[id]) waiting[id] = a.dataset.do || '';
    if (actions[id]) {
      e.preventDefault();
      actions[id](a.dataset.do || '');
      const el = document.getElementById(id);
      announce(el);
      if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    }
  });

  // =========================================================================
  // FIGURE 1: Pick a side against the opening line of a real game
  // =========================================================================
  const TEAMS = {
    ATL: ['Hawks', '老鹰'], BKN: ['Nets', '篮网'], BOS: ['Celtics', '凯尔特人'], CHA: ['Hornets', '黄蜂'], CHI: ['Bulls', '公牛'], CLE: ['Cavaliers', '骑士'],
    DAL: ['Mavericks', '独行侠'], DEN: ['Nuggets', '掘金'], DET: ['Pistons', '活塞'], GSW: ['Warriors', '勇士'], HOU: ['Rockets', '火箭'], IND: ['Pacers', '步行者'],
    LAC: ['Clippers', '快船'], LAL: ['Lakers', '湖人'], MEM: ['Grizzlies', '灰熊'], MIA: ['Heat', '热火'], MIL: ['Bucks', '雄鹿'], MIN: ['Timberwolves', '森林狼'],
    NOP: ['Pelicans', '鹈鹕'], NYK: ['Knicks', '尼克斯'], OKC: ['Thunder', '雷霆'], ORL: ['Magic', '魔术'], PHI: ['76ers', '76人'], PHX: ['Suns', '太阳'],
    POR: ['Trail Blazers', '开拓者'], SAC: ['Kings', '国王'], SAS: ['Spurs', '马刺'], TOR: ['Raptors', '猛龙'], UTA: ['Jazz', '爵士'], WAS: ['Wizards', '奇才'],
  };

  async function initCall(fig) {
    const zh = /^zh/.test(document.documentElement.lang), L = (en, cn) => (zh ? cn : en);
    const data = await loadJSON(fig.dataset.src), season = data.regimes.reg26;
    const overall = season.summary.find(r => r.label.includes('Fundamental (T-15m')).ats_open_all;
    const team = ab => esc((TEAMS[ab] || [ab, ab])[zh ? 1 : 0]);
    const num = v => (Number.isInteger(v) ? String(v) : v.toFixed(1));
    const by = v => (Math.abs(v) < 0.05 ? L('even', '打平') : v > 0 ? L(`win by ${num(v)}`, `赢 ${num(v)} 分`) : L(`lose by ${num(-v)}`, `输 ${num(-v)} 分`));

    // Every number is turned to the favorite's side: positive means the favorite wins by that much.
    const games = season.curve.filter(g => !Number.isInteger(g.os)).map(g => {
      const [away, home] = g.m.split(' @ '), s = g.os < 0 ? 1 : -1;
      return { d: g.d, away, home, fav: s > 0 ? home : away, open: Math.abs(g.os), apex: -s * g.pm, close: -s * g.cs, final: s * g.y };
    });
    for (let i = games.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [games[i], games[j]] = [games[j], games[i]]; }
    const first = games.findIndex(g => g.d === '2025-11-03' && g.home === 'POR');
    if (first > 0) games.unshift(...games.splice(first, 1));

    let at = 0, pick = null, mine = 0, model = 0, played = 0, shown = 0, timers = [];
    $('.ax-body', fig).innerHTML = `
      <div data-no-zh>
        <p class="q-label ax-when"></p>
        <p class="q-say ax-ask"></p>
        <div class="ax-lines"></div>
        <div class="q-bar ax-pick"></div>
        <p class="q-say ax-told" role="status"></p>
        <p class="q-label ax-tally"></p>
      </div>`;
    const when = $('.ax-when', fig), ask = $('.ax-ask', fig), lines = $('.ax-lines', fig), bar = $('.ax-pick', fig), told = $('.ax-told', fig), tally = $('.ax-tally', fig);
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    function draw() {
      const g = games[at], W = Math.max(280, lines.clientWidth || 280), left = W < 560 ? 92 : 128, right = 8, top = 24, row = 34, rows = 4, H = top + rows * row + 30;
      // The axis is wide enough for every label to stand outside its dot, so it never crosses the line from the opener.
      const far = Math.max(Math.abs(g.open), Math.abs(g.apex), Math.abs(g.close), Math.abs(g.final));
      let M = 20; while ((M - far) * (W - left - right) / (2 * M) < 48) M += 10;
      const x = v => left + ((v + M) / (2 * M)) * (W - left - right), X = v => x(v).toFixed(1), bottom = top + rows * row;
      const marks = [
        [L('Opening line', '初盘'), g.open, 'open'], [L('APEX', 'APEX'), g.apex, 'apex'], [L('Closing line', '终盘'), g.close, 'close'], [L('Final score', '最终比分'), g.final, 'final'],
      ];
      let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L(`How much the ${team(g.fav)} win by: ${marks.slice(0, 1 + shown).map(m => `${m[0]}, ${by(m[1])}`).join('; ')}.`, `${team(g.fav)}赢多少分：${marks.slice(0, 1 + shown).map(m => `${m[0]}，${by(m[1])}`).join('；')}。`)}">`;
      const INK = '#282828', SOFT = '#5f5c59', FAINT = '#757270', BLUE = '#0155bf', col = { open: FAINT, apex: BLUE, close: FAINT, final: INK }; // the colours of quiet.css
      const word = (px, py, t, fill, anchor = 'start', size = 13, weight = 400) => `<text x="${px}" y="${py}" text-anchor="${anchor}" fill="${fill}" font-size="${size}" font-weight="${weight}">${t}</text>`;
      if (pick !== null) s += `<rect x="${pick ? X(g.open) : left}" y="${top}" width="${pick ? (W - right - x(g.open)).toFixed(1) : (x(g.open) - left).toFixed(1)}" height="${rows * row}" fill="#f1f0ee"/>${word(pick ? W - right : left, top - 9, L('your side', '你选的一边'), FAINT, pick ? 'end' : 'start', 12)}`;
      for (let v = -M; v <= M; v += M / 2) {
        s += `<path d="M${X(v)} ${top}V${bottom}" stroke="${v ? '#eeece9' : '#dedcd8'}"/>`;
        if (W >= 560 || v % M === 0) s += word(X(v), bottom + 19, v === -M ? L(`lose by ${M}`, `输 ${M} 分`) : v === M ? L(`win by ${M}`, `赢 ${M} 分`) : Math.abs(v), FAINT, v === M ? 'end' : v === -M ? 'start' : 'middle', 12);
      }
      s += `<path d="M${X(g.open)} ${top}V${bottom}" stroke="${FAINT}" stroke-dasharray="3 3"/>`;
      marks.forEach(([name, v, cls], i) => {
        const y = top + (i + 0.5) * row, on = i <= shown;
        s += word(0, y + 4.5, name, on ? (cls === 'apex' ? BLUE : cls === 'final' ? INK : SOFT) : '#a5a29e', 'start', 13, on && cls === 'final' ? 500 : 400);
        if (!on) return;
        const end = v < g.open, short = `${v < -0.05 ? '−' : ''}${num(Math.abs(v))}`;
        if (i) s += `<path d="M${X(g.open)} ${y}H${X(v)}" stroke="${col[cls]}" stroke-width="2"/>`;
        s += `<circle cx="${X(v)}" cy="${y}" r="${cls === 'final' ? 7 : 5}" fill="${col[cls]}"/>${word((x(v) + (end ? -12 : 12)).toFixed(1), y + 4.5, short, cls === 'apex' ? BLUE : cls === 'final' ? INK : SOFT, end ? 'end' : 'start', 13, cls === 'final' ? 500 : 400)}`;
      });
      lines.innerHTML = s + '</svg>';
    }

    const signed = (g, v) => v > g.open; // did this number say the favorite covers?
    function ends() {
      const g = games[at], covered = signed(g, g.final), ok = pick === covered, apexOk = signed(g, g.apex) === covered;
      const move = g.close - g.open, toward = (g.apex > g.open) === (move > 0), n = num(+Math.abs(move).toFixed(1)), pts = L(n === '1' ? 'point' : 'points', '分');
      const result = g.final > 0 ? L(`The ${team(g.fav)} won by ${g.final}.`, `${team(g.fav)}赢了 ${g.final} 分。`) : L(`The ${team(g.fav)} lost by ${-g.final}.`, `${team(g.fav)}输了 ${-g.final} 分。`);
      const who = ok && apexOk ? L('You and APEX were both right.', '你和 APEX 都对了。') : !ok && !apexOk ? L('You and APEX were both wrong.', '你和 APEX 都错了。') : ok ? L('You were right and APEX was wrong.', '你对了，APEX 错了。') : L('APEX was right and you were wrong.', 'APEX 对了，你错了。');
      const line = Math.abs(move) < 0.05 ? L('The line never moved.', '盘口一直没动。') : toward ? L(`Before tipoff the line moved ${n} ${pts} toward APEX.`, `开赛前，盘口朝 APEX 的方向挪了 ${n} 分。`) : L(`Before tipoff the line moved ${n} ${pts} away from APEX.`, `开赛前，盘口往 APEX 的反方向挪了 ${n} 分。`);
      told.textContent = `${result} ${who} ${line}`.replace(/。 /g, '。');
      tally.textContent = L(`You ${mine} of ${played} · APEX ${model} of ${played}`, `你 ${mine}/${played} · APEX ${model}/${played}`) + (played < 5 ? '' : L(`. Over the whole season APEX got ${overall.toFixed(1)}%. Breaking even takes 52.4%.`, `。整个赛季 APEX 对了 ${overall.toFixed(1)}%，保本需要 52.4%。`));
    }

    function choose(yes) {
      const g = games[at], covered = signed(g, g.final);
      pick = yes; played++; if (yes === covered) mine++; if (signed(g, g.apex) === covered) model++;
      bar.innerHTML = `<button type="button" class="q-go" data-next>${L('Next game', '下一场')}</button>`;
      bar.firstChild.focus({ preventScroll: true });
      const show = n => { shown = n; draw(); if (n === 3) ends(); };
      if (reducedMotion) { show(3); return; }
      show(1); timers = [setTimeout(() => show(2), 550), setTimeout(() => show(3), 1100)];
    }

    function deal(focus) {
      timers.forEach(clearTimeout); timers = [];
      const g = games[at], [y, m, d] = g.d.split('-').map(Number), k = Math.ceil(g.open);
      pick = null; shown = 0;
      when.textContent = L(`${MON[m - 1]} ${d}, ${y} · ${(TEAMS[g.away] || [g.away])[0]} at ${(TEAMS[g.home] || [g.home])[0]}`, `${y} 年 ${m} 月 ${d} 日 · ${team(g.away)}客场对${team(g.home)}`);
      ask.textContent = L(`Vegas opened with the ${TEAMS[g.fav][0]} favored by ${num(g.open)}. Did they win by ${k} or more?`, `拉斯维加斯开盘时看好${TEAMS[g.fav][1]}赢 ${num(g.open)} 分。他们赢了 ${k} 分以上吗？`);
      bar.innerHTML = `<button type="button" class="q-btn" data-yes="1">${L(`Yes, by ${k} or more`, `赢了 ${k} 分以上`)}</button><button type="button" class="q-btn" data-yes="0">${L('No', '没有')}</button>`;
      told.textContent = '';
      draw();
      if (focus) bar.firstChild.focus({ preventScroll: true });
    }

    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.yes) choose(b.dataset.yes === '1');
      else { at = (at + 1) % games.length; deal(true); }
    });

    fig.classList.add('ready');
    deal(false);
    let width = 0;
    new ResizeObserver(() => { if (lines.clientWidth !== width) { width = lines.clientWidth; draw(); } }).observe(lines);
  }

  // =========================================================================
  // FIGURE 2: Profit, line moves, calibration and the scorecard
  // =========================================================================
  async function initBacktest(fig) {
    const data = await loadJSON(fig.dataset.src);
    const body = $('.ax-body', fig);
    body.innerHTML = `
      <div class="ax-head">
        <div class="ax-legend">
          <span class="teal"><i></i>T−6h</span>
          <span class="blue"><i></i>T−15m (knows who played)</span>
          <span class="amber"><i></i>Market-anchored</span>
          <span class="dash"><i></i>T−15m vs. close</span>
        </div>
        <div class="ax-actions pills">
          <button type="button" data-reg="reg26" aria-pressed="true">2025–26 Reg</button>
          <button type="button" data-reg="po26" aria-pressed="false">2025–26 Playoffs</button>
          <button type="button" data-reg="live27" aria-pressed="false">2026–27 Live</button>
          <button type="button" data-cal aria-pressed="false">Calibration</button>
        </div>
      </div>
      <div class="ax-stage"><canvas role="img"></canvas></div>
      <p class="ax-readout"></p>
      <p class="ax-status visually-hidden" role="status"></p>
    `;

    const canvas = $('canvas', fig);
    const readout = $('.ax-readout', fig);
    let regime = 'reg26';
    let hoverIdx = -1;
    let calHighlight = false;
    let plot = { l: 42, r: 112, bot: 0 };
    const stage = $('.ax-stage', fig), calBtn = $('[data-cal]', fig);

    function draw() {
      const narrow = stage.clientWidth < 560;
      stage.classList.toggle('cal', calHighlight);
      calBtn.setAttribute('aria-pressed', String(calHighlight));
      all('[data-reg]', fig).forEach(x => x.setAttribute('aria-pressed', String(!calHighlight && x.dataset.reg === regime)));
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      const R = data.regimes[regime];
      const pts = R.curve;
      const n = pts.length;
      const isDesk = w >= 560;
      canvas.setAttribute('aria-label', `${R.title}: cumulative flat-stake profit of three models over ${R.n.toLocaleString()} games, ending at ${sgn(pts[n - 1].up, 1)} units for T−6h and ${sgn(pts[n - 1].uc, 1)} for T−15m, with calibration and a scorecard against Vegas.`);

      if (calHighlight) {
        const size = isDesk ? Math.min(h - 62, w * 0.42, w - 405) : Math.min(210, w - 100);
        drawCalibration(ctx, C, 40, 24, size, true);
        if (isDesk) drawScorecard(ctx, C, R, size + 76, 46, w - size - 80, 130, false);
        else drawScorecard(ctx, C, R, 0, size + 50, w, h - size - 54, true);
        const off = lbl => (Math.round(R.summary.find(x => x.label.includes(lbl)).ece * 1000 + 1e-6) / 10).toFixed(1);
        readout.innerHTML = `
          <span><strong>When a forecast said 70%, did the home team win 7 times in 10?</strong> On the dashed line, yes. Average gap: <span class="amber">market-anchored ${off('Market-Anchored')} points</span>, close ${off('Closing')}</span>
        `;
        return;
      }

      // Layout: Top Profit Wave + Middle CLV Order-Flow Tape + Bottom Calibration & Matrix (desktop)
      const pad = { l: 42, r: isDesk ? 112 : 92, t: 20 };
      const pw = w - pad.l - pad.r;
      const waveTop = pad.t;
      const waveBot = isDesk ? Math.round(h * 0.49) : Math.round(h * 0.68);
      const tapeTop = waveBot + (isDesk ? 14 : 10);
      const tapeBot = isDesk ? Math.round(h * 0.60) : Math.round(h * 0.88);
      plot = { l: pad.l, r: pad.r, bot: tapeBot };

      let yMin = -4, yMax = 10;
      for (const p of pts) {
        yMin = Math.min(yMin, p.up, p.uc, p.um, p.ux);
        yMax = Math.max(yMax, p.up, p.uc, p.um, p.ux);
      }
      const span = Math.max(8, yMax - yMin);
      yMin = Math.floor((yMin - span * 0.1) / 2) * 2;
      yMax = Math.ceil((yMax + span * 0.12) / 2) * 2;

      const xOf = i => pad.l + (i / Math.max(1, n - 1)) * pw;
      const yOf = v => waveTop + ((yMax - v) / (yMax - yMin)) * (waveBot - waveTop);

      // Title
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(isDesk ? `${R.title} (${R.n.toLocaleString()} games) · units won at −110 on edges of 2+ points vs. the open` : 'Units won at −110, edges of 2+ points', isDesk ? pad.l : 0, 1);

      // Profit Grid
      const step = span > 45 ? 20 : span > 20 ? 10 : span > 10 ? 5 : 2;
      ctx.font = `11px ${C.mono}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let yv = Math.ceil(yMin / step) * step; yv <= yMax; yv += step) {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = yv === 0 ? C.line2 : C.line; ctx.lineWidth = yv === 0 ? 1.15 : 0.65; ctx.stroke();
        ctx.fillStyle = yv === 0 ? C.fg2 : C.fg3;
        ctx.fillText(`${yv > 0 ? '+' : yv < 0 ? '−' : ''}${Math.abs(yv)}u`, pad.l - 6, y);
      }

      // Area under T−6h, the model that could have placed these bets
      ctx.beginPath();
      ctx.moveTo(xOf(0), yOf(0));
      for (let i = 0; i < n; i++) ctx.lineTo(xOf(i), yOf(pts[i].up));
      ctx.lineTo(xOf(n - 1), yOf(0));
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, waveTop, 0, waveBot);
      grad.addColorStop(0, rgba(C.teal, 0.19));
      grad.addColorStop(1, rgba(C.teal, 0.01));
      ctx.fillStyle = grad; ctx.fill();

      const series = [
        { k: 'ux', lbl: isDesk ? 'vs. close' : 'close', col: C.red, dash: [3.5, 2.5], lw: 1.35 },
        { k: 'um', lbl: isDesk ? 'market' : 'mkt', col: C.amber, dash: null, lw: 1.75 },
        { k: 'uc', lbl: 'T−15m', col: C.blue, dash: null, lw: 1.5 },
        { k: 'up', lbl: 'T−6h', col: C.teal, dash: null, lw: 2.3 },
      ];
      series.forEach(s => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = xOf(i), y = yOf(pts[i][s.k]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.save(); if (s.dash) ctx.setLineDash(s.dash);
        ctx.strokeStyle = s.col; ctx.lineWidth = s.lw; ctx.stroke(); ctx.restore();
      });

      // Right-edge collision-avoided endpoint badges
      const last = pts[n - 1];
      const ends = series.map(s => ({ ...s, val: last[s.k], y: yOf(last[s.k]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
      ends.forEach(e => {
        ctx.beginPath(); ctx.arc(xOf(n - 1), yOf(e.val), 3, 0, Math.PI * 2);
        ctx.fillStyle = e.col; ctx.fill();
        ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = e.col;
        ctx.fillText(`${sgn(e.val, 1)}u ${e.lbl}`, pad.l + pw + 7, clamp(e.y, waveTop + 4, waveBot - 3));
      });

      // Middle CLV Order-Flow Impulse Tape (Vegas Open -> Close move in APEX direction!)
      const tapeMid = (tapeTop + tapeBot) * 0.5;
      const tapeH = (tapeBot - tapeTop) * 0.46;
      ctx.beginPath(); ctx.moveTo(pad.l, tapeMid); ctx.lineTo(pad.l + pw, tapeMid);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('CLV', pad.l - 6, tapeMid);

      const barW = Math.max(1.2, (pw / n) * 0.68);
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const edgeSign = (-p.pm) - (-p.os) >= 0 ? 1 : -1;
        const move = ((-p.cs) - (-p.os)) * edgeSign; // positive = Vegas moved toward APEX!
        const mag = clamp(move / 3.0, -1, 1) * tapeH;
        if (Math.abs(mag) < 0.8) continue;
        ctx.fillStyle = move >= 0 ? rgba(C.teal, 0.76) : rgba(C.red, 0.60);
        ctx.fillRect(xOf(i) - barW * 0.5, move >= 0 ? tapeMid - mag : tapeMid, barW, Math.abs(mag));
      }
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.teal; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${sgn(last.cc, 2)} pt avg`, pad.l + pw + 7, tapeMid);

      // Subtle month timeline ticks directly under the profit zero-axis / tape (desktop & mobile)
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      const tickIdxs = isDesk ? [0, Math.floor(n * 0.33), Math.floor(n * 0.67), n - 1] : [0, Math.floor(n * 0.5), n - 1];
      tickIdxs.forEach(ti => {
        const d = pts[ti].d.split('-');
        ctx.textAlign = ti === n - 1 ? 'right' : ti === 0 ? 'left' : 'center';
        ctx.fillText(`${months[+d[1] - 1]} ${+d[2]}`, xOf(ti), isDesk ? waveBot + 1 : tapeBot + 5);
      });

      // Hover scrub across BOTH Profit Wave and CLV Tape
      if (hoverIdx >= 0 && hoverIdx < n) {
        const p = pts[hoverIdx];
        const hx = xOf(hoverIdx);
        ctx.beginPath(); ctx.moveTo(hx, waveTop); ctx.lineTo(hx, tapeBot);
        ctx.strokeStyle = C.fg2; ctx.lineWidth = 1; ctx.stroke();
        series.forEach(s => {
          ctx.beginPath(); ctx.arc(hx, yOf(p[s.k]), 3.8, 0, Math.PI * 2);
          ctx.fillStyle = s.col; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.3; ctx.stroke();
        });
        const pct = (won, bets) => (bets ? ` (${((won / bets) * 100).toFixed(1)}%)` : '');
        readout.innerHTML = `
          <span><strong>${esc(p.d)}</strong> · ${esc(p.m)} (margin <span class="mono">${sgn(p.y, 0)}</span>, open <span class="mono">${sgn(p.os, 1)}</span> → close <span class="mono">${sgn(p.cs, 1)}</span>, T−15m <span class="mono">${sgn(p.pm, 1)}</span>)</span>
          <span class="mono"><span class="teal">T−6h ${sgn(p.up, 1)}u${pct(p.wp, p.np)}</span> · <span class="blue">T−15m ${sgn(p.uc, 1)}u${pct(p.wc, p.nc)}</span> · <span class="amber">market ${sgn(p.um, 1)}u</span></span>
        `;
      } else showDefault(R);

      if (isDesk) {
        const lowTop = tapeBot + 18;
        const lowH = h - lowTop - 6;
        ctx.beginPath(); ctx.moveTo(0, lowTop - 8); ctx.lineTo(w, lowTop - 8);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.8; ctx.stroke();
        const size = Math.min(lowH - 22, 124);
        drawCalibration(ctx, C, pad.l, lowTop + 16, size);
        const mx = pad.l + size + 40;
        drawScorecard(ctx, C, R, mx, lowTop, w - mx - 4, lowH, false);
      }
    }

    function showDefault(R) {
      const of = lbl => R.summary.find(x => x.label.includes(lbl));
      // This season's T−15m curve is the version that also reads the previous day's EPM.
      const close = of('Closing'), pre = of('Fundamental (T-6h'), conf = of('EPM (T-15m') || of('Fundamental (T-15m');
      readout.innerHTML = `
        <span><strong>${esc(R.title)}</strong> · T−6h, edges of 2+ points: <span class="teal">${pre.ats_open_hi2.toFixed(1)}% vs. open</span> (${sgn(pre.roi_open_hi2_pct, 1)}% ROI, CLV ${sgn(pre.clv_hi2, 2)}) · hindsight T−15m: <span class="blue">${conf.ats_open_hi2.toFixed(1)}%</span></span>
        <span>MAE: close <span class="mono">${close.mae.toFixed(2)}</span>, T−6h <span class="mono">${pre.mae.toFixed(2)}</span></span>
      `;
    }

    function drawCalibration(ctx, C, cx0, cy0, cSize, big) {
      const cxOf = p => cx0 + p * cSize;
      const cyOf = p => cy0 + (1 - p) * cSize;

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(big ? 'How often the home team won (y) for each forecast (x)' : 'Calibration, 2025–26', big ? 0 : cx0, cy0 - 17);

      // Soft 45° diagonal corridor
      ctx.beginPath();
      ctx.moveTo(cxOf(0), cyOf(0.05)); ctx.lineTo(cxOf(0.95), cyOf(1));
      ctx.lineTo(cxOf(1), cyOf(0.95)); ctx.lineTo(cxOf(0.05), cyOf(0));
      ctx.closePath(); ctx.fillStyle = rgba(C.teal, 0.08); ctx.fill();

      for (const t of [0, 0.5, 1]) {
        ctx.beginPath(); ctx.moveTo(cxOf(t), cy0); ctx.lineTo(cxOf(t), cy0 + cSize);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx0, cyOf(t)); ctx.lineTo(cx0 + cSize, cyOf(t)); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(cxOf(0), cyOf(0)); ctx.lineTo(cxOf(1), cyOf(1));
      ctx.save(); ctx.setLineDash([3, 2]); ctx.strokeStyle = C.fg3; ctx.lineWidth = 0.9; ctx.stroke(); ctx.restore();

      const cal = data.calibration.reg26;
      const drawCal = (bins, col, lw, dash = null) => {
        ctx.beginPath();
        bins.forEach((b, i) => { const x = cxOf(b[0]), y = cyOf(b[1]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.save(); if (dash) ctx.setLineDash(dash);
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.restore();
        bins.forEach(b => {
          ctx.beginPath(); ctx.arc(cxOf(b[0]), cyOf(b[1]), 2.4, 0, Math.PI * 2);
          ctx.fillStyle = col; ctx.fill();
        });
      };
      drawCal(cal.vegas_close, C.slate, 1.2, [2.5, 2]);
      drawCal(cal.apex_mkt, C.amber, 2.0);
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('100%', cx0 - 4, cy0); ctx.fillText('50%', cx0 - 4, cy0 + cSize * 0.5); ctx.fillText('0%', cx0 - 4, cy0 + cSize);
      // Micro-legend inside lower-right corner of calibration box
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = C.amber; ctx.fillText('market', cx0 + cSize - 2, cy0 + cSize - 15);
      ctx.fillStyle = C.slate; ctx.fillText('close', cx0 + cSize - 2, cy0 + cSize - 2);
    }

    function drawScorecard(ctx, C, R, mx0, lowTop, mw, lowH, narrow) {
      const sumRows = R.summary.filter(r => !r.label.includes('EPM (T-6h'));
      const bestMae = Math.min(...sumRows.map(r => r.mae));
      const bestBrier = Math.min(...sumRows.map(r => r.brier));
      const bestAcc = Math.max(...sumRows.map(r => r.acc));

      const tight = narrow || mw < 420;
      const colX = tight ? [0, mw - 176, mw - 134, mw - 88, mw - 44, mw] : [0, mw * 0.44, mw * 0.56, mw * 0.68, mw * 0.83, mw];
      const hdrs = tight ? ['ATS on 2+ pt edges', 'MAE', 'Brier', 'Win', window.zhT ? window.zhT('ATS open') : 'Open', window.zhT ? window.zhT('ATS close') : 'Close'] : ['ATS on edges of 2+ points', 'MAE', 'Brier', 'Win', 'ATS open', 'ATS close'];
      ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textBaseline = 'top';
      hdrs.forEach((hd, ci) => { ctx.textAlign = ci === 0 ? 'left' : 'right'; ctx.fillText(hd, mx0 + colX[ci], lowTop - 1); });
      ctx.beginPath(); ctx.moveTo(mx0, lowTop + 11); ctx.lineTo(mx0 + mw, lowTop + 11);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 0.8; ctx.stroke();

      const rStep = Math.min(narrow ? 26 : 21, (lowH - 14) / sumRows.length);
      sumRows.forEach((r, ri) => {
        const ry = lowTop + 14 + ri * rStep;
        const cyR = ry + rStep * 0.48;
        const isApex = r.label.startsWith('APEX');
        const shortLbl = r.label
          .replace('Vegas Opening Line', 'Vegas open')
          .replace('Vegas Closing Line', 'Vegas close')
          .replace('APEX Fundamental (T-6h Pre-Tip)', 'APEX T−6h')
          .replace('APEX Fundamental (T-15m Confirmed)', 'APEX T−15m')
          .replace('APEX + T-1d EPM (T-15m Confirmed)', 'T−15m + EPM')
          .replace('APEX Market-Anchored (vs Open)', 'Market-anchored');
        if (r.label.includes('Market-Anchored')) {
          ctx.fillStyle = rgba(C.amber, 0.07);
          roundRect(ctx, mx0 - 4, ry, mw + 8, rStep - 1, 3); ctx.fill();
        }
        if (ri > 0) {
          ctx.beginPath(); ctx.moveTo(mx0, ry); ctx.lineTo(mx0 + mw, ry);
          ctx.strokeStyle = rgba(C.line, 0.6); ctx.lineWidth = 0.5; ctx.stroke();
        }
        ctx.font = `${isApex ? '600' : '400'} 11px ${C.sans}`;
        ctx.fillStyle = isApex ? C.fg : C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(shortLbl, mx0, cyR);

        const atsO = r.ats_open_hi2 != null ? `${r.ats_open_hi2.toFixed(1)}%` : '—';
        const atsC = r.ats_close_hi2 != null ? `${r.ats_close_hi2.toFixed(1)}%` : '—';
        const vals = [
          { t: r.mae.toFixed(2), win: r.mae <= bestMae + 0.001 },
          { t: r.brier.toFixed(4).slice(1), win: r.brier <= bestBrier + 0.0001 },
          { t: `${r.acc.toFixed(1)}%`, win: r.acc >= bestAcc - 0.05 },
          { t: atsO, win: (r.ats_open_hi2 || 0) >= 55 },
          { t: atsC, win: (r.ats_close_hi2 || 0) >= 54 },
        ];
        ctx.font = `600 11px ${C.mono}`;
        vals.forEach((v, ci) => {
          const vx = mx0 + colX[ci + 1];
          if (v.win) {
            const wCol = ci >= 3 ? C.teal : C.blue;
            const tw = ctx.measureText(v.t).width + 7;
            roundRect(ctx, vx - tw + 3.5, cyR - 6.5, tw, 13, 3);
            ctx.fillStyle = rgba(wCol, 0.11); ctx.fill();
          }
          ctx.textAlign = 'right';
          ctx.fillStyle = v.win ? (ci >= 3 ? C.teal : C.blue) : (isApex ? C.fg2 : C.fg3);
          ctx.fillText(v.t, vx, cyR);
        });
      });
    }

    all('[data-reg]', fig).forEach(b => b.addEventListener('click', () => {
      regime = b.dataset.reg; hoverIdx = -1; calHighlight = false;
      draw();
    }));

    calBtn.addEventListener('click', () => { calHighlight = !calHighlight; regime = 'reg26'; hoverIdx = -1; draw(); });

    onInspect(canvas, (e) => {
      if (stage.classList.contains('cal')) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      const padL = plot.l, padR = plot.r;
      if (py <= plot.bot && px >= padL && px <= rect.width - padR) {
        const n = data.regimes[regime].curve.length;
        const idx = clamp(Math.round(((px - padL) / (rect.width - padL - padR)) * (n - 1)), 0, n - 1);
        if (idx !== hoverIdx) { hoverIdx = idx; draw(); }
      } else if (hoverIdx !== -1) { hoverIdx = -1; draw(); }
    }, () => { if (hoverIdx !== -1) { hoverIdx = -1; draw(); } });

    actions['apex-backtest'] = (act) => {
      calHighlight = false;
      if (act === 'playoffs') regime = 'po26';
      else if (act === 'live27') regime = 'live27';
      else if (act === 'reg26') regime = 'reg26';
      else if (act === 'cal') { regime = 'reg26'; calHighlight = true; }
      hoverIdx = -1; draw();
    };

    fig.classList.add('ready');
    draw();
    new ResizeObserver(draw).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // =========================================================================
  // FIGURE 3: Draggable 3D Kalman State-Space Cube + Physical Weights & Time Ribbons
  // =========================================================================
  async function initKalman(fig) {
    const data = await loadJSON(fig.dataset.src);
    const body = $('.ax-body', fig);
    body.innerHTML = `
      <div class="ax-head">
        <div class="ax-legend">
          <span class="red"><i></i>Wembanyama (#1 +10.0)</span>
          <span class="gold"><i></i>LeBron ★ (41)</span>
          <span class="blue"><i></i>Best fit</span>
        </div>
        <div class="ax-actions tabs">
          <button type="button" data-mode="cube" aria-pressed="true">303 players</button>
          <button type="button" data-mode="ribbons" aria-pressed="false">Nine seasons</button>
          <button type="button" data-mode="weights" aria-pressed="false" hidden>Weights</button>
        </div>
      </div>
      <div class="ax-stage orbit"><canvas role="img"></canvas></div>
      <p class="ax-readout"></p>
      <p class="ax-status visually-hidden" role="status"></p>
    `;

    const stage = $('.ax-stage', fig);
    const canvas = $('canvas', fig);
    const readout = $('.ax-readout', fig);

    let mode = 'cube'; // 'cube' | 'ribbons' | 'weights' (its own view only when narrow)
    let yaw = -0.58, pitch = 0.27, velY = 0;
    let dragging = false, lastX = 0, lastY = 0;
    let hover3D = null, hoverW = -1, hoverRibbon = null, hoverDateX = null;
    let projCache = [];
    let rafId = null;

    const palette = {
      Wembanyama: '#ad2111', LeBron: '#8a5700', Luka: '#0155bf', Curry: '#087353',
      Giannis: '#6d52b3', 'Jokić': '#2f6f95', SGA: '#547500', KAT: '#1f7a48',
      Embiid: '#7b4f8c', 'J. Brown': '#546b82', Edwards: '#c25128', 'C. Flagg': '#2f7186',
    };
    const coreStars = new Set(['Wembanyama', 'LeBron', 'Luka', 'Curry', 'Giannis']);
    const labelStars = new Set(['Luka', 'Curry', 'SGA', 'Giannis', 'Jokić', 'KAT']);

    // Normalize 3D coords: x = O-Kalman (-4..+6), y = D-Kalman (-3..+5), z = Dec 3 xEPM (-5..+12)
    function proj3D(ko, kd, ep, cx, cy, scale) {
      const nx = (ko - 0.5) / 5.2;
      const ny = (kd - 0.2) / 4.2;
      const nz = (ep - 1.5) / 7.5;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const rx = nx * cyw - ny * syw;
      const ry0 = nx * syw + ny * cyw;
      const rz = nz * cp + ry0 * sp;
      const depth = ry0 * cp - nz * sp;
      const persp = 3.4 / (3.4 + depth * 0.85);
      return { sx: cx + rx * scale * persp, sy: cy - rz * scale * persp, depth, persp };
    }

    const fit = (() => {
      const S = data.scatter, n = S.length, mean = f => S.reduce((a, p) => a + f(p), 0) / n;
      const mk = mean(p => p.ko + p.kd), me = mean(p => p.e);
      const slope = mean(p => (p.ko + p.kd - mk) * (p.e - me)) / mean(p => (p.ko + p.kd - mk) ** 2);
      return k => me + slope * (k - mk);
    })();

    const ribbonPadR = w => (w < 560 ? 98 : 122);

    function drawCube() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      const hasSide = w >= 600;
      const leftW = hasSide ? Math.round(w * 0.64) : w;
      const cx = leftW * 0.48, cy = h * 0.58;
      const scale = Math.min(leftW * 0.252, h * 0.27);

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(hasSide ? 'My ratings (floor) against Dec 3 xEPM (height) · drag to turn' : 'My ratings (floor), Dec 3 xEPM (height)', 0, 2);
      canvas.setAttribute('aria-label', '3D scatter of 303 players: the Kalman rating tracks Dunks & Threes xEPM at r = 0.807, with Wembanyama furthest out and LeBron James near the upper middle.');

      // Floor grid at xEPM = -4.5
      const zFloor = -4.5;
      ctx.lineWidth = 0.7;
      for (const gx of [-3, -1, 1, 3, 5]) {
        const a = proj3D(gx, -2.5, zFloor, cx, cy, scale);
        const b = proj3D(gx, 4.5, zFloor, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = gx === 0 ? C.line2 : rgba(C.line2, 0.55); ctx.stroke();
      }
      for (const gy of [-2, 0, 2, 4]) {
        const a = proj3D(-3.5, gy, zFloor, cx, cy, scale);
        const b = proj3D(5.5, gy, zFloor, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = gy === 0 ? C.line2 : rgba(C.line2, 0.55); ctx.stroke();
      }

      // 3D Axis arrows (draw lines under cloud, place endpoint labels cleanly on perimeter)
      const o0 = proj3D(-3.5, -2.5, zFloor, cx, cy, scale);
      const ox = proj3D(5.6, -2.5, zFloor, cx, cy, scale);
      const oy = proj3D(5.6, 4.6, zFloor, cx, cy, scale);
      const oz = proj3D(-3.5, -2.5, 11.0, cx, cy, scale);
      [[o0, ox, 'my offense →', 0, 10], [ox, oy, 'my defense ↗', 22, 2], [o0, oz, '↑ Dec 3 xEPM', 0, -9]].forEach(([a, b, lbl, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = C.fg3; ctx.lineWidth = 0.85; ctx.stroke();
        haloText(ctx, lbl, clamp(b.sx + dx, 44, leftW - 44), clamp(b.sy + dy, 20, h - 8), C.fg3, C.bg, 'center', 'middle', `600 11px ${C.mono}`);
      });

      // The least-squares line of xEPM on my total rating, drawn through the cloud
      const spA = proj3D(-2.6, -1.8, fit(-4.4), cx, cy, scale);
      const spB = proj3D(5.2, 4.8, fit(10), cx, cy, scale);
      ctx.beginPath(); ctx.moveTo(spA.sx, spA.sy); ctx.lineTo(spB.sx, spB.sy);
      ctx.strokeStyle = rgba(C.blue, 0.30); ctx.lineWidth = 3.8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(spA.sx, spA.sy); ctx.lineTo(spB.sx, spB.sy);
      ctx.strokeStyle = C.blue; ctx.lineWidth = 1.25; ctx.stroke();

      // Project & depth-sort all 303 players
      const items = data.scatter.map(p => {
        const pr = proj3D(p.ko, p.kd, p.e, cx, cy, scale);
        const fl = proj3D(p.ko, p.kd, zFloor, cx, cy, scale);
        return { p, ...pr, fx: fl.sx, fy: fl.sy };
      }).sort((a, b) => b.depth - a.depth);
      projCache = items;

      const labelQueue = [];
      items.forEach(it => {
        const p = it.p;
        const isH = hover3D === p;
        const isStar = p.f === 1 || p.f === 2 || labelStars.has(p.sn);
        const rad = (p.f === 1 ? 6.2 : p.f === 2 ? 5.5 : isStar ? 4.2 : clamp(2.0 + p.m / 310, 1.9, 3.5)) * it.persp;

        if (isStar || isH) {
          ctx.beginPath(); ctx.moveTo(it.sx, it.sy); ctx.lineTo(it.fx, it.fy);
          ctx.save(); ctx.setLineDash([2, 2]);
          ctx.strokeStyle = p.f === 1 ? rgba(C.red, 0.5) : p.f === 2 ? rgba(C.gold, 0.55) : rgba(C.blue, isH ? 0.65 : 0.24);
          ctx.lineWidth = isH ? 1.4 : 0.85; ctx.stroke(); ctx.restore();
        }

        if (p.f === 2) {
          drawGoldDiamond(ctx, it.sx, it.sy, rad, C, true);
          labelQueue.push({ pri: 100, sx: it.sx, sy: it.sy, txt: 'LeBron ★', col: C.gold, bold: true });
        } else if (p.f === 1) {
          ctx.beginPath(); ctx.arc(it.sx, it.sy, rad + 4.8, 0, Math.PI * 2);
          ctx.fillStyle = rgba(C.red, 0.14); ctx.fill();
          ctx.strokeStyle = rgba(C.red, 0.5); ctx.lineWidth = 1.15; ctx.stroke();
          drawSphere3D(ctx, it.sx, it.sy, rad, C.red, C.bg, 1, true);
          labelQueue.push({ pri: 110, sx: it.sx, sy: it.sy, txt: 'Wembanyama', col: C.red, bold: true, prefLeft: true });
        } else if (isStar || isH) {
          drawSphere3D(ctx, it.sx, it.sy, isH ? rad + 1.4 : rad, C.blue, C.bg, 0.96, true);
          labelQueue.push({ pri: isH ? 120 : 50, sx: it.sx, sy: it.sy, txt: p.sn, col: isH ? C.fg : C.fg2, bold: isH });
        } else {
          const col = p.e >= 2.0 ? C.teal : (p.e <= -1.5 ? C.slate : C.blue);
          drawSphere3D(ctx, it.sx, it.sy, rad, col, C.bg, clamp(0.40 + (1 - it.depth) * 0.2, 0.26, 0.62), false);
        }
      });

      // Greedy 2D label de-collision across any 3D orbit angle!
      labelQueue.sort((a, b) => b.pri - a.pri);
      const placed = [];
      labelQueue.forEach(lb => {
        const font = `${lb.bold ? '700' : '600'} 11px ${C.sans}`;
        ctx.font = font;
        const tw = ctx.measureText(lb.txt).width + 4;
        const th = 12.5;
        const cands = lb.prefLeft
          ? [[-9, 0, 'right'], [9, 0, 'left'], [-9, -12, 'right'], [-9, 12, 'right']]
          : [[8, -1, 'left'], [-8, -1, 'right'], [8, -13, 'left'], [-8, -13, 'right'], [8, 12, 'left'], [-8, 12, 'right'], [0, -16, 'center']];
        let best = cands[0], nudged = false;
        for (let ci = 0; ci < cands.length; ci++) {
          const [dx, dy, align] = cands[ci];
          const lx = lb.sx + dx, ly = lb.sy + dy;
          const x0 = align === 'right' ? lx - tw : (align === 'center' ? lx - tw * 0.5 : lx);
          const box = { x0, x1: x0 + tw, y0: ly - th * 0.5, y1: ly + th * 0.5 };
          const hit = placed.some(b => !(box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1));
          if (!hit) { best = cands[ci]; nudged = ci >= 2; placed.push(box); break; }
          if (ci === cands.length - 1) placed.push(box);
        }
        const [dx, dy, align] = best;
        if (nudged) {
          ctx.beginPath(); ctx.moveTo(lb.sx, lb.sy); ctx.lineTo(lb.sx + dx * 0.75, lb.sy + dy * 0.75);
          ctx.strokeStyle = rgba(lb.col, 0.45); ctx.lineWidth = 0.7; ctx.stroke();
        }
        haloText(ctx, lb.txt, lb.sx + dx, lb.sy + dy, lb.col, C.bg, align, 'middle', font);
      });

      if (hasSide) {
        ctx.beginPath(); ctx.moveTo(leftW + 2, 16); ctx.lineTo(leftW + 2, h - 10);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.85; ctx.stroke();
        drawWeights(ctx, C, leftW + 14, w - leftW - 20, h);
      }
      showCubeReadout();
    }

    // The weights are stored to three places, so nudge halves the right way.
    const weight = it => sgn(it.w + Math.sign(it.w) * 1e-6, 2);

    function drawWeights(ctx, C, rx, rw, h) {
      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('Learned weights (points per 1σ)', rx, 2);

      const ws = data.weights.slice(0, 10);
      const topY = 30, botY = h - 18;
      const rowH = (botY - topY) / ws.length;
      const lblRight = rx + rw * 0.33;
      const zeroX = rx + rw * 0.57;
      const maxW = 2.1;
      const xW = v => zeroX + (v / maxW) * (rw * 0.34);

      // Subtle vertical reference ticks
      ctx.font = `11px ${C.mono}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      for (const tv of [-0.5, 0, 1]) {
        const tx = xW(tv);
        ctx.beginPath(); ctx.moveTo(tx, topY - 2); ctx.lineTo(tx, botY);
        ctx.strokeStyle = tv === 0 ? C.line2 : rgba(C.line, 0.75); ctx.lineWidth = tv === 0 ? 1.1 : 0.6; ctx.stroke();
        ctx.fillStyle = C.fg3; ctx.fillText(tv === 0 ? '0' : sgn(tv, 1), tx, topY - 3);
      }

      const grpCol = { talent: C.blue, fatigue: C.teal, luck: C.red, context: C.slate };
      ws.forEach((it, i) => {
        const cyW = topY + (i + 0.5) * rowH;
        const isH = hoverW === i;
        if (isH) { ctx.fillStyle = rgba(C.fg, 0.05); ctx.fillRect(rx - 4, topY + i * rowH, rw + 8, rowH); }
        const x1 = xW(it.w);
        const col = grpCol[it.grp] || C.blue;
        ctx.fillStyle = isH ? col : rgba(col, 0.84);
        roundRect(ctx, Math.min(zeroX, x1), cyW - 4.2, Math.max(2, Math.abs(x1 - zeroX)), 8.4, 2); ctx.fill();

        const shortL = it.lbl
          .replace('Confirmed Offense Talent', 'Off Talent')
          .replace('Confirmed Net Talent', 'Net Talent')
          .replace('Shot-Quality Process (xNet)', 'Shot xNet')
          .replace('Confirmed Defense Talent', 'Def Talent')
          .replace('Opponent Back-to-Back', 'Opp B2B')
          .replace('Non-Garbage Net Rating', 'NG Net')
          .replace('Opp Cold 3PT Mirage Fade', 'Opp 3P Luck')
          .replace('Active Injury Shock (Δ)', 'Injury Δ')
          .replace('Own Hot 3PT Streak Fade', 'Own 3P Luck')
          .replace('Eastward Timezone Jet Lag', 'East TZ')
          .replace('Coaching System Residual', 'Coach Res')
          .replace('Dynamic Venue Home Court', 'Venue HCA');
        ctx.font = `${isH ? '700' : '500'} 11px ${C.sans}`; ctx.fillStyle = isH ? C.fg : C.fg2;
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(shortL, lblRight, cyW);

        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = col;
        ctx.textAlign = it.w >= 0 ? 'left' : 'right';
        ctx.fillText(weight(it), it.w >= 0 ? x1 + 4 : x1 - 4, cyW);
      });

      // Whisper-quiet group key along bottom-right
      ctx.font = `500 11px ${C.mono}`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      let kx = rx + rw;
      [['luck', grpCol.luck], ['schedule', grpCol.fatigue], ['talent', grpCol.talent]].forEach(([lbl, col]) => {
        ctx.fillStyle = col; ctx.fillText(lbl, kx, h - 1);
        kx -= ctx.measureText(lbl).width + 12;
      });
    }

    function showCubeReadout() {
      if (hoverW >= 0 && data.weights[hoverW]) {
        const it = data.weights[hoverW];
        readout.innerHTML = `<span><strong>${esc(it.lbl)}</strong> (${weight(it)} pts/1σ) — ${esc(it.desc)}</span><span class="mono">${esc(it.grp)}</span>`;
      } else if (hover3D) {
        const p = hover3D;
        readout.innerHTML = `
          <span><strong>${esc(p.nm)}</strong> (${esc(p.tm)}, ${p.m}m) · My rating <strong class="blue">${sgn(p.k, 2)}</strong> (${sgn(p.ko, 1)} O / ${sgn(p.kd, 1)} D)</span>
          <span class="mono">Dec 3 xEPM <strong class="teal">${sgn(p.e, 2)}</strong></span>
        `;
      } else if (mode === 'weights') {
        readout.innerHTML = `<span>The ten largest learned weights, in points for a one-standard-deviation change.</span><span class="mono">${POINT} a bar</span>`;
      } else {
        readout.innerHTML = `
          <span>My ratings never saw xEPM, and the two still agree at <strong class="blue">r = ${data.corr_r.toFixed(3)}</strong>. Most dots sit close to the line.</span>
          <span class="mono">${stage.clientWidth >= 600 ? 'drag to turn · hover weights' : `drag sideways to turn · ${POINT} a dot`}</span>
        `;
      }
    }

    function drawWeightsOnly() {
      const { ctx, w, h } = setupCanvas(canvas);
      ctx.clearRect(0, 0, w, h);
      drawWeights(ctx, theme(fig), 2, w - 4, h);
      showCubeReadout();
    }

    function drawRibbons() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      const narrow = w < 560;
      const pad = { l: 36, r: ribbonPadR(w), t: 20, b: 26 };
      canvas.setAttribute('aria-label', 'Kalman ratings of 12 stars from 2018 to December 3, 2026: Wembanyama climbs to +10.0 and LeBron James ends at +1.4.');
      const pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
      const toY = iso => { const [y, m, d] = iso.split('-').map(Number); return y + (m - 1) / 12 + (d - 1) / 365.25; };
      const T0 = 2018.75, T1 = 2026.95, yMin = -2.2, yMax = 11.2;
      const xOf = yf => pad.l + ((yf - T0) / (T1 - T0)) * pw;
      const yOf = v => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(narrow ? 'My rating of 12 stars since 2018' : `My rating of 12 stars, 2018 to Dec 3, 2026 · ${POINT} any line or date`, narrow ? 0 : pad.l, 1);

      ctx.font = `11px ${C.mono}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const yv of [-2, 0, 2, 4, 6, 8, 10]) {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = yv === 0 ? C.line2 : C.line; ctx.lineWidth = yv === 0 ? 1.1 : 0.65; ctx.stroke();
        ctx.fillStyle = C.fg3; ctx.fillText(sgn(yv, 0), pad.l - 6, y);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.fg3;
      for (let yr = 2019; yr <= 2026; yr++) {
        const x = xOf(yr);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
        ctx.strokeStyle = rgba(C.line, 0.5); ctx.lineWidth = 0.6; ctx.stroke();
        ctx.fillText(narrow ? `’${yr - 2000}` : String(yr), x, pad.t + ph + 7);
      }

      // Background silver filaments first, then featured/hovered ribbons on top
      const sorted = data.trajectories.slice().sort((a, b) => {
        const wa = (hoverRibbon === a ? 3 : (coreStars.has(a.sn) ? 2 : 1));
        const wb = (hoverRibbon === b ? 3 : (coreStars.has(b.sn) ? 2 : 1));
        return wa - wb;
      });

      const ends = [];
      sorted.forEach(t => {
        const isCore = coreStars.has(t.sn);
        const isH = hoverRibbon === t;
        const dim = hoverRibbon && !isH;
        const col = palette[t.sn] || C.blue;

        ctx.beginPath();
        t.pts.forEach((pt, i) => {
          const x = xOf(toY(pt[0])), y = yOf(pt[1]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = isH ? col : (isCore ? rgba(col, dim ? 0.25 : 0.92) : rgba(C.slate, dim ? 0.1 : 0.24));
        ctx.lineWidth = isH ? 3.0 : (t.flag ? 2.4 : (isCore ? 1.7 : 1.05));
        ctx.stroke();

        if (isCore || isH) {
          const last = t.pts[t.pts.length - 1];
          const ex = xOf(toY(last[0])), ey = yOf(last[1]);
          if (t.flag === 2) drawGoldDiamond(ctx, ex, ey, 4.4, C, isH || true);
          else {
            ctx.beginPath(); ctx.arc(ex, ey, isH ? 4.4 : 3.2, 0, Math.PI * 2);
            ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = C.bg; ctx.lineWidth = 1.1; ctx.stroke();
          }
          ends.push({ t, col, y: ey, isH });
        }
      });

      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
      ends.forEach(e => {
        ctx.font = `${e.isH || e.t.flag ? '700' : '600'} 11px ${C.mono}`;
        ctx.fillStyle = e.col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`${narrow && e.t.flag === 1 ? 'Wemby' : e.t.sn}${e.t.flag === 2 && !narrow ? ' ★' : ''} ${sgn(e.t.k, 1)}`, pad.l + pw + 7, clamp(e.y, pad.t + 6, pad.t + ph - 5));
      });

      if (hoverDateX != null && hoverDateX >= pad.l && hoverDateX <= pad.l + pw) {
        const yf = T0 + ((hoverDateX - pad.l) / pw) * (T1 - T0);
        ctx.beginPath(); ctx.moveTo(hoverDateX, pad.t); ctx.lineTo(hoverDateX, pad.t + ph);
        ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.stroke();
        const yr = Math.floor(yf), mo = clamp(Math.floor((yf - yr) * 12) + 1, 1, 12);
        const mos = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        if (hoverRibbon) {
          let best = hoverRibbon.pts[hoverRibbon.pts.length - 1], bd = 99;
          for (const pt of hoverRibbon.pts) { const d = Math.abs(toY(pt[0]) - yf); if (d < bd) { bd = d; best = pt; } }
          readout.innerHTML = `
            <span><strong>${esc(hoverRibbon.nm)}</strong> (${esc(hoverRibbon.tm)}) · ${esc(best[0])}: <strong class="blue">${sgn(best[1], 2)}</strong> (${sgn(best[2], 1)} O / ${sgn(best[3], 1)} D)</span>
            <span class="mono">Dec 3 xEPM ${sgn(hoverRibbon.e, 2)}</span>
          `;
        } else {
          readout.innerHTML = `<span><strong>${mos[mo - 1]} ${yr}</strong> · ${touch ? 'Tap' : 'Hover over'} any line to isolate a star</span><span class="mono">12 stars</span>`;
        }
      } else if (hoverRibbon) {
        const [, k, off, def] = hoverRibbon.pts[hoverRibbon.pts.length - 1];
        readout.innerHTML = `
          <span><strong>${esc(hoverRibbon.nm)}</strong> (${esc(hoverRibbon.tm)}) · Dec 3: <strong class="blue">${sgn(k, 2)}</strong> (${sgn(off, 1)} O / ${sgn(def, 1)} D)</span>
          <span class="mono">Dec 3 xEPM ${sgn(hoverRibbon.e, 2)}</span>
        `;
      } else {
        readout.innerHTML = `
          <span><strong>My ratings on Dec 3:</strong> <span class="red">Wembanyama +10.03</span> · <span class="blue">Luka +5.43</span> · <span class="teal">Curry +4.41</span> · Giannis +4.34 · <span class="gold">LeBron ★ +1.41</span></span>
          <span class="mono">${POINT} any line</span>
        `;
      }
    }

    function render() {
      const wide = stage.clientWidth >= 600;
      $('[data-mode="weights"]', fig).hidden = wide;
      if (wide && mode === 'weights') mode = 'cube';
      all('[data-mode]', fig).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      stage.classList.toggle('orbit', mode === 'cube');
      if (mode === 'cube') drawCube();
      else if (mode === 'weights') {
        canvas.setAttribute('aria-label', 'Bar chart of the ten largest learned weights: offensive talent +1.70, net talent +1.61, opponent cold three-point luck −0.56, own hot three-point streaks −0.45.');
        drawWeightsOnly();
      } else drawRibbons();
    }

    function spinTick() {
      if (mode === 'cube' && !dragging && Math.abs(velY) > 0.0005) {
        yaw += velY;
        velY *= 0.92;
        drawCube();
        rafId = requestAnimationFrame(spinTick);
      } else rafId = null;
    }

    all('[data-mode]', fig).forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode; hover3D = null; hoverW = -1; hoverRibbon = null; render();
    }));

    canvas.addEventListener('pointerdown', (e) => {
      if (mode !== 'cube') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width >= 600 && (e.clientX - rect.left) > rect.width * 0.66) return;
      dragging = true; lastX = e.clientX; lastY = e.clientY; velY = 0;
      if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId);
    });
    onInspect(canvas, (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      if (mode === 'weights') {
        const idx = Math.floor(((py - 26) / (rect.height - 36)) * 10);
        const nw = (idx >= 0 && idx < 10) ? idx : -1;
        if (nw !== hoverW) { hoverW = nw; render(); }
      } else if (mode === 'cube') {
        if (dragging && e.type === 'pointermove') {
          const dx = e.clientX - lastX, dy = e.clientY - lastY;
          yaw += dx * 0.009;
          pitch = clamp(pitch + dy * 0.008, -0.55, 1.15);
          velY = dx * 0.005;
          lastX = e.clientX; lastY = e.clientY;
          drawCube();
          return;
        }
        const hasSide = rect.width >= 600;
        const leftW = hasSide ? rect.width * 0.66 : rect.width;
        if (hasSide && px > leftW + 4) {
          const idx = Math.floor(((py - 26) / (rect.height - 36)) * 10);
          const nw = (idx >= 0 && idx < 10) ? idx : -1;
          if (nw !== hoverW || hover3D) { hoverW = nw; hover3D = null; drawCube(); }
        } else {
          let best = null, bd = 16;
          for (const it of projCache) {
            const d = Math.hypot(it.sx - px, it.sy - py);
            if (d < bd) { bd = d; best = it.p; }
          }
          if (best !== hover3D || hoverW !== -1) { hover3D = best; hoverW = -1; drawCube(); }
        }
      } else {
        hoverDateX = px;
        const padL = 36, padR = ribbonPadR(rect.width), padT = 20, padB = 26;
        const pw = rect.width - padL - padR, ph = rect.height - padT - padB;
        const toY = iso => { const [y, m, d] = iso.split('-').map(Number); return y + (m - 1) / 12 + (d - 1) / 365.25; };
        let best = null, bd = 14;
        for (const t of data.trajectories) {
          for (const pt of t.pts) {
            const x = padL + ((toY(pt[0]) - 2018.75) / (2026.95 - 2018.75)) * pw;
            const y = padT + ((11.2 - pt[1]) / 13.4) * ph;
            const d = Math.hypot(x - px, y - py);
            if (d < bd) { bd = d; best = t; }
          }
        }
        hoverRibbon = best;
        drawRibbons();
      }
    }, () => {
      dragging = false; hover3D = null; hoverW = -1; hoverRibbon = null; hoverDateX = null; render();
    });
    canvas.addEventListener('pointercancel', () => { dragging = false; });
    canvas.addEventListener('pointerup', () => {
      if (dragging) { dragging = false; if (!reducedMotion && !rafId) rafId = requestAnimationFrame(spinTick); }
    });

    actions['apex-kalman'] = (act) => {
      hover3D = null; hoverW = -1; hoverRibbon = null; hoverDateX = null;
      if (act === 'scatter') mode = 'cube';
      else if (act === 'weights') { mode = stage.clientWidth < 600 ? 'weights' : 'cube'; hoverW = 0; }
      else {
        mode = 'ribbons';
        if (act === 'lebron') hoverRibbon = data.trajectories.find(t => t.sn === 'LeBron') || null;
        if (act === 'wemby') hoverRibbon = data.trajectories.find(t => t.sn === 'Wembanyama') || null;
        if (act === 'flagg') hoverRibbon = data.trajectories.find(t => t.sn === 'C. Flagg') || null;
      }
      render();
    };

    fig.classList.add('ready');
    render();
    new ResizeObserver(render).observe(canvas);
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // =========================================================================
  // FIGURE 4: Direct-on-Canvas Tactical Matchup Instrument (Student-t + 2^q Rug + 240m Simplex Bars)
  // =========================================================================
  async function initMatchupLab(fig) {
    const engine = await loadJSON(fig.dataset.src);
    engine.slate.forEach(s => { s.mkt_det = (s.mkt_det || '').replace(/^SA /, 'SAS '); });
    const body = $('.ax-body', fig);
    const abbrs = Object.keys(engine.teams).sort();
    const slateOrder = ['PHI@ATL', 'SAS@DAL', 'WAS@MIA', 'CLE@CHI', 'UTA@POR'];
    const slateByKey = {};
    engine.slate.forEach(s => { slateByKey[`${s.away}@${s.home}`] = s; });
    const orderedSlate = slateOrder.map(k => slateByKey[k]).filter(Boolean);

    body.innerHTML = `
      <div class="ax-head">
        <div class="ax-legend">
          <span class="blue"><i></i>APEX</span>
          <span class="dash"><i></i>Market</span>
          <span class="gold"><i></i>LeBron ★</span>
        </div>
        <div class="ax-actions pills">
          ${orderedSlate.map((s, i) => `<button type="button" data-slate="${s.away}@${s.home}" aria-pressed="${i === 0}">${s.away} @ ${s.home}</button>`).join('')}
          <button type="button" data-custom="1" aria-pressed="false">30×30</button>
        </div>
      </div>
      <div class="ax-micro pills" data-bar="preset"></div>
      <div class="ax-micro pills" data-bar="custom" hidden>
        <span>Away</span>
        <select aria-label="Away team" data-sel="away">${abbrs.map(a => `<option value="${a}" ${a === 'SAS' ? 'selected' : ''}>${a} (${engine.teams[a].rec})</option>`).join('')}</select>
        <span>@ Home</span>
        <select aria-label="Home team" data-sel="home">${abbrs.map(a => `<option value="${a}" ${a === 'BOS' ? 'selected' : ''}>${a} (${engine.teams[a].rec})</option>`).join('')}</select>
        <button type="button" data-tog="po" aria-pressed="false">Playoff 8-Man</button>
        <button type="button" data-tog="ab2b" aria-pressed="false">Away B2B</button>
        <button type="button" data-tog="hb2b" aria-pressed="false">Home B2B</button>
      </div>
      <div class="ax-stage lab"><canvas role="img"></canvas></div>
      <div class="ax-keys pills" role="group" aria-label="Player status, press to change"></div>
      <p class="ax-readout"></p>
      <p class="ax-status visually-hidden" role="status"></p>
    `;

    const canvas = $('canvas', fig);
    const customBar = $('[data-bar="custom"]', fig);
    const readout = $('.ax-readout', fig);

    let isCustom = false, curSlateKey = 'PHI@ATL';
    let awayAb = 'PHI', homeAb = 'ATL';
    let awaySt = [], homeSt = [];
    let isPlayoff = false, aB2B = false, hB2B = false;
    let curResult = null;
    let animMu = null, animSig = null, animA = {}, animH = {}, rafId = null;
    let hoverMargin = null, hoverBranch = null, hoverZone = null;
    let hitRects = []; // clickable canvas regions (player rows, branch ticks)

    const mapInj = (raw) => isListedOut(raw) ? 'OUT' : (raw === 'Questionable' ? 'GTD' : 'IN');

    function loadSlate(key) {
      isCustom = false; curSlateKey = key;
      const g = slateByKey[key];
      awayAb = g.away; homeAb = g.home;
      isPlayoff = false; aB2B = false; hB2B = false;
      const fld = g.date === '2026-12-03' ? 'i3' : 'i4';
      awaySt = engine.teams[awayAb].roster.map(p => mapInj(p[fld]));
      homeSt = engine.teams[homeAb].roster.map(p => mapInj(p[fld]));
      syncHeader();
      animMu = null; // another game: start from its own curve
      recompute(true);
    }

    function loadCustom(a, h) {
      isCustom = true; awayAb = a; homeAb = h;
      $('[data-sel="away"]', fig).value = a;
      $('[data-sel="home"]', fig).value = h;
      awaySt = engine.teams[awayAb].roster.map(p => mapInj(p.i3));
      homeSt = engine.teams[homeAb].roster.map(p => mapInj(p.i3));
      syncHeader();
      animMu = null; // another game: start from its own curve
      recompute(true);
    }

    const PRESETS = {
      'PHI@ATL': [['phi-in', 'All 4 Sixers in'], ['live', 'Injury report'], ['phi-out', 'All 4 out']],
      'CLE@CHI': [['harden-in', 'Harden in'], ['live', 'Injury report'], ['harden-out', 'Harden out']],
    };
    const presetBar = $('[data-bar="preset"]', fig);
    const keys = $('.ax-keys', fig);

    function cycle(side, idx) {
      const arr = side === 'A' ? awaySt : homeSt;
      arr[idx] = arr[idx] === 'IN' ? 'OUT' : (arr[idx] === 'OUT' ? 'GTD' : 'IN');
      recompute(true);
    }

    // The keyboard route to the player rows, which are drawn on the canvas.
    function syncKeys() {
      const rows = [['A', awayAb, awaySt], ['H', homeAb, homeSt]].flatMap(([side, ab, st]) =>
        engine.teams[ab].roster.slice(0, 7).map((p, idx) => ({ side, idx, text: `${p.nm}, ${ab}: ${st[idx]}` })));
      while (keys.children.length < rows.length) {
        const b = document.createElement('button');
        b.type = 'button';
        b.addEventListener('click', () => cycle(b.dataset.side, +b.dataset.idx));
        keys.appendChild(b);
      }
      rows.forEach((row, i) => {
        const b = keys.children[i];
        b.dataset.side = row.side; b.dataset.idx = row.idx; b.textContent = row.text;
      });
    }

    function syncHeader() {
      presetBar.hidden = isCustom;
      if (!isCustom) presetBar.innerHTML = (PRESETS[curSlateKey] || [['live', 'Injury report'], ['healthy', 'Everyone healthy']])
        .map(([k, lbl]) => `<button type="button" data-pre="${k}">${lbl}</button>`).join('');
      $('[data-tog="po"]', fig).setAttribute('aria-pressed', String(isPlayoff));
      $('[data-tog="ab2b"]', fig).setAttribute('aria-pressed', String(aB2B));
      $('[data-tog="hb2b"]', fig).setAttribute('aria-pressed', String(hB2B));
      all('[data-slate]', fig).forEach(b => b.setAttribute('aria-pressed', String(!isCustom && b.dataset.slate === curSlateKey)));
      $('[data-custom]', fig).setAttribute('aria-pressed', String(isCustom));
      customBar.hidden = !isCustom;
    }

    function applyPreset(pre) {
      const g = slateByKey[curSlateKey];
      const fld = g ? (g.date === '2026-12-03' ? 'i3' : 'i4') : 'i3';
      if (pre === 'live') {
        awaySt = engine.teams[awayAb].roster.map(p => mapInj(p[fld]));
        homeSt = engine.teams[homeAb].roster.map(p => mapInj(p[fld]));
      } else if (pre === 'phi-in' || pre === 'phi-out') {
        const tgt = pre === 'phi-in' ? 'IN' : 'OUT';
        const names = new Set(['LeBron', 'Embiid', 'J. Brown', 'Wade']);
        awaySt = engine.teams.PHI.roster.map(p => names.has(p.sn) ? tgt : mapInj(p.i4));
        homeSt = engine.teams.ATL.roster.map(p => mapInj(p.i4) === 'GTD' ? 'IN' : mapInj(p.i4));
      } else if (pre === 'harden-in' || pre === 'harden-out') {
        const tgt = pre === 'harden-in' ? 'IN' : 'OUT';
        awaySt = engine.teams.CLE.roster.map(p => p.sn === 'Harden' ? tgt : mapInj(p.i3));
        homeSt = engine.teams.CHI.roster.map(p => mapInj(p.i3));
      } else if (pre === 'healthy') {
        awaySt = awaySt.map(() => 'IN');
        homeSt = homeSt.map(() => 'IN');
      }
      recompute(true);
    }

    function recompute(animate = false) {
      const g = !isCustom ? slateByKey[curSlateKey] : null;
      curResult = scoreMatchup(engine, awayAb, homeAb, awaySt, homeSt, {
        isPlayoff, aB2B, hB2B,
        injField: g && g.date === '2026-12-04' ? 'i4' : 'i3',
        muAdj: g ? g.mu_adj : 0,
        totAdj: g ? g.tot_adj : 0,
        sigmaBase: g ? g.sigma : (isPlayoff ? 11.45 : 11.95),
      });

      // On the untouched injury report, show the full model's own percentage, as in the article.
      const same = (ab, st) => engine.teams[ab].roster.every((p, i) => mapInj(p[g.date === '2026-12-04' ? 'i4' : 'i3']) === st[i]);
      if (g && g.apex_wp && same(awayAb, awaySt) && same(homeAb, homeSt)) curResult.pWin = g.apex_wp / 100;

      syncKeys();
      canvas.setAttribute('aria-label', `${awayAb} at ${homeAb}: APEX fair line ${fmtSpread(curResult.mu, homeAb, awayAb)}, ${homeAb} to win ${(curResult.pWin * 100).toFixed(0)}%${g && g.mkt_det ? `, market ${g.mkt_det}` : ''}. Player buttons follow the chart.`);

      if (!animate || reducedMotion || animMu == null) {
        animMu = curResult.mu; animSig = curResult.sigma;
        animA = { ...curResult.aAlloc }; animH = { ...curResult.hAlloc };
        draw();
      } else {
        if (rafId) cancelAnimationFrame(rafId);
        const sMu = animMu, sSig = animSig, tMu = curResult.mu, tSig = curResult.sigma;
        const sA = { ...animA }, sH = { ...animH };
        const t0 = performance.now();
        const step = (now) => {
          const u = clamp((now - t0) / 230, 0, 1);
          const e = 1 - Math.pow(1 - u, 3);
          animMu = lerp(sMu, tMu, e);
          animSig = lerp(sSig, tSig, e);
          for (const k of Object.keys(curResult.aAlloc)) animA[k] = lerp(sA[k] ?? curResult.aAlloc[k], curResult.aAlloc[k], e);
          for (const k of Object.keys(curResult.hAlloc)) animH[k] = lerp(sH[k] ?? curResult.hAlloc[k], curResult.hAlloc[k], e);
          draw();
          if (u < 1) rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      }
    }

    function draw() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      if (!curResult) return;
      hitRects = [];

      const isMob = w < 540;
      const mu = animMu != null ? animMu : curResult.mu;
      const sig = animSig != null ? animSig : curResult.sigma;
      const df = curResult.df;
      const g = !isCustom ? slateByKey[curSlateKey] : null;
      const mktM = (g && g.mkt_sp != null) ? -g.mkt_sp : null;

      // ---- ZONE 1: Student-t Density Wave + 16-Branch 2^q Scenario Rug (top 40%)
      const padL = isMob ? 12 : 20, padR = isMob ? 12 : 20;
      const pw = w - padL - padR;
      const cTop = isMob ? 40 : 30;
      const cBot = isMob ? 148 : 146;
      const cH = cBot - cTop;
      const xMin = -34, xMax = 34;
      const xOf = m => padL + ((m - xMin) / (xMax - xMin)) * pw;
      const peakPdf = studentTPDF(0, df) / sig;
      const yOf = d => cBot - (d / (peakPdf * 1.12)) * cH;

      // Headline
      const spreadTxt = fmtSpread(curResult.mu, homeAb, awayAb);
      const winTxt = `${homeAb} ${(curResult.pWin * 100).toFixed(1)}% · ${awayAb} ${((1 - curResult.pWin) * 100).toFixed(1)}%`;
      const scoreTxt = `${awayAb} ${curResult.awayPts.toFixed(0)}–${curResult.homePts.toFixed(0)} ${homeAb} · O/U ${curResult.tot.toFixed(1)} · Pace ${curResult.expPace.toFixed(1)}`;
      if (isMob) {
        ctx.font = `700 12px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(`APEX: ${spreadTxt}`, padL, 1);
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.blue; ctx.textAlign = 'right';
        ctx.fillText(winTxt, w - padR, 2);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left';
        ctx.fillText(scoreTxt, padL, 18);
      } else {
        ctx.font = `700 13.5px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(`APEX: ${spreadTxt}`, padL, 2);
        const w1 = ctx.measureText(`APEX: ${spreadTxt}   `).width;
        ctx.font = `600 11.2px ${C.mono}`; ctx.fillStyle = C.blue;
        ctx.fillText(winTxt, padL + w1, 3.5);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'right';
        ctx.fillText(scoreTxt, w - padR, 3.5);
      }

      // Shaded Away/Home areas
      const steps = 150;
      const fillBand = (lo, hi, col) => {
        ctx.beginPath(); ctx.moveTo(xOf(lo), cBot);
        for (let i = 0; i <= steps; i++) {
          const m = lo + (i / steps) * (hi - lo);
          ctx.lineTo(xOf(m), yOf(studentTPDF((m - mu) / sig, df) / sig));
        }
        ctx.lineTo(xOf(hi), cBot); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
      };
      fillBand(xMin, 0, rgba(C.slate, 0.13));
      fillBand(0, xMax, rgba(C.blue, 0.15));
      if (mktM != null && Math.abs(mu - mktM) >= 0.5) fillBand(Math.min(mu, mktM), Math.max(mu, mktM), rgba(C.amber, 0.24));

      // Curve stroke & baseline
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const m = xMin + (i / steps) * (xMax - xMin);
        const y = yOf(studentTPDF((m - mu) / sig, df) / sig);
        if (i === 0) ctx.moveTo(xOf(m), y); else ctx.lineTo(xOf(m), y);
      }
      ctx.strokeStyle = C.blue; ctx.lineWidth = 2.1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, cBot); ctx.lineTo(padL + pw, cBot);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.stroke();

      // Zero line
      ctx.beginPath(); ctx.moveTo(xOf(0), cTop + 6); ctx.lineTo(xOf(0), cBot);
      ctx.strokeStyle = rgba(C.line2, 0.9); ctx.lineWidth = 0.9; ctx.stroke();

      // 2^q Scenario Rug along baseline (interactive clickable probability stems!)
      if (curResult.branches.length > 0) {
        const maxW = Math.max(...curResult.branches.map(b => b.w));
        let minBx = 9999, maxBx = 0;
        curResult.branches.forEach(br => {
          const bx = xOf(clamp(br.mu, xMin, xMax));
          minBx = Math.min(minBx, bx); maxBx = Math.max(maxBx, bx);
          const bh = 10 + (br.w / maxW) * 26;
          const isHB = hoverBranch === br;
          const bCol = br.isAllIn ? C.teal : (br.isAllOut ? C.red : C.amber);
          ctx.beginPath(); ctx.moveTo(bx, cBot); ctx.lineTo(bx, cBot - bh);
          ctx.strokeStyle = isHB ? C.fg : rgba(bCol, br.isAllIn || br.isAllOut ? 0.92 : 0.62);
          ctx.lineWidth = isHB ? 2.6 : (br.isAllIn || br.isAllOut ? 2.0 : 1.3);
          ctx.stroke();
          ctx.beginPath(); ctx.arc(bx, cBot - bh, isHB ? 3.2 : 1.9, 0, Math.PI * 2);
          ctx.fillStyle = isHB ? C.fg : bCol; ctx.fill();
          hitRects.push({ type: 'branch', br, x: bx - 5, y: cBot - bh - 6, w: 10, h: bh + 8 });
        });
        if (!isMob) {
          haloText(ctx, `${curResult.branches.length} lineups`, maxBx + 6, cBot - 14, C.amber, C.bg, 'left', 'middle', `600 11px ${C.mono}`);
        }
      }

      // Vegas dashed crimson needle
      if (mktM != null) {
        const mx = xOf(clamp(mktM, xMin, xMax));
        ctx.save(); ctx.setLineDash([3.5, 2.5]);
        ctx.beginPath(); ctx.moveTo(mx, cTop + 4); ctx.lineTo(mx, cBot);
        ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
        const alignM = mx > xOf(mu) ? 'left' : 'right';
        haloText(ctx, `Mkt ${g.mkt_det}`, mx + (alignM === 'left' ? 5 : -5), cTop + 12, C.red, C.bg, alignM, 'middle', `600 11px ${C.mono}`);
      }

      // APEX bold vertical needle
      const ax = xOf(clamp(mu, xMin, xMax));
      ctx.beginPath(); ctx.moveTo(ax, cTop - 2); ctx.lineTo(ax, cBot);
      ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(ax, yOf(studentTPDF(0, df) / sig), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = C.blue; ctx.fill();

      if (mktM != null && Math.abs(curResult.mu - mktM) >= 0.8) {
        const edge = curResult.mu - mktM;
        const side = edge >= 0 ? homeAb : awayAb;
        haloText(ctx, `${sgn(Math.abs(edge), 1)} pt ${side}`, (ax + xOf(mktM)) * 0.5, cTop + cH * 0.44, C.amber, C.bg, 'center', 'middle', `700 11px ${C.mono}`);
      }

      // X ticks
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const m of isMob ? [-28, -14, 0, 14, 28] : [-30, -20, -10, 0, 10, 20, 30]) {
        const lbl = m === 0 ? '0' : (m > 0 ? `${homeAb}+${m}` : `${awayAb}+${-m}`);
        ctx.fillText(lbl, xOf(m), cBot + 3);
      }

      // Hover alternate-spread line
      if (hoverMargin != null && !hoverBranch) {
        const hx = xOf(hoverMargin);
        const pCov = 1 - studentTCDF((hoverMargin - mu) / sig, df);
        ctx.beginPath(); ctx.moveTo(hx, cTop); ctx.lineTo(hx, cBot);
        ctx.strokeStyle = C.fg; ctx.lineWidth = 0.9; ctx.stroke();
        haloText(ctx, `P(${homeAb} > ${sgn(hoverMargin, 1)}) = ${(pCov * 100).toFixed(1)}%`, clamp(hx, padL + 74, w - padR - 74), cTop + 26, C.fg, C.bg, 'center', 'middle', `600 11px ${C.mono}`);
      }

      // ---- ZONE 2: Proportional 5-Driver Diverging Waterfall Bars
      const dTop = cBot + 19;
      const dBot = dTop + (isMob ? 40 : 30);
      ctx.beginPath(); ctx.moveTo(padL, dTop); ctx.lineTo(padL + pw, dTop);
      ctx.strokeStyle = C.line; ctx.lineWidth = 0.75; ctx.stroke();

      const dItems = [
        [isMob ? 'Talent' : 'Talent', curResult.drivers.talent, C.blue, 12],
        [isMob ? 'Inj Δ' : 'Injury Δ', curResult.drivers.inj, curResult.drivers.inj >= 0 ? C.teal : C.red, 6],
        [isMob ? 'Luck' : 'Luck Fade', curResult.drivers.luck, C.amber, 4],
        [isMob ? 'Rest' : 'Rest/B2B', curResult.drivers.rest, C.purple, 3],
        ['HCA', curResult.drivers.hca, C.slate, 3.5],
      ];
      const segW = pw / dItems.length;
      dItems.forEach(([lbl, val, col, maxAbs], idx) => {
        const x0 = padL + idx * segW + (isMob ? 3 : 6);
        const sw = segW - (isMob ? 6 : 12);
        const cx = x0 + sw * 0.5;
        if (isMob) {
          ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(lbl, cx, dTop + 3);
          ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = col;
          ctx.fillText(sgn(val, 1), cx, dTop + 17);
        } else {
          ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(lbl, x0, dTop + 4);
          ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = col; ctx.textAlign = 'right';
          ctx.fillText(sgn(val, 1), x0 + sw, dTop + 4);
        }
        const by = dTop + (isMob ? 32 : 21);
        ctx.fillStyle = rgba(C.line2, 0.55); ctx.fillRect(x0, by, sw, 4);
        const bw = clamp(val / maxAbs, -1, 1) * (sw * 0.48);
        ctx.fillStyle = col;
        ctx.fillRect(bw >= 0 ? cx : cx + bw, by - 0.5, Math.abs(bw), 5);
        ctx.fillStyle = C.fg3; ctx.fillRect(cx - 0.5, by - 1.5, 1, 7);
      });

      // ---- ZONE 3: Direct-on-Canvas Tactile 240-Minute Simplex Allocation Bars (Away | Home)
      const rTop = dBot + 8;
      ctx.beginPath(); ctx.moveTo(padL, rTop - 2); ctx.lineTo(padL + pw, rTop - 2);
      ctx.strokeStyle = C.line; ctx.lineWidth = 0.85; ctx.stroke();

      const colGap = isMob ? 12 : 26;
      const colW = (pw - colGap) / 2;
      const hdrY = rTop + 9;
      const listTop = rTop + 21;
      const rowH = Math.floor((h - listTop - 4) / 7);

      const drawTeamSimplex = (ab, stArr, animAlloc, xStart, isAway) => {
        const tm = engine.teams[ab];
        ctx.font = `700 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(isMob ? `${ab} (${tm.rec})` : `${isAway ? 'AWAY' : 'HOME'} · ${ab} (${tm.rec}) · 240m`, xStart, hdrY);

        if (!isAway) {
          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(isMob ? 'tap a row' : `xEPM · min · ${touch ? 'tap' : 'click'} a row`, xStart + colW, hdrY);
        }

        const nmW = isMob ? 68 : 82;
        const stW = isMob ? 27 : 33;
        const minW = isMob ? 17 : 28;
        const epmW = isMob ? 0 : 34;
        const barX = xStart + nmW + 4;
        const barMaxW = Math.max(24, colW - nmW - stW - minW - epmW - (isMob ? 12 : 18));

        tm.roster.slice(0, 7).forEach((p, idx) => {
          const ry = listTop + idx * rowH;
          const cy = ry + rowH * 0.5;
          const st = stArr[idx];
          const m = animAlloc[p.id] != null ? animAlloc[p.id] : (curResult[isAway ? 'aAlloc' : 'hAlloc'][p.id] || 0);
          const eNet = p.eo + p.ed;
          const isH = hoverZone && hoverZone.type === 'player' && hoverZone.side === (isAway ? 'A' : 'H') && hoverZone.idx === idx;

          if (idx > 0) {
            ctx.beginPath(); ctx.moveTo(xStart, ry); ctx.lineTo(xStart + colW, ry);
            ctx.strokeStyle = rgba(C.line, 0.45); ctx.lineWidth = 0.5; ctx.stroke();
          }
          if (isH) {
            ctx.fillStyle = rgba(C.fg, 0.045);
            ctx.fillRect(xStart - 3, ry, colW + 6, rowH);
          }

          // Name (clean mobile shortening for long hyphenated surnames)
          ctx.font = `${p.lbj || p.wem || isH ? '700' : '500'} 11px ${C.sans}`;
          ctx.fillStyle = st === 'OUT' ? C.fg3 : (p.lbj ? C.gold : (p.wem ? C.red : C.fg));
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          let dispNm = p.lbj ? 'LeBron ★' : (isMob && p.sn === 'Caldwell-Pope' ? 'KCP' : isMob && p.wem ? 'Wemby' : p.sn);
          while (dispNm.length > 3 && ctx.measureText(dispNm).width > nmW) dispNm = dispNm.replace(/…$/, '').slice(0, -1) + '…';
          ctx.fillText(dispNm, xStart, cy);

          // Animated 240-min Simplex Bar Track
          const bh = Math.min(9.5, rowH * 0.44);
          ctx.fillStyle = rgba(C.line, 0.72);
          roundRect(ctx, barX, cy - bh / 2, barMaxW, bh, 2.5); ctx.fill();

          const bw = clamp(m / 41, 0, 1) * barMaxW;
          if (bw > 1) {
            const barCol = p.lbj ? C.gold : (p.wem ? C.red : (eNet >= 2.2 ? C.blue : (eNet >= 0.4 ? C.teal : (eNet <= -1.2 ? C.red : C.slate))));
            ctx.fillStyle = st === 'GTD' ? rgba(C.amber, 0.78) : rgba(barCol, isH ? 0.96 : 0.80);
            roundRect(ctx, barX, cy - bh / 2, bw, bh, 2.5); ctx.fill();
          }

          // Desktop live xEPM column (compact, high info density!)
          if (!isMob) {
            ctx.font = `600 11px ${C.mono}`;
            ctx.fillStyle = st === 'OUT' ? C.fg3 : (eNet >= 1.5 ? C.teal : (eNet <= -1.0 ? C.red : C.fg3));
            ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
            ctx.fillText(sgn(eNet, 1), xStart + colW - stW - minW - 6, cy);
          }

          // Minutes
          ctx.font = `600 11px ${C.mono}`;
          ctx.fillStyle = st === 'OUT' ? C.fg3 : C.fg2;
          ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(isMob ? `${Math.round(m)}` : `${Math.round(m)}m`, xStart + colW - stW - 4, cy);

          // Compact Status Badge (IN / GTD / OUT)
          const stCol = st === 'IN' ? C.teal : (st === 'GTD' ? C.amber : C.red);
          const bx = xStart + colW - stW;
          roundRect(ctx, bx, cy - 6.2, stW, 12.4, 6.2);
          ctx.fillStyle = st === 'IN' ? 'transparent' : rgba(stCol, 0.13); ctx.fill();
          ctx.strokeStyle = rgba(stCol, isH ? 0.9 : 0.48); ctx.lineWidth = 0.85; ctx.stroke();
          ctx.font = `700 11px ${C.mono}`;
          ctx.fillStyle = stCol; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(st, bx + stW * 0.5, cy + 0.4);

          hitRects.push({ type: 'player', side: isAway ? 'A' : 'H', idx, p, x: xStart - 2, y: ry, w: colW + 4, h: rowH });
        });
      };

      drawTeamSimplex(awayAb, awaySt, animA, padL, true);
      drawTeamSimplex(homeAb, homeSt, animH, padL + colW + colGap, false);

      // Single-line hairline readout
      if (hoverBranch) {
        readout.innerHTML = `
          <span><strong>This lineup has a ${(hoverBranch.w * 100).toFixed(1)}% chance:</strong> ${esc(hoverBranch.desc)} → <strong class="blue">${fmtSpread(hoverBranch.mu, homeAb, awayAb)}</strong> (${(hoverBranch.pWin * 100).toFixed(0)}%)</span>
          <span class="mono">${touch ? 'tap' : 'click'} the tick to keep it</span>
        `;
      } else if (curResult.nGtd > 0 && curResult.allIn && curResult.allOut) {
        readout.innerHTML = `
          <span><strong>${1 << curResult.nGtd} possible lineups</strong>, one tick each · All IN: <strong class="teal">${fmtSpread(curResult.allIn.mu, homeAb, awayAb)}</strong> (${(curResult.allIn.pWin * 100).toFixed(0)}%) · All OUT: <strong class="red">${fmtSpread(curResult.allOut.mu, homeAb, awayAb)}</strong> (${(curResult.allOut.pWin * 100).toFixed(0)}%)</span>
          <span class="mono">${mktM != null ? `Edge <strong class="amber">${sgn(curResult.mu - mktM, 1)} pt ${homeAb}</strong>` : `σ = ${curResult.sigma.toFixed(1)}`}</span>
        `;
      } else {
        const edgeTxt = mktM != null ? `Edge <strong class="amber">${sgn(curResult.mu - mktM, 1)} pt ${homeAb}</strong>` : (isPlayoff ? '8-man playoff rotation' : '240-minute rotation');
        readout.innerHTML = `
          <span><strong>${awayAb} @ ${homeAb}</strong> · ${curResult.awayPts.toFixed(0)}–${curResult.homePts.toFixed(0)} · 90% CI <span class="mono">[${sgn(curResult.mu - 1.74 * curResult.sigma, 0)}, ${sgn(curResult.mu + 1.74 * curResult.sigma, 0)}]</span></span>
          <span class="mono">${edgeTxt}</span>
        `;
      }
    }

    // Bind controls & direct-on-canvas pointer hits
    all('[data-slate]', fig).forEach(b => b.addEventListener('click', () => loadSlate(b.dataset.slate)));
    presetBar.addEventListener('click', (e) => { const b = e.target.closest('[data-pre]'); if (b) applyPreset(b.dataset.pre); });
    $('[data-custom]', fig).addEventListener('click', () => loadCustom($('[data-sel="away"]', fig).value, $('[data-sel="home"]', fig).value));
    $('[data-sel="away"]', fig).addEventListener('change', (e) => {
      const a = e.target.value, h = $('[data-sel="home"]', fig).value;
      loadCustom(a, a === h ? (abbrs.find(x => x !== a) || 'BOS') : h);
    });
    $('[data-sel="home"]', fig).addEventListener('change', (e) => {
      const h = e.target.value, a = $('[data-sel="away"]', fig).value;
      loadCustom(a === h ? (abbrs.find(x => x !== h) || 'SAS') : a, h);
    });
    all('[data-tog]', fig).forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.tog;
      if (k === 'po') isPlayoff = !isPlayoff;
      if (k === 'ab2b') aB2B = !aB2B;
      if (k === 'hb2b') hB2B = !hB2B;
      b.setAttribute('aria-pressed', String(k === 'po' ? isPlayoff : (k === 'ab2b' ? aB2B : hB2B)));
      recompute(true);
    }));

    function findHit(px, py) {
      for (const r of hitRects) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return r;
      }
      return null;
    }

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      const hit = findHit(px, py);
      canvas.style.cursor = hit ? 'pointer' : (py <= 150 ? 'crosshair' : 'default');
      if (hit && hit.type === 'branch') {
        hoverBranch = hit.br; hoverMargin = null; hoverZone = hit; draw(); return;
      }
      hoverBranch = null;
      if (hit && hit.type === 'player') {
        hoverZone = hit; hoverMargin = null; draw(); return;
      }
      hoverZone = null;
      if (py >= 26 && py <= 150) {
        const padL = rect.width < 540 ? 12 : 20;
        const m = -34 + ((px - padL) / Math.max(1, rect.width - padL * 2)) * 68;
        hoverMargin = clamp(Math.round(m * 2) / 2, -31, 31);
        draw();
      } else if (hoverMargin != null) { hoverMargin = null; draw(); }
    });
    canvas.addEventListener('pointerleave', () => { hoverMargin = null; hoverBranch = null; hoverZone = null; canvas.style.cursor = 'default'; draw(); });
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const hit = findHit(e.clientX - rect.left, e.clientY - rect.top);
      if (!hit) return;
      if (hit.type === 'player') {
        cycle(hit.side, hit.idx);
      } else if (hit.type === 'branch') {
        hit.br.overrides.forEach(o => { (o.side === 'H' ? homeSt : awaySt)[o.idx] = o.st; });
        hoverBranch = null;
        recompute(true);
      }
    });

    actions['apex-lab'] = (act) => {
      if (act === 'phi-atl') loadSlate('PHI@ATL');
      else if (act === 'phi-all-in') { loadSlate('PHI@ATL'); applyPreset('phi-in'); }
      else if (act === 'phi-all-out') { loadSlate('PHI@ATL'); applyPreset('phi-out'); }
      else if (act === 'sit-lebron') { loadSlate('PHI@ATL'); awaySt[engine.teams.PHI.roster.findIndex(p => p.lbj)] = 'OUT'; recompute(true); }
      else if (act === 'sas-dal') loadSlate('SAS@DAL');
      else if (act === 'was-mia') loadSlate('WAS@MIA');
      else if (act === 'cle-chi') loadSlate('CLE@CHI');
      else if (act === 'harden-in' || act === 'harden-out') { loadSlate('CLE@CHI'); applyPreset(act); }
      else if (act === 'custom-sas-bos') {
        isPlayoff = true; loadCustom('SAS', 'BOS');
      }
    };

    fig.classList.add('ready');
    loadSlate('PHI@ATL');
    new ResizeObserver(draw).observe(canvas);
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // =========================================================================
  // FIGURE 5: Playoff Compression Vector Field & Correlated 7-Game Duel
  // =========================================================================
  async function initPlayoffs(fig) {
    const data = await loadJSON(fig.dataset.src);
    const body = $('.ax-body', fig);
    const byAb = {};
    data.teams.forEach(t => { byAb[t.abbr] = t; });
    const abbrs = data.teams.map(t => t.abbr);

    body.innerHTML = `
      <div class="ax-head">
        <div class="ax-legend">
          <span class="teal"><i></i>Better in the playoffs</span>
          <span class="slate"><i></i>Worse</span>
          <span class="gold"><i></i>PHI ★ (LeBron)</span>
        </div>
        <div class="ax-actions tabs">
          <button type="button" data-mode="field" aria-pressed="true">Shorter rotation</button>
          <button type="button" data-mode="series" aria-pressed="false">Best of seven</button>
          <button type="button" data-mode="bt" aria-pressed="false">2025–26 Bracket</button>
        </div>
      </div>
      <div class="ax-micro pills" data-bar="field" role="group" aria-label="Rotation">
        <button type="button" data-rot="0" aria-pressed="false">Regular season</button>
        <button type="button" data-rot="1" aria-pressed="true">Eight-man playoffs</button>
      </div>
      <div class="ax-micro pills" data-bar="series" hidden>
        <span>Home court</span>
        <select aria-label="Team with home court" data-s="hi">${abbrs.map(a => `<option value="${a}" ${a === 'SAS' ? 'selected' : ''}>${a}</option>`).join('')}</select>
        <span>vs</span>
        <select aria-label="Opponent" data-s="lo">${abbrs.map(a => `<option value="${a}" ${a === 'BOS' ? 'selected' : ''}>${a}</option>`).join('')}</select>
        <button type="button" data-preset="SAS,BOS">SAS–BOS</button>
        <button type="button" data-preset="SAS,HOU">SAS–HOU</button>
        <button type="button" data-preset="BOS,PHI">BOS–PHI ★</button>
        <button type="button" data-preset="NYK,PHI">NYK–PHI ★</button>
      </div>
      <div class="ax-stage"><canvas role="img"></canvas></div>
      <p class="ax-readout"></p>
      <p class="ax-status visually-hidden" role="status"></p>
    `;

    const canvas = $('canvas', fig);
    const serBar = $('[data-bar="series"]', fig), fieldBar = $('[data-bar="field"]', fig);
    const readout = $('.ax-readout', fig);
    let mode = 'field', hiAb = 'SAS', loAb = 'BOS';
    let hoverTm = null, serCache = null, hitNodes = [];
    let rot = 1, rotGoal = 1, rotFrame = 0; // 0: regular-season rotation, 1: eight men

    function setRot(goal, from = rot) {
      cancelAnimationFrame(rotFrame);
      rotGoal = goal; rot = from; hoverTm = null;
      if (reducedMotion) { rot = goal; render(); return; }
      let t0 = null;
      const step = now => {
        if (t0 === null) t0 = now;
        const u = clamp((now - t0) / 650, 0, 1);
        rot = lerp(from, goal, u * u * (3 - 2 * u));
        if (u < 1) rotFrame = requestAnimationFrame(step); else rot = goal;
        if (mode === 'field') drawField();
      };
      render();
      rotFrame = requestAnimationFrame(step);
    }

    function computeSeries() {
      const H = byAb[hiAb], L = byAb[loAb];
      const feat = data.featured_series.find(f => f.high === hiAb && f.low === loAb);
      const pace = Math.min(H.pace, L.pace) + 0.35 * Math.abs(H.pace - L.pace) - 2.6;
      const g1Margin = feat ? -feat.g1_spread_high : ((H.po_rtg - L.po_rtg) * (pace / 100) + H.hca * 1.15);
      const g3Margin = feat ? -feat.g3_spread_low : ((L.po_rtg - H.po_rtg) * (pace / 100) + L.hca * 1.15);
      const sim = sim7GameSeries(g1Margin, g3Margin, 11.45, 4.2, 12000);
      serCache = {
        hiAb, loAb, g1Margin, g3Margin,
        poTot: feat ? feat.po_total : (214.0 + (pace - 95.0) * 1.9),
        poPace: feat ? feat.po_pace : pace,
        hiPct: feat ? feat.high_series_pct : sim.hiPct,
        loPct: feat ? feat.low_series_pct : sim.loPct,
        pGameHi: sim.pGameHi, pGameLo: sim.pGameLo,
        dist: feat ? fitDist(sim.dist, feat) : sim.dist, ind: sim.ind,
        lens: feat ? feat.lengths : sim.lens,
      };
    }

    // Four pairs carry the full model's own forecast (30,000 series, each game with the model's own spread). The page's
    // quicker simulation only splits it over the eight outcomes: scale its rows and columns in turn until the bars add up
    // to the published chance of winning and of each length.
    function fitDist(dist, feat) {
      const d = { ...dist }, n = [4, 5, 6, 7], all4 = n.reduce((a, k) => a + feat.lengths[k], 0);
      for (let i = 0; i < 60; i++) {
        for (const [side, goal] of [['H', feat.high_series_pct], ['L', feat.low_series_pct]]) {
          const f = goal / Math.max(1e-9, n.reduce((a, k) => a + d[side + k], 0));
          n.forEach(k => { d[side + k] *= f; });
        }
        n.forEach(k => {
          const f = (feat.lengths[k] / all4) * 100 / Math.max(1e-9, d['H' + k] + d['L' + k]);
          d['H' + k] *= f; d['L' + k] *= f;
        });
      }
      return d;
    }

    function drawField() {
      const { ctx, w, h } = setupCanvas(canvas);
      canvas.setAttribute('aria-label', 'All 30 teams, regular-season rating against eight-man playoff rating. San Antonio gains most, from +9.85 to +12.33; Oklahoma City gains 2.20; deep teams such as Houston and Detroit slip.');
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      hitNodes = [];

      const hasSide = w >= 600;
      const plotW = hasSide ? Math.round(w * 0.65) : w;
      const pad = { l: 40, r: 22, t: 22, b: 30 };
      const pw = plotW - pad.l - pad.r, ph = h - pad.t - pad.b;
      const vMin = -11.5, vMax = 13.5;
      const xOf = v => pad.l + ((v - vMin) / (vMax - vMin)) * pw;
      const yOf = v => pad.t + ((vMax - v) / (vMax - vMin)) * ph;

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(hasSide ? 'Regular-season rating (x), playoff rating with eight men (y) · click a team to play a series' : 'Regular season (x), eight-man playoffs (y)', hasSide ? pad.l : 0, 1);

      // Shaded upper-left "Playoff Riser" triangle above y = x
      ctx.beginPath();
      ctx.moveTo(xOf(vMin), yOf(vMin)); ctx.lineTo(xOf(vMax), yOf(vMax));
      ctx.lineTo(xOf(vMin), yOf(vMax)); ctx.closePath();
      ctx.fillStyle = rgba(C.teal, 0.045); ctx.fill();

      // Grid & y = x mirror diagonal
      ctx.font = `11px ${C.mono}`;
      for (const v of [-10, -5, 0, 5, 10]) {
        const x = xOf(v), y = yOf(v);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
        ctx.strokeStyle = v === 0 ? C.line2 : C.line; ctx.lineWidth = v === 0 ? 1.1 : 0.65; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
        ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(sgn(v, 0), x, pad.t + ph + 6);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(sgn(v, 0), pad.l - 6, y);
      }
      ctx.beginPath(); ctx.moveTo(xOf(vMin), yOf(vMin)); ctx.lineTo(xOf(vMax), yOf(vMax));
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = C.fg3; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();

      // Whisper-quiet quadrant annotations
      ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = C.teal; ctx.fillText('↑ gains', pad.l + 8, pad.t + 6);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = C.slate; ctx.fillText('↓ loses', pad.l + pw - 6, pad.t + ph - 6);

      const keyLabels = new Set(['SAS', 'HOU', 'BOS', 'LAL', 'POR', 'OKC', 'TOR', 'DEN', 'NYK', 'PHI', 'SAC']);
      data.teams.forEach(t => {
        const x = xOf(t.reg_rtg), y0 = yOf(t.reg_rtg), y1 = yOf(lerp(t.reg_rtg, t.po_rtg, rot));
        const isH = hoverTm === t;
        const isPhi = t.abbr === 'PHI', isSas = t.abbr === 'SAS';
        const col = isPhi ? C.gold : (isSas ? C.red : (t.po_lift >= 0.45 ? C.teal : (t.po_lift <= -0.45 ? C.slate : C.blue)));

        if (Math.abs(y1 - y0) > 2) {
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1);
          ctx.strokeStyle = rgba(col, isH ? 0.95 : 0.72); ctx.lineWidth = isH ? 2.6 : 1.75; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y0, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = C.bg; ctx.fill(); ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1; ctx.stroke();

        if (isPhi) drawGoldDiamond(ctx, x, y1, isH ? 5.6 : 4.8, C, isH);
        else {
          const r = isSas ? 5.8 : (isH ? 5.2 : 3.8);
          drawSphere3D(ctx, x, y1, r, col, C.bg, isH || keyLabels.has(t.abbr) ? 0.95 : 0.55, true);
        }
        hitNodes.push({ type: 'team', t, x, y: y1, r: 12 });

        if (keyLabels.has(t.abbr) || isH) {
          const leftSide = (t.abbr === 'SAS' || t.abbr === 'HOU' || t.abbr === 'OKC');
          const dx = leftSide ? -8 : 7;
          const dy = t.abbr === 'OKC' ? -2 : (t.abbr === 'TOR' ? -8 : (t.abbr === 'DEN' ? 8 : (t.abbr === 'POR' ? 8 : (t.abbr === 'NYK' ? 6 : (t.abbr === 'PHI' ? 1 : -2)))));
          haloText(ctx, isPhi ? 'PHI ★' : t.abbr, x + dx, y1 + dy, isPhi ? C.gold : (isSas ? C.red : C.fg), C.bg, leftSide ? 'right' : 'left', 'middle', `${isPhi || isSas || isH ? '700' : '600'} 11px ${C.mono}`);
        }
      });

      // Right Side Embedded Top Compression Gainers + Quick Duel Launchers (desktop)
      if (hasSide) {
        const rx = plotW + 12, rw = w - rx - 6;
        ctx.beginPath(); ctx.moveTo(plotW + 2, 16); ctx.lineTo(plotW + 2, h - 10);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.85; ctx.stroke();

        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('Who gains most', rx, 2);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
        ctx.fillText('gain · rating', rx + rw, 3);

        const gainers = data.teams.slice().sort((a, b) => b.po_lift - a.po_lift).slice(0, 8);
        const topY = 22, rowH = 24.5;
        gainers.forEach((t, i) => {
          const cy = topY + (i + 0.5) * rowH;
          const isH = hoverTm === t;
          const col = t.abbr === 'PHI' ? C.gold : (t.abbr === 'SAS' ? C.red : C.teal);
          if (isH) { ctx.fillStyle = rgba(C.fg, 0.05); ctx.fillRect(rx - 3, topY + i * rowH, rw + 6, rowH); }
          ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText(t.abbr === 'PHI' ? 'PHI ★' : t.abbr, rx, cy);
          const bx = rx + 39, bMax = rw - 118;
          const bw = clamp(t.po_lift / 2.6, 0, 1) * bMax * rot;
          ctx.fillStyle = rgba(col, 0.16); roundRect(ctx, bx, cy - 4, bMax, 8, 2); ctx.fill();
          ctx.fillStyle = col; roundRect(ctx, bx, cy - 4, bw, 8, 2); ctx.fill();
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg; ctx.textAlign = 'right';
          ctx.fillText(`${sgn(t.po_lift, 2)}`, rx + rw - 42, cy);
          ctx.fillStyle = C.fg3; ctx.fillText(`${sgn(t.po_rtg, 1)}`, rx + rw, cy);
          hitNodes.push({ type: 'team', t, rect: { x: rx - 3, y: topY + i * rowH, w: rw + 6, h: rowH } });
        });

        // Sleek Hairline 2x2 Quick 7-Game Duel Strip
        const qY = topY + 8 * rowH + 12;
        ctx.beginPath(); ctx.moveTo(rx, qY - 5); ctx.lineTo(rx + rw, qY - 5);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText('Play a series', rx, qY);
        const duels = [['SAS', 'BOS'], ['SAS', 'HOU'], ['BOS', 'PHI'], ['NYK', 'PHI']];
        duels.forEach(([hA, lA], di) => {
          const cx = rx + (di % 2) * (rw * 0.51);
          const cy = qY + 15 + Math.floor(di / 2) * 23;
          const cw = rw * 0.48;
          const isPhiD = lA === 'PHI';
          roundRect(ctx, cx, cy, cw, 19, 4);
          ctx.fillStyle = rgba(isPhiD ? C.gold : C.blue, 0.06); ctx.fill();
          ctx.strokeStyle = rgba(isPhiD ? C.gold : C.blue, 0.30); ctx.lineWidth = 0.8; ctx.stroke();
          ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = isPhiD ? C.gold : C.blue; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${hA} vs ${lA}${isPhiD ? ' ★' : ''}`, cx + cw * 0.5, cy + 9.8);
          hitNodes.push({ type: 'duel', hi: hA, lo: lA, rect: { x: cx, y: cy, w: cw, h: 19 } });
        });
      }

      if (hoverTm) {
        const t = hoverTm;
        const stars = t.top3.map(s => `${s.sn}${s.lbj ? ' ★' : ''} (${sgn(s.e, 1)})`).join(' · ');
        readout.innerHTML = `
          <span><strong>${t.abbr}</strong> (${t.rec}) · Regular season <span class="mono">${sgn(t.reg_rtg, 2)}</span> → playoffs <strong class="teal">${sgn(t.po_rtg, 2)}</strong> (<span class="mono">${sgn(t.po_lift, 2)}</span>) · ${stars}</span>
          <span class="mono">${touch ? 'tap' : 'click'} to play a series</span>
        `;
      } else {
        readout.innerHTML = `
          <span><strong>What eight men are worth, per 100 possessions:</strong> <span class="red">SAS +2.48</span> (+9.85 → +12.33) · <span class="teal">OKC +2.20</span> · TOR +1.42 · DEN +1.35 · <span class="gold">PHI ★ +0.65</span></span>
          <span class="mono">${touch ? 'tap' : 'click'} a team to play a series</span>
        `;
      }
    }

    function drawSeries() {
      const { ctx, w, h } = setupCanvas(canvas);
      const narrow = w < 540;
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      if (!serCache) computeSeries();
      const S = serCache;
      canvas.setAttribute('aria-label', `${S.hiAb} against ${S.loAb} over seven games: ${S.hiAb} wins ${S.hiPct.toFixed(1)}% and ${S.loAb} ${S.loPct.toFixed(1)}%, with the chance of each series length.`);

      const pad = narrow ? { l: 4, r: 4 } : { l: 26, r: 26 };
      const pw = w - pad.l - pad.r;
      const hiCol = S.hiAb === 'SAS' ? C.red : (S.hiAb === 'PHI' ? C.gold : C.blue);
      const loCol = S.loAb === 'PHI' ? C.gold : (S.loAb === 'SAS' ? C.red : C.teal);

      // Split Win-Prob Bar
      const barY = 24, barH = 20;
      const splitX = pad.l + (S.hiPct / 100) * pw;
      roundRect(ctx, pad.l, barY, Math.max(4, splitX - pad.l - 1), barH, 3);
      ctx.fillStyle = hiCol; ctx.fill();
      roundRect(ctx, splitX + 1, barY, Math.max(4, pad.l + pw - splitX - 1), barH, 3);
      ctx.fillStyle = loCol; ctx.fill();

      ctx.font = `700 12px ${C.sans}`; ctx.fillStyle = hiCol; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(`${S.hiAb} (HCA)  ${S.hiPct.toFixed(1)}%`, pad.l, barY - 4);
      ctx.fillStyle = loCol; ctx.textAlign = 'right';
      ctx.fillText(`${S.loPct.toFixed(1)}%  ${S.loAb}`, pad.l + pw, barY - 4);

      // 7-Game Visual 2-2-1-1-1 Court Sequence Strip!
      const seqY = barY + barH + 14;
      const seqH = narrow ? 52 : 40;
      const gW = pw / 7;
      const homeSeq = [true, true, false, false, true, false, true];
      homeSeq.forEach((isHi, gi) => {
        const gx = pad.l + gi * gW + 2;
        const gw = gW - 4;
        const pHWin = isHi ? S.pGameHi : S.pGameLo;
        const host = isHi ? S.hiAb : S.loAb;
        const gSp = isHi ? -S.g1Margin : -S.g3Margin;
        ctx.fillStyle = rgba(isHi ? hiCol : loCol, 0.08);
        roundRect(ctx, gx, seqY, gw, seqH, 4); ctx.fill();
        ctx.strokeStyle = rgba(isHi ? hiCol : loCol, 0.28); ctx.lineWidth = 0.8; ctx.stroke();

        ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = isHi ? hiCol : loCol; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        if (narrow) {
          ctx.fillText(`G${gi + 1}`, gx + gw * 0.5, seqY + 3);
          ctx.fillText(`@${host}`, gx + gw * 0.5, seqY + 16);
        } else ctx.fillText(`G${gi + 1} @${host}`, gx + gw * 0.5, seqY + 4);
        const bx = gx + 5, bw = gw - 10, by = seqY + (narrow ? 31 : 19);
        ctx.fillStyle = rgba(loCol, 0.35); ctx.fillRect(bx, by, bw, 3.8);
        ctx.fillStyle = hiCol; ctx.fillRect(bx, by, bw * (pHWin / 100), 3.8);
        ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3;
        ctx.fillText(w >= 540 ? `${Math.round(pHWin)}% · ${sgn(gSp, 1)}` : `${Math.round(pHWin)}%`, gx + gw * 0.5, by + 7);
      });

      // 8-Outcome Probability Skyline + Naive Independent (tau=0) Dashed Contour!
      const bars = [
        { k: 'H4', lbl: `${S.hiAb} 4–0`, v: S.dist.H4, ind: S.ind.H4, col: hiCol },
        { k: 'H5', lbl: `${S.hiAb} 4–1`, v: S.dist.H5, ind: S.ind.H5, col: hiCol },
        { k: 'H6', lbl: `${S.hiAb} 4–2`, v: S.dist.H6, ind: S.ind.H6, col: hiCol },
        { k: 'H7', lbl: `${S.hiAb} 4–3`, v: S.dist.H7, ind: S.ind.H7, col: hiCol },
        { k: 'L7', lbl: `${S.loAb} 4–3`, v: S.dist.L7, ind: S.ind.L7, col: loCol },
        { k: 'L6', lbl: `${S.loAb} 4–2`, v: S.dist.L6, ind: S.ind.L6, col: loCol },
        { k: 'L5', lbl: `${S.loAb} 4–1`, v: S.dist.L5, ind: S.ind.L5, col: loCol },
        { k: 'L4', lbl: `${S.loAb} 4–0`, v: S.dist.L4, ind: S.ind.L4, col: loCol },
      ];
      const topY = seqY + seqH + (narrow ? 40 : 24), botY = h - (narrow ? 40 : 28);
      const chartH = botY - topY;
      const maxV = Math.max(26, ...bars.map(b => Math.max(b.v, b.ind))) * 1.18;
      const bw = pw / bars.length;

      ctx.beginPath(); ctx.moveTo(pad.l, botY); ctx.lineTo(pad.l + pw, botY);
      ctx.strokeStyle = C.line2; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad.l + pw * 0.5, topY); ctx.lineTo(pad.l + pw * 0.5, botY + 3);
      ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = C.line2; ctx.stroke(); ctx.restore();

      bars.forEach((b, i) => {
        const bx = pad.l + i * bw + bw * 0.14;
        const barW = bw * 0.72;
        const bh = (b.v / maxV) * chartH;
        const ih = (b.ind / maxV) * chartH;

        ctx.fillStyle = rgba(b.col, 0.84);
        roundRect(ctx, bx, botY - bh, barW, bh, 2.5); ctx.fill();

        // Dashed outline of naive independent coin-flip (tau = 0) showing correlation tail widening!
        ctx.save(); ctx.setLineDash([2.5, 2]);
        ctx.strokeStyle = C.fg2; ctx.lineWidth = 1.15;
        ctx.strokeRect(bx + 1, botY - ih, barW - 2, ih);
        ctx.restore();

        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = b.col; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(`${b.v.toFixed(1)}%`, bx + barW * 0.5, botY - Math.max(bh, ih) - 3);
        ctx.font = `500 11px ${C.sans}`; ctx.fillStyle = C.fg2; ctx.textBaseline = 'top';
        ctx.fillText(narrow ? b.lbl.slice(b.lbl.indexOf(' ') + 1) : b.lbl, bx + barW * 0.5, botY + 6);
      });
      if (narrow) {
        ctx.font = `600 11px ${C.sans}`;
        ctx.fillStyle = hiCol; ctx.fillText(`${S.hiAb} wins`, pad.l + pw * 0.25, botY + 22);
        ctx.fillStyle = loCol; ctx.fillText(`${S.loAb} wins`, pad.l + pw * 0.75, botY + 22);
      }

      ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      if (narrow) {
        ctx.fillText('solid: games correlated (τ = 4.2)', pad.l + pw, topY - 32);
        ctx.fillText('dashed: independent (τ = 0)', pad.l + pw, topY - 18);
      } else ctx.fillText('dashed: independent games (τ = 0) · solid: correlated (τ = 4.2)', pad.l + pw, topY - 14);

      readout.innerHTML = `
        <span><strong>${S.hiAb} vs. ${S.loAb}</strong> · G1 ${fmtSpread(S.g1Margin, S.hiAb, S.loAb)} · G3 ${fmtSpread(S.g3Margin, S.loAb, S.hiAb)} · Playoff O/U <span class="mono">${S.poTot.toFixed(1)}</span> (Pace ${S.poPace.toFixed(1)})</span>
        <span class="mono">4g ${Number(S.lens[4]).toFixed(1)}% · 5g ${Number(S.lens[5]).toFixed(1)}% · 6g ${Number(S.lens[6]).toFixed(1)}% · 7g ${Number(S.lens[7]).toFixed(1)}%</span>
      `;
    }

    function drawBracket() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      canvas.setAttribute('aria-label', 'All 15 series of the 2025–26 playoffs. APEX and Vegas each picked the winner in 9.');
      if (w < 540) { drawBracketList(ctx, C, w, h); showBracketReadout(); return; }
      ctx.fillText('2025–26 playoffs, all 15 series · thick bar: APEX win % before the series · thin bar: Vegas', 8, 1);

      const rounds = [1, 2, 3, 4];
      const rNames = ['Round 1 (8)', 'Conf Semis (4)', 'Conf Finals (2)', 'NBA Finals (1)'];
      const colW = (w - 16) / 4;
      const topY = 26;
      const centers = [[], [], [], []];

      rounds.forEach((rn, ci) => {
        const list = data.backtest_series.filter(s => s.round === rn);
        const x0 = 8 + ci * colW;
        const cw = colW - 14;
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(rNames[ci], x0, topY);

        const availH = h - topY - 22;
        const cardH = Math.min(56, (availH - (list.length - 1) * 4) / list.length);
        const yStep = availH / list.length;

        list.forEach((s, si) => {
          const cy = topY + 16 + si * yStep + (yStep - cardH) * 0.5;
          centers[ci].push({ xR: x0 + cw, xL: x0, yM: cy + cardH * 0.5 });
          const ok = s.apex_correct === 1;
          const col = ok ? C.teal : C.red;
          const isPhi = s.matchup.includes('PHI');

          ctx.fillStyle = rgba(col, 0.06);
          roundRect(ctx, x0, cy, cw, cardH, 4); ctx.fill();
          ctx.strokeStyle = rgba(isPhi ? C.gold : col, 0.35); ctx.lineWidth = 0.85; ctx.stroke();

          ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = isPhi ? C.gold : C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(s.matchup, x0 + 6, cy + 4);
          ctx.fillStyle = col; ctx.textAlign = 'right';
          ctx.fillText(ok ? '✓' : '✗', x0 + cw - 5, cy + 4);

          const bx = x0 + 6, bw = cw - 12, by = cy + Math.min(21, cardH * 0.44);
          ctx.fillStyle = rgba(C.line2, 0.6); ctx.fillRect(bx, by, bw, 3.8);
          ctx.fillStyle = col; ctx.fillRect(bx, by, bw * (s.apex_ser_p / 100), 3.8);
          ctx.fillStyle = C.slate; ctx.fillRect(bx, by + 4.8, bw * (s.vegas_ser_p / 100), 2.2);

          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg2; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(`${s.actual}`, x0 + 6, cy + cardH - 3);
          ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
          ctx.fillText(`${s.apex_ser_p.toFixed(0)}%`, x0 + cw - 5, cy + cardH - 3);
        });
      });

      // Delicate hairline tournament bracket connectors between rounds
      ctx.strokeStyle = rgba(C.line2, 0.85); ctx.lineWidth = 0.8;
      for (let ci = 0; ci < 3; ci++) {
        for (let ni = 0; ni < centers[ci + 1].length; ni++) {
          const a = centers[ci][ni * 2], b = centers[ci][ni * 2 + 1], dst = centers[ci + 1][ni];
          if (!a || !b || !dst) continue;
          const xm = (a.xR + dst.xL) * 0.5;
          ctx.beginPath();
          ctx.moveTo(a.xR, a.yM); ctx.lineTo(xm, a.yM); ctx.lineTo(xm, b.yM); ctx.lineTo(b.xR, b.yM);
          ctx.moveTo(xm, dst.yM); ctx.lineTo(dst.xL, dst.yM);
          ctx.stroke();
        }
      }

      showBracketReadout();
    }

    function drawBracketList(ctx, C, w, h) {
      ctx.fillText('Win % before the series', 0, 1);
      ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'right';
      ctx.fillText('thick: APEX · thin: Vegas', w, 1);
      const names = ['Round 1', 'Conference semifinals', 'Conference finals', 'NBA Finals'];
      const top = 20, rowH = (h - top) / (data.backtest_series.length + names.length);
      const barX = 150, barW = w - barX - 50;
      let y = top;
      names.forEach((name, ri) => {
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(name, 0, y + rowH * 0.6);
        y += rowH;
        data.backtest_series.filter(s => s.round === ri + 1).forEach(s => {
          const cy = y + rowH * 0.5, ok = s.apex_correct === 1, col = ok ? C.teal : C.red;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.strokeStyle = C.line; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'left';
          ctx.fillStyle = s.matchup.includes('PHI') ? C.gold : C.fg;
          ctx.fillText(s.matchup, 0, cy);
          ctx.font = `11px ${C.mono}`; ctx.fillStyle = C.fg2;
          ctx.fillText(s.actual.replace(/[()]/g, ''), 76, cy);
          ctx.fillStyle = rgba(C.line2, 0.6); ctx.fillRect(barX, cy - 4, barW, 4);
          ctx.fillStyle = col; ctx.fillRect(barX, cy - 4, barW * (s.apex_ser_p / 100), 4);
          ctx.fillStyle = C.slate; ctx.fillRect(barX, cy + 2, barW * (s.vegas_ser_p / 100), 2);
          ctx.textAlign = 'right'; ctx.fillStyle = col;
          ctx.fillText(`${s.apex_ser_p.toFixed(0)}% ${ok ? '✓' : '✗'}`, w, cy);
          y += rowH;
        });
      });
    }

    function showBracketReadout() {
      readout.innerHTML = `
        <span><strong>APEX and Vegas made the same 15 picks</strong> and got <strong class="teal">9</strong> right. Both missed some big ones (NYK over SAS, SAS over OKC, PHI over BOS)</span>
        <span class="mono">Brier, lower is better: APEX 0.271 · Vegas 0.244</span>
      `;
    }

    function render() {
      all('[data-mode]', fig).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      serBar.hidden = mode !== 'series';
      fieldBar.hidden = mode !== 'field';
      all('[data-rot]', fig).forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.rot === rotGoal)));
      canvas.parentNode.classList.toggle('bracket', mode === 'bt');
      if (mode === 'field') drawField();
      else if (mode === 'series') drawSeries();
      else drawBracket();
    }

    all('[data-mode]', fig).forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; render(); }));
    all('[data-rot]', fig).forEach(b => b.addEventListener('click', () => setRot(+b.dataset.rot)));
    $('[data-s="hi"]', fig).addEventListener('change', (e) => {
      hiAb = e.target.value;
      if (hiAb === loAb) { loAb = abbrs.find(x => x !== hiAb); $('[data-s="lo"]', fig).value = loAb; }
      serCache = null; render();
    });
    $('[data-s="lo"]', fig).addEventListener('change', (e) => {
      loAb = e.target.value;
      if (hiAb === loAb) { hiAb = abbrs.find(x => x !== loAb); $('[data-s="hi"]', fig).value = hiAb; }
      serCache = null; render();
    });
    all('[data-preset]', fig).forEach(b => b.addEventListener('click', () => {
      const [h, l] = b.dataset.preset.split(',');
      hiAb = h; loAb = l; $('[data-s="hi"]', fig).value = h; $('[data-s="lo"]', fig).value = l;
      serCache = null; mode = 'series'; render();
    }));

    canvas.addEventListener('pointermove', (e) => {
      if (mode !== 'field') { canvas.style.cursor = 'default'; return; }
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      let hitT = null, overBtn = false;
      for (const n of hitNodes) {
        if (n.rect) {
          if (px >= n.rect.x && px <= n.rect.x + n.rect.w && py >= n.rect.y && py <= n.rect.y + n.rect.h) {
            if (n.type === 'team') hitT = n.t;
            overBtn = true; break;
          }
        } else if (Math.hypot(n.x - px, n.y - py) < n.r) {
          hitT = n.t; overBtn = true; break;
        }
      }
      canvas.style.cursor = overBtn ? 'pointer' : 'default';
      if (hitT !== hoverTm) { hoverTm = hitT; drawField(); }
    });
    canvas.addEventListener('pointerleave', () => { if (hoverTm) { hoverTm = null; if (mode === 'field') drawField(); } });
    canvas.addEventListener('click', (e) => {
      if (mode !== 'field') return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      for (const n of hitNodes) {
        if (n.rect && px >= n.rect.x && px <= n.rect.x + n.rect.w && py >= n.rect.y && py <= n.rect.y + n.rect.h) {
          if (n.type === 'duel') { hiAb = n.hi; loAb = n.lo; }
          else { hiAb = n.t.abbr === 'SAS' ? 'SAS' : n.t.abbr; loAb = n.t.abbr === 'SAS' ? 'BOS' : 'SAS'; if (byAb[loAb].po_rtg > byAb[hiAb].po_rtg) [hiAb, loAb] = [loAb, hiAb]; }
          $('[data-s="hi"]', fig).value = hiAb; $('[data-s="lo"]', fig).value = loAb;
          serCache = null; mode = 'series'; render(); return;
        } else if (!n.rect && Math.hypot(n.x - px, n.y - py) < n.r) {
          hiAb = n.t.abbr === 'SAS' ? 'SAS' : n.t.abbr;
          loAb = n.t.abbr === 'SAS' ? 'BOS' : 'SAS';
          if (byAb[loAb].po_rtg > byAb[hiAb].po_rtg) [hiAb, loAb] = [loAb, hiAb];
          $('[data-s="hi"]', fig).value = hiAb; $('[data-s="lo"]', fig).value = loAb;
          serCache = null; mode = 'series'; render(); return;
        }
      }
    });

    actions['apex-playoffs'] = (act) => {
      if (act === 'lift') { mode = 'field'; setRot(1, 0); return; }
      if (act === 'bt') mode = 'bt';
      else if (act.includes('-')) {
        const [h, l] = act.toUpperCase().split('-');
        if (byAb[h] && byAb[l]) { hiAb = h; loAb = l; $('[data-s="hi"]', fig).value = h; $('[data-s="lo"]', fig).value = l; serCache = null; mode = 'series'; }
      }
      render();
    };

    fig.classList.add('ready');
    render();
    new ResizeObserver(render).observe(canvas);
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // =========================================================================
  // FIGURE 6: 10,000-Sim Bézier Survival Streams + Title Ring & Elastic Mirage Field
  // =========================================================================
  async function initTitle(fig) {
    const data = await loadJSON(fig.dataset.src);
    const body = $('.ax-body', fig);
    body.innerHTML = `
      <div class="ax-head">
        <div class="ax-legend">
          <span class="red"><i></i>SAS</span>
          <span class="purple"><i></i>West</span>
          <span class="blue"><i></i>East</span>
          <span class="gold"><i></i>PHI ★ (LeBron)</span>
        </div>
        <div class="ax-actions tabs">
          <button type="button" data-mode="streams" aria-pressed="true">Title odds</button>
          <button type="button" data-mode="mirage" aria-pressed="false">Record vs. rating</button>
        </div>
      </div>
      <div class="ax-micro pills" data-bar="conf" role="group" aria-label="Conference">
        ${['All', 'East', 'West'].map(c => `<button type="button" data-conf="${c}" aria-pressed="${c === 'All'}">${c === 'All' ? 'Both conferences' : c}</button>`).join('')}
      </div>
      <div class="ax-stage"><canvas role="img"></canvas></div>
      <p class="ax-readout"></p>
      <p class="ax-status visually-hidden" role="status"></p>
    `;

    const canvas = $('canvas', fig);
    const readout = $('.ax-readout', fig);
    let mode = 'streams', confFilter = 'All';
    let hoverTm = null, ringSlices = [];

    const teamCol = (t, C) => (t.abbr === 'PHI' ? C.gold : (t.abbr === 'SAS' ? C.red : (t.conf === 'West' ? C.purple : C.blue)));

    function drawStreams() {
      const { ctx, w, h } = setupCanvas(canvas);
      canvas.setAttribute('aria-label', 'Chance of reaching each playoff round in 10,000 simulations. San Antonio wins the title in 49.7%, Houston 11.7%, Boston 8.8% and Philadelphia 1.0%.');
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);
      ringSlices = [];

      const hasRing = w >= 600;
      const leftW = hasRing ? Math.round(w * 0.63) : w;
      const list = (confFilter === 'All' ? data.teams : data.teams.filter(t => t.conf === confFilter))
        .slice().sort((a, b) => b.title_pct - a.title_pct || b.fin_pct - a.fin_pct).slice(0, 11);

      const pad = { l: 78, r: 44, t: 32, b: 14 };
      const pw = leftW - pad.l - pad.r, ph = h - pad.t - pad.b;
      const stages = ['Playoffs', 'Conf Fin', 'Finals', 'Title'];
      const sx = stages.map((_, i) => pad.l + (i / (stages.length - 1)) * pw);
      const rowH = ph / list.length;

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('How far each team got in 10,000 simulated seasons', 4, 1);

      // Vertical stage rails
      stages.forEach((st, i) => {
        ctx.beginPath(); ctx.moveTo(sx[i], pad.t); ctx.lineTo(sx[i], pad.t + ph);
        ctx.strokeStyle = i === 3 ? C.line2 : C.line; ctx.lineWidth = i === 3 ? 1.2 : 0.75; ctx.stroke();
        ctx.font = `600 11px ${C.mono}`; ctx.fillStyle = i === 3 ? C.fg : C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(st, sx[i], pad.t - 4);
      });

      // Curved Bézier tapered survival ribbons!
      list.forEach((t, i) => {
        const cy = pad.t + (i + 0.5) * rowH;
        const isH = hoverTm === t;
        const dim = hoverTm && !isH;
        const col = teamCol(t, C);
        const vals = [t.po_pct, t.cf_pct, t.fin_pct, t.title_pct];
        const maxHalf = rowH * 0.42;
        const hs = vals.map((v, si) => Math.max(si === 3 ? 1.1 : 0.8, Math.pow(v / 100, 0.72) * maxHalf));

        // Top & bottom cubic Bézier envelope across the 4 stage gates
        ctx.beginPath();
        ctx.moveTo(sx[0], cy - hs[0]);
        for (let k = 0; k < 3; k++) {
          const xm = (sx[k] + sx[k + 1]) * 0.5;
          ctx.bezierCurveTo(xm, cy - hs[k], xm, cy - hs[k + 1], sx[k + 1], cy - hs[k + 1]);
        }
        ctx.lineTo(sx[3], cy + hs[3]);
        for (let k = 2; k >= 0; k--) {
          const xm = (sx[k] + sx[k + 1]) * 0.5;
          ctx.bezierCurveTo(xm, cy + hs[k + 1], xm, cy + hs[k], sx[k], cy + hs[k]);
        }
        ctx.closePath();
        const grad = ctx.createLinearGradient(sx[0], 0, sx[3], 0);
        grad.addColorStop(0, rgba(col, dim ? 0.08 : (isH ? 0.34 : 0.20)));
        grad.addColorStop(0.65, rgba(col, dim ? 0.14 : (isH ? 0.65 : 0.46)));
        grad.addColorStop(1, rgba(col, dim ? 0.25 : (isH ? 0.98 : 0.88)));
        ctx.fillStyle = grad; ctx.fill();
        if (isH) { ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.stroke(); }

        // Subtle etched survival percentages directly along top-3 or hovered stream!
        if (isH || i <= 2) {
          ctx.font = `600 11px ${C.mono}`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          [[sx[1], `${Math.round(t.cf_pct)}%`], [sx[2], `${Math.round(t.fin_pct)}%`]].forEach(([gx, txt]) => {
            if (t.abbr === 'SAS') {
              ctx.fillStyle = '#ffffff';
              ctx.fillText(txt, gx, cy);
            } else {
              haloText(ctx, txt, gx, cy, col, C.bg, 'center', 'middle', `600 11px ${C.mono}`);
            }
          });
        }
        if (i === 2) {
          ctx.beginPath(); ctx.moveTo(sx[0] - 70, pad.t + 3 * rowH); ctx.lineTo(sx[3] + 34, pad.t + 3 * rowH);
          ctx.strokeStyle = rgba(C.line2, 0.65); ctx.lineWidth = 0.65; ctx.stroke();
        }

        // Left team + record
        ctx.font = `${t.abbr === 'PHI' || t.abbr === 'SAS' || isH ? '700' : '600'} 11px ${C.mono}`;
        ctx.fillStyle = dim ? C.fg3 : (t.abbr === 'PHI' ? C.gold : (t.abbr === 'SAS' ? C.red : C.fg));
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(`${t.abbr === 'PHI' ? '★ ' : ''}${t.abbr} ${t.rec}`, sx[0] - 8, cy);

        // Right title %
        ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = dim ? C.fg3 : col; ctx.textAlign = 'left';
        ctx.fillText(`${t.title_pct.toFixed(1)}%`, sx[3] + 6, cy);
      });

      // Right Concentric Conference & Contender Title Share Ring (desktop)
      const totSum = data.teams.reduce((s, t) => s + t.title_pct, 0) || 100;
      const westTot = (data.teams.filter(t => t.conf === 'West').reduce((s, t) => s + t.title_pct, 0) / totSum) * 100;
      const eastTot = 100 - westTot;
      if (hasRing) {
        const rx = leftW + 10;
        const rw = w - rx - 4;
        const cx = rx + rw * 0.47, cy = h * 0.54;
        const rOut = Math.min(rw * 0.33, h * 0.35);
        const rMid = rOut * 0.68;
        const rIn = rOut * 0.50;

        ctx.beginPath(); ctx.moveTo(leftW + 2, 16); ctx.lineTo(leftW + 2, h - 10);
        ctx.strokeStyle = C.line; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText('Share of the titles', cx, 1);

        // Inner Ring: West vs East Total Title Share
        let ang = -Math.PI * 0.5;
        [[westTot, C.purple], [eastTot, C.blue]].forEach(([val, col]) => {
          const da = (val / 100) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(cx, cy, (rMid + rIn) * 0.5, ang, ang + da - 0.02);
          ctx.strokeStyle = rgba(col, 0.36); ctx.lineWidth = rMid - rIn - 3; ctx.stroke();
          ang += da;
        });

        // Outer Ring: Individual Contender Title Shares with crisp radial leader ticks
        const ringTeams = data.teams.slice().sort((a, b) => (a.conf === b.conf ? b.title_pct - a.title_pct : (a.conf === 'West' ? -1 : 1)));
        ang = -Math.PI * 0.5;
        ringTeams.forEach(t => {
          if (t.title_pct < 0.25) return;
          const da = (t.title_pct / totSum) * Math.PI * 2;
          const isH = hoverTm === t;
          const col = teamCol(t, C);
          ctx.beginPath();
          ctx.arc(cx, cy, (rOut + rMid) * 0.5 + (isH ? 3 : 0), ang, ang + Math.max(0.015, da - 0.015));
          ctx.strokeStyle = isH ? col : rgba(col, hoverTm ? 0.35 : 0.86);
          ctx.lineWidth = (rOut - rMid - 4) + (isH ? 3 : 0);
          ctx.stroke();

          if (t.title_pct >= 5.0) {
            const ma = ang + da * 0.5;
            const tx0 = cx + Math.cos(ma) * (rOut + 2), ty0 = cy + Math.sin(ma) * (rOut + 2);
            const lx = cx + Math.cos(ma) * (rOut + 12), ly = cy + Math.sin(ma) * (rOut + 12);
            ctx.beginPath(); ctx.moveTo(tx0, ty0); ctx.lineTo(lx - (Math.cos(ma) >= 0 ? 2 : -2), ly);
            ctx.strokeStyle = rgba(col, 0.55); ctx.lineWidth = 0.85; ctx.stroke();
            ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = col;
            ctx.textAlign = Math.cos(ma) >= 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
            ctx.fillText(`${t.abbr} ${t.title_pct.toFixed(0)}%`, lx, ly);
          }
          ringSlices.push({ t, a0: ang, a1: ang + da, cx, cy, r0: rIn, r1: rOut + 8 });
          ang += da;
        });

        // Center Live Readout inside ring
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (hoverTm) {
          ctx.font = `700 13px ${C.mono}`; ctx.fillStyle = teamCol(hoverTm, C);
          ctx.fillText(hoverTm.abbr, cx, cy - 10);
          ctx.font = `700 16px ${C.mono}`; ctx.fillStyle = C.fg;
          ctx.fillText(`${hoverTm.title_pct.toFixed(1)}%`, cx, cy + 7);
          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3;
          ctx.fillText(`Finals ${hoverTm.fin_pct}%`, cx, cy + 22);
        } else {
          ctx.font = `700 11.5px ${C.mono}`; ctx.fillStyle = C.purple;
          ctx.fillText(`WEST ${westTot.toFixed(1)}%`, cx, cy - 8);
          ctx.font = `700 11px ${C.mono}`; ctx.fillStyle = C.blue;
          ctx.fillText(`EAST ${eastTot.toFixed(1)}%`, cx, cy + 8);
          ctx.font = `500 11px ${C.mono}`; ctx.fillStyle = C.fg3;
          ctx.fillText('10,000 sims', cx, cy + 25);
        }
      }

      if (hoverTm) {
        const t = hoverTm;
        readout.innerHTML = `
          <span><strong>${t.abbr}</strong> (${t.rec}, Proj <span class="mono">${t.proj_w}W</span>) · Playoffs <span class="mono">${t.po_pct}%</span> → CF <span class="mono">${t.cf_pct}%</span> → Finals <span class="mono">${t.fin_pct}%</span> → Title <strong class="${t.abbr === 'PHI' ? 'gold' : 'red'}">${t.title_pct.toFixed(2)}%</strong></span>
          <span class="mono">PO Rtg ${sgn(t.po_rtg, 2)}</span>
        `;
      } else if (confFilter === 'East') {
        readout.innerHTML = `
          <span><strong>The East:</strong> <span class="blue">BOS 8.8%</span>, and in the Finals 28.5% of the time. All 15 teams together win ${eastTot.toFixed(1)}% of the titles.</span>
          <span class="mono">${POINT} a team</span>
        `;
      } else {
        readout.innerHTML = `
          <span><span class="red">SAS 49.7%</span> leads West (${westTot.toFixed(1)}% share) · <span class="blue">BOS 8.8%</span> leads East (28.5% Finals) · <span class="gold">PHI ★ 1.0%</span></span>
          <span class="mono">${POINT} any stream${touch ? '' : ' or ring slice'}</span>
        `;
      }
    }

    // The curve, the expected wins and the hover test all use the regular-season
    // rating, so every dotted connector ends on the dashed curve.
    const M = { l: 42, r: 24, t: 22, b: 46, x0: -11.5, x1: 11.5, y0: 0.08, y1: 0.85 };
    const mirageX = (v, w) => M.l + ((v - M.x0) / (M.x1 - M.x0)) * (w - M.l - M.r);
    const mirageY = (v, h) => M.t + ((M.y1 - v) / (M.y1 - M.y0)) * (h - M.t - M.b);

    function drawMirage() {
      const { ctx, w, h } = setupCanvas(canvas);
      const C = theme(fig);
      ctx.clearRect(0, 0, w, h);

      canvas.setAttribute('aria-label', 'Win percentage against APEX regular-season rating. Philadelphia sits 6.0 wins above its expected record and Minnesota 2.7 above; Toronto sits 3.7 below.');
      const pad = M, pw = w - M.l - M.r, ph = h - M.t - M.b;
      const xMin = M.x0, xMax = M.x1, yMin = M.y0, yMax = M.y1;
      const xOf = v => mirageX(v, w), yOf = v => mirageY(v, h);

      ctx.font = `600 11px ${C.sans}`; ctx.fillStyle = C.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(w < 540 ? 'Win % vs. rating, with a ±1σ band' : 'Win % (y) vs. APEX regular-season rating (x) · dashed: expected · shaded: ±1σ', w < 540 ? 0 : pad.l, 1);
      ctx.font = `11px ${C.sans}`; ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('APEX regular-season rating', pad.l + pw / 2, h - 2);

      // Grid
      ctx.font = `11px ${C.mono}`;
      for (const xv of [-10, -5, 0, 5, 10]) {
        const x = xOf(xv);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph);
        ctx.strokeStyle = xv === 0 ? C.line2 : C.line; ctx.lineWidth = xv === 0 ? 1.1 : 0.65; ctx.stroke();
        ctx.fillStyle = C.fg3; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(sgn(xv, 0), x, pad.t + ph + 6);
      }
      for (const yv of [0.2, 0.4, 0.5, 0.6, 0.8]) {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y);
        ctx.strokeStyle = yv === 0.5 ? C.line2 : C.line; ctx.lineWidth = yv === 0.5 ? 1.1 : 0.65; ctx.stroke();
        ctx.fillStyle = C.fg3; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(`${Math.round(yv * 100)}%`, pad.l - 6, y);
      }

      // Shaded ±1σ binomial reality corridor around expected logistic Win% (n ~ 22 games -> σ ~ 10%)
      ctx.beginPath();
      for (let i = 0; i <= 70; i++) {
        const r = xMin + (i / 70) * (xMax - xMin);
        const wp = studentTCDF(r / 13.2, 17.9);
        const sigW = Math.sqrt(wp * (1 - wp) / 22);
        const x = xOf(r), y = yOf(clamp(wp + sigW, yMin, yMax));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let i = 70; i >= 0; i--) {
        const r = xMin + (i / 70) * (xMax - xMin);
        const wp = studentTCDF(r / 13.2, 17.9);
        const sigW = Math.sqrt(wp * (1 - wp) / 22);
        ctx.lineTo(xOf(r), yOf(clamp(wp - sigW, yMin, yMax)));
      }
      ctx.closePath(); ctx.fillStyle = rgba(C.slate, 0.09); ctx.fill();

      // Center reality curve + subtle zone annotations
      ctx.beginPath();
      for (let i = 0; i <= 70; i++) {
        const r = xMin + (i / 70) * (xMax - xMin);
        const x = xOf(r), y = yOf(studentTCDF(r / 13.2, 17.9));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = C.fg3; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();

      ctx.font = `600 11px ${C.mono}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = C.red; ctx.fillText('↑ record > talent', pad.l + 8, pad.t + 6);
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = C.teal; ctx.fillText('↓ talent > record', pad.l + pw - 6, pad.t + ph - 6);

      const labelSet = new Set(['SAS', 'HOU', 'BOS', 'PHI', 'MIN', 'LAL', 'OKC', 'TOR', 'NYK', 'MEM', 'SAC']);
      data.teams.forEach(t => {
        const x = xOf(t.reg_rtg), y = yOf(t.wp);
        const expY = yOf(studentTCDF(t.reg_rtg / 13.2, 17.9));
        const isPhi = t.abbr === 'PHI', isSas = t.abbr === 'SAS', isH = hoverTm === t;

        if (isH || isPhi || t.abbr === 'MIN' || t.abbr === 'TOR' || t.abbr === 'OKC' || t.abbr === 'BOS') {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, expY);
          ctx.save(); ctx.setLineDash([2.5, 2]);
          ctx.strokeStyle = t.wluck > 0 ? rgba(C.red, isH ? 0.9 : 0.55) : rgba(C.teal, isH ? 0.9 : 0.55);
          ctx.lineWidth = isH ? 2.1 : 1.25; ctx.stroke(); ctx.restore();
          ctx.beginPath(); ctx.arc(x, expY, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = t.wluck > 0 ? C.red : C.teal; ctx.fill();
        }

        const r = clamp(3.6 + Math.sqrt(t.title_pct) * 1.15, 3.6, 11);
        const col = teamCol(t, C);
        if (isPhi) drawGoldDiamond(ctx, x, y, 5.8, C, isH || true);
        else drawSphere3D(ctx, x, y, isH ? r + 1.5 : r, col, C.bg, isH ? 1 : 0.85, true);

        if ((w < 540 ? (new Set(['SAS', 'HOU', 'BOS', 'PHI', 'MIN', 'OKC', 'TOR', 'NYK', 'SAC'])).has(t.abbr) : labelSet.has(t.abbr)) || isH) {
          const above = t.abbr === 'SAS' && w < 540;
          const dx = above ? r : (t.abbr === 'SAS' || t.abbr === 'MIN' || t.abbr === 'OKC') ? -r - 5 : r + 5;
          const dy = above ? -r - 7 : t.abbr === 'LAL' ? -7 : (t.abbr === 'HOU' && w < 540 ? 9 : (t.abbr === 'MEM' ? 7 : 0));
          haloText(ctx, isPhi ? 'PHI ★' : t.abbr, x + dx, y + dy, isPhi ? C.gold : (isSas ? C.red : C.fg), C.bg, dx < 0 || above ? 'right' : 'left', 'middle', `${isPhi || isSas || isH ? '700' : '600'} 11px ${C.mono}`);
        }
      });

      if (hoverTm) {
        const t = hoverTm;
        readout.innerHTML = `
          <span><strong>${t.abbr}</strong> (${t.rec}, ${(t.wp * 100).toFixed(0)}%) · Expected <span class="mono">${t.ew}W</span> (<span class="${t.wluck >= 1.5 ? 'red' : (t.wluck <= -1.5 ? 'teal' : 'ink')}">${sgn(t.wluck, 1)}W luck</span>) · Opp 3P Luck <span class="mono">${sgn(t.o3luck, 2)}%</span></span>
          <span class="mono">Proj ${t.proj_w}W · Title ${t.title_pct.toFixed(1)}%</span>
        `;
      } else {
        readout.innerHTML = `
          <span><strong>More wins than expected:</strong> <span class="gold">PHI ★ +6.0</span> · <span class="red">LAL +3.0 · MEM +2.8 · MIN +2.7</span> · <strong>Fewer:</strong> <span class="teal">CHA −4.3 · TOR −3.7 · IND −3.6</span></span>
          <span class="mono">${POINT} any team</span>
        `;
      }
    }

    function render() {
      all('[data-mode]', fig).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      $('[data-bar="conf"]', fig).hidden = mode !== 'streams';
      all('[data-conf]', fig).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.conf === confFilter)));
      if (mode === 'streams') drawStreams(); else drawMirage();
    }

    all('[data-conf]', fig).forEach(b => b.addEventListener('click', () => { confFilter = b.dataset.conf; hoverTm = null; render(); }));

    all('[data-mode]', fig).forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; confFilter = 'All'; hoverTm = null; render(); }));

    onInspect(canvas, (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left, py = e.clientY - rect.top;
      if (mode === 'streams') {
        const hasRing = rect.width >= 600;
        const leftW = hasRing ? rect.width * 0.63 : rect.width;
        let hit = null;
        if (px <= leftW) {
          const list = (confFilter === 'All' ? data.teams : data.teams.filter(t => t.conf === confFilter))
            .slice().sort((a, b) => b.title_pct - a.title_pct || b.fin_pct - a.fin_pct).slice(0, 11);
          const idx = Math.floor(((py - 32) / (rect.height - 46)) * list.length);
          if (idx >= 0 && idx < list.length) hit = list[idx];
        } else {
          for (const sl of ringSlices) {
            const dx = px - sl.cx, dy = py - sl.cy;
            const d = Math.hypot(dx, dy);
            if (d >= sl.r0 && d <= sl.r1) {
              let a = Math.atan2(dy, dx);
              if (a < -Math.PI * 0.5) a += Math.PI * 2;
              if (a >= sl.a0 && a <= sl.a1) { hit = sl.t; break; }
            }
          }
        }
        if (hit !== hoverTm) { hoverTm = hit; drawStreams(); }
      } else {
        let best = null, bd = 20;
        for (const t of data.teams) {
          const x = mirageX(t.reg_rtg, rect.width), y = mirageY(t.wp, rect.height);
          const d = Math.hypot(x - px, y - py);
          if (d < bd) { bd = d; best = t; }
        }
        if (best !== hoverTm) { hoverTm = best; drawMirage(); }
      }
    }, () => { if (hoverTm) { hoverTm = null; render(); } });

    actions['apex-title'] = (act) => {
      if (act === 'mirage') { mode = 'mirage'; confFilter = 'All'; }
      else if (act === 'east') { mode = 'streams'; confFilter = 'East'; }
      else if (act === 'west') { mode = 'streams'; confFilter = 'West'; }
      else { mode = 'streams'; confFilter = 'All'; }
      hoverTm = null; render();
    };

    fig.classList.add('ready');
    render();
    new ResizeObserver(render).observe(canvas);
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  }

  // Boot the figures
  const INITS = {
    'apex-call': initCall,
    'apex-backtest': initBacktest,
    'apex-kalman': initKalman,
    'apex-lab': initMatchupLab,
    'apex-playoffs': initPlayoffs,
    'apex-title': initTitle,
  };
  ROOT_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el && INITS[id]) {
      const press = e => { if (e.target.closest('button, select, canvas')) announce(el); };
      el.addEventListener('click', press);
      el.addEventListener('change', press);
      INITS[id](el).then(() => { if (id in waiting && actions[id]) actions[id](waiting[id]); }).catch(err => {
        console.error(`APEX figure ${id} error:`, err);
        const b = $('.ax-body', el);
        if (b) b.textContent = '';
        window.figureFailed(el);
      });
    }
  });
})();
