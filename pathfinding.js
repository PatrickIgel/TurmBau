window.Game = window.Game || {};

Game.Pathfinding = {
  isStationCell(r, c) {
    return Boolean(Game.World && Game.World.getStationAtCell(r, c));
  },

  isMineZoneCell(r, c) {
    const { GX, GY, TILE } = Game.Config;
    const wx = GX + c * TILE + TILE / 2;
    const wy = GY + r * TILE + TILE / 2;
    return Boolean(Game.World && Game.World.getMineAt(wx, wy, 4));
  },

  getSpeedMult(wx, wy) {
    const s = Game.State.data;
    if (!s || !s.grid) return 1.0;
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS && s.grid[r][c] === TILES.PATH) {
      return 1.35;
    }
    return 1.0;
  }
};
