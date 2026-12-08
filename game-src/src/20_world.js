// ================= WORLD: level geometry, collision, rays, effects =================
const World = {
  mb: null, mesh: null, solids: [], props: [], actors: [], fx: [], lights: [], interact: [], triggers: [],
  env: null, player: null, time: 0, decals: [], grenades: [], tracers: [], shake: 0, flash: [1, 1, 1, 0], dyn: [],
  reset(env) {
    this.mbs = [new MeshBuilder(), new MeshBuilder(), new MeshBuilder(), new MeshBuilder()]; this.mb = this.mbs[0]; this.mesh = null; this.meshes = []; this.solids = []; this.props = []; this.actors = []; this.fx = [];
    this.lights = []; this.interact = []; this.triggers = []; this.decals = []; this.grenades = []; this.tracers = []; this.dyn = []; this.rockets = []; this.rocketTargets = [];
    this.env = Object.assign({ sun: [0.4, -0.8, 0.3], sunCol: [0.5, 0.5, 0.45], amb: [0.35, 0.35, 0.35], fog: [0.2, 0.22, 0.25], fogD: 0.02, sky: [0.2, 0.22, 0.25] }, env);
    const s = this.env.sun, l = Math.hypot(...s); this.env.sun = s.map(v => v / l);
    this.time = 0; this.shake = 0; this.flash = [1, 1, 1, 0];
    this.rain = []; if (this.env.rain) for (let i = 0; i < 260; i++) this.rain.push([rand(-18, 18), rand(0, 16), rand(-18, 18)]);
  },
  // a solid textured box (collides, blocks bullets)
  box(x0, y0, z0, x1, y1, z1, tile, opt = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    (opt._mb || this.mb).box(x0, y0, z0, x1, y1, z1, tile, opt.col || [1, 1, 1], opt.scale || 2, !!opt.unit, opt.faces || null, opt.top == null ? null : opt.top);
    if (opt.solid !== false) this.solids.push({ min: [x0, y0, z0], max: [x1, y1, z1], see: !!opt.see, tag: opt.tag || null });
  },
  // decoration only (no collision)
  // decoration only (no collision). Thin things lying on the ground or stuck on walls go in their own
  // layers, drawn with a depth offset so they never flicker against what they sit on.
  deco(x0, y0, z0, x1, y1, z1, tile, opt = {}) {
    const lo = Math.min(y0, y1), thinY = Math.abs(y1 - y0) < 0.07 && lo < 0.3, thin = Math.abs(x1 - x0) < 0.07 || Math.abs(z1 - z0) < 0.07;
    let layer = opt.layer;
    if (layer == null) layer = thinY ? ([TILE.concrete, TILE.mud, TILE.dirt, TILE.grass].includes(tile) ? 1 : tile === TILE.asphalt ? 2 : 3) : thin ? 3 : 0;
    this.box(x0, y0, z0, x1, y1, z1, tile, Object.assign({}, opt, { solid: false, _mb: this.mbs[layer] }));
  },
  // invisible blocker
  wall(x0, y0, z0, x1, y1, z1, see = true) { this.solids.push({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], see }); },
  ground(x0, z0, x1, z1, tile, y = 0, scale = 4, col) {
    // one collision box, but the visible surface is split into chunks (big triangles flicker)
    this.solids.push({ min: [x0, y - 1, z0], max: [x1, y, z1] });
    const C = 20;
    for (let x = x0; x < x1; x += C) for (let z = z0; z < z1; z += C) this.mb.box(x, y - 1, z, Math.min(x1, x + C), y, Math.min(z1, z + C), tile, col || [1, 1, 1], scale, false, { py: 1 });
  },
  // room shell with walls (doors as gaps list of {side,from,to,h})
  tree(x, z, h = rand(7, 11), opt = {}) {
    const r = 0.18 + h * 0.015;
    this.box(x - r, 0, z - r, x + r, h, z + r, TILE.bark, { scale: 1.5 });
    const layers = 3, base = h * 0.35;
    for (let i = 0; i < layers; i++) {
      const y = base + i * (h - base) / layers, w = (2.4 - i * 0.6) * (opt.w || 1), hh = (h - base) / layers + 0.6;
      const tint = [0.8 + Math.random() * 0.2, 0.85 + Math.random() * 0.15, 0.8];
      this.deco(x - w, y, z - w, x + w, y + hh, z + w, TILE.leaves, { scale: 2, col: tint });
      if (i === 0) this.deco(x - w * 0.7, y - 0.4, z - w * 1.1, x + w * 0.7, y + hh - 0.2, z + w * 1.1, TILE.leaves, { scale: 2, col: tint });
    }
  },
  build() { this.meshes = this.mbs.map(m => m.v.length ? m.upload() : null); this.mesh = this.meshes[0]; },
  // ---------- collision ----------
  // collide a vertical capsule-ish box (radius r, from feet y to y+h) and push out on X/Z, then Y
  moveBody(pos, vel, r, h, dt, stepH = 0.45) {
    const res = { ground: false, hitWall: false };
    // horizontal
    for (const axis of [0, 2]) {
      pos[axis] += vel[axis] * dt;
      for (const s of this.solids) {
        if (pos[1] + h <= s.min[1] || pos[1] >= s.max[1]) continue;
        if (pos[0] + r <= s.min[0] || pos[0] - r >= s.max[0] || pos[2] + r <= s.min[2] || pos[2] - r >= s.max[2]) continue;
        // can we step up?
        if (s.max[1] - pos[1] <= stepH && s.max[1] - pos[1] > 0) { const old = pos[1]; pos[1] = s.max[1]; if (this.blocked(pos, r, h)) pos[1] = old; else { res.ground = true; continue; } }
        if (vel[axis] > 0) pos[axis] = s.min[axis] - r - 0.001; else if (vel[axis] < 0) pos[axis] = s.max[axis] + r + 0.001;
        else { // pushed in by something else: shove out along smallest overlap
          const o1 = s.max[axis] - (pos[axis] - r), o2 = (pos[axis] + r) - s.min[axis]; pos[axis] += o1 < o2 ? o1 : -o2;
        }
        res.hitWall = true;
      }
    }
    // vertical
    pos[1] += vel[1] * dt;
    for (const s of this.solids) {
      if (pos[0] + r <= s.min[0] || pos[0] - r >= s.max[0] || pos[2] + r <= s.min[2] || pos[2] - r >= s.max[2]) continue;
      if (pos[1] + h <= s.min[1] || pos[1] >= s.max[1]) continue;
      if (vel[1] <= 0 && pos[1] - vel[1] * dt >= s.max[1] - 0.6) { pos[1] = s.max[1]; vel[1] = 0; res.ground = true; }
      else if (vel[1] > 0) { pos[1] = s.min[1] - h - 0.001; vel[1] = 0; }
    }
    // standing check (small probe below)
    if (!res.ground) for (const s of this.solids) {
      if (pos[0] + r <= s.min[0] || pos[0] - r >= s.max[0] || pos[2] + r <= s.min[2] || pos[2] - r >= s.max[2]) continue;
      if (Math.abs(pos[1] - s.max[1]) < 0.05) { res.ground = true; break; }
    }
    if (pos[1] < -30) { pos[1] = 2; res.ground = true; }
    return res;
  },
  blocked(pos, r, h) {
    for (const s of this.solids) {
      if (pos[1] + h <= s.min[1] + 0.001 || pos[1] >= s.max[1] - 0.001) continue;
      if (pos[0] + r <= s.min[0] || pos[0] - r >= s.max[0] || pos[2] + r <= s.min[2] || pos[2] - r >= s.max[2]) continue;
      return true;
    }
    return false;
  },
  // ray vs AABB (slab). returns t or -1
  rayBox(o, d, mn, mx, maxT) {
    let t0 = 0, t1 = maxT;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-8) { if (o[i] < mn[i] || o[i] > mx[i]) return -1; continue; }
      let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a];
      if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return -1;
    }
    return t0;
  },
  // first static hit along a ray
  rayStatic(o, d, maxT, forSight = false) {
    let best = maxT, hit = null;
    for (const s of this.solids) { if (forSight && s.see) continue; const t = this.rayBox(o, d, s.min, s.max, best); if (t >= 0 && t < best) { best = t; hit = s; } }
    return { t: best, s: hit };
  },
  canSee(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); if (L < 0.01) return true; const n = d.map(v => v / L); return this.rayStatic(a, n, L, true).t >= L - 0.05; },
  // ---------- effects ----------
  addLight(p, c, r, life = 0) { const l = { p: p.slice(), c, r, life, max: life }; this.lights.push(l); return l; },
  spark(p, n = 6, col = [1, 0.8, 0.4], spd = 4, size = 0.06, life = 0.35, tile = TILE.glow, grav = -9) {
    for (let i = 0; i < n; i++) this.fx.push({ p: p.slice(), v: [rand(-1, 1) * spd, rand(0, 1.2) * spd, rand(-1, 1) * spd], life: life * rand(0.6, 1.2), max: life, size, col, tile, grav, emit: 1 });
  },
  dust(p, n = 6, col = [0.5, 0.45, 0.38], spd = 1.2, size = 0.25, life = 0.8) {
    for (let i = 0; i < n; i++) this.fx.push({ p: p.slice(), v: [rand(-1, 1) * spd, rand(0.2, 1) * spd, rand(-1, 1) * spd], life: life * rand(0.6, 1.3), max: life, size: size * rand(0.7, 1.4), col, tile: TILE.plain, grav: 0.4, emit: 0.2, grow: 1.5 });
  },
  smoke(p, n = 6, size = 1.2, life = 3) {
    for (let i = 0; i < n; i++) this.fx.push({ p: [p[0] + rand(-1, 1), p[1] + rand(0, 1), p[2] + rand(-1, 1)], v: [rand(-0.5, 0.5), rand(0.6, 1.6), rand(-0.5, 0.5)], life: life * rand(0.7, 1.3), max: life, size: size * rand(0.7, 1.3), col: [0.18, 0.17, 0.16], tile: TILE.plain, grav: 0.1, emit: 0, grow: 1.8, alpha: 0.85 });
  },
  explode(p, radius = 6, dmg = 120, src = null, big = 1) {
    this.lastBoom = this.time;
    Audio.boom(p, big);
    this.addLight([p[0], p[1] + 1, p[2]], [3, 1.8, 0.8], 14 * big, 0.5);
    this.spark(p, 26, [1, 0.6, 0.2], 9 * big, 0.14, 0.6);
    for (let i = 0; i < 14; i++) this.fx.push({ p: [p[0], p[1] + 0.5, p[2]], v: [rand(-1, 1) * 5, rand(1, 3) * 3, rand(-1, 1) * 5], life: rand(0.25, 0.5), max: 0.5, size: rand(0.8, 1.8) * big, col: [1, 0.55, 0.15], tile: TILE.glow, grav: 0, emit: 1, grow: 2.2 });
    this.dust(p, 16, [0.35, 0.3, 0.24], 6 * big, 0.35, 1.6);
    this.smoke(p, 8, 2 * big, 4);
    for (let i = 0; i < 10; i++) this.fx.push({ p: [p[0], p[1] + 0.3, p[2]], v: [rand(-1, 1) * 7, rand(3, 9), rand(-1, 1) * 7], life: 1.6, max: 1.6, size: 0.12, col: [0.25, 0.2, 0.15], tile: TILE.dirt, grav: -14, emit: 0, solid: true });
    this.decals.push({ p: [p[0], 0.02, p[2]], s: radius * 0.45, life: 60 });
    const pl = this.player;
    if (pl) {
      const d = dist3(p, pl.center());
      this.shake = Math.max(this.shake, clamp(1.6 - d / (radius * 4), 0, 1.2) * big);
      if (d < radius && this.canSee([p[0], p[1] + 0.5, p[2]], pl.eye())) pl.damage(dmg * (1 - d / radius) ** 1.3, p);
      if (d < radius * 2.5) { const lv = 1 - d / (radius * 2.5); if (lv > 0.45 && lv > pl.deafen + 0.2) Audio.tinnitus(lv); pl.deafen = Math.max(pl.deafen, lv); }
    }
    for (const a of this.actors) {
      if (a.dead) continue; const d = dist3(p, a.center());
      if (d < radius && this.canSee([p[0], p[1] + 0.5, p[2]], a.center())) a.damage(dmg * (1 - d / radius) ** 1.2 * (a.team === 'ally' ? 0.25 : 1), src, false, p);
    }
  },
  tracer(a, b, col = [1, 0.85, 0.5]) {
    // a shot coming at Tony stops short of the camera instead of filling the screen
    if (this.player) { const e = this.player.eye(), d = dist3(b, e); if (d < 2.5) { const L = dist3(a, b) || 1, k = Math.max(0, (L - 2.5) / L); b = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } }
    this.tracers.push({ a: a.slice(), b: b.slice(), life: 0.06, col });
  },
  impact(p, n) {
    this.spark(p, 4, [1, 0.85, 0.5], 3, 0.04, 0.2);
    this.dust(p, 3, [0.45, 0.42, 0.36], 1, 0.12, 0.5);
    this.decals.push({ p: [p[0] + n[0] * 0.01, p[1] + n[1] * 0.01, p[2] + n[2] * 0.01], s: 0.07, life: 20, hole: true, n });
  },
  update(dt) {
    this.time += dt;
    for (const f of this.fx) {
      f.life -= dt; f.v[1] += f.grav * dt; f.p[0] += f.v[0] * dt; f.p[1] += f.v[1] * dt; f.p[2] += f.v[2] * dt;
      if (f.grow) f.size *= 1 + f.grow * dt * 0.5;
      if (f.solid && f.p[1] < 0.05) { f.p[1] = 0.05; f.v = [0, 0, 0]; f.grav = 0; }
    }
    this.fx = this.fx.filter(f => f.life > 0);
    if (this.fx.length > 900) this.fx.splice(0, this.fx.length - 900);
    for (const l of this.lights) if (l.max) { l.life -= dt; l.r *= 1 - dt * 3; }
    this.lights = this.lights.filter(l => !l.max || l.life > 0);
    for (const t of this.tracers) t.life -= dt; this.tracers = this.tracers.filter(t => t.life > 0);
    if (this.rain.length) for (const r of this.rain) { r[1] -= 19 * dt; if (r[1] < -1) { r[0] = rand(-18, 18); r[1] = rand(10, 16); r[2] = rand(-18, 18); } }
    for (const d of this.decals) d.life -= dt; this.decals = this.decals.filter(d => d.life > 0);
    if (this.decals.length > 140) this.decals.splice(0, this.decals.length - 140);
    this.shake = Math.max(0, this.shake - dt * 1.8);
    this.flash[3] = Math.max(0, this.flash[3] - dt * 2);
    for (const g of this.grenades) g.update(dt);
    this.grenades = this.grenades.filter(g => !g.done);
    for (const r of this.rockets) r.update(dt); this.rockets = this.rockets.filter(r => !r.done);
    for (const a of this.actors) a.update(dt);
    for (const d of this.dyn) if (d.update) d.update(dt);
    for (const t of this.triggers) if (!t.done && this.player) { const p = this.player.pos; if (p[0] > t.min[0] && p[0] < t.max[0] && p[2] > t.min[2] && p[2] < t.max[2]) { t.done = !t.repeat; t.fn(); } }
  },
  trigger(x0, z0, x1, z1, fn, repeat = false) { const t = { min: [Math.min(x0, x1), 0, Math.min(z0, z1)], max: [Math.max(x0, x1), 0, Math.max(z0, z1)], fn, repeat, done: false }; this.triggers.push(t); return t; },
  draw(cam) {
    const env = this.env;
    GL.begin(cam, env, this.lights.concat(env.lights || []));
    const gl0 = GL.gl;
    if (this.mesh) GL.drawStatic(this.mesh);
    for (let l = 1; l < 4; l++) if (this.meshes[l]) { gl0.enable(gl0.POLYGON_OFFSET_FILL); gl0.polygonOffset(-1.5 * l, -4 * l); GL.drawStatic(this.meshes[l]); }
    gl0.disable(gl0.POLYGON_OFFSET_FILL);
    for (const d of this.dyn) if (d.draw) d.draw();
    for (const a of this.actors) a.draw();
    for (const r of this.rockets) { const yaw = Math.atan2(-r.v[0], -r.v[2]), pitch = Math.atan2(r.v[1], Math.hypot(r.v[0], r.v[2])); GL.drawMesh(GL.meshes.head, M4.chain(M4.T(r.p[0], r.p[1], r.p[2]), M4.RY(yaw), M4.RX(pitch - PI / 2), M4.S(0.12, 0.5, 0.12)), TILE.helmet, [0.6, 0.6, 0.5]); GL.box(M4.chain(M4.T(r.p[0] - r.v[0] * 0.012, r.p[1] - r.v[1] * 0.012, r.p[2] - r.v[2] * 0.012), M4.S(0.25)), TILE.glow, [1, 0.7, 0.3], [1, 1], 1); }
    for (const g of this.grenades) GL.box(M4.chain(M4.T(g.p[0], g.p[1], g.p[2]), M4.RX(g.spin), M4.S(0.1, 0.13, 0.1)), TILE.helmet);
    // decals (scorch marks, bullet holes)
    gl0.enable(gl0.POLYGON_OFFSET_FILL); gl0.polygonOffset(-6, -24);
    for (const d of this.decals) {
      if (d.hole) { GL.box(M4.chain(M4.T(d.p[0], d.p[1], d.p[2]), M4.S(d.s)), TILE.black, [0.3, 0.3, 0.3]); }
      else if (d.blood) GL.drawMesh(GL.meshes.head, M4.chain(M4.T(d.p[0], d.p[1], d.p[2]), M4.S(d.s * 2 * Math.min(1, (90 - d.life) * 0.6 + 0.3), 0.01, d.s * 1.6 * Math.min(1, (90 - d.life) * 0.6 + 0.3))), TILE.plain, [0.28, 0.02, 0.02]);
      else GL.box(M4.chain(M4.T(d.p[0], d.p[1], d.p[2]), M4.S(d.s * 2, 0.02, d.s * 2)), TILE.black, [0.5, 0.5, 0.5], [1, 1], 0, 1);
    }
    gl0.disable(gl0.POLYGON_OFFSET_FILL);
    // tracers as thin stretched boxes
    for (const t of this.tracers) {
      const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], dz = t.b[2] - t.a[2], L = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz));
      GL.box(M4.chain(M4.T((t.a[0] + t.b[0]) / 2, (t.a[1] + t.b[1]) / 2, (t.a[2] + t.b[2]) / 2), M4.RY(yaw), M4.RX(pitch), M4.S(0.025, 0.025, L)), TILE.glow, t.col, [1, 1], 1);
    }
    // particles
    const gl = GL.gl; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const f of this.fx) {
      const a = clamp(f.life / f.max, 0, 1) * (f.alpha || 1);
      GL.billboard(f.p, f.size, f.tile, f.col, f.emit, f.tile === TILE.glow ? a : a * 0.8);
    }
    // rain streaks around the camera
    if (this.rain.length) { const c = GL.cam; for (const r of this.rain) GL.box(M4.chain(M4.T(c.x + r[0], c.y - 6 + r[1], c.z + r[2]), M4.RZ(0.08), M4.S(0.012, 0.55, 0.012)), TILE.plain, [0.75, 0.8, 0.9], [1, 1], 0.5, 0.35); }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
};

