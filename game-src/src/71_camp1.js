// ================= ACT I CAMP: SZCZECIN ARMY BASE =================
// Layout (metres): north is -Z. Barracks NW, mess hall NE, command tent north of the parade ground,
// shooting range SE, vehicle yard SW, gate in the south fence.
const CAMP = { bed: [-38.6, 0, -35.8], tent: [0, 0, -24], photo: [-29.65, 1.55, -37.79], boot: [-33.75, 0.2, -37.2] };

function buildCamp1() {
  const W = World;
  // ground
  W.ground(-120, -120, 120, 120, TILE.grass, 0, 5);
  W.deco(-3.5, 0.01, -14, 3.5, 0.03, 60, TILE.asphalt, { scale: 4, faces: { py: 1 } });
  W.deco(-16, 0.015, -18, 16, 0.035, 8, TILE.concrete, { scale: 3, faces: { py: 1 } });
  W.deco(-40, 0.01, -21, -14, 0.03, -16, TILE.concrete, { scale: 3, faces: { py: 1 }, layer: 2 });
  W.deco(14, 0.01, -19, 40, 0.03, -15, TILE.concrete, { scale: 3, faces: { py: 1 }, layer: 2 });
  W.deco(-46, 0.01, 8, -12, 0.03, 44, TILE.mud, { scale: 3, faces: { py: 1 } });
  // perimeter fence with gate
  B.fence(-50, -50, 50, -50); B.fence(-50, -50, -50, 50); B.fence(50, -50, 50, 50);
  B.fence(-50, 50, -5, 50); B.fence(5, 50, 50, 50);
  B.watchtower(-46, -46); B.watchtower(46, -46); B.watchtower(-46, 46); B.watchtower(46, 46);
  // gate: barrier + guard hut
  W.deco(-4.8, 0.9, 49.9, 4.5, 1.05, 50.1, TILE.sign, { scale: 1, col: [1, 0.3, 0.3] });
  W.box(6, 0, 46, 9, 2.6, 49, TILE.plaster, { scale: 2 }); W.deco(5.8, 2.6, 45.8, 9.2, 2.8, 49.2, TILE.roof);
  W.deco(5.98, 1.1, 46.6, 6.0, 2.0, 48.4, TILE.window, { unit: true });
  B.lamp(-5.5, 4.5, 50.8); B.lamp(5.5, 4.5, 51);
  // parade ground: flag + lamps
  B.flagpole(-10, -4);
  B.lamp(-14, 5, -16); B.lamp(14, 5, -16); B.lamp(-14, 5, 6); B.lamp(14, 5, 6); B.lamp(-4.5, 5, 30); B.lamp(4.5, 5, 18);
  // ---------- BARRACKS (brick, NW) ----------
  const bx0 = -40, bx1 = -18, bz0 = -38, bz1 = -22, bh = 3.2;
  B.building(bx0, bz0, bx1, bz1, bh, TILE.brick, { doors: [{ side: 's', a: -30, b: -28.6 }], windows: [{ side: 's', a: -37, b: -35, y0: 1.1, y1: 2.2 }, { side: 's', a: -24, b: -21, y0: 1.1, y1: 2.2 }, { side: 'n', a: -38, b: -36.5, y0: 1.3, y1: 2.3 }, { side: 'n', a: -23, b: -21, y0: 1.3, y1: 2.3 }], floor: TILE.floor, ceil: TILE.plaster, roofTile: TILE.roof });
  // inner walls (plaster) along z = -30 with doors into the three rooms
  const iw = (x0, z0, x1, z1) => W.box(x0, 0, z0, x1, bh, z1, TILE.plaster, { scale: 3 });
  iw(-39.85, -30.1, -37.5, -29.9); iw(-36.3, -30.1, -32.4, -29.9); iw(-31.2, -30.1, -25.4, -29.9); iw(-24.2, -30.1, -18.15, -29.9);
  W.box(-37.5, 2.3, -30.1, -36.3, bh, -29.9, TILE.plaster); W.box(-32.4, 2.3, -30.1, -31.2, bh, -29.9, TILE.plaster); W.box(-25.4, 2.3, -30.1, -24.2, bh, -29.9, TILE.plaster);
  iw(-33.1, -37.85, -32.9, -30.1); iw(-26.1, -37.85, -25.9, -30.1);
  B.ceilingLight(-36.2, bh, -34); B.ceilingLight(-29.5, bh, -34, [0.7, 0.65, 0.5], 6); B.ceilingLight(-22, bh, -34); B.ceilingLight(-34, bh, -26); B.ceilingLight(-24, bh, -26);
  // Tony's room (x -40..-33): bed, locker with the boot, desk, poster
  W.box(-39.8, 0, -37.7, -38.8, 0.45, -35.4, TILE.bunk, { scale: 1 }); W.deco(-39.78, 0.45, -37.65, -38.82, 0.6, -35.45, TILE.mattress, { scale: 1 });
  W.deco(-39.7, 0.6, -37.6, -39.0, 0.72, -37.05, TILE.cloth); // pillow
  // locker: open front so you can see inside (back, sides, top, shelf)
  const lx0 = -34.4, lx1 = -33.2, lz0 = -37.85, lz1 = -37.2;
  W.box(lx0, 0, lz0, lx1, 2.0, lz0 + 0.05, TILE.metal, { col: [0.6, 0.7, 0.6] }); W.box(lx0, 0, lz0, lx0 + 0.05, 2.0, lz1, TILE.metal, { col: [0.6, 0.7, 0.6] });
  W.box(lx1 - 0.05, 0, lz0, lx1, 2.0, lz1, TILE.metal, { col: [0.6, 0.7, 0.6] }); W.box(lx0, 1.95, lz0, lx1, 2.0, lz1, TILE.metal, { col: [0.6, 0.7, 0.6] });
  W.deco(lx0, 1.3, lz0, lx1, 1.34, lz1, TILE.metal, { col: [0.6, 0.7, 0.6] }); W.deco(lx0 + 0.1, 1.34, lz0 + 0.1, lx1 - 0.1, 1.5, lz1 - 0.1, TILE.camo); // folded uniform
  W.deco(lx1 - 0.02, 0, lz1, lx1 + 0.55, 2.0, lz1 + 0.04, TILE.metal, { col: [0.6, 0.7, 0.6] }); // open door
  // boots at the bottom of the locker (the MASA patch is inside the left one)
  W.deco(-34.25, 0.02, -37.75, -33.95, 0.28, -37.35, TILE.black); W.deco(-33.85, 0.02, -37.75, -33.55, 0.28, -37.35, TILE.black);
  W.box(-36.4, 0, -37.85, -35.0, 0.78, -37.1, TILE.wood, { scale: 1 }); W.deco(-36.2, 0.78, -37.7, -35.6, 0.8, -37.3, TILE.paper, { unit: true });
  W.deco(-38.6, 1.2, -37.84, -37.6, 2.2, -37.82, TILE.poster, { unit: true });
  W.deco(-33.12, 1.0, -33.5, -33.1, 1.7, -32.8, TILE.map, { unit: true });
  // storeroom (x -33..-26): shelves, crates, and the hidden Saturn photo half behind a shelf and a map
  W.box(-32.85, 0, -37.8, -29.75, 2.3, -37.0, TILE.wood, { scale: 1 }); // tall shelf, hides most of the wall
  for (let y = 0.5; y < 2.2; y += 0.55) W.deco(-32.8, y, -37.0, -29.8, y + 0.04, -36.98, TILE.wood);
  B.crate(-32.2, -36.2, 0.6, 2.3); B.crate(-27, -31, 1); B.crate(-27, -32.1, 0.9); B.crate(-27.1, -31.2, 0.7, 1);
  B.drum(-27.2, -37);
  W.deco(-29.75, 0.7, -37.84, -28.6, 2.2, -37.82, TILE.map, { unit: true, col: [0.85, 0.85, 0.8] }); // map half covering the photo
  // other bunk room (x -26..-18)
  for (const z of [-37.5, -34.5]) { W.box(-25.6, 0, z, -23.6, 0.45, z + 1, TILE.bunk); W.deco(-25.6, 0.45, z, -23.6, 0.58, z + 1, TILE.mattress); W.box(-25.6, 1.4, z, -23.6, 1.5, z + 1, TILE.bunk); W.deco(-25.6, 1.5, z, -23.6, 1.62, z + 1, TILE.mattress); }
  W.box(-19.2, 0, -37.8, -18.3, 2, -36.6, TILE.metal, { col: [0.6, 0.7, 0.6] });
  // common room: lockers row, table, notice board
  for (let x = -39.5; x < -36; x += 0.9) W.box(x, 0, -24.0, x + 0.85, 2.0, -22.3, TILE.metal, { col: [0.55, 0.65, 0.55] });
  W.box(-32, 0, -27.2, -28, 0.78, -25.6, TILE.wood, { scale: 1 }); W.deco(-31, 0.78, -26.8, -30.4, 0.8, -26.2, TILE.paper, { unit: true });
  W.deco(-21.5, 1.2, -29.88, -19.5, 2.2, -29.86, TILE.paper, { unit: true, col: [0.9, 0.85, 0.7] });
  // ---------- MESS HALL (NE) ----------
  const mx0 = 16, mx1 = 38, mz0 = -36, mz1 = -20, mh = 3.4;
  B.building(mx0, mz0, mx1, mz1, mh, TILE.corrugated, { doors: [{ side: 's', a: 25.5, b: 27.5 }], windows: [{ side: 's', a: 18, b: 22, y0: 1.1, y1: 2.2 }, { side: 's', a: 31, b: 35, y0: 1.1, y1: 2.2 }, { side: 'e', a: -32, b: -28, y0: 1.2, y1: 2.2 }], floor: TILE.tile, ceil: TILE.plaster, roofTile: TILE.corrugated, scale: 3 });
  B.ceilingLight(21, mh, -28); B.ceilingLight(31, mh, -28); B.ceilingLight(26, mh, -33, [1.1, 0.9, 0.6], 8);
  for (const [x, z] of [[20, -26], [20, -30], [31, -26], [31, -30]]) { W.box(x - 2, 0, z - 0.6, x + 2, 0.76, z + 0.6, TILE.wood, { scale: 1 }); W.box(x - 2, 0, z - 1.3, x + 2, 0.45, z - 0.9, TILE.wood); W.box(x - 2, 0, z + 0.9, x + 2, 0.45, z + 1.3, TILE.wood); }
  W.box(22, 0, -35.8, 32, 0.95, -34.6, TILE.metal, { col: [0.8, 0.8, 0.8] }); // kitchen counter
  W.deco(25, 0.95, -35.6, 25.9, 1.3, -34.9, TILE.metal, { col: [0.5, 0.5, 0.5] }); W.deco(25.1, 1.3, -35.5, 25.8, 1.33, -35.0, TILE.black); // pot
  W.deco(28, 0.95, -35.6, 29.5, 1.05, -34.9, TILE.metal);
  W.deco(16.2, 1.5, -29.2, 16.3, 2.4, -27.6, TILE.black); W.deco(16.31, 1.58, -29.1, 16.33, 2.32, -27.7, TILE.tv, { unit: true, faces: { px: 1 } }); // TV on west wall
  W.deco(37.8, 1.2, -25, 37.9, 2.4, -22, TILE.poster, { unit: true });
  // ---------- COMMAND TENT ----------
  const tx0 = -6, tx1 = 6, tz0 = -32, tz1 = -22, th = 3.2;
  B.building(tx0, tz0, tx1, tz1, 2.4, TILE.canvas, { doors: [{ side: 's', a: -1.5, b: 1.5 }], roof: false, floor: TILE.wood, t: 0.15 });
  World.mb.slope([tx0 - 0.3, 2.4, tz1 + 0.3], [0, th + 0.6, tz1 + 0.3], [0, th + 0.6, tz0 - 0.3], [tx0 - 0.3, 2.4, tz0 - 0.3], TILE.canvas, [1, 1, 1], 4, 2);
  World.mb.slope([0, th + 0.6, tz1 + 0.3], [tx1 + 0.3, 2.4, tz1 + 0.3], [tx1 + 0.3, 2.4, tz0 - 0.3], [0, th + 0.6, tz0 - 0.3], TILE.canvas, [1, 1, 1], 4, 2);
  World.mb.slope([tx0 - 0.3, 2.4, tz0 - 0.3], [0, th + 0.6, tz0 - 0.3], [0, th + 0.6, tz1 + 0.3], [tx0 - 0.3, 2.4, tz1 + 0.3], TILE.canvas, [0.6, 0.6, 0.6], 4, 2);
  World.mb.slope([tx1 + 0.3, 2.4, tz0 - 0.3], [tx1 + 0.3, 2.4, tz1 + 0.3], [0, th + 0.6, tz1 + 0.3], [0, th + 0.6, tz0 - 0.3], TILE.canvas, [0.6, 0.6, 0.6], 4, 2);
  // gables
  World.mb.tri([tx0 - 0.3, 2.4, tz1 + 0.3], [tx1 + 0.3, 2.4, tz1 + 0.3], [0, th + 0.6, tz1 + 0.3], [0, 0, 1], [0, 1], [3, 1], [1.5, 0], TILE.canvas, [0.9, 0.9, 0.9]);
  World.mb.tri([tx1 + 0.3, 2.4, tz0 - 0.3], [tx0 - 0.3, 2.4, tz0 - 0.3], [0, th + 0.6, tz0 - 0.3], [0, 0, -1], [0, 1], [3, 1], [1.5, 0], TILE.canvas, [0.8, 0.8, 0.8]);
  W.box(-2, 0, -29.5, 2, 0.8, -27.5, TILE.wood, { scale: 1 }); W.deco(-1.8, 0.8, -29.3, 1.8, 0.82, -27.7, TILE.map, { unit: true });
  W.deco(-5.8, 0.8, -31.8, -5.82, 2.0, -29.5, TILE.map, { unit: true }); W.deco(4, 0, -31.5, 5.6, 1.8, -30.8, TILE.metal, { col: [0.5, 0.55, 0.5] });
  B.ceilingLight(0, 3.6, -27, [1.1, 0.95, 0.7], 9);
  // ---------- SHOOTING RANGE (SE) ----------
  W.deco(16, 0.01, 8, 46, 0.03, 48, TILE.dirt, { scale: 3, faces: { py: 1 } });
  W.box(18, 0, 11.6, 44, 0.9, 12.4, TILE.wood, { scale: 1.5 }); // firing line bench
  W.box(16, 0, 46, 46, 4, 48, TILE.sandbag, { scale: 1.2 }); // backstop berm
  W.box(15.6, 0, 8, 16, 2.2, 48, TILE.sandbag, { scale: 1.2 });
  W.box(30, 0, 8.5, 33, 1.0, 9.5, TILE.wood); W.deco(30.2, 1.0, 8.7, 31, 1.02, 9.3, TILE.paper, { unit: true }); // range table
  B.lamp(18, 5, 10); B.lamp(44, 5, 10);
  // ---------- VEHICLE YARD (SW) ----------
  B.truck(-38, 20); B.truck(-30, 22); B.truck(-22, 26, true, false);
  for (const [x, z] of [[-44, 36], [-43.2, 36.6], [-44.2, 37.4], [-43.4, 38.3], [-44.3, 39.2], [-42.4, 37.4]]) B.drum(x, z);
  B.crate(-20, 38, 1.2); B.crate(-18.6, 38.2, 1); B.crate(-19.4, 38.1, 0.8, 1.2); B.crate(-16, 14, 1.2); B.crate(-16.2, 15.4, 1);
  B.sandbags(-48, 28, -46, 32, 1.2);
  // fuel shed
  W.box(-48, 0, 40, -46.5, 2.4, 46, TILE.corrugated, { scale: 2 });
  // armoury cage outside the barracks
  W.box(-16.5, 0, -21.5, -14, 2.2, -21.3, TILE.fence, { see: true }); W.box(-16.5, 0, -21.5, -16.3, 2.2, -19.5, TILE.fence, { see: true });
  W.box(-16.2, 0, -21.3, -14.2, 1.8, -20.9, TILE.wood, { scale: 1 }); for (let i = 0; i < 4; i++) W.deco(-16 + i * 0.5, 0.6, -20.95, -15.9 + i * 0.5, 1.7, -20.85, TILE.black);
  // trees outside the fence
  const r = B.rng(42);
  for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 56 + r() * 50; World.tree(Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 6); }
  for (let i = 0; i < 6; i++) World.tree(-12 + r() * 2 + (i % 2) * 24, -44 + i * 1.5, 6 + r() * 2, { w: 0.8 });
}

