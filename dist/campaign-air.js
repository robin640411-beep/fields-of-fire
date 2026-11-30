/* Chapter 11: Transport Helicopters, Air Assault Planning & Amphibious Rules (11.0–11.3). */
(() => {
'use strict';
const G = window.FOF, C = window.FOF_CAMPAIGNS;
// Keep indices 0..4 compatible with motion-events.js and vehicle-counters.js (stage 4 = returned to PZ), index 5 = Loiter (11.1.2)
const stages = ['接載區', '進場格', '著陸區', '返航格', '接載區（已返航）', '盤旋格'];

function isLandable(t) {
  if (!t) return false;
  const id = String(t.id || '');
  if (/^VN\d+$/.test(id)) {
    const n = Number(id.slice(2));
    return (n >= 9 && n <= 24) || (n >= 31 && n <= 36) || (n >= 41 && n <= 48);
  }
  return !['hill', 'woods', 'marsh', 'gully', 'Jungle', 'Mangrove', 'Hill'].includes(t.type);
}

function hasColoredSmoke(cell) {
  return !!(cell && (cell.marks || []).some(m => /[紅綠黃紫藍橙]色?煙|彩色煙|信號煙/i.test(m)));
}

// 11.1.3 & 11.2.1 Note: LZ cap is 4 vehicles/aircraft INCLUDING Wrecks & Burning Wrecks!
function lzOccupancy(s, landingKey) {
  const pos = C.coord(landingKey), cell = G.at(s, pos);
  if (!cell) return 99;
  const AT = window.FOF_AT;
  const unitAndWrecks = G.unitsAt(s, cell).filter(u => {
    if (u.side === 'marker') return u.art === 'wreck' || u.art === 'burning-wreck';
    if (!u.casualty) return !!(window.FOF_COUNTERS?.isVehicle?.(s, u) || AT?.isVehicleOrAircraft?.(s, u));
    return !!(u.vehicleLoss && u.vehicleLoss !== 'retreated' && u.vehicleLoss !== 'withdrawn');
  }).length;
  const markWrecks = (cell.marks || []).filter(m => /^殘骸|燃燒殘骸/.test(m)).length;
  // Avoid double-counting a casualty vehicle counter and its cell mark if both exist
  const casualtyVehs = G.unitsAt(s, cell).filter(u => u.casualty && u.vehicleLoss && u.vehicleLoss !== 'retreated' && u.vehicleLoss !== 'withdrawn').length;
  const extraMarks = Math.max(0, markWrecks - casualtyVehs);
  const landedHelis = (s.planes || []).filter(p => p.stage === 2 && p.landing === landingKey && !p.destroyed).length;
  return unitAndWrecks + extraMarks + landedHelis;
}

// 11.2.1 Ground infantry stacking limit (16 steps per side per card)
function groundInfantrySteps(s, cell) {
  if (!cell) return 0;
  const AT = window.FOF_AT;
  return G.unitsAt(s, cell)
    .filter(u => u.side === 'friendly' && !u.casualty && !u.embarkedOn && !window.FOF_COUNTERS?.isVehicle?.(s, u) && !AT?.isVehicleOrAircraft?.(s, u))
    .reduce((sum, u) => sum + (u.steps || 1), 0);
}

function fleet(m) {
  const transport = m?.airlift;
  if (!transport) return [];
  const waveList = transport.waves || [['UH-1', transport.count]];
  const planes = waveList.flatMap(([model, n], wave) => Array.from({ length: n }, (_, i) => ({
    key: String(wave + 1) + '-' + (i + 1),
    model,
    wave: wave + 1,
    capacity: model === 'CH-47' ? 12 : 3,
    stage: wave === 0 ? 1 : 0,
    departTurn: wave === 0 ? 0 : wave, // Wave 2 departs PZ on Turn 1 -> lands Turn 2 by default (customizable per 11.2.1)
    planned: true,
    cargo: [],
    arrival: 1
  })));
  if (transport.additional) {
    for (let i = 1; i <= transport.additional.count; i++) {
      planes.push({
        key: '增援-' + i,
        model: 'UH-1',
        wave: 2,
        capacity: 3,
        stage: 0,
        departTurn: transport.additional.turn,
        planned: false, // Direct support / reinforcement
        cargo: [],
        arrival: transport.additional.turn
      });
    }
  }
  FOF_VEHICLE_AUDIT.assignAircraft(m, planes, 1);
  return planes;
}

const armored = u => /M48/.test(u?.name || '');

// 11.2.1 Split a multi-step squad into (steps - 1) + 1-step Assault Team stick during Air Assault Planning!
function splitSquad(s, unitId) {
  if (s.phase !== 'setup') return false;
  const pool = [...s.units, ...(s.offboard || [])];
  const sq = pool.find(u => u.id === unitId && u.side === 'friendly' && (u.steps || 1) >= 2 && !armored(u));
  if (!sq) return false;
  sq.steps -= 1;
  const id = 'stick-' + (++s.serial);
  const det = G.piece(id, sq.name + '・分遣突擊組', '突擊組', 1, sq.x || 0, sq.y || 0, 'friendly', 'assault');
  det.experience = sq.experience || 'line';
  det.platoon = sq.platoon;
  det.detachedStick = true;
  if (s.units.includes(sq)) s.units.push(det);
  else (s.offboard ||= []).push(det);
  G.note(s, '依規則 (11.2.1) 將「' + sq.name + '」拆出 1 階分遣突擊組（原班剩 ' + sq.steps + ' 階），方便搭配 3 階機位編組（Stick）。');
  return true;
}

function proposed(s) {
  const m = G.scenario(s.id), planes = fleet(m), active = planes.filter(p => p.arrival === 1);
  const all = [...s.units, ...(s.offboard || [])].filter(u => u.side === 'friendly' && !armored(u));
  const assignment = {};
  for (const u of [...all].sort((a, b) => b.steps - a.steps)) {
    const craft = active.find(a => a.capacity >= u.steps);
    if (!craft) continue;
    assignment[u.id] = craft.key;
    craft.capacity -= u.steps;
  }
  return assignment;
}

function commit(s, assignment, waveTurns = {}) {
  const m = G.scenario(s.id), planes = fleet(m);
  if (!planes.length || s.phase !== 'setup') return false;
  for (const p of planes) {
    if (p.wave > 1 && Number.isInteger(waveTurns[p.wave]) && waveTurns[p.wave] >= 1) {
      p.departTurn = waveTurns[p.wave];
    }
  }
  const all = [...s.units, ...(s.offboard || [])].filter(u => u.side === 'friendly');
  const load = all.filter(u => !armored(u)), stowed = [];
  for (const u of load) {
    const key = assignment[u.id];
    if (!key) continue;
    const p = planes.find(q => q.key === key && q.arrival === 1);
    if (!p) return false;
    p.cargo.push(u.id);
    stowed.push(u);
  }
  if (!stowed.length || (!m.airlift.oneLift && stowed.length !== load.length)) return false;
  if (planes.some(p => p.cargo.reduce((n, id) => n + (all.find(u => u.id === id)?.steps || 1), 0) > p.capacity)) return false;
  s.planes = planes;
  s.offboard = load;
  s.units = s.units.filter(u => u.side !== 'friendly').concat(all.filter(armored));
  s.deploymentConfirmed = true;
  G.note(s, '依規則 (11.2.1) 完成空中突擊裝載計畫：共 ' + stowed.length + ' 枚算子編入機位，第一波位於進場格準備第 1 回合著陸。');
  return true;
}

// 11.1.5 Resolve Hot LZ Fire (Card VOF + Enemy Reaction AT Fire) against a Landing or Departing Transport Helicopter!
function resolveHotLz(s, craft, cell, departing = false) {
  const AT = window.FOF_AT;
  if (!AT || !cell) return { outcome: 'OK', notes: [] };
  const notes = [];
  const proxyId = 'heli-proxy-' + craft.key;
  const proxyArt = craft.model === 'CH-47' ? 'aircraft-41' : 'aircraft-11';
  const proxy = G.piece(proxyId, craft.model + ' ' + craft.key, craft.model, 1, cell.x, cell.y, 'friendly', proxyArt);
  s.units.push(proxy);

  // 1. Resolve LZ card non-AT VOF (11.1.5, with +1 Moving Target defense per 10.6 Ex.3!)
  const vMsg = AT.resolveVofAgainstVehicle(s, proxy, true);
  if (vMsg) notes.push(vMsg);

  // 2. On landing (not takeoff), resolve Enemy Reaction AT Fire (11.1.5 / 10.5.4)
  if (!departing && !proxy.casualty && s.units.includes(proxy)) {
    notes.push(...AT.triggerReactionFire(s, proxy, true));
  }

  // Evaluate proxy fate
  let outcome = 'OK';
  if (proxy.vehicleLoss === 'burned') outcome = 'CRASHED';
  else if (proxy.vehicleLoss === 'destroyed') outcome = 'FORCED';
  else if (proxy.vehicleLoss === 'retreated') outcome = 'ABORT_DAMAGED';
  else if (!s.units.includes(proxy) && (s.abortedAircraft || []).some(a => a.id === proxyId)) {
    s.abortedAircraft = s.abortedAircraft.filter(a => a.id !== proxyId);
    outcome = 'ABORT_UNDAMAGED';
  }
  // Clean up temporary proxy counter (unless it turned into a wreck on the LZ? Wait: if it crashed/forced-landed, keep the wreck mark on cell and remove proxy so offboard passengers are handled cleanly below!)
  s.units = s.units.filter(u => u.id !== proxyId);
  return { outcome, notes };
}

function unloadPassengersAtLz(s, craft, cell) {
  const ids = new Set(craft.cargo || []);
  const carried = (s.offboard || []).filter(u => ids.has(u.id));
  const unloaded = [], keptAboard = [];
  let curSteps = groundInfantrySteps(s, cell);

  for (const u of carried) {
    const st = u.steps || 1;
    // 11.2.1 If disembarking would exceed 16 ground infantry steps on the card, unit MUST remain aboard!
    if (curSteps + st > 16) {
      keptAboard.push(u);
      continue;
    }
    curSteps += st;
    u.x = cell.x; u.y = cell.y;
    s.units.push(u);
    unloaded.push(u);
  }
  const unloadedIds = new Set(unloaded.map(u => u.id));
  s.offboard = (s.offboard || []).filter(u => !unloadedIds.has(u.id));
  craft.cargo = keptAboard.map(u => u.id);
  return { unloaded, keptAboard };
}

function move(s, key, landing, opts = {}) {
  const craft = s.planes?.find(p => p.key === key);
  if (!craft || craft.destroyed || craft.grounded || craft.arrival > s.turn || s.phase === 'setup' || s.outcome) return false;
  const m = G.scenario(s.id);
  FOF_VEHICLE_AUDIT.assignAircraft(m, s.planes, s.turn);
  s.lzLandingsTurn = s.lzLandingsTurn || {};
  s.lzTakeoffsTurn = s.lzTakeoffsTurn || {};
  const turnKey = l => s.turn + ':' + l;

  // A. From PZ (0 or 4) -> Inbound (1)
  if (craft.stage === 0 || craft.stage === 4) {
    if (craft.stage === 4) craft.planned = false; // Subsequent sorties are Direct Support (11.1.1)
    craft.stage = 1;
    G.note(s, craft.model + ' ' + key + ' 從接載區起飛移至進場格（11.1.1）。');
    return true;
  }

  // B. Explicit Loiter choice from Inbound (1 -> 5, Rule 11.1.2)
  if (craft.stage === 1 && opts.loiter) {
    craft.stage = 5;
    G.note(s, craft.model + ' ' + key + ' 依規則 (11.1.2) 由進場格改入盤旋格，延後一回合降落。');
    return true;
  }

  // C. Explicit Abort from Loiter (5 -> 3, Rule 11.1.2)
  if (craft.stage === 5 && opts.abort) {
    craft.stage = 3;
    G.note(s, craft.model + ' ' + key + ' 依規則 (11.1.2) 由盤旋格放棄降落移至返航格，返回接載區加油。');
    return true;
  }

  // D. Landing: Inbound (1) or Loiter (5) -> LZ (2)
  if (craft.stage === 1 || craft.stage === 5) {
    const fromLoiter = craft.stage === 5;
    const validLzs = s.landing || [];
    const targetLz = validLzs.includes(landing) ? landing : validLzs[0];
    if (!targetLz) return false;
    const cell = G.at(s, C.coord(targetLz));
    if (!cell) return false;

    // 11.1.1 & 11.1.3 Non-preplanned Direct Support requires Colored Smoke on LZ!
    if (!craft.planned && !hasColoredSmoke(cell)) {
      craft.stage = fromLoiter ? 3 : 5;
      G.note(s, craft.model + ' ' + key + ' 欲降落之 ' + targetLz + ' 未施放彩色信號煙霧（11.1.3），自動改入' + stages[craft.stage] + '！');
      return true;
    }

    // 11.1.3 & 11.2.1 Max 4 vehicles/aircraft/wrecks on LZ, and max 4 landings per LZ card per turn!
    const landedCount = s.lzLandingsTurn[turnKey(targetLz)] || 0;
    if (lzOccupancy(s, targetLz) >= 4 || landedCount >= 4) {
      craft.stage = fromLoiter ? 3 : 5;
      G.note(s, targetLz + ' 已達著陸區 4 架／殘骸堆疊或單回降落上限（11.1.3 / 11.2.1），' + craft.model + ' ' + key + ' 立即中止降落改入' + stages[craft.stage] + '！');
      return true;
    }

    s.lzLandingsTurn[turnKey(targetLz)] = landedCount + 1;

    // 11.1.5 Hot LZ Fire Resolution!
    const hot = resolveHotLz(s, craft, cell, false);
    const hotSuffix = hot.notes.length ? '（' + hot.notes.join('；') + '）' : '';

    if (hot.outcome === 'CRASHED') {
      craft.destroyed = true;
      craft.stage = 4;
      const ids = new Set(craft.cargo || []);
      const lostUnits = (s.offboard || []).filter(u => ids.has(u.id));
      for (const u of lostUnits) {
        u.x = cell.x; u.y = cell.y; u.casualty = true;
        s.units.push(u);
      }
      s.offboard = (s.offboard || []).filter(u => !ids.has(u.id));
      craft.cargo = [];
      G.note(s, craft.model + ' ' + key + ' 於 ' + targetLz + ' 著陸時遭擊落墜毀（11.1.5 / 10.7）！化為燃燒殘骸（計入 LZ 堆疊上限），機上人員全數陣亡' + hotSuffix);
      return true;
    }

    if (hot.outcome === 'FORCED') {
      craft.destroyed = true;
      craft.stage = 4;
      const ids = new Set(craft.cargo || []);
      const hitUnits = (s.offboard || []).filter(u => ids.has(u.id));
      s.offboard = (s.offboard || []).filter(u => !ids.has(u.id));
      craft.cargo = [];
      for (const u of hitUnits) {
        for (let i = 1; i <= (u.steps || 1); i++) {
          const id = 'u' + (++s.serial);
          const ft = G.piece(id, u.name + '迫降火力組', '火力組', 1, cell.x, cell.y, 'friendly', 'fire');
          ft.pinned = true; ft.exposed = true; ft.covered = true;
          s.units.push(ft);
        }
      }
      G.note(s, craft.model + ' ' + key + ' 於 ' + targetLz + ' 著陸重創自轉迫降（11.1.5 / 10.7）！化為殘骸（計入 LZ 堆疊上限），機上人員轉為受壓制火力組置於殘骸下' + hotSuffix);
      return true;
    }

    if (hot.outcome === 'ABORT_DAMAGED') {
      craft.stage = 3;
      craft.damaged = true;
      G.note(s, craft.model + ' ' + key + ' 於 ' + targetLz + ' 遭火力受損中止（11.1.5 / 10.7），載同乘員移至返航格（下回合返抵接載區後停飛）' + hotSuffix);
      return true;
    }

    if (hot.outcome === 'ABORT_UNDAMAGED') {
      craft.stage = fromLoiter ? 3 : 5;
      G.note(s, craft.model + ' ' + key + ' 於 ' + targetLz + ' 遭敵火中止降落（未受損・11.1.5 / 10.7），載同乘員移至' + stages[craft.stage] + '，可於後續回合重新進場' + hotSuffix);
      return true;
    }

    // Successful landing! Unload cargo & equipment (11.1.1 / 11.2.1)
    craft.stage = 2;
    craft.landing = targetLz;
    const { unloaded, keptAboard } = unloadPassengersAtLz(s, craft, cell);
    if (craft.supplyAmmo && !cell.marks.includes('機槍彈藥 4 點')) {
      cell.marks.push('機槍彈藥 4 點');
      craft.supplyAmmo = false;
    }
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    const unloadText = unloaded.length ? '卸下 ' + unloaded.map(u => u.name).join('、') : '完成著陸';
    const capWarn = keptAboard.length ? '；因 ' + targetLz + ' 達 16 階步兵上限（11.2.1），' + keptAboard.map(u => u.name).join('、') + ' 暫留機上' : '';
    G.note(s, craft.model + ' ' + key + ' 降落於 ' + targetLz + '（11.2.2）：' + unloadText + capWarn + hotSuffix + '。');
    return true;
  }

  // E. Departing LZ (2) -> Outbound (3)
  if (craft.stage === 2) {
    const lzKey = craft.landing || (s.landing || [])[0];
    const cell = lzKey ? G.at(s, C.coord(lzKey)) : null;
    if (lzKey) {
      const tk = turnKey(lzKey);
      if ((s.lzTakeoffsTurn[tk] || 0) >= 4) return false;
      s.lzTakeoffsTurn[tk] = (s.lzTakeoffsTurn[tk] || 0) + 1;
    }
    // 11.1.1 Auto-evacuate friendly casualties on the LZ up to remaining capacity!
    let evacCnt = 0;
    if (cell) {
      // First try unloading any still-embarked passengers if space freed up (11.2.1)
      if ((craft.cargo || []).length) unloadPassengersAtLz(s, craft, cell);
      const used = (craft.cargo || []).reduce((n, id) => n + ((s.offboard || []).find(u => u.id === id)?.steps || 1), 0);
      let free = craft.capacity - used;
      const casList = G.unitsAt(s, cell).filter(u => u.side === 'friendly' && u.casualty && !window.FOF_COUNTERS?.isVehicle?.(s, u));
      for (const cas of casList) {
        const st = cas.steps || 1;
        if (st <= free) {
          free -= st;
          evacCnt += st;
          s.units = s.units.filter(u => u.id !== cas.id);
        }
      }
      if (evacCnt > 0) s.evacuatedSteps = (s.evacuatedSteps || 0) + evacCnt;
    }

    // 11.1.5 Resolve LZ card VOF again upon departure!
    const depHot = cell ? resolveHotLz(s, craft, cell, true) : { outcome: 'OK', notes: [] };
    if (depHot.outcome === 'CRASHED' || depHot.outcome === 'FORCED') {
      craft.destroyed = true;
      craft.stage = 4;
      G.note(s, craft.model + ' ' + key + ' 從 ' + lzKey + ' 起飛離場時遭地面火力擊落（11.1.5）！');
      return true;
    }
    craft.stage = 3;
    const evacText = evacCnt > 0 ? '，並後送撤離 ' + evacCnt + ' 階友軍傷亡（11.1.1）' : '';
    G.note(s, craft.model + ' ' + key + ' 從 ' + (lzKey || '著陸區') + ' 起飛移至返航格（11.1.5）' + evacText + '。');
    return true;
  }

  // F. Outbound (3) -> Returned to PZ (4) (Requires NO Command Point per 11.1.1!)
  if (craft.stage === 3) {
    craft.stage = 4;
    if (craft.damaged) {
      craft.grounded = true;
      craft.cargo = []; // Passengers disembark in PZ and may board an undamaged helicopter (10.7)
      G.note(s, craft.model + ' ' + key + ' 受損返抵接載區（10.7 / 11.1.1），機上人員安全下機，該機本場停飛。');
    } else {
      G.note(s, craft.model + ' ' + key + ' 從返航格返回接載區完成加油待命（無須命令・11.1.1）。');
    }
    return true;
  }

  return false;
}

// 11.1.1 Fuel Mandatory Movement & 11.2.2 Automatic Wave Cycle in Phase 3.6 ('vehicles')!
function advanceWaveCycle(s, preferredLanding = '') {
  if (!s.planes?.length || s.phase === 'setup' || s.outcome) return false;
  let movedAny = false;
  const lzs = s.landing || [];
  const pickLz = idx => (preferredLanding && lzs.includes(preferredLanding)) ? preferredLanding : lzs[idx % Math.max(1, lzs.length)];

  // 1. Outbound (3) -> Returned to PZ (4)
  for (const p of s.planes.filter(q => !q.destroyed && !q.grounded && q.arrival <= s.turn && q.stage === 3)) {
    if (move(s, p.key, '')) movedAny = true;
  }
  // 2. Helicopters already on LZ (2) take off FIRST to free LZ capacity (11.2.1)!
  for (const p of s.planes.filter(q => !q.destroyed && !q.grounded && q.arrival <= s.turn && q.stage === 2)) {
    if (move(s, p.key, p.landing || pickLz(0))) movedAny = true;
  }
  // 3. Loitering (5) & Inbound (1) helicopters land on LZ(s)
  const arriving = s.planes.filter(q => !q.destroyed && !q.grounded && q.arrival <= s.turn && (q.stage === 5 || q.stage === 1));
  arriving.forEach((p, i) => {
    if (move(s, p.key, pickLz(i))) movedAny = true;
  });
  // 4. Pre-planned waves in PZ (0) whose scheduled departTurn <= s.turn move to Inbound (1)
  for (const p of s.planes.filter(q => !q.destroyed && !q.grounded && q.arrival <= s.turn && q.stage === 0 && q.planned && (p.cargo?.length > 0) && (p.departTurn ?? (p.wave - 1)) <= s.turn)) {
    if (move(s, p.key, '')) movedAny = true;
  }
  return movedAny;
}

window.FOF_CAMPAIGN_AIR = {
  fleet,
  proposed,
  commit,
  move,
  splitSquad,
  advanceWaveCycle,
  isLandable,
  hasColoredSmoke,
  lzOccupancy,
  groundInfantrySteps,
  stages,
  armored
};
})();
