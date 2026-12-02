window.Game = window.Game || {};

Game.Net = {
  METERED_TURN_URL: 'https://igelgame.metered.live/api/v1/turn/credentials?apiKey=d4848105067eefae8ec2d7063773a62f4c30',
  STUN_FALLBACK_SERVERS: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ],

  cachedIceServers: null,
  peer: null,
  conn: null,
  hostSendTimer: null,
  clientInputTimer: null,
  connectTimeout: null,
  isConnecting: false,
  stateSeq: 0,
  lastStateSeq: -1,
  inputSeq: 0,
  lastInputSeq: -1,
  remoteKeys: {},
  netTarget: null,
  gridRev: 0,
  layoutRev: 0,
  lastSentGridRev: -1,
  lastSentLayoutRev: -1,
  lastClientGridRev: -1,
  lastClientLayoutRev: -1,
  lastLayoutSig: '',

  async getPeerConfig() {
    if (!this.cachedIceServers) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(this.METERED_TURN_URL, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const servers = await res.json();
          if (Array.isArray(servers) && servers.length > 0) {
            this.cachedIceServers = [
              { urls: 'stun:stun.l.google.com:19302' },
              ...servers
            ];
          }
        }
      } catch (e) {}
    }
    return {
      pingInterval: 5000,
      config: {
        iceCandidatePoolSize: 6,
        iceServers: this.cachedIceServers || this.STUN_FALLBACK_SERVERS
      }
    };
  },

  cleanupPeer() {
    this.isConnecting = false;
    if (this.hostSendTimer) { clearInterval(this.hostSendTimer); this.hostSendTimer = null; }
    if (this.clientInputTimer) { clearInterval(this.clientInputTimer); this.clientInputTimer = null; }
    if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
    if (this.conn) { try { this.conn.close(); } catch (e) {} this.conn = null; }
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} this.peer = null; }
    this.remoteKeys = {};
    this.netTarget = null;
    const s = Game.State && Game.State.data;
    if (s && s.player2) {
      s.player2.active = false;
    }
  },

  // HOST: Raum eroeffnen und auf Spieler 2 warten
  async startHostSession(code) {
    this.cleanupPeer();
    const statusEl = document.getElementById('startHostStatus');
    const s = Game.State.data;
    if (typeof Peer === 'undefined') {
      if (statusEl) statusEl.textContent = 'PeerJS konnte nicht geladen werden.';
      return;
    }

    s.netMode = 'host';
    s.roomCode = code;
    if (statusEl) statusEl.textContent = 'Hole Relay-Server & öffne Koop-Raum...';

    const peerConfig = await this.getPeerConfig();
    if (s.netMode !== 'host') return;

    const currentPeer = new Peer('htb-' + code, peerConfig);
    this.peer = currentPeer;

    currentPeer.on('open', () => {
      if (this.peer !== currentPeer) return;
      if (statusEl) statusEl.textContent = 'Warte auf Spieler 2 (Code: ' + code + ')...';
    });

    currentPeer.on('disconnected', () => {
      if (this.peer !== currentPeer || currentPeer.destroyed) return;
      if (statusEl) statusEl.textContent = 'Verbindung unterbrochen – verbinde neu...';
      try { currentPeer.reconnect(); } catch (e) {}
    });

    currentPeer.on('error', err => {
      if (this.peer !== currentPeer) return;
      if (err && err.type === 'unavailable-id') {
        const newCode = String(Math.floor(1000 + Math.random() * 9000));
        const codeTxt = document.getElementById('startRoomCode');
        if (codeTxt) codeTxt.textContent = newCode;
        this.startHostSession(newCode);
      } else if (err && err.type === 'network' && !currentPeer.destroyed) {
        try { currentPeer.reconnect(); } catch (e) {}
      } else if (statusEl) {
        statusEl.textContent = 'Fehler: ' + (err.type || err.message || 'Unbekannt');
      }
    });

    currentPeer.on('connection', c => {
      if (this.peer !== currentPeer) return;
      this.conn = c;
      let started = false;
      if (statusEl) statusEl.textContent = 'Spieler 2 verbindet sich...';

      const activateHost = () => {
        if (started || this.peer !== currentPeer) return;
        started = true;
        this.stateSeq = 0;
        this.lastInputSeq = -1;
        this.remoteKeys = {};
        s.netMode = 'host';
        s.player2.active = true;
        s.player2.wx = s.player.wx + 28;
        s.player2.wy = s.player.wy;
        if (Game.StartMenu) Game.StartMenu.close();
        Game.HUD.renderUpgrades();
        Game.HUD.renderHotbar();
        this.sendGameState(true);
        if (this.hostSendTimer) clearInterval(this.hostSendTimer);
        this.hostSendTimer = setInterval(() => this.sendGameState(), 45);
      };

      c.on('data', d => {
        if (!d) return;
        if (!started) activateHost();
        if (d.type === 'input') {
          if (d.seq !== undefined && d.seq <= this.lastInputSeq) return;
          if (d.seq !== undefined) this.lastInputSeq = d.seq;
          this.remoteKeys = d.keys || {};
          if (d.color && s.player2) s.player2.color = d.color;
        } else if (d.type === 'action') {
          this.handleClientAction(d.action);
        }
      });

      c.on('close', () => {
        this.remoteKeys = {};
        if (s.player2) s.player2.active = false;
        Game.Audio.beep(220, 0.08, 'sawtooth');
      });

      if (c.open) activateHost();
      else c.on('open', activateHost);
    });
  },

  // CLIENT: Mit Host-Raum verbinden
  async connectToHost(code) {
    if (this.isConnecting) return;
    const statusEl = document.getElementById('startJoinStatus');
    const s = Game.State.data;
    if (typeof Peer === 'undefined') {
      if (statusEl) statusEl.textContent = 'PeerJS konnte nicht geladen werden.';
      return;
    }

    this.cleanupPeer();
    this.isConnecting = true;
    s.roomCode = code;
    let peerFound = false;
    let clientStarted = false;
    if (statusEl) statusEl.textContent = 'Hole Relay-Server & suche Raum ' + code + '...';

    const peerConfig = await this.getPeerConfig();
    if (!this.isConnecting) return;

    const currentPeer = new Peer(peerConfig);
    this.peer = currentPeer;

    this.connectTimeout = setTimeout(() => {
      if (this.peer === currentPeer && s.netMode !== 'client' && !clientStarted) {
        this.cleanupPeer();
        if (statusEl) {
          statusEl.textContent = peerFound
            ? 'Verbindung fehlgeschlagen (NAT/Relay blockiert). Bitte erneut versuchen.'
            : 'Zeitüberschreitung – Raum ' + code + ' wurde nicht gefunden.';
        }
      }
    }, 25000);

    currentPeer.on('open', () => {
      if (this.peer !== currentPeer) return;
      peerFound = true;
      if (statusEl) statusEl.textContent = 'Raum ' + code + ' gefunden – verbinde...';

      const c = currentPeer.connect('htb-' + code, { reliable: true });
      this.conn = c;

      const activateClient = () => {
        if (clientStarted || this.peer !== currentPeer) return;
        clientStarted = true;
        this.isConnecting = false;
        if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
        const chosenColor = (s.player && s.player.color) || 'blue';
        s.netMode = 'client';
        s.player2.active = true;
        s.player2.color = chosenColor;
        this.lastStateSeq = -1;
        this.inputSeq = 0;
        if (Game.StartMenu) Game.StartMenu.close();
        Game.HUD.renderUpgrades();
        Game.HUD.renderHotbar();
        this.sendClientInputs();
        if (this.clientInputTimer) clearInterval(this.clientInputTimer);
        this.clientInputTimer = setInterval(() => this.sendClientInputs(), 45);
      };

      c.on('data', d => {
        if (!d) return;
        if (!clientStarted) activateClient();
        if (d.type === 'state') {
          this.applyClientState(d.state);
        }
      });

      c.on('close', () => {
        if (this.peer !== currentPeer) return;
        this.isConnecting = false;
        if (this.clientInputTimer) { clearInterval(this.clientInputTimer); this.clientInputTimer = null; }
        if (s.netMode === 'client') {
          s.netMode = 'local';
          if (Game.StartMenu) {
            Game.StartMenu.open();
            Game.StartMenu.showPanel('join');
            if (statusEl) statusEl.textContent = 'Verbindung zum Host getrennt.';
          }
        }
      });

      c.on('error', err => {
        if (this.peer !== currentPeer) return;
        this.isConnecting = false;
        if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
        if (statusEl) statusEl.textContent = 'Verbindungsfehler: ' + (err.type || err.message || 'Unbekannt');
      });

      if (c.open) activateClient();
      else c.on('open', activateClient);
    });

    currentPeer.on('error', err => {
      if (this.peer !== currentPeer) return;
      this.isConnecting = false;
      if (this.connectTimeout) { clearTimeout(this.connectTimeout); this.connectTimeout = null; }
      if (statusEl) {
        statusEl.textContent = err && err.type === 'peer-unavailable'
          ? 'Raum ' + code + ' existiert nicht (Host muss offen bleiben).'
          : 'Verbindung fehlgeschlagen (' + (err.type || 'Fehler') + ').';
      }
    });
  },

  sendClientInputs() {
    const s = Game.State.data;
    if (!s || s.netMode !== 'client' || !this.conn || !this.conn.open) return;
    this.inputSeq++;
    const k = Game.Input ? Game.Input.keys : {};
    const filteredKeys = {
      ArrowLeft: !!(k['ArrowLeft'] || k['a'] || k['A']),
      ArrowRight: !!(k['ArrowRight'] || k['d'] || k['D']),
      ArrowUp: !!(k['ArrowUp'] || k['w'] || k['W']),
      ArrowDown: !!(k['ArrowDown'] || k['s'] || k['S'])
    };
    try {
      this.conn.send({
        type: 'input',
        seq: this.inputSeq,
        keys: filteredKeys,
        color: (s.player2 && s.player2.color) || 'blue'
      });
    } catch (e) {}
  },

  sendAction(action) {
    const s = Game.State.data;
    if (!s || s.netMode !== 'client' || !this.conn || !this.conn.open) return;
    try {
      this.conn.send({ type: 'action', action });
    } catch (e) {}
  },

  // HOST: Fuehrt Aktionen von Spieler 2 autoritativ aus
  handleClientAction(act) {
    if (!act || !act.type) return;
    const s = Game.State.data;
    const p2 = s.player2;
    if (!p2 || !p2.active) return;

    switch (act.type) {
      case 'setColor':
        if (typeof act.color === 'string') p2.color = act.color;
        break;
      case 'selectHotbarSlot':
        if (typeof act.slot === 'number' && act.slot >= 0 && act.slot < Game.Config.HOTBAR_SLOTS) {
          p2.selectedHotbarSlot = act.slot;
        }
        break;
      case 'rotateBuildDir':
        Game.World.rotateBuildDir();
        break;
      case 'placeClick':
        Game.Entities.placeClick(p2);
        break;
      case 'interactAt':
        if (typeof act.wx === 'number' && typeof act.wy === 'number') {
          Game.World.interactAt(act.wx, act.wy, !!act.isClick);
        }
        break;
      case 'buyPersonalUpgrade': {
        const u = p2.upgrades && p2.upgrades[act.key];
        if (u && s.money >= u.cost) {
          s.money -= u.cost;
          u.lvl++;
          u.cost = Math.round(u.cost * u.mult);
          Game.Audio.beep(520, 0.06, 'triangle');
        }
        break;
      }
      case 'unlockMine':
        if (act.key) Game.Economy.unlockMine(act.key);
        break;
      case 'buyBuildItem':
        if (act.key) {
          Game.Economy.buyBuildItem(act.key);
          // Item auch in P2-Hotbar verfuegbar machen, falls dort noch Platz ist
          if (Array.isArray(p2.hotbarSlots) && !p2.hotbarSlots.includes(act.key)) {
            const emptyIdx = p2.hotbarSlots.findIndex(k => !k || (s.inventory[k] || 0) <= 0);
            if (emptyIdx !== -1) p2.hotbarSlots[emptyIdx] = act.key;
          }
        }
        break;
      case 'hireHelper':
        Game.Economy.hireHelper();
        break;
      case 'setHelperRole':
        if (act.id && act.role) Game.Economy.setHelperRole(act.id, act.role);
        break;
      case 'upgradeHelperStat':
        if (act.id && act.statKey) Game.Economy.upgradeHelperStat(act.id, act.statKey);
        break;
      case 'upgradeHoistStage':
        Game.Economy.upgradeHoistStage();
        break;
      case 'upgradeBuildingTarget': {
        const target = this.resolveTarget(act.kind, act.id, act.key);
        if (target && act.statKey) Game.Economy.upgradeBuildingTarget(target, act.statKey);
        break;
      }
      case 'rotateStation': {
        const target = this.resolveTarget(act.kind, act.id);
        if (target && target.ref) Game.Economy.rotateStation(target.ref);
        break;
      }
      case 'cycleJunctionPort': {
        const cv = s.conveyors.find(c => c.id === act.id);
        if (cv && act.dir) Game.Economy.cycleJunctionPort(cv, act.dir);
        break;
      }
      case 'toggleSorterFilterMode': {
        const cv = s.conveyors.find(c => c.id === act.id);
        if (cv && act.dir) Game.Economy.toggleSorterFilterMode(cv, act.dir);
        break;
      }
      case 'toggleSorterFilterMaterial': {
        const cv = s.conveyors.find(c => c.id === act.id);
        if (cv && act.dir && act.mat) Game.Economy.toggleSorterFilterMaterial(cv, act.dir, act.mat);
        break;
      }
      case 'pickupConveyor': {
        const cv = s.conveyors.find(c => c.id === act.id);
        if (cv) Game.World.pickupConveyorToInventory(cv);
        break;
      }
      case 'sellTarget': {
        const target = this.resolveTarget(act.kind, act.id, null, act.r, act.c);
        if (target) {
          const prevInspected = s.inspectedTarget;
          s.inspectedTarget = target;
          Game.World.sellLookedAtStructure();
          s.inspectedTarget = prevInspected;
        }
        break;
      }
      case 'resetGame':
        Game.Storage.clear();
        break;
    }
    this.sendGameState(true);
  },

  resolveTarget(kind, id, key, r, c) {
    const s = Game.State.data;
    if (kind === 'QUARRY') return { kind: 'QUARRY', ref: s.quarry };
    if (kind === 'HOIST') return { kind: 'HOIST', ref: s.tower };
    if (kind === 'MINE' && key && s.mines[key]) return { kind: 'MINE', key, ref: s.mines[key] };
    if (kind === 'MASON') {
      const ref = s.masonStations.find(st => st.id === id);
      return ref ? { kind: 'MASON', ref } : null;
    }
    if (kind === 'CRUSHER') {
      const ref = s.crusherStations.find(st => st.id === id);
      return ref ? { kind: 'CRUSHER', ref } : null;
    }
    if (kind === 'REFINER') {
      const ref = s.refinerStations.find(st => st.id === id);
      return ref ? { kind: 'REFINER', ref } : null;
    }
    if (kind === 'CRATE') {
      const ref = s.crates.find(cr => cr.id === id);
      return ref ? { kind: 'CRATE', ref } : null;
    }
    if (kind === 'CONVEYOR') {
      const ref = s.conveyors.find(cv => cv.id === id);
      return ref ? { kind: 'CONVEYOR', ref, chain: Game.World.getConnectedConveyorChain(ref) } : null;
    }
    if (kind === 'PATH' && typeof r === 'number' && typeof c === 'number') {
      return { kind: 'PATH', r, c };
    }
    return null;
  },

  computeLayoutSignature(s) {
    return `${s.masonStations.length}|${s.crusherStations.length}|${s.refinerStations.length}|${s.crates.length}|${s.conveyors.length}|${s.buildDir}|${s.tower.scaffoldLevel}|${s.tower.hoistStage}`;
  },

  sendGameState(forceFull = false) {
    const s = Game.State.data;
    if (!s || s.netMode !== 'host' || !this.conn || !this.conn.open) return;
    this.stateSeq++;

    const sig = this.computeLayoutSignature(s);
    if (sig !== this.lastLayoutSig) {
      this.lastLayoutSig = sig;
      this.layoutRev++;
      s._convRev = (s._convRev || 0) + 1;
    }
    const gridSum = s.grid ? s.grid.reduce((acc, row) => acc + row.reduce((a, v) => a + (v === 'PATH' ? 1 : 0), 0), 0) : 0;
    if (this._lastGridSum !== gridSum) {
      this._lastGridSum = gridSum;
      this.gridRev++;
    }

    const sendGrid = forceFull || this.lastSentGridRev !== this.gridRev;
    const sendLayout = forceFull || this.lastSentLayoutRev !== this.layoutRev;
    if (sendGrid) this.lastSentGridRev = this.gridRev;
    if (sendLayout) this.lastSentLayoutRev = this.layoutRev;

    try {
      const syncState = {
        gridRev: this.gridRev,
        layoutRev: this.layoutRev,
        money: s.money,
        floor: s.floor,
        placedInFloor: s.placedInFloor,
        totalBlocksPlaced: s.totalBlocksPlaced,
        taskIndex: s.taskIndex,
        quarry: s.quarry,
        mines: s.mines,
        masonStations: s.masonStations,
        crusherStations: s.crusherStations,
        refinerStations: s.refinerStations,
        crates: s.crates,
        conveyors: s.conveyors.map(cv => ({
          id: cv.id, kind: cv.kind, c: cv.c, r: cv.r, dir: cv.dir,
          ports: cv.ports, filters: cv.filters, item: cv.item,
          progress: cv.progress, speedLvl: cv.speedLvl, fromDir: cv.fromDir, toDir: cv.toDir
        })),
        buildDir: s.buildDir,
        buildShopCosts: s.buildShopCosts,
        inventory: s.inventory,
        tower: s.tower,
        player: s.player,
        player2: s.player2,
        helperHireCost: s.helperHireCost,
        workers: s.workers,
        upgrades: s.upgrades
      };
      if (sendGrid) syncState.grid = s.grid;

      this.conn.send({
        type: 'state',
        seq: this.stateSeq,
        state: syncState
      });
    } catch (e) {}
  },

  applyClientState(remote) {
    if (!remote) return;
    const s = Game.State.data;
    const prevFloor = s.floor;
    const prevPlaced = s.placedInFloor;

    this.netTarget = {
      p1x: remote.player.wx,
      p1y: remote.player.wy,
      p2x: remote.player2.wx,
      p2y: remote.player2.wy
    };

    const curP1x = s.player.wx;
    const curP1y = s.player.wy;
    const curP2x = s.player2.wx;
    const curP2y = s.player2.wy;

    const layoutChanged = remote.layoutRev !== undefined && remote.layoutRev !== this.lastClientLayoutRev;
    const gridChanged = remote.grid && remote.gridRev !== this.lastClientGridRev;

    if (layoutChanged) this.lastClientLayoutRev = remote.layoutRev;
    if (gridChanged) this.lastClientGridRev = remote.gridRev;

    Object.assign(s, remote);
    s.netMode = 'client';

    if (Math.hypot(remote.player.wx - curP1x, remote.player.wy - curP1y) < 120) {
      s.player.wx = curP1x;
      s.player.wy = curP1y;
    }
    if (Math.hypot(remote.player2.wx - curP2x, remote.player2.wy - curP2y) < 120) {
      s.player2.wx = curP2x;
      s.player2.wy = curP2y;
    }

    // Lookup-Cache und Terrain-Canvas nur noch bei echten Aenderungen invalidieren (kein JSON.stringify mehr!)
    if (layoutChanged && Game.World && typeof Game.World.invalidateLookupCache === 'function') {
      Game.World.invalidateLookupCache();
    }
    if (gridChanged && Game.TerrainRenderer) {
      Game.TerrainRenderer._cacheDirty = true;
    }
    if (s.floor !== prevFloor || s.placedInFloor !== prevPlaced) {
      Game.Audio.beep(440, 0.05, 'triangle');
    }
  },

  interpolateClient(dt) {
    const s = Game.State.data;
    if (!this.netTarget || !s) return;
    const alpha = Math.min(1, dt * 18);
    s.player.wx += (this.netTarget.p1x - s.player.wx) * alpha;
    s.player.wy += (this.netTarget.p1y - s.player.wy) * alpha;
    if (s.player2) {
      s.player2.wx += (this.netTarget.p2x - s.player2.wx) * alpha;
      s.player2.wy += (this.netTarget.p2y - s.player2.wy) * alpha;
    }
  }
};

// Auf Mobilgeraeten WebSocket-Verbindung beim Tab-Wechsel wiederherstellen
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Game.Net && Game.Net.peer && !Game.Net.peer.destroyed && Game.Net.peer.disconnected) {
    try { Game.Net.peer.reconnect(); } catch (e) {}
  }
});