Levels.camp1Backdrop = () => {
  World.reset(Levels.camp1.env()); buildCamp1(); World.build(); World.player = null;
  addCampPeople(true);
};

function addCampPeople(backdrop, mission = 0) {
  const A = (o) => { const s = new Soldier(Object.assign({ team: 'npc' }, o)); World.actors.push(s); return s; };
  const p = {};
  p.marek = A({ x: 26.5, z: -34, yaw: 0, look: LOOKS.marek(), armed: false, name: 'Marek', idle: (s, dt) => { s.aimPose = 0.6 + Math.sin(World.time * 3) * 0.1; } });
  p.damian = A({ x: 31, z: -27.6, yaw: PI, look: LOOKS.damian(), armed: false, name: 'Szymon', crouch: true });
  p.kuba = A({ x: -26.5, z: -19.8, yaw: PI * 0.8, look: LOOKS.kuba(), armed: false, name: 'Bartek' });
  p.ola = A({ x: 31.2, z: 10.6, yaw: PI, look: LOOKS.ola(), name: 'Ola' });
  p.kapitan = A({ x: 0.5, z: -30.2, yaw: 0, look: LOOKS.kapitan(), armed: false, name: 'Kapitan' });
  A({ x: 2, z: 49, yaw: PI, look: LOOKS.soldier() });
  A({ x: -8, z: 8, look: LOOKS.soldier(), wander: [-4, 8, 10] });
  A({ x: 10, z: -10, look: LOOKS.soldier(), wander: [6, -6, 10], armed: false });
  A({ x: -30, z: 30, look: LOOKS.soldier(), wander: [-30, 28, 6], armed: false });
  A({ x: 21, z: -29, yaw: PI / 2, look: LOOKS.soldier(), armed: false, crouch: true });
  if (backdrop) p.kapitan.pos = [-2, 0, -12];
  if (mission >= 3) { p.marek.pos = [0, -80, 0]; p.marek.dead = true; }
  return p;
}

