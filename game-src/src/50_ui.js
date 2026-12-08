// ================= UI: HUD, subtitles, trophies, menus =================
const TROPHIES = [
  { id: 'border', name: 'Border Watch', desc: 'Complete Mission 1: Border Watch.', tier: 'bronze' },
  { id: 'range', name: 'Range Day', desc: 'Hit all 10 targets on the base range in under 20 seconds.', tier: 'bronze' },
  { id: 'news', name: 'Breaking News', desc: 'Watch the whole news broadcast in the mess hall.', tier: 'bronze' },
  { id: 'bigos', name: "Bear's Bigos", desc: "Get a second helping of Marek's bigos.", tier: 'bronze' },
  { id: 'headhunter', name: 'Headhunter', desc: 'Get 5 headshots in Border Watch.', tier: 'bronze' },
  { id: 'nade', name: 'Here, Catch', desc: 'Kill 3 enemies with one grenade.', tier: 'silver' },
  { id: 'harbour', name: 'Harbour of Fire', desc: 'Complete Mission 2: Harbour of Fire.', tier: 'bronze' },
  { id: 'heli', name: 'Not Today', desc: 'Shoot down the attack helicopter.', tier: 'silver' },
  { id: 'gunner', name: 'Hot Barrel', desc: 'Kill 25 enemies with the mounted machine gun.', tier: 'bronze' },
  { id: 'everyone', name: 'Nobody Left Behind', desc: 'Get every civilian from warehouse 3 onto the ferry.', tier: 'silver' },
  { id: 'cityfalls', name: 'The City Falls', desc: 'Complete Mission 3 and finish Act I.', tier: 'gold' },
  { id: 'windows', name: 'Window Shopping', desc: 'Kill 8 enemies on balconies in The City Falls.', tier: 'bronze' },
  { id: 'breach', name: 'Slow Motion', desc: 'Kill all four enemies in the caf\u00e9 before the slow motion ends.', tier: 'silver' },
  { id: 'gold', name: '10 Platinums', desc: 'Find all 10 hidden gold controllers.', tier: 'gold' },
  { id: 'veteran', name: 'Tony Never Dies', desc: 'Finish the campaign on Veteran.', tier: 'gold' },
  { id: 'patch', name: 'Wrong Uniform', desc: 'Find something that doesn’t belong in Tony’s locker.', tier: 'silver', hidden: true },
  { id: 'photo', name: 'It Was AI I Swear', desc: 'Find the photo and deal with it.', tier: 'silver', hidden: true },
  { id: 'houston', name: 'Houston, We Have a Problem', desc: 'Find both MASA secrets.', tier: 'gold', hidden: true }
];
const GOLD_TOTAL = 10;
const TIER_COL = { bronze: '#c8874a', silver: '#c8ccd4', gold: '#f0c540', platinum: '#bfe4ff' };

