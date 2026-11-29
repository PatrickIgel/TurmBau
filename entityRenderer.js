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

  drawHedgehog(ctx, wx, wy, wz, dir, carryCount, carryType, rolling, isPlayer) {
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

    const tier = Game.Economy.getTier();
    const cFront = carryType === 'RAW' ? '#607d8b' : tier.front;
    const cTop = carryType === 'RAW' ? '#b0bec5' : tier.top;
    for (let i = 0; i < carryCount; i++) {
      drawBox(ctx, wx - 10, wy - 10, wz + 20 + i * 13, 20, 20, 12, cFront, cTop);
    }
  },

  draw(ctx) {
    const s = Game.State.data;
    const { toScreen } = Game.Projection;

    const actors = [...s.workers, { ...s.player, isPlayer: true }].sort((a, b) => a.wy - b.wy);
    actors.forEach(a => {
      const wz = this.getActorZ(a.wx, a.wy);
      this.drawHedgehog(ctx, a.wx, a.wy, wz, a.dir || 1, a.carry || 0, a.carryType, a.rolling, !!a.isPlayer);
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
