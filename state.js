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
      version: 6,
      money: 10,
      floor: 1,
      placedInFloor: 0,
      sound: true,
      tool: 'MOVE',
      quarry: { rawStored: 3, max: 25, progress: 0 },
      mines: this.createDefaultMines(),
      crusher: {
        oreQueue: [],   // z.B. ['LIME', 'GOLD'] -> Rohstoff-Bloecke zum Zermahlen
        dustStored: [], // fertige Staub-Koerbe zum Abholen
        max: 20,
        progress: 0
      },
      refiner: {
        stoneInput: 0,   // polierte Steine als Basis
        dustQueue: [],   // Staub-Koerbe zum Veredeln
        refinedStored: [], // fertige edle Bloecke (z.B. ['LIME', 'BRONZE'])
        max: 25,
        progress: 0
      },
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
        // Jedes Feld enthaelt null (leer) oder BlockType-String ('STONE', 'LIME', 'BRONZE', 'SILVER', 'GOLD', 'DIAMOND')
        grid: Array(Game.Config.BLOCKS_PER_FLOOR).fill(null),
        staged: [], // Array von BlockType-Strings vor der Baugruppe
        maxStaged: 25
      },
      grid: this.createInitialGrid(),
      // carryItems: Array von Item-Objekten, z.B. { kind: 'RAW' | 'CUT' | 'ORE_BLOCK' | 'DUST_BASKET' | 'REFINED_BLOCK', mat?: 'LIME'|... }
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
