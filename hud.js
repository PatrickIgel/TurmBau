window.Game = window.Game || {};

Game.HUD = {
  timer: 0,
  helperTab: 'HIRE',
  selectedHelperId: null,

  openHelperModal() {
    document.getElementById('helperModal').classList.remove('hidden');
    this.renderHelperModal();
  },

  closeHelperModal() {
    document.getElementById('helperModal').classList.add('hidden');
  },

  setHelperTab(tab) {
    this.helperTab = tab;
    document.getElementById('tabHireBtn').classList.toggle('active', tab === 'HIRE');
    document.getElementById('tabManageBtn').classList.toggle('active', tab === 'MANAGE');
    this.renderHelperModal();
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
        <h3>Neuen Igel-Helfer einstellen</h3>
        <p>Stelle einen neuen Igel ein. Im Tab <strong>MEINE HELFER</strong> kannst du ihn jederzeit einer Aufgabe zuweisen und seine Werte einzeln verbessern.</p>
        <div>Aktuelle Helfer: <strong>${s.workers.length}</strong></div>
      `;

      const hireBtn = document.createElement('button');
      hireBtn.className = 'hire-action-btn';
      hireBtn.id = 'hireHelperActionBtn';
      hireBtn.disabled = s.money < s.helperHireCost;
      hireBtn.textContent = `HELFER EINSTELLEN (${s.helperHireCost} EUR)`;
      hireBtn.onclick = () => Game.Economy.hireHelper();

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
      if (!w.stats.build) {
        w.stats.build = { lvl: 1, cost: 10, mult: 1.6 };
      }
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
          rb.onclick = () => Game.Economy.setHelperRole(w.id, rKey);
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
          { key: 'speed', label: 'Lauf-Tempo' },
          { key: 'carry', label: 'Tragekapazität' },
          { key: 'mine',  label: 'Abbau Tempo/Kap.' },
          { key: 'mason', label: 'Steinmetz Tempo/Kap.' },
          { key: 'build', label: 'Bauarbeiter-Tempo' }
        ];

        for (const sd of statDefs) {
          const st = w.stats[sd.key];
          const sb = document.createElement('button');
          sb.className = 'stat-btn';
          sb.dataset.statCost = st.cost;
          sb.disabled = s.money < st.cost;
          sb.innerHTML = `<span>${sd.label} (St. ${st.lvl})</span><span class="cost">${st.cost} EUR</span>`;
          sb.onclick = () => Game.Economy.upgradeHelperStat(w.id, sd.key);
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
    box.innerHTML = '';

    for (const [k, u] of Object.entries(s.upgrades)) {
      const b = document.createElement('button');
      b.className = 'upg-btn';
      b.disabled = s.money < u.cost;
      b.innerHTML = `${u.name} (St. ${u.lvl})<span>${u.cost} EUR</span>`;
      b.onclick = () => Game.Economy.buyUpgrade(k);
      box.appendChild(b);
    }
  },

  syncButtons() {
    const s = Game.State.data;
    const map = { MOVE: 'toolMove', PATH: 'toolPath', ERASE: 'toolErase' };
    Object.values(map).forEach(id => document.getElementById(id).classList.remove('active'));
    if (map[s.tool]) document.getElementById(map[s.tool]).classList.add('active');
    document.getElementById('soundBtn').textContent = 'TON: ' + (s.sound ? 'AN' : 'AUS');
  },

  update(dt) {
    this.timer += dt;
    if (this.timer < 0.12) return;
    this.timer = 0;

    const s = Game.State.data;
    const tier = Game.Economy.getTier();

    document.getElementById('moneyTxt').textContent = s.money + ' EUR';
    document.getElementById('floorTxt').textContent = `${s.floor} (${tier.name})`;
    document.getElementById('layerTxt').textContent = `${s.placedInFloor}/64`;
    document.getElementById('layerBar').style.width = `${(s.placedInFloor / 64) * 100}%`;
    document.getElementById('rawTxt').textContent = `${s.quarry.rawStored}/${s.quarry.max}`;
    document.getElementById('masonRawTxt').textContent = `${s.mason.rawInput}/${s.mason.max}`;
    document.getElementById('cutTxt').textContent = `${s.mason.cutStored}/${s.mason.max}`;
    document.getElementById('helperCountTxt').textContent = s.workers.length;
    document.getElementById('tabHelperCount').textContent = s.workers.length;

    const upgs = Object.values(s.upgrades);
    document.querySelectorAll('.upg-btn').forEach((b, i) => {
      if (upgs[i]) b.disabled = s.money < upgs[i].cost;
    });

    const placeBtn = document.getElementById('placeBtn');
    if (placeBtn) {
      const canPlace = s.player.carry > 0
        && s.player.carryType === 'CUT'
        && Boolean(Game.World.getTargetTowerSlot(s.player.wx, s.player.wy));
      placeBtn.disabled = !canPlace;
      placeBtn.classList.toggle('ready', canPlace);
    }

    const modal = document.getElementById('helperModal');
    if (modal && !modal.classList.contains('hidden')) {
      const hireBtn = document.getElementById('hireHelperActionBtn');
      if (hireBtn) hireBtn.disabled = s.money < s.helperHireCost;
      modal.querySelectorAll('.stat-btn').forEach(sb => {
        const cost = Number(sb.dataset.statCost) || 0;
        sb.disabled = s.money < cost;
      });
    }
  }
};
