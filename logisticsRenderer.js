window.Game = window.Game || {};
Game.WorldRenderer = Game.WorldRenderer || {};

Object.assign(Game.WorldRenderer, {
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
  }
});
