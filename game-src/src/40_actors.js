// ================= ACTORS: enemy soldiers, squadmates, camp NPCs =================
class Soldier {
  constructor(o) {
    this.pos = [o.x, o.y || 0, o.z]; this.vel = [0, 0, 0]; this.yaw = o.yaw || 0; this.team = o.team || 'enemy';
    this.look = o.look || LOOKS.enemy(); this.name = o.name || ''; this.hp = o.hp || (this.team === 'enemy' ? 100 : 400);
    this.maxHp = this.hp; this.invuln = !!o.invuln; this.goal = o.goal ? o.goal.slice() : null; this.run = o.run !== false;
    this.state = o.alert ? 'combat' : 'idle'; this.fireCd = rand(0.5, 1.5); this.burst = 0; this.muzzle = 0; this.dead = false;
    this.walkPhase = Math.random() * 6; this.moving = false; this.aimPose = this.team === 'npc' ? 0 : 0.4; this.crouch = !!o.crouch;
    this.strafeT = rand(1, 3); this.strafe = 0; this.follow = o.follow || null; this.idleAnim = o.idle || null; this.armed = o.armed !== false;
    this.gun = this.armed ? undefined : false; this.deathT = 0; this.fall = 0; this.acc = o.acc || 1; this.holdPos = !!o.hold;
    this.onDeath = o.onDeath || null; this.target = null; this.thinkT = 0; this.seen = false; this.stepT = 0; this.talkT = 0;
    this.faceT = 0; this.homeYaw = this.yaw; this.speed = o.speed || 1; this.wander = o.wander || null; this.wanderT = rand(2, 6);
    this.outline = this.team === 'enemy'; this.headshotable = true; this.scale = o.scale || 1; this.alertR = o.alertR || 40;
  }
  center() { return [this.pos[0], this.pos[1] + (this.crouch ? 0.7 : 1.0), this.pos[2]]; }
  headPos() { return [this.pos[0], this.pos[1] + (this.crouch ? 1.32 : 1.68), this.pos[2]]; }
  // ray hit test: returns {t, head}
  rayHit(o, d, maxT) {
    if (this.dead) return null; const h = this.crouch ? 1.2 : 1.55, x = this.pos[0], y = this.pos[1], z = this.pos[2];
    const tb = World.rayBox(o, d, [x - 0.28, y, z - 0.28], [x + 0.28, y + h, z + 0.28], maxT);
    const th = World.rayBox(o, d, [x - 0.17, y + h, z - 0.17], [x + 0.17, y + h + 0.32, z + 0.17], maxT);
    if (th >= 0 && (tb < 0 || th <= tb + 0.05)) return { t: th, head: true };
    if (tb >= 0) return { t: tb, head: false };
    return null;
  }
  damage(n, src, head, from) {
    if (this.dead || this.invuln) return;
    this.hp -= n; this.state = 'combat'; this.lastHitT = 0;
    if (from && this.team === 'enemy') { this.alertFrom = from; }
    const bp = this.headPos().map((v, i) => i === 1 ? v - (head ? 0 : 0.6) : v);
    World.spark(bp, head ? 12 : 7, [0.55, 0.03, 0.03], 3, 0.07, 0.45, TILE.plain, -9);
    World.fx.push({ p: bp, v: [0, 0.3, 0], life: 0.35, max: 0.35, size: head ? 0.5 : 0.35, col: [0.5, 0.02, 0.02], tile: TILE.plain, grav: 0, emit: 0.1, grow: 2.5, alpha: 0.7 });
    if (this.hp > 0) { this.flinchT = 0.32; this.fireCd = Math.max(this.fireCd, 0.35); this.burst = 0; this.flinchDir = Math.random() < 0.5 ? -1 : 1; }
    if (this.hp <= 0) this.die(src, head);
  }
  die(src, head) {
    this.dead = true; this.moving = false; this.muzzle = 0;
    this.fallDir = head || Math.random() < 0.6 ? 1 : -1; this.deathSpin = rand(-0.7, 0.7); this.deathSpeed = head ? 7 : rand(3.5, 5.5);
    if (this.team === 'enemy') setTimeout(() => World.decals.push({ p: [this.pos[0] - Math.sin(this.yaw) * -0.9 * this.fallDir, this.pos[1] + 0.03, this.pos[2] - Math.cos(this.yaw) * -0.9 * this.fallDir], s: rand(0.5, 0.8), life: 90, blood: true }), 500);
    Audio.noise(0.3, 400, 1, 0.25, 'lowpass', this.pos);
    if (src === World.player) { World.player.kills++; Save.data.stats.kills++; if (head) { World.player.headshots++; Save.data.stats.headshots++; } Game.onKill(this, head); }
    if (this.onDeath) this.onDeath(this);
  }
  update(dt) {
    this.muzzle = Math.max(0, this.muzzle - dt * 12); this.talkT -= dt;
    if (this.dead) { this.deathT += dt; this.fall = Math.min(PI / 2, this.fall + dt * (this.deathSpeed || 4.5)); return; }
    if (this.flinchT > 0) this.flinchT -= dt;
    const pl = World.player; this.thinkT -= dt; this.fireCd -= dt; this.lastHitT = (this.lastHitT || 0) + dt;
    let mvx = 0, mvz = 0, wantYaw = null;
    if (this.team === 'npc') {
      // camp people: turn to face the player when near, wander a bit
      if (pl && dist2(pl.pos[0], pl.pos[2], this.pos[0], this.pos[2]) < 3.5) wantYaw = Math.atan2(-(pl.pos[0] - this.pos[0]), -(pl.pos[2] - this.pos[2]));
      else if (this.wander) {
        this.wanderT -= dt;
        if (this.wanderT <= 0) { this.wanderT = rand(4, 9); this.goal = [this.wander[0] + rand(-this.wander[2], this.wander[2]), 0, this.wander[1] + rand(-this.wander[2], this.wander[2])]; this.run = false; }
      } else wantYaw = this.homeYaw;
    }
    if (this.team === 'enemy' || this.team === 'ally') this.think(dt);
    // goal movement
    if (this.goal) {
      const dx = this.goal[0] - this.pos[0], dz = this.goal[2] - this.pos[2], d = Math.hypot(dx, dz);
      if (d < 0.6) { this.goal = null; if (this.onArrive) { const f = this.onArrive; this.onArrive = null; f(this); } }
      else { mvx = dx / d; mvz = dz / d; if (!this.target || this.team === 'npc') wantYaw = Math.atan2(-dx, -dz); }
    } else if (this.strafe && this.target && !this.holdPos) {
      const tx = this.target.pos ? this.target.pos : this.target; const a = Math.atan2(-(tx[0] - this.pos[0]), -(tx[2] - this.pos[2]));
      mvx = Math.cos(a) * this.strafe; mvz = -Math.sin(a) * this.strafe;
    }
    if (this.follow && !this.goal) {
      const f = this.follow, d = dist2(f.pos[0], f.pos[2], this.pos[0], this.pos[2]);
      if (d > 4.5) { const dx = f.pos[0] - this.pos[0], dz = f.pos[2] - this.pos[2]; mvx = dx / d; mvz = dz / d; if (!this.target) wantYaw = Math.atan2(-dx, -dz); this.run = d > 8; }
      if (d > 45) { // catch up off-screen
        const e = pl ? pl.eye() : null; if (!e || !World.canSee(e, this.center())) { const b = f.yaw + PI; this.pos = [f.pos[0] + Math.sin(b) * -3, f.pos[1], f.pos[2] + Math.cos(b) * -3]; }
      }
    }
    // separation
    for (const o of World.actors) if (o !== this && !o.dead) { const dx = this.pos[0] - o.pos[0], dz = this.pos[2] - o.pos[2], d = Math.hypot(dx, dz); if (d < 0.7 && d > 0.001) { mvx += dx / d * 0.6; mvz += dz / d * 0.6; } }
    if (pl && this.team !== 'enemy') { const dx = this.pos[0] - pl.pos[0], dz = this.pos[2] - pl.pos[2], d = Math.hypot(dx, dz); if (d < 0.8 && d > 0.001) { mvx += dx / d; mvz += dz / d; } }
    const spd = (this.run ? 4.2 : 1.6) * this.speed * (this.crouch ? 0.5 : 1);
    if (this.flinchT > 0) { mvx *= 0.1; mvz *= 0.1; }
    const ml = Math.hypot(mvx, mvz); if (ml > 1) { mvx /= ml; mvz /= ml; }
    this.vel[0] = mvx * spd; this.vel[2] = mvz * spd; this.vel[1] -= 18 * dt;
    const r = this.noclip ? (this.pos[0] += this.vel[0] * dt, this.pos[2] += this.vel[2] * dt, this.vel[1] = 0, { ground: true }) : World.moveBody(this.pos, this.vel, 0.28, 1.7, dt);
    if (r.hitWall && this.goal) { this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 2.5) { this.goal = null; this.stuckT = 0; } } else this.stuckT = 0;
    this.moving = ml > 0.1;
    if (this.moving) { this.walkPhase += dt * (this.run ? 11 : 6); this.stepT -= dt; if (this.stepT <= 0) { this.stepT = this.run ? 0.32 : 0.55; Audio.step(this.pos); } }
    if (wantYaw != null) this.yaw += angDiff(this.yaw, wantYaw) * clamp(dt * 7, 0, 1);
    if (this.idleAnim) this.idleAnim(this, dt);
  }
  think(dt) {
    const pl = World.player, me = this.headPos();
    // pick a target
    if (this.thinkT <= 0) {
      this.thinkT = rand(0.25, 0.5);
      let best = null, bd = this.state === 'combat' ? 70 : this.alertR;
      const cands = [];
      if (this.team === 'enemy') { if (pl && !pl.dead && !Game.cutscene) cands.push(pl); for (const a of World.actors) if (a.team === 'ally' && !a.dead) cands.push(a); }
      else for (const a of World.actors) if (a.team === 'enemy' && !a.dead) cands.push(a);
      for (const c of cands) {
        const cp = c.center ? c.center() : c.pos; const d = dist3(me, cp);
        if (d > bd) continue;
        // field of view for idle enemies
        if (this.state !== 'combat') { const want = Math.atan2(-(cp[0] - me[0]), -(cp[2] - me[2])); if (Math.abs(angDiff(this.yaw, want)) > 1.1 && d > 8) continue; }
        if (!World.canSee(me, c === pl ? pl.eye() : cp)) continue;
        const w = c === pl ? d * 0.7 : d; // enemies prefer Tony
        if (w < bd) { bd = w; best = c; }
      }
      this.target = best;
      if (best) { if (this.state !== 'combat') { this.state = 'combat'; this.fireCd = rand(0.6, 1.2); } }
    }
    if (Game.alertAll && this.team === 'enemy' && this.state !== 'combat') this.state = 'combat';
    const T = this.target;
    if (T === pl && pl) { this.lastSeen = pl.pos.slice(); this.lastSeenT = World.time; }
    if (this.team === 'enemy' && pl && !pl.dead && !Game.cutscene && !Game.noEnemyNades && this.lastSeen && World.time > (Game.nextNade || 0) && this.thinkT > 0.2) {
      const d = dist2(this.lastSeen[0], this.lastSeen[2], this.pos[0], this.pos[2]), hidden = !T && World.time - this.lastSeenT < 8;
      if (d > 7 && d < 26 && Math.random() < (hidden ? 0.08 : 0.012)) { this.throwNade(this.lastSeen); this.thinkT = 0.5; }
    }
    if (!T || T.dead) {
      this.aimPose = lerp(this.aimPose, this.state === 'combat' ? 0.6 : 0.3, dt * 4);
      // in combat but no sight: advance toward Tony unless holding a position
      if (this.team === 'enemy' && this.state === 'combat' && !this.goal && !this.holdPos && pl && this.thinkT <= 0.05) {
        const d = dist2(pl.pos[0], pl.pos[2], this.pos[0], this.pos[2]);
        if (d > 8) this.goal = [this.pos[0] + (pl.pos[0] - this.pos[0]) * 0.3 + rand(-3, 3), 0, this.pos[2] + (pl.pos[2] - this.pos[2]) * 0.3 + rand(-3, 3)];
      }
      return;
    }
    const tp = T === pl ? pl.eye() : T.center(), d = dist3(me, tp);
    this.yaw += angDiff(this.yaw, Math.atan2(-(tp[0] - me[0]), -(tp[2] - me[2]))) * clamp(dt * 8, 0, 1);
    this.aimPose = lerp(this.aimPose, 1, dt * 6);
    // strafe now and then
    this.strafeT -= dt;
    if (this.strafeT <= 0) { this.strafeT = rand(1.5, 3.5); this.strafe = this.holdPos || Math.random() < 0.4 ? 0 : (Math.random() < 0.5 ? -0.6 : 0.6); this.run = false; if (this.team === 'enemy' && Math.random() < 0.15) this.crouch = !this.crouch; }
    // shooting in bursts
    if (this.fireCd <= 0 && this.armed && d < 75) {
      if (this.burst <= 0) this.burst = Math.floor(rand(2, 6));
      this.burst--; this.fireCd = this.burst > 0 ? 0.11 : rand(0.7, 1.7);
      this.fireAt(T, tp, d);
    }
  }
  throwNade(at) {
    const me = this.headPos(), tgt = [at[0] + rand(-1.5, 1.5), 0.1, at[2] + rand(-1.5, 1.5)];
    const dx = tgt[0] - me[0], dz = tgt[2] - me[2], dy = tgt[1] - me[1], dd = Math.hypot(dx, dz), t = clamp(dd / 13, 0.9, 1.7);
    World.grenades.push(new Grenade(me, [dx / t, (dy + 0.5 * 14 * t * t) / t, dz / t], this, 2.7));
    Game.nextNade = World.time + rand(7, 13) / (0.6 + SET().difficulty * 0.25);
    this.aimPose = 0; UI.callout(pick(['"Granate!"', '"Granate raus!"', '"Achtung, Granate!"']));
  }
  fireAt(T, tp, d) {
    const me = this.headPos(); me[1] -= 0.2;
    // only shoot at a part of the target that can actually be seen from the gun
    const pl0 = World.player, pts = T === pl0 ? [pl0.eye(), pl0.center(), [pl0.pos[0], pl0.pos[1] + 0.5, pl0.pos[2]]] : [T.headPos(), T.center()];
    const vis = pts.filter(q => World.canSee(me, q));
    if (!vis.length) { this.burst = 0; this.fireCd = rand(0.3, 0.6); this.target = null; return; }
    tp = vis[Math.floor(Math.random() * vis.length)];
    const exposure = vis.length / pts.length;
    this.muzzle = 1;
    Audio.shot('enemy', this.pos);
    World.addLight([me[0], me[1], me[2]], [1.4, 1, 0.5], 5, 0.06);
    const pl = World.player;
    let chance;
    if (this.team === 'enemy') {
      chance = 0.33 * DIFF[SET().difficulty].enemyAcc * this.acc * clamp(1.4 - d / 45, 0.25, 1.2);
      if (T === pl) { if (pl.crouch > 0.5) chance *= 0.7; if (Math.hypot(pl.vel[0], pl.vel[2]) > 5) chance *= 0.65; if (pl.lastHurt < 0.5) chance *= 0.6; }
    } else chance = 0.22 * this.acc;
    const hit = Math.random() < chance * (0.45 + 0.55 * exposure);
    const miss = hit ? [0, 0, 0] : [rand(-1, 1) * 1.2, rand(-0.6, 0.9), rand(-1, 1) * 1.2];
    const end = [tp[0] + miss[0], tp[1] + miss[1], tp[2] + miss[2]];
    World.tracer(me, end, this.team === 'enemy' ? [1, 0.7, 0.4] : [1, 0.9, 0.6]);
    if (hit) {
      if (T === pl) pl.damage(rand(9, 15), this.pos);
      else T.damage(this.team === 'ally' ? rand(30, 45) : rand(8, 14), this, Math.random() < 0.1, this.pos);
    } else {
      // whizz near the player
      if (T === pl && Math.random() < 0.4) Audio.noise(0.08, 3500, 2, 0.12, 'bandpass');
      const dd = [end[0] - me[0], end[1] - me[1], end[2] - me[2]], L = Math.hypot(...dd), n = dd.map(v => v / L);
      const h = World.rayStatic(me, n, L * 1.6);
      if (h.s && Math.random() < 0.5) World.impact([me[0] + n[0] * h.t, me[1] + n[1] * h.t, me[2] + n[2] * h.t], n.map(v => -v));
    }
  }
  draw() { drawHumanoid(this); }
}

