window.Game = window.Game || {};

Game.Config = {
  W: 1280,
  H: 720,
  OX: 60,
  OY: 124,
  YSCALE: 1.0,
  TILE: 25,
  GX: 190,
  GY: 0,
  COLS: 22,
  ROWS: 22,
  BLOCKS_PER_FLOOR: 64,
  SAVE_KEY: 'hedgehog_tower_builder_save_v14',
  AUTO_SAVE_INTERVAL: 10,
  HELPER_HIRE_BASE_COST: 15,
  HELPER_HIRE_MULT: 1.7,
  HELPER_ROLES: {
    MINER: 'Steinbruch-Arbeiter',
    MASON: 'Steinmetz-Arbeiter',
    ORE_MINER: 'Erz-Minenarbeiter',
    CRUSHER_WORKER: 'Zerkleinerer-Arbeiter',
    REFINER_WORKER: 'Veredler-Arbeiter',
    BUILDER: 'Bauer (Bauarbeiter)'
  },
  CRATE_DEFAULT_CAPACITY: 4,
  CONVEYOR_SPEED: 1.35,
  // 3 Upgrade-Stufen (0 = Basis, 1..3 = Upgrades). Zeiten werden reduziert, entfallen aber nie!
  UPGRADE_MAX_LVL: 3,
  TIME_MULTIPLIERS: [1.0, 0.80, 0.62, 0.45],
  BUILDING_UPGRADES: {
    QUARRY: {
      title: 'Steinbruch',
      stats: {
        speed:  { label: 'Abbau-Geschwindigkeit', costs: [20, 45, 95],   desc: 'Reduziert die Abbauzeit (St. 1–3, min. 45% Dauer).' },
        amount: { label: 'Abbau-Menge & Lager',   costs: [25, 55, 115],  desc: '+1 Rohstein pro Zyklus & +5 Lagerplatz pro Stufe.' }
      }
    },
    MINE: {
      title: 'Erz-Mine',
      stats: {
        speed:  { label: 'Förder-Geschwindigkeit', costs: [40, 90, 180],  desc: 'Reduziert die Förderzeit (St. 1–3, min. 45% Dauer).' },
        amount: { label: 'Förder-Menge & Lager',   costs: [50, 110, 220], desc: '+1 Erz-Block pro Zyklus & +5 Lagerplatz pro Stufe.' }
      }
    },
    MASON: {
      title: 'Steinmetz-Station',
      stats: {
        speed:  { label: 'Bearbeitungs-Tempo',    costs: [30, 65, 130],  desc: 'Reduziert die Bearbeitungszeit (St. 1–3, min. 45% Dauer).' },
        amount: { label: 'Menge & Station-Lager', costs: [35, 75, 150],  desc: '+1 polierter Stein pro Zyklus & +8 Lagerplatz pro Stufe.' }
      }
    },
    CRUSHER: {
      title: 'Zerkleinerungsstation',
      stats: {
        speed:  { label: 'Mahl-Geschwindigkeit',  costs: [45, 95, 190],  desc: 'Reduziert die Zerkleinerungszeit (St. 1–3, min. 45% Dauer).' },
        amount: { label: 'Menge & Station-Lager', costs: [50, 110, 220], desc: '+1 Erz-Block pro Zyklus & +6 Lagerplatz pro Stufe.' }
      }
    },
    REFINER: {
      title: 'Veredlungsstation',
      stats: {
        speed:  { label: 'Veredlungs-Tempo',      costs: [60, 130, 260], desc: 'Reduziert die Veredlungszeit (St. 1–3, min. 45% Dauer).' },
        amount: { label: 'Menge & Station-Lager', costs: [70, 150, 300], desc: '+1 veredelter Block pro Zyklus & +8 Lagerplatz pro Stufe.' }
      }
    },
    CRATE: {
      title: 'Lagerkiste',
      stats: {
        amount: { label: 'Kisten-Kapazität',      costs: [15, 35, 75],   desc: 'Erhöht die Plätze dieser Kiste (4 → 6 → 8 → 10 Plätze).' }
      }
    },
    CONVEYOR: {
      title: 'Förderband & Kreuzung',
      stats: {
        speed:  { label: 'Band-Geschwindigkeit',  costs: [18, 40, 85],   desc: 'Verbessert alle zusammenhängenden Förderbänder & Kreuzungen gemeinsam (St. 1–3).' }
      }
    },
    HOIST: {
      title: 'Vertikal-Logistik (Hebewerk)',
      stats: {
        speed:  { label: 'Seil-/Motorgeschwindigkeit', costs: [35, 85, 195], desc: 'Beschleunigt die aktuelle Hebetechnik (St. 1–3, min. 45% Dauer — keine Null-Zeiten).' }
      }
    }
  },
  HOIST_BASE_TIME: 0.75,
  HOIST_FLOOR_STEP_TIME: 0.25,
  HOIST_STAGES: [
    {
      stage: 0,
      key: 'SCAFFOLD_HOIST',
      name: 'Einfaches Holzgerüst (Start)',
      shortName: 'HOLZGERÜST',
      heightReduction: 0.0,
      weightPenaltyMult: 1.0,
      batchCapacity: 1,
      desc: 'Klettern Leiter für Leiter: 1 Block gleichzeitig, voller Höhen- und Gewichtsmalus.'
    },
    {
      stage: 1,
      key: 'PULLEY',
      name: 'Flaschenzug (Seilwinde)',
      shortName: 'FLASCHENZUG',
      heightReduction: 0.50,
      weightPenaltyMult: 0.50,
      batchCapacity: 1,
      desc: 'Seilzug an der Turmkante: -50% Höhenzeitaufschlag & halber Gewichtsmalus.'
    },
    {
      stage: 2,
      key: 'JIB_CRANE',
      name: 'Schwenkkran',
      shortName: 'SCHWENKKRAN',
      heightReduction: 0.75,
      weightPenaltyMult: 0.35,
      batchCapacity: 3,
      desc: 'Drehbarer Auslegerkran: Hebt bis zu 3 Blöcke gleichzeitig & -75% Höhenzeit.'
    },
    {
      stage: 3,
      key: 'FREIGHT_LIFT',
      name: 'Mechanischer Lastenaufzug',
      shortName: 'LASTENAUFZUG',
      heightReduction: 0.90,
      weightPenaltyMult: 0.15,
      batchCapacity: 4,
      desc: 'Feste Förderplattform an Schienen: -90% Höhenzeit & 4 Blöcke pro Fahrt.'
    }
  ],
  BLOCK_TYPES: {
    RAW:     { id: 'RAW',     name: 'Rohstein',        front: '#62757f', top: '#8c9ea8', val: 1,   weight: 1.0 },
    STONE:   { id: 'STONE',   name: 'Polierter Stein', front: '#d99b52', top: '#f5c784', val: 2,   weight: 1.0 },
    LIME:    { id: 'LIME',    name: 'Kalk-Block',      front: '#cfd8dc', top: '#eceff1', val: 4,   weight: 1.3 },
    BRONZE:  { id: 'BRONZE',  name: 'Bronze-Block',    front: '#9e6231', top: '#d18e54', val: 8,   weight: 1.7 },
    SILVER:  { id: 'SILVER',  name: 'Silber-Block',    front: '#7b8d99', top: '#c7d5e0', val: 16,  weight: 2.2 },
    GOLD:    { id: 'GOLD',    name: 'Gold-Block',      front: '#f5a614', top: '#ffe066', val: 32,  weight: 3.0 },
    DIAMOND: { id: 'DIAMOND', name: 'Diamant-Block',   front: '#0097a7', top: '#64f5ff', val: 64,  weight: 4.0 }
  },
  MINES: {
    LIME: {
      id: 'LIME',
      name: 'Kalk-Mine',
      shortName: 'Kalk',
      unlockCost: 100,
      wx: 205,
      wy: 6,
      front: '#cfd8dc',
      top: '#eceff1',
      dust: '#ffffff',
      blockType: 'LIME'
    },
    BRONZE: {
      id: 'BRONZE',
      name: 'Bronze-Mine',
      shortName: 'Bronze',
      unlockCost: 1000,
      wx: 315,
      wy: 6,
      front: '#9e6231',
      top: '#d18e54',
      dust: '#e6b07e',
      blockType: 'BRONZE'
    },
    SILVER: {
      id: 'SILVER',
      name: 'Silber-Mine',
      shortName: 'Silber',
      unlockCost: 5000,
      wx: 425,
      wy: 6,
      front: '#7b8d99',
      top: '#c7d5e0',
      dust: '#e1f5fe',
      blockType: 'SILVER'
    },
    GOLD: {
      id: 'GOLD',
      name: 'Gold-Mine',
      shortName: 'Gold',
      unlockCost: 10000,
      wx: 535,
      wy: 6,
      front: '#f5a614',
      top: '#ffe066',
      dust: '#fff099',
      blockType: 'GOLD'
    },
    DIAMOND: {
      id: 'DIAMOND',
      name: 'Diamant-Mine',
      shortName: 'Diamant',
      unlockCost: 100000,
      wx: 645,
      wy: 6,
      front: '#0097a7',
      top: '#64f5ff',
      dust: '#9effff',
      blockType: 'DIAMOND'
    }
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
      desc: '1×1 Lagerkiste (4 Plätze, erweiterbar). Speichert Materialien für Förderbänder.',
      baseCost: 10,
      mult: 1.15,
      comingSoon: false
    },
    CONVEYOR: {
      id: 'CONVEYOR',
      name: 'Förderband (1×1)',
      shortName: 'BAND',
      desc: 'Transportiert Materialien zwischen Kisten, Stationen und Baugruppe (Taste R zum Drehen). Preis verdoppelt sich alle 10 Bänder (8 → 16 → 32 ...).',
      baseCost: 8,
      mult: 2.0,
      stepSize: 10,
      comingSoon: false
    },
    CONVEYOR_CROSS: {
      id: 'CONVEYOR_CROSS',
      name: 'Förderband-Kreuzung (1×1)',
      shortName: 'KREUZUNG',
      desc: '4-Wege-Kreuzung (Oben, Unten, Links, Rechts). Im UPGRADEN-Menü lässt sich jeder Abzweig als Eingang, Ausgang oder Gesperrt einstellen.',
      baseCost: 24,
      mult: 1.15,
      comingSoon: false
    },
    CONVEYOR_SORTER: {
      id: 'CONVEYOR_SORTER',
      name: 'Sortier-Kreuzung (1×1)',
      shortName: 'SORTIERER',
      desc: '4-Wege-Kreuzung mit Filter-Logik: Stelle im UPGRADEN-Menü Ein-/Ausgänge ein und lenke oder blockiere gezielt bestimmte Rohstoffe je Richtung.',
      baseCost: 75,
      mult: 1.25,
      comingSoon: false
    },
    SCAFFOLD: {
      id: 'SCAFFOLD',
      name: 'Baugerüst (2×1)',
      shortName: 'GERÜST',
      desc: '2×1 Gerüst-Stufe neben dem Turm. Muss Ebene für Ebene aufeinander gestapelt werden, um höher zu gelangen (nicht verbesserbar).',
      baseCost: 15,
      mult: 1.35,
      comingSoon: false
    },
    PULLEY: {
      id: 'PULLEY',
      name: 'Hebewerk St. 1: Flaschenzug',
      shortName: 'SEILZUG',
      desc: 'Seilwinde an der Turmkante (2×1 an der Ablagezone). -50% Höhenzeitaufschlag & halber Gewichtsmalus.',
      baseCost: 85,
      mult: 1.0,
      hoistStage: 1,
      comingSoon: false
    },
    JIB_CRANE: {
      id: 'JIB_CRANE',
      name: 'Hebewerk St. 2: Schwenkkran',
      shortName: 'SCHWENKKRAN',
      desc: 'Drehbarer Auslegerkran (2×1 an der Ablagezone). Hebt bis zu 3 Blöcke gleichzeitig & -75% Höhenzeit. Benötigt Stufe 1.',
      baseCost: 340,
      mult: 1.0,
      hoistStage: 2,
      comingSoon: false
    },
    FREIGHT_LIFT: {
      id: 'FREIGHT_LIFT',
      name: 'Hebewerk St. 3: Lastenaufzug',
      shortName: 'AUFZUG',
      desc: 'Mechanischer Lastenaufzug an Schienen (2×1 an der Ablagezone). -90% Höhenzeit & 4 Blöcke pro Fahrt. Benötigt Stufe 2.',
      baseCost: 1450,
      mult: 1.0,
      hoistStage: 3,
      comingSoon: false
    },
    MASON: {
      id: 'MASON',
      name: 'Steinmetz-Station (3×3)',
      shortName: 'METZ 3×3',
      desc: 'Behaut Rohsteine zu polierten Bausteinen (3×3, mit klarem IN- & OUT-Port, Taste R zum Drehen).',
      baseCost: 35,
      mult: 1.8,
      comingSoon: false
    },
    CRUSHER: {
      id: 'CRUSHER',
      name: 'Zerkleinerungsstation (3×3)',
      shortName: 'ZERK 3×3',
      desc: 'Zermahlt abgebaute Erz-Blöcke zu Staub-Körben (3×3, mit klarem IN- & OUT-Port, Taste R zum Drehen).',
      baseCost: 60,
      mult: 1.85,
      comingSoon: false
    },
    REFINER: {
      id: 'REFINER',
      name: 'Veredlungsstation (3×3)',
      shortName: 'VERED 3×3',
      desc: 'Veredelt polierte Steine mit Staub-Körben zu wertvollen Blöcken (3×3, mit klarem IN- & OUT-Port, Taste R zum Drehen).',
      baseCost: 90,
      mult: 1.9,
      comingSoon: false
    }
  },
  SORTER_MATERIALS: [
    { key: 'RAW',     label: 'Rohstein',        color: '#8c9ea8' },
    { key: 'STONE',   label: 'Polierter Stein', color: '#f5c784' },
    { key: 'LIME',    label: 'Kalk',            color: '#eceff1' },
    { key: 'BRONZE',  label: 'Bronze',          color: '#d18e54' },
    { key: 'SILVER',  label: 'Silber',          color: '#c7d5e0' },
    { key: 'GOLD',    label: 'Gold',            color: '#ffe066' },
    { key: 'DIAMOND', label: 'Diamant',         color: '#64f5ff' }
  ],
  HOTBAR_SLOTS: 4,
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
  TASKS: [
    { id: 'BLOCKS_10', type: 'BLOCKS', target: 10, reward: 16,  title: 'Platziere 10 Blöcke' },
    { id: 'FLOOR_1',   type: 'FLOORS', target: 1,  reward: 32,  title: 'Baue 1. Etage' },
    { id: 'FLOOR_2',   type: 'FLOORS', target: 2,  reward: 64,  title: 'Baue 2 Etagen' },
    { id: 'FLOOR_5',   type: 'FLOORS', target: 5,  reward: 200, title: 'Baue 5 Etagen' },
    { id: 'FLOOR_10',  type: 'FLOORS', target: 10, reward: 500, title: 'Baue 10 Etagen' }
  ]
};