const UI = {
  cv: null, g: null, W: 0, H: 0, s: 1, dpr: 1, mx: 0, my: 0, usingPad: false,
  subs: [], hints: [], toasts: [], callouts: [], killMarker: 0, objective: '', objFlash: 0, prompt: null, hitMarker: 0, card: null, menu: null, buttons: [],
  init() { this.cv = document.getElementById('h'); this.g = this.cv.getContext('2d'); this.resize(); },
  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.W = innerWidth; this.H = innerHeight;
    this.cv.width = Math.floor(this.W * this.dpr); this.cv.height = Math.floor(this.H * this.dpr);
    this.s = Math.min(this.W / 1280, this.H / 720) * (Input.touch ? 1.15 : 1);
  },
  font(px, w = 'bold', fam = '"Courier New", Courier, monospace') { return `${w} ${Math.round(px * this.s)}px ${fam}`; },
  hfont(px) { return `${Math.round(px * this.s)}px Impact, "Arial Black", "Arial Narrow Bold", sans-serif`; },
  // ---------- messages ----------
  say(who, text, dur, col) {
    return new Promise(res => {
      const line = { who, text, dur: (dur || clamp(1.6 + text.length * 0.055, 2.2, 7)) * (Game.testActive && Game.test.fastTalk ? 0.3 : 1), t: 0, col: col || '#f2d27a', res };
      this.subs.push(line); if (who && who !== '') Audio.radio();
    });
  },
  callout(text) { this.callouts.push({ text, t: 0 }); if (this.callouts.length > 2) this.callouts.shift(); },
  hint(text, dur = 5) { this.hints = [{ text, t: 0, dur }]; },
  toast(text, sub, col = '#d8d2bc', dur = 3.2) { this.toasts.push({ text, sub, col, t: 0, dur }); },
  setObjective(text) { if (text && text !== this.objective) { this.objFlash = 3; Audio.ui(); } this.objective = text; },
  update(dt) {
    if (this.subs.length) { const s = this.subs[0]; s.t += dt; if (s.t >= s.dur) { this.subs.shift(); s.res(); if (this.subs.length && this.subs[0].who) Audio.radio(); } }
    for (const h of this.hints) h.t += dt; this.hints = this.hints.filter(h => h.t < h.dur);
    if (this.toasts.length) { this.toasts[0].t += dt; if (this.toasts[0].t > this.toasts[0].dur) this.toasts.shift(); }
    this.objFlash = Math.max(0, this.objFlash - dt); this.hitMarker = Math.max(0, this.hitMarker - dt); this.killMarker = Math.max(0, this.killMarker - dt);
    for (const c of this.callouts) c.t += dt; this.callouts = this.callouts.filter(c => c.t < 1.8);
  },
  clearMessages() { for (const s of this.subs) s.res(); this.subs = []; this.hints = []; },
  // ---------- drawing helpers ----------
  text(t, x, y, font, col = '#fff', align = 'left', shadow = true) {
    const g = this.g; g.font = font; g.textAlign = align; g.textBaseline = 'middle';
    if (shadow) { g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillText(t, x + 2 * this.s, y + 2 * this.s); }
    g.fillStyle = col; g.fillText(t, x, y);
  },
  wrap(t, maxW, font) {
    const g = this.g; g.font = font; const words = t.split(' '), lines = []; let cur = '';
    for (const w of words) { const test = cur ? cur + ' ' + w : w; if (g.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; }
    if (cur) lines.push(cur); return lines;
  },
  panel(x, y, w, h, a = 0.6) { const g = this.g; g.fillStyle = `rgba(10,12,8,${a})`; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(200,190,150,0.25)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); },
  // ---------- HUD ----------
  drawHUD(dt) {
    const g = this.g, s = this.s, W = this.W, H = this.H, pl = World.player;
    const cut = Game.cutscene;
    if (cut || Game.letterbox > 0) { const lb = H * 0.11 * (cut ? 1 : Game.letterbox); g.fillStyle = '#000'; g.fillRect(0, 0, W, lb); g.fillRect(0, H - lb, W, lb); }
    if (pl && !cut && Game.state === 'play' && pl.armed && !pl.dead) {
      // crosshair
      const cx = W / 2, cy = H / 2;
      if (pl.ads < 0.5 && !pl.sprinting) {
        const sp = (8 + Math.hypot(pl.vel[0], pl.vel[2]) * 3 + pl.kick * 10 + (pl.ground ? 0 : 10)) * s * (1 - pl.crouch * 0.3);
        g.fillStyle = 'rgba(240,240,230,0.85)';
        g.fillRect(cx - sp - 10 * s, cy - 1 * s, 10 * s, 2 * s); g.fillRect(cx + sp, cy - 1 * s, 10 * s, 2 * s);
        g.fillRect(cx - 1 * s, cy - sp - 10 * s, 2 * s, 10 * s); g.fillRect(cx - 1 * s, cy + sp, 2 * s, 10 * s);
      } else if (pl.ads >= 0.5) { g.fillStyle = 'rgba(255,60,40,0.9)'; g.fillRect(cx - 1.5 * s, cy - 1.5 * s, 3 * s, 3 * s); }
      if (this.killMarker > 0) { g.strokeStyle = `rgba(255,40,30,${Math.min(1, this.killMarker / 0.25)})`; g.lineWidth = 3 * s; const a = 7 * s, b = 17 * s; g.beginPath(); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.moveTo(cx + dx * a, cy + dy * a); g.lineTo(cx + dx * b, cy + dy * b); } g.stroke(); }
      else if (this.hitMarker > 0) { g.strokeStyle = `rgba(255,255,255,${this.hitMarker / 0.18})`; g.lineWidth = 2 * s; const a = 6 * s, b = 13 * s; g.beginPath(); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.moveTo(cx + dx * a, cy + dy * a); g.lineTo(cx + dx * b, cy + dy * b); } g.stroke(); }
      // damage direction
      for (const h of pl.hurtDir) {
        const a = angDiff(pl.yaw, h.a); g.save(); g.translate(cx, cy); g.rotate(-a); g.fillStyle = `rgba(200,20,10,${clamp(h.t, 0, 1) * 0.8})`;
        g.beginPath(); g.moveTo(-40 * s, -120 * s); g.lineTo(40 * s, -120 * s); g.lineTo(0, -150 * s); g.closePath(); g.fill(); g.restore();
      }
      // ammo
      const W8 = pl.W, A = pl.A, bx = W - 30 * s, by = Input.touch ? 130 * s : H - 40 * s;
      this.text(W8.name, bx, by - 34 * s, this.font(15), '#cfc8b0', 'right');
      if (pl.mounted) {
        const M = pl.mounted, w = 180 * s; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(bx - w, by - 8 * s, w, 14 * s);
        g.fillStyle = M.over ? '#ff3a1a' : M.heat > 0.7 ? '#ff9a3a' : '#f2d27a'; g.fillRect(bx - w, by - 8 * s, w * clamp(M.heat, 0, 1), 14 * s);
        this.text(M.over ? 'OVERHEATED' : 'HEAT', bx - w - 10 * s, by, this.font(14), M.over ? '#ff3a1a' : '#cfc8b0', 'right');
        if (Game.canDismount) this.text(Input.touch ? 'USE to get off' : '[E] get off', bx, by + 26 * s, this.font(12), '#8d887a', 'right');
      } else {
      this.text(`${A.mag}`, bx - 70 * s, by, this.hfont(38), A.mag <= W8.mag * 0.25 ? '#ff5a3a' : '#f2eedf', 'right');
      this.text(`/ ${A.res}`, bx, by + 4 * s, this.hfont(22), '#b8b2a0', 'right');
      for (let i = 0; i < pl.grenades; i++) { g.fillStyle = '#9aa070'; g.beginPath(); g.arc(bx - 140 * s - i * 18 * s, by + 4 * s, 6 * s, 0, TAU); g.fill(); }
      }
      if (pl.mounted) { } else if (pl.reloading) this.text('RELOADING', W / 2, H / 2 + 60 * s, this.font(16), '#f2d27a', 'center');
      else if (A.mag === 0 && A.res === 0) this.text('NO AMMO', W / 2, H / 2 + 60 * s, this.font(16), '#ff5a3a', 'center');
      else if (A.mag <= W8.mag * 0.25) this.text(Input.touch ? 'TAP RELOAD' : UI.usingPad ? 'PRESS X TO RELOAD' : 'PRESS R TO RELOAD', W / 2, H / 2 + 60 * s, this.font(15), '#f2eedf', 'center');
      // grenade warning
      // grenade indicator: an icon round the crosshair pointing at the grenade
      for (const gr of World.grenades) {
        if (gr.owner === pl) continue; const d = dist3(gr.p, pl.pos); if (d > 9) continue;
        const a = angDiff(pl.yaw, Math.atan2(-(gr.p[0] - pl.pos[0]), -(gr.p[2] - pl.pos[2]))), R = 95 * s, ix = cx - Math.sin(a) * R, iy = cy - Math.cos(a) * R;
        const pulse = 0.6 + 0.4 * Math.sin(World.time * 18);
        g.fillStyle = `rgba(20,20,20,0.7)`; g.beginPath(); g.arc(ix, iy, 17 * s, 0, TAU); g.fill();
        g.strokeStyle = `rgba(255,${d < 5 ? 40 : 160},40,${pulse})`; g.lineWidth = 3 * s; g.stroke();
        g.fillStyle = '#c8c8a0'; g.beginPath(); g.arc(ix, iy + 2 * s, 7 * s, 0, TAU); g.fill(); g.fillRect(ix - 2 * s, iy - 9 * s, 4 * s, 5 * s);
        g.save(); g.translate(ix, iy); g.rotate(-a); g.fillStyle = `rgba(255,80,40,${pulse})`; g.beginPath(); g.moveTo(0, -27 * s); g.lineTo(-7 * s, -19 * s); g.lineTo(7 * s, -19 * s); g.fill(); g.restore();
      }
    }
    // objective marker
    if (Game.marker && pl && !cut && Game.state === 'play') {
      const p = Game.marker.p || Game.marker; const pr = project(p);
      const d = Math.round(dist3(p, pl.pos));
      let x, y, on = pr && pr.z > 0 && pr.x > 0.04 && pr.x < 0.96 && pr.y > 0.06 && pr.y < 0.94;
      if (on) { x = pr.x * W; y = pr.y * H; } else {
        const a = angDiff(pl.yaw, Math.atan2(-(p[0] - pl.pos[0]), -(p[2] - pl.pos[2])));
        x = W / 2 - Math.sin(a) * W * 0.42; y = H / 2 - Math.cos(a) * H * 0.4; x = clamp(x, 40 * s, W - 40 * s); y = clamp(y, 60 * s, H - 60 * s);
      }
      const pulse = 1 + Math.sin(World.time * 5) * 0.12;
      g.save(); g.translate(x, y); g.fillStyle = '#f2c94c'; g.strokeStyle = '#000'; g.lineWidth = 2 * s;
      g.beginPath(); const r = 9 * s * pulse; g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.fill(); g.stroke(); g.restore();
      this.text(`${d}m`, x, y + 20 * s, this.font(13), '#f2c94c', 'center');
    }
    // compass strip at the top, CoD campaign style
    if (pl && !cut && Game.state === 'play') {
      const cw = Math.min(420 * s, W * 0.5), cx0 = W / 2, cy0 = 22 * s, fovA = PI * 0.75;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx0 - cw / 2, cy0 - 10 * s, cw, 22 * s);
      const heading = -pl.yaw; // 0 = north
      for (let deg = 0; deg < 360; deg += 15) {
        const a = deg * PI / 180, da = angDiff(heading, a); if (Math.abs(da) > fovA / 2) continue;
        const x = cx0 + da / (fovA / 2) * cw / 2, lab = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg];
        if (lab) this.text(lab, x, cy0 + 1 * s, this.font(14), lab === 'N' ? '#f2c94c' : '#f2eedf', 'center'); else { g.fillStyle = 'rgba(240,235,215,0.6)'; g.fillRect(x - 1, cy0 - (deg % 45 ? 3 : 6) * s, 2, (deg % 45 ? 6 : 12) * s); }
      }
      if (Game.marker) { const p = Game.marker.p || Game.marker, a = Math.atan2(p[0] - pl.pos[0], -(p[2] - pl.pos[2])), da = angDiff(heading, a), x = cx0 + clamp(da / (fovA / 2), -1, 1) * cw / 2; g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(x, cy0 + 10 * s); g.lineTo(x + 6 * s, cy0 + 16 * s); g.lineTo(x, cy0 + 22 * s); g.lineTo(x - 6 * s, cy0 + 16 * s); g.fill(); }
      g.fillStyle = '#f2eedf'; g.fillRect(cx0 - 1, cy0 - 12 * s, 2, 5 * s);
      this.callouts.forEach((c, i) => { g.globalAlpha = clamp(1.8 - c.t, 0, 1); this.text(c.text, W / 2, H * 0.3 + i * 26 * s, this.font(20, 'bold italic', 'Arial, sans-serif'), '#ff6a50', 'center'); g.globalAlpha = 1; });
    }
    // objective text
    if (this.objective && !cut && Game.state === 'play') {
      const f = this.objFlash > 0 ? Math.sin(this.objFlash * 10) > 0 : false;
      this.text(this.objFlash > 0 ? 'NEW OBJECTIVE' : 'OBJECTIVE', 26 * s, 34 * s, this.font(13), f ? '#fff' : '#f2c94c');
      this.text(this.objective, 26 * s, 56 * s, this.font(18), '#f2eedf');
      if (Game.objExtra) this.text(Game.objExtra, 26 * s, 80 * s, this.font(14), '#cfc8b0');
    }
    // interaction prompt
    if (this.prompt && Game.state === 'play' && !cut) {
      const key = Input.touch ? 'USE' : UI.usingPad ? 'X' : 'E';
      const t = `[${key}] ${this.prompt}`; g.font = this.font(18); const w = g.measureText(t).width + 30 * s;
      this.panel(W / 2 - w / 2, H * 0.64 - 18 * s, w, 36 * s, 0.55); this.text(t, W / 2, H * 0.64, this.font(18), '#f2eedf', 'center');
    }
    // hints
    for (const h of this.hints) {
      const a = clamp(Math.min(h.t * 4, (h.dur - h.t) * 2), 0, 1); g.globalAlpha = a;
      const lines = this.wrap(h.text, 560 * s, this.font(17)); const hh = (lines.length * 24 + 18) * s; let maxw = 0; g.font = this.font(17); for (const l of lines) maxw = Math.max(maxw, g.measureText(l).width);
      this.panel(W / 2 - maxw / 2 - 16 * s, 96 * s, maxw + 32 * s, hh, 0.65);
      lines.forEach((l, i) => this.text(l, W / 2, 96 * s + 21 * s + i * 24 * s, this.font(17), '#f2eedf', 'center'));
      g.globalAlpha = 1;
    }
    // subtitles
    if (this.subs.length && SET().subtitles) {
      const sb = this.subs[0], txt = (sb.who ? sb.who + ': ' : '') + sb.text;
      const lines = this.wrap(txt, Math.min(900 * s, W * 0.8), this.font(19, 'bold', 'Arial, sans-serif'));
      const by = H - (cut ? H * 0.11 + 30 * s : (Input.touch ? 200 : 110) * s) - lines.length * 26 * s;
      lines.forEach((l, i) => {
        if (i === 0 && sb.who) { const g2 = this.g; g2.font = this.font(19, 'bold', 'Arial, sans-serif'); const full = g2.measureText(l).width, nw = g2.measureText(sb.who + ': ').width; const x0 = W / 2 - full / 2; this.text(sb.who + ':', x0, by + i * 26 * s, this.font(19, 'bold', 'Arial, sans-serif'), sb.col, 'left'); this.text(l.slice(sb.who.length + 2), x0 + nw, by, this.font(19, 'bold', 'Arial, sans-serif'), '#f4f0e4', 'left'); }
        else this.text(l, W / 2, by + i * 26 * s, this.font(19, 'bold', 'Arial, sans-serif'), '#f4f0e4', 'center');
      });
    }
    // trophy / pickup toasts
    if (this.toasts.length) {
      const t = this.toasts[0], k = clamp(Math.min(t.t * 4, (t.dur - t.t) * 4), 0, 1), w = 360 * s, h = 64 * s, x = W - w - 20 * s + (1 - k) * (w + 30 * s), y = 20 * s;
      this.panel(x, y, w, h, 0.82); g.fillStyle = t.col; g.beginPath(); g.arc(x + 32 * s, y + h / 2, 18 * s, 0, TAU); g.fill();
      g.fillStyle = '#111'; g.fillRect(x + 26 * s, y + h / 2 - 6 * s, 12 * s, 10 * s); g.fillRect(x + 30 * s, y + h / 2 + 4 * s, 4 * s, 6 * s);
      this.text(t.text, x + 62 * s, y + 22 * s, this.font(15), '#f2eedf'); if (t.sub) this.text(t.sub, x + 62 * s, y + 44 * s, this.font(13), t.col);
    }
    if (Game.state === 'play' && Input.touch && !cut) Touch.draw(g, s);
    if (Game.testActive) {
      const T = Game.test, tags = ['TEST MODE'];
      if (T.god) tags.push('GOD'); if (T.ammo) tags.push('INF AMMO'); if (T.speed !== 1) tags.push(T.speed + 'x');
      if (T.fps) tags.push(Math.round(Game.fps) + ' FPS');
      if (pl) tags.push(`x ${pl.pos[0].toFixed(0)} z ${pl.pos[2].toFixed(0)}`);
      this.text(tags.join('  \u2022  '), W / 2, H - 14 * s, this.font(12), '#7fe07f', 'center');
    }
    // title card / fades handled by Game
  },
  // ---------- menus ----------
  // menu = { title, sub, items: [{ label, value(), act(), left(), right(), disabled }], sel, back() }
  openMenu(m) { this.menu = m; m.sel = m.sel || 0; while (m.items[m.sel] && m.items[m.sel].disabled) m.sel++; this.menuRects = []; },
  menuInput() {
    const m = this.menu; if (!m) return; const I = Input;
    const n = m.items.length, step = d => { let k = m.sel; for (let i = 0; i < n; i++) { k = (k + d + n) % n; if (!m.items[k].disabled) break; } m.sel = k; Audio.click(); };
    if (I.hit('ArrowDown') || I.hit('KeyS')) step(1); if (I.hit('ArrowUp') || I.hit('KeyW')) step(-1);
    const it = m.items[m.sel];
    if (it && (I.hit('ArrowLeft') || I.hit('KeyA')) && it.left) { it.left(); Audio.click(); }
    if (it && (I.hit('ArrowRight') || I.hit('KeyD')) && it.right) { it.right(); Audio.click(); }
    if ((I.hit('Enter') || I.hit('Space') || I.hit('Confirm')) && it && !it.disabled) { Audio.ui(); (it.act || it.right || (() => { }))(); }
    if ((I.hit('Escape') || I.hit('Back') || I.hit('Backspace')) && m.back) { Audio.click(); m.back(); }
  },
  click(x, y) { // mouse click on menu
    if (!this.menu || !this.menuRects) return false;
    for (const r of this.menuRects) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      const it = this.menu.items[r.i]; if (it.disabled) return true; this.menu.sel = r.i; Audio.ui();
      if (r.part === 'l' && it.left) it.left(); else if (it.act) it.act(); else if (it.right) it.right(); return true;
    }
    if (this.menu.backRect) { const r = this.menu.backRect; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && this.menu.back) { Audio.click(); this.menu.back(); return true; } }
    return false;
  },
  wheel(dy) { if (this.menu && this.menu.scroll != null) this.menu.scroll = clamp(this.menu.scroll + dy * 0.5, 0, this.menu.maxScroll || 0); },
  drawMenu() {
    const m = this.menu; if (!m) return; const g = this.g, s = this.s, W = this.W, H = this.H;
    g.fillStyle = m.dim == null ? 'rgba(0,0,0,0.55)' : `rgba(0,0,0,${m.dim})`; g.fillRect(0, 0, W, H);
    // hover
    if (this.menuRects && !Input.touch) for (const r of this.menuRects) if (this.mx >= r.x && this.mx <= r.x + r.w && this.my >= r.y && this.my <= r.y + r.h && r.part !== 'l' && !m.items[r.i].disabled && this.lastMx !== this.mx) { m.sel = r.i; }
    this.lastMx = this.mx;
    let y = m.top != null ? m.top * H : H * 0.2;
    const x = m.left != null ? m.left * W : W * 0.08;
    if (m.titleBig) {
      this.text('CALL OF', x, y - 40 * s, this.hfont(42), '#d8d2bc'); this.text('TONY', x, y + 22 * s, this.hfont(110), '#f2eedf');
      this.text('WW3', x + 280 * s, y + 52 * s, this.hfont(44), '#c8102e'); y += 120 * s;
    } else if (m.title) { this.text(m.title, x, y, this.hfont(46), '#f2eedf'); y += 46 * s; if (m.sub) { this.text(m.sub, x, y, this.font(15), '#b8b2a0'); y += 30 * s; } y += 14 * s; }
    this.menuRects = [];
    const rowH = (Input.touch ? 52 : 40) * s;
    m.items.forEach((it, i) => {
      const sel = i === m.sel, val = it.value ? it.value() : null, w = (it.wide || 520) * s;
      if (sel) { g.fillStyle = 'rgba(200,16,46,0.75)'; g.fillRect(x - 12 * s, y - rowH / 2 + 3 * s, w, rowH - 6 * s); }
      this.text(it.label, x, y, this.font(Input.touch ? 22 : 20), it.disabled ? '#6d6a60' : sel ? '#fff' : '#d8d2bc');
      if (val != null) {
        const vx = x + w - 30 * s; this.text(val, vx, y, this.font(Input.touch ? 20 : 18), sel ? '#fff' : '#f2c94c', 'right');
        if (it.left) { this.text('◀', vx - 160 * s, y, this.font(18), '#cfc8b0', 'center'); this.menuRects.push({ x: vx - 190 * s, y: y - rowH / 2, w: 60 * s, h: rowH, i, part: 'l' }); }
      }
      this.menuRects.push({ x: x - 12 * s, y: y - rowH / 2, w: w - (val != null && it.left ? 200 * s : 0), h: rowH, i });
      if (val != null && it.left) this.menuRects.push({ x: x + w - 140 * s, y: y - rowH / 2, w: 140 * s, h: rowH, i, part: 'r' });
      y += rowH;
    });
    if (m.footer) this.text(m.footer, x, H - 34 * s, this.font(13), '#8d887a');
    if (m.draw) m.draw(g, s, W, H);
    if (m.back && Input.touch) { const r = { x: W - 150 * s, y: 20 * s, w: 130 * s, h: 50 * s }; m.backRect = r; this.panel(r.x, r.y, r.w, r.h, 0.7); this.text('BACK', r.x + r.w / 2, r.y + r.h / 2, this.font(20), '#f2eedf', 'center'); }
  }
};

