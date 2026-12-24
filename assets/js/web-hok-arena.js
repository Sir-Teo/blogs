/* The battlefield behind the first two figures of "Letting ten bots play Honor of Kings": a small model of the map,
   built from the ground plan the bots walk on. Everything here is made of simple shapes. Loaded only when a figure
   that uses it comes near. K is the kit of words and helpers from web-hok.js. */

// ---- the ground plan ---------------------------------------------------------------------------------------------
// The file holds 256 x 256 cells from -4 to 104. A border of 16 empty cells leaves room for the outer wall.
const FILE = 256, PAD = 16, N = FILE + 2 * PAD, CELL = 108 / FILE, LO = -4 - PAD * CELL, SPAN = N * CELL;
const LANES = [[[9.7, 90.3], [5, 74.9], [4, 56.4], [3.6, 30.9], [6.5, 18], [12.3, 12.3], [18, 6.5], [30.9, 3.6], [52.5, 5.1], [74.9, 5], [90.3, 9.7]],
  [[9.7, 90.3], [18.8, 81.2], [32, 70.4], [39.3, 58.1], [50, 50], [60.7, 41.9], [68, 29.6], [81.2, 18.8], [90.3, 9.7]],
  [[9.7, 90.3], [25.1, 95], [47.5, 94.9], [73.4, 95.3], [82, 93], [87.1, 87.1], [93, 82], [95.3, 73.4], [96, 43.6], [95, 25.1], [90.3, 9.7]]];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// How much each cell belongs to a lane, 0 to 255: the lanes are painted on a small canvas, broad and dark first.
function paintLanes() {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(1 / CELL, 1 / CELL); x.translate(-LO, -LO); x.lineJoin = x.lineCap = 'round';
  for (let s = 0; s < 9; s++) { const far = mix(3.1, 1.5, s / 8); x.lineWidth = far * 2; x.strokeStyle = `rgb(0,${Math.round(255 * smooth(3.1, 1.5, far))},0)`; for (const lane of LANES) { x.beginPath(); lane.forEach(p => x.lineTo(...p)); x.stroke(); } }
  return x.getImageData(0, 0, N, N).data;
}
// Walk along the line where the field crosses `level`, and return closed loops of points in map units.
function outlines(field, level) {
  const next = new Map(), spot = id => { const k = id >> 1, i = k % N, j = (k - i) / N, a = field[k], b = field[id & 1 ? k + N : k + 1], t = (level - a) / (b - a); return id & 1 ? [LO + (i + .5) * CELL, LO + (j + .5 + t) * CELL] : [LO + (i + .5 + t) * CELL, LO + (j + .5) * CELL]; };
  const T = 0, R = 1, B = 2, L = 3, ways = [[], [L, T], [T, R], [L, R], [R, B], [L, T, R, B], [T, B], [L, B], [B, L], [B, T], [T, R, B, L], [B, R], [R, L], [R, T], [T, L], []];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const k = j * N + i, way = ways[(field[k] > level) + 2 * (field[k + 1] > level) + 4 * (field[k + N + 1] > level) + 8 * (field[k + N] > level)];
    if (way.length) { const edge = [2 * k, 2 * (k + 1) + 1, 2 * (k + N), 2 * k + 1]; for (let w = 0; w < way.length; w += 2) next.set(edge[way[w]], edge[way[w + 1]]); }
  }
  const loops = [];
  while (next.size) { const start = next.keys().next().value, pts = []; let at = start; do { pts.push(spot(at)); const to = next.get(at); next.delete(at); at = to; } while (at !== undefined && at !== start); if (pts.length > 6) loops.push(thin(pts)); }
  return loops;
}
// Drop the points a straight line can do without, so walls are cut in clean facets.
function thin(pts, slack = .07) {
  const keep = new Uint8Array(pts.length), work = [[0, pts.length >> 1], [pts.length >> 1, pts.length]]; keep[0] = keep[pts.length >> 1] = 1;
  while (work.length) { const [a, b] = work.pop(), p = pts[a], q = pts[b % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; let far = slack, at = 0; for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - p[0]) * dy - (pts[i][1] - p[1]) * dx) / l; if (d > far) { far = d; at = i; } } if (at) { keep[at] = 1; work.push([a, at], [at, b]); } }
  return pts.filter((_, i) => keep[i]);
}
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

let planned;
export const plan = (buf, turn) => planned || (planned = makePlan(new Uint8Array(buf), turn));
async function makePlan(bits, turn) {
  const walk = new Float32Array(N * N), grass = new Float32Array(N * N), soft = new Float32Array(N * N), P = {};
  await turn(() => {
    for (let j = 0; j < FILE; j++) for (let i = 0; i < FILE; i++) { const k = j * FILE + i, o = (j + PAD) * N + i + PAD; walk[o] = bits[k >> 3] >> (k & 7) & 1; grass[o] = bits[(FILE * FILE >> 3) + (k >> 3)] >> (k & 7) & 1; }
    // the spare corners of the plan beyond each spring are closed off
    const w = [.25, .5, .25], pass = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; pass[k] = w[0] * walk[k - 1] + w[1] * walk[k] + w[2] * walk[k + 1]; }
    for (let j = 1; j < N - 1; j++) for (let i = 0; i < N; i++) { const k = j * N + i; soft[k] = w[0] * pass[k - N] + w[1] * pass[k] + w[2] * pass[k + N]; }
  });
  await turn(() => {
    // distance to open ground, for the thickness of the outer wall, and distance to a wall, for the shade beside it
    const away = (from) => { const d = new Float32Array(N * N); for (let k = 0; k < N * N; k++) d[k] = from(walk[k]) ? 0 : 99;
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; d[k] = Math.min(d[k], d[k - 1] + 1, d[k - N] + 1, d[k - N - 1] + 1.414, d[k - N + 1] + 1.414); }
      for (let j = N - 2; j > 0; j--) for (let i = N - 2; i > 0; i--) { const k = j * N + i; d[k] = Math.min(d[k], d[k + 1] + 1, d[k + N] + 1, d[k + N + 1] + 1.414, d[k + N - 1] + 1.414); } return d; };
    P.wall = away(v => v < .5); P.open = away(v => v > .5);
  });
  await turn(() => {
    const loops = outlines(soft, .5).map(p => [p, area(p)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), sign = Math.sign(loops[0][1]);
    P.outer = loops[0][0]; P.walls = loops.slice(1).filter(l => Math.sign(l[1]) !== sign && Math.abs(l[1]) > .6).map(l => l[0]);
    const field = new Float32Array(N * N); for (let k = 0; k < N * N; k++) field[k] = -P.open[k] * CELL;
    P.rim = outlines(field, -2.6).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  });
  P.top = P.rim.map(([x, y]) => [x - 50, y - 50]);
  // red: shade, green: lane, blue: grass, alpha: river
  const tex = P.tex = new Uint8Array(N * N * 4), rows = Array.from({ length: 12 }, (_, i) => i), step = N / 12, lanes = await turn(paintLanes);
  for (const r of rows) await turn(() => {
    for (let j = r * step; j < (r + 1) * step; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = LO + (i + .5) * CELL, y = LO + (j + .5) * CELL; let shade = 1;
      for (let s = 1; s < 9; s++) { const a = i - Math.round(s * .55), b = j - Math.round(s * 1.0); if (a >= 0 && b >= 0 && soft[b * N + a] < .5) { shade = .34 + .055 * s; break; } } // the light comes from the far left
      shade *= mix(.62, 1, clamp(P.wall[k] * CELL / 2.2));
      const off = Math.abs(x - y) * .7071 + Math.sin((x + y) * .13) * .8 + Math.sin((x + y) * .31 + 2) * .4;
      tex[k * 4] = 255 * shade; tex[k * 4 + 1] = P.open[k] < 3 ? lanes[k * 4 + 1] : 0; tex[k * 4 + 2] = 255 * grass[k]; tex[k * 4 + 3] = 255 * smooth(4.9, 3.7, off) * smooth(10, 14, x + y) * smooth(190, 186, x + y);
    }
  });
  await turn(() => {
    const rnd = random(7), trees = [], tufts = [];
    for (let y = LO + 1; y < LO + SPAN - 1; y += 1.5) for (let x = LO + 1; x < LO + SPAN - 1; x += 1.5) { const a = x + (rnd() - .5) * 1.2, b = y + (rnd() - .5) * 1.2, k = Math.floor((b - LO) / CELL) * N + Math.floor((a - LO) / CELL), deep = P.open[k] * CELL; if (deep > 1.05 && deep < 2.3 && soft[k] < .1 && rnd() < .62) trees.push([a, b, .7 + rnd() * .75, rnd()]); }
    for (let y = 0; y < 100; y += .82) for (let x = 0; x < 100; x += .82) { const a = x + (rnd() - .5) * .8, b = y + (rnd() - .5) * .8, k = Math.floor((b - LO) / CELL) * N + Math.floor((a - LO) / CELL); if (grass[k]) tufts.push([a, b, .7 + rnd() * .6, rnd() * 6.3]); }
    P.trees = trees; P.tufts = tufts;
  });
  return P;
}

// ---- a flat drawing, for browsers without WebGL and while the 3D view is lost ------------------------------------
const TEAM = ['#4aa3ff', '#ff7a45'], RGB = [[74, 163, 255], [255, 122, 69]];
export class Flat {
  constructor(canvas, P, D) { this.canvas = canvas; this.P = P; this.D = D; this.flat = true; }
  resize(w, h, r) { this.w = w; this.h = h; this.r = r; this.canvas.width = w * r; this.canvas.height = h * r; this.s = Math.min(w - 8, h - 8) / 104; }
  project(x, y) { return [this.w / 2 + (x - 50) * this.s, this.h / 2 + (y - 50) * this.s, 1]; }
  picture() {
    if (this.img) return this.img;
    const c = document.createElement('canvas'), x = (c.width = c.height = N, c.getContext('2d')), im = x.createImageData(N, N), { tex, wall, open } = this.P;
    for (let k = 0; k < N * N; k++) { const o = k * 4, s = tex[o] / 255, on = wall[k] > 0; if (!on && open[k] * CELL > 2.6) continue; const lane = tex[o + 1] / 255, g = tex[o + 2] / 255, r = tex[o + 3] / 255;
      const c0 = on ? [mix(mix(34, 62, lane), 18, r) - g * 6, mix(mix(48, 72, lane), 74, r) + g * 22, mix(mix(58, 76, lane), 88, r) - g * 8] : [76, 90, 104]; for (let i = 0; i < 3; i++) im.data[o + i] = c0[i] * (on ? s : 1); im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); return this.img = c;
  }
  render(V) {
    const x = this.canvas.getContext('2d'), s = this.s; x.setTransform(this.r, 0, 0, this.r, 0, 0); x.clearRect(0, 0, this.w, this.h);
    const at = (a, b) => this.project(a, b), [ox, oy] = at(LO, LO), img = this.picture(); x.imageSmoothingEnabled = true;
    if (V.fog >= 0) { x.globalAlpha = .28; x.drawImage(img, ox, oy, SPAN * s, SPAN * s); x.globalAlpha = 1; x.save(); const clip = new Path2D(); for (const [a, b, r] of V.eyes) { const [px, py] = at(a, b); clip.moveTo(px + r * s, py); clip.arc(px, py, r * s, 0, 7); } x.clip(clip); x.drawImage(img, ox, oy, SPAN * s, SPAN * s); x.restore(); } else x.drawImage(img, ox, oy, SPAN * s, SPAN * s);
    if (V.heat) { const n = 64, c = 100 / n * s; for (let i = 0; i < n * n; i++) { const b = V.heat[i * 2], r = V.heat[i * 2 + 1], v = b * b + r * r; if (v < .002) continue; const u = r / (b + r), [px, py] = at((i % n) * 100 / n, Math.floor(i / n) * 100 / n); x.globalAlpha = Math.min(1, .1 + v ** .42 * 1.3); x.fillStyle = `rgb(${RGB[0].map((q, j) => Math.round(mix(q, RGB[1][j], u)))})`; x.fillRect(px, py, c + .4, c + .4); } x.globalAlpha = 1; }
    this.D.towers.forEach(([a, b, team, tier], j) => { const hp = V.towers ? V.towers[j] : 1, [px, py] = at(a, b), q = (tier ? 1.5 : 2.6) * s; x.globalAlpha = hp ? .35 + .65 * hp : .25; x.fillStyle = hp ? TEAM[team] : '#5b6670'; x.beginPath(); x.moveTo(px, py - q); x.lineTo(px + q, py); x.lineTo(px, py + q); x.lineTo(px - q, py); x.fill(); x.globalAlpha = 1; });
    for (const u of V.units || []) { const [px, py] = at(u.x, u.y); x.fillStyle = u.k < 2 ? TEAM[u.k] : '#cfe3c4'; x.beginPath(); x.arc(px, py, (u.k < 2 ? .55 : u.k === 3 ? 1.9 : 1) * s, 0, 7); x.fill(); }
    for (const h of V.heroes || []) if (h.show) { const [px, py] = at(h.x, h.y); x.fillStyle = TEAM[h.team]; x.beginPath(); x.arc(px, py, Math.max(5, 1.6 * s), 0, 7); x.fill(); }
  }
  turnBy() {} zoomBy() {} look() {} home() {} release() {} busy() { return false; } burst() {} pulse() {} shake() {} finale() {} calmFinale() {}
}

