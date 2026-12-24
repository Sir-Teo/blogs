/* The arena in "Five games on Christmas Day": a basketball floor with one ball for each simulated game.
   Loaded by nba-christmas.js when the first figure comes near. Plain WebGL2, and a flat drawing of the
   same scene from the same camera where WebGL is missing or its context is lost.

   Units are feet. x runs along the floor (a point of margin is a foot), y is up, z comes towards the reader. */

const HALF = 47, SIDE = 25, APRON = [106, 62]; // the floor, and the floor with its painted border
const RIM = 41.75, BALL = .5;                  // basket's distance from midcourt; a ball's radius
const DEEP = 5;                                // balls from front to back in a column (fewer on a phone, so it stands taller)
const FEW = 8;                                 // a column of this many or fewer lies loose on the floor
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, k) => a + (b - a) * k;
// The same "random" number for the same ball every time, so nothing jitters between frames.
const noise = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ shaders
const CAMERA = `
uniform vec3 uEye, uRight, uUp, uFwd; uniform vec3 uLens; // focal length, width / height, vertical shift
vec3 see(vec3 p) { vec3 v = p - uEye; return vec3(dot(v, uRight), dot(v, uUp), dot(v, uFwd)); }
vec4 lens(vec3 v) { return vec4(v.x * uLens.x / uLens.y, v.y * uLens.x + uLens.z * v.z, 1.002 * v.z - 2.0, v.z); }`;

const BALLS = [`#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 aFrom; layout(location=2) in vec4 aTo;
layout(location=3) in vec4 aInkFrom; layout(location=4) in vec4 aInkTo; // colour, and 1 where the ball is lit
uniform float uTime, uDrop, uArc, uMirror, uRadius, uPixels, uDim; uniform int uPick; uniform vec4 uPickAt;
out vec2 vAt; out vec3 vInk; out float vHigh, vSeed, vLit, vGold; flat out int vPicked;
${CAMERA}
void main() {
  float seed = aTo.w, k = clamp((uTime - aFrom.w * .55) / .45, 0., 1.), r = uRadius; vec3 p;
  if (uDrop > .5) {
    float f = min(k / .82, 1.), b = max(0., (k - .82) / .18);
    p = aTo.xyz + vec3(0., 46. * (1. - f * f) + 3.2 * b * (1. - b), 0.);
  } else {
    float e = k * k * (3. - 2. * k); p = mix(aFrom.xyz, aTo.xyz, e);
    p.y += sin(3.14159 * k) * (3. + 11. * seed) * min(1., distance(aFrom.xyz, aTo.xyz) / 14.) * uArc;
  }
  vPicked = gl_InstanceID == uPick ? 1 : 0;
  if (vPicked == 1) { p = mix(p, uPickAt.xyz, smoothstep(0., 1., uPickAt.w)); r = uRadius * mix(1., uPixels, uPickAt.w); }
  vec4 ink = mix(aInkFrom, aInkTo, clamp(uTime * 1.6, 0., 1.));
  vInk = ink.rgb; vLit = mix(1., ink.a, uDim); vGold = ink.a * uDim; vHigh = p.y; vSeed = seed; vAt = aCorner;
  if (uMirror > .5) p.y = -p.y - .02;
  vec3 v = see(p);
  gl_Position = lens(v + vec3(aCorner * r * 1.06, 0.));
}`, `#version 300 es
precision highp float;
in vec2 vAt; in vec3 vInk; in float vHigh, vSeed, vLit, vGold; flat in int vPicked;
uniform float uMirror; uniform vec3 uKey; uniform float uSeams;
out vec4 color;
void main() {
  float d = length(vAt) * 1.06, soft = fwidth(d); float a = 1. - smoothstep(1. - soft, 1., d); if (a < .02) discard;
  vec3 n = vec3(vAt * 1.06, sqrt(max(0., 1. - d * d)));
  float key = max(0., dot(n, uKey)), top = .5 + .5 * n.y, shine = pow(max(0., dot(reflect(vec3(0., 0., -1.), n), uKey)), 22.);
  float rim = pow(1. - n.z, 2.5);
  // Balls near the floor sit a little in the pile's own shade, those on top catch the lights.
  float air = mix(.8, 1.06, smoothstep(0., 24., vHigh));
  vec3 c = vInk * (.3 + .24 * top + .72 * key) * air;
  if (uSeams > .01 || vPicked == 1) { // the black lines of a basketball, only where they are big enough to read
    float t = vSeed * 6.28; vec3 q = vec3(n.x * cos(t) - n.y * sin(t), n.x * sin(t) + n.y * cos(t), n.z);
    float line = min(min(abs(q.x), abs(q.y)), abs(length(q.xy - vec2(1.25 * sign(q.x), 0.)) - .85));
    c *= 1. - (vPicked == 1 ? .75 : uSeams) * (1. - smoothstep(.03, .03 + soft * 1.6, line));
  }
  c += shine * .5 * vec3(1., .96, .88) + rim * vInk * .3 * air;
  // Games that are not asked for keep a quarter of their colour; the lit ones glow, with a gold edge.
  c = mix(c * .24, c, vLit); c = mix(c, c * .82 + vInk * .1 + vec3(1., .66, .2) * smoothstep(.4, .95, d) * .8, vGold);
  if (vPicked == 1) c = c * 1.15 + vec3(.1);
  if (uMirror > .5) c *= .75 * exp(-vHigh * .075);
  color = vec4(c, a);
}`];

