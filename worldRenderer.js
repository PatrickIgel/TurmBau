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

  drawQuarry(ctx, s, rawDef) {
    const { drawBox, toScreen } = Game.Projection;
    const { OX, OY, YSCALE } = Game.Config;

    // 1. Subtiler 2.5D-Bodenschatten & Steinbruch-Geroellbett unter der Felswand (10, 45, 58x495)
    ctx.save();
    ctx.fillStyle = 'rgba(13, 15, 18, 0.22)';
    ctx.fillRect(OX + 6, OY + 42 * YSCALE, 68, 504 * YSCALE);

    // Holz-Abgrenzung / Ladeplatz-Fundament fuer das Rohstein-Lager (wx: 76..136, wy: 45..540)
    drawBox(ctx, 76, 45, 0, 62, 495, 3, '#4e342e', '#6d4c41');

    // Dezente Holzschwellen & Markierungen fuer die 12 Lager-Reihen
    ctx.fillStyle = 'rgba(13, 15, 18, 0.28)';
    for (let row = 0; row < 12; row++) {
      const sy = OY + (51 + row * 38) * YSCALE - 3;
      ctx.fillRect(OX + 81, sy, 52, 2);
    }
    ctx.restore();

    // 2. Haupt-Felsmassiv (Grundsockel z=0..24) - exakte Aussenmasse (10, 45, 58, 495)
    drawBox(ctx, 10, 45, 0, 58, 495, 24, '#37474f', '#546e7a');

    // 3. Zweite Fels-Terrasse (z=24..42, leicht nach links abgestuft fuer echte 2.5D-Tiefe)
    drawBox(ctx, 10, 48, 24, 46, 488, 18, '#455a64', '#78909c');

    // 4. Obere Felskrone & Abbruchkanten (z=42..56, in 3 organischen Fels-Sektoren)
    drawBox(ctx, 10, 54, 42, 34, 145, 14, '#546e7a', '#90a4ae');
    drawBox(ctx, 10, 218, 42, 36, 158, 15, '#4f6570', '#8fa3ad');
    drawBox(ctx, 10, 396, 42, 32, 132, 13, '#546e7a', '#90a4ae');

    // 5. Vektor-Felsrisse, Schichten & Highlights an der Steinbruch-Wand
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const rockCuts = [105, 198, 285, 376, 462];
    for (const ry of rockCuts) {
      const pFront = toScreen(14, ry, 24);
      ctx.strokeStyle = '#1c2529';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pFront.x, pFront.y);
      ctx.lineTo(pFront.x + 22, pFront.y + 8);
      ctx.lineTo(pFront.x + 48, pFront.y + 4);
      ctx.stroke();

      // Heller Kantenakzent unter dem Riss
      ctx.strokeStyle = 'rgba(207, 216, 220, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pFront.x + 2, pFront.y + 2);
      ctx.lineTo(pFront.x + 22, pFront.y + 10);
      ctx.lineTo(pFront.x + 46, pFront.y + 6);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Drei eingehauene Stollen-Nischen mit Holzbalken-Stuetzen (Gruben-Architektur)
    const alcoveYs = [110, 265, 420];
    for (const ay of alcoveYs) {
      // Dunkle Felsnische an der Vorderkante der Felswand
      drawBox(ctx, 44, ay, 0, 24, 56, 22, '#1c2529', '#263238');
      // Linker & rechter Holz-Stuetzpfosten + Querbalken oben
      drawBox(ctx, 59, ay + 2, 0, 7, 6, 23, '#4e342e', '#795548');
      drawBox(ctx, 59, ay + 48, 0, 7, 6, 23, '#4e342e', '#795548');
      drawBox(ctx, 58, ay, 21, 9, 56, 5, '#5d4037', '#8d6e63');
      // Kleine Holzrutsche zum Lagerplatz
      drawBox(ctx, 66, ay + 16, 2, 12, 24, 3, '#6d4c41', '#a1887f');
    }

    // 7. Kleiner Holz-Schwenkkran / Hebebock auf der mittleren Fels-Terrasse
    const craneZ = 42;
    drawBox(ctx, 30, 248, craneZ, 12, 12, 4, '#3e2723', '#6d4c41');
    drawBox(ctx, 33, 251, craneZ + 4, 6, 6, 24, '#5d4037', '#8d6e63');
    // Ausleger nach rechts ueber die Abbruchkante
    drawBox(ctx, 32, 251, craneZ + 25, 36, 6, 5, '#6d4c41', '#a1887f');
    // Seil & Haken
    const pulleyTop = toScreen(65, 254, craneZ + 25);
    const hookBottom = toScreen(65, 254, 16);
    ctx.save();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pulleyTop.x, pulleyTop.y);
    ctx.lineTo(hookBottom.x, hookBottom.y);
    ctx.stroke();
    ctx.fillStyle = '#263238';
    ctx.strokeStyle = '#0d0f12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pulleyTop.x, pulleyTop.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff9800';
    ctx.fillRect(hookBottom.x - 3, hookBottom.y - 2, 6, 5);
    ctx.strokeRect(hookBottom.x - 3, hookBottom.y - 2, 6, 5);
    ctx.restore();

    // 8. Sauberes Namensschild & Fortschrittsanzeige am oberen Steinbruch-Kopf
    const titlePos = toScreen(10, 38, 62);
    this.drawBuildingBadge(ctx, titlePos.x, titlePos.y, `STEINBRUCH · ${s.quarry.rawStored}`, {
      color: '#ffd54f',
      borderColor: 'rgba(255, 213, 79, 0.45)',
      fontSize: 11,
      align: 'left',
      progress: s.quarry.progress > 0 ? s.quarry.progress : null,
      progressColor: '#ffd54f'
    });

    // 9. Quadratisches Rohstein-Lager (exakte Positionen beibehalten)
    for (let i = 0; i < s.quarry.rawStored; i++) {
      const col = i % 2;
      const row = Math.floor((i % 24) / 2);
      const lvl = Math.floor(i / 24);
      drawBox(ctx, 84 + col * 24, 54 + row * 38, 3 + lvl * 12, 20, 20, 11, rawDef.front, rawDef.top, 'RAW');
    }
  },

  drawMines(ctx, s, MINES) {
    const { drawBox, toScreen } = Game.Projection;
    const { OX, OY, YSCALE } = Game.Config;

    for (const [key, def] of Object.entries(MINES)) {
      const mState = s.mines[key];
      const unlocked = Boolean(mState && mState.unlocked);
      const wx = def.wx;
      const wy = def.wy;

      // Farbpalette passend zum jeweiligen Rohstoff (Gesteinskoerper + Erzadern)
      const rockFront = unlocked ? '#37474f' : '#263238';
      const rockTop = unlocked ? '#546e7a' : '#37474f';
      const veinFront = unlocked ? def.front : '#455a64';
      const veinTop = unlocked ? def.top : '#607d8b';
      const glintCol = unlocked ? (def.dust || def.top) : '#78909c';

      // 1. Subtiler 2.5D-Bodenschatten & Holz-Ladeplattform fuer das Erz-Lager (exakte Positionen)
      ctx.fillStyle = 'rgba(13, 15, 18, 0.22)';
      ctx.fillRect(OX + wx - 3, OY + (wy - 2) * YSCALE, 81, 38 * YSCALE);

      // Flaches Holz-Sammelbett unter den gefoerderten Erzbloecken (wy + 32..46)
      drawBox(ctx, wx + 2, wy + 32, 0, 71, 14, 2, unlocked ? '#4e342e' : '#37474f', unlocked ? '#6d4c41' : '#455a64');

      // 2. Kompaktes, mehrstufiges 2.5D-Felsmassiv (Grundflaeche 75x32)
      // Unterer Fels-Sockel (z = 0..16)
      drawBox(ctx, wx, wy, 0, 75, 32, 16, rockFront, rockTop);

      // Zweite abgestufte Fels-Terrasse (z = 16..26, asymetrisch nach hinten versetzt)
      drawBox(ctx, wx + 4, wy + 1, 16, 67, 22, 10, '#455a64', '#78909c');

      // Zwei markante Mineral-Felsgipfel (farblich passend zum Rohstoff, z = 26..33)
      drawBox(ctx, wx + 8, wy + 2, 26, 26, 13, 7, veinFront, veinTop, unlocked ? def.blockType : null);
      drawBox(ctx, wx + 42, wy + 3, 26, 22, 12, 6, veinFront, veinTop, unlocked ? def.blockType : null);

      // 3. Diagonal laufende Erzader-Einlagen & Gesteinsrisse an den Flanken
      drawBox(ctx, wx + 2, wy + 8, 6, 14, 18, 8, veinFront, veinTop);
      drawBox(ctx, wx + 59, wy + 10, 5, 14, 16, 8, veinFront, veinTop);

      // 4. Vorderer Stollen-Eingang (Stollenmundloch nach Sueden mit Grubenholz-Rahmen)
      const portalX = wx + 22;
      const portalY = wy + 17;
      // Dunkler Stollenschacht
      drawBox(ctx, portalX + 4, portalY + 2, 0, 23, 13, 14, '#0d0f12', '#1c2529');
      // Linker & rechter Grubenholz-Stempel + Kopfbalken
      drawBox(ctx, portalX, portalY + 3, 0, 5, 12, 15, '#4e342e', '#795548');
      drawBox(ctx, portalX + 26, portalY + 3, 0, 5, 12, 15, '#4e342e', '#795548');
      drawBox(ctx, portalX - 1, portalY + 2, 14, 33, 13, 4, '#5d4037', '#8d6e63');

      if (!unlocked) {
        // Gesperrte Mine: Vernagelte Holzbretter quer vor dem Stolleneingang
        drawBox(ctx, portalX + 3, portalY + 12, 4, 25, 3, 3, '#6d4c41', '#a1887f');
        drawBox(ctx, portalX + 3, portalY + 12, 9, 25, 3, 3, '#5d4037', '#8d6e63');
      } else {
        // Aktive Mine: Kleine Foerderschiene aus dem Stollen & leuchtende Erz-Kristalle am Portal
        drawBox(ctx, portalX + 11, portalY + 13, 0, 9, 8, 2, '#37474f', '#90a4ae');
        drawBox(ctx, portalX + 12, portalY + 14, 2, 7, 6, 3, veinFront, glintCol);

        // Funkelnde Erz-Sprenkel an der Stollenfront
        const sparkL = toScreen(wx + 9, wy + 16, 11);
        const sparkR = toScreen(wx + 65, wy + 17, 10);
        ctx.fillStyle = glintCol;
        ctx.fillRect(sparkL.x, sparkL.y, 3, 3);
        ctx.fillRect(sparkR.x, sparkR.y, 3, 3);
      }

      // 5. Sauberes Namensschild mittig ueber der Felskrone
      const labelPos = toScreen(wx + 37.5, wy - 4, 38);
      const labelText = unlocked ? `${def.shortName} · ${mState.stored}` : `${def.shortName} · GESPERRT`;
      this.drawBuildingBadge(ctx, labelPos.x, labelPos.y, labelText, {
        color: unlocked ? '#ffd54f' : '#b0bec5',
        borderColor: unlocked ? 'rgba(255, 213, 79, 0.38)' : 'rgba(176, 190, 197, 0.25)',
        fontSize: 11,
        align: 'center'
      });

      // 6. Gefoerderte Erzbloecke auf der Ladeplattform (exakte Positionen beibehalten)
      if (unlocked) {
        for (let i = 0; i < mState.stored; i++) {
          const col = i % 5;
          const lvl = Math.floor(i / 5);
          drawBox(ctx, wx + 5 + col * 13, wy + 33, 2 + lvl * 8, 11, 11, 7, def.front, def.top, def.blockType);
        }
      }
    }
  },

  drawConveyors(ctx, s, WR) {
    const { OX, OY, YSCALE, TILE, GX, GY } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;
    const dirDeltas = { RIGHT: [1, 0], DOWN: [0, 1], LEFT: [-1, 0], UP: [0, -1] };
    const oppositeDir = { RIGHT: 'LEFT', LEFT: 'RIGHT', UP: 'DOWN', DOWN: 'UP' };
    const matColorMap = {};
    for (const m of (Game.Config.SORTER_MATERIALS || [])) matColorMap[m.key] = m.color;

    const speedTierStyles = [
      { railFront: '#5d4037', railTop: '#8d6e63', trim: '#90a4ae', arrow: '#00e5ff' },
      { railFront: '#4e342e', railTop: '#a1887f', trim: '#76ff03', arrow: '#76ff03' },
      { railFront: '#3e2723', railTop: '#ffb300', trim: '#ffd54f', arrow: '#ffd54f' },
      { railFront: '#311b92', railTop: '#ce93d8', trim: '#ea80fc', arrow: '#ea80fc' }
    ];

    for (const cv of s.conveyors) {
      const wx = GX + cv.c * TILE;
      const wy = GY + cv.r * TILE;
      const isSorter = cv.kind === 'CONVEYOR_SORTER';
      const isCross = cv.kind === 'CONVEYOR_CROSS' || isSorter;

      // Subtiler 2.5D-Bodenschatten passend zum Minen- & Steinbruch-Stil
      ctx.fillStyle = 'rgba(13, 15, 18, 0.20)';
      ctx.fillRect(OX + wx + 1, OY + (wy + 1) * YSCALE, TILE - 1, (TILE - 1) * YSCALE);

      if (!isCross) {
        const tier = speedTierStyles[cv.speedLvl || 0] || speedTierStyles[0];
        const isHorizontal = cv.dir === 'LEFT' || cv.dir === 'RIGHT';

        // 1. Massives Grubenholz- & Schiefer-Fundament (z = 0..2)
        drawBox(ctx, wx + 1, wy + 1, 0, TILE - 2, TILE - 2, 2, '#3e2723', '#5d4037');

        // 2. Vertieftes dunkles Eisen-Laufbett & Transportrollen (z = 2..3.5)
        drawBox(ctx, wx + 2, wy + 2, 2, TILE - 4, TILE - 4, 1.5, '#1c2529', '#37474f');

        // Sichtbare Foerderrollen / Holzschwellen quer zur Laufrichtung
        ctx.save();
        ctx.fillStyle = '#546e7a';
        if (isHorizontal) {
          for (const rx of [6, 13, 20]) {
            const p = toScreen(wx + rx, wy + 5, 3.6);
            ctx.fillRect(p.x, p.y, 2, (TILE - 10) * YSCALE);
          }
        } else {
          for (const ry of [6, 13, 20]) {
            const p = toScreen(wx + 5, wy + ry, 3.6);
            ctx.fillRect(p.x, p.y, TILE - 10, 1.5);
          }
        }
        ctx.restore();

        // 3. Seitliche Grubenholz- & Eisen-Fuehrungswangen (z = 2..5)
        if (isHorizontal) {
          drawBox(ctx, wx + 1, wy + 1, 2, TILE - 2, 3.5, 3, tier.railFront, tier.railTop);
          drawBox(ctx, wx + 1, wy + TILE - 4.5, 2, TILE - 2, 3.5, 3, tier.railFront, tier.railTop);
          // Kleine Eisenbeschlaege an den Wangen-Enden
          drawBox(ctx, wx + 2, wy + 1, 5, 3, 3.5, 1, '#263238', tier.trim);
          drawBox(ctx, wx + TILE - 5, wy + 1, 5, 3, 3.5, 1, '#263238', tier.trim);
          drawBox(ctx, wx + 2, wy + TILE - 4.5, 5, 3, 3.5, 1, '#263238', tier.trim);
          drawBox(ctx, wx + TILE - 5, wy + TILE - 4.5, 5, 3, 3.5, 1, '#263238', tier.trim);
        } else {
          drawBox(ctx, wx + 1, wy + 1, 2, 3.5, TILE - 2, 3, tier.railFront, tier.railTop);
          drawBox(ctx, wx + TILE - 4.5, wy + 1, 2, 3.5, TILE - 2, 3, tier.railFront, tier.railTop);
          // Kleine Eisenbeschlaege an den Wangen-Enden
          drawBox(ctx, wx + 1, wy + 2, 5, 3.5, 3, 1, '#263238', tier.trim);
          drawBox(ctx, wx + 1, wy + TILE - 5, 5, 3.5, 3, 1, '#263238', tier.trim);
          drawBox(ctx, wx + TILE - 4.5, wy + 2, 5, 3.5, 3, 1, '#263238', tier.trim);
          drawBox(ctx, wx + TILE - 4.5, wy + TILE - 5, 5, 3.5, 3, 1, '#263238', tier.trim);
        }

        // 4. Richtungspfeil auf dem Laufbett
        const center = toScreen(wx + TILE / 2, wy + TILE / 2, 4);
        WR.drawDirectionArrow(ctx, center.x, center.y, cv.dir, tier.arrow);

        // 5. Transportiertes Item (z = 4, exakte Position beibehalten)
        if (cv.item) {
          const [dx, dy] = dirDeltas[cv.dir] || [1, 0];
          const offset = (cv.progress - 0.5) * (TILE * 0.7);
          const ix = wx + TILE / 2 + dx * offset - 6;
          const iy = wy + TILE / 2 + dy * offset - 6;
          const vis = WR.getItemVisuals(cv.item);
          drawBox(ctx, ix, iy, 4, 12, 12, 8, vis.front, vis.top, vis.blockType);
        }
      } else {
        // 4-Wege-Kreuzung oder Sortier-Kreuzung im gleichen 2.5D-Grubenholz- & Schiefer-Stil
        const bodyFront = isSorter ? '#311b92' : '#263238';
        const bodyTop = isSorter ? '#6a1b9a' : '#455a64';
        const postFront = isSorter ? '#4a148c' : '#4e342e';
        const postTop = isSorter ? '#ba68c8' : '#8d6e63';

        // 1. Grubenholz- & Schiefer-Grundsockel (z = 0..2)
        drawBox(ctx, wx + 1, wy + 1, 0, TILE - 2, TILE - 2, 2, '#3e2723', '#5d4037');

        // 2. Zentrale Verteilerplatte (z = 2..4.5)
        drawBox(ctx, wx + 2, wy + 2, 2, TILE - 4, TILE - 4, 2.5, bodyFront, bodyTop);

        // 3. Vier Eckpfosten / Leitbloecke bilden die 4 Kanaele (UP, DOWN, LEFT, RIGHT)
        const pSize = 5.5;
        drawBox(ctx, wx + 1, wy + 1, 2, pSize, pSize, 4, postFront, postTop);
        drawBox(ctx, wx + TILE - 1 - pSize, wy + 1, 2, pSize, pSize, 4, postFront, postTop);
        drawBox(ctx, wx + 1, wy + TILE - 1 - pSize, 2, pSize, pSize, 4, postFront, postTop);
        drawBox(ctx, wx + TILE - 1 - pSize, wy + TILE - 1 - pSize, 2, pSize, pSize, 4, postFront, postTop);

        const center = toScreen(wx + TILE / 2, wy + TILE / 2, 5);
        const ports = cv.ports || { UP: 'NONE', RIGHT: 'OUT', DOWN: 'NONE', LEFT: 'IN' };

        // Zentraler mechanischer Drehteller / Knotenpunkt mit Messing-Kappe
        ctx.save();
        ctx.fillStyle = '#1c2529';
        ctx.beginPath();
        ctx.arc(center.x, center.y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isSorter ? '#ffd54f' : '#90a4ae';
        ctx.strokeStyle = '#0d0f12';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(center.x, center.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        for (const [dKey, [dx, dy]] of Object.entries(dirDeltas)) {
          const mode = ports[dKey] || 'NONE';
          const px = center.x + dx * 8.5;
          const py = center.y + dy * 8.5 * YSCALE;
          if (mode === 'IN') {
            WR.drawDirectionArrow(ctx, px, py, oppositeDir[dKey], '#69f0ae');
          } else if (mode === 'OUT') {
            WR.drawDirectionArrow(ctx, px, py, dKey, '#ffd54f');
          } else {
            // Geschlossener Kanal mit kleinem Sperrriegel
            ctx.fillStyle = '#0d0f12';
            ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
            ctx.fillStyle = '#546e7a';
            ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
          }

          // Filter-Edelstein / Farbpunkt fuer Sortier-Kreuzung anzeigen
          if (isSorter && mode !== 'NONE' && cv.filters && cv.filters[dKey] && cv.filters[dKey].items.length > 0) {
            const firstMat = cv.filters[dKey].items[0];
            ctx.save();
            ctx.fillStyle = cv.filters[dKey].mode === 'BLOCK' ? '#ff5252' : (matColorMap[firstMat] || '#fff');
            ctx.strokeStyle = '#0d0f12';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(center.x + dx * 4.6, center.y + dy * 4.6 * YSCALE, 2.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // Transportiertes Item (z = 5, exakte Position beibehalten)
        if (cv.item) {
          let ix = wx + TILE / 2 - 6;
          let iy = wy + TILE / 2 - 6;
          if (cv.progress < 0.5 && cv.fromDir && dirDeltas[cv.fromDir]) {
            const [fdx, fdy] = dirDeltas[cv.fromDir];
            const frac = (0.5 - cv.progress) * 2 * (TILE * 0.36);
            ix += fdx * frac;
            iy += fdy * frac;
          } else if (cv.progress >= 0.5 && cv.toDir && dirDeltas[cv.toDir]) {
            const [tdx, tdy] = dirDeltas[cv.toDir];
            const frac = (cv.progress - 0.5) * 2 * (TILE * 0.36);
            ix += tdx * frac;
            iy += tdy * frac;
          }
          const vis = WR.getItemVisuals(cv.item);
          drawBox(ctx, ix, iy, 5, 12, 12, 8, vis.front, vis.top, vis.blockType);
        }
      }
    }
  },

  drawCrates(ctx, s, WR) {
    const { OX, OY, YSCALE, TILE, GX, GY } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;

    for (const cr of s.crates) {
      const wx = GX + cr.c * TILE;
      const wy = GY + cr.r * TILE;
      const isUpgraded = (cr.cap || 4) > 4 || (cr.lvl || 0) > 0;
      const metalFront = isUpgraded ? '#37474f' : '#263238';
      const metalTop = isUpgraded ? '#ffd54f' : '#78909c';

      // 1. Subtiler 2.5D-Bodenschatten unter der Kiste
      ctx.fillStyle = 'rgba(13, 15, 18, 0.22)';
      ctx.fillRect(OX + wx, OY + (wy + 1) * YSCALE, TILE + 1, TILE * YSCALE);

      // 2. Stabiler Holz-Sockel & vertiefter dunkler Kistenboden (z = 0..6.5)
      drawBox(ctx, wx + 1, wy + 1, 0, TILE - 2, TILE - 2, 3, '#3e2723', '#5d4037');
      drawBox(ctx, wx + 3, wy + 3, 3, TILE - 6, TILE - 6, 3.5, '#1c2529', '#263238');

      // 3. Vier umlaufende Grubenholz-Seitenwaende (z = 3..9) bilden einen echten offenen Kistenrand
      const wallT = 3;
      // Hintere & vordere Plankenwand
      drawBox(ctx, wx + 1, wy + 1, 3, TILE - 2, wallT, 6, '#5d4037', '#8d6e63');
      drawBox(ctx, wx + 1, wy + TILE - 1 - wallT, 3, TILE - 2, wallT, 6, '#6d4c41', '#a1887f');
      // Linke & rechte Plankenwand
      drawBox(ctx, wx + 1, wy + 1 + wallT, 3, wallT, TILE - 2 - wallT * 2, 6, '#5d4037', '#8d6e63');
      drawBox(ctx, wx + TILE - 1 - wallT, wy + 1 + wallT, 3, wallT, TILE - 2 - wallT * 2, 6, '#5d4037', '#8d6e63');

      // 4. Vier verstaerkte Eckpfosten mit Eisen-/Messing-Beschlaegen (z = 0..10)
      const postW = 4.5;
      drawBox(ctx, wx + 1, wy + 1, 0, postW, postW, 10, metalFront, metalTop);
      drawBox(ctx, wx + TILE - 1 - postW, wy + 1, 0, postW, postW, 10, metalFront, metalTop);
      drawBox(ctx, wx + 1, wy + TILE - 1 - postW, 0, postW, postW, 10, metalFront, metalTop);
      drawBox(ctx, wx + TILE - 1 - postW, wy + TILE - 1 - postW, 0, postW, postW, 10, metalFront, metalTop);

      // 5. Horizontale Holzplanken-Fuge & Eisenband an der Vorderseite der Kiste
      const frontMid = toScreen(wx + 1 + postW, wy + TILE - 1, 5.5);
      const frontBand = toScreen(wx + 1 + postW, wy + TILE - 1, 2.5);
      const innerSpan = TILE - 2 - postW * 2;
      ctx.save();
      ctx.fillStyle = '#263238';
      ctx.fillRect(frontBand.x, frontBand.y, innerSpan, 2);
      ctx.fillStyle = 'rgba(13, 15, 18, 0.55)';
      ctx.fillRect(frontMid.x, frontMid.y, innerSpan, 1.2);
      ctx.restore();

      // 6. Gelagerte Items in der Kiste (exakte Positionen z = 9 + lvl * 5 beibehalten)
      for (let i = 0; i < cr.items.length; i++) {
        const item = cr.items[i];
        const vis = WR.getItemVisuals(item);
        const ic = i % 2;
        const ir = Math.floor((i % 4) / 2);
        const lvl = Math.floor(i / 4);
        drawBox(ctx, wx + 4 + ic * 9, wy + 4 + ir * 9, 9 + lvl * 5, 8, 8, 5, vis.front, vis.top, vis.blockType);
      }
    }
  },

  drawStationBase(ctx, b, opts) {
    const { OX, OY, YSCALE } = Game.Config;
    const { drawBox } = Game.Projection;
    const {
      plinthFront, plinthTop,
      deckFront, deckTop,
      trayFront, trayTop,
      postFront, postTop,
      trimTop
    } = opts;

    // 1. Subtiler 2.5D-Bodenschatten unter der 3x3 Werkstation
    ctx.fillStyle = 'rgba(13, 15, 18, 0.24)';
    ctx.fillRect(OX + b.x1 - 2, OY + (b.y1 + 2) * YSCALE, b.size + 4, b.size * YSCALE);

    // 2. Gestufter Schiefer-/Stein-Fundamentsockel (z = 0..4)
    drawBox(ctx, b.x1, b.y1, 0, b.size, b.size, 4, plinthFront, plinthTop);

    // 3. Arbeitsplattform mit umlaufendem Grubenholz-Rahmen (z = 4..8)
    drawBox(ctx, b.x1 + 1, b.y1 + 1, 4, b.size - 2, b.size - 2, 4, deckFront, deckTop);

    // 4. Vertiefte Ablageflaechen links (Input) & rechts (Output) auf exakt z = 8
    const bayW = 24;
    const bayH = b.size - 10;
    drawBox(ctx, b.x1 + 2, b.y1 + 5, 7.2, bayW, bayH, 0.8, trayFront, trayTop);
    drawBox(ctx, b.x2 - 2 - bayW, b.y1 + 5, 7.2, bayW, bayH, 0.8, trayFront, trayTop);

    // 5. Vier verstaerkte Eckpfosten mit Metallkappen (z = 0..11)
    const pW = 5;
    drawBox(ctx, b.x1, b.y1, 0, pW, pW, 11, postFront, postTop);
    drawBox(ctx, b.x2 - pW, b.y1, 0, pW, pW, 11, postFront, postTop);
    drawBox(ctx, b.x1, b.y2 - pW, 0, pW, pW, 11, postFront, postTop);
    drawBox(ctx, b.x2 - pW, b.y2 - pW, 0, pW, pW, 11, postFront, postTop);
    // Metallbeschlaege auf den Eckpfosten
    drawBox(ctx, b.x1 + 0.5, b.y1 + 0.5, 11, pW - 1, pW - 1, 1.5, '#263238', trimTop);
    drawBox(ctx, b.x2 - pW + 0.5, b.y1 + 0.5, 11, pW - 1, pW - 1, 1.5, '#263238', trimTop);
    drawBox(ctx, b.x1 + 0.5, b.y2 - pW + 0.5, 11, pW - 1, pW - 1, 1.5, '#263238', trimTop);
    drawBox(ctx, b.x2 - pW + 0.5, b.y2 - pW + 0.5, 11, pW - 1, pW - 1, 1.5, '#263238', trimTop);
  },

  drawCrusherStations(ctx, s, MINES, WR) {
    const { drawBox, toScreen } = Game.Projection;
    const { YSCALE } = Game.Config;

    for (const cr of s.crusherStations) {
      const b = Game.World.getStationBounds(cr);
      const isWorking = cr.progress > 0;

      // 1. 2.5D-Schiefer- & Grubenholz-Fundament
      WR.drawStationBase(ctx, b, {
        plinthFront: '#1c2529',
        plinthTop: '#37474f',
        deckFront: '#263238',
        deckTop: '#455a64',
        trayFront: '#161d20',
        trayTop: '#2c393f',
        postFront: '#4e342e',
        postTop: '#795548',
        trimTop: '#80deea'
      });

      // 2. Anschluesse (IN / OUT)
      WR.drawStationPorts(ctx, cr, false);

      // 3. Zentraler Backenbrecher / Walzwerk (x: b.cx - 10 .. b.cx + 10, z >= 8)
      const coreX = b.cx - 10;
      const coreY = b.y1 + 12;
      const coreW = 20;
      const coreD = b.size - 24;

      // Schwerer Gusseisen-Maschinenblock (z = 8..19)
      drawBox(ctx, coreX, coreY, 8, coreW, coreD, 11, '#1c2529', '#37474f');
      // Grubenholz-Quertraeger oben auf dem Rahmen (z = 19..22)
      drawBox(ctx, coreX - 1, coreY + 2, 19, coreW + 2, 4, 3, '#4e342e', '#795548');
      drawBox(ctx, coreX - 1, coreY + coreD - 6, 19, coreW + 2, 4, 3, '#4e342e', '#795548');

      // Zwei gegenlaeufige Brecherwalzen im Inneren (animiert bei Aktivitaet)
      const jitter = isWorking ? Math.sin(cr.progress * Math.PI * 10) * 1.1 : 0;
      drawBox(ctx, coreX + 3 + jitter, coreY + 7, 18, 5.5, coreD - 14, 5, '#37474f', '#90a4ae');
      drawBox(ctx, coreX + 11.5 - jitter, coreY + 7, 5.5, coreD - 14, 5, '#37474f', '#cfd8dc');

      // Oberer Einfuelltrichter mit Cyan-Stahlrand (z = 22..27)
      drawBox(ctx, coreX + 2, coreY + 9, 22, coreW - 4, coreD - 18, 5, '#263238', '#80deea');
      drawBox(ctx, coreX + 5, coreY + 12, 26.2, coreW - 10, coreD - 24, 1, '#0d0f12', '#1c2529');

      // Seitliches Antriebs-Schwungrad an der Vorderseite des Brechers
      const wheelPos = toScreen(b.cx, coreY + coreD, 13.5);
      ctx.save();
      ctx.fillStyle = '#263238';
      ctx.strokeStyle = isWorking ? '#80deea' : '#90a4ae';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(wheelPos.x, wheelPos.y, 5.5, 5.5 * YSCALE + 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 4. Sauberes Namensschild mittig ueber dem Zerkleinerer (inkl. Fortschrittsbalken)
      const crLabel = toScreen(b.cx, b.y1 - 4, 31);
      WR.drawBuildingBadge(ctx, crLabel.x, crLabel.y, `ZERK · ${cr.oreQueue.length}`, {
        color: '#80deea',
        borderColor: 'rgba(128, 222, 234, 0.42)',
        fontSize: 11,
        align: 'center',
        progress: isWorking ? cr.progress : null,
        progressColor: '#80deea'
      });

      // 5. Erz-Warteschlange (links) & Staub-Ausgabe (rechts) — exakte Positionen
      for (let i = 0; i < cr.oreQueue.length; i++) {
        const matKey = cr.oreQueue[i];
        const mDef = MINES[matKey];
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.x1 + 3 + col * 11, b.y1 + 7 + row * 16, 8 + lvl * 8, 9, 9, 7, mDef ? mDef.front : '#62757f', mDef ? mDef.top : '#8c9ea8', matKey);
      }

      for (let i = 0; i < cr.dustStored.length; i++) {
        const mDef = MINES[cr.dustStored[i]];
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.cx + 12 + col * 11, b.y1 + 7 + row * 16, 8 + lvl * 8, 9, 9, 7, '#6d4c41', mDef ? mDef.dust : '#fff');
      }
    }
  },

  drawRefinerStations(ctx, s, MINES, stoneDef, BLOCK_TYPES, WR) {
    const { drawBox, toScreen } = Game.Projection;

    for (const rf of s.refinerStations) {
      const b = Game.World.getStationBounds(rf);
      const isWorking = rf.progress > 0;

      // 1. 2.5D-Amethyst-Schiefer- & Grubenholz-Fundament
      WR.drawStationBase(ctx, b, {
        plinthFront: '#263238',
        plinthTop: '#37474f',
        deckFront: '#311b92',
        deckTop: '#5e35b1',
        trayFront: '#1d1054',
        trayTop: '#39238c',
        postFront: '#4e342e',
        postTop: '#795548',
        trimTop: '#ea80fc'
      });

      // Trennleiste links zwischen Stein-Ablage (oben) und Erzstaub-Ablage (unten)
      drawBox(ctx, b.x1 + 2, b.y1 + 33, 8, 24, 2, 1.5, '#4e342e', '#8d6e63');

      // 2. Anschluesse (IN / OUT)
      WR.drawStationPorts(ctx, rf, false);

      // 3. Zentraler Veredlungs-Schmelzofen & Tiegel (x: b.cx - 10 .. b.cx + 10, z >= 8)
      const coreX = b.cx - 10;
      const coreY = b.y1 + 12;
      const coreW = 20;
      const coreD = b.size - 24;

      // Unterer Ofensockel aus dunklem Schiefer & Messingband (z = 8..17)
      drawBox(ctx, coreX, coreY, 8, coreW, coreD, 9, '#311b92', '#6a1b9a');
      drawBox(ctx, coreX - 0.5, coreY + 1, 16, coreW + 1, coreD - 2, 1.5, '#4e342e', '#ffd54f');

      // Gluehende Schmelzkammer an der Vorderseite des Ofens
      const glowTop = isWorking ? '#ffd54f' : '#ba68c8';
      const glowFront = isWorking ? '#ff6f00' : '#4a148c';
      drawBox(ctx, coreX + 4, coreY + coreD - 3, 10, coreW - 8, 3.5, 5, glowFront, glowTop);

      // Oberer Destillations-Aufsatz / Kuppel (z = 17.5..25)
      drawBox(ctx, coreX + 2, coreY + 4, 17.5, coreW - 4, coreD - 8, 7.5, '#4a148c', '#9c27b0');

      // Messing-Schornstein / Abzugsrohr hinten links auf dem Ofen (z = 25..33)
      drawBox(ctx, coreX + 3, coreY + 6, 25, 5, 5, 8, '#263238', '#ffd54f');

      // Kleiner Funken / Dampf ueber dem Schornstein bei aktiver Veredlung
      if (isWorking) {
        const puffY = (rf.progress * 14) % 7;
        const puffPos = toScreen(coreX + 5.5, coreY + 8.5, 34 + puffY);
        ctx.save();
        ctx.fillStyle = 'rgba(234, 128, 252, 0.75)';
        ctx.beginPath();
        ctx.arc(puffPos.x, puffPos.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Sauberes Namensschild mittig ueber dem Veredler (inkl. Fortschrittsbalken)
      const rfLabel = toScreen(b.cx, b.y1 - 4, 34);
      WR.drawBuildingBadge(ctx, rfLabel.x, rfLabel.y, `VERED · S:${rf.stoneInput} | St:${rf.dustQueue.length}`, {
        color: '#ea80fc',
        borderColor: 'rgba(234, 128, 252, 0.42)',
        fontSize: 11,
        align: 'center',
        progress: isWorking ? rf.progress : null,
        progressColor: '#ea80fc'
      });

      // 5. Inputs (Stein oben links, Erzstaub unten links) & veredelte Bloecke rechts — exakte Positionen
      for (let i = 0; i < Math.min(4, rf.stoneInput); i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        drawBox(ctx, b.x1 + 3 + col * 11, b.y1 + 7 + row * 13, 8, 9, 9, 7, stoneDef.front, stoneDef.top, 'STONE');
      }
      for (let i = 0; i < Math.min(4, rf.dustQueue.length); i++) {
        const mDef = MINES[rf.dustQueue[i]];
        const col = i % 2;
        const row = Math.floor(i / 2);
        drawBox(ctx, b.x1 + 3 + col * 11, b.y1 + 36 + row * 13, 8, 9, 9, 7, '#6d4c41', mDef ? mDef.dust : '#fff');
      }

      for (let i = 0; i < rf.refinedStored.length; i++) {
        const bType = rf.refinedStored[i];
        const bDef = BLOCK_TYPES[bType] || stoneDef;
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.cx + 12 + col * 11, b.y1 + 7 + row * 16, 8 + lvl * 8, 9, 9, 7, bDef.front, bDef.top, bType);
      }
    }
  },

  drawMasonStations(ctx, s, rawDef, stoneDef, WR) {
    const { drawBox, toScreen } = Game.Projection;
    const { YSCALE } = Game.Config;

    for (const st of s.masonStations) {
      const b = Game.World.getStationBounds(st);
      const isWorking = st.progress > 0;

      // 1. 2.5D-Grubenholz- & Werkstein-Fundament
      WR.drawStationBase(ctx, b, {
        plinthFront: '#263238',
        plinthTop: '#37474f',
        deckFront: '#4e342e',
        deckTop: '#795548',
        trayFront: '#3e2723',
        trayTop: '#5d4037',
        postFront: '#3e2723',
        postTop: '#8d6e63',
        trimTop: '#ffd54f'
      });

      // 2. Anschluesse (IN / OUT)
      WR.drawStationPorts(ctx, st, false);

      // 3. Zentraler Steinmetz-Saegetisch & Galgen-Portal (x: b.cx - 9 .. b.cx + 9, z >= 8)
      const coreX = b.cx - 9;
      const coreY = b.y1 + 12;
      const coreW = 18;
      const coreD = b.size - 24;

      // Massiver Werkstein-Saegetisch (z = 8..16)
      drawBox(ctx, coreX, coreY, 8, coreW, coreD, 8, '#37474f', '#607d8b');
      // Eisenschiene auf dem Saegetisch (z = 16..17.5)
      drawBox(ctx, coreX + 2, coreY + 2, 16, coreW - 4, coreD - 4, 1.5, '#1c2529', '#90a4ae');

      // Zwei Grubenholz-Portalstuetzen + Querbalken ueber dem Saegetisch (z = 16..27)
      drawBox(ctx, coreX + 1, coreY + 2, 16, 4, 4, 11, '#4e342e', '#795548');
      drawBox(ctx, coreX + coreW - 5, coreY + 2, 16, 4, 4, 11, '#4e342e', '#795548');
      drawBox(ctx, coreX, coreY + 1, 25, coreW, 6, 3, '#5d4037', '#a1887f');

      // Kreissaegeblatt aus Stahl mit Gold-Nabe im Zentrum des Tisches
      const sawSlide = isWorking ? Math.sin(st.progress * Math.PI * 6) * 6 : 0;
      const sawPos = toScreen(b.cx, coreY + coreD * 0.52 + sawSlide, 18.5);
      ctx.save();
      ctx.fillStyle = '#cfd8dc';
      ctx.strokeStyle = '#1c2529';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(sawPos.x, sawPos.y, 2.4, 7.5 * YSCALE + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isWorking ? '#ffd54f' : '#90a4ae';
      ctx.beginPath();
      ctx.arc(sawPos.x, sawPos.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4. Sauberes Namensschild mittig ueber dem Steinmetz (inkl. Fortschrittsbalken)
      const msLabel = toScreen(b.cx, b.y1 - 4, 31);
      WR.drawBuildingBadge(ctx, msLabel.x, msLabel.y, `STEINMETZ · ${st.rawInput} → ${st.cutStored}`, {
        color: '#ffd54f',
        borderColor: 'rgba(255, 213, 79, 0.42)',
        fontSize: 11,
        align: 'center',
        progress: isWorking ? st.progress : null,
        progressColor: '#ffd54f'
      });

      // 5. Rohstein-Input (links) & geschnittene Steine (rechts) — exakte Positionen
      for (let i = 0; i < st.rawInput; i++) {
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.x1 + 3 + col * 12, b.y1 + 7 + row * 16, 8 + lvl * 9, 10, 10, 8, rawDef.front, rawDef.top, 'RAW');
      }

      for (let i = 0; i < st.cutStored; i++) {
        const col = i % 2;
        const row = Math.floor((i % 8) / 2);
        const lvl = Math.floor(i / 8);
        drawBox(ctx, b.cx + 12 + col * 12, b.y1 + 7 + row * 16, 8 + lvl * 9, 10, 10, 8, stoneDef.front, stoneDef.top, 'STONE');
      }
    }
  },

  drawStagingPallet(ctx, s, stoneDef, BLOCK_TYPES, WR) {
    const { OX, OY, YSCALE } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;

    // 1. Subtiler 2.5D-Bodenschatten unter der Ablage-Palette (750, 178, 48x198)
    ctx.fillStyle = 'rgba(13, 15, 18, 0.22)';
    ctx.fillRect(OX + 748, OY + 179 * YSCALE, 52, 200 * YSCALE);

    // 2. Grubenholz-Fundament & vertieftes Palettendeck (z = 0..5, exakt z=5 fuer Bloecke)
    drawBox(ctx, 750, 178, 0, 48, 198, 3, '#3e2723', '#5d4037');
    drawBox(ctx, 752, 180, 3, 44, 194, 2, '#4e342e', '#795548');

    // Vier Eisen-Eckbeschlaege an der Palette
    drawBox(ctx, 750, 178, 0, 4, 4, 6, '#263238', '#90a4ae');
    drawBox(ctx, 794, 178, 0, 4, 4, 6, '#263238', '#90a4ae');
    drawBox(ctx, 750, 372, 0, 4, 4, 6, '#263238', '#90a4ae');
    drawBox(ctx, 794, 372, 0, 4, 4, 6, '#263238', '#90a4ae');

    const stageInPos = toScreen(752, 277, 6);
    WR.drawDirectionArrow(ctx, stageInPos.x, stageInPos.y, 'RIGHT', '#69f0ae');

    for (let i = 0; i < s.tower.staged.length; i++) {
      const bType = s.tower.staged[i];
      const bDef = BLOCK_TYPES[bType] || stoneDef;
      const col = i % 2;
      const row = Math.floor((i % 18) / 2);
      const lvl = Math.floor(i / 18);
      drawBox(ctx, 754 + col * 21, 183 + row * 21, 5 + lvl * 10, 18, 18, 9, bDef.front, bDef.top, bType);
    }
  },

  drawHoist(ctx, s, tx, ty, bs, baseZ, topZ) {
    const { drawBox, toScreen } = Game.Projection;
    const hoistStage = Math.max(0, Math.min(3, Number(s.tower.hoistStage) || 0));
    const hoistAnim = Number(s.tower.hoistAnim) || 0;

    if (hoistStage === 0) {
      // Stufe 0: Verstaerkte Grubenholz-Bauleiter mit Schwellenfundament & oberer Uebergangsbohle
      const lx = tx - 14;
      const ly = ty + 3 * bs - 2;
      // Schwellen-Fussplatte
      drawBox(ctx, lx - 2, ly - 2, 0, 8, 26, 2.5, '#3e2723', '#5d4037');
      // Zwei schwere Seitenholme mit Eisenkappen
      drawBox(ctx, lx, ly, 2.5, 3.5, 3.5, topZ + 3, '#4e342e', '#795548');
      drawBox(ctx, lx, ly + 19, 2.5, 3.5, 3.5, topZ + 3, '#4e342e', '#795548');
      drawBox(ctx, lx, ly, topZ + 5.5, 3.5, 3.5, 1.5, '#263238', '#90a4ae');
      drawBox(ctx, lx, ly + 19, topZ + 5.5, 3.5, 3.5, 1.5, '#263238', '#90a4ae');
      // Sprossen
      for (let rz = 9; rz <= topZ; rz += 9) {
        drawBox(ctx, lx + 0.5, ly + 3.5, rz, 2.5, 15.5, 2, '#8d6e63', '#ffe082');
      }
      // Obere Laufbohle zum Turmrand
      drawBox(ctx, lx + 3, ly + 2, topZ - 1, 12, 18, 2.5, '#5d4037', '#a1887f');
    } else if (hoistStage === 1) {
      // Stufe 1: Grubenholz-Flaschenzug & Handwinde auf Schiefersockel
      const px = tx - 16;
      const py = ty + 3 * bs + 2;
      const mastH = topZ + 24;

      // Schiefer- & Holz-Ankersockel (z = 0..5)
      drawBox(ctx, px - 3, py - 4, 0, 14, 18, 3, '#263238', '#455a64');
      drawBox(ctx, px - 1, py - 2, 3, 10, 14, 2.5, '#3e2723', '#5d4037');

      // Hauptmast & diagonaler Stuetzbalken
      drawBox(ctx, px, py, 5.5, 6, 6, mastH - 5.5, '#4e342e', '#795548');
      drawBox(ctx, px + 6, py + 1, 5.5, 5, 4, 13, '#5d4037', '#8d6e63');

      // Seilwindentrommel am Mastfuss
      drawBox(ctx, px - 2, py + 7, 7, 9, 6, 5, '#263238', '#ffd54f');

      // Auslegerbalken mit Eisenbeschlaegen
      drawBox(ctx, px - 1, py, mastH - 4, 26, 6, 4.5, '#5d4037', '#a1887f');
      drawBox(ctx, px + 21, py - 0.5, mastH - 4.5, 4, 7, 5.5, '#263238', '#90a4ae');

      // Umlenkrolle, Seil & Lastschlinge mit Holzpalette
      const pulleyTop = toScreen(px + 23, py + 3, mastH - 4);
      const hookZ = 11 + Math.abs(Math.sin(hoistAnim * Math.PI)) * Math.max(12, topZ - 9);
      const hookPos = toScreen(px + 23, py + 3, hookZ);

      ctx.save();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pulleyTop.x, pulleyTop.y);
      ctx.lineTo(hookPos.x, hookPos.y);
      ctx.stroke();

      ctx.fillStyle = '#263238';
      ctx.strokeStyle = '#0d0f12';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pulleyTop.x, pulleyTop.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff9800';
      ctx.fillRect(hookPos.x - 4.5, hookPos.y - 2, 9, 4.5);
      ctx.strokeRect(hookPos.x - 4.5, hookPos.y - 2, 9, 4.5);
      ctx.restore();
    } else if (hoistStage === 2) {
      // Stufe 2: Schwerer Schwenkkran im Eisen- & Grubenholz-Industriestil
      const cx = tx - 20;
      const cy = ty + 2 * bs;
      const craneH = topZ + 34;

      // Schweres Schiefer- & Stahl-Fundament mit Ballastblock (z = 0..7)
      drawBox(ctx, cx - 5, cy - 5, 0, 17, 17, 4, '#1c2529', '#37474f');
      drawBox(ctx, cx - 3, cy - 3, 4, 13, 13, 3, '#37474f', '#607d8b');
      // Gegengewicht hinten am Kranfuss
      drawBox(ctx, cx - 8, cy - 2, 7, 7, 11, 7, '#263238', '#546e7a');

      // Kranmast mit Eisen- & Gold-Segmenten
      drawBox(ctx, cx, cy, 7, 7, 7, craneH - 7, '#e65100', '#ffb300');
      drawBox(ctx, cx - 0.5, cy - 0.5, 16, 8, 8, 2.5, '#263238', '#90a4ae');
      drawBox(ctx, cx - 0.5, cy - 0.5, Math.max(22, craneH - 14), 8, 8, 2.5, '#263238', '#90a4ae');

      // Oberer Auslegerarm mit Gegengewicht & Katzfahrwerk
      drawBox(ctx, cx - 12, cy + 0.5, craneH - 5, 66, 6, 5, '#e65100', '#ffd54f');
      drawBox(ctx, cx - 12, cy, craneH - 6, 9, 7, 7, '#263238', '#78909c');

      const trolleyX = cx + 22 + Math.sin(hoistAnim * Math.PI * 2) * 14;
      drawBox(ctx, trolleyX - 4, cy, craneH - 6.5, 8, 7, 2.5, '#263238', '#90a4ae');

      const armPos = toScreen(trolleyX, cy + 3.5, craneH - 6.5);
      const hookPos = toScreen(trolleyX, cy + 3.5, Math.max(12, topZ - 4));
      ctx.save();
      ctx.strokeStyle = '#eceff1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(armPos.x, armPos.y);
      ctx.lineTo(hookPos.x, hookPos.y);
      ctx.stroke();

      // Greifzange / Lasthaken
      ctx.fillStyle = '#263238';
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 1.4;
      ctx.fillRect(hookPos.x - 6, hookPos.y - 2.5, 12, 6.5);
      ctx.strokeRect(hookPos.x - 6, hookPos.y - 2.5, 12, 6.5);
      ctx.restore();
    } else if (hoistStage === 3) {
      // Stufe 3: Mechanischer Lastenaufzug (Schachtgeruest aus Stahl, Grubenholz & Messing-Winde)
      const lx = tx - 22;
      const ly = ty + 2 * bs + 8;
      const railH = topZ + 22;

      // Schiefer- & Grubenholz-Schachtfundament (z = 0..4)
      drawBox(ctx, lx - 2, ly - 3, 0, 24, 44, 4, '#263238', '#455a64');

      // Zwei vertikale Stahl-Fuehrungsschienen mit Verankerungen zum Turm
      drawBox(ctx, lx, ly, 4, 4, 4, railH - 4, '#1c2529', '#90a4ae');
      drawBox(ctx, lx, ly + 34, 4, 4, 4, railH - 4, '#1c2529', '#90a4ae');
      drawBox(ctx, lx + 4, ly + 0.5, Math.max(12, railH - 12), 18, 3, 3, '#37474f', '#78909c');
      drawBox(ctx, lx + 4, ly + 34.5, Math.max(12, railH - 12), 18, 3, 3, '#37474f', '#78909c');

      // Oberes Maschinenhaus / Seiltrommel-Joch (z = railH..railH+6)
      drawBox(ctx, lx - 1, ly - 1, railH, 22, 40, 3.5, '#37474f', '#78909c');
      drawBox(ctx, lx + 3, ly + 12, railH + 3.5, 14, 14, 4.5, '#4e342e', '#ffd54f');

      // Fahrende Lastenaufzug-Plattform mit Holzbohlen & Sicherheitsgelaender
      const platZ = 8 + Math.abs(Math.sin(hoistAnim * Math.PI)) * Math.max(10, topZ - 6);
      drawBox(ctx, lx + 2, ly + 2, platZ, 19, 34, 3.5, '#01579b', '#4fc3f7');
      drawBox(ctx, lx + 4, ly + 4, platZ + 3.5, 15, 30, 1, '#5d4037', '#a1887f');
      // Seitliche Schutzgitter & Stirnwand
      drawBox(ctx, lx + 2, ly + 2, platZ + 3.5, 2, 34, 8, '#e65100', '#ffd54f');
      drawBox(ctx, lx + 2, ly + 2, platZ + 3.5, 18, 2, 7, '#263238', '#90a4ae');
      drawBox(ctx, lx + 2, ly + 34, platZ + 3.5, 18, 2, 7, '#263238', '#90a4ae');
    }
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

  draw(ctx) {
    const { W, H, OX, OY, YSCALE, TILE, GX, GY, COLS, ROWS, TILES, BLOCK_TYPES, MINES, TOWER } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;
    const WR = Game.WorldRenderer;
    const s = Game.State.data;
    const rawDef = BLOCK_TYPES.RAW;
    const stoneDef = BLOCK_TYPES.STONE;

    // 1. Sauberer 2.5D-Gelaendehintergrund, Wege & pixelgenaues Bau-Raster
    WR.drawTerrainAndGrid(ctx, s);

    // 2. Aufgewerteter 2.5D-Steinbruch & Rohstein-Lager (Links)
    WR.drawQuarry(ctx, s, rawDef);

    // 3. 1x1 Foerderbaender, Kreuzungen & Sortier-Kreuzungen im 2.5D-Grubenholz- & Eisen-Stil
    WR.drawConveyors(ctx, s, WR);

    // 4. 1x1 Lagerkisten im 2.5D-Grubenholz- & Eisen-Stil (4..10 Plaetze je nach Upgrade-Stufe)
    WR.drawCrates(ctx, s, WR);

    // 5. 5 aufgewertete 2.5D-Rohstoff-Minen am oberen Spielfeldrand (Kalk, Bronze, Silber, Gold, Diamant)
    WR.drawMines(ctx, s, MINES);

    // 4b. Gestapeltes 2x1 Baugeruest neben dem Turm zeichnen
    const scaffoldLvl = (s.tower && s.tower.scaffoldLevel) || 0;
    if (scaffoldLvl > 0 && typeof s.tower.scaffoldC === 'number' && typeof s.tower.scaffoldR === 'number') {
      const swx = GX + s.tower.scaffoldC * TILE;
      const swy = GY + s.tower.scaffoldR * TILE;
      const sw = 2 * TILE;
      const sd = TILE;
      const levelH = TOWER.BH;

      for (let lvl = 0; lvl < scaffoldLvl; lvl++) {
        const z0 = lvl * levelH;
        // Vier Eckpfosten des 2x1 Geruests
        drawBox(ctx, swx + 1, swy + 1, z0, 4, 4, levelH, '#5d4037', '#8d6e63');
        drawBox(ctx, swx + sw - 5, swy + 1, z0, 4, 4, levelH, '#5d4037', '#8d6e63');
        drawBox(ctx, swx + 1, swy + sd - 5, z0, 4, 4, levelH, '#5d4037', '#8d6e63');
        drawBox(ctx, swx + sw - 5, swy + sd - 5, z0, 4, 4, levelH, '#5d4037', '#8d6e63');
        // Laufbohlen / Plattform oben auf jeder Geruest-Ebene
        drawBox(ctx, swx, swy, z0 + levelH - 3, sw, sd, 3, '#a1887f', '#ffe082');
      }

      const scLabel = toScreen(swx + sw / 2, swy - 3, scaffoldLvl * levelH + 6);
      WR.drawBuildingBadge(ctx, scLabel.x, scLabel.y, `GERÜST · STUFE ${scaffoldLvl}`, {
        color: '#ffd54f',
        borderColor: 'rgba(255, 213, 79, 0.42)',
        fontSize: 11,
        align: 'center'
      });
    }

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

    // 6. Alle 3x3 Zerkleinerungsstationen im 2.5D-Schiefer- & Grubenholz-Stil
    WR.drawCrusherStations(ctx, s, MINES, WR);

    // 7. Alle 3x3 Veredlungsstationen im 2.5D-Amethyst-Schiefer- & Grubenholz-Stil
    WR.drawRefinerStations(ctx, s, MINES, stoneDef, BLOCK_TYPES, WR);

    // 8. Alle 3x3 Steinmetz-Stationen (75x75) im 2.5D-Grubenholz- & Werkstein-Stil
    WR.drawMasonStations(ctx, s, rawDef, stoneDef, WR);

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

    // 9. Ablage-Palette vor der Baugruppe
    WR.drawStagingPallet(ctx, s, stoneDef, BLOCK_TYPES, WR);

    // 10. Quadratischer 8x8 Turm / Baugruppe (Rechts)
    const tx = TOWER.TX;
    const ty = TOWER.TY;
    const bs = TOWER.BS;
    const bh = TOWER.BH;
    const prevFloors = Math.min(6, s.floor - 1);
    drawBox(ctx, tx - 8, ty - 8, 0, 8 * bs + 16, 8 * bs + 16, 6, '#3e2723', '#795548');

    for (let f = 0; f < prevFloors; f++) {
      drawBox(ctx, tx, ty, 6 + f * bh, 8 * bs, 8 * bs, bh, stoneDef.front, stoneDef.top);
    }

    const baseZ = 6 + prevFloors * bh;
    const topZ = baseZ + bh;

    // Sichtbare Evolutionsstufen der Vertikal-Logistik (Hebewerk Stufe 0..3) direkt an der Turmkante
    WR.drawHoist(ctx, s, tx, ty, bs, baseZ, topZ);

    const hasScaffold = Game.World.hasRequiredScaffoldForCurrentFloor();
    const targetSlot = Game.World.getTargetTowerSlot(s.player.wx, s.player.wy);
    const hasBlock = s.player.carryItems.some(it => it.kind === 'PLACEABLE_BLOCK' || it.kind === 'RAW');

    for (let gz = 0; gz < 8; gz++) {
      for (let gx = 0; gx < 8; gx++) {
        const idx = gz * 8 + gx;
        const bx = tx + gx * bs;
        const by = ty + gz * bs;
        const placedType = s.tower.grid[idx];
        if (placedType) {
          const bDef = BLOCK_TYPES[placedType] || stoneDef;
          drawBox(ctx, bx, by, baseZ, bs, bs, bh, bDef.front, bDef.top, placedType);
        } else {
          const sp = toScreen(bx, by, baseZ);
          ctx.strokeStyle = hasScaffold ? 'rgba(255, 255, 255, 0.35)' : 'rgba(229, 57, 53, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sp.x + 1, sp.y + 1, bs - 2, bs - 2);

          if (hasScaffold && targetSlot && targetSlot.idx === idx) {
            ctx.fillStyle = hasBlock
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

    if (!hasScaffold) {
      const reqLvl = Math.max(1, s.floor - 1);
      const warnPos = toScreen(tx + 4 * bs, ty + 4 * bs, baseZ + 6);
      const wx = Math.round(warnPos.x);
      const wy = Math.round(warnPos.y);
      ctx.save();
      ctx.fillStyle = 'rgba(13, 17, 23, 0.9)';
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 1.5;
      ctx.fillRect(wx - 96, wy - 21, 192, 42);
      ctx.strokeRect(wx - 96, wy - 21, 192, 42);
      ctx.font = `700 11px ${WR.UI_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd54f';
      ctx.fillText(`EBENE ${s.floor} GESPERRT`, wx, wy - 7);
      ctx.font = `500 11px ${WR.UI_FONT_FAMILY}`;
      ctx.fillStyle = '#eceff1';
      ctx.fillText(`Gerüst Stufe ${reqLvl} (2×1) nötig`, wx, wy + 9);
      ctx.restore();
    }
  }
};
