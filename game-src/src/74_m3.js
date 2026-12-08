// ================= MISSION 3: THE CITY FALLS =================
// Szczecin old town, evening rain. North is -Z, the river Oder is east.
// Old town square (x -32..32) -> Wielka Street (x 32..132) with the cafe and the back alley ->
// St. Jacob's square (x 132..172) -> the waterfront -> the Long Bridge (x 178..254, z 24..36) -> east bank.
const M3 = { square: [0, 0, 0], street: [100, 0, 0], cafeFront: [84.6, 0, 5], cafeBack: [84.6, 0, 19.2], alleyEnd: [134, 0, 21], cathedral: [154, 0, -11], bridgeW: [174, 0, 30], bridgeE: [258, 0, 30], truck: [270, 0, 31] };

LOOKS.rebel = () => ({ face: pick([TILE.faceRebel, TILE.faceRebel2, TILE.face]), uniform: TILE.cloth, ucol: pick([[0.25, 0.25, 0.28], [0.35, 0.3, 0.25], [0.22, 0.28, 0.35], [0.4, 0.38, 0.34]]), hair: pick([[0.15, 0.1, 0.07], [0.45, 0.3, 0.15], [0.1, 0.1, 0.1]]), helmet: false, vest: false, beanie: Math.random() < 0.5, armband: [0.65, 0.08, 0.08], gunStock: TILE.wood });
LOOKS.halina = () => ({ face: TILE.faceHalina, uniform: TILE.cloth, ucol: [0.22, 0.26, 0.36], hair: [0.6, 0.6, 0.58], helmet: false, vest: false, armband: [0.65, 0.08, 0.08], gunStock: TILE.wood });

// a tank that drives along any heading, aims at a target and shells it
class StreetTank {
  constructor(x, z, yaw, dist, speed = 3) { this.p = [x, 0, z]; this.yaw = yaw; this.turret = yaw; this.left = dist; this.speed = speed; this.fireT = 3; this.recoil = 0; this.target = null; this.active = true; this.interval = [4, 5.5]; }
  update(dt) {
    if (!this.active) return;
    if (this.left > 0) { const d = dirOf(this.yaw, 0), m = Math.min(this.left, this.speed * dt); this.p[0] += d[0] * m; this.p[2] += d[2] * m; this.left -= m; if (Math.random() < 0.5) Audio.noise(0.05, 120, 1, 0.09, 'lowpass', this.p); }
    const pl = World.player; const tgt = this.target ? (this.target.pos || this.target) : pl ? pl.pos : null; if (!tgt) return;
    const want = Math.atan2(-(tgt[0] - this.p[0]), -(tgt[2] - this.p[2]));
    this.turret += angDiff(this.turret, want) * clamp(dt * 0.9, 0, 1); this.recoil *= 1 - dt * 4;
    this.fireT -= dt;
    if (this.fireT <= 0 && !this.holdFire) {
      this.fireT = rand(this.interval[0], this.interval[1]); this.recoil = 1; const d = dirOf(this.turret, 0);
      const muzzle = [this.p[0] + d[0] * 5, 2.4, this.p[2] + d[2] * 5];
      Audio.shot('tank', muzzle); World.addLight(muzzle, [3, 2, 1], 20, 0.15); World.smoke(muzzle, 5, 1.5, 2);
      let hit;
      if (this.target) hit = [tgt[0] + rand(-1.5, 1.5), 0.3, tgt[2] + rand(-1.5, 1.5)];
      else if (pl && World.canSee([this.p[0], 2.4, this.p[2]], pl.eye())) { hit = [pl.pos[0] + rand(-5, 5), 0.3, pl.pos[2] + rand(-5, 5)]; if (dist2(hit[0], hit[2], pl.pos[0], pl.pos[2]) < 3) hit[0] += 3.5; }
      else hit = [this.p[0] + d[0] * rand(20, 40), 0.3, this.p[2] + d[2] * rand(20, 40) + rand(-4, 4)];
      setTimeout(() => { if (World.dyn.includes(this)) World.explode(hit, 7, this.target ? 0 : 65, null, 1.3); }, 300);
    }
  }
  hit(o, d, maxT) { const t = World.rayBox(o, d, [this.p[0] - 3.6, 0, this.p[2] - 3.6], [this.p[0] + 3.6, 2.8, this.p[2] + 3.6], maxT); if (t < 0) return false; World.spark([o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], 6, [1, 0.9, 0.6], 4, 0.05, 0.2); Audio.tone(1800, 0.03, 0.06, 'square', 0, this.p); return true; }
  draw() { Tank.prototype.draw.call(this); }
}

