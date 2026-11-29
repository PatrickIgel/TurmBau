window.Game = window.Game || {};

Game.World = {
  setTool(tool) {
    Game.State.data.tool = tool;
    Game.HUD.syncButtons();
  },

  isBlocked(wx, wy) {
    return wx < 105 || wx > 890 || wy < 25 || wy > 435;
  },

  interactAt(wx, wy, isClick) {
    if (isClick && wx < 170 && wy > 0 && wy < 450) {
      Game.Entities.mineClick();
      return;
    }

    const { GX, GY, TILE, COLS, ROWS, TILES, PATH_COSTS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;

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