const FLOOR = [`#version 300 es
precision highp float; layout(location=0) in vec2 aCorner; out vec2 vAt; ${CAMERA}
void main() { vAt = vec2(aCorner.x * 74., mix(-44., 96., aCorner.y * .5 + .5)); gl_Position = lens(see(vec3(vAt.x, 0., vAt.y))); }`, `#version 300 es
precision highp float; in vec2 vAt; out vec4 color;
uniform sampler2D uWood, uShedA, uShedB; uniform vec3 uEye, uLeft, uRightInk; uniform vec4 uGlow; // share of light: left, right, centre; and time
void main() {
  vec2 half_ = vec2(${APRON[0] / 2}., ${APRON[1] / 2}.), uv = vAt / half_ * .5 + .5;
  float edge = max(abs(vAt.x) - half_.x, abs(vAt.y) - half_.y), inside = 1. - smoothstep(-.12, .12, edge);
  vec3 wood = texture(uWood, uv).rgb;
  float l = exp(-dot((vAt - vec2(-25., 3.)) / vec2(24., 24.), (vAt - vec2(-25., 3.)) / vec2(24., 24.)));
  float r = exp(-dot((vAt - vec2(25., 3.)) / vec2(24., 24.), (vAt - vec2(25., 3.)) / vec2(24., 24.)));
  float m = exp(-dot(vAt / vec2(44., 26.), vAt / vec2(44., 26.)));
  vec4 shed = mix(texture(uShedA, uv), texture(uShedB, uv), uGlow.w);
  vec3 light = vec3(.17, .18, .21) + vec3(1., .93, .82) * m * .62
    + (uLeft * .75 + .25) * l * uGlow.x + (uRightInk * .75 + .25) * r * uGlow.y;
  vec3 c = wood * light * (1. - .62 * shed.a) + shed.rgb * wood * 1.5;
  c = mix(vec3(.022, .026, .035) + (uLeft * l + uRightInk * r) * .03, c, inside);
  vec3 toEye = normalize(uEye - vec3(vAt.x, 0., vAt.y)); float grazing = pow(1. - toEye.y, 3.);
  // A polished floor: what lies under it (the balls drawn upside down) shows through at low angles.
  float gloss = inside * mix(.12, .5, grazing);
  float far = smoothstep(74., 50., abs(vAt.x)) * smoothstep(-44., -33., vAt.y);
  color = vec4(c, (1. - gloss) * far);
}`];

// Glowing lines: baskets, beams of light, the two markers. Each end has its own colour and strength.
const LINES = [`#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; // w: width in feet
layout(location=3) in vec4 aInkA; layout(location=4) in vec4 aInkB;
uniform vec2 uSize; uniform float uThin; out vec2 vAt; out vec4 vInk; ${CAMERA}
void main() {
  vec4 a = lens(see(aA.xyz)), b = lens(see(aB.xyz)); float k = aCorner.y * .5 + .5; vec4 p = mix(a, b, k);
  vec2 way = normalize((b.xy / b.w - a.xy / a.w) * uSize + vec2(1e-5)), across = vec2(-way.y, way.x);
  float feet = mix(aA.w, aB.w, k), px = max(uThin, feet * uLens.x * uSize.y * .5 / p.w);
  p.xy += across * aCorner.x * px / uSize * 2. * p.w; gl_Position = p; vAt = aCorner; vInk = mix(aInkA, aInkB, k);
}`, `#version 300 es
precision highp float; in vec2 vAt; in vec4 vInk; uniform float uSoft, uFade; out vec4 color;
void main() { float f = 1. - abs(vAt.x); color = vec4(vInk.rgb * vInk.a * uFade * mix(smoothstep(0., .5, f), f * f, uSoft), 0.); }`];

// The crowd: points of light in the stands behind the floor.
const CROWD = [`#version 300 es
precision highp float; layout(location=0) in vec4 aAt; layout(location=1) in vec4 aInk; uniform float uDot; out vec4 vInk; ${CAMERA}
void main() { vec3 v = see(aAt.xyz); gl_Position = lens(v); gl_PointSize = clamp(aAt.w * uDot / v.z, 1., 14.);
  vInk = aInk; vInk.a *= mix(1., .2, smoothstep(.42, .6, gl_Position.y / gl_Position.w)); } // the numbers stand in front of the top rows`, `#version 300 es
precision highp float; in vec4 vInk; out vec4 color;
void main() { float d = length(gl_PointCoord - .5) * 2.; color = vec4(vInk.rgb * vInk.a * smoothstep(1., .1, d), 0.); }`];

