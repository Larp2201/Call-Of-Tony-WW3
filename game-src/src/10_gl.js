// ================= RENDERER: low-res PS2-style WebGL =================
// The scene is drawn into a small framebuffer, then scaled up with chunky pixels,
// film grain, a gritty colour grade and a vignette.
const TILE = {
  concrete: 0, grass: 1, dirt: 2, wood: 3, metal: 4, brick: 5, camo: 6, skin: 7,
  cloth: 8, asphalt: 9, canvas: 10, corrugated: 11, water: 12, faceTony: 13, face: 14, plain: 15,
  bark: 16, leaves: 17, map: 18, saturn: 19, masa: 20, gold: 21, window: 22, crate: 23,
  sandbag: 24, tv: 25, flag: 26, greycamo: 27, target: 28, black: 29, helmet: 30, sign: 31,
  floor: 32, plaster: 33, tile: 34, mattress: 35, poster: 36, faceMarek: 37, faceKuba: 38, faceOla: 39,
  faceDamian: 40, faceKapitan: 41, faceEnemy: 42, gasmask: 43, fence: 44, rust: 45, roof: 46, mud: 47,
  stencil: 48, tyre: 49, glow: 50, sky: 51, paper: 52, bunk: 53, controller: 54,
  faceHalina: 55, faceRebel: 56, cobble: 57, clock: 58, facade: 59, cafeSign: 60, tram: 61, faceRebel2: 62, rubble: 63
};
const ATLAS_N = 8, ATLAS_T = 64; // 8x8 tiles of 64px

