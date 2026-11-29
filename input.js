window.Game = window.Game || {};

Game.Input = {
  keys: {},
  painting: false,

  triggerAction() {
    const p = Game.State.data.player;
    const mine = Game.World.getMineAt(p.wx, p.wy, 16);
    if (mine && mine.state.unlocked) {
      Game.Entities.oreMineClick(mine.key);
      return;
    }
    const crSt = Game.World.getCrusherAt(p.wx, p.wy, 16);
    if (crSt) {
      Game.Entities.crushClick(crSt);
      return;
    }
    const rfSt = Game.World.getRefinerAt(p.wx, p.wy, 16);
    if (rfSt) {
      Game.Entities.refineClick(rfSt);
      return;
    }
    const st = Game.World.getMasonAt(p.wx, p.wy, 16);
    if (st) {
      Game.Entities.cutClick(st);
    } else {
      Game.Entities.mineClick();
    }
  },

  init(canvas) {
    window.addEventListener('keydown', e => {
      this.keys[e.key] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.triggerAction();
      }
      if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        if (Game.Entities.placeClick()) {
          e.preventDefault();
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        Game.World.rotateBuildDir();
      }
      if (e.key >= '1' && e.key <= String(Game.Config.HOTBAR_SLOTS)) {
        Game.HUD.selectHotbarSlot(Number(e.key) - 1);
      }
      if (e.key === 'Escape') {
        Game.HUD.closeHelperModal();
        Game.HUD.closeBuildModal();
        Game.HUD.closeResourceModal();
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

    document.getElementById('actBtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      this.triggerAction();
    });

    document.getElementById('placeBtn').addEventListener('pointerdown', e => {
      e.preventDefault();
      Game.Entities.placeClick();
    });

    document.getElementById('toolMove').onclick = () => Game.World.setTool('MOVE');
    document.getElementById('toolErase').onclick = () => Game.World.setTool('ERASE');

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
      Game.Storage.clear();
    };

    canvas.addEventListener('pointerdown', e => {
      this.painting = true;
      this.handlePointer(canvas, e, true);
    });
    canvas.addEventListener('pointermove', e => {
      if (this.painting) this.handlePointer(canvas, e, false);
    });
    window.addEventListener('pointerup', () => {
      this.painting = false;
    });
  },

  handlePointer(canvas, e, isClick) {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (Game.Config.W / rect.width);
    const sy = (e.clientY - rect.top) * (Game.Config.H / rect.height);
    const wPos = Game.Projection.toWorld(sx, sy);
    Game.World.interactAt(wPos.wx, wPos.wy, isClick);
  }
};
