window.Game = window.Game || {};
Game.WorldRenderer = Game.WorldRenderer || {};

Object.assign(Game.WorldRenderer, {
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
});
