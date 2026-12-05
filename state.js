window.Game = window.Game || {};

Game.State = {
  data: null,

  createInitialGrid() {
    const { ROWS, COLS, TILES } = Game.Config;
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        grid[r][c] = TILES.GRASS;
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
        progress: 0,
        upgrades: { speed: 0, amount: 0 }
      };
    }
    return mines;
  },

  createDefaultState() {
    return {
      version: 15,
      money: 1000000,
      floor: 1,
      placedInFloor: 0,
      totalBlocksPlaced: 0,
      taskIndex: 0,
      sound: true,
      inspectedTarget: null,
      activeUpgradeModalTarget: null,
      quarry: {
        rawStored: 3,
        max: 25,
        progress: 0,
        upgrades: { speed: 0, amount: 0 }
      },
      mines: this.createDefaultMines(),
      masonStations: [],
      crusherStations: [],
      refinerStations: [],
      nextStationId: 1,
      crates: [],
      nextCrateId: 1,
      conveyors: [],
      nextConveyorId: 1,
      pathCosts: {},
      buildDir: 'RIGHT',
      buildShopCosts: {
        PATH: Game.Config.BUILD_ITEMS.PATH.baseCost,
        CRATE: Game.Config.BUILD_ITEMS.CRATE.baseCost,
        CONVEYOR: Game.Config.BUILD_ITEMS.CONVEYOR.baseCost,
        CONVEYOR_CROSS: Game.Config.BUILD_ITEMS.CONVEYOR_CROSS.baseCost,
        CONVEYOR_SORTER: Game.Config.BUILD_ITEMS.CONVEYOR_SORTER.baseCost,
        SCAFFOLD: Game.Config.BUILD_ITEMS.SCAFFOLD.baseCost,
        PULLEY: Game.Config.BUILD_ITEMS.PULLEY.baseCost,
        JIB_CRANE: Game.Config.BUILD_ITEMS.JIB_CRANE.baseCost,
        FREIGHT_LIFT: Game.Config.BUILD_ITEMS.FREIGHT_LIFT.baseCost,
        MASON: Game.Config.BUILD_ITEMS.MASON.baseCost,
        CRUSHER: Game.Config.BUILD_ITEMS.CRUSHER.baseCost,
        REFINER: Game.Config.BUILD_ITEMS.REFINER.baseCost
      },
      inventory: {
        PATH: 4,
        CRATE: 0,
        CONVEYOR: 0,
        CONVEYOR_CROSS: 0,
        CONVEYOR_SORTER: 0,
        SCAFFOLD: 0,
        PULLEY: 0,
        JIB_CRANE: 0,
        FREIGHT_LIFT: 0,
        MASON: 0,
        CRUSHER: 0,
        REFINER: 0
      },
      inventoryCosts: {
        PATH: [2, 2, 2, 2],
        CRATE: [],
        CONVEYOR: [],
        CONVEYOR_CROSS: [],
        CONVEYOR_SORTER: [],
        SCAFFOLD: [],
        PULLEY: [],
        JIB_CRANE: [],
        FREIGHT_LIFT: [],
        MASON: [],
        CRUSHER: [],
        REFINER: []
      },
      hotbarSlots: ['PATH', null, null],
      selectedHotbarSlot: 0,
      tower: {
        grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(null),
        staged: [],
        maxStaged: 25,
        scaffoldLevel: 0,
        scaffoldC: null,
        scaffoldR: null,
        hoistStage: 0,
        hoistSpeedLvl: 0,
        hoistAnim: 0
      },
      grid: this.createInitialGrid(),
      player: { wx: 165, wy: 285, dir: 1, color: 'brown', carryItems: [], placeProgress: 0, placeTargetIdx: -1 },
      player2: {
        active: false,
        wx: 195,
        wy: 285,
        dir: 1,
        color: 'blue',
        carryItems: [],
        placeProgress: 0,
        placeTargetIdx: -1,
        selectedHotbarSlot: 0,
        hotbarSlots: ['PATH', null, null],
        upgrades: {
          speed:  { name: 'IGEL-TEMPO', lvl: 1, cost: 6,  mult: 1.5 },
          carry:  { name: 'STACHELN',   lvl: 1, cost: 10, mult: 1.8 },
          mining: { name: 'WERKZEUG',   lvl: 1, cost: 8,  mult: 1.5 }
        }
      },
      helperHireCost: Game.Config.HELPER_HIRE_BASE_COST,
      nextHelperId: 1,
      netMode: 'local',
      roomCode: '',
      workers: [],
      popups: [],
      particles: [],
      upgrades: {
        speed:  { name: 'IGEL-TEMPO', lvl: 1, cost: 6,  mult: 1.5 },
        carry:  { name: 'STACHELN',   lvl: 1, cost: 10, mult: 1.8 },
        mining: { name: 'WERKZEUG',   lvl: 1, cost: 8,  mult: 1.5 }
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
