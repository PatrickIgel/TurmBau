window.Game = window.Game || {};

Game.Simulation = {
  update(dt) {
    const s = Game.State.data;
    const maxCarry = s.upgrades.carry.lvl;
    const baseSpd = 160 + (s.upgrades.speed.lvl - 1) * 26;

    Game.Entities.updatePlayer(dt, Game.Input.keys, baseSpd, maxCarry);
    Game.Entities.updateWorkers(dt, baseSpd, maxCarry);

    s.popups.forEach(pop => {
      pop.wz += 32 * dt;
      pop.life -= dt;
    });
    s.popups = s.popups.filter(pop => pop.life > 0);

    s.particles.forEach(pt => {
      pt.wx += pt.vx * dt;
      pt.wy += pt.vy * dt;
      pt.wz += pt.vz * dt;
      pt.life -= dt;
    });
    s.particles = s.particles.filter(pt => pt.life > 0);

    Game.Storage.update(dt);
  }
};
