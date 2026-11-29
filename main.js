window.Game = window.Game || {};

(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = Game.Config.W;
  canvas.height = Game.Config.H;

  Game.State.init();
  Game.Storage.load();

  Game.Input.init(canvas);
  Game.HUD.renderUpgrades();
  Game.HUD.renderHotbar();
  Game.HUD.syncButtons();

  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    Game.Simulation.update(dt);
    Game.HUD.update(dt);

    ctx.clearRect(0, 0, Game.Config.W, Game.Config.H);
    Game.WorldRenderer.draw(ctx);
    Game.EntityRenderer.draw(ctx);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
