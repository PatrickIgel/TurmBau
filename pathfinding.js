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
  },

  findRoute(startR, startC, goalR, goalC) {
    const { COLS, ROWS, GX, GY, TILE, TILES } = Game.Config;
    const grid = Game.State.data.grid;
    const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity));
    const prev = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));

    dist[startR][startC] = 0;

    while (true) {
      let u = null;
      let best = Infinity;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!visited[r][c] && dist[r][c] < best) {
            best = dist[r][c];
            u = { r, c };
          }
        }
      }
      if (!u || (u.r === goalR && u.c === goalC)) break;
      visited[u.r][u.c] = true;

      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = u.r + dr;
        const nc = u.c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        if (this.isMasonCell(nr, nc) && !(nr === goalR && nc === goalC)) continue;

        const stepCost = grid[nr][nc] === TILES.PATH ? 1 : 2.8;
        const alt = dist[u.r][u.c] + stepCost;
        if (alt < dist[nr][nc]) {
          dist[nr][nc] = alt;
          prev[nr][nc] = u;
        }
      }
    }

    const waypoints = [];
    let cur = { r: goalR, c: goalC };
    while (cur) {
      waypoints.unshift({
        wx: GX + cur.c * TILE + TILE / 2,
        wy: GY + cur.r * TILE + TILE / 2
      });
      cur = prev[cur.r][cur.c];
    }
    return waypoints;
  }
};
