window.Game = window.Game || {};

Game.WorldRenderer = {
  draw(ctx) {
    const { W, H, OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS, TILES, TIERS, FLOORS_PER_TIER } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;
    const s = Game.State.data;
    const tier = Game.Economy.getTier();

    // Gesamte Bildschirmflaeche mit gruenem Gras fuellen
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(0, 0, W, H);

    // 1. Steinbruch & Rohstein-Lager (Links)
    drawBox(ctx, 10, -175, 0, 58, 800, 74, '#455a64', '#78909c');
    for (let i = 0; i < s.quarry.rawStored; i++) {
      const col = i % 2;
      const row = Math.floor((i % 26) / 2);
      const lvl = Math.floor(i / 26);
      drawBox(ctx, 78 + col * 24, -155 + row * 58, lvl * 12, 20, 20, 11, '#607d8b', '#b0bec5');
    }

    // 2. Erweitertes Boden-Raster & Wege
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (Game.Pathfinding.isMasonCell(r, c)) continue;
        const wx = GX + c * TILE;
        const wy = GY + r * TILE;
        const cell = s.grid[r][c];
        const sx = OX + wx;
        const sy = OY + wy * YSCALE;
        const sh = TILE * YSCALE;

        if (cell === TILES.PATH) {
          ctx.fillStyle = '#d7ccc8';
          ctx.fillRect(sx, sy, TILE, sh);
        }

        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, TILE, sh);
      }
    }

    // 3. Steinmetz-Station (Mitte des Spielfelds)
    // Plattform
    drawBox(ctx, 456, 152, 0, 132, 152, 10, '#5d4037', '#8d6e63');
    // Werkbank / Amboss in der Mitte
    drawBox(ctx, 504, 185, 10, 36, 86, 26, '#37474f', '#90a4ae');

    // Rohstein-Eingangslager (Links auf der Steinmetz-Plattform)
    for (let i = 0; i < s.mason.rawInput; i++) {
      const col = i % 2;
      const row = Math.floor((i % 10) / 2);
      const lvl = Math.floor(i / 10);
      drawBox(ctx, 462 + col * 18, 162 + row * 26, 10 + lvl * 11, 16, 16, 10, '#607d8b', '#b0bec5');
    }

    // Fertige Bausteine Ausgangslager (Rechts auf der Steinmetz-Plattform)
    for (let i = 0; i < s.mason.cutStored; i++) {
      const col = i % 2;
      const row = Math.floor((i % 10) / 2);
      const lvl = Math.floor(i / 10);
      drawBox(ctx, 546 + col * 18, 162 + row * 26, 10 + lvl * 11, 16, 16, 10, tier.front, tier.top);
    }

    // Fortschrittsbalken ueber dem Steinmetz
    if (s.mason.progress > 0) {
      const barPos = toScreen(498, 180, 52);
      ctx.fillStyle = '#111';
      ctx.fillRect(barPos.x, barPos.y, 48, 7);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(barPos.x + 1, barPos.y + 1, 46 * Math.min(1, s.mason.progress), 5);
    }

    // 4. 8x8 Turm (Rechts)
    const tx = 990, ty = 110, bs = 26, bh = 13;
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