// ================= HUMANOID MODEL (soldiers, squad, NPCs) =================
// Rounded low-poly figure with knees, elbows, hands and a round head. look = { face, uniform, helmet, ... }
const _parts = [];
function drawHumanoid(h) {
  const L = h.look, yaw = h.yaw, sc = h.scale || 1, G = GL.meshes;
  const parts = _parts; parts.length = 0;
  const fk = (h.fall || 0) / (PI / 2), base = M4.chain(M4.T(h.pos[0], h.pos[1] + (h.deathT ? 0.15 * Math.min(1, h.deathT * 3) : 0), h.pos[2]), M4.RY(yaw + (h.deathSpin || 0) * fk), M4.RX(-(h.fall || 0) * (h.fallDir || 1)), M4.RZ((h.flinchT > 0 ? h.flinchT * 0.5 * (h.flinchDir || 1) : 0)), M4.S(sc));
  const add = (mesh, M, sx, sy, sz, tile, col) => parts.push([mesh, M, sx, sy, sz, tile, col || [1, 1, 1]]);
  const uni = L.uniform == null ? TILE.camo : L.uniform, uc = L.ucol || [1, 1, 1], skin = L.skinCol || [0.95, 0.85, 0.8];
  const cr = h.crouch ? 1 : 0, mv = h.moving ? 1 : 0, walk = h.walkPhase || 0, aim = h.aimPose || 0;
  const hipY = 0.93 - cr * 0.36;
  // ---- legs ----
  for (const side of [-1, 1]) {
    const ph = walk + (side > 0 ? PI : 0), swing = Math.sin(ph) * 0.55 * mv, knee = Math.max(0, -Math.cos(ph)) * 0.9 * mv;
    const hip = M4.chain(base, M4.T(side * 0.11, hipY, 0), M4.RX(swing + cr * (side > 0 ? 1.25 : 0.4)));
    add(G.limb, M4.chain(hip, M4.T(0, -0.22, 0)), 0.17, 0.46, 0.18, uni, uc);
    const kn = M4.chain(hip, M4.T(0, -0.44, 0), M4.RX(-knee - cr * (side > 0 ? 1.9 : 1.55)));
    add(G.limb, M4.chain(kn, M4.T(0, -0.2, 0)), 0.14, 0.42, 0.15, uni, uc);
    add(G.rbox, M4.chain(kn, M4.T(0, -0.43, -0.045)), 0.15, 0.11, 0.27, TILE.black);
  }
  // ---- body ----
  const tor = M4.chain(base, M4.T(0, hipY, 0), M4.RX(cr * 0.25 + aim * 0.06 - (h.flinchT > 0 ? h.flinchT * 1.6 : 0)));
  add(G.rbox, M4.chain(tor, M4.T(0, 0.03, 0)), 0.34, 0.2, 0.22, uni, uc);
  add(G.torso, M4.chain(tor, M4.T(0, 0.33, 0)), 0.42, 0.5, 0.25, uni, uc);
  if (L.vest !== false) {
    const vt = L.vestTile || TILE.helmet, vc = L.vestCol || [0.85, 0.85, 0.8];
    add(G.rbox, M4.chain(tor, M4.T(0, 0.36, 0)), 0.45, 0.38, 0.3, vt, vc);
    for (const x of [-0.12, 0, 0.12]) add(G.rbox, M4.chain(tor, M4.T(x, 0.27, -0.16)), 0.1, 0.13, 0.06, vt, [vc[0] * 0.85, vc[1] * 0.85, vc[2] * 0.85]);
  }
  add(G.limb, M4.chain(tor, M4.T(0, 0.62, 0)), 0.1, 0.1, 0.1, TILE.skin, skin);
  // ---- head ----
  const hd = M4.chain(tor, M4.T(0, 0.79, 0));
  add(G.head, hd, 0.24, 0.28, 0.25, L.face == null ? TILE.face : L.face);
  add(G.rbox, M4.chain(hd, M4.T(0, -0.03, -0.128)), 0.035, 0.05, 0.03, TILE.skin, skin); // nose
  if (L.helmet !== false) { add(G.dome, M4.chain(hd, M4.T(0, 0.13, 0.012)), 0.31, 0.2, 0.33, L.helmetTile || TILE.helmet, L.helmetCol || [1, 1, 1]); add(G.rbox, M4.chain(hd, M4.T(0, 0.045, 0.012)), 0.32, 0.03, 0.34, L.helmetTile || TILE.helmet, L.helmetCol || [1, 1, 1]); }
  else if (L.beanie) add(G.dome, M4.chain(hd, M4.T(0, 0.115, 0.01)), 0.27, 0.19, 0.28, TILE.black, [0.6, 0.15, 0.15]);
  else if (L.cap) { add(G.dome, M4.chain(hd, M4.T(0, 0.12, 0.01)), 0.27, 0.15, 0.28, L.cap, L.capCol || [1, 1, 1]); add(G.rbox, M4.chain(hd, M4.T(0, 0.07, -0.15)), 0.2, 0.02, 0.1, L.cap, L.capCol || [1, 1, 1]); }
  if (L.mask) add(G.rbox, M4.chain(hd, M4.T(0, -0.035, -0.12)), 0.22, 0.17, 0.06, TILE.gasmask);
  if (L.armband) add(G.limb, M4.chain(tor, M4.T(-0.27, 0.42, 0)), 0.13, 0.08, 0.14, TILE.plain, L.armband);
  if (L.flagPatch) add(G.rbox, M4.chain(tor, M4.T(-0.285, 0.47, 0)), 0.04, 0.07, 0.11, TILE.flag);
  // ---- arms ----
  for (const side of [-1, 1]) {
    const ph = walk + (side > 0 ? 0 : PI), swing = Math.sin(ph) * 0.45 * mv * (1 - aim);
    const fwd = lerp(swing, side > 0 ? 0.95 : 1.25, aim), inw = side * lerp(0, side > 0 ? 0.35 : 0.55, aim), bend = lerp(0.25, side > 0 ? 0.9 : 0.35, aim);
    const sh = M4.chain(tor, M4.T(side * 0.28, 0.54, 0), M4.RY(inw), M4.RX(fwd), M4.RZ(side * 0.08 * (1 - aim)));
    add(G.limb, M4.chain(sh, M4.T(0, -0.15, 0)), 0.13, 0.32, 0.14, uni, uc);
    const el = M4.chain(sh, M4.T(0, -0.3, 0), M4.RX(bend));
    add(G.limb, M4.chain(el, M4.T(0, -0.13, 0)), 0.11, 0.28, 0.12, uni, uc);
    add(G.rbox, M4.chain(el, M4.T(0, -0.3, 0)), 0.09, 0.1, 0.1, TILE.skin, skin);
  }
  // ---- rifle ----
  if (h.gun !== false && L.gun !== false) {
    const gm = M4.chain(tor, M4.T(lerp(0.12, 0.1, aim), lerp(0.25, 0.46, aim), lerp(-0.25, -0.33, aim)), M4.RX(lerp(-0.65, 0, aim)), M4.RY(lerp(0.35, 0, aim)));
    add(G.rbox, gm, 0.06, 0.11, 0.55, TILE.black, [0.75, 0.75, 0.75]);
    add(G.rbox, M4.chain(gm, M4.T(0, 0.01, -0.4)), 0.035, 0.035, 0.3, TILE.black, [0.5, 0.5, 0.5]);
    add(G.rbox, M4.chain(gm, M4.T(0, -0.1, -0.06)), 0.045, 0.15, 0.07, TILE.black);
    add(G.rbox, M4.chain(gm, M4.T(0, -0.03, 0.33)), 0.055, 0.12, 0.2, L.gunStock || TILE.black, [0.8, 0.8, 0.8]);
    if (h.muzzle > 0) GL.drawMesh(G.rbox, M4.chain(gm, M4.T(0, 0.01, -0.6), M4.S(0.2 * h.muzzle)), TILE.glow, [1, 0.8, 0.4], [1, 1], 1);
  }
  if (L.extra) L.extra(base, (x, y, z, sx, sy, sz, tile, col) => add(G.rbox, M4.chain(base, M4.T(x, y, z)), sx, sy, sz, tile, col));
  // ---- red outline for enemies (inverted hull) ----
  const gl = GL.gl;
  if (h.outline && !h.dead && SET().outlines) {
    gl.cullFace(gl.FRONT);
    const k = 0.045 + Math.min(0.06, dist3(h.pos, [GL.cam.x, GL.cam.y, GL.cam.z]) * 0.0012);
    for (const [mesh, M, sx, sy, sz] of parts) GL.drawMesh(mesh, M4.chain(M, M4.S(sx + k, sy + k, sz + k)), TILE.plain, [1, 0.08, 0.04], [1, 1], 1);
    gl.cullFace(gl.BACK);
  }
  for (const [mesh, M, sx, sy, sz, tile, col] of parts) GL.drawMesh(mesh, M4.chain(M, M4.S(sx, sy, sz)), tile, col);
}

