// ================= CORE: maths, save data, settings, audio =================
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

const M4 = {
  ident() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; },
  T(x, y, z) { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
  S(x, y = x, z = x) { const m = M4.ident(); m[0] = x; m[5] = y; m[10] = z; return m; },
  RX(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
  RY(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
  RZ(a) { const m = M4.ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
  chain(...ms) { let o = ms[0]; for (let i = 1; i < ms.length; i++) o = M4.mul(o, ms[i]); return o; },
  apply(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; },
  // camera view from position + yaw + pitch (yaw 0 looks toward -Z)
  view(x, y, z, yaw, pitch, roll = 0) { return M4.chain(M4.RZ(-roll), M4.RX(-pitch), M4.RY(-yaw), M4.T(-x, -y, -z)); },
  lookAt(e, t) { const dx = t[0] - e[0], dy = t[1] - e[1], dz = t[2] - e[2]; const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)); return { yaw, pitch }; }
};
// direction vector for yaw/pitch
const dirOf = (yaw, pitch) => [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];

// ---------- save data (trophies, progress, settings) ----------
const SAVE_KEY = 'callOfTony.save.v1';
const Save = {
  data: null,
  defaults() {
    return {
      trophies: {}, gold: {}, progress: { act: 1, mission: 0, campDone: {} },
      settings: { master: 0.8, sfx: 1, ambience: 0.7, sens: 1, invert: false, fov: 70, quality: 1, filter: true, subtitles: true, aimAssist: true, difficulty: 1, shake: 1, touchSize: 1, outlines: true },
      stats: { kills: 0, headshots: 0, deaths: 0 }
    };
  },
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; }
    const def = this.defaults();
    if (!d) d = def;
    for (const k in def) if (d[k] === undefined) d[k] = def[k];
    for (const k in def.settings) if (d.settings[k] === undefined) d.settings[k] = def.settings[k];
    for (const k in def.progress) if (d.progress[k] === undefined) d.progress[k] = def.progress[k];
    this.data = d; return d;
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { } }
};
Save.load();
const SET = () => Save.data.settings;