// ---- the 3D model ------------------------------------------------------------------------------------------------
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const LIGHTS = `
uniform vec3 lamp[10]; uniform vec3 blue, red; uniform sampler2D tFog; uniform float uFog; uniform vec3 flash;
vec3 blaze(vec2 p){ float d = distance(p, flash.xy); return vec3(1., .7, .42) * flash.z * (exp(-d * d * .008) * .85 + exp(-d * .04) * .34); }
vec3 lamps(vec2 p){ vec3 s = vec3(0.); for(int i = 0; i < 10; i++){ vec2 d = p - lamp[i].xy; float a = lamp[i].z * exp(-dot(d, d) * .055); s += (i < 5 ? blue : red) * a; } return s; }
vec3 dim(vec3 c, vec2 p){ float v = texture2D(tFog, (p - ${LO.toFixed(4)}) / ${SPAN.toFixed(4)}).r; vec3 dark = vec3(dot(c, vec3(.3, .55, .15))) * vec3(.16, .2, .27); return mix(c, mix(dark, c, v), uFog); }`;
const GROUND = { vertexShader: `varying vec2 vP; void main(){ vP = position.xz + 50.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `precision highp float; varying vec2 vP; uniform sampler2D tMap; uniform float time; uniform vec4 pulse[6]; uniform vec3 pulseCol[6]; uniform vec4 beam[3]; ${LIGHTS}
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  vec2 p = vP; vec4 m = texture2D(tMap, (p - ${LO.toFixed(4)}) / ${SPAN.toFixed(4)});
  float grain = noise(p * .55) * .6 + noise(p * 2.3) * .4, side = smoothstep(-34., 34., p.x - p.y);
  vec3 c = mix(vec3(.10, .165, .20), vec3(.175, .155, .165), side) * (.82 + .4 * grain);
  vec3 lane = mix(vec3(.27, .33, .37), vec3(.37, .31, .29), side) * (.86 + .28 * grain); c = mix(c, lane, m.g * .85);
  c = mix(c, vec3(.075, .21, .15) * (.8 + .5 * grain), m.b * .9);
  // water runs down the long diagonal, from the far corner to the near one
  float along = (p.x + p.y) * .7071, across = (p.x - p.y) * .7071;
  float w1 = noise(vec2(along * .42 - time * .5, across * .95 + time * .06)), w2 = noise(vec2(along * .8 - time * .85, across * 1.7 - 3.));
  float glint = pow(1. - abs(w1 * .65 + w2 * .55 + noise(vec2(along * 2.1 - time * 1.3, across * .5)) * .3 - .75), 14.), deep = smoothstep(4.4, .6, abs(across));
  vec3 water = mix(vec3(.05, .25, .29), vec3(.02, .13, .19), deep) * (.75 + .6 * w1) + vec3(.3, .62, .62) * glint * .3;
  float bank = m.a * (1. - m.a) * 4.;
  c = mix(c, water, smoothstep(.3, .75, m.a) * (1. - m.g * .45)) + vec3(.16, .42, .42) * bank * .35;
  c *= m.r; c += lamps(p) * (.26 + c * 1.7);
  c = dim(c, p);
  for(int i = 0; i < 6; i++){ float a = pulse[i].z; if(a < 1.){ float d = distance(p, pulse[i].xy), R = pulse[i].w * (1. - pow(1. - a, 3.)); float ring = exp(-pow((d - R) / (.7 + R * .09), 2.)); c += pulseCol[i] * (ring * (1. - a) * 1.1 + exp(-d * d / (R * R * .3 + 1.)) * (1. - a) * (1. - a) * .55); } }
  // when a tower falls, its light runs out along the lane
  for(int i = 0; i < 3; i++) if(beam[i].z < 1.){ float d = distance(p, beam[i].xy), R = beam[i].z * 58.; c += (beam[i].w < .5 ? blue : red) * m.g * exp(-pow((d - R) / 5., 2.)) * (1. - beam[i].z) * 1.2; }
  gl_FragColor = vec4(c + blaze(p) * (.3 + c * 2.), 1.); }` };
const SOLID = { vertexShader: `attribute vec3 tint; attribute vec4 fx; attribute float part; varying vec3 vN, vW, vTint; varying vec4 vFx; varying float vPart, vY; uniform float sway, time;
void main(){ vec4 q = vec4(position, 1.); vec3 n = normal; vY = position.y; vPart = part;
  #ifdef USE_INSTANCING
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n; vTint = tint; vFx = fx;
  if(sway > 0.) q.x += sin(time * 1.6 + fx.x) * .16 * position.y;
  #else
  vTint = vec3(1.); vFx = vec4(0.);
  #endif
  vW = q.xyz; vN = normalize(n); gl_Position = projectionMatrix * modelViewMatrix * q; }`,
  // part 0 is plain stone, 1 glows up to fx.y of its height, 2 is always lit
  fragmentShader: `precision highp float; varying vec3 vN, vW, vTint; varying vec4 vFx; varying float vPart, vY; uniform vec3 stone, sky; uniform float tall, own; ${LIGHTS}
void main(){ vec3 n = normalize(vN), eye = normalize(cameraPosition - vW); vec2 p = vW.xz + 50.;
  float key = max(0., dot(n, normalize(vec3(-.42, .78, -.5)))), rim = pow(1. - max(0., dot(n, eye)), 3.);
  vec3 base = mix(stone, stone * vTint, own), c = base * (.3 + .95 * key + .18 * max(0., -n.x + n.z * .4)) * mix(.42, 1., clamp(vW.y / 2.4, 0., 1.)) + sky * rim * .26;
  c += lamps(p) * (.13 + base * 1.1) * (1. - .5 * n.y);
  c = dim(c, p) + blaze(p) * base * (1.1 - .4 * n.y);
  if(vPart > .5){ float lit = vPart > 1.5 ? 1. : smoothstep(vFx.y * tall + .25, vFx.y * tall - .25, vY); vec3 g = vTint * (.62 + .5 * rim + .3 * key); c = mix(mix(c, vTint * .1, .7), g + .12, lit * vFx.z); }
  gl_FragColor = vec4(c, 1.); }` };
const GLOW = { vertexShader: `attribute vec4 col; attribute float size; varying vec4 vC; uniform float px; void main(){ vC = col; vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; gl_PointSize = min(size * px / -q.z, 220.); }`,
  fragmentShader: `precision mediump float; varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(vC.rgb * vC.a * (a * a * .7 + pow(a, 7.) * .9), 1.); }` };
const SPARK = { vertexShader: `attribute vec4 seed; uniform vec4 from[6]; uniform vec3 hue[6]; uniform float px; varying vec4 vC; void main(){ int k = int(seed.w); float a = from[k].w; vec3 v = vec3(cos(seed.x * 6.283) * seed.y, seed.z * 1.5 + .3, sin(seed.x * 6.283) * seed.y); float e = 1. - pow(1. - a, 2.6);
  vec3 q = from[k].xyz + v * e * 9.; q.y = max(.1, q.y - a * a * 11.); vC = vec4(mix(hue[k], vec3(1., .95, .85), seed.y * .4), a < 1. ? (1. - a) * (1. - a) : 0.); vec4 m = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * m; gl_PointSize = a < 1. ? (.5 + seed.z) * px / -m.z : 0.; }`, fragmentShader: GLOW.fragmentShader };
const TRAIL = { vertexShader: `attribute vec4 col; varying vec4 vC; varying vec2 vP; void main(){ vC = col; vP = position.xz + 50.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `precision mediump float; varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, 1.); }` };
// Columns. The file holds the square root of the share of time, against the busiest cell of all 25 views, so the scale never
// changes between them. Heights grow with that share to the power .63: a column twice as tall stands for three times the time.
const RISE = .63, BARS = { vertexShader: `attribute vec4 was, now; attribute float wait; uniform float turn, tallest; uniform vec3 blue, red; varying vec3 vC, vN; varying float vT, vL; varying vec2 vP;
void main(){ float k = clamp(turn * 1.7 - wait * .7, 0., 1.); k = k * k * (3. - 2. * k); vec2 v = mix(was.xy, now.xy, k); float h = pow(dot(v, v), ${RISE}); vec4 q = instanceMatrix * vec4(position, 1.); vP = q.xz + 50.;
  q.xz = mix(instanceMatrix[3].xz, q.xz, smoothstep(.012, .06, h)); q.y = .06 + position.y * h * tallest; vT = position.y; vL = h < .016 ? 0. : min(1., pow(h, .5) * 1.35); vN = normal;
  float u = v.y / max(.0001, v.x + v.y), both = 1. - abs(u - .5) * 2.; vC = mix(blue, red, smoothstep(.12, .88, u)) + vec3(.55, .5, .42) * both * .8; gl_Position = projectionMatrix * modelViewMatrix * q; }`,
  fragmentShader: `precision highp float; varying vec3 vC, vN; varying float vT, vL; varying vec2 vP; void main(){ if(vL <= 0.) discard; float side = .55 + .45 * max(0., dot(vN, normalize(vec3(-.5, .4, .7)))); vec3 c = vC * (vN.y > .5 ? .68 + .5 * vL : side * (.16 + .74 * vT) * (.6 + .55 * vL)); c += vC * pow(vT, 6.) * .22; gl_FragColor = vec4(c, 1.); }` };

