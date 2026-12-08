// ================= PLAYER: Tony, first person =================
const WEAPONS = {
  beryl: { name: 'wz.96 Beryl', kind: 'ar', auto: true, rpm: 700, dmg: 34, mag: 30, reserve: 180, spread: 0.018, adsSpread: 0.004, recoil: 0.018, reload: 2.1, range: 120, adsFov: 0.72, pellets: 1, tile: TILE.black, len: 0.62 },
  glauberyt: { name: 'PM-98 Glauberyt', kind: 'smg', auto: true, rpm: 900, dmg: 24, mag: 25, reserve: 200, spread: 0.026, adsSpread: 0.009, recoil: 0.012, reload: 1.7, range: 70, adsFov: 0.8, pellets: 1, tile: TILE.black, len: 0.42 },
  mossberg: { name: 'Mossberg 590', kind: 'shotgun', auto: false, rpm: 75, dmg: 22, mag: 8, reserve: 40, spread: 0.07, adsSpread: 0.05, recoil: 0.07, reload: 3.0, range: 30, adsFov: 0.85, pellets: 9, tile: TILE.black, len: 0.7, stock: TILE.wood },
  ukm: { name: 'UKM-2000 (mounted)', kind: 'lmg', auto: true, rpm: 780, dmg: 42, mag: 9999, reserve: 0, spread: 0.014, adsSpread: 0.006, recoil: 0.006, reload: 0, range: 160, adsFov: 0.75, pellets: 1, tile: TILE.black, len: 0.9, mounted: true },
  rpg: { name: 'RPG-7', kind: 'rpg', auto: false, rpm: 30, dmg: 0, mag: 1, reserve: 4, spread: 0.004, adsSpread: 0.002, recoil: 0.09, reload: 2.6, range: 300, adsFov: 0.7, pellets: 1, tile: TILE.helmet, len: 0.95, rocket: true },
  vis: { name: 'VIS-100', kind: 'pistol', auto: false, rpm: 400, dmg: 30, mag: 15, reserve: 60, spread: 0.02, adsSpread: 0.008, recoil: 0.03, reload: 1.4, range: 60, adsFov: 0.85, pellets: 1, tile: TILE.black, len: 0.2, pistol: true }
};
const DIFF = [
  { name: 'Recruit', dmgTaken: 0.45, enemyAcc: 0.55 },
  { name: 'Regular', dmgTaken: 0.8, enemyAcc: 0.8 },
  { name: 'Hardened', dmgTaken: 1.2, enemyAcc: 1.0 },
  { name: 'Veteran', dmgTaken: 2.0, enemyAcc: 1.25 }
];

