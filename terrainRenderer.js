window.Game = window.Game || {};
Game.WorldRenderer = Game.WorldRenderer || {};

Object.assign(Game.WorldRenderer, {
  drawPathTile(ctx, x1, y1, cw, ch, r, c, startRow, s) {
    const { ROWS, COLS, TILES } = Game.Config;
    const isPathAt = (rr, cc) => (
      rr >= startRow && rr < ROWS && cc >= 0 && cc < COLS &&
      !Game.Pathfinding.isStationCell(rr, cc) &&
      s.grid[rr][cc] === TILES.PATH
    );

    const hasTop = isPathAt(r - 1, c);
    const hasBottom = isPathAt(r + 1, c);
    const hasLeft = isPathAt(r, c - 1);
    const hasRight = isPathAt(r, c + 1);

    // 1. Subtiler 2.5D-Bodenschatten an offenen Aussenkanten zur Wiese
    ctx.fillStyle = 'rgba(20, 32, 16, 0.24)';
    if (!hasBottom) ctx.fillRect(x1, y1 + ch, cw, 2);
    if (!hasRight) ctx.fillRect(x1 + cw, y1 + 1, 1.5, ch);

    // 2. Warmes Naturstein-Grundbett (Fugenfarbe)
    ctx.fillStyle = '#8d7f72';
    ctx.fillRect(x1, y1, cw, ch);

    // 3. Stein-Borduere (Einfassung) an freien Raendern zur Wiese
    const kerbTop = hasTop ? 0 : 2;
    const kerbBottom = hasBottom ? 0 : 2;
    const kerbLeft = hasLeft ? 0 : 2;
    const kerbRight = hasRight ? 0 : 2;

    if (kerbTop || kerbBottom || kerbLeft || kerbRight) {
      ctx.fillStyle = '#b5a798';
      ctx.fillRect(x1, y1, cw, ch);
      // Helle Oberkante auf der oberen Borduere fuer 2.5D-Tiefe
      if (kerbTop) {
        ctx.fillStyle = '#dfd5ca';
        ctx.fillRect(x1, y1, cw, 1);
      }
      if (kerbLeft) {
        ctx.fillStyle = '#d6cbc0';
        ctx.fillRect(x1, y1 + kerbTop, 1, ch - kerbTop - kerbBottom);
      }
    }

    // 4. Inneres Pflasterfeld mit versetzten Werkstein-Platten & 2.5D-Fasen
    const ix = x1 + kerbLeft;
    const iy = y1 + kerbTop;
    const iw = cw - kerbLeft - kerbRight;
    const ih = ch - kerbTop - kerbBottom;

    // Fugen-Hintergrund im Inneren
    ctx.fillStyle = '#9b8d80';
    ctx.fillRect(ix, iy, iw, ih);

    // Deterministische Farbnuance pro Kachel fuer natuerliche Steinoptik
    const toneSeed = ((r * 7 + c * 13) % 3);
    const slabColors = ['#e4dbd0', '#ddd3c7', '#e9e1d7'];
    const slabMain = slabColors[toneSeed];
    const slabAlt = slabColors[(toneSeed + 1) % 3];

    const halfH = Math.floor(ih / 2);
    const stagger = (r % 2 === 0) ? Math.floor(iw * 0.54) : Math.floor(iw * 0.44);

    const drawStoneSlab = (sx, sy, sw, sh, fillCol) => {
      if (sw <= 2 || sh <= 2) return;
      // Steinplatte
      ctx.fillStyle = fillCol;
      ctx.fillRect(sx, sy, sw, sh);
      // Helle 2.5D-Lichtkante oben & links
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(sx, sy, sw, 1);
      ctx.fillRect(sx, sy + 1, 1, sh - 1);
      // Feiner Schatten unten & rechts
      ctx.fillStyle = 'rgba(62, 46, 36, 0.16)';
      ctx.fillRect(sx, sy + sh - 1, sw, 1);
      ctx.fillRect(sx + sw - 1, sy + 1, 1, sh - 2);
    };

    // Obere Plattenreihe (2 versetzte Natursteinplatten)
    drawStoneSlab(ix + 1, iy + 1, stagger - 1, halfH - 1, slabMain);
    drawStoneSlab(ix + stagger + 1, iy + 1, iw - stagger - 2, halfH - 1, slabAlt);

    // Untere Plattenreihe (gegenlaeufig versetzt fuer echten Verbund)
    const split2 = iw - stagger;
    drawStoneSlab(ix + 1, iy + halfH + 1, split2 - 1, ih - halfH - 2, slabAlt);
    drawStoneSlab(ix + split2 + 1, iy + halfH + 1, iw - split2 - 2, ih - halfH - 2, slabMain);
  },

  drawTerrainAndGrid(ctx, s) {
    const { W, H, OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS, TILES } = Game.Config;

    // 1. Nahtloser, weicher Wiesen-Hintergrund ohne harte Horizontkante am oberen Rand
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#7cb342');
    bgGrad.addColorStop(0.55, '#73a93d');
    bgGrad.addColorStop(1, '#689b35');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Exakte, pixelgenaue Bildschirmgrenzen des Spielfeld-Rasters (ab Reihe 2)
    const startRow = 2;
    const gridX1 = Math.round(OX + GX);
    const gridY1 = Math.round(OY + (GY + startRow * TILE) * YSCALE);
    const gridX2 = Math.round(OX + GX + COLS * TILE);
    const gridY2 = Math.round(OY + (GY + ROWS * TILE) * YSCALE);
    const gridW = gridX2 - gridX1;
    const gridH = gridY2 - gridY1;

    ctx.save();

    // 2. Schachbrett-Mikrotoenung der Wiese auf ganzen Pixelkoordinaten
    for (let r = startRow; r < ROWS; r++) {
      const y1 = Math.round(OY + (GY + r * TILE) * YSCALE);
      const y2 = Math.round(OY + (GY + (r + 1) * TILE) * YSCALE);
      const ch = y2 - y1;

      for (let c = 0; c < COLS; c++) {
        if (Game.Pathfinding.isStationCell(r, c)) continue;
        const x1 = Math.round(OX + GX + c * TILE);
        const x2 = Math.round(OX + GX + (c + 1) * TILE);
        const cw = x2 - x1;
        const cell = s.grid[r][c];

        if (cell !== TILES.PATH) {
          if ((r + c) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
            ctx.fillRect(x1, y1, cw, ch);
          } else {
            ctx.fillStyle = 'rgba(15, 28, 16, 0.03)';
            ctx.fillRect(x1, y1, cw, ch);
          }
        }
      }
    }

    // 3. Gestochen scharfe 1px-Rasterlinien (+0.5 Pixel-Offset verhindert Subpixel-Unschaerfe)
    ctx.strokeStyle = 'rgba(22, 38, 24, 0.13)';
    ctx.lineWidth = 1;
    ctx.beginPath();

    // Horizontale Linien
    for (let r = startRow; r <= ROWS; r++) {
      const y = Math.round(OY + (GY + r * TILE) * YSCALE) + 0.5;
      let segStart = null;
      for (let c = 0; c < COLS; c++) {
        const blockedAbove = r > startRow && Game.Pathfinding.isStationCell(r - 1, c);
        const blockedBelow = r < ROWS && Game.Pathfinding.isStationCell(r, c);
        const skip = blockedAbove && blockedBelow;
        if (!skip && segStart === null) {
          segStart = Math.round(OX + GX + c * TILE);
        } else if (skip && segStart !== null) {
          ctx.moveTo(segStart, y);
          ctx.lineTo(Math.round(OX + GX + c * TILE), y);
          segStart = null;
        }
      }
      if (segStart !== null) {
        ctx.moveTo(segStart, y);
        ctx.lineTo(gridX2, y);
      }
    }

    // Vertikale Linien
    for (let c = 0; c <= COLS; c++) {
      const x = Math.round(OX + GX + c * TILE) + 0.5;
      let segStart = null;
      for (let r = startRow; r < ROWS; r++) {
        const blockedLeft = c > 0 && Game.Pathfinding.isStationCell(r, c - 1);
        const blockedRight = c < COLS && Game.Pathfinding.isStationCell(r, c);
        const skip = blockedLeft && blockedRight;
        if (!skip && segStart === null) {
          segStart = Math.round(OY + (GY + r * TILE) * YSCALE);
        } else if (skip && segStart !== null) {
          ctx.moveTo(x, segStart);
          ctx.lineTo(x, Math.round(OY + (GY + r * TILE) * YSCALE));
          segStart = null;
        }
      }
      if (segStart !== null) {
        ctx.moveTo(x, segStart);
        ctx.lineTo(x, gridY2);
      }
    }
    ctx.stroke();

    // 4. Feine Kreuzungspunkte an den Raster-Schnittpunkten
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let r = startRow + 1; r < ROWS; r++) {
      const py = Math.round(OY + (GY + r * TILE) * YSCALE);
      for (let c = 1; c < COLS; c++) {
        if (
          Game.Pathfinding.isStationCell(r - 1, c - 1) ||
          Game.Pathfinding.isStationCell(r - 1, c) ||
          Game.Pathfinding.isStationCell(r, c - 1) ||
          Game.Pathfinding.isStationCell(r, c)
        ) continue;
        const px = Math.round(OX + GX + c * TILE);
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // 5. Dezente Aussenlinie um das Bau-Raster
    ctx.strokeStyle = 'rgba(22, 38, 24, 0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(gridX1 + 0.5, gridY1 + 0.5, gridW - 1, gridH - 1);

    // 6. Gebaute Wegplatten (2.5D-Natursteinpflaster) sauber ueber dem Raster zeichnen
    for (let r = startRow; r < ROWS; r++) {
      const y1 = Math.round(OY + (GY + r * TILE) * YSCALE);
      const y2 = Math.round(OY + (GY + (r + 1) * TILE) * YSCALE);
      const ch = y2 - y1;
      for (let c = 0; c < COLS; c++) {
        if (Game.Pathfinding.isStationCell(r, c)) continue;
        if (s.grid[r][c] === TILES.PATH) {
          const x1 = Math.round(OX + GX + c * TILE);
          const x2 = Math.round(OX + GX + (c + 1) * TILE);
          this.drawPathTile(ctx, x1, y1, x2 - x1, ch, r, c, startRow, s);
        }
      }
    }

    ctx.restore();
  },
});