export class World {
  constructor(T, canvas, P, D) { this.T = T; this.canvas = canvas; this.P = P; this.D = D; this.cam = { x: 0, z: 0, yaw: 0, pitch: .9, dist: 180 }; this.to = { ...this.cam }; this.spin = 0; this.clock = 0; this.jolt = 0; this.bursts = []; this.pulses = []; this.beams = []; this.calm = false; this.pad = { t: 0, r: 0, b: 0, l: 0 }; this.fade = [1, 1]; this.last = null; }
  async build(turn, kinds) {
    const { T, P, D, canvas } = this, U = this.U = { lamp: { value: Array.from({ length: 10 }, () => new T.Vector3()) }, blue: { value: new T.Vector3(...hex(TEAM[0])) }, red: { value: new T.Vector3(...hex(TEAM[1])) }, tFog: { value: null }, uFog: { value: 0 }, flash: { value: new T.Vector3() }, time: { value: 0 }, px: { value: 600 } };
    await turn(() => {
      this.gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.gl.outputColorSpace = T.LinearSRGBColorSpace; this.gl.setClearColor(0, 0); this.gl.debug.checkShaderErrors = false; // asking for errors waits for the compiler
      // colours here are plain screen colours
      this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(30, 1, 5, 600);
      const map = this.map = new T.DataTexture(P.tex, N, N, T.RGBAFormat); map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
      const fog = this.fogCanvas = document.createElement('canvas'); fog.width = fog.height = 160; U.tFog.value = this.fogTex = new T.CanvasTexture(fog); this.fogTex.flipY = false; this.fogTex.generateMipmaps = false; this.fogTex.minFilter = T.LinearFilter;
    });
    const flat = pts => pts.map(([x, y]) => new T.Vector2(x - 50, 50 - y)), shape = pts => new T.Shape(flat(pts));
    const solid = (o = {}) => new T.ShaderMaterial({ ...SOLID, uniforms: { ...U, stone: { value: new T.Vector3(...hex(o.stone || '#7d92a3')) }, sky: { value: new T.Vector3(...hex(o.sky || '#9fd2e6')) }, tall: { value: o.tall || 1 }, own: { value: o.own || 0 }, sway: { value: o.sway || 0 } }, defaultAttributeValues: { part: [0] } });
    this.solid = solid;
    const add = m => { m.frustumCulled = false; this.scene.add(m); return m; };
    const plain = g => { for (const k of Object.keys(g.attributes)) if (!/^(position|normal|part)$/.test(k)) g.deleteAttribute(k); if (!g.attributes.part) g.setAttribute('part', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g.index ? g.toNonIndexed() : g; }, G = this.G = (g, part = 0) => { g = plain(g); g.attributes.part.array.fill(part); return g; }, merge = this.merge = list => T.mergeGeometries(list);
    this.add = add;
    const lift = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
    await turn(() => {
      const top = lift(new T.ShapeGeometry(shape(P.outer)), 0);
      this.pulse6 = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 1, 1)); this.pulseCol = Array.from({ length: 6 }, () => new T.Vector3()); this.beam3 = Array.from({ length: 3 }, () => new T.Vector4(0, 0, 1, 0));
      this.ground = add(new T.Mesh(top, new T.ShaderMaterial({ ...GROUND, uniforms: { ...U, tMap: { value: this.map }, pulse: { value: this.pulse6 }, pulseCol: { value: this.pulseCol }, beam: { value: this.beam3 } } })));
    });
    const stones = [], rnd = random(3), list = [...P.walls]; while (list.length) await turn(() => { for (const p of list.splice(0, 12)) { const h = 1.5 + rnd() * 1.1; stones.push(plain(lift(new T.ExtrudeGeometry(shape(p), { depth: h, steps: 1, curveSegments: 1, bevelEnabled: true, bevelSize: .32, bevelOffset: -.32, bevelThickness: .38, bevelSegments: 2 }), -.38))); } });
    await turn(() => { const rim = shape(P.rim); rim.holes.push(new T.Path(flat(P.outer))); stones.push(plain(lift(new T.ExtrudeGeometry(rim, { depth: 1.1, steps: 1, curveSegments: 1, bevelEnabled: true, bevelSize: .3, bevelOffset: -.3, bevelThickness: .3, bevelSegments: 2 }), -.3))); });
    await turn(() => { add(new T.Mesh(merge(stones), solid())); stones.length = 0; add(new T.Mesh(plain(lift(new T.ExtrudeGeometry(shape(P.rim), { depth: 5, steps: 1, bevelEnabled: true, bevelSize: 1.1, bevelOffset: -.3, bevelThickness: .9, bevelSegments: 3 }), -6.15)), solid({ stone: '#2f3e4b' }))); });
    await turn(() => {
      const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0);
      const cone = (r, h, y) => { const g = new T.ConeGeometry(r, h, 5); g.translate(0, y, 0); return G(g); }, tree = this.many(merge([cone(.95, 1.7, .85), cone(.68, 1.5, 1.75)]), solid({ stone: '#4f7f78', own: 1 }), P.trees.length);
      P.trees.forEach(([x, y, k, r], i) => { tree.setMatrixAt(i, m.compose(v.set(x - 50, 1.3, y - 50), q.setFromAxisAngle(up, r * 6), s.set(k, k * (1 + r * .4), k))); const warm = smooth(-30, 30, x - y); tree.tint.setXYZ(i, mix(.62, 1.05, warm) + r * .12, .85 + r * .25, mix(1.05, .7, warm)); });
      const blade = [0, 2.1, 4.2].map(a => { const g = new T.ConeGeometry(.17, 1.25, 3); g.translate(0, .6, 0); g.rotateZ(.3); g.rotateY(a); return G(g); }), tuft = this.many(merge(blade), solid({ stone: '#5fae83', own: 1, sway: 1 }), P.tufts.length);
      P.tufts.forEach(([x, y, k, r], i) => { tuft.setMatrixAt(i, m.compose(v.set(x - 50, 0, y - 50), q.setFromAxisAngle(up, r), s.set(k, k, k))); tuft.tint.setXYZ(i, 1, 1, 1); tuft.fx.setXYZW(i, r, 0, 0, 0); });
    });
    await turn(() => {
      // towers: a plinth, a shaft that is lit as far up as its health, and a stone floating on top
      const box = (w, h, d, y, r = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateY(r); g.translate(0, y, 0); return g; }, shaft = new T.CylinderGeometry(.52, 1.02, 5.4, 4, 1); shaft.translate(0, 3.3, 0);
      const gem = new T.OctahedronGeometry(.78); gem.scale(1, 1.45, 1); gem.translate(0, 7.7, 0); const base = new T.CylinderGeometry(1.5, 1.85, .6, 8); base.translate(0, .3, 0);
      const claw = [0, 1, 2, 3].map(i => { const g = new T.ConeGeometry(.2, 1.5, 4); g.translate(.72, 6.45, 0); g.rotateY(i * Math.PI / 2); return G(g); });
      this.tower = this.many(merge([G(base), G(shaft, 1), G(gem, 2), ...claw]), solid({ stone: '#a9b7c2', tall: 6 }), D.towers.length);
      const rock = new T.OctahedronGeometry(2.1); rock.scale(1, 1.55, 1); rock.translate(0, 5.1, 0); const stand = new T.CylinderGeometry(3, 3.7, .9, 10); stand.translate(0, .45, 0); const ring = new T.TorusGeometry(3.1, .16, 5, 26); ring.rotateX(Math.PI / 2); ring.translate(0, 1.6, 0);
      this.crystal = this.many(merge([G(stand), G(rock, 2), G(ring, 2)]), solid({ stone: '#a9b7c2' }), 2);
      const chunk = random(11), bits = Array.from({ length: 7 }, () => { const g = box(.5 + chunk() * .7, .4 + chunk() * .8, .5 + chunk() * .6, .3, chunk() * 6); g.rotateZ((chunk() - .5) * .7); g.translate((chunk() - .5) * 2.4, 0, (chunk() - .5) * 2.4); return G(g); }), low = new T.CylinderGeometry(1.5, 1.85, .6, 8); low.translate(0, .3, 0);
      this.rubble = this.many(merge([G(low), ...bits]), solid({ stone: '#6f7c86' }), D.towers.length);
      this.fallen = new Float32Array(D.towers.length); this.standing = new Float32Array(D.towers.length).fill(1); this.dressTowers(null);
      this.glow = this.points(420); this.scene.add(this.glow);
    });
    if (kinds.includes('match')) await this.buildMatch(turn);
    if (kinds.includes('heat')) await turn(() => {
      const n = 64, g = new T.BoxGeometry(1.2, 1, 1.2); g.translate(0, .5, 0); const mesh = this.bars = new T.InstancedMesh(g, new T.ShaderMaterial({ ...BARS, uniforms: { ...U, turn: this.turn = { value: 1 }, tallest: { value: 40 } } }), n * n), m = new T.Matrix4(), wait = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) { const x = (i % n + .5) * 100 / n, y = (Math.floor(i / n) + .5) * 100 / n; mesh.setMatrixAt(i, m.makeTranslation(x - 50, 0, y - 50)); wait[i] = Math.hypot(x - 50, y - 50) / 71; }
      for (const k of ['was', 'now']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * n * 4), 4)); g.setAttribute('wait', new T.InstancedBufferAttribute(wait, 1)); add(mesh);
    });
    await turn(() => this.gl.compileAsync ? this.gl.compileAsync(this.scene, this.camera).catch(() => {}) : 0);
    // Draw each piece once into a tiny picture, one at a time, so the first real frame has nothing left to prepare.
    const tiny = new T.WebGLRenderTarget(4, 4), all = [...this.scene.children]; this.camera.position.set(0, 150, 60); this.camera.lookAt(0, 0, 0);
    for (const one of all) await turn(() => { for (const c of all) c.visible = c === one; this.gl.setRenderTarget(tiny); this.gl.render(this.scene, this.camera); this.gl.setRenderTarget(null); });
    for (const c of all) c.visible = true; tiny.dispose(); if (this.shards) this.shards.count = 0;
  }
  many(g, mat, n) { const { T } = this, m = new T.InstancedMesh(g, mat, n); m.tint = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.fx = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('tint', m.tint); g.setAttribute('fx', m.fx); return this.add(m); }
  // light is added to the colour only: touching alpha would cut dark squares out of the stage behind
  add1() { const { T } = this; return { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, transparent: true }; }
  points(n) { const { T } = this, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('col', new T.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('size', new T.BufferAttribute(new Float32Array(n), 1)); const p = new T.Points(g, new T.ShaderMaterial({ ...GLOW, uniforms: this.U, ...this.add1(), depthWrite: false })); p.frustumCulled = false; p.n = 0; p.put = (x, y, z, c, a, s) => { const i = p.n++; if (i >= n) return; g.attributes.position.setXYZ(i, x, y, z); g.attributes.col.setXYZW(i, c[0], c[1], c[2], a); g.attributes.size.setX(i, s); }; p.done = () => { g.setDrawRange(0, Math.min(n, p.n)); for (const k of ['position', 'col', 'size']) g.attributes[k].needsUpdate = true; p.n = 0; }; return p; }
  async buildMatch(turn) {
    const { T, G, merge } = this;
    await turn(() => {
      // one figurine for each role, so they can be told apart from above: shield, twin blades, orb, bow, broad hat
      const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 14), put = (g, x, y, z) => { g.translate(x, y, z); return g; };
      const foot = () => [G(lathe([[0, 0], [1.25, 0], [1.25, .28], [1.02, .4], [0, .4]]), 0), G(put(new T.TorusGeometry(1.2, .13, 5, 24).rotateX(Math.PI / 2), 0, .34, 0), 2)];
      const body = (w, h) => lathe([[w, .4], [w * .8, .9], [w * .46, h * .62], [w * .6, h * .78], [w * .3, h * .84], [0, h * .84]]), head = (y, r) => put(new T.IcosahedronGeometry(r, 1), 0, y, 0), F = {};
      F['Clash Lane'] = [...foot(), G(body(1.05, 3.3)), G(head(3.25, .52)), G(put(new T.CylinderGeometry(.85, .85, .16, 6).rotateX(Math.PI / 2), 0, 1.75, 1), 2), G(put(new T.BoxGeometry(2, .5, .8), 0, 2.45, 0))];
      F.Jungle = [...foot(), G(body(.8, 3.2)), G(put(new T.ConeGeometry(.62, 1.3, 7), 0, 3.35, 0)), ...[-1, 1].map(s => { const g = new T.BoxGeometry(.14, 2.9, .3); g.rotateZ(s * .75); return G(put(g, s * .25, 2.5, -.55), 2); })];
      F['Mid Lane'] = [...foot(), G(lathe([[1.05, .4], [.7, 1.2], [.34, 2.3], [.5, 2.7], [0, 2.8]])), G(head(3.1, .46)), G(put(new T.IcosahedronGeometry(.46, 1), 1.05, 3.1, .3), 2), G(put(new T.TorusGeometry(.72, .06, 4, 20).rotateX(1.2), 1.05, 3.1, .3), 2)];
      F['Farm Lane'] = [...foot(), G(body(.78, 3.1)), G(head(3.05, .48)), G(put(new T.TorusGeometry(1.35, .11, 4, 16, Math.PI * .95).rotateZ(-Math.PI * .475).rotateY(-Math.PI / 2), 0, 2, .25), 2)];
      F.Roaming = [...foot(), G(body(.95, 2.8)), G(put(new T.ConeGeometry(1.25, .75, 10), 0, 2.95, 0)), G(head(3.45, .24), 2), G(put(new T.TorusGeometry(.95, .07, 4, 20).rotateX(Math.PI / 2), 0, 1.7, 0), 2)];
      this.figures = {}; for (const lane in F) this.figures[lane] = this.many(merge(F[lane]), this.solid({ stone: '#e9e3d6', own: 1, tall: 1, sky: '#ffffff' }), 2);
    });
    await turn(() => {
      const minion = new T.OctahedronGeometry(.46); minion.scale(1, 1.25, 1); minion.translate(0, .62, 0); this.minions = this.many(merge([G(minion, 2)]), this.solid(), 260); this.shards = this.many(merge([G(new T.OctahedronGeometry(1), 2)]), this.solid(), 60);
      const beast = new T.IcosahedronGeometry(.85, 0); beast.translate(0, .8, 0); const horn = [-1, 1].map(s => { const g = new T.ConeGeometry(.2, 1, 4); g.rotateZ(-s * .5); g.translate(s * .6, 1.6, 0); return G(g); }); this.beasts = this.many(merge([G(beast), ...horn]), this.solid({ stone: '#b9ad92', own: 1 }), 80);
      const L = this.trailLength = 22, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(10 * L * 6), 3)); g.setAttribute('col', new T.BufferAttribute(new Float32Array(10 * L * 8), 4)); const ix = []; for (let h = 0; h < 10; h++) for (let i = 0; i < L - 1; i++) { const a = (h * L + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
      this.trail = this.add(new T.Mesh(g, new T.ShaderMaterial({ ...TRAIL, ...this.add1(), depthWrite: false, side: T.DoubleSide })));
      const rnd = random(5), per = 60, seed = new Float32Array(6 * per * 4), s = new T.BufferGeometry(); for (let i = 0; i < 6 * per; i++) seed.set([rnd(), .15 + rnd() * .85, rnd(), Math.floor(i / per)], i * 4); s.setAttribute('position', new T.BufferAttribute(new Float32Array(6 * per * 3), 3)); s.setAttribute('seed', new T.BufferAttribute(seed, 4));
      this.from = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 1)); this.hue = Array.from({ length: 6 }, () => new T.Vector3()); this.sparks = this.add(new T.Points(s, new T.ShaderMaterial({ ...SPARK, uniforms: { ...this.U, from: { value: this.from }, hue: { value: this.hue } }, ...this.add1(), depthWrite: false })));
    });
  }
  resize(w, h, r) { this.w = w; this.h = h; this.r = r; this.gl.setPixelRatio(r); this.gl.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.U.px.value = h * r / (2 * Math.tan(this.camera.fov * Math.PI / 360)); }
  // Part of the stage lies under the scoreboard and the rosters. `pad` says how much, and this finds the closest the camera
  // can stand with the whole model in what is left, and how far to slide the picture to put it in the middle of that.
  fit(yaw, pitch) {
    const { pad: p, w, h } = this, k = h / (2 * Math.tan(this.camera.fov * Math.PI / 360)), fw = Math.max(80, w - p.l - p.r), fh = Math.max(80, h - p.t - p.b), sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const points = [...this.P.top.map(([x, z]) => [x, 1, z]), ...this.P.top.map(([x, z]) => [x, -5, z]), ...this.D.towers.map(([x, y]) => [x - 50, 9, y - 50])];
    const box = d => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y, z] of points) { const near = x * sy + z * cy, s = k / (d - near * cp - (y - 1.5) * sp), a = (x * cy - z * sy) * s, b = (near * sp - (y - 1.5) * cp) * s; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } return [x0, x1, y0, y1]; };
    let a = 80, b = 700; for (let i = 0; i < 20; i++) { const d = (a + b) / 2, [x0, x1, y0, y1] = box(d); if (x1 - x0 > fw || y1 - y0 > fh) a = d; else b = d; }
    const [x0, x1, y0, y1] = box(b); return { dist: b, ox: p.l + fw / 2 - w / 2 - (x0 + x1) / 2, oy: p.t + fh / 2 - h / 2 - (y0 + y1) / 2 };
  }
  home(now) { const p = this.pad, wide = (this.w - p.l - p.r) / (this.h - p.t - p.b) > 1.35, yaw = wide ? Math.PI / 4 : .16, pitch = wide ? .82 : .98; this.base = { x: 0, z: 0, yaw, pitch, ...this.fit(yaw, pitch) }; Object.assign(this.to, this.base); if (now) { this.cam = { ...this.to }; this.spin = 0; } }
  look(x, y, dist, drop = 0) { const p = this.pad, to = this.to; to.x = x - 50; to.z = y - 50; to.dist = dist; to.ox = (p.l - p.r) / 2; to.oy = (p.t - p.b) / 2 + drop; }
  turnBy(a, b = 0) { this.to.yaw += a; this.to.pitch = clamp(this.to.pitch + b, .28, 1.45); }
  zoomBy(k) { this.to.dist = clamp(this.to.dist * k, 22, (this.base ? this.base.dist : 200) * 1.25); }
  // The end of a match: the crystal flies apart, a flash, and then the loser's lights go out.
  finale(x, y, team) { const rnd = random(17); this.last = { t: this.calm ? 9 : 0, x, y, team, bits: Array.from({ length: 60 }, () => { const a = rnd() * 6.283, v = 5 + rnd() * 17; return { x: Math.cos(a) * v, z: Math.sin(a) * v, y: 9 + rnd() * 19, h: 3 + rnd() * 6, s: .35 + rnd() * .85, turn: 3 + rnd() * 9, a }; }) }; if (this.calm) this.shatter(0); }
  calmFinale(x, y, team) { this.finale(x, y, team); this.last.t = 9; }
  restore() { this.last = null; this.fade = [1, 1]; this.U.flash.value.z = 0; if (this.shards) this.shards.count = 0; }
  shatter(dt) {
    const f = this.last, { m4: m, quat: q, v1: v, v2: s, eul: e } = this; f.t += dt; const t = f.t; if (!m || !this.shards) return;
    this.U.flash.value.set(f.x, f.y, t < .15 ? t / .15 : Math.max(0, 1 - (t - .15) / .9) ** 1.6); this.fade[f.team] = mix(1, .1, smooth(.35, 1.85, t));
    f.bits.forEach((b, i) => { // each piece flies, slows down in the air and stays where it lands
      const land = (b.y + Math.sqrt(b.y * b.y + 60 * b.h)) / 30, u = Math.min(t, land), go = 1 - Math.exp(-u * 1.5), hot = Math.max(0, 1 - t / 1.1);
      this.shards.setMatrixAt(i, m.compose(v.set(f.x - 50 + b.x * go, Math.max(.25, b.h + b.y * u - 15 * u * u), f.y - 50 + b.z * go), q.setFromEuler(e.set(b.a + u * b.turn, u * b.turn * .7, b.a)), s.set(b.s, b.s * 1.9, b.s))); this.shards.tint.setXYZ(i, 1, mix(.48, .95, hot), mix(.27, .8, hot)); this.shards.fx.setXYZW(i, 0, 1, mix(.32, 1, clamp(1.6 - t * .5)), 0);
      if (t < 2.4) this.glow.put(f.x - 50 + b.x * go, v.y, f.y - 50 + b.z * go, [1, .55, .28], .5 * clamp(1.7 - t * .7), 5 * b.s); });
    this.shards.count = f.bits.length; this.shards.instanceMatrix.needsUpdate = this.shards.tint.needsUpdate = this.shards.fx.needsUpdate = true; if (t < 1.2) this.glow.put(f.x - 50, 6, f.y - 50, [1, .8, .55], 1.6 * this.U.flash.value.z, 46);
  }
  shake(v) { if (!this.calm) this.jolt = Math.max(this.jolt, v); }
  burst(x, y, team, size = 1) { const s = this.bursts; s.push({ x, y, c: hex(TEAM[team]), a: 0, size }); if (s.length > 6) s.shift(); }
  pulse(x, y, team, size, slow = 1) { this.pulses.push({ x, y, c: hex(TEAM[team]), a: 0, size, slow }); if (this.pulses.length > 6) this.pulses.shift(); }
  beam(x, y, team) { this.beams.push({ x, y, team, a: 0 }); if (this.beams.length > 3) this.beams.shift(); }
  busy() { const a = this.cam, b = this.to; return this.moving || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) + Math.abs(a.dist - b.dist) > .15 || Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch) + Math.abs(this.spin) > .002 || this.bursts.length > 0 || this.pulses.length > 0 || this.beams.length > 0 || this.jolt > .02 || (this.last && this.last.t < 5) || Math.abs(a.ox - b.ox) + Math.abs(a.oy - b.oy) > .5; }
  project(x, y, h = 0) { const v = this.tmp || (this.tmp = new this.T.Vector3()); v.set(x - 50, h, y - 50).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z < 1 ? 1 : 0]; }
  dressTowers(hp, dt = 1) {
    const { T, D } = this, m = this.m4 || (this.m4 = new T.Matrix4()), q = this.quat || (this.quat = new T.Quaternion()), v = this.v1 || (this.v1 = new T.Vector3()), s = this.v2 || (this.v2 = new T.Vector3()), e = this.eul || (this.eul = new T.Euler()); let c = 0; this.moving = false;
    D.towers.forEach(([x, y, team, tier], j) => {
      const life = hp ? hp[j] : 1, up = life > 0; let k = this.standing[j]; if (up) k = 1; else k = Math.max(0, k - dt * (tier ? .8 : 6)); if (this.calm && !up) k = 0; if (k > 0 && k < 1) this.moving = true; this.standing[j] = k;
      const tip = (1 - k) ** 2, big = tier ? 1.12 : 1.25, tone = (this.tone == null ? 1 : this.tone) * this.fade[team], col = hex(TEAM[team]);
      if (tier) {
        this.tower.setMatrixAt(j, m.compose(v.set(x - 50, -tip * 2.2, y - 50), q.setFromEuler(e.set(tip * 1.25 * (j % 2 ? 1 : -1), Math.PI / 4 + this.clock * 0, tip * .7)), k > 0 ? s.set(big, big, big) : s.set(0, 0, 0))); this.tower.tint.setXYZ(j, ...col); this.tower.fx.setXYZW(j, 0, life, tone * (.35 + .65 * Math.min(1, k)), 0);
        this.rubble.setMatrixAt(j, m.compose(v.set(x - 50, 0, y - 50), q.identity(), k < .55 ? s.set(1.1, 1.1, 1.1) : s.set(0, 0, 0)));
      } else { const i = c++; this.crystal.setMatrixAt(i, m.compose(v.set(x - 50, -tip * 3, y - 50), q.setFromEuler(e.set(0, this.clock * .35, 0)), k > 0 ? s.set(big, big * (1 - tip * .8), big) : s.set(0, 0, 0))); this.crystal.tint.setXYZ(i, ...col); this.crystal.fx.setXYZW(i, 0, life, tone, 0); this.rubble.setMatrixAt(j, m.compose(v.set(x - 50, 0, y - 50), q.identity(), k < .55 ? s.set(2, 1.6, 2) : s.set(0, 0, 0))); }
    });
    for (const t of [this.tower, this.crystal, this.rubble]) { t.instanceMatrix.needsUpdate = t.tint.needsUpdate = t.fx.needsUpdate = true; }
  }
  fogFrom(V, dt) {
    const want = V.fog >= 0 ? 1 : 0; this.U.uFog.value += (want - this.U.uFog.value) * (this.calm ? 1 : 1 - Math.exp(-dt * 5)); if (Math.abs(want - this.U.uFog.value) > .01) this.moving = true; if (!want) return;
    const x = this.fogCanvas.getContext('2d'), n = this.fogCanvas.width, k = n / SPAN; x.globalCompositeOperation = 'source-over'; x.globalAlpha = this.calm || this.fogSide !== V.fog ? 1 : Math.min(1, dt * 7); this.fogSide = V.fog; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighten';
    for (const [a, b, r] of V.eyes) { const px = (a - LO) * k, py = (b - LO) * k, R = r * k, g = x.createRadialGradient(px, py, R * .72, px, py, R * 1.06); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(px - R * 1.1, py - R * 1.1, R * 2.2, R * 2.2); }
    x.globalAlpha = 1; this.fogTex.needsUpdate = true;
  }
  render(V, dt) {
    const { T, U, cam, to, glow } = this; dt = Math.min(dt, .1); this.clock += dt; U.time.value = this.clock; this.camSpeed = this.camSpeed || 4;
    const k = this.calm ? 1 : 1 - Math.exp(-dt * this.camSpeed), quick = this.calm ? 1 : 1 - Math.exp(-dt * 11);
    if (this.spin) { to.yaw += this.spin * dt; this.spin *= Math.exp(-dt * 4); if (Math.abs(this.spin) < .002) this.spin = 0; }
    cam.x += (to.x - cam.x) * k; cam.z += (to.z - cam.z) * k; cam.dist += (to.dist - cam.dist) * k; cam.ox += (to.ox - cam.ox) * k; cam.oy += (to.oy - cam.oy) * k; cam.yaw += (to.yaw - cam.yaw) * quick; cam.pitch += (to.pitch - cam.pitch) * quick;
    this.jolt *= Math.exp(-dt * 5); const jx = Math.sin(this.clock * 71) * this.jolt, jy = Math.cos(this.clock * 57) * this.jolt, c = Math.cos(cam.pitch) * cam.dist;
    this.camera.position.set(cam.x + Math.sin(cam.yaw) * c + jx, Math.sin(cam.pitch) * cam.dist + jy, cam.z + Math.cos(cam.yaw) * c); this.camera.lookAt(cam.x + jx, 1.5, cam.z); this.camera.setViewOffset(this.w, this.h, -cam.ox, -cam.oy, this.w, this.h); this.camera.updateMatrixWorld(); if (this.last) this.shatter(dt);
    this.dressTowers(V.towers, dt); this.fogFrom(V, dt);
    const tone = this.tone == null ? 1 : this.tone, far = clamp(cam.dist / 150, .55, 1.5);
    this.D.towers.forEach(([x, y, team, tier], j) => { const hp = V.towers ? V.towers[j] : 1; if (hp && this.standing[j] === 1) glow.put(x - 50, tier ? 8.4 : 6.5, y - 50, hex(TEAM[team]), (tier ? .5 : .75) * tone * this.fade[team] * (.45 + .55 * hp), tier ? 7 : 17); });
    if (V.heroes) this.dressMatch(V, dt, far);
    if (V.heat && this.heat !== V.heat) { const { was, now } = this.bars.geometry.attributes, a = this.turn.value, w = this.bars.geometry.attributes.wait; for (let i = 0; i < 4096; i++) { let q = clamp(a * 1.7 - w.getX(i) * .7); q = q * q * (3 - 2 * q); was.setXY(i, mix(was.getX(i), now.getX(i), q), mix(was.getY(i), now.getY(i), q)); now.setXY(i, V.heat[i * 2], V.heat[i * 2 + 1]); } was.needsUpdate = now.needsUpdate = true; this.heat = V.heat; this.turn.value = this.calm ? 1 : 0; }
    if (this.turn && this.turn.value < 1) { this.turn.value = Math.min(1, this.turn.value + dt / 1.5); this.moving = true; }
    glow.done();
    const step = (list, rate) => { for (const b of list) b.a += dt * rate / (b.slow || 1); return list.filter(b => b.a < 1); };
    this.bursts = step(this.bursts, 1.1); this.pulses = step(this.pulses, .9); this.beams = step(this.beams, .55);
    if (this.from) for (let i = 0; i < 6; i++) { const b = this.bursts[i]; if (b) { this.from[i].set(b.x - 50, 1.6, b.y - 50, b.a); this.hue[i].set(...b.c); } else this.from[i].w = 1; }
    for (let i = 0; i < 6; i++) { const b = this.pulses[i]; if (b) { this.pulse6[i].set(b.x, b.y, b.a, b.size); this.pulseCol[i].set(...b.c); } else this.pulse6[i].z = 1; }
    for (let i = 0; i < 3; i++) { const b = this.beams[i]; if (b) this.beam3[i].set(b.x, b.y, b.a, b.team); else this.beam3[i].z = 1; }
    this.gl.render(this.scene, this.camera);
  }
  dressMatch(V, dt, far) {
    const { m4: m, quat: q, v1: v, v2: s, eul: e, U, glow } = this, count = {}, size = this.figure = clamp(far * 1.15, .8, 1.75) * (this.h < 480 ? 1.25 : 1);
    this.show = this.show || new Float32Array(10); this.face = this.face || new Float32Array(10);
    V.heroes.forEach((h, i) => {
      const f = this.figures[h.lane], j = count[h.lane] = (count[h.lane] ?? -1) + 1, want = h.show ? 1 : 0; this.show[i] += (want - this.show[i]) * (this.calm ? 1 : 1 - Math.exp(-dt * 9)); if (Math.abs(want - this.show[i]) > .02) this.moving = true;
      if (h.go) { let d = Math.atan2(h.dx, h.dy) - this.face[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face[i] += d * (this.calm ? 1 : 1 - Math.exp(-dt * 8)); }
      const k = this.show[i] * size * (h.picked ? 1.18 : 1), hop = h.go && !this.calm ? Math.abs(Math.sin(V.t * 5 + i)) * .22 : 0, col = hex(TEAM[h.team]);
      f.setMatrixAt(j, m.compose(v.set(h.x - 50, hop, h.y - 50), q.setFromEuler(e.set(0, this.face[i], 0)), s.set(k, k, k))); f.tint.setXYZ(j, ...col.map(c => mix(c, 1, .12))); f.fx.setXYZW(j, 0, 1, mix(.25, 1, this.fade[h.team]), 0);
      U.lamp.value[h.team * 5 + (h.slot % 5)].set(h.x, h.y, this.show[i] * (h.act === 0 ? 1.1 : .62) * this.fade[h.team]); if (this.show[i] > .1) glow.put(h.x - 50, 1.4 * size, h.y - 50, col, .34 * this.fade[h.team] * this.show[i] * (h.act === 0 ? 1.5 : 1), 9 * size);
    });
    for (const k in this.figures) { const f = this.figures[k]; f.instanceMatrix.needsUpdate = f.tint.needsUpdate = f.fx.needsUpdate = true; }
    let a = 0, b = 0; const pale = hex('#d6e6b8');
    for (const u of V.units) { if (u.k < 2) { if (a >= 260) continue; const col = hex(TEAM[u.k]), z = clamp(far, .9, 1.4); this.minions.setMatrixAt(a, m.compose(v.set(u.x - 50, .1, u.y - 50), q.setFromEuler(e.set(0, V.t * 2 + a, 0)), s.set(z, z, z))); this.minions.tint.setXYZ(a, ...col); this.minions.fx.setXYZW(a++, 0, 1, 1, 0); glow.put(u.x - 50, .7, u.y - 50, col, .32, 3.4 * z); }
      else { if (b >= 80) continue; const z = u.k === 3 ? 3 : u.k === 4 ? 1.6 : .95; this.beasts.setMatrixAt(b, m.compose(v.set(u.x - 50, 0, u.y - 50), q.setFromEuler(e.set(0, (u.x * 7 + u.y) % 6, 0)), s.set(z, z, z))); this.beasts.tint.setXYZ(b++, 1, 1, 1); glow.put(u.x - 50, z, u.y - 50, pale, u.k === 3 ? .5 : .2, z * 5); } }
    this.minions.count = a; this.beasts.count = b; for (const f of [this.minions, this.beasts]) f.instanceMatrix.needsUpdate = f.tint.needsUpdate = f.fx.needsUpdate = true;
    const L = this.trailLength, P = this.trail.geometry.attributes.position, C = this.trail.geometry.attributes.col, T = V.trails;
    for (let h = 0; h < 10; h++) { const col = hex(TEAM[V.heroes[h].team]), on = this.show[h] * (V.heroes[h].picked ? 1 : .6); for (let i = 0; i < L; i++) { const o = (h * L + i) * 2, p = h * L * 2 + i * 2, x = T[p], y = T[p + 1], r = Math.max(0, i - 1), n = Math.min(L - 1, i + 1); let dx = T[h * L * 2 + r * 2] - T[h * L * 2 + n * 2], dy = T[h * L * 2 + r * 2 + 1] - T[h * L * 2 + n * 2 + 1]; const l = Math.hypot(dx, dy) || 1, w = (1 - i / L) * .62 * size; dx /= l; dy /= l; P.setXYZ(o, x - 50 - dy * w, .14, y - 50 + dx * w); P.setXYZ(o + 1, x - 50 + dy * w, .14, y - 50 - dx * w); const al = on * (1 - i / L) ** 1.5 * .8 * (l > .02 ? 1 : 0); C.setXYZW(o, ...col, al); C.setXYZW(o + 1, ...col, al); } }
    P.needsUpdate = C.needsUpdate = true;
  }
  release() { this.gl.dispose(); }
}

