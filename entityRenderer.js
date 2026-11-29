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

  drawHedgehog(ctx, wx, wy, wz, dir, carryItems, rolling, isPlayer) {
    const { toScreen, drawBox } = Game.Projection;
    const s = toScreen(wx, wy, wz);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#111';

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rolling) {
      ctx.fillStyle = isPlayer ? '#6d4c41' : '#546e7a';
      ctx.beginPath();
      ctx.arc(0, -10, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.scale(dir, 1);
    ctx.fillStyle = isPlayer ? '#5d4037' : '#455a64';
    ctx.beginPath();
    ctx.arc(-2, -10, 15, Math.PI, 0);
    ctx.lineTo(14, -4);
    ctx.lineTo(-16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe0b2';
    ctx.beginPath();
    ctx.moveTo(10, -12);
    ctx.lineTo(22, -6);
    ctx.lineTo(10, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(22, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Getragene Items auf dem Ruecken stapeln (Rohstein, Erz-Block, Staub-Korb, polierter/edler Block)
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

      drawBox(ctx, wx - w / 2, wy - w / 2, wz + 20 + i * 13, w, w, h, cFront, cTop);
    }
  },

  draw(ctx) {
    const s = Game.State.data;
    const { toScreen } = Game.Projection;

    const actors = [...s.workers, { ...s.player, isPlayer: true }].sort((a, b) => a.wy - b.wy);
    actors.forEach(a => {
      const wz = this.getActorZ(a.wx, a.wy);
      this.drawHedgehog(ctx, a.wx, a.wy, wz, a.dir || 1, a.carryItems || [], a.rolling, !!a.isPlayer);
    });

    s.particles.forEach(pt => {
      const p = toScreen(pt.wx, pt.wy, pt.wz);
      ctx.fillStyle = pt.color;
      ctx.fillRect(p.x, p.y, 5, 5);
    });

    ctx.font = 'bold 16px sans-serif';
    s.popups.forEach(pop => {
      const p = toScreen(pop.wx, pop.wy, pop.wz);
      ctx.fillStyle = '#111';
      ctx.fillText(pop.text, p.x + 2, p.y + 2);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText(pop.text, p.x, p.y);
    });
  }
};
