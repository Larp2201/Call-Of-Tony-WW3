// ================= LEVEL BUILDING HELPERS =================
const B = {
  // walls of a building with door gaps. doors: [{ side:'n'|'s'|'e'|'w', a, b }] (a..b along the wall), windows same + y range
  building(x0, z0, x1, z1, h, tile, opt = {}) {
    const t = opt.t || 0.3, doors = opt.doors || [], wins = opt.windows || [], dh = 2.3, col = opt.col;
    const sides = { n: [x0, x1, z0, 'x'], s: [x0, x1, z1, 'x'], w: [z0, z1, x0, 'z'], e: [z0, z1, x1, 'z'] };
    for (const k in sides) {
      const [a0, a1, c, ax] = sides[k];
      const gaps = doors.filter(d => d.side === k).map(d => [d.a, d.b, 0, dh]).concat(wins.filter(w => w.side === k).map(w => [w.a, w.b, w.y0 || 1, w.y1 || 2]));
      gaps.sort((p, q) => p[0] - q[0]);
      let cur = a0;
      const seg = (p0, p1, y0, y1) => { if (p1 - p0 < 0.01 || y1 - y0 < 0.01) return; if (ax === 'x') World.box(p0, y0, c - t / 2, p1, y1, c + t / 2, tile, { scale: opt.scale || 2, col }); else World.box(c - t / 2, y0, p0, c + t / 2, y1, p1, tile, { scale: opt.scale || 2, col }); };
      for (const g of gaps) {
        seg(cur, g[0], 0, h);
        seg(g[0], g[1], g[3], h); // above opening
        if (g[2] > 0) seg(g[0], g[1], 0, g[2]); // below window
        if (g[2] > 0) { if (ax === 'x') World.deco(g[0], g[2], c - 0.04, g[1], g[3], c + 0.04, TILE.window, { unit: true }); else World.deco(c - 0.04, g[2], g[0], c + 0.04, g[3], g[1], TILE.window, { unit: true }); }
        cur = g[1];
      }
      seg(cur, a1, 0, h);
    }
    if (opt.roof !== false) World.box(x0 - 0.4, h, z0 - 0.4, x1 + 0.4, h + 0.35, z1 + 0.4, opt.roofTile || TILE.roof, { top: opt.roofTile || TILE.roof });
    if (opt.floor) World.deco(x0, 0.04, z0, x1, 0.06, z1, opt.floor, { scale: 2, faces: { py: 1 } });
    if (opt.ceil) World.deco(x0, h - 0.02, z0, x1, h, z1, opt.ceil, { faces: { ny: 1 }, scale: 2 });
  },
  lamp(x, y, z, c = [1.2, 1, 0.75], r = 12, post = true) {
    if (post) { World.box(x - 0.08, 0, z - 0.08, x + 0.08, y, z + 0.08, TILE.metal); }
    World.deco(x - 0.25, y, z - 0.25, x + 0.25, y + 0.12, z + 0.25, TILE.metal);
    World.deco(x - 0.18, y - 0.08, z - 0.18, x + 0.18, y, z + 0.18, TILE.glow, { unit: true, col: [1, 0.95, 0.8] });
    World.env.lights = World.env.lights || []; World.env.lights.push({ p: [x, y - 0.4, z], c, r });
  },
  ceilingLight(x, y, z, c = [1, 0.95, 0.8], r = 9) {
    World.deco(x - 0.4, y - 0.08, z - 0.12, x + 0.4, y, z + 0.12, TILE.glow, { unit: true });
    World.env.lights = World.env.lights || []; World.env.lights.push({ p: [x, y - 0.5, z], c, r });
  },
  sandbags(x0, z0, x1, z1, h = 1.1) { World.box(x0, 0, z0, x1, h, z1, TILE.sandbag, { scale: 1.2 }); },
  crate(x, z, s = 1, y = 0) { World.box(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, TILE.crate, { unit: true }); },
  drum(x, z, tile = TILE.rust) { World.box(x - 0.3, 0, z - 0.3, x + 0.3, 0.9, z + 0.3, tile, { scale: 1 }); World.deco(x - 0.31, 0.3, z - 0.31, x + 0.31, 0.34, z + 0.31, TILE.black); },
  // military truck facing -Z (yaw 0) or +Z (flip)
  truck(x, z, flip = false, cover = true) {
    const f = flip ? -1 : 1;
    const zc = (a, b) => [z + a * f, z + b * f];
    let [a, b] = zc(-3.6, -1.6); World.box(x - 1.2, 0.6, Math.min(a, b), x + 1.2, 2.5, Math.max(a, b), TILE.stencil, { scale: 2.4 }); // cab
    World.deco(x - 1.0, 1.6, Math.min(a, b) - 0.02, x + 1.0, 2.3, Math.min(a, b), TILE.window, { unit: true });
    [a, b] = zc(-1.6, 3.4); World.box(x - 1.3, 0.6, Math.min(a, b), x + 1.3, 1.3, Math.max(a, b), TILE.helmet); // bed
    if (cover) World.deco(x - 1.3, 1.3, Math.min(a, b), x + 1.3, 3.0, Math.max(a, b), TILE.canvas, { scale: 2 });
    for (const zz of [-2.8, 0.6, 2.4]) for (const xx of [-1.15, 1.15]) World.deco(x + xx - 0.2, 0, z + zz * f - 0.5, x + xx + 0.2, 1.0, z + zz * f + 0.5, TILE.tyre);
  },
  // a truck that can drive away: drawn every frame, with its own collision boxes
  movingTruck(x, z, flip = false, cover = true) {
    const f = flip ? -1 : 1, parts = [];
    const add = (x0, y0, za, x1, y1, zb, tile, opt = {}) => parts.push({ x0, y0, z0: Math.min(za, zb), x1, y1, z1: Math.max(za, zb), tile, col: opt.col || [1, 1, 1], uv: opt.uv || [Math.max(1, (x1 - x0) / 2.4), Math.max(1, (y1 - y0) / 2.4)], emit: opt.emit || 0, solid: opt.solid !== false });
    add(-1.2, 0.6, -3.6 * f, 1.2, 2.5, -1.6 * f, TILE.stencil);
    add(-1.0, 1.6, -3.62 * f, 1.0, 2.3, -3.58 * f, TILE.window, { uv: [1, 1], solid: false });
    add(-1.3, 0.6, -1.6 * f, 1.3, 1.3, 3.4 * f, TILE.helmet);
    if (cover) { // canvas sides and roof, open at the back so you can see out
      add(-1.3, 1.3, -1.6 * f, -1.26, 3.0, 3.4 * f, TILE.canvas, { solid: false, uv: [2, 1] }); add(1.26, 1.3, -1.6 * f, 1.3, 3.0, 3.4 * f, TILE.canvas, { solid: false, uv: [2, 1] });
      add(-1.3, 2.96, -1.6 * f, 1.3, 3.0, 3.4 * f, TILE.canvas, { solid: false, uv: [2, 1] }); add(-1.3, 1.3, -1.62 * f, 1.3, 3.0, -1.58 * f, TILE.canvas, { solid: false, uv: [1, 1] });
    }
    for (const zz of [-2.8, 0.6, 2.4]) for (const xx of [-1.15, 1.15]) add(xx - 0.2, 0, zz * f - 0.5, xx + 0.2, 1.0, zz * f + 0.5, TILE.tyre, { uv: [1, 1], solid: false });
    for (const dx of [-0.8, 0.8]) add(dx - 0.2, 1.0, -3.64 * f, dx + 0.2, 1.25, -3.6 * f, TILE.glow, { uv: [1, 1], emit: 1, solid: false });
    const T = { x, z, parts, solids: [], draw() { const gl = GL.gl; for (const p of this.parts) { if (p.tile === TILE.canvas) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); GL.box(M4.chain(M4.T(this.x + (p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, this.z + (p.z0 + p.z1) / 2), M4.S(p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0)), p.tile, p.col, p.uv, p.emit); } gl.enable(gl.CULL_FACE); },
      sync() { let i = 0; for (const p of this.parts) if (p.solid) { const s = this.solids[i++]; s.min = [this.x + p.x0, p.y0, this.z + p.z0]; s.max = [this.x + p.x1, p.y1, this.z + p.z1]; } },
      move(dx, dz) { this.x += dx; this.z += dz; this.sync(); } };
    for (const p of parts) if (p.solid) { const sd = { min: [0, 0, 0], max: [0, 0, 0] }; T.solids.push(sd); World.solids.push(sd); }
    T.sync(); World.dyn.push(T); return T;
  },
  fence(x0, z0, x1, z1, h = 2.6) {
    const horiz = Math.abs(z1 - z0) < 0.01;
    if (horiz) World.box(Math.min(x0, x1), 0, z0 - 0.05, Math.max(x0, x1), h, z0 + 0.05, TILE.fence, { scale: 2, see: true });
    else World.box(x0 - 0.05, 0, Math.min(z0, z1), x0 + 0.05, h, Math.max(z0, z1), TILE.fence, { scale: 2, see: true });
    const L = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.ceil(L / 4);
    for (let i = 0; i <= n; i++) { const t = i / n, px = lerp(x0, x1, t), pz = lerp(z0, z1, t); World.deco(px - 0.06, 0, pz - 0.06, px + 0.06, h + 0.2, pz + 0.06, TILE.metal); }
  },
  watchtower(x, z, h = 6, withStairs = false) {
    for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) World.box(x + dx - 0.15, 0, z + dz - 0.15, x + dx + 0.15, h, z + dz + 0.15, TILE.wood, { scale: 1 });
    World.box(x - 3, h - 0.25, z - 3, x + 3, h, z + 3, TILE.wood, { scale: 1.5 });
    World.box(x - 3, h, z - 3, x + 3, h + 1.1, z - 2.9, TILE.wood, { scale: 1.5 });
    World.box(x - 3, h, z - 3, x - 2.9, h + 1.1, z + 3, TILE.wood, { scale: 1.5 });
    World.box(x + 2.9, h, z - 3, x + 3, h + 1.1, z + 3, TILE.wood, { scale: 1.5 });
    if (withStairs) { World.box(x - 3, h, z + 2.9, x + 0.2, h + 1.1, z + 3, TILE.wood, { scale: 1.5 }); World.box(x + 2.0, h, z + 2.9, x + 3, h + 1.1, z + 3, TILE.wood, { scale: 1.5 }); }
    else World.box(x - 3, h, z + 2.9, x + 3, h + 1.1, z + 3, TILE.wood, { scale: 1.5 });
    for (const [dx, dz] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) World.deco(x + dx - 0.08, h, z + dz - 0.08, x + dx + 0.08, h + 2.4, z + dz + 0.08, TILE.wood);
    World.deco(x - 3.4, h + 2.4, z - 3.4, x + 3.4, h + 2.65, z + 3.4, TILE.corrugated, { top: TILE.corrugated });
    if (withStairs) {
      const n = Math.round(h / 0.3), sx0 = x + 0.4, sx1 = x + 1.9;
      for (let i = 0; i < n; i++) { const zz = z + 3 + (n - i) * 0.38; World.box(sx0, i * 0.3, zz - 0.38, sx1, (i + 1) * 0.3, zz, TILE.wood, { scale: 1 }); }
      World.box(sx0 - 0.08, 0, z + 3, sx0, h + 1, z + 3 + n * 0.38, TILE.wood, { scale: 1, see: true, faces: { px: 0, nx: 0, py: 0, ny: 0, pz: 0, nz: 0 } });
      World.box(sx1, 0, z + 3, sx1 + 0.08, h + 1, z + 3 + n * 0.38, TILE.wood, { scale: 1, see: true, faces: { px: 0, nx: 0, py: 0, ny: 0, pz: 0, nz: 0 } });
    }
  },
  flagpole(x, z, h = 9) {
    World.box(x - 0.08, 0, z - 0.08, x + 0.08, h, z + 0.08, TILE.metal);
    const d = { draw() { const t = World.time; for (let i = 0; i < 6; i++) { const w = Math.sin(t * 3 - i * 0.8) * 0.12 * (i / 6); GL.box(M4.chain(M4.T(x + 0.15 + i * 0.25, h - 0.6, z + w), M4.S(0.26, 1.0, 0.03)), TILE.flag, [1, 1, 1], [1, 1]); } } };
    World.dyn.push(d);
  },
  // simple seeded random for repeatable forests
  rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
};

// a talkable NPC with cycling lines (or a function)
function npcTalk(npc, label, lines, opt = {}) {
  let i = 0, busy = false;
  return Game.addInteract({ pos: () => npc.headPos(), r: 2.6, label, wide: true, use: async () => {
    if (busy) return; busy = true;
    const l = typeof lines === 'function' ? lines(i) : lines[i % lines.length]; i++;
    for (const [who, text, c] of l) await say(who, text, null, c);
    busy = false; if (opt.after) opt.after(i);
  } });
}
