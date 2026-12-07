// ================= MENUS: start menu, settings, trophies, pause =================
const onOff = v => v ? 'ON' : 'OFF';
const pct = v => Math.round(v * 100) + '%';
const Menus = {
  titleCam(t) { const a = t * 0.05 + 0.6, r = 34; return { x: 6 + Math.sin(a) * r, y: 9, z: -4 + Math.cos(a) * r, yaw: a, pitch: -0.18, fov: 60 }; },
  hasSave() { const p = Save.data.progress; return p.mission > 0 || p.started; },
  title() {
    const items = [];
    if (this.hasSave()) items.push({ label: 'Continue', act: () => this.continueGame() });
    items.push({ label: 'New Game', act: () => UI.openMenu(this.difficulty()) });
    items.push({ label: 'Mission Select', act: () => UI.openMenu(this.missionSelect()) });
    items.push({ label: 'Trophies', act: () => UI.openMenu(this.trophies(() => UI.openMenu(this.title()))) });
    items.push({ label: 'Settings', act: () => UI.openMenu(this.settings(() => UI.openMenu(this.title()))) });
    return { titleBig: true, items, top: 0.24, dim: 0.35, footer: 'v0.4 • Act I in progress • PC: WASD, mouse, Shift run, C crouch, R reload, G grenade, Q swap, V knife, E use', draw: (g, s, W, H) => {
      UI.text(`Gold controllers ${Game.goldCount()} / ${GOLD_TOTAL}`, W - 30 * s, H - 34 * s, UI.font(13), '#f0c540', 'right');
    } };
  },
  difficulty() {
    const desc = ['Enemies barely hit you. For enjoying the story.', 'A fair fight.', 'You will die. Use cover.', 'One mistake and you’re done. Tony never dies?'];
    return { title: 'NEW GAME', sub: 'Choose a difficulty', back: () => UI.openMenu(this.title()), sel: SET().difficulty,
      items: DIFF.map((d, i) => ({ label: d.name, act: () => { SET().difficulty = i; Save.data.progress = { act: 1, mission: 0, campDone: {}, started: true }; Save.write(); this.startCamp(true); } })),
      draw: (g, s, W, H) => { const m = UI.menu; UI.text(desc[m.sel] || '', W * 0.08, H * 0.2 + 120 * s + DIFF.length * 42 * s, UI.font(16), '#cfc8b0'); } };
  },
  missionSelect() {
    const p = Save.data.progress;
    return { title: 'MISSION SELECT', sub: 'Replay anything you have unlocked. Trophies still count.', back: () => UI.openMenu(this.title()), items: [
      { label: 'Act I — Szczecin Army Base (camp)', act: () => this.startCamp(false) },
      { label: '1. Border Watch', act: () => { UI.menu = null; Game.load('m1'); } },
      { label: p.mission >= 1 ? '2. Harbour of Fire' : '2. Harbour of Fire  (locked)', disabled: p.mission < 1, act: () => { UI.menu = null; Game.load('m2'); } },
      { label: '3. The City Falls  (next update)', disabled: true }
    ] };
  },
  continueGame() { this.startCamp(false); },
  async startCamp(intro) {
    UI.menu = null;
    if (intro) {
      Game.state = 'card';
      await Game.showCard([
        { text: 'Somewhere. Some time later.', col: '#8d887a' },
        { text: '"State your name."', col: '#e8e2cc' },
        { text: '"Was. Anthony Was. Sergeant."', col: COL.tony },
        { text: '"We want to know what happened in Szczecin, Sergeant. All of it."', col: '#e8e2cc' },
        { text: '"...Fine. It started at the base."', col: COL.tony }
      ], { min: 7.5 });
      await Game.showCard(['ACT I', 'THE BATTLE OF SZCZECIN', 'Szczecin Army Base • West Pomerania, Poland'], { big: true, auto: 4 });
    }
    Game.load('camp1', intro ? 0 : 1);
  },
  settings(back) {
    const S = SET(), ch = (k, d, mn, mx, st) => () => { S[k] = Math.round(clamp(S[k] + d * st, mn, mx) * 100) / 100; Audio.applyVolumes(); Save.write(); };
    const tog = k => () => { S[k] = !S[k]; Save.write(); };
    const cyc = (k, n, d) => () => { S[k] = (S[k] + d + n) % n; Save.write(); if (k === 'quality') GL.resize(); };
    return { title: 'SETTINGS', back: () => { Save.write(); back(); }, items: [
      { label: 'Master volume', value: () => pct(S.master), left: ch('master', -1, 0, 1, 0.1), right: ch('master', 1, 0, 1, 0.1) },
      { label: 'Sound effects', value: () => pct(S.sfx), left: ch('sfx', -1, 0, 1, 0.1), right: ch('sfx', 1, 0, 1, 0.1) },
      { label: 'Ambience', value: () => pct(S.ambience), left: ch('ambience', -1, 0, 1, 0.1), right: ch('ambience', 1, 0, 1, 0.1) },
      { label: 'Look sensitivity', value: () => S.sens.toFixed(1), left: ch('sens', -1, 0.2, 3, 0.1), right: ch('sens', 1, 0.2, 3, 0.1) },
      { label: 'Invert look', value: () => onOff(S.invert), left: tog('invert'), right: tog('invert') },
      { label: 'Field of view', value: () => String(S.fov), left: ch('fov', -1, 55, 95, 5), right: ch('fov', 1, 55, 95, 5) },
      { label: '3D quality', value: () => ['LOW', 'MEDIUM', 'HIGH'][S.quality], left: cyc('quality', 3, -1), right: cyc('quality', 3, 1) },
      { label: 'PS2 filter (grain, wobble)', value: () => onOff(S.filter), left: tog('filter'), right: tog('filter') },
      { label: 'Screen shake', value: () => pct(S.shake), left: ch('shake', -1, 0, 1, 0.25), right: ch('shake', 1, 0, 1, 0.25) },
      { label: 'Subtitles', value: () => onOff(S.subtitles), left: tog('subtitles'), right: tog('subtitles') },
      { label: 'Red enemy outlines', value: () => onOff(S.outlines), left: tog('outlines'), right: tog('outlines') },
      { label: 'Aim assist (phone / pad)', value: () => onOff(S.aimAssist), left: tog('aimAssist'), right: tog('aimAssist') },
      { label: 'Touch button size', value: () => pct(S.touchSize), left: ch('touchSize', -1, 0.7, 1.4, 0.1), right: ch('touchSize', 1, 0.7, 1.4, 0.1) },
      { label: 'Difficulty', value: () => DIFF[S.difficulty].name, left: cyc('difficulty', 4, -1), right: cyc('difficulty', 4, 1) },
      { label: 'Back', act: () => { Save.write(); back(); } }
    ], top: 0.12 };
  },
  trophies(back) {
    const m = { title: 'TROPHIES', sub: '', back, items: [{ label: 'Back', act: back }], top: 0.1, scroll: 0,
      draw: (g, s, W, H) => {
        const got = TROPHIES.filter(t => Save.data.trophies[t.id]).length;
        UI.text(`${got} / ${TROPHIES.length} unlocked  •  Gold controllers ${Game.goldCount()} / ${GOLD_TOTAL}`, W * 0.08, H * 0.1 + 46 * s, UI.font(15), '#b8b2a0');
        const cols = W > 900 ? 2 : 1, cw = (W * 0.84 - (cols - 1) * 20 * s) / cols, rh = 64 * s;
        TROPHIES.forEach((t, i) => {
          const x = W * 0.08 + (i % cols) * (cw + 20 * s), y = H * 0.1 + 130 * s + Math.floor(i / cols) * (rh + 8 * s);
          const have = !!Save.data.trophies[t.id], secret = t.hidden && !have;
          UI.panel(x, y, cw, rh, have ? 0.75 : 0.5);
          g.fillStyle = have ? TIER_COL[t.tier] : '#3a3a34'; g.beginPath(); g.arc(x + 32 * s, y + rh / 2, 18 * s, 0, TAU); g.fill();
          UI.text(secret ? '???' : t.name, x + 62 * s, y + 22 * s, UI.font(16), have ? '#f2eedf' : '#9a968a');
          UI.text(secret ? 'Hidden trophy' : t.desc, x + 62 * s, y + 44 * s, UI.font(12, 'normal'), have ? '#cfc8b0' : '#77746a');
        });
      } };
    return m;
  },
  pause() {
    return { title: 'PAUSED', sub: Game.level ? Game.level.name : '', items: [
      { label: 'Resume', act: () => Game.resume() },
      { label: 'Restart from checkpoint', act: () => { UI.menu = null; Game.restartCheckpoint(); }, disabled: !Game.level || Game.level.isCamp },
      { label: 'Settings', act: () => UI.openMenu(this.settings(() => UI.openMenu(this.pause()))) },
      { label: 'Trophies', act: () => UI.openMenu(this.trophies(() => UI.openMenu(this.pause()))) },
      { label: 'Quit to start menu', act: () => this.toTitle() }
    ], back: () => Game.resume(), top: 0.25 };
  },
  toTitle() {
    Game.gen++; Game.waits = []; UI.clearMessages(); Game.cutscene = false; Game.cam = null; World.player = null;
    Levels.camp1Backdrop(); Game.state = 'title'; Game.black = 1; Game.blackTarget = 0; UI.openMenu(this.title()); Audio.startAmbience('day');
  }
};
