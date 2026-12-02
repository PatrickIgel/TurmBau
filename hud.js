window.Game = window.Game || {};

Game.HUD = {
  timer: 0,
  helperTab: 'HIRE',
  selectedHelperId: null,
  incomeEvents: [],
  incomeWindowStart: performance.now(),
  _lastHudCache: {},

  recordIncome(amount) {
    if (!amount || amount <= 0) return;
    const now = performance.now();
    this.incomeEvents.push({ t: now, amount });
    const cutoff = now - 60000;
    while (this.incomeEvents.length > 0 && this.incomeEvents[0].t < cutoff) {
      this.incomeEvents.shift();
    }
  },

  resetIncomeTracker() {
    this.incomeEvents = [];
    this.incomeWindowStart = performance.now();
  },

  getAverageIncomePerMinute() {
    const now = performance.now();
    const cutoff = now - 60000;
    while (this.incomeEvents.length > 0 && this.incomeEvents[0].t < cutoff) {
      this.incomeEvents.shift();
    }
    if (this.incomeEvents.length === 0) return 0;
    const total = this.incomeEvents.reduce((sum, ev) => sum + ev.amount, 0);
    const elapsedSec = Math.min(60, Math.max(10, (now - this.incomeWindowStart) / 1000));
    return (total / elapsedSec) * 60;
  },

  closeAllModals() {
    this.closeSettingsModal();
    this.closeHelperModal();
    this.closeBuildModal();
    this.closeResourceModal();
    this.closeUpgradeModal();
  },

  openUpgradeModal() {
    const target = Game.World.getLookedAtUpgradeable();
    if (!target) return;
    this.closeAllModals();
    Game.State.data.activeUpgradeModalTarget = target;
    document.getElementById('upgradeModal').classList.remove('hidden');
    this.renderUpgradeModal();
  },

  closeUpgradeModal() {
    const el = document.getElementById('upgradeModal');
    if (el) el.classList.add('hidden');
    if (Game.State.data) {
      Game.State.data.activeUpgradeModalTarget = null;
    }
  },

  renderUpgradeModal() {
    const s = Game.State.data;
    const body = document.getElementById('upgradeModalBody');
    const titleEl = document.getElementById('upgradeModalTitle');
    if (!body || !titleEl) return;

    const target = s.activeUpgradeModalTarget || Game.World.getLookedAtUpgradeable();
    if (!target) {
      this.closeUpgradeModal();
      return;
    }

    // Falls Foerderband-Kette / Kreuzung / Sortierer, aktiven Stand neu berechnen
    if (target.kind === 'CONVEYOR' && target.ref) {
      target.chain = Game.World.getConnectedConveyorChain(target.ref);
      if (target.ref.kind === 'CONVEYOR_CROSS') {
        target.label = `Förderband-Kreuzung #${target.ref.id}`;
      } else if (target.ref.kind === 'CONVEYOR_SORTER') {
        target.label = `Sortier-Kreuzung #${target.ref.id}`;
      } else {
        target.label = `Förderband-Kette (${target.chain.length} Bänder)`;
      }
    }
    if ((target.kind === 'MASON' || target.kind === 'CRUSHER' || target.kind === 'REFINER') && target.ref) {
      const ports = Game.World.getStationPorts(target.ref);
      const sideNames = { LEFT: 'LINKS', RIGHT: 'RECHTS', UP: 'OBEN', DOWN: 'UNTEN' };
      const portBox = document.createElement('div');
      portBox.className = 'junction-config-box';
      portBox.innerHTML = `
        <div class="junction-config-title">Station-Anschlüsse (Förderband-Ports)</div>
        <div class="junction-config-sub"><strong>EINGANG (IN):</strong> ${sideNames[ports.inSide]} (grüner Pfeil) &nbsp;|&nbsp; <strong>AUSGANG (OUT):</strong> ${sideNames[ports.outSide]} (gelber Pfeil). Förderbänder können direkt an beide Ports angeschlossen werden.</div>
      `;
      const rotBtn = document.createElement('button');
      rotBtn.className = 'shop-buy-btn';
      rotBtn.style.marginTop = '6px';
      rotBtn.textContent = 'STATION UM 90° DREHEN';
      rotBtn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'rotateStation', kind: target.kind, id: target.ref.id }) : Game.Economy.rotateStation(target.ref);
      portBox.appendChild(rotBtn);
      body.appendChild(portBox);
    }

    if (target.kind === 'HOIST') {
      const stDef = Game.Economy.getHoistStageDef(s.tower.hoistStage || 0);
      target.label = `Hebewerk: ${stDef.name}`;
    }

    const def = Game.Config.BUILDING_UPGRADES[target.kind];
    if (!def) return;

    titleEl.textContent = `${target.label.toUpperCase()} — UPGRADES (MAX. ST. 3)`;
    body.innerHTML = '';

    if (target.kind === 'CONVEYOR') {
      const cv = target.ref;
      const isCross = cv && (cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER');
      const isSorter = cv && cv.kind === 'CONVEYOR_SORTER';

      if (isCross) {
        const portPanel = document.createElement('div');
        portPanel.className = 'junction-config-box';
        const dirLabels = [
          { key: 'UP',    name: '↑ OBEN' },
          { key: 'RIGHT', name: '→ RECHTS' },
          { key: 'DOWN',  name: '↓ UNTEN' },
          { key: 'LEFT',  name: '← LINKS' }
        ];
        const modeMeta = {
          NONE: { text: 'KEINER (GESPERRT)', cls: 'port-none' },
          IN:   { text: 'EINGANG (IN)',      cls: 'port-in' },
          OUT:  { text: 'AUSGANG (OUT)',     cls: 'port-out' }
        };

        portPanel.innerHTML = `
          <div class="junction-config-title">Abzweig-Steuerung (4 Richtungen)</div>
          <div class="junction-config-sub">Klicke auf eine Richtung, um zwischen <strong>Keiner</strong>, <strong>Eingang</strong> und <strong>Ausgang</strong> zu wechseln.</div>
        `;

        const portGrid = document.createElement('div');
        portGrid.className = 'junction-port-grid';
        for (const d of dirLabels) {
          const curMode = (cv.ports && cv.ports[d.key]) || 'NONE';
          const meta = modeMeta[curMode] || modeMeta.NONE;
          const btn = document.createElement('button');
          btn.className = `junction-port-btn ${meta.cls}`;
          btn.innerHTML = `<span>${d.name}</span><strong>${meta.text}</strong>`;
          btn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'cycleJunctionPort', id: cv.id, dir: d.key }) : Game.Economy.cycleJunctionPort(cv, d.key);
          portGrid.appendChild(btn);
        }
        portPanel.appendChild(portGrid);
        body.appendChild(portPanel);

        if (isSorter) {
          const sorterPanel = document.createElement('div');
          sorterPanel.className = 'junction-config-box sorter-box';
          sorterPanel.innerHTML = `
            <div class="junction-config-title">Sortier- & Filter-Optionen</div>
            <div class="junction-config-sub">Lege pro aktivem Abzweig fest, welche Rohstoffe dort gelenkt (<strong>NUR DIESE</strong>) oder blockiert (<strong>NICHT DIESE</strong>) werden. Ohne Auswahl werden alle Materialien durchgelassen.</div>
          `;

          const activeDirs = dirLabels.filter(d => ((cv.ports && cv.ports[d.key]) || 'NONE') !== 'NONE');
          if (activeDirs.length === 0) {
            const emptyHint = document.createElement('div');
            emptyHint.className = 'junction-config-sub';
            emptyHint.textContent = 'Aktiviere oben zuerst mindestens einen Eingang oder Ausgang.';
            sorterPanel.appendChild(emptyHint);
          } else {
            for (const d of activeDirs) {
              const pMode = cv.ports[d.key];
              const fObj = (cv.filters && cv.filters[d.key]) || { mode: 'ALLOW', items: [] };
              const row = document.createElement('div');
              row.className = 'sorter-dir-row';

              const head = document.createElement('div');
              head.className = 'sorter-dir-head';
              head.innerHTML = `<span><strong>${d.name}</strong> (${pMode === 'IN' ? 'Eingang' : 'Ausgang'})</span>`;

              const modeBtn = document.createElement('button');
              modeBtn.className = `sorter-mode-btn ${fObj.mode === 'BLOCK' ? 'block' : 'allow'}`;
              modeBtn.textContent = fObj.mode === 'BLOCK'
                ? 'MODUS: AUSGEWÄHLTE NICHT (REST DURCH)'
                : (fObj.items.length === 0 ? 'MODUS: ALLE ROHSTOFFE' : 'MODUS: NUR AUSGEWÄHLTE LENKEN');
              modeBtn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'toggleSorterFilterMode', id: cv.id, dir: d.key }) : Game.Economy.toggleSorterFilterMode(cv, d.key);
              head.appendChild(modeBtn);
              row.appendChild(head);

              const matChips = document.createElement('div');
              matChips.className = 'sorter-mat-grid';
              for (const mat of (Game.Config.SORTER_MATERIALS || [])) {
                const active = fObj.items.includes(mat.key);
                const chip = document.createElement('button');
                chip.className = `sorter-mat-chip ${active ? 'active' : ''} ${fObj.mode === 'BLOCK' ? 'block-mode' : ''}`;
                chip.innerHTML = `<span class="swatch-dot" style="background:${mat.color}"></span>${mat.label}`;
                chip.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'toggleSorterFilterMaterial', id: cv.id, dir: d.key, mat: mat.key }) : Game.Economy.toggleSorterFilterMaterial(cv, d.key, mat.key);
                matChips.appendChild(chip);
              }
              row.appendChild(matChips);
              sorterPanel.appendChild(row);
            }
          }
          body.appendChild(sorterPanel);
        }
      }

      const note = document.createElement('div');
      note.className = 'upgrade-chain-note';
      note.innerHTML = `Alle <strong>${target.chain.length} zusammenhängenden Förderbänder & Kreuzungen</strong> dieser Kette teilen sich das Geschwindigkeits-Upgrade.`;
      body.appendChild(note);
    }

    if (target.kind === 'HOIST') {
      const curStage = (s.tower && s.tower.hoistStage) || 0;
      const curDef = Game.Economy.getHoistStageDef(curStage);
      const stoneTime = Game.Economy.getVerticalPlacementDuration('STONE', 1).toFixed(2);
      const goldTime = Game.Economy.getVerticalPlacementDuration('GOLD', 1).toFixed(2);

      const infoNote = document.createElement('div');
      infoNote.className = 'upgrade-chain-note';
      infoNote.innerHTML = `Aktuelle Technik: <strong>Stufe ${curStage} – ${curDef.name}</strong> (${curDef.desc})<br>Aktuelle Hubzeit auf Etage ${s.floor}: Stein <strong>${stoneTime}s</strong> | Gold <strong>${goldTime}s</strong> | Batch: <strong>${curDef.batchCapacity} Block/Fahrt</strong>.`;
      body.appendChild(infoNote);

      const stageKeys = [null, 'PULLEY', 'JIB_CRANE', 'FREIGHT_LIFT'];
      if (curStage < 3) {
        const nextStage = curStage + 1;
        const nextDef = Game.Economy.getHoistStageDef(nextStage);
        const itemKey = stageKeys[nextStage];
        const itemCfg = Game.Config.BUILD_ITEMS[itemKey];
        const stageCost = s.buildShopCosts[itemKey] || itemCfg.baseCost;

        const evoCard = document.createElement('div');
        evoCard.className = 'building-upg-card';
        evoCard.innerHTML = `
          <div class="building-upg-info">
            <div class="building-upg-title">Technik-Evolution → Stufe ${nextStage}: ${nextDef.name}</div>
            <div class="building-upg-desc">${nextDef.desc}</div>
          </div>
        `;
        const evoBtn = document.createElement('button');
        evoBtn.className = 'shop-buy-btn';
        evoBtn.dataset.bldgUpgCost = stageCost;
        evoBtn.disabled = s.money < stageCost;
        evoBtn.textContent = `AUSBAUEN (${stageCost} EUR)`;
        evoBtn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'upgradeHoistStage' }) : Game.Economy.upgradeHoistStage();
        evoCard.appendChild(evoBtn);
        body.appendChild(evoCard);
      }
    }

    const list = document.createElement('div');
    list.className = 'upgrade-card-list';
    const maxLvl = Game.Config.UPGRADE_MAX_LVL;

    for (const [statKey, statDef] of Object.entries(def.stats)) {
      const currentLvl = Game.World.getUpgradeTargetStatLevel(target, statKey);
      const isMax = currentLvl >= maxLvl;
      const cost = isMax ? null : statDef.costs[currentLvl];
      const timePct = Math.round(Game.Economy.getTimeMultiplier(currentLvl) * 100);

      const card = document.createElement('div');
      card.className = 'building-upg-card';

      let pipsHtml = '<div class="building-upg-pips">';
      for (let i = 1; i <= maxLvl; i++) {
        pipsHtml += `<span class="upg-pip ${i <= currentLvl ? 'filled' : ''}"></span>`;
      }
      pipsHtml += '</div>';

      const detailText = statKey === 'speed'
        ? `${statDef.desc} (Aktuell: <strong>${timePct}% Dauer</strong>)`
        : statDef.desc;

      card.innerHTML = `
        <div class="building-upg-info">
          <div class="building-upg-title">${statDef.label} (Stufe ${currentLvl}/${maxLvl})</div>
          <div class="building-upg-desc">${detailText}</div>
          ${pipsHtml}
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'shop-buy-btn';
      if (isMax) {
        btn.disabled = true;
        btn.textContent = 'MAX. STUFE (3/3)';
      } else {
        btn.dataset.bldgUpgCost = cost;
        btn.disabled = s.money < cost;
        btn.textContent = `UPGRADE (${cost} EUR)`;
        btn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'upgradeBuildingTarget', kind: target.kind, id: target.ref && target.ref.id, key: target.key, statKey }) : Game.Economy.upgradeBuildingTarget(target, statKey);
      }

      card.appendChild(btn);
      list.appendChild(card);
    }

    body.appendChild(list);

    // Bei Foerderbaendern zusaetzliche Option, das Band aus der Kette zu nehmen (verliert Upgrades)
    if (target.kind === 'CONVEYOR' && target.ref) {
      const pickupBtn = document.createElement('button');
      pickupBtn.className = 'pickup-belt-btn';
      pickupBtn.textContent = 'BAND AUS KETTE NEHMEN (INS INVENTAR — VERLIERT UPGRADES)';
      pickupBtn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'pickupConveyor', id: target.ref.id }) : Game.World.pickupConveyorToInventory(target.ref);
      body.appendChild(pickupBtn);
    }
  },

  openSettingsModal() {
    this.closeAllModals();
    this.syncButtons();
    document.getElementById('settingsModal').classList.remove('hidden');
  },

  closeSettingsModal() {
    const el = document.getElementById('settingsModal');
    if (el) el.classList.add('hidden');
  },

  openHelperModal() {
    this.closeAllModals();
    document.getElementById('helperModal').classList.remove('hidden');
    this.renderHelperModal();
  },

  closeHelperModal() {
    const el = document.getElementById('helperModal');
    if (el) el.classList.add('hidden');
  },

  openBuildModal() {
    this.closeAllModals();
    document.getElementById('buildModal').classList.remove('hidden');
    this.renderBuildModal();
  },

  closeBuildModal() {
    const el = document.getElementById('buildModal');
    if (el) el.classList.add('hidden');
  },

  openResourceModal() {
    this.closeAllModals();
    document.getElementById('resourceModal').classList.remove('hidden');
    this.renderResourceModal();
  },

  closeResourceModal() {
    const el = document.getElementById('resourceModal');
    if (el) el.classList.add('hidden');
  },

  setHelperTab(tab) {
    this.helperTab = tab;
    document.getElementById('tabHireBtn').classList.toggle('active', tab === 'HIRE');
    document.getElementById('tabManageBtn').classList.toggle('active', tab === 'MANAGE');
    this.renderHelperModal();
  },

  getLocalActor() {
    const s = Game.State.data;
    return (s && s.netMode === 'client' && s.player2) ? s.player2 : s.player;
  },

  getLocalUpgrades() {
    const s = Game.State.data;
    return (s && s.netMode === 'client' && s.player2 && s.player2.upgrades) ? s.player2.upgrades : s.upgrades;
  },

  selectHotbarSlot(slotIdx) {
    const s = Game.State.data;
    if (slotIdx < 0 || slotIdx >= Game.Config.HOTBAR_SLOTS) return;
    if (s.netMode === 'client' && s.player2) {
      s.player2.selectedHotbarSlot = slotIdx;
      if (Game.Net) Game.Net.sendAction({ type: 'selectHotbarSlot', slot: slotIdx });
    } else {
      s.selectedHotbarSlot = slotIdx;
    }
    this.renderHotbar();
  },

  renderHotbar() {
    const box = document.getElementById('hotbarBox');
    if (!box) return;
    const s = Game.State.data;
    const actor = this.getLocalActor();
    const selSlot = s.netMode === 'client' ? (actor.selectedHotbarSlot || 0) : s.selectedHotbarSlot;
    const slotsArr = s.netMode === 'client' ? (actor.hotbarSlots || ['PATH', null, null]) : s.hotbarSlots;
    if (s.netMode !== 'client') Game.World.syncHotbarSlots();
    const dirArrow = { RIGHT: '→', DOWN: '↓', LEFT: '←', UP: '↑' }[s.buildDir || 'RIGHT'] || '→';
    box.innerHTML = '';

    for (let i = 0; i < Game.Config.HOTBAR_SLOTS; i++) {
      const isSelected = selSlot === i;
      const slot = document.createElement('button');
      slot.onclick = () => this.selectHotbarSlot(i);

      if (i === 0) {
        // Platz 1: Hand fuer normale Interaktion
        slot.className = 'hotbar-slot hand-slot' + (isSelected ? ' selected' : '');
        slot.title = 'Hand: Normale Interaktion an Stationen, Minen & Tragen';
        slot.innerHTML = `
          <span class="hotbar-key">1</span>
          <div class="hotbar-hand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M10.5 2a1.5 1.5 0 0 1 1.5 1.5V11h1V4.5a1.5 1.5 0 0 1 3 0V11h1V6.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2.2a6 6 0 0 1-4.8-2.4l-2.6-3.4a1.4 1.4 0 0 1 2.1-1.8L9 14.5V3.5A1.5 1.5 0 0 1 10.5 2z"/>
            </svg>
          </div>
          <div class="hotbar-label">HAND</div>
        `;
      } else {
        // Plaetze 2-4: Nur belegt, wenn eine Sache gekauft wurde, sonst leer
        const key = (Array.isArray(slotsArr) && slotsArr[i - 1]) || null;
        const count = key ? (s.inventory[key] || 0) : 0;
        const def = (key && count > 0) ? Game.Config.BUILD_ITEMS[key] : null;

        slot.className = 'hotbar-slot'
          + (isSelected ? ' selected' : '')
          + (!def ? ' empty' : '');

        let inner = `<span class="hotbar-key">${i + 1}</span>`;
        if (def) {
          const iconClass = key.toLowerCase();
          const label = key === 'CONVEYOR' ? `${def.shortName} ${dirArrow}` : def.shortName;
          inner += `
            <div class="hotbar-icon ${iconClass}"></div>
            <div class="hotbar-label">${label}</div>
            <div class="hotbar-count">${count}</div>
          `;
        }
        slot.innerHTML = inner;
      }

      box.appendChild(slot);
    }
  },

  renderResourceModal() {
    const s = Game.State.data;
    const body = document.getElementById('resourceModalBody');
    if (!body) return;
    body.innerHTML = '';

    const intro = document.createElement('div');
    intro.style.fontSize = '12px';
    intro.style.color = '#cfd8dc';
    intro.innerHTML = 'Schalte oben am Spielfeldrand neue Rohstoff-Minen frei. Platziere <strong>Lagerkisten (1×1)</strong> direkt an Quellen/Stationen und verbinde sie mit <strong>Förderbändern (1×1, Taste R zum Drehen)</strong>.';
    body.appendChild(intro);

    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    for (const [key, def] of Object.entries(Game.Config.MINES)) {
      const mState = s.mines[key];
      const unlocked = mState && mState.unlocked;
      const bDef = Game.Config.BLOCK_TYPES[def.blockType];

      const card = document.createElement('div');
      card.className = 'shop-item-card' + (unlocked ? ' unlocked' : '');

      card.innerHTML = `
        <div>
          <div class="shop-item-head">
            <span class="shop-item-title"><span class="swatch-dot" style="background:${def.top}"></span>${def.name}</span>
            <span class="shop-item-owned ${unlocked ? 'done' : ''}">${unlocked ? 'FREIGESCHALTET' : 'GESPERRT'}</span>
          </div>
          <div class="shop-item-desc">Veredelt polierte Steine zu <strong>${bDef.name}</strong> (<strong>${bDef.val} EUR</strong> Grundwert pro Platzierung).</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'shop-buy-btn';
      if (unlocked) {
        btn.disabled = true;
        btn.textContent = 'BEREITS FREIGESCHALTET';
      } else {
        btn.dataset.mineKey = key;
        btn.dataset.mineCost = def.unlockCost;
        btn.disabled = s.money < def.unlockCost;
        btn.textContent = `FREISCHALTEN (${def.unlockCost.toLocaleString('de-DE')} EUR)`;
        btn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'unlockMine', key }) : Game.Economy.unlockMine(key);
      }

      card.appendChild(btn);
      grid.appendChild(card);
    }

    body.appendChild(grid);
  },

  renderBuildModal() {
    const s = Game.State.data;
    const body = document.getElementById('buildModalBody');
    if (!body) return;
    body.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'shop-grid';

    for (const [key, item] of Object.entries(Game.Config.BUILD_ITEMS)) {
      const card = document.createElement('div');
      card.className = 'shop-item-card' + (item.comingSoon ? ' locked' : '');

      const owned = s.inventory[key] || 0;
      const cost = s.buildShopCosts[key] !== undefined ? s.buildShopCosts[key] : item.baseCost;
      const curHoistStage = (s.tower && s.tower.hoistStage) || 0;
      const isHoistItem = typeof item.hoistStage === 'number';
      const hoistInstalled = isHoistItem && curHoistStage >= item.hoistStage;
      const hoistLocked = isHoistItem && curHoistStage < item.hoistStage - 1;

      card.innerHTML = `
        <div>
          <div class="shop-item-head">
            <span class="shop-item-title">${item.name}</span>
            ${!item.comingSoon ? `<span class="shop-item-owned ${hoistInstalled ? 'done' : ''}">${hoistInstalled ? 'INSTALLIERT' : `Inventar: ${owned}`}</span>` : ''}
          </div>
          <div class="shop-item-desc">${item.desc}</div>
        </div>
      `;

      const slotsFull = Array.isArray(s.hotbarSlots)
        && !s.hotbarSlots.includes(key)
        && s.hotbarSlots.every(k => k && (s.inventory[k] || 0) > 0);

      const btn = document.createElement('button');
      btn.className = 'shop-buy-btn';
      if (item.comingSoon) {
        btn.disabled = true;
        btn.textContent = 'DEMNÄCHST VERFÜGBAR';
      } else if (hoistInstalled) {
        btn.disabled = true;
        btn.textContent = 'BEREITS INSTALLIERT';
      } else if (hoistLocked) {
        btn.disabled = true;
        btn.textContent = `BENÖTIGT STUFE ${item.hoistStage - 1}`;
      } else if (isHoistItem && owned > 0) {
        btn.disabled = true;
        btn.textContent = 'IM INVENTAR (PLATZIEREN)';
      } else if (slotsFull) {
        btn.disabled = true;
        btn.textContent = 'INVENTAR VOLL (3/3)';
      } else {
        btn.dataset.buildItemKey = key;
        btn.dataset.buildItemCost = cost;
        btn.disabled = s.money < cost;
        btn.textContent = `KAUFEN (${cost} EUR)`;
        btn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'buyBuildItem', key }) : Game.Economy.buyBuildItem(key);
      }

      card.appendChild(btn);
      grid.appendChild(card);
    }

    body.appendChild(grid);
  },

  renderHelperModal() {
    const s = Game.State.data;
    const body = document.getElementById('helperModalBody');
    document.getElementById('tabHelperCount').textContent = s.workers.length;
    document.getElementById('helperCountTxt').textContent = s.workers.length;

    if (!body) return;
    body.innerHTML = '';

    if (this.helperTab === 'HIRE') {
      const card = document.createElement('div');
      card.className = 'hire-card';
      card.innerHTML = `
        <h3>Neuen Helfer einstellen</h3>
        <p>Stelle einen Igel-Helfer ein. Du kannst ihn als <strong>Bauer (Bauarbeiter)</strong> an der Baugruppe oder an einer deiner Abbau- und Verarbeitungsstationen einsetzen.</p>
        <div>Aktuelle Helfer: <strong>${s.workers.length}</strong></div>
      `;

      const hireBtn = document.createElement('button');
      hireBtn.className = 'hire-action-btn';
      hireBtn.id = 'hireHelperActionBtn';
      hireBtn.disabled = s.money < s.helperHireCost;
      hireBtn.textContent = `HELFER EINSTELLEN (${s.helperHireCost} EUR)`;
      hireBtn.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'hireHelper' }) : Game.Economy.hireHelper();

      card.appendChild(hireBtn);
      body.appendChild(card);
      return;
    }

    if (s.workers.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hire-card';
      empty.innerHTML = '<p>Du hast noch keine Helfer eingestellt. Wechsle in den Tab <strong>NEUER HELFER</strong>, um deinen ersten Igel anzuheuern.</p>';
      body.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'helper-list';
    const roleLabels = Game.Config.HELPER_ROLES;

    for (const w of s.workers) {
      if (!w.stats.speed)  w.stats.speed  = { lvl: 1, cost: 8,  mult: 1.55 };
      if (!w.stats.carry)  w.stats.carry  = { lvl: 1, cost: 12, mult: 1.75 };
      if (!w.stats.refine) w.stats.refine = { lvl: 1, cost: 12, mult: 1.65 };
      if (!w.stats.build)  w.stats.build  = { lvl: 1, cost: 10, mult: 1.6 };

      const isSelected = this.selectedHelperId === w.id;
      const item = document.createElement('div');
      item.className = 'helper-item' + (isSelected ? ' selected' : '');

      const summary = document.createElement('div');
      summary.className = 'helper-summary';
      summary.innerHTML = `
        <span>${w.name}</span>
        <span class="role-badge">${roleLabels[w.role] || w.role}</span>
      `;
      summary.onclick = () => {
        this.selectedHelperId = isSelected ? null : w.id;
        this.renderHelperModal();
      };
      item.appendChild(summary);

      if (isSelected) {
        const details = document.createElement('div');
        details.className = 'helper-details';

        const roleTitle = document.createElement('div');
        roleTitle.className = 'detail-section-title';
        roleTitle.textContent = 'Aufgabe zuweisen';
        details.appendChild(roleTitle);

        const roleGrid = document.createElement('div');
        roleGrid.className = 'role-grid';
        for (const [rKey, rLabel] of Object.entries(roleLabels)) {
          const rb = document.createElement('button');
          rb.className = 'role-btn' + (w.role === rKey ? ' active' : '');
          rb.textContent = rLabel;
          rb.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'setHelperRole', id: w.id, role: rKey }) : Game.Economy.setHelperRole(w.id, rKey);
          roleGrid.appendChild(rb);
        }
        details.appendChild(roleGrid);

        const statTitle = document.createElement('div');
        statTitle.className = 'detail-section-title';
        statTitle.textContent = 'Helfer verbessern';
        details.appendChild(statTitle);

        const statGrid = document.createElement('div');
        statGrid.className = 'stat-grid';
        const statDefs = [
          { key: 'speed',  label: 'Bauer Lauf-Tempo' },
          { key: 'carry',  label: 'Bauer Tragekapazität' },
          { key: 'build',  label: 'Bauer Bau-Tempo' },
          { key: 'mine',   label: 'Abbau Tempo/Kap.' },
          { key: 'mason',  label: 'Steinmetz Tempo/Kap.' },
          { key: 'refine', label: 'Zerkleinerer & Veredler' }
        ];

        for (const sd of statDefs) {
          const st = w.stats[sd.key];
          const sb = document.createElement('button');
          sb.className = 'stat-btn';
          sb.dataset.statCost = st.cost;
          sb.disabled = s.money < st.cost;
          sb.innerHTML = `<span>${sd.label} (St. ${st.lvl})</span><span class="cost">${st.cost} EUR</span>`;
          sb.onclick = () => s.netMode === 'client' ? Game.Net.sendAction({ type: 'upgradeHelperStat', id: w.id, statKey: sd.key }) : Game.Economy.upgradeHelperStat(w.id, sd.key);
          statGrid.appendChild(sb);
        }
        details.appendChild(statGrid);
        item.appendChild(details);
      }

      list.appendChild(item);
    }

    body.appendChild(list);
  },

  renderUpgrades() {
    const box = document.getElementById('upgBox');
    const s = Game.State.data;
    const upgSet = this.getLocalUpgrades();
    box.innerHTML = '';

    for (const [k, u] of Object.entries(upgSet)) {
      const b = document.createElement('button');
      b.className = 'upg-btn';
      b.disabled = s.money < u.cost;
      b.innerHTML = `${u.name} (St. ${u.lvl})<span>${u.cost} EUR</span>`;
      b.onclick = () => {
        if (s.netMode === 'client') {
          Game.Net.sendAction({ type: 'buyPersonalUpgrade', key: k });
        } else {
          Game.Economy.buyUpgrade(k);
        }
      };
      box.appendChild(b);
    }
  },

  syncZoomLabel() {
    const btn = document.getElementById('zoomResetBtn');
    if (btn && Game.Projection) {
      btn.textContent = `${Math.round(Game.Projection.zoom * 100)}%`;
    }
  },

  syncButtons() {
    const s = Game.State.data;
    const soundBtn = document.getElementById('soundBtn');
    if (soundBtn) {
      soundBtn.textContent = 'TON: ' + (s.sound ? 'AN' : 'AUS');
    }
    this.syncZoomLabel();
  },

  update(dt) {
    this.timer += dt;
    if (this.timer < 0.12) return;
    this.timer = 0;

    const s = Game.State.data;

    const totalMasonRaw = s.masonStations.reduce((sum, st) => sum + st.rawInput, 0);
    const totalMasonCut = s.masonStations.reduce((sum, st) => sum + st.cutStored, 0);
    const totalMasonMax = s.masonStations.reduce((sum, st) => sum + st.max, 0);

    const totalCrusherDust = s.crusherStations.reduce((sum, st) => sum + st.dustStored.length, 0);
    const totalCrusherMax = s.crusherStations.reduce((sum, st) => sum + st.max, 0);

    const totalRefined = s.refinerStations.reduce((sum, st) => sum + st.refinedStored.length, 0);
    const totalRefinerMax = s.refinerStations.reduce((sum, st) => sum + st.max, 0);

    const c = this._lastHudCache;
    const setTxt = (id, val) => {
      if (c[id] !== val) {
        c[id] = val;
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      }
    };

    const reqScaffold = Math.max(0, (s.floor || 1) - 1);
    const curScaffold = (s.tower && s.tower.scaffoldLevel) || 0;
    const scaffoldStr = reqScaffold === 0 ? `St. ${curScaffold}` : `${curScaffold}/${reqScaffold}`;
    const scaffoldColor = curScaffold < reqScaffold ? '#ff8a65' : '#a5d6a7';
    if (c.scaffoldStr !== scaffoldStr || c.scaffoldColor !== scaffoldColor) {
      c.scaffoldStr = scaffoldStr;
      c.scaffoldColor = scaffoldColor;
      const scaffoldEl = document.getElementById('scaffoldTxt');
      if (scaffoldEl) {
        scaffoldEl.textContent = scaffoldStr;
        scaffoldEl.style.color = scaffoldColor;
      }
    }

    setTxt('moneyTxt', s.money.toLocaleString('de-DE') + ' EUR');
    const avgIncome = this.getAverageIncomePerMinute();
    const formattedIncome = avgIncome.toLocaleString('de-DE', {
      minimumFractionDigits: avgIncome > 0 && avgIncome < 10 ? 1 : 0,
      maximumFractionDigits: avgIncome < 10 ? 1 : 0
    });
    setTxt('incomeTxt', `${formattedIncome} EUR/Min`);
    setTxt('floorTxt', `${s.floor}`);
    setTxt('layerTxt', `${s.placedInFloor}/64`);
    if (c.placedInFloor !== s.placedInFloor) {
      c.placedInFloor = s.placedInFloor;
      document.getElementById('layerBar').style.width = `${(s.placedInFloor / 64) * 100}%`;
    }

    // Aktive Aufgabe & Live-Fortschritt (%) zwischen Shops und rechtem Progress-Panel
    if (Game.Economy && typeof Game.Economy.getActiveTaskStatus === 'function') {
      const qStatus = Game.Economy.getActiveTaskStatus();
      const questPanel = document.getElementById('questPanel');
      const questTitleEl = document.getElementById('questTitleTxt');
      const questRewardEl = document.getElementById('questRewardTxt');
      const questBarEl = document.getElementById('questBar');
      const questPctEl = document.getElementById('questPctTxt');

      if (questPanel && questTitleEl && questRewardEl && questBarEl && questPctEl) {
        questPanel.classList.toggle('completed', Boolean(qStatus.done));
        questTitleEl.textContent = qStatus.title;
        questRewardEl.textContent = qStatus.done ? 'FERTIG' : `+${qStatus.reward} EUR`;
        questBarEl.style.width = `${qStatus.pct}%`;
        questPctEl.textContent = `${qStatus.pct}%`;
      }
    }
    setTxt('rawTxt', `${s.quarry.rawStored}/${s.quarry.max}`);
    setTxt('masonRawTxt', `${totalMasonRaw}/${totalMasonMax}`);
    setTxt('cutTxt', `${totalMasonCut}/${totalMasonMax}`);
    setTxt('crusherTxt', `${totalCrusherDust}/${totalCrusherMax}`);
    setTxt('refinerTxt', `${totalRefined}/${totalRefinerMax}`);
    setTxt('helperCountTxt', String(s.workers.length));
    setTxt('tabHelperCount', String(s.workers.length));

    const localUpgs = this.getLocalUpgrades();
    const upgs = Object.values(localUpgs);
    document.querySelectorAll('.upg-btn').forEach((b, i) => {
      if (upgs[i]) {
        b.disabled = s.money < upgs[i].cost;
        b.innerHTML = `${upgs[i].name} (St. ${upgs[i].lvl})<span>${upgs[i].cost} EUR</span>`;
      }
    });

    const mpRow = document.getElementById('mpStatusRow');
    const mpTxt = document.getElementById('mpStatusTxt');
    if (mpRow && mpTxt) {
      if (s.netMode === 'host' || s.netMode === 'client') {
        mpRow.classList.remove('hidden');
        mpTxt.textContent = s.netMode === 'host'
          ? `HOST (${s.roomCode || '----'})`
          : `GAST (${s.roomCode || '----'})`;
      } else {
        mpRow.classList.add('hidden');
      }
    }

    // Upgraden-Button unten rechts nur bei Aenderung aktualisieren
    const upgradeBtn = document.getElementById('upgradeBtn');
    if (upgradeBtn) {
      const upgTarget = Game.World.getLookedAtUpgradeable();
      const shortLabels = {
        QUARRY: 'BRUCH',
        MINE: 'MINE',
        MASON: 'METZ',
        CRUSHER: 'ZERK',
        REFINER: 'VERED',
        CRATE: 'KISTE',
        CONVEYOR: upgTarget && (upgTarget.subKind === 'CONVEYOR_SORTER'
          ? 'SORTIERER'
          : (upgTarget.subKind === 'CONVEYOR_CROSS' ? 'KREUZUNG' : `KETTE (${upgTarget.chain ? upgTarget.chain.length : 1})`)),
        HOIST: 'HEBEWERK'
      };
      const upgKey = upgTarget ? `${upgTarget.kind}_${shortLabels[upgTarget.kind] || 'OBJEKT'}` : '';
      if (c.upgKey !== upgKey) {
        c.upgKey = upgKey;
        if (upgTarget) {
          upgradeBtn.classList.remove('hidden');
          upgradeBtn.innerHTML = `UPGRADEN<br><small>${shortLabels[upgTarget.kind] || 'OBJEKT'}</small>`;
        } else {
          upgradeBtn.classList.add('hidden');
        }
      }
    }

    // Verkaufen-Button unten rechts nur bei Aenderung aktualisieren
    const sellBtn = document.getElementById('sellBtn');
    if (sellBtn) {
      const sellTarget = Game.World.getLookedAtSellable();
      const sellKey = sellTarget ? `${sellTarget.kind}_${sellTarget.refund}` : '';
      if (c.sellKey !== sellKey) {
        c.sellKey = sellKey;
        if (sellTarget) {
          sellBtn.classList.remove('hidden');
          sellBtn.innerHTML = `VERKAUFEN<br><small>+${sellTarget.refund} EUR</small>`;
        } else {
          sellBtn.classList.add('hidden');
        }
      }
    }

    const placeBtn = document.getElementById('placeBtn');
    if (placeBtn) {
      const actor = this.getLocalActor();
      const localUpgs = this.getLocalUpgrades();
      const selSlot = s.netMode === 'client' ? (actor.selectedHotbarSlot || 0) : s.selectedHotbarSlot;
      const isHand = selSlot === 0;
      const hasBlock = isHand && actor.carryItems.some(it => it.kind === 'PLACEABLE_BLOCK' || it.kind === 'RAW');
      const canPlaceBlock = hasBlock && Boolean(Game.World.getTargetTowerSlot(actor.wx, actor.wy));
      const preview = Game.World.getBuildPreview(actor.wx, actor.wy);
      const canPlaceBuild = Boolean(preview && preview.valid);

      const maxCarry = (localUpgs && localUpgs.carry) ? localUpgs.carry.lvl : 1;
      const nearCrate = isHand ? Game.World.getNearbyCrate(actor.wx, actor.wy) : null;
      const canDepositCrate = Boolean(nearCrate && actor.carryItems.length > 0 && nearCrate.items.length < nearCrate.capacity);
      const canWithdrawCrate = Boolean(nearCrate && actor.carryItems.length < maxCarry && nearCrate.items.length > 0);
      const canInteractCrate = canDepositCrate || canWithdrawCrate;

      const canPlace = canPlaceBlock || canPlaceBuild || canInteractCrate;
      placeBtn.disabled = !canPlace;
      placeBtn.classList.toggle('ready', canPlace);
    }

    const helperModal = document.getElementById('helperModal');
    if (helperModal && !helperModal.classList.contains('hidden')) {
      const hireBtn = document.getElementById('hireHelperActionBtn');
      if (hireBtn) hireBtn.disabled = s.money < s.helperHireCost;
      helperModal.querySelectorAll('.stat-btn').forEach(sb => {
        const cost = Number(sb.dataset.statCost) || 0;
        sb.disabled = s.money < cost;
      });
    }

    const buildModal = document.getElementById('buildModal');
    if (buildModal && !buildModal.classList.contains('hidden')) {
      buildModal.querySelectorAll('.shop-buy-btn[data-build-item-cost]').forEach(btn => {
        const cost = Number(btn.dataset.buildItemCost) || 0;
        const key = btn.dataset.buildItemKey;
        const item = Game.Config.BUILD_ITEMS[key];
        const curHoistStage = (s.tower && s.tower.hoistStage) || 0;
        const isHoistItem = item && typeof item.hoistStage === 'number';
        const lockedOrOwned = isHoistItem && (curHoistStage !== item.hoistStage - 1 || (s.inventory[key] || 0) > 0);
        const slotsFull = Array.isArray(s.hotbarSlots)
          && !s.hotbarSlots.includes(key)
          && s.hotbarSlots.every(k => k && (s.inventory[k] || 0) > 0);
        btn.disabled = lockedOrOwned || slotsFull || s.money < cost;
      });
    }

    const resourceModal = document.getElementById('resourceModal');
    if (resourceModal && !resourceModal.classList.contains('hidden')) {
      resourceModal.querySelectorAll('.shop-buy-btn[data-mine-cost]').forEach(btn => {
        const cost = Number(btn.dataset.mineCost) || 0;
        btn.disabled = s.money < cost;
      });
    }

    const upgradeModal = document.getElementById('upgradeModal');
    if (upgradeModal && !upgradeModal.classList.contains('hidden')) {
      upgradeModal.querySelectorAll('.shop-buy-btn[data-bldg-upg-cost]').forEach(btn => {
        const cost = Number(btn.dataset.bldgUpgCost) || 0;
        btn.disabled = s.money < cost;
      });
    }
  }
};