// ---- what both figures share: the canvas, its two drawings, the camera hand, the frame loop ----------------------
async function stage(K, view, D, kinds, label, pads) {
  const P = await K.get('map.bin', 'bin').then(b => plan(b, window.inTurn)), gl = document.createElement('canvas'), over = document.createElement('canvas'), flat2 = document.createElement('canvas');
  for (const c of [gl, flat2]) { c.className = 'hk-gl'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); } gl.tabIndex = 0; flat2.tabIndex = -1; const keys = document.createElement('p'); keys.className = 'hk-sr'; keys.id = view.closest('figure').id + '-keys'; keys.textContent = K.L('Arrow keys turn the map. Plus and minus zoom.', '方向键转动地图，加号和减号缩放。'); gl.setAttribute('aria-describedby', keys.id); over.className = 'hk-over'; over.setAttribute('aria-hidden', 'true'); flat2.hidden = true; view.prepend(gl, flat2, over, keys);
  const flat = new Flat(flat2, P, D), A = { over, view, w: 0, h: 0, solid: null, now: flat, full: 1, r: 1, calm: K.still.matches };
  const probe = document.createElement('canvas').getContext('webgl2'), can = !!probe; if (probe) { const x = probe.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  try { if (!can) throw Error('no WebGL'); const T = await import(new URL('../vendor/three/three.min.js', import.meta.url).href); const w = new World(T, gl, P, D); w.calm = K.still.matches; await w.build(window.inTurn, kinds); A.solid = A.now = w; } catch (e) { if (can) console.warn('The 3D map did not start, so it is drawn flat.', e); gl.hidden = true; flat2.hidden = false; }
  A.size = () => {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; const fresh = w !== A.w || h !== A.h; A.w = w; A.h = h; A.full = Math.min(devicePixelRatio || 1, w < 700 ? 1.75 : 2); if (fresh) A.r = Math.min(A.r === 1 ? A.full : A.r, A.full);
    over.width = w * A.full; over.height = h * A.full; flat.resize(w, h, A.full); if (A.solid) { A.solid.pad = pads(w, h); A.solid.resize(w, h, A.r); A.solid.home(!A.settled || A.calm); A.settled = true; } };
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); const held = document.activeElement === gl; A.now = flat; gl.hidden = pad.hidden = true; flat2.hidden = false; if (held) flat2.focus({ preventScroll: true }); if (A.swap) A.swap(); A.wake(); });
  gl.addEventListener('webglcontextrestored', () => { const held = document.activeElement === flat2; A.now = A.solid; gl.hidden = pad.hidden = false; flat2.hidden = true; if (held) gl.focus({ preventScroll: true }); if (A.swap) A.swap(); if (A.solid) A.solid.heat = null; A.wake(); });
  // Frames are drawn only while the figure is on screen and something moves. Slow machines get fewer pixels while it moves and all of them at rest.
  let frame = 0, last = 0, slow = 0, seen = false; const pad = document.createElement('div'); const tick = now => {
    frame = 0; const gap = now - last, dt = last ? Math.min(.1, gap / 1000) : 1 / 60; last = now;
    if (gap < 400) { slow = slow * .92 + gap * .08; if (slow > 36 && A.solid && A.r > .75 && !A.sharp) { A.r = Math.max(.75, A.r * .8); A.solid.resize(A.w, A.h, A.r); slow = 16; } }
    const more = A.draw(dt); if (seen && !document.hidden && more) frame = requestAnimationFrame(tick); else { last = 0; if (A.solid && A.now === A.solid && A.r < A.full && !more) { A.solid.resize(A.w, A.h, A.full); A.draw(0); A.solid.resize2 = true; } } };
  A.wake = () => { if (!frame && seen && !document.hidden) { if (A.solid && A.solid.resize2) { A.solid.resize2 = false; A.solid.resize(A.w, A.h, A.r); } frame = requestAnimationFrame(tick); } };
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen) A.wake(); }, { threshold: 0 }).observe(view); document.addEventListener('visibilitychange', () => A.wake());
  new IntersectionObserver(es => { if (es.at(-1).isIntersecting && A.enter) { const f = A.enter; A.enter = null; f(); } }, { threshold: .45 }).observe(view);
  new ResizeObserver(() => { if (view.clientWidth === A.w && view.clientHeight === A.h) return; A.size(); A.draw(0); A.wake(); }).observe(view);
  A.show = () => { if (seen && A.w) A.draw(0); A.wake(); };
  A.pen = () => { const x = over.getContext('2d'); x.setTransform(A.full, 0, 0, A.full, 0, 0); x.clearRect(0, 0, A.w, A.h); return x; };
  // One finger sideways turns the model, up and down still scrolls the page. Two fingers or ctrl and the wheel zoom.
  const hands = new Map(); let moved = 0, pinch = 0, was = 0;
  gl.addEventListener('pointerdown', e => { hands.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; was = e.timeStamp; pinch = 0; if (A.solid) A.solid.spin = 0; if (e.pointerType !== 'touch') gl.setPointerCapture(e.pointerId); });
  gl.addEventListener('pointermove', e => {
    const p = hands.get(e.pointerId), box = gl.getBoundingClientRect(); if (!p) { if (e.pointerType === 'mouse' && A.hover) A.hover(e.clientX - box.left, e.clientY - box.top); return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!A.solid) return;
    if (hands.size === 2) { const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) A.zoom(pinch / d); pinch = d; }
    else if (moved > 4) { const dt = Math.max(1, e.timeStamp - was) / 1000; was = e.timeStamp; A.solid.turnBy(-dx * .0062, e.pointerType === 'touch' ? 0 : dy * .004); A.solid.spin = A.calm ? 0 : clamp(-dx * .0062 / dt * .5, -2.4, 2.4); gl.classList.add('held'); }
    A.wake(); });
  const drop = e => { const had = hands.delete(e.pointerId); gl.classList.remove('held'); if (A.solid && e.timeStamp - was > 90) A.solid.spin = 0; if (had && e.type === 'pointerup' && moved < 8 && A.tap) { const b = gl.getBoundingClientRect(); A.tap(e.clientX - b.left, e.clientY - b.top); } A.wake(); };
  for (const n of ['pointerup', 'pointercancel']) gl.addEventListener(n, drop); gl.addEventListener('pointerleave', () => A.hover && A.hover(-99, -99));
  flat2.addEventListener('click', e => { const b = flat2.getBoundingClientRect(); if (A.tap) A.tap(e.clientX - b.left, e.clientY - b.top); });
  A.zoomed = 1; A.zoom = k => { A.zoomed = clamp(A.zoomed * k, .25, 1.2); A.aim(); A.wake(); }; A.aim = () => { if (A.solid) A.solid.to.dist = A.solid.base.dist * A.zoomed; };
  view.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); A.zoom(Math.exp(e.deltaY * .006)); }, { passive: false });
  gl.addEventListener('keydown', e => { const go = { ArrowLeft: () => A.solid.turnBy(.2), ArrowRight: () => A.solid.turnBy(-.2), ArrowUp: () => A.solid.turnBy(0, .1), ArrowDown: () => A.solid.turnBy(0, -.1), '+': () => A.zoom(.85), '=': () => A.zoom(.85), '-': () => A.zoom(1.18) }[e.key]; if (go && A.solid) { e.preventDefault(); go(); A.wake(); } });
  pad.className = 'hk-zoom'; pad.innerHTML = [['.8', K.icon.plus, K.L('Zoom in', '放大')], ['1.25', K.icon.minus, K.L('Zoom out', '缩小')], ['', K.icon.home, K.L('Whole map', '看全图')]].map(([z, i, t]) => `<button type="button" data-z="${z}" aria-label="${t}" title="${t}">${i}</button>`).join(''); if (A.solid) view.append(pad);
  pad.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.z) A.zoom(+b.dataset.z); else { A.zoomed = 1; if (A.reset) A.reset(); A.solid.home(); A.aim(); } A.wake(); });
  if (!A.solid) pad.hidden = true;
  return A;
}
const EVEN = '600 11px "Inter", system-ui, sans-serif';