class Player {
  constructor(x, y, z, yaw = 0) {
    this.pos = [x, y, z]; this.vel = [0, 0, 0]; this.yaw = yaw; this.pitch = 0; this.r = 0.32;
    this.hp = 100; this.lastHurt = 99; this.dead = false; this.ground = false; this.crouch = 0; this.sprinting = false;
    this.bob = 0; this.ads = 0; this.recoilP = 0; this.recoilY = 0; this.kick = 0; this.muzzle = 0; this.fireCd = 0; this.reloading = 0;
    this.loadout = ['beryl', 'vis']; this.cur = 0; this.ammo = {}; this.swapT = 0; this.grenades = 2; this.deafen = 0;
    this.locked = false; this.armed = true; this.stepT = 0; this.hurtDir = []; this.kills = 0; this.headshots = 0; this.shots = 0; this.hits = 0;
    this.stamina = 1; this.noFire = false; this.lean = 0;
    this.swayX = 0; this.swayY = 0; this.tilt = 0; this.camKick = 0; this.slideT = 0; this.slideV = [0, 0]; this.landDip = 0; this.wasGround = true; this.heartT = 0; this.muffleF = 20000;
    for (const w of this.loadout) this.giveWeapon(w, true);
  }
  giveWeapon(id, keep) { const W = WEAPONS[id]; this.ammo[id] = { mag: W.mag, res: W.reserve }; }
  mount(o) {
    if (this.mounted) return;
    this.prevLoadout = this.loadout.slice(); this.prevCur = this.cur;
    this.loadout = ['ukm', this.loadout[1]]; this.ammo.ukm = { mag: 9999, res: 0 }; this.cur = 0; this.reloading = 0; this.swapT = 0.3;
    this.mounted = { pos: o.pos.slice(), yaw: o.yaw, arc: o.arc || 1.1, heat: 0, over: false, gun: o };
    this.pos = o.pos.slice(); this.vel = [0, 0, 0]; this.yaw = o.yaw; this.pitch = -0.05; this.crouch = 0; Audio.reload(1);
  }
  dismount() {
    if (!this.mounted) return; this.mounted = null;
    this.loadout = this.prevLoadout || ['beryl', 'vis']; this.cur = this.prevCur || 0; this.swapT = 0.3; Audio.reload(0);
  }
  setLoadout(primary) { this.loadout[0] = primary; this.giveWeapon(primary); if (this.cur === 0) this.reloading = 0; }
  get W() { return WEAPONS[this.loadout[this.cur]]; }
  get A() { return this.ammo[this.loadout[this.cur]]; }
  height() { return lerp(1.75, 1.15, this.crouch); }
  eye() { return [this.pos[0], this.pos[1] + this.height() - 0.12 - Math.abs(Math.sin(this.bob)) * 0.04 - this.landDip, this.pos[2]]; }
  center() { return [this.pos[0], this.pos[1] + 0.9, this.pos[2]]; }
  damage(n, from) {
    if (this.dead || Game.god) return;
    n *= DIFF[SET().difficulty].dmgTaken;
    this.hp -= n; this.lastHurt = 0; Audio.hurt();
    if (from) this.hurtDir.push({ a: Math.atan2(-(from[0] - this.pos[0]), -(from[2] - this.pos[2])), t: 1.2 });
    World.shake = Math.max(World.shake, 0.25);
    if (this.hp <= 0) { this.hp = 0; this.dead = true; Game.onPlayerDeath(); }
  }
  update(dt) {
    const S = SET(), I = Input, V = I.v;
    this.lastHurt += dt;
    if (this.lastHurt > 4.5 && this.hp < 100) this.hp = Math.min(100, this.hp + 60 * dt);
    for (const h of this.hurtDir) h.t -= dt; this.hurtDir = this.hurtDir.filter(h => h.t > 0);
    this.deafen = Math.max(0, this.deafen - dt * 0.3);
    if (this.dead) return;
    const ctl = !this.locked && !Game.cutscene;
    // ---- look ----
    if (ctl) {
      const sens = 0.0022 * S.sens * lerp(1, this.W.adsFov * 0.85, this.ads);
      let mx = I.mouse.dx + V.mx, my = I.mouse.dy + V.my;
      if (I.key('ArrowLeft')) mx -= 500 * dt; if (I.key('ArrowRight')) mx += 500 * dt;
      this.yaw -= mx * sens; this.pitch -= my * sens * (S.invert ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.45, 1.45);
      // gentle aim assist on touch/pad while aiming
      // gentle aim assist on touch/pad: only while aiming down sights, sticks to one target, never jumps between them
      if (S.aimAssist && (I.touch || I.gp) && this.ads > 0.6) {
        const e = this.eye(); let tgt = this.assistT && !this.assistT.dead ? this.assistT : null;
        if (tgt) { const w = M4.lookAt(e, tgt.center()); if (Math.hypot(angDiff(this.yaw, w.yaw), w.pitch - this.pitch) > 0.1) tgt = null; }
        if (!tgt) { let bd = 0.07; for (const a of World.actors) { if (a.dead || a.team !== 'enemy') continue; const w = M4.lookAt(e, a.center()), d = Math.hypot(angDiff(this.yaw, w.yaw), w.pitch - this.pitch); if (d < bd && World.canSee(e, a.center())) { bd = d; tgt = a; } } }
        this.assistT = tgt;
        if (tgt) { const w = M4.lookAt(e, tgt.center()), k = clamp(dt * 1.6, 0, 0.05); this.yaw += clamp(angDiff(this.yaw, w.yaw), -0.02, 0.02) * k * 20; this.pitch += clamp(w.pitch - this.pitch, -0.015, 0.015) * k * 20; }
      } else this.assistT = null;
    }
    // ---- weapon sway, strafe tilt, low-health sound ----
    { const dyaw = angDiff(this.lastYaw == null ? this.yaw : this.lastYaw, this.yaw), dp = this.pitch - (this.lastPitch == null ? this.pitch : this.lastPitch);
      this.lastYaw = this.yaw; this.lastPitch = this.pitch; const k = (1 - this.ads * 0.85) * clamp(dt * 9, 0, 1);
      this.swayX += (clamp(dyaw * 1.6, -0.05, 0.05) * (1 - this.ads * 0.85) - this.swayX) * k * 1.5; this.swayY += (clamp(-dp * 1.6, -0.04, 0.04) * (1 - this.ads * 0.85) - this.swayY) * k * 1.5;
      const rs = this.vel[0] * Math.cos(this.yaw) - this.vel[2] * Math.sin(this.yaw); this.tilt += (-rs * 0.006 - this.tilt) * clamp(dt * 8, 0, 1);
      this.camKick *= Math.max(0, 1 - dt * 11); this.landDip *= Math.max(0, 1 - dt * 9);
      if (this.hp < 40 && !this.dead) { this.heartT -= dt; if (this.heartT <= 0) { this.heartT = 0.55 + this.hp / 80; Audio.heartbeat(0.35 * (1 - this.hp / 40) + 0.1); } }
      const mf = this.dead ? 600 : this.deafen > 0.3 ? 700 : this.hp < 35 ? 1400 : 20000;
      if (Math.abs(mf - this.muffleF) > 10) { this.muffleF = mf; Audio.setMuffle(mf); } }
    // ---- move ----
    let fx = 0, fz = 0;
    if (ctl) {
      if (I.key('KeyW')) fz += 1; if (I.key('KeyS')) fz -= 1; if (I.key('KeyA')) fx -= 1; if (I.key('KeyD')) fx += 1;
      fx += V.lx; fz -= V.ly;
    }
    if (this.mounted) {
      fx = fz = 0; this.vel = [0, 0, 0]; this.pos = this.mounted.pos.slice(); this.crouch = 0;
      const M = this.mounted; this.yaw = M.yaw + clamp(angDiff(M.yaw, this.yaw), -M.arc, M.arc); this.pitch = clamp(this.pitch, -0.45, 0.3);
      M.heat = Math.max(0, M.heat - dt * (M.over ? 0.32 : 0.42)); if (M.over && M.heat < 0.3) M.over = false;
    }
    const fl = Math.hypot(fx, fz); if (fl > 1) { fx /= fl; fz /= fl; }
    if (ctl && I.hit('KeyC') && this.sprinting && this.ground && this.slideT <= 0) {
      const sp = Math.max(7.5, Math.hypot(this.vel[0], this.vel[2]) * 1.35), d = Math.hypot(this.vel[0], this.vel[2]) || 1;
      this.slideT = 0.75; this.slideV = [this.vel[0] / d * sp, this.vel[2] / d * sp]; Audio.noise(0.6, 700, 0.8, 0.25, 'lowpass'); this.crouchToggle = false;
    }
    if (this.slideT > 0) this.slideT -= dt;
    const wantCrouch = ctl && (I.key('KeyC') || I.key('ControlLeft') || this.crouchToggle || this.slideT > 0);
    if (I.hit('KeyC') && (I.gp || I.touch)) this.crouchToggle = !this.crouchToggle;
    if (!wantCrouch && this.crouch > 0.5 && World.blocked([this.pos[0], this.pos[1] + 1.15, this.pos[2]], this.r, 0.6)) { /* stay crouched under things */ }
    else this.crouch = clamp(this.crouch + (wantCrouch ? 1 : -1) * dt * 6, 0, 1);
    const sprintKey = ctl && (I.key('ShiftLeft') || V.sprint || this.sprintLatch);
    this.sprinting = sprintKey && !Game.walkOnly && fz > 0.3 && this.crouch < 0.2 && this.ads < 0.3 && this.stamina > 0.05 && !this.reloading;
    if (!this.sprinting && fl < 0.1) this.sprintLatch = false;
    this.stamina = clamp(this.stamina + (this.sprinting ? -dt / 6 : dt / 4), 0, 1);
    const speed = (this.sprinting ? 6.4 : 4.1) * lerp(1, 0.5, this.crouch) * lerp(1, 0.6, this.ads) * (Game.walkOnly ? 0.62 : 1);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const tx = (-sy * fz + cy * fx) * speed, tz = (-cy * fz - sy * fx) * speed;
    const acc = this.ground ? 12 : 3;
    if (this.slideT > 0) { const k = Math.max(0.35, this.slideT / 0.75); this.vel[0] = this.slideV[0] * k; this.vel[2] = this.slideV[2] * k; }
    else { this.vel[0] += (tx - this.vel[0]) * clamp(acc * dt, 0, 1); this.vel[2] += (tz - this.vel[2]) * clamp(acc * dt, 0, 1); }
    const fallV = this.vel[1];
    this.vel[1] -= 18 * dt;
    if (ctl && (I.hit('Space')) && this.ground && this.crouch < 0.3) { this.vel[1] = 6; this.ground = false; }
    const r = this.mounted ? { ground: true } : World.moveBody(this.pos, this.vel, this.r, this.height(), dt);
    this.ground = r.ground;
    if (this.ground && !this.wasGround && fallV < -5) { this.landDip = Math.min(0.14, -fallV * 0.012); Audio.step(null, false); Audio.noise(0.12, 300, 1, 0.2, 'lowpass'); }
    this.wasGround = this.ground;
    const hs = Math.hypot(this.vel[0], this.vel[2]);
    if (this.ground && hs > 0.5) {
      this.bob += dt * hs * 1.9; this.stepT -= dt * hs;
      if (this.stepT <= 0) { this.stepT = 2.2; Audio.step(null, this.crouch > 0.5); }
    } else this.bob *= 1 - dt * 5;
    // ---- weapons ----
    this.fireCd -= dt; this.muzzle = Math.max(0, this.muzzle - dt * 18); this.kick *= 1 - dt * 10;
    this.recoilP *= 1 - dt * 7; this.recoilY *= 1 - dt * 7;
    const wantAds = ctl && this.armed && (I.mouse.right || V.aim || this.adsLatch) && !this.sprinting && !this.reloading && this.swapT <= 0;
    this.ads = clamp(this.ads + (wantAds ? 1 : -1) * dt * 7, 0, 1);
    if (this.swapT > 0) this.swapT -= dt;
    if (this.reloading > 0) {
      const before = this.reloading; this.reloading -= dt;
      const W = this.W;
      if (before > W.reload * 0.6 && this.reloading <= W.reload * 0.6) Audio.reload(0);
      if (before > W.reload * 0.25 && this.reloading <= W.reload * 0.25) Audio.reload(1);
      if (this.reloading <= 0) { this.reloading = 0; const A = this.A, need = W.mag - A.mag, take = Math.min(need, A.res); A.mag += take; A.res -= take; }
    }
    if (!ctl || !this.armed) return;
    const usedInteract = Game.tryInteract();
    if (this.mounted) { if (Game.canDismount && !usedInteract && (I.hit('KeyE') || I.hit('UseAlt'))) this.dismount(); }
    if ((I.hit('KeyR') && !usedInteract) && !this.reloading && this.A.mag < this.W.mag && this.A.res > 0) this.startReload();
    if (!this.mounted && (I.hit('KeyQ') || I.hit('Wheel') || I.hit('Digit1') || I.hit('Digit2')) && !this.reloading) {
      const want = I.hit('Digit1') ? 0 : I.hit('Digit2') ? 1 : 1 - this.cur;
      if (want !== this.cur) { this.cur = want; this.swapT = 0.45; this.ads = 0; Audio.reload(0); }
    }
    if (I.hit('KeyG') && this.grenades > 0 && !Game.noGrenades && !this.mounted) {
      if (!(Game.testActive && Game.test.ammo)) this.grenades--; const e = this.eye(), d = dirOf(this.yaw, this.pitch + 0.25);
      World.grenades.push(new Grenade([e[0] + d[0] * 0.5, e[1] - 0.1, e[2] + d[2] * 0.5], [d[0] * 15 + this.vel[0], d[1] * 15 + 1, d[2] * 15 + this.vel[2]], this, 2.8));
      Audio.tone(400, 0.08, 0.1, 'triangle');
    }
    if (I.hit('KeyV')) this.melee();
    const trig = I.mouse.left || V.fire;
    const trigPressed = I.mouse.leftPressed || (V.fire && !this.prevFire);
    this.prevFire = V.fire;
    if (trig && this.swapT <= 0 && !this.reloading && this.fireCd <= 0 && !this.noFire && !(this.mounted && this.mounted.over)) {
      if (this.W.auto || trigPressed) {
        if (this.A.mag > 0) this.fire();
        else if (trigPressed) { Audio.empty(); if (this.A.res > 0) this.startReload(); this.fireCd = 0.25; }
      }
    }
    if (this.A.mag === 0 && this.A.res > 0 && !this.reloading && this.fireCd < -0.3) this.startReload();
  }
  startReload() { this.reloading = this.W.reload; this.ads = 0; Audio.reload(0); }
  melee() {
    const e = this.eye(); this.kick = 0.6; Audio.noise(0.12, 800, 1, 0.3);
    for (const a of World.actors) { if (a.dead || a.team !== 'enemy') continue; const c = a.center(); if (dist3(e, c) < 2.2) { const want = M4.lookAt(e, c); if (Math.abs(angDiff(this.yaw, want.yaw)) < 0.6) { a.damage(200, this, false, e); Audio.hit(); break; } } }
  }
  fire() {
    const W = this.W;
    if (W.rocket) {
      if (!(Game.testActive && Game.test.ammo)) this.A.mag--; this.fireCd = 0.6; this.kick = 1.6; this.muzzle = 1;
      const e = this.eye(), d = dirOf(this.yaw + rand(-1, 1) * lerp(W.spread, W.adsSpread, this.ads), this.pitch + rand(-1, 1) * lerp(W.spread, W.adsSpread, this.ads));
      World.rockets.push(new Rocket([e[0] + d[0] * 0.8, e[1] - 0.05, e[2] + d[2] * 0.8], d, this));
      Audio.noise(0.6, 900, 0.7, 0.7); Audio.tone(90, 0.4, 0.5, 'sawtooth', -40); World.smoke([e[0] - d[0], e[1] - 0.3, e[2] - d[2]], 4, 0.8, 1.2);
      this.pitch += 0.04; World.shake = Math.max(World.shake, 0.35);
      return;
    }
    if (W.mounted) { this.mounted.heat += 0.05; if (this.mounted.heat >= 1) { this.mounted.over = true; Audio.noise(0.6, 4000, 1, 0.25, 'highpass'); } }
    if (!W.mounted && !(Game.testActive && Game.test.ammo)) this.A.mag--; this.fireCd = 60 / W.rpm; this.shots++;
    this.muzzle = 1; this.kick = 1; Audio.shot(W.kind);
    const moving = Math.hypot(this.vel[0], this.vel[2]) / 4;
    const spread = lerp(W.spread, W.adsSpread, this.ads) * (1 + moving * 0.8) * lerp(1, 0.6, this.crouch);
    const e = this.eye();
    World.addLight([e[0] + dirOf(this.yaw, this.pitch)[0], e[1], e[2] + dirOf(this.yaw, this.pitch)[2]], [1.6, 1.2, 0.6], 6, 0.06);
    let hitAny = false;
    for (let i = 0; i < W.pellets; i++) {
      const yaw = this.yaw + rand(-1, 1) * spread, pitch = this.pitch + rand(-1, 1) * spread, d = dirOf(yaw, pitch);
      const res = Game.shoot(e, d, W.range, W.dmg, this);
      if (res.actor) hitAny = true;
      if (i === 0 && Math.random() < 0.35) { const end = [e[0] + d[0] * res.t, e[1] + d[1] * res.t, e[2] + d[2] * res.t]; World.tracer([e[0] + d[0] * 1.2, e[1] - 0.12, e[2] + d[2] * 1.2], end); }
    }
    if (hitAny) { this.hits++; Audio.hit(); UI.hitMarker = 0.18; }
    this.recoilP += W.recoil * lerp(1, 0.6, this.ads); this.pitch += W.recoil * 0.38 * lerp(1, 0.55, this.ads) * lerp(1, 0.7, this.crouch);
    this.camKick += W.recoil * (W.mounted ? 0.6 : 1.3) * lerp(1, 0.7, this.ads); World.shake = Math.max(World.shake, W.kind === 'shotgun' ? 0.25 : 0.06);
    if (!W.rocket) { // brass flying out of the ejection port
      const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), f = dirOf(this.yaw, this.pitch);
      World.fx.push({ p: [e[0] + rx * 0.16 + f[0] * 0.35, e[1] - 0.1, e[2] + rz * 0.16 + f[2] * 0.35], v: [rx * rand(2, 3.2) + f[0] * 0.5, rand(1.8, 3), rz * rand(2, 3.2) + f[2] * 0.5], life: 0.9, max: 0.9, size: 0.03, col: [1, 0.78, 0.35], tile: TILE.gold, grav: -12, emit: 0.4, solid: true });
      if (Math.random() < 0.5) Audio.shell();
    }
    this.yaw += rand(-1, 1) * W.recoil * 0.25;
  }
  // ---- first-person weapon model ----
  drawViewModel() {
    if (!this.armed || this.dead || Game.cutscene) return;
    const W = this.W, cam = GL.cam;
    GL.beginViewModel(55);
    const bobX = Math.sin(this.bob) * 0.012 * (1 - this.ads), bobY = Math.abs(Math.cos(this.bob)) * 0.012 * (1 - this.ads);
    const sprint = this.sprinting ? 1 : 0;
    const reloadDip = this.reloading > 0 ? Math.sin(clamp(1 - this.reloading / W.reload, 0, 1) * PI) : 0;
    const swapDip = this.swapT > 0 ? this.swapT / 0.45 : 0;
    const x = lerp(W.pistol ? 0.12 : 0.13, 0, this.ads) + bobX + this.swayX, y = lerp(-0.13, W.pistol ? -0.034 : -0.061, this.ads) - bobY - reloadDip * 0.12 - swapDip * 0.3 - sprint * 0.03 + this.swayY - this.landDip * 0.5, z = lerp(-0.32, -0.25, this.ads) + this.kick * 0.035;
    const base = M4.chain(M4.T(cam.x, cam.y, cam.z), M4.RY(cam.yaw), M4.RX(cam.pitch - this.camKick * 0.6), M4.RZ((cam.roll || 0) + this.tilt * 2 + this.swayX * 1.5), M4.T(x, y, z),
      M4.RY(sprint * 0.7 + reloadDip * 0.3), M4.RX(this.kick * 0.06 - sprint * 0.35 + reloadDip * 0.5), M4.RZ(reloadDip * 0.5 + sprint * 0.3));
    const sleeve = this.look ? this.look.uniform : TILE.camo, sc = this.look && this.look.ucol || [1, 1, 1];
    const B = (px, py, pz, sx, sy, sz, tile, col = [1, 1, 1], uv = [1, 1]) => {
      const round = tile === TILE.skin || tile === sleeve; const mesh = round ? GL.meshes.rbox : GL.cube;
      // sleeves are long along Z: use the rounded limb lying down
      if (tile === sleeve && sz > sx * 2) GL.drawMesh(GL.meshes.limb, M4.chain(base, M4.T(px, py, pz), M4.RX(PI / 2), M4.S(sx, sz, sy)), tile, col, uv);
      else GL.drawMesh(mesh, M4.chain(base, M4.T(px, py, pz), M4.S(sx, sy, sz)), tile, col, uv);
    };
    if (W.mounted) {
      const k = this.kick * 0.03, jit = this.muzzle > 0.2 ? rand(-0.003, 0.003) : 0;
      const mb = M4.chain(M4.T(cam.x, cam.y, cam.z), M4.RY(cam.yaw), M4.RX(cam.pitch), M4.T(jit + 0.02, -0.27 + jit, -0.72 + k));
      const MB = (px, py, pz, sx, sy, sz, tile, col = [0.7, 0.7, 0.68]) => GL.box(M4.chain(mb, M4.T(px, py, pz), M4.S(sx, sy, sz)), tile, col);
      MB(0, 0, 0, 0.1, 0.12, 0.55, TILE.black); MB(0, 0.02, -0.55, 0.04, 0.04, 0.6, TILE.black, [0.45, 0.45, 0.45]);
      MB(0, 0.03, -0.42, 0.065, 0.065, 0.3, TILE.black, [0.35, 0.35, 0.35]); MB(-0.12, -0.03, 0.02, 0.12, 0.14, 0.18, TILE.helmet, [0.7, 0.75, 0.6]);
      MB(0, 0.09, 0.08, 0.02, 0.05, 0.02, TILE.black); MB(0, -0.12, 0.18, 0.05, 0.14, 0.05, TILE.black); MB(0, -0.06, 0.32, 0.08, 0.1, 0.18, TILE.black);
      for (const sx of [-1, 1]) { MB(sx * 0.13, -0.09, 0.2, 0.06, 0.06, 0.08, TILE.skin, [0.95, 0.82, 0.75]); GL.drawMesh(GL.meshes.limb, M4.chain(mb, M4.T(sx * 0.16, -0.15, 0.4), M4.RX(PI / 2), M4.S(0.08, 0.3, 0.08)), sleeve, sc); }
      if (this.muzzle > 0.1) GL.box(M4.chain(mb, M4.T(0, 0.02, -0.9), M4.RZ(Math.random() * 3), M4.S(0.12 * this.muzzle, 0.12 * this.muzzle, 0.16)), TILE.glow, [1, 0.8, 0.4], [1, 1], 1);
      return;
    }
    if (W.rocket) {
      GL.drawMesh(GL.meshes.limb, M4.chain(base, M4.T(-0.02, 0.03, -0.05), M4.RX(PI / 2), M4.S(0.07, 0.9, 0.07)), TILE.helmet, [0.75, 0.7, 0.55]);
      B(0, -0.06, -0.05, 0.03, 0.09, 0.04, TILE.black); B(0, -0.06, 0.12, 0.03, 0.09, 0.04, TILE.black); B(-0.045, 0.06, -0.05, 0.02, 0.05, 0.1, TILE.black);
      if (this.A.mag > 0 && !this.reloading) { GL.drawMesh(GL.meshes.head, M4.chain(base, M4.T(-0.02, 0.03, -0.55), M4.RX(-PI / 2), M4.S(0.1, 0.22, 0.1)), TILE.helmet, [0.55, 0.6, 0.45]); }
      B(0.0, -0.075, -0.06, 0.06, 0.05, 0.07, TILE.skin, [0.95, 0.82, 0.75]); B(-0.04, -0.1, 0.1, 0.07, 0.07, 0.3, sleeve, sc);
      B(0.01, -0.08, 0.13, 0.055, 0.06, 0.06, TILE.skin, [0.95, 0.82, 0.75]); B(0.03, -0.11, 0.3, 0.08, 0.08, 0.28, sleeve, sc);
      if (this.muzzle > 0.1) { GL.box(M4.chain(base, M4.T(-0.02, 0.03, -0.55), M4.S(0.2 * this.muzzle)), TILE.glow, [1, 0.7, 0.3], [1, 1], 1); GL.box(M4.chain(base, M4.T(-0.02, 0.03, 0.45), M4.S(0.3 * this.muzzle)), TILE.glow, [1, 0.8, 0.5], [1, 1], 1); }
      return;
    }
    if (W.pistol) {
      B(0, 0, -0.06, 0.03, 0.04, 0.17, TILE.black, [0.6, 0.6, 0.6]);
      B(0, -0.04, 0.0, 0.028, 0.08, 0.04, TILE.black);
      B(0, 0.028, -0.13, 0.006, 0.01, 0.006, TILE.plain, [0.9, 0.9, 0.9]);
      B(0.0, -0.08, 0.03, 0.06, 0.05, 0.06, TILE.skin, [0.95, 0.82, 0.75]);
      B(0.015, -0.1, 0.18, 0.07, 0.07, 0.3, sleeve, sc);
      B(-0.05, -0.08, 0.02, 0.05, 0.05, 0.06, TILE.skin, [0.95, 0.82, 0.75]);
      B(-0.09, -0.11, 0.17, 0.07, 0.07, 0.3, sleeve, sc);
    } else {
      const L = W.len;
      B(0, 0, -0.02, 0.045, 0.06, L * 0.55, W.tile, [0.75, 0.75, 0.72]);           // receiver
      B(0, 0.01, -L * 0.5, 0.018, 0.018, L * 0.5, TILE.black, [0.5, 0.5, 0.5]);  // barrel
      B(0, 0.04, -0.02, 0.012, 0.025, 0.1, TILE.black, [0.5, 0.5, 0.5]);         // sight rail
      B(0, 0.05, -L * 0.42, 0.006, 0.02, 0.006, TILE.black);                     // front post
      if (W.kind !== 'shotgun') B(0, -0.07 - reloadDip * 0.08, -0.06, 0.035, 0.1, 0.05, TILE.black, [0.7, 0.7, 0.65]); // magazine
      else B(0, -0.025, -L * 0.35, 0.04, 0.035, 0.16, TILE.wood);               // pump
      B(0, -0.05, 0.08, 0.03, 0.08, 0.04, TILE.black);                           // grip
      B(0, -0.005, 0.22, 0.04, 0.07, 0.16, W.stock || TILE.black, [0.8, 0.8, 0.8]); // stock
      B(0, -0.045, -0.2, 0.05, 0.04, 0.12, TILE.black, [0.85, 0.85, 0.8]);       // handguard
      // hands & sleeves
      B(0.0, -0.075, -0.2 + reloadDip * 0.08, 0.06, 0.04, 0.07, TILE.skin, [0.95, 0.82, 0.75]);
      B(-0.04, -0.1, -0.05 + reloadDip * 0.08, 0.07, 0.07, 0.3, sleeve, sc);
      B(0.01, -0.08, 0.09, 0.055, 0.06, 0.06, TILE.skin, [0.95, 0.82, 0.75]);
      B(0.03, -0.11, 0.25, 0.08, 0.08, 0.28, sleeve, sc);
    }
    if (this.muzzle > 0.1) {
      const L = W.pistol ? 0.16 : W.len;
      GL.box(M4.chain(base, M4.T(0, 0.01, -L - 0.02), M4.RZ(Math.random() * 3), M4.S(0.07 * this.muzzle, 0.07 * this.muzzle, 0.1 * this.muzzle)), TILE.glow, [1, 0.8, 0.4], [1, 1], 1);
    }
  }
}
