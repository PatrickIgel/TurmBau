window.Game = window.Game || {};

Game.WorldRenderer = {
  UI_FONT_FAMILY: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',

  drawBuildingBadge(ctx, x, y, text, opts = {}) {
    const {
      color = '#ffd54f',
      borderColor = 'rgba(255, 255, 255, 0.22)',
      bgColor = 'rgba(13, 17, 23, 0.86)',
      fontSize = 11,
      align = 'left',
      progress = null,
      progressColor = color
    } = opts;

    ctx.save();
    ctx.font = `600 ${fontSize}px ${this.UI_FONT_FAMILY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const padX = 7;
    const padY = 4;
    const hasBar = typeof progress === 'number' && progress > 0;
    const barH = hasBar ? 3 : 0;
    const barGap = hasBar ? 3 : 0;

    const metrics = ctx.measureText(text);
    const textW = Math.ceil(metrics.width);
    const boxW = Math.max(textW + padX * 2, hasBar ? 54 : 0);
    const boxH = fontSize + padY * 2 + barGap + barH;

    let bx = Math.round(x);
    if (align === 'center') bx = Math.round(x - boxW / 2);
    else if (align === 'right') bx = Math.round(x - boxW);
    const by = Math.round(y - boxH / 2);

    // Abgerundetes dunkles Namensschild (pixelgenau fuer scharfe Kanten)
    const r = 4;
    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + boxW - r, by);
    ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
    ctx.lineTo(bx + boxW, by + boxH - r);
    ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, by + boxH);
    ctx.lineTo(bx + r, by + boxH);
    ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
    ctx.lineTo(bx, by + r);
    ctx.quadraticCurveTo(bx, by, bx + r, by);
    ctx.closePath();

    ctx.fillStyle = bgColor;
    ctx.fill();

    ctx.lineWidth = 1;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Gestochen scharfer Text auf ganzzahligen Pixelkoordinaten
    const tx = bx + Math.round((boxW - textW) / 2);
    const ty = by + padY + Math.round(fontSize / 2);
    ctx.fillStyle = color;
    ctx.fillText(text, tx, ty);

    // Optional integrierter Fortschrittsbalken direkt im Schild
    if (hasBar) {
      const barX = bx + padX;
      const barY = by + padY + fontSize + barGap;
      const barW = boxW - padX * 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = progressColor;
      ctx.fillRect(barX, barY, Math.round(barW * Math.min(1, progress)), barH);
    }

    ctx.restore();
  },

  getItemVisuals(item) {
    const { BLOCK_TYPES, MINES } = Game.Config;
    const stoneDef = BLOCK_TYPES.STONE;
    if (!item) return { front: '#62757f', top: '#8c9ea8', blockType: 'RAW' };

    if (item.kind === 'RAW') {
      const rawDef = BLOCK_TYPES.RAW || { front: '#62757f', top: '#8c9ea8' };
      return { front: rawDef.front, top: rawDef.top, blockType: 'RAW' };
    }
    if (item.kind === 'PLACEABLE_BLOCK') {
      const bType = item.blockType || 'STONE';
      const bDef = BLOCK_TYPES[bType] || stoneDef;
      return { front: bDef.front, top: bDef.top, blockType: bType };
    }
    if (item.kind === 'ORE_BLOCK') {
      const mDef = MINES[item.mat];
      return {
        front: mDef ? mDef.front : '#62757f',
        top: mDef ? mDef.top : '#8c9ea8',
        blockType: item.mat || null
      };
    }
    if (item.kind === 'DUST_BASKET') {
      const mDef = MINES[item.mat];
      return { front: '#6d4c41', top: mDef ? mDef.dust : '#ffffff', blockType: null };
    }
    return { front: '#62757f', top: '#8c9ea8', blockType: null };
  },

  drawDirectionArrow(ctx, cx, cy, dir, color = '#ffd54f') {
    ctx.save();
    ctx.translate(cx, cy);
    const angles = { RIGHT: 0, DOWN: Math.PI / 2, LEFT: Math.PI, UP: -Math.PI / 2 };
    ctx.rotate(angles[dir] || 0);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },

  drawStationPorts(ctx, st, isPreview = false) {
    const { GX, GY, TILE, YSCALE } = Game.Config;
    const { toScreen } = Game.Projection;
    const ports = Game.World.getStationPorts(st);
    const zBase = isPreview ? 1 : 8;

    const drawPortCell = (cell, arrowDir, isInput) => {
      const wx = GX + cell.c * TILE;
      const wy = GY + cell.r * TILE;
      const tl = toScreen(wx + 1, wy + 1, zBase);
      const pw = TILE - 2;
      const ph = (TILE - 2) * YSCALE;

      ctx.save();
      ctx.fillStyle = isInput
        ? (isPreview ? 'rgba(76, 175, 80, 0.55)' : '#1b5e20')
        : (isPreview ? 'rgba(255, 152, 0, 0.55)' : '#e65100');
      ctx.strokeStyle = isInput ? '#69f0ae' : '#ffd54f';
      ctx.lineWidth = 2;
      ctx.fillRect(tl.x, tl.y, pw, ph);
      ctx.strokeRect(tl.x, tl.y, pw, ph);

      // Richtungspfeil genau an der Anschlusskante
      const edgeOffsets = {
        LEFT:  [-TILE * 0.42, 0],
        RIGHT: [TILE * 0.42, 0],
        UP:    [0, -TILE * 0.42],
        DOWN:  [0, TILE * 0.42]
      };
      const side = isInput ? ports.inSide : ports.outSide;
      const [ox, oy] = edgeOffsets[side] || [0, 0];
      const arrowPos = toScreen(wx + TILE / 2 + ox, wy + TILE / 2 + oy, zBase + 1);
      Game.WorldRenderer.drawDirectionArrow(ctx, arrowPos.x, arrowPos.y, arrowDir, isInput ? '#69f0ae' : '#ffd54f');

      // Sauberes, pixelgenaues IN / OUT Etikett
      const center = toScreen(wx + TILE / 2, wy + TILE / 2, zBase + 1);
      const cx = Math.round(center.x);
      const cy = Math.round(center.y);
      const label = isInput ? 'IN' : 'OUT';
      ctx.font = `700 9px ${Game.WorldRenderer.UI_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(13, 17, 23, 0.9)';
      ctx.strokeText(label, cx, cy);
      ctx.fillStyle = isInput ? '#b9f6ca' : '#fff59d';
      ctx.fillText(label, cx, cy);
      ctx.restore();
    };

    drawPortCell(ports.inCell, ports.inDir, true);
    drawPortCell(ports.outCell, ports.outDir, false);
  },


  drawBuildAndSelectionOverlays(ctx, s, WR) {
    const { OX, OY, YSCALE, TILE, GX, GY, TOWER } = Game.Config;
    const { toScreen } = Game.Projection;

    // Bau-Vorschau auf dem Raster
    const preview = Game.World.getBuildPreview(s.player.wx, s.player.wy);
    if (preview) {
      const zOffset = (preview.key === 'SCAFFOLD' && preview.stackLevel > 1)
        ? (preview.stackLevel - 1) * TOWER.BH
        : 0;
      const topLeft = toScreen(GX + preview.c * TILE, GY + preview.r * TILE, zOffset);
      const px = topLeft.x;
      const py = topLeft.y;
      const pw = preview.w * TILE;
      const ph = preview.h * TILE * YSCALE;
      ctx.fillStyle = preview.valid ? 'rgba(255, 213, 79, 0.35)' : 'rgba(229, 57, 53, 0.35)';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = preview.valid ? '#ffd54f' : '#e53935';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px, py, pw, ph);

      if (preview.key === 'CONVEYOR' || preview.key === 'CONVEYOR_CROSS' || preview.key === 'CONVEYOR_SORTER') {
        WR.drawDirectionArrow(ctx, px + pw / 2, py + ph / 2, preview.dir, preview.valid ? '#00e5ff' : '#e53935');
      }
      if (preview.key === 'MASON' || preview.key === 'CRUSHER' || preview.key === 'REFINER') {
        WR.drawStationPorts(ctx, { c: preview.c, r: preview.r, dir: preview.dir || 'RIGHT' }, true);
      }
    }

    // Hervorhebung fuer anvisiertes / betrachtetes Gebaeude oder Foerderband-Kette zum Upgraden / Verkaufen
    const upgTarget = Game.World.getLookedAtUpgradeable();
    if (upgTarget) {
      ctx.fillStyle = 'rgba(186, 104, 200, 0.24)';
      ctx.strokeStyle = '#ea80fc';
      ctx.lineWidth = 2.5;
      if (upgTarget.kind === 'CONVEYOR' && Array.isArray(upgTarget.chain)) {
        for (const cv of upgTarget.chain) {
          const sx = OX + GX + cv.c * TILE;
          const sy = OY + (GY + cv.r * TILE) * YSCALE;
          ctx.fillRect(sx, sy, TILE, TILE * YSCALE);
          ctx.strokeRect(sx, sy, TILE, TILE * YSCALE);
        }
      } else if (upgTarget.bounds && upgTarget.bounds.isWorldRect) {
        const sx = OX + upgTarget.bounds.x1;
        const sy = OY + upgTarget.bounds.y1 * YSCALE;
        const sw = upgTarget.bounds.w;
        const sh = upgTarget.bounds.h * YSCALE;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeRect(sx, sy, sw, sh);
      } else if (typeof upgTarget.c === 'number') {
        const sx = OX + GX + upgTarget.c * TILE;
        const sy = OY + (GY + upgTarget.r * TILE) * YSCALE;
        const sw = upgTarget.w * TILE;
        const sh = upgTarget.h * TILE * YSCALE;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeRect(sx, sy, sw, sh);
      }
    } else {
      const sellTarget = Game.World.getLookedAtSellable();
      if (sellTarget) {
        const sx = OX + GX + sellTarget.c * TILE;
        const sy = OY + (GY + sellTarget.r * TILE) * YSCALE;
        const sw = sellTarget.w * TILE;
        const sh = sellTarget.h * TILE * YSCALE;
        ctx.fillStyle = 'rgba(255, 152, 0, 0.22)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#ff9800';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(sx, sy, sw, sh);
      }
    }
  },

  draw(ctx) {
    const { BLOCK_TYPES, MINES } = Game.Config;
    const WR = Game.WorldRenderer;
    const s = Game.State.data;
    const rawDef = BLOCK_TYPES.RAW;
    const stoneDef = BLOCK_TYPES.STONE;

    const cam = Game.Projection.getCamera(ctx.canvas);
    const targetW = Math.round(cam.vw * cam.dpr);
    const targetH = Math.round(cam.vh * cam.dpr);
    if (ctx.canvas.width !== targetW || ctx.canvas.height !== targetH) {
      ctx.canvas.width = targetW;
      ctx.canvas.height = targetH;
    }

    // Vollflaechiger nahtloser Wiesen-Hintergrund ueber den gesamten Viewport
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, targetH);
    bgGrad.addColorStop(0, '#7cb342');
    bgGrad.addColorStop(0.55, '#73a93d');
    bgGrad.addColorStop(1, '#689b35');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, targetW, targetH);

    // Kamera-Zoom & Versatz auf die gesamte Spielwelt anwenden
    ctx.translate(cam.offsetX * cam.dpr, cam.offsetY * cam.dpr);
    ctx.scale(cam.scale * cam.dpr, cam.scale * cam.dpr);

    // 1. Sauberer 2.5D-Gelaendehintergrund, Wege & pixelgenaues Bau-Raster
    WR.drawTerrainAndGrid(ctx, s);

    // 2. Aufgewerteter 2.5D-Steinbruch & Rohstein-Lager (Links)
    WR.drawQuarry(ctx, s, rawDef);

    // 3. 1x1 Foerderbaender, Kreuzungen & Sortier-Kreuzungen (logisticsRenderer.js)
    WR.drawConveyors(ctx, s, WR);

    // 4. 1x1 Lagerkisten (logisticsRenderer.js)
    WR.drawCrates(ctx, s, WR);

    // 5. 5 aufgewertete 2.5D-Rohstoff-Minen am oberen Spielfeldrand
    WR.drawMines(ctx, s, MINES);

    // 6. Gestapeltes 2x1 Baugeruest neben dem Turm (towerRenderer.js)
    WR.drawScaffold(ctx, s, WR);

    // 7. Bau-Vorschau & Upgrade-/Verkaufs-Hervorhebungen
    WR.drawBuildAndSelectionOverlays(ctx, s, WR);

    // 8. Alle 3x3 Verarbeitungsstationen (logisticsRenderer.js)
    WR.drawCrusherStations(ctx, s, MINES, WR);
    WR.drawRefinerStations(ctx, s, MINES, stoneDef, BLOCK_TYPES, WR);
    WR.drawMasonStations(ctx, s, rawDef, stoneDef, WR);

    // 9. Ablage-Palette, Hebewerke & 8x8 Turm (towerRenderer.js)
    WR.drawStagingPallet(ctx, s, stoneDef, BLOCK_TYPES, WR);
    WR.drawTower(ctx, s, stoneDef, BLOCK_TYPES, WR);

    ctx.restore();
  }
};