// ---- 1. one match ------------------------------------------------------------------------------------------------
// How many seconds of the match go by in one second: in quiet stretches, and around a kill or a falling tower.
const PACE = { slow: [8, 3], normal: [18, 6], fast: [45, 14] }, STEADY = { slow: 4, normal: 12, fast: 30 };
export async function match(f, D, K) {
  const { L, $, SIDE, ACT, hero, thing, clock, icon } = K, [M, buf] = await Promise.all([K.get('match.json'), K.get('match.bin', 'bin')]);
  const B = new Uint8Array(buf), off = [], H = M.heroes.length, W = M.towers.length, SIZE = 7, end = M.t; for (let p = 0; p < B.length;) { off.push(p); p += H * SIZE + W; p += 1 + B[p] * 3; }
  const S = { t: 0, play: false, speed: 'normal', fog: -1, pick: -1, film: true, hover: -1 }, num = i => i % 5 + 1, word = p => (B[p] + 256 * B[p + 1]) / 500 - 5, last = off.length - 1;
  const spot = (h, t) => { const k = clamp(t / M.dt, 0, last), i = Math.floor(k), a = k - i, b = off[i] + h * SIZE, c = off[Math.min(last, i + 1)] + h * SIZE, x = word(b), y = word(b + 2), dx = word(c) - x, dy = word(c + 2) - y; return B[b + 4] && B[c + 4] && dx * dx + dy * dy < 25 ? [x + dx * a, y + dy * a] : [x, y]; };
  const leadAt = t => { let g = 0; for (const p of M.trend) { if (p[0] > t) break; g = p[1]; } return g; }, money = g => Math.abs(g).toLocaleString('en-US');

  // everything worth telling, and the fights the camera flies to
  const events = [...M.kills.map(([t, k, by, who]) => ({ t, team: 1 - M.heroes[who].team, by, who, at: spot(who, t - .4) })), ...M.obj.filter(o => thing(o[2])).map(([t, k, name, lane]) => ({ t, team: k, name, lane }))].sort((a, b) => a.t - b.t);
  const dead = M.towers.map((_, j) => { const i = off.findIndex(p => !B[p + H * SIZE + j]); return i < 0 ? 1e9 : i * M.dt; }), crystal = M.towers.findIndex(([, , team, tier]) => !tier && team !== M.winner); dead[crystal] = Math.min(dead[crystal], end);
  const bangs = [...events.filter(e => e.at), ...dead.map((t, j) => ({ t, at: M.towers[j] })).filter(e => e.t < 1e9)].sort((a, b) => a.t - b.t);
  // Blows close together in time and place are one fight. Two at once in different places share a wider shot.
  const fights = []; for (const e of bangs) { const s = fights.at(-1), [x, y] = e.at; if (s && (e.t - s.t1 < 11 && Math.hypot(x - s.x, y - s.y) < 24 || e.t - s.t1 <= 5)) { s.t1 = e.t; s.box = [Math.min(s.box[0], x), Math.min(s.box[1], y), Math.max(s.box[2], x), Math.max(s.box[3], y)]; s.x = (s.box[0] + s.box[2]) / 2; s.y = (s.box[1] + s.box[3]) / 2; } else fights.push({ t0: e.t, t1: e.t, x, y, box: [x, y, x, y] }); }
  const kills = events.filter(e => e.at), open = Math.max(...events.filter(e => e.team === 1 && e.name === 'High ground tower').map(e => e.t)), peak = M.trend.reduce((a, b) => Math.abs(b[1]) > Math.abs(a[1]) ? b : a), fourth = kills.find(e => e.t > 960);
  // when it happens, when to start watching, a name, a sentence
  const moments = [[kills[0].t, 7, L('First kill', '首个击杀'), L(`${hero(M.heroes[kills[0].by])} takes down ${hero(M.heroes[kills[0].who])}.`, `${hero(M.heroes[kills[0].by])}击杀了${hero(M.heroes[kills[0].who])}。`)], [open, 7, L('Blue’s base is open', '蓝方基地失守'), L('The third and last tower guarding Blue’s base falls.', '蓝方基地前的第三座塔，也是最后一座，倒了。')], [peak[0], 5, L('Red’s biggest lead', '红方领先最多'), L(`Red is ${money(peak[1])} gold ahead. It never gets further than this.`, `红方领先 ${money(peak[1])}，之后再也没有更多。`)], [fourth.t, 5, L('The comeback', '翻盘'), L('Four Red heroes die within half a minute, and the way to Red’s base is open.', '半分钟内四名红方英雄阵亡，通往红方基地的路开了。')], [end, 9, L('The crystal breaks', '水晶碎了'), L('Blue breaks Red’s crystal and wins.', '蓝方打碎红方的水晶，赢下比赛。')]].sort((a, b) => a[0] - b[0]);

  K.body(f).innerHTML = `<div class="hk-live hk-game"><div class="hk-view"></div>
    <div class="hk-board"><span class="t0"><em>${SIDE[0]}</em><b data-s="0">0</b></span><span class="mid"><b data-clock>0:00</b><small data-lead></small></span><span class="t1"><b data-s="1">0</b><em>${SIDE[1]}</em></span></div>
    <div class="hk-feed" aria-hidden="true"></div><div class="hk-win t${M.winner}" aria-hidden="true"><b>${L(`${SIDE[M.winner]} wins`, `${SIDE[M.winner]}获胜`)}</b><span>${L(`${clock(end)}, ${M.score[0]} kills to ${M.score[1]}`, `${clock(end)}，击杀 ${M.score[0]} 比 ${M.score[1]}`)}</span></div>
    ${[0, 1].map(k => `<div class="hk-team t${k}" role="group" aria-label="${SIDE[k]}">${M.heroes.map((h, i) => h.team === k ? `<button type="button" class="hk-bot" data-i="${i}" aria-pressed="false"><i style="--hp:1">${num(i)}</i><span class="n">${hero(h)}</span><span class="w"></span></button>` : '').join('')}</div>`).join('')}
    <div class="hk-time"><canvas aria-hidden="true"></canvas><input type="range" min="0" max="${Math.floor(end)}" step="1" value="0" aria-label="${L('Match time', '比赛时间')}"></div>
    <div class="hk-bar"><button type="button" class="hk-play" data-play></button><button type="button" class="hk-toggle" data-film aria-pressed="true">${icon.film}<span>${L('Fly to the fights', '镜头跟着战斗走')}</span></button>${K.tabs('speed', S.speed, [['slow', L('Slow', '慢')], ['normal', L('Normal', '正常')], ['fast', L('Fast', '快')]], L('Speed', '速度'))}${K.tabs('fog', 'all', [['all', L('See all', '全部可见')], [0, L('Blue’s view', '蓝方视野')], [1, L('Red’s view', '红方视野')]], L('Sight', '视野'))}</div>
    <div class="hk-chips" role="group" aria-label="${L('Jump to a moment', '跳到某个时刻')}">${moments.map((m, i) => `<button type="button" data-m="${i}"><b>${clock(m[0])}</b>${m[2]}</button>`).join('')}</div></div>`;
  const pads = w => innerWidth >= 900 ? { t: 84, r: innerWidth < 1100 ? 188 : 224, b: 18, l: innerWidth < 1100 ? 188 : 224 } : { t: 20, r: 8, b: 6, l: 8 };
  const view = $('.hk-view', f), A = await stage(K, view, D, ['match'], L('A model of the map with ten heroes, towers and minions, playing the match.', '比赛地图的立体模型，有十名英雄、防御塔和小兵，正在播放这场比赛。'), pads), range = $('input', f), go = $('[data-play]', f), film = $('[data-film]', f), bots = [...f.querySelectorAll('.hk-bot')].sort((a, b) => a.dataset.i - b.dataset.i), rings = bots.map(b => $('i', b)), works = bots.map(b => $('.w', b)), feed = $('.hk-feed', f), scores = [...f.querySelectorAll('[data-s]')].sort((a, b) => a.dataset.s - b.dataset.s), clockEl = $('[data-clock]', f), leadEl = $('[data-lead]', f), rib = $('.hk-time canvas', f), chips = [...f.querySelectorAll('[data-m]')];
  const V = { t: 0, fog: -1, eyes: [], towers: new Float32Array(W), units: [], trails: new Float32Array(10 * 44), heroes: M.heroes.map((h, i) => ({ team: h.team, lane: h.lane, slot: num(i) - 1, i })) };
  const tell = e => `<small>${clock(e.t)}</small>` + (e.name ? `<b class="t${e.team}">${SIDE[e.team]}</b> ${L(`${e.name === 'Crystal' ? 'breaks the crystal' : 'takes ' + (/tower/.test(e.name) ? (/^[OI]/.test(e.name) ? 'an ' : 'a ') + e.name.toLowerCase() : 'the ' + e.name)}`, e.name === 'Crystal' ? '打碎了水晶' : `拿下${thing(e.name)}`)}` : `<b class="t${e.team}">${e.by < 0 ? L('Tower or minions', '防御塔或小兵') : hero(M.heroes[e.by])}</b> <span class="x">${icon.cross}</span> <b class="t${1 - e.team}">${hero(M.heroes[e.who])}</b>`);

  // Minions carry no names in the record, so each one is matched with the nearest of its kind a moment later.
  let paired = -1, pairs = []; const troops = i => { const out = []; for (let r = off[i] + H * SIZE + W, n = B[r++], j = 0; j < n; j++, r += 3) out.push([B[r], B[r + 1] / 2.45 - 2, B[r + 2] / 2.45 - 2]); return out; };
  const pair = i => { if (paired === i) return pairs; paired = i; const a = troops(i), b = troops(Math.min(last, i + 1)), used = new Set(); return pairs = a.map((u, j) => { let best = 9, at = -1; for (let k = Math.max(0, j - 14); k < Math.min(b.length, j + 15); k++) { if (used.has(k) || (b[k][0] & 15) !== (u[0] & 15)) continue; const d = (b[k][1] - u[1]) ** 2 + (b[k][2] - u[2]) ** 2; if (d < best) { best = d; at = k; } } if (at >= 0) used.add(at); return [u[0], u[1], u[2], at < 0 ? 0 : b[at][1] - u[1], at < 0 ? 0 : b[at][2] - u[2]]; }); };
  function readFrame() {
    const k = clamp(S.t / M.dt, 0, last), i = Math.floor(k), a = k - i, p = off[i], fog = S.fog; V.t = S.t; V.fog = fog; V.eyes.length = 0;
    for (let h = 0; h < H; h++) { const o = V.heroes[h], b = p + h * SIZE, [x, y] = spot(h, S.t), [nx, ny] = spot(h, S.t + .7); o.x = x; o.y = y; o.dx = nx - x; o.dy = ny - y; const far = Math.hypot(o.dx, o.dy); o.go = far > .25 && far < 9; o.hp = B[b + 4] / 255; o.act = B[b + 5] & 15; o.level = B[b + 6]; o.back = B[b + 5] & 32; o.show = o.hp > 0 && (fog < 0 || o.team === fog || !!(B[b + 5] & 16)); o.picked = S.pick === h; if (o.team === fog && o.hp) V.eyes.push([x, y, 12.5]);
      let px = x, py = y; for (let j = 0; j < 22; j++) { const q = spot(h, S.t - j * .22); if (j && (q[0] - px) ** 2 + (q[1] - py) ** 2 < 6 && B[off[Math.floor(clamp((S.t - j * .22) / M.dt, 0, last))] + h * SIZE + 4]) { px = q[0]; py = q[1]; } V.trails[h * 44 + j * 2] = px; V.trails[h * 44 + j * 2 + 1] = py; } }
    for (let j = 0; j < W; j++) { V.towers[j] = B[p + H * SIZE + j] / 255; if (M.towers[j][2] === fog && V.towers[j]) V.eyes.push([M.towers[j][0], M.towers[j][1], 10]); }
    V.towers[crystal] = S.t >= end ? 0 : Math.max(.04, V.towers[crystal]); // the record stops just short of the last blow
    V.units.length = 0; for (const [c, x, y, dx, dy] of pair(i)) { const kind = c & 15; if (kind === fog) V.eyes.push([x, y, 8]); if (fog >= 0 && kind !== fog && !(c >> 4 + fog & 1)) continue; V.units.push({ k: kind, x: x + dx * a, y: y + dy * a }); }
    return i;
  }
  const apart = M.heroes.map(() => [0, 0]);
  function labels(dt = 0) {
    const x = A.pen(), W3 = A.now, up = W3.flat ? 0 : 4.6 * (W3.figure || 1), small = A.w < 600, R = small ? 8.5 : 10; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const e of kills) { const age = S.t - e.t; if (age < 0 || age > 16 || S.fog >= 0 && 1 - e.team !== S.fog && e.team !== S.fog) continue; const [px, py, ok] = W3.project(...e.at, .2); if (!ok) continue; const r = 5.5; x.globalAlpha = (1 - age / 16) * .95; x.strokeStyle = TEAM[1 - e.team]; x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(px - r, py - r * .7); x.lineTo(px + r, py + r * .7); x.moveTo(px + r, py - r * .7); x.lineTo(px - r, py + r * .7); x.stroke(); } x.globalAlpha = 1;
    const on = V.heroes.filter(h => h.show).map(h => { const [px, py, ok] = W3.project(h.x, h.y, up); return { h, px, py: W3.flat ? py : py - R - 2, ok }; }).filter(o => o.ok);
    // Tokens that would cover each other are eased apart, and a thin stem leads back to the figure.
    for (const o of on) { o.x = o.px; o.y = o.py; } const gap = small ? 23 : 27;
    for (let n = 0; n < 8; n++) for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) { const a = on[i], b = on[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= gap) continue; if (d < 1) { dx = b.h.i - a.h.i; dy = .3; d = Math.hypot(dx, dy); } const push = (gap - Math.min(d, gap)) / 2 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
    const k = dt && S.play ? 1 - Math.exp(-dt * 12) : 1; for (const o of on) { const q = apart[o.h.i]; q[0] += (o.x - o.px - q[0]) * k; q[1] += (o.y - o.py - q[1]) * k; o.x = o.px + q[0]; o.y = o.py + q[1]; }
    const rank = h => (h.picked ? 4 : 0) + (S.hover === h.i ? 2 : 0) + (h.act === 0 ? 1 : 0); on.sort((a, b) => rank(a.h) - rank(b.h) || a.y - b.y); A.spots = on;
    x.lineWidth = 1.6; for (const o of on) if (Math.hypot(o.x - o.px, o.y - o.py) > 4) { x.strokeStyle = TEAM[o.h.team]; x.globalAlpha = .75; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.px, o.py + R + 6); x.stroke(); } x.globalAlpha = 1;
    for (const { h, x: px, y: py } of on) { const big = h.picked || S.hover === h.i, r = big ? R + 2 : R; x.beginPath(); x.arc(px, py, r + 2.6, 0, 7); x.fillStyle = 'rgba(6,11,17,.82)'; x.fill(); x.beginPath(); x.arc(px, py, r - 1.6, 0, 7); x.fillStyle = h.team ? '#7c3216' : '#134a86'; x.fill(); x.lineWidth = 2.6; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(px, py, r, 0, 7); x.stroke(); x.strokeStyle = h.picked ? '#ffd27a' : TEAM[h.team]; x.beginPath(); x.arc(px, py, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * h.hp); x.stroke(); x.fillStyle = '#fff'; x.font = EVEN; x.fillText(num(h.i), px, py + .5);
      if (big) { const n = hero(M.heroes[h.i]); x.font = '600 12.5px "Inter", system-ui, sans-serif'; const w = x.measureText(n).width + 16, ly = py - r - 17; x.fillStyle = 'rgba(6,11,17,.9)'; x.beginPath(); x.roundRect(px - w / 2, ly - 11, w, 22, 11); x.fill(); x.fillStyle = '#fff'; x.fillText(n, px, ly + .5); } }
  }
  // The gold line, which is also the way to move through the match. Its two names stand in a gutter of their own.
  const CAP = [L('Blue ahead', '蓝方领先'), L('Red ahead', '红方领先')]; let gutter = 0;
  function ribbon() {
    const w = rib.clientWidth, h = rib.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (rib.width !== Math.round(w * r) || rib.height !== Math.round(h * r)) { rib.width = Math.round(w * r); rib.height = Math.round(h * r); } const x = rib.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
    x.font = '500 11.5px "Inter", system-ui, sans-serif'; const g0 = Math.ceil(Math.max(...CAP.map(t => x.measureText(t).width))) + (w < 600 ? 14 : 24); if (g0 !== gutter) { gutter = g0; range.style.left = g0 + 'px'; range.style.width = `calc(100% - ${g0 + 8}px)`; }
    const hi = Math.max(2400, ...M.trend.map(p => p[1])), lo = Math.max(1600, ...M.trend.map(p => -p[1])), top = 18, low = h - 18, zero = top + (low - top) * hi / (hi + lo), Y = g => zero - g / (hi + lo) * (low - top), X = t => gutter + t / end * (w - gutter - 8), now = X(S.t), right = X(end);
    const area = new Path2D(), line = new Path2D(); area.moveTo(X(0), zero); M.trend.forEach(([t, g], i) => { area.lineTo(X(t), Y(g)); line[i ? 'lineTo' : 'moveTo'](X(t), Y(g)); }); const gy = Y(M.trend.at(-1)[1]); area.lineTo(right, gy); line.lineTo(right, gy); area.lineTo(right, zero); area.closePath();
    for (const part of [0, 1]) { x.save(); x.beginPath(); x.rect(part ? now : 0, 0, part ? w - now : now, h); x.clip(); for (const side of [0, 1]) { x.save(); x.beginPath(); x.rect(0, side ? zero : 0, w, side ? h : zero); x.clip(); const g = x.createLinearGradient(0, zero, 0, side ? low : top), c = RGB[side]; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${part ? .16 : .55})`); x.fillStyle = g; x.fill(area); x.strokeStyle = `rgba(${c},${part ? .45 : 1})`; x.lineWidth = 1.8; x.lineJoin = 'round'; if (!part) { x.shadowColor = TEAM[side]; x.shadowBlur = 9; } x.stroke(line); x.restore(); } x.restore(); }
    x.strokeStyle = 'rgba(255,255,255,.24)'; x.lineWidth = 1; x.beginPath(); x.moveTo(gutter, zero); x.lineTo(right, zero); x.stroke();
    for (const e of events) { const px = X(e.t), gone = e.t > S.t, up = e.team === 0; x.globalAlpha = gone ? .42 : 1; x.fillStyle = TEAM[e.team]; if (e.at) { x.beginPath(); x.arc(px, up ? 8 : h - 8, 2, 0, 7); x.fill(); } else if (/tower|Crystal/.test(e.name)) { const y = up ? 8 : h - 8; x.beginPath(); x.moveTo(px, y - 7); x.lineTo(px + 3.4, y + 5); x.lineTo(px - 3.4, y + 5); x.fill(); } } x.globalAlpha = 1;
    x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 8; x.fillRect(now - .9, 2, 1.8, h - 4); x.shadowBlur = 0; x.beginPath(); x.arc(now, Y(leadAt(S.t)), 6, 0, 7); x.fillStyle = '#ffcf70'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#0b1118'; x.stroke();
    x.textBaseline = 'middle'; x.textAlign = 'right'; x.font = '500 11.5px "Inter", system-ui, sans-serif'; CAP.forEach((t, k) => { x.fillStyle = k ? '#ff9468' : '#6db5ff'; x.fillText(t, gutter - (w < 600 ? 6 : 12), zero + (k ? 11 : -10)); });
  }
  let shown = -1, told = -1, before = 0;
  function panel(i) {
    if (i === shown) return; shown = i;
    V.heroes.forEach((h, k) => { const t = !h.hp ? ACT[9] : h.back ? L('recalling', '回城中') : ACT[h.act]; if (works[k].textContent !== t) works[k].textContent = t; rings[k].style.setProperty('--hp', h.hp.toFixed(2)); bots[k].classList.toggle('dead', !h.hp); bots[k].classList.toggle('hot', h.hp > 0 && h.act === 0); });
    const past = events.filter(e => e.t <= S.t + .2), score = [0, 0]; for (const e of past) if (e.at) score[e.team]++; scores.forEach((e, k) => { if (e.textContent !== String(score[k])) { e.textContent = score[k]; if (S.play) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } } });
    clockEl.textContent = clock(S.t); const g = leadAt(S.t); leadEl.textContent = Math.abs(g) < 50 ? L('gold even', '经济持平') : L(`${SIDE[g > 0 ? 0 : 1]} +${money(g)} gold`, `${SIDE[g > 0 ? 0 : 1]}经济 +${money(g)}`); leadEl.className = Math.abs(g) < 50 ? '' : g > 0 ? 't0' : 't1';
    if (past.length !== told) { told = past.length; feed.innerHTML = past.length ? past.slice(-2).map(e => `<p>${tell(e)}</p>`).join('') : `<p>${L('No kills yet', '还没有击杀')}</p>`; }
    let at = -1; moments.forEach((m, k) => { if (S.t >= m[0] - m[1] - .5) at = k; }); chips.forEach((c, k) => c.classList.toggle('now', k === at && S.t < moments[k][0] + 25));
    range.value = Math.floor(S.t); range.setAttribute('aria-valuetext', clock(S.t) + ', ' + leadEl.textContent);
  }
  // Which fight the camera should be at. It leaves early enough to be there three seconds of screen time before the first
  // blow, stays a moment after the last one, and goes straight on when the next fight is less than 25 seconds away.
  function scene() {
    const R = PACE[S.speed][1], t = S.t; let at = -1;
    for (let i = 0; i < fights.length; i++) { const s = fights[i], p = fights[i - 1]; if (t < Math.max(s.t0 - 4.2 * R, p ? Math.min(p.t1 + 1.5 * R, s.t0 - .8 * R) : 0)) break; at = i; }
    const s = fights[at], n = fights[at + 1]; return s && (t < s.t1 + 1.5 * R || n && n.t0 - s.t1 < 25) ? s : null;
  }
  // The camera: the falling crystal, then a picked hero, then the fights, then the whole map.
  function direct(dt) {
    const w = A.solid; if (!w || A.now !== w || !w.base) return; w.camSpeed = 2.6; const near = w.base.dist * .3 * A.zoomed + 14;
    if (S.film && S.t > end - 5) { const [x, y] = M.towers[crystal]; w.camSpeed = 3.4; w.look(x - 1, y + 1, Math.min(60, w.base.dist * .34) * A.zoomed, view.clientHeight * .07); if (w.last && w.last.t < 6 && !A.calm) w.to.yaw += dt * .05; return; }
    if (S.pick >= 0) { const h = V.heroes[S.pick]; w.camSpeed = 5; w.look(h.x, h.y, near); return; }
    const s = S.film && scene(); if (s) { const wide = Math.hypot(s.box[2] - s.box[0], s.box[3] - s.box[1]) / 2 + 9; w.look(mix(s.x, 50, .1), mix(s.y, 50, .1), Math.min(w.base.dist, Math.max(w.base.dist * .36 + 10, wide * 3.9 / Math.min(1.3, (A.w - w.pad.l - w.pad.r) / A.h))) * A.zoomed); return; }
    const b = w.base; Object.assign(w.to, { x: b.x, z: b.z, dist: b.dist * A.zoomed, ox: b.ox, oy: b.oy });
  }
  const tempo = () => { if (S.t > end - 3) return 1; if (!S.film || S.pick >= 0) return STEADY[S.speed]; const [quiet, near] = PACE[S.speed]; return bangs.some(e => S.t > e.t - 2.8 * near && S.t < e.t + 1.2 * near) ? near : quiet; };
  function happen(a, b) { // what goes off between two moments of the match
    const w = A.now; for (const e of kills) if (e.t > a && e.t <= b) { const seen = S.fog < 0 || V.eyes.some(([x, y, r]) => (x - e.at[0]) ** 2 + (y - e.at[1]) ** 2 < r * r); if (seen) { w.burst(e.at[0], e.at[1], 1 - e.team); w.pulse(e.at[0], e.at[1], e.team, 9); } }
    dead.forEach((t, j) => { if (t > a && t <= b) { const [x, y, team, tier] = M.towers[j]; w.burst(x, y, team); w.pulse(x, y, 1 - team, tier ? 20 : 60, tier ? 1.3 : 2.4); if (w.beam) w.beam(x, y, 1 - team); w.shake(tier ? .8 : 1.6); if (!tier) w.finale(x, y, team); } });
  }
  const label = () => { go.innerHTML = S.play ? icon.pause : S.t >= end ? icon.again : icon.play; go.setAttribute('aria-label', S.play ? L('Pause', '暂停') : S.t >= end ? L('Play again', '重播') : L('Play', '播放')); f.querySelector('.hk-live').classList.toggle('over', S.t >= end); };
  let pace = 12, inked = -1; A.draw = dt => {
    direct(dt); if (S.play && dt) { const want = tempo(); pace += (want - pace) * Math.min(1, dt * (want < pace ? 5 : 2.5)); before = S.t; S.t = Math.min(end, S.t + dt * pace); happen(before, S.t); if (S.t >= end) { S.play = false; label(); K.say(f, L(`${SIDE[M.winner]} wins at ${clock(end)}, ${M.score[0]} kills to ${M.score[1]}.`, `${SIDE[M.winner]}在 ${clock(end)} 获胜，击杀 ${M.score[0]} 比 ${M.score[1]}。`)); } }
    const i = readFrame(); A.now.render(V, dt || .001); labels(dt); panel(i); if (!dt || Math.abs(S.t - inked) / end * A.w > .7 || S.t >= end) { inked = S.t; ribbon(); } return S.play || A.now.busy(); };
  const play = on => { S.play = on; if (on && S.t >= end) seek(0); label(); A.wake(); };
  const seek = t => {
    S.t = clamp(t, 0, end); shown = told = -1; pace = tempo(); const w = A.solid;
    if (w) { w.standing.fill(0).forEach((_, j) => { w.standing[j] = dead[j] <= S.t ? 0 : 1; }); w.restore(); if (S.t >= end) w.calmFinale(M.towers[crystal][0], M.towers[crystal][1], M.towers[crystal][2]); }
    label(); A.show(); };
  const pick = i => { S.pick = S.pick === i ? -1 : i; A.zoomed = Math.min(1, A.zoomed); bots.forEach((b, k) => b.setAttribute('aria-pressed', k === S.pick)); if (S.pick >= 0) { const h = M.heroes[S.pick]; K.say(f, L(`Following ${hero(h)}, ${SIDE[h.team]}’s ${K.LANE[h.lane].toLowerCase()} bot. It ends with ${h.k} kills, ${h.d} deaths and ${h.a} assists.`, `正在跟随${SIDE[h.team]}${K.LANE[h.lane]}的${hero(h)}。全场 ${h.k} 次击杀、${h.d} 次阵亡、${h.a} 次助攻。`)); } else K.say(f, ''); A.show(); };
  const set = (k, v) => { if (k === 'fog') S.fog = v === 'all' ? -1 : +v; else { S.speed = v; pace = tempo(); } f.querySelectorAll(`[data-set=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(v))); if (k === 'fog') K.say(f, S.fog < 0 ? '' : L(`Only what ${SIDE[S.fog]}’s heroes, minions and towers can see is lit.`, `只有${SIDE[S.fog]}的英雄、小兵和防御塔看得见的地方是亮的。`)); else if (S.film) K.say(f, L('Fights play slower than the quiet stretches between them.', '打起来的时候会放慢，中间没事的时候放得快一些。')); A.show(); };
  const filming = on => { S.film = on; film.setAttribute('aria-pressed', on); }, free = () => { if (S.pick >= 0) pick(S.pick); };
  go.addEventListener('click', () => { A.enter = null; play(!S.play); }); K.steady(range); range.addEventListener('input', () => { A.enter = null; seek(+range.value >= Math.floor(end) ? end : +range.value); }); film.addEventListener('click', () => { filming(!S.film); if (S.film) free(); A.wake(); });
  f.addEventListener('click', e => { const t = e.target.closest('[data-set] [data-k]'), b = e.target.closest('.hk-bot'), m = e.target.closest('[data-m]'); if (t) set(t.closest('[data-set]').dataset.set, t.dataset.k); if (b) pick(+b.dataset.i); if (m) { const o = moments[m.dataset.m]; A.enter = null; free(); filming(true); seek(K.still.matches ? o[0] : o[0] - o[1]); play(!K.still.matches); K.say(f, clock(o[0]) + L(': ', '：') + o[3]); } });
  const nearest = (x, y, r) => { let best = r, at = -1; for (const o of A.spots || []) { const d = Math.min(Math.hypot(o.x - x, o.y - y), Math.hypot(o.px - x, o.py + 24 - y)); if (d < best) { best = d; at = o.h.i; } } return at; };
  A.tap = (x, y) => { const i = nearest(x, y, 26); if (i >= 0) pick(i); else free(); }; A.hover = (x, y) => { const i = nearest(x, y, 20); if (i !== S.hover) { S.hover = i; $('.hk-gl', f).style.cursor = i < 0 ? '' : 'pointer'; if (!S.play) labels(); } }; A.reset = () => { free(); filming(false); };
  // a link in the text always starts from a clean view, so the sentence and the picture agree
  f.jump = o => { A.enter = null; free(); set('fog', o.fog ?? 'all'); set('speed', o.speed || 'normal'); if (o.pick != null) pick(o.pick); if (o.t != null) { filming(true); seek(o.t); K.say(f, clock(o.t) + L(', ', '，') + leadEl.textContent + L('.', '。')); } play(!K.still.matches); };
  f.draw = () => { ribbon(); }; new ResizeObserver(() => ribbon()).observe(rib); f.state = S; f.arena = A; f.seek = seek;
  A.size(); if (A.solid) A.solid.home(true); seek(270); A.draw(0); label(); A.enter = () => { if (!K.still.matches) play(true); };
}

