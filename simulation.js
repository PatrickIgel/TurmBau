window.Game = window.Game || {};

Game.Simulation = {
  update(dt) {
    const s = Game.State.data;
    const baseSpd = 175 + (s.upgrades.speed.lvl - 1) * 28;
    const maxCarry = s.upgrades.carry.lvl;

    Game.Entities.updateConveyors(dt);
    Game.Entities.updatePlayer(dt, Game.Input.keys, baseSpd, maxCarry);
    Game.Entities.updateWorkers(dt);

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.wx += pt.vx * dt;
      pt.wy += pt.vy * dt;
      pt.wz += pt.vz * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    for (let i = s.popups.length - 1; i >= 0; i--) {
      const pop = s.popups[i];
      pop.wz += 24 * dt;
      pop.life -= dt;
      if (pop.life <= 0) s.popups.splice(i, 1);
    }

    Game.Storage.update(dt);
  }
};
