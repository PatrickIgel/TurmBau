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

  setTool(tool) {
    Game.State.data.tool = tool;
    Game.HUD.syncButtons();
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

  getStationAt(wx, wy, pad = 10) {
    const stations = Game.State.data.masonStations;
    for (const st of stations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getCrateAtCell(r, c) {
    return Game.State.data.crates.find(cr => cr.r === r && cr.c === c) || null;
  },

  getConveyorAtCell(r, c) {
    return Game.State.data.conveyors.find(cv => cv.r === r && cv.c === c) || null;
  },

  getMineAt(wx, wy, pad = 14) {
    for (const [key, def] of Object.entries(Game.Config.MINES)) {
      if (wx >= def.wx - pad && wx <= def.wx + 75 + pad && wy >= def.wy - pad && wy <= def.wy + 38 + pad) {
        return { key, def, state: Game.State.data.mines[key] };
      }
    }
    return null;
  },

  isAtCrusher(wx, wy, pad = 14) {
    const c = Game.Config.CRUSHER;
    return wx >= c.wx - pad && wx <= c.wx + c.w + pad && wy >= c.wy - pad && wy <= c.wy + c.h + pad;
  },

  isAtRefiner(wx, wy, pad = 14) {
    const r = Game.Config.REFINER;
    return wx >= r.wx - pad && wx <= r.wx + r.w + pad && wy >= r.wy - pad && wy <= r.wy + r.h + pad;
  },

  getSelectedInventoryKey() {
    const s = Game.State.data;
    const keys = Object.keys(s.inventory);
    const key = keys[s.selectedHotbarSlot] || null;
    if (!key || (s.inventory[key] || 0) <= 0) return null;
    return key;
  },

  isCellOccupiedByStructure(r, c) {
    if (Game.Pathfinding.isMasonCell(r, c)) return true;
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
        && !Game.Pathfinding.isUpperMachineCell(r, c)
        && Game.State.data.grid[r][c] !== Game.Config.TILES.PATH;
      return { key: 'PATH', c, r, w: 1, h: 1, valid };
    }

    if (key === 'CRATE') {
      const valid = !this.isCellOccupiedByStructure(r, c);
      return { key: 'CRATE', c, r, w: 1, h: 1, valid };
    }

    if (key === 'CONVEYOR') {
      const valid = !this.isCellOccupiedByStructure(r, c);
      return { key: 'CONVEYOR', c, r, w: 1, h: 1, dir: Game.State.data.buildDir || 'RIGHT', valid };
    }

    if (key === 'MASON') {
      const sc = Math.max(0, Math.min(COLS - 3, c - 1));
      const sr = Math.max(6, Math.min(ROWS - 3, r - 1));
      let valid = true;
      for (let rr = sr; rr < sr + 3; rr++) {
        for (let cc = sc; cc < sc + 3; cc++) {
          if (this.isCellOccupiedByStructure(rr, cc) || Game.Pathfinding.isUpperMachineCell(rr, cc)) {
            valid = false;
          }
        }
      }
      return { key: 'MASON', c: sc, r: sr, w: 3, h: 3, valid };
    }

    return null;
  },

  placeSelectedInventoryItem() {
    const s = Game.State.data;
    const preview = this.getBuildPreview(s.player.wx, s.player.wy);
    if (!preview || !preview.valid) return false;

    const key = preview.key;
    if ((s.inventory[key] || 0) <= 0) return false;

    if (key === 'PATH') {
      s.grid[preview.r][preview.c] = Game.Config.TILES.PATH;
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
        items: []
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
        progress: 0
      });
      s.inventory.CONVEYOR--;
      Game.Audio.beep(440, 0.06);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'MASON') {
      for (let rr = preview.r; rr < preview.r + 3; rr++) {
        for (let cc = preview.c; cc < preview.c + 3; cc++) {
          s.grid[rr][cc] = Game.Config.TILES.GRASS;
        }
      }
      s.masonStations.push({
        id: s.nextStationId++,
        c: preview.c,
        r: preview.r,
        rawInput: 0,
        cutStored: 0,
        max: 25,
        progress: 0
      });
      s.inventory.MASON--;
      Game.Audio.beep(420, 0.08);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    return false;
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

    for (const st of Game.State.data.masonStations) {
      const b = this.getStationBounds(st);
      if (wx > b.cx - 14 && wx < b.cx + 14 && wy > b.cy - 26 && wy < b.cy + 26) {
        return true;
      }
    }

    const cr = Game.Config.CRUSHER;
    if (wx > cr.wx + 12 && wx < cr.wx + cr.w - 12 && wy > cr.wy + 10 && wy < cr.wy + cr.h - 10) {
      return true;
    }

    const rf = Game.Config.REFINER;
    if (wx > rf.wx + 16 && wx < rf.wx + rf.w - 16 && wy > rf.wy + 10 && wy < rf.wy + rf.h - 10) {
      return true;
    }

    return false;
  },

  interactAt(wx, wy, isClick) {
    const s = Game.State.data;
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);

    // Klick auf vorhandenes Foerderband dreht dessen Laufrichtung (im MOVE-Modus)
    if (isClick && s.tool === 'MOVE' && c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      const cv = this.getConveyorAtCell(r, c);
      if (cv) {
        const idx = this.DIR_ORDER.indexOf(cv.dir);
        cv.dir = this.DIR_ORDER[(idx + 1) % this.DIR_ORDER.length];
        Game.Audio.beep(520, 0.04);
        return;
      }
    }

    if (isClick) {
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
      if (this.isAtCrusher(wx, wy, 6)) {
        Game.Entities.crushClick();
        return;
      }
      if (this.isAtRefiner(wx, wy, 6)) {
        Game.Entities.refineClick();
        return;
      }
      const st = this.getStationAt(wx, wy, 4);
      if (st) {
        Game.Entities.cutClick(st);
        return;
      }
      if (this.isInsideTowerArea(wx, wy)) {
        Game.Entities.placeClick();
        return;
      }
    }

    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;

    if (s.tool === 'ERASE') {
      // 1x1 Foerderband abreissen
      const cvIdx = s.conveyors.findIndex(cv => cv.r === r && cv.c === c);
      if (cvIdx !== -1) {
        s.conveyors.splice(cvIdx, 1);
        s.inventory.CONVEYOR = (s.inventory.CONVEYOR || 0) + 1;
        Game.Audio.beep(190, 0.05);
        Game.HUD.renderHotbar();
        return;
      }

      // 1x1 Lagerkiste abreissen
      const crIdx = s.crates.findIndex(cr => cr.r === r && cr.c === c);
      if (crIdx !== -1) {
        s.crates.splice(crIdx, 1);
        s.inventory.CRATE = (s.inventory.CRATE || 0) + 1;
        Game.Audio.beep(190, 0.05);
        Game.HUD.renderHotbar();
        return;
      }

      if (isClick && s.masonStations.length > 1) {
        for (let i = 1; i < s.masonStations.length; i++) {
          const st = s.masonStations[i];
          if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
            s.quarry.rawStored = Math.min(s.quarry.max, s.quarry.rawStored + st.rawInput);
            s.masonStations.splice(i, 1);
            s.inventory.MASON = (s.inventory.MASON || 0) + 1;
            Game.Audio.beep(180, 0.06);
            Game.HUD.renderHotbar();
            return;
          }
        }
      }
      if (!Game.Pathfinding.isMasonCell(r, c) && s.grid[r][c] === TILES.PATH) {
        s.grid[r][c] = TILES.GRASS;
        s.inventory.PATH = (s.inventory.PATH || 0) + 1;
        Game.Audio.beep(180, 0.05);
        Game.HUD.renderHotbar();
      }
    }
  }
};
