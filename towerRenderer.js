window.Game = window.Game || {};
Game.WorldRenderer = Game.WorldRenderer || {};

Object.assign(Game.WorldRenderer, {
  drawScaffold(ctx, s, WR) {
    const { TILE, GX, GY, TOWER } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;

    const scaffoldLvl = (s.tower && s.tower.scaffoldLevel) || 0;
    if (scaffoldLvl <= 0 || typeof s.tower.scaffoldC !== 'number' || typeof s.tower.scaffoldR !== 'number') {
      return;
    }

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

  drawTower(ctx, s, stoneDef, BLOCK_TYPES, WR) {
    const { TOWER } = Game.Config;
    const { drawBox, toScreen } = Game.Projection;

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
});
