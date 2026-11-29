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

    // 2. Sonst ausgewaehlten Gegenstand aus der Inventar-Leiste auf dem Raster platzieren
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

  getStationEntryCell(st, side) {
    const { COLS, ROWS } = Game.Config;
    const r = Math.max(6, Math.min(ROWS - 1, st.r + 1));
    const c = side === 'LEFT'
      ? Math.max(0, st.c - 1)
      : Math.min(COLS - 1, st.c + 3);
    return { r, c };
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

    // 6. Ablage vor der Baugruppe: Angelieferte Bausteine aufnehmen
    if (p.wx >= 742 && p.wx <= 808 && p.wy >= 170 && p.wy <= 385) {
      while (p.carryItems.length < maxCarry && t.staged.length > 0) {
        const blockType = t.staged.shift();
        p.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType });
      }
    }
  },

  updateWorkers(dt) {
    const s = Game.State.data;
    const q = s.quarry;
    const t = s.tower;
    const cr = s.crusher;
    const rf = s.refiner;
    const stations = s.masonStations;
    const { TX, TY, BS } = Game.Config.TOWER;

    for (let wi = 0; wi < s.workers.length; wi++) {
      const w = s.workers[wi];
      if (!Array.isArray(w.carryItems)) w.carryItems = [];
      const wSpd = 145 + (w.stats.speed.lvl - 1) * 26;
      const wCarryCap = w.stats.carry.lvl;
      const wMineLvl = w.stats.mine.lvl;
      const wMasonLvl = w.stats.mason.lvl;
      const wBuildLvl = w.stats.build ? w.stats.build.lvl : 1;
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
      } else if (w.role === 'CARRIER_MASON') {
        if (!w.task || w.task === 'IDLE') {
          if (q.rawStored > 0) {
            let bestSt = null;
            for (const st of stations) {
              if (st.rawInput < st.max && (!bestSt || st.rawInput < bestSt.rawInput)) {
                bestSt = st;
              }
            }
            if (bestSt) {
              const take = Math.min(wCarryCap, q.rawStored, bestSt.max - bestSt.rawInput);
              q.rawStored -= take;
              for (let k = 0; k < take; k++) w.carryItems.push({ kind: 'RAW' });
              w.targetStationId = bestSt.id;
              const entry = this.getStationEntryCell(bestSt, 'LEFT');
              w.route = Game.Pathfinding.findRoute(11, 0, entry.r, entry.c);
              w.step = 0;
              w.task = 'RAW_TO_MASON';
              w.rolling = false;
              w.dir = 1;
            }
          }
        } else {
          const target = w.route[w.step];
          if (!target) {
            w.task = 'IDLE';
            continue;
          }
          const vx = target.wx - w.wx;
          const vy = target.wy - w.wy;
          const d = Math.hypot(vx, vy);
          const spd = wSpd * (w.rolling ? 1.25 : 0.9) * Game.Pathfinding.getSpeedMult(w.wx, w.wy);

          if (d < 8) {
            w.step++;
            if (w.step >= w.route.length) {
              if (w.task === 'RAW_TO_MASON') {
                const st = stations.find(item => item.id === w.targetStationId) || stations[0];
                if (st) {
                  st.rawInput = Math.min(st.max, st.rawInput + w.carryItems.length);
                }
                w.carryItems = [];
                const entry = st ? this.getStationEntryCell(st, 'LEFT') : { r: 11, c: 8 };
                w.route = Game.Pathfinding.findRoute(entry.r, entry.c, 11, 0);
                w.step = 0;
                w.task = 'RETURN_QUARRY';
                w.rolling = true;
                w.dir = -1;
              } else if (w.task === 'RETURN_QUARRY') {
                w.wx = 165;
                w.wy = 285;
                w.rolling = false;
                w.dir = 1;
                w.task = 'IDLE';
              }
            }
          } else {
            w.wx += (vx / d) * spd * dt;
            w.wy += (vy / d) * spd * dt;
          }
        }
      } else if (w.role === 'CARRIER_TOWER') {
        if (!w.task || w.task === 'IDLE') {
          // 1. Prioritaet: Fertige veredelte Bloecke vom Veredler zur Baugruppe bringen
          if (rf.refinedStored.length > 0 && t.staged.length < t.maxStaged) {
            const take = Math.min(wCarryCap, rf.refinedStored.length, t.maxStaged - t.staged.length);
            for (let k = 0; k < take; k++) {
              w.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: rf.refinedStored.shift() });
            }
            w.route = [
              { wx: Game.Config.REFINER.wx + 45, wy: Game.Config.REFINER.wy + 72 },
              { wx: 775, wy: 165 },
              { wx: 775, wy: 260 }
            ];
            w.step = 0;
            w.task = 'REFINED_TO_STAGED';
            w.rolling = false;
            w.dir = 1;
          } else if (t.staged.length < t.maxStaged) {
            // 2. Sonst polierte Steine von einer Steinmetz-Station holen
            let bestSt = null;
            for (const st of stations) {
              if (st.cutStored > 0 && (!bestSt || st.cutStored > bestSt.cutStored)) {
                bestSt = st;
              }
            }
            if (bestSt) {
              const take = Math.min(wCarryCap, bestSt.cutStored, t.maxStaged - t.staged.length);
              bestSt.cutStored -= take;
              for (let k = 0; k < take; k++) {
                w.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
              }
              w.targetStationId = bestSt.id;
              const entry = this.getStationEntryCell(bestSt, 'RIGHT');
              w.route = Game.Pathfinding.findRoute(entry.r, entry.c, 11, 21);
              w.step = 0;
              w.task = 'CUT_TO_STAGED';
              w.rolling = false;
              w.dir = 1;
            }
          }
        } else {
          const target = w.route[w.step];
          if (!target) {
            w.task = 'IDLE';
            continue;
          }
          const vx = target.wx - w.wx;
          const vy = target.wy - w.wy;
          const d = Math.hypot(vx, vy);
          const spd = wSpd * (w.rolling ? 1.25 : 0.9) * Game.Pathfinding.getSpeedMult(w.wx, w.wy);

          if (d < 8) {
            w.step++;
            if (w.step >= w.route.length) {
              if (w.task === 'CUT_TO_STAGED' || w.task === 'REFINED_TO_STAGED') {
                for (const it of w.carryItems) {
                  if (t.staged.length < t.maxStaged) {
                    t.staged.push(it.blockType || 'STONE');
                  }
                }
                w.carryItems = [];
                w.route = Game.Pathfinding.findRoute(11, 21, 11, 12);
                w.step = 0;
                w.task = 'RETURN_MASON';
                w.rolling = true;
                w.dir = -1;
              } else if (w.task === 'RETURN_MASON') {
                const st = stations[0];
                const b = st ? Game.World.getStationBounds(st) : { x2: 490, cy: 285 };
                w.wx = b.x2 + 10;
                w.wy = b.cy;
                w.rolling = false;
                w.dir = 1;
                w.task = 'IDLE';
              }
            }
          } else {
            w.wx += (vx / d) * spd * dt;
            w.wy += (vy / d) * spd * dt;
          }
        }
      } else if (w.role === 'BUILDER') {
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
          w.rolling = true;

          if (d < 8) {
            w.rolling = false;
            const missingCount = t.grid.filter(v => !v).length;
            if (t.staged.length > 0 && missingCount > 0) {
              const take = Math.min(wCarryCap, t.staged.length, missingCount);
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
          w.rolling = false;

          if (d < 6) {
            w.prog += dt * (0.95 + wBuildLvl * 0.35);
            if (w.prog >= 1) {
              w.prog = 0;
              const nextBlock = w.carryItems[0];
              if (Game.Economy.placeBlockAt(w.targetIdx, slotWx, slotWy, nextBlock.blockType || 'STONE')) {
                w.carryItems.shift();
                if (w.carryItems.length === 0) {
                  w.task = 'TO_STAGED';
                } else {
                  w.targetIdx = t.grid.findIndex(v => !v);
                }
              }
            }
          } else {
            w.wx += (vx / d) * wSpd * 0.95 * dt;
            w.wy += (vy / d) * wSpd * 0.95 * dt;
          }
        }
      } else if (w.role === 'ORE_MINER') {
        // Baut automatisch in der wertvollsten freigeschalteten Mine ab
        const unlockedKeys = Object.keys(Game.Config.MINES).filter(k => s.mines[k] && s.mines[k].unlocked);
        if (unlockedKeys.length > 0) {
          const bestKey = unlockedKeys[unlockedKeys.length - 1];
          const def = Game.Config.MINES[bestKey];
          const mState = s.mines[bestKey];
          w.wx = def.wx + 37;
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
        // Bedient Zerkleinerer & Veredler und transportiert Erz -> Zerkleinerer -> Veredler & polierte Steine -> Veredler
        if (!w.task || w.task === 'IDLE') {
          if (cr.oreQueue.length > 0 && cr.dustStored.length < cr.max) {
            w.task = 'WORK_CRUSHER';
          } else if (rf.stoneInput > 0 && rf.dustQueue.length > 0 && rf.refinedStored.length < rf.max) {
            w.task = 'WORK_REFINER';
          } else if (cr.dustStored.length > 0 && rf.dustQueue.length < rf.max) {
            w.task = 'FETCH_DUST';
          } else if (rf.stoneInput < rf.max && stations.some(st => st.cutStored > 0)) {
            w.task = 'FETCH_STONE_FOR_REFINER';
          } else {
            const unlockedKeys = Object.keys(Game.Config.MINES).filter(k => s.mines[k] && s.mines[k].unlocked && s.mines[k].stored > 0);
            if (unlockedKeys.length > 0 && cr.oreQueue.length < cr.max) {
              w.targetMineKey = unlockedKeys[unlockedKeys.length - 1];
              w.task = 'FETCH_ORE';
            }
          }
        } else if (w.task === 'WORK_CRUSHER') {
          const tx = Game.Config.CRUSHER.wx + 37;
          const ty = Game.Config.CRUSHER.wy + 64;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else if (cr.oreQueue.length > 0 && cr.dustStored.length < cr.max) {
            const mat = cr.oreQueue[0];
            const def = Game.Config.MINES[mat];
            w.prog += dt * (0.45 + wRefineLvl * 0.2);
            if (w.prog >= 1) {
              w.prog = 0;
              cr.oreQueue.shift();
              cr.dustStored.push(mat);
              this.spawnDust(tx, Game.Config.CRUSHER.wy + 28, 26, def ? def.dust : '#fff');
            }
          } else {
            w.task = 'IDLE';
          }
        } else if (w.task === 'WORK_REFINER') {
          const tx = Game.Config.REFINER.wx + 45;
          const ty = Game.Config.REFINER.wy + 72;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else if (rf.stoneInput > 0 && rf.dustQueue.length > 0 && rf.refinedStored.length < rf.max) {
            const mat = rf.dustQueue[0];
            const def = Game.Config.MINES[mat];
            w.prog += dt * (0.45 + wRefineLvl * 0.2);
            if (w.prog >= 1) {
              w.prog = 0;
              rf.stoneInput--;
              rf.dustQueue.shift();
              rf.refinedStored.push(def ? def.blockType : 'STONE');
              this.spawnDust(tx, Game.Config.REFINER.wy + 32, 28, def ? def.dust : '#ffd54f');
            }
          } else {
            w.task = 'IDLE';
          }
        } else if (w.task === 'FETCH_ORE') {
          const def = Game.Config.MINES[w.targetMineKey];
          const mState = s.mines[w.targetMineKey];
          if (!def || !mState) { w.task = 'IDLE'; continue; }
          const tx = def.wx + 37;
          const ty = def.wy + 46;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            const take = Math.min(wCarryCap, mState.stored, cr.max - cr.oreQueue.length);
            mState.stored -= take;
            for (let k = 0; k < take; k++) w.carryItems.push({ kind: 'ORE_BLOCK', mat: w.targetMineKey });
            w.task = w.carryItems.length > 0 ? 'DELIVER_ORE' : 'IDLE';
          }
        } else if (w.task === 'DELIVER_ORE') {
          const tx = Game.Config.CRUSHER.wx + 37;
          const ty = Game.Config.CRUSHER.wy + 64;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            while (w.carryItems.length > 0 && cr.oreQueue.length < cr.max) {
              cr.oreQueue.push(w.carryItems.shift().mat);
            }
            w.task = 'WORK_CRUSHER';
          }
        } else if (w.task === 'FETCH_DUST') {
          const tx = Game.Config.CRUSHER.wx + 37;
          const ty = Game.Config.CRUSHER.wy + 64;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            const take = Math.min(wCarryCap, cr.dustStored.length, rf.max - rf.dustQueue.length);
            for (let k = 0; k < take; k++) w.carryItems.push({ kind: 'DUST_BASKET', mat: cr.dustStored.shift() });
            w.task = w.carryItems.length > 0 ? 'DELIVER_DUST' : 'IDLE';
          }
        } else if (w.task === 'DELIVER_DUST') {
          const tx = Game.Config.REFINER.wx + 45;
          const ty = Game.Config.REFINER.wy + 72;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            while (w.carryItems.length > 0 && rf.dustQueue.length < rf.max) {
              rf.dustQueue.push(w.carryItems.shift().mat);
            }
            w.task = 'WORK_REFINER';
          }
        } else if (w.task === 'FETCH_STONE_FOR_REFINER') {
          const st = stations.find(item => item.cutStored > 0);
          if (!st) { w.task = 'IDLE'; continue; }
          const b = Game.World.getStationBounds(st);
          const tx = b.x2 + 8;
          const ty = b.cy;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            const take = Math.min(wCarryCap, st.cutStored, rf.max - rf.stoneInput);
            st.cutStored -= take;
            for (let k = 0; k < take; k++) w.carryItems.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
            w.task = w.carryItems.length > 0 ? 'DELIVER_STONE_TO_REFINER' : 'IDLE';
          }
        } else if (w.task === 'DELIVER_STONE_TO_REFINER') {
          const tx = Game.Config.REFINER.wx + 45;
          const ty = Game.Config.REFINER.wy + 72;
          const d = Math.hypot(tx - w.wx, ty - w.wy);
          if (d > 8) {
            w.wx += ((tx - w.wx) / d) * wSpd * dt;
            w.wy += ((ty - w.wy) / d) * wSpd * dt;
          } else {
            rf.stoneInput = Math.min(rf.max, rf.stoneInput + w.carryItems.length);
            w.carryItems = [];
            w.task = 'WORK_REFINER';
          }
        }
      }
    }
  }
};