const VS = `
attribute vec3 aP; attribute vec3 aN; attribute vec2 aU; attribute vec2 aT; attribute vec3 aC;
uniform mat4 uVP; uniform mat4 uM; uniform vec2 uTileOff; uniform vec2 uUVS; uniform vec2 uSnap;
varying vec3 vW; varying vec3 vN; varying vec2 vU; varying vec2 vT; varying vec3 vC;
void main() {
  vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = normalize((uM * vec4(aN, 0.0)).xyz);
  vU = aU * uUVS; vT = aT + uTileOff; vC = aC;
  vec4 p = uVP * w;
  if (uSnap.x > 0.0 && p.w > 0.05) { vec2 s = uSnap; p.xy = floor(p.xy / p.w * s + 0.5) / s * p.w; }
  gl_Position = p;
}`;
const FS_HEAD_LOD = `#extension GL_OES_standard_derivatives : enable
#extension GL_EXT_shader_texture_lod : enable
#define HAS_LOD 1
`;
const FS = `
precision mediump float;
uniform sampler2D uD;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uEye;
uniform vec3 uLP[6]; uniform vec4 uLC[6];
uniform vec3 uFog; uniform float uFogD; uniform vec4 uCol; uniform float uEmit;
varying vec3 vW; varying vec3 vN; varying vec2 vU; varying vec2 vT; varying vec3 vC;
void main() {
  vec2 uv = (vT + 0.03 + fract(vU) * 0.94) / 8.0;
#ifdef HAS_LOD
  vec2 gx = dFdx(vU) * 0.1175, gy = dFdy(vU) * 0.1175;
  vec4 t = texture2DGradEXT(uD, uv, gx, gy);
#else
  vec4 t = texture2D(uD, uv);
#endif
  if (t.a < 0.5) discard;
  vec3 base = t.rgb * vC * uCol.rgb;
  vec3 N = normalize(vN);
  vec3 light = uAmb + uSunCol * max(dot(N, -uSunDir), 0.0);
  for (int i = 0; i < 6; i++) {
    vec3 L = uLP[i] - vW; float d = length(L);
    float a = clamp(1.0 - d / max(uLC[i].a, 0.001), 0.0, 1.0);
    light += uLC[i].rgb * a * a * (max(dot(N, L / max(d, 0.001)), 0.0) * 0.8 + 0.2);
  }
  vec3 col = mix(base * light, base * 1.6, uEmit);
  float dist = length(uEye - vW);
  float fog = 1.0 - exp(-uFogD * dist);
  col = mix(col, uFog, clamp(fog * (1.0 - uEmit * 0.85), 0.0, 1.0));
  gl_FragColor = vec4(col, uCol.a);
}`;
const VS_POST = `attribute vec2 aP; varying vec2 vU; void main(){ vU = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
const FS_POST = `
precision mediump float;
uniform sampler2D uS; uniform float uTime; uniform float uFilter; uniform vec4 uFlash; uniform vec2 uRes; uniform float uHurt; uniform float uBlack;
varying vec2 vU;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.0) * 43758.5453); }
void main(){
  vec3 c = texture2D(uS, vU).rgb;
  if (uFilter > 0.5) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 0.72);                        // washed-out war colours
    c = (c - 0.5) * 1.12 + 0.5;                       // contrast
    c *= vec3(1.03, 1.0, 0.9);                        // warm-green tint
    c += (h(floor(vU * uRes)) - 0.5) * 0.07;          // film grain
    float sl = mod(floor(vU.y * uRes.y), 2.0); c *= 0.94 + sl * 0.06; // faint scanlines
  }
  vec2 q = vU - 0.5; float vig = 1.0 - dot(q, q) * (uFilter > 0.5 ? 1.3 : 0.6);
  c *= vig;
  // CoD-style damage: red edges
  float edge = smoothstep(0.15, 0.75, length(q * vec2(1.2, 1.0)) * 1.4);
  c = mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), uHurt * 0.55);
  c = mix(c, vec3(0.45, 0.0, 0.0), uHurt * edge * 0.85);
  c = mix(c, uFlash.rgb, uFlash.a);
  c *= 1.0 - uBlack;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const GL = {
  cv: null, gl: null, ok: false, prog: null, post: null, U: {}, PU: {}, fbo: null, tex: null, depth: null, atlas: null,
  w: 480, h: 270, cube: null, quadBuf: null, time: 0, statics: [],
  init() {
    this.cv = document.getElementById('c');
    const gl = this.cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }) || this.cv.getContext('experimental-webgl');
    if (!gl) { this.ok = false; return; }
    this.gl = gl; this.ok = true;
    this.lod = !!(gl.getExtension('OES_standard_derivatives') && gl.getExtension('EXT_shader_texture_lod'));
    this.prog = this.program(VS, (this.lod ? FS_HEAD_LOD : '') + FS); this.post = this.program(VS_POST, FS_POST);
    for (const n of ['uVP', 'uM', 'uTileOff', 'uUVS', 'uSnap', 'uD', 'uSunDir', 'uSunCol', 'uAmb', 'uEye', 'uLP', 'uLC', 'uFog', 'uFogD', 'uCol', 'uEmit']) this.U[n] = gl.getUniformLocation(this.prog, n);
    for (const n of ['uS', 'uTime', 'uFilter', 'uFlash', 'uRes', 'uHurt', 'uBlack']) this.PU[n] = gl.getUniformLocation(this.post, n);
    this.attr = { aP: gl.getAttribLocation(this.prog, 'aP'), aN: gl.getAttribLocation(this.prog, 'aN'), aU: gl.getAttribLocation(this.prog, 'aU'), aT: gl.getAttribLocation(this.prog, 'aT'), aC: gl.getAttribLocation(this.prog, 'aC') };
    this.atlas = this.makeAtlas();
    const mb = new MeshBuilder(); mb.box(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, 0, [1, 1, 1], 1, true); this.cube = mb.upload();
    const mq = new MeshBuilder(); mq.quad(0, [1, 1, 1]); this.quad = mq.upload();
    const L = (prof, n = 8) => { const m = new MeshBuilder(); m.lathe(prof, n); return m.upload(); };
    this.meshes = {
      rbox: L([[-0.5, 0.36], [-0.42, 0.5], [0.42, 0.5], [0.5, 0.36]]),
      limb: L([[-0.5, 0.3], [-0.44, 0.44], [0.3, 0.5], [0.46, 0.44], [0.5, 0.3]]),
      torso: L([[-0.5, 0.36], [-0.42, 0.42], [0.15, 0.5], [0.42, 0.47], [0.5, 0.34]]),
      head: L([[-0.5, 0.22], [-0.36, 0.42], [0.05, 0.5], [0.32, 0.46], [0.46, 0.3], [0.5, 0.12]], 10),
      dome: L([[-0.5, 0.5], [-0.1, 0.5], [0.2, 0.43], [0.4, 0.28], [0.5, 0.05]], 10)
    };
    this.quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.resize();
  },
  program(vs, fs) {
    const gl = this.gl, mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh)); return sh; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); return p;
  },
  resize() {
    if (!this.ok) return; const gl = this.gl;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    this.cv.width = Math.max(1, Math.floor(W * dpr)); this.cv.height = Math.max(1, Math.floor(H * dpr));
    const rh = [200, 270, 360][SET().quality] || 270;
    this.h = rh; this.w = Math.max(1, Math.round(rh * W / Math.max(1, H)));
    if (this.tex) { gl.deleteTexture(this.tex); gl.deleteRenderbuffer(this.depth); gl.deleteFramebuffer(this.fbo); }
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, this.w, this.h);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  // ---------- procedural texture atlas ----------
  makeAtlas() {
    const S = ATLAS_N * ATLAS_T, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const T = ATLAS_T;
    const at = id => [(id % ATLAS_N) * T, Math.floor(id / ATLAS_N) * T];
    const fill = (id, col) => { const [x, y] = at(id); g.fillStyle = col; g.fillRect(x, y, T, T); };
    const speck = (id, cols, n, sz = 1) => { const [x, y] = at(id); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(x + Math.floor(R() * T), y + Math.floor(R() * T), sz, sz); } };
    const blobs = (id, cols, n, mn, mx) => { const [x, y] = at(id); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(R() * cols.length)]; const w = mn + R() * (mx - mn), h = mn + R() * (mx - mn) * 0.7, px = R() * T, py = R() * T; for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) { g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); g.beginPath(); g.ellipse(x + px + ox, y + py + oy, w / 2, h / 2, R() * 3, 0, TAU); g.fill(); g.restore(); } } };
    const lines = (id, col, step, vertical, w = 1) => { const [x, y] = at(id); g.fillStyle = col; for (let i = 0; i < T; i += step) vertical ? g.fillRect(x + i, y, w, T) : g.fillRect(x, y + i, T, w); };
    // a face that wraps round a whole head: front in the middle of the tile, ears at the sides, hair round the back
    const face = (id, skin, hair, eyes, o = {}) => {
      const [x, y] = at(id); g.fillStyle = skin; g.fillRect(x, y, T, T);
      g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x, y, 14, T); g.fillRect(x + 50, y, 14, T); // sides in shadow
      speck(id, ['rgba(0,0,0,0.05)', 'rgba(255,255,255,0.05)'], 160, 2);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 20, y + 54, 24, 10); // jaw shadow
      // ears
      g.fillStyle = skin; g.fillRect(x + 13, y + 30, 4, 11); g.fillRect(x + 47, y + 30, 4, 11);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 14, y + 32, 2, 7); g.fillRect(x + 48, y + 32, 2, 7);
      // hair: top, back and sides
      g.fillStyle = hair; g.fillRect(x, y, T, o.bald ? 8 : 18);
      if (!o.bald) { g.fillRect(x, y, 13, o.longHair ? 62 : 40); g.fillRect(x + 51, y, 13, o.longHair ? 62 : 40); g.fillRect(x + 13, y, 6, o.longHair ? 50 : 24); g.fillRect(x + 45, y, 6, o.longHair ? 50 : 24); }
      g.fillRect(x + 21, y + 18, 22, 2); // hairline
      g.save(); g.translate(0, 8);
      // eye sockets, eyes, brows (big and bold so they read at low resolution)
      g.fillStyle = 'rgba(60,30,20,0.22)'; g.fillRect(x + 20, y + 20, 11, 9); g.fillRect(x + 33, y + 20, 11, 9);
      g.fillStyle = '#f3eee6'; g.fillRect(x + 21, y + 22, 9, 5); g.fillRect(x + 34, y + 22, 9, 5);
      g.fillStyle = eyes; g.fillRect(x + 24, y + 22, 4, 5); g.fillRect(x + 36, y + 22, 4, 5);
      g.fillStyle = '#0d0d0d'; g.fillRect(x + 25, y + 23, 2, 3); g.fillRect(x + 37, y + 23, 2, 3);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x + 25, y + 23, 1, 1); g.fillRect(x + 37, y + 23, 1, 1);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 21, y + 21, 9, 1); g.fillRect(x + 34, y + 21, 9, 1);
      g.fillStyle = o.brow || hair; g.fillRect(x + 20, y + 17, 11, 3); g.fillRect(x + 33, y + 17, 11, 3);
      // nose, cheeks and mouth
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + 30, y + 25, 2, 9); g.fillRect(x + 28, y + 33, 8, 2);
      g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x + 32, y + 25, 2, 8);
      g.fillStyle = 'rgba(200,90,80,0.18)'; g.fillRect(x + 20, y + 30, 6, 4); g.fillRect(x + 38, y + 30, 6, 4);
      g.fillStyle = '#7a3a34'; g.fillRect(x + 26, y + 38, 12, 3); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 26, y + 38, 12, 1);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 28, y + 42, 8, 2);
      if (o.beard) { g.fillStyle = o.beard; g.fillRect(x + 17, y + 33, 30, 24); g.fillRect(x + 19, y + 57, 26, 4); g.fillStyle = '#6a3028'; g.fillRect(x + 26, y + 39, 12, 2); }
      if (o.moustache) { g.fillStyle = o.moustache; g.fillRect(x + 24, y + 35, 16, 3); }
      if (o.glasses) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; g.lineWidth = 2; g.strokeRect(x + 20, y + 21, 11, 7); g.strokeRect(x + 33, y + 21, 11, 7); g.fillStyle = '#1a1a1a'; g.fillRect(x + 31, y + 23, 2, 1); g.fillRect(x + 14, y + 23, 6, 1); g.fillRect(x + 44, y + 23, 6, 1); }
      g.restore();
      if (o.balaclava) { g.fillStyle = '#26282a'; g.fillRect(x, y, T, 24); g.fillRect(x, y + 37, T, 27); g.fillRect(x, y, 21, T); g.fillRect(x + 43, y, 21, T); speck(id, ['rgba(255,255,255,0.04)'], 80, 2); }
      if (o.scar) { g.fillStyle = 'rgba(150,70,70,0.6)'; g.fillRect(x + 39, y + 30, 1, 9); }
    };
    // 0 concrete
    fill(0, '#7d7a72'); speck(0, ['#6c6962', '#8e8b83', '#5f5c56'], 900, 2); blobs(0, ['rgba(40,40,30,0.18)'], 6, 10, 30);
    // 1 grass
    fill(1, '#4a5a2a'); speck(1, ['#3d4b22', '#5b6d33', '#6b7a3c', '#33401c'], 1400, 2);
    // 2 dirt
    fill(2, '#5c4b35'); speck(2, ['#4d3e2b', '#6d5a40', '#3f3324', '#77654a'], 1200, 2);
    // 3 wood planks
    fill(3, '#6b4f32'); lines(3, '#4a3520', 16, false, 2); speck(3, ['#5d432a', '#7a5c3c'], 500, 1); { const [x, y] = at(3); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) g.fillRect(x + R() * T, y + R() * T, 6 + R() * 14, 1); }
    // 4 metal
    fill(4, '#5f6466'); speck(4, ['#575c5e', '#6a6f71', '#4b4f51'], 600, 2); blobs(4, ['rgba(110,60,30,0.2)'], 4, 6, 16);
    // 5 brick
    fill(5, '#6e3a2c'); { const [x, y] = at(5); g.fillStyle = '#8a8577'; for (let r = 0; r < 8; r++) { g.fillRect(x, y + r * 8, T, 1); for (let k = 0; k < 4; k++) g.fillRect(x + ((k * 16 + (r % 2) * 8) % T), y + r * 8, 1, 8); } } speck(5, ['#5e3024', '#7d4533', '#4f281d'], 600, 2);
    // 6 Polish woodland camo
    fill(6, '#5b6340'); blobs(6, ['#3e4429', '#7a6e4a', '#2c2f1f', '#4b5a32'], 26, 8, 20); speck(6, ['rgba(0,0,0,0.1)'], 300, 1);
    // 7 skin
    fill(7, '#d9b08c'); speck(7, ['#cfa580', '#e0ba98'], 300, 2);
    // 8 cloth
    fill(8, '#b8b4a8'); speck(8, ['#aaa69a', '#c4c0b4'], 700, 1);
    // 9 asphalt
    fill(9, '#3a3a3a'); speck(9, ['#2e2e2e', '#474747', '#555'], 1400, 1);
    // 10 tent canvas
    fill(10, '#5e6145'); lines(10, 'rgba(0,0,0,0.12)', 4, true); speck(10, ['#53563c', '#686b4e'], 400, 2);
    // 11 corrugated metal
    fill(11, '#6f7472'); lines(11, '#4f5452', 6, true, 2); lines(11, '#8a8f8c', 6, true, 1); blobs(11, ['rgba(120,60,20,0.25)'], 5, 6, 18);
    // 12 water
    fill(12, '#1d2b30'); speck(12, ['#243940', '#18252a', '#2f4a52'], 600, 2);
    // 13 Tony's face: fair skin, light blond hair, light eyes
    face(13, '#e2bc9e', '#d9c27c', '#6d8aa0', { brow: '#b89a5a' });
    // 14 generic face
    face(14, '#c99a78', '#3a2c20', '#3b2b1d');
    // 15 plain white
    fill(15, '#ffffff');
    // 16 bark
    fill(16, '#3e3226'); lines(16, '#2c231a', 5, true, 2); speck(16, ['#4b3d2e', '#2a2018'], 400, 2);
    // 17 leaves (with holes)
    { const [x, y] = at(17); g.clearRect(x, y, T, T); } blobs(17, ['#2c3d1c', '#3a4f24', '#22301a', '#4a5f2c'], 60, 6, 14);
    // 18 map
    fill(18, '#cfc39a'); { const [x, y] = at(18); g.strokeStyle = '#4b7aa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, y); g.bezierCurveTo(x + 30, y + 20, x + 10, y + 40, x + 30, y + T); g.stroke(); g.fillStyle = '#7a8a50'; g.fillRect(x + 40, y + 10, 14, 10); g.fillStyle = '#a02020'; g.fillRect(x + 20, y + 30, 4, 4); g.fillRect(x + 46, y + 44, 4, 4); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; for (let i = 0; i < T; i += 16) { g.strokeRect(x + i, y, 16, T); } }
    // 19 Saturn photo (just Saturn)
    { const [x, y] = at(19); g.fillStyle = '#f2efe6'; g.fillRect(x, y, T, T); g.fillStyle = '#06070c'; g.fillRect(x + 4, y + 4, T - 8, T - 14); for (let i = 0; i < 30; i++) { g.fillStyle = '#fff'; g.fillRect(x + 4 + R() * (T - 8), y + 4 + R() * (T - 14), 1, 1); } g.save(); g.translate(x + 32, y + 29); g.rotate(-0.35); g.strokeStyle = '#b9a27a'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 22, 6, 0, PI, TAU); g.stroke(); g.fillStyle = '#d8b878'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.fillStyle = '#b8955c'; g.fillRect(-11, -3, 22, 2); g.fillRect(-10, 3, 20, 2); g.strokeStyle = '#e6d2a4'; g.beginPath(); g.ellipse(0, 0, 22, 6, 0, 0, PI); g.stroke(); g.restore(); g.fillStyle = '#333'; g.font = 'bold 6px monospace'; g.fillText('SATURN', x + 6, y + T - 3); }
    // 20 MASA patch
    { const [x, y] = at(20); g.fillStyle = '#0c1a3a'; g.fillRect(x, y, T, T); g.fillStyle = '#1d3a7a'; g.beginPath(); g.arc(x + 32, y + 32, 28, 0, TAU); g.fill(); g.strokeStyle = '#c03030'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 8, y + 44); g.quadraticCurveTo(x + 32, y + 18, x + 58, y + 20); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText('MASA', x + 12, y + 38); g.fillStyle = '#e0e0e0'; g.font = '7px sans-serif'; g.fillText('MISSION 2017', x + 10, y + 50); g.strokeStyle = '#e0e0e0'; g.lineWidth = 2; g.beginPath(); g.arc(x + 32, y + 32, 29, 0, TAU); g.stroke(); }
    // 21 gold
    fill(21, '#c9a227'); speck(21, ['#e8c547', '#a8841a', '#fff0a0'], 300, 2);
    // 22 window (dark glass with frame)
    fill(22, '#20282c'); { const [x, y] = at(22); g.fillStyle = '#c8c2b0'; g.fillRect(x, y, T, 4); g.fillRect(x, y + T - 4, T, 4); g.fillRect(x, y, 4, T); g.fillRect(x + T - 4, y, 4, T); g.fillRect(x + 30, y, 4, T); g.fillRect(x, y + 30, T, 4); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 6, y + 6, 10, 22); }
    // 23 crate
    fill(23, '#6a5a35'); { const [x, y] = at(23); g.strokeStyle = '#4a3e22'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, T - 4, T - 4); g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + T - 4, y + T - 4); g.stroke(); g.fillStyle = '#2a2a1a'; g.font = 'bold 8px monospace'; g.fillText('WP-7.62', x + 12, y + 36); } speck(23, ['rgba(0,0,0,0.1)'], 200, 2);
    // 24 sandbag
    fill(24, '#8a7a55'); { const [x, y] = at(24); g.fillStyle = 'rgba(40,30,15,0.5)'; for (let r = 0; r < 4; r++) { g.fillRect(x, y + r * 16 + 15, T, 2); for (let k = 0; k < 3; k++) g.fillRect(x + ((k * 24 + (r % 2) * 12) % T), y + r * 16, 2, 16); } } speck(24, ['#7b6c4a', '#998a64'], 500, 2);
    // 25 TV (news)
    fill(25, '#1a2230'); { const [x, y] = at(25); g.fillStyle = '#7a1010'; g.fillRect(x, y + 46, T, 12); g.fillStyle = '#fff'; g.font = 'bold 7px sans-serif'; g.fillText('PILNE: NIEMCY', x + 3, y + 55); g.fillStyle = '#3a4a66'; g.fillRect(x + 8, y + 8, 22, 30); g.fillStyle = '#d0b090'; g.fillRect(x + 14, y + 12, 10, 10); g.fillStyle = '#556'; g.fillRect(x + 36, y + 10, 22, 16); }
    // 26 Polish flag
    { const [x, y] = at(26); g.fillStyle = '#f0f0f0'; g.fillRect(x, y, T, T / 2); g.fillStyle = '#c8102e'; g.fillRect(x, y + T / 2, T, T / 2); }
    // 27 grey invader camo (Müller's army)
    fill(27, '#5d6066'); blobs(27, ['#46494e', '#73767b', '#383a3e'], 30, 6, 14); speck(27, ['#2b2c2f'], 200, 2);
    // 28 range target
    fill(28, '#d8d0b0'); { const [x, y] = at(28); for (let r = 5; r > 0; r--) { g.fillStyle = r % 2 ? '#222' : '#d8d0b0'; g.beginPath(); g.arc(x + 32, y + 32, r * 6, 0, TAU); g.fill(); } g.fillStyle = '#c02020'; g.beginPath(); g.arc(x + 32, y + 32, 4, 0, TAU); g.fill(); }
    // 29 black
    fill(29, '#1a1a1a'); speck(29, ['#222', '#151515'], 300, 2);
    // 30 helmet green
    fill(30, '#4a5035'); speck(30, ['#3f4530', '#555b3e'], 500, 2);
    // 31 sign
    fill(31, '#e8e4d8'); { const [x, y] = at(31); g.fillStyle = '#b01818'; g.fillRect(x, y, T, 14); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('STOP', x + 18, y + 11); g.fillStyle = '#222'; g.font = 'bold 8px sans-serif'; g.fillText('GRANICA', x + 10, y + 32); g.fillText('PAŃSTWA', x + 10, y + 44); }
    // 32 floor lino
    fill(32, '#6b6a5a'); lines(32, 'rgba(0,0,0,0.15)', 16, true); lines(32, 'rgba(0,0,0,0.15)', 16, false); speck(32, ['#5f5e50', '#77766a'], 400, 2);
    // 33 plaster wall
    fill(33, '#a8a492'); speck(33, ['#9d9987', '#b3af9d', '#8f8b7a'], 900, 2); { const [x, y] = at(33); g.fillStyle = '#5d6a52'; g.fillRect(x, y + 40, T, 24); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, y + 40, T, 2); }
    // 34 tiles
    fill(34, '#c8c8c0'); lines(34, '#999', 8, true); lines(34, '#999', 8, false);
    // 35 mattress / blanket
    fill(35, '#4d5240'); lines(35, '#3f4334', 10, false, 2); speck(35, ['#555a46'], 200, 2);
    // 36 poster
    fill(36, '#d9cfa8'); { const [x, y] = at(36); g.fillStyle = '#c8102e'; g.fillRect(x + 4, y + 4, T - 8, 18); g.fillStyle = '#fff'; g.font = 'bold 8px sans-serif'; g.fillText('WOJSKO', x + 14, y + 16); g.fillStyle = '#3b4430'; g.fillRect(x + 16, y + 26, 32, 30); g.fillStyle = '#222'; g.font = '6px sans-serif'; g.fillText('BRONIMY POLSKI', x + 6, y + 62); }
    // 37-41 squad faces
    face(37, '#d4a483', '#4a3a2a', '#3a2a1a', { beard: '#4a3a2a' }); // Marek
    face(38, '#dcb595', '#8a4520', '#2f4a2a', { brow: '#6a3418' }); // Bartek
    face(39, '#e0b8a0', '#2a1c14', '#3a5a6a', { longHair: true }); // Ola
    face(40, '#cfa080', '#1e1e1e', '#2b1f15', { glasses: true }); // Szymon
    face(41, '#c49474', '#8a8a8a', '#2a2a2a', { moustache: '#7a7a7a', scar: true }); // Kapitan
    face(42, '#b89070', '#2a2a2a', '#1a1a1a', { balaclava: true }); // enemy
    // 43 gas mask
    fill(43, '#2f3330'); { const [x, y] = at(43); g.fillStyle = '#9fb0a8'; g.beginPath(); g.arc(x + 20, y + 26, 8, 0, TAU); g.arc(x + 44, y + 26, 8, 0, TAU); g.fill(); g.fillStyle = '#1a1c1a'; g.fillRect(x + 24, y + 40, 16, 16); }
    // 44 chain-link fence (transparent holes)
    { const [x, y] = at(44); g.clearRect(x, y, T, T); g.strokeStyle = '#8a8f90'; g.lineWidth = 1.5; for (let i = -T; i < T * 2; i += 8) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + T, y + T); g.stroke(); g.beginPath(); g.moveTo(x + i + T, y); g.lineTo(x + i, y + T); g.stroke(); } g.fillStyle = '#6a6f70'; g.fillRect(x, y, T, 3); }
    // 45 rust
    fill(45, '#6b3d22'); speck(45, ['#7d4a2a', '#5a301a', '#8a5a30'], 900, 2);
    // 46 roof (dark tar)
    fill(46, '#2c2c2a'); lines(46, '#3a3a36', 8, false, 2); speck(46, ['#333'], 300, 2);
    // 47 mud
    fill(47, '#3d3324'); speck(47, ['#33291c', '#4a3e2b', '#2a2318'], 1200, 3);
    // 48 stencil text on olive (truck sides)
    fill(48, '#4b5236'); speck(48, ['#424830', '#565d3e'], 400, 2); { const [x, y] = at(48); g.fillStyle = '#d0ccb8'; g.font = 'bold 10px monospace'; g.fillText('WP', x + 6, y + 20); g.fillRect(x + 40, y + 10, 14, 14); g.fillStyle = '#c8102e'; g.fillRect(x + 40, y + 17, 14, 7); }
    // 49 tyre
    fill(49, '#1c1c1c'); lines(49, '#2a2a2a', 6, true, 3);
    // 50 glow (lamps, muzzle flash, fire)
    fill(50, '#fff2c0');
    // 51 sky (gradient, unused by lighting)
    fill(51, '#20242e');
    // 52 paper / note
    fill(52, '#e8e2cc'); lines(52, 'rgba(60,60,90,0.4)', 6, false);
    // 53 bunk metal frame
    fill(53, '#3d4a3a'); speck(53, ['#334030', '#475444'], 300, 2);
    // 54 gold controller
    fill(54, '#e0b830'); { const [x, y] = at(54); g.fillStyle = '#fff3a0'; g.fillRect(x, y, T, 6); g.fillStyle = '#8a6a10'; g.beginPath(); g.arc(x + 20, y + 32, 6, 0, TAU); g.arc(x + 44, y + 32, 6, 0, TAU); g.fill(); }
    // 55-56, 62 Matka and the Free
    face(55, '#d8ae94', '#9a9a96', '#4a5a6a', { brow: '#77746e' });
    face(56, '#dcb090', '#5a3a22', '#3a2a1a', { scar: true });
    face(62, '#e2c0a8', '#b0702a', '#3a5a3a', { longHair: true });
    // 57 cobblestones
    fill(57, '#55524c'); { const [x, y] = at(57); for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const sh = 70 + Math.floor(R() * 40); g.fillStyle = `rgb(${sh},${sh - 3},${sh - 8})`; g.fillRect(x + k * 8 + (r % 2) * 4 + 1, y + r * 8 + 1, 6, 6); } } speck(57, ['rgba(0,0,0,0.15)'], 200, 1);
    // 58 clock face
    fill(58, '#e8e0c8'); { const [x, y] = at(58); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.beginPath(); g.arc(x + 32, y + 32, 28, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) { const a2 = i / 12 * TAU; g.fillStyle = '#2a2a2a'; g.fillRect(x + 32 + Math.sin(a2) * 23 - 1.5, y + 32 - Math.cos(a2) * 23 - 1.5, 3, 3); } g.lineWidth = 3; g.beginPath(); g.moveTo(x + 32, y + 32); g.lineTo(x + 32, y + 12); g.moveTo(x + 32, y + 32); g.lineTo(x + 46, y + 38); g.stroke(); }
    // 59 plain facade plaster (tinted per house)
    fill(59, '#c8c0ae'); speck(59, ['#bcb4a2', '#d2cab8', '#b0a896'], 900, 2); blobs(59, ['rgba(60,50,40,0.12)'], 5, 8, 22);
    // 60 cafe sign
    fill(60, '#2a3a2a'); { const [x, y] = at(60); g.fillStyle = '#e8d8a0'; g.font = 'bold 11px serif'; g.fillText('KAWIARNIA', x + 2, y + 36); g.strokeStyle = '#e8d8a0'; g.strokeRect(x + 1.5, y + 22.5, 61, 20); }
    // 61 tram livery
    fill(61, '#e8dcc0'); { const [x, y] = at(61); g.fillStyle = '#b8202a'; g.fillRect(x, y + 36, T, 28); g.fillStyle = '#2a3036'; for (let i = 0; i < 4; i++) g.fillRect(x + 3 + i * 16, y + 8, 12, 22); }
    // 63 rubble
    fill(63, '#6a6258'); blobs(63, ['#5a524a', '#7a7268', '#4a443c', '#8a6a5a'], 40, 4, 12); speck(63, ['#3a3630'], 300, 2);
    const gl = this.gl, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    if (this.lod) {
      // far-away surfaces sample a smaller copy of their own tile instead of shimmering
      let prev = c;
      for (let l = 1, sz = S >> 1; sz >= 1; l++, sz >>= 1) {
        const m = document.createElement('canvas'); m.width = m.height = sz; const mg = m.getContext('2d'); mg.imageSmoothingEnabled = true;
        const ts = T >> l;
        if (ts >= 1) { for (let i = 0; i < ATLAS_N * ATLAS_N; i++) { const x = (i % ATLAS_N), y = Math.floor(i / ATLAS_N); mg.drawImage(c, x * T, y * T, T, T, x * ts, y * ts, ts, ts); } }
        else mg.drawImage(prev, 0, 0, prev.width, prev.height, 0, 0, sz, sz);
        gl.texImage2D(gl.TEXTURE_2D, l, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); prev = m;
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_LINEAR);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.atlasCanvas = c; return tex;
  },
  bindMesh(m) {
    const gl = this.gl, A = this.attr; gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    const st = 13 * 4;
    gl.enableVertexAttribArray(A.aP); gl.vertexAttribPointer(A.aP, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(A.aN); gl.vertexAttribPointer(A.aN, 3, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(A.aU); gl.vertexAttribPointer(A.aU, 2, gl.FLOAT, false, st, 24);
    gl.enableVertexAttribArray(A.aT); gl.vertexAttribPointer(A.aT, 2, gl.FLOAT, false, st, 32);
    gl.enableVertexAttribArray(A.aC); gl.vertexAttribPointer(A.aC, 3, gl.FLOAT, false, st, 40);
  },
  // begin a frame: env = { sun, sunCol, amb, fog, fogD, sky }
  begin(cam, env, lights) {
    const gl = this.gl, U = this.U;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(env.sky[0], env.sky[1], env.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(U.uD, 0);
    const proj = M4.persp(cam.fov * PI / 180, this.w / this.h, 0.12, 450);
    this.vp = M4.mul(proj, M4.view(cam.x, cam.y, cam.z, cam.yaw, cam.pitch, cam.roll || 0));
    gl.uniformMatrix4fv(U.uVP, false, this.vp);
    gl.uniform2f(U.uSnap, SET().filter ? this.w * 0.5 : 0, SET().filter ? this.h * 0.5 : 0);
    gl.uniform3fv(U.uSunDir, env.sun); gl.uniform3fv(U.uSunCol, env.sunCol); gl.uniform3fv(U.uAmb, env.amb);
    gl.uniform3f(U.uEye, cam.x, cam.y, cam.z); gl.uniform3fv(U.uFog, env.fog); gl.uniform1f(U.uFogD, env.fogD);
    // nearest 6 point lights
    const ls = lights.slice().sort((a, b) => dist3(a.p, [cam.x, cam.y, cam.z]) - dist3(b.p, [cam.x, cam.y, cam.z])).slice(0, 6);
    const lp = new Float32Array(18), lc = new Float32Array(24);
    ls.forEach((l, i) => { lp.set(l.p, i * 3); lc.set([l.c[0], l.c[1], l.c[2], l.r], i * 4); });
    gl.uniform3fv(U.uLP, lp); gl.uniform4fv(U.uLC, lc);
    gl.uniform4f(U.uCol, 1, 1, 1, 1); gl.uniform1f(U.uEmit, 0); gl.uniform2f(U.uTileOff, 0, 0); gl.uniform2f(U.uUVS, 1, 1);
    this.cam = cam;
  },
  drawStatic(m) {
    const gl = this.gl, U = this.U;
    gl.uniformMatrix4fv(U.uM, false, M4.ident()); gl.uniform2f(U.uTileOff, 0, 0); gl.uniform2f(U.uUVS, 1, 1);
    gl.uniform4f(U.uCol, 1, 1, 1, 1); gl.uniform1f(U.uEmit, 0);
    this.bindMesh(m); gl.drawArrays(gl.TRIANGLES, 0, m.n);
  },
  // draw the unit cube with a model matrix; tile = atlas tile, col = tint, uvs = texture repeats
  box(M, tile, col = [1, 1, 1], uvs = [1, 1], emit = 0, alpha = 1) {
    const gl = this.gl, U = this.U;
    if (this.bound !== this.cube) { this.bindMesh(this.cube); this.bound = this.cube; }
    gl.uniformMatrix4fv(U.uM, false, M);
    gl.uniform2f(U.uTileOff, tile % ATLAS_N, Math.floor(tile / ATLAS_N)); gl.uniform2f(U.uUVS, uvs[0], uvs[1]);
    gl.uniform4f(U.uCol, col[0], col[1], col[2], alpha); gl.uniform1f(U.uEmit, emit);
    gl.drawArrays(gl.TRIANGLES, 0, this.cube.n);
  },
  drawMesh(mesh, M, tile, col = [1, 1, 1], uvs = [1, 1], emit = 0, alpha = 1) {
    const gl = this.gl, U = this.U;
    if (this.bound !== mesh) { this.bindMesh(mesh); this.bound = mesh; }
    gl.uniformMatrix4fv(U.uM, false, M);
    gl.uniform2f(U.uTileOff, tile % ATLAS_N, Math.floor(tile / ATLAS_N)); gl.uniform2f(U.uUVS, uvs[0], uvs[1]);
    gl.uniform4f(U.uCol, col[0], col[1], col[2], alpha); gl.uniform1f(U.uEmit, emit);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  },
  billboard(pos, size, tile, col, emit = 1, alpha = 1) {
    const cam = this.cam; const M = M4.chain(M4.T(pos[0], pos[1], pos[2]), M4.RY(cam.yaw), M4.RX(cam.pitch), M4.S(size, size, size));
    const gl = this.gl, U = this.U;
    this.bindMesh(this.quad); this.bound = this.quad;
    gl.uniformMatrix4fv(U.uM, false, M); gl.uniform2f(U.uTileOff, tile % ATLAS_N, Math.floor(tile / ATLAS_N)); gl.uniform2f(U.uUVS, 1, 1);
    gl.uniform4f(U.uCol, col[0], col[1], col[2], alpha); gl.uniform1f(U.uEmit, emit);
    gl.drawArrays(gl.TRIANGLES, 0, this.quad.n);
  },
  // first-person weapon: own projection, cleared depth
  beginViewModel(fov) {
    const gl = this.gl; gl.clear(gl.DEPTH_BUFFER_BIT);
    const proj = M4.persp(fov * PI / 180, this.w / this.h, 0.01, 10);
    const cam = this.cam;
    gl.uniformMatrix4fv(this.U.uVP, false, M4.mul(proj, M4.view(cam.x, cam.y, cam.z, cam.yaw, cam.pitch, cam.roll || 0)));
  },
  end(fx) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.post);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    const a = gl.getAttribLocation(this.post, 'aP');
    for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(this.PU.uS, 0);
    gl.uniform1f(this.PU.uTime, this.time % 100); gl.uniform1f(this.PU.uFilter, SET().filter ? 1 : 0);
    gl.uniform4fv(this.PU.uFlash, fx.flash); gl.uniform2f(this.PU.uRes, this.w, this.h); gl.uniform1f(this.PU.uHurt, fx.hurt); gl.uniform1f(this.PU.uBlack, fx.black);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.bound = null;
  }
};

