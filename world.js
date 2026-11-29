window.Game = window.Game || {};

Game.World = {
  setTool(tool) {
    Game.State.data.tool = tool;
    Game.HUD.syncButtons();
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

    // Naechstes fehlendes Feld in direkter Reichweite (18px) um den Igel finden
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
    const inMain = wx >= 85 && wx <= 805 && wy >= 5 && wy <= 545;
    const inTower = this.isInsideTowerArea(wx, wy);
    if (!inMain && !inTower) return true;
    if (wx > 438 && wx < 468 && wy > 235 && wy < 315) return true;
    return false;
  },

  interactAt(wx, wy, isClick) {
    if (isClick) {
      if (wx < 145 && wy > 0 && wy < 550) {
        Game.Entities.mineClick();
        return;
      }
      if (wx >= 410 && wx <= 495 && wy >= 220 && wy <= 330) {
        Game.Entities.cutClick();
        return;
      }
      if (this.isInsideTowerArea(wx, wy)) {
        Game.Entities.placeClick();
        return;
      }
    }

    const { GX, GY, TILE, COLS, ROWS, TILES, PATH_COSTS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    if (Game.Pathfinding.isMasonCell(r, c)) return;

    const s = Game.State.data;
    const cur = s.grid[r][c];

    if (s.tool === 'PATH' && cur !== TILES.PATH && s.money >= PATH_COSTS.PATH) {
      s.money -= PATH_COSTS.PATH;
      s.grid[r][c] = TILES.PATH;
      Game.Audio.beep(320, 0.05);
    } else if (s.tool === 'ERASE' && cur === TILES.PATH) {
      s.grid[r][c] = TILES.GRASS;
      Game.Audio.beep(180, 0.05);
    }
  }
};
