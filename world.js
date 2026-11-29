window.Game = window.Game || {};

Game.World = {
  setTool(tool) {
    Game.State.data.tool = tool;
    Game.HUD.syncButtons();
  },

  isBlocked(wx, wy) {
    if (wx < 85 || wx > 775 || wy < 5 || wy > 545) return true;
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
