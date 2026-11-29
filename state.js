window.Game = window.Game || {};

Game.State = {
  data: null,

  createInitialGrid() {
    const { ROWS, COLS, TILES } = Game.Config;
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        let t = (r === 4 && c < 3) ? TILES.PATH : TILES.GRASS;
        if ((c === 4 && r >= 1 && r <= 3) || (c === 8 && r >= 4 && r <= 6)) t = TILES.ROCK;
        if ((c === 6 && r >= 0 && r <= 1) || (c === 6 && r >= 6 && r <= 7)) t = TILES.WATER;
        grid[r][c] = t;
      }
    }
    return grid;
  },

  createDefaultState() {
    return {
      version: 1,
      money: 10,
      floor: 1,
      placedInFloor: 0,
      sound: true,
      tool: 'MOVE',
      quarry: { stored: 2, max: 25, progress: 0 },
      tower: { grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(false) },
      grid: this.createInitialGrid(),
      player: { wx: 185, wy: 230, dir: 1, carry: 0, rolling: false },
      workers: [],
      popups: [],
      particles: [],
      upgrades: {
        speed:    { name: 'IGEL-TEMPO', lvl: 1, cost: 6,  mult: 1.5 },
        carry:    { name: 'STACHELN',   lvl: 1, cost: 10, mult: 1.8 },
        mining:   { name: 'ABBAU',      lvl: 1, cost: 8,  mult: 1.5 },
        miners:   { name: 'STEINMETZ',  lvl: 0, cost: 15, mult: 1.7 },
        carriers: { name: 'TRAEGER',    lvl: 0, cost: 20, mult: 1.7 },
        crane:    { name: 'KRAN-BONUS', lvl: 0, cost: 60, mult: 2.1 }
      }
    };
  },

  init() {
    this.data = this.createDefaultState();
    return this.data;
  },

  reset() {
    this.data = this.createDefaultState();
    return this.data;
  }
};
