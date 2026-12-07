// ================= MISSION 2: HARBOUR OF FIRE =================
// Dawn at the Port of Szczecin. North (-Z) is the water. The ferry is moored along the quay (z -30),
// the terminal and the machine-gun nest face the plaza to the south, the container yard is east,
// the warehouses west, the fuel depot far east. The road from the city comes in from the south.
const M2 = { gate: [0, 0, 84], terminal: [-8, 0, -14], mg: [-4, 0, -8.5], armoury: [14, 0, -18], armDoor: [11.6, 1, -14.4], wh3: [-46, 0, 6], ferryGang: [-10, 0, -28.5], escape: [-80, 0, 12], quay: -30 };

LOOKS.civilian = () => {
  const coats = [[0.55, 0.2, 0.18], [0.2, 0.3, 0.55], [0.35, 0.35, 0.38], [0.55, 0.45, 0.3], [0.3, 0.45, 0.3], [0.6, 0.55, 0.5]];
  const hairs = [[0.15, 0.1, 0.07], [0.45, 0.3, 0.15], [0.8, 0.7, 0.45], [0.5, 0.5, 0.5], [0.1, 0.1, 0.1]];
  return { face: TILE.face, uniform: TILE.cloth, ucol: pick(coats), hair: pick(hairs), helmet: false, vest: false, gun: false, skinCol: pick([[0.95, 0.85, 0.8], [0.85, 0.7, 0.6], [1, 0.9, 0.85]]) };
};