// ------------------------------------------------------------------ the floor, painted once per game
function paintFloor(canvas, wide, look) {
  const k = wide / APRON[0], c = canvas.getContext('2d'); canvas.width = wide; canvas.height = Math.round(APRON[1] * k);
  const X = x => (x + APRON[0] / 2) * k, Z = z => (z + APRON[1] / 2) * k;
  c.fillStyle = '#17191f'; c.fillRect(0, 0, canvas.width, canvas.height);
  // The border carries each team's colour on its own half.
  for (const [x, ink] of [[0, look.away], [canvas.width / 2, look.home]]) { c.globalAlpha = .34; c.fillStyle = ink; c.fillRect(x, 0, canvas.width / 2, canvas.height); }
  c.globalAlpha = 1; c.fillStyle = '#b98550'; c.fillRect(X(-HALF), Z(-SIDE), 94 * k, 50 * k);
  let seed = 1; const board = 50 / 84;
  for (let z = -SIDE, row = 0; z < SIDE - .01; z += board, row++) for (let x = -HALF - noise(row) * 7; x < HALF;) {
    const long = 5 + noise(++seed) * 6, a = Math.max(-HALF, x), b = Math.min(HALF, x + long), tone = noise(seed * 3);
    c.fillStyle = tone > .5 ? `rgba(255,214,150,${(tone - .5) * .42})` : `rgba(70,34,8,${(.5 - tone) * .48})`;
    c.fillRect(X(a), Z(z), (b - a) * k, board * k + .5); c.fillStyle = 'rgba(50,24,6,.35)'; c.fillRect(X(b), Z(z), 1, board * k); x += long;
  }
  // Team names, stretched away from the reader so that they look right from a low seat.
  // They keep to the near side, which leaves bare wood under the numbers. A phone sees only the middle of the floor.
  c.textAlign = 'center'; c.textBaseline = 'middle'; const [mid, room] = look.tight ? [12.5, 19.5] : [23, 38];
  for (const [x, name, ink] of [[-mid, look.awayName, look.away], [mid, look.homeName, look.home]]) {
    c.save(); c.translate(X(x), Z(look.tight ? 19.4 : 18.6)); const size = 5.4 * k; c.font = `500 ${size}px "Chakra Petch", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Inter, sans-serif`;
    const text = name.toUpperCase(), fit = Math.min(1.25, room * k / c.measureText(text).width); c.scale(fit, 1.6);
    c.fillStyle = 'rgba(28,14,6,.55)'; c.fillText(text, 0, size * .05); c.globalAlpha = .92; c.fillStyle = ink; c.fillText(text, 0, 0); c.restore();
  }
  const line = (...p) => { c.beginPath(); p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); c.stroke(); };
  const arc = (x, z, r, a, b) => { c.beginPath(); c.arc(X(x), Z(z), r * k, a, b); c.stroke(); };
  for (const [s, ink] of [[-1, look.away], [1, look.home]]) {
    c.globalAlpha = .62; c.fillStyle = ink; c.fillRect(X(s > 0 ? 28 : -HALF), Z(-8), 19 * k, 16 * k); c.globalAlpha = .28; c.fillStyle = '#0b0c10'; c.fillRect(X(s > 0 ? 28 : -HALF), Z(-8), 19 * k, 16 * k); c.globalAlpha = 1;
  }
  c.strokeStyle = '#fbf3e2'; c.lineWidth = Math.max(1.5, .24 * k); c.lineJoin = 'round';
  c.strokeRect(X(-HALF), Z(-SIDE), 94 * k, 50 * k); line([0, -SIDE], [0, SIDE]); arc(0, 0, 6, 0, 7); arc(0, 0, 2, 0, 7);
  for (const s of [-1, 1]) {
    const open = Math.asin(22 / 23.75), end = 23.75 * Math.cos(open);
    line([s * HALF, -8], [s * 28, -8], [s * 28, 8], [s * HALF, 8]); arc(s * 28, 0, 6, 0, 7);
    line([s * HALF, -22], [s * (RIM - end), -22]); line([s * HALF, 22], [s * (RIM - end), 22]);
    const mid = s > 0 ? Math.PI : 0; arc(s * RIM, 0, 23.75, mid - open, mid + open); arc(s * RIM, 0, 4, mid - Math.PI / 2, mid + Math.PI / 2);
  }
  return canvas;
}

// Baskets as lines: [x, y, z, x, y, z, strength, width].
function baskets() {
  const out = [], add = (a, b, v = .8, w = .16) => out.push([...a, ...b, v, w]);
  for (const s of [-1, 1]) {
    const x = s * 43, at = (z, y) => [x, y, z];
    [[-3, 9.5], [3, 9.5], [3, 13], [-3, 13]].forEach(([z, y], i, all) => { const n = all[(i + 1) % 4]; add(at(z, y), at(n[0], n[1]), .95, .2); });
    [[-1, 10.1], [1, 10.1], [1, 11.6], [-1, 11.6]].forEach(([z, y], i, all) => { const n = all[(i + 1) % 4]; add(at(z, y), at(n[0], n[1]), .6, .12); });
    add([x, 10.6, 0], [s * 49.5, 9, 0], .3, .5); add([s * 49.5, 0, 0], [s * 49.5, 9, 0], .3, .8);
    const rim = i => [s * RIM + Math.cos(i / 14 * 6.283) * .75, 10, Math.sin(i / 14 * 6.283) * .75], net = i => [s * RIM + Math.cos(i / 14 * 6.283) * .45, 8.5, Math.sin(i / 14 * 6.283) * .45];
    for (let i = 0; i < 14; i++) { add(rim(i), rim(i + 1), 2, .16); add(rim(i), net(i + 1), .35, .05); add(rim(i + 1), net(i), .35, .05); }
  }
  return out;
}

// Where the camera stands for each view: half the width it must take in (desk, narrow desk, phone) and how far it looks down.
const POSE = { margin: { pitch: .2, y: 9, half: 50, wide: 40, tight: 36.5, low: 14 }, star: { pitch: .2, y: 9, half: 50, wide: 42, tight: 36, low: 14 }, total: { pitch: .74, y: 2, half: 54, wide: 46, tight: 39, low: 16 } };

