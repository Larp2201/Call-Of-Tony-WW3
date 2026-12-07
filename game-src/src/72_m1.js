// ================= MISSION 1: BORDER WATCH =================
// Night, near the Oder. The road runs north (-Z) from the truck (z 0) to the checkpoint (z -60),
// the watchtower (-18, -80), the sandbag line (z -100) and the bridge into Germany (z -118..-140).
const M1 = { farm: [21.6, 0, -20], truck: [2.5, 0, 42], checkpoint: [0, 0, -60], tower: [-18, 6, -80], line: [0, 0, -99], bridgeZ0: -118, bridgeZ1: -140 };

function buildM1() {
  const W = World;
  // ground on our side and the German side; river between
  W.ground(-120, M1.bridgeZ0, 120, 240, TILE.grass, 0, 5, [0.85, 0.9, 0.85]);
  W.ground(-120, -260, 120, M1.bridgeZ1, TILE.grass, 0, 5, [0.8, 0.85, 0.8]);
  W.box(-120, -3, M1.bridgeZ1, 120, -1.6, M1.bridgeZ0, TILE.mud, { scale: 3 }); // riverbed
  W.deco(-120, -0.9, M1.bridgeZ1, 120, -0.85, M1.bridgeZ0, TILE.water, { scale: 3, faces: { py: 1 }, col: [0.7, 0.8, 0.9] });
  W.box(-120, -1.6, M1.bridgeZ0 - 0.5, 120, 0, M1.bridgeZ0, TILE.mud, { scale: 2 }); W.box(-120, -1.6, M1.bridgeZ1, 120, 0, M1.bridgeZ1 + 0.5, TILE.mud, { scale: 2 });
  W.wall(-120, 0, M1.bridgeZ0 - 0.6, -4.2, 3, M1.bridgeZ0 - 0.4); W.wall(4.2, 0, M1.bridgeZ0 - 0.6, 120, 3, M1.bridgeZ0 - 0.4); // keep Tony out of the river
  // road
  W.deco(-3.2, 0.05, M1.bridgeZ0, 3.2, 0.07, 240, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  W.deco(-0.08, 0.075, M1.bridgeZ0, 0.08, 0.085, 240, TILE.plain, { scale: 4, faces: { py: 1 }, col: [0.7, 0.68, 0.55] });
  W.deco(-3.2, 0.05, -260, 3.2, 0.07, M1.bridgeZ1, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  // bridge
  W.box(-4, -0.6, M1.bridgeZ1 - 0.5, 4, 0.02, M1.bridgeZ0 + 0.5, TILE.concrete, { scale: 3 });
  W.box(-4.2, 0, M1.bridgeZ1, -3.9, 1.1, M1.bridgeZ0, TILE.metal, { scale: 2 }); W.box(3.9, 0, M1.bridgeZ1, 4.2, 1.1, M1.bridgeZ0, TILE.metal, { scale: 2 });
  for (const z of [-122, -129, -136]) W.deco(-3.6, -2.5, z - 0.6, 3.6, -0.6, z + 0.6, TILE.concrete);
  // the truck at the start
  M1.truckObj = B.movingTruck(M1.truck[0], M1.truck[2] + 2, true);
  M1.truckLight = { p: [M1.truck[0], 1.2, M1.truck[2] + 8], c: [1.2, 1.1, 0.85], r: 18 }; World.env.lights.push(M1.truckLight); World.env.lights.push({ p: [M1.truck[0], 3, M1.truck[2] - 2], c: [0.5, 0.5, 0.45], r: 10 });
  // ---- checkpoint ----
  const cz = M1.checkpoint[2];
  W.box(6, 0, cz - 4, 11, 2.7, cz + 2, TILE.plaster, { scale: 2 }); W.deco(5.8, 2.7, cz - 4.2, 11.2, 2.95, cz + 2.2, TILE.roof, { top: TILE.roof });
  W.deco(5.98, 1.1, cz - 3, 6.0, 2.1, cz - 0.6, TILE.window, { unit: true });
  W.deco(5.6, 0, cz - 3.4, 6.0, 0.9, cz - 0.4, TILE.wood, { col: [0.8, 0.8, 0.8] }); W.deco(5.7, 0.9, cz - 2.2, 5.98, 0.92, cz - 1.6, TILE.paper, { unit: true });
  W.deco(-4.6, 0, cz + 0.1, -4.3, 1.0, cz + 0.4, TILE.metal); W.deco(-4.3, 0.85, cz + 0.15, 4.5, 1.0, cz + 0.35, TILE.sign, { col: [1, 0.35, 0.3] }); // barrier
  W.deco(-6.5, 0, cz + 3, -6.3, 2.6, cz + 3.2, TILE.metal); W.deco(-7.4, 1.6, cz + 3.18, -5.4, 2.6, cz + 3.2, TILE.sign, { unit: true });
  B.sandbags(-9, cz - 3, -5, cz - 2); B.sandbags(5, cz - 7, 9, cz - 6);
  B.lamp(-5, 5, cz - 1, [1.4, 1.25, 0.9], 16); B.lamp(5, 5, cz - 5, [1.4, 1.25, 0.9], 16);
  W.box(-11, 0, cz + 6, -8, 1.4, cz + 9, TILE.crate, { unit: true });
  // ---- watchtower (with stairs) ----
  B.watchtower(M1.tower[0], M1.tower[2], 6, true);
  B.lamp(M1.tower[0] + 2.6, 8.2, M1.tower[2] - 2.6, [1, 0.95, 0.8], 10, false);
  W.deco(M1.tower[0] - 0.3, 6, M1.tower[2] - 2.6, M1.tower[0] + 0.3, 7.1, M1.tower[2] - 2.0, TILE.metal); // binocular stand
  W.deco(M1.tower[0] - 0.25, 7.1, M1.tower[2] - 2.6, M1.tower[0] + 0.25, 7.3, M1.tower[2] - 2.3, TILE.black);
  // ---- sandbag line & cover near the bridge ----
  const lz = -100;
  B.sandbags(-12, lz - 0.6, -4.5, lz + 0.6); B.sandbags(-2, lz - 0.6, 2, lz + 0.6); B.sandbags(4.5, lz - 0.6, 12, lz + 0.6);
  B.sandbags(-13, lz - 0.6, -12, lz + 5); B.sandbags(12, lz - 0.6, 13, lz + 5);
  B.crate(-8, lz + 3, 1); B.crate(9, lz + 2.4, 1.1); B.drum(6, lz + 3); B.drum(-3, lz + 4);
  // cover on the bridge approach (the enemy uses it)
  W.box(-2.5, 0, -111, 1.2, 1.4, -107.5, TILE.rust, { scale: 2 }); W.deco(-2.3, 1.4, -110.6, 1.0, 1.9, -108.6, TILE.black); // burnt car
  for (const x of [-9, -5.5, 5.5, 9]) W.box(x - 1, 0, -114.4, x + 1, 0.9, -113.6, TILE.concrete);
  // ---- German side: vehicles with headlights (seen through the binoculars) ----
  for (let i = 0; i < 6; i++) B.truck(-14 + i * 5.6, -170 - (i % 2) * 8, false);
  for (let i = 0; i < 10; i++) W.deco(-30 + i * 6, 0.2, -200 - (i % 3) * 6, -28.5 + i * 6, 1.6, -197 - (i % 3) * 6, TILE.greycamo);
  // ---- forest on both sides of the road ----
  const r = B.rng(1337);
  for (let i = 0; i < 320; i++) {
    const x = (r() < 0.5 ? -1 : 1) * (9 + r() * 70), z = 75 - r() * 190;
    if (x > 12 && x < 40 && z > -34 && z < -6) continue; // farm clearing
    if (Math.abs(x - M1.tower[0]) < 7 && Math.abs(z - M1.tower[2]) < 12) continue;
    if (x > 4 && x < 14 && z > -70 && z < -52) continue;
    if (Math.abs(z - lz) < 6 && Math.abs(x) < 16) continue;
    if (z < M1.bridgeZ0 + 3) continue;
    if (z < -84 && x > -42 && x < 16) continue; // keep the view from the tower to the bridge open
    World.tree(x, z, 7 + r() * 8);
  }
  for (let i = 0; i < 70; i++) { const x = (r() < 0.5 ? -1 : 1) * (8 + r() * 50), z = 80 + r() * 150; World.tree(x, z, 7 + r() * 8); }
  for (let i = 0; i < 120; i++) { const x = (r() < 0.5 ? -1 : 1) * (12 + r() * 80), z = -150 - r() * 100; if (Math.abs(x) < 48 && z > -225) continue; World.tree(x, z, 7 + r() * 8); }
  // ground scatter: bushes
  for (let i = 0; i < 80; i++) { const x = (r() < 0.5 ? -1 : 1) * (5 + r() * 50), z = 70 - r() * 185; if (x > 12 && x < 40 && z > -34 && z < -6) continue; if (z < M1.bridgeZ0 + 2) continue; W.deco(x - 0.6, 0, z - 0.6, x + 0.6, 0.7 + r() * 0.5, z + 0.6, TILE.leaves, { col: [0.6, 0.7, 0.55] }); }
  // invisible edges of the playable area
  W.wall(-60, 0, -125, -59, 20, 80); W.wall(59, 0, -125, 60, 20, 80); W.wall(-60, 0, 70, 60, 20, 71);
  buildFarm();
}

// the Kamiński farm, east of the road
function buildFarm() {
  const W = World, x0 = 22, x1 = 30, z0 = -24, z1 = -16;
  W.deco(3.2, 0.04, -20.8, 22, 0.06, -19.2, TILE.mud, { scale: 2, faces: { py: 1 }, layer: 2, col: [0.8, 0.75, 0.7] }); // track to the door
  W.deco(18, 0.04, -30, 38, 0.06, -10, TILE.mud, { scale: 3, faces: { py: 1 } });
  B.building(x0, z0, x1, z1, 2.8, TILE.plaster, { doors: [{ side: 'w', a: -20.8, b: -19.4 }], windows: [{ side: 'w', a: -23, b: -21.8, y0: 1, y1: 2 }, { side: 'w', a: -18.4, b: -17, y0: 1, y1: 2 }, { side: 'n', a: 25, b: 27, y0: 1, y1: 2 }], floor: TILE.wood, ceil: TILE.wood, roof: false });
  World.mb.slope([x0 - 0.5, 2.8, z1 + 0.5], [x1 + 0.5, 2.8, z1 + 0.5], [x1 + 0.5, 4.3, (z0 + z1) / 2], [x0 - 0.5, 4.3, (z0 + z1) / 2], TILE.rust, [0.8, 0.5, 0.45], 4, 2);
  World.mb.slope([x1 + 0.5, 2.8, z0 - 0.5], [x0 - 0.5, 2.8, z0 - 0.5], [x0 - 0.5, 4.3, (z0 + z1) / 2], [x1 + 0.5, 4.3, (z0 + z1) / 2], TILE.rust, [0.7, 0.45, 0.4], 4, 2);
  W.box(x0 - 0.5, 2.8, z0 - 0.5, x1 + 0.5, 2.85, z1 + 0.5, TILE.wood, { faces: { ny: 1 } });
  W.wall(x0 - 0.5, 2.8, z0 - 0.5, x1 + 0.5, 4.3, z1 + 0.5, false);
  W.box(25, 0, -21.2, 27, 0.78, -19.8, TILE.wood, { scale: 1 }); // kitchen table
  W.deco(25.2, 0.78, -20.9, 25.7, 0.8, -20.5, TILE.paper, { unit: true });
  W.deco(26.3, 0.78, -20.9, 26.8, 1.05, -20.6, TILE.black, { col: [0.6, 0.5, 0.4] }); // radio
  W.deco(26.1, 0, -22.4, 26.6, 0.45, -21.9, TILE.wood); W.deco(24, 0.05, -19.2, 24.5, 0.5, -18.4, TILE.wood, { col: [0.8, 0.8, 0.8] }); // chairs, one knocked over
  W.box(29.2, 0, -23.8, 29.9, 2.0, -21.5, TILE.wood, { scale: 1 }); // dresser
  W.box(22.2, 0, -23.8, 24.4, 0.5, -22.4, TILE.bunk); W.deco(22.2, 0.5, -23.8, 24.4, 0.6, -22.4, TILE.mattress);
  W.deco(29.88, 1.3, -19, 29.9, 2.0, -18.2, TILE.flag, { unit: true });
  B.ceilingLight(26, 2.8, -20, [0.7, 0.55, 0.35], 6);
  // barn and fence
  W.box(32, 0, -30, 38, 3.6, -24, TILE.wood, { scale: 2 }); W.deco(31.6, 3.6, -30.4, 38.4, 3.8, -23.6, TILE.corrugated, { top: TILE.corrugated });
  for (let z = -32; z <= -8; z += 3) W.deco(18, 0, z, 18.12, 1.1, z + 0.12, TILE.wood);
  W.deco(18, 0.8, -32, 18.08, 0.9, -8, TILE.wood);
  B.truck(14, -12, false, false);
}

// the tank that ends the defence: big, slow, can't be killed by rifles
class Tank {
  constructor(x, z) { this.p = [x, 0, z]; this.yaw = 0; this.turret = 0; this.fireT = 4; this.goalZ = -114; this.active = true; this.recoil = 0; }
  update(dt) {
    if (!this.active) return;
    if (this.p[2] < this.goalZ) { this.p[2] += dt * 3.2; Audio.noise(0.05, 120, 1, 0.08, 'lowpass', this.p); }
    const pl = World.player; if (!pl) return;
    const want = Math.atan2(-(pl.pos[0] - this.p[0]), -(pl.pos[2] - this.p[2]));
    this.turret += angDiff(this.turret, want) * clamp(dt * 0.8, 0, 1); this.recoil *= 1 - dt * 4;
    this.fireT -= dt;
    if (this.fireT <= 0 && this.p[2] > -150) {
      this.fireT = rand(4, 5.5); this.recoil = 1; const d = dirOf(this.turret, 0);
      const muzzle = [this.p[0] + d[0] * 5, 2.4, this.p[2] + d[2] * 5];
      Audio.shot('tank', muzzle); World.addLight(muzzle, [3, 2, 1], 20, 0.15); World.smoke(muzzle, 5, 1.5, 2);
      const tgt = [pl.pos[0] + rand(-6, 6), 0.2, pl.pos[2] + rand(-6, 6)];
      if (dist2(tgt[0], tgt[2], pl.pos[0], pl.pos[2]) < 3.5) { tgt[0] += 4; }
      setTimeout(() => { if (World.dyn.includes(this)) World.explode(tgt, 7, 70, null, 1.3); }, 350);
    }
  }
  hit(o, d, maxT) { const t = World.rayBox(o, d, [this.p[0] - 1.8, 0, this.p[2] - 3.5], [this.p[0] + 1.8, 2.8, this.p[2] + 3.5], maxT); if (t < 0) return false; World.spark([o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], 6, [1, 0.9, 0.6], 4, 0.05, 0.2); Audio.tone(1800, 0.03, 0.06, 'square', 0, this.p); return true; }
  draw() {
    const b = M4.chain(M4.T(this.p[0], this.p[1], this.p[2]), M4.RY(this.yaw));
    const P = (x, y, z, sx, sy, sz, tile, m = b, col = [0.9, 0.9, 0.95]) => GL.box(M4.chain(m, M4.T(x, y, z), M4.S(sx, sy, sz)), tile, col, [Math.max(1, sx / 2), Math.max(1, sz / 2)]);
    P(0, 0.9, 0, 3.4, 1.0, 7, TILE.greycamo); P(0, 0.45, 0, 3.7, 0.9, 6.6, TILE.tyre, b, [1, 1, 1]); P(0, 1.45, -3.2, 3.2, 0.3, 0.8, TILE.greycamo);
    const t = M4.chain(b, M4.T(0, 1.75, 0.4), M4.RY(this.turret - this.yaw));
    P(0, 0.35, 0, 2.4, 0.7, 3, TILE.greycamo, t); P(0, 0.4, -1.5 - 2.2 + this.recoil * 0.4, 0.22, 0.22, 4.4, TILE.metal, t);
    P(0.6, 0.85, 0.4, 0.6, 0.3, 0.6, TILE.metal, t); P(-0.9, 0.5, 1.2, 0.12, 0.12, 0.12, TILE.glow, t, [1, 0.2, 0.1]);
    // headlights
    GL.box(M4.chain(b, M4.T(-1.2, 1.0, -3.52), M4.S(0.3, 0.2, 0.05)), TILE.glow, [1, 0.95, 0.8], [1, 1], 1);
    GL.box(M4.chain(b, M4.T(1.2, 1.0, -3.52), M4.S(0.3, 0.2, 0.05)), TILE.glow, [1, 0.95, 0.8], [1, 1], 1);
  }
}

Levels.m1 = {
  name: 'Mission 1 — Border Watch', ambience: 'night',
  env: () => ({ sun: [0.3, -0.7, 0.6], sunCol: [0.36, 0.42, 0.6], amb: [0.44, 0.46, 0.58], fog: [0.09, 0.1, 0.15], fogD: 0.024, sky: [0.08, 0.09, 0.14], lights: [] }),
  build() { buildM1(); },
  spawn(cp) { return [[1, 0, 37, 0], [0, 0, -58, PI * 0.8], [0, 0, -94, 0], [0, 0, -95, PI]][cp] || [1, 0, 37, 0]; },
  loadout(pl) { const w = Save.data.progress.loadout || 'beryl'; if (w !== 'beryl') pl.setLoadout(w); pl.grenades = 3; },
  onKill(a, head) {
    const pl = World.player; if (pl.headshots >= 5) Game.trophy('headhunter');
    const now = World.time; this.nadeKills = (this.nadeKills || []).filter(t => now - t < 0.2);
    if (!head && World.lastBoom != null && now - World.lastBoom < 0.2) { this.nadeKills.push(now); if (this.nadeKills.length >= 3) Game.trophy('nade'); }
  },
  update(dt) { },
  async script(cp, g) {
    const pl = World.player, L = this;
    const ally = (name, x, z, look) => { const s = new Soldier({ team: 'ally', x, z, look, name, invuln: true, acc: 1 }); World.actors.push(s); return s; };
    const marek = ally('Marek', 3, 39, LOOKS.marek()), kuba = ally('Bartek', -1.5, 40, LOOKS.kuba()), damian = ally('Szymon', 1.5, 41.5, LOOKS.damian());
    const squad = [marek, kuba, damian];
    let ola = null;
    const live = () => g === Game.gen;
    const enemy = (x, z, gx, gz, o = {}) => { const e = new Soldier(Object.assign({ team: 'enemy', x, z, yaw: PI, goal: gx == null ? null : [gx, 0, gz], alert: true, acc: 0.9 }, o)); if (!o.noArrive) e.onArrive = s => { s.holdPos = Math.random() < 0.6; s.crouch = Math.random() < 0.5; }; World.actors.push(e); return e; };
    const aliveIn = list => list.filter(e => !e.dead).length;
    Game.placeGold('m1', 11.6, 0.15, M1.checkpoint[2] - 3.2);
    // ---------------- 0: the patrol, the farm, the checkpoint ----------------
    if (cp <= 0) {
      for (const s of squad) s.follow = pl;
      Game.walkOnly = true;
      await Game.fade(0, 0.6);
      await say('Marek', 'Right, lads. Nice quiet night. Walk the line, check the tower, home by breakfast.', null, COL.marek);
      await say('Marek', "Patrol pace, Was. No running. You'll scare the cows.", null, COL.marek);
      Game.objective('Patrol north to the Kamiński farm', [12, 0, -20]);
      UI.hint(Input.touch ? 'Move with the left stick, drag the right side to look.' : 'WASD to move, mouse to look.', 6);
      await until(() => pl.pos[2] < 28);
      await say('Bartek', "Bet you a pack of smokes the radio's just broken.", null, COL.kuba);
      await say('Szymon', "It's not broken. I checked it. Twice.", null, COL.damian);
      await say('Marek', 'Check it a third time.', null, COL.marek);
      await until(() => pl.pos[2] < 14);
      await say('Marek', "My grandfather walked this road in '45. Going the other way.", null, COL.marek);
      await say('Bartek', "Which way's the other way?", null, COL.kuba);
      await say('Marek', 'Home.', 2, COL.marek);
      await until(() => pl.pos[2] < 2);
      await say('Bartek', 'Hey, Tony. What did you do before the army?', null, COL.kuba);
      await say('Tony', 'Stuff.', 1.6, COL.tony);
      await say('Bartek', 'Stuff.', 1.6, COL.kuba);
      await say('Tony', 'Classified stuff.', 2.2, COL.tony);
      await until(() => near([12, 0, -20], 12));
      await say('Marek', "Kamiński farm. Old man always waves from the window. Lights are off.", null, COL.marek);
      await say('Marek', "Was, check the house. We'll watch the road.", null, COL.marek);
      marek.follow = kuba.follow = damian.follow = null;
      marek.goal = [6, 0, -18]; kuba.goal = [4, 0, -23]; damian.goal = [7, 0, -21.5]; for (const s of squad) s.run = false;
      Game.walkOnly = false;
      Game.objective('Check the farmhouse', [21.4, 1, -20.1]);
      let found = 0;
      Game.addInteract({ pos: [25.45, 0.85, -20.7], r: 2, wide: true, label: 'Read the note', use: async it => { it.enabled = false; await say('Note', '"Gone to Szczecin. The radio says the border is not safe. Feed the dog if he comes back. — the Kamińskis"', 5, '#e8e2cc'); found++; } });
      Game.addInteract({ pos: [26.55, 0.95, -20.75], r: 2, wide: true, label: 'Turn on the radio', use: async it => { it.enabled = false; Audio.noise(1.8, 2500, 0.6, 0.3, 'bandpass'); await say('Radio', '(Static. Then a calm voice in German, reading out numbers. Then nothing.)', 4.5, '#a0e0e0'); found++; } });
      await until(() => pl.pos[0] > 22.5);
      Game.objective('Search the house', null); Game.objExtra = 'Find out where the family went';
      await until(() => found >= 2);
      Game.objExtra = '';
      await say('Tony', 'Family left in a hurry. Someone told them to go.', null, COL.tony);
      await say('Marek', '...Right. Checkpoint. Move it.', null, COL.marek);
      for (const s of squad) s.follow = pl;
      Game.objective('Walk to the border checkpoint', M1.checkpoint);
      await until(() => pl.pos[2] < -36);
      UI.hint(Input.touch ? 'DUCK to crouch. Crouching makes you harder to hit.' : 'C to crouch. Crouching makes you harder to hit.', 5);
      await until(() => near(M1.checkpoint, 10));
      Game.marker = null;
      await say('Marek', 'Where is everyone?', null, COL.marek);
      await say('Bartek', "Barrier's up. Lights on. Coffee's still warm.", null, COL.kuba);
      Game.addInteract({ pos: [5.85, 0.95, M1.checkpoint[2] - 1.9], r: 2.2, wide: true, label: 'Read the logbook', use: async it => { it.enabled = false; await say('Logbook', '22:40 — lights on the German side. Lots of them. Calling it in. No answer.', 4, '#e8e2cc'); } });
      await say('Szymon', "Radio's dead. Not broken. Jammed. Someone is jamming us.", null, COL.damian);
      await say('Marek', "Was. Get up that tower. Wiśniewska's up there. Tell me what she sees.", null, COL.marek);
      Game.checkpoint(1);
    }
    // ---------------- 1: the watchtower ----------------
    if (cp <= 1) {
      if (cp === 1) { marek.pos = [-5, 0, -60]; kuba.pos = [3, 0, -57]; damian.pos = [6, 0, -62]; await Game.fade(0, 1); }
      for (const s of squad) { s.follow = null; }
      marek.goal = [-6, 0, -62]; kuba.goal = [4, 0, -63]; damian.goal = [7, 0, -64.5];
      ola = new Soldier({ team: 'ally', x: M1.tower[0] - 1.5, y: 6, z: M1.tower[2] - 1.8, look: LOOKS.ola(), name: 'Ola', invuln: true, acc: 2.2, hold: true, crouch: true });
      World.actors.push(ola);
      Game.objective('Climb the watchtower', [M1.tower[0] + 1.1, 6, M1.tower[2] + 1]);
      await until(() => pl.pos[1] > 5.5 && near(M1.tower, 4));
      await say('Ola', 'Sergeant. Over there, the bridge. Take a look.', null, COL.ola);
      const bino = [M1.tower[0], 7.2, M1.tower[2] - 2.4];
      Game.objective('Use the binoculars', bino);
      let used = false;
      const it = Game.addInteract({ pos: bino, r: 2.2, wide: true, label: 'Use the binoculars', use: () => { used = true; it.enabled = false; } });
      await until(() => used);
      Game.marker = null; Game.cutscene = true; pl.locked = true;
      const convoy = { t: 0, update(dt) { this.t += dt; }, draw() { for (let i = 0; i < 14; i++) { const x = -40 + i * 6 + Math.sin(this.t * 0.2 + i) * 2, z = -175 - (i % 4) * 9 + ((this.t * 2 + i * 7) % 20); GL.box(M4.chain(M4.T(x - 0.6, 1, z), M4.S(0.5, 0.35, 0.1)), TILE.glow, [1, 0.95, 0.8], [1, 1], 1); GL.box(M4.chain(M4.T(x + 0.6, 1, z), M4.S(0.5, 0.35, 0.1)), TILE.glow, [1, 0.95, 0.8], [1, 1], 1); } } };
      World.dyn.push(convoy);
      for (let i = 0; i < 6; i++) World.addLight([-20 + i * 8, 2, -170], [0.8, 0.75, 0.6], 18);
      const fogWas = World.env.fogD; World.env.fogD = 0.006;
      Game.cam = { p: [bino[0], bino[1] + 0.2, bino[2] - 0.3], yaw: -0.17, pitch: -0.03, fov: 16 };
      World.flash = [0, 0, 0, 0.6];
      await say('Ola', "That's not a patrol.", 2.4, COL.ola);
      await say('Tony', "That's an army.", 2.4, COL.tony);
      await say('Ola', 'Tanks. Trucks. Bridging gear. They’re not here to visit.', 3.2, COL.ola);
      const flare = { p: [6, 4, -160], v: 26, light: World.addLight([6, 4, -160], [2.2, 1.1, 0.9], 70), update(dt) { this.v = Math.max(-1.5, this.v - 14 * dt); this.p[1] = Math.max(2, this.p[1] + this.v * dt); this.p[0] += dt * 0.5; this.light.p = this.p.slice(); }, draw() { GL.billboard(this.p, 1.2, TILE.glow, [1, 0.45, 0.35], 1); } };
      World.dyn.push(flare); Audio.tone(1200, 1.2, 0.1, 'sine', -600);
      for (let i = 0; i < 40; i++) { Game.cam.pitch = lerp(Game.cam.pitch, 0.18, 0.05); await wait(1 / 40); }
      await wait(0.6);
      Audio.tone(900, 1.1, 0.25, 'sine', -700); await wait(1.0);
      World.explode([-12, 0, -72], 5, 0, null, 1.4); World.shake = 1.3;
      Game.cam = null; Game.cutscene = false; pl.locked = false; World.env.fogD = fogWas;
      await wait(0.3);
      say('Marek', "WAS! GET DOWN HERE! WE'RE UNDER FIRE!", 3, COL.marek);
      Game.objective('Get to the sandbag line', M1.line);
      let shelling = true;
      (async () => { while (shelling && live()) { await wait(rand(1.2, 2.2)); const p = pl.pos; const a = rand(0, TAU), d = rand(9, 22); Audio.tone(1000, 0.7, 0.15, 'sine', -700); await wait(0.7); if (!shelling) break; World.explode([p[0] + Math.cos(a) * d, 0, p[2] + Math.sin(a) * d], 6, 60, null, 1.1); } })();
      marek.goal = [-7, 0, -98.6]; kuba.goal = [6.5, 0, -98.6]; damian.goal = [-2.6, 0, -98.2];
      for (const s of squad) s.run = true;
      await until(() => pl.pos[2] < -94);
      shelling = false;
      Game.checkpoint(2);
    }
    // ---------------- 2: hold the checkpoint ----------------
    if (cp <= 2) {
      if (cp === 2) {
        marek.pos = [-7, 0, -98.6]; kuba.pos = [6.5, 0, -98.6]; damian.pos = [-2.6, 0, -98.2];
        ola = new Soldier({ team: 'ally', x: M1.tower[0] - 1.5, y: 6, z: M1.tower[2] - 1.8, look: LOOKS.ola(), name: 'Ola', invuln: true, acc: 2.2, hold: true, crouch: true }); World.actors.push(ola);
        await Game.fade(0, 1);
      }
      for (const s of squad) { s.follow = null; s.holdPos = true; s.goal = null; s.crouch = true; s.state = 'combat'; }
      await say('Marek', 'Contact, across the bridge! Hold this line!', 2.5, COL.marek);
      UI.hint(Input.touch ? 'Tap AIM to aim down the sights. Hold FIRE to shoot (drag it to aim while firing).' : 'RIGHT MOUSE to aim down the sights. LEFT MOUSE to shoot. R to reload.', 7);
      const enemies = [];
      const spawnWave = (list) => {
        for (const [sx, sz, gx, gz, delay, extra] of list) setTimeout(() => { if (live()) enemies.push(enemy(sx, sz, gx, gz, extra || {})); }, (delay || 0) * 1000);
      };
      const updateCount = () => { Game.objExtra = `Enemies: ${aliveIn(enemies)}`; };
      Game.objective('Hold the checkpoint');
      // wave 1
      spawnWave([[-2, -150, -1.5, -112, 0], [2, -152, 1, -106.5, 0.3], [-1, -156, -8, -115.5, 0.8], [1.5, -158, 6, -115.5, 1.2], [0, -162, -4.5, -112, 1.8], [-2.5, -165, 9.5, -115.5, 2.6], [1, -168, 4, -113, 3.4]]);
      await wait(4);
      await until(() => { updateCount(); return aliveIn(enemies) === 0; });
      say('Bartek', 'Is that it? Is that all of them?', null, COL.kuba);
      await wait(2.5);
      await say('Ola', 'No. More coming. Trucks on the bridge.', null, COL.ola);
      UI.hint(Input.touch ? 'Tap GREN to throw a grenade.' : 'Press G to throw a grenade. Q swaps to your pistol.', 6);
      // wave 2 with flankers
      spawnWave([[-3, -150, -2, -112.5, 0], [3, -151, 1.5, -107, 0.2], [0, -154, -9, -115.5, 0.5], [-2, -156, 9, -115.5, 0.8], [2, -158, 5.5, -115.5, 1.2], [-1, -160, -5.5, -115.5, 1.6], [1, -163, 0, -112, 2.2],
        [-25, -116, -16, -104, 4], [25, -116, 16, -104, 4.5], [-30, -112, -18, -102, 7], [30, -112, 18, -102, 7.5]]);
      await wait(5);
      await until(() => { updateCount(); return aliveIn(enemies) <= 1; });
      // the radio: hold for a minute while Szymon calls it in
      await say('Szymon', "Marek! I've found a frequency they're not jamming! I need one minute!", null, COL.damian);
      await say('Marek', 'You heard him! Nobody gets near Szymon!', null, COL.marek);
      Game.objective('Protect Szymon while he radios Szczecin');
      let t = 60, trickle = 0, flanked = false;
      while (t > 0 && live()) {
        await wait(0.25); t -= 0.25; trickle -= 0.25;
        Game.objExtra = `Radio: ${Math.ceil(t)}s   Enemies: ${aliveIn(enemies)}`;
        if (trickle <= 0 && aliveIn(enemies) < 7) { trickle = rand(2.5, 4); const x = rand(-3, 3); enemies.push(enemy(x, -150 - rand(0, 10), rand(-10, 10), rand(-116, -107))); }
        if (!flanked && t < 32) { flanked = true; say('Bartek', 'Right side! In the trees!', 2, COL.kuba); for (const [x, z, gx, gz] of [[32, -96, 15, -97], [34, -100, 16, -101], [30, -92, 14, -93]]) enemies.push(enemy(x, z, gx, gz)); }
        if (t === 40) say('Szymon', 'Szczecin, Szczecin, this is Gryf, come in...', 3, COL.damian);
        if (t === 20) say('Szymon', 'Come on, come on, come ON...', 2.5, COL.damian);
      }
      await say('Szymon', 'Szczecin, this is Gryf! Kołbaskowo is under attack! The Germans are across the border! Repeat, across the border!', 5, COL.damian);
      await say('Radio', '(...Gryf, this is Szczecin. Say again? Say again, Gryf?)', 3.5, COL.radio);
      await say('Szymon', "THEY'RE HERE! THEY'RE ALREADY HERE!", 2.5, COL.damian);
      // wave 3: the gas-mask squad
      Game.objective('Hold the checkpoint');
      spawnWave([[-2, -150, -2, -112, 0, { mask: 1 }], [2, -151, 2, -108, 0.3], [0, -155, -9, -115.5, 0.6], [-2, -158, 9, -115.5, 1], [2, -161, -5, -112, 1.5], [0, -164, 5, -112, 2], [-1, -168, 0, -114, 2.6], [1, -172, -1, -110, 3.2]]);
      await wait(5);
      await until(() => { updateCount(); return aliveIn(enemies) <= 2; });
      Game.objExtra = '';
      const tank = new Tank(0, -175); World.dyn.push(tank); Game.targets.push(tank);
      await wait(1.5);
      Audio.noise(3, 90, 1, 0.5, 'lowpass');
      await say('Szymon', 'What is that noise?', 2, COL.damian);
      await until(() => tank.p[2] > -150);
      await say('Marek', "TANK! We've got nothing that can stop that!", 2.6, COL.marek);
      await say('Marek', 'Fall back! Back to the truck! MOVE! MOVE!', 2.2, COL.marek);
      L.tank = tank;
      Game.checkpoint(3);
    }
    // ---------------- 3: retreat through the checkpoint to the truck ----------------
    if (cp <= 3) {
      if (cp === 3) { const tank = new Tank(0, -140); World.dyn.push(tank); Game.targets.push(tank); L.tank = tank; marek.pos = [-7, 0, -98.6]; kuba.pos = [6.5, 0, -98.6]; damian.pos = [-2.6, 0, -98.2]; await Game.fade(0, 1); }
      for (const a of World.actors) if (a.team === 'enemy' && !a.dead && a.pos[2] > -104) a.dead = true;
      if (ola) { ola.dead = true; ola.pos = [0, -50, 0]; }
      for (const s of squad) { s.holdPos = false; s.crouch = false; s.follow = pl; s.run = true; s.goal = null; }
      Game.objective('Fall back to the checkpoint', M1.checkpoint);
      let shelling = true;
      (async () => { while (shelling && live()) { await wait(rand(1.1, 2)); const p = pl.pos; const z = p[2] + rand(-25, 8), x = (Math.random() < 0.5 ? -1 : 1) * rand(6, 18); Audio.tone(1000, 0.6, 0.14, 'sine', -700); await wait(0.6); if (!shelling) break; World.explode([p[0] + x, 0, z], 6, 55, null, 1.1); if (Math.random() < 0.4) World.smoke([p[0] + x, 0, z], 4, 2, 6); } })();
      // the checkpoint has been taken from the forest side
      const cpE = [];
      for (const [x, z] of [[-7, -62], [-6, -58.5], [7, -66], [9, -65], [4, -56], [-3, -54], [12, -58], [-10, -52]]) cpE.push(enemy(x, z, null, null, { hold: true, crouch: Math.random() < 0.5, noArrive: true, yaw: 0 }));
      await until(() => pl.pos[2] > -84 || aliveIn(cpE) < 8);
      await say('Bartek', "They're at the checkpoint! They went round us through the trees!", 2.6, COL.kuba);
      Game.objective('Fight through the checkpoint', M1.checkpoint);
      await until(() => { Game.objExtra = `Enemies: ${aliveIn(cpE)}`; return aliveIn(cpE) === 0; });
      Game.objExtra = '';
      await say('Marek', 'Clear! Keep going! The truck is back by the road!', 2.6, COL.marek);
      Game.objective('Get to the truck', M1.truck);
      World.trigger(-60, -34, 60, -24, () => {
        say('Ola', "Tony, it's Ola. Trees on your left. I count five.", 2.8, COL.ola);
        for (const [x, z, gx, gz] of [[-28, -14, -10, -18], [-30, -20, -12, -24], [-26, -8, -8, -10], [28, 0, 10, -4], [30, 4, 12, 6]]) { const e = enemy(x, z, gx, gz); e.onArrive = s => { s.holdPos = true; }; }
      });
      World.trigger(-60, 12, 60, 18, () => {
        say('Bartek', 'More of them! By the trees!', 2, COL.kuba);
        for (const [x, z, gx, gz] of [[-24, 34, -9, 30], [24, 30, 9, 26], [-26, 40, -10, 38]]) { const e = enemy(x, z, gx, gz); e.onArrive = s => { s.holdPos = true; }; }
      });
      World.trigger(-60, -8, 60, 0, () => say('Marek', 'Keep moving! Do not stop!', 2, COL.marek));
      await until(() => near(M1.truck, 5));
      shelling = false;
      // escape cutscene in the back of the truck
      Game.cutscene = true; pl.locked = true; Game.marker = null; UI.setObjective('');
      await Game.fade(1, 2.5);
      for (const a of World.actors) if (a.team === 'enemy') a.dead = true;
      for (const s of squad) { s.follow = null; s.goal = null; }
      const zc = M1.truck[2] + 2;
      marek.pos = [M1.truck[0] - 0.75, 1.3, zc - 0.6]; marek.yaw = -PI / 2; kuba.pos = [M1.truck[0] + 0.75, 1.3, zc - 1.1]; kuba.yaw = PI / 2; damian.pos = [M1.truck[0] + 0.75, 1.3, zc - 2.5]; damian.yaw = PI / 2;
      for (const s of squad) { s.crouch = true; s.aimPose = 0.2; s.muzzle = 0; s.moving = false; s.update = function (dt) { this.vel = [0, 0, 0]; this.muzzle = 0; }; }
      const cam = { p: [M1.truck[0] - 0.2, 2.25, zc + 1.2], yaw: 0, pitch: -0.1, fov: 72 }; Game.cam = cam;
      await Game.fade(0, 1.5);
      const ride = { t: 0, update(dt) { this.t += dt; const v = Math.min(this.t * 2, 9) * dt; cam.p[2] += v; for (const s of squad) s.pos[2] += v; M1.truckObj.move(0, v); M1.truckLight.p[2] += v; cam.roll = Math.sin(this.t * 7) * 0.01; cam.p[1] = 2.4 + Math.sin(this.t * 11) * 0.02; } };
      World.dyn.push(ride);
      (async () => { for (let i = 0; i < 10 && live(); i++) { await wait(rand(0.8, 1.6)); World.explode([rand(-25, 25), 0, cam.p[2] - rand(30, 70)], 6, 0, null, 1.2); } })();
      await say('Bartek', 'The checkpoint... the tower. Ola was in the tower. OLA!', 3, COL.kuba);
      await wait(1);
      await say('Ola', "I'm out. I'm out. I'm in the trees behind you. Go. GO.", 3, COL.ola);
      await say('Szymon', 'They heard us. Szczecin heard us. Right?', 2.6, COL.damian);
      await say('Marek', 'Szczecin. Everyone back to Szczecin.', 2.6, COL.marek);
      await say('Tony', '(It was the last quiet night Poland had.)', 3.5, COL.tony);
      await Game.fade(1, 0.8);
      Game.trophy('border');
      if (pl.headshots >= 5) Game.trophy('headhunter');
      if (!Game.testActive) { Save.data.progress.mission = Math.max(Save.data.progress.mission, 1); Save.data.progress.cp = null; Save.write(); }
      Game.cutscene = false; Game.cam = null;
      await Game.missionComplete('Border Watch • Kołbaskowo border crossing');
      Game.load('camp1', 1);
    }
  }
};
