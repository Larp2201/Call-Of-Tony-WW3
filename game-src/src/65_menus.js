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
    items.push({ label: 'Test Mode', act: () => UI.openMenu(this.testMenu()) });
    items.push({ label: 'Settings', act: () => UI.openMenu(this.settings(() => UI.openMenu(this.title()))) });
    return { titleBig: true, items, top: 0.24, dim: 0.35, footer: 'v0.4 • Act I in progress • PC: WASD, mouse, Shift run, C crouch, R reload, G grenade, Q swap, V knife, E use', draw: (g, s, W, H) => {
      UI.text(`Gold controllers ${Game.goldCount()} / ${GOLD_TOTAL}`, W - 30 * s, H - 34 * s, UI.font(13), '#f0c540', 'right');
    } };
  },
  difficulty() {
    const desc = ['Enemies barely hit you. For enjoying the story.', 'A fair fight.', 'You will die. Use cover.', 'One mistake and you’re done. Tony never dies?'];
    return { title: 'NEW GAME', sub: 'Choose a difficulty', back: () => UI.openMenu(this.title()), sel: SET().difficulty,
      items: DIFF.map((d, i) => ({ label: d.name, act: () => { Game.testActive = false; SET().difficulty = i; Save.data.progress = { act: 1, mission: 0, campDone: {}, started: true }; Save.write(); this.startCamp(true); } })),
      draw: (g, s, W, H) => { const m = UI.menu; UI.text(desc[m.sel] || '', W * 0.08, H * 0.2 + 120 * s + DIFF.length * 42 * s, UI.font(16), '#cfc8b0'); } };
  },
  missionSelect() {
    const p = Save.data.progress;
    return { title: 'MISSION SELECT', sub: 'Play any mission. Trophies still count.', back: () => UI.openMenu(this.title()), items: [
      { label: 'Act I — Szczecin Army Base (camp)', act: () => this.startCamp(false) },
      { label: '1. Border Watch', act: () => { UI.menu = null; Game.testActive = false; Game.load('m1'); } },
      { label: '2. Harbour of Fire', act: () => { UI.menu = null; Game.testActive = false; Game.load('m2'); } },
      { label: '3. The City Falls', act: () => { UI.menu = null; Game.testActive = false; Game.load('m3'); } }
    ] };
  },
  continueGame() { Game.testActive = false; this.startCamp(false); },
  // ---------- test mode: any mission, any checkpoint, with cheats ----------
  TEST_LIST: [
    { level: 'camp1', name: 'Act I camp', cps: [[0, 'Wake up in the bunk (intro)'], [1, 'Camp, before Mission 1', 0], [1, 'Camp, after Mission 1', 1], [1, 'Camp, after Mission 2', 2], [1, 'Camp, after Act I', 3]] },
    { level: 'm1', name: 'Mission 1: Border Watch', cps: [[0, 'Start: the patrol and the farm'], [1, 'The watchtower'], [2, 'Hold the checkpoint (waves + radio)'], [3, 'The retreat to the truck']] },
    { level: 'm2', name: 'Mission 2: Harbour of Fire', cps: [[0, 'Start: the container yard'], [1, 'The machine gun'], [2, 'The helicopter'], [3, 'Warehouse 3 and the fuel depot']] },
    { level: 'm3', name: 'Mission 3: The City Falls', cps: [[0, 'Start: hold the old town square'], [1, 'Wielka Street, the tank and the caf\u00e9'], [2, 'St. Jacob\u2019s and the Free'], [3, 'Hold the Long Bridge'], [4, 'Marek\u2019s last stand']] }
  ],
  testMenu() {
    const T = Game.test, tog = k => () => { T[k] = !T[k]; };
    const speeds = [0.5, 1, 1.5, 2, 3];
    return { title: 'TEST MODE', sub: 'Jump to any mission or checkpoint. Trophies and progress are not saved here.', back: () => UI.openMenu(this.title()), top: 0.12, items: [
      { label: 'Choose a mission and checkpoint', act: () => UI.openMenu(this.testLevels()) },
      { label: 'God mode (can\u2019t die)', value: () => onOff(T.god), left: tog('god'), right: tog('god') },
      { label: 'Infinite ammo and grenades', value: () => onOff(T.ammo), left: tog('ammo'), right: tog('ammo') },
      { label: 'Game speed', value: () => T.speed + 'x', left: () => { T.speed = speeds[Math.max(0, speeds.indexOf(T.speed) - 1)]; }, right: () => { T.speed = speeds[Math.min(speeds.length - 1, speeds.indexOf(T.speed) + 1)]; } },
      { label: 'Fast dialogue', value: () => onOff(T.fastTalk), left: tog('fastTalk'), right: tog('fastTalk') },
      { label: 'Show FPS and position', value: () => onOff(T.fps), left: tog('fps'), right: tog('fps') },
      { label: 'Back', act: () => UI.openMenu(this.title()) }
    ] };
  },
  testLevels() {
    const items = [];
    for (const L of this.TEST_LIST) for (const [cp, label, campMission] of L.cps) items.push({ label: `${L.name}  \u2022  ${label}`, wide: 760, act: () => this.testStart(L.level, cp, campMission) });
    items.push({ label: 'Back', act: () => UI.openMenu(this.testMenu()) });
    return { title: 'TEST: PICK A CHECKPOINT', back: () => UI.openMenu(this.testMenu()), top: 0.1, items };
  },
  testStart(level, cp, campMission) {
    UI.menu = null; Game.testActive = true; Game.test.campMission = campMission == null ? null : campMission;
    Game.load(level, cp);
  },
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
      ...(Game.testActive ? [
        { label: 'TEST: Jump to checkpoint\u2026', act: () => UI.openMenu(this.testLevels()) },
        { label: 'TEST: Kill all enemies', act: () => { Game.resume(); Game.testKillAll(); } },
        { label: 'TEST: Teleport to objective', act: () => { Game.resume(); Game.testTeleport(); } },
        { label: 'TEST: God mode', value: () => onOff(Game.test.god), left: () => { Game.test.god = !Game.test.god; }, right: () => { Game.test.god = !Game.test.god; } },
        { label: 'TEST: Infinite ammo', value: () => onOff(Game.test.ammo), left: () => { Game.test.ammo = !Game.test.ammo; }, right: () => { Game.test.ammo = !Game.test.ammo; } },
        { label: 'TEST: Game speed', value: () => Game.test.speed + 'x', left: () => { const sp = [0.5, 1, 1.5, 2, 3]; Game.test.speed = sp[Math.max(0, sp.indexOf(Game.test.speed) - 1)]; }, right: () => { const sp = [0.5, 1, 1.5, 2, 3]; Game.test.speed = sp[Math.min(4, sp.indexOf(Game.test.speed) + 1)]; } }
      ] : []),
      { label: 'Quit to start menu', act: () => this.toTitle() }
    ], back: () => Game.resume(), top: Game.testActive ? 0.1 : 0.25 };
  },
  toTitle() {
    Game.testActive = false; Game.timeScale = 1;
    Game.gen++; Game.waits = []; UI.clearMessages(); Game.cutscene = false; Game.cam = null; World.player = null;
    Levels.camp1Backdrop(); Game.state = 'title'; Game.black = 1; Game.blackTarget = 0; UI.openMenu(this.title()); Audio.startAmbience('day');
  }
};
