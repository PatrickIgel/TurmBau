window.Game = window.Game || {};

Game.Input = {
  keys: {},
  isPanning: false,
  panMoved: false,
  lastPanX: 0,
  lastPanY: 0,
  activeTouches: new Map(),
  lastPinchDist: null,
  lastPinchMid: null,

  init(canvas) {
    window.addEventListener('keydown', e => {
      this.keys[e.key] = true;
      if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        if (Game.Entities.placeClick()) {
          e.preventDefault();
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        if (Game.State.data.netMode === 'client') {
          Game.Net.sendAction({ type: 'rotateBuildDir' });
        } else {
          Game.World.rotateBuildDir();
        }
      }
      if (e.key === '+' || e.key === '=') {
        Game.Projection.setZoom(Game.Projection.zoom * 1.15, null, null, canvas);
      }
      if (e.key === '-' || e.key === '_') {
        Game.Projection.setZoom(Game.Projection.zoom / 1.15, null, null, canvas);
      }
      if (e.key === '0') {
        Game.Projection.resetView();
      }
      if (e.key >= '1' && e.key <= String(Game.Config.HOTBAR_SLOTS)) {
        const slot = Number(e.key) - 1;
        Game.HUD.selectHotbarSlot(slot);
        if (Game.State.data.netMode === 'client') {
          Game.Net.sendAction({ type: 'selectHotbarSlot', slot });
        }
      }
      if (e.key === 'Escape') {
        Game.HUD.closeAllModals();
      }
    });

    window.addEventListener('keyup', e => {
      this.keys[e.key] = false;
    });

    document.querySelectorAll('.ctrl-btn[data-key]').forEach(btn => {
      const k = btn.dataset.key;
      const set = val => e => {
        e.preventDefault();
        this.keys[k] = val;
        btn.classList.toggle('pressed', val);
      };
      btn.addEventListener('pointerdown', set(true));
      btn.addEventListener('pointerup', set(false));
      btn.addEventListener('pointerleave', set(false));
    });

    document.getElementById('upgradeBtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      Game.HUD.openUpgradeModal();
    });

    document.getElementById('closeUpgradeModal').onclick = () => Game.HUD.closeUpgradeModal();

    document.getElementById('sellBtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      if (Game.State.data.netMode === 'client') {
        const target = Game.World.getLookedAtSellable();
        if (target) Game.Net.sendAction({ type: 'sellTarget', kind: target.kind, id: target.ref && target.ref.id, r: target.r, c: target.c });
      } else {
        Game.World.sellLookedAtStructure();
      }
    });

    document.getElementById('placeBtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      Game.Entities.placeClick();
    });

    document.getElementById('settingsBtn').onclick = () => Game.HUD.openSettingsModal();
    document.getElementById('closeSettingsModal').onclick = () => Game.HUD.closeSettingsModal();

    const zoomInBtn = document.getElementById('zoomInBtn');
    const zoomOutBtn = document.getElementById('zoomOutBtn');
    const zoomResetBtn = document.getElementById('zoomResetBtn');
    if (zoomInBtn) {
      zoomInBtn.onclick = () => Game.Projection.setZoom(Game.Projection.zoom * 1.15, null, null, canvas);
    }
    if (zoomOutBtn) {
      zoomOutBtn.onclick = () => Game.Projection.setZoom(Game.Projection.zoom / 1.15, null, null, canvas);
    }
    if (zoomResetBtn) {
      zoomResetBtn.onclick = () => Game.Projection.resetView();
    }

    document.getElementById('helperShopBtn').onclick = () => Game.HUD.openHelperModal();
    document.getElementById('closeHelperModal').onclick = () => Game.HUD.closeHelperModal();
    document.getElementById('tabHireBtn').onclick = () => Game.HUD.setHelperTab('HIRE');
    document.getElementById('tabManageBtn').onclick = () => Game.HUD.setHelperTab('MANAGE');

    document.getElementById('buildShopBtn').onclick = () => Game.HUD.openBuildModal();
    document.getElementById('closeBuildModal').onclick = () => Game.HUD.closeBuildModal();

    document.getElementById('resourceShopBtn').onclick = () => Game.HUD.openResourceModal();
    document.getElementById('closeResourceModal').onclick = () => Game.HUD.closeResourceModal();

    document.getElementById('soundBtn').onclick = () => {
      Game.Audio.toggle();
      Game.HUD.syncButtons();
    };

    document.getElementById('saveBtn').onclick = () => {
      Game.Storage.save();
      const btn = document.getElementById('saveBtn');
      btn.textContent = 'GESPEICHERT';
      setTimeout(() => { btn.textContent = 'SPEICHERN'; }, 1000);
    };

    document.getElementById('resetBtn').onclick = () => {
      if (Game.State.data.netMode === 'client') {
        Game.Net.sendAction({ type: 'resetGame' });
      } else {
        Game.Storage.clear();
      }
      Game.HUD.closeSettingsModal();
    };

    // Mausrad-Zoom direkt auf das Spielfeld (zum Mauszeiger hin)
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      Game.Projection.setZoom(Game.Projection.zoom * factor, e.clientX, e.clientY, canvas);
    }, { passive: false });

    canvas.addEventListener('contextmenu', e => e.preventDefault());

    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size === 2) {
          const pts = Array.from(this.activeTouches.values());
          this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this.lastPinchMid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
          return;
        }
      }

      // Mittlere/rechte Maustaste oder Alt+Klick verschiebt die Kamera
      if (e.button === 1 || e.button === 2 || e.altKey) {
        this.isPanning = true;
        this.panMoved = false;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
        return;
      }

      this.handlePointer(canvas, e, true);
    });

    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' && this.activeTouches.has(e.pointerId)) {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size === 2) {
          const pts = Array.from(this.activeTouches.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };
          if (this.lastPinchDist && this.lastPinchDist > 10) {
            const ratio = dist / this.lastPinchDist;
            Game.Projection.setZoom(Game.Projection.zoom * ratio, mid.x, mid.y, canvas);
          }
          if (this.lastPinchMid) {
            Game.Projection.panBy(mid.x - this.lastPinchMid.x, mid.y - this.lastPinchMid.y, canvas);
          }
          this.lastPinchDist = dist;
          this.lastPinchMid = mid;
          return;
        }
      }

      if (this.isPanning) {
        const dx = e.clientX - this.lastPanX;
        const dy = e.clientY - this.lastPanY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.panMoved = true;
        Game.Projection.panBy(dx, dy, canvas);
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
      }
    });

    const endPointer = e => {
      if (e.pointerType === 'touch') {
        this.activeTouches.delete(e.pointerId);
        if (this.activeTouches.size < 2) {
          this.lastPinchDist = null;
          this.lastPinchMid = null;
        }
      }
      if (this.isPanning) {
        this.isPanning = false;
      }
    };

    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
  },

  handlePointer(canvas, e, isClick) {
    const wPos = Game.Projection.clientToWorld(e.clientX, e.clientY, canvas);
    if (Game.State.data.netMode === 'client') {
      Game.World.interactAt(wPos.wx, wPos.wy, false);
      Game.Net.sendAction({ type: 'interactAt', wx: wPos.wx, wy: wPos.wy, isClick });
    } else {
      Game.World.interactAt(wPos.wx, wPos.wy, isClick);
    }
  }
};
