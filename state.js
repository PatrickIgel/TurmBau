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
      version: 5,
      money: 10,
      floor: 1,
      placedInFloor: 0,
      sound: true,
      tool: 'MOVE',
      quarry: { rawStored: 3, max: 25, progress: 0 },
      masonStations: [
        { id: 1, c: 9, r: 10, rawInput: 1, cutStored: 1, max: 25, progress: 0 }
      ],
      nextStationId: 2,
      buildShopCosts: {
        PATH: Game.Config.BUILD_ITEMS.PATH.baseCost,
        MASON: Game.Config.BUILD_ITEMS.MASON.baseCost
      },
      inventory: {
        PATH: 0,
        MASON: 0
      },
      selectedHotbarSlot: 0,
      tower: {
        grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(false),
        staged: 0,
        maxStaged: 25
      },
      grid: this.createInitialGrid(),
      player: { wx: 165, wy: 285, dir: 1, carry: 0, carryType: null, rolling: false },
      helperHireCost: Game.Config.HELPER_HIRE_BASE_COST,
      nextHelperId: 1,
      workers: [],
      popups: [],
      particles: [],
      upgrades: {
        speed:  { name: 'IGEL-TEMPO', lvl: 1, cost: 6,  mult: 1.5 },
        carry:  { name: 'STACHELN',   lvl: 1, cost: 10, mult: 1.8 },
        mining: { name: 'WERKZEUG',   lvl: 1, cost: 8,  mult: 1.5 },
        crane:  { name: 'KRAN-BONUS', lvl: 0, cost: 60, mult: 2.1 }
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
