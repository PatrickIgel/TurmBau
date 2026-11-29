window.Game = window.Game || {};

Game.Pathfinding = {
  isStationCell(r, c) {
    const s = Game.State.data;
    if (!s) return false;
    const allStations = [
      ...(s.masonStations || []),
      ...(s.crusherStations || []),
      ...(s.refinerStations || [])
    ];
    for (const st of allStations) {
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        return true;
      }
    }
    return false;
  },

  isMasonCell(r, c) {
    return this.isStationCell(r, c);
  },

  isMineZoneCell(r, c) {
    // Reihen 0-1 am oberen Spielfeldrand sind fuer die 5 Rohstoff-Minen reserviert
    return r <= 1;
  },

  getSpeedMult(wx, wy) {
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 1.0;
    return Game.State.data.grid[r][c] === TILES.PATH ? 1.6 : 1.0;
  }
};
