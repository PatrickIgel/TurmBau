window.Game = window.Game || {};

Game.Economy = {
  getBlockDef(blockType) {
    return Game.Config.BLOCK_TYPES[blockType] || Game.Config.BLOCK_TYPES.STONE;
  },

  placeBlockAt(idx, wx, wy, blockType = 'STONE') {
    const s = Game.State.data;
    if (idx < 0 || idx >= Game.Config.BLOCKS_PER_FLOOR || s.tower.grid[idx]) return false;

    const bDef = this.getBlockDef(blockType);
    s.tower.grid[idx] = bDef.id;
    s.placedInFloor++;
    const earned = Math.max(1, Math.round(bDef.val * (1 + s.upgrades.crane.lvl * 0.25)));

    if (s.placedInFloor >= Game.Config.BLOCKS_PER_FLOOR) {
      s.floor++;
      s.placedInFloor = 0;
      s.tower.grid.fill(null);
      Game.Audio.beep(660, 0.2, 'sine');
      Game.Storage.save();
    }

    s.money += earned;
    Game.Entities.spawnDust(wx, wy, 20, bDef.top);
    s.popups.push({ wx, wy, wz: 40, text: '+' + earned + ' EUR', life: 1.0 });
    Game.Audio.beep(520, 0.06);
    return true;
  },

  buyUpgrade(key) {
    const s = Game.State.data;
    const u = s.upgrades[key];
    if (!u || s.money < u.cost) return false;

    s.money -= u.cost;
    u.lvl++;
    u.cost = Math.round(u.cost * u.mult);

    Game.Audio.beep(600, 0.08);
    Game.HUD.renderUpgrades();
    Game.Storage.save();
    return true;
  },

  unlockMine(mineKey) {
    const s = Game.State.data;
    const def = Game.Config.MINES[mineKey];
    const mState = s.mines[mineKey];
    if (!def || !mState || mState.unlocked) return false;
    if (s.money < def.unlockCost) return false;

    s.money -= def.unlockCost;
    mState.unlocked = true;
    mState.stored = 2;

    Game.Audio.beep(700, 0.14, 'sine');
    Game.HUD.renderResourceModal();
    Game.Storage.save();
    return true;
  },

  buyBuildItem(itemKey) {
    const s = Game.State.data;
    const def = Game.Config.BUILD_ITEMS[itemKey];
    if (!def || def.comingSoon) return false;

    const cost = s.buildShopCosts[itemKey];
    if (s.money < cost) return false;

    s.money -= cost;
    s.inventory[itemKey] = (s.inventory[itemKey] || 0) + 1;
    if (def.mult > 1) {
      s.buildShopCosts[itemKey] = Math.round(cost * def.mult);
    }

    const keys = Object.keys(s.inventory);
    const slotIdx = keys.indexOf(itemKey);
    if (slotIdx !== -1) {
      s.selectedHotbarSlot = slotIdx;
    }

    Game.Audio.beep(620, 0.08);
    Game.HUD.renderHotbar();
    Game.HUD.renderBuildModal();
    Game.Storage.save();
    return true;
  },

  hireHelper() {
    const s = Game.State.data;
    if (s.money < s.helperHireCost) return false;

    s.money -= s.helperHireCost;
    s.helperHireCost = Math.round(s.helperHireCost * Game.Config.HELPER_HIRE_MULT);

    const id = s.nextHelperId++;
    const helper = {
      id,
      name: 'Helfer #' + id,
      role: 'MINER',
      wx: 76 + Math.random() * 14,
      wy: 40 + Math.random() * 470,
      dir: 1,
      prog: 0,
      carryItems: [],
      task: 'IDLE',
      targetIdx: -1,
      targetStationId: null,
      targetMineKey: null,
      rolling: false,
      stats: {
        speed:  { lvl: 1, cost: 8,  mult: 1.55 },
        carry:  { lvl: 1, cost: 12, mult: 1.75 },
        mine:   { lvl: 1, cost: 10, mult: 1.6 },
        mason:  { lvl: 1, cost: 10, mult: 1.6 },
        refine: { lvl: 1, cost: 12, mult: 1.65 },
        build:  { lvl: 1, cost: 10, mult: 1.6 }
      }
    };

    s.workers.push(helper);
    Game.Audio.beep(640, 0.09);
    Game.HUD.selectedHelperId = id;
    Game.HUD.renderHelperModal();
    Game.Storage.save();
    return true;
  },

  setHelperRole(helperId, newRole) {
    const s = Game.State.data;
    const w = s.workers.find(item => item.id === helperId);
    if (!w || w.role === newRole || !Game.Config.HELPER_ROLES[newRole]) return false;

    // Falls der Bauer noch Bausteine traegt, zurueck in die Baugruppen-Ablage legen
    if (Array.isArray(w.carryItems) && w.carryItems.length > 0) {
      for (const it of w.carryItems) {
        if (it.kind === 'PLACEABLE_BLOCK') {
          s.tower.staged.push(it.blockType || 'STONE');
        }
      }
      w.carryItems = [];
    }

    w.role = newRole;
    w.prog = 0;
    w.task = 'IDLE';
    w.targetIdx = -1;
    w.targetStationId = null;
    w.targetMineKey = null;
    w.rolling = false;
    w.dir = 1;

    if (newRole === 'MINER') {
      w.wx = 76 + Math.random() * 14;
      w.wy = 40 + Math.random() * 470;
    } else if (newRole === 'MASON') {
      const st = s.masonStations[0];
      const b = Game.World.getStationBounds(st);
      w.wx = b.cx + (Math.random() - 0.5) * 14;
      w.wy = b.cy + (Math.random() - 0.5) * 36;
    } else if (newRole === 'ORE_MINER') {
      w.wx = 240;
      w.wy = 54;
    } else if (newRole === 'CRUSHER_WORKER') {
      const st = s.crusherStations[0];
      const b = Game.World.getStationBounds(st);
      w.wx = b.cx;
      w.wy = b.cy;
    } else if (newRole === 'REFINER_WORKER') {
      const st = s.refinerStations[0];
      const b = Game.World.getStationBounds(st);
      w.wx = b.cx;
      w.wy = b.cy;
    } else if (newRole === 'BUILDER') {
      w.wx = 780;
      w.wy = 280;
    }

    Game.Audio.beep(480, 0.06);
    Game.HUD.renderHelperModal();
    Game.Storage.save();
    return true;
  },

  upgradeHelperStat(helperId, statKey) {
    const s = Game.State.data;
    const w = s.workers.find(item => item.id === helperId);
    if (!w || !w.stats[statKey]) return false;

    const st = w.stats[statKey];
    if (s.money < st.cost) return false;

    s.money -= st.cost;
    st.lvl++;
    st.cost = Math.round(st.cost * st.mult);

    Game.Audio.beep(600, 0.08);
    Game.HUD.renderHelperModal();
    Game.Storage.save();
    return true;
  }
};