// ---------- audio: everything is synthesised, no sound files ----------
const Audio = {
  ctx: null, master: null, sfx: null, amb: null, noiseBuf: null, ambNodes: [],
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.muffle = this.ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000;
      this.comp = this.ctx.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
      this.master.connect(this.muffle); this.muffle.connect(this.comp); this.comp.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain(); this.sfx.connect(this.master);
      this.amb = this.ctx.createGain(); this.amb.connect(this.master);
      const len = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b; this.applyVolumes();
    } catch (e) { this.ctx = null; }
  },
  applyVolumes() { if (!this.ctx) return; const s = SET(); this.master.gain.value = s.master; this.sfx.gain.value = s.sfx; this.amb.gain.value = s.ambience * 0.6; },
  // distance attenuation for a world position
  att(pos) { if (!pos || !World.player) return 1; const d = dist3(pos, World.player.eye()); return clamp(1.2 / (1 + d * 0.08), 0, 1); },
  noise(dur, freq, q, vol, type = 'lowpass', pos = null, decay = 0.9, dest = null) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, v = vol * this.att(pos); if (v < 0.005) return;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rand(0.8, 1.2);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur * decay + 0.01);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },
  tone(freq, dur, vol, type = 'sine', slide = 0, pos = null, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay, v = vol * this.att(pos); if (v < 0.005) return;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + dur + 0.05);
  },
  shot(kind, pos) {
    // layered: a sharp crack, a body, a low punch and a long outdoor echo
    const k = { ar: [2600, 0.55, 0.16, 1], smg: [3200, 0.45, 0.11, 0.8], shotgun: [1600, 0.8, 0.28, 1.4], pistol: [3000, 0.42, 0.12, 0.7], lmg: [2400, 0.6, 0.17, 1.1], enemy: [2100, 0.5, 0.16, 0.9], tank: [300, 1, 1.4, 2] }[kind] || [2400, 0.5, 0.18, 1];
    const p = rand(0.93, 1.07);
    this.noise(0.035, 5200 * p, 0.8, k[1] * 0.9, 'highpass', pos, 0.5);                 // crack
    this.noise(k[2], k[0] * p, 0.7, k[1], 'lowpass', pos);                               // body
    this.tone(kind === 'tank' ? 55 : 95 * p, k[2] * 1.1, k[1] * 0.95 * k[3], 'sine', -55, pos); // punch
    this.tone(kind === 'tank' ? 40 : 160 * p, 0.06, k[1] * 0.4, 'square', -90, pos);
    this.noise(k[2] * 5, 520, 0.45, k[1] * 0.16 * k[3], 'bandpass', pos, 0.98);         // echo tail
  },
  setMuffle(f) { if (this.muffle) this.muffle.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08); },
  heartbeat(vol) { this.tone(55, 0.12, vol, 'sine', -20); this.tone(50, 0.12, vol * 0.8, 'sine', -20, null, 0.16); },
  tinnitus(level) {
    if (!this.ctx || level < 0.1) return; const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.frequency.value = 3400 + rand(-200, 200); const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * level, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.5 * level + 0.4);
    o.connect(g); g.connect(this.comp || this.ctx.destination); o.start(t); o.stop(t + 3.2);
  },
  shell() { this.tone(rand(3200, 4200), 0.05, 0.035, 'triangle', 0, null, rand(0.25, 0.45)); },
  kill() { this.tone(900, 0.06, 0.2, 'square', -400); this.noise(0.08, 300, 1, 0.25, 'lowpass'); },
  boom(pos, big = 1) { this.noise(1.6 * big, 380, 0.6, 0.9 * big, 'lowpass', pos, 0.95); this.tone(55, 1.1 * big, 0.9 * big, 'sine', -30, pos); this.noise(0.25, 3000, 0.5, 0.4 * big, 'lowpass', pos); },
  distantBoom() { this.noise(2.2, 160, 0.8, 0.35, 'lowpass', null, 0.97); this.tone(40, 1.6, 0.25, 'sine', -15); },
  click() { this.tone(1800, 0.03, 0.15, 'square'); },
  reload(step) { this.noise(0.06, step ? 2500 : 1400, 4, 0.35, 'bandpass'); this.tone(step ? 900 : 500, 0.04, 0.12, 'square'); },
  empty() { this.tone(2200, 0.02, 0.2, 'square'); },
  hit() { this.tone(1400, 0.05, 0.18, 'square', -600); },
  hurt() { this.noise(0.25, 500, 1, 0.4, 'lowpass'); this.tone(120, 0.2, 0.25, 'sawtooth', -60); },
  step(pos, soft) { this.noise(0.07, soft ? 500 : 900, 1.2, soft ? 0.06 : 0.12, 'lowpass', pos); },
  radio() { this.noise(0.12, 2500, 3, 0.12, 'bandpass'); this.tone(1200, 0.06, 0.08, 'square', 0, null, 0.02); },
  ui() { this.tone(660, 0.05, 0.12, 'square'); this.tone(990, 0.06, 0.08, 'square', 0, null, 0.04); },
  trophy() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.35, 0.16, 'triangle', 0, null, i * 0.09)); },
  rip() { this.noise(0.35, 3500, 0.8, 0.4, 'highpass'); this.noise(0.25, 1200, 1, 0.3, 'bandpass'); },
  pickup() { this.tone(880, 0.08, 0.15, 'square'); this.tone(1320, 0.12, 0.12, 'square', 0, null, 0.07); },
  // looping ambience: wind (+ crickets at night)
  startAmbience(kind) {
    this.stopAmbience(); if (!this.ctx) return; const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'indoor' ? 180 : 420;
    const g = c.createGain(); g.gain.value = kind === 'indoor' ? 0.25 : 0.5;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.13; const lg = c.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    s.connect(f); f.connect(g); g.connect(this.amb); s.start();
    this.ambNodes.push(s, lfo);
    if (kind === 'rain') {
      const r = c.createBufferSource(); r.buffer = this.noiseBuf; r.loop = true; const rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1800;
      const rg = c.createGain(); rg.gain.value = 0.35; r.connect(rf); rf.connect(rg); rg.connect(this.amb); r.start(); this.ambNodes.push(r);
    }
    if (kind === 'night') {
      const o = c.createOscillator(); o.frequency.value = 4400; const cg = c.createGain(); cg.gain.value = 0;
      const tr = c.createOscillator(); tr.type = 'square'; tr.frequency.value = 22; const tg = c.createGain(); tg.gain.value = 0.012;
      tr.connect(tg); tg.connect(cg.gain); o.connect(cg); cg.connect(this.amb); o.start(); tr.start(); this.ambNodes.push(o, tr);
    }
  },
  stopAmbience() { for (const n of this.ambNodes) try { n.stop(); } catch (e) { } this.ambNodes = []; }
};