export class Arena {
  constructor(canvas, { still, onPlace, onLost, onShape }) {
    Object.assign(this, { canvas, still, onPlace, onLost, onShape, tight: false, header: 110, arc: 1, guides: [], n: 0, time: 1, drop: 0, yaw: 0, spin: 0, zoom: 1, dim: 0, dimTo: 0, pick: -1, lift: 0, liftTo: 0, slow: 1, frames: [], visible: false, marks: [], pose: null, look: null });
    this.frame = this.frame.bind(this);
    this.calm = still;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = this.lineSet = this.ballSet = this.wood = null; this.flat(); });
    canvas.addEventListener('webglcontextrestored', () => { // back from the flat drawing to the real one
      if (this.canvas !== canvas) this.canvas.replaceWith(canvas);
      Object.assign(this, { canvas, pen: null, linked: false, still: this.calm }); this.open(); if (this.onLost) this.onLost(canvas);
    });
    this.open();
  }

  // ---------------------------------------------------------------- WebGL set-up
  open() {
    const gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default' });
    if (!gl) { this.flat(); return; }
    this.gl = gl; const parallel = gl.getExtension('KHR_parallel_shader_compile'); this.programs = {};
    for (const [name, [v, f]] of Object.entries({ balls: BALLS, floor: FLOOR, lines: LINES, crowd: CROWD })) {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); this.programs[name] = { p, at: {} };
    }
    // Asking whether a program linked would stop the page until it has, so wait until the browser says so.
    const ready = () => {
      if (this.gl !== gl || gl.isContextLost()) return;
      if (parallel && Object.values(this.programs).some(o => !gl.getProgramParameter(o.p, parallel.COMPLETION_STATUS_KHR))) { setTimeout(ready, 30); return; }
      for (const o of Object.values(this.programs)) {
        if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { this.gl = null; this.flat(); return; }
        for (let i = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const u = gl.getActiveUniform(o.p, i); o.at[u.name] = gl.getUniformLocation(o.p, u.name); }
      }
      window.inTurn(() => { if (this.gl !== gl) return; this.build(); this.linked = true; if (this.waiting) { this.waiting(); this.waiting = null; } this.wake(); });
    };
    setTimeout(ready, 0);
  }
  build() {
    const gl = this.gl, corner = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const set = many => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const buffers = many.map((_, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i + 1, 1); return b; });
      return { vao, buffers };
    };
    this.ballSet = set([1, 1, 1, 1]); this.lineSet = set([1, 1, 1, 1]);
    // The stands: rows that rise away from the floor on three sides, dimmer the higher they are.
    const at = [], ink = []; let seed = 5; const r = () => noise(++seed);
    for (let i = 0; i < 2600; i++) {
      const row = Math.floor(r() * 17), back = r() < .72, y = 3 + row * 1.75 + (row > 8 ? 5 : 0), away = 38 + row * 2.6;
      const p = back ? [(r() - .5) * 190, y, -away] : [(r() < .5 ? -1 : 1) * (62 + row * 2.6), y, (r() - .75) * 70];
      at.push(p[0], p[1] + r() * .7, p[2], .5 + r() * .9); const warm = r(), v = (.1 + .34 * r() ** 3) * (1 - row / 26); ink.push(...(warm > .55 ? [1, .8, .55] : warm > .2 ? [.55, .68, 1] : [1, 1, 1]), v);
      if (r() > .988) { at[at.length - 1] = 2.6; ink[ink.length - 1] = .8; } // a phone held up
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [at, ink].forEach((v, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); });
    this.crowd = { vao, n: at.length / 4 }; gl.bindVertexArray(null);
    const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; };
    this.wood = texture(); this.shed = [texture(), texture()];
    if (this.look) this.uploadFloor(); if (this.n) this.upload(); this.uploadLines();
  }
  uploadFloor() {
    const gl = this.gl; if (!gl || !this.wood) return;
    const wide = innerWidth < 700 ? 1024 : 2048; this.paper = paintFloor(this.paper || document.createElement('canvas'), wide, this.look);
    gl.bindTexture(gl.TEXTURE_2D, this.wood); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.paper); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  upload() {
    const gl = this.gl; if (!gl || !this.ballSet) return;
    [this.from, this.to, this.inkFrom, this.inkTo].forEach((v, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.ballSet.buffers[i]); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); });
    // Colour the balls throw on the floor, and the shade under them, as a small blurred picture: before and after the move.
    const paint = (i, v) => { gl.bindTexture(gl.TEXTURE_2D, this.shed[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 53, 31, 0, gl.RGBA, gl.UNSIGNED_BYTE, v); }, to = this.to;
    if (this.cast) { paint(0, this.cast); paint(1, this.cast); }
    window.inTurn(() => { if (this.gl !== gl || !this.shed || this.to !== to) return; const v = this.shade(to, this.inkTo); paint(1, v); if (!this.cast) paint(0, v); this.cast = v; this.wake(); });
  }
  shade(at, ink) {
    const W = 53, H = 31; let a = new Float32Array(W * H * 4);
    for (let i = 0; i < this.n; i++) {
      const x = Math.round((at[i * 4] + 53) / 2), z = Math.round((at[i * 4 + 2] + 31) / 2); if (x < 0 || z < 0 || x >= W || z >= H) continue;
      const o = (z * W + x) * 4, near = Math.exp(-at[i * 4 + 1] * .12) * (ink[i * 4 + 3] || .2); for (let c = 0; c < 3; c++) a[o + c] += ink[i * 4 + c] * near * 9; a[o + 3] += at[i * 4 + 1] < 1.5 ? 34 : 0;
    }
    for (let pass = 0; pass < 2; pass++) { const b = new Float32Array(a.length); for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = x + i, w = z + j; if (q >= 0 && w >= 0 && q < W && w < H) { s += a[(w * W + q) * 4 + c]; n++; } } b[(z * W + x) * 4 + c] = s / n; } a = b; }
    return Uint8Array.from(a, v => Math.min(255, v));
  }
  uploadLines() {
    const gl = this.gl; if (!gl || !this.lineSet || !this.look) return;
    const A = [], B = [], IA = [], IB = []; const add = (a, b, wa, wb, ia, ib) => { A.push(...a, wa); B.push(...b, wb); IA.push(...ia); IB.push(...ib); };
    const left = rgb(this.look.away), right = rgb(this.look.home), p = this.look.p;
    // Beams from the roof, each side as strong as that team's chance.
    for (const [s, ink, v] of [[-1, left, 1 - p], [1, right, p]]) for (const [x, to, w] of [[30, 25, 15], [54, 34, 12], [14, 12, 10]]) add([s * x, 62, -14], [s * to, 0, 0], 2.5, w, [...ink, .05 + v * .2], [...ink, 0]);
    // The ribbon board round the stands.
    add([-82, 21, -61], [0, 21, -61], .9, .9, [...left, .1], [...left, .5 * (1 - p) + .1]); add([0, 21, -61], [82, 21, -61], .9, .9, [...right, .5 * p + .1], [...right, .1]);
    this.softLines = A.length / 4;
    for (const [ax, ay, az, bx, by, bz, v, w] of baskets()) { const ink = v > 1.5 ? [1, .42, .16, .95] : [.86, .92, 1, v * .75]; add([ax, ay, az], [bx, by, bz], w, w, ink, ink); }
    for (const [x1, z1, x2, z2, v] of this.guides) add([x1, .04, z1], [x2, .04, z2], .14, .14, [1, .95, .84, v], [1, .95, .84, v]);
    this.basketLines = A.length / 4 - this.softLines;
    for (const m of this.marks) { const ink = rgb(m.ink); add([m.x, 0, 3.4], [m.x, m.high, 3.4], 1.9, 1.9, [...ink, .16], [...ink, .2]); add([m.x, .06, -SIDE], [m.x, .06, SIDE], 1.2, 1.2, [...ink, .1], [...ink, .42]); }
    this.glowLines = A.length / 4 - this.softLines - this.basketLines;
    for (const m of this.marks) { const ink = rgb(m.ink); const cuts = m.dash ? 9 : 1; for (let i = 0; i < cuts; i++) { const y = m.high * i / cuts; add([m.x, y, 3.4], [m.x, m.dash ? y + m.high / cuts * .55 : m.high, 3.4], m.dash ? .17 : .15, m.dash ? .17 : .15, [...ink, .95], [...ink, .95]); } }
    this.coreLines = A.length / 4 - this.softLines - this.basketLines - this.glowLines;
    [A, B, IA, IB].forEach((v, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.lineSet.buffers[i]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); });
  }

  // ---------------------------------------------------------------- what to show
  setLook(look) { this.look = { ...look, tight: this.tight }; this.uploadFloor(); this.uploadLines(); this.wake(); }
  setMarks(marks, guides) { this.marks = marks; this.guides = guides; this.uploadLines(); this.wake(); }
  // The two markers and their words wait until the balls are nearly down.
  get shown() { return this.arc < 1 ? 1 : clamp((this.time - .78) / .12, 0, 1); }
  // Where every ball goes. Columns fill layer by layer, five balls deep, so height counts games.
  // With a mask, the lit games go to the bottom of their columns and make a small pile of their own.
  static layout(view, games, deep, mask) {
    const n = games.margin.length, at = new Float32Array(n * 4), tops = new Float32Array(n), rank = new Float32Array(n), order = Array.from({ length: n }, (_, i) => i), piles = new Map(), side = i => view === 'star' ? Math.sign(games.margin[i]) : 0;
    order.sort((a, b) => (mask ? mask[b] - mask[a] : 0) || side(a) - side(b) || noise(a) - noise(b));
    const put = (i, key, x, z, wide, deep_) => { const c = piles.get(key) || piles.set(key, Object.assign([], { x, z, wide, deep: deep_ })).get(key); c.push(i); };
    for (const i of order) {
      const m = clamp(games.margin[i], -46, 46);
      if (view === 'margin') put(i, m, m, 0, 1, deep);
      else if (view === 'total') { const z = clamp(Math.round((games.middle - games.total[i]) * .3), -24, 24); put(i, m * 100 + z, m, z, 1, 1); }
      else if (games.star[i] < 0) put(i, 'out', -42.5, 0, 6, 10);
      else put(i, games.star[i], games.starX(games.star[i]), 0, 1, deep);
    }
    for (const c of piles.values()) {
      const loose = view !== 'total' && c.wide === 1 && c.length <= FEW, slots = loose && c.slice().sort((a, b) => noise(a + 40) - noise(b + 40)), per = c.wide * c.deep;
      c.forEach((i, k) => {
        rank[i] = loose ? 0 : Math.floor(k / per); const s = k % per;
        // A handful of balls would make a leaning stick, so they lie scattered instead.
        if (loose) at.set([c.x + (noise(i + 80) - .5) * .5, BALL, c.z + ((slots.indexOf(i) * 5 + 2) % 9 - 4) * 1.15 + (Math.abs(Math.round(c.x)) % 2 ? .4 : -.4), noise(i)], i * 4);
        else at.set([c.x + (s % c.wide - (c.wide - 1) / 2), BALL + rank[i] * .93, c.z - (Math.floor(s / c.wide) - (c.deep - 1) / 2), noise(i)], i * 4);
      });
    }
    let most = 1; for (const c of piles.values()) { const top = Math.max(...c.map(i => at[i * 4 + 1])); c.forEach(i => { tops[i] = top; }); most = Math.max(most, top); }
    return { at, tops, rank, most };
  }
  // How many balls deep a column is: as few as still leave the tallest one below the numbers.
  deepest(view, games) {
    if (!this.tight || view === 'total' || !this.box) return DEEP; const c = new Map(), scale = this.box.w / 2 / POSE[view].tight, room = (this.box.h * .83 - this.header - 34) / scale; let most = 1;
    games.margin.forEach((m, i) => { const k = view === 'star' ? games.star[i] : clamp(m, -46, 46); if (k < 0 && view === 'star') return; const v = (c.get(k) || 0) + 1; c.set(k, v); most = Math.max(most, v); });
    for (let d = 2; d < DEEP; d++) if (most / d * .93 <= room) return d; return DEEP;
  }
  show(view, games, { drop = false } = {}) {
    const n = games.margin.length, deep = this.deepest(view, games), next = Arena.layout(view, games, deep), left = rgb(this.look.away), right = rgb(this.look.home), inkTo = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const tone = .9 + noise(i + 9000) * .2, ink = games.margin[i] > 0 ? right : left; inkTo.set([ink[0] * tone, ink[1] * tone, ink[2] * tone, 1], i * 4); }
    if (this.n !== n) drop = true; this.games = games; this.deep = deep; this.lit = null; this.dimTo = 0; if (drop) this.dim = 0;
    this.send(next, inkTo, { drop, view }); this.pose = POSE[view]; this.yaw = this.spin = 0; this.zoom = 1; this.start();
  }
  // Every ball leaves for its new place from wherever it is now.
  send(next, inkTo, { drop = false, view = this.view, arc = 1, flags = false } = {}) {
    const n = inkTo.length / 4, from = new Float32Array(n * 4), inkFrom = new Float32Array(n * 4);
    if (drop) { from.set(next.at); inkFrom.set(inkTo); this.cast = null; } else { const p = [0, 0, 0]; for (let i = 0; i < n; i++) { this.where(i, p); from.set(p, i * 4); } inkFrom.set(this.inkTo); }
    if (flags) for (let i = 3; i < inkTo.length; i += 4) inkFrom[i] = inkTo[i];
    for (let i = 0; i < n; i++) from[i * 4 + 3] = drop ? next.rank[i] / Math.max(6, next.most) * .72 + noise(i + 500) * .26 : noise(i + 500) * .8;
    Object.assign(this, { n, view, from, to: next.at, inkFrom, inkTo, tops: next.tops, time: this.still ? 1 : 0, drop: drop ? 1 : 0, arc });
    // Lighting some games changes neither the view nor the height of the pile.
    if (arc === 1) { this.most = next.most; this.wasPose = this.pose && !this.still ? { ...this.now } : null; } else this.wasPose = null;
    this.pick = -1; this.lift = this.liftTo = 0; this.upload();
  }
  // Light some games and let the rest go dark. None: light all.
  light(mask) {
    if (!mask && !this.lit) return; const ink = this.inkTo.slice(); for (let i = 0; i < this.n; i++) ink[i * 4 + 3] = !mask || mask[i] ? 1 : 0; const before = this.lit; this.lit = mask;
    this.send(Arena.layout(this.view, this.games, this.deep, mask), ink, { arc: .12, flags: !before }); // the first time, dimming alone does the change
    this.dimTo = mask ? 1 : 0; if (this.still) this.dim = this.dimTo; this.start();
  }
  choose(i) {
    if (i === this.pick) return; if (i < 0) { this.liftTo = 0; if (this.still) { this.lift = 0; this.pick = -1; } } else { this.pick = i; this.lift = this.still ? 1 : 0; this.liftTo = 1; }
    this.start();
  }
  start() { this.last = 0; this.moving = true; this.wake(); }

  // ---------------------------------------------------------------- moving
  where(i, out) { // the same path the shader takes
    const o = i * 4, k = clamp((this.time - this.from[o + 3] * .55) / .45, 0, 1), seed = this.to[o + 3];
    if (this.drop) { const f = Math.min(k / .82, 1), b = Math.max(0, (k - .82) / .18); out[0] = this.to[o]; out[1] = this.to[o + 1] + 46 * (1 - f * f) + 3.2 * b * (1 - b); out[2] = this.to[o + 2]; return out; }
    const e = k * k * (3 - 2 * k), far = Math.hypot(this.from[o] - this.to[o], this.from[o + 1] - this.to[o + 1], this.from[o + 2] - this.to[o + 2]);
    for (let c = 0; c < 3; c++) out[c] = mix(this.from[o + c], this.to[o + c], e); out[1] += Math.sin(Math.PI * k) * (3 + 11 * seed) * Math.min(1, far / 14) * this.arc; return out;
  }
  // The near edge of the floor sits on the bottom of the frame, and the tallest thing stays clear of the numbers at the top:
  // where it would not, the camera steps back.
  aim() {
    const box = this.box || { w: 900, h: 500 }, ratio = box.w / box.h, p = this.pose, focal = 1 / Math.tan(.26), across = this.tight ? p.tight : mix(p.wide, p.half, clamp((ratio - 1.25) / .65, 0, 1)), pitch = p.pitch + (this.tight && p.pitch > .4 ? .26 : this.tight ? .11 : 0), cos = Math.cos(pitch), sin = Math.sin(pitch), lift = this.view === 'total' ? 9 : Math.max(this.most + 1, ...this.marks.map(m => m.high)), back = this.view === 'total' ? -26 : 3.4;
    const Y = (y, z) => (y - p.y) * cos - z * sin, Z = (y, z, far) => far - (y - p.y) * sin - z * cos; let away = Math.max(across * focal / ratio, p.low * focal * 1.25), shift = 0;
    for (let i = 0; i < 24; i++) { const edge = 29; shift = -1 - Y(0, edge) * focal / Z(0, edge, away); const top = (.5 - (Y(lift, back) * focal / Z(lift, back, away) + shift) * .5) * box.h; if (top >= this.header) break; away *= 1.04; }
    const goal = { pitch, y: p.y, far: away, shift };
    const k = this.wasPose ? Math.min(1, this.time * 1.5) : 1, e = k * k * (3 - 2 * k), now = {}; for (const key in goal) now[key] = this.wasPose ? mix(this.wasPose[key], goal[key], e) : goal[key];
    this.now = now; const far = now.far / this.zoom, cp = Math.cos(now.pitch), sp = Math.sin(now.pitch), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    this.cam = { focal, ratio, shift: now.shift, eye: [far * sy * cp, now.y + far * sp, far * cy * cp], right: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp], fwd: [-sy * cp, -sp, -cy * cp], far };
  }
  place(x, y, z) { // from feet to pixels of the figure
    const c = this.cam, a = x - c.eye[0], b = y - c.eye[1], d = z - c.eye[2], X = a * c.right[0] + b * c.right[1] + d * c.right[2], Y = a * c.up[0] + b * c.up[1] + d * c.up[2], Z = a * c.fwd[0] + b * c.fwd[1] + d * c.fwd[2];
    return [(X * c.focal / c.ratio / Z * .5 + .5) * this.box.w, (.5 - (Y * c.focal / Z + c.shift) * .5) * this.box.h, Z, c.focal * this.box.h * .5 / Z];
  }
  nearest(px, py, reach) { // the ball under a finger: the front one if several are, else the closest within reach
    let best = -1, score = 1e9; if (!this.cam || !this.n) return best;
    for (let i = 0; i < this.n; i++) { const o = i * 4, q = this.place(this.to[o], this.to[o + 1], this.to[o + 2]), d = Math.hypot(q[0] - px, q[1] - py), r = q[3] * BALL; if (d > reach + r) continue; const s = (d < r ? 0 : 200 + d * 10) + q[2] * .5; if (s < score) { score = s; best = i; } }
    return best;
  }
  pickAt() {
    const o = this.pick * 4, total = this.view === 'total', y = this.tops[this.pick] + (total ? 6 : 4), at = [this.to[o], y, total ? this.to[o + 2] : 5], px = this.place(...at)[3];
    return { at, scale: Math.max(2.2, 11 / (px * BALL)) };
  }
  turn(by) { this.yaw = clamp(this.yaw + by, -.75, .75); this.wake(); }
  fling(v) { if (!this.still) { this.spin = v; this.start(); } }
  closer(k) { this.zoom = clamp(this.zoom * k, 1, 3); this.wake(); }
  resize() { const r = this.canvas.getBoundingClientRect(); if (!r.width) return; this.box = { w: r.width, h: r.height }; const tight = r.width / r.height < 1.25;
    if (tight !== this.tight) { this.tight = tight; if (this.look) { this.look = { ...this.look, tight }; window.inTurn(() => this.uploadFloor()); } if (this.n && this.onShape) this.onShape(); } this.wake(); }
  setVisible(v) { this.visible = v; this.last = 0; if (v) this.wake(); }
  wake() { if (!this.visible || this.queued) return; this.queued = true; requestAnimationFrame(this.frame); }
  settle() { this.time = 1; this.lift = this.liftTo; this.dim = this.dimTo; this.wake(); }
  frame(t) {
    this.queued = false; if (!this.visible || !this.n || !this.box || !this.pose) return;
    if (!this.gl && !this.pen) return; if (this.gl && !this.linked) return;
    const dt = this.last ? Math.min(60, t - this.last) : 16; let busy = false;
    if (this.last && this.moving) { this.frames.push(t - this.last); if (this.frames.length > 10) { const m = this.frames.sort((a, b) => a - b)[5]; if (m > 26 && this.slow > .5) this.slow *= .8; this.frames = []; } }
    this.last = t;
    if (this.time < 1) { this.time = Math.min(1, this.time + dt / (this.drop ? 2600 : this.arc < 1 ? 800 : 1700)); busy = true; }
    if (this.lift !== this.liftTo) { this.lift += clamp(this.liftTo - this.lift, -dt / 260, dt / 340); if (!this.lift && !this.liftTo) this.pick = -1; busy = true; }
    if (this.dim !== this.dimTo) { this.dim += clamp(this.dimTo - this.dim, -dt / 350, dt / 350); busy = true; }
    if (Math.abs(this.spin) > .00002) { this.turn(this.spin * dt); this.spin *= Math.pow(.994, dt); busy = true; } else this.spin = 0;
    this.moving = busy; this.aim();
    // Frames in motion may be coarser on slow machines; the last, still one is always sharp.
    const cap = Math.min(devicePixelRatio || 1, 2), scale = busy ? Math.max(.75, cap * this.slow) : cap, W = Math.round(this.box.w * scale), H = Math.round(this.box.h * scale);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    if (this.gl) this.draw(W, H); else this.sketch(W, H, scale);
    this.onPlace(this); if (busy) this.wake(); else this.last = 0;
  }

  // ---------------------------------------------------------------- drawing
  use(name) {
    const gl = this.gl, o = this.programs[name], c = this.cam; gl.useProgram(o.p);
    gl.uniform3fv(o.at.uEye, c.eye); gl.uniform3fv(o.at.uRight, c.right); gl.uniform3fv(o.at.uUp, c.up); gl.uniform3fv(o.at.uFwd, c.fwd); gl.uniform3f(o.at.uLens, c.focal, c.ratio, c.shift); return o.at;
  }
  draw(W, H) {
    const gl = this.gl; gl.viewport(0, 0, W, H); gl.clearColor(.027, .031, .043, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const add = on => { gl.depthMask(!on); if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); };
    const lines = (from, n, soft, thin, fade = 1) => { if (!n) return; const u = this.use('lines'); gl.bindVertexArray(this.lineSet.vao); [0, 1, 2, 3].forEach(i => { gl.bindBuffer(gl.ARRAY_BUFFER, this.lineSet.buffers[i]); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 0, from * 16); }); gl.uniform2f(u.uSize, W, H); gl.uniform1f(u.uSoft, soft); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uThin, thin * W / this.box.w); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    const balls = mirror => {
      const u = this.use('balls'), px = this.place(0, 8, 0)[3] * BALL * W / this.box.w; gl.bindVertexArray(this.ballSet.vao); gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uDrop, this.drop); gl.uniform1f(u.uArc, this.arc); gl.uniform1f(u.uMirror, mirror); gl.uniform1f(u.uRadius, BALL * 1.02); gl.uniform1f(u.uDim, this.dim); gl.uniform1i(u.uPick, this.pick); gl.uniform1f(u.uSeams, clamp((px - 5) / 8, 0, .55));
      if (this.pick >= 0) { const p = this.pickAt(); gl.uniform4f(u.uPickAt, ...p.at, this.lift); gl.uniform1f(u.uPixels, p.scale); } else { gl.uniform4f(u.uPickAt, 0, 0, 0, 0); gl.uniform1f(u.uPixels, 1); }
      const s = this.cam, k = [-.35, .8, .5], see = v => v[0] * k[0] + v[1] * k[1] + v[2] * k[2]; gl.uniform3f(u.uKey, see(s.right), see(s.up), -see(s.fwd));
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    };
    gl.disable(gl.DEPTH_TEST); add(true); this.use('crowd'); gl.uniform1f(this.programs.crowd.at.uDot, this.cam.focal * H * .5); gl.bindVertexArray(this.crowd.vao); gl.drawArrays(gl.POINTS, 0, this.crowd.n); lines(0, this.softLines, 1, 1);
    add(false); gl.enable(gl.DEPTH_TEST); balls(1);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const f = this.use('floor'), left = rgb(this.look.away), right = rgb(this.look.home); gl.bindVertexArray(this.ballSet.vao);
    [this.wood, ...this.shed].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(f.uWood, 0); gl.uniform1i(f.uShedA, 1); gl.uniform1i(f.uShedB, 2);
    gl.uniform3fv(f.uLeft, left); gl.uniform3fv(f.uRightInk, right); gl.uniform4f(f.uGlow, (1 - this.look.p) * 1.1, this.look.p * 1.1, 1, this.drop ? Math.min(1, this.time * 1.2) : this.time); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); add(false); balls(0);
    add(true); lines(this.softLines, this.basketLines, 0, .55); gl.disable(gl.DEPTH_TEST); const grow = this.softLines + this.basketLines; lines(grow, this.glowLines, 1, 2, this.shown); lines(grow + this.glowLines, this.coreLines, 0, 1.1, this.shown); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  // Without WebGL: the same court and balls, drawn flat with a 2D pen.
  flat() {
    if (this.pen) return; const c = this.canvas.cloneNode(false), old = this.canvas; if (old.parentNode) old.replaceWith(c); this.canvas = c; this.pen = c.getContext('2d'); this.linked = true; this.still = true; this.time = 1;
    if (this.onLost) this.onLost(c); if (this.waiting) { this.waiting(); this.waiting = null; } this.wake();
  }
  sketch(W, H, scale) {
    const c = this.pen, line = (ink, w, ...pts) => { c.strokeStyle = ink; c.lineWidth = w * scale; c.beginPath(); pts.forEach((p, i) => { const q = this.place(...p); c[i ? 'lineTo' : 'moveTo'](q[0] * scale, q[1] * scale); }); c.stroke(); };
    const ring = (x, r, a, b) => Array.from({ length: 33 }, (_, i) => { const t = mix(a, b, i / 32); return [x + Math.cos(t) * r, 0, Math.sin(t) * r]; });
    c.fillStyle = '#07080b'; c.fillRect(0, 0, W, H); const area = (ink, ...pts) => { c.fillStyle = ink; c.beginPath(); pts.forEach((p, i) => { const q = this.place(...p); c[i ? 'lineTo' : 'moveTo'](q[0] * scale, q[1] * scale); }); c.fill(); };
    area('#5a3d22', [-HALF, 0, -SIDE], [HALF, 0, -SIDE], [HALF, 0, SIDE], [-HALF, 0, SIDE]);
    const ink = 'rgba(251,243,226,.6)'; line(ink, 1.2, [-HALF, 0, -SIDE], [HALF, 0, -SIDE], [HALF, 0, SIDE], [-HALF, 0, SIDE], [-HALF, 0, -SIDE]); line(ink, 1.2, [0, 0, -SIDE], [0, 0, SIDE]); line(ink, 1.2, ...ring(0, 6, 0, 6.2832));
    for (const s of [-1, 1]) { area((s < 0 ? this.look.away : this.look.home) + '55', [s * HALF, 0, -8], [s * 28, 0, -8], [s * 28, 0, 8], [s * HALF, 0, 8]); const mid = s > 0 ? Math.PI : 0; line(ink, 1.2, ...ring(s * RIM, 23.75, mid - 1.18, mid + 1.18)); line('#ff7a3a', 2, ...ring(s * RIM, .75, 0, 6.2832).map(p => [p[0], 10, p[2]])); line('rgba(220,235,255,.7)', 1.5, [s * 43, 9.5, -3], [s * 43, 9.5, 3], [s * 43, 13, 3], [s * 43, 13, -3], [s * 43, 9.5, -3]); }
    const order = Array.from({ length: this.n }, (_, i) => i).sort((a, b) => this.to[a * 4 + 2] - this.to[b * 4 + 2] || this.to[a * 4 + 1] - this.to[b * 4 + 1]);
    for (const i of order) { if (i === this.pick) continue; const o = i * 4, q = this.place(this.to[o], this.to[o + 1], this.to[o + 2]), lit = this.dim && !this.inkTo[o + 3] ? .25 : 1, r = q[3] * BALL * .84 * scale; c.fillStyle = `rgb(${[0, 1, 2].map(k => Math.round(Math.min(1, this.inkTo[o + k] * lit * .9) * 255))})`; c.beginPath(); c.arc(q[0] * scale, q[1] * scale, r, 0, 7); c.fill(); }
    for (const [x1, z1, x2, z2] of this.guides) line('rgba(255,242,214,.45)', 1, [x1, 0, z1], [x2, 0, z2]);
    for (const m of this.marks) line(m.ink, m.dash ? 1.2 : 2, [m.x, 0, 3.4], [m.x, m.high, 3.4]);
    if (this.pick >= 0) { const p = this.pickAt(), q = this.place(...p.at); c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0] * scale, q[1] * scale, q[3] * BALL * p.scale * scale, 0, 7); c.fill(); }
  }
  whenReady(fn) { if (this.linked) fn(); else this.waiting = fn; }
}
