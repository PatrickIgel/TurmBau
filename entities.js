window.Game = window.Game || {};

Game.Entities = {
  mineClick() {
    const s = Game.State.data;
    const q = s.quarry;
    if (q.rawStored >= q.max) return;
    q.progress += 0.35 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(75, 180 + Math.random() * 180, 20, '#90a4ae');
    Game.Audio.beep(200, 0.04, 'square');
    if (q.progress >= 1) {
      q.progress = 0;
      q.rawStored++;
    }
  },

  oreMineClick(mineKey) {
    const s = Game.State.data;
    const def = Game.Config.MINES[mineKey];
    const mState = s.mines[mineKey];
    if (!def || !mState || !mState.unlocked || mState.stored >= mState.max) return;

    mState.progress += 0.32 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(def.wx + 37, def.wy + 20, 24, def.dust);
    Game.Audio.beep(260, 0.04, 'square');
    if (mState.progress >= 1) {
      mState.progress = 0;
      mState.stored++;
    }
  },

  crushClick() {
    const s = Game.State.data;
    const cr = s.crusher;
    if (cr.oreQueue.length === 0 || cr.dustStored.length >= cr.max) return;

    const mat = cr.oreQueue[0];
    const def = Game.Config.MINES[mat];
    cr.progress += 0.38 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(Game.Config.CRUSHER.wx + 37, Game.Config.CRUSHER.wy + 28, 26, def ? def.dust : '#fff');
    Game.Audio.beep(170, 0.05, 'sawtooth');
    if (cr.progress >= 1) {
      cr.progress = 0;
      cr.oreQueue.shift();
      cr.dustStored.push(mat);
    }
  },

  refineClick() {
    const s = Game.State.data;
    const rf = s.refiner;
    if (rf.stoneInput <= 0 || rf.dustQueue.length === 0 || rf.refinedStored.length >= rf.max) return;

    const mat = rf.dustQueue[0];
    const def = Game.Config.MINES[mat];
    rf.progress += 0.36 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(Game.Config.REFINER.wx + 45, Game.Config.REFINER.wy + 32, 28, def ? def.dust : '#ffd54f');
    Game.Audio.beep(440, 0.05, 'sine');
    if (rf.progress >= 1) {
      rf.progress = 0;
      rf.stoneInput--;
      rf.dustQueue.shift();
      rf.refinedStored.push(def ? def.blockType : 'STONE');
    }
  },

  cutClick(station) {
    const s = Game.State.data;
    const st = station || Game.World.getStationAt(s.player.wx, s.player.wy, 16) || s.masonStations[0];
    if (!st || st.rawInput <= 0 || st.cutStored >= st.max) return;

    const b = Game.World.getStationBounds(st);
    const stoneDef = Game.Config.BLOCK_TYPES.STONE;
    st.progress += 0.4 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(b.cx, b.cy + (Math.random() - 0.5) * 40, 28, stoneDef.top);
    Game.Audio.beep(340, 0.04, 'triangle');
    if (st.progress >= 1) {
      st.progress = 0;
      st.rawInput--;
      st.cutStored++;
    }
  },

  placeClick() {
    const s = Game.State.data;
    const p = s.player;

    // 1. Wenn der Spieler in der Baugruppe steht und einen platzierbaren Block traegt -> platzieren
    const blockItemIdx = p.carryItems.findIndex(it => it.kind === 'PLACEABLE_BLOCK');
    if (blockItemIdx !== -1) {
      const slot = Game.World.getTargetTowerSlot(p.wx, p.wy);
      if (slot) {
        const { TX, TY, BS } = Game.Config.TOWER;
        const wx = TX + slot.gx * BS + BS / 2;
        const wy = TY + slot.gz * BS + BS / 2;
        const item = p.carryItems[blockItemIdx];
        if (Game.Economy.placeBlockAt(slot.idx, wx, wy, item.blockType || 'STONE')) {
          p.carryItems.splice(blockItemIdx, 1);
          return true;
        }
      }
    }

    // 2. Ausgewaehlten Gegenstand (Lagerkiste, Foerderband, Weg, Steinmetz) platzieren
    if (Game.World.placeSelectedInventoryItem()) {
      return true;
    }

    return false;
  },

  spawnDust(wx, wy, wz, color) {
    const particles = Game.State.data.particles;
    for (let i = 0; i < 4; i++) {
      particles.push({
        wx, wy, wz,
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        vz: 25 + Math.random() * 25,
        life: 0.4,
        color
      });
    }
  },

  getCellCenter(r, c) {
    const { GX, GY, TILE } = Game.Config;
    return {
      wx: GX + c * TILE + TILE / 2,
      wy: GY + r * TILE + TILE / 2
    };
  },

  // Prueft, ob eine Lagerkiste direkt an eine Quelle/Station angrenzt, und zieht automatisch produzierte Materialien ein
  autoFillCratesFromSources() {
    const s = Game.State.data;
    for (const crate of s.crates) {
      if (crate.items.length >= crate.capacity) continue;
      const pos = this.getCellCenter(crate.r, crate.c);

      // 1. Steinbruch (links neben c=0)
      if (crate.c === 0 && crate.r >= 2 && crate.r <= 21 && s.quarry.rawStored > 0) {
        s.quarry.rawStored--;
        crate.items.push({ kind: 'RAW' });
        continue;
      }

      // 2. Freigeschaltete Minen (direkt darunter r=2 oder benachbart)
      const nearMine = Game.World.getMineAt(pos.wx, pos.wy, 22);
      if (nearMine && nearMine.state.unlocked && nearMine.state.stored > 0) {
        nearMine.state.stored--;
        crate.items.push({ kind: 'ORE_BLOCK', mat: nearMine.key });
        continue;
      }

      // 3. Zerkleinerer (fertige Staub-Koerbe)
      if (Game.World.isAtCrusher(pos.wx, pos.wy, 22) && s.crusher.dustStored.length > 0) {
        const mat = s.crusher.dustStored.shift();
        crate.items.push({ kind: 'DUST_BASKET', mat });
        continue;
      }

      // 4. Veredler (fertige edle Bloecke)
      if (Game.World.isAtRefiner(pos.wx, pos.wy, 24) && s.refiner.refinedStored.length > 0) {
        const blockType = s.refiner.refinedStored.shift();
        crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType });
        continue;
      }

      // 5. Steinmetz-Stationen (fertige polierte Steine)
      const nearStation = Game.World.getStationAt(pos.wx, pos.wy, 20);
      if (nearStation && nearStation.cutStored > 0) {
        nearStation.cutStored--;
        crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
        continue;
      }
    }
  },

  // Versucht ein Item vom Foerderband an die Zielzelle (Kiste, naechstes Band, Station oder Baugruppe-Ablage) zu uebergeben
  tryDeliverConveyorItem(cv, nextR, nextC) {
    const s = Game.State.data;
    const item = cv.item;
    if (!item) return false;

    // 1. Ziel ist eine Lagerkiste
    const targetCrate = Game.World.getCrateAtCell(nextR, nextC);
    if (targetCrate && targetCrate.items.length < targetCrate.capacity) {
      targetCrate.items.push(item);
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    // 2. Ziel ist ein weiteres Foerderband
    const targetConv = Game.World.getConveyorAtCell(nextR, nextC);
    if (targetConv && !targetConv.item) {
      targetConv.item = item;
      targetConv.progress = 0;
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const { COLS, ROWS } = Game.Config;
    const targetPos = this.getCellCenter(nextR, nextC);

    // 3. Ziel ist die Baugruppen-Ablage (rechts neben dem Raster, c >= COLS)
    if (nextC >= COLS && item.kind === 'PLACEABLE_BLOCK' && s.tower.staged.length < s.tower.maxStaged) {
      s.tower.staged.push(item.blockType || 'STONE');
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    if (nextR < 0 || nextR >= ROWS || nextC < 0 || nextC >= COLS) return false;

    // 4. Ziel ist eine Steinmetz-Station (nimmt Rohsteine an)
    const st = Game.World.getStationAt(targetPos.wx, targetPos.wy, 4);
    if (st && item.kind === 'RAW' && st.rawInput < st.max) {
      st.rawInput++;
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    // 5. Ziel ist der Zerkleinerer (nimmt Erz-Bloecke an)
    if (Game.World.isAtCrusher(targetPos.wx, targetPos.wy, 10) && item.kind === 'ORE_BLOCK' && s.crusher.oreQueue.length < s.crusher.max) {
      s.crusher.oreQueue.push(item.mat);
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    // 6. Ziel ist der Veredler (nimmt polierte Steine & Staub-Koerbe an)
    if (Game.World.isAtRefiner(targetPos.wx, targetPos.wy, 10)) {
      if (item.kind === 'PLACEABLE_BLOCK' && item.blockType === 'STONE' && s.refiner.stoneInput < s.refiner.max) {
        s.refiner.stoneInput++;
        cv.item = null;
        cv.progress = 0;
        return true;
      }
      if (item.kind === 'DUST_BASKET' && s.refiner.dustQueue.length < s.refiner.max) {
        s.refiner.dustQueue.push(item.mat);
        cv.item = null;
        cv.progress = 0;
        return true;
      }
    }

    return false;
  },

  updateConveyors(dt) {
    const s = Game.State.data;
    const speed = Game.Config.CONVEYOR_SPEED;
    const dirDeltas = {
      RIGHT: [0, 1],
      DOWN:  [1, 0],
      LEFT:  [0, -1],
      UP:    [-1, 0]
    };

    // 1. Lagerkisten befuellen sich automatisch aus direkt angrenzenden Quellen/Stationen
    this.autoFillCratesFromSources();

    // 2. Leere Foerderbaender ziehen Items aus der Kiste hinter ihrer Laufrichtung
    for (const cv of s.conveyors) {
      if (cv.item) continue;
      const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
      const srcR = cv.r - dr;
      const srcC = cv.c - dc;
      const srcCrate = Game.World.getCrateAtCell(srcR, srcC);
      if (srcCrate && srcCrate.items.length > 0) {
        cv.item = srcCrate.items.shift();
        cv.progress = 0;
      }
    }

    // 3. Items auf den Foerderbaendern bewegen und an Zielzelle uebergeben
    for (const cv of s.conveyors) {
      if (!cv.item) continue;
      cv.progress += dt * speed;
      if (cv.progress >= 1) {
        cv.progress = 1;
        const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
        this.tryDeliverConveyorItem(cv, cv.r + dr, cv.c + dc);
      }
    }
  },

  updatePlayer(dt, keys, baseSpd, maxCarry) {
    const s = Game.State.data;
    const p = s.player;
    const q = s.quarry;
    const t = s.tower;
    const cr = s.crusher;
    const rf = s.refiner;
    let dx = 0;
    let dy = 0;

    if (keys['ArrowLeft'] || keys['a'] || keys['A']) dx -= 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) dx += 1;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) dy -= 1;
    if (keys['ArrowDown'] || keys['s'] || keys['S']) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      if (dx !== 0) p.dir = dx > 0 ? 1 : -1;
      p.rolling = (dx < 0 && p.carryItems.length === 0);
      const spd = baseSpd * Game.Pathfinding.getSpeedMult(p.wx, p.wy) * (p.rolling ? 1.35 : 1);
      const nx = p.wx + dx * spd * dt;
      const ny = p.wy + dy * spd * dt;
      if (!Game.World.isBlocked(nx, p.wy)) p.wx = nx;
      if (!Game.World.isBlocked(p.wx, ny)) p.wy = ny;
    } else {
      p.rolling = false;
    }

    // 1. Steinbruch (Links): Rohsteine schlagen & aufladen
    if (p.wx < 155 && p.wy > 45) {
      if (q.rawStored < q.max) {
        q.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2);
        if (q.progress >= 1) {
          q.progress = 0;
          q.rawStored++;
          this.spawnDust(75, p.wy, 15, '#90a4ae');
        }
      }
      while (p.carryItems.length < maxCarry && q.rawStored > 0) {
        q.rawStored--;
        p.carryItems.push({ kind: 'RAW' });
      }
    }

    // 2. Freigeschaltete Minen am oberen Spielfeldrand: Erz-Bloecke abbauen & aufnehmen
    const nearMine = Game.World.getMineAt(p.wx, p.wy, 16);
    if (nearMine && nearMine.state.unlocked) {
      const { key, def, state: mState } = nearMine;
      if (mState.stored < mState.max) {
        mState.progress += dt * (0.4 + s.upgrades.mining.lvl * 0.18);
        if (mState.progress >= 1) {
          mState.progress = 0;
          mState.stored++;
          this.spawnDust(def.wx + 37, def.wy + 20, 22, def.dust);
        }
      }
      while (p.carryItems.length < maxCarry && mState.stored > 0) {
        mState.stored--;
        p.carryItems.push({ kind: 'ORE_BLOCK', mat: key });
      }
    }

    // 3. Zerkleinerer: Erz-Bloecke einlegen -> zermahlen -> Staub-Koerbe aufnehmen
    if (Game.World.isAtCrusher(p.wx, p.wy, 14)) {
      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        if (p.carryItems[i].kind === 'ORE_BLOCK' && cr.oreQueue.length < cr.max) {
          cr.oreQueue.push(p.carryItems[i].mat);
          p.carryItems.splice(i, 1);
          Game.Audio.beep(220, 0.04);
        }
      }

      if (cr.oreQueue.length > 0 && cr.dustStored.length < cr.max) {
        const mat = cr.oreQueue[0];
        const def = Game.Config.MINES[mat];
        cr.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2);
        if (cr.progress >= 1) {
          cr.progress = 0;
          cr.oreQueue.shift();
          cr.dustStored.push(mat);
          this.spawnDust(Game.Config.CRUSHER.wx + 37, Game.Config.CRUSHER.wy + 28, 26, def ? def.dust : '#fff');
          Game.Audio.beep(190, 0.04, 'sawtooth');
        }
      }

      while (p.carryItems.length < maxCarry && cr.dustStored.length > 0) {
        const mat = cr.dustStored.shift();
        p.carryItems.push({ kind: 'DUST_BASKET', mat });
      }
    }

    // 4. Veredler: Polierte Steine & Staub-Koerbe einlegen -> edle Bloecke herstellen & aufnehmen
    if (Game.World.isAtRefiner(p.wx, p.wy, 14)) {
      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        const it = p.carryItems[i];
        if (it.kind === 'PLACEABLE_BLOCK' && it.blockType === 'STONE' && rf.stoneInput < rf.max) {
          rf.stoneInput++;
          p.carryItems.splice(i, 1);
          Game.Audio.beep(300, 0.04);
        } else if (it.kind === 'DUST_BASKET' && rf.dustQueue.length < rf.max) {
          rf.dustQueue.push(it.mat);
          p.carryItems.splice(i, 1);
          Game.Audio.beep(380, 0.04);
        }
      }

      if (rf.stoneInput > 0 && rf.dustQueue.length > 0 && rf.refinedStored.length < rf.max) {
        const mat = rf.dustQueue[0];
        const def = Game.Config.MINES[mat];
        rf.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2);
        if (rf.progress >= 1) {
          rf.progress = 0;
          rf.stoneInput--;
          rf.dustQueue.shift();
          rf.refinedStored.push(def ? def.blockType : 'STONE');
          this.spawnDust(Game.Config.REFINER.wx + 45, Game.Config.REFINER.wy + 32, 28, def ? def.dust : '#ffd54f');
          Game.Audio.beep(480, 0.05, 'sine');
        }
      }

      while (p.carryItems.length < maxCarry && rf.refinedStored.length > 0) {
        const blockType = rf.refinedStored.shift();
        p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType });
      }
    }

    // 5. Alle 3x3 Steinmetz-Stationen: Rohsteine abladen, behauen und polierte Bausteine aufnehmen
    const activeStation = Game.World.getStationAt(p.wx, p.wy, 12);
    if (activeStation) {
      const b = Game.World.getStationBounds(activeStation);
      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        if (p.carryItems[i].kind === 'RAW' && activeStation.rawInput < activeStation.max) {
          activeStation.rawInput++;
          p.carryItems.splice(i, 1);
          Game.Audio.beep(280, 0.04);
        }
      }

      if (activeStation.rawInput > 0 && activeStation.cutStored < activeStation.max) {
        activeStation.progress += dt * (0.5 + s.upgrades.mining.lvl * 0.2);
        if (activeStation.progress >= 1) {
          activeStation.progress = 0;
          activeStation.rawInput--;
          activeStation.cutStored++;
          this.spawnDust(b.cx, p.wy, 24, Game.Config.BLOCK_TYPES.STONE.top);
          Game.Audio.beep(360, 0.04, 'triangle');
        }
      }

      if (p.wx >= b.cx + 4) {
        while (p.carryItems.length < maxCarry && activeStation.cutStored > 0) {
          activeStation.cutStored--;
          p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
        }
      }
    }

    // 6. Interaktion mit 1x1 Lagerkisten: getragene Items einlagern oder gelagerte Items aufnehmen
    const { GX, GY, TILE, COLS, ROWS } = Game.Config;
    const pc = Math.floor((p.wx - GX) / TILE);
    const pr = Math.floor((p.wy - GY) / TILE);
    if (pc >= 0 && pc < COLS && pr >= 0 && pr < ROWS) {
      const crate = Game.World.getCrateAtCell(pr, pc);
      if (crate) {
        // Wenn Spieler etwas traegt -> in Kiste ablegen
        if (p.carryItems.length > 0 && crate.items.length < crate.capacity) {
          while (p.carryItems.length > 0 && crate.items.length < crate.capacity) {
            crate.items.push(p.carryItems.shift());
          }
          Game.Audio.beep(310, 0.04);
        } else if (p.carryItems.length === 0 && crate.items.length > 0) {
          // Wenn Spieler leere Haende hat -> aus Kiste aufnehmen
          while (p.carryItems.length < maxCarry && crate.items.length > 0) {
            p.carryItems.push(crate.items.shift());
          }
          Game.Audio.beep(390, 0.04);
        }
      }
    }

    // 7. Ablage vor der Baugruppe: Angelieferte Bausteine aufnehmen
    if (p.wx >= 742 && p.wx <= 808 && p.wy >= 170 && p.wy <= 385) {
      while (p.carryItems.length < maxCarry && t.staged.length > 0) {
        const blockType = t.staged.shift();
        p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType });
      }
    }
  },

  // Nur stationaere Helfer an den Stationen (keine laufenden Helfer-Igel mehr)
  updateWorkers(dt) {
    const s = Game.State.data;
    const q = s.quarry;
    const cr = s.crusher;
    const rf = s.refiner;
    const stations = s.masonStations;

    for (let wi = 0; wi < s.workers.length; wi++) {
      const w = s.workers[wi];
      const wMineLvl = w.stats.mine ? w.stats.mine.lvl : 1;
      const wMasonLvl = w.stats.mason ? w.stats.mason.lvl : 1;
      const wRefineLvl = w.stats.refine ? w.stats.refine.lvl : 1;

      if (w.role === 'MINER') {
        if (q.rawStored < q.max) {
          w.prog += dt * (0.4 + wMineLvl * 0.18);
          if (w.prog >= 1) {
            w.prog = 0;
            const yieldAmt = 1 + Math.floor((wMineLvl - 1) / 2);
            q.rawStored = Math.min(q.max, q.rawStored + yieldAmt);
            this.spawnDust(w.wx, w.wy, 12, '#90a4ae');
          }
        }
      } else if (w.role === 'MASON') {
        let st = stations.find(item => item.id === w.targetStationId && item.rawInput > 0 && item.cutStored < item.max);
        if (!st) {
          const candidates = stations.filter(item => item.rawInput > 0 && item.cutStored < item.max);
          st = candidates.length > 0 ? candidates[wi % candidates.length] : stations[wi % stations.length];
          if (st) w.targetStationId = st.id;
        }
        if (st) {
          const b = Game.World.getStationBounds(st);
          w.wx = b.cx + ((wi % 3) - 1) * 8;
          w.wy = b.cy - 18 + (wi % 4) * 12;
          if (st.rawInput > 0 && st.cutStored < st.max) {
            w.prog += dt * (0.45 + wMasonLvl * 0.18);
            if (w.prog >= 1) {
              w.prog = 0;
              const batchCap = 1 + Math.floor((wMasonLvl - 1) / 2);
              const batch = Math.min(batchCap, st.rawInput, st.max - st.cutStored);
              st.rawInput -= batch;
              st.cutStored += batch;
              this.spawnDust(b.cx, w.wy, 24, Game.Config.BLOCK_TYPES.STONE.top);
            }
          }
        }
      } else if (w.role === 'ORE_MINER') {
        const unlockedKeys = Object.keys(Game.Config.MINES).filter(k => s.mines[k] && s.mines[k].unlocked);
        if (unlockedKeys.length > 0) {
          const bestKey = unlockedKeys[unlockedKeys.length - 1];
          const def = Game.Config.MINES[bestKey];
          const mState = s.mines[bestKey];
          w.wx = def.wx + 22 + (wi % 3) * 14;
          w.wy = def.wy + 46;
          if (mState.stored < mState.max) {
            w.prog += dt * (0.35 + wMineLvl * 0.16);
            if (w.prog >= 1) {
              w.prog = 0;
              mState.stored = Math.min(mState.max, mState.stored + 1);
              this.spawnDust(def.wx + 37, def.wy + 20, 22, def.dust);
            }
          }
        }
      } else if (w.role === 'CRUSHER_WORKER') {
        w.wx = Game.Config.CRUSHER.wx + 24 + (wi % 3) * 12;
        w.wy = Game.Config.CRUSHER.wy + 64;
        if (cr.oreQueue.length > 0 && cr.dustStored.length < cr.max) {
          const mat = cr.oreQueue[0];
          const def = Game.Config.MINES[mat];
          w.prog += dt * (0.45 + wRefineLvl * 0.2);
          if (w.prog >= 1) {
            w.prog = 0;
            cr.oreQueue.shift();
            cr.dustStored.push(mat);
            this.spawnDust(Game.Config.CRUSHER.wx + 37, Game.Config.CRUSHER.wy + 28, 26, def ? def.dust : '#fff');
          }
        }
      } else if (w.role === 'REFINER_WORKER') {
        w.wx = Game.Config.REFINER.wx + 28 + (wi % 3) * 14;
        w.wy = Game.Config.REFINER.wy + 72;
        if (rf.stoneInput > 0 && rf.dustQueue.length > 0 && rf.refinedStored.length < rf.max) {
          const mat = rf.dustQueue[0];
          const def = Game.Config.MINES[mat];
          w.prog += dt * (0.45 + wRefineLvl * 0.2);
          if (w.prog >= 1) {
            w.prog = 0;
            rf.stoneInput--;
            rf.dustQueue.shift();
            rf.refinedStored.push(def ? def.blockType : 'STONE');
            this.spawnDust(Game.Config.REFINER.wx + 45, Game.Config.REFINER.wy + 32, 28, def ? def.dust : '#ffd54f');
          }
        }
      }
    }
  }
};
