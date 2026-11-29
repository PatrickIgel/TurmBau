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

  createDefaultMines() {
    const mines = {};
    for (const key of Object.keys(Game.Config.MINES)) {
      mines[key] = {
        unlocked: false,
        stored: 0,
        max: 15,
        progress: 0
      };
    }
    return mines;
  },

  createDefaultState() {
    return {
      version: 7,
      money: 25,
      floor: 1,
      placedInFloor: 0,
      sound: true,
      tool: 'MOVE',
      quarry: { rawStored: 3, max: 25, progress: 0 },
      mines: this.createDefaultMines(),
      crusher: {
        oreQueue: [],
        dustStored: [],
        max: 20,
        progress: 0
      },
      refiner: {
        stoneInput: 0,
        dustQueue: [],
        refinedStored: [],
        max: 25,
        progress: 0
      },
      masonStations: [
        { id: 1, c: 9, r: 10, rawInput: 1, cutStored: 1, max: 25, progress: 0 }
      ],
      nextStationId: 2,
      // 1x1 Lagerkisten auf dem Raster: { id, c, r, capacity: 4, items: [] }
      crates: [
        { id: 1, c: 0, r: 10, capacity: Game.Config.CRATE_DEFAULT_CAPACITY, items: [] },
        { id: 2, c: 12, r: 10, capacity: Game.Config.CRATE_DEFAULT_CAPACITY, items: [] }
      ],
      nextCrateId: 3,
      // 1x1 Foerderbaender auf dem Raster: { id, c, r, dir: 'RIGHT'|'DOWN'|'LEFT'|'UP', item: null, progress: 0 }
      conveyors: [],
      nextConveyorId: 1,
      buildDir: 'RIGHT',
      buildShopCosts: {
        PATH: Game.Config.BUILD_ITEMS.PATH.baseCost,
        CRATE: Game.Config.BUILD_ITEMS.CRATE.baseCost,
        CONVEYOR: Game.Config.BUILD_ITEMS.CONVEYOR.baseCost,
        MASON: Game.Config.BUILD_ITEMS.MASON.baseCost
      },
      inventory: {
        PATH: 0,
        CRATE: 2,
        CONVEYOR: 4,
        MASON: 0
      },
      selectedHotbarSlot: 1,
      tower: {
        grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(null),
        staged: [],
        maxStaged: 25
      },
      grid: this.createInitialGrid(),
      player: { wx: 165, wy: 285, dir: 1, carryItems: [], rolling: false },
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