// project a world point to screen 0..1 (z>0 means in front)
function project(p) {
  if (!GL.vp) return null; const m = GL.vp;
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  if (w <= 0.01) return { x: -1, y: -1, z: -1 };
  return { x: (x / w) * 0.5 + 0.5, y: 1 - ((y / w) * 0.5 + 0.5), z: w };
}

// ================= TOUCH CONTROLS =================
const Touch = {
  ids: {}, stick: null, look: null, btns: [], sprintOn: false,
  init(cv) {
    const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (isTouch && matchMedia && matchMedia('(pointer: coarse)').matches) Input.touch = true;
    cv.addEventListener('touchstart', e => { e.preventDefault(); Input.touch = true; Audio.init(); for (const t of e.changedTouches) this.start(t); }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) this.move(t); }, { passive: false });
    const end = e => { e.preventDefault(); for (const t of e.changedTouches) this.end(t); };
    cv.addEventListener('touchend', end, { passive: false }); cv.addEventListener('touchcancel', end, { passive: false });
  },
  layout() {
    const s = UI.s, W = UI.W, H = UI.H, k = SET().touchSize;
    const R = (n) => n * s * k;
    this.btns = [
      { id: 'fire', x: W - R(120), y: H - R(150), r: R(62), label: 'FIRE', hold: true },
      { id: 'aim', x: W - R(250), y: H - R(110), r: R(42), label: 'AIM', toggle: true },
      { id: 'reload', x: W - R(110), y: H - R(290), r: R(36), label: 'RLD' },
      { id: 'jump', x: W - R(230), y: H - R(220), r: R(34), label: 'JUMP' },
      { id: 'crouch', x: W - R(340), y: H - R(60), r: R(34), label: 'DUCK' },
      { id: 'gren', x: W - R(220), y: H - R(320), r: R(32), label: 'GREN' },
      { id: 'swap', x: W - R(330), y: H - R(170), r: R(32), label: 'SWAP' },
      { id: 'sprint', x: R(80), y: H - R(300), r: R(34), label: 'RUN', toggle: true },
      { id: 'use', x: W / 2, y: H * 0.64 + R(56), r: R(40), label: 'USE', when: () => !!UI.prompt },
      { id: 'melee', x: W - R(340), y: H - R(280), r: R(28), label: 'KNIFE' },
      { id: 'pause', x: W / 2, y: R(36), r: R(26), label: 'II' }
    ];
  },
  hitBtn(x, y) { for (const b of this.btns) { if (b.when && !b.when()) continue; if (Math.hypot(x - b.x, y - b.y) < b.r * 1.15) return b; } return null; },
  start(t) {
    const x = t.clientX, y = t.clientY;
    if (Game.state !== 'play') { UI.mx = x; UI.my = y; UI.click(x, y); this.ids[t.identifier] = { role: 'ui' }; if (Game.state === 'card' || Game.state === 'complete' || Game.state === 'dead') Input.pressed.Confirm = true; return; }
    this.layout(); const b = this.hitBtn(x, y);
    if (b) {
      this.ids[t.identifier] = { role: 'btn', b, x, y, lx: x, ly: y };
      if (b.id === 'aim') Game.player && (Game.player.adsLatch = !Game.player.adsLatch);
      else if (b.id === 'sprint') { if (Game.player) Game.player.sprintLatch = !Game.player.sprintLatch; }
      else if (b.id === 'reload') Input.pressed.KeyR = true;
      else if (b.id === 'jump') Input.pressed.Space = true;
      else if (b.id === 'crouch') Input.pressed.KeyC = true, Game.player && (Game.player.crouchToggle = !Game.player.crouchToggle);
      else if (b.id === 'gren') Input.pressed.KeyG = true;
      else if (b.id === 'swap') Input.pressed.KeyQ = true;
      else if (b.id === 'use') Input.pressed.KeyE = true;
      else if (b.id === 'melee') Input.pressed.KeyV = true;
      else if (b.id === 'pause') Game.pause();
      return;
    }
    if (x < UI.W * 0.42 && !this.stick) { this.stick = { id: t.identifier, ox: x, oy: y, x, y }; this.ids[t.identifier] = { role: 'stick' }; return; }
    this.ids[t.identifier] = { role: 'look', lx: x, ly: y };
  },
  move(t) {
    const o = this.ids[t.identifier]; if (!o) return; const x = t.clientX, y = t.clientY;
    if (o.role === 'stick' && this.stick) { this.stick.x = x; this.stick.y = y; }
    else if (o.role === 'look' || (o.role === 'btn' && o.b.id === 'fire')) { o.dx = (o.dx || 0) + (x - o.lx); o.dy = (o.dy || 0) + (y - o.ly); o.lx = x; o.ly = y; }
  },
  end(t) { const o = this.ids[t.identifier]; if (o && o.role === 'stick') this.stick = null; delete this.ids[t.identifier]; },
  // called every frame to feed Input.v
  feed() {
    if (!Input.touch) return; const s = UI.s;
    if (this.stick) { const R = 70 * s, dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, L = Math.hypot(dx, dy); const k = Math.min(1, L / R) / (L || 1); Input.v.lx += dx * k; Input.v.ly += dy * k; if (L > R * 1.5) { this.stick.ox += dx * 0.1; this.stick.oy += dy * 0.1; } }
    const lk = 2.4 / Math.max(0.5, s);
    for (const id in this.ids) { const o = this.ids[id]; if (o.dx || o.dy) { Input.v.mx += o.dx * lk * 0.55; Input.v.my += o.dy * lk * 0.55; o.dx = o.dy = 0; } if (o.role === 'btn' && o.b.id === 'fire') Input.v.fire = true; }
  },
  draw(g, s) {
    this.layout(); const pl = Game.player;
    for (const b of this.btns) {
      if (b.when && !b.when()) continue;
      const on = (b.id === 'aim' && pl && pl.adsLatch) || (b.id === 'sprint' && pl && pl.sprintLatch) || (b.id === 'crouch' && pl && pl.crouchToggle) || Object.values(this.ids).some(o => o.b === b);
      g.fillStyle = on ? 'rgba(200,16,46,0.55)' : 'rgba(20,20,16,0.35)'; g.strokeStyle = 'rgba(240,235,215,0.55)'; g.lineWidth = 2 * s;
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.stroke();
      UI.text(b.label, b.x, b.y, UI.font(b.r > 50 ? 18 : 13), '#f2eedf', 'center', false);
    }
    if (this.stick) {
      const R = 70 * s; g.strokeStyle = 'rgba(240,235,215,0.4)'; g.lineWidth = 2 * s; g.beginPath(); g.arc(this.stick.ox, this.stick.oy, R, 0, TAU); g.stroke();
      const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy, L = Math.hypot(dx, dy), k = Math.min(1, R / (L || 1));
      g.fillStyle = 'rgba(240,235,215,0.45)'; g.beginPath(); g.arc(this.stick.ox + dx * k, this.stick.oy + dy * k, 30 * s, 0, TAU); g.fill();
    } else { g.strokeStyle = 'rgba(240,235,215,0.18)'; g.lineWidth = 2 * s; g.beginPath(); g.arc(150 * s, UI.H - 150 * s, 70 * s, 0, TAU); g.stroke(); }
  }
};