function buildM2() {
  const W = World, Q = M2.quay;
  // water and the quay
  W.box(-200, -4, -200, 200, -2.4, Q, TILE.mud, { scale: 4 });
  W.deco(-200, -1.2, -200, 200, -1.15, Q, TILE.water, { scale: 4, faces: { py: 1 }, col: [0.75, 0.7, 0.65] });
  W.ground(-120, Q, 120, 130, TILE.concrete, 0, 4, [0.85, 0.83, 0.8]);
  W.box(-120, -2.4, Q - 0.6, 120, 0, Q, TILE.concrete, { scale: 2, col: [0.6, 0.6, 0.6] });
  W.wall(-120, 0, Q - 0.2, -11.5, 4, Q + 0.3); W.wall(-8.5, 0, Q - 0.2, 120, 4, Q + 0.3); W.wall(-11.5, 0, Q - 1, -8.5, 4, Q - 0.6);
  for (let x = -110; x <= 110; x += 9) B.drum(x, Q + 0.6, TILE.black);
  World.mb.slope([-11.4, 0.3, Q + 0.1], [-8.6, 0.3, Q + 0.1], [-8.6, 4.3, Q - 1.4], [-11.4, 4.3, Q - 1.4], TILE.metal, [0.7, 0.7, 0.7], 1, 2); // gangway
  W.deco(-120, 0.04, Q + 0.2, 120, 0.06, Q + 0.6, TILE.plain, { col: [0.85, 0.7, 0.15], faces: { py: 1 } }); // yellow edge line
  // roads
  W.deco(-4, 0.05, 20, 4, 0.07, 130, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  W.deco(-110, 0.05, 14, 110, 0.07, 22, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  // perimeter: a fence with the gate on the city side
  B.fence(-110, 60, -6, 60); B.fence(6, 60, 110, 60); B.fence(-110, Q, -110, 60); B.fence(110, Q, 110, 60);
  // invisible edges: the fence line has a gap for the gate; a corridor keeps Tony on the road outside it
  W.wall(-111, 0, 60, -6, 20, 61); W.wall(6, 0, 60, 111, 20, 61); W.wall(-6, 0, 100, 6, 20, 101); W.wall(-7, 0, 60, -6, 20, 100); W.wall(6, 0, 60, 7, 20, 100);
  W.wall(-111, 0, Q, -110, 20, 130); W.wall(110, 0, Q, 111, 20, 130);
  B.lamp(-6, 6, 58, [1.2, 0.95, 0.7], 14); B.lamp(6, 6, 58, [1.2, 0.95, 0.7], 14);
  W.box(7, 0, 62, 11, 2.6, 66, TILE.plaster); W.deco(6.8, 2.6, 61.8, 11.2, 2.8, 66.2, TILE.roof);
  // ---- the terminal (glass-fronted, flat roof) with the machine-gun nest in front ----
  B.building(-24, -26, -6, -12, 4.2, TILE.plaster, { doors: [{ side: 's', a: -17, b: -14 }], windows: [{ side: 's', a: -23, b: -18, y0: 0.9, y1: 3.4 }, { side: 's', a: -13, b: -7, y0: 0.9, y1: 3.4 }, { side: 'e', a: -24, b: -14, y0: 1, y1: 3.2 }], floor: TILE.tile, ceil: TILE.plaster });
  W.deco(-24.2, 4.2, -12.3, -5.8, 5, -12.1, TILE.sign, { col: [0.9, 0.9, 1] });
  for (let i = 0; i < 4; i++) W.box(-22 + i * 3.5, 0, -24, -20 + i * 3.5, 0.5, -22.6, TILE.wood, { scale: 1 });
  B.ceilingLight(-15, 4.2, -19, [1, 0.95, 0.85], 9);
  // the nest: sandbags in a horseshoe, open to the north
  const mg = M2.mg;
  B.sandbags(mg[0] - 2.2, mg[2] + 0.8, mg[0] + 2.2, mg[2] + 1.6, 1.05); B.sandbags(mg[0] - 2.2, mg[2] - 1.2, mg[0] - 1.4, mg[2] + 1.6, 1.05); B.sandbags(mg[0] + 1.4, mg[2] - 1.2, mg[0] + 2.2, mg[2] + 1.6, 1.05);
  // ---- container yard (east) ----
  const r = B.rng(77), cols = [[0.75, 0.25, 0.2], [0.25, 0.4, 0.7], [0.3, 0.55, 0.35], [0.85, 0.55, 0.2], [0.6, 0.6, 0.62], [0.55, 0.2, 0.45]];
  const container = (x, z, rot, y = 0, col) => { const c = col || pick(cols); if (rot) W.box(x - 3, y, z - 1.2, x + 3, y + 2.6, z + 1.2, TILE.corrugated, { col: c, scale: 2.6 }); else W.box(x - 1.2, y, z - 3, x + 1.2, y + 2.6, z + 3, TILE.corrugated, { col: c, scale: 2.6 }); };
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
    const x = 16 + i * 8 + (row % 2) * 2, z = 30 - row * 9; if (r() < 0.2) continue;
    container(x, z, false); if (r() < 0.45) container(x, z, false, 2.6);
  }
  container(14, M2.armoury[2] + 1.5, true, 0, [0.2, 0.35, 0.75]); // the armoury container (blue)
  W.deco(11, 0.4, M2.armoury[2] + 2.7, 12.2, 2.2, M2.armoury[2] + 2.72, TILE.black); // open door, facing the plaza
  W.deco(12.2, 0.4, M2.armoury[2] + 2.7, 12.25, 2.2, M2.armoury[2] + 3.9, TILE.corrugated, { col: [0.2, 0.35, 0.75] });
  W.deco(14.8, 1.4, M2.armoury[2] + 2.71, 16.6, 2.0, M2.armoury[2] + 2.73, TILE.sign, { unit: true });
  B.crate(9.5, M2.armoury[2] + 4, 0.9);
  // ---- warehouses (west); warehouse 3 has an open door facing the plaza ----
  B.building(-70, -20, -50, 0, 7, TILE.corrugated, { doors: [{ side: 'e', a: -14, b: -9 }], scale: 3, roofTile: TILE.corrugated });
  B.building(-70, 2, -50, 26, 7, TILE.corrugated, { doors: [{ side: 'e', a: 4, b: 9 }], windows: [{ side: 'e', a: 14, b: 20, y0: 4, y1: 6 }], scale: 3, roofTile: TILE.corrugated, floor: TILE.concrete });
  W.deco(-49.8, 5, 4, -49.7, 6.6, 9, TILE.stencil, { unit: true, col: [1, 1, 1] }); // "3"
  for (const [x, z] of [[-66, 6], [-66, 10], [-62, 22], [-56, 20], [-60, 14], [-66, 18]]) { B.crate(x, z, 1.4); if (r() < 0.6) B.crate(x, z, 1.2, 1.4); }
  for (const [x, z] of [[-58, 8], [-54, 14]]) W.box(x - 2.4, 0, z - 0.6, x + 2.4, 1.4, z + 0.6, TILE.wood, { scale: 1.2 });
  B.ceilingLight(-60, 7, 10, [0.9, 0.8, 0.6], 12); B.ceilingLight(-60, 7, 20, [0.9, 0.8, 0.6], 12);
  W.box(-100, 0, -24, -80, 6, 0, TILE.brick, { scale: 3 }); W.deco(-100.4, 6, -24.4, -79.6, 6.3, 0.4, TILE.roof);
  // ---- cranes on the quay ----
  for (const x of [-34, 30, 64]) {
    for (const [dx, dz] of [[-3, -2], [3, -2], [-3, 6], [3, 6]]) W.box(x + dx - 0.4, 0, Q + 3 + dz - 0.4, x + dx + 0.4, 16, Q + 3 + dz + 0.4, TILE.metal, { col: [0.85, 0.6, 0.2], scale: 2 });
    W.deco(x - 3.6, 16, Q - 14, x + 3.6, 18, Q + 10, TILE.metal, { col: [0.85, 0.6, 0.2] });
    W.deco(x - 2.2, 18, Q + 2, x + 2.2, 21, Q + 7, TILE.corrugated, { col: [0.85, 0.65, 0.25] });
  }
  // ---- fuel depot (far east) ----
  for (const [x, z] of [[82, -10], [96, -10], [82, 8], [96, 8]]) {
    World.mb.latheAt([[-0.5, 0.5], [0.5, 0.5], [0.56, 0.38], [0.6, 0]], 12, x, 5, z, 11, 10, 11, TILE.metal, [0.85, 0.85, 0.82]);
    W.wall(x - 5, 0, z - 5, x + 5, 10, z + 5, false);
  }
  W.deco(76, 0.04, -18, 104, 0.06, 16, TILE.concrete, { faces: { py: 1 }, col: [0.6, 0.6, 0.55] });
  // ---- plaza clutter for cover ----
  for (const [x, z] of [[-2, 10], [8, 4], [-12, 6], [3, 26], [-8, 34], [12, 40], [-16, 22]]) { if (r() < 0.5) B.crate(x, z, 1.2); else W.box(x - 1.6, 0, z - 0.5, x + 1.6, 0.95, z + 0.5, TILE.concrete); }
  for (const [x, z, f] of [[-20, 40, false], [20, 48, true]]) B.truck(x, z, f, false);
  W.box(4, 0, 30, 8.4, 1.6, 32, TILE.rust); W.deco(4.3, 1.6, 30.3, 8.1, 2.1, 31.7, TILE.black); // burnt car
  for (const x of [-8, 8]) B.lamp(x, 7, 0, [1.1, 0.95, 0.75], 16);
  B.lamp(-30, 7, 10, [1.1, 0.95, 0.75], 14); B.lamp(30, 7, 10, [1.1, 0.95, 0.75], 14);
  // fires and smoke columns over the city
  for (const [x, z] of [[-60, 120], [40, 140], [90, 110], [-20, 160]]) { World.env.lights.push({ p: [x, 4, z], c: [2, 0.9, 0.3], r: 30 }); }
}

// the passenger ferry, a moving object so it can leave at the end
class Ferry {
  constructor() { this.x = -12; this.z = M2.quay - 9; this.leaving = false; this.v = 0; }
  update(dt) { if (this.leaving) { this.v = Math.min(this.v + dt * 0.25, 1.6); this.z -= this.v * dt; this.x -= this.v * dt * 0.3; } }
  draw() {
    const b = M4.T(this.x, 0, this.z);
    const P = (x, y, z, sx, sy, sz, tile, col = [1, 1, 1], uv = [1, 1]) => GL.box(M4.chain(b, M4.T(x, y, z), M4.S(sx, sy, sz)), tile, col, uv);
    P(0, 1.2, 0, 64, 5, 16, TILE.metal, [0.25, 0.3, 0.45], [12, 2]); P(0, 3.9, 0, 64.2, 0.6, 16.2, TILE.plain, [0.85, 0.85, 0.85], [12, 1]);
    P(-30, 1.8, 0, 6, 4.4, 12, TILE.metal, [0.25, 0.3, 0.45]);
    P(-4, 6.5, 0, 40, 4.5, 13, TILE.plaster, [0.95, 0.95, 0.92], [8, 1]); P(-4, 6.8, -6.51, 38, 1.4, 0.02, TILE.window, [1, 1, 1], [16, 1]);
    P(-6, 10.2, 0, 26, 3, 11, TILE.plaster, [0.95, 0.95, 0.92], [5, 1]); P(-6, 10.4, -5.51, 24, 1.1, 0.02, TILE.window, [1, 1, 1], [10, 1]);
    P(6, 13.5, 0, 4, 5, 4, TILE.metal, [0.75, 0.15, 0.12]); P(6, 16.2, 0, 4.2, 0.6, 4.2, TILE.black);
    P(-18, 12.5, 0, 8, 1.6, 9, TILE.window, [1, 1, 1], [3, 1]);
    for (let i = 0; i < 5; i++) P(-24 + i * 9, 9.2, 6.6, 3, 1.4, 1.2, TILE.plain, [0.95, 0.5, 0.1]); // lifeboats
  }
}

// Müller's attack helicopter: circles the harbour, strafes Tony, fires rockets. Two RPG hits bring it down.
class Heli {
  constructor() { this.p = [120, 30, -60]; this.yaw = 0; this.ang = 0; this.hits = 0; this.state = 'arrive'; this.t = 0; this.rot = 0; this.fireT = 3; this.vel = [0, 0, 0]; this.dead = false; this.light = World.addLight(this.p, [0.6, 0.15, 0.1], 10); this.noiseT = 0; this.runT = 6; }
  center() { return this.p; }
  rocketHit(o, n, L, owner) { if (this.state === 'crash' || this.state === 'gone' || owner !== World.player) return null; const t = World.rayBox(o, n, [this.p[0] - 3.2, this.p[1] - 1.8, this.p[2] - 3.2], [this.p[0] + 3.2, this.p[1] + 1.6, this.p[2] + 3.2], L); if (t < 0) return null; this.hit(); return t; }
  hit() {
    this.hits++; World.smoke(this.p, 6, 1.5, 3); Audio.boom(this.p, 0.8);
    if (this.hits >= 2) { this.state = 'crash'; this.t = 0; Game.trophy('heli'); }
    else { this.state = 'circle'; this.runT = 4; }
  }
  update(dt) {
    this.t += dt; this.rot += dt * 30; this.noiseT -= dt;
    if (this.noiseT <= 0) { this.noiseT = 0.11; Audio.noise(0.12, 160, 1.2, this.state === 'gone' ? 0 : 0.28, 'lowpass', this.p); }
    const pl = World.player; const want = pl ? pl.pos : [0, 0, 0];
    let target = null, speed = 16;
    if (this.state === 'arrive') { target = [20, 22, 10]; if (dist3(this.p, target) < 6) { this.state = 'circle'; this.t = 0; } }
    else if (this.state === 'circle') {
      this.ang += dt * 0.35; target = [Math.cos(this.ang) * 45 - 5, 22 + Math.sin(this.t) * 2, Math.sin(this.ang) * 35 + 10];
      this.runT -= dt; if (this.runT <= 0) { this.state = 'run'; this.t = 0; this.runFrom = this.p.slice(); }
    } else if (this.state === 'run') {
      // a strafing run straight over Tony
      target = [want[0], 15, want[2]]; speed = 20;
      this.fireT -= dt;
      if (this.fireT <= 0 && pl && World.canSee(this.p, pl.eye())) {
        this.fireT = 0.09; const tp = pl.eye(); const miss = Math.random() > 0.12 * DIFF[SET().difficulty].enemyAcc;
        const end = miss ? [tp[0] + rand(-4, 4), 0.05, tp[2] + rand(-4, 4)] : tp;
        World.tracer([this.p[0], this.p[1] - 1.5, this.p[2]], end, [1, 0.6, 0.3]); Audio.shot('enemy', this.p);
        if (!miss) pl.damage(rand(9, 14), this.p); else World.dust(end, 2, [0.5, 0.48, 0.44], 2, 0.2, 0.5);
      }
      if (this.t > 2.4 && this.t < 2.6 && !this.fired) {
        this.fired = true;
        for (const dx of [-3, 3]) { const d = [want[0] + dx - this.p[0], want[1] - this.p[1], want[2] - this.p[2]], L = Math.hypot(...d); World.rockets.push(new Rocket([this.p[0], this.p[1] - 1.5, this.p[2]], d.map(x => x / L), this, 40, 70, 6)); }
      }
      if (dist2(this.p[0], this.p[2], want[0], want[2]) < 8 || this.t > 7) { this.state = 'circle'; this.runT = rand(5, 8); this.fired = false; }
    } else if (this.state === 'crash') {
      this.vel[1] -= 6 * dt; this.p[1] += this.vel[1] * dt; this.yaw += dt * 6; this.p[0] -= dt * 6; this.p[2] -= dt * 8;
      if (Math.random() < 0.6) World.smoke(this.p, 1, 1.2, 3);
      if (Math.random() < 0.3) World.spark(this.p, 3, [1, 0.6, 0.2], 4, 0.1, 0.4);
      if (this.p[1] < 1) { this.state = 'gone'; World.explode([this.p[0], 0.5, this.p[2]], 10, 0, null, 2.2); World.smoke(this.p, 12, 3, 8); World.flash = [1, 0.7, 0.4, 0.4]; this.light.r = 0; }
      return;
    } else return;
    const d = [target[0] - this.p[0], target[1] - this.p[1], target[2] - this.p[2]], L = Math.hypot(...d);
    if (L > 0.1) { for (let i = 0; i < 3; i++) this.vel[i] += (d[i] / L * speed - this.vel[i]) * clamp(dt * 1.2, 0, 1); }
    for (let i = 0; i < 3; i++) this.p[i] += this.vel[i] * dt;
    this.yaw += angDiff(this.yaw, Math.atan2(-this.vel[0], -this.vel[2])) * clamp(dt * 2, 0, 1);
    this.light.p = this.p.slice();
  }
  draw() {
    if (this.state === 'gone') return;
    const tilt = this.state === 'crash' ? 0.6 : -clamp(Math.hypot(this.vel[0], this.vel[2]) / 40, 0, 0.3);
    const b = M4.chain(M4.T(this.p[0], this.p[1], this.p[2]), M4.RY(this.yaw), M4.RX(tilt));
    const G = GL.meshes, P = (mesh, x, y, z, sx, sy, sz, tile, col = [0.7, 0.72, 0.75], rx = 0) => GL.drawMesh(mesh, M4.chain(b, M4.T(x, y, z), M4.RX(rx), M4.S(sx, sy, sz)), tile, col);
    P(G.torso, 0, 0, -0.5, 2.2, 2.4, 6, TILE.greycamo, [0.7, 0.72, 0.75], PI / 2);
    P(G.head, 0, 0.35, -3.2, 1.3, 1.5, 1.6, TILE.window, [0.6, 0.7, 0.8], -PI / 2);
    P(G.limb, 0, 0.3, 4.6, 0.6, 6, 0.7, TILE.greycamo, [0.7, 0.72, 0.75], PI / 2);
    P(G.rbox, 0, 1.2, 7.5, 0.2, 1.8, 1.4, TILE.greycamo);
    P(G.rbox, 0, -1.3, 0, 4.6, 0.25, 0.8, TILE.greycamo); // stub wings with rocket pods
    for (const sx of [-2.2, 2.2]) P(G.limb, sx, -1.6, -0.2, 0.5, 1.8, 0.5, TILE.black, [0.5, 0.5, 0.5], PI / 2);
    P(G.rbox, 0, 1.45, 0, 0.5, 0.5, 0.5, TILE.black);
    for (let i = 0; i < 4; i++) GL.box(M4.chain(b, M4.T(0, 1.75, 0), M4.RY(this.rot + i * PI / 2), M4.T(0, 0, -4.5), M4.S(0.4, 0.06, 9)), TILE.black, [0.3, 0.3, 0.3]);
    GL.box(M4.chain(b, M4.T(0.25, 1.2, 7.6), M4.RX(this.rot * 1.5), M4.S(0.05, 2.4, 0.3)), TILE.black);
    GL.box(M4.chain(b, M4.T(0, -1.3, -2), M4.S(0.25)), TILE.glow, [1, 0.15, 0.1], [1, 1], Math.sin(World.time * 8) > 0 ? 1 : 0.2);
  }
}

Levels.m2 = {
  name: 'Mission 2 — Harbour of Fire', ambience: 'day',
  env: () => ({ sun: [0.7, -0.35, -0.6], sunCol: [0.95, 0.6, 0.38], amb: [0.42, 0.36, 0.36], fog: [0.5, 0.36, 0.3], fogD: 0.014, sky: [0.58, 0.4, 0.32], lights: [] }),
  build() { buildM2(); },
  spawn(cp) { return [[0, 0, 80, 0], [-6, 0, -4, PI], [-4, 0, -3, PI], [-24, 0, 12, PI / 2]][cp] || [0, 0, 80, 0]; },
  loadout(pl) { const w = Save.data.progress.loadout || 'beryl'; if (w !== 'beryl') pl.setLoadout(w); pl.grenades = 3; pl.ammo[pl.loadout[0]].res += 60; },
  onKill(a, head) {
    const pl = World.player; if (pl.mounted) { this.mgKills = (this.mgKills || 0) + 1; if (this.mgKills >= 25) Game.trophy('gunner'); }
    const now = World.time; this.nadeKills = (this.nadeKills || []).filter(t => now - t < 0.2);
    if (!head && World.lastBoom != null && now - World.lastBoom < 0.2) { this.nadeKills.push(now); if (this.nadeKills.length >= 3) Game.trophy('nade'); }
  },
  update(dt) { },
  async script(cp, g) {
    const pl = World.player, L = this; L.mgKills = 0;
    const live = () => g === Game.gen;
    const ally = (name, x, z, look, o = {}) => { const s = new Soldier(Object.assign({ team: 'ally', x, z, look, name, invuln: true, acc: 1 }, o)); World.actors.push(s); return s; };
    const marek = ally('Marek', 2.5, 82, LOOKS.marek()), bartek = ally('Bartek', -2, 83, LOOKS.kuba()), szymon = ally('Szymon', 1, 85, LOOKS.damian());
    const squad = [marek, bartek, szymon];
    const enemy = (x, z, gx, gz, o = {}) => { const e = new Soldier(Object.assign({ team: 'enemy', x, z, yaw: 0, goal: gx == null ? null : [gx, 0, gz], alert: true, acc: 0.9 }, o)); if (!o.noArrive) e.onArrive = s => { s.holdPos = Math.random() < 0.65; s.crouch = Math.random() < 0.5; }; World.actors.push(e); return e; };
    const aliveIn = list => list.filter(e => !e.dead).length;
    const ferry = new Ferry(); World.dyn.push(ferry);
    // civilians walk to the gangway and board
    const civs = [];
    const civilian = (x, z, route, o = {}) => {
      const c = new Soldier(Object.assign({ team: 'npc', x, z, look: LOOKS.civilian(), armed: false, name: 'civilian' }, o)); c.run = true; c.noclip = true; c.speed = rand(0.75, 0.95);
      const next = () => { if (!route.length) { c.dead = true; c.boarded = true; const i = World.actors.indexOf(c); if (i >= 0) World.actors.splice(i, 1); return; } c.goal = route.shift(); c.run = true; c.onArrive = next; };
      next(); World.actors.push(c); civs.push(c); return c;
    };
    const toFerry = (x) => [[x, 0, 12], [-10, 0, -4], [-10, 0, -27], [-10, 0, -29.5]];
    let civFlow = true;
    (async () => { while (live()) { await wait(rand(1.6, 3)); if (!civFlow) continue; const sx = rand(-60, 30); civilian(sx, rand(14, 22), [[-10, 0, rand(8, 14)], [-10, 0, -4], [-10, 0, -27], [-10, 0, -29.5]]); } })();
    Game.placeGold('m2', -68.5, 0.15, 24.8);
    // ---------------- 0: through the plaza to the terminal ----------------
    if (cp <= 0) {
      for (const s of squad) s.follow = pl;
      await Game.fade(0, 0.8);
      await say('Marek', 'Port of Szczecin. The last ferry out is loading civilians. Bound for Ystad.', null, COL.marek);
      await say('Kapitan', 'Gryf, this is Zieliński. Müller dropped paratroopers into the container yard an hour ago. Clear the road to the terminal.', null, COL.kapitan);
      Game.objective('Get to the ferry terminal', M2.terminal);
      const paras = [];
      for (const [x, z, gx, gz] of [[18, 36, 10, 40], [24, 28, 14, 30], [30, 22, 8, 24], [-14, 44, -10, 34], [12, 12, 3, 26], [20, 6, 8, 4], [-20, 30, -16, 22], [26, 14, -2, 10]]) paras.push(enemy(x, z, gx, gz, { alert: false }));
      await until(() => pl.pos[2] < 56);
      say('Bartek', 'Movement in the containers! Paratroopers!', 2.4, COL.kuba);
      Game.alertAll = true; for (const e of paras) e.state = 'combat';
      await until(() => { Game.objExtra = aliveIn(paras) ? `Paratroopers: ${aliveIn(paras)}` : ''; return aliveIn(paras) <= 1 && near(M2.terminal, 16); });
      Game.alertAll = false; Game.objExtra = '';
      Game.checkpoint(1);
    }
    // ---------------- 1: the machine gun ----------------
    let mgObj = null;
    if (cp <= 1) {
      if (cp === 1) await Game.fade(0, 1);
      marek.follow = bartek.follow = szymon.follow = null;
      marek.pos = [-8, 0, -5]; bartek.pos = [6, 0, -6]; szymon.pos = [-1, 0, -9];
      marek.goal = [-9, 0, -6]; bartek.goal = [6, 0, -7]; szymon.goal = [0.5, 0, -10];
      for (const s of squad) { s.holdPos = true; s.crouch = true; }
      const ola = ally('Ola', -15, 0, LOOKS.ola(), { hold: true, crouch: true, acc: 2.4 }); ola.pos = [-15, 4.56, -13];
      await say('Ola', "I'm on the terminal roof. I can see the whole plaza. They're massing on the city road.", null, COL.ola);
      await say('Marek', "The ferry needs time to load. Was, that UKM in the nest. Get on it.", null, COL.marek);
      Game.objective('Man the machine gun', [M2.mg[0], 1.2, M2.mg[2]]);
      const gunPos = [M2.mg[0], 0, M2.mg[2]];
      mgObj = { draw() { if (pl.mounted) return; const b = M4.chain(M4.T(gunPos[0], 0, gunPos[2] + 0.4), M4.RY(PI)); GL.drawMesh(GL.meshes.rbox, M4.chain(b, M4.T(0, 1.05, -0.2), M4.S(0.12, 0.14, 0.8)), TILE.black, [0.7, 0.7, 0.7]); GL.drawMesh(GL.meshes.rbox, M4.chain(b, M4.T(0, 1.08, -0.85), M4.S(0.05, 0.05, 0.6)), TILE.black); for (const a of [0, 2.1, 4.2]) GL.box(M4.chain(b, M4.T(0, 0.5, 0), M4.RY(a), M4.RX(0.35), M4.S(0.04, 1, 0.04)), TILE.black); } };
      World.dyn.push(mgObj);
      let mounted = false;
      const mgIt = Game.addInteract({ pos: [M2.mg[0], 1.1, M2.mg[2] + 0.4], r: 2.4, wide: true, label: 'Use the machine gun', use: () => { mgIt.enabled = false; pl.mount({ pos: [M2.mg[0], 0, M2.mg[2] - 0.4], yaw: PI, arc: 1.15 }); mounted = true; } });
      await until(() => mounted);
      Game.canDismount = false;
      UI.hint(Input.touch ? 'Hold FIRE in bursts. If the barrel overheats you have to wait for it to cool.' : 'Fire in bursts. If the barrel OVERHEATS you have to wait for it to cool.', 6);
      Game.objective('Hold the plaza while the ferry loads');
      const foes = []; let t = 95, trickle = 0, trucksIn = false;
      const truck = (x0, stopZ) => {
        const tr = { p: [x0, 0, 140], stopped: false, draw() { const b = M4.chain(M4.T(this.p[0], 0, this.p[2]), M4.RY(PI)); const P = (x, y, z, sx, sy, sz, tile, col = [0.9, 0.9, 0.95]) => GL.box(M4.chain(b, M4.T(x, y, z), M4.S(sx, sy, sz)), tile, col, [2, 1]); P(0, 1.6, -2.6, 2.4, 1.9, 2, TILE.greycamo); P(0, 1.0, 1.2, 2.6, 0.8, 5.4, TILE.greycamo); P(0, 2.3, 1.2, 2.6, 1.8, 5.4, TILE.canvas, [0.6, 0.62, 0.66]); for (const z of [-2.6, 0.8, 2.6]) for (const x of [-1.15, 1.15]) P(x, 0.5, z, 0.4, 1, 1, TILE.tyre, [1, 1, 1]); GL.box(M4.chain(b, M4.T(-0.8, 1.2, -3.62), M4.S(0.3, 0.2, 0.05)), TILE.glow, [1, 0.9, 0.7], [1, 1], 1); GL.box(M4.chain(b, M4.T(0.8, 1.2, -3.62), M4.S(0.3, 0.2, 0.05)), TILE.glow, [1, 0.9, 0.7], [1, 1], 1); },
          update(dt) { if (!this.stopped) { this.p[2] -= dt * 14; Audio.noise(0.05, 150, 1, 0.06, 'lowpass', this.p); if (this.p[2] <= stopZ) { this.stopped = true; for (let i = 0; i < 6; i++) setTimeout(() => { if (live()) foes.push(enemy(this.p[0] + rand(-1.5, 1.5), this.p[2] + 4, this.p[0] + rand(-12, 12), this.p[2] - rand(6, 18))); }, i * 500); } } } };
        World.dyn.push(tr); Game.targets.push({ hit: (o, d, m) => { const tt = World.rayBox(o, d, [tr.p[0] - 1.4, 0, tr.p[2] - 4], [tr.p[0] + 1.4, 3.2, tr.p[2] + 4], m); if (tt < 0) return false; World.impact([o[0] + d[0] * tt, o[1] + d[1] * tt, o[2] + d[2] * tt], [0, 0, 1]); return true; } });
      };
      while (t > 0 && live()) {
        await wait(0.25); t -= 0.25; trickle -= 0.25;
        Game.objExtra = `Ferry loading: ${Math.ceil(t)}s   Enemies: ${aliveIn(foes)}`;
        if (trickle <= 0 && aliveIn(foes) < 9) { trickle = rand(1.2, 2.4); const fromYard = Math.random() < 0.35; foes.push(fromYard ? enemy(rand(20, 40), rand(10, 40), rand(4, 14), rand(6, 24)) : enemy(rand(-10, 10), rand(70, 90), rand(-18, 18), rand(16, 40))); }
        if (!trucksIn && t < 70) { trucksIn = true; say('Ola', 'Trucks on the city road! Two of them!', 2.4, COL.ola); truck(-2.5, 46); setTimeout(() => live() && truck(2.5, 54), 2500); }
        if (t === 50) say('Bartek', "They're in the containers again, right side!", 2.4, COL.kuba);
        if (t === 30) say('Marek', 'Keep that gun talking, Was!', 2, COL.marek);
      }
      // the helicopter arrives and hits the nest
      const heli = new Heli(); World.dyn.push(heli); World.rocketTargets.push(heli); L.heli = heli;
      Audio.noise(3, 140, 1, 0.5, 'lowpass');
      await say('Szymon', 'What is that? WHAT IS THAT?', 2, COL.damian);
      await wait(1.5);
      World.explode([M2.mg[0] + 1, 0.6, M2.mg[2] + 2], 4, 25, null, 1.4); World.flash = [1, 0.8, 0.5, 0.5];
      pl.dismount(); pl.pos = [M2.mg[0], 0, M2.mg[2] - 2]; pl.vel = [0, 4, -3]; mgObj.draw = () => { };
      for (const e of foes) if (!e.dead && e.pos[2] > 30) { e.dead = true; e.pos = [0, -50, 0]; }
      Game.checkpoint(2);
    }
    // ---------------- 2: the helicopter ----------------
    if (cp <= 2) {
      let heli = L.heli;
      if (cp === 2) { heli = new Heli(); heli.p = [40, 25, 30]; heli.state = 'circle'; World.dyn.push(heli); World.rocketTargets.push(heli); L.heli = heli; marek.pos = [-9, 0, -6]; bartek.pos = [6, 0, -7]; szymon.pos = [0.5, 0, -10]; for (const s of squad) { s.holdPos = true; s.crouch = true; } await Game.fade(0, 1); }
      await say('Marek', 'HELICOPTER! Get under cover!', 2, COL.marek);
      await say('Szymon', "There's a rocket launcher in the armoury! The blue container by the crane!", null, COL.damian);
      Game.objective('Get the rocket launcher', M2.armDoor);
      let gotIt = false;
      Game.addInteract({ pos: M2.armDoor, r: 2.6, wide: true, label: 'Take the RPG-7', use: it => { it.enabled = false; gotIt = true; pl.prevPrimary = pl.loadout[0]; pl.loadout[0] = 'rpg'; pl.ammo.rpg = { mag: 1, res: 5 }; pl.cur = 0; pl.swapT = 0.5; Audio.reload(1); } });
      const foes = [];
      (async () => { while (live() && heli.state !== 'gone') { await wait(rand(5, 8)); if (aliveIn(foes) < 4) foes.push(enemy(rand(-10, 10), rand(60, 80), rand(-14, 14), rand(14, 34))); } })();
      await until(() => gotIt);
      UI.hint(Input.touch ? 'AIM, then FIRE. Rockets are slow: aim where the helicopter is going.' : 'Aim with RIGHT MOUSE and fire. Rockets are slow: aim ahead of the helicopter. R to reload.', 7);
      Game.objective('Shoot down the helicopter');
      let ammoWarned = false;
      await until(() => {
        Game.objExtra = `Hits: ${heli.hits} / 2`;
        if (pl.ammo.rpg && pl.ammo.rpg.mag + pl.ammo.rpg.res === 0 && !ammoWarned) { ammoWarned = true; say('Szymon', 'More rockets in the armoury!', 2, COL.damian); const it = Game.addInteract({ pos: M2.armDoor, r: 2.6, wide: true, label: 'Take more rockets', use: () => { pl.ammo.rpg.res += 4; ammoWarned = false; it.enabled = false; Audio.reload(1); } }); }
        return heli.state === 'crash' || heli.state === 'gone';
      });
      Game.objExtra = '';
      await say('Bartek', 'YES! It’s going down!', 2, COL.kuba);
      await until(() => heli.state === 'gone');
      await wait(1);
      if (pl.loadout[0] === 'rpg') { pl.loadout[0] = pl.prevPrimary || 'beryl'; if (!pl.ammo[pl.loadout[0]]) pl.giveWeapon(pl.loadout[0]); pl.cur = 0; pl.swapT = 0.5; }
      for (const e of foes) if (!e.dead) e.damage(999, null, false);
      Game.checkpoint(3);
    }
    // ---------------- 3: warehouse 3, the civilians, the fuel depot ----------------
    if (cp <= 3) {
      if (cp === 3) await Game.fade(0, 1);
      civFlow = false;
      for (const s of squad) { s.holdPos = false; s.crouch = false; s.follow = pl; s.goal = null; }
      await say('Marek', "Ferry's ready to cast off. But there are still people hiding in warehouse 3!", null, COL.marek);
      await say('Kapitan', 'Gryf, the captain will give you three minutes. Not one more.', null, COL.kapitan);
      Game.objective('Clear warehouse 3', [-49, 0, 6.5]);
      // civilians hiding at the back of the warehouse
      const hiders = [];
      for (const [x, z] of [[-67, 13], [-67, 15], [-66, 16.5], [-68, 20], [-65.5, 21.5], [-67.5, 23]]) { const c = new Soldier({ team: 'npc', x, z, look: LOOKS.civilian(), armed: false, crouch: true, yaw: -PI / 2 }); World.actors.push(c); hiders.push(c); }
      const wh = [];
      for (const [x, z] of [[-55, 6], [-58, 12], [-62, 16], [-56, 22], [-63, 8], [-60, 24], [-53, 18], [-66, 3]]) wh.push(enemy(x, z, null, null, { hold: true, noArrive: true, yaw: -PI / 2, crouch: Math.random() < 0.4, alert: false, alertR: 22 }));
      await until(() => pl.pos[0] < -46);
      Game.alertAll = true;
      await until(() => { Game.objExtra = `Enemies: ${aliveIn(wh)}`; return aliveIn(wh) === 0; });
      Game.alertAll = false; Game.objExtra = '';
      await say('Tony', "It's alright! We're Polish Army! Get to the ferry, now, go!", null, COL.tony);
      Game.objective('Get the civilians to the ferry', M2.ferryGang);
      let boarded = 0;
      for (const c of hiders) { c.crouch = false; c.noclip = true; const route = [[-49, 0, 6.5], [-30, 0, 10], [-10, 0, -4], [-10, 0, -27], [-10, 0, -29.5]]; c.run = true; c.speed = 0.8; const next = () => { if (!route.length) { c.dead = true; c.pos = [0, -60, 0]; boarded++; return; } c.goal = route.shift(); c.onArrive = next; }; next(); }
      // harassment while they run
      const harass = [];
      for (const [x, z, gx, gz] of [[-10, 70, -12, 30], [10, 72, 4, 32], [24, 40, 12, 24], [-30, 60, -24, 34], [0, 80, -6, 40]]) harass.push(enemy(x, z, gx, gz));
      const civAlive = () => hiders.filter(c => !c.dead || c.pos[1] < -30).length;
      for (const c of hiders) { const d0 = c.damage.bind(c); c.damage = function (n, src) { if (src && src.team === 'enemy') { this.hp -= n; if (this.hp <= 0) { this.dead = true; this.lost = true; } } }; c.hp = 160; }
      let lastT = 90;
      const t0 = World.time;
      await until(() => { const left = hiders.filter(c => !c.dead).length; lastT = 90 - (World.time - t0); Game.objExtra = `Civilians boarded: ${boarded} / ${hiders.length}`; return left === 0 || lastT <= 0; });
      Game.objExtra = '';
      if (boarded === hiders.length) Game.trophy('everyone');
      if (boarded > 0) await say('Ola', `They're aboard! ${boarded} of them, they made it!`, 2.6, COL.ola);
      // the fuel depot goes up
      await say('Szymon', "Shells incoming on the fuel depot! It's going to blow!", 2.4, COL.damian);
      await say('Marek', 'Get away from the docks! West! RUN!', 2, COL.marek);
      Game.objective('Get away from the fuel depot', M2.escape);
      ferry.leaving = true;
      let chain = true;
      (async () => {
        const tanks = [[82, -10], [96, -10], [82, 8], [96, 8]];
        for (const [x, z] of tanks) { if (!live()) return; World.explode([x, 6, z], 14, 0, null, 2.6); World.smoke([x, 6, z], 14, 4, 10); World.env.lights.push({ p: [x, 8, z], c: [3, 1.4, 0.4], r: 50 }); World.flash = [1, 0.6, 0.3, 0.5]; await wait(0.9); }
        // the fire races west along the quay after Tony
        let fx = 70;
        while (chain && live() && fx > -110) {
          await wait(0.5); fx -= rand(4, 7);
          World.explode([fx, 0.5, M2.quay + rand(2, 12)], 6, 0, null, 1.2);
          if (Math.random() < 0.5) World.env.lights.push({ p: [fx, 2, M2.quay + 6], c: [1.8, 0.8, 0.3], r: 16 });
          if (pl.pos[0] > fx - 3 && Math.abs(pl.pos[2] - (M2.quay + 7)) < 14) pl.damage(26, [fx, 0.5, pl.pos[2]]);
        }
      })();
      await until(() => near(M2.escape, 8));
      chain = false;
      // ending: watching the ferry leave from the west quay
      Game.cutscene = true; pl.locked = true; Game.marker = null; UI.setObjective('');
      for (const a of World.actors) if (a.team === 'enemy') a.dead = true;
      marek.follow = bartek.follow = szymon.follow = null;
      marek.pos = [-78, 0, -26]; bartek.pos = [-76, 0, -25.5]; szymon.pos = [-80, 0, -25]; for (const s of squad) { s.yaw = 0; s.goal = null; s.crouch = false; s.update = function () { this.vel = [0, 0, 0]; this.muzzle = 0; }; s.aimPose = 0.2; }
      const cam = { p: [-77, 1.8, -21], yaw: 0, pitch: 0.02, fov: 55 }; Game.cam = cam;
      cam.yaw = M4.lookAt(cam.p, [ferry.x, 6, ferry.z]).yaw;
      await wait(1);
      await say('Bartek', 'They made it. They actually made it.', 2.6, COL.kuba);
      await say('Marek', 'They did.', 2, COL.marek);
      for (let i = 0; i < 90; i++) { cam.yaw += angDiff(cam.yaw, M4.lookAt(cam.p, [ferry.x, 6, ferry.z]).yaw) * 0.05; await wait(1 / 60); }
      await say('Ola', 'Half the harbour is on fire.', 2.4, COL.ola);
      await say('Kapitan', 'Gryf, fall back to the old town. Szczecin is not lost. Not yet.', 3.4, COL.kapitan);
      await say('Tony', '(It was lost by the end of the week.)', 3.4, COL.tony);
      await Game.fade(1, 0.8);
      Game.trophy('harbour');
      if (!Game.testActive) { Save.data.progress.mission = Math.max(Save.data.progress.mission, 2); Save.data.progress.cp = null; Save.write(); }
      Game.cutscene = false; Game.cam = null; pl.locked = false;
      await Game.missionComplete('Harbour of Fire • Port of Szczecin');
      Game.load('camp1', 1);
    }
  }
};