// ================= ROCKET (RPG and helicopter rockets) =================
class Rocket {
  constructor(p, d, owner, speed = 55, dmg = 220, radius = 6) { this.p = p.slice(); this.v = d.map(x => x * speed); this.owner = owner; this.life = 6; this.done = false; this.dmg = dmg; this.radius = radius; this.trail = 0; }
  update(dt) {
    this.life -= dt; this.v[1] -= 1.2 * dt;
    const step = [this.v[0] * dt, this.v[1] * dt, this.v[2] * dt], L = Math.hypot(...step), n = step.map(x => x / L);
    let hitT = World.rayStatic(this.p, n, L).t, hit = hitT < L;
    for (const t of World.rocketTargets) { const tt = t.rocketHit(this.p, n, L, this.owner); if (tt != null && tt < hitT) { hitT = tt; hit = true; } }
    for (const a of World.actors) { if (a.dead || a === this.owner || (this.owner && this.owner.team && a.team === this.owner.team)) continue; const h = a.rayHit(this.p, n, L); if (h && h.t < hitT) { hitT = h.t; hit = true; } }
    if (this.p[1] < -0.8) hit = true;
    if (hit || this.life <= 0) {
      const hp = [this.p[0] + n[0] * Math.min(hitT, L), this.p[1] + n[1] * Math.min(hitT, L), this.p[2] + n[2] * Math.min(hitT, L)];
      this.done = true; World.explode(hp, this.radius, this.dmg, this.owner, 1.2); return;
    }
    this.p = [this.p[0] + step[0], this.p[1] + step[1], this.p[2] + step[2]];
    this.trail -= dt; if (this.trail <= 0) { this.trail = 0.02; World.fx.push({ p: this.p.slice(), v: [rand(-0.3, 0.3), rand(0.2, 0.6), rand(-0.3, 0.3)], life: 1.4, max: 1.4, size: 0.35, col: [0.7, 0.68, 0.64], tile: TILE.plain, grav: 0.2, emit: 0, grow: 1.6, alpha: 0.7 }); }
    Audio.noise(0.04, 1200, 1, 0.05, 'bandpass', this.p);
  }
}

