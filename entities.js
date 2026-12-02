Game.Entities = {
  placeClick(actor = null) {
    const s = Game.State.data;
    if (s.netMode === 'client' && !actor) {
      if (Game.Net && typeof Game.Net.sendAction === 'function') {
        Game.Net.sendAction({ type: 'placeClick' });
      }
      return true;
    }
    const p = actor || s.player;
    const isP2 = (p === s.player2);
    const activeSlot = isP2 ? (p.selectedHotbarSlot || 0) : s.selectedHotbarSlot;
    const upgSet = isP2 ? (p.upgrades || s.upgrades) : s.upgrades;

    // 1. Wenn ein gekaufter Gegenstand (Platz 2-4) ausgewaehlt ist -> diesen platzieren
    if (!isP2) {
      if (Game.World.getSelectedInventoryKey()) {
        if (Game.World.placeSelectedInventoryItem()) {
          return true;
        }
      }
    } else if (activeSlot > 0) {
      const p2Key = Array.isArray(p.hotbarSlots) ? p.hotbarSlots[activeSlot - 1] : null;
      if (p2Key && (s.inventory[p2Key] || 0) > 0) {
        const origSlot = s.selectedHotbarSlot;
        const origSlots = s.hotbarSlots;
        s.selectedHotbarSlot = activeSlot;
        s.hotbarSlots = p.hotbarSlots;
        const placed = Game.World.placeSelectedInventoryItemAtActor
          ? Game.World.placeSelectedInventoryItemAtActor(p)
          : Game.World.placeSelectedInventoryItem();
        s.selectedHotbarSlot = origSlot;
        s.hotbarSlots = origSlots;
        if (placed) return true;
      }
    }

    // 2. Mit der Hand (Platz 1): Mit Lagerkiste interagieren (ablegen / herausnehmen) oder am Turm platzieren
    if (activeSlot === 0) {
      const crate = Game.World.getNearbyCrate(p.wx, p.wy);
      if (crate) {
        const maxCarry = (upgSet && upgSet.carry) ? upgSet.carry.lvl : 1;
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
          const { TX, TY, BS } = Game.Config.TOWER;
          const wx = TX + slot.gx * BS + BS / 2;
          const wy = TY + slot.gz * BS + BS / 2;
          if (Game.Economy.placeBlockAt(slot.idx, wx, wy, blockType)) {
            p.carryItems.splice(blockItemIdx, 1);
            p.placeProgress = 0;
            p.placeTargetIdx = -1;
            s.tower.hoistAnim = ((s.tower.hoistAnim || 0) + 0.35) % 1;
            return true;
          }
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

  // Versorgt Kisten an Ausgaengen und zieht benoetigte Rohstoffe aus Kisten direkt an Stationseingaengen
  syncStationPortCrates() {
    const s = Game.State.data;

    // A) Kisten direkt an Stationseingaengen (inExt) fuettern den Stationseingang
    for (const st of s.masonStations) {
      if (st.rawInput >= st.max) continue;
      const ports = Game.World.getStationPorts(st);
      const inCrate = Game.World.getCrateAtCell(ports.inExt.r, ports.inExt.c);
      if (inCrate && inCrate.items.length > 0) {
        const idx = inCrate.items.findIndex(it => it.kind === 'RAW');
        if (idx !== -1) {
          inCrate.items.splice(idx, 1);
          st.rawInput++;
        }
      }
    }

    for (const st of s.crusherStations) {
      if (st.oreQueue.length >= st.max) continue;
      const ports = Game.World.getStationPorts(st);
      const inCrate = Game.World.getCrateAtCell(ports.inExt.r, ports.inExt.c);
      if (inCrate && inCrate.items.length > 0) {
        const idx = inCrate.items.findIndex(it => it.kind === 'ORE_BLOCK');
        if (idx !== -1) {
          const it = inCrate.items.splice(idx, 1)[0];
          st.oreQueue.push(it.mat);
        }
      }
    }

    for (const st of s.refinerStations) {
      const ports = Game.World.getStationPorts(st);
      const inCrate = Game.World.getCrateAtCell(ports.inExt.r, ports.inExt.c);
      if (inCrate && inCrate.items.length > 0) {
        if (st.stoneInput < st.max) {
          const sIdx = inCrate.items.findIndex(it => it.kind === 'PLACEABLE_BLOCK' && it.blockType === 'STONE');
          if (sIdx !== -1) {
            inCrate.items.splice(sIdx, 1);
            st.stoneInput++;
          }
        }
        if (st.dustQueue.length < st.max && inCrate.items.length > 0) {
          const dIdx = inCrate.items.findIndex(it => it.kind === 'DUST_BASKET');
          if (dIdx !== -1) {
            const it = inCrate.items.splice(dIdx, 1)[0];
            st.dustQueue.push(it.mat);
          }
        }
      }
    }

    // B) Kisten an Quellen oder exakt am Ausgang (outExt) einer Station befuellen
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

      let pulled = false;
      for (const cr of s.crusherStations) {
        if (cr.dustStored.length <= 0) continue;
        const ports = Game.World.getStationPorts(cr);
        if (ports.outExt.r === crate.r && ports.outExt.c === crate.c) {
          const mat = cr.dustStored.shift();
          crate.items.push({ kind: 'DUST_BASKET', mat });
          pulled = true;
          break;
        }
      }
      if (pulled) continue;

      for (const rf of s.refinerStations) {
        if (rf.refinedStored.length <= 0) continue;
        const ports = Game.World.getStationPorts(rf);
        if (ports.outExt.r === crate.r && ports.outExt.c === crate.c) {
          const blockType = rf.refinedStored.shift();
          crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType });
          pulled = true;
          break;
        }
      }
      if (pulled) continue;

      for (const st of s.masonStations) {
        if (st.cutStored <= 0) continue;
        const ports = Game.World.getStationPorts(st);
        if (ports.outExt.r === crate.r && ports.outExt.c === crate.c) {
          st.cutStored--;
          crate.items.push({ kind: 'PLACEABLE_BLOCK', blockType: 'STONE' });
          pulled = true;
          break;
        }
      }
    }
  },

  pullFromStationOutputAt(srcR, srcC, filterFn = null) {
    const hit = Game.World.getStationAtCell(srcR, srcC);
    if (!hit) return null;
    const { kind, station: st } = hit;
    const ports = Game.World.getStationPorts(st);
    // Nur vom exakten Ausgangs-Feld (outCell) abziehen!
    if (ports.outCell.r !== srcR || ports.outCell.c !== srcC) return null;

    if (kind === 'MASON' && st.cutStored > 0) {
      const candidate = { kind: 'PLACEABLE_BLOCK', blockType: 'STONE' };
      if (!filterFn || filterFn(candidate)) {
        st.cutStored--;
        return candidate;
      }
    } else if (kind === 'CRUSHER' && st.dustStored.length > 0) {
      const candidate = { kind: 'DUST_BASKET', mat: st.dustStored[0] };
      if (!filterFn || filterFn(candidate)) {
        st.dustStored.shift();
        return candidate;
      }
    } else if (kind === 'REFINER' && st.refinedStored.length > 0) {
      const candidate = { kind: 'PLACEABLE_BLOCK', blockType: st.refinedStored[0] };
      if (!filterFn || filterFn(candidate)) {
        st.refinedStored.shift();
        return candidate;
      }
    }
    return null;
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
      // Ueberhang-Fortschritt (cv.progress - 1) mitnehmen, damit kein Mikroruckler beim Bandwechsel entsteht
      const overflow = Math.max(0, Math.min(0.95, (cv.progress || 1) - 1));
      targetConv.item = item;
      targetConv.progress = overflow;
      targetConv.movedThisTick = true;
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    const { COLS, ROWS } = Game.Config;

    if (nextC >= COLS && (item.kind === 'PLACEABLE_BLOCK' || item.kind === 'RAW') && s.tower.staged.length < s.tower.maxStaged) {
      s.tower.staged.push(item.kind === 'RAW' ? 'RAW' : (item.blockType || 'STONE'));
      cv.item = null;
      cv.progress = 0;
      return true;
    }

    if (nextR < 0 || nextR >= ROWS || nextC < 0 || nextC >= COLS) return false;

    // Lieferung an eine 3x3-Station: Nur ueber deren klaren EINGANG (inCell & passende Richtung) erlaubt!
    const stHit = Game.World.getStationAtCell(nextR, nextC);
    if (stHit) {
      const { kind, station: st } = stHit;
      const ports = Game.World.getStationPorts(st);
      const effectiveDir = moveDir || cv.dir;
      if (ports.inCell.r !== nextR || ports.inCell.c !== nextC || ports.inDir !== effectiveDir) {
        return false; // Falscher Anschluss (kein Eingang!)
      }

      if (kind === 'MASON' && item.kind === 'RAW' && st.rawInput < st.max) {
        st.rawInput++;
        cv.item = null;
        cv.progress = 0;
        return true;
      }

      if (kind === 'CRUSHER' && item.kind === 'ORE_BLOCK' && st.oreQueue.length < st.max) {
        st.oreQueue.push(item.mat);
        cv.item = null;
        cv.progress = 0;
        return true;
      }

      if (kind === 'REFINER') {
        if (item.kind === 'PLACEABLE_BLOCK' && item.blockType === 'STONE' && st.stoneInput < st.max) {
          st.stoneInput++;
          cv.item = null;
          cv.progress = 0;
          return true;
        }
        if (item.kind === 'DUST_BASKET' && st.dustQueue.length < st.max) {
          st.dustQueue.push(item.mat);
          cv.item = null;
          cv.progress = 0;
          return true;
        }
      }
      return false;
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

    this.syncStationPortCrates();

    // 1. Leere Baender / Kreuzungen ziehen Items aus Lagerkisten ODER direkt aus Station-Ausgaengen (OUT)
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
          continue;
        }
        // Direktanschluss am Ausgang (OUT) einer 3x3-Station (in Bandrichtung oder abknickend, aber nicht gegen den Ausgang)
        const oppositeMap = { RIGHT: 'LEFT', LEFT: 'RIGHT', UP: 'DOWN', DOWN: 'UP' };
        const stOutItem = this.pullFromStationOutputAt(srcR, srcC);
        if (stOutItem) {
          cv.item = stOutItem;
          cv.progress = 0;
          continue;
        }
        // Falls das Band direkt vor dem Ausgang (outExt) quer abknickt (z.B. Station nach Rechts, Band nach Unten/Oben)
        for (const d of allDirs) {
          if (d === cv.dir || d === oppositeMap[cv.dir]) continue;
          const [adr, adc] = dirDeltas[d];
          const sideR = cv.r + adr;
          const sideC = cv.c + adc;
          const hit = Game.World.getStationAtCell(sideR, sideC);
          if (hit) {
            const stPorts = Game.World.getStationPorts(hit.station);
            if (stPorts.outCell.r === sideR && stPorts.outCell.c === sideC && stPorts.outExt.r === cv.r && stPorts.outExt.c === cv.c) {
              const cornerItem = this.pullFromStationOutputAt(sideR, sideC);
              if (cornerItem) {
                cv.item = cornerItem;
                cv.progress = 0;
                break;
              }
            }
          }
        }
      } else {
        const ports = cv.ports || {};
        const inDirs = allDirs.filter(d => ports[d] === 'IN');
        if (inDirs.length === 0) continue;
        const startIdx = (cv.inIdx || 0) % inDirs.length;
        for (let k = 0; k < inDirs.length; k++) {
          const d = inDirs[(startIdx + k) % inDirs.length];
          const [dr, dc] = dirDeltas[d];
          const srcR = cv.r + dr;
          const srcC = cv.c + dc;
          const srcCrate = Game.World.getCrateAtCell(srcR, srcC);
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
          const stOutItem = this.pullFromStationOutputAt(srcR, srcC, it => this.matchesSorterPort(cv, d, it));
          if (stOutItem) {
            cv.item = stOutItem;
            cv.fromDir = d;
            cv.toDir = null;
            cv.progress = 0;
            cv.inIdx = (startIdx + k + 1) % inDirs.length;
            break;
          }
        }
      }
    }

    // 2. Items transportieren und an Ausgaengen abgeben (in Transportrichtung von vorne nach hinten -> O(N) statt O(N^2))
    const convCount = s.conveyors.length;
    if (convCount === 0) return;

    if (!this._sortedConveyors || this._sortedConvLen !== convCount || this._sortedConvTick !== (s._convRev || 0)) {
      const visited = new Set();
      const order = [];
      const visit = (cv) => {
        if (!cv || visited.has(cv)) return;
        visited.add(cv);
        const isJ = cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER';
        if (!isJ) {
          const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
          const next = Game.World.getConveyorAtCell(cv.r + dr, cv.c + dc);
          if (next) visit(next);
        } else if (cv.ports) {
          for (const d of allDirs) {
            if (cv.ports[d] === 'OUT') {
              const [dr, dc] = dirDeltas[d];
              const next = Game.World.getConveyorAtCell(cv.r + dr, cv.c + dc);
              if (next) visit(next);
            }
          }
        }
        order.push(cv);
      };
      for (let i = 0; i < convCount; i++) visit(s.conveyors[i]);
      this._sortedConveyors = order;
      this._sortedConvLen = convCount;
      this._sortedConvTick = s._convRev || 0;
    }

    for (let i = 0; i < convCount; i++) {
      s.conveyors[i].movedThisTick = false;
    }

    const advanceConveyor = (cv) => {
      if (!cv.item || cv.movedThisTick) return false;
      const isJunction = cv.kind === 'CONVEYOR_CROSS' || cv.kind === 'CONVEYOR_SORTER';
      // Foerderband-Geschwindigkeit skaliert ueber 3 Upgrade-Stufen (Zeit reduziert, entfaellt aber nie)
      const spdFactor = Game.Economy.getSpeedFactor(cv.speedLvl || 0);
      cv.progress += dt * baseSpeed * spdFactor;
      cv.movedThisTick = true;

      if (!isJunction) {
        if (cv.progress >= 1) {
          const [dr, dc] = dirDeltas[cv.dir] || [0, 1];
          if (this.tryDeliverConveyorItem(cv, cv.r + dr, cv.c + dc, cv.dir)) {
            return true;
          }
          cv.progress = 1;
        }
      } else {
        const ports = cv.ports || {};
        const outDirs = allDirs.filter(d => ports[d] === 'OUT' && this.matchesSorterPort(cv, d, cv.item));
        if (outDirs.length === 0) {
          if (cv.progress > 0.5) cv.progress = 0.5;
          return false;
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
          for (const outD of ordered) {
            const [dr, dc] = dirDeltas[outD];
            if (this.tryDeliverConveyorItem(cv, cv.r + dr, cv.c + dc, outD)) {
              const chosenPos = outDirs.indexOf(outD);
              cv.outIdx = ((chosenPos !== -1 ? chosenPos : startOut) + 1) % outDirs.length;
              cv.fromDir = null;
              cv.toDir = null;
              return true;
            }
          }
          cv.progress = 1;
        }
      }
      return false;
    };

    // Ein linearer Durchlauf vom Zielband rueckwaerts genuegt fuer nahtlose Kettenuebergabe; maximal 1 Zusatzlauf bei geschlossenen Ringen
    const orderedConvs = this._sortedConveyors;
    let needsRingPass = false;
    for (let i = 0; i < orderedConvs.length; i++) {
      const cv = orderedConvs[i];
      if (cv.item && !cv.movedThisTick) {
        advanceConveyor(cv);
        if (cv.item && cv.progress >= 1) needsRingPass = true;
      }
    }
    if (needsRingPass) {
      for (let i = 0; i < orderedConvs.length; i++) {
        const cv = orderedConvs[i];
        if (cv.item && cv.progress >= 1) {
          cv.movedThisTick = false;
          advanceConveyor(cv);
        }
      }
    }
  },

  updatePlayer(dt, keys, baseSpd, maxCarry) {
    const s = Game.State.data;
    this.updateActor(dt, s.player, keys, baseSpd, maxCarry, s.upgrades, s.selectedHotbarSlot, true);
    if (s.player2 && s.player2.active && Game.Net) {
      const p2 = s.player2;
      const u2 = p2.upgrades || s.upgrades;
      const spd2 = 165 + ((u2.speed ? u2.speed.lvl : 1) - 1) * 28;
      const carry2 = u2.carry ? u2.carry.lvl : 1;
      this.updateActor(dt, p2, Game.Net.remoteKeys || {}, spd2, carry2, u2, p2.selectedHotbarSlot || 0, false);
    }
  },

  updateActor(dt, p, keys, baseSpd, maxCarry, upgSet, activeSlot, isLocalHost) {
    const s = Game.State.data;
    const q = s.quarry;
    const t = s.tower;
    const miningLvl = (upgSet && upgSet.mining) ? upgSet.mining.lvl : 1;
    let dx = 0;
    let dy = 0;

    if (keys['ArrowLeft'] || keys['a'] || keys['A']) dx -= 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) dx += 1;
    if (keys['ArrowUp'] || keys['w'] || keys['W']) dy -= 1;
    if (keys['ArrowDown'] || keys['s'] || keys['S']) dy += 1;

    if (dx !== 0 || dy !== 0) {
      if (isLocalHost) s.inspectedTarget = null;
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

    const isHandActive = activeSlot === 0;

    // 1. Steinbruch (Links): Baut automatisch Rohsteine ab, sobald der Igel vor dem Steinbruch steht
    if (p.wx < 155 && p.wy > 45) {
      if (q.rawStored < q.max) {
        const qUpgs = q.upgrades || { speed: 0, amount: 0 };
        const spdFactor = Game.Economy.getSpeedFactor(qUpgs.speed || 0);
        const yieldAmt = 1 + (qUpgs.amount || 0);
        q.progress += dt * (0.45 + miningLvl * 0.2) * spdFactor;
        if (q.progress >= 1) {
          q.progress = 0;
          q.rawStored = Math.min(q.max, q.rawStored + yieldAmt);
          this.spawnDust(75, p.wy, 15, '#90a4ae');
          Game.Audio.beep(200, 0.04, 'square');
        }
      }
      if (isHandActive) {
        while (p.carryItems.length < maxCarry && q.rawStored > 0) {
          q.rawStored--;
          p.carryItems.push({ kind: 'RAW' });
        }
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
        mState.progress += dt * (0.4 + miningLvl * 0.18) * spdFactor;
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
        activeCrusher.progress += dt * (0.45 + miningLvl * 0.2) * spdFactor;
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
        activeRefiner.progress += dt * (0.45 + miningLvl * 0.2) * spdFactor;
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
        activeMason.progress += dt * (0.5 + miningLvl * 0.2) * spdFactor;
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

    // 8. Platzierung in der Baugruppe erfolgt direkt per Button "PLATZIEREN" (Taste E) oder Klick auf das Baufeld
    p.placeProgress = 0;
    p.placeTargetIdx = -1;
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
