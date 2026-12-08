// ================= GAME: states, levels, scripting, trophies =================
const Levels = {};
const Game = {
  state: 'title', gen: 0, testActive: false, test: { god: true, ammo: false, speed: 1, fastTalk: false, fps: true, campMission: null }, fps: 60, level: null, levelId: null, cp: 0, cutscene: false, cam: null, marker: null, objExtra: '',
  black: 1, blackTarget: 0, letterbox: 0, interactables: [], waits: [], alertAll: false, god: false, walkOnly: false, noGrenades: false,
  stats: null, card: null, deathT: 0, titleT: 0, flags: {},
  get player() { return World.player; },
  // ---------- script helpers (async, tied to the current level run) ----------
  wait(sec) { const g = this.gen; return new Promise(res => this.waits.push({ t: sec, res, g, kind: 't' })); },
  until(fn) { const g = this.gen; return new Promise(res => this.waits.push({ fn, res, g, kind: 'f' })); },
  async say(who, text, dur, col) { const g = this.gen; await UI.say(who, text, dur, col); if (g !== this.gen) await new Promise(() => { }); },
  objective(text, pos) { UI.setObjective(text); this.marker = pos || null; },
  fade(to, speed = 1.5) { this.blackTarget = to; this.fadeSpeed = speed; return this.until(() => Math.abs(this.black - to) < 0.01); },
  checkpoint(n) { this.cp = n; Save.data.progress.cp = { level: this.levelId, n }; Save.write(); UI.toast('Checkpoint', null, '#cfc8b0', 1.6); },
  tickWaits(dt) {
    const keep = [];
    for (const w of this.waits) {
      if (w.g !== this.gen) continue; // stale script: drop (never resolves)
      if (w.kind === 't') { w.t -= dt; if (w.t <= 0) w.res(); else keep.push(w); }
      else { let ok = false; try { ok = w.fn(); } catch (e) { ok = false; } if (ok) w.res(); else keep.push(w); }
    }
    this.waits = keep;
  },
  // ---------- interaction ----------
  addInteract(o) { // { pos, r, label, use(), enabled, secret }
    const it = Object.assign({ r: 2, enabled: true }, o); this.interactables.push(it); return it;
  },
  tryInteract() {
    const pl = World.player; UI.prompt = null; if (!pl || this.cutscene) return false;
    const e = pl.eye(), f = dirOf(pl.yaw, pl.pitch); let best = null, bs = -1;
    for (const it of this.interactables) {
      if (!it.enabled) continue; const p = typeof it.pos === 'function' ? it.pos() : it.pos;
      const d = dist3(e, p); if (d > it.r) continue;
      const v = [(p[0] - e[0]) / d, (p[1] - e[1]) / d, (p[2] - e[2]) / d], dot = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
      if (dot < (it.wide ? 0.55 : 0.8) && d > 0.9) continue;
      const sc = dot - d * 0.05; if (sc > bs) { bs = sc; best = it; }
    }
    if (!best) return false;
    UI.prompt = typeof best.label === 'function' ? best.label() : best.label;
    if (Input.hit('KeyE') || Input.hit('UseAlt') || Input.hit('KeyF')) { best.use(best); return true; }
    return false;
  },
  // ---------- shooting ----------
  shoot(o, d, range, dmg, src) {
    const st = World.rayStatic(o, d, range); let best = st.t, actor = null, head = false;
    for (const a of World.actors) {
      if (a.dead) continue; if (src === World.player && a.team !== 'enemy') continue; if (src && src.team && a.team === src.team) continue;
      const h = a.rayHit(o, d, best); if (h && h.t < best) { best = h.t; actor = a; head = h.head; }
    }
    const p = [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best];
    for (const t of this.targets || []) if (t.hit && t.hit(o, d, best)) return { t: best, actor: null };
    if (actor) {
      const fall = best > 40 ? 0.75 : 1;
      actor.damage(dmg * fall * (head ? 3 : 1), src, head, o);
      if (head && actor.dead && src === World.player) UI.hitMarker = 0.3;
      return { t: best, actor };
    }
    if (st.s) World.impact(p, d.map(v => -v));
    return { t: best, actor: null };
  },
  onKill(a, head) {
    UI.killMarker = 0.4; Audio.kill();
    if (this.level && this.level.onKill) this.level.onKill(a, head);
  },
  // ---------- trophies & collectables ----------
  trophy(id) {
    if (this.testActive) { UI.toast('Trophy: ' + ((TROPHIES.find(t => t.id === id) || {}).name || id), 'Not saved in test mode', '#7fe07f', 2.5); return; }
    const T = TROPHIES.find(t => t.id === id); if (!T || Save.data.trophies[id]) return;
    Save.data.trophies[id] = Date.now(); Save.write(); Audio.trophy();
    UI.toast(T.name, 'Trophy unlocked • ' + T.tier.toUpperCase(), TIER_COL[T.tier], 4.5);
    if (Save.data.trophies.patch && Save.data.trophies.photo && id !== 'houston') setTimeout(() => this.trophy('houston'), 2500);
  },
  goldCount() { return Object.keys(Save.data.gold).length; },
  collectGold(key) {
    if (this.testActive) { UI.toast('Gold controller', 'Not saved in test mode', '#7fe07f', 2); return; }
    if (Save.data.gold[key]) return; Save.data.gold[key] = 1; Save.write(); Audio.pickup();
    UI.toast('Gold controller found', `${this.goldCount()} / ${GOLD_TOTAL}`, '#f0c540', 3);
    if (this.goldCount() >= GOLD_TOTAL) this.trophy('gold');
  },
  // a spinning gold controller pickup
  placeGold(key, x, y, z) {
    if (Save.data.gold[key]) return;
    const d = { p: [x, y, z], got: false, draw() { if (this.got) return; const t = World.time; const b = M4.chain(M4.T(this.p[0], this.p[1] + Math.sin(t * 2) * 0.05, this.p[2]), M4.RY(t * 1.5)); GL.box(M4.chain(b, M4.S(0.26, 0.07, 0.15)), TILE.controller, [1, 1, 1], [1, 1], 0.6); GL.box(M4.chain(b, M4.T(-0.1, -0.02, 0.06), M4.S(0.08, 0.06, 0.1)), TILE.gold, [1, 1, 1], [1, 1], 0.6); GL.box(M4.chain(b, M4.T(0.1, -0.02, 0.06), M4.S(0.08, 0.06, 0.1)), TILE.gold, [1, 1, 1], [1, 1], 0.6); } };
    World.dyn.push(d); World.addLight([x, y + 0.3, z], [0.5, 0.4, 0.1], 2);
    const it = this.addInteract({ pos: [x, y, z], r: 1.8, label: 'Pick up gold controller', wide: true, use: () => { d.got = true; it.enabled = false; this.collectGold(key); } });
  },
  // ---------- level flow ----------
  load(id, cp = 0) {
    this.gen++; this.waits = []; this.interactables = []; this.targets = []; this.marker = null; this.objExtra = ''; this.cutscene = false; this.cam = null;
    this.alertAll = false; this.walkOnly = false; this.noGrenades = false; this.flags = {}; this.letterbox = 0; this.canDismount = false;
    UI.clearMessages(); UI.setObjective(''); UI.objFlash = 0; UI.prompt = null;
    const L = Levels[id]; this.level = L; this.levelId = id; this.cp = cp;
    World.reset(L.env()); L.build(); World.build(); Audio.setMuffle(20000); this.nextNade = 0;
    const sp = L.spawn(cp); World.player = new Player(sp[0], sp[1], sp[2], sp[3] || 0);
    World.player.look = L.playerLook ? L.playerLook() : LOOKS.tony(false);
    if (L.loadout) L.loadout(World.player);
    Audio.startAmbience(L.ambience || 'day');
    this.stats = { t0: performance.now(), kills0: 0 };
    this.state = 'play'; this.black = 1; this.blackTarget = 0;
    const g = this.gen;
    Promise.resolve().then(() => L.script(cp, g)).catch(e => console.error(e));
  },
  restartCheckpoint() { this.load(this.levelId, this.cp); },
  slowmo(sec) { this.slowUntil = performance.now() + sec * 1000; this.slowWas = true; Audio.setMuffle(900); Audio.tone(500, 0.6, 0.25, 'sine', -380); },
  testKillAll() { for (const a of World.actors) if (a.team === 'enemy' && !a.dead) a.damage(9999, World.player, false); },
  testTeleport() { const m = this.marker && (this.marker.p || this.marker); if (!m || !World.player) return; World.player.pos = [m[0] + 1.2, Math.max(0, m[1] - 1), m[2] + 1.2]; World.player.vel = [0, 0, 0]; },
  onPlayerDeath() {
    Save.data.stats.deaths++; Save.write();
    this.deathT = 0; this.state = 'dead'; this.deathQuote = pick(DEATH_QUOTES);
    if (document.exitPointerLock) document.exitPointerLock();
  },
  pause() {
    if (this.state !== 'play') return; this.state = 'pause'; if (document.exitPointerLock && Input.locked) document.exitPointerLock();
    UI.openMenu(Menus.pause());
  },
  resume() { this.state = 'play'; UI.menu = null; },
  // a full-screen text card (act titles, interrogation)
  showCard(lines, opts = {}) {
    return new Promise(res => { this.card = { lines, t: 0, res, min: opts.min || 2.5, auto: opts.auto || 0, big: !!opts.big, sub: opts.sub, prev: this.state }; this.state = 'card'; });
  },
  missionComplete(info) {
    return new Promise(res => {
      const pl = World.player; const secs = Math.round((performance.now() - this.stats.t0) / 1000);
      this.complete = { info, t: 0, res, rows: [['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`], ['Kills', pl.kills], ['Headshots', pl.headshots], ['Accuracy', pl.shots ? Math.round(pl.hits / pl.shots * 100) + '%' : '-'], ['Difficulty', DIFF[SET().difficulty].name]] };
      this.state = 'complete'; if (document.exitPointerLock && Input.locked) document.exitPointerLock();
    });
  },
  // ---------- per-frame ----------
  update(dt) {
    Input.pollGamepad(); Touch.feed();
    if (dt > 0) this.fps = lerp(this.fps, 1 / Math.max(0.001, dt / (this.timeScale || 1)), 0.05);
    this.god = this.testActive && this.test.god; this.timeScale = (this.testActive ? this.test.speed : 1) * (performance.now() < (this.slowUntil || 0) ? 0.3 : 1);
    if (this.slowWas && performance.now() >= (this.slowUntil || 0)) { this.slowWas = false; Audio.setMuffle(20000); Audio.tone(200, 0.4, 0.2, 'sine', 300); }
    // fades
    if (this.black !== this.blackTarget) { const sp = (this.fadeSpeed || 1.5) * dt; this.black += clamp(this.blackTarget - this.black, -sp, sp); }
    if (this.state === 'title') { this.titleT += dt; World.update(dt * 0.5); UI.menuInput(); }
    else if (this.state === 'play') {
      if (Input.hit('Escape') || Input.hit('KeyP')) { this.pause(); return; }
      World.player.update(dt); if (World.player.locked || this.cutscene) UI.prompt = null; World.update(dt); this.tickWaits(dt); UI.update(dt);
      this.letterbox = clamp(this.letterbox + (this.cutscene ? 1 : -1) * dt * 3, 0, 1);
      if (this.level && this.level.update) this.level.update(dt);
    } else if (this.state === 'pause') { UI.menuInput(); }
    else if (this.state === 'card') {
      const c = this.card; c.t += dt; this.tickWaits(dt);
      if ((c.auto && c.t > c.auto) || (c.t > c.min && (Input.hit('Enter') || Input.hit('Space') || Input.hit('Confirm') || Input.mouse.leftPressed || Input.hit('KeyE')))) { this.state = c.prev === 'card' ? 'play' : (c.prev || 'play'); this.card = null; c.res(); }
    } else if (this.state === 'dead') {
      this.deathT += dt; World.update(dt * 0.4); UI.update(dt);
      if (this.deathT > 2 && (Input.hit('Enter') || Input.hit('Space') || Input.hit('Confirm') || Input.mouse.leftPressed || Input.hit('KeyE'))) this.restartCheckpoint();
    } else if (this.state === 'complete') {
      this.complete.t += dt; World.update(dt);
      if (this.complete.t > 2.5 && (Input.hit('Enter') || Input.hit('Space') || Input.hit('Confirm') || Input.mouse.leftPressed || Input.hit('KeyE'))) { const c = this.complete; this.complete = null; this.state = 'play'; c.res(); }
    }
  },
  camera() {
    if (this.cam) { const c = this.cam; return { x: c.p[0], y: c.p[1], z: c.p[2], yaw: c.yaw, pitch: c.pitch, roll: c.roll || 0, fov: c.fov || SET().fov }; }
    const pl = World.player; if (!pl) return { x: 0, y: 2, z: 0, yaw: 0, pitch: 0, fov: 70 };
    const e = pl.eye(), sh = World.shake * SET().shake;
    const deadRoll = this.state === 'dead' ? Math.min(1, this.deathT) : 0;
    return {
      x: e[0] + rand(-1, 1) * sh * 0.06, y: e[1] + rand(-1, 1) * sh * 0.06 - deadRoll * 1.2, z: e[2],
      yaw: pl.yaw + rand(-1, 1) * pl.camKick * 0.08, pitch: pl.pitch + pl.camKick + rand(-1, 1) * sh * 0.015, roll: Math.sin(pl.bob) * 0.006 + deadRoll * 0.8 + rand(-1, 1) * sh * 0.01 + pl.tilt + (pl.slideT > 0 ? 0.05 : 0),
      fov: SET().fov * lerp(1, pl.W.adsFov, pl.ads) * (pl.sprinting ? 1.06 : 1) * (pl.slideT > 0 ? 1.08 : 1)
    };
  },
  render(dt) {
    GL.time += dt;
    if (!World.mesh) { const gl = GL.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    else {
      const cam = this.state === 'title' ? Menus.titleCam(this.titleT) : this.camera();
      World.draw(cam);
      if (this.state !== 'title' && World.player && this.state !== 'dead') World.player.drawViewModel();
      const pl = World.player, hurt = pl && this.state !== 'title' ? clamp((100 - pl.hp) / 70, 0, 1) * (pl.dead ? 1 : 1) : 0;
      GL.end({ flash: World.flash, hurt, black: this.black });
    }
    // HUD layer
    const g = UI.g; g.setTransform(UI.dpr, 0, 0, UI.dpr, 0, 0); g.clearRect(0, 0, UI.W, UI.H);
    if (!GL.ok) { UI.text('WebGL is not available on this device.', UI.W / 2, UI.H / 2, UI.font(20), '#fff', 'center'); return; }
    if (this.state === 'play' || this.state === 'pause' || this.state === 'dead' || this.state === 'complete') UI.drawHUD(dt);
    if (this.state === 'title' || this.state === 'pause') UI.drawMenu();
    if (this.state === 'card') this.drawCard();
    if (this.state === 'dead') this.drawDead();
    if (this.state === 'complete') this.drawComplete();
    if (this.state === 'title' && UI.toasts.length) { UI.update(dt); UI.drawHUD(dt); }
  },
  drawCard() {
    const c = this.card, g = UI.g, s = UI.s, W = UI.W, H = UI.H; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const a = clamp(c.t * 1.5, 0, 1); g.globalAlpha = a;
    if (c.big) {
      UI.text(c.lines[0], W / 2, H / 2 - 30 * s, UI.hfont(60), '#f2eedf', 'center');
      if (c.lines[1]) UI.text(c.lines[1], W / 2, H / 2 + 34 * s, UI.font(20), '#c8102e', 'center');
      if (c.lines[2]) UI.text(c.lines[2], W / 2, H / 2 + 70 * s, UI.font(15), '#b8b2a0', 'center');
    } else {
      let y = H / 2 - c.lines.length * 18 * s;
      c.lines.forEach((l, i) => {
        const shown = Math.floor(clamp((c.t - i * 1.4) * 30, 0, l.text.length));
        UI.text(l.text.slice(0, shown), W / 2, y, UI.font(20, 'bold', 'Arial, sans-serif'), l.col || '#e8e2cc', 'center'); y += 38 * s;
      });
    }
    g.globalAlpha = 1;
    if (c.t > c.min && !c.auto) UI.text(Input.touch ? 'Tap to continue' : UI.usingPad ? 'Press A' : 'Click or press Enter', W / 2, H - 50 * s, UI.font(14), '#8d887a', 'center');
  },
  drawDead() {
    const g = UI.g, s = UI.s, W = UI.W, H = UI.H, a = clamp(this.deathT - 0.6, 0, 0.75);
    g.fillStyle = `rgba(30,0,0,${a})`; g.fillRect(0, 0, W, H);
    if (this.deathT > 1) {
      UI.text('YOU DIED', W / 2, H * 0.38, UI.hfont(56), '#c8102e', 'center');
      const lines = UI.wrap(this.deathQuote, 700 * s, UI.font(17, 'italic', 'Georgia, serif'));
      lines.forEach((l, i) => UI.text(l, W / 2, H * 0.5 + i * 26 * s, UI.font(17, 'italic', 'Georgia, serif'), '#d8d2bc', 'center'));
      if (this.deathT > 2) UI.text(Input.touch ? 'Tap to restart from checkpoint' : 'Press Enter or click to restart from checkpoint', W / 2, H * 0.78, UI.font(15), '#b8b2a0', 'center');
    }
  },
  drawComplete() {
    const c = this.complete, g = UI.g, s = UI.s, W = UI.W, H = UI.H; g.fillStyle = `rgba(0,0,0,${clamp(c.t, 0, 0.8)})`; g.fillRect(0, 0, W, H);
    UI.text('MISSION COMPLETE', W / 2, H * 0.22, UI.hfont(54), '#f2eedf', 'center');
    UI.text(c.info, W / 2, H * 0.3, UI.font(18), '#c8102e', 'center');
    c.rows.forEach((r, i) => { if (c.t < 0.4 + i * 0.25) return; UI.text(r[0], W / 2 - 160 * s, H * 0.42 + i * 36 * s, UI.font(19), '#cfc8b0'); UI.text(String(r[1]), W / 2 + 160 * s, H * 0.42 + i * 36 * s, UI.font(19), '#f2c94c', 'right'); });
    if (c.t > 2.5) UI.text(Input.touch ? 'Tap to continue' : 'Press Enter or click to continue', W / 2, H * 0.85, UI.font(15), '#8d887a', 'center');
  }
};

const DEATH_QUOTES = [
  '"The Poles are a people who know how to die." — old saying, never said by anyone with a choice',
  '"For our freedom and yours." — Polish soldiers’ motto, 19th century',
  '"In war, truth is the first casualty." — Aeschylus',
  '"Only the dead have seen the end of war." — attributed to Plato',
  '"Tony doesn’t die. Tony respawns." — Tony'
];

// ---------- helpers used by the level scripts ----------
const wait = s => Game.wait(s);
const until = f => Game.until(f);
const say = (w, t, d, c) => Game.say(w, t, d, c);
const near = (p, r) => World.player && dist2(World.player.pos[0], World.player.pos[2], p[0], p[2]) < r;
const COL = { tony: '#9fd0ff', marek: '#f2d27a', kuba: '#ffb070', ola: '#c8e6a0', damian: '#d0b0ff', kapitan: '#ff8a7a', radio: '#a0e0e0', tv: '#e0e0e0', enemy: '#ff6a50', halina: '#ff9a6a', rebel: '#e8a8a8' };
