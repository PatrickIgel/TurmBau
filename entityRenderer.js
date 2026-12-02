window.Game = window.Game || {};

Game.EntityRenderer = {
  getActorZ(wx, wy) {
    const s = Game.State.data;
    const { TX, TY, BS, BH } = Game.Config.TOWER;
    const size = 8 * BS;
    if (wx >= TX - 6 && wx <= TX + size + 6 && wy >= TY - 6 && wy <= TY + size + 6) {
      const prevFloors = Math.min(6, s.floor - 1);
      return 6 + prevFloors * BH;
    }
    return 0;
  },

  HEDGEHOG_COLORS: {
    brown: {
      label: 'Klassisch Braun',
      swatch: '#6e5e54',
      quillDark: '#2f2926',
      quillMain: '#473e39',
      quillMid: '#6e5e54',
      quillTip: '#d9c2a9',
      pinA: '#e5534b',
      pinB: '#20b8f9'
    },
    blue: {
      label: 'Blau',
      swatch: '#1e88e5',
      quillDark: '#0d2b4e',
      quillMain: '#154c8a',
      quillMid: '#1e88e5',
      quillTip: '#90caf9',
      pinA: '#ffd54f',
      pinB: '#ffffff'
    },
    red: {
      label: 'Rot',
      swatch: '#e53935',
      quillDark: '#4a1010',
      quillMain: '#8e1c1c',
      quillMid: '#d32f2f',
      quillTip: '#ffab91',
      pinA: '#ffd54f',
      pinB: '#ffffff'
    },
    green: {
      label: 'Grün',
      swatch: '#43a047',
      quillDark: '#123819',
      quillMain: '#1f5e2a',
      quillMid: '#388e3c',
      quillTip: '#a5d6a7',
      pinA: '#ffca28',
      pinB: '#ffffff'
    },
    gold: {
      label: 'Gold',
      swatch: '#ffb300',
      quillDark: '#593b00',
      quillMain: '#9e6b00',
      quillMid: '#e09f00',
      quillTip: '#fff176',
      pinA: '#e53935',
      pinB: '#ffffff'
    },
    violet: {
      label: 'Violett',
      swatch: '#8e24aa',
      quillDark: '#2c0d3d',
      quillMain: '#521970',
      quillMid: '#8e24aa',
      quillTip: '#e1bee7',
      pinA: '#ffd54f',
      pinB: '#4dd0e1'
    },
    orange: {
      label: 'Orange',
      swatch: '#fb8c00',
      quillDark: '#4d2200',
      quillMain: '#994600',
      quillMid: '#ef6c00',
      quillTip: '#ffcc80',
      pinA: '#29b6f6',
      pinB: '#ffffff'
    },
    white: {
      label: 'Weiß',
      swatch: '#eceff1',
      quillDark: '#78909c',
      quillMain: '#b0bec5',
      quillMid: '#dfe6e9',
      quillTip: '#ffffff',
      pinA: '#e53935',
      pinB: '#1e88e5'
    },
    black: {
      label: 'Schwarz',
      swatch: '#212529',
      quillDark: '#0b0d0f',
      quillMain: '#181b20',
      quillMid: '#2d323b',
      quillTip: '#788292',
      pinA: '#ffd54f',
      pinB: '#e53935'
    }
  },

  getPlayerPalette(colorKey) {
    const c = this.HEDGEHOG_COLORS[colorKey] || this.HEDGEHOG_COLORS.brown;
    return {
      quillDark: c.quillDark,
      quillMain: c.quillMain,
      quillMid: c.quillMid,
      quillTip: c.quillTip,
      faceMain: '#f7e1c6',
      faceShade: '#e3c39d',
      earInner: '#dca88e',
      pinA: c.pinA,
      pinB: c.pinB
    };
  },

  _spriteCache: {},

  getHedgehogSprite(isPlayer, colorKey) {
    const key = isPlayer ? ('p_' + (colorKey || 'brown')) : 'worker';
    if (this._spriteCache[key]) return this._spriteCache[key];

    const pal = isPlayer
      ? this.getPlayerPalette(colorKey)
      : {
          quillDark: '#263238',
          quillMain: '#37474f',
          quillMid: '#546e7a',
          quillTip: '#cfd8dc',
          faceMain: '#f5dec2',
          faceShade: '#dfc09a',
          earInner: '#d4a38a',
          pinA: '#20b8f9',
          pinB: '#facc15'
        };

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 48;
    const h = 44;
    const ox = 24;
    const oy = 36;

    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.translate(ox, oy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const outline = '#0d0f12';

    const drawOuterSpikes = () => {
      ctx.beginPath();
      ctx.moveTo(-11.5, -3.2);
      ctx.lineTo(-15.5, -5.5);
      ctx.lineTo(-12.2, -8.2);
      ctx.lineTo(-16.5, -11.2);
      ctx.lineTo(-12.4, -13.6);
      ctx.lineTo(-15.6, -17.4);
      ctx.lineTo(-11.0, -18.4);
      ctx.lineTo(-12.4, -22.8);
      ctx.lineTo(-7.6, -21.8);
      ctx.lineTo(-7.0, -26.2);
      ctx.lineTo(-2.6, -23.6);
      ctx.lineTo(-0.2, -26.8);
      ctx.lineTo(2.8, -23.2);
      ctx.lineTo(6.2, -24.4);
      ctx.lineTo(6.8, -20.2);
      ctx.quadraticCurveTo(10.5, -18.5, 12.2, -13.5);
      ctx.quadraticCurveTo(15.2, -11.8, 16.4, -9.8);
      ctx.quadraticCurveTo(15.6, -5.2, 10.5, -3.6);
      ctx.quadraticCurveTo(2.0, -2.6, -11.5, -3.2);
      ctx.closePath();
    };

    ctx.fillStyle = pal.quillMain;
    drawOuterSpikes();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.quillDark;
    ctx.fillRect(-18, -11, 26, 10);

    ctx.fillStyle = pal.quillTip;
    ctx.beginPath();
    ctx.moveTo(-16.5, -5.5);
    ctx.lineTo(-13.5, -6.5);
    ctx.lineTo(-17.2, -11.2);
    ctx.lineTo(-13.6, -12.2);
    ctx.lineTo(-16.4, -17.6);
    ctx.lineTo(-12.2, -17.2);
    ctx.lineTo(-13.0, -23.2);
    ctx.lineTo(-8.8, -21.0);
    ctx.lineTo(-7.4, -26.8);
    ctx.lineTo(-3.8, -23.0);
    ctx.lineTo(-0.2, -27.2);
    ctx.lineTo(2.2, -22.6);
    ctx.lineTo(6.6, -24.8);
    } else {
      // 1. Kleine, animierte Pfoetchen unter dem Bauch
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = outline;

      ctx.fillStyle = pal.faceShade;
      ctx.beginPath();
      ctx.roundRect(-6.5 - step, -3.2, 4.6, 4.6, 2.0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.faceMain;
      ctx.beginPath();
      ctx.roundRect(2.0 + step, -3.2, 4.6, 4.6, 2.0);
      ctx.fill();
      ctx.stroke();

      // 2. Gecachter Vektor-Sprite des Igel-Koerpers (spart Clip-Pfade & Polygone pro Frame)
      const sprite = Game.EntityRenderer.getHedgehogSprite(isPlayer, colorKey);
      ctx.drawImage(sprite.canvas, -sprite.ox, -sprite.oy, sprite.w, sprite.h);

      ctx.restore();
    }restore();
    } else {
      // 1. Kleine, niedliche Pfoetchen unter dem Bauch
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = outline;

      ctx.fillStyle = pal.faceShade;
      ctx.beginPath();
      ctx.roundRect(-6.5 - step, -3.2, 4.6, 4.6, 2.0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.faceMain;
      ctx.beginPath();
      ctx.roundRect(2.0 + step, -3.2, 4.6, 4.6, 2.0);
      ctx.fill();
      ctx.stroke();

      // 2. Kompakter, runder Igel-Koerper & Stachelkuppel
      const drawOuterSpikes = () => {
        ctx.beginPath();
        ctx.moveTo(-11.5, -3.2);
        ctx.lineTo(-15.5, -5.5);
        ctx.lineTo(-12.2, -8.2);
        ctx.lineTo(-16.5, -11.2);
        ctx.lineTo(-12.4, -13.6);
        ctx.lineTo(-15.6, -17.4);
        ctx.lineTo(-11.0, -18.4);
        ctx.lineTo(-12.4, -22.8);
        ctx.lineTo(-7.6, -21.8);
        ctx.lineTo(-7.0, -26.2);
        ctx.lineTo(-2.6, -23.6);
        ctx.lineTo(-0.2, -26.8);
        ctx.lineTo(2.8, -23.2);
        ctx.lineTo(6.2, -24.4);
        ctx.lineTo(6.8, -20.2);
        ctx.quadraticCurveTo(10.5, -18.5, 12.2, -13.5);
        ctx.quadraticCurveTo(15.2, -11.8, 16.4, -9.8);
        ctx.quadraticCurveTo(15.6, -5.2, 10.5, -3.6);
        ctx.quadraticCurveTo(2.0, -2.6, -11.5, -3.2);
        ctx.closePath();
      };

      ctx.fillStyle = pal.quillMain;
      drawOuterSpikes();
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = pal.quillDark;
      ctx.fillRect(-18, -11, 26, 10);

      ctx.fillStyle = pal.quillTip;
      ctx.beginPath();
      ctx.moveTo(-16.5, -5.5);
      ctx.lineTo(-13.5, -6.5);
      ctx.lineTo(-17.2, -11.2);
      ctx.lineTo(-13.6, -12.2);
      ctx.lineTo(-16.4, -17.6);
      ctx.lineTo(-12.2, -17.2);
      ctx.lineTo(-13.0, -23.2);
      ctx.lineTo(-8.8, -21.0);
      ctx.lineTo(-7.4, -26.8);
      ctx.lineTo(-3.8, -23.0);
      ctx.lineTo(-0.2, -27.2);
      ctx.lineTo(2.2, -22.6);
      ctx.lineTo(6.6, -24.8);
      ctx.lineTo(7.5, -27.5);
      ctx.lineTo(-18.0, -27.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.lineWidth = 1.9;
      ctx.strokeStyle = outline;
      drawOuterSpikes();
      ctx.stroke();

      // 3. Innere zweite Stachelreihe
      ctx.fillStyle = pal.quillMid;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10.0, -6.5);
      ctx.lineTo(-12.6, -8.8);
      ctx.lineTo(-9.6, -11.2);
      ctx.lineTo(-11.8, -14.2);
      ctx.lineTo(-8.2, -15.2);
      ctx.lineTo(-8.6, -18.8);
      ctx.lineTo(-4.8, -17.8);
      ctx.lineTo(-3.6, -21.0);
      ctx.lineTo(-0.4, -18.8);
      ctx.lineTo(2.2, -19.6);
      ctx.lineTo(2.8, -16.0);
      ctx.quadraticCurveTo(0.5, -8.0, -10.0, -6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 4. Rundes Gesicht & Stupsschnauze
      const drawFace = () => {
        ctx.beginPath();
        ctx.moveTo(2.6, -18.2);
        ctx.quadraticCurveTo(9.2, -18.0, 11.8, -13.2);
        ctx.quadraticCurveTo(14.8, -11.6, 16.2, -9.8);
        ctx.quadraticCurveTo(15.4, -5.2, 10.2, -3.6);
        ctx.quadraticCurveTo(3.5, -2.8, -0.8, -5.2);
        ctx.quadraticCurveTo(-2.5, -11.5, 2.6, -18.2);
        ctx.closePath();
      };

      ctx.fillStyle = pal.faceMain;
      drawFace();
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = pal.faceShade;
      ctx.fillRect(-3, -5.8, 20, 4);
      ctx.restore();

      ctx.lineWidth = 1.8;
      ctx.strokeStyle = outline;
      drawFace();
      ctx.stroke();

      // 5. Zwei kleine Farb-Spangen oben am Stirnansatz
      ctx.lineWidth = 1.3;
      ctx.fillStyle = pal.pinA;
      ctx.beginPath();
      ctx.roundRect(1.8, -19.6, 3.2, 2.2, 1.0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.pinB;
      ctx.beginPath();
      ctx.roundRect(4.6, -19.0, 3.2, 2.2, 1.0);
      ctx.fill();
      ctx.stroke();

      // 6. Kleines rundes Oehrchen am Hinterkopf
      ctx.fillStyle = pal.faceMain;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(1.2, -14.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.earInner;
      ctx.beginPath();
      ctx.arc(1.4, -14.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // 7. Auge mit Glanzpunkt
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(8.2, -12.2, 1.8, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8.7, -13.0, 0.75, 0, Math.PI * 2);
      ctx.fill();

      // 8. Froehliches Laecheln
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(9.8, -8.3, 2.4, 0.12 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();

      // 9. Kleine schwarze Stupsnase
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(16.2, -9.8, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(15.7, -10.3, 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Getragene Items sauber ueber den Stacheln stapeln
    if (!Array.isArray(carryItems) || carryItems.length === 0) return;
    const rawDef = Game.Config.BLOCK_TYPES.RAW || { front: '#62757f', top: '#8c9ea8' };
    for (let i = 0; i < carryItems.length; i++) {
      const it = carryItems[i];
      let cFront = rawDef.front;
      let cTop = rawDef.top;
      let bType = 'RAW';
      let w = 20;
      let h = 12;

      if (it.kind === 'PLACEABLE_BLOCK') {
        bType = it.blockType || 'STONE';
        const bDef = Game.Economy.getBlockDef(bType);
        cFront = bDef.front;
        cTop = bDef.top;
      } else if (it.kind === 'ORE_BLOCK') {
        bType = it.mat || null;
        const mDef = Game.Config.MINES[it.mat];
        cFront = mDef ? mDef.front : rawDef.front;
        cTop = mDef ? mDef.top : rawDef.top;
        w = 18;
      } else if (it.kind === 'DUST_BASKET') {
        bType = null;
        const mDef = Game.Config.MINES[it.mat];
        cFront = '#6d4c41';
        cTop = mDef ? mDef.dust : '#ffffff';
        w = 16;
        h = 10;
      }

      drawBox(ctx, wx - w / 2, wy - w / 2, wz + 26 + i * 13, w, w, h, cFront, cTop, bType);
    }
  },

  draw(ctx) {
    const s = Game.State.data;
    const { toScreen } = Game.Projection;
    const ER = Game.EntityRenderer;
    const cam = Game.Projection.getCamera(ctx.canvas);
    const visBounds = Game.Projection.getVisibleWorldBounds(ctx.canvas, 70);
    const lowDetail = visBounds.zoom < 0.72;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(cam.offsetX * cam.dpr, cam.offsetY * cam.dpr);
    ctx.scale(cam.scale * cam.dpr, cam.scale * cam.dpr);

    const visibleActors = [];
    for (let i = 0; i < s.workers.length; i++) {
      const w = s.workers[i];
      if (w.wx >= visBounds.minWx && w.wx <= visBounds.maxWx && w.wy >= visBounds.minWy && w.wy <= visBounds.maxWy) {
        visibleActors.push(w);
      }
    }
    const p = s.player;
    if (p.wx >= visBounds.minWx && p.wx <= visBounds.maxWx && p.wy >= visBounds.minWy && p.wy <= visBounds.maxWy) {
      visibleActors.push({ ...p, isPlayer: true, playerTag: s.player2 && s.player2.active ? 'P1' : '' });
    }
    const p2 = s.player2;
    if (p2 && p2.active && p2.wx >= visBounds.minWx && p2.wx <= visBounds.maxWx && p2.wy >= visBounds.minWy && p2.wy <= visBounds.maxWy) {
      visibleActors.push({ ...p2, isPlayer: true, playerTag: 'P2' });
    }
    visibleActors.sort((a, b) => a.wy - b.wy);

    for (let i = 0; i < visibleActors.length; i++) {
      const a = visibleActors[i];
      const wz = ER.getActorZ(a.wx, a.wy);
      ER.drawHedgehog(ctx, a.wx, a.wy, wz, a.dir || 1, a.carryItems || [], !!a.isPlayer, lowDetail, a.color || 'brown');
      if (a.playerTag && !lowDetail) {
        const tagPos = toScreen(a.wx, a.wy, wz + 34 + (a.carryItems ? a.carryItems.length * 13 : 0));
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0d0f12';
        ctx.fillText(a.playerTag, tagPos.x + 1, tagPos.y + 1);
        ctx.fillStyle = a.playerTag === 'P1' ? '#ffd54f' : '#4dd0e1';
        ctx.fillText(a.playerTag, tagPos.x, tagPos.y);
        ctx.textAlign = 'start';
      }
    }

    for (let i = 0; i < s.particles.length; i++) {
      const pt = s.particles[i];
      if (pt.wx < visBounds.minWx || pt.wx > visBounds.maxWx || pt.wy < visBounds.minWy || pt.wy > visBounds.maxWy) {
        continue;
      }
      const pos = toScreen(pt.wx, pt.wy, pt.wz);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pos.x, pos.y, 5, 5);
    }

    if (s.popups.length > 0) {
      ctx.font = 'bold 16px sans-serif';
      for (let i = 0; i < s.popups.length; i++) {
        const pop = s.popups[i];
        if (pop.wx < visBounds.minWx || pop.wx > visBounds.maxWx || pop.wy < visBounds.minWy || pop.wy > visBounds.maxWy) {
          continue;
        }
        const pos = toScreen(pop.wx, pop.wy, pop.wz);
        ctx.fillStyle = '#0d0f12';
        ctx.fillText(pop.text, pos.x + 2, pos.y + 2);
        ctx.fillStyle = '#ffeb3b';
        ctx.fillText(pop.text, pos.x, pos.y);
      }
    }

    ctx.restore();
  }
};
