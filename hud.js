window.Game = window.Game || {};

Game.HUD = {
  timer: 0,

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

    const upgs = Object.values(s.upgrades);
    document.querySelectorAll('.upg-btn').forEach((b, i) => {
      if (upgs[i]) b.disabled = s.money < upgs[i].cost;
    });
  }
};