Levels.camp1 = {
  name: 'Act I — Szczecin Army Base', isCamp: true, ambience: 'day',
  env: () => ({ sun: [0.85, -0.35, 0.25], sunCol: [0.85, 0.6, 0.38], amb: [0.38, 0.35, 0.36], fog: [0.48, 0.4, 0.36], fogD: 0.011, sky: [0.5, 0.41, 0.36], lights: [] }),
  build() { buildCamp1(); },
  spawn(cp) { return cp === 0 ? [-38.3, 0, -34.6, -2.85] : [-29.3, 0, -18.5, PI]; },
  loadout(pl) { const w = Save.data.progress.loadout || 'beryl'; if (w !== 'beryl') pl.setLoadout(w); pl.armed = true; },
  async script(cp, g) {
    const P = addCampPeople(false, Game.testActive && Game.test.campMission != null ? Game.test.campMission : Save.data.progress.mission), pl = World.player, prog = Game.testActive && Game.test.campMission != null ? Object.assign({}, Save.data.progress, { mission: Game.test.campMission }) : Save.data.progress;
    const afterM1 = prog.mission >= 1;
    // ---- intro: waking up in Tony's bunk ----
    if (cp === 0) {
      Game.cutscene = true; pl.locked = true;
      Game.cam = { p: [-39.3, 0.95, -36.3], yaw: PI, pitch: 1.3, fov: 65 };
      await Game.fade(0, 0.5); await wait(1.2);
      await say('', '(A bugle outside. Somebody laughing in the corridor.)', 2.6, '#8d887a');
      const from = { p: Game.cam.p.slice(), pitch: Game.cam.pitch, yaw: Game.cam.yaw }, to = pl.eye();
      for (let t = 0; t <= 1; t += 1 / 60) { const k = t * t * (3 - 2 * t); Game.cam.p = [lerp(from.p[0], to[0], k), lerp(from.p[1], to[1], k), lerp(from.p[2], to[2], k)]; Game.cam.pitch = lerp(from.pitch, 0, k); Game.cam.yaw = from.yaw + angDiff(from.yaw, pl.yaw) * k; await wait(1 / 60); }
      Game.cam = null; Game.cutscene = false; pl.locked = false;
      UI.hint(Input.touch ? 'Left side of the screen to move, drag the right side to look.' : 'Mouse to look, WASD to move. Click the game to capture the mouse.', 6);
      await wait(2);
      say('Bartek', 'WAS! You alive in there? Kapitan wants you in the command tent. Like, now-ish.', null, COL.kuba);
    } else await Game.fade(0, 1.2);
    // ---- objective ----
    if (!afterM1) Game.objective('Report to Kapitan Zieliński in the command tent', [0, 0, -27]);
    else if (prog.mission === 1 || prog.mission === 2) Game.objective('Report to the Kapitan for your next mission', [0, 0, -27]);
    else Game.objective('Talk to Kapitan Zieliński', [0, 0, -27]);
    // ---- secrets: the MASA patch and the Saturn photo ----
    if (!Save.data.trophies.patch) {
      const it = Game.addInteract({ pos: [-34.1, 0.25, -37.55], r: 2.1, label: 'Check the boot', use: async () => {
        it.enabled = false; Audio.pickup(); pl.locked = true; Game.flags.patchView = true;
        await say('', 'Something stuffed inside the boot. A cloth patch. "MASA — MISSION 2017".', 3.5, '#8d887a');
        Game.flags.patchView = false; pl.locked = false; Game.trophy('patch');
      } });
      World.dyn.push({ draw() { if (!Game.flags.patchView) return; const c = GL.cam, d = dirOf(c.yaw, c.pitch); GL.box(M4.chain(M4.T(c.x + d[0] * 0.5, c.y + d[1] * 0.5 - 0.03, c.z + d[2] * 0.5), M4.RY(c.yaw), M4.RX(c.pitch), M4.S(0.22, 0.22, 0.004)), TILE.masa, [1, 1, 1], [1, 1], 0.4); } });
    }
    if (!Save.data.trophies.photo) {
      const photo = { p: CAMP.photo.slice(), rot: 0, sc: 1, fallV: 0, state: 'wall', draw() {
        if (this.state === 'gone') return;
        GL.box(M4.chain(M4.T(this.p[0], this.p[1], this.p[2]), M4.RZ(this.rot), M4.RX(this.rx || 0), M4.S(0.42 * this.sc, 0.42 * this.sc, this.state === 'wall' ? 0.006 : 0.006 + (1 - this.sc) * 0.2)), TILE.saturn, [1, 1, 1], [1, 1], 0.15);
      }, update(dt) { if (this.state === 'fall') { this.fallV -= 9 * dt; this.p[1] += this.fallV * dt; this.p[2] += dt * 0.4; this.rot += dt * 5; this.rx = (this.rx || 0) + dt * 3; if (this.p[1] < 0.05) { this.p[1] = 0.05; this.state = 'floor'; } } } };
      World.dyn.push(photo);
      // hands that reach up in the cutscene
      const hands = { t: -1, draw() { if (this.t < 0) return; const c = GL.cam, k = Math.min(1, this.t * 2.5); for (const sx of [-1, 1]) { const off = [sx * 0.12, -0.35 + k * 0.25, -0.35 - k * 0.08]; const m = M4.chain(M4.T(c.x, c.y, c.z), M4.RY(c.yaw), M4.RX(c.pitch), M4.T(off[0], off[1], off[2])); GL.box(M4.chain(m, M4.S(0.07, 0.06, 0.09)), TILE.skin, [0.95, 0.82, 0.75]); GL.box(M4.chain(m, M4.T(sx * 0.02, -0.05, 0.16), M4.S(0.08, 0.08, 0.26)), TILE.camo); } } };
      World.dyn.push(hands);
      const it = Game.addInteract({ pos: CAMP.photo, r: 1.7, label: 'Look at the photo', use: async () => {
        it.enabled = false; Game.cutscene = true; pl.locked = true;
        const e = pl.eye(), want = M4.lookAt(e, CAMP.photo);
        Game.cam = { p: e, yaw: pl.yaw, pitch: pl.pitch, fov: SET().fov };
        for (let t = 0; t <= 1; t += 1 / 40) { Game.cam.yaw = lerp(pl.yaw, pl.yaw + angDiff(pl.yaw, want.yaw), t); Game.cam.pitch = lerp(pl.pitch, want.pitch, t); Game.cam.fov = lerp(SET().fov, 38, t); await wait(1 / 60); }
        await wait(1.6);
        hands.t = 0; for (let i = 0; i < 30; i++) { hands.t += 1 / 30; await wait(1 / 60); }
        Audio.rip(); photo.state = 'crumple';
        for (let i = 0; i < 25; i++) { photo.sc = 1 - i / 25 * 0.75; photo.rot += 0.2; await wait(1 / 60); }
        photo.state = 'fall'; hands.t = -1;
        for (let t = 0; t <= 1; t += 1 / 30) { Game.cam.fov = lerp(38, SET().fov, t); await wait(1 / 60); }
        await say('Tony', "That's harmful.", 2.4, COL.tony);
        Game.cam = null; Game.cutscene = false; pl.locked = false;
        Game.trophy('photo');
      } });
    }
    Game.placeGold('camp1', -44.8, 0.15, 37.9);
    // ---- squad chat ----
    npcTalk(P.marek, 'Talk to Marek', i => {
      if (afterM1) return [[['Marek', 'Eat, Was. Whatever happens tomorrow, you fight it on a full stomach.', COL.marek]], [['Marek', "Bigos. Same as yesterday. It's better on the second day. Like soldiers.", COL.marek]]][i % 2];
      return [
        [['Marek', 'Was! Bigos. Eat. You look like a ghost.', COL.marek]],
        [['Tony', 'Can I get some more?', COL.tony], ['Marek', 'Second helping? Finally, someone in this army with taste.', COL.marek]],
        [['Marek', "Grandmother's recipe. Don't tell the Kapitan the sausage is German.", COL.marek]]
      ][Math.min(i, 2)];
    }, { after: n => { if (n >= 2) Game.trophy('bigos'); } });
    npcTalk(P.damian, 'Talk to Szymon', [
      [['Szymon', "Radio's been weird all day. German military chatter. Loads of it. All coded.", COL.damian]],
      [['Szymon', "Kyiv's in its third month of siege. My cousin's still there. She says it's quiet some nights. Then it isn't.", COL.damian]],
      [['Szymon', 'Do you think they would actually invade? Like, actually actually?', COL.damian], ['Tony', 'Eat your soup, Szymon.', COL.tony]]
    ]);
    npcTalk(P.kuba, 'Talk to Bartek', afterM1 ? [
      [['Bartek', "They just... drove in. Like it was a parade. Where was Warsaw? Where was anyone?", COL.kuba]],
      [['Bartek', "If they come for Szczecin, I'm not running again, Tony. I swear.", COL.kuba]]
    ] : [
      [['Bartek', "They say Müller's tanks are parked right on the border. Just sitting there. Engines warm.", COL.kuba]],
      [['Bartek', "If it kicks off, I'm not dying in Szczecin. I'm dying somewhere nice. Sopot. On a beach.", COL.kuba]],
      [['Bartek', "You ever think the government would just... leave us? If it came to it?", COL.kuba], ['Tony', 'No.', COL.tony], ['Bartek', 'Yeah. Me neither.', COL.kuba]]
    ]);
    npcTalk(P.ola, 'Talk to Ola', [
      [['Ola', 'Range is open, Sergeant. Ten targets, twenty seconds. Use the table.', COL.ola]],
      [['Ola', "Wind's from the west tonight. Smells like diesel. A lot of diesel.", COL.ola]]
    ]);
    // ---- the news on the TV ----
    let newsBusy = false;
    Game.addInteract({ pos: [16.5, 1.95, -28.4], r: 3.2, label: 'Watch the news', wide: true, use: async () => {
      if (newsBusy) return; newsBusy = true;
      const lines = [
        "...German People's Front leader Franz Müller told crowds in Berlin that the 'liberation of Europe' has only just begun...",
        '...Russian forces continue the siege of Kyiv. Aid convoys have again been turned back...',
        '...fighting across the Middle East has spread overnight. Oil is above two hundred dollars a barrel...',
        '...France and Italy have closed their borders. NATO ministers ended talks in Brussels without agreement...',
        '...Warsaw insists there is no threat to Polish territory. And now, the weather. Fog on the coast.'
      ];
      for (const l of lines) await say('TV', l, null, COL.tv);
      Game.trophy('news'); newsBusy = false;
    } });
    // ---- loadout ----
    const guns = ['beryl', 'glauberyt', 'mossberg'];
    Game.addInteract({ pos: [-15.2, 1.2, -21], r: 2.2, label: () => `Swap rifle (now: ${WEAPONS[pl.loadout[0]].name})`, use: () => {
      const n = guns[(guns.indexOf(pl.loadout[0]) + 1) % guns.length]; pl.setLoadout(n); pl.cur = 0; pl.swapT = 0.45; Save.data.progress.loadout = n; Save.write(); Audio.reload(1);
      UI.toast(WEAPONS[n].name, 'Primary weapon', '#cfc8b0', 2);
    } });
    // ---- shooting range challenge ----
    setupRange(pl);
    // ---- the Kapitan: starts the next mission ----
    let talking = false;
    Game.addInteract({ pos: () => P.kapitan.headPos(), r: 4.6, wide: true, label: afterM1 ? 'Talk to the Kapitan' : 'Report to the Kapitan', use: async () => {
      if (talking) return; talking = true;
      if (prog.mission >= 3) {
        await say('Kapitan', 'We lost Szczecin, Was. We lost Kowalczyk. I will not forget either.', null, COL.kapitan);
        await say('', 'Act II — choose your side — is coming in the next update.', 4, '#f2c94c');
        talking = false; return;
      }
      if (prog.mission >= 2) {
        Game.marker = null; pl.locked = true;
        await say('Kapitan', 'The harbour is gone. Müller is in the west of the old town.', null, COL.kapitan);
        await say('Kapitan', 'I need Gryf in the old town square. Hold it as long as you can. Buy the city time.', null, COL.kapitan);
        await say('Tony', 'How much time?', null, COL.tony);
        await say('Kapitan', 'All of it, Sergeant. All of it.', null, COL.kapitan);
        await Game.fade(1, 1);
        Game.load('m3');
        return;
      }
      if (afterM1) {
        Game.marker = null; pl.locked = true;
        await say('Kapitan', 'Was. You made it back. Good. Sit.', null, COL.kapitan);
        await say('Kapitan', "Müller's columns are on the edge of the city. The last ferry to Ystad is loading at the port. Two thousand civilians.", null, COL.kapitan);
        await say('Kapitan', 'Take your section to the harbour. Keep the road to that ferry open until it sails.', null, COL.kapitan);
        await say('Tony', 'And after it sails?', null, COL.tony);
        await say('Kapitan', 'Then we will see who is still standing.', null, COL.kapitan);
        await Game.fade(1, 1);
        Game.load('m2');
        return;
      }
      Game.marker = null; pl.locked = true;
      await say('Kapitan', 'Was. Good. Sit.', null, COL.kapitan);
      await say('Kapitan', 'Border Guard lost contact with the Kołbaskowo checkpoint an hour ago. Probably the radio. Probably.', null, COL.kapitan);
      await say('Kapitan', 'You, Kowalczyk, Lis and Nowak. Drive out, walk the line, check the tower. Wiśniewska will meet you up there with a rifle.', null, COL.kapitan);
      await say('Tony', 'And if something moves on the German side?', null, COL.tony);
      await say('Kapitan', 'Then you call it in. You do not start World War Three, Sergeant.', null, COL.kapitan);
      await Game.fade(1, 1);
      Game.load('m1');
    } });
  },
  update(dt) { if (rangeState) rangeState.update(dt); }
};