// ================= GRENADE =================
class Grenade {
  constructor(p, v, owner, fuse = 3) { this.p = p.slice(); this.v = v.slice(); this.owner = owner; this.fuse = fuse; this.spin = 0; this.done = false; }
  update(dt) {
    this.fuse -= dt; this.spin += dt * 10;
    this.v[1] -= 14 * dt;
    const np = [this.p[0] + this.v[0] * dt, this.p[1] + this.v[1] * dt, this.p[2] + this.v[2] * dt];
    const d = [np[0] - this.p[0], np[1] - this.p[1], np[2] - this.p[2]], L = Math.hypot(...d);
    if (L > 1e-5) {
      const n = d.map(x => x / L), h = World.rayStatic(this.p, n, L + 0.08);
      if (h.s) {
        const hp = [this.p[0] + n[0] * h.t, this.p[1] + n[1] * h.t, this.p[2] + n[2] * h.t], s = h.s;
        // which face? smallest distance to a face
        const ds = [Math.abs(hp[0] - s.min[0]), Math.abs(hp[0] - s.max[0]), Math.abs(hp[1] - s.min[1]), Math.abs(hp[1] - s.max[1]), Math.abs(hp[2] - s.min[2]), Math.abs(hp[2] - s.max[2])];
        const i = ds.indexOf(Math.min(...ds)), ax = i >> 1;
        this.v[ax] *= -0.35; this.v[(ax + 1) % 3] *= 0.6; this.v[(ax + 2) % 3] *= 0.6;
        this.p = [hp[0] - n[0] * 0.05, hp[1] - n[1] * 0.05, hp[2] - n[2] * 0.05];
        if (Math.abs(this.v[1]) > 1) Audio.tone(300, 0.05, 0.12, 'square', 0, this.p);
      } else this.p = np;
    }
    if (this.p[1] < 0.06 && !World.solids.length) { this.p[1] = 0.06; this.v[1] *= -0.3; }
    if (this.fuse <= 0) { this.done = true; World.explode(this.p, 7, 160, this.owner, 0.8); }
  }
}
