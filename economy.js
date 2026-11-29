window.Game = window.Game || {};

Game.Economy = {
  getTier() {
    const { TIERS, FLOORS_PER_TIER } = Game.Config;
    const idx = Math.min(TIERS.length - 1, Math.floor((Game.State.data.floor - 1) / FLOORS_PER_TIER));
    return TIERS[idx];
  },

  placeBlocks(count, wx, wy) {
    if (count <= 0) return;
    const s = Game.State.data;
    const tier = this.getTier();
    let earned = 0;

    for (let i = 0; i < count; i++) {
      const idx = s.tower.grid.findIndex(v => !v);
      if (idx !== -1) {
        s.tower.grid[idx] = true;
        s.placedInFloor++;
        earned += Math.max(1, Math.round(tier.val * (1 + s.upgrades.crane.lvl * 0.25)));
        if (s.placedInFloor >= Game.Config.BLOCKS_PER_FLOOR) {
          s.floor++;
          s.placedInFloor = 0;
          s.tower.grid.fill(false);
          Game.Audio.beep(660, 0.2, 'sine');
          Game.Storage.save();
        }
      }
    }

    s.money += earned;
    Game.Entities.spawnDust(wx + 30, wy, 20, tier.top);
    s.popups.push({ wx: wx + 30, wy, wz: 40, text: '+' + earned + ' EUR', life: 1.0 });
    Game.Audio.beep(520, 0.06);
  },

  buyUpgrade(key) {
    const s = Game.State.data;
    const u = s.upgrades[key];
    if (!u || s.money < u.cost) return false;

    s.money -= u.cost;
    u.lvl++;
    u.cost = Math.round(u.cost * u.mult);

    if (key === 'miners') {
      s.workers.push({ role: 'MINER', wx: 76 + Math.random() * 14, wy: -120 + Math.random() * 680, prog: 0 });
    }
    if (key === 'masons') {
      s.workers.push({ role: 'MASON', wx: 515 + Math.random() * 14, wy: 175 + Math.random() * 110, prog: 0 });
    }
    if (key === 'carriers') {
      s.workers.push({
        role: 'CARRIER',
        wx: 155,
        wy: 245,
        carry: 0,
        carryType: null,
        task: 'IDLE',
        route: [],
        step: 0,
        rolling: false
      });
    }

    Game.Audio.beep(600, 0.08);
    Game.HUD.renderUpgrades();
    Game.Storage.save();
    return true;
  }
};
