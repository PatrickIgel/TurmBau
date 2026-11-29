window.Game = window.Game || {};

Game.Pathfinding = {
  findRoute() {
    const { ROWS, COLS, GX, GY, TILE, TILES } = Game.Config;
    const grid = Game.State.data.grid;
    const q = [[4, 0, []]];
    const vis = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    vis[4][0] = true;
    let best = null;

    while (q.length) {
      const [r, c, path] = q.shift();
      const nextPath = [...path, { wx: GX + c * TILE + TILE / 2, wy: GY + r * TILE + TILE / 2 }];
      if (c === COLS - 1) return nextPath;
      if (!best || c > best.c) best = { c, path: nextPath };

      const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
      dirs.sort((a, b) => ((grid[r + b[0]]?.[c + b[1]] || 0) > 0 ? 1 : 0) - ((grid[r + a[0]]?.[c + a[1]] || 0) > 0 ? 1 : 0));

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !vis[nr][nc]) {
          const cell = grid[nr][nc];
          if (cell !== TILES.ROCK && cell !== TILES.WATER) {
            vis[nr][nc] = true;
            q.push([nr, nc, nextPath]);
          }
        }
      }
    }
    return best ? best.path : [{ wx: 520, wy: 230 }];
  },

  getSpeedMult(wx, wy) {
    const { GX, GY, TILE, COLS, ROWS, TILES } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return 1.1;
    const cell = Game.State.data.grid[r][c];
    if (cell === TILES.FAST_PATH) return 2.1;
    if (cell === TILES.PATH) return 1.5;
    return 0.65;
  }
};