// Builds static geometry: interleaved P(3) N(3) U(2) T(2) C(3)
class MeshBuilder {
  constructor() { this.v = []; }
  tri(a, b, c, n, ua, ub, uc, tile, col) {
    const tx = tile % ATLAS_N, ty = Math.floor(tile / ATLAS_N);
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], tx, ty, col[0], col[1], col[2]);
  }
  face(p0, p1, p2, p3, n, uw, uh, tile, col) { // quad p0..p3 counter-clockwise seen from outside
    this.tri(p0, p1, p2, n, [0, uh], [uw, uh], [uw, 0], tile, col);
    this.tri(p0, p2, p3, n, [0, uh], [uw, 0], [0, 0], tile, col);
  }
  // axis-aligned box; texScale = metres per texture repeat (or `unit` true = one repeat per face)
  box(x0, y0, z0, x1, y1, z1, tile, col = [1, 1, 1], texScale = 2, unit = false, faces = null, topTile = null) {
    const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, k = unit ? null : 1 / texScale;
    const U = (a) => unit ? 1 : Math.max(0.25, a * k);
    const F = faces || { px: 1, nx: 1, py: 1, ny: 1, pz: 1, nz: 1 };
    const sh = s => [col[0] * s, col[1] * s, col[2] * s];
    if (F.pz) this.face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], U(sx), U(sy), tile, sh(0.92));
    if (F.nz) this.face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], U(sx), U(sy), tile, sh(0.85));
    if (F.px) this.face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], U(sz), U(sy), tile, sh(0.88));
    if (F.nx) this.face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], U(sz), U(sy), tile, sh(0.8));
    if (F.py) this.face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], U(sx), U(sz), topTile == null ? tile : topTile, sh(1));
    if (F.ny) this.face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], U(sx), U(sz), tile, sh(0.6));
  }
  // n-sided shape spun around Y. prof = [[y, radius], ...] from bottom to top; flat-shaded like a PS2 model
  lathe(prof, n = 8) {
    const ang = i => (i + 0.5) / n * TAU, k = 1 / Math.cos(PI / n); // so flat sides sit at the given radius
    const P = (r, y, i) => [Math.sin(ang(i)) * r * k, y, Math.cos(ang(i)) * r * k];
    const col = [1, 1, 1];
    for (let j = 0; j < prof.length - 1; j++) {
      const [y0, r0] = prof[j], [y1, r1] = prof[j + 1];
      for (let i = 0; i < n; i++) {
        const a = P(r0, y0, i), b = P(r0, y0, i + 1), c = P(r1, y1, i + 1), d = P(r1, y1, i);
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
        let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...nn) || 1; nn = nn.map(v => v / l);
        if (Math.hypot(e1[0], e1[2]) < 1e-6) { const cc = P(r1, y1, i + 0.5); nn = [cc[0], 0.5, cc[2]]; }
        const u0 = (i + 0.5) / n, u1 = (i + 1.5) / n, v0 = 0.5 - y0, v1 = 0.5 - y1, sh = 0.85 + 0.15 * Math.max(0, nn[1]);
        this.tri(a, b, c, nn, [u0, v0], [u1, v0], [u1, v1], 0, [sh, sh, sh]);
        this.tri(a, c, d, nn, [u0, v0], [u1, v1], [u0, v1], 0, [sh, sh, sh]);
      }
    }
    const capB = prof[0], capT = prof[prof.length - 1];
    for (let i = 0; i < n; i++) {
      if (capT[1] > 0.001) this.tri([0, capT[0], 0], P(capT[1], capT[0], i), P(capT[1], capT[0], i + 1), [0, 1, 0], [0.5, 0.02], [(i + 0.5) / n, 0.02], [(i + 1.5) / n, 0.02], 0, col);
      if (capB[1] > 0.001) this.tri([0, capB[0], 0], P(capB[1], capB[0], i + 1), P(capB[1], capB[0], i), [0, -1, 0], [0.5, 0.97], [(i + 1.5) / n, 0.97], [(i + 0.5) / n, 0.97], 0, [0.6, 0.6, 0.6]);
    }
  }
  latheAt(prof, n, cx, cy, cz, sx, sy, sz, tile, col = [1, 1, 1]) {
    const t = new MeshBuilder(); t.lathe(prof, n); const tx = tile % ATLAS_N, ty = Math.floor(tile / ATLAS_N);
    for (let i = 0; i < t.v.length; i += 13) { const v = t.v.slice(i, i + 13); v[0] = cx + v[0] * sx; v[1] = cy + v[1] * sy; v[2] = cz + v[2] * sz; v[6] *= Math.max(1, sx * 2); v[7] *= Math.max(1, sy / 2); v[8] = tx; v[9] = ty; v[10] *= col[0]; v[11] *= col[1]; v[12] *= col[2]; this.v.push(...v); }
  }
  quad(tile, col) { this.face([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0, 0, 1], 1, 1, tile, col); }
  // a sloped roof / ramp along X rising toward +X? generic: four corners given
  slope(a, b, c, d, tile, col, uw = 2, uh = 2) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    this.face(a, b, c, d, n, uw, uh, tile, col);
  }
  upload() {
    const gl = GL.gl, buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW);
    return { buf, n: this.v.length / 13 };
  }
}
