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
  SAVE_KEY: 'hedgehog_tower_builder_save_v7',
  AUTO_SAVE_INTERVAL: 10,
  HELPER_HIRE_BASE_COST: 15,
  HELPER_HIRE_MULT: 1.7,
  // Nur stationaere Helfer an den Arbeitsstationen
  HELPER_ROLES: {
    MINER: 'Steinbruch-Arbeiter',
    MASON: 'Steinmetz-Arbeiter',
    ORE_MINER: 'Erz-Minenarbeiter',
    CRUSHER_WORKER: 'Zerkleinerer-Arbeiter',
    REFINER_WORKER: 'Veredler-Arbeiter'
  },
  CRATE_DEFAULT_CAPACITY: 4,
  CONVEYOR_SPEED: 1.35, // Kaestchen pro Sekunde
  BLOCK_TYPES: {
    STONE:   { id: 'STONE',   name: 'Polierter Stein', front: '#d9a05b', top: '#f5d293', val: 1 },
    LIME:    { id: 'LIME',    name: 'Kalk-Block',      front: '#cfd8dc', top: '#eceff1', val: 4 },
    BRONZE:  { id: 'BRONZE',  name: 'Bronze-Block',    front: '#b87333', top: '#e0a96d', val: 15 },
    SILVER:  { id: 'SILVER',  name: 'Silber-Block',    front: '#90a4ae', top: '#e1f5fe', val: 45 },
    GOLD:    { id: 'GOLD',    name: 'Gold-Block',      front: '#ffb300', top: '#ffe082', val: 120 },
    DIAMOND: { id: 'DIAMOND', name: 'Diamant-Block',   front: '#00acc1', top: '#84ffff', val: 450 }
  },
  MINES: {
    LIME: {
      id: 'LIME',
      name: 'Kalk-Mine',
      shortName: 'Kalk',
      unlockCost: 100,
      wx: 215,
      wy: 14,
      front: '#b0bec5',
      top: '#eceff1',
      dust: '#ffffff',
      blockType: 'LIME'
    },
    BRONZE: {
      id: 'BRONZE',
      name: 'Bronze-Mine',
      shortName: 'Bronze',
      unlockCost: 1000,
      wx: 325,
      wy: 14,
      front: '#8d5524',
      top: '#d49a6a',
      dust: '#e0a96d',
      blockType: 'BRONZE'
    },
    SILVER: {
      id: 'SILVER',
      name: 'Silber-Mine',
      shortName: 'Silber',
      unlockCost: 5000,
      wx: 435,
      wy: 14,
      front: '#78909c',
      top: '#cfd8dc',
      dust: '#e1f5fe',
      blockType: 'SILVER'
    },
    GOLD: {
      id: 'GOLD',
      name: 'Gold-Mine',
      shortName: 'Gold',
      unlockCost: 10000,
      wx: 545,
      wy: 14,
      front: '#ff8f00',
      top: '#ffd54f',
      dust: '#ffe082',
      blockType: 'GOLD'
    },
    DIAMOND: {
      id: 'DIAMOND',
      name: 'Diamant-Mine',
      shortName: 'Diamant',
      unlockCost: 100000,
      wx: 655,
      wy: 14,
      front: '#00838f',
      top: '#4dd0e1',
      dust: '#84ffff',
      blockType: 'DIAMOND'
    }
  },
  CRUSHER: {
    wx: 295,
    wy: 92,
    w: 75,
    h: 56
  },
  REFINER: {
    wx: 515,
    wy: 92,
    w: 90,
    h: 64
  },
  BUILD_ITEMS: {
    PATH: {
      id: 'PATH',
      name: 'Weg-Platte',
      shortName: 'WEG',
      desc: 'Erhöht dein eigenes Lauftempo auf diesem Feld (+60%).',
      baseCost: 2,
      mult: 1.0,
      comingSoon: false
    },
    CRATE: {
      id: 'CRATE',
      name: 'Lagerkiste (1×1)',
      shortName: 'KISTE',
      desc: '1×1 Lagerkiste (4 Plätze). Speichert abgebaute, geschliffene oder veredelte Materialien als Start- und Zielpunkt für Förderbänder.',
      baseCost: 10,
      mult: 1.15,
      comingSoon: false
    },
    CONVEYOR: {
      id: 'CONVEYOR',
      name: 'Förderband (1×1)',
      shortName: 'BAND',
      desc: 'Transportiert Materialien vollautomatisch von Lagerkisten zu anderen Lagerkisten oder Stationen. Mit Taste R vor dem Bauen drehen.',
      baseCost: 8,
      mult: 1.1,
      comingSoon: false
    },
    MASON: {
      id: 'MASON',
      name: 'Steinmetz-Station (3×3)',
      shortName: 'METZ 3×3',
      desc: 'Behaut Rohsteine zu polierten Bausteinen (3×3 Rasterfelder).',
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
  }
};
