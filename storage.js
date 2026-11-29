window.Game = window.Game || {};

Game.Storage = {
  timer: 0,

  save() {
    try {
      const s = Game.State.data;
      const payload = {
        version: s.version,
        money: s.money,
        floor: s.floor,
        placedInFloor: s.placedInFloor,
        sound: s.sound,
        quarry: s.quarry,
        mason: s.mason,
        tower: s.tower,
        grid: s.grid,
        player: s.player,
        helperHireCost: s.helperHireCost,
        nextHelperId: s.nextHelperId,
        workers: s.workers,
        upgrades: s.upgrades,
        savedAt: Date.now()
      };
      localStorage.setItem(Game.Config.SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      return false;
    }
  },

  load() {
    try {
      const raw = localStorage.getItem(Game.Config.SAVE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== 4) return false;

      const s = Game.State.createDefaultState();
      s.money = Number(saved.money) || 0;
      s.floor = Math.max(1, Number(saved.floor) || 1);
      s.placedInFloor = Math.max(0, Math.min(63, Number(saved.placedInFloor) || 0));
      s.sound = saved.sound !== undefined ? Boolean(saved.sound) : true;
      s.helperHireCost = Number(saved.helperHireCost) || Game.Config.HELPER_HIRE_BASE_COST;
      s.nextHelperId = Number(saved.nextHelperId) || 1;
      if (saved.quarry) Object.assign(s.quarry, saved.quarry);
      if (saved.mason) Object.assign(s.mason, saved.mason);
      if (saved.tower) {
        if (Array.isArray(saved.tower.grid) && saved.tower.grid.length === 64) {
          s.tower.grid = saved.tower.grid;
        }
        s.tower.staged = Number(saved.tower.staged) || 0;
        s.tower.maxStaged = Number(saved.tower.maxStaged) || 25;
      }
      if (Array.isArray(saved.grid) && saved.grid.length === Game.Config.ROWS && saved.grid[0].length === Game.Config.COLS) {
        s.grid = saved.grid;
      }
      if (saved.player) Object.assign(s.player, saved.player);
      if (Array.isArray(saved.workers)) {
        s.workers = saved.workers.map(w => {
          if (w.stats && !w.stats.build) {
            w.stats.build = { lvl: 1, cost: 10, mult: 1.6 };
          }
          return w;
        });
      }
      if (saved.upgrades) {
        for (const k of Object.keys(s.upgrades)) {
          if (saved.upgrades[k]) {
            const keepName = s.upgrades[k].name;
            Object.assign(s.upgrades[k], saved.upgrades[k]);
            s.upgrades[k].name = keepName;
          }
        }
      }
      Game.State.data = s;
      return true;
    } catch (err) {
      return false;
    }
  },

  clear() {
    try {
      localStorage.removeItem(Game.Config.SAVE_KEY);
    } catch (err) {}
    Game.State.reset();
    Game.HUD.renderUpgrades();
    Game.HUD.syncButtons();
    Game.HUD.renderHelperModal();
  },

  update(dt) {
    this.timer += dt;
    if (this.timer >= Game.Config.AUTO_SAVE_INTERVAL) {
      this.timer = 0;
      this.save();
    }
  }
};
