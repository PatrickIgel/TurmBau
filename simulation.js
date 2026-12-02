window.Game = window.Game || {};

Game.Simulation = {
  FIXED_STEP: 1 / 60,
  MAX_STEPS_PER_FRAME: 4,
  accumulator: 0,

  reset() {
    this.accumulator = 0;
  },

  step(dt) {
    const s = Game.State.data;
    if (!s) return;

    // Im Client-Modus berechnet der Host die Simulation; der Client interpoliert weich
    if (s.netMode === 'client') {
      if (Game.Net && typeof Game.Net.interpolateClient === 'function') {
        Game.Net.interpolateClient(dt);
      }
      return;
    }

    // 2D-Lookup-Map fuer diesen Simulationsschritt konsistent halten (O(1)-Zugriffe)
    if (Game.World && typeof Game.World.ensureLookupCache === 'function') {
      Game.World.ensureLookupCache();
    }

    const baseSpd = 165 + ((s.upgrades && s.upgrades.speed ? s.upgrades.speed.lvl : 1) - 1) * 28;
    const maxCarry = s.upgrades && s.upgrades.carry ? s.upgrades.carry.lvl : 1;

    Game.Entities.updatePlayer(dt, Game.Input.keys, baseSpd, maxCarry);
    Game.Entities.updateWorkers(dt);
    Game.Entities.updateConveyors(dt);

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.wx += pt.vx * dt;
      pt.wy += pt.vy * dt;
      pt.wz += pt.vz * dt;
      pt.vz -= 95 * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    for (let i = s.popups.length - 1; i >= 0; i--) {
      const pop = s.popups[i];
      pop.wz += 18 * dt;
      pop.life -= dt;
      if (pop.life <= 0) s.popups.splice(i, 1);
    }

    if (Game.Economy && typeof Game.Economy.checkTasks === 'function') {
      Game.Economy.checkTasks();
    }
    if (Game.Storage && typeof Game.Storage.update === 'function') {
      Game.Storage.update(dt);
    }
  },

  update(dt) {
    // dt-Clamp auf max. 50 ms gegen Ruckler-Spitzen
    const clampedDt = Math.max(0, Math.min(0.05, Number(dt) || 0));
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator >= this.FIXED_STEP && steps < this.MAX_STEPS_PER_FRAME) {
      this.step(this.FIXED_STEP);
      this.accumulator -= this.FIXED_STEP;
      steps++;
    }

    if (steps >= this.MAX_STEPS_PER_FRAME) {
      this.accumulator = 0;
    }
  }
};