// ---------- character looks ----------
const LOOKS = {
  tony: (rebel) => ({ face: TILE.faceTony, uniform: TILE.camo, hair: [0.85, 0.75, 0.45], flagPatch: !rebel, armband: rebel ? [0.6, 0.08, 0.08] : null, helmet: !rebel, beanie: rebel }),
  marek: () => ({ face: TILE.faceMarek, uniform: TILE.camo, hair: [0.35, 0.27, 0.2], flagPatch: true, helmet: true }),
  kuba: () => ({ face: TILE.faceKuba, uniform: TILE.camo, hair: [0.48, 0.25, 0.12], flagPatch: true, helmet: false, cap: TILE.camo }),
  ola: () => ({ face: TILE.faceOla, uniform: TILE.camo, hair: [0.17, 0.11, 0.08], flagPatch: true, helmet: false, cap: TILE.black, capCol: [0.35, 0.4, 0.3] }),
  damian: () => ({ face: TILE.faceDamian, uniform: TILE.camo, hair: [0.12, 0.12, 0.12], flagPatch: true, helmet: true,
    extra: (b, P) => { P(0, 1.3, 0.2, 0.3, 0.42, 0.16, TILE.black, [0.4, 0.45, 0.35]); P(0.1, 1.75, 0.22, 0.02, 0.6, 0.02, TILE.black); } }),
  kapitan: () => ({ face: TILE.faceKapitan, uniform: TILE.camo, hair: [0.55, 0.55, 0.55], flagPatch: true, helmet: false, cap: TILE.helmet, capCol: [0.7, 0.75, 0.6], vest: false }),
  soldier: () => ({ face: TILE.face, uniform: TILE.camo, hair: [0.25, 0.2, 0.15], flagPatch: true, helmet: true }),
  enemy: () => ({ face: TILE.faceEnemy, uniform: TILE.greycamo, hair: [0.15, 0.15, 0.15], helmet: true, helmetTile: TILE.metal, helmetCol: [0.7, 0.72, 0.75], vestTile: TILE.black, vestCol: [0.5, 0.5, 0.5], armband: [0.75, 0.1, 0.1], mask: Math.random() < 0.3 })
};
