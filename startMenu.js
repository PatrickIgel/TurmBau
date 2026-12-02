window.Game = window.Game || {};

Game.StartMenu = {
  COLOR_PREF_KEY: 'htb_preferred_color_v1',

  init() {
    this.overlay = document.getElementById('startMenuOverlay');
    this.colorGrid = document.getElementById('hedgehogColorGrid');
    this.colorNameTxt = document.getElementById('selectedColorName');
    this.mainPanel = document.getElementById('startMainPanel');
    this.hostPanel = document.getElementById('startHostPanel');
    this.joinPanel = document.getElementById('startJoinPanel');
    this.roomCodeTxt = document.getElementById('startRoomCode');
    this.hostStatusTxt = document.getElementById('startHostStatus');
    this.joinStatusTxt = document.getElementById('startJoinStatus');
    this.codeInput = document.getElementById('startCodeInput');

    if (!this.overlay) return;

    this.loadPreferredColor();
    this.renderColorGrid();
    this.bindEvents();
  },

  loadPreferredColor() {
    const s = Game.State && Game.State.data;
    if (!s || !s.player) return;
    const colors = (Game.EntityRenderer && Game.EntityRenderer.HEDGEHOG_COLORS) || {};
    let chosen = s.player.color;
    try {
      const savedPref = localStorage.getItem(this.COLOR_PREF_KEY);
      if (savedPref && colors[savedPref]) {
        chosen = savedPref;
      }
    } catch (e) {}
    if (!chosen || !colors[chosen]) chosen = 'brown';
    s.player.color = chosen;
  },

  setPlayerColor(colorKey) {
    const colors = (Game.EntityRenderer && Game.EntityRenderer.HEDGEHOG_COLORS) || {};
    if (!colors[colorKey]) return;
    const s = Game.State && Game.State.data;
    if (s) {
      if (s.netMode === 'client' && s.player2) {
        s.player2.color = colorKey;
        if (Game.Net) Game.Net.sendAction({ type: 'setColor', color: colorKey });
      } else if (s.player) {
        s.player.color = colorKey;
      }
    }
    try {
      localStorage.setItem(this.COLOR_PREF_KEY, colorKey);
    } catch (e) {}
    if (Game.Storage && typeof Game.Storage.save === 'function') {
      Game.Storage.save();
    }
    this.renderColorGrid();
  },

  renderColorGrid() {
    if (!this.colorGrid) return;
    const colors = (Game.EntityRenderer && Game.EntityRenderer.HEDGEHOG_COLORS) || {};
    const s = Game.State && Game.State.data;
    const actor = (s && s.netMode === 'client' && s.player2) ? s.player2 : (s && s.player);
    const current = (actor && actor.color) || 'brown';
    if (this.colorNameTxt && colors[current]) {
      this.colorNameTxt.textContent = colors[current].label;
    }

    this.colorGrid.innerHTML = '';
    for (const [key, def] of Object.entries(colors)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch-btn' + (key === current ? ' active' : '');
      btn.innerHTML = `<span class="swatch-preview" style="background:${def.swatch}"></span><span>${def.label}</span>`;
      btn.addEventListener('click', () => {
        this.setPlayerColor(key);
        if (Game.Audio && typeof Game.Audio.beep === 'function') {
          Game.Audio.beep(520, 0.05, 'triangle', 0.06);
        }
      });
      this.colorGrid.appendChild(btn);
    }
  },

  showPanel(panelName) {
    if (!this.mainPanel || !this.hostPanel || !this.joinPanel) return;
    this.mainPanel.classList.toggle('hidden', panelName !== 'main');
    this.hostPanel.classList.toggle('hidden', panelName !== 'host');
    this.joinPanel.classList.toggle('hidden', panelName !== 'join');
  },

  open() {
    if (!this.overlay) return;
    this.renderColorGrid();
    this.showPanel('main');
    this.overlay.classList.remove('hidden');
  },

  close() {
    if (!this.overlay) return;
    this.overlay.classList.add('hidden');
  },

  bindEvents() {
    const btnSingle = document.getElementById('btnStartSingle');
    const btnOpenHost = document.getElementById('btnOpenHost');
    const btnOpenJoin = document.getElementById('btnOpenJoin');
    const btnCancelHost = document.getElementById('btnCancelStartHost');
    const btnCancelJoin = document.getElementById('btnCancelStartJoin');
    const btnConfirmJoin = document.getElementById('btnConfirmStartJoin');
    const openFromSettings = document.getElementById('openStartMenuBtn');

    if (btnSingle) {
      btnSingle.addEventListener('click', () => {
        if (Game.State && Game.State.data) {
          Game.State.data.netMode = 'local';
          Game.State.data.roomCode = '';
        }
        if (Game.Storage && typeof Game.Storage.save === 'function') {
          Game.Storage.save();
        }
        this.close();
      });
    }

    if (btnOpenHost) {
      btnOpenHost.addEventListener('click', () => {
        const code = String(Math.floor(1000 + Math.random() * 9000));
        if (Game.State && Game.State.data) {
          Game.State.data.netMode = 'host';
          Game.State.data.roomCode = code;
        }
        if (this.roomCodeTxt) this.roomCodeTxt.textContent = code;
        if (this.hostStatusTxt) {
          this.hostStatusTxt.textContent = 'Raum-Code bereit – im nächsten Schritt binden wir hier PeerJS & Metered an.';
        }
        this.showPanel('host');
        if (Game.Net && typeof Game.Net.startHostSession === 'function') {
          Game.Net.startHostSession(code);
        }
      });
    }

    if (btnCancelHost) {
      btnCancelHost.addEventListener('click', () => {
        if (Game.Net && typeof Game.Net.cleanupPeer === 'function') {
          Game.Net.cleanupPeer();
        }
        if (Game.State && Game.State.data) {
          Game.State.data.netMode = 'local';
          Game.State.data.roomCode = '';
        }
        this.showPanel('main');
      });
    }

    if (btnOpenJoin) {
      btnOpenJoin.addEventListener('click', () => {
        if (this.codeInput) this.codeInput.value = '';
        if (this.joinStatusTxt) {
          this.joinStatusTxt.textContent = 'Gib den 4-stelligen Code von Spieler 1 ein.';
        }
        this.showPanel('join');
        if (this.codeInput) setTimeout(() => this.codeInput.focus(), 40);
      });
    }

    if (btnCancelJoin) {
      btnCancelJoin.addEventListener('click', () => {
        if (Game.Net && typeof Game.Net.cleanupPeer === 'function') {
          Game.Net.cleanupPeer();
        }
        if (Game.State && Game.State.data) {
          Game.State.data.netMode = 'local';
          Game.State.data.roomCode = '';
        }
        this.showPanel('main');
      });
    }

    if (this.codeInput) {
      this.codeInput.addEventListener('input', () => {
        this.codeInput.value = this.codeInput.value.replace(/\D/g, '').slice(0, 4);
      });
      this.codeInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (btnConfirmJoin) btnConfirmJoin.click();
        }
      });
    }

    if (btnConfirmJoin) {
      btnConfirmJoin.addEventListener('click', () => {
        const code = this.codeInput ? this.codeInput.value.replace(/\D/g, '').slice(0, 4) : '';
        if (code.length !== 4) {
          if (this.joinStatusTxt) this.joinStatusTxt.textContent = 'Bitte genau 4 Ziffern eingeben.';
          return;
        }
        if (Game.Net && typeof Game.Net.connectToHost === 'function') {
          Game.Net.connectToHost(code);
        } else if (this.joinStatusTxt) {
          this.joinStatusTxt.textContent = 'Raum ' + code + ' vorgemerkt – PeerJS-Anbindung folgt im nächsten Schritt.';
        }
      });
    }

    if (openFromSettings) {
      openFromSettings.addEventListener('click', () => {
        if (Game.HUD && typeof Game.HUD.closeAllModals === 'function') {
          Game.HUD.closeAllModals();
        }
        this.open();
      });
    }
  }
};

Game.StartMenu.init();
