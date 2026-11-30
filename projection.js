window.Game = window.Game || {};

Game.Projection = {
  toScreen(wx, wy, wz = 0) {
    const { OX, OY, YSCALE } = Game.Config;
    return { x: OX + wx, y: OY + wy * YSCALE - wz };
  },

  toWorld(sx, sy) {
    const { OX, OY, YSCALE } = Game.Config;
    return { wx: sx - OX, wy: (sy - OY) / YSCALE };
  },

  drawBox(ctx, wx, wy, wz, w, d, h, cFront, cTop, blockType = null) {
    const { OX, OY, YSCALE } = Game.Config;
    const x = OX + wx;
    const yBack = OY + wy * YSCALE - wz;
    const yFront = OY + (wy + d) * YSCALE - wz;
    const topH = yFront - yBack;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0d0f12';

    // Vorderseite
    ctx.fillStyle = cFront;
    ctx.fillRect(x, yFront - h, w, h);

    // Subtile Schattierung unten an der Vorderseite fuer Vektor-Tiefe
    if (h >= 6) {
      ctx.fillStyle = 'rgba(13, 15, 18, 0.14)';
      ctx.fillRect(x, yFront - Math.min(3, h * 0.25), w, Math.min(3, h * 0.25));
    }
    ctx.strokeRect(x, yFront - h, w, h);

    // Oberseite
    ctx.fillStyle = cTop;
    ctx.fillRect(x, yBack - h, w, topH);

    // Weiches Top-Highlight an der vorderen Kante (Vorschlag 5 Vektor-Look)
    if (topH >= 5 && w >= 6) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fillRect(x + 1.5, yFront - h - 2.5, w - 3, 2);
    }

    // Materialspezifische Vektor-Details (ueber Game.Projection aufrufen, da drawBox oft destrukturiert wird)
    if (blockType && w >= 9 && topH >= 7) {
      Game.Projection.drawBlockDetail(ctx, x, yBack - h, yFront - h, w, topH, h, blockType);
    }

    ctx.strokeRect(x, yBack - h, w, topH);
  },

  drawBlockDetail(ctx, x, yTop, yFrontTop, w, topH, h, blockType) {
    ctx.save();
    if (blockType === 'RAW') {
      // Feine Risse / Fissuren auf Oberseite und Front
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.22, yTop + topH * 0.12);
      ctx.lineTo(x + w * 0.36, yTop + topH * 0.38);
      ctx.lineTo(x + w * 0.28, yTop + topH * 0.56);
      ctx.moveTo(x + w * 0.78, yTop + topH * 0.72);
      ctx.lineTo(x + w * 0.62, yTop + topH * 0.58);
      if (h >= 7) {
        ctx.moveTo(x + w * 0.18, yFrontTop + h * 0.48);
        ctx.lineTo(x + w * 0.48, yFrontTop + h * 0.62);
        ctx.lineTo(x + w * 0.82, yFrontTop + h * 0.42);
      }
      ctx.stroke();
    } else if (blockType === 'STONE') {
      // Polierter Stein: cleaner warmer Sandstein-Glanz oben links
      ctx.fillStyle = 'rgba(255, 248, 231, 0.28)';
      ctx.fillRect(x + 2.5, yTop + 2.5, w - 5, Math.max(2, topH * 0.28));
    } else if (blockType === 'LIME') {
      // Kalk-Block: zarte mineralische Sprenkel
      ctx.fillStyle = 'rgba(120, 144, 156, 0.42)';
      ctx.fillRect(x + w * 0.24, yTop + topH * 0.28, 1.8, 1.8);
      ctx.fillRect(x + w * 0.68, yTop + topH * 0.44, 1.6, 1.6);
      ctx.fillRect(x + w * 0.44, yTop + topH * 0.72, 1.8, 1.8);
      if (h >= 7) {
        ctx.fillRect(x + w * 0.32, yFrontTop + h * 0.45, 1.6, 1.6);
        ctx.fillRect(x + w * 0.72, yFrontTop + h * 0.62, 1.6, 1.6);
      }
    } else if (blockType === 'BRONZE') {
      // Bronze: warmer, sanfter Metall-Glanz
      ctx.fillStyle = 'rgba(255, 224, 178, 0.30)';
      ctx.fillRect(x + 2, yTop + 2, w - 4, Math.max(2, topH * 0.32));
    } else if (blockType === 'SILVER') {
      // Silber: kuehler Diagonal-Glanz & kleiner Funkel-Stern
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.18, yTop + topH - 2);
      ctx.lineTo(x + w * 0.42, yTop + 2);
      ctx.lineTo(x + w * 0.58, yTop + 2);
      ctx.lineTo(x + w * 0.34, yTop + topH - 2);
      ctx.closePath();
      ctx.fill();

      const sx = x + w * 0.74;
      const sy = yTop + topH * 0.34;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 2, sy - 0.5, 4, 1);
      ctx.fillRect(sx - 0.5, sy - 2, 1, 4);
    } else if (blockType === 'GOLD') {
      // Gold: strahlender Goldglanz & Funkel-Stern
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(x + 2.5, yTop + 2.5, w - 5, Math.max(2.5, topH * 0.35));

      const gx = x + w * 0.28;
      const gy = yTop + topH * 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx - 2.2, gy - 0.6, 4.4, 1.2);
      ctx.fillRect(gx - 0.6, gy - 2.2, 1.2, 4.4);
    } else if (blockType === 'DIAMOND') {
      // Diamant: kristalline Facetten-Raute & Glanzpunkte
      ctx.fillStyle = 'rgba(224, 255, 255, 0.38)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, yTop + 2.5);
      ctx.lineTo(x + w - 3, yTop + topH * 0.5);
      ctx.lineTo(x + w * 0.5, yTop + topH - 2.5);
      ctx.lineTo(x + 3, yTop + topH * 0.5);
      ctx.closePath();
      ctx.fill();

      if (h >= 7) {
        ctx.fillStyle = 'rgba(132, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.25, yFrontTop + h - 1.5);
        ctx.lineTo(x + w * 0.55, yFrontTop + 1.5);
        ctx.lineTo(x + w * 0.75, yFrontTop + 1.5);
        ctx.lineTo(x + w * 0.45, yFrontTop + h - 1.5);
        ctx.closePath();
        ctx.fill();
      }

      const dx = x + w * 0.26;
      const dy = yTop + topH * 0.30;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - 2.2, dy - 0.6, 4.4, 1.2);
      ctx.fillRect(dx - 0.6, dy - 2.2, 1.2, 4.4);
    }
    ctx.restore();
  }
};
