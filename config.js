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
  SAVE_KEY: 'hedgehog_tower_builder_save_v5',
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
  BUILD_ITEMS: {
    PATH: {
      id: 'PATH',
      name: 'Weg-Platte',
      shortName: 'WEG',
      desc: 'Erhöht das Lauftempo von dir und deinen Trägern (+60%).',
      baseCost: 2,
      mult: 1.0,
      comingSoon: false
    },
    MASON: {
      id: 'MASON',
      name: 'Steinmetz-Station (3×3)',
      shortName: 'METZ 3×3',
      desc: 'Behaut Rohsteine zu fertigen Bausteinen (3×3 Rasterfelder).',
      baseCost: 35,
      mult: 1.8,
      comingSoon: false
    },
    CRANE: {
      id: 'CRANE',
      name: 'Baukran',
      shortName: 'KRAN',
      desc: 'Hebt mehrere Bausteine gleichzeitig in die Etage.',
      baseCost: 0,
      mult: 1,
      comingSoon: true
    },
    CONVEYOR: {
      id: 'CONVEYOR',
      name: 'Förderband & Gerüst',
      shortName: 'BAND',
      desc: 'Transportiert Steine vollautomatisch über das Feld.',
      baseCost: 0,
      mult: 1,
      comingSoon: true
    }
  },
  HOTBAR_SLOTS: 6,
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
  TIERS: [
    { name: 'Sandstein', front: '#d9a05b', top: '#f5d293', val: 1 },
    { name: 'Kalkstein', front: '#cfd8dc', top: '#eceff1', val: 3 },
    { name: 'Granit', front: '#78909c', top: '#b0bec5', val: 8 },
    { name: 'Marmor', front: '#f48fb1', top: '#fce4ec', val: 20 },
    { name: 'Goldblock', front: '#ffb300', top: '#ffe082', val: 50 }
  ]
};
