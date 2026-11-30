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

  drawHedgehog(ctx, wx, wy, wz, dir, carryItems, isPlayer) {
    const { toScreen, drawBox } = Game.Projection;
    const s = toScreen(wx, wy, wz);
    const faceDir = dir < 0 ? -1 : 1;

    // Dezente Laufbewegung anhand der Weltposition (kein Zusatz-State noetig)
    const walkPhase = (wx * 0.16 + wy * 0.16);
    const step = Math.sin(walkPhase) * 2.2;
    const bob = Math.abs(Math.cos(walkPhase)) * 1.1;

    // Farbpalette: Hauptcharakter im warmen Cartoon-Stil, Helfer klar unterscheidbar
    const pal = isPlayer
      ? {
          quillDark: '#4a3222',
          quillMain: '#6b4730',
          quillLight: '#9c6f4e',
          quillTip: '#d7b89c',
          skin: '#f6d5b0',
          skinShade: '#e3b587',
          cheek: '#f29b7e',
          bandana: '#e5534b'
        }
      : {
          quillDark: '#37474f',
          quillMain: '#546e7a',
          quillLight: '#78909c',
          quillTip: '#cfd8dc',
          skin: '#f3d2ad',
          skinShade: '#dfb080',
          cheek: '#e89b84',
          bandana: '#20b8f9'
        };

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Weicher Bodenschatten
    ctx.fillStyle = 'rgba(13, 15, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(faceDir, 1);
    ctx.translate(0, -bob);

    const outline = '#0d0f12';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;

    // 1. Hinteres Beinchen / Pfoetchen
    ctx.fillStyle = pal.skinShade;
    ctx.beginPath();
    ctx.roundRect(-8 - step, -3.5, 6.5, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    // 2. Vorderes Beinchen / Pfoetchen
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.roundRect(2 + step, -3.5, 6.5, 6.5, 3);
    ctx.fill();
    ctx.stroke();

    // 3. Bauch- und Brustansatz
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(2, -7.5, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Aeussere Stachelkrone (charakteristischer Fächer wie im Referenz-Igel)
    const drawQuillCrown = () => {
      ctx.beginPath();
      ctx.moveTo(-13, -3.5);
      ctx.lineTo(-19.5, -6.5);
      ctx.lineTo(-14.5, -10.5);
      ctx.lineTo(-20.5, -14.5);
      ctx.lineTo(-13.5, -17.0);
      ctx.lineTo(-16.5, -22.5);
      ctx.lineTo(-9.0, -21.5);
      ctx.lineTo(-9.0, -27.0);
      ctx.lineTo(-2.5, -23.0);
      ctx.lineTo(1.5, -26.5);
      ctx.lineTo(5.0, -21.0);
      ctx.lineTo(9.5, -21.5);
      ctx.lineTo(9.0, -15.5);
      ctx.quadraticCurveTo(5.5, -6.5, -13, -3.5);
      ctx.closePath();
    };

    ctx.fillStyle = pal.quillMain;
    drawQuillCrown();
    ctx.fill();

    // Schattierung & helle Stachelspitzen innerhalb der Krone
    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.quillDark;
    ctx.fillRect(-22, -13, 34, 12);
    ctx.fillStyle = pal.quillTip;
    ctx.beginPath();
    ctx.moveTo(-21, -14.5);
    ctx.lineTo(-15, -14);
    ctx.lineTo(-17, -23);
    ctx.lineTo(-9, -20);
    ctx.lineTo(-9, -27.5);
    ctx.lineTo(-3, -22);
    ctx.lineTo(1.5, -27);
    ctx.lineTo(4.5, -20);
    ctx.lineTo(10, -22);
    ctx.lineTo(10, -28);
    ctx.lineTo(-22, -28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    drawQuillCrown();
    ctx.stroke();

    // 5. Innere Stachel-Reihe fuer mehr Tiefe
    ctx.fillStyle = pal.quillLight;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-11.5, -6.5);
    ctx.lineTo(-15.5, -9.5);
    ctx.lineTo(-11.0, -12.5);
    ctx.lineTo(-13.5, -16.5);
    ctx.lineTo(-7.5, -16.5);
    ctx.lineTo(-7.0, -20.5);
    ctx.lineTo(-2.0, -17.5);
    ctx.lineTo(2.0, -18.5);
    ctx.lineTo(3.5, -13.5);
    ctx.quadraticCurveTo(1.0, -7.5, -11.5, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Kleines Stirnband / Haarakzent oben am Kopf (wie der rot-blaue Akzent im Referenzbild)
    ctx.fillStyle = pal.bandana;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(1.5, -18.5, 6.5, 3.2, 1.5);
    ctx.fill();
    ctx.stroke();

    // 7. Kopf & niedliche spitze Igel-Schnauze
    ctx.fillStyle = pal.skin;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2.5, -16.5);
    ctx.quadraticCurveTo(10.5, -16.5, 14.5, -11.5);
    ctx.quadraticCurveTo(18.5, -9.8, 21.2, -8.5);
    ctx.quadraticCurveTo(19.5, -5.0, 13.0, -4.2);
    ctx.quadraticCurveTo(6.0, -3.5, 1.5, -7.0);
    ctx.quadraticCurveTo(-0.5, -12.0, 2.5, -16.5);
    ctx.closePath();
    ctx.fill();

    // Sanfter Wangenschatten unten an der Schnauze
    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.skinShade;
    ctx.fillRect(0, -6.5, 23, 5);
    ctx.restore();
    ctx.stroke();

    // 8. Kleines rundes Oehrchen
    ctx.fillStyle = pal.skin;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(3.0, -14.8, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.cheek;
    ctx.beginPath();
    ctx.arc(3.2, -14.8, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 9. Rosiges Baechen
    ctx.fillStyle = pal.cheek;
    ctx.beginPath();
    ctx.ellipse(9.5, -7.5, 2.4, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 10. Freundliches Auge mit Lichtreflex
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(10.5, -11.2, 2.1, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(11.1, -12.0, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // 11. Kleines Laecheln
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(13.2, -7.6, 2.5, 0.15 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // 12. Runde schwarze Stupsnase an der Spitze
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(21.2, -8.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(20.6, -9.2, 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Getragene Items sauber ueber den Stacheln stapeln (Rohstein, Erz-Block, Staub-Korb, polierter/edler Block)
    if (!Array.isArray(carryItems)) return;
    for (let i = 0; i < carryItems.length; i++) {
      const it = carryItems[i];
      let cFront = '#607d8b';
      let cTop = '#b0bec5';
      let w = 20;
      let h = 12;

      if (it.kind === 'PLACEABLE_BLOCK') {
        const bDef = Game.Economy.getBlockDef(it.blockType || 'STONE');
        cFront = bDef.front;
        cTop = bDef.top;
      } else if (it.kind === 'ORE_BLOCK') {
        const mDef = Game.Config.MINES[it.mat];
        cFront = mDef ? mDef.front : '#607d8b';
        cTop = mDef ? mDef.top : '#b0bec5';
        w = 18;
      } else if (it.kind === 'DUST_BASKET') {
        const mDef = Game.Config.MINES[it.mat];
        cFront = '#6d4c41';
        cTop = mDef ? mDef.dust : '#ffffff';
        w = 16;
        h = 10;
      }

      drawBox(ctx, wx - w / 2, wy - w / 2, wz + 23 + i * 13, w, w, h, cFront, cTop);
    }
  },

  draw(ctx) {
    const s = Game.State.data;
    const { toScreen } = Game.Projection;

    const actors = [...s.workers, { ...s.player, isPlayer: true }].sort((a, b) => a.wy - b.wy);
    actors.forEach(a => {
      const wz = this.getActorZ(a.wx, a.wy);
      this.drawHedgehog(ctx, a.wx, a.wy, wz, a.dir || 1, a.carryItems || [], !!a.isPlayer);
    });

    s.particles.forEach(pt => {
      const p = toScreen(pt.wx, pt.wy, pt.wz);
      ctx.fillStyle = pt.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    });

    ctx.font = 'bold 16px sans-serif';
    s.popups.forEach(pop => {
      const p = toScreen(pop.wx, pop.wy, pop.wz);
      ctx.fillStyle = '#0d0f12';
      ctx.fillText(pop.text, p.x + 2, p.y + 2);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText(pop.text, p.x, p.y);
    });
  }
};
