window.Game = window.Game || {};

Game.Entities = {
  mineClick() {
    const s = Game.State.data;
    const q = s.quarry;
    if (q.stored >= q.max) return;
    q.progress += 0.35 + s.upgrades.mining.lvl * 0.08;
    this.spawnDust(85, 140 + Math.random() * 160, 20, '#b0bec5');
    Game.Audio.beep(220, 0.04, 'square');
    if (q.progress >= 1) {
      q.progress = 0;
      q.stored++;
    }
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

    if (p.wx < 195) {
      if (q.stored < q.max) {
        q.progress += dt * (0.45 + s.upgrades.mining.lvl * 0.2);
        if (q.progress >= 1) {
          q.progress = 0;
          q.stored++;
          this.spawnDust(90, p.wy, 15, '#90a4ae');
        }
      }
      while (p.carry < maxCarry && q.stored > 0) {
        q.stored--;
        p.carry++;
      }
    }

    if (p.wx > 855 && p.carry > 0) {
      Game.Economy.placeBlocks(p.carry, p.wx, p.wy);
      p.carry = 0;
    }
  },

  updateWorkers(dt, baseSpd, maxCarry) {
    const s = Game.State.data;
    const q = s.quarry;

    for (const w of s.workers) {
      if (w.role === 'MINER') {
        if (q.stored < q.max) {
          w.prog += dt * (0.4 + s.upgrades.mining.lvl * 0.15);
          if (w.prog >= 1) {
            w.prog = 0;
            q.stored++;
            this.spawnDust(w.wx, w.wy, 12, '#b0bec5');
          }
        }
      } else if (w.state === 'TO_TOWER') {
        if (w.carry === 0 && q.stored > 0) {
          const take = Math.min(maxCarry, q.stored);
          q.stored -= take;
          w.carry = take;
          w.route = Game.Pathfinding.findRoute();
          w.step = 0;
          w.rolling = false;
        } else if (w.carry > 0) {
          const target = w.route[w.step] || { wx: 865, wy: 230 };
          const vx = target.wx - w.wx;
          const vy = target.wy - w.wy;
          const d = Math.hypot(vx, vy);
          const spd = baseSpd * 0.85 * Game.Pathfinding.getSpeedMult(w.wx, w.wy);
          if (d < 8) {
            w.step++;
            if (w.step >= w.route.length) {
              Game.Economy.placeBlocks(w.carry, w.wx, w.wy);
              w.carry = 0;
              w.state = 'RETURN';
              w.step = w.route.length - 1;
              w.rolling = true;
            }
          } else {
            w.wx += (vx / d) * spd * dt;
            w.wy += (vy / d) * spd * dt;
          }
        }
      } else {
        const target = w.route[w.step] || { wx: 195, wy: 230 };
        const vx = target.wx - w.wx;
        const vy = target.wy - w.wy;
        const d = Math.hypot(vx, vy);
        const spd = baseSpd * 1.2 * Game.Pathfinding.getSpeedMult(w.wx, w.wy);
        if (d < 8) {
          w.step--;
          if (w.step < 0) {
            w.wx = 195;
            w.wy = 230;
            w.state = 'TO_TOWER';
            w.rolling = false;
          }
        } else {
          w.wx += (vx / d) * spd * dt;
          w.wy += (vy / d) * spd * dt;
        }
      }
    }
  }
};
