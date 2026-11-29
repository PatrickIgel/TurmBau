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

  cutClick(station) {
    const s = Game.State.data;
    const st = station || Game.World.getStationAt(s.player.wx, s.player.wy, 16) || s.masonStations[0];
    if (!st || st.rawInput <= 0 || st.cutStored >= st.max) return;

    const b = Game.World.getStationBounds(st);
    st.progress += 0.4 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(b.cx, b.cy + (Math.random() - 0.5) * 40, 28, Game.Economy.getTier().top);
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

    // 1. Wenn der Spieler in der Baugruppe steht und einen fertigen Stein traegt -> Stein platzieren
    if (p.carry > 0 && p.carryType === 'CUT') {
      const slot = Game.World.getTargetTowerSlot(p.wx, p.wy);
      if (slot) {
        const { TX, TY, BS } = Game.Config.TOWER;
        const wx = TX + slot.gx * BS + BS / 2;
        const wy = TY + slot.gz * BS + BS / 2;
        if (Game.Economy.placeBlockAt(slot.idx, wx, wy)) {
          p.carry--;
          if (p.carry === 0) p.carryType = null;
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
    const r = Math.max(0, Math.min(ROWS - 1, st.r + 1));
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
      p.rolling = (dx < 0 && p.carry === 0);
      const spd = baseSpd * Game.Pathfinding.getSpeedMult(p.wx, p.wy) * (p.rolling ? 1.35 : 1);
      const nx = p.wx + dx * spd * dt;
      const ny = p.wy + dy * spd * dt;
      if (!Game.World.isBlocked(nx, p.wy)) p.wx = nx;
      if (!Game.World.isBlocked(p.wx, ny)) p.wy = ny;
    } else {
      p.rolling = false;
    }

    if (p.carry === 0) p.carryType = null;

    // 1. Steinbruch: Rohsteine schlagen und aufladen
    if (p.wx < 155) {
      if (q.rawStored < q.max) {
        q.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2);
        if (q.progress >= 1) {
          q.progress = 0;
          q.rawStored++;
          this.spawnDust(75, p.wy, 15, '#90a4ae');
        }
      }
      if (p.carryType === null || p.carryType === 'RAW') {
        while (p.carry < maxCarry && q.rawStored > 0) {
          q.rawStored--;
          p.carry++;
          p.carryType = 'RAW';
        }
      }
    }

    // 2. Alle 3x3 Steinmetz-Stationen: Rohsteine abladen, behauen und fertige Bausteine aufladen
    const activeStation = Game.World.getStationAt(p.wx, p.wy, 12);
    if (activeStation) {
      const b = Game.World.getStationBounds(activeStation);
      if (p.carry > 0 && p.carryType === 'RAW') {
        while (p.carry > 0 && activeStation.rawInput < activeStation.max) {
          p.carry--;
          activeStation.rawInput++;
        }
        if (p.carry === 0) p.carryType = null;
        Game.Audio.beep(280, 0.04);
      }

      if (activeStation.rawInput > 0 && activeStation.cutStored < activeStation.max) {
        activeStation.progress += dt * (0.5 + s.upgrades.mining.lvl * 0.2);
        if (activeStation.progress >= 1) {
          activeStation.progress = 0;
          activeStation.rawInput--;
          activeStation.cutStored++;
          this.spawnDust(b.cx, p.wy, 24, Game.Economy.getTier().top);
          Game.Audio.beep(360, 0.04, 'triangle');
        }
      }

      if (p.wx >= b.cx + 4 && (p.carryType === null || p.carryType === 'CUT')) {
        while (p.carry < maxCarry && activeStation.cutStored > 0) {
          activeStation.cutStored--;
          p.carry++;
          p.carryType = 'CUT';
        }
      }
    }

    // 3. Ablage vor der Baugruppe: Fertige Bausteine aufnehmen
    if (p.wx >= 742 && p.wx <= 808 && p.wy >= 170 && p.wy <= 385) {
      if (p.carryType === null || p.carryType === 'CUT') {
        while (p.carry < maxCarry && t.staged > 0) {
          t.staged--;
          p.carry++;
          p.carryType = 'CUT';
        }
      }
    }
  },

  updateWorkers(dt) {
    const s = Game.State.data;
    const q = s.quarry;
    const t = s.tower;
    const stations = s.masonStations;
    const { TX, TY, BS } = Game.Config.TOWER;

    for (let wi = 0; wi < s.workers.length; wi++) {
      const w = s.workers[wi];
      const wSpd = 145 + (w.stats.speed.lvl - 1) * 26;
      const wCarryCap = w.stats.carry.lvl;
      const wMineLvl = w.stats.mine.lvl;
      const wMasonLvl = w.stats.mason.lvl;
      const wBuildLvl = w.stats.build ? w.stats.build.lvl : 1;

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
        // Verteile Steinmetz-Helfer automatisch auf Stationen mit Rohsteinen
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
              this.spawnDust(b.cx, w.wy, 24, Game.Economy.getTier().top);
            }
          }
        }
      } else if (w.role === 'CARRIER_MASON') {
        if (!w.task || w.task === 'IDLE') {
          if (q.rawStored > 0) {
            // Waehle Steinmetz-Station mit dem geringsten Rohstein-Vorrat
            let bestSt = null;
            for (const st of stations) {
              if (st.rawInput < st.max && (!bestSt || st.rawInput < bestSt.rawInput)) {
                bestSt = st;
              }
            }
            if (bestSt) {
              const take = Math.min(wCarryCap, q.rawStored, bestSt.max - bestSt.rawInput);
              q.rawStored -= take;
              w.carry = take;
              w.carryType = 'RAW';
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
                  st.rawInput = Math.min(st.max, st.rawInput + w.carry);
                }
                w.carry = 0;
                w.carryType = null;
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
          if (t.staged < t.maxStaged) {
            // Waehle Steinmetz-Station mit den meisten fertigen Bausteinen
            let bestSt = null;
            for (const st of stations) {
              if (st.cutStored > 0 && (!bestSt || st.cutStored > bestSt.cutStored)) {
                bestSt = st;
              }
            }
            if (bestSt) {
              const take = Math.min(wCarryCap, bestSt.cutStored, t.maxStaged - t.staged);
              bestSt.cutStored -= take;
              w.carry = take;
              w.carryType = 'CUT';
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
              if (w.task === 'CUT_TO_STAGED') {
                t.staged = Math.min(t.maxStaged, t.staged + w.carry);
                w.carry = 0;
                w.carryType = null;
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
          if (w.carry > 0) {
            const nextIdx = t.grid.findIndex(v => !v);
            if (nextIdx !== -1) {
              w.targetIdx = nextIdx;
              w.task = 'TO_SLOT';
            }
          } else if (t.staged > 0 && t.grid.some(v => !v)) {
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
            if (t.staged > 0 && missingCount > 0) {
              const take = Math.min(wCarryCap, t.staged, missingCount);
              t.staged -= take;
              w.carry = take;
              w.carryType = 'CUT';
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
          if (w.carry <= 0) {
            w.carryType = null;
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
              if (Game.Economy.placeBlockAt(w.targetIdx, slotWx, slotWy)) {
                w.carry--;
                if (w.carry <= 0) {
                  w.carry = 0;
                  w.carryType = null;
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
      }
    }
  }
};
