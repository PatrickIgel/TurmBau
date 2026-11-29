window.Game = window.Game || {};

Game.Projection = {
  toScreen(wx, wy, wz = 0) {
    const { OX, OY, YSCALE } = Game.Config;
    return { x: OX + wx, y: OY + wy * YSCALE - wz };
  },

  toWorld(sx, sy) {
    const { OX, OY, YSCALE } = Game.Config;
    return { wx: sx - OX, wy: (sy - OY) / YSCALE };
  },

  drawBox(ctx, wx, wy, wz, w, d, h, cFront, cTop) {
    const { OX, OY, YSCALE } = Game.Config;
    const x = OX + wx;
    const yBack = OY + wy * YSCALE - wz;
    const yFront = OY + (wy + d) * YSCALE - wz;

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#111';

    ctx.fillStyle = cFront;
    ctx.fillRect(x, yFront - h, w, h);
    ctx.strokeRect(x, yFront - h, w, h);

    ctx.fillStyle = cTop;
    ctx.fillRect(x, yBack - h, w, yFront - yBack);
    ctx.strokeRect(x, yBack - h, w, yFront - yBack);
  }
};
