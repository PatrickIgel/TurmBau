window.Game = window.Game || {};

Game.Config = {
  W: 1280,
  H: 720,
  OX: 60,
  OY: 80,
  YSCALE: 1.0,
  TILE: 25,
  GX: 190,
  GY: 0,
  COLS: 22,
  ROWS: 22,
  BLOCKS_PER_FLOOR: 64,
  FLOORS_PER_TIER: 5,
  SAVE_KEY: 'hedgehog_tower_builder_save_v4',
  AUTO_SAVE_INTERVAL: 10,
  HELPER_HIRE_BASE_COST: 15,
  HELPER_HIRE_MULT: 1.7,
  HELPER_ROLES: {
    MINER: 'Steinbruch',
    MASON: 'Steinmetz',
    CARRIER_MASON: 'Träger zum Steinmetz',
    CARRIER_TOWER: 'Träger zur Baugruppe',
    BUILDER: 'Bauarbeiter'
  },
  MASON_GRID: {
    C_MIN: 9,
    C_MAX: 11,
    R_MIN: 9,
    R_MAX: 12
  },
  TOWER: {
    TX: 815,
    TY: 175,
    BS: 26,
    BH: 13
  },
  TILES: {
    GRASS: 0,
    PATH: 1
  },
  PATH_COSTS: {
    PATH: 2
  },
  TIERS: [
    { name: 'Sandstein', front: '#d9a05b', top: '#f5d293', val: 1 },
    { name: 'Kalkstein', front: '#cfd8dc', top: '#eceff1', val: 3 },
    { name: 'Granit', front: '#78909c', top: '#b0bec5', val: 8 },
    { name: 'Marmor', front: '#f48fb1', top: '#fce4ec', val: 20 },
    { name: 'Goldblock', front: '#ffb300', top: '#ffe082', val: 50 }
  ]
};
