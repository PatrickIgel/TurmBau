window.Game = window.Game || {};

Game.Economy = {
  getBlockDef(blockType) {
    return Game.Config.BLOCK_TYPES[blockType] || Game.Config.BLOCK_TYPES.STONE;
  },

  // Gibt den Zeit-Multiplikator fuer Stufe 0..3 zurueck (Stufe 0: 1.0, 1: 0.80, 2: 0.62, 3: 0.45 - Zeit entfaellt nie!)
  getTimeMultiplier(lvl) {
    const table = Game.Config.TIME_MULTIPLIERS || [1.0, 0.80, 0.62, 0.45];
    const clamped = Math.max(0, Math.min(Game.Config.UPGRADE_MAX_LVL, Number(lvl) || 0));
    return table[clamped] || 1.0;
  },

  // Geschwindigkeits-Faktor = 1 / Zeit-Multiplikator (1.0x -> 1.25x -> 1.61x -> 2.22x)
  getSpeedFactor(lvl) {
    return 1 / this.getTimeMultiplier(lvl);
  },

  getHoistStageDef(stageIdx) {
    const stages = Game.Config.HOIST_STAGES || [];
    const idx = Math.max(0, Math.min(stages.length - 1, Number(stageIdx) || 0));
    return stages[idx];
  },

  // Berechnet die reale Platzierungs-/Hubdauer in Sekunden aus:
  // 1) Hoehen-Wegzeit (+0.25s pro Etage ueber 1, reduziert je nach Hebewerk-Stufe)
  // 2) Block-Gewicht (1.0x bis 4.0x, Gewichtsmalus reduziert je nach Hebewerk-Stufe)
  // 3) 3-Stufen-Upgrade fuer Seil-/Motorgeschwindigkeit (min. 45% Dauer, nie Null-Zeit)
  getVerticalPlacementDuration(blockType = 'STONE', actorSpeedBonus = 1.0) {
    const s = Game.State.data;
    const floor = Math.max(1, Number(s.floor) || 1);
    const t = s.tower || {};
    const stageDef = this.getHoistStageDef(t.hoistStage || 0);
    const bDef = this.getBlockDef(blockType);

    const baseTime = Game.Config.HOIST_BASE_TIME || 0.75;
    const floorStep = Game.Config.HOIST_FLOOR_STEP_TIME || 0.25;
    // Etage 1 = 0 Zusatzsekunden; jede weitere Etage +0.25s (ab Etage 10 -> +2.25s -> >3.0s gesamt)
    const rawHeightTime = Math.max(0, floor - 1) * floorStep;
    const effectiveHeightTime = rawHeightTime * (1 - (stageDef.heightReduction || 0));

    // Gewichtsmalus: z.B. Gold 3.0 -> +2.0 Malus; Flaschenzug halbiert den Malus auf +1.0 -> Faktor 2.0
    const rawWeight = Math.max(1.0, Number(bDef.weight) || 1.0);
    const weightPenalty = (rawWeight - 1.0) * (stageDef.weightPenaltyMult !== undefined ? stageDef.weightPenaltyMult : 1.0);
    const effectiveWeightMult = 1.0 + weightPenalty;

    // 3-Stufen-Motor-/Seil-Upgrade innerhalb der aktuellen Technik-Stufe (1.0 -> 0.80 -> 0.62 -> 0.45)
    const motorTimeMult = this.getTimeMultiplier(t.hoistSpeedLvl || 0);

    const rawDuration = (baseTime + effectiveHeightTime) * effectiveWeightMult * motorTimeMult;
    const safeActorBonus = Math.max(0.5, Number(actorSpeedBonus) || 1.0);
    // Mindestens 0.12s (keine Null-Zeiten)
    return Math.max(0.12, rawDuration / safeActorBonus);
  },

  upgradeHoistStage() {
    const s = Game.State.data;
    const curStage = (s.tower && s.tower.hoistStage) || 0;
    const stageKeys = [null, 'PULLEY', 'JIB_CRANE', 'FREIGHT_LIFT'];
    const nextStage = curStage + 1;
    const itemKey = stageKeys[nextStage];
    if (!itemKey) return false;

    const itemDef = Game.Config.BUILD_ITEMS[itemKey];
    const cost = s.buildShopCosts[itemKey] || itemDef.baseCost;
    if (s.money < cost) return false;

    s.money -= cost;
    s.tower.hoistStage = nextStage;
    // Motor-Upgrade beginnt auf der neuen Technik-Stufe frisch (oder behaelt Basis-Stufe)
    s.tower.hoistSpeedLvl = 0;

    const stageDef = this.getHoistStageDef(nextStage);
    Game.Entities.spawnDust(774, 275, 28, '#ffd54f');
    s.popups.push({ wx: 774, wy: 275, wz: 42, text: `${stageDef.shortName} AKTIV!`, life: 1.2 });
    Game.Audio.beep(680, 0.14, 'sine');
    Game.HUD.renderUpgradeModal();
    Game.HUD.renderBuildModal();
    Game.Storage.save();
    return true;
  },

  rotateStation(st) {
    if (!st) return false;
    const order = ['RIGHT', 'DOWN', 'LEFT', 'UP'];
    const cur = st.dir || 'RIGHT';
    st.dir = order[(order.indexOf(cur) + 1) % order.length];
    Game.Audio.beep(520, 0.05);
    Game.HUD.renderUpgradeModal();
    Game.Storage.save();
    return true;
  },

  cycleJunctionPort(cv, dir) {
    if (!cv || (cv.kind !== 'CONVEYOR_CROSS' && cv.kind !== 'CONVEYOR_SORTER')) return false;
    if (!cv.ports) cv.ports = { UP: 'NONE', RIGHT: 'OUT', DOWN: 'NONE', LEFT: 'IN' };
    const order = ['NONE', 'IN', 'OUT'];
    const cur = cv.ports[dir] || 'NONE';
    cv.ports[dir] = order[(order.indexOf(cur) + 1) % order.length];
    Game.Audio.beep(520, 0.05);
    Game.HUD.renderUpgradeModal();
    Game.Storage.save();
    return true;
  },

  toggleSorterFilterMode(cv, dir) {
    if (!cv || cv.kind !== 'CONVEYOR_SORTER') return false;
    if (!cv.filters) cv.filters = {};
    if (!cv.filters[dir]) cv.filters[dir] = { mode: 'ALLOW', items: [] };
    cv.filters[dir].mode = cv.filters[dir].mode === 'BLOCK' ? 'ALLOW' : 'BLOCK';
    Game.Audio.beep(560, 0.05);
    Game.HUD.renderUpgradeModal();
    Game.Storage.save();
    return true;
  },

  toggleSorterFilterMaterial(cv, dir, matKey) {
    if (!cv || cv.kind !== 'CONVEYOR_SORTER') return false;
    if (!cv.filters) cv.filters = {};
    if (!cv.filters[dir]) cv.filters[dir] = { mode: 'ALLOW', items: [] };
    const list = cv.filters[dir].items;
    const idx = list.indexOf(matKey);
    if (idx === -1) {
      list.push(matKey);
    } else {
      list.splice(idx, 1);
    }
    Game.Audio.beep(600, 0.04);
    Game.HUD.renderUpgradeModal();
    Game.Storage.save();
    return true;
  },

  upgradeBuildingTarget(target, statKey) {
    const s = Game.State.data;
    if (!target) return false;

    const def = Game.Config.BUILDING_UPGRADES[target.kind];
    if (!def || !def.stats[statKey]) return false;

    const maxLvl = Game.Config.UPGRADE_MAX_LVL;
    const currentLvl = Game.World.getUpgradeTargetStatLevel(target, statKey);
    if (currentLvl >= maxLvl) return false;

    const cost = def.stats[statKey].costs[currentLvl];
    if (cost === undefined || s.money < cost) return false;

    s.money -= cost;
    const nextLvl = currentLvl + 1;

    if (target.kind === 'HOIST') {
      s.tower.hoistSpeedLvl = nextLvl;
      Game.Entities.spawnDust(774, 275, 22, '#00e5ff');
      s.popups.push({ wx: 774, wy: 275, wz: 38, text: `HEBEWERK-MOTOR ST. ${nextLvl}`, life: 1.0 });
    } else if (target.kind === 'CONVEYOR') {
      // Alle zusammenhaengenden Foerderbaender in dieser Kette gemeinsam verbessern!
      const chain = Game.World.getConnectedConveyorChain(target.ref);
      for (const cv of chain) {
        cv.speedLvl = nextLvl;
      }
      const { GX, GY, TILE } = Game.Config;
      const wx = GX + target.ref.c * TILE + TILE / 2;
      const wy = GY + target.ref.r * TILE + TILE / 2;
      Game.Entities.spawnDust(wx, wy, 18, '#00e5ff');
      s.popups.push({ wx, wy, wz: 34, text: `KETTE ST. ${nextLvl}`, life: 1.0 });
    } else {
      // Nur das einzelne Gebaeude / die einzelne Kiste / Mine verbessern
      if (!target.ref.upgrades) target.ref.upgrades = {};
      target.ref.upgrades[statKey] = nextLvl;

      if (target.kind === 'CRATE' && statKey === 'amount') {
        target.ref.capacity = Game.Config.CRATE_DEFAULT_CAPACITY + nextLvl * 2;
      } else if (target.kind === 'MASON' && statKey === 'amount') {
        target.ref.max = 25 + nextLvl * 8;
      } else if (target.kind === 'CRUSHER' && statKey === 'amount') {
        target.ref.max = 20 + nextLvl * 6;
      } else if (target.kind === 'REFINER' && statKey === 'amount') {
        target.ref.max = 25 + nextLvl * 8;
      } else if ((target.kind === 'QUARRY' || target.kind === 'MINE') && statKey === 'amount') {
        target.ref.max = 25 + nextLvl * 5;
      }

      const pos = Game.World.getUpgradeTargetWorldCenter(target);
      if (pos) {
        Game.Entities.spawnDust(pos.wx, pos.wy, 22, '#ea80fc');
        s.popups.push({ wx: pos.wx, wy: pos.wy, wz: 36, text: `UPGRADE ST. ${nextLvl}`, life: 1.0 });
      }
    }

    Game.Audio.beep(660, 0.09, 'sine');
    Game.HUD.renderUpgradeModal();
    Game.Storage.save();
    return true;
  },

  getActiveTaskStatus() {
    const s = Game.State.data;
    const tasks = Game.Config.TASKS || [];
    const idx = Math.max(0, Number(s.taskIndex) || 0);
    if (idx >= tasks.length) {
      return {
        done: true,
        index: idx,
        totalTasks: tasks.length,
        title: 'Alle Aufgaben erledigt!',
        reward: 0,
        current: 1,
        target: 1,
        pct: 100
      };
    }

    const task = tasks[idx];
    const completedFloors = Math.max(0, (s.floor || 1) - 1);
    const totalBlocks = Math.max(
      Number(s.totalBlocksPlaced) || 0,
      completedFloors * Game.Config.BLOCKS_PER_FLOOR + (Number(s.placedInFloor) || 0)
    );
    const current = task.type === 'BLOCKS' ? totalBlocks : completedFloors;
    const pct = Math.max(0, Math.min(100, Math.floor((current / task.target) * 100)));

    return {
      done: false,
      index: idx,
      totalTasks: tasks.length,
      task,
      title: task.title,
      reward: task.reward,
      current,
      target: task.target,
      pct
    };
  },

  checkTasks(popupWx, popupWy) {
    const s = Game.State.data;
    const tasks = Game.Config.TASKS || [];
    let completedAny = false;

    while ((Number(s.taskIndex) || 0) < tasks.length) {
      const status = this.getActiveTaskStatus();
      if (status.done || status.current < status.target) break;

      const reward = status.reward;
      s.money += reward;
      s.taskIndex = (Number(s.taskIndex) || 0) + 1;
      completedAny = true;

      if (Game.HUD && typeof Game.HUD.recordIncome === 'function') {
        Game.HUD.recordIncome(reward);
      }

      const px = typeof popupWx === 'number' ? popupWx : (s.player ? s.player.wx : 500);
      const py = typeof popupWy === 'number' ? popupWy : (s.player ? s.player.wy : 260);
      if (Game.Entities && typeof Game.Entities.spawnDust === 'function') {
        Game.Entities.spawnDust(px, py, 34, '#ffd54f');
      }
      s.popups.push({
        wx: px,
        wy: py - 14,
        wz: 56,
        text: `AUFGABE! +${reward} EUR`,
        life: 1.5
      });
      if (Game.Audio && typeof Game.Audio.beep === 'function') {
        Game.Audio.beep(780, 0.16, 'sine');
      }
    }

    if (completedAny && Game.Storage && typeof Game.Storage.save === 'function') {
      Game.Storage.save();
    }
    return completedAny;
  },

  placeBlockAt(idx, wx, wy, blockType = 'STONE') {
    const s = Game.State.data;
    if (idx < 0 || idx >= Game.Config.BLOCKS_PER_FLOOR || s.tower.grid[idx]) return false;

    const bDef = this.getBlockDef(blockType);
    s.tower.grid[idx] = bDef.id;
    s.placedInFloor++;
    s.totalBlocksPlaced = (Number(s.totalBlocksPlaced) || 0) + 1;
    const earned = Math.max(1, Math.round(bDef.val));

    if (s.placedInFloor >= Game.Config.BLOCKS_PER_FLOOR) {
      s.floor++;
      s.placedInFloor = 0;
      s.tower.grid.fill(null);
      Game.Audio.beep(660, 0.2, 'sine');
      Game.Storage.save();
    }

    s.money += earned;
    if (Game.HUD && typeof Game.HUD.recordIncome === 'function') {
      Game.HUD.recordIncome(earned);
    }
    Game.Entities.spawnDust(wx, wy, 20, bDef.top);
    s.popups.push({ wx, wy, wz: 40, text: '+' + earned + ' EUR', life: 1.0 });
    Game.Audio.beep(520, 0.06);

    this.checkTasks(wx, wy);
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

    // Hebewerk-Stufen (Flaschenzug, Schwenkkran, Lastenaufzug) koennen jeweils einmalig erworben werden
    if (typeof def.hoistStage === 'number') {
      const curStage = (s.tower && s.tower.hoistStage) || 0;
      const ownedInInv = s.inventory[itemKey] || 0;
      if (curStage >= def.hoistStage || ownedInInv > 0 || curStage !== def.hoistStage - 1) {
        return false;
      }
    }

    if (!Array.isArray(s.hotbarSlots)) s.hotbarSlots = [null, null, null];
    let extraSlotIdx = s.hotbarSlots.indexOf(itemKey);
    if (extraSlotIdx === -1) {
      extraSlotIdx = s.hotbarSlots.findIndex(k => !k || (s.inventory[k] || 0) <= 0);
      if (extraSlotIdx === -1) return false; // Alle 3 Inventarplaetze belegt
    }

    const cost = s.buildShopCosts[itemKey];
    if (s.money < cost) return false;

    s.money -= cost;
    s.inventory[itemKey] = (s.inventory[itemKey] || 0) + 1;
    if (!Array.isArray(s.inventoryCosts[itemKey])) s.inventoryCosts[itemKey] = [];
    s.inventoryCosts[itemKey].push(cost);

    if (def.stepSize && def.stepSize > 1) {
      const placedCount = Array.isArray(s.conveyors)
        ? s.conveyors.filter(cv => (cv.kind || 'CONVEYOR') === itemKey).length
        : 0;
      const invCount = s.inventory[itemKey] || 0;
      const totalOwned = placedCount + invCount;
      const tier = Math.floor(totalOwned / def.stepSize);
      s.buildShopCosts[itemKey] = Math.round(def.baseCost * Math.pow(def.mult || 2, tier));
    } else if (def.mult > 1) {
      s.buildShopCosts[itemKey] = Math.round(cost * def.mult);
    }

    s.hotbarSlots[extraSlotIdx] = itemKey;
    s.selectedHotbarSlot = extraSlotIdx + 1;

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

    if (Array.isArray(w.carryItems) && w.carryItems.length > 0) {
      for (const it of w.carryItems) {
        if (it.kind === 'PLACEABLE_BLOCK' || it.kind === 'RAW') {
          s.tower.staged.push(it.kind === 'RAW' ? 'RAW' : (it.blockType || 'STONE'));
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
    w.dir = 1;

    if (newRole === 'MINER') {
      w.wx = 76 + Math.random() * 14;
      w.wy = 40 + Math.random() * 470;
    } else if (newRole === 'MASON') {
      const st = s.masonStations[0];
      if (st) {
        const b = Game.World.getStationBounds(st);
        w.wx = b.cx + (Math.random() - 0.5) * 14;
        w.wy = b.cy + (Math.random() - 0.5) * 36;
      }
    } else if (newRole === 'ORE_MINER') {
      w.wx = 240;
      w.wy = 54;
    } else if (newRole === 'CRUSHER_WORKER') {
      const st = s.crusherStations[0];
      if (st) {
        const b = Game.World.getStationBounds(st);
        w.wx = b.cx;
        w.wy = b.cy;
      }
    } else if (newRole === 'REFINER_WORKER') {
      const st = s.refinerStations[0];
      if (st) {
        const b = Game.World.getStationBounds(st);
        w.wx = b.cx;
        w.wy = b.cy;
      }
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
