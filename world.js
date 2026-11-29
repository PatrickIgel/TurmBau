window.Game = window.Game || {};

Game.World = {
  DIR_ORDER: ['RIGHT', 'DOWN', 'LEFT', 'UP'],

  rotateBuildDir() {
    const s = Game.State.data;
    const idx = this.DIR_ORDER.indexOf(s.buildDir || 'RIGHT');
    s.buildDir = this.DIR_ORDER[(idx + 1) % this.DIR_ORDER.length];
    Game.Audio.beep(520, 0.04);
    Game.HUD.renderHotbar();
  },

  getStationBounds(st) {
    const { GX, GY, TILE } = Game.Config;
    const x1 = GX + st.c * TILE;
    const y1 = GY + st.r * TILE;
    const size = 3 * TILE;
    return {
      x1,
      y1,
      x2: x1 + size,
      y2: y1 + size,
      cx: x1 + size / 2,
      cy: y1 + size / 2,
      size
    };
  },

  getMasonAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.masonStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getCrusherAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.crusherStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getRefinerAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.refinerStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getStationAt(wx, wy, pad = 10) {
    return this.getMasonAt(wx, wy, pad);
  },

  getCrateAtCell(r, c) {
    return Game.State.data.crates.find(cr => cr.r === r && cr.c === c) || null;
  },

  getConveyorAtCell(r, c) {
    return Game.State.data.conveyors.find(cv => cv.r === r && cv.c === c) || null;
  },

  getMineAt(wx, wy, pad = 14) {
    for (const [key, def] of Object.entries(Game.Config.MINES)) {
      if (wx >= def.wx - pad && wx <= def.wx + 75 + pad && wy >= def.wy - pad && wy <= def.wy + 34 + pad) {
        return { key, def, state: Game.State.data.mines[key] };
      }
    }
    return null;
  },

  getSelectedInventoryKey() {
    const s = Game.State.data;
    const keys = Object.keys(s.inventory);
    const key = keys[s.selectedHotbarSlot] || null;
    if (!key || (s.inventory[key] || 0) <= 0) return null;
    return key;
  },

  isCellOccupiedByStructure(r, c) {
    if (Game.Pathfinding.isStationCell(r, c)) return true;
    if (this.getCrateAtCell(r, c)) return true;
    if (this.getConveyorAtCell(r, c)) return true;
    return false;
  },

  getBuildPreview(wx, wy) {
    const key = this.getSelectedInventoryKey();
    if (!key) return null;

    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;

    if (key === 'PATH') {
      const valid = !this.isCellOccupiedByStructure(r, c)
        && !Game.Pathfinding.isMineZoneCell(r, c)
        && Game.State.data.grid[r][c] !== Game.Config.TILES.PATH;
      return { key: 'PATH', c, r, w: 1, h: 1, valid };
    }

    if (key === 'CRATE') {
      const valid = !this.isCellOccupiedByStructure(r, c) && !Game.Pathfinding.isMineZoneCell(r, c);
      return { key: 'CRATE', c, r, w: 1, h: 1, valid };
    }

    if (key === 'CONVEYOR') {
      const valid = !this.isCellOccupiedByStructure(r, c) && !Game.Pathfinding.isMineZoneCell(r, c);
      return { key: 'CONVEYOR', c, r, w: 1, h: 1, dir: Game.State.data.buildDir || 'RIGHT', valid };
    }

    if (key === 'MASON' || key === 'CRUSHER' || key === 'REFINER') {
      const sc = Math.max(0, Math.min(COLS - 3, c - 1));
      const sr = Math.max(2, Math.min(ROWS - 3, r - 1));
      let valid = true;
      for (let rr = sr; rr < sr + 3; rr++) {
        for (let cc = sc; cc < sc + 3; cc++) {
          if (this.isCellOccupiedByStructure(rr, cc) || Game.Pathfinding.isMineZoneCell(rr, cc)) {
            valid = false;
          }
        }
      }
      return { key, c: sc, r: sr, w: 3, h: 3, valid };
    }

    return null;
  },

  popPaidCost(itemKey) {
    const s = Game.State.data;
    const list = s.inventoryCosts && s.inventoryCosts[itemKey];
    if (Array.isArray(list) && list.length > 0) {
      return Number(list.shift()) || Game.Config.BUILD_ITEMS[itemKey].baseCost;
    }
    return Game.Config.BUILD_ITEMS[itemKey].baseCost;
  },

  placeSelectedInventoryItem() {
    const s = Game.State.data;
    const preview = this.getBuildPreview(s.player.wx, s.player.wy);
    if (!preview || !preview.valid) return false;

    const key = preview.key;
    if ((s.inventory[key] || 0) <= 0) return false;
    const paidCost = this.popPaidCost(key);

    if (key === 'PATH') {
      s.grid[preview.r][preview.c] = Game.Config.TILES.PATH;
      if (!s.pathCosts) s.pathCosts = {};
      s.pathCosts[`${preview.r},${preview.c}`] = paidCost;
      s.inventory.PATH--;
      Game.Audio.beep(320, 0.05);
      Game.HUD.renderHotbar();
      return true;
    }

    if (key === 'CRATE') {
      s.crates.push({
        id: s.nextCrateId++,
        c: preview.c,
        r: preview.r,
        capacity: Game.Config.CRATE_DEFAULT_CAPACITY,
        items: [],
        paidCost
      });
      s.inventory.CRATE--;
      Game.Audio.beep(380, 0.06);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'CONVEYOR') {
      s.conveyors.push({
        id: s.nextConveyorId++,
        c: preview.c,
        r: preview.r,
        dir: preview.dir || 'RIGHT',
        item: null,
        progress: 0,
        paidCost
      });
      s.inventory.CONVEYOR--;
      Game.Audio.beep(440, 0.06);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'MASON' || key === 'CRUSHER' || key === 'REFINER') {
      for (let rr = preview.r; rr < preview.r + 3; rr++) {
        for (let cc = preview.c; cc < preview.c + 3; cc++) {
          s.grid[rr][cc] = Game.Config.TILES.GRASS;
          if (s.pathCosts) delete s.pathCosts[`${rr},${cc}`];
        }
      }
      if (key === 'MASON') {
        s.masonStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          rawInput: 0,
          cutStored: 0,
          max: 25,
          progress: 0,
          paidCost
        });
      } else if (key === 'CRUSHER') {
        s.crusherStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          oreQueue: [],
          dustStored: [],
          max: 20,
          progress: 0,
          paidCost
        });
      } else if (key === 'REFINER') {
        s.refinerStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          stoneInput: 0,
          dustQueue: [],
          refinedStored: [],
          max: 25,
          progress: 0,
          paidCost
        });
      }
      s.inventory[key]--;
      Game.Audio.beep(420, 0.08);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    return false;
  },

  // Ermittelt ein verkaufbares Gebaeude / Element an einer bestimmten Rasterzelle (r, c)
  getSellableAtCell(r, c) {
    const s = Game.State.data;
    const { COLS, ROWS, TILES, BUILD_ITEMS } = Game.Config;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;

    // 1. Zusaetzliche 3x3 Steinmetz-Station (Index > 0)
    for (let i = 1; i < s.masonStations.length; i++) {
      const st = s.masonStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.MASON.baseCost;
        return {
          type: 'MASON',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 2. Zusaetzliche 3x3 Zerkleinerungsstation (Index > 0)
    for (let i = 1; i < s.crusherStations.length; i++) {
      const st = s.crusherStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.CRUSHER.baseCost;
        return {
          type: 'CRUSHER',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 3. Zusaetzliche 3x3 Veredlungsstation (Index > 0)
    for (let i = 1; i < s.refinerStations.length; i++) {
      const st = s.refinerStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.REFINER.baseCost;
        return {
          type: 'REFINER',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 4. 1x1 Foerderband
    const cvIdx = s.conveyors.findIndex(cv => cv.r === r && cv.c === c);
    if (cvIdx !== -1) {
      const cv = s.conveyors[cvIdx];
      const paid = cv.paidCost || BUILD_ITEMS.CONVEYOR.baseCost;
      return {
        type: 'CONVEYOR',
        index: cvIdx,
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    // 5. 1x1 Lagerkiste
    const crIdx = s.crates.findIndex(cr => cr.r === r && cr.c === c);
    if (crIdx !== -1) {
      const cr = s.crates[crIdx];
      const paid = cr.paidCost || BUILD_ITEMS.CRATE.baseCost;
      return {
        type: 'CRATE',
        index: crIdx,
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    // 6. 1x1 Weg-Platte
    if (!Game.Pathfinding.isStationCell(r, c) && s.grid[r][c] === TILES.PATH) {
      const paid = (s.pathCosts && s.pathCosts[`${r},${c}`]) || BUILD_ITEMS.PATH.baseCost;
      return {
        type: 'PATH',
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    return null;
  },

  // Prueft, auf welches Gebaeude / Element der Igel gerade guckt (oder per Klick anvisiert)
  getLookedAtSellable() {
    const s = Game.State.data;
    const { GX, GY, TILE } = Game.Config;

    // 1. Falls ein Gebaeude per Klick anvisiert wurde
    if (s.inspectedTarget) {
      const hit = this.getSellableAtCell(s.inspectedTarget.r, s.inspectedTarget.c);
      if (hit) return hit;
      s.inspectedTarget = null;
    }

    // 2. Blickrichtung des Igels (Zelle direkt vor dem Igel + Zelle unter dem Igel)
    const p = s.player;
    const dir = p.dir || 1;
    const lookC = Math.floor((p.wx + dir * 20 - GX) / TILE);
    const lookR = Math.floor((p.wy - GY) / TILE);
    const frontHit = this.getSellableAtCell(lookR, lookC);
    if (frontHit) return frontHit;

    const curC = Math.floor((p.wx - GX) / TILE);
    const curR = Math.floor((p.wy - GY) / TILE);
    return this.getSellableAtCell(curR, curC);
  },

  sellLookedAtStructure() {
    const s = Game.State.data;
    const target = this.getLookedAtSellable();
    if (!target) return false;

    const { GX, GY, TILE, TILES } = Game.Config;
    const wx = GX + (target.c + target.w / 2) * TILE;
    const wy = GY + (target.r + target.h / 2) * TILE;

    if (target.type === 'MASON') {
      const st = s.masonStations[target.index];
      if (!st) return false;
      s.quarry.rawStored = Math.min(s.quarry.max, s.quarry.rawStored + st.rawInput);
      s.masonStations.splice(target.index, 1);
    } else if (target.type === 'CRUSHER') {
      s.crusherStations.splice(target.index, 1);
    } else if (target.type === 'REFINER') {
      s.refinerStations.splice(target.index, 1);
    } else if (target.type === 'CONVEYOR') {
      s.conveyors.splice(target.index, 1);
    } else if (target.type === 'CRATE') {
      s.crates.splice(target.index, 1);
    } else if (target.type === 'PATH') {
      s.grid[target.r][target.c] = TILES.GRASS;
      if (s.pathCosts) delete s.pathCosts[`${target.r},${target.c}`];
    } else {
      return false;
    }

    s.inspectedTarget = null;
    s.money += target.refund;
    Game.Entities.spawnDust(wx, wy, 18, '#ffd54f');
    s.popups.push({ wx, wy, wz: 34, text: `+${target.refund} EUR`, life: 1.0 });
    Game.Audio.beep(480, 0.08, 'triangle');
    Game.HUD.renderBuildModal();
    Game.Storage.save();
    return true;
  },

  isInsideTowerArea(wx, wy) {
    const { TX, TY, BS } = Game.Config.TOWER;
    const size = 8 * BS;
    return wx >= TX - 22 && wx <= TX + size - 4 && wy >= TY - 4 && wy <= TY + size - 4;
  },

  getTargetTowerSlot(wx, wy) {
    const { TX, TY, BS } = Game.Config.TOWER;
    const grid = Game.State.data.tower.grid;
    const gx = Math.floor((wx - TX) / BS);
    const gz = Math.floor((wy - TY) / BS);

    if (gx >= 0 && gx < 8 && gz >= 0 && gz < 8) {
      const idx = gz * 8 + gx;
      if (!grid[idx]) return { idx, gx, gz };
    }

    let best = null;
    let bestDist = 18;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const idx = r * 8 + c;
        if (grid[idx]) continue;
        const cx = TX + c * BS + BS / 2;
        const cy = TY + r * BS + BS / 2;
        const d = Math.hypot(wx - cx, wy - cy);
        if (d < bestDist) {
          bestDist = d;
          best = { idx, gx: c, gz: r };
        }
      }
    }
    return best;
  },

  isBlocked(wx, wy) {
    const inMain = wx >= 85 && wx <= 805 && wy >= 38 && wy <= 545;
    const inTower = this.isInsideTowerArea(wx, wy);
    if (!inMain && !inTower) return true;

    const s = Game.State.data;
    const allStations = [
      ...s.masonStations,
      ...s.crusherStations,
      ...s.refinerStations
    ];
    for (const st of allStations) {
      const b = this.getStationBounds(st);
      if (wx > b.cx - 14 && wx < b.cx + 14 && wy > b.cy - 26 && wy < b.cy + 26) {
        return true;
      }
    }

    return false;
  },

  interactAt(wx, wy, isClick) {
    if (!isClick) return;
    const s = Game.State.data;
    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);

    // Blickrichtung des Igels zum angeklickten Punkt ausrichten
    if (Math.abs(wx - s.player.wx) > 4) {
      s.player.dir = wx >= s.player.wx ? 1 : -1;
    }

    // Pruefen, ob ein verkaufbares Gebaeude/Element auf dem Raster angeklickt wurde
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      const sellable = this.getSellableAtCell(r, c);
      if (sellable) {
        s.inspectedTarget = { r, c };
      } else {
        s.inspectedTarget = null;
      }

      // Klick auf vorhandenes Foerderband dreht zusaetzlich dessen Laufrichtung
      const cv = this.getConveyorAtCell(r, c);
      if (cv) {
        const idx = this.DIR_ORDER.indexOf(cv.dir);
        cv.dir = this.DIR_ORDER[(idx + 1) % this.DIR_ORDER.length];
        Game.Audio.beep(520, 0.04);
        return;
      }
    } else {
      s.inspectedTarget = null;
    }

    if (wx < 145 && wy > 35 && wy < 550) {
      Game.Entities.mineClick();
      return;
    }
    const mine = this.getMineAt(wx, wy, 6);
    if (mine) {
      if (mine.state.unlocked) {
        Game.Entities.oreMineClick(mine.key);
      } else {
        Game.HUD.openResourceModal();
      }
      return;
    }
    const crSt = this.getCrusherAt(wx, wy, 4);
    if (crSt) {
      Game.Entities.crushClick(crSt);
      return;
    }
    const rfSt = this.getRefinerAt(wx, wy, 4);
    if (rfSt) {
      Game.Entities.refineClick(rfSt);
      return;
    }
    const st = this.getMasonAt(wx, wy, 4);
    if (st) {
      Game.Entities.cutClick(st);
      return;
    }
    if (this.isInsideTowerArea(wx, wy)) {
      Game.Entities.placeClick();
      return;
    }
  }
};
