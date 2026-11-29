(function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  Game.State.init();
  Game.Storage.load();
  Game.Input.init(canvas);
  Game.HUD.renderUpgrades();
  Game.HUD.syncButtons();

  let last = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (canvas.width !== Game.Config.W || canvas.height !== Game.Config.H) {
      canvas.width = Game.Config.W;
      canvas.height = Game.Config.H;
    }

    Game.Simulation.update(dt);
    Game.WorldRenderer.draw(ctx);
    Game.EntityRenderer.draw(ctx);
    Game.HUD.update(dt);

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