// ---------- input: keyboard + mouse, touch and gamepad ----------
const Input = {
  keys: {}, pressed: {}, mouse: { dx: 0, dy: 0, left: false, right: false, leftPressed: false }, locked: false,
  touch: false, gp: null, gpPrev: {},
  // virtual controls filled from touch / gamepad each frame
  v: { mx: 0, my: 0, lx: 0, ly: 0, fire: false, aim: false, sprint: false },
  init(cv) {
    addEventListener('keydown', e => {
      if (!this.keys[e.code]) this.pressed[e.code] = true; this.keys[e.code] = true; Audio.init();
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; this.mouse.left = this.mouse.right = false; });
    cv.addEventListener('mousedown', e => {
      Audio.init(); if (this.touch) return;
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) this.mouse.right = true;
      UI.click(e.clientX, e.clientY);
      if (Game.state === 'play' && !this.locked && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } }
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.mouse.left = false; if (e.button === 2) this.mouse.right = false; });
    addEventListener('mousemove', e => {
      UI.mx = e.clientX; UI.my = e.clientY;
      // browsers sometimes report one giant jump when the mouse is captured or released: ignore it
      if (Math.abs(e.movementX) > 220 || Math.abs(e.movementY) > 220 || performance.now() - (this.lockAt || 0) < 120) return;
      if (this.locked || (e.buttons && !this.touch && typeof Game !== 'undefined' && Game.state === 'play')) { this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; }
    });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { if (Game.state === 'play') this.pressed.Wheel = true; UI.wheel(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked; this.locked = document.pointerLockElement === cv; this.lockAt = performance.now();
      if (was && !this.locked && Game.state === 'play' && !this.touch) Game.pause();
    });
    Touch.init(cv);
  },
  key(c) { return !!this.keys[c]; },
  hit(c) { return !!this.pressed[c]; },
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    this.gp = gp; if (!gp) return;
    const dz = v => Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
    this.v.lx += dz(gp.axes[0] || 0); this.v.ly += dz(gp.axes[1] || 0);
    const rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
    this.v.mx += rx * Math.abs(rx) * 14; this.v.my += ry * Math.abs(ry) * 10;
    if (b(7)) this.v.fire = true; if (b(6)) this.v.aim = true; if (b(10)) this.v.sprint = true;
    const map = { 0: 'Space', 1: 'KeyC', 2: 'KeyR', 3: 'KeyQ', 5: 'KeyG', 4: 'KeyF', 9: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 11: 'KeyV' };
    for (const i in map) { const now = b(+i); if (now && !this.gpPrev[i]) { this.pressed[map[i]] = true; if (+i === 2) this.pressed.UseAlt = true; if (+i === 0) this.pressed.Confirm = true; if (+i === 1) this.pressed.Back = true; } this.gpPrev[i] = now; }
    if (Math.abs(gp.axes[1] || 0) > 0.6) { const d = (gp.axes[1] > 0) ? 'ArrowDown' : 'ArrowUp'; if (!this.gpPrev.ax) this.pressed[d] = true; this.gpPrev.ax = true; } else this.gpPrev.ax = false;
    UI.usingPad = true;
  },
  endFrame() { this.pressed = {}; this.mouse.dx = this.mouse.dy = 0; this.mouse.leftPressed = false; this.v = { mx: 0, my: 0, lx: 0, ly: 0, fire: false, aim: false, sprint: false }; }
};