function buildM3() {
  const W = World, r = B.rng(303);
  const tints = [[0.95, 0.85, 0.7], [0.8, 0.88, 0.95], [0.95, 0.78, 0.78], [0.85, 0.95, 0.82], [1, 0.95, 0.8], [0.88, 0.82, 0.95], [0.92, 0.9, 0.88]];
  const T = () => tints[Math.floor(r() * tints.length)];
  // ground
  W.ground(-100, -40, 180, 60, TILE.cobble, 0, 2.5);
  W.ground(252, -40, 440, 80, TILE.cobble, 0, 2.5);
  W.ground(172, 60, 180, 120, TILE.cobble, 0, 2.5);
  W.deco(172, 0.05, -40, 180, 0.07, 120, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  W.deco(254, 0.05, 26, 440, 0.07, 34, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  // ---- the old town square ----
  for (let x = -32; x < 32; x += 10.6) B.townhouse(x, -34, x + 10.6, -22, 9.6 + Math.floor(r() * 2) * 3.2, 's', T());
  for (let x = -32; x < 32; x += 10.6) B.townhouse(x, 22, x + 10.6, 34, 9.6 + Math.floor(r() * 2) * 3.2, 'n', T(), { shop: r() < 0.5 });
  // town hall with a clock tower
  W.box(-10, 0, -20, 10, 11, -10, TILE.brick, { scale: 3 });
  W.box(-3, 11, -18, 3, 21, -12, TILE.brick, { scale: 3 });
  W.deco(-1.6, 15.5, -11.98, 1.6, 18.7, -11.94, TILE.clock, { unit: true, emit: 0.3 });
  World.mb.slope([-3.2, 21, -11.8], [3.2, 21, -11.8], [0, 25, -15], [0, 25, -15], TILE.roof, [0.5, 0.55, 0.5], 2, 2);
  World.mb.slope([3.2, 21, -18.2], [-3.2, 21, -18.2], [0, 25, -15], [0, 25, -15], TILE.roof, [0.45, 0.5, 0.45], 2, 2);
  World.mb.slope([-3.2, 21, -18.2], [-3.2, 21, -11.8], [0, 25, -15], [0, 25, -15], TILE.roof, [0.42, 0.47, 0.42], 2, 2);
  World.mb.slope([3.2, 21, -11.8], [3.2, 21, -18.2], [0, 25, -15], [0, 25, -15], TILE.roof, [0.42, 0.47, 0.42], 2, 2);
  for (let x = -8; x < 9; x += 4) { W.deco(x - 0.8, 3, -9.98, x + 0.8, 6.5, -9.94, TILE.window, { unit: true }); }
  W.deco(-1.4, 0, -9.98, 1.4, 3.2, -9.92, TILE.wood, { unit: true, col: [0.6, 0.45, 0.35] });
  // barricade and the overturned tram at the west entrance
  B.sandbags(-27, -6, -25, -1.5); B.sandbags(-27, 1.5, -25, 6);
  W.box(-34, 0, 7, -30.5, 2.6, 19, TILE.tram, { unit: true }); W.deco(-34.05, 2.6, 7, -30.45, 2.75, 19, TILE.metal);
  B.crate(-22, -9, 1.2); B.crate(-18, 10, 1.2); W.box(-12, 0, -3, -8.6, 1.6, -1, TILE.rust); // burnt car
  for (const [x, z] of [[-24, -14], [24, -14], [-24, 14], [24, 14]]) B.lamp(x, 5.5, z, [1.2, 0.9, 0.55], 14);
  // ---- the west street (where Müller's troops come from) ----
  for (let i = 0; i < 6; i++) { const x = -100 + i * 68 / 6; B.townhouse(x, -34, x + 68 / 6, -6, 12.8, 's', T()); B.townhouse(x, 6, x + 68 / 6, 34, 12.8, 'n', T()); }
  M3.westBalconies = [B.balcony(-46, -6, 3.2, 's'), B.balcony(-66, -6, 3.2, 's'), B.balcony(-56, 6, 3.2, 'n'), B.balcony(-78, 6, 3.2, 'n'), B.balcony(-40, 6, 6.4, 'n')];
  for (const [x, z] of [[-48, 3], [-60, -3], [-72, 2.5]]) B.crate(x, z, 1.3);
  W.box(-58, 0, -1.2, -54, 1.4, 1.6, TILE.rust);
  // ---- Wielka Street ----
  for (let x = 32; x < 132; x += 10) B.townhouse(x, -34, x + 10, -6, 9.6 + Math.floor(r() * 3) * 3.2, 's', T(), { shop: r() < 0.4 });
  for (let x = 32; x < 132; x += 10) { if (x === 72 || x === 82) continue; B.townhouse(x, 6, x + 10, 18, 9.6 + Math.floor(r() * 2) * 3.2, 'n', T(), { shop: r() < 0.4 }); }
  B.townhouse(72, 6, 78, 18, 12.8, 'n', T());
  // the cafe (open inside) with a door to the street and one to the alley
  B.building(78, 6, 92, 18, 3.4, TILE.facade, { col: [0.95, 0.9, 0.78], doors: [{ side: 'n', a: 83.8, b: 85.4 }, { side: 's', a: 83.8, b: 85.4 }], windows: [{ side: 'n', a: 79, b: 82.5, y0: 0.7, y1: 2.6 }, { side: 'n', a: 87, b: 91, y0: 0.7, y1: 2.6 }], floor: TILE.tile, ceil: TILE.plaster, roof: false });
  W.box(77.9, 3.4, 5.8, 92.1, 12.8, 18.2, TILE.facade, { col: [0.95, 0.9, 0.78], scale: 3 });
  W.deco(79.5, 3.6, 5.7, 90.5, 4.4, 5.8, TILE.cafeSign, { unit: true });
  W.box(79, 0, 14.5, 86, 1.05, 15.5, TILE.wood, { scale: 1 }); W.box(79, 0, 15.5, 80, 1.05, 17.6, TILE.wood);
  for (const [x, z] of [[81, 9.5], [88.5, 9.5], [88.5, 13.5], [81.5, 12]]) { W.box(x - 0.5, 0, z - 0.5, x + 0.5, 0.75, z + 0.5, TILE.wood, { scale: 1 }); W.deco(x - 0.9, 0, z - 0.2, x - 0.6, 0.45, z + 0.2, TILE.wood); }
  B.ceilingLight(85, 3.4, 12, [1.1, 0.85, 0.55], 8);
  // balconies along Wielka (Müller's men shoot down from these)
  M3.balconies = [B.balcony(50, -6, 3.2, 's'), B.balcony(68, -6, 6.4, 's'), B.balcony(96, -6, 3.2, 's'), B.balcony(116, -6, 3.2, 's'), B.balcony(44, 6, 3.2, 'n'), B.balcony(62, 6, 6.4, 'n'), B.balcony(104, 6, 3.2, 'n'), B.balcony(124, 6, 6.4, 'n')];
  for (const [x, z] of [[58, -3], [74, 3], [92, -2.5], [110, 2.8], [120, -3]]) B.crate(x, z, 1.2);
  W.box(64, 0, -2.2, 68.4, 1.5, -0.2, TILE.rust); W.box(100, 0, 0.6, 102.2, 2.6, 6, TILE.tram, { unit: true });
  for (let x = 40; x < 132; x += 18) B.lamp(x, 5.5, (x / 18) % 2 < 1 ? -5 : 5, [1.2, 0.9, 0.55], 12);
  // ---- the back alley ----
  for (let x = 60; x < 132; x += 12) B.townhouse(x, 24, x + 12, 40, 9.6, 'n', T());
  W.box(60, 0, 18, 72, 9.6, 24, TILE.brick, { scale: 3 }); // closes the west end
  for (const [x, z] of [[98, 20], [106, 22.5], [114, 19.5], [122, 22]]) { B.crate(x, z, 1.1); B.drum(x + 1.4, z); }
  W.box(72, 0, 18.05, 78, 6, 18.4, TILE.brick); // alley wall behind the house left of the cafe
  // ---- St. Jacob's square and the cathedral ----
  W.box(138, 0, -40, 170, 16, -14, TILE.brick, { scale: 4 });
  W.box(150, 16, -22, 158, 32, -14, TILE.brick, { scale: 4 });
  World.mb.slope([149.8, 32, -13.8], [158.2, 32, -13.8], [154, 40, -18], [154, 40, -18], TILE.roof, [0.4, 0.48, 0.42], 2, 4);
  World.mb.slope([158.2, 32, -22.2], [149.8, 32, -22.2], [154, 40, -18], [154, 40, -18], TILE.roof, [0.35, 0.42, 0.37], 2, 4);
  World.mb.slope([149.8, 32, -22.2], [149.8, 32, -13.8], [154, 40, -18], [154, 40, -18], TILE.roof, [0.33, 0.4, 0.35], 2, 4);
  World.mb.slope([158.2, 32, -13.8], [158.2, 32, -22.2], [154, 40, -18], [154, 40, -18], TILE.roof, [0.33, 0.4, 0.35], 2, 4);
  W.deco(152, 0, -13.98, 156, 5, -13.9, TILE.wood, { unit: true, col: [0.5, 0.38, 0.28] });
  for (const x of [142, 146, 162, 166]) W.deco(x - 0.8, 4, -13.98, x + 0.8, 11, -13.94, TILE.window, { unit: true, col: [0.8, 0.7, 1] });
  W.deco(152.5, 22, -13.98, 155.5, 25, -13.94, TILE.clock, { unit: true });
  W.box(132, 0, -40, 138, 12.8, -6, TILE.facade, { col: [0.9, 0.85, 0.8] });
  for (let x = 132; x < 170; x += 9.5) B.townhouse(x, 40, x + 9.5, 56, 9.6, 'n', T());
  B.lamp(140, 5.5, 10, [1.2, 0.9, 0.55], 14); B.lamp(165, 5.5, 30, [1.2, 0.9, 0.55], 14); B.lamp(165, 5.5, -6, [1.2, 0.9, 0.55], 14);
  for (const [x, z] of [[146, 4], [158, 18], [144, 30], [160, -4]]) { B.crate(x, z, 1.2); }
  W.box(150, 0, 33, 154.4, 1.5, 35, TILE.rust);
  // ---- the river and the Long Bridge ----
  W.box(180, -8, -60, 252, -6, 140, TILE.mud, { scale: 4 });
  W.deco(180, -3.05, -60, 252, -3, 140, TILE.water, { scale: 4, faces: { py: 1 }, col: [0.6, 0.62, 0.7] });
  W.box(179, -6, -60, 180, 0, 140, TILE.concrete); W.box(252, -6, -60, 253, 0, 140, TILE.concrete);
  W.ground(180, 24, 252, 36, TILE.asphalt, 0, 4);
  W.box(180, -1.4, 24, 252, -0.6, 36, TILE.concrete, { col: [0.7, 0.7, 0.7] });
  W.box(180, 0, 23.6, 252, 1.1, 24, TILE.metal, { scale: 2, see: true }); W.box(180, 0, 36, 252, 1.1, 36.4, TILE.metal, { scale: 2, see: true });
  for (const x of [196, 216, 236]) { W.deco(x - 1.5, -6, 24.5, x + 1.5, -1.4, 35.5, TILE.concrete); }
  for (let x = 186; x < 252; x += 14) { B.lamp(x, 6, 24.2, [1.1, 0.9, 0.6], 12, true); B.lamp(x, 6, 35.8, [1.1, 0.9, 0.6], 12, true); }
  W.wall(179, 0, -60, 180, 20, 23.6); W.wall(179, 0, 36.4, 180, 20, 140); W.wall(252, 0, -60, 253, 20, 23.6); W.wall(252, 0, 36.4, 253, 20, 140);
  // the barricade at the west end of the bridge
  B.sandbags(170, 21, 172, 27); B.sandbags(170, 33, 172, 39); B.sandbags(166, 28.6, 168, 31.4);
  W.box(160, 0, 14, 171, 3, 17, TILE.rust, { scale: 2 }); W.deco(160, 3, 14, 171, 3.2, 17, TILE.black); // burnt bus
  // east bank
  for (let x = 262; x < 430; x += 14) { B.townhouse(x, -10, x + 12, 18, 9.6, 's', T()); B.townhouse(x, 42, x + 12, 70, 9.6, 'n', T()); }
  // ---- fires across the city ----
  for (const [x, y, z, sz] of [[-60, 13.2, -20, 1.6], [-8, 11.5, 26, 1.3], [48, 10, -22, 1.5], [96, 0.2, -4, 0.9], [118, 13, 26, 1.4], [66, 1.6, -1.2, 0.8], [146, 16.5, -30, 2], [-36, 0.4, 0, 1], [20, 13, -30, 1.3], [152, 1.6, 34, 0.9]]) B.fire(x, y, z, sz);
  // rubble
  for (let i = 0; i < 26; i++) { const x = rand(-90, 170), z = rand(-5, 5); if (Math.abs(x - 84) < 8) continue; W.deco(x - rand(0.3, 0.9), 0, z - rand(0.3, 0.9), x + rand(0.3, 0.9), rand(0.1, 0.45), z + rand(0.3, 0.9), TILE.rubble); }
  // edges of the play area
  W.wall(32, 0, 18, 33, 30, 60);
  W.wall(-101, 0, -40, -100, 30, 60); W.wall(-100, 0, -41, 440, 30, -40); W.wall(-100, 0, 60, 172, 30, 61); W.wall(180, 0, 120, 172, 30, 121); W.wall(440, 0, -40, 441, 30, 80); W.wall(252, 0, 80, 440, 30, 81);
}

Levels.m3 = {
  name: 'Mission 3 — The City Falls', ambience: 'rain',
  env: () => ({ sun: [0.4, -0.7, 0.5], sunCol: [0.36, 0.36, 0.42], amb: [0.4, 0.39, 0.44], fog: [0.26, 0.24, 0.27], fogD: 0.019, sky: [0.24, 0.22, 0.25], lights: [], rain: true }),
  build() { buildM3(); },
  spawn(cp) { return [[-22, 0, 1, PI / 2], [30, 0, 0, -PI / 2], [136, 0, 20, -0.5], [168, 0, 30, PI / 2], [168, 0, 30, -PI / 2]][cp] || [-22, 0, 1, PI / 2]; },
  loadout(pl) { const w = Save.data.progress.loadout || 'beryl'; if (w !== 'beryl') pl.setLoadout(w); pl.grenades = 3; pl.ammo[pl.loadout[0]].res += 90; },
  onKill(a, head) {
    if (a.onBalcony) { this.balconyKills = (this.balconyKills || 0) + 1; if (this.balconyKills >= 8) Game.trophy('windows'); }
    if (a.breach && performance.now() < (Game.slowUntil || 0)) { this.breachKills = (this.breachKills || 0) + 1; if (this.breachKills >= 4) Game.trophy('breach'); }
    const now = World.time; this.nadeKills = (this.nadeKills || []).filter(t => now - t < 0.2);
    if (!head && World.lastBoom != null && now - World.lastBoom < 0.2) { this.nadeKills.push(now); if (this.nadeKills.length >= 3) Game.trophy('nade'); }
  },
  update(dt) { },
  async script(cp, g) {
    const pl = World.player, L = this; L.balconyKills = 0; L.breachKills = 0;
    const live = () => g === Game.gen;
    const ally = (name, x, z, look, o = {}) => { const s = new Soldier(Object.assign({ team: 'ally', x, z, look, name, invuln: true, acc: 1 }, o)); World.actors.push(s); return s; };
    const sp = this.spawn(cp);
    const marek = ally('Marek', sp[0] - 1.5, sp[2] - 2, LOOKS.marek()), bartek = ally('Bartek', sp[0] - 1.5, sp[2] + 2, LOOKS.kuba()), szymon = ally('Szymon', sp[0] + 1.5, sp[2] + 2.5, LOOKS.damian()), ola = ally('Ola', sp[0] + 1.5, sp[2] - 2.5, LOOKS.ola(), { acc: 2 });
    const squad = [marek, bartek, szymon, ola];
    const enemy = (x, z, gx, gz, o = {}) => { const e = new Soldier(Object.assign({ team: 'enemy', x, z, yaw: -PI / 2, goal: gx == null ? null : [gx, 0, gz], alert: true, acc: 0.9 }, o)); if (!o.noArrive) e.onArrive = s => { s.holdPos = Math.random() < 0.6; s.crouch = Math.random() < 0.5; }; World.actors.push(e); return e; };
    const onBalcony = (b, yaw) => { const e = enemy(b[0], b[2], null, null, { y: b[1], hold: true, noArrive: true, yaw, alertR: 45 }); e.pos[1] = b[1]; e.onBalcony = true; return e; };
    const aliveIn = list => list.filter(e => !e.dead).length;
    const follow = () => { for (const s of squad) { s.follow = pl; s.holdPos = false; s.goal = null; s.crouch = false; } };
    Game.placeGold('m3', 79.4, 0.15, 17.2);
    // ---------------- 0: hold the old town square ----------------
    if (cp <= 0) {
      for (const [s, x, z] of [[marek, -25.6, -3.5], [bartek, -25.6, 3.6], [szymon, -24, -8], [ola, -20, 8]]) { s.pos = [x, 0, z]; s.holdPos = true; s.crouch = true; s.yaw = PI / 2; }
      await Game.fade(0, 0.8);
      await say('Kapitan', 'Gryf, this is Zieliński. They’re in the west of the old town. Hold the square as long as you can.', null, COL.kapitan);
      await say('Marek', 'Rain, fire and Germans. Lovely evening for it.', null, COL.marek);
      Game.objective('Hold the old town square');
      const foes = [];
      const wave = list => { for (const [x, z, gx, gz, dl] of list) setTimeout(() => { if (live()) foes.push(enemy(x, z, gx, gz)); }, (dl || 0) * 1000); };
      for (const [i, b] of M3.westBalconies.slice(0, 3).entries()) foes.push(onBalcony(b, i < 2 ? PI : 0));
      wave([[-95, -2, -50, -2, 0], [-95, 2, -46, 3, 0.4], [-96, 0, -60, -1, 0.9], [-97, -3, -40, -3.5, 1.4], [-96, 3, -54, 3.5, 1.9], [-98, 0, -44, 0, 2.6]]);
      await wait(4);
      await until(() => { Game.objExtra = `Enemies: ${aliveIn(foes)}`; return aliveIn(foes) <= 1; });
      await say('Ola', 'More of them. And the windows. Watch the windows!', null, COL.ola);
      for (const [i, b] of M3.westBalconies.slice(3).entries()) foes.push(onBalcony(b, 0));
      wave([[-95, -2, -52, -3, 0], [-95, 2, -44, 2, 0.3], [-96, 0, -38, -2, 0.7], [-97, -3, -58, 3.4, 1], [-96, 3, -48, -3.5, 1.4], [-98, 0, -64, 0, 2], [-98, 2, -42, 3, 2.6], [-98, -2, -36, -3, 3.2]]);
      await wait(5);
      await until(() => { Game.objExtra = `Enemies: ${aliveIn(foes)}`; return aliveIn(foes) <= 2; });
      Game.objExtra = '';
      await say('Kapitan', 'All Gryf units, fall back to St. Jacob’s. Through Wielka Street. Go now!', null, COL.kapitan);
      await say('Marek', 'You heard him. Move!', 1.8, COL.marek);
      for (const e of foes) if (!e.dead && e.pos[0] < -30) { e.dead = true; e.pos = [0, -60, 0]; }
      Game.checkpoint(1);
    }
    // ---------------- 1: Wielka Street, the tank, the cafe, the alley ----------------
    if (cp <= 1) {
      if (cp === 1) await Game.fade(0, 1);
      follow();
      Game.objective('Fall back through Wielka Street', [128, 0, 0]);
      const foes = [];
      const yawFor = b => b[2] < 0 ? PI : 0;
      for (const b of M3.balconies.slice(0, 5)) foes.push(onBalcony(b, yawFor(b)));
      for (const [x, z] of [[60, -3.2], [76, 2.2], [93, -1.4]]) foes.push(enemy(x, z, null, null, { hold: true, noArrive: true, yaw: -PI / 2, crouch: true, alert: false, alertR: 40 }));
      await until(() => pl.pos[0] > 38);
      say('Bartek', 'Windows! They got into the houses!', 2.4, COL.kuba);
      await until(() => pl.pos[0] > 62 || aliveIn(foes) === 0);
      // the tank turns into the street ahead of them
      const tank = new StreetTank(168, 0, PI / 2, 62, 3.5); World.dyn.push(tank); Game.targets.push(tank); L.tank = tank;
      Audio.noise(3, 90, 1, 0.5, 'lowpass');
      await say('Szymon', "Do you hear that? Tell me that's not—", 2, COL.damian);
      await until(() => tank.p[0] < 140);
      await say('Bartek', 'TANK! Down the street!', 1.8, COL.kuba);
      await say('Marek', 'Off the street! Into the café! GO!', 2, COL.marek);
      Game.objective('Get off the street — into the café', M3.cafeFront);
      for (const b of M3.balconies.slice(5)) foes.push(onBalcony(b, yawFor(b)));
      // inside: the breach
      const inside = [];
      for (const [x, z, yw] of [[80.6, 10.5, PI], [88.5, 11, PI], [86.5, 16.2, PI * 0.9], [81.5, 14, PI * 1.1]]) { const e = enemy(x, z, null, null, { hold: true, noArrive: true, yaw: yw, alert: false, alertR: 3 }); e.breach = true; e.fireCd = 1.4; inside.push(e); }
      await until(() => near(M3.cafeFront, 3.2));
      marek.follow = null; marek.goal = [83, 0, 4.6];
      Game.cutscene = true; pl.locked = true;
      await say('Marek', 'Door! On me!', 1.2, COL.marek);
      Game.cutscene = false; pl.locked = false;
      World.explode([84.6, 1, 6.2], 2, 0, null, 0.6); World.flash = [1, 1, 1, 0.5];
      pl.pos = [84.6, 0, 6.9]; pl.yaw = PI; pl.pitch = -0.05;
      Game.slowmo(3.2); UI.hint('Breach!', 2);
      for (const e of inside) { e.alertR = 30; e.state = 'combat'; }
      await until(() => aliveIn(inside) === 0);
      await say('Marek', 'Clear! Out the back, into the alley!', 2, COL.marek);
      follow();
      Game.objective('Out the back into the alley', M3.cafeBack);
      await until(() => pl.pos[2] > 18.6);
      tank.holdFire = true;
      const alley = [];
      for (const [x, z] of [[104, 21], [113, 22.6], [121, 19.8], [127, 22]]) alley.push(enemy(x, z, null, null, { hold: true, noArrive: true, yaw: -PI / 2, crouch: Math.random() < 0.5, alertR: 30 }));
      Game.objective('Get through the alley to St. Jacob’s', M3.alleyEnd);
      await until(() => { Game.objExtra = aliveIn(alley) ? `Enemies: ${aliveIn(alley)}` : ''; return pl.pos[0] > 131; });
      Game.objExtra = '';
      for (const e of foes.concat(alley)) if (!e.dead) { e.dead = true; e.pos = [0, -60, 0]; }
      tank.active = false; tank.p = [0, -80, 0];
      Game.checkpoint(2);
    }
    // ---------------- 2: the order, and the Free ----------------
    let halina = null; const free = [];
    if (cp <= 2) {
      if (cp === 2) await Game.fade(0, 1);
      for (const [s, x, z] of [[marek, 140, 16], [bartek, 142, 22], [szymon, 139, 24], [ola, 143, 18]]) { s.follow = null; s.goal = [x, 0, z]; }
      Game.objective('Regroup at St. Jacob’s', [150, 0, 8]);
      await until(() => near([150, 0, 8], 12));
      Game.marker = null; pl.locked = true;
      await say('Kapitan', 'All units, this is Zieliński. Warsaw has ordered Szczecin... abandoned.', 3.6, COL.kapitan);
      await say('Kapitan', 'All forces withdraw east across the Oder. That is... that is the order. I’m sorry.', 4, COL.kapitan);
      await say('Bartek', 'Abandoned? There are still people in this city! Thousands of them!', null, COL.kuba);
      await say('Szymon', 'They can’t just... they can’t just leave.', null, COL.damian);
      // the cathedral doors open
      Game.cutscene = true;
      halina = ally('Matka', 154, -12.5, LOOKS.halina(), { acc: 1.4 }); halina.yaw = PI;
      for (let i = 0; i < 6; i++) free.push(ally('', 151 + (i % 3) * 3, -12 + Math.floor(i / 3) * 1.5, LOOKS.rebel(), { acc: 0.8 }));
      for (const f of free) f.goal = [148 + rand(0, 12), 0, -4 + rand(0, 6)];
      halina.goal = [152, 0, 2];
      Game.cam = { p: [146, 1.8, 12], yaw: 0, pitch: 0.05, fov: 55 };
      Game.cam.yaw = M4.lookAt(Game.cam.p, [153, 1.6, -4]).yaw;
      await wait(2.4);
      await say('Matka', 'Your government has left, soldiers. We have not.', 3.2, COL.halina);
      await say('Matka', 'My name is Halina Dąbrowska. Thirty years on the docks of this city. They call me Matka.', 4.2, COL.halina);
      await say('Matka', 'There are ten thousand people trying to cross the Long Bridge. It stays open until the last family is over it.', 4.6, COL.halina);
      await say('Matka', 'We are the Free. Who is with us?', 2.8, COL.halina);
      await wait(0.6);
      await say('Marek', 'Kowalczyk. Second Platoon. I’m with you.', 3, COL.marek);
      await say('Ola', 'Wiśniewska. Same.', 2, COL.ola);
      await say('Bartek', '...Lis. Bartek. I’m with you.', 2.6, COL.kuba);
      Game.cam = null; Game.cutscene = false; pl.locked = false;
      Game.objective('Get to the Long Bridge', M3.bridgeW);
      follow(); halina.follow = pl; for (const f of free) f.follow = pl;
      const way = [];
      for (const [x, z, gx, gz] of [[118, 2, 140, 4], [124, -2, 146, -2], [150, 58, 156, 44], [140, 58, 146, 42]]) way.push(enemy(x, z, gx, gz));
      await until(() => near(M3.bridgeW, 9));
      Game.checkpoint(3);
    }
    // ---------------- 3: hold the bridge ----------------
    if (cp <= 3) {
      if (cp === 3) { await Game.fade(0, 1); halina = ally('Matka', 170, 31, LOOKS.halina(), { acc: 1.4 }); for (let i = 0; i < 6; i++) free.push(ally('', 168, 22 + i * 3, LOOKS.rebel(), { acc: 0.8 })); }
      for (const a of World.actors) if (a.team === 'enemy') { a.dead = true; a.pos = [0, -60, 0]; }
      const posts = [[169.4, 22.5], [169.4, 25.5], [169.4, 34], [169.4, 37.5], [165.4, 29], [165.4, 31.2], [169, 20.2], [169, 39.6]];
      [marek, bartek, szymon, ola, ...free].forEach((s, i) => { s.follow = null; const p = posts[i % posts.length]; s.goal = [p[0] + (i >= posts.length ? 1.2 : 0), 0, p[1]]; s.onArrive = q => { q.holdPos = true; q.crouch = true; q.yaw = PI / 2; }; });
      for (const s of [marek, bartek, szymon, ola]) s.acc = 0.45; for (const f of free) f.acc = 0.25; halina.acc = 0.4;
      halina.follow = null; halina.goal = [172, 0, 30.5]; halina.onArrive = q => { q.holdPos = true; q.yaw = PI / 2; };
      await say('Matka', 'Here. We hold here. Nobody gets onto this bridge but the people.', null, COL.halina);
      Game.objective('Hold the bridge while the people cross');
      // a stream of people crossing
      const civs = [];
      let flow = true;
      (async () => { while (live() && flow) { await wait(rand(0.8, 1.6)); const c = new Soldier({ team: 'npc', x: 154 + rand(-3, 3), z: -10, look: LOOKS.civilian(), armed: false }); c.noclip = true; c.run = true; c.speed = rand(0.7, 0.95); const route = [[166, 0, 26 + rand(0, 6)], [190, 0, 27 + rand(0, 6)], [258, 0, 26 + rand(0, 8)]]; const nx = () => { if (!route.length) { const i = World.actors.indexOf(c); if (i >= 0) World.actors.splice(i, 1); return; } c.goal = route.shift(); c.onArrive = nx; }; nx(); World.actors.push(c); civs.push(c); } })();
      const foes = []; let t = 100, trickle = 0, mortar = 0, truckIn = false;
      // the opening rush
      for (let i = 0; i < 10; i++) setTimeout(() => { if (live()) { const [x, z, gx, gz] = [[rand(126, 132), rand(-4, 4), rand(138, 156), rand(-4, 6)], [rand(132, 136), rand(16, 22), rand(140, 150), rand(18, 28)]][i % 2]; foes.push(enemy(x, z, gx, gz)); } }, 1500 + i * 300);
      const spots = () => pick([[rand(126, 132), rand(-4, 4), rand(138, 156), rand(-4, 6)], [rand(140, 160), rand(56, 58), rand(142, 160), rand(36, 46)], [rand(132, 136), rand(16, 22), rand(140, 150), rand(18, 28)]]);
      while (t > 0 && live()) {
        await wait(0.25); t -= 0.25; trickle -= 0.25; mortar -= 0.25;
        Game.objExtra = `People crossing: ${Math.ceil(t)}s   Enemies: ${aliveIn(foes)}`;
        const early = t > 50, cap = early ? 16 : 11;
        if (trickle <= 0 && aliveIn(foes) < cap) { trickle = early ? rand(0.55, 1.1) : rand(1.1, 2.2); const [x, z, gx, gz] = spots(); foes.push(enemy(x, z, gx, gz)); }
        if (t === 92 || t === 76) { say('Ola', t === 92 ? 'Here they come! A lot of them!' : 'Another group, from the street!', 2, COL.ola); for (let i = 0; i < 6; i++) setTimeout(() => { if (live()) { const [x, z, gx, gz] = spots(); foes.push(enemy(x, z, gx, gz)); } }, i * 350); }
        if (mortar <= 0 && t < 80) { mortar = rand(4, 7); const p = [rand(140, 165), 0.3, rand(-4, 50)]; Audio.tone(1100, 0.8, 0.14, 'sine', -800); setTimeout(() => live() && World.explode(p, 6, 40, null, 1.1), 800); }
        if (!truckIn && t < 65) { truckIn = true; say('Ola', 'Truck coming round the cathedral!', 2.2, COL.ola); for (let i = 0; i < 6; i++) setTimeout(() => live() && foes.push(enemy(134 + rand(0, 3), -2 + rand(-2, 2), rand(140, 158), rand(-6, 10))), i * 600); }
        if (t === 85) say('Matka', 'Keep them back! There are children on this bridge!', 2.6, COL.halina);
        if (t === 55) say('Bartek', "They're coming from the south too!", 2.2, COL.kuba);
        if (t === 30) say('Szymon', 'How many people are left?', 2, COL.damian);
        if (t === 26) say('Matka', 'Not many now. Hold!', 2, COL.halina);
      }
      flow = false; Game.objExtra = '';
      L.foes = foes;
      Game.checkpoint(4);
    }
    // ---------------- 4: Marek's last stand ----------------
    if (cp <= 4) {
      if (cp === 4) {
        await Game.fade(0, 1);
        if (!halina) { halina = ally('Matka', 172, 30.5, LOOKS.halina(), { acc: 1.4, hold: true }); for (let i = 0; i < 6; i++) free.push(ally('', 168.5, 21 + i * 3.4, LOOKS.rebel(), { acc: 0.8, hold: true, crouch: true })); }
        for (const [s, x, z] of [[marek, 169.4, 22.5], [bartek, 169.4, 25.5], [szymon, 169.4, 34], [ola, 169.4, 37.5]]) { s.pos = [x, 0, z]; s.holdPos = true; s.crouch = true; s.yaw = PI / 2; }
      }
      const tank = new StreetTank(176, 110, 0, 62, 4); tank.interval = [5, 6]; World.dyn.push(tank); Game.targets.push(tank);
      Audio.noise(3, 90, 1, 0.5, 'lowpass');
      await say('Ola', 'Tank on the waterfront! Coming up from the south!', 2.4, COL.ola);
      await say('Marek', "That's it. That's all of them across. Everybody over the bridge. NOW!", null, COL.marek);
      await say('Tony', 'Marek, come on!', 1.8, COL.tony);
      await say('Marek', 'Someone has to keep that tank busy, Was. Go. That’s an order.', null, COL.marek);
      await say('Matka', 'The Free stay with him. Go, Sergeant. Live.', 2.6, COL.halina);
      // Marek takes the gun on the barricade
      marek.holdPos = true; marek.crouch = false; marek.pos = [167, 0, 30]; marek.goal = null; marek.yaw = PI;
      tank.target = null;
      for (const s of [bartek, szymon, ola]) { s.holdPos = false; s.crouch = false; s.goal = [262, 0, 28 + rand(0, 6)]; s.run = true; s.onArrive = null; }
      Game.objective('Cross the bridge', M3.bridgeE);
      let shelling = true;
      (async () => { while (shelling && live()) { await wait(rand(1.4, 2.4)); const p = [pl.pos[0] + rand(8, 24), 0.2, rand(25, 35)]; Audio.tone(1100, 0.7, 0.14, 'sine', -800); await wait(0.7); if (shelling) World.explode(p, 5, 30, null, 1); } })();
      await until(() => pl.pos[0] > 212);
      shelling = false;
      // look back: the last stand
      Game.cutscene = true; pl.locked = true;
      tank.target = marek; tank.holdFire = true;
      // a close shot at the barricade: Marek in front, the tank behind him
      await Game.fade(1, 4);
      marek.pos = [167, 0, 30]; marek.yaw = Math.atan2(-(tank.p[0] - 167), -(tank.p[2] - 30)); marek.holdPos = true; marek.crouch = false;
      const mk = World.addLight([167, 2, 30], [1.4, 1.1, 0.8], 9); mk.max = 0;
      const look = [(167 + tank.p[0]) / 2, 1.6, (30 + tank.p[2]) / 2];
      Game.cam = { p: [161.5, 1.7, 25.5], yaw: 0, pitch: 0, fov: 52 }; const la = M4.lookAt(Game.cam.p, look); Game.cam.yaw = la.yaw; Game.cam.pitch = la.pitch;
      await Game.fade(0, 4);
      marek.state = 'combat'; marek.aimPose = 1;
      (async () => { for (let i = 0; i < 20 && live(); i++) { marek.muzzle = 1; Audio.shot('lmg', marek.pos); World.tracer([marek.pos[0], 1.5, marek.pos[2]], [tank.p[0] + rand(-1, 1), 1.5, tank.p[2] + rand(-1, 1)]); await wait(0.1); } })();
      await say('Marek', "COME ON THEN! COME ON! I'M RIGHT HERE!", 2.2, COL.marek);
      await wait(0.4);
      Game.slowmo(2.5);
      tank.recoil = 1; Audio.shot('tank', tank.p); World.smoke([tank.p[0], 2.4, tank.p[2] - 4], 5, 1.5, 2);
      World.explode([marek.pos[0], 0.5, marek.pos[2]], 6, 0, null, 2); World.flash = [1, 0.8, 0.5, 0.6];
      marek.invuln = false; marek.die(null, false); marek.fallDir = -1;
      Audio.tinnitus(1);
      await wait(1.2);
      await Game.fade(1, 3);
      Game.cam = { p: pl.eye(), yaw: pl.yaw, pitch: 0, fov: SET().fov }; Game.cam.yaw = M4.lookAt(pl.eye(), [168, 1.5, 30]).yaw;
      await Game.fade(0, 3);
      await say('Bartek', 'MAREK!!', 1.8, COL.kuba);
      await say('Ola', 'Keep moving. Bartek! Keep moving!', 2.2, COL.ola);
      Game.cam = null; Game.cutscene = false; pl.locked = false;
      Game.objective('Get to the truck', M3.truck);
      await until(() => near(M3.truck, 5.5));
      // the back of the truck, watching the city burn
      Game.cutscene = true; pl.locked = true; Game.marker = null; UI.setObjective('');
      await Game.fade(1, 2);
      for (const a of World.actors) if (a.team === 'enemy') a.dead = true;
      const truck = World.dyn.find(d => d.isEscape);
      const tx = truck.x, tz = truck.z;
      for (const [s, x, z, yw] of [[bartek, tx - 0.6, tz - 0.75, PI], [szymon, tx - 1.9, tz + 0.75, 0], [ola, tx - 1.3, tz - 0.75, PI]]) { s.pos = [x, 1.3, z]; s.yaw = yw; s.crouch = true; s.aimPose = 0.2; s.muzzle = 0; s.moving = false; s.goal = null; s.follow = null; s.update = function () { this.vel = [0, 0, 0]; this.muzzle = 0; }; }
      const cam = { p: [tx + 1.2, 2.25, tz + 0.2], yaw: PI / 2, pitch: -0.06, fov: 72 }; Game.cam = cam;
      await Game.fade(0, 1.4);
      const ride = { t: 0, update(dt) { this.t += dt; const v = Math.min(this.t * 2, 8) * dt; truck.move(v, 0); cam.p[0] += v; for (const s of [bartek, szymon, ola]) s.pos[0] += v; cam.roll = Math.sin(this.t * 7) * 0.01; cam.p[1] = 2.25 + Math.sin(this.t * 11) * 0.02; } };
      World.dyn.push(ride);
      await say('Bartek', 'They left us. Warsaw left us.', 2.6, COL.kuba);
      await say('Bartek', 'Marek died for a city they had already given away.', 3, COL.kuba);
      await say('Ola', 'Bartek...', 1.6, COL.ola);
      await say('Bartek', 'No. Those people on the bridge. The Free. They stayed. They didn’t run.', 3.6, COL.kuba);
      await say('Szymon', 'Tony? Say something.', 2.2, COL.damian);
      await wait(1.2);
      await say('Tony', '(Szczecin fell on the ninth day.)', 3.6, COL.tony);
      await Game.fade(1, 0.6);
      Game.trophy('cityfalls');
      if (!Game.testActive) { Save.data.progress.mission = Math.max(Save.data.progress.mission, 3); Save.data.progress.cp = null; Save.write(); }
      Game.cutscene = false; Game.cam = null; pl.locked = false;
      await Game.missionComplete('The City Falls • Szczecin old town');
      await Game.showCard(['END OF ACT I', 'For Marek.', 'Act II: choose your side — coming in the next update'], { big: true, min: 3 });
      Menus.toTitle();
    }
  }
};

// the escape truck is part of the map
const _m3build = Levels.m3.build;
Levels.m3.build = function () { _m3build(); const t = B.movingTruck(M3.truck[0], M3.truck[2], true, true, true); t.isEscape = true; };
