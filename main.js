window.Game = window.Game || {};

(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  let lastTime = performance.now();

  function boot() {
    Game.State.init();
    if (Game.Storage && typeof Game.Storage.load === 'function') {
      Game.Storage.load();
    }
    if (Game.World && typeof Game.World.invalidateLookupCache === 'function') {
      Game.World.invalidateLookupCache();
    }
    if (Game.Simulation && typeof Game.Simulation.reset === 'function') {
      Game.Simulation.reset();
    }
    if (Game.Input && typeof Game.Input.init === 'function') {
      Game.Input.init(canvas);
    }
    if (Game.HUD) {
      if (typeof Game.HUD.renderHotbar === 'function') Game.HUD.renderHotbar();
      if (typeof Game.HUD.renderUpgrades === 'function') Game.HUD.renderUpgrades();
      if (typeof Game.HUD.syncButtons === 'function') Game.HUD.syncButtons();
    }

    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;

    // dt-Clamp: Begrenzt Frame-Spruenge auf max. 50 ms (verhindert Ruckeln nach Hängern)
    const dt = Math.max(0, Math.min(0.05, rawDt));

    Game.Simulation.update(dt);
    Game.WorldRenderer.draw(ctx, canvas);
    Game.EntityRenderer.draw(ctx, canvas);

    if (Game.HUD && typeof Game.HUD.update === 'function') {
      Game.HUD.update(dt);
    }

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
