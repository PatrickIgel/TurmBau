window.Game = window.Game || {};

Game.Entities = {
  mineClick() {
    const s = Game.State.data;
    const q = s.quarry;
    if (q.rawStored >= q.max) return;
    const upgs = q.upgrades || { speed: 0, amount: 0 };
    const spdFactor = Game.Economy.getSpeedFactor(upgs.speed || 0);
    const yieldAmt = 1 + (upgs.amount || 0);

    q.progress += (0.35 + s.upgrades.mining.lvl * 0.08) * spdFactor;
    this.spawnDust(75, 180 + Math.random() * 180, 20, '#90a4ae');
    Game.Audio.beep(200, 0.04, 'square');
    if (q.progress >= 1) {
      q.progress = 0;
      q.rawStored = Math.min(q.max, q.rawStored + yieldAmt);
    }
  },

  oreMineClick(mineKey) {
    const s = Game.State.data;
    const def = Game.Config.MINES[mineKey];
    const mState = s.mines[mineKey];
    if (!def || !mState || !mState.unlocked || mState.stored >= mState.max) return;

    const upgs = mState.upgrades || { speed: 0, amount: 0 };
    const spdFactor = Game.Economy.getSpeedFactor(upgs.speed || 0);
    const yieldAmt = 1 + (upgs.amount || 0);

    mState.progress += (0.32 + s.upgrades.mining.lvl * 0.08) * spdFactor;
    this.spawnDust(def.wx + 37, def.wy + 18, 24, def.dust);
    Game.Audio.beep(260, 0.04, 'square');
    if (mState.progress >= 1) {
      mState.progress = 0;
      mState.stored = Math.min(mState.max, mState.stored + yieldAmt);
    }
  },

  crushClick(station) {
    const s = Game.State.data;
    const cr = station || Game.World.getCrusherAt(s.player.wx, s.player.wy, 16);
    if (!cr || cr.oreQueue.length === 0 || cr.dustStored.length >= cr.max) return;

    const upgs = cr.upgrades || { speed: 0, amount: 0 };
    const spdFactor = Game.Economy.getSpeedFactor(upgs.speed || 0);
    const batchCap = 1 + (upgs.amount || 0);

    const b = Game.World.getStationBounds(cr);
    const mat = cr.oreQueue[0];
    const def = Game.Config.MINES[mat];
    cr.progress += (0.38 + s.upgrades.mining.lvl * 0.08) * spdFactor;
    this.spawnDust(b.cx, b.cy, 26, def ? def.dust : '#fff');
    Game.Audio.beep(170, 0.05, 'sawtooth');
    if (cr.progress >= 1) {
      cr.progress = 0;
      const count = Math.min(batchCap, cr.oreQueue.length, cr.max - cr.dustStored.length);
      for (let i = 0; i < count; i++) {
        cr.dustStored.push(cr.oreQueue.shift());
      }
    }
  },

  refineClick(station) {
    const s = Game.State.data;
    const rf = station || Game.World.getRefinerAt(s.player.wx, s.player.wy, 16);
    if (!rf || rf.stoneInput <= 0 || rf.dustQueue.length === 0 || rf.refinedStored.length >= rf.max) return;

    const upgs = rf.upgrades || { speed: 0, amount: 0 };
    const spdFactor = Game.Economy.getSpeedFactor(upgs.speed || 0);
    const batchCap = 1 + (upgs.amount || 0);

    const b = Game.World.getStationBounds(rf);
    const mat = rf.dustQueue[0];
    const def = Game.Config.MINES[mat];
    rf.progress += (0.36 + s.upgrades.mining.lvl * 0.08) * spdFactor;
    this.spawnDust(b.cx, b.cy, 28, def ? def.dust : '#ffd54f');
    Game.Audio.beep(440, 0.05, 'sine');
    if (rf.progress >= 1) {
      rf.progress = 0;
      const count = Math.min(batchCap, rf.stoneInput, rf.dustQueue.length, rf.max - rf.refinedStored.length);
      for (let i = 0; i < count; i++) {
        rf.stoneInput--;
        const mKey = rf.dustQueue.shift();
        const mDef = Game.Config.MINES[mKey];
        rf.refinedStored.push(mDef ? mDef.blockType : 'STONE');
      }
    }
  },

  cutClick(station) {
    const s = Game.State.data;
    const st = station || Game.World.getMasonAt(s.player.wx, s.player.wy, 16);
    if (!st || st.rawInput <= 0 || st.cutStored >= st.max) return;

    const upgs = st.upgrades || { speed: 0, amount: 0 };
    const spdFactor = Game.Economy.getSpeedFactor(upgs.speed || 0);
    const batchCap = 1 + (upgs.amount || 0);

    const b = Game.World.getStationBounds(st);
    const stoneDef = Game.Config.BLOCK_TYPES.STONE;
    st.progress += (0.4 + s.upgrades.mining.lvl * 0.08) * spdFactor;
    this.spawnDust(b.cx, b.cy + (Math.random() - 0.5) * 40, 28, stoneDef.top);
    Game.Audio.beep(340, 0.04, 'triangle');
    if (st.progress >= 1) {
      st.progress = 0;
      const batch = Math.min(batchCap, st.rawInput, st.max - st.cutStored);
      st.rawInput -= batch;
      st.cutStored += batch;
    }
  },

  placeClick() {
    const s = Game.State.data;
    const p = s.player;

    // 1. Wenn ein gekaufter Gegenstand (Platz 2-4) ausgewaehlt ist -> diesen platzieren
    if (Game.World.getSelectedInventoryKey()) {
      if (Game.World.placeSelectedInventoryItem()) {
        return true;
      }
    }

    // 2. Mit der Hand (Platz 1): Mit Lagerkiste interagieren (ablegen / herausnehmen) oder am Turm platzieren
    if (s.selectedHotbarSlot === 0) {
      const crate = Game.World.getNearbyCrate(p.wx, p.wy);
      if (crate) {
        const maxCarry = (s.upgrades && s.upgrades.carry) ? s.upgrades.carry.lvl : 1;
        if (p.carryItems.length > 0 && crate.items.length < crate.capacity) {
          while (p.carryItems.length > 0 && crate.items.length < crate.capacity) {
            crate.items.push(p.carryItems.shift());
          }
          const cPos = this.getCellCenter(crate.r, crate.c);
          this.spawnDust(cPos.wx, cPos.wy, 12, '#a1887f');
          Game.Audio.beep(310, 0.04);
          return true;
        }
        if (p.carryItems.length < maxCarry && crate.items.length > 0) {
          while (p.carryItems.length < maxCarry && crate.items.length > 0) {
            p.carryItems.push(crate.items.shift());
          }
          const cPos = this.getCellCenter(crate.r, crate.c);
          this.spawnDust(cPos.wx, cPos.wy, 12, '#d7ccc8');
          Game.Audio.beep(390, 0.04);
          return true;
        }
      }

      const blockItemIdx = p.carryItems.findIndex(it => it.kind === 'PLACEABLE_BLOCK' || it.kind === 'RAW');
      if (blockItemIdx !== -1) {
        const slot = Game.World.getTargetTowerSlot(p.wx, p.wy);
        if (slot) {
          const item = p.carryItems[blockItemIdx];
          const blockType = item.kind === 'RAW' ? 'RAW' : (item.blockType || 'STONE');
          const duration = Game.Economy.getVerticalPlacementDuration(blockType, 1 + s.upgrades.mining.lvl * 0.08);
          p.placeTargetIdx = slot.idx;
          p.placeProgress = (p.placeProgress || 0) + Math.max(0.28, 0.42 / duration);
          s.tower.hoistAnim = ((s.tower.hoistAnim || 0) + 0.25) % 1;
          if (p.placeProgress >= 1) {
            p.placeProgress = 0;
            p.placeTargetIdx = -1;
            const { TX, TY, BS } = Game.Config.TOWER;
            const wx = TX + slot.gx * BS + BS / 2;
            const wy = TY + slot.gz * BS + BS / 2;
            if (Game.Economy.placeBlockAt(slot.idx, wx, wy, blockType)) {
              p.carryItems.splice(blockItemIdx, 1);
            }
          } else {
            Game.Audio.beep(290, 0.03, 'triangle');
          }
          return true;
        }
      }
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

  autoFillCratesFromSources() {
    const s = Game.State.data;
    for (const crate of s.crates) {
      if (crate.items.length >= crate.capacity) continue;
      const pos = this.getCellCenter(crate.r, crate.c);

      if (crate.c === 0 && crate.r >= 2 && crate.r <= 21 && s.quarry.rawStored > 0) {
        s.quarry.rawStored--;
        crate.items.push({ kind: 'RAW' });
        continue;
      }

      const nearMine = Game.World.getMineAt(pos.wx, pos.wy, 22);
      if (nearMine && nearMine.state.unlocked && nearMine.state.stored > 0) {
        nearMine.state.stored--;
        crate.items.push({ kind: 'ORE_BLOCK', mat: nearMine.key });
        continue;
      }

      const nearCrusher = Game.World.getCrusherAt(pos.wx, pos.wy, 20);
      if (nearCrusher && nearCrusher.dustStored.length > 0) {
        const mat = nearCrusher.dustStored.shift();
        crate.items.push({ kind: 'DUST_BASKET', mat });
        continue;
      }

      const nearRefiner = Game.World.getRefinerAt(pos.wx, pos.wy, 20);
      if (nearRefiner && nearRefiner.refinedStored.length > 0) {
        const blockType = nearRefiner.refinedStored.shift();
        crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType });
        continue;
      }

      const nearMason = Game.World.getMasonAt(pos.wx, pos.wy, 20);
      if (nearMason && nearMason.cutStored > 0) {
        nearMason.cutStored--;
        crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
        continue;
      }
    }
  },

  getItemFilterKey(item) {
    if (!item) return null;
    if (item.kind === 'RAW') return 'RAW';
    if (item.kind === 'ORE_BLOCK' || item.kind === 'DUST_BASKET') return item.mat || null;
    if (item.kind === 'PLACEABLE_BLOCK') return item.blockType || 'STONE';
    return null;
  },

  matchesSorterPort(cv, dir, item) {
    if (!cv || cv.kind !== 'CONVEYOR_SORTER') return true;
    const filter = cv.filters && cv.filters[dir];
    if (!filter || !Array.isArray(filter.items) || filter.items.length === 0) {
      return true;
    }
    const key = this.getItemFilterKey(item);
    const inList = key ? filter.items.includes(key) : false;
    return filter.mode === 'BLOCK' ? !inList : inList;
  },

  hasExplicitAllowMatch(cv, dir, item) {
    if (!cv || cv.kind !== 'CONVEYOR_SORTER') return false;
    const filter = cv.filters && cv.filters[dir];
    if (!filter || filter.mode !== 'ALLOW' || !Array.isArray(filter.items) || filter.items.length === 0) {
      return false;
    }
    const key = this.getItemFilterKey(item);
    return key ? filter.items.includes(key) : false;
  },

  tryDeliverConveyorItem(cv, nextR, nextC, moveDir = null) {
    const s = Game.State.data;
    const item = cv.item;
    if (!item) return false;

    const targetCrate = Game.World.getCrateAtCell(nextR, nextC);
    if (targetCrate && targetCrate.items.length < targetCrate.capacity) {
      targetCrate.items.push(item);
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const targetConv = Game.World.getConveyorAtCell(nextR, nextC);
    if (targetConv && !targetConv.item) {
      const isJunction = targetConv.kind === 'CONVEYOR_CROSS' || targetConv.kind === 'CONVEYOR_SORTER';
      if (isJunction) {
        const oppositeMap = { RIGHT: 'LEFT', LEFT: 'RIGHT', UP: 'DOWN', DOWN: 'UP' };
        const entrySide = oppositeMap[moveDir || cv.dir];
        const ports = targetConv.ports || {};
        if (!entrySide || ports[entrySide] !== 'IN') {
          return false; // Abzweig ist kein Eingang!
        }
        if (!this.matchesSorterPort(targetConv, entrySide, item)) {
          return false; // Vom Eingangs-Filter abgewiesen
        }
        targetConv.fromDir = entrySide;
        targetConv.toDir = null;
      }
      targetConv.item = item;
      targetConv.progress = 0;
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const { COLS, ROWS } = Game.Config;
    const targetPos = this.getCellCenter(nextR, nextC);

    if (nextC >= COLS && (item.kind === 'PLACEABLE_BLOCK' || item.kind === 'RAW') && s.tower.staged.length < s.tower.maxStaged) {
      s.tower.staged.push(item.kind === 'RAW' ? 'RAW' : (item.blockType || 'STONE'));
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    if (nextR < 0 || nextR >= ROWS || nextC < 0 || nextC >= COLS) return false;

    const masonSt = Game.World.getMasonAt(targetPos.wx, targetPos.wy, 4);
    if (masonSt && item.kind === 'RAW' && masonSt.rawInput < masonSt.max) {
      masonSt.rawInput++;
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const crusherSt = Game.World.getCrusherAt(targetPos.wx, targetPos.wy, 4);
    if (crusherSt && item.kind === 'ORE_BLOCK' && crusherSt.oreQueue.length < crusherSt.max) {
      crusherSt.oreQueue.push(item.mat);
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const refinerSt = Game.World.getRefinerAt(targetPos.wx, targetPos.wy, 4);
    if (refinerSt) {
      if (item.kind === 'PLACEABLE_BLOCK' && item.blockType === 'STONE' && refinerSt.stoneInput < refinerSt.max) {
        refinerSt.stoneInput++;
        cv.item = null;
        cv.progress = 0;
        return true;
      }
      if (item.kind === 'DUST_BASKET' && refinerSt.dustQueue.length < refinerSt.max) {
        refinerSt.dustQueue.push(item.mat);
        cv.item = null;
        cv.progress = 0;
        return true;
      }
    }

    return false;
  },

  updateConveyors(dt) {
    const s = Game.State.data;
    const baseSpeed = Game.Config.CONVEYOR_SPEED;
    const dirDeltas = {
      RIGHT: [0, 1],
      DOWN:  [1, 0],
      LEFT:  [0, -1],
      UP:    [-1, 0]
    };
    const allDirs = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

    this.autoFillCratesFromSources();

    // 1. Leere Baender / Kreuzungen ziehen Items aus benachbarten Lagerkisten an ihren Eingaengen
    for (const cv of s.conveyors) {
      if (cv.item) continue;
      const isJunction = cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER';

      if (!isJunction) {
        const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
        const srcR = cv.r - dr;
        const srcC = cv.c - dc;
        const srcCrate = Game.World.getCrateAtCell(srcR, srcC);
        if (srcCrate && srcCrate.items.length > 0) {
          cv.item = srcCrate.items.shift();
          cv.progress = 0;
        }
      } else {
        const ports = cv.ports || {};
        const inDirs = allDirs.filter(d => ports[d] === 'IN');
        if (inDirs.length === 0) continue;
        const startIdx = (cv.inIdx || 0) % inDirs.length;
        for (let k = 0; k < inDirs.length; k++) {
          const d = inDirs[(startIdx + k) % inDirs.length];
          const [dr, dc] = dirDeltas[d];
          const srcCrate = Game.World.getCrateAtCell(cv.r + dr, cv.c + dc);
          if (srcCrate && srcCrate.items.length > 0) {
            const matchIdx = srcCrate.items.findIndex(it => this.matchesSorterPort(cv, d, it));
            if (matchIdx !== -1) {
              cv.item = srcCrate.items.splice(matchIdx, 1)[0];
              cv.fromDir = d;
              cv.toDir = null;
              cv.progress = 0;
              cv.inIdx = (startIdx + k + 1) % inDirs.length;
              break;
            }
          }
        }
      }
    }

    // 2. Items transportieren und an Ausgaengen abgeben
    for (const cv of s.conveyors) {
      if (!cv.item) continue;
      const isJunction = cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER';
      // Foerderband-Geschwindigkeit skaliert ueber 3 Upgrade-Stufen (Zeit reduziert, entfaellt aber nie)
      const spdFactor = Game.Economy.getSpeedFactor(cv.speedLvl || 0);
      cv.progress += dt * baseSpeed * spdFactor;

      if (!isJunction) {
        if (cv.progress >= 1) {
          cv.progress = 1;
          const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
          this.tryDeliverConveyorItem(cv, cv.r + dr, cv.c + dc, cv.dir);
        }
      } else {
        const ports = cv.ports || {};
        const outDirs = allDirs.filter(d => ports[d] === 'OUT' && this.matchesSorterPort(cv, d, cv.item));
        if (outDirs.length === 0) {
          if (cv.progress > 0.5) cv.progress = 0.5;
          continue;
        }

        // Prioritaet fuer explizite ALLOW-Filter beim Sortierer, sonst Round-Robin
        const startOut = (cv.outIdx || 0) % outDirs.length;
        const ordered = [];
        for (let k = 0; k < outDirs.length; k++) {
          ordered.push(outDirs[(startOut + k) % outDirs.length]);
        }
        if (cv.kind === 'CONVEYOR_SORTER') {
          ordered.sort((a, b) => {
            const pa = this.hasExplicitAllowMatch(cv, a, cv.item) ? 0 : 1;
            const pb = this.hasExplicitAllowMatch(cv, b, cv.item) ? 0 : 1;
            return pa - pb;
          });
        }
        cv.toDir = ordered[0];

        if (cv.progress >= 1) {
          cv.progress = 1;
          for (const outD of ordered) {
            const [dr, dc] = dirDeltas[outD];
            if (this.tryDeliverConveyorItem(cv, cv.r + dr, cv.c + dc, outD)) {
              const chosenPos = outDirs.indexOf(outD);
              cv.outIdx = ((chosenPos !== -1 ? chosenPos : startOut) + 1) % outDirs.length;
              cv.fromDir = null;
              cv.toDir = null;
              break;
            }
          }
        }
      }
    }
  },

  updatePlayer(dt, keys, baseSpd, maxCarry) {
    const s = Game.State.data;
    const p = s.player;
    const q = s.quarry;
    const t = s.tower;
    let dx = 0;
    let dy = 0;

    if (keys['ArrowLeft'] || keys['a'] || keys['A']) dx -= 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) dx += 1;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) dy -= 1;
    if (keys['ArrowDown'] || keys['s'] || keys['S']) dy += 1;

    if (dx !== 0 || dy !== 0) {
      s.inspectedTarget = null;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      if (dx !== 0) p.dir = dx > 0 ? 1 : -1;
      const spd = baseSpd * Game.Pathfinding.getSpeedMult(p.wx, p.wy);
      const nx = p.wx + dx * spd * dt;
      const ny = p.wy + dy * spd * dt;
      if (!Game.World.isBlocked(nx, p.wy)) p.wx = nx;
      if (!Game.World.isBlocked(p.wx, ny)) p.wy = ny;
    }

    const isHandActive = s.selectedHotbarSlot === 0;

    // 1. Steinbruch (Links): Mit der Hand Rohsteine schlagen & aufladen
    if (isHandActive && p.wx < 155 && p.wy > 45) {
      if (q.rawStored < q.max) {
        const qUpgs = q.upgrades || { speed: 0, amount: 0 };
        const spdFactor = Game.Economy.getSpeedFactor(qUpgs.speed || 0);
        const yieldAmt = 1 + (qUpgs.amount || 0);
        q.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2) * spdFactor;
        if (q.progress >= 1) {
          q.progress = 0;
          q.rawStored = Math.min(q.max, q.rawStored + yieldAmt);
          this.spawnDust(75, p.wy, 15, '#90a4ae');
        }
      }
      while (p.carryItems.length < maxCarry && q.rawStored > 0) {
        q.rawStored--;
        p.carryItems.push({ kind: 'RAW' });
      }
    }

    // 2. Freigeschaltete Minen am oberen Spielfeldrand: Mit der Hand Erz-Bloecke abbauen & aufnehmen
    const nearMine = isHandActive ? Game.World.getMineAt(p.wx, p.wy, 16) : null;
    if (nearMine && nearMine.state.unlocked) {
      const { key, def, state: mState } = nearMine;
      if (mState.stored < mState.max) {
        const mUpgs = mState.upgrades || { speed: 0, amount: 0 };
        const spdFactor = Game.Economy.getSpeedFactor(mUpgs.speed || 0);
        const yieldAmt = 1 + (mUpgs.amount || 0);
        mState.progress += dt * (0.4 + s.upgrades.mining.lvl * 0.18) * spdFactor;
        if (mState.progress >= 1) {
          mState.progress = 0;
          mState.stored = Math.min(mState.max, mState.stored + yieldAmt);
          this.spawnDust(def.wx + 37, def.wy + 18, 22, def.dust);
        }
      }
      while (p.carryItems.length < maxCarry && mState.stored > 0) {
        mState.stored--;
        p.carryItems.push({ kind: 'ORE_BLOCK', mat: key });
      }
    }

    // 3. Zerkleinerungsstationen (3x3)
    const activeCrusher = Game.World.getCrusherAt(p.wx, p.wy, 12);
    if (activeCrusher) {
      const b = Game.World.getStationBounds(activeCrusher);
      const crUpgs = activeCrusher.upgrades || { speed: 0, amount: 0 };
      const spdFactor = Game.Economy.getSpeedFactor(crUpgs.speed || 0);
      const batchCap = 1 + (crUpgs.amount || 0);

      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        if (p.carryItems[i].kind === 'ORE_BLOCK' && activeCrusher.oreQueue.length < activeCrusher.max) {
          activeCrusher.oreQueue.push(p.carryItems[i].mat);
          p.carryItems.splice(i, 1);
          Game.Audio.beep(220, 0.04);
        }
      }

      if (activeCrusher.oreQueue.length > 0 && activeCrusher.dustStored.length < activeCrusher.max) {
        const mat = activeCrusher.oreQueue[0];
        const def = Game.Config.MINES[mat];
        activeCrusher.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2) * spdFactor;
        if (activeCrusher.progress >= 1) {
          activeCrusher.progress = 0;
          const count = Math.min(batchCap, activeCrusher.oreQueue.length, activeCrusher.max - activeCrusher.dustStored.length);
          for (let i = 0; i < count; i++) {
            activeCrusher.dustStored.push(activeCrusher.oreQueue.shift());
          }
          this.spawnDust(b.cx, b.cy, 26, def ? def.dust : '#fff');
          Game.Audio.beep(190, 0.04, 'sawtooth');
        }
      }

      while (isHandActive && p.carryItems.length < maxCarry && activeCrusher.dustStored.length > 0) {
        const mat = activeCrusher.dustStored.shift();
        p.carryItems.push({ kind: 'DUST_BASKET', mat });
      }
    }

    // 4. Veredlungsstationen (3x3)
    const activeRefiner = Game.World.getRefinerAt(p.wx, p.wy, 12);
    if (activeRefiner) {
      const b = Game.World.getStationBounds(activeRefiner);
      const rfUpgs = activeRefiner.upgrades || { speed: 0, amount: 0 };
      const spdFactor = Game.Economy.getSpeedFactor(rfUpgs.speed || 0);
      const batchCap = 1 + (rfUpgs.amount || 0);

      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        const it = p.carryItems[i];
        if (it.kind === 'PLACEABLE_BLOCK' && it.blockType === 'STONE' && activeRefiner.stoneInput < activeRefiner.max) {
          activeRefiner.stoneInput++;
          p.carryItems.splice(i, 1);
          Game.Audio.beep(300, 0.04);
        } else if (it.kind === 'DUST_BASKET' && activeRefiner.dustQueue.length < activeRefiner.max) {
          activeRefiner.dustQueue.push(it.mat);
          p.carryItems.splice(i, 1);
          Game.Audio.beep(380, 0.04);
        }
      }

      if (activeRefiner.stoneInput > 0 && activeRefiner.dustQueue.length > 0 && activeRefiner.refinedStored.length < activeRefiner.max) {
        const mat = activeRefiner.dustQueue[0];
        const def = Game.Config.MINES[mat];
        activeRefiner.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2) * spdFactor;
        if (activeRefiner.progress >= 1) {
          activeRefiner.progress = 0;
          const count = Math.min(batchCap, activeRefiner.stoneInput, activeRefiner.dustQueue.length, activeRefiner.max - activeRefiner.refinedStored.length);
          for (let i = 0; i < count; i++) {
            activeRefiner.stoneInput--;
            const mKey = activeRefiner.dustQueue.shift();
            const mDef = Game.Config.MINES[mKey];
            activeRefiner.refinedStored.push(mDef ? mDef.blockType : 'STONE');
          }
          this.spawnDust(b.cx, b.cy, 28, def ? def.dust : '#ffd54f');
          Game.Audio.beep(480, 0.05, 'sine');
        }
      }

      while (isHandActive && p.carryItems.length < maxCarry && activeRefiner.refinedStored.length > 0) {
        const blockType = activeRefiner.refinedStored.shift();
        p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType });
      }
    }

    // 5. Alle 3x3 Steinmetz-Stationen
    const activeMason = Game.World.getMasonAt(p.wx, p.wy, 12);
    if (activeMason) {
      const b = Game.World.getStationBounds(activeMason);
      const stUpgs = activeMason.upgrades || { speed: 0, amount: 0 };
      const spdFactor = Game.Economy.getSpeedFactor(stUpgs.speed || 0);
      const batchCap = 1 + (stUpgs.amount || 0);

      for (let i = p.carryItems.length - 1; i >= 0; i--) {
        if (p.carryItems[i].kind === 'RAW' && activeMason.rawInput < activeMason.max) {
          activeMason.rawInput++;
          p.carryItems.splice(i, 1);
          Game.Audio.beep(280, 0.04);
        }
      }

      if (activeMason.rawInput > 0 && activeMason.cutStored < activeMason.max) {
        activeMason.progress += dt * (0.5 + s.upgrades.mining.lvl * 0.2) * spdFactor;
        if (activeMason.progress >= 1) {
          activeMason.progress = 0;
          const batch = Math.min(batchCap, activeMason.rawInput, activeMason.max - activeMason.cutStored);
          activeMason.rawInput -= batch;
          activeMason.cutStored += batch;
          this.spawnDust(b.cx, p.wy, 24, Game.Config.BLOCK_TYPES.STONE.top);
          Game.Audio.beep(360, 0.04, 'triangle');
        }
      }

      if (isHandActive && p.wx >= b.cx + 4) {
        while (p.carryItems.length < maxCarry && activeMason.cutStored > 0) {
          activeMason.cutStored--;
          p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
        }
      }
    }

    // 6. Interaktion mit 1x1 Lagerkisten erfolgt aktiv ueber den Button "PLATZIEREN" (placeClick)

    // 7. Ablage vor der Baugruppe: Mit der Hand angelieferte Bausteine oder Rohsteine aufnehmen
    if (isHandActive && p.wx >= 742 && p.wx <= 808 && p.wy >= 170 && p.wy <= 385) {
      while (p.carryItems.length < maxCarry && t.staged.length > 0) {
        const blockType = t.staged.shift();
        if (blockType === 'RAW') {
          p.carryItems.push({ kind: 'RAW' });
        } else {
          p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType });
        }
      }
    }

    // 8. Automatisches Hochheben & Verbauen am Turm, wenn der Igel mit einem Baustein oder Rohstein am Ziel-Slot steht
    if (isHandActive) {
      const blockItemIdx = p.carryItems.findIndex(it => it.kind === 'PLACEABLE_BLOCK' || it.kind === 'RAW');
      const slot = blockItemIdx !== -1 ? Game.World.getTargetTowerSlot(p.wx, p.wy) : null;
      if (slot && blockItemIdx !== -1) {
        const item = p.carryItems[blockItemIdx];
        const blockType = item.kind === 'RAW' ? 'RAW' : (item.blockType || 'STONE');
        if (p.placeTargetIdx !== slot.idx) {
          p.placeTargetIdx = slot.idx;
          p.placeProgress = 0;
        }
        const duration = Game.Economy.getVerticalPlacementDuration(blockType, 1 + s.upgrades.mining.lvl * 0.08);
        p.placeProgress = (p.placeProgress || 0) + dt / duration;
        t.hoistAnim = ((t.hoistAnim || 0) + dt * 1.4) % 1;
        if (p.placeProgress >= 1) {
          p.placeProgress = 0;
          p.placeTargetIdx = -1;
          const { TX, TY, BS } = Game.Config.TOWER;
          const wx = TX + slot.gx * BS + BS / 2;
          const wy = TY + slot.gz * BS + BS / 2;
          if (Game.Economy.placeBlockAt(slot.idx, wx, wy, blockType)) {
            p.carryItems.splice(blockItemIdx, 1);
          }
        }
      } else {
        p.placeProgress = 0;
        p.placeTargetIdx = -1;
      }
    } else {
      p.placeProgress = 0;
      p.placeTargetIdx = -1;
    }
  },

  updateWorkers(dt) {
    const s = Game.State.data;
    const q = s.quarry;
    const t = s.tower;
    const masons = s.masonStations;
    const crushers = s.crusherStations;
    const refiners = s.refinerStations;
    const { TX, TY, BS } = Game.Config.TOWER;

    for (let wi = 0; wi < s.workers.length; wi++) {
      const w = s.workers[wi];
      if (!Array.isArray(w.carryItems)) w.carryItems = [];
      const wSpd = 145 + (w.stats.speed ? w.stats.speed.lvl - 1 : 0) * 26;
      const wCarryCap = w.stats.carry ? w.stats.carry.lvl : 1;
      const wMineLvl = w.stats.mine ? w.stats.mine.lvl : 1;
      const wMasonLvl = w.stats.mason ? w.stats.mason.lvl : 1;
      const wRefineLvl = w.stats.refine ? w.stats.refine.lvl : 1;
      const wBuildLvl = w.stats.build ? w.stats.build.lvl : 1;

      if (w.role === 'MINER') {
        if (q.rawStored < q.max) {
          const qUpgs = q.upgrades || { speed: 0, amount: 0 };
          const spdFactor = Game.Economy.getSpeedFactor(qUpgs.speed || 0);
          w.prog += dt * (0.4 + wMineLvl * 0.18) * spdFactor;
          if (w.prog >= 1) {
            w.prog = 0;
            const yieldAmt = 1 + Math.floor((wMineLvl - 1) / 2) + (qUpgs.amount || 0);
            q.rawStored = Math.min(q.max, q.rawStored + yieldAmt);
            this.spawnDust(w.wx, w.wy, 12, '#90a4ae');
          }
        }
      } else if (w.role === 'MASON') {
        let st = masons.find(item => item.id === w.targetStationId && item.rawInput > 0 && item.cutStored < item.max);
        if (!st) {
          const candidates = masons.filter(item => item.rawInput > 0 && item.cutStored < item.max);
          st = candidates.length > 0 ? candidates[wi % candidates.length] : masons[wi % masons.length];
          if (st) w.targetStationId = st.id;
        }
        if (st) {
          const b = Game.World.getStationBounds(st);
          const stUpgs = st.upgrades || { speed: 0, amount: 0 };
          const spdFactor = Game.Economy.getSpeedFactor(stUpgs.speed || 0);
          w.wx = b.cx + ((wi % 3) - 1) * 8;
          w.wy = b.cy - 18 + (wi % 4) * 12;
          if (st.rawInput > 0 && st.cutStored < st.max) {
            w.prog += dt * (0.45 + wMasonLvl * 0.18) * spdFactor;
            if (w.prog >= 1) {
              w.prog = 0;
              const batchCap = 1 + Math.floor((wMasonLvl - 1) / 2) + (stUpgs.amount || 0);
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
          const mUpgs = mState.upgrades || { speed: 0, amount: 0 };
          const spdFactor = Game.Economy.getSpeedFactor(mUpgs.speed || 0);
          w.wx = def.wx + 22 + (wi % 3) * 14;
          w.wy = def.wy + 40;
          if (mState.stored < mState.max) {
            w.prog += dt * (0.35 + wMineLvl * 0.16) * spdFactor;
            if (w.prog >= 1) {
              w.prog = 0;
              const yieldAmt = 1 + (mUpgs.amount || 0);
              mState.stored = Math.min(mState.max, mState.stored + yieldAmt);
              this.spawnDust(def.wx + 37, def.wy + 18, 22, def.dust);
            }
          }
        }
      } else if (w.role === 'CRUSHER_WORKER') {
        let cr = crushers.find(item => item.id === w.targetStationId && item.oreQueue.length > 0 && item.dustStored.length < item.max);
        if (!cr) {
          const candidates = crushers.filter(item => item.oreQueue.length > 0 && item.dustStored.length < item.max);
          cr = candidates.length > 0 ? candidates[wi % candidates.length] : crushers[wi % crushers.length];
          if (cr) w.targetStationId = cr.id;
        }
        if (cr) {
          const b = Game.World.getStationBounds(cr);
          const crUpgs = cr.upgrades || { speed: 0, amount: 0 };
          const spdFactor = Game.Economy.getSpeedFactor(crUpgs.speed || 0);
          const batchCap = 1 + (crUpgs.amount || 0);
          w.wx = b.cx + ((wi % 3) - 1) * 8;
          w.wy = b.cy - 12 + (wi % 3) * 12;
          if (cr.oreQueue.length > 0 && cr.dustStored.length < cr.max) {
            const mat = cr.oreQueue[0];
            const def = Game.Config.MINES[mat];
            w.prog += dt * (0.45 + wRefineLvl * 0.2) * spdFactor;
            if (w.prog >= 1) {
              w.prog = 0;
              const count = Math.min(batchCap, cr.oreQueue.length, cr.max - cr.dustStored.length);
              for (let i = 0; i < count; i++) {
                cr.dustStored.push(cr.oreQueue.shift());
              }
              this.spawnDust(b.cx, b.cy, 26, def ? def.dust : '#fff');
            }
          }
        }
      } else if (w.role === 'REFINER_WORKER') {
        let rf = refiners.find(item => item.id === w.targetStationId && item.stoneInput > 0 && item.dustQueue.length > 0 && item.refinedStored.length < item.max);
        if (!rf) {
          const candidates = refiners.filter(item => item.stoneInput > 0 && item.dustQueue.length > 0 && item.refinedStored.length < item.max);
          rf = candidates.length > 0 ? candidates[wi % candidates.length] : refiners[wi % refiners.length];
          if (rf) w.targetStationId = rf.id;
        }
        if (rf) {
          const b = Game.World.getStationBounds(rf);
          const rfUpgs = rf.upgrades || { speed: 0, amount: 0 };
          const spdFactor = Game.Economy.getSpeedFactor(rfUpgs.speed || 0);
          const batchCap = 1 + (rfUpgs.amount || 0);
          w.wx = b.cx + ((wi % 3) - 1) * 8;
          w.wy = b.cy - 12 + (wi % 3) * 12;
          if (rf.stoneInput > 0 && rf.dustQueue.length > 0 && rf.refinedStored.length < rf.max) {
            const mat = rf.dustQueue[0];
            const def = Game.Config.MINES[mat];
            w.prog += dt * (0.45 + wRefineLvl * 0.2) * spdFactor;
            if (w.prog >= 1) {
              w.prog = 0;
              const count = Math.min(batchCap, rf.stoneInput, rf.dustQueue.length, rf.max - rf.refinedStored.length);
              for (let i = 0; i < count; i++) {
                rf.stoneInput--;
                const mKey = rf.dustQueue.shift();
                const mDef = Game.Config.MINES[mKey];
                rf.refinedStored.push(mDef ? mDef.blockType : 'STONE');
              }
              this.spawnDust(b.cx, b.cy, 28, def ? def.dust : '#ffd54f');
            }
          }
        }
      } else if (w.role === 'BUILDER') {
        if (!Game.World.hasRequiredScaffoldForCurrentFloor()) {
          w.task = 'IDLE';
          continue;
        }
        if (!w.task || w.task === 'IDLE') {
          if (w.carryItems.length > 0) {
            const nextIdx = t.grid.findIndex(v => !v);
            if (nextIdx !== -1) {
              w.targetIdx = nextIdx;
              w.task = 'TO_SLOT';
            }
          } else if (t.staged.length > 0 && t.grid.some(v => !v)) {
            w.task = 'TO_STAGED';
          }
        } else if (w.task === 'TO_STAGED') {
          const sx = 780;
          const sy = 280;
          const vx = sx - w.wx;
          const vy = sy - w.wy;
          const d = Math.hypot(vx, vy);
          w.dir = vx >= 0 ? 1 : -1;

          if (d < 8) {
            const missingCount = t.grid.filter(v => !v).length;
            if (t.staged.length > 0 && missingCount > 0) {
              const stageDef = Game.Economy.getHoistStageDef(t.hoistStage || 0);
              // Hebewerk-Batch-Kapazitaet (St. 0-1: 1 Block, St. 2 Schwenkkran: bis 3, St. 3 Lastenaufzug: bis 4)
              const effectiveBatchCap = Math.max(wCarryCap, stageDef.batchCapacity || 1);
              const take = Math.min(effectiveBatchCap, t.staged.length, missingCount);
              for (let k = 0; k < take; k++) {
                w.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: t.staged.shift() });
              }
              w.targetIdx = t.grid.findIndex(v => !v);
              w.prog = 0;
              w.task = 'TO_SLOT';
            } else {
              w.task = 'IDLE';
            }
          } else {
            w.wx += (vx / d) * wSpd * 1.15 * dt;
            w.wy += (vy / d) * wSpd * 1.15 * dt;
          }
        } else if (w.task === 'TO_SLOT') {
          if (w.carryItems.length === 0) {
            w.task = 'TO_STAGED';
            continue;
          }
          if (w.targetIdx < 0 || w.targetIdx >= 64 || t.grid[w.targetIdx]) {
            w.targetIdx = t.grid.findIndex(v => !v);
            if (w.targetIdx === -1) {
              w.task = 'IDLE';
              continue;
            }
          }

          const gx = w.targetIdx % 8;
          const gz = Math.floor(w.targetIdx / 8);
          const slotWx = TX + gx * BS + BS / 2;
          const slotWy = TY + gz * BS + BS / 2;
          const vx = slotWx - w.wx;
          const vy = slotWy - w.wy;
          const d = Math.hypot(vx, vy);
          w.dir = vx >= 0 ? 1 : -1;

          if (d < 6) {
            const nextBlock = w.carryItems[0];
            const stageDef = Game.Economy.getHoistStageDef(t.hoistStage || 0);
            const buildBonus = 1 + (wBuildLvl - 1) * 0.22;
            const duration = Game.Economy.getVerticalPlacementDuration(nextBlock.blockType || 'STONE', buildBonus);
            w.prog += dt / duration;
            t.hoistAnim = ((t.hoistAnim || 0) + dt * 1.3) % 1;

            if (w.prog >= 1) {
              w.prog = 0;
              // Bei Batch-Technik (Schwenkkran / Lastenaufzug) werden mehrere getragene Bloecke in einem Hub verbaut
              const batchToPlace = Math.min(w.carryItems.length, stageDef.batchCapacity || 1);
              for (let b = 0; b < batchToPlace; b++) {
                const slotToFill = b === 0 ? w.targetIdx : t.grid.findIndex(v => !v);
                if (slotToFill === -1) break;
                const sgx = slotToFill % 8;
                const sgz = Math.floor(slotToFill / 8);
                const swx = TX + sgx * BS + BS / 2;
                const swy = TY + sgz * BS + BS / 2;
                const blk = w.carryItems[0];
                if (Game.Economy.placeBlockAt(slotToFill, swx, swy, blk.blockType || 'STONE')) {
                  w.carryItems.shift();
                } else {
                  break;
                }
              }
              if (w.carryItems.length === 0) {
                w.task = 'TO_STAGED';
              } else {
                w.targetIdx = t.grid.findIndex(v => !v);
              }
            }
          } else {
            w.wx += (vx / d) * wSpd * 0.95 * dt;
            w.wy += (vy / d) * wSpd * 0.95 * dt;
          }
        }
      }
    }
  }
};
