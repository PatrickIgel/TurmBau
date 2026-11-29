window.Game = window.Game || {};

Game.Pathfinding = {
  isMasonCell(r, c) {
    const stations = Game.State.data ? Game.State.data.masonStations : [];
    for (const st of stations) {
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        return true;
      }
    }
    return false;
  },

  isUpperMachineCell(r, c) {
    // Obere Reihen (r <= 5) sind fuer Minen, Zerkleinerer & Veredler reserviert
    return r <= 5;
  },

  getSpeedMult(wx, wy) {
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 1.0;
    return Game.State.data.grid[r][c] === TILES.PATH ? 1.6 : 1.0;
  }
};
