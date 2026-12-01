window.Game = window.Game || {};

Game.World = {
  DIR_ORDER: ['RIGHT', 'DOWN', 'LEFT', 'UP'],
  _lookupGrid: null,
  _lookupDirty: true,
  _lookupSig: '',

  invalidateLookupCache() {
    this._lookupDirty = true;
  },

  _computeLookupSignature() {
    const s = Game.State.data;
    if (!s) return '';
    return [
      s.masonStations.length,
      s.crusherStations.length,
      s.refinerStations.length,
      s.crates.length,
      s.conveyors.length,
      s.nextStationId || 0,
      s.nextCrateId || 0,
      s.nextConveyorId || 0
    ].join(':');
  },

  ensureLookupCache() {
    const s = Game.State.data;
    if (!s) return null;
    const sig = this._computeLookupSignature();
    if (!this._lookupDirty && this._lookupGrid && this._lookupSig === sig) {
      return this._lookupGrid;
    }

    const { ROWS, COLS } = Game.Config;
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

    const putCell = (r, c) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
      if (!grid[r][c]) {
        grid[r][c] = { station: null, crate: null, conveyor: null };
      }
      return grid[r][c];
    };

    const registerStations = (list, kind) => {
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        const entry = { kind, station: st };
        for (let rr = st.r; rr < st.r + 3; rr++) {
          for (let cc = st.c; cc < st.c + 3; cc++) {
            const cell = putCell(rr, cc);
            if (cell) cell.station = entry;
          }
        }
      }
    };

    registerStations(s.masonStations, 'MASON');
    registerStations(s.crusherStations, 'CRUSHER');
    registerStations(s.refinerStations, 'REFINER');

    for (let i = 0; i < s.crates.length; i++) {
      const cr = s.crates[i];
      const cell = putCell(cr.r, cr.c);
      if (cell) cell.crate = cr;
    }

    for (let i = 0; i < s.conveyors.length; i++) {
      const cv = s.conveyors[i];
      const cell = putCell(cv.r, cv.c);
      if (cell) cell.conveyor = cv;
    }

    this._lookupGrid = grid;
    this._lookupSig = sig;
    this._lookupDirty = false;
    return grid;
  },

  rotateBuildDir() {
    const s = Game.State.data;
    const idx = this.DIR_ORDER.indexOf(s.buildDir || 'RIGHT');
    s.buildDir = this.DIR_ORDER[(idx + 1) % this.DIR_ORDER.length];
    Game.Audio.beep(520, 0.04);
    Game.HUD.renderHotbar();
  },

  getStationBounds(st) {
    const { GX, GY, TILE } = Game.Config;
    const x1 = GX + st.c * TILE;
    const y1 = GY + st.r * TILE;
    const size = 3 * TILE;
    return {
      x1,
      y1,
      x2: x1 + size,
      y2: y1 + size,
      cx: x1 + size / 2,
      cy: y1 + size / 2,
      size
    };
  },

  getStationPorts(st) {
    const dir = (st && st.dir) || 'RIGHT';
    const r = st.r;
    const c = st.c;
    if (dir === 'DOWN') {
      return {
        dir,
        inDir: 'DOWN',
        outDir: 'DOWN',
        inSide: 'UP',
        outSide: 'DOWN',
        inCell:  { r: r,     c: c + 1 },
        outCell: { r: r + 2, c: c + 1 },
        inExt:   { r: r - 1, c: c + 1 },
        outExt:  { r: r + 3, c: c + 1 }
      };
    }
    if (dir === 'LEFT') {
      return {
        dir,
        inDir: 'LEFT',
        outDir: 'LEFT',
        inSide: 'RIGHT',
        outSide: 'LEFT',
        inCell:  { r: r + 1, c: c + 2 },
        outCell: { r: r + 1, c: c },
        inExt:   { r: r + 1, c: c + 3 },
        outExt:  { r: r + 1, c: c - 1 }
      };
    }
    if (dir === 'UP') {
      return {
        dir,
        inDir: 'UP',
        outDir: 'UP',
        inSide: 'DOWN',
        outSide: 'UP',
        inCell:  { r: r + 2, c: c + 1 },
        outCell: { r: r,     c: c + 1 },
        inExt:   { r: r + 3, c: c + 1 },
        outExt:  { r: r - 1, c: c + 1 }
      };
    }
    // Standard: 'RIGHT' (Links rein -> Rechts raus)
    return {
      dir: 'RIGHT',
      inDir: 'RIGHT',
      outDir: 'RIGHT',
      inSide: 'LEFT',
      outSide: 'RIGHT',
      inCell:  { r: r + 1, c: c },
      outCell: { r: r + 1, c: c + 2 },
      inExt:   { r: r + 1, c: c - 1 },
      outExt:  { r: r + 1, c: c + 3 }
    };
  },

  getStationAtCell(r, c) {
    const { ROWS, COLS } = Game.Config;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    const grid = this.ensureLookupCache();
    const cell = grid && grid[r][c];
    return cell ? cell.station : null;
  },

  getMasonAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.masonStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getCrusherAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.crusherStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getRefinerAt(wx, wy, pad = 10) {
    for (const st of Game.State.data.refinerStations) {
      const b = this.getStationBounds(st);
      if (wx >= b.x1 - pad && wx <= b.x2 + pad && wy >= b.y1 - pad && wy <= b.y2 + pad) {
        return st;
      }
    }
    return null;
  },

  getStationAt(wx, wy, pad = 10) {
    return this.getMasonAt(wx, wy, pad);
  },

  getCrateAtCell(r, c) {
    const { ROWS, COLS } = Game.Config;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    const grid = this.ensureLookupCache();
    const cell = grid && grid[r][c];
    return cell ? cell.crate : null;
  },

  getNearbyCrate(wx, wy) {
    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const pc = Math.floor((wx - GX) / TILE);
    const pr = Math.floor((wy - GY) / TILE);
    if (pc >= 0 && pc < COLS && pr >= 0 && pr < ROWS) {
      const exact = this.getCrateAtCell(pr, pc);
      if (exact) return exact;
    }

    let best = null;
    let bestDist = TILE * 1.15;
    for (const cr of Game.State.data.crates) {
      const cx = GX + cr.c * TILE + TILE / 2;
      const cy = GY + cr.r * TILE + TILE / 2;
      const d = Math.hypot(wx - cx, wy - cy);
      if (d <= bestDist) {
        bestDist = d;
        best = cr;
      }
    }
    return best;
  },

  getConveyorAtCell(r, c) {
    const { ROWS, COLS } = Game.Config;
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return null;
    const grid = this.ensureLookupCache();
    const cell = grid && grid[r][c];
    return cell ? cell.conveyor : null;
  },

  // Findet alle zusammenhaengenden Foerderbaender (orthogonal benachbarte Band-Kette)
  getConnectedConveyorChain(startCv) {
    if (!startCv) return [];
    const visited = new Set([startCv.id]);
    const queue = [startCv];
    const chain = [];
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];

    while (queue.length > 0) {
      const curr = queue.shift();
      chain.push(curr);
      for (const [dr, dc] of dirs) {
        const nb = this.getConveyorAtCell(curr.r + dr, curr.c + dc);
        if (nb && !visited.has(nb.id)) {
          visited.add(nb.id);
          queue.push(nb);
        }
      }
    }
    return chain;
  },

  // Ermittelt das Upgrade-Level der angrenzenden Foerderband-Kette an (r, c), falls dort eine existiert
  getAdjacentConveyorChainLevel(r, c) {
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    const levels = [];
    for (const [dr, dc] of dirs) {
      const nb = this.getConveyorAtCell(r + dr, c + dc);
      if (nb) {
        levels.push(Number(nb.speedLvl) || 0);
      }
    }
    if (levels.length === 0) return 0;
    // Wenn das Band an eine vorhandene Kette angesetzt wird, uebernimmt es deren Upgrade-Level
    return Math.min(...levels);
  },

  // Wenn ein Band aus einer Kette entfernt wird, verlieren getrennte Teilketten ohne Anbindung bzw. das entfernte Band das Upgrade
  handleConveyorRemovedFromChain(removedCv) {
    const s = Game.State.data;
    if (!removedCv) return;
    const oldLevel = Number(removedCv.speedLvl) || 0;
    removedCv.speedLvl = 0;

    if (oldLevel <= 0) return;

    // Pruefen, ob durch das Entfernen die Kette in mehrere Teilketten zerrissen wurde
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    const neighborChains = [];
    const seenIds = new Set();

    for (const [dr, dc] of dirs) {
      const nb = this.getConveyorAtCell(removedCv.r + dr, removedCv.c + dc);
      if (nb && !seenIds.has(nb.id)) {
        const chain = this.getConnectedConveyorChain(nb);
        for (const item of chain) seenIds.add(item.id);
        neighborChains.push(chain);
      }
    }

    // Falls die Kette in mehrere Stuecke geteilt wurde: groesste Hauptkette behaelt das Level, abgetrennte Teilketten verlieren das Upgrade
    if (neighborChains.length > 1) {
      neighborChains.sort((a, b) => b.length - a.length);
      for (let i = 1; i < neighborChains.length; i++) {
        for (const detached of neighborChains[i]) {
          detached.speedLvl = 0;
        }
      }
    }
  },

  getMineAt(wx, wy, pad = 14) {
    for (const [key, def] of Object.entries(Game.Config.MINES)) {
      if (wx >= def.wx - pad && wx <= def.wx + 75 + pad && wy >= def.wy - pad && wy <= def.wy + 34 + pad) {
        return { key, def, state: Game.State.data.mines[key] };
      }
    }
    return null;
  },

  syncHotbarSlots() {
    const s = Game.State.data;
    if (!Array.isArray(s.hotbarSlots)) s.hotbarSlots = [null, null, null];
    for (let i = 0; i < 3; i++) {
      const k = s.hotbarSlots[i];
      if (k && (s.inventory[k] || 0) <= 0) {
        s.hotbarSlots[i] = null;
      }
    }
    for (const k of Object.keys(s.inventory)) {
      if ((s.inventory[k] || 0) > 0 && !s.hotbarSlots.includes(k)) {
        const freeIdx = s.hotbarSlots.findIndex(x => !x);
        if (freeIdx !== -1) s.hotbarSlots[freeIdx] = k;
      }
    }
    if (s.selectedHotbarSlot > 0) {
      const activeKey = s.hotbarSlots[s.selectedHotbarSlot - 1];
      if (!activeKey || (s.inventory[activeKey] || 0) <= 0) {
        s.selectedHotbarSlot = 0; // Automatisch zurueck zur Hand, wenn Platz leer ist
      }
    }
  },

  getSelectedInventoryKey() {
    const s = Game.State.data;
    // Platz 1 (Index 0) ist die Hand -> kein Bau-Gegenstand ausgewaehlt
    if (s.selectedHotbarSlot === 0) return null;
    if (!Array.isArray(s.hotbarSlots)) return null;
    const key = s.hotbarSlots[s.selectedHotbarSlot - 1] || null;
    if (!key || (s.inventory[key] || 0) <= 0) return null;
    return key;
  },

  isScaffoldCell(r, c) {
    const t = Game.State.data.tower;
    if (!t || (t.scaffoldLevel || 0) <= 0) return false;
    if (typeof t.scaffoldC !== 'number' || typeof t.scaffoldR !== 'number') return false;
    return r === t.scaffoldR && (c === t.scaffoldC || c === t.scaffoldC + 1);
  },

  hasRequiredScaffoldForCurrentFloor() {
    const s = Game.State.data;
    const required = Math.max(0, (s.floor || 1) - 1);
    return ((s.tower && s.tower.scaffoldLevel) || 0) >= required;
  },

  isCellOccupiedByStructure(r, c) {
    if (Game.Pathfinding.isStationCell(r, c)) return true;
    if (this.getCrateAtCell(r, c)) return true;
    if (this.getConveyorAtCell(r, c)) return true;
    if (this.isScaffoldCell(r, c)) return true;
    return false;
  },

  getBuildPreview(wx, wy) {
    const key = this.getSelectedInventoryKey();
    if (!key) return null;

    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;

    // Alles was platziert werden kann wird ueber dem Igel (oberhalb seiner Standposition) angezeigt und gesetzt
    const targetC = c;
    const targetR = r - 1;
    const inPlayableBounds1x1 = targetC >= 0 && targetC < COLS && targetR >= 2 && targetR < ROWS;

    if (key === 'PATH') {
      const valid = inPlayableBounds1x1
        && !this.isCellOccupiedByStructure(targetR, targetC)
        && !Game.Pathfinding.isMineZoneCell(targetR, targetC)
        && Game.State.data.grid[targetR][targetC] !== Game.Config.TILES.PATH;
      return { key: 'PATH', c: targetC, r: targetR, w: 1, h: 1, valid };
    }

    if (key === 'CRATE') {
      const valid = inPlayableBounds1x1
        && !this.isCellOccupiedByStructure(targetR, targetC)
        && !Game.Pathfinding.isMineZoneCell(targetR, targetC);
      return { key: 'CRATE', c: targetC, r: targetR, w: 1, h: 1, valid };
    }

    if (key === 'CONVEYOR' || key === 'CONVEYOR_CROSS' || key === 'CONVEYOR_SORTER') {
      const valid = inPlayableBounds1x1
        && !this.isCellOccupiedByStructure(targetR, targetC)
        && !Game.Pathfinding.isMineZoneCell(targetR, targetC);
      return { key, c: targetC, r: targetR, w: 1, h: 1, dir: Game.State.data.buildDir || 'RIGHT', valid };
    }

    if (key === 'PULLEY' || key === 'JIB_CRANE' || key === 'FREIGHT_LIFT') {
      // 2x1 Hebewerk direkt an der Ablagezone / Turmkante (Spalten 20-21, Reihen 7-14)
      const sc = COLS - 2;
      const sr = Math.max(7, Math.min(14, targetR));
      const def = Game.Config.BUILD_ITEMS[key];
      const curStage = (Game.State.data.tower && Game.State.data.tower.hoistStage) || 0;
      const valid = Boolean(def && curStage === def.hoistStage - 1);
      return { key, c: sc, r: sr, w: 2, h: 1, valid };
    }

    if (key === 'SCAFFOLD') {
      const t = Game.State.data.tower;
      const lvl = (t && t.scaffoldLevel) || 0;
      const maxAllowedLevel = Game.State.data.floor || 1;
      if (lvl === 0) {
        // Basis-Geruest (2x1): Muss direkt an der rechten Seite neben dem Turm (Spalten 20-21, Reihen 6-15) stehen
        const sc = COLS - 2; // 20 (belegt Spalten 20 und 21 -> 2x1)
        const sr = Math.max(6, Math.min(15, targetR));
        const valid = lvl < maxAllowedLevel
          && !this.isCellOccupiedByStructure(sr, sc)
          && !this.isCellOccupiedByStructure(sr, sc + 1)
          && !Game.Pathfinding.isMineZoneCell(sr, sc)
          && !Game.Pathfinding.isMineZoneCell(sr, sc + 1);
        return { key: 'SCAFFOLD', c: sc, r: sr, w: 2, h: 1, stackLevel: 1, valid };
      } else {
        // Jedes weitere Geruest (2x1) muss exakt auf das vorherige Geruest gestapelt werden
        const sc = t.scaffoldC;
        const sr = t.scaffoldR;
        const valid = lvl < maxAllowedLevel;
        return { key: 'SCAFFOLD', c: sc, r: sr, w: 2, h: 1, stackLevel: lvl + 1, valid };
      }
    }

    if (key === 'MASON' || key === 'CRUSHER' || key === 'REFINER') {
      // 3x3 Station komplett oberhalb des Igels platzieren (untere Kante bei Reihe r - 1), damit der Igel nie darin stecken bleibt
      const sc = Math.max(0, Math.min(COLS - 3, targetC - 1));
      const sr = r - 3;
      let valid = sr >= 2 && sr <= ROWS - 3;
      if (valid) {
        for (let rr = sr; rr < sr + 3; rr++) {
          for (let cc = sc; cc < sc + 3; cc++) {
            if (this.isCellOccupiedByStructure(rr, cc) || Game.Pathfinding.isMineZoneCell(rr, cc)) {
              valid = false;
            }
          }
        }
        // Zusaetzliche Sicherheitspruefung, dass die Kollisionsbox des Gebaeudes nicht den Igel ueberlappt
        const bCx = GX + (sc + 1.5) * TILE;
        const bCy = GY + (sr + 1.5) * TILE;
        if (wx > bCx - 14 && wx < bCx + 14 && wy > bCy - 26 && wy < bCy + 26) {
          valid = false;
        }
      }
      return { key, c: sc, r: sr, w: 3, h: 3, dir: Game.State.data.buildDir || 'RIGHT', valid };
    }

    return null;
  },

  popPaidCost(itemKey) {
    const s = Game.State.data;
    const list = s.inventoryCosts && s.inventoryCosts[itemKey];
    if (Array.isArray(list) && list.length > 0) {
      return Number(list.shift()) || Game.Config.BUILD_ITEMS[itemKey].baseCost;
    }
    return Game.Config.BUILD_ITEMS[itemKey].baseCost;
  },

  placeSelectedInventoryItem() {
    const s = Game.State.data;
    const preview = this.getBuildPreview(s.player.wx, s.player.wy);
    if (!preview || !preview.valid) return false;

    const key = preview.key;
    if ((s.inventory[key] || 0) <= 0) return false;
    const paidCost = this.popPaidCost(key);

    if (key === 'PATH') {
      s.grid[preview.r][preview.c] = Game.Config.TILES.PATH;
      if (!s.pathCosts) s.pathCosts = {};
      s.pathCosts[`${preview.r},${preview.c}`] = paidCost;
      s.inventory.PATH--;
      this.syncHotbarSlots();
      Game.Audio.beep(320, 0.05);
      Game.HUD.renderHotbar();
      return true;
    }

    if (key === 'CRATE') {
      s.crates.push({
        id: s.nextCrateId++,
        c: preview.c,
        r: preview.r,
        capacity: Game.Config.CRATE_DEFAULT_CAPACITY,
        items: [],
        paidCost,
        upgrades: { amount: 0 }
      });
      this.invalidateLookupCache();
      s.inventory.CRATE--;
      this.syncHotbarSlots();
      Game.Audio.beep(380, 0.06);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'CONVEYOR' || key === 'CONVEYOR_CROSS' || key === 'CONVEYOR_SORTER') {
      // Uebernimmt das Upgrade-Level der zusammenhaengenden Kette an dieser Stelle (oder 0 falls alleinstehend)
      const inheritedSpeedLvl = this.getAdjacentConveyorChainLevel(preview.r, preview.c);
      const outDir = preview.dir || 'RIGHT';
      const oppositeMap = { RIGHT: 'LEFT', LEFT: 'RIGHT', UP: 'DOWN', DOWN: 'UP' };
      const inDir = oppositeMap[outDir] || 'LEFT';

      const newConv = {
        id: s.nextConveyorId++,
        kind: key,
        c: preview.c,
        r: preview.r,
        dir: outDir,
        item: null,
        progress: 0,
        paidCost,
        speedLvl: inheritedSpeedLvl
      };

      if (key === 'CONVEYOR_CROSS' || key === 'CONVEYOR_SORTER') {
        newConv.ports = { UP: 'NONE', RIGHT: 'NONE', DOWN: 'NONE', LEFT: 'NONE' };
        newConv.ports[inDir] = 'IN';
        newConv.ports[outDir] = 'OUT';
        newConv.fromDir = inDir;
        newConv.toDir = outDir;
        newConv.inIdx = 0;
        newConv.outIdx = 0;
      }

      if (key === 'CONVEYOR_SORTER') {
        newConv.filters = {
          UP:    { mode: 'ALLOW', items: [] },
          RIGHT: { mode: 'ALLOW', items: [] },
          DOWN:  { mode: 'ALLOW', items: [] },
          LEFT:  { mode: 'ALLOW', items: [] }
        };
      }

      s.conveyors.push(newConv);
      this.invalidateLookupCache();

      // Falls zwei Ketten durch das neue Band verbunden werden, gleicht sich die Kette auf das Level an
      if (inheritedSpeedLvl > 0) {
        const chain = this.getConnectedConveyorChain(newConv);
        for (const item of chain) {
          if ((item.speedLvl || 0) < inheritedSpeedLvl) {
            item.speedLvl = inheritedSpeedLvl;
          }
        }
      }

      this.invalidateLookupCache();
      s.inventory[key]--;
      this.syncHotbarSlots();
      Game.Audio.beep(440, 0.06);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'SCAFFOLD') {
      const t = s.tower;
      const currentLvl = t.scaffoldLevel || 0;
      if (currentLvl === 0) {
        t.scaffoldC = preview.c;
        t.scaffoldR = preview.r;
        for (let cc = preview.c; cc < preview.c + 2; cc++) {
          s.grid[preview.r][cc] = Game.Config.TILES.GRASS;
          if (s.pathCosts) delete s.pathCosts[`${preview.r},${cc}`];
        }
      }
      t.scaffoldLevel = currentLvl + 1;
      s.inventory.SCAFFOLD--;
      this.syncHotbarSlots();

      const { GX, GY, TILE } = Game.Config;
      const wx = GX + (t.scaffoldC + 1) * TILE;
      const wy = GY + (t.scaffoldR + 0.5) * TILE;
      Game.Entities.spawnDust(wx, wy, 10 + t.scaffoldLevel * 12, '#ffb74d');
      s.popups.push({ wx, wy, wz: 24 + t.scaffoldLevel * 12, text: `GERÜST STUFE ${t.scaffoldLevel}`, life: 1.0 });

      Game.Audio.beep(460, 0.08, 'triangle');
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    if (key === 'PULLEY' || key === 'JIB_CRANE' || key === 'FREIGHT_LIFT') {
      const def = Game.Config.BUILD_ITEMS[key];
      s.tower.hoistStage = def.hoistStage;
      s.tower.hoistSpeedLvl = 0;
      s.inventory[key]--;
      this.syncHotbarSlots();

      const stageDef = Game.Economy.getHoistStageDef(def.hoistStage);
      Game.Entities.spawnDust(774, 275, 28, '#ffd54f');
      s.popups.push({ wx: 774, wy: 275, wz: 42, text: `${stageDef.shortName} MONTIERT!`, life: 1.2 });
      Game.Audio.beep(660, 0.12, 'sine');
      Game.HUD.renderHotbar();
      Game.HUD.renderBuildModal();
      Game.Storage.save();
      return true;
    }

    if (key === 'MASON' || key === 'CRUSHER' || key === 'REFINER') {
      for (let rr = preview.r; rr < preview.r + 3; rr++) {
        for (let cc = preview.c; cc < preview.c + 3; cc++) {
          s.grid[rr][cc] = Game.Config.TILES.GRASS;
          if (s.pathCosts) delete s.pathCosts[`${rr},${cc}`];
        }
      }
      const stDir = preview.dir || Game.State.data.buildDir || 'RIGHT';
      if (key === 'MASON') {
        s.masonStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          dir: stDir,
          rawInput: 0,
          cutStored: 0,
          max: 25,
          progress: 0,
          paidCost,
          upgrades: { speed: 0, amount: 0 }
        });
      } else if (key === 'CRUSHER') {
        s.crusherStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          dir: stDir,
          oreQueue: [],
          dustStored: [],
          max: 20,
          progress: 0,
          paidCost,
          upgrades: { speed: 0, amount: 0 }
        });
      } else if (key === 'REFINER') {
        s.refinerStations.push({
          id: s.nextStationId++,
          c: preview.c,
          r: preview.r,
          dir: stDir,
          stoneInput: 0,
          dustQueue: [],
          refinedStored: [],
          max: 25,
          progress: 0,
          paidCost,
          upgrades: { speed: 0, amount: 0 }
        });
      }
      s.inventory[key]--;
      this.syncHotbarSlots();
      Game.Audio.beep(420, 0.08);
      Game.HUD.renderHotbar();
      Game.Storage.save();
      return true;
    }

    return false;
  },

  // Ermittelt ein upgradebares Gebaeude / Kiste / Foerderband / Mine / Hebewerk an einem Weltpunkt (wx, wy)
  getUpgradeableAtPoint(wx, wy) {
    const s = Game.State.data;
    const { GX, GY, TILE, COLS, ROWS } = Game.Config;

    // 0. Ablagezone / Baugruppe vor dem Turm -> Vertikal-Logistik (Hebewerk)
    if (wx >= 742 && wx <= 812 && wy >= 170 && wy <= 385) {
      const stageDef = Game.Economy.getHoistStageDef(s.tower.hoistStage || 0);
      return {
        kind: 'HOIST',
        ref: s.tower,
        label: `Hebewerk: ${stageDef.name}`,
        bounds: { x1: 750, y1: 178, w: 48, h: 198, isWorldRect: true }
      };
    }

    // 1. Steinbruch links (wx < 155)
    if (wx >= 5 && wx <= 155 && wy >= 35 && wy <= 550) {
      return {
        kind: 'QUARRY',
        ref: s.quarry,
        label: 'Steinbruch',
        bounds: { x1: 10, y1: 45, w: 68, h: 495, isWorldRect: true }
      };
    }

    // 2. Freigeschaltete Erz-Minen oben
    const mine = this.getMineAt(wx, wy, 10);
    if (mine && mine.state && mine.state.unlocked) {
      return {
        kind: 'MINE',
        mineKey: mine.key,
        ref: mine.state,
        label: mine.def.name,
        bounds: { x1: mine.def.wx, y1: mine.def.wy, w: 75, h: 32, isWorldRect: true }
      };
    }

    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;

    // 3. Alle 3x3 Steinmetz-Stationen (inkl. Start-Station)
    for (let i = 0; i < s.masonStations.length; i++) {
      const st = s.masonStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        return {
          kind: 'MASON',
          ref: st,
          label: `Steinmetz-Station #${st.id}`,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3
        };
      }
    }

    // 4. Alle 3x3 Zerkleinerungsstationen
    for (let i = 0; i < s.crusherStations.length; i++) {
      const st = s.crusherStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        return {
          kind: 'CRUSHER',
          ref: st,
          label: `Zerkleinerungsstation #${st.id}`,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3
        };
      }
    }

    // 5. Alle 3x3 Veredlungsstationen
    for (let i = 0; i < s.refinerStations.length; i++) {
      const st = s.refinerStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        return {
          kind: 'REFINER',
          ref: st,
          label: `Veredlungsstation #${st.id}`,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3
        };
      }
    }

    // 6. 1x1 Lagerkiste
    const cr = this.getCrateAtCell(r, c);
    if (cr) {
      return {
        kind: 'CRATE',
        ref: cr,
        label: `Lagerkiste #${cr.id}`,
        c: cr.c,
        r: cr.r,
        w: 1,
        h: 1
      };
    }

    // 7. 1x1 Foerderband / Kreuzung / Sortierer (verbessert die gesamte zusammenhaengende Kette)
    const cv = this.getConveyorAtCell(r, c);
    if (cv) {
      const chain = this.getConnectedConveyorChain(cv);
      let label = `Förderband-Kette (${chain.length} Bänder)`;
      if (cv.kind === 'CONVEYOR_CROSS') label = `Förderband-Kreuzung #${cv.id}`;
      if (cv.kind === 'CONVEYOR_SORTER') label = `Sortier-Kreuzung #${cv.id}`;
      return {
        kind: 'CONVEYOR',
        subKind: cv.kind || 'CONVEYOR',
        ref: cv,
        chain,
        label,
        c: cv.c,
        r: cv.r,
        w: 1,
        h: 1
      };
    }

    return null;
  },

  // Prueft, auf welches upgradebare Gebaeude / Objekt der Igel gerade guckt
  getLookedAtUpgradeable() {
    const s = Game.State.data;
    if (s.inspectedTarget && typeof s.inspectedTarget.wx === 'number') {
      const hit = this.getUpgradeableAtPoint(s.inspectedTarget.wx, s.inspectedTarget.wy);
      if (hit) return hit;
    }

    const p = s.player;
    const dir = p.dir || 1;
    const frontHit = this.getUpgradeableAtPoint(p.wx + dir * 22, p.wy);
    if (frontHit) return frontHit;

    return this.getUpgradeableAtPoint(p.wx, p.wy);
  },

  getUpgradeTargetStatLevel(target, statKey) {
    if (!target || !target.ref) return 0;
    if (target.kind === 'HOIST') {
      return Math.max(0, Math.min(Game.Config.UPGRADE_MAX_LVL, Number(target.ref.hoistSpeedLvl) || 0));
    }
    if (target.kind === 'CONVEYOR') {
      return Math.max(0, Math.min(Game.Config.UPGRADE_MAX_LVL, Number(target.ref.speedLvl) || 0));
    }
    const upgs = target.ref.upgrades || {};
    return Math.max(0, Math.min(Game.Config.UPGRADE_MAX_LVL, Number(upgs[statKey]) || 0));
  },

  getUpgradeTargetWorldCenter(target) {
    if (!target) return null;
    const { GX, GY, TILE } = Game.Config;
    if (target.bounds && target.bounds.isWorldRect) {
      return {
        wx: target.bounds.x1 + target.bounds.w / 2,
        wy: target.bounds.y1 + target.bounds.h / 2
      };
    }
    if (typeof target.c === 'number' && typeof target.r === 'number') {
      return {
        wx: GX + (target.c + (target.w || 1) / 2) * TILE,
        wy: GY + (target.r + (target.h || 1) / 2) * TILE
      };
    }
    return null;
  },

  // Nimmt ein Foerderband / eine Kreuzung aus der Kette ins Inventar auf -> verliert Upgrades!
  pickupConveyorToInventory(cv) {
    const s = Game.State.data;
    if (!cv) return false;
    const idx = s.conveyors.findIndex(item => item.id === cv.id);
    if (idx === -1) return false;

    const removed = s.conveyors[idx];
    const itemKey = (removed.kind === 'CONVEYOR_CROSS' || removed.kind === 'CONVEYOR_SORTER') ? removed.kind : 'CONVEYOR';
    this.handleConveyorRemovedFromChain(removed);
    s.conveyors.splice(idx, 1);
    this.invalidateLookupCache();

    s.inventory[itemKey] = (s.inventory[itemKey] || 0) + 1;
    if (!Array.isArray(s.inventoryCosts[itemKey])) s.inventoryCosts[itemKey] = [];
    s.inventoryCosts[itemKey].push(removed.paidCost || Game.Config.BUILD_ITEMS[itemKey].baseCost);

    this.syncHotbarSlots();
    const bandSlot = s.hotbarSlots.indexOf(itemKey);
    if (bandSlot !== -1) s.selectedHotbarSlot = bandSlot + 1;

    s.inspectedTarget = null;
    Game.Audio.beep(360, 0.06);
    Game.HUD.renderHotbar();
    Game.HUD.closeUpgradeModal();
    Game.Storage.save();
    return true;
  },

  // Ermittelt ein verkaufbares Gebaeude / Element an einer bestimmten Rasterzelle (r, c)
  getSellableAtCell(r, c) {
    const s = Game.State.data;
    const { COLS, ROWS, TILES, BUILD_ITEMS } = Game.Config;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;

    // 1. 3x3 Steinmetz-Station
    for (let i = 0; i < s.masonStations.length; i++) {
      const st = s.masonStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.MASON.baseCost;
        return {
          type: 'MASON',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 2. 3x3 Zerkleinerungsstation
    for (let i = 0; i < s.crusherStations.length; i++) {
      const st = s.crusherStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.CRUSHER.baseCost;
        return {
          type: 'CRUSHER',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 3. 3x3 Veredlungsstation
    for (let i = 0; i < s.refinerStations.length; i++) {
      const st = s.refinerStations[i];
      if (c >= st.c && c < st.c + 3 && r >= st.r && r < st.r + 3) {
        const paid = st.paidCost || BUILD_ITEMS.REFINER.baseCost;
        return {
          type: 'REFINER',
          index: i,
          c: st.c,
          r: st.r,
          w: 3,
          h: 3,
          refund: Math.max(1, Math.floor(paid / 2))
        };
      }
    }

    // 4. 1x1 Foerderband / Kreuzung / Sortierer
    const cvIdx = s.conveyors.findIndex(cv => cv.r === r && cv.c === c);
    if (cvIdx !== -1) {
      const cv = s.conveyors[cvIdx];
      const itemKey = (cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER') ? cv.kind : 'CONVEYOR';
      const paid = cv.paidCost || BUILD_ITEMS[itemKey].baseCost;
      return {
        type: 'CONVEYOR',
        index: cvIdx,
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    // 5. 1x1 Lagerkiste
    const crIdx = s.crates.findIndex(cr => cr.r === r && cr.c === c);
    if (crIdx !== -1) {
      const cr = s.crates[crIdx];
      const paid = cr.paidCost || BUILD_ITEMS.CRATE.baseCost;
      return {
        type: 'CRATE',
        index: crIdx,
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    // 6. 1x1 Weg-Platte
    if (!Game.Pathfinding.isStationCell(r, c) && s.grid[r][c] === TILES.PATH) {
      const paid = (s.pathCosts && s.pathCosts[`${r},${c}`]) || BUILD_ITEMS.PATH.baseCost;
      return {
        type: 'PATH',
        c,
        r,
        w: 1,
        h: 1,
        refund: Math.max(1, Math.floor(paid / 2))
      };
    }

    return null;
  },

  getLookedAtSellable() {
    const s = Game.State.data;
    const { GX, GY, TILE } = Game.Config;

    if (s.inspectedTarget && typeof s.inspectedTarget.r === 'number' && typeof s.inspectedTarget.c === 'number') {
      const hit = this.getSellableAtCell(s.inspectedTarget.r, s.inspectedTarget.c);
      if (hit) return hit;
    }

    const p = s.player;
    const dir = p.dir || 1;
    const lookC = Math.floor((p.wx + dir * 20 - GX) / TILE);
    const lookR = Math.floor((p.wy - GY) / TILE);
    const frontHit = this.getSellableAtCell(lookR, lookC);
    if (frontHit) return frontHit;

    const curC = Math.floor((p.wx - GX) / TILE);
    const curR = Math.floor((p.wy - GY) / TILE);
    return this.getSellableAtCell(curR, curC);
  },

  sellLookedAtStructure() {
    const s = Game.State.data;
    const target = this.getLookedAtSellable();
    if (!target) return false;

    const { GX, GY, TILE, TILES } = Game.Config;
    const wx = GX + (target.c + target.w / 2) * TILE;
    const wy = GY + (target.r + target.h / 2) * TILE;

    if (target.type === 'MASON') {
      const st = s.masonStations[target.index];
      if (!st) return false;
      s.quarry.rawStored = Math.min(s.quarry.max, s.quarry.rawStored + st.rawInput);
      s.masonStations.splice(target.index, 1);
    } else if (target.type === 'CRUSHER') {
      s.crusherStations.splice(target.index, 1);
    } else if (target.type === 'REFINER') {
      s.refinerStations.splice(target.index, 1);
    } else if (target.type === 'CONVEYOR') {
      const removedCv = s.conveyors[target.index];
      if (removedCv) {
        this.handleConveyorRemovedFromChain(removedCv);
      }
      s.conveyors.splice(target.index, 1);
    } else if (target.type === 'CRATE') {
      s.crates.splice(target.index, 1);
    } else if (target.type === 'PATH') {
      s.grid[target.r][target.c] = TILES.GRASS;
      if (s.pathCosts) delete s.pathCosts[`${target.r},${target.c}`];
    } else {
      return false;
    }

    this.invalidateLookupCache();
    s.inspectedTarget = null;
    s.money += target.refund;
    Game.Entities.spawnDust(wx, wy, 18, '#ffd54f');
    s.popups.push({ wx, wy, wz: 34, text: `+${target.refund} EUR`, life: 1.0 });
    Game.Audio.beep(480, 0.08, 'triangle');
    Game.HUD.renderBuildModal();
    Game.Storage.save();
    return true;
  },

  isInsideTowerArea(wx, wy) {
    const { TX, TY, BS } = Game.Config.TOWER;
    const size = 8 * BS;
    return wx >= TX - 22 && wx <= TX + size - 4 && wy >= TY - 4 && wy <= TY + size - 4;
  },

  getTargetTowerSlot(wx, wy) {
    if (!this.hasRequiredScaffoldForCurrentFloor()) return null;
    const { TX, TY, BS } = Game.Config.TOWER;
    const grid = Game.State.data.tower.grid;
    const gx = Math.floor((wx - TX) / BS);
    const gz = Math.floor((wy - TY) / BS);

    if (gx >= 0 && gx < 8 && gz >= 0 && gz < 8) {
      const idx = gz * 8 + gx;
      if (!grid[idx]) return { idx, gx, gz };
    }

    let best = null;
    let bestDist = 18;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const idx = r * 8 + c;
        if (grid[idx]) continue;
        const cx = TX + c * BS + BS / 2;
        const cy = TY + r * BS + BS / 2;
        const d = Math.hypot(wx - cx, wy - cy);
        if (d < bestDist) {
          bestDist = d;
          best = { idx, gx: c, gz: r };
        }
      }
    }
    return best;
  },

  isBlocked(wx, wy) {
    const inMain = wx >= 85 && wx <= 805 && wy >= 38 && wy <= 545;
    const canClimbTower = this.hasRequiredScaffoldForCurrentFloor();
    const inTower = canClimbTower && this.isInsideTowerArea(wx, wy);
    if (!inMain && !inTower) return true;

    const s = Game.State.data;
    const allStations = [
      ...s.masonStations,
      ...s.crusherStations,
      ...s.refinerStations
    ];
    for (const st of allStations) {
      const b = this.getStationBounds(st);
      if (wx > b.cx - 14 && wx < b.cx + 14 && wy > b.cy - 26 && wy < b.cy + 26) {
        return true;
      }
    }

    return false;
  },

  interactAt(wx, wy, isClick) {
    if (!isClick) return;
    const s = Game.State.data;
    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const c = Math.floor((wx - GX) / TILE);
    const r = Math.floor((wy - GY) / TILE);

    if (Math.abs(wx - s.player.wx) > 4) {
      s.player.dir = wx >= s.player.wx ? 1 : -1;
    }

    const upgHit = this.getUpgradeableAtPoint(wx, wy);
    const sellHit = (c >= 0 && c < COLS && r >= 0 && r < ROWS) ? this.getSellableAtCell(r, c) : null;

    if (upgHit || sellHit) {
      s.inspectedTarget = { wx, wy, r, c };
    } else {
      s.inspectedTarget = null;
    }

    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      const cv = this.getConveyorAtCell(r, c);
      if (cv) {
        if (cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER') {
          Game.Audio.beep(520, 0.04);
          return;
        }
        const idx = this.DIR_ORDER.indexOf(cv.dir);
        cv.dir = this.DIR_ORDER[(idx + 1) % this.DIR_ORDER.length];
        Game.Audio.beep(520, 0.04);
        return;
      }
    }

    if (wx < 145 && wy > 35 && wy < 550) {
      return;
    }
    const mine = this.getMineAt(wx, wy, 6);
    if (mine) {
      if (!mine.state.unlocked) {
        Game.HUD.openResourceModal();
      }
      return;
    }
    if (this.getCrusherAt(wx, wy, 4) || this.getRefinerAt(wx, wy, 4) || this.getMasonAt(wx, wy, 4)) {
      return;
    }
    if (this.isInsideTowerArea(wx, wy)) {
      Game.Entities.placeClick();
      return;
    }
  }
};
