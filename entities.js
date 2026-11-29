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

  cutClick() {
    const s = Game.State.data;
    const m = s.mason;
    if (m.rawInput <= 0 || m.cutStored >= m.max) return;
    m.progress += 0.4 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(452, 245 + Math.random() * 60, 28, Game.Economy.getTier().top);
    Game.Audio.beep(340, 0.04, 'triangle');
    if (m.progress >= 1) {
      m.progress = 0;
      m.rawInput--;
      m.cutStored++;
    }
  },

  placeClick() {
    const s = Game.State.data;
    const p = s.player;
    if (p.carry <= 0 || p.carryType !== 'CUT') return false;

    const slot = Game.World.getTargetTowerSlot(p.wx, p.wy);
    if (!slot) return false;

    const { TX, TY, BS } = Game.Config.TOWER;
    const wx = TX + slot.gx * BS + BS / 2;
    const wy = TY + slot.gz * BS + BS / 2;
    if (Game.Economy.placeBlockAt(slot.idx, wx, wy)) {
      p.carry--;
      if (p.carry === 0) p.carryType = null;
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

  updatePlayer(dt, keys, baseSpd, maxCarry) {
    const s = Game.State.data;
    const p = s.player;
    const q = s.quarry;
    const m = s.mason;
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

    // 1. Steinbruch: Rohsteine schlagen und Rohsteine aufladen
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

    // 2. Steinmetz-Station: Rohsteine abladen, behauen und fertige Bausteine aufladen
    if (p.wx >= 405 && p.wx <= 500 && p.wy >= 215 && p.wy <= 335) {
      if (p.carry > 0 && p.carryType === 'RAW') {
        while (p.carry > 0 && m.rawInput < m.max) {
          p.carry--;
          m.rawInput++;
        }
        if (p.carry === 0) p.carryType = null;
        Game.Audio.beep(280, 0.04);
      }

      if (m.rawInput > 0 && m.cutStored < m.max) {
        m.progress += dt * (0.5 + s.upgrades.mining.lvl * 0.2);
        if (m.progress >= 1) {
          m.progress = 0;
          m.rawInput--;
          m.cutStored++;
          this.spawnDust(452, p.wy, 24, Game.Economy.getTier().top);
          Game.Audio.beep(360, 0.04, 'triangle');
        }
      }

      if (p.wx >= 460 && (p.carryType === null || p.carryType === 'CUT')) {
        while (p.carry < maxCarry && m.cutStored > 0) {
          m.cutStored--;
          p.carry++;
          p.carryType = 'CUT';
        }
      }
    }

    // 3. Ablage vor der Baugruppe: Fertige Bausteine aufnehmen (falls Helfer sie gebracht haben)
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
    const m = s.mason;
    const t = s.tower;
    const { TX, TY, BS } = Game.Config.TOWER;

    for (const w of s.workers) {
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
        if (m.rawInput > 0 && m.cutStored < m.max) {
          w.prog += dt * (0.45 + wMasonLvl * 0.18);
          if (w.prog >= 1) {
            w.prog = 0;
            const batchCap = 1 + Math.floor((wMasonLvl - 1) / 2);
            const batch = Math.min(batchCap, m.rawInput, m.max - m.cutStored);
            m.rawInput -= batch;
            m.cutStored += batch;
            this.spawnDust(452, w.wy, 24, Game.Economy.getTier().top);
          }
        }
      } else if (w.role === 'CARRIER_MASON') {
        if (!w.task || w.task === 'IDLE') {
          if (q.rawStored > 0 && m.rawInput < m.max) {
            const take = Math.min(wCarryCap, q.rawStored, m.max - m.rawInput);
            q.rawStored -= take;
            w.carry = take;
            w.carryType = 'RAW';
            w.route = Game.Pathfinding.findRoute(11, 0, 11, 8);
            w.step = 0;
            w.task = 'RAW_TO_MASON';
            w.rolling = false;
            w.dir = 1;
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
                m.rawInput = Math.min(m.max, m.rawInput + w.carry);
                w.carry = 0;
                w.carryType = null;
                w.route = Game.Pathfinding.findRoute(11, 8, 11, 0);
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
          if (m.cutStored > 0 && t.staged < t.maxStaged) {
            const take = Math.min(wCarryCap, m.cutStored, t.maxStaged - t.staged);
            m.cutStored -= take;
            w.carry = take;
            w.carryType = 'CUT';
            w.route = Game.Pathfinding.findRoute(11, 12, 11, 21);
            w.step = 0;
            w.task = 'CUT_TO_STAGED';
            w.rolling = false;
            w.dir = 1;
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
                w.wx = 495;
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
