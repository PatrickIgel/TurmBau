window.Game = window.Game || {};

Game.Pathfinding = {
  isMasonCell(r, c) {
    const { C_MIN, C_MAX, R_MIN, R_MAX } = Game.Config.MASON_GRID;
    return c >= C_MIN && c <= C_MAX && r >= R_MIN && r <= R_MAX;
  },

  findRoute(startR = 11, startC = 0, endR = 11, endC = 21) {
    const { ROWS, COLS, GX, GY, TILE } = Game.Config;
    const grid = Game.State.data.grid;
    const q = [[startR, startC, []]];
    const vis = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    vis[startR][startC] = true;
    let best = null;

    while (q.length) {
      const [r, c, path] = q.shift();
      const nextPath = [...path, { wx: GX + c * TILE + TILE / 2, wy: GY + r * TILE + TILE / 2 }];
      if (r === endR && c === endC) return nextPath;

      const dist = Math.abs(endR - r) + Math.abs(endC - c);
      if (!best || dist < best.dist) best = { dist, path: nextPath };

      const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
      dirs.sort((a, b) => {
        const na = (grid[r + a[0]]?.[c + a[1]] || 0) > 0 ? 1 : 0;
        const nb = (grid[r + b[0]]?.[c + b[1]] || 0) > 0 ? 1 : 0;
        if (nb !== na) return nb - na;
        const da = Math.abs(endR - (r + a[0])) + Math.abs(endC - (c + a[1]));
        const db = Math.abs(endR - (r + b[0])) + Math.abs(endC - (c + b[1]));
        return da - db;
      });

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !vis[nr][nc]) {
          if (!this.isMasonCell(nr, nc) || (nr === endR && nc === endC)) {
            vis[nr][nc] = true;
            q.push([nr, nc, nextPath]);
          }
        }
      }
    }
    return best ? best.path : [{ wx: GX + endC * TILE + TILE / 2, wy: GY + endR * TILE + TILE / 2 }];
  },

  getSpeedMult(wx, wy) {
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 1.0;
    const cell = Game.State.data.grid[r][c];
    if (cell === TILES.PATH) return 1.1625;
    return 1.0;
  }
};
