// ================= MAIN LOOP =================
(function main() {
  GL.init(); UI.init(); Input.init(document.getElementById('h'));
  addEventListener('resize', () => { GL.resize(); UI.resize(); });
  window.__game = { Game, World, Save, Levels, UI, Input };
  if (!GL.ok) { Game.state = 'title'; }
  else { Levels.camp1Backdrop(); Game.state = 'title'; Game.black = 1; Game.blackTarget = 0; UI.openMenu(Menus.title()); }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) * (Game.timeScale || 1); last = now;
    try { Game.update(dt); Game.render(dt); } catch (e) { console.error(e); }
    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
