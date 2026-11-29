window.Game = window.Game || {};

Game.State = {
  data: null,

  createInitialGrid() {
    const { ROWS, COLS, TILES } = Game.Config;
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        let t = TILES.GRASS;
        if (r === 11 && (c < 3 || (c >= 12 && c < 15))) t = TILES.PATH;
        grid[r][c] = t;
      }
    }
    return grid;
  },

  createDefaultState() {
    return {
      version: 3,
      money: 10,
      floor: 1,
      placedInFloor: 0,
      sound: true,
      tool: 'MOVE',
      quarry: { rawStored: 3, max: 25, progress: 0 },
      mason: { rawInput: 1, cutStored: 1, max: 25, progress: 0 },
      tower: { grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(false) },
      grid: this.createInitialGrid(),
      player: { wx: 155, wy: 245, dir: 1, carry: 0, carryType: null, rolling: false },
      workers: [],
      popups: [],
      particles: [],
      upgrades: {
        speed:    { name: 'IGEL-TEMPO',   lvl: 1, cost: 6,  mult: 1.5 },
        carry:    { name: 'STACHELN',     lvl: 1, cost: 10, mult: 1.8 },
        mining:   { name: 'WERKZEUG',     lvl: 1, cost: 8,  mult: 1.5 },
        miners:   { name: 'STEINBRECHER', lvl: 0, cost: 15, mult: 1.7 },
        masons:   { name: 'STEINMETZ',    lvl: 0, cost: 18, mult: 1.7 },
        carriers: { name: 'TRAEGER',      lvl: 0, cost: 20, mult: 1.7 },
        crane:    { name: 'KRAN-BONUS',   lvl: 0, cost: 60, mult: 2.1 }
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
