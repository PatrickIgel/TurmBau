window.Game = window.Game || {};

Game.WorldRenderer = {
  draw(ctx) {
    const { W, H, OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS, TILES, TIERS, FLOORS_PER_TIER, TOWER } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;
    const s = Game.State.data;
    const tier = Game.Economy.getTier();

    // Gesamte Bildschirmflaeche mit gruenem Gras fuellen
    ctx.fillStyle = '#7cb342';
    ctx.fillRect(0, 0, W, H);

    // 1. Steinbruch & quadratisches Rohstein-Lager (Links)
    drawBox(ctx, 10, 10, 0, 58, 530, 50, '#455a64', '#78909c');
    for (let i = 0; i < s.quarry.rawStored; i++) {
      const col = i % 2;
      const row = Math.floor((i % 26) / 2);
      const lvl = Math.floor(i / 26);
      drawBox(ctx, 84 + col * 24, 24 + row * 38, lvl * 12, 20, 20, 11, '#607d8b', '#b0bec5');
    }

    // 2. Quadratisches Boden-Raster & Wege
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

    // Bau-Vorschau auf dem Raster (wenn Inventar-Item ausgewaehlt ist)
    const preview = Game.World.getBuildPreview(s.player.wx, s.player.wy);
    if (preview) {
      const px = OX + GX + preview.c * TILE;
      const py = OY + (GY + preview.r * TILE) * YSCALE;
      const pw = preview.w * TILE;
      const ph = preview.h * TILE * YSCALE;
      ctx.fillStyle = preview.valid ? 'rgba(255, 213, 79, 0.35)' : 'rgba(229, 57, 53, 0.35)';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = preview.valid ? '#ffd54f' : '#e53935';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px, py, pw, ph);
    }

    // 3. Alle 3x3 Steinmetz-Stationen (75x75)
    for (const st of s.masonStations) {
      const b = Game.World.getStationBounds(st);
      drawBox(ctx, b.x1, b.y1, 0, b.size, b.size, 8, '#5d4037', '#8d6e63');
      drawBox(ctx, b.cx - 9, b.y1 + 14, 8, 18, b.size - 28, 18, '#37474f', '#90a4ae');

      // Rohstein-Eingangslager (links auf dem Tisch)
      for (let i = 0; i < st.rawInput; i++) {
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.x1 + 3 + col * 12, b.y1 + 7 + row * 16, 8 + lvl * 9, 10, 10, 8, '#607d8b', '#b0bec5');
      }

      // Fertige Bausteine Ausgangslager (rechts auf dem Tisch)
      for (let i = 0; i < st.cutStored; i++) {
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.cx + 12 + col * 12, b.y1 + 7 + row * 16, 8 + lvl * 9, 10, 10, 8, tier.front, tier.top);
      }

      if (st.progress > 0) {
        const barPos = toScreen(b.cx - 24, b.y1, 36);
        ctx.fillStyle = '#111';
        ctx.fillRect(barPos.x, barPos.y, 48, 7);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(barPos.x + 1, barPos.y + 1, 46 * Math.min(1, st.progress), 5);
      }
    }

    // 4. Ablage-Palette vor der Baugruppe (fuer angelieferte Bausteine)
    drawBox(ctx, 750, 178, 0, 48, 198, 5, '#4e342e', '#795548');
    for (let i = 0; i < s.tower.staged; i++) {
      const col = i % 2;
      const row = Math.floor((i % 18) / 2);
      const lvl = Math.floor(i / 18);
      drawBox(ctx, 754 + col * 21, 183 + row * 21, 5 + lvl * 10, 18, 18, 9, tier.front, tier.top);
    }

    // 5. Quadratischer 8x8 Turm / Baugruppe (Rechts)
    const tx = TOWER.TX;
    const ty = TOWER.TY;
    const bs = TOWER.BS;
    const bh = TOWER.BH;
    const prevFloors = Math.min(6, s.floor - 1);
    drawBox(ctx, tx - 8, ty - 8, 0, 8 * bs + 16, 8 * bs + 16, 6, '#3e2723', '#795548');

    for (let f = 0; f < prevFloors; f++) {
      const fTierIdx = Math.min(TIERS.length - 1, Math.floor((s.floor - 1 - (prevFloors - f)) / FLOORS_PER_TIER));
      const fTier = TIERS[fTierIdx];
      drawBox(ctx, tx, ty, 6 + f * bh, 8 * bs, 8 * bs, bh, fTier.front, fTier.top);
    }

    const baseZ = 6 + prevFloors * bh;
    const targetSlot = Game.World.getTargetTowerSlot(s.player.wx, s.player.wy);

    for (let gz = 0; gz < 8; gz++) {
      for (let gx = 0; gx < 8; gx++) {
        const idx = gz * 8 + gx;
        const bx = tx + gx * bs;
        const by = ty + gz * bs;
        if (s.tower.grid[idx]) {
          drawBox(ctx, bx, by, baseZ, bs, bs, bh, tier.front, tier.top);
        } else {
          const sp = toScreen(bx, by, baseZ);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sp.x + 1, sp.y + 1, bs - 2, bs - 2);

          if (targetSlot && targetSlot.idx === idx) {
            ctx.fillStyle = s.player.carry > 0 && s.player.carryType === 'CUT'
              ? 'rgba(255, 213, 79, 0.42)'
              : 'rgba(255, 255, 255, 0.2)';
            ctx.fillRect(sp.x + 1, sp.y + 1, bs - 2, bs - 2);
            ctx.strokeStyle = '#ffd54f';
            ctx.lineWidth = 2;
            ctx.strokeRect(sp.x + 1, sp.y + 1, bs - 2, bs - 2);
          }
        }
      }
    }
  }
};
