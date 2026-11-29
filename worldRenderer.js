window.Game = window.Game || {};

Game.WorldRenderer = {
  draw(ctx) {
    const { W, H, OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS, TILES, TIERS, FLOORS_PER_TIER } = Game.Config;
    const { drawBox } = Game.Projection;
    const s = Game.State.data;
    const tier = Game.Economy.getTier();

    // Himmel
    const sky = ctx.createLinearGradient(0, 0, 0, 240);
    sky.addColorStop(0, '#64b5f6');
    sky.addColorStop(1, '#bbdefb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Bodenplatte (schraege Frontansicht ohne Seitenschraege)
    drawBox(ctx, 0, 0, 0, 1160, 460, 34, '#5d4037', '#7cb342');

    // Steinbruch & Lager (Links)
    drawBox(ctx, 14, 18, 0, 72, 420, 74, '#546e7a', '#90a4ae');
    for (let i = 0; i < s.quarry.stored; i++) {
      const col = i % 2;
      const row = Math.floor((i % 14) / 2);
      const lvl = Math.floor(i / 14);
      drawBox(ctx, 102 + col * 28, 36 + row * 54, lvl * 14, 24, 24, 13, tier.front, tier.top);
    }

    // Boden-Raster, Wege & Hindernisse (Mitte)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = GX + c * TILE;
        const wy = GY + r * TILE;
        const cell = s.grid[r][c];
        const sx = OX + wx;
        const sy = OY + wy * YSCALE;
        const sh = TILE * YSCALE;

        if (cell === TILES.PATH) {
          ctx.fillStyle = '#d7ccc8';
          ctx.fillRect(sx, sy, TILE, sh);
        } else if (cell === TILES.FAST_PATH) {
          ctx.fillStyle = '#ffd54f';
          ctx.fillRect(sx, sy, TILE, sh);
        } else if (cell === TILES.WATER) {
          ctx.fillStyle = '#29b6f6';
          ctx.fillRect(sx, sy, TILE, sh);
        }

        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, TILE, sh);

        if (cell === TILES.ROCK) {
          drawBox(ctx, wx + 6, wy + 6, 0, TILE - 12, TILE - 12, 24, '#455a64', '#90a4ae');
        }
      }
    }

    // 8x8 Turm (Rechts)
    const tx = 900, ty = 110, bs = 27, bh = 13;
    const prevFloors = Math.min(6, s.floor - 1);
    drawBox(ctx, tx - 8, ty - 8, 0, 8 * bs + 16, 8 * bs + 16, 6, '#3e2723', '#795548');

    for (let f = 0; f < prevFloors; f++) {
      const fTierIdx = Math.min(TIERS.length - 1, Math.floor((s.floor - 1 - (prevFloors - f)) / FLOORS_PER_TIER));
      const fTier = TIERS[fTierIdx];
      drawBox(ctx, tx, ty, 6 + f * bh, 8 * bs, 8 * bs, bh, fTier.front, fTier.top);
    }

    const baseZ = 6 + prevFloors * bh;
    for (let gz = 0; gz < 8; gz++) {
      for (let gx = 0; gx < 8; gx++) {
        if (s.tower.grid[gz * 8 + gx]) {
          drawBox(ctx, tx + gx * bs, ty + gz * bs, baseZ, bs, bs, bh, tier.front, tier.top);
        }
      }
    }
  }
};