// ---- 2. where each role goes, and what it does there --------------------------------------------------------------
export async function where(f, D, K) {
  const { L, $, ACT, LANE, LANES, pct, icon } = K, bytes = new Uint8Array(await K.get('traffic.bin', 'bin')), n = 64, S = { role: 1, phase: 4 }, cache = new Map(), P = await K.get('map.bin', 'bin').then(b => plan(b, window.inTurn));
  const inside = i => { const x = (i % n + .5) * 100 / n, y = (Math.floor(i / n) + .5) * 100 / n; return P.wall[Math.floor((y - LO) / CELL) * N + Math.floor((x - LO) / CELL)] > 0; };
  const PH = [L('0–4 min', '0–4 分'), L('4–10', '4–10 分'), L('10–15', '10–15 分'), L('After 15', '15 分后'), L('Whole match', '整场')], WHEN = [L('in the first four minutes', '前 4 分钟'), L('from minute 4 to 10', '第 4 到 10 分钟'), L('from minute 10 to 15', '第 10 到 15 分钟'), L('after minute 15', '15 分钟以后'), L('over the whole match', '整场下来')], ORDER = [2, 1, 0, 3, 4, 5, 6, 7, 8, 9];
  const heat = () => { const k = S.role * 5 + S.phase; if (!cache.has(k)) { const o = new Float32Array(n * n * 2), p = k * 2 * n * n; for (let i = 0; i < n * n; i++) { if (!inside(i)) continue; o[i * 2] = bytes[p + i] / 255; o[i * 2 + 1] = bytes[p + n * n + i] / 255; } cache.set(k, o); } return cache.get(k); };
  const share = () => { const t = D.acts[S.role], w = S.phase < 4 ? t[S.phase] : t[0].map((_, i) => t.reduce((a, p) => a + p[i], 0)), all = w.reduce((a, b) => a + b, 0); return w.map(v => v / all); };
  K.body(f).innerHTML = `<div class="hk-live hk-land"><div class="hk-top">${K.tabs('role', S.role, LANES.map((l, i) => [i, K.badge(l) + `<span>${LANE[l]}</span>`]), L('Role', '位置'), 'roles')}</div><div class="hk-view"><p class="hk-tag"><span class="t0">${L('Blue’s base', '蓝方基地')}</span><span class="t1">${L('Red’s base', '红方基地')}</span></p></div>
    <div class="hk-day"><p class="hk-lines" data-words></p><canvas role="img"></canvas><p class="hk-foot">${L('Each light is one percent of its time.', '每一格亮光是它时间的百分之一。')}</p></div>
    <div class="hk-bar"><button type="button" class="hk-play" data-run></button>${K.tabs('phase', S.phase, [[4, PH[4]], ...PH.slice(0, 4).map((t, i) => [i, t])], L('Part of the match', '时段'), 'phases')}<p class="hk-foot" data-scale></p></div></div>`;
  const pads = w => w < 600 ? { t: 10, r: 14, b: 30, l: 14 } : { t: 26, r: 30, b: 34, l: 30 };
  const A = await stage(K, $('.hk-view', f), D, ['heat'], '', pads), V = { fog: -1, eyes: [], towers: null, heat: null }, day = $('.hk-day canvas', f), words = $('[data-words]', f), run = $('[data-run]', f), names = [...f.querySelectorAll('.hk-tag span')], scale = $('[data-scale]', f);
  if (A.solid) { A.solid.tone = .55; A.solid.camSpeed = 3; }
  // A hundred lights that move from row to row when the role or the period changes. Every row has a hundred places.
  const beads = Array.from({ length: 100 }, (_, i) => ({ x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, wait: (i * 37 % 100) / 100, kind: 7 })), TALL = 11; let flow = 1, last = 0, busy = 0, parts = share(), pitch = 4;
  function place() {
    const w = day.clientWidth, row = day.clientHeight / ORDER.length, exact = ORDER.map(k => parts[k] * 100), whole = exact.map(Math.floor); pitch = (w + 1) / 100;
    let rest = 100 - whole.reduce((a, b) => a + b, 0); exact.map((v, i) => [v - whole[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) whole[i]++; });
    // lights stay in the row they are in when they can, and only the difference travels
    const pool = [], keep = ORDER.map(() => []); for (const b of beads) { const r = ORDER.indexOf(b.kind); if (keep[r].length < whole[r]) keep[r].push(b); else pool.push(b); } ORDER.forEach((k, r) => { while (keep[r].length < whole[r]) keep[r].push(pool.pop()); });
    keep.forEach((list, r) => list.forEach((b, i) => { b.kind = ORDER[r]; b.fx = b.x; b.fy = b.y; b.tx = i * pitch; b.ty = r * row + row * .5 + 9; }));
  }
  function paint() {
    const w = day.clientWidth, h = day.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (day.width !== Math.round(w * r) || day.height !== Math.round(h * r)) { day.width = Math.round(w * r); day.height = Math.round(h * r); } const x = day.getContext('2d'), row = h / ORDER.length, wide = pitch - 1.2; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); x.textBaseline = 'middle';
    const top = Math.max(...parts); ORDER.forEach((k, i) => { const y = i * row + row * .5 - 7, v = parts[k], most = v === top; x.textAlign = 'left'; x.font = `${most ? 600 : 400} 13px "Inter", system-ui, sans-serif`; x.fillStyle = most ? '#fff' : '#b4c3ce'; x.fillText(ACT[k], 0, y); x.textAlign = 'right'; x.font = `600 ${most ? 16 : 13}px "Chakra Petch", "Inter", sans-serif`; x.fillText(v < .005 && v ? '<1%' : pct(v), w, y); x.fillStyle = 'rgba(255,255,255,.085)'; for (let j = 0; j < 100; j++) x.fillRect(j * pitch, y + 16 - TALL / 2, wide, TALL); });
    for (const b of beads) { let k = clamp(flow * 1.6 - b.wait * .6); k = k * k * (3 - 2 * k); b.x = mix(b.fx, b.tx, k); b.y = mix(b.fy, b.ty, k); const doing = b.kind < 7; x.fillStyle = doing ? '#ffcf70' : b.kind === 9 ? '#64788a' : '#9db4c6'; x.shadowColor = 'rgba(255,190,80,.7)'; x.shadowBlur = doing ? 5 : 0; x.fillRect(b.x, b.y - TALL / 2, wide, TALL); } x.shadowBlur = 0;
  }
  const flowing = now => { busy = 0; flow = Math.min(1, flow + Math.min(60, now - last) / 1000); last = now; paint(); if (flow < 1) busy = requestAnimationFrame(flowing); };
  const line = () => { const lane = LANE[LANES[S.role]]; return A.now.flat ? L(`Where ${lane.toLowerCase()} bots are ${WHEN[S.phase]}. The stronger the colour, the longer they are there.`, `${lane}的机器人${WHEN[S.phase]}在哪里。颜色越深，待得越久。`) : L(`Where ${lane.toLowerCase()} bots are ${WHEN[S.phase]}. The taller the column, the longer they are there.`, `${lane}的机器人${WHEN[S.phase]}在哪里。光柱越高，待得越久。`); };
  A.swap = () => { for (const c of f.querySelectorAll('.hk-gl')) c.setAttribute('aria-label', line()); scale.textContent = A.now.flat ? L('The stronger the colour, the longer they are there.', '颜色越深，待得越久。') : L('One scale for all: a column twice as tall means three times as long.', '所有画面用同一把尺：高一倍，时间约为三倍。'); };
  function update(quiet) {
    V.heat = heat(); parts = share(); place(); flow = K.still.matches || quiet ? 1 : 0; paint(); if (flow < 1 && !busy) { last = performance.now(); busy = requestAnimationFrame(flowing); }
    const most = ORDER.map(k => [parts[k], k]).sort((a, b) => b[0] - a[0]), lane = LANE[LANES[S.role]]; words.innerHTML = L(`<b>${lane}</b> ${WHEN[S.phase]}: ${pct(most[0][0])} ${ACT[most[0][1]]}, then ${pct(most[1][0])} ${ACT[most[1][1]]}.`, `<b>${lane}</b>，${WHEN[S.phase]}：${pct(most[0][0])} 的时间在${ACT[most[0][1]]}，其次是${ACT[most[1][1]]}，占 ${pct(most[1][0])}。`); day.setAttribute('aria-label', ORDER.map(k => `${ACT[k]} ${pct(parts[k])}`).join(L(', ', '，')));
    A.swap(); if (!quiet) K.say(f, words.textContent);
    for (const k of ['role', 'phase']) f.querySelectorAll(`[data-set=${k}] button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(S[k]))); A.show();
  }
  // The names of the two bases stand outside the wall, each on a short line to its corner.
  A.draw = dt => {
    A.now.render(V, A.hold ? 0 : dt || .001); const x = A.pen(), [mx, my] = A.now.project(50, 50, 0); x.lineWidth = 1.2;
    [[2, 98], [98, 2]].forEach(([a, b], i) => { const [px, py] = A.now.project(a, b, 1), dx = px - mx, dy = py - my, l = Math.hypot(dx, dy) || 1, half = names[i].offsetWidth / 2 + 6, tx = clamp(px + dx / l * 30, half, A.w - half), ty = clamp(py + (Math.abs(dy) < 60 ? 46 : Math.sign(dy) * 32), 13, A.h - 13); x.strokeStyle = TEAM[i]; x.globalAlpha = .8; x.beginPath(); x.moveTo(px, py); x.lineTo(tx, ty); x.stroke(); names[i].style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) translate(-50%,-50%)`; });
    return !A.hold && A.now.busy(); };
  new ResizeObserver(() => { if (day.clientWidth) f.draw(); }).observe(day);
  const show = on => { run.innerHTML = on ? icon.pause : icon.play; run.setAttribute('aria-label', on ? L('Pause', '暂停') : L('Play the match period by period', '按时段依次播放')); };
  const beat = K.beats(f, () => { if (S.phase >= 3) { S.phase = 4; stop(); } else S.phase++; update(); if (A.solid && !A.calm) A.solid.turnBy(.18); }), stop = () => { beat.stop(); show(false); };
  run.addEventListener('click', () => { if (beat.on()) { stop(); return; } S.phase = 0; update(); show(true); beat.start(K.still.matches ? 3200 : 2600); });
  f.addEventListener('click', e => { const b = e.target.closest('[data-set] [data-k]'); if (!b) return; stop(); S[b.closest('[data-set]').dataset.set] = +b.dataset.k; update(); });
  f.jump = o => { A.enter = null; A.hold = false; stop(); Object.assign(S, o); update(); }; f.draw = () => { place(); beads.forEach(b => { b.fx = b.tx; b.fy = b.ty; }); flow = 1; paint(); }; f.arena = A; f.state = S; show(false);
  A.size(); if (A.solid) { A.solid.home(true); if (!A.calm) { A.solid.cam.yaw -= .9; A.solid.cam.pitch = 1.3; A.solid.cam.dist *= 1.25; } } A.hold = !!A.solid && !A.calm; update(true); A.draw(0);
  A.enter = () => { A.hold = false; A.wake(); };
}
