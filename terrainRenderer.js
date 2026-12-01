window.Game = window.Game || {};
Game.WorldRenderer = Game.WorldRenderer || {};

Object.assign(Game.WorldRenderer, {
  _terrainCacheCanvas: null,
  _terrainCacheCtx: null,
  _terrainCacheSig: '',
  _terrainDirty: true,

  invalidateTerrainCache() {
    this._terrainDirty = true;
  },

  _computeTerrainSignature(s, startRow, dpr) {
    const { ROWS, COLS, TILES } = Game.Config;
    let sig = `${dpr}|${ROWS}x${COLS}|`;
    sig += `M:${s.masonStations.map(st => `${st.c},${st.r}`).join(';')}|`;
    sig += `C:${s.crusherStations.map(st => `${st.c},${st.r}`).join(';')}|`;
    sig += `R:${s.refinerStations.map(st => `${st.c},${st.r}`).join(';')}|`;

    let pathBits = '';
    for (let r = startRow; r < ROWS; r++) {
      const row = s.grid[r];
      for (let c = 0; c < COLS; c++) {
        pathBits += row[c] === TILES.PATH ? '1' : '0';
      }
    }
    return sig + pathBits;
  },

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

    ctx.fillStyle = '#9b8d80';
    ctx.fillRect(ix, iy, iw, ih);

    const toneSeed = ((r * 7 + c * 13) % 3);
    const slabColors = ['#e4dbd0', '#ddd3c7', '#e9e1d7'];
    const slabMain = slabColors[toneSeed];
    const slabAlt = slabColors[(toneSeed + 1) % 3];

    const halfH = Math.floor(ih / 2);
    const stagger = (r % 2 === 0) ? Math.floor(iw * 0.54) : Math.floor(iw * 0.44);

    const drawStoneSlab = (sx, sy, sw, sh, fillCol) => {
      if (sw <= 2 || sh <= 2) return;
      ctx.fillStyle = fillCol;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(sx, sy, sw, 1);
      ctx.fillRect(sx, sy + 1, 1, sh - 1);
      ctx.fillStyle = 'rgba(62, 46, 36, 0.16)';
      ctx.fillRect(sx, sy + sh - 1, sw, 1);
      ctx.fillRect(sx + sw - 1, sy + 1, 1, sh - 2);
    };

    drawStoneSlab(ix + 1, iy + 1, stagger - 1, halfH - 1, slabMain);
    drawStoneSlab(ix + stagger + 1, iy + 1, iw - stagger - 2, halfH - 1, slabAlt);

    const split2 = iw - stagger;
    drawStoneSlab(ix + 1, iy + halfH + 1, split2 - 1, ih - halfH - 2, slabAlt);
    drawStoneSlab(ix + split2 + 1, iy + halfH + 1, iw - split2 - 2, ih - halfH - 2, slabMain);
  },

  _renderTerrainToTarget(targetCtx, s, originX, originY, startRow, gridW, gridH) {
    const { YSCALE, TILE, COLS, ROWS, TILES } = Game.Config;

    targetCtx.save();

    // 1. Schachbrett-Mikrotoenung der Wiese auf ganzen Pixelkoordinaten
    for (let r = startRow; r < ROWS; r++) {
      const y1 = Math.round(originY + (r - startRow) * TILE * YSCALE);
      const y2 = Math.round(originY + (r + 1 - startRow) * TILE * YSCALE);
      const ch = y2 - y1;

      for (let c = 0; c < COLS; c++) {
        if (Game.Pathfinding.isStationCell(r, c)) continue;
        const x1 = Math.round(originX + c * TILE);
        const x2 = Math.round(originX + (c + 1) * TILE);
        const cw = x2 - x1;
        const cell = s.grid[r][c];

        if (cell !== TILES.PATH) {
          if ((r + c) % 2 === 0) {
            targetCtx.fillStyle = 'rgba(255, 255, 255, 0.035)';
            targetCtx.fillRect(x1, y1, cw, ch);
          } else {
            targetCtx.fillStyle = 'rgba(15, 28, 16, 0.03)';
            targetCtx.fillRect(x1, y1, cw, ch);
          }
        }
      }
    }

    // 2. Gestochen scharfe 1px-Rasterlinien (+0.5 Pixel-Offset verhindert Subpixel-Unschaerfe)
    targetCtx.strokeStyle = 'rgba(22, 38, 24, 0.13)';
    targetCtx.lineWidth = 1;
    targetCtx.beginPath();

    // Horizontale Linien
    for (let r = startRow; r <= ROWS; r++) {
      const y = Math.round(originY + (r - startRow) * TILE * YSCALE) + 0.5;
      let segStart = null;
      for (let c = 0; c < COLS; c++) {
        const blockedAbove = r > startRow && Game.Pathfinding.isStationCell(r - 1, c);
        const blockedBelow = r < ROWS && Game.Pathfinding.isStationCell(r, c);
        const skip = blockedAbove && blockedBelow;
        if (!skip && segStart === null) {
          segStart = Math.round(originX + c * TILE);
        } else if (skip && segStart !== null) {
          targetCtx.moveTo(segStart, y);
          targetCtx.lineTo(Math.round(originX + c * TILE), y);
          segStart = null;
        }
      }
      if (segStart !== null) {
        targetCtx.moveTo(segStart, y);
        targetCtx.lineTo(originX + gridW, y);
      }
    }

    // Vertikale Linien
    for (let c = 0; c <= COLS; c++) {
      const x = Math.round(originX + c * TILE) + 0.5;
      let segStart = null;
      for (let r = startRow; r < ROWS; r++) {
        const blockedLeft = c > 0 && Game.Pathfinding.isStationCell(r, c - 1);
        const blockedRight = c < COLS && Game.Pathfinding.isStationCell(r, c);
        const skip = blockedLeft && blockedRight;
        if (!skip && segStart === null) {
          segStart = Math.round(originY + (r - startRow) * TILE * YSCALE);
        } else if (skip && segStart !== null) {
          targetCtx.moveTo(x, segStart);
          targetCtx.lineTo(x, Math.round(originY + (r - startRow) * TILE * YSCALE));
          segStart = null;
        }
      }
      if (segStart !== null) {
        targetCtx.moveTo(x, segStart);
        targetCtx.lineTo(x, originY + gridH);
      }
    }
    targetCtx.stroke();

    // 3. Feine Kreuzungspunkte an den Raster-Schnittpunkten
    targetCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let r = startRow + 1; r < ROWS; r++) {
      const py = Math.round(originY + (r - startRow) * TILE * YSCALE);
      for (let c = 1; c < COLS; c++) {
        if (
          Game.Pathfinding.isStationCell(r - 1, c - 1) ||
          Game.Pathfinding.isStationCell(r - 1, c) ||
          Game.Pathfinding.isStationCell(r, c - 1) ||
          Game.Pathfinding.isStationCell(r, c)
        ) continue;
        const px = Math.round(originX + c * TILE);
        targetCtx.fillRect(px, py, 1, 1);
      }
    }

    // 4. Dezente Aussenlinie um das Bau-Raster
    targetCtx.strokeStyle = 'rgba(22, 38, 24, 0.24)';
    targetCtx.lineWidth = 1;
    targetCtx.strokeRect(originX + 0.5, originY + 0.5, gridW - 1, gridH - 1);

    // 5. Gebaute Wegplatten (2.5D-Natursteinpflaster) sauber ueber dem Raster zeichnen
    for (let r = startRow; r < ROWS; r++) {
      const y1 = Math.round(originY + (r - startRow) * TILE * YSCALE);
      const y2 = Math.round(originY + (r + 1 - startRow) * TILE * YSCALE);
      const ch = y2 - y1;
      for (let c = 0; c < COLS; c++) {
        if (Game.Pathfinding.isStationCell(r, c)) continue;
        if (s.grid[r][c] === TILES.PATH) {
          const x1 = Math.round(originX + c * TILE);
          const x2 = Math.round(originX + (c + 1) * TILE);
          this.drawPathTile(targetCtx, x1, y1, x2 - x1, ch, r, c, startRow, s);
        }
      }
    }

    targetCtx.restore();
  },

  drawTerrainAndGrid(ctx, s) {
    const { OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS } = Game.Config;

    // Exakte, pixelgenaue Bildschirmgrenzen des Spielfeld-Rasters (ab Reihe 2)
    const startRow = 2;
    const gridX1 = Math.round(OX + GX);
    const gridY1 = Math.round(OY + (GY + startRow * TILE) * YSCALE);
    const gridX2 = Math.round(OX + GX + COLS * TILE);
    const gridY2 = Math.round(OY + (GY + ROWS * TILE) * YSCALE);
    const gridW = gridX2 - gridX1;
    const gridH = gridY2 - gridY1;

    // Offscreen-Canvas Cache nutzen (Entlastet Rendering-Pipeline um Hunderte Draw-Calls pro Frame)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pad = 4; // Platz fuer 2.5D-Wegschatten am unteren/rechten Rand
    const sig = this._computeTerrainSignature(s, startRow, dpr);

    if (typeof document !== 'undefined') {
      if (!this._terrainCacheCanvas) {
        this._terrainCacheCanvas = document.createElement('canvas');
        this._terrainCacheCtx = this._terrainCacheCanvas.getContext('2d');
      }
      const reqW = Math.round((gridW + pad * 2) * dpr);
      const reqH = Math.round((gridH + pad * 2) * dpr);
      if (
        this._terrainDirty ||
        this._terrainCacheSig !== sig ||
        this._terrainCacheCanvas.width !== reqW ||
        this._terrainCacheCanvas.height !== reqH
      ) {
        this._terrainCacheCanvas.width = reqW;
        this._terrainCacheCanvas.height = reqH;
        const cctx = this._terrainCacheCtx;
        cctx.save();
        cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cctx.clearRect(0, 0, gridW + pad * 2, gridH + pad * 2);
        this._renderTerrainToTarget(cctx, s, pad, pad, startRow, gridW, gridH);
        cctx.restore();
        this._terrainCacheSig = sig;
        this._terrainDirty = false;
      }

      ctx.drawImage(
        this._terrainCacheCanvas,
        gridX1 - pad,
        gridY1 - pad,
        gridW + pad * 2,
        gridH + pad * 2
      );
      return;
    }

    this._renderTerrainToTarget(ctx, s, gridX1, gridY1, startRow, gridW, gridH);
  }
});
