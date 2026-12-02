window.Game = window.Game || {};

Game.Storage = {
  timer: 0,

  save() {
    try {
      const s = Game.State.data;
      if (s && s.netMode === 'client') return false;
      const payload = {
        version: s.version,
        money: s.money,
        floor: s.floor,
        placedInFloor: s.placedInFloor,
        totalBlocksPlaced: s.totalBlocksPlaced || 0,
        taskIndex: s.taskIndex || 0,
        sound: s.sound,
        quarry: s.quarry,
        mines: s.mines,
        masonStations: s.masonStations,
        crusherStations: s.crusherStations,
        refinerStations: s.refinerStations,
        nextStationId: s.nextStationId,
        crates: s.crates,
        nextCrateId: s.nextCrateId,
        conveyors: s.conveyors,
        nextConveyorId: s.nextConveyorId,
        pathCosts: s.pathCosts,
        buildDir: s.buildDir,
        buildShopCosts: s.buildShopCosts,
        inventory: s.inventory,
        inventoryCosts: s.inventoryCosts,
        hotbarSlots: s.hotbarSlots,
        selectedHotbarSlot: s.selectedHotbarSlot,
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
      if (!saved || ![8, 9, 10, 11, 12, 13, 14, 15].includes(saved.version)) return false;

      const s = Game.State.createDefaultState();
      s.money = Number(saved.money) || 0;
      s.floor = Math.max(1, Number(saved.floor) || 1);
      s.placedInFloor = Math.max(0, Math.min(63, Number(saved.placedInFloor) || 0));
      const derivedBlocks = (s.floor - 1) * Game.Config.BLOCKS_PER_FLOOR + s.placedInFloor;
      s.totalBlocksPlaced = Math.max(derivedBlocks, Number(saved.totalBlocksPlaced) || 0);
      const maxTasks = Array.isArray(Game.Config.TASKS) ? Game.Config.TASKS.length : 0;
      s.taskIndex = Math.max(0, Math.min(maxTasks, Number(saved.taskIndex) || 0));
      s.sound = saved.sound !== undefined ? Boolean(saved.sound) : true;
      s.helperHireCost = Number(saved.helperHireCost) || Game.Config.HELPER_HIRE_BASE_COST;
      s.nextHelperId = Number(saved.nextHelperId) || 1;
      s.nextStationId = Number(saved.nextStationId) || 2;
      s.nextCrateId = Number(saved.nextCrateId) || 1;
      s.nextConveyorId = Number(saved.nextConveyorId) || 1;
      s.buildDir = saved.buildDir || 'RIGHT';
      s.selectedHotbarSlot = Math.max(0, Math.min(Game.Config.HOTBAR_SLOTS - 1, Number(saved.selectedHotbarSlot) || 0));

      if (saved.quarry) {
        Object.assign(s.quarry, saved.quarry);
        if (!s.quarry.upgrades) s.quarry.upgrades = { speed: 0, amount: 0 };
      }
      if (saved.mines) {
        for (const k of Object.keys(s.mines)) {
          if (saved.mines[k]) {
            Object.assign(s.mines[k], saved.mines[k]);
            if (!s.mines[k].upgrades) s.mines[k].upgrades = { speed: 0, amount: 0 };
          }
        }
      }
      if (Array.isArray(saved.masonStations)) {
        s.masonStations = saved.masonStations.map(st => ({
          ...st,
          dir: st.dir || 'RIGHT',
          upgrades: st.upgrades || { speed: 0, amount: 0 }
        }));
      }
      if (Array.isArray(saved.crusherStations)) {
        s.crusherStations = saved.crusherStations.map(st => ({
          ...st,
          dir: st.dir || 'RIGHT',
          upgrades: st.upgrades || { speed: 0, amount: 0 }
        }));
      }
      if (Array.isArray(saved.refinerStations)) {
        s.refinerStations = saved.refinerStations.map(st => ({
          ...st,
          dir: st.dir || 'RIGHT',
          upgrades: st.upgrades || { speed: 0, amount: 0 }
        }));
      }
      if (Array.isArray(saved.crates)) {
        s.crates = saved.crates.map(cr => ({
          ...cr,
          upgrades: cr.upgrades || { amount: 0 }
        }));
      }
      if (Array.isArray(saved.conveyors)) {
        s.conveyors = saved.conveyors.map(cv => {
          const kind = (cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER') ? cv.kind : 'CONVEYOR';
          const base = {
            ...cv,
            kind,
            speedLvl: Math.max(0, Math.min(3, Number(cv.speedLvl) || 0))
          };
          if (kind === 'CONVEYOR_CROSS' || kind === 'CONVEYOR_SORTER') {
            base.ports = Object.assign({ UP: 'NONE', RIGHT: 'OUT', DOWN: 'NONE', LEFT: 'IN' }, cv.ports || {});
            base.inIdx = Number(cv.inIdx) || 0;
            base.outIdx = Number(cv.outIdx) || 0;
          }
          if (kind === 'CONVEYOR_SORTER') {
            base.filters = cv.filters || {
              UP:      { mode: 'ALLOW', items: [] },
              RIGHT:   { mode: 'ALLOW', items: [] },
              DOWN:    { mode: 'ALLOW', items: [] },
              LEFT:    { mode: 'ALLOW', items: [] }
            };
          }
          return base;
        });
      }
      if (saved.pathCosts && typeof saved.pathCosts === 'object') {
        s.pathCosts = saved.pathCosts;
      }
      if (saved.buildShopCosts) Object.assign(s.buildShopCosts, saved.buildShopCosts);
      if (saved.inventory) Object.assign(s.inventory, saved.inventory);
      if (saved.inventoryCosts) Object.assign(s.inventoryCosts, saved.inventoryCosts);
      // Förderband-Preis anhand der 10er-Staffelung (8 -> 16 -> 32 ...) synchronisieren
      const convDef = Game.Config.BUILD_ITEMS && Game.Config.BUILD_ITEMS.CONVEYOR;
      if (convDef && convDef.stepSize > 1) {
        const placedConvs = Array.isArray(s.conveyors)
          ? s.conveyors.filter(cv => (cv.kind || 'CONVEYOR') === 'CONVEYOR').length
          : 0;
        const totalConvs = placedConvs + (s.inventory.CONVEYOR || 0);
        const convTier = Math.floor(totalConvs / convDef.stepSize);
        s.buildShopCosts.CONVEYOR = Math.round(convDef.baseCost * Math.pow(convDef.mult || 2, convTier));
      }
      if (Array.isArray(saved.hotbarSlots) && saved.hotbarSlots.length === 3) {
        s.hotbarSlots = saved.hotbarSlots.map(k => (k && (s.inventory[k] || 0) > 0) ? k : null);
      } else {
        const ownedKeys = Object.keys(s.inventory).filter(k => (s.inventory[k] || 0) > 0).slice(0, 3);
        s.hotbarSlots = [ownedKeys[0] || null, ownedKeys[1] || null, ownedKeys[2] || null];
        s.selectedHotbarSlot = 0;
      }

      if (saved.tower) {
        if (Array.isArray(saved.tower.grid) && saved.tower.grid.length === 64) {
          s.tower.grid = saved.tower.grid;
        }
        if (Array.isArray(saved.tower.staged)) {
          s.tower.staged = saved.tower.staged;
        }
        s.tower.maxStaged = Number(saved.tower.maxStaged) || 25;
        s.tower.scaffoldLevel = Math.max(0, Number(saved.tower.scaffoldLevel) || 0);
        s.tower.scaffoldC = typeof saved.tower.scaffoldC === 'number' ? saved.tower.scaffoldC : null;
        s.tower.scaffoldR = typeof saved.tower.scaffoldR === 'number' ? saved.tower.scaffoldR : null;
        s.tower.hoistStage = Math.max(0, Math.min(3, Number(saved.tower.hoistStage) || 0));
        s.tower.hoistSpeedLvl = Math.max(0, Math.min(3, Number(saved.tower.hoistSpeedLvl) || 0));
        s.tower.hoistAnim = 0;
      }
      if (Array.isArray(saved.grid) && saved.grid.length === Game.Config.ROWS && saved.grid[0].length === Game.Config.COLS) {
        s.grid = saved.grid;
      }
      if (saved.player) {
        if (typeof saved.player.wx === 'number') s.player.wx = saved.player.wx;
        if (typeof saved.player.wy === 'number') s.player.wy = saved.player.wy;
        if (typeof saved.player.dir === 'number') s.player.dir = saved.player.dir;
        if (typeof saved.player.color === 'string') s.player.color = saved.player.color;
        s.player.carryItems = Array.isArray(saved.player.carryItems) ? saved.player.carryItems : [];
        s.player.placeProgress = 0;
        s.player.placeTargetIdx = -1;
      }
      if (Array.isArray(saved.workers)) {
        const validRoles = Object.keys(Game.Config.HELPER_ROLES);
        s.workers = saved.workers
          .filter(w => validRoles.includes(w.role))
          .map(w => {
            delete w.rolling;
            if (!Array.isArray(w.carryItems)) w.carryItems = [];
            if (w.stats) {
              if (!w.stats.speed)  w.stats.speed  = { lvl: 1, cost: 8,  mult: 1.55 };
              if (!w.stats.carry)  w.stats.carry  = { lvl: 1, cost: 12, mult: 1.75 };
              if (!w.stats.mine)   w.stats.mine   = { lvl: 1, cost: 10, mult: 1.6 };
              if (!w.stats.mason)  w.stats.mason  = { lvl: 1, cost: 10, mult: 1.6 };
              if (!w.stats.refine) w.stats.refine = { lvl: 1, cost: 12, mult: 1.65 };
              if (!w.stats.build)  w.stats.build  = { lvl: 1, cost: 10, mult: 1.6 };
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
      if (Game.World && typeof Game.World.invalidateLookupCache === 'function') {
        Game.World.invalidateLookupCache();
      }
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
    if (Game.World && typeof Game.World.invalidateLookupCache === 'function') {
      Game.World.invalidateLookupCache();
    }
    if (Game.HUD && typeof Game.HUD.resetIncomeTracker === 'function') {
      Game.HUD.resetIncomeTracker();
    }
    Game.HUD.renderUpgrades();
    Game.HUD.renderHotbar();
    Game.HUD.syncButtons();
    Game.HUD.renderHelperModal();
    Game.HUD.renderBuildModal();
    Game.HUD.renderResourceModal();
    Game.HUD.closeAllModals();
  },

  update(dt) {
    this.timer += dt;
    if (this.timer >= Game.Config.AUTO_SAVE_INTERVAL) {
      this.timer = 0;
      this.save();
    }
  }
};