// ---------- range: 10 pop-up targets, 20 seconds ----------
let rangeState = null;
function setupRange(pl) {
  const spots = [[20, 18], [24, 24], [28, 16], [32, 30], [36, 20], [40, 26], [22, 36], [30, 40], [38, 38], [43, 33]];
  const R = rangeState = { targets: [], active: false, t: 0, hits: 0, best: Save.data.progress.rangeBest || null };
  for (const [x, z] of spots) {
    const tg = { x, z, up: 0, want: 0, hitT: 0,
      draw() { const a = (1 - this.up) * PI / 2; const b = M4.chain(M4.T(this.x, 0, this.z), M4.RX(-a)); GL.box(M4.chain(b, M4.T(0, 0.6, 0), M4.S(0.06, 1.2, 0.06)), TILE.wood); GL.box(M4.chain(b, M4.T(0, 1.35, 0), M4.S(0.7, 0.9, 0.05)), TILE.target, this.hitT > 0 ? [1, 0.5, 0.5] : [1, 1, 1]); },
      hit(o, d, maxT) { if (this.up < 0.9) return false; const t = World.rayBox(o, d, [this.x - 0.35, 0.9, this.z - 0.05], [this.x + 0.35, 1.8, this.z + 0.05], maxT); if (t < 0) return false; World.impact([o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], [0, 0, -1]); if (R.active && this.want) { this.want = 0; this.hitT = 0.4; R.hits++; Audio.hit(); UI.hitMarker = 0.2; Audio.tone(500, 0.1, 0.15, 'square'); } return true; }
    };
    R.targets.push(tg); World.dyn.push(tg); Game.targets.push(tg);
  }
  R.update = dt => {
    for (const t of R.targets) { t.up += ((t.want ? 1 : 0) - t.up) * clamp(dt * 8, 0, 1); t.hitT -= dt; }
    if (!R.active) return;
    R.t += dt; Game.objExtra = `Range: ${R.hits} / 10   ${Math.max(0, 20 - R.t).toFixed(1)}s`;
    if (R.hits >= 10) { R.active = false; const tt = R.t.toFixed(2); Game.objExtra = ''; say('Ola', `${tt} seconds. Not bad, Sergeant.`, 3, COL.ola); if (!R.best || R.t < R.best) { R.best = R.t; Save.data.progress.rangeBest = R.t; Save.write(); } Game.trophy('range'); }
    else if (R.t > 20) { R.active = false; for (const t of R.targets) t.want = 0; Game.objExtra = ''; say('Ola', `${R.hits} out of 10. Again?`, 3, COL.ola); }
  };
  Game.addInteract({ pos: [31.5, 1.1, 9], r: 2.4, wide: true, label: () => R.active ? 'Range in progress' : `Start the range challenge${R.best ? ' (best ' + R.best.toFixed(1) + 's)' : ''}`, use: async () => {
    if (R.active) return; R.hits = 0; R.t = 0; for (const t of R.targets) t.want = 0;
    say('Ola', 'Three... two... one...', 2.2, COL.ola); await wait(2.2);
    Audio.tone(900, 0.3, 0.2, 'square'); R.active = true; for (const t of R.targets) t.want = 1;
  } });
}
