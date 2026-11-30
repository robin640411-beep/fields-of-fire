/* Chapter 13 Urban Operations (13.0–13.9.3) — Fields of Fire Deluxe 3rd Edition */
(() => {
'use strict';

const G = () => window.FOF;

const DIRS = {
  N: { dx: 0, dy: 1, opp: 'S', adj: ['E', 'W'], zh: '北街', en: 'North St' },
  E: { dx: 1, dy: 0, opp: 'W', adj: ['N', 'S'], zh: '東街', en: 'East St' },
  S: { dx: 0, dy: -1, opp: 'N', adj: ['E', 'W'], zh: '南街', en: 'South St' },
  W: { dx: -1, dy: 0, opp: 'E', adj: ['N', 'S'], zh: '西街', en: 'West St' }
};
const STREETS = ['N', 'E', 'S', 'W'];

const ARCHETYPES = {
  large: {
    kind: 'large',
    zh: '大型室內建築',
    en: 'Large Interior Building',
    streetCover: 1,
    zones: {
      B1: { zh: '大型建築室內', en: 'Main Hall', cover: 4, maxLevel: 2, singleStoryRoof: false }
    },
    internalConnected: false
  },
  complex: {
    kind: 'complex',
    zh: '複雜建築',
    en: 'Complex Building',
    streetCover: 1,
    zones: {
      B1: { zh: '建築一區', en: 'Bldg Sec 1', cover: 3, maxLevel: 2, singleStoryRoof: false },
      B2: { zh: '建築二區', en: 'Bldg Sec 2', cover: 3, maxLevel: 2, singleStoryRoof: false }
    },
    internalConnected: true
  },
  separate: {
    kind: 'separate',
    zh: '分離獨立建築',
    en: 'Separate Buildings',
    streetCover: 1,
    zones: {
      B1: { zh: '獨立建築甲', en: 'Detached Bldg A', cover: 2, maxLevel: 1, singleStoryRoof: true },
      B2: { zh: '獨立建築乙', en: 'Detached Bldg B', cover: 2, maxLevel: 1, singleStoryRoof: true }
    },
    internalConnected: false
  },
  compound: {
    kind: 'compound',
    zh: '圍院建築',
    en: 'Walled Compound',
    streetCover: 1,
    zones: {
      CY: { zh: '圍院庭院', en: 'Courtyard', cover: 2, maxLevel: 0, courtyard: true },
      B1: { zh: '圍院主建築', en: 'Compound Bldg', cover: 3, maxLevel: 1, singleStoryRoof: false }
    },
    internalConnected: false
  }
};

function makeUrban(kind = 'complex', opts = {}) {
  const base = ARCHETYPES[kind] || ARCHETYPES.complex;
  return {
    kind: base.kind,
    barricaded: !!opts.barricaded,
    breaches: [...(opts.breaches || [])],       // e.g. ['S', 'CY']
    connected: [...(opts.connected || [])],     // e.g. ['E'] or ['W'] (13.7 Connected Building edges)
    hasRoof: opts.hasRoof !== undefined ? !!opts.hasRoof : true,
    sectorSmoke: { ...(opts.sectorSmoke || {}) }, // key 'S:0' or 'B1:1' -> '煙霧' | '白磷'
    sectorMarks: { ...(opts.sectorMarks || {}) }  // key 'B1:0' -> ['友軍榴彈 −4', '集中火力', ...]
  };
}

function isUrban(cell) {
  return !!(cell && cell.urban && ARCHETYPES[cell.urban.kind]);
}

function specOf(cell) {
  return isUrban(cell) ? ARCHETYPES[cell.urban.kind] : null;
}

function isStreetZone(zone) {
  return STREETS.includes(zone);
}

function isBuildingZone(zone) {
  return zone === 'B1' || zone === 'B2';
}

function zoneKey(zone, level = 0) {
  return (zone || 'S') + ':' + Number(level || 0);
}

function ensureUnitZone(cell, u, fallbackZone = 'S') {
  if (!isUrban(cell) || !u || u.side === 'marker') return;
  if (!u.urbanZone) u.urbanZone = fallbackZone;
  if (!Number.isInteger(u.urbanLevel)) u.urbanLevel = 0;
}

function isRoofLevel(cell, zone, level) {
  const sp = specOf(cell);
  if (!sp || !isBuildingZone(zone)) return false;
  const z = sp.zones[zone];
  if (!z || !cell.urban.hasRoof) return false;
  if (z.singleStoryRoof) return level === 1;
  return level === 2;
}

function isUpperFloor(cell, zone, level) {
  const sp = specOf(cell);
  if (!sp || !isBuildingZone(zone)) return false;
  const z = sp.zones[zone];
  if (!z || z.singleStoryRoof) return false;
  return level === 1;
}

function maxLevelFor(cell, zone) {
  const sp = specOf(cell);
  if (!sp || isStreetZone(zone)) return 0;
  const z = sp.zones[zone];
  if (!z) return 0;
  if (!cell.urban.hasRoof) return z.singleStoryRoof ? 0 : Math.min(1, z.maxLevel);
  return z.maxLevel;
}

// 13.1 & 13.3 Cover value of a specific urban sector & floor
function sectorCover(cell, zone = 'S', level = 0) {
  const sp = specOf(cell);
  if (!sp) return Number((!cell?.faceDown && G().terrain(cell?.t)?.cover) || 0);
  if (isStreetZone(zone)) return sp.streetCover;
  const z = sp.zones[zone];
  if (!z) return sp.streetCover;
  // 13.3 Roof cover does NOT stack with building cover (+1 only)
  if (isRoofLevel(cell, zone, level)) return 1;
  return z.cover;
}

function levelLabel(cell, zone, level = 0) {
  if (!isBuildingZone(zone) || !level) return '';
  if (isRoofLevel(cell, zone, level)) return window.FOF_LANG === 'en' ? ' · Roof' : '・屋頂';
  return window.FOF_LANG === 'en' ? ' · Upper' : '・上層';
}

function zoneLabel(cell, zone = 'S', level = 0) {
  const en = window.FOF_LANG === 'en';
  const sp = specOf(cell);
  if (!sp) return '';
  let base = '';
  if (isStreetZone(zone)) base = en ? DIRS[zone].en : DIRS[zone].zh;
  else base = en ? (sp.zones[zone]?.en || zone) : (sp.zones[zone]?.zh || zone);
  const cov = sectorCover(cell, zone, level);
  return base + levelLabel(cell, zone, level) + ' (+' + cov + ')';
}

function cardSummary(cell) {
  const sp = specOf(cell);
  if (!sp) return '';
  const u = cell.urban;
  const parts = [sp.zh];
  if (u.barricaded) parts.push('路障(13.5)');
  if (u.breaches?.length) parts.push('突破口:' + u.breaches.map(z => DIRS[z]?.zh || (z === 'CY' ? '庭院' : z)).join('/'));
  if (u.connected?.length) parts.push('相連:' + u.connected.map(d => DIRS[d]?.zh?.slice(0, 1) || d).join('/'));
  return parts.join('・');
}

// 13.1 Streets and Courtyards count as "NOT in cover" for HQ command draws (4.1.2A) and Enemy Activity Checks (8.6.2)!
function inCoverForCmdOrAi(cell, u) {
  if (!isUrban(cell)) return !!u?.covered;
  ensureUnitZone(cell, u);
  return isBuildingZone(u.urbanZone) && !isRoofLevel(cell, u.urbanZone, u.urbanLevel);
}

// 13.2.3 Each sector acts like an individual cover marker for visual/verbal communication
function sameUrbanComms(cell, a, b) {
  if (!isUrban(cell)) return true;
  ensureUnitZone(cell, a);
  ensureUnitZone(cell, b);
  return a.urbanZone === b.urbanZone && (a.urbanLevel || 0) === (b.urbanLevel || 0);
}

function dirBetween(fromCell, toCell) {
  const dx = toCell.x - fromCell.x, dy = toCell.y - fromCell.y;
  if (dx === 0 && dy === 1) return 'N';
  if (dx === 1 && dy === 0) return 'E';
  if (dx === 0 && dy === -1) return 'S';
  if (dx === -1 && dy === 0) return 'W';
  return null;
}

function areConnectedBuildings(a, b) {
  if (!isUrban(a) || !isUrban(b)) return false;
  const d = dirBetween(a, b);
  if (!d) return false;
  return !!(a.urban.connected?.includes(d) || b.urban.connected?.includes(DIRS[d].opp));
}

function hasCardSmoke(cell) {
  if (!cell) return false;
  if ((cell.marks || []).some(m => /煙霧|煙幕|白磷|WP|CS\s*氣體|燃燒殘骸/i.test(m) && !/[紅綠黃紫]色煙霧/.test(m))) return true;
  if (cell.urban?.sectorSmoke && Object.keys(cell.urban.sectorSmoke).length > 0) return true;
  return false;
}

function hasSectorSmoke(cell, zone, level = 0) {
  if (!isUrban(cell)) return G().smokeModAt(null, cell) > 0;
  const sm = cell.urban.sectorSmoke || {};
  // 13.9.3 Street smoke rises through ALL elevations! Building smoke stays only in its exact sector & floor!
  if (isStreetZone(zone)) return !!sm[zoneKey(zone, 0)];
  return !!sm[zoneKey(zone, level)];
}

// 13.2.2 Conditions required to enter a Building sector from outside (or another sector)
function buildingEntryBlockReason(s, cell, targetZone, u, viaZone = null, internalMove = false) {
  if (!isUrban(cell) || !isBuildingZone(targetZone)) return null;
  if (window.FOF_COUNTERS?.isVehicle?.(s, u) || window.FOF_AT?.isGroundVehicle?.(s, u)) {
    return '依規則 (13.2.2)，車輛只能進入或穿越街道區域，不可進入建築或庭院！';
  }
  // 13.5 Barricade blocks external entry unless entering through a Breach on viaZone (internal moves ignore barricades!)
  if (!internalMove && cell.urban.barricaded) {
    const breached = viaZone && (cell.urban.breaches || []).includes(viaZone);
    if (!breached) {
      return '依規則 (13.5)，此建築設有路障，必須先在所在外部區域開闢突破口（13.6）才能進入！';
    }
  }
  // 13.2.2 Occupancy / Suppression check
  const unitsHere = G().unitsAt(s, cell).filter(x => !x.casualty && x.side !== 'marker');
  unitsHere.forEach(x => ensureUnitZone(cell, x));
  const friendInZone = unitsHere.some(x => x.side === u.side && x.urbanZone === targetZone);
  if (friendInZone) return null;
  const enemiesInZone = unitsHere.filter(x => x.side !== u.side && x.urbanZone === targetZone);
  const hasPc = !!cell.pc && u.side === 'friendly';
  if (!enemiesInZone.length && !hasPc) return null; // Unoccupied and no PC
  // Occupied by enemy or card has PC: allowed ONLY if enemy under Grenade VOF, ALL enemies in sector Pinned, or Smoke/WP/CS anywhere on card!
  const secMarks = cell.urban.sectorMarks?.[zoneKey(targetZone, 0)] || [];
  const underGrenade = secMarks.some(m => /榴彈/.test(m)) || (cell.marks || []).some(m => /友軍榴彈|致命榴彈/.test(m));
  const allPinned = enemiesInZone.length > 0 && enemiesInZone.every(e => e.pinned) && !hasPc;
  const anySmoke = hasCardSmoke(cell);
  if (underGrenade || allPinned || anySmoke) return null;
  return '依規則 (13.2.2)，目標建築區有未受壓制敵軍或 PC 標記，須先施加榴彈攻擊、壓制全部敵軍或施放煙霧／白磷後才能衝入！';
}

// 13.2.1, 13.6, 13.7 Legal entry sectors when moving from fromCell onto urban toCell
function entryOptions(s, fromCell, toCell, u) {
  if (!isUrban(toCell)) return [{ zone: null, level: 0, expose: true, label: G().nameAt(toCell) }];
  const isVeh = !!(window.FOF_COUNTERS?.isVehicle?.(s, u) || window.FOF_AT?.isGroundVehicle?.(s, u));
  const dx = toCell.x - fromCell.x, dy = toCell.y - fromCell.y;
  const opts = [];
  const facingStreets = [];
  if (dy > 0) facingStreets.push('S');
  else if (dy < 0) facingStreets.push('N');
  if (dx > 0) facingStreets.push('W');
  else if (dx < 0) facingStreets.push('E');
  if (!facingStreets.length) facingStreets.push('S');

  // 13.7 Connected Building interior crossing (does NOT expose!)
  if (!isVeh && isUrban(fromCell) && areConnectedBuildings(fromCell, toCell)) {
    ensureUnitZone(fromCell, u);
    if (isBuildingZone(u.urbanZone) && (u.urbanLevel || 0) <= 1) {
      const sp = specOf(toCell);
      for (const bz of Object.keys(sp.zones).filter(isBuildingZone)) {
        if ((u.urbanLevel || 0) <= maxLevelFor(toCell, bz) && !isRoofLevel(toCell, bz, u.urbanLevel || 0)) {
          if (!buildingEntryBlockReason(s, toCell, bz, u, null, true)) {
            opts.push({
              zone: bz,
              level: u.urbanLevel || 0,
              expose: false,
              connectedMove: true,
              label: zoneLabel(toCell, bz, u.urbanLevel || 0) + '（13.7 相連建築穿越・不暴露）'
            });
          }
        }
      }
    }
  }

  // Normal nearest street(s) (13.2.1; skip if orthogonal edge is a Connected Building wall with no street!)
  const orthoDir = dirBetween(fromCell, toCell);
  const blockedNoStreet = orthoDir && areConnectedBuildings(fromCell, toCell);
  if (!blockedNoStreet) {
    for (const st of facingStreets) {
      opts.push({ zone: st, level: 0, expose: true, label: zoneLabel(toCell, st, 0) });
      // 13.6 Direct entry from adjacent card through a Breach on non-Compound urban card (ignores street VOF!)
      if (!isVeh && toCell.urban.kind !== 'compound' && (toCell.urban.breaches || []).includes(st)) {
        for (const bz of Object.keys(specOf(toCell).zones).filter(isBuildingZone)) {
          if (!buildingEntryBlockReason(s, toCell, bz, u, st, false)) {
            opts.push({
              zone: bz,
              level: 0,
              expose: true,
              ignoreStreetVof: true,
              label: zoneLabel(toCell, bz, 0) + '（13.6 經突破口直入建築・忽略街道火力）'
            });
          }
        }
      }
    }
  } else if (isUrban(fromCell) && isStreetZone(u.urbanZone)) {
    // 13.7 Moving along street across connected T-intersection
    opts.push({ zone: u.urbanZone, level: 0, expose: true, label: zoneLabel(toCell, u.urbanZone, 0) + '（13.7 相連建築沿街移動）' });
  }
  return opts;
}

// 13.2.1–13.4.1 All legal 1-pt intra-card moves (4.2.2f) for unit u on urban cell
function intraMovesFor(s, cell, u) {
  if (!isUrban(cell) || !u || u.casualty) return [];
  if (u.pinned || u.minePinned) return [];
  if (u.urbanStoppedTurn === s.turn) return []; // 13.2.5 Stopped upon entering new VOF!
  ensureUnitZone(cell, u);
  const isVeh = !!(window.FOF_COUNTERS?.isVehicle?.(s, u) || window.FOF_AT?.isGroundVehicle?.(s, u));
  const sp = specOf(cell);
  const curZ = u.urbanZone, curL = u.urbanLevel || 0;
  const moves = [];

  if (isStreetZone(curZ)) {
    // Adjacent streets (never opposite street directly in 1 action per 13.2.1)
    for (const adjSt of DIRS[curZ].adj) {
      moves.push({ zone: adjSt, level: 0, label: '繞行至' + zoneLabel(cell, adjSt, 0) });
    }
    if (!isVeh) {
      if (sp.kind === 'compound') {
        // 13.4.1 Street -> Courtyard via Breach OR Scaling Wall (unexposed only!)
        const hasBreach = (cell.urban.breaches || []).includes(curZ);
        if (hasBreach) {
          moves.push({ zone: 'CY', level: 0, label: '穿過外牆突破口進入' + zoneLabel(cell, 'CY', 0) + '（13.4.1i）' });
        } else if (!u.exposed) {
          moves.push({ zone: 'CY', level: 0, label: '翻牆進入' + zoneLabel(cell, 'CY', 0) + '（13.4.1ii・限未暴露）' });
        }
      } else {
        // Street -> Building ground floor (13.2.2)
        for (const bz of Object.keys(sp.zones).filter(isBuildingZone)) {
          const blk = buildingEntryBlockReason(s, cell, bz, u, curZ, false);
          if (!blk) moves.push({ zone: bz, level: 0, label: '進入' + zoneLabel(cell, bz, 0) + '（13.2.2）' });
          else moves.push({ zone: bz, level: 0, blocked: blk, label: '進入' + zoneLabel(cell, bz, 0) });
        }
      }
    }
  } else if (curZ === 'CY') {
    // Courtyard -> Street or Compound Building B1
    for (const st of STREETS) {
      const hasBreach = (cell.urban.breaches || []).includes(st);
      if (hasBreach || !u.exposed) {
        moves.push({ zone: st, level: 0, label: (hasBreach ? '經突破口退至' : '翻牆退至') + zoneLabel(cell, st, 0) });
      }
    }
    const blk = buildingEntryBlockReason(s, cell, 'B1', u, 'CY', false);
    if (!blk) moves.push({ zone: 'B1', level: 0, label: '由庭院進入' + zoneLabel(cell, 'B1', 0) + '（13.4.1）' });
    else moves.push({ zone: 'B1', level: 0, blocked: blk, label: '由庭院進入' + zoneLabel(cell, 'B1', 0) });
  } else if (isBuildingZone(curZ)) {
    // Ground floor exits & horizontal interior moves
    if (curL === 0) {
      if (sp.kind === 'compound') {
        moves.push({ zone: 'CY', level: 0, label: '走出至' + zoneLabel(cell, 'CY', 0) });
      } else {
        for (const st of STREETS) {
          // If barricaded, exiting to street requires breach or non-barricaded? 13.5 says barricade prevents entry FROM outside; exiting to street is allowed!
          if (cell.urban.connected?.includes(st)) continue; // 13.7 No street on connected edge
          moves.push({ zone: st, level: 0, label: '走出建築至' + zoneLabel(cell, st, 0) + '（13.2.1）' });
        }
      }
    }
    // 13.2.2 & 13.3 Complex building direct sector-to-sector move at Ground (0) or Upper Floor (1) (NEVER diagonal floor+sector!)
    if (sp.internalConnected && (curL === 0 || isUpperFloor(cell, curZ, curL))) {
      const otherB = curZ === 'B1' ? 'B2' : 'B1';
      const blk = buildingEntryBlockReason(s, cell, otherB, u, curZ, true);
      if (!blk) moves.push({ zone: otherB, level: curL, label: '室內移至' + zoneLabel(cell, otherB, curL) + '（13.2.2 / 13.3）' });
      else moves.push({ zone: otherB, level: curL, blocked: blk, label: '室內移至' + zoneLabel(cell, otherB, curL) });
    }
    // 13.3 Vertical movement within the SAME building sector
    const maxL = maxLevelFor(cell, curZ);
    if (curL < maxL) {
      moves.push({ zone: curZ, level: curL + 1, label: '上樓至' + zoneLabel(cell, curZ, curL + 1) + '（13.3）' });
    }
    if (curL > 0) {
      moves.push({ zone: curZ, level: curL - 1, label: '下樓至' + zoneLabel(cell, curZ, curL - 1) + '（13.3）' });
    }
  }
  return moves;
}

// 13.4.2, 13.7, 13.8.2, 13.9.3 Urban Line of Sight between two specific positions
function canUrbanLos(s, fromCell, fromZone, fromLevel, toCell, toZone, toLevel) {
  if (!fromCell || !toCell || toCell.faceDown) return false;
  // 13.9.3 Cannot trace LOS OUT of a smoked sector! (Can trace LOS INTO a smoked sector!)
  if (isUrban(fromCell) && hasSectorSmoke(fromCell, fromZone, fromLevel)) return false;

  if (G().same(fromCell, toCell)) {
    if (!isUrban(fromCell)) return true;
    if (fromZone === toZone && fromLevel === toLevel) return true;
    // Opposite streets blocked by central building (13.8.2)
    if (isStreetZone(fromZone) && isStreetZone(toZone) && DIRS[fromZone].opp === toZone) return false;
    // 13.4.2 Compound outer wall blocks ground-level Street <-> Courtyard / Building unless breached
    if (fromCell.urban.kind === 'compound') {
      const streetSide = isStreetZone(fromZone) ? fromZone : isStreetZone(toZone) ? toZone : null;
      const otherZone = streetSide === fromZone ? toZone : fromZone;
      const otherLevel = streetSide === fromZone ? toLevel : fromLevel;
      if (streetSide && (otherZone === 'CY' || (otherZone === 'B1' && otherLevel === 0))) {
        if (!(fromCell.urban.breaches || []).includes(streetSide)) return false;
      }
    }
    // 13.9.3 Street smoke blocks LOS crossing that street into/out of its card's building
    if (isStreetZone(fromZone) && isBuildingZone(toZone) && hasSectorSmoke(fromCell, fromZone, 0)) return false;
    if (isBuildingZone(fromZone) && isStreetZone(toZone) && hasSectorSmoke(fromCell, toZone, 0)) return false;
    return true;
  }

  const dist = Math.max(Math.abs(fromCell.x - toCell.x), Math.abs(fromCell.y - toCell.y));
  if (dist > 3) return false;
  const dx = toCell.x - fromCell.x, dy = toCell.y - fromCell.y;

  // 13.7 Connected buildings have mutual LOS across all building sectors
  if (isUrban(fromCell) && isUrban(toCell) && areConnectedBuildings(fromCell, toCell) && isBuildingZone(fromZone) && isBuildingZone(toZone)) {
    return true;
  }

  // 13.8.2 Central building blocks Street LOS toward the opposite side of its own card!
  if (isUrban(fromCell) && isStreetZone(fromZone)) {
    if (fromZone === 'S' && dy > 0) return false;
    if (fromZone === 'N' && dy < 0) return false;
    if (fromZone === 'W' && dx > 0) return false;
    if (fromZone === 'E' && dx < 0) return false;
  }
  if (isUrban(toCell) && isStreetZone(toZone)) {
    if (toZone === 'S' && dy < 0) return false;
    if (toZone === 'N' && dy > 0) return false;
    if (toZone === 'W' && dx < 0) return false;
    if (toZone === 'E' && dx > 0) return false;
  }

  // 13.4.2 Intact Walled Compound blocks external ground-level direct LOS into CY or ground B1
  if (isUrban(toCell) && toCell.urban.kind === 'compound' && (toZone === 'CY' || (toZone === 'B1' && toLevel === 0))) {
    const entrySt = dy > 0 ? 'S' : dy < 0 ? 'N' : dx > 0 ? 'W' : 'E';
    if (!(toCell.urban.breaches || []).includes(entrySt) && (fromLevel || 0) < 1) return false;
  }
  if (isUrban(fromCell) && fromCell.urban.kind === 'compound' && (fromZone === 'CY' || (fromZone === 'B1' && fromLevel === 0))) {
    const exitSt = dy > 0 ? 'N' : dy < 0 ? 'S' : dx > 0 ? 'E' : 'W';
    if (!(fromCell.urban.breaches || []).includes(exitSt) && (toLevel || 0) < 1) return false;
  }

  // 13.9.3 Street smoke blocks all elevations between that street's building and external cards across that street (including diagonals!)
  if (isUrban(fromCell) && isBuildingZone(fromZone)) {
    const crossed = [];
    if (dy > 0) crossed.push('N'); else if (dy < 0) crossed.push('S');
    if (dx > 0) crossed.push('E'); else if (dx < 0) crossed.push('W');
    if (crossed.some(st => hasSectorSmoke(fromCell, st, 0))) return false;
  }
  if (isUrban(toCell) && isBuildingZone(toZone)) {
    const crossed = [];
    if (dy > 0) crossed.push('S'); else if (dy < 0) crossed.push('N');
    if (dx > 0) crossed.push('W'); else if (dx < 0) crossed.push('E');
    if (crossed.some(st => hasSectorSmoke(toCell, st, 0))) return false;
  }
  return true;
}

// Hook for engine.js G.canSeeInVis(s, fromCell, toCell, observerUnit)
function canSeeCells(s, fromCell, toCell, observerUnit = null) {
  if (!isUrban(fromCell) && !isUrban(toCell)) return true;
  const fz = isUrban(fromCell) ? (observerUnit?.urbanZone || 'B1') : null;
  const fl = isUrban(fromCell) ? (observerUnit?.urbanLevel || 0) : 0;
  if (!isUrban(toCell)) return canUrbanLos(s, fromCell, fz, fl, toCell, null, 0);
  // Can observer see ANY enemy-occupied sector (or any sector if checking general card LOS) on toCell?
  const enemies = G().unitsAt(s, toCell).filter(e => e.side === 'enemy' && !e.casualty);
  if (enemies.length && (!observerUnit || observerUnit.side === 'friendly')) {
    enemies.forEach(e => ensureUnitZone(toCell, e, 'B1'));
    return enemies.some(e => canUrbanLos(s, fromCell, fz, fl, toCell, e.urbanZone, e.urbanLevel || 0));
  }
  const friends = G().unitsAt(s, toCell).filter(f => f.side === 'friendly' && !f.casualty);
  if (friends.length && observerUnit?.side === 'enemy') {
    friends.forEach(f => ensureUnitZone(toCell, f, 'S'));
    return friends.some(f => canUrbanLos(s, fromCell, fz, fl, toCell, f.urbanZone, f.urbanLevel || 0));
  }
  return STREETS.some(st => canUrbanLos(s, fromCell, fz, fl, toCell, st, 0)) ||
    Object.keys(specOf(toCell).zones).some(bz => canUrbanLos(s, fromCell, fz, fl, toCell, bz, 0));
}

// 13.2.5 Check whether unit u is currently under VOF at (cell, zone, level)
function isUnitUnderVof(s, cell, u) {
  if (!cell || !u) return false;
  if ((cell.marks || []).some(m => /^(?:VOF\s|來襲|地雷命中|詭雷|友軍榴彈|敵軍榴彈|致命榴彈)/.test(m))) return true;
  if (!isUrban(cell)) {
    return G().unitsAt(s, cell).some(e => e.side !== u.side && e.side !== 'marker' && !e.casualty && !cell.marks.includes('未發現'));
  }
  ensureUnitZone(cell, u);
  const k = zoneKey(u.urbanZone, u.urbanLevel || 0);
  if ((cell.urban.sectorMarks?.[k] || []).some(m => /榴彈|VOF/.test(m))) return true;
  const opps = G().unitsAt(s, cell).filter(e => e.side !== u.side && e.side !== 'marker' && !e.casualty && !cell.marks.includes('未發現'));
  for (const e of opps) {
    ensureUnitZone(cell, e, 'B1');
    // 13.8.1(1) & (2): If enemy shares sector with a friendly unit, its fire stays in that sector; otherwise hits all LOS sectors!
    const sameWithEnemy = G().unitsAt(s, cell).some(x => x.side === u.side && !x.casualty && x.urbanZone === e.urbanZone && (x.urbanLevel || 0) === (e.urbanLevel || 0));
    if (sameWithEnemy) {
      if (e.urbanZone === u.urbanZone && (e.urbanLevel || 0) === (u.urbanLevel || 0)) return true;
    } else if (canUrbanLos(s, cell, e.urbanZone, e.urbanLevel || 0, cell, u.urbanZone, u.urbanLevel || 0)) {
      return true;
    }
  }
  return false;
}

// 13.9 Official Hand Grenade & Pyrotechnics Legal Target Table (p. 91)
function posCategory(cell, zone, level) {
  if (isStreetZone(zone)) return 'street';
  if (zone === 'CY') return 'courtyard';
  if (isRoofLevel(cell, zone, level)) {
    const z = specOf(cell)?.zones?.[zone];
    return z?.singleStoryRoof ? 'roof1' : 'roofMulti';
  }
  if (level >= 1) return 'upper';
  return 'ground';
}

function canThrowUrban(fromCell, fromZone, fromLevel, toCell, toZone, toLevel) {
  if (!isUrban(fromCell)) return false;
  const src = posCategory(fromCell, fromZone, fromLevel);
  const sameCard = G().same(fromCell, toCell);
  if (!sameCard) {
    // Adjacent card targets:
    // 1) Adjacent street across shared block edge (13.9.1: Street, 1-Story Roof, or Multi-Story Roof -> Adjacent Street!)
    const d = dirBetween(fromCell, toCell);
    if (!d) return false;
    if (isUrban(toCell) && toZone === DIRS[d].opp && toLevel === 0) {
      if ((src === 'street' && fromZone === d) || src === 'roof1' || src === 'roofMulti') return true;
    }
    // 2) Connected Building same-level interior (13.9.2: Ground -> Ground, Upper -> Upper)
    if (isUrban(toCell) && areConnectedBuildings(fromCell, toCell) && isBuildingZone(fromZone) && isBuildingZone(toZone)) {
      if (src === 'ground' && posCategory(toCell, toZone, toLevel) === 'ground') return true;
      if (src === 'upper' && posCategory(toCell, toZone, toLevel) === 'upper') return true;
    }
    return false;
  }
  const dst = posCategory(toCell, toZone, toLevel);
  if (src === 'street') return ['street', 'ground', 'roof1', 'courtyard'].includes(dst);
  if (src === 'ground') {
    if (dst === 'upper') return fromZone === toZone; // 13.9.2 Up/down 1 floor only in SAME sector!
    return ['street', 'ground', 'roof1', 'courtyard'].includes(dst);
  }
  if (src === 'roof1') return ['street', 'ground', 'roof1', 'courtyard'].includes(dst);
  if (src === 'upper') {
    if (dst === 'ground' || dst === 'roofMulti') return fromZone === toZone; // 13.9.2 Same sector up/down 1 floor
    return ['street', 'upper', 'courtyard'].includes(dst);
  }
  if (src === 'roofMulti') {
    if (dst === 'upper') return fromZone === toZone;
    return ['street', 'roofMulti', 'courtyard'].includes(dst);
  }
  if (src === 'courtyard') return ['street', 'ground', 'roof1', 'courtyard'].includes(dst);
  return false;
}

function legalGrenadeOrPyroTargets(s, u, forSmoke = false) {
  const fromCell = G().at(s, u);
  if (!isUrban(fromCell) || !u) return [];
  ensureUnitZone(fromCell, u);
  const fz = u.urbanZone, fl = u.urbanLevel || 0;
  const targets = [];

  const consider = (tc, tz, tl, prefix = '') => {
    if (!canThrowUrban(fromCell, fz, fl, tc, tz, tl)) return;
    if (!forSmoke) {
      // 13.9 Note: Hand grenade attack still requires LOS to spotted enemy in that sector!
      if (tc.marks?.includes('未發現')) return;
      if (!canUrbanLos(s, fromCell, fz, fl, tc, tz, tl)) return;
      const enemies = G().unitsAt(s, tc).filter(e => e.side === 'enemy' && !e.casualty);
      enemies.forEach(e => ensureUnitZone(tc, e, 'B1'));
      if (!enemies.some(e => e.urbanZone === tz && (e.urbanLevel || 0) === tl)) return;
    }
    targets.push({
      cell: tc,
      zone: tz,
      level: tl,
      label: (prefix ? prefix + ' ' : '') + G().nameAt(tc) + '・' + zoneLabel(tc, tz, tl)
    });
  };

  const sp = specOf(fromCell);
  for (const st of STREETS) {
    if (fromCell.urban.connected?.includes(st)) continue;
    consider(fromCell, st, 0);
  }
  for (const z of Object.keys(sp.zones)) {
    const maxL = maxLevelFor(fromCell, z);
    for (let lv = 0; lv <= maxL; lv++) consider(fromCell, z, lv);
  }
  // Check orthogonally adjacent urban cards (for Adjacent Street & Connected Buildings)
  for (const d of STREETS) {
    const adj = G().at(s, { x: fromCell.x + DIRS[d].dx, y: fromCell.y + DIRS[d].dy });
    if (!isUrban(adj)) continue;
    consider(adj, DIRS[d].opp, 0, '鄰牌對街');
    if (areConnectedBuildings(fromCell, adj)) {
      for (const bz of Object.keys(specOf(adj).zones).filter(isBuildingZone)) {
        const maxL = maxLevelFor(adj, bz);
        for (let lv = 0; lv <= maxL; lv++) consider(adj, bz, lv, '相連建築');
      }
    }
  }
  return targets;
}

// 13.6.1 & 13.6.2 Breaching Barricaded Buildings or Walled Compounds
function applyBreachHitEffects(s, targetCell, hitUnits, label) {
  const notes = [];
  for (const e of hitUnits) {
    const card = G().draw(s, 1, label + '命中效果 ' + e.name + '（13.6.1 / 6.4.3）')[0];
    const grade = e.experience === 'veteran' ? 'veteran' : e.experience === 'green' ? 'green' : 'line';
    const raw = (card?.hitEffect?.[grade] || card?.hit?.[grade] || 'C').toUpperCase();
    const letters = raw.split('').slice(0, Math.max(1, e.steps || 1));
    let lost = 0, lastLat = '';
    for (const ch of letters) {
      if (ch === 'C') lost++;
      else if (ch === 'P') { lost++; lastLat = 'paralyzed'; }
      else if (ch === 'L') { lost++; lastLat = 'litter'; }
    }
    e.steps = Math.max(0, (e.steps || 1) - lost);
    e.pinned = true;
    if (e.steps <= 0) {
      if (lastLat) {
        e.steps = 1; e.latType = lastLat;
        e.name = e.name.replace(/（(?:癱瘓組|擔架組)）$/, '') + '（' + (lastLat === 'paralyzed' ? '癱瘓組' : '擔架組') + '）';
        notes.push(e.name + ' 遭爆破震懾（' + raw + '）');
      } else {
        e.casualty = true; e.awaitCapture = true;
        notes.push(e.name + ' 遭爆破消滅（' + raw + '）');
      }
    } else {
      notes.push(e.name + ' 遭爆破命中剩 ' + e.steps + ' 階並受壓制（' + raw + '）');
    }
  }
  return notes;
}

function resolveDemoBreach(s, u, expDrawMod = 0, bonusDraws = 0) {
  const cell = G().at(s, u);
  if (!isUrban(cell)) return null;
  ensureUnitZone(cell, u);
  const uz = u.urbanZone;
  if (!isStreetZone(uz) && uz !== 'CY') return { error: '依規則 (13.6.1)，須位於建築外部區域（街道或圍院庭院）才能對建築／外牆安放爆破包開闢突破口。' };
  const underVof = isUnitUnderVof(s, cell, u);
  let success = !underVof;
  const notes = [];
  if (underVof) {
    const draws = Math.max(1, 2 + expDrawMod + bonusDraws);
    const cards = G().draw(s, draws, '火力量下投擲爆破包開突破口 ' + u.name + '（13.6.1 / 7.13）');
    success = cards.some(x => x.grenade);
    if (!success) {
      if (!cell.marks.includes('爆破未命中')) cell.marks.push('爆破未命中');
      return { ok: false, log: u.name + ' 於火力量下嘗試投擲爆破包開闢突破口未命中，放置「爆破未命中（全牌 −2，7.13 / 13.8.1）」！' };
    }
    notes.push(u.name + ' 抽 ' + draws + ' 張成功投擲爆破包');
  } else {
    notes.push(u.name + ' 於無火力量掩護下自動安放爆破包');
  }
  cell.urban.breaches = [...new Set([...(cell.urban.breaches || []), uz])];
  const allEnemies = G().unitsAt(s, cell).filter(e => e.side === 'enemy' && !e.casualty);
  allEnemies.forEach(e => ensureUnitZone(cell, e, 'B1'));
  // 13.6.1 Compound outer wall breach hits ONLY Courtyard enemies; Building breach randomly selects 1 building sector and hits ALL enemies in it!
  if (cell.urban.kind === 'compound' && isStreetZone(uz)) {
    const cyEnemies = allEnemies.filter(e => e.urbanZone === 'CY');
    notes.push('於 ' + G().nameAt(cell) + ' ' + zoneLabel(cell, uz, 0) + ' 炸開圍院外牆突破口（13.6.1）');
    if (cyEnemies.length) notes.push(...applyBreachHitEffects(s, cell, cyEnemies, '外牆爆破'));
  } else {
    const bZones = Object.keys(specOf(cell).zones).filter(isBuildingZone);
    const pickedB = G().shuffle(bZones)[0];
    const bEnemies = allEnemies.filter(e => e.urbanZone === pickedB && (e.urbanLevel || 0) === 0);
    notes.push('於 ' + G().nameAt(cell) + ' 經 ' + zoneLabel(cell, uz, 0) + ' 炸開建築突破口（13.6.1，波及 ' + zoneLabel(cell, pickedB, 0) + '）');
    if (bEnemies.length) notes.push(...applyBreachHitEffects(s, cell, bEnemies, '建築爆破'));
  }
  return { ok: true, log: notes.join('；') + '！' };
}

function resolveHeavyWeaponBreach(s, u, targetCell, viaZone, expDrawMod = 0, bonusDraws = 0) {
  if (!isUrban(targetCell)) return null;
  const draws = Math.max(1, 2 + expDrawMod + bonusDraws);
  const cards = G().draw(s, draws, u.name + ' 重武器破障射擊 ' + G().nameAt(targetCell) + '（13.6.2）');
  if (cards.some(c => c.grenade || c.spot)) {
    targetCell.urban.breaches = [...new Set([...(targetCell.urban.breaches || []), viaZone])];
    return { ok: true, log: u.name + ' 依規則 (13.6.2) 抽 ' + draws + ' 張成功轟開 ' + G().nameAt(targetCell) + '（' + zoneLabel(targetCell, viaZone, 0) + '）突破口！' };
  }
  return { ok: false, log: u.name + ' 依規則 (13.6.2) 抽 ' + draws + ' 張嘗試破障射擊未果。' };
}

// 13.8.1, 13.3, 13.4.2 Urban Mutual Combat Resolution on an Urban Card
function resolveUrbanCombatCell(s, c, helpers) {
  const { weaponFireBlockReason, consumeAmmo, applyHitEffect } = helpers;
  const AT = window.FOF_AT;
  const all = G().unitsAt(s, c).filter(u => !u.casualty && u.side !== 'marker' && !AT?.isVehicleOrAircraft?.(s, u));
  all.forEach(u => ensureUnitZone(c, u, u.side === 'enemy' ? 'B1' : 'S'));
  const friends = all.filter(u => u.side === 'friendly');
  const enemies = all.filter(u => u.side === 'enemy');
  const unspottedE = c.marks.includes('未發現') && enemies.length > 0;
  const summary = [];

  // 13.1 & 7.14 Flamethrower in urban card: resolves against targeted Building sector only (never Streets/Courtyards!)
  const flameB = c.urban.flameTargetZone;
  if (flameB && isBuildingZone(flameB)) {
    delete c.urban.flameTargetZone;
    for (const e of enemies.filter(x => x.urbanZone === flameB && (x.urbanLevel || 0) === 0)) {
      summary.push(applyHitEffect(e, '城鎮火焰噴射器（13.1 / 7.14）'));
      if (!e.casualty) e.exposed = true;
    }
  }

  const unitBaseVof = a => {
    if (a.pinned || weaponFireBlockReason(a, c, true)) return null;
    if (/彈藥耗盡/.test(a.condition || '')) return 0;
    const tag = (a.name || '') + (a.id || '');
    if (/迫砲|戰車|反戰車|高射砲|75mm|mortar|tank/i.test(tag)) return -3;
    if (/機槍|HMG|LMG|mg|突擊|M16|AK|SMG/i.test(tag)) return -1;
    return 0;
  };

  // Snapshot shooters before hits (6.4.1 Simultaneous Combat)
  const snapshotShooters = side => {
    const shooters = all.filter(u => u.side === side);
    const opps = all.filter(u => u.side !== side);
    return shooters.map(sh => {
      const baseV = unitBaseVof(sh);
      const sharedHere = opps.some(o => o.urbanZone === sh.urbanZone && (o.urbanLevel || 0) === (sh.urbanLevel || 0));
      return { sh, baseV, zone: sh.urbanZone, level: sh.urbanLevel || 0, sharedHere };
    });
  };
  const fSnap = snapshotShooters('friendly');
  const eSnap = snapshotShooters('enemy');

  // Whole-card Incoming / Off-map VOF
  const incomingVals = [];
  for (const m of c.marks || []) {
    if (/來襲\s*[−-](\d+)/.test(m)) incomingVals.push(-Number(RegExp.$1));
    else if (/來襲砲火/.test(m)) incomingVals.push(-4);
    else if (/間接迫砲\s*[−-]3/.test(m)) incomingVals.push(-3);
  }
  const bestIncoming = incomingVals.length ? Math.min(...incomingVals) : null;

  const evalTarget = (target, attackerSnap, forEnemy) => {
    const tz = target.urbanZone, tl = target.urbanLevel || 0;
    const tk = zoneKey(tz, tl);
    const secMarks = c.urban.sectorMarks?.[tk] || [];
    const candidates = [];
    let hitByHeavyOrIncoming = false;

    if (bestIncoming !== null && (forEnemy || c.marks.some(m => /來襲/.test(m)))) {
      candidates.push(bestIncoming);
      hitByHeavyOrIncoming = true;
    }
    // Sector-specific Grenade VOF (13.8.1(3), ignores visibility 9.0)
    for (const m of [...secMarks, ...(c.marks || [])]) {
      if (forEnemy && /致命榴彈/.test(m)) candidates.push(-8);
      else if (forEnemy && /友軍榴彈\s*[−-](\d+)/.test(m)) candidates.push(-Number(RegExp.$1));
      else if (!forEnemy && /敵軍榴彈\s*[−-](\d+)/.test(m)) candidates.push(-Number(RegExp.$1));
    }
    // External card VOF marks
    const baseVis = G().effectiveVisFor(s, c, null, 0, c) + (hasSectorSmoke(c, tz, tl) ? 1 : 0);
    for (const m of c.marks || []) {
      if (/VOF\s+H/i.test(m)) { candidates.push(-3 + baseVis); hitByHeavyOrIncoming = true; }
      else if (/VOF\s+A/i.test(m)) candidates.push(-1 + baseVis);
      else if (/VOF\s+S\b/i.test(m)) candidates.push(0 + baseVis);
    }
    // Point-blank Urban Shooters (13.8.1(1) & (2))
    let autoUpperCyConc = false;
    for (const item of attackerSnap) {
      if (item.baseV === null) continue;
      const inSameSector = item.zone === tz && item.level === tl;
      if (item.sharedHere && !inSameSector) continue; // 13.8.1(1) Engaged in own sector -> fires ONLY in own sector!
      if (!inSameSector && !canUrbanLos(s, c, item.zone, item.level, c, tz, tl)) continue; // 13.8.1(2) Needs urban LOS!
      const vis = G().effectiveVisFor(s, c, item.sh, 0, c) + (hasSectorSmoke(c, tz, tl) ? 1 : 0);
      candidates.push(item.baseV + vis);
      if (item.baseV <= -3) hitByHeavyOrIncoming = true;
      // 13.4.2 Compound Upper Floor firing down into Courtyard automatically applies Concentrate Fire!
      if (c.urban.kind === 'compound' && item.zone === 'B1' && item.level >= 1 && tz === 'CY') {
        autoUpperCyConc = true;
      }
    }
    // 13.8.1(4) Whole-card Demo Miss (-2) or Grenade Miss (-1)
    if (!candidates.length && c.marks.some(m => /爆破未命中/.test(m))) candidates.push(-2);
    if (!candidates.length && c.marks.some(m => /榴彈未命中/.test(m))) candidates.push(-1);
    if (!candidates.length) return null;

    const netVof = Math.min(...candidates);
    const critStrip = [...secMarks, ...(c.marks || [])].some(m => forEnemy ? /致命榴彈|致命集中/.test(m) : /敵致命/.test(m));
    // 13.8.1(3) Critical Hit ignores sector cover completely (0)!
    let cov = critStrip ? 0 : sectorCover(c, tz, tl);
    let mods = 0;
    // 13.3 Upper Floor suffers -1 NCM against H VOF or Incoming Artillery/Mortar!
    if (isUpperFloor(c, tz, tl) && hitByHeavyOrIncoming) mods -= 1;
    // 13.8.1(5) Building sector over-stacking: -1 NCM per step over 3 on the same side!
    if (isBuildingZone(tz)) {
      const sideSteps = all.filter(x => x.side === target.side && !x.casualty && x.urbanZone === tz && (x.urbanLevel || 0) === tl)
        .reduce((sum, x) => sum + (x.steps || 1), 0);
      if (sideSteps > 3) mods -= (sideSteps - 3);
    }
    // Concentrate fire & Misses & Crossfire (13.8.1(3)-(4))
    const concCnt = [...secMarks, ...(c.marks || [])].filter(m => forEnemy ? /集中火力/.test(m) : /敵集中火力/.test(m)).length + (autoUpperCyConc ? 1 : 0);
    mods -= concCnt;
    if (c.marks.some(m => /交叉火力/.test(m))) mods -= 1;
    if (c.marks.some(m => /榴彈未命中/.test(m))) mods -= 1;
    if (c.marks.some(m => /爆破未命中/.test(m))) mods -= 2;
    if (target.pinned) mods += 1;
    if (target.exposed) mods -= 1;
    return { ncm: Math.max(-4, Math.min(6, netVof + cov + mods)), autoUpperCyConc };
  };

  if (!unspottedE) {
    for (const e of enemies.filter(x => !x.casualty)) {
      const res = evalTarget(e, fSnap, true);
      if (!res) continue;
      const card = G().draw(s, 1, '城鎮戰鬥友軍檢定 ' + e.name + '（13.8.1）')[0];
      const r = card.results[res.ncm + 4];
      const zTag = ' [' + zoneLabel(c, e.urbanZone, e.urbanLevel || 0) + '，NCM ' + (res.ncm >= 0 ? '+' : '') + res.ncm + ']';
      if (r === 'HIT') summary.push(applyHitEffect(e, '友軍' + zTag));
      else if (r === 'PIN') { e.pinned = true; summary.push('友軍壓制 ' + e.name + zTag); }
      else { const unp = e.pinned ? (e.pinned = false, '・解除壓制') : ''; summary.push('友軍射擊 ' + e.name + ' 未命中' + zTag + unp); }
    }
    for (const f of friends.filter(u => typeof u.ammo === 'number' && u.ammo > 0 && !u.pinned && !weaponFireBlockReason(u, c, true))) {
      const msg = consumeAmmo(f, 1);
      if (msg) summary.push(f.name + ' 消耗彈藥' + msg);
    }
  } else if (friends.length) {
    summary.push('敵軍尚未被發現（8.5），友軍無法開火');
  }

  for (const u of friends.filter(x => !x.casualty)) {
    const res = evalTarget(u, eSnap, false);
    if (!res) continue;
    const card = G().draw(s, 1, '城鎮戰鬥敵軍檢定 ' + u.name + '（13.8.1）')[0];
    const r = card.results[res.ncm + 4];
    const zTag = ' [' + zoneLabel(c, u.urbanZone, u.urbanLevel || 0) + (res.autoUpperCyConc ? '・13.4.2 上層對庭院自動集中火力' : '') + '，NCM ' + (res.ncm >= 0 ? '+' : '') + res.ncm + ']';
    if (r === 'HIT') summary.push(applyHitEffect(u, '敵軍' + zTag));
    else if (r === 'PIN') { u.pinned = true; summary.push(u.name + ' 遭敵軍壓制' + zTag); }
    else { const unp = u.pinned ? (u.pinned = false, '・解除壓制') : ''; summary.push(u.name + ' 承受射擊未命中' + zTag + unp); }
  }
  return summary;
}

function cleanup(s) {
  for (const c of s.map || []) {
    if (c.urban) {
      c.urban.sectorSmoke = {};
      c.urban.sectorMarks = {};
      delete c.urban.flameTargetZone;
    }
  }
  for (const u of s.units || []) delete u.urbanStoppedTurn;
}

// Register playable Chapter 13 Urban Assault Scenario 'U1'
function registerScenario() {
  if (!Array.isArray(window.FOF_SCENARIOS) || window.FOF_SCENARIOS.some(m => m.id === 'U1')) return;
  const u1 = {
    id: 'U1',
    number: 8,
    title: '順化街廓與圍院攻堅（城鎮戰 13.0）',
    date: '1968 年 2 月・城鎮戰獨立劇本',
    campaign: '城鎮戰',
    urbanScenario: true,
    page: 84, mapPage: 85, lastPage: 91,
    cols: 3, rows: 3, turns: 10,
    terrain: 'fixed', mode: 'offensive', visibility: [0, 0],
    staging: true, retries: 1, patrols: 0, carryMapFrom: null,
    pcRows: ['C', 'B', 'A'],
    objectives: { primaryRow: 3, secondaryRow: 3, positionRow: null, positionAdjacentTo: null, clearRows: [1, 2], waypoints: 0 },
    brief: '依據規則書第 13 章（13.0–13.9）設計的完整城鎮戰獨立劇本：地圖包含大型室內建築、相連複雜建築（13.7）、設路障建築（13.5）與圍院（13.4），配備步兵排、爆破工兵、無後座力砲、火焰噴射器與戰車支援。',
    objective: '第 10 回合結束前，肅清第 1、2 列街廓，並確保第 3 列的圍院主要目標與大型建築次要目標。',
    setupNotes: [
      '第 1 列包含分離獨立建築（A1）、複雜建築（B1）與開闊側翼（C1）；第 2 列 B2 與 C2 為「相連複雜建築（13.7）」，內部單位可直接穿越相連牌且不標記暴露。',
      '第 2 列 A2 設有「路障（13.5）」，須由工兵爆破包（13.6.1）或無後座力砲／戰車砲（13.6.2）開闢突破口方可進入建築；第 3 列 B3 為「圍院（13.4）」，須經突破口或未暴露單位翻牆先進庭院、再攻入主建築。',
      '城鎮牌內移動（13.2.3）即使已暴露仍可多次執行，但若移入先前未影響該單位的新火力量則必須立即停止（13.2.5）；車輛僅限於街道移動（13.2.2）。'
    ]
  };
  window.FOF_SCENARIOS.push(u1);

  window.FOF_TABLES = window.FOF_TABLES || {};
  window.FOF_TABLES.U1 = {
    friendly: [{ from: 2, to: 10, rand: 4, results: [
      { title: '彈藥補給', text: '營部前送城鎮攻堅彈藥補給。', xp: 0 },
      { title: '工兵煙霧支援', text: '支援分隊提供額外掩護。', xp: 1 },
      { title: '營長督戰', text: '通訊維持順暢。', xp: 1 },
      { title: '前線戰報', text: '回報街廓肅清進度。', xp: 1 }
    ] }],
    enemy: [{ from: 2, to: 10, rand: 4, results: [
      { title: '街壘增援', text: '敵軍沿巷弄調整射界。' },
      { title: '迫擊砲火力', text: '敵軍對街道發動零星砲擊。' },
      { title: '狙擊手滲透', text: '敵軍冷槍封鎖路口。' },
      { title: '固守待援', text: '敵軍堅守建築內部。' }
    ] }],
    contact: {
      C: { rand: 3, results: [
        { id: 'C1', title: '街口警戒輕機槍組' },
        { id: 'C2', title: '建築狙擊手' },
        { id: 'C3', title: '巡邏突擊組' }
      ] },
      B: { rand: 3, results: [
        { id: 'B1', title: '強化防禦建築班組' },
        { id: 'B2', title: '輕機槍巢與步兵' },
        { id: 'B3', title: '詭雷與伏擊火力' }
      ] },
      A: { rand: 3, results: [
        { id: 'A1', title: '堅固據點重機槍與步兵班' },
        { id: 'A2', title: '指揮所與守備班' },
        { id: 'A3', title: '反戰車火箭與固守班' }
      ] }
    }
  };
}

function setupScenario(s, m) {
  const T = window.FOF_TERRAIN || [];
  const pick = type => T.find(t => t.type === type)?.id || T[0]?.id || 1;
  const tVillage = pick('village'), tChurch = pick('church'), tFarm = pick('farm'), tField = pick('field'), tOrchard = pick('orchard');
  const grid = [
    // Row 1
    [{ t: tVillage, u: makeUrban('separate') }, { t: tVillage, u: makeUrban('complex') }, { t: tOrchard, u: null }],
    // Row 2: A2 Barricaded Complex; B2 & C2 Connected Complex Buildings (13.7)!
    [{ t: tVillage, u: makeUrban('complex', { barricaded: true }) }, { t: tVillage, u: makeUrban('complex', { connected: ['E'] }) }, { t: tVillage, u: makeUrban('complex', { connected: ['W'] }) }],
    // Row 3: A3 Large Interior (Church); B3 Walled Compound (Barricaded inner building); C3 Separate
    [{ t: tChurch, u: makeUrban('large') }, { t: tFarm, u: makeUrban('compound', { barricaded: true }) }, { t: tField, u: null }]
  ];
  s.map = [];
  for (let x = 0; x < m.cols; x++) {
    s.map.push({ x, y: 0, t: 0, h: 0, hills: [], pc: null, originalPC: null, hadPC: false, hidden: false, pending: false, marks: [] });
  }
  for (let y = 1; y <= m.rows; y++) {
    for (let x = 0; x < m.cols; x++) {
      const spec = grid[y - 1][x];
      const pc = m.pcRows[y - 1];
      const cell = { x, y, t: spec.t, h: 0, hills: [], pc, originalPC: pc, hadPC: !!pc, hidden: false, pending: false, marks: [] };
      if (spec.u) cell.urban = spec.u;
      s.map.push(cell);
    }
  }
  s.objectives = { primary: { x: 1, y: 3 }, secondary: { x: 0, y: 3 } };
  const P = G().piece;
  s.units = [
    { ...P('co', '連指揮部', 'CO HQ', 1, 1, 0, 'friendly', 'co-hq'), experience: 'veteran', skills: ['自動發現', '自動榴彈'] },
    { ...P('hq', '第 1 排部', '1 HQ', 1, 0, 0, 'friendly', 'hq'), platoon: 1, experience: 'line', skills: ['自動掩蔽', '額外抽卡'] },
    { ...P('s1', '第 1 排第 1 班', '1/1', 3, 0, 0, 'friendly', 's1'), platoon: 1, experience: 'veteran' },
    { ...P('s2', '第 1 排第 2 班', '2/1', 3, 1, 0, 'friendly', 's2'), platoon: 1, experience: 'line' },
    { ...P('s3', '第 1 排第 3 班', '3/1', 3, 2, 0, 'friendly', 's3'), platoon: 1, experience: 'line' },
    { ...P('eng1', '戰鬥工兵班（爆破）', 'Eng', 3, 0, 0, 'friendly', 'eng'), experience: 'veteran' },
    { ...P('flame1', '火焰噴射器組', 'Flame', 1, 1, 0, 'friendly', 'assault'), ammo: 3, experience: 'line' },
    { ...P('rcl1', '無後座力砲組', 'RCL', 1, 1, 0, 'friendly', 'at'), ammo: 4, experience: 'line' },
    { ...P('lmg1', '機槍小組', 'LMG', 1, 2, 0, 'friendly', 'lmg'), ammo: 6, experience: 'line' },
    { ...P('tank1', '雪曼支援戰車', 'M4', 1, 2, 0, 'friendly', 'sherman'), ammo: 6, experience: 'line' }
  ];
  G().note(s, '城鎮攻堅劇本（13.0–13.9）已就緒：A3 大型室內建築為次要目標、B3 圍院為主要目標；B2↔C2 為相連建築（13.7），A2 設有路障（13.5）。');
  return s;
}

// Convert town/village/church/farm cards on an existing map into Chapter 13 Urban Blocks on demand
function urbanizeMapCards(s) {
  let count = 0;
  for (const c of s.map || []) {
    if (!c.y || c.urban || c.faceDown) continue;
    const t = G().terrain(c.t);
    const tp = String(t?.type || '').toLowerCase();
    if (tp === 'church') { c.urban = makeUrban('large'); count++; }
    else if (tp === 'farm') { c.urban = makeUrban('compound'); count++; }
    else if (tp === 'village') {
      c.urban = makeUrban((c.x + c.y) % 2 === 0 ? 'complex' : 'separate', { barricaded: c.pc === 'A' });
      count++;
    }
    if (c.urban) {
      for (const u of G().unitsAt(s, c)) ensureUnitZone(c, u, u.side === 'enemy' ? 'B1' : 'S');
    }
  }
  return count;
}

window.FOF_URBAN = {
  DIRS, STREETS, ARCHETYPES,
  makeUrban, isUrban, specOf, isStreetZone, isBuildingZone, zoneKey, ensureUnitZone,
  isRoofLevel, isUpperFloor, maxLevelFor, sectorCover, zoneLabel, cardSummary,
  inCoverForCmdOrAi, sameUrbanComms, areConnectedBuildings, hasCardSmoke, hasSectorSmoke,
  buildingEntryBlockReason, entryOptions, intraMovesFor,
  canUrbanLos, canSeeCells, isUnitUnderVof,
  canThrowUrban, legalGrenadeOrPyroTargets,
  resolveDemoBreach, resolveHeavyWeaponBreach, resolveUrbanCombatCell,
  cleanup, registerScenario, setupScenario, urbanizeMapCards
};

registerScenario();
})();
