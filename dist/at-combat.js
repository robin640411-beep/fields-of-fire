/* Chapter 10: Vehicle Movement, Anti-Tank Combat & Aircraft Rules (10.0–10.8.8)
 * Official GMT Fields of Fire Deluxe 3rd Edition Vehicle & AT Weapons Table + AT Resolution Table.
 */
(() => {
'use strict';
const G = window.FOF;

// Official GMT 3rd Edition Vehicle & Anti-Tank Weapons Table (10.0, 10.6)
const PROFILES = {
  // Ground Vehicles (targetClass: 'V')
  'm5':       { label:'M5 輕戰車 37mm', targetClass:'V', fire:[-1,0,1,3], def:-1, crew:1, mobile:true, moveShoot:2, rapid:true, vof:'A', gCheck:true, cap:0, ambushable:true },
  'sherman':  { label:'M4 雪曼 75mm', targetClass:'V', fire:[-3,0,1,2], def:0, crew:2, mobile:true, moveShoot:2, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  'kr-m4':    { label:'M4A3E8 雪曼 76mm', targetClass:'V', fire:[-5,-3,-1,0], def:0, crew:2, mobile:true, moveShoot:2, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  'm10':      { label:'M10 驅逐戰車 76mm', targetClass:'V', fire:[-5,-3,-1,0], def:-1, crew:2, mobile:true, moveShoot:2, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  'kr-m26':   { label:'M26 潘興 90mm', targetClass:'V', fire:[-6,-5,-3,-2], def:2, crew:2, mobile:true, moveShoot:3, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  'vn-m48':   { label:'M48 巴頓 90mm', targetClass:'V', fire:[-6,-5,-3,-2], def:2, crew:2, mobile:true, moveShoot:2, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  't34-85':   { label:'T-34/85 戰車', targetClass:'V', fire:[-5,-3,-1,0], def:1, crew:2, mobile:true, moveShoot:3, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true, tankRider:true },
  'su-76m':   { label:'SU-76M 自走砲', targetClass:'V', fire:[-4,-3,-1,0], def:0, crew:2, mobile:true, moveShoot:null, rapid:true, vof:'H', gCheck:false, cap:4, ambushable:true },
  'kr-quad':  { label:'四聯裝 .50 半履帶車', targetClass:'V', fire:[0,0,1,2], def:-1, crew:2, mobile:true, moveShoot:1, rapid:true, vof:'H', gCheck:false, cap:0 },
  'jeep':     { label:'吉普車', targetClass:'V', fire:null, def:-2, crew:0, mobile:true, moveShoot:null, rapid:false, vof:null, gCheck:false, cap:2, uncrewed:true, softSkin:true },
  'truck':    { label:'卡車', targetClass:'V', fire:null, def:-2, crew:1, mobile:true, moveShoot:null, rapid:false, vof:null, gCheck:false, cap:10, softSkin:true },

  // Aircraft (targetClass: 'A')
  'uh-1':     { label:'UH-1 運輸直升機', targetClass:'A', fire:null, def:0, crew:1, mobile:true, moveShoot:0, rapid:false, vof:'S', gCheck:false, cap:3 },
  'uh-1m':    { label:'UH-1M 攻擊直升機', targetClass:'A', fire:null, def:2, crew:1, mobile:true, moveShoot:0, rapid:true, vof:'H', gCheck:false, cap:0 },
  'ch-47':    { label:'CH-47 運輸直升機', targetClass:'A', fire:null, def:-2, crew:1, mobile:true, moveShoot:0, rapid:true, vof:'S', gCheck:false, cap:12 },
  'o-2':      { label:'O-2 前進空中管制機', targetClass:'A', fire:null, def:4, crew:1, mobile:true, moveShoot:0, rapid:false, vof:'WP', gCheck:false, cap:0 },
  'ac-47':    { label:'AC-47 幽靈砲艇機', targetClass:'A', fire:null, def:null, crew:2, mobile:true, moveShoot:0, rapid:false, vof:'H', gCheck:false, cap:0, highAltitude:true },

  // AT Infantry & AT Guns (targetClass: 'I')
  'de88':     { label:'88 公釐高射／反戰車砲', targetClass:'I', fire:[-6,-5,-3,-2], def:null, crew:0, mobile:false, moveShoot:null, rapid:true, vof:'H', gCheck:false, ambushShooter:true },
  'de-75':    { label:'75 公釐反戰車砲', targetClass:'I', fire:[-4,-3,-1,0], def:null, crew:0, mobile:false, moveShoot:null, rapid:true, vof:'S', gCheck:false, ambushShooter:true },
  'de-ig':    { label:'75 公釐步兵砲', targetClass:'I', fire:[-3,-1,1,3], def:null, crew:0, mobile:false, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'de-at':    { label:'坦克殺手反戰車火箭', targetClass:'I', fire:[-4,-2,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'panzerfaust': { label:'鐵拳反戰車火箭', targetClass:'I', fire:[-3,null,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'baz-wwii': { label:'M1A1 2.36 吋巴祖卡', targetClass:'I', fire:[-2,-1,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'baz-kr':   { label:'M20 3.5 吋巴祖卡', targetClass:'I', fire:[-3,-2,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'rcl57':    { label:'57 公釐無後座力砲', targetClass:'I', fire:[-3,-3,-2,0], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'rcl75':    { label:'75 公釐無後座力砲', targetClass:'I', fire:[-4,-3,-2,0], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'H', gCheck:false, ambushShooter:true },
  'rpg':      { label:'RPG-2 / B40 火箭筒', targetClass:'I', fire:[-2,-2,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:true },
  'hmg50':    { label:'.50 口徑／12.7mm 重機槍', targetClass:'I', fire:[0,0,1,2], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'H', gCheck:false, ambushShooter:false },
  'gl40':     { label:'40mm 榴彈／槍榴彈', targetClass:'I', fire:[0,1,null,null], def:null, crew:0, mobile:true, moveShoot:null, rapid:false, vof:'S', gCheck:true, ambushShooter:false }
};

function profileKey(s, u) {
  if (!u || u.side === 'marker') return null;
  const art = String(window.FOF_COUNTERS?.art?.(s, u) || u.art || '');
  const txt = [art, u.id, u.name, u.abbr].filter(Boolean).join(' ');
  if (/wreck|casualty/i.test(art)) return null;
  // Aircraft first
  if (/aircraft-ac47|AC-?47|砲艇機|幽靈/i.test(txt)) return 'ac-47';
  if (/aircraft-o2|O-?2\b|管制機/i.test(txt)) return 'o-2';
  if (/aircraft-uh1m|UH-?1M|攻擊直升機/i.test(txt)) return 'uh-1m';
  if (/CH-?47|aircraft-4[12]/i.test(txt)) return 'ch-47';
  if (/^aircraft-\d+|UH-?1|運輸直升機/i.test(txt)) return 'uh-1';
  // Ground Vehicles
  if (/vn-m48|M48/i.test(txt)) return 'vn-m48';
  if (/kr-m26|M26|潘興/i.test(txt)) return 'kr-m26';
  if (/t34-85|T-?34/i.test(txt)) return 't34-85';
  if (/su-76m|SU-?76/i.test(txt)) return 'su-76m';
  if (/kr-quad|四聯裝|QUAD/i.test(txt)) return 'kr-quad';
  if (/m10\b|m10-|驅逐戰車/i.test(txt)) return 'm10';
  if (/m5-|m5\b|斯圖亞特/i.test(txt)) return 'm5';
  if (/kr-m4|M4A3E8/i.test(txt)) return 'kr-m4';
  if (/sherman|雪曼/i.test(txt)) {
    const book = G.scenario(s?.id)?.book || 'N';
    return (book === 'K' || book === 'H') ? 'kr-m4' : 'sherman';
  }
  if (/jeep|吉普/i.test(txt)) return 'jeep';
  if (/truck|卡車/i.test(txt)) return 'truck';
  // Flip check: AT Guns/Infantry that flipped to Fire Team or exhausted ammo lose AT gun/launcher capability
  if (/火力組|fire\b|彈藥耗盡/i.test(txt + ' ' + (u.condition || ''))) return null;
  // AT Guns & AT Infantry
  if (/de88|88\s*公釐|88mm/i.test(txt)) return 'de88';
  if (/de-ig|步兵砲|75mm\s*IG/i.test(txt)) return 'de-ig';
  if (/de-75|反戰車砲|75mm\s*AT/i.test(txt)) return 'de-75';
  if (/de-at|坦克殺手|火箭筒組/i.test(txt)) return 'de-at';
  if (/鐵拳|panzerfaust/i.test(txt)) return 'panzerfaust';
  if (/rpg|B40/i.test(txt)) return 'rpg';
  if (/75\s*公釐無後座|75mm.*rcl|type56|56式/i.test(txt)) return 'rcl75';
  if (/57\s*公釐|57mm|type36|36式/i.test(txt)) return 'rcl57';
  if (/hmg50|\.50\s*口徑|12\.7|50-cal/i.test(txt)) return 'hmg50';
  if (/巴祖卡|baz|^company-at\d*$|^at\d*$/i.test(txt)) {
    const book = G.scenario(s?.id)?.book || 'N';
    return (book === 'K' || book === 'H') ? 'baz-kr' : 'baz-wwii';
  }
  return null;
}

function profile(s, u) {
  const key = profileKey(s, u);
  return key ? { key, ...PROFILES[key] } : null;
}

function isVehicleOrAircraft(s, u) {
  const p = profile(s, u);
  return !!(p && (p.targetClass === 'V' || p.targetClass === 'A'));
}

function isGroundVehicle(s, u) {
  return profile(s, u)?.targetClass === 'V';
}

function isAircraft(s, u) {
  return profile(s, u)?.targetClass === 'A';
}

function isAtCapable(s, u) {
  const p = profile(s, u);
  if (!p || !p.fire || u?.casualty) return false;
  if (typeof u.ammo === 'number' && u.ammo <= 0) return false;
  // 10.8.2 Tank carrying passengers/casualties cannot engage in combat
  if (p.tankRider && passengers(s, u).length > 0) return false;
  return true;
}

function isImmobileGun(s, u) {
  const p = profile(s, u);
  return !!(p && p.mobile === false);
}

function passengers(s, veh) {
  if (!veh) return [];
  return (s.units || []).filter(u => !u.casualty && u.embarkedOn === veh.id);
}

function passengerSteps(s, veh) {
  return passengers(s, veh).reduce((sum, u) => sum + (u.steps || 1), 0);
}

// Condition token helpers ('已啟動' / '已移動／射擊')
function setStatusToken(u, addTok, removeToks = []) {
  const cur = (u.condition || '').split(/\s*[、・·]\s*/).filter(Boolean);
  const filtered = cur.filter(t => t !== addTok && !removeToks.includes(t));
  if (addTok) filtered.push(addTok);
  u.condition = filtered.join('・');
}

function activateUnit(u) {
  if (!u || u.casualty) return false;
  u.atActivated = true;
  u.atDone = false;
  u.atMoved = false;
  u.atStopped = false;
  setStatusToken(u, '已啟動', ['已移動／射擊']);
  return true;
}

function markMovedFired(u) {
  if (!u) return;
  u.atDone = true;
  u.atActivated = false;
  setStatusToken(u, '已移動／射擊', ['已啟動']);
}

function resetPhaseFlags(s) {
  for (const u of s.units || []) {
    u.atActivated = false;
    u.atDone = false;
    u.atMoved = false;
    u.atStopped = false;
    u.atActedThisPhase = false;
    u.atAttackedThisPhase = false;
    setStatusToken(u, '', ['已啟動', '已移動／射擊']);
  }
}

// Experience modifier (+1 Vet, 0 Line, -1 Green); 10.8.8 Uncrewed vehicle uses highest passenger experience
function expMod(s, u) {
  const p = profile(s, u);
  if (p?.uncrewed) {
    const ps = passengers(s, u);
    if (ps.some(x => x.experience === 'veteran')) return 1;
    if (ps.some(x => x.experience === 'line')) return 0;
    return -1;
  }
  return u?.experience === 'veteran' ? 1 : u?.experience === 'green' ? -1 : 0;
}

function spendAtAmmo(s, u) {
  if (!u || typeof u.ammo !== 'number') return '';
  u.ammo = Math.max(0, u.ammo - 1);
  if (u.ammo > 0) return '（剩餘彈藥 ' + u.ammo + '）';
  const p = profile(s, u);
  if (p?.targetClass === 'V') {
    u.casualty = true;
    u.vehicleLoss = 'withdrawn';
    return '（7.18.1G 戰車彈藥耗盡撤離）';
  }
  if ((u.steps || 1) === 1) {
    u.name = u.name.replace(/（.*彈藥耗盡.*）$/, '') + '（火力組・彈藥耗盡）';
    setStatusToken(u, '彈藥耗盡');
    return '（彈藥耗盡翻至火力組面 8.11.1）';
  }
  setStatusToken(u, '彈藥耗盡');
  return '（彈藥耗盡 7.18.2）';
}

// 10.8.3 AT Ambush check
function ambushModifier(s, shooter, target, dist) {
  const sp = profile(s, shooter), tp = profile(s, target);
  if (!sp?.ambushShooter || !tp?.ambushable || tp.targetClass !== 'V' || dist > 1) return { mod: 0, extraDraws: 0 };
  const tc = G.at(s, target);
  const hasEscortInf = tc && G.unitsAt(s, tc).some(u =>
    u.side === target.side && !u.casualty && !u.pinned && !u.embarkedOn &&
    !isVehicleOrAircraft(s, u) && !u.latType && !/paralyzed|litter|癱瘓|擔架/i.test((u.art || '') + (u.name || ''))
  );
  if (hasEscortInf) return { mod: 0, extraDraws: 0 };
  return {
    mod: target.pinned ? -4 : -3,
    extraDraws: target.pinned ? 2 : 1
  };
}

// Spawn crew/passenger survivor check on Destroyed / Forced Landing (10.7) or Tank Riders hit (10.8.2)
function resolveCrewOrPassengerHit(s, cell, side, label, exp = 'green') {
  const card = G.draw(s, 1, '車組／乘員命中效果 ' + label + '（10.7）')[0];
  const raw = (card?.hitEffect?.[exp] || 'C').toUpperCase()[0] || 'C';
  if (raw === 'C') {
    const id = 'u' + (++s.serial);
    const cas = G.piece(id, label + '傷亡', '傷亡', 1, cell.x, cell.y, side, side === 'enemy' ? 'de-casualty' : 'casualty');
    cas.casualty = true;
    if (side === 'enemy') cas.awaitCapture = true;
    s.units.push(cas);
    return label + ' → C 傷亡';
  }
  const kind = raw === 'P' ? '癱瘓組' : raw === 'L' ? '擔架組' : raw === 'A' ? '突擊組' : '火力組';
  const art = side === 'enemy'
    ? (raw === 'L' ? 'de-litter' : raw === 'A' ? 'de-assault' : 'de-fire')
    : (raw === 'P' ? 'paralyzed' : raw === 'L' ? 'litter' : raw === 'A' ? 'assault' : 'fire');
  const id = 'u' + (++s.serial);
  const surv = G.piece(id, label + kind, kind, 1, cell.x, cell.y, side, art);
  surv.pinned = true;
  surv.exposed = true;
  surv.covered = true; // Under wreck (10.7)
  if (raw === 'P') surv.latType = 'paralyzed';
  else if (raw === 'L') surv.latType = 'litter';
  s.units.push(surv);
  return label + ' → ' + raw + '（受壓制' + kind + '，置於殘骸下）';
}

// 10.7 Apply AT Combat Result to Vehicle ('V') or Aircraft ('A')
function applyAtResult(s, target, total) {
  const tp = profile(s, target);
  const tc = G.at(s, target);
  const isAir = tp?.targetClass === 'A';
  const riders = passengers(s, target);
  const isTankRider = !!(tp?.tankRider && riders.length > 0);
  target.atAttackedThisPhase = true;

  // 10.8.2 Exception: Tank Riders suffer automatic immediate hit on Burned, Destroyed, or Pinned!
  const hitTankRiders = () => {
    const out = [];
    for (const r of riders) {
      delete r.embarkedOn;
      r.x = tc.x; r.y = tc.y; r.exposed = true;
      const card = G.draw(s, 1, '戰車搭載步兵命中 ' + r.name + '（10.8.2）')[0];
      const exp = r.experience === 'veteran' ? 'veteran' : r.experience === 'green' ? 'green' : 'line';
      const raw = (card?.hitEffect?.[exp] || 'C').toUpperCase().slice(0, r.steps || 1);
      let lost = 0;
      for (const ch of raw) if ('CPL'.includes(ch)) lost++;
      r.steps = Math.max(0, (r.steps || 1) - lost);
      r.pinned = true;
      if (r.steps <= 0) { r.casualty = true; out.push(r.name + ' 遭波及傷亡（10.8.2）'); }
      else out.push(r.name + ' 自動命中下車暴露並受壓制（剩 ' + r.steps + ' 階・10.8.2）');
    }
    return out;
  };

  if (total <= -1) {
    // Burned (V) / Shot Down - Crashed (A)
    const riderNotes = isTankRider ? hitTankRiders() : [];
    if (!isTankRider) {
      for (const r of riders) { delete r.embarkedOn; r.casualty = true; riderNotes.push(r.name + ' 隨車陣亡'); }
    }
    target.casualty = true;
    target.vehicleLoss = 'burned';
    if (tc && !tc.marks.includes('燃燒殘骸（煙霧 +1）')) tc.marks.push('燃燒殘骸（煙霧 +1）');
    const crewCnt = tp?.crew || 0;
    for (let i = 1; i <= crewCnt; i++) {
      const id = 'u' + (++s.serial);
      const cas = G.piece(id, target.name + ' 車組傷亡', '傷亡', 1, tc.x, tc.y, target.side, target.side === 'enemy' ? 'de-casualty' : 'casualty');
      cas.casualty = true;
      if (target.side === 'enemy') cas.awaitCapture = true;
      s.units.push(cas);
    }
    return {
      code: 'BURNED',
      text: (isAir ? '擊落-墜毀（10.7）' : '爆燃（10.7）') + '！' + target.name + ' 化為燃燒殘骸（產生煙霧阻斷視線）' +
        (crewCnt ? '，' + crewCnt + ' 階車組陣亡' : '') + (riderNotes.length ? '；' + riderNotes.join('、') : '')
    };
  }

  if (total === 0 || total === 1) {
    // Destroyed (V) / Shot Down - Forced Landing (A)
    const riderNotes = isTankRider ? hitTankRiders() : [];
    target.casualty = true;
    target.vehicleLoss = 'destroyed';
    if (tc && !tc.marks.includes('殘骸 +1')) tc.marks.push('殘骸 +1');
    const survNotes = [];
    const crewCnt = tp?.crew || 0;
    for (let i = 1; i <= crewCnt; i++) {
      survNotes.push(resolveCrewOrPassengerHit(s, tc, target.side, target.name + '車組', 'green'));
    }
    if (!isTankRider) {
      for (const r of riders) {
        delete r.embarkedOn;
        r.casualty = true;
        for (let i = 1; i <= (r.steps || 1); i++) {
          survNotes.push(resolveCrewOrPassengerHit(s, tc, r.side, r.name, r.experience || 'line'));
        }
      }
    }
    return {
      code: 'DESTROYED',
      text: (isAir ? '擊落-迫降（10.7）' : '擊毀（10.7）') + '！' + target.name + ' 變為殘骸（提供 +1 掩蔽）' +
        (survNotes.length ? '：' + survNotes.join('、') : '') + (riderNotes.length ? '；' + riderNotes.join('、') : '')
    };
  }

  if (total === 2 || total === 3) {
    // Retreat (V) / Abort - Damaged (A)
    target.casualty = true;
    target.vehicleLoss = 'retreated';
    for (const r of riders) { r.casualty = true; r.withdrawnWithVehicle = true; }
    // Remove counter from board so it doesn't render as a wreck (10.7 Note: Retreat/Abort is NOT a wreck!)
    s.units = s.units.filter(u => u.id !== target.id && !u.withdrawnWithVehicle);
    return {
      code: 'RETREAT',
      text: (isAir ? '中止-受損（10.7）' : '撤退（10.7）') + '：' + target.name + ' 撤離戰場，本任務剩餘期間無法再支援'
    };
  }

  if (total === 4 || total === 5) {
    if (isAir) {
      // Abort - Undamaged (A): leaves map now, can return next turn (10.7 / 10.8.5 / 10.8.6)
      target.abortedTurn = s.turn;
      s.abortedAircraft = [...(s.abortedAircraft || []), { ...target, atDone: true }];
      s.units = s.units.filter(u => u.id !== target.id);
      return {
        code: 'ABORT',
        text: '中止-未受損（10.7）：' + target.name + ' 暫時脫離地圖，下回合可重新進場支援'
      };
    }
    // Pinned (V)
    target.pinned = true;
    const riderNotes = isTankRider ? hitTankRiders() : [];
    return {
      code: 'PINNED',
      text: '受壓制（10.7）：' + target.name + ' 關閉艙蓋受壓制（反戰車防禦 −1、射擊 +1，基本火力量降為受壓制）' +
        (riderNotes.length ? '；' + riderNotes.join('、') : '')
    };
  }

  return { code: 'MISS', text: '未命中（10.7，總和 ' + (total >= 0 ? '+' : '') + total + ' ≥ 6）' };
}

// 10.5.3 Resolve non-AT Basic / Special VOF against a Vehicle or Aircraft on its card
function resolveVofAgainstVehicle(s, vehicle, moving = false) {
  if (!vehicle || vehicle.casualty) return null;
  const vp = profile(s, vehicle);
  if (!vp || vp.highAltitude || vp.def === null) return null;
  const cell = G.at(s, vehicle);
  if (!cell || cell.y === 0) return null;

  // Determine strongest applicable VOF modifier against vehicles (10.5.3 Table)
  // Ignore A/H VOF produced solely by AT-capable units!
  let vofMod = null, vofLabel = '';
  const pick = (m, lbl) => { if (vofMod === null || m < vofMod) { vofMod = m; vofLabel = lbl; } };

  for (const mk of cell.marks || []) {
    if (/空襲.*來襲|來襲空襲/.test(mk)) pick(-3, '空襲 −3');
    else if (/地雷命中|榴彈/.test(mk) && !/未命中/.test(mk)) pick(-2, '地雷／榴彈 −2');
    else if (/來襲|間接迫砲/.test(mk)) {
      const incTerrain = Number((!cell.faceDown && G.terrain(cell.t)?.incoming) || 0);
      pick(-1 + incTerrain, '來襲砲火 ' + (-1 + incTerrain));
    } else if (/VOF\s+S!/i.test(mk)) pick(1, '狙擊手 +1');
    else if (/VOF\s+P/i.test(mk)) pick(4, '全部受壓制 +4');
  }

  // Check opposing non-AT units sharing or firing basic VOF onto this card
  const oppSide = vehicle.side === 'friendly' ? 'enemy' : 'friendly';
  const sameOpp = G.unitsAt(s, cell).filter(u => u.side === oppSide && !u.casualty && !isAtCapable(s, u));
  if (sameOpp.length) {
    if (sameOpp.every(u => u.pinned)) pick(4, '全部受壓制 +4');
    else if (sameOpp.some(u => !u.pinned && /機槍|LMG|HMG|自動/i.test(u.name || ''))) pick(2, '自動武器 +2');
    else pick(3, '輕武器 +3');
  } else if (vofMod === null && cell.marks.some(mk => /VOF\s+S\b/i.test(mk))) {
    pick(3, '輕武器 +3');
  } else if (vofMod === null && cell.marks.some(mk => /VOF\s+A\b/i.test(mk))) {
    // Only apply card VOF A if there is an opposing non-AT automatic weapon nearby
    const hasNonAtAuto = s.units.some(u => u.side === oppSide && !u.casualty && !isAtCapable(s, u) && G.near(u, cell));
    if (hasNonAtAuto) pick(2, '自動武器 +2');
  }

  if (vofMod === null) return null;

  const tCov = Number((!cell.faceDown && G.terrain(cell.t)?.cover) || 0) +
    (cell.marks.some(m => /燃燒殘骸|煙霧|白磷/.test(m)) ? 1 : 0);
  const moveMod = moving ? 1 : 0;
  const pinMod = vehicle.pinned ? -1 : 0;
  const net = 0 + vp.def + tCov + moveMod + pinMod + vofMod;

  // Optimization from FM2 p.20: even min AT card value is 0; if net >= 6 it is an automatic Miss, still draw 1 card per strict 10.5.3 when net < 6
  vehicle.atAttackedThisPhase = true;
  if (net >= 6) {
    return G.nameAt(cell) + ' 基本火力量對 ' + vehicle.name + ' 淨修正 +' + net + '（≥ +6 無法擊穿，自動未命中・10.5.3）';
  }
  const card = G.draw(s, 1, '結算對車輛火力量 ' + vehicle.name + '（10.5.3）')[0];
  const cardAt = Number(card?.at ?? 5);
  const total = net + cardAt;
  const res = applyAtResult(s, vehicle, total);
  return G.nameAt(cell) + ' 火力量（' + vofLabel + '）對 ' + vehicle.name + '（10.5.3）：淨修正 ' + (net >= 0 ? '+' : '') + net + ' ＋ 牌值 ' + cardAt + ' ＝ ' + total + ' → ' + res.text;
}

// 10.6 Resolve Single AT Shot (with 10.6.2 G! Check, 10.8.3 AT Ambush, and 10.6.1 Rapid Fire loop!)
function resolveAtEngagement(s, shooter, target, opts = {}) {
  const { reaction = false, targetMoving = false } = opts;
  const logs = [];
  let shots = 0;

  while (shots < 6) {
    if (!shooter || shooter.casualty || !target || target.casualty || !s.units.includes(target)) break;
    const sp = profile(s, shooter), tp = profile(s, target);
    if (!sp?.fire || !tp || tp.highAltitude || tp.def === null) break;
    const sc = G.at(s, shooter), tc = G.at(s, target);
    if (!sc || !tc) break;
    const dist = Math.max(Math.abs(sc.x - tc.x), Math.abs(sc.y - tc.y));
    const fireVal = sp.fire[dist];
    if (fireVal === null || fireVal === undefined) break;
    if (!G.canSeeInVis(s, sc, tc, shooter)) break;
    if (typeof shooter.ammo === 'number' && shooter.ammo <= 0) break;

    shots++;
    target.atAttackedThisPhase = true;
    const amb = ambushModifier(s, shooter, target, dist);
    const ammoNote = spendAtAmmo(s, shooter);

    // 10.6.2 G! Check before AT Resolution
    if (sp.gCheck) {
      const gDraws = Math.max(1, 2 + expMod(s, shooter) + amb.extraDraws);
      const gCards = G.draw(s, gDraws, shooter.name + ' G! 反戰車榴彈檢定（10.6.2）');
      if (!gCards.some(c => c.grenade)) {
        markMovedFired(shooter);
        logs.push(shooter.name + (reaction ? ' 反應射擊' : ' 反戰車射擊') + ' ' + target.name + '：依 (10.6.2) G! 抽 ' + gDraws + ' 張未出現榴彈圖示，射擊失敗（不放未命中標記）' + ammoNote);
        break;
      }
    }

    const tCov = Number((!tc.faceDown && G.terrain(tc.t)?.cover) || 0) +
      (tc.marks.some(m => /燃燒殘骸|煙霧|白磷/.test(m)) ? 1 : 0);
    const moveShootMod = (!reaction && shooter.atMoved && sp.moveShoot !== null) ? sp.moveShoot : 0;
    const tgtPinMod = target.pinned ? -1 : 0;
    const tgtMoveMod = targetMoving ? 1 : 0;
    const shtPinMod = shooter.pinned ? 1 : 0;
    const visMod = G.effectiveVisFor(s, tc, shooter, dist, sc);
    const net = fireVal + tp.def + tCov + moveShootMod + tgtPinMod + tgtMoveMod + shtPinMod + amb.mod + visMod;

    const card = G.draw(s, 1, shooter.name + (reaction ? ' 反應反戰車射擊 ' : ' 反戰車射擊 ') + target.name + '（10.6）')[0];
    const cardAt = Number(card?.at ?? 5);
    const total = net + cardAt;
    const res = applyAtResult(s, target, total);

    const rapidQualified = !!(sp.rapid && tp.targetClass === 'V' && [-4, -2, 0, 2, 4].includes(total));
    const ambText = amb.mod ? '、戰車伏擊 ' + amb.mod + '（10.8.3）' : '';
    logs.push(
      shooter.name + (reaction ? ' 反應射擊（10.5.4）' : shots > 1 ? ' 快速追射（10.6.1）' : ' 反戰車射擊（10.6）') +
      ' → ' + target.name + '（射程 ' + dist + ' 射擊值 ' + (fireVal >= 0 ? '+' : '') + fireVal + ambText +
      '，淨修正 ' + (net >= 0 ? '+' : '') + net + ' ＋ 牌值 ' + cardAt + ' ＝ ' + total + '）：' + res.text + ammoNote
    );

    if (rapidQualified) {
      const hasMoreAmmo = typeof shooter.ammo !== 'number' || shooter.ammo > 0;
      const targetAlive = !target.casualty && s.units.includes(target);
      if (hasMoreAmmo && targetAlive) {
        logs.push(shooter.name + ' 總和為 ' + total + ' 觸發「快速射擊（10.6.1）」，立即追加攻擊！');
        continue;
      }
      // 10.5.4 Exception / 10.6.1: Reaction fire scoring Rapid Fire does NOT mark Moved/Fired!
      if (reaction) {
        logs.push(shooter.name + ' 反應射擊達成快速射擊結果（' + total + '・10.6.1），保留未行動狀態（不標記已移動／射擊）！');
        break;
      }
    }

    markMovedFired(shooter);
    break;
  }
  return logs;
}

// 10.5.4 Resolve all eligible opposing Reaction AT Fire against an acting Vehicle/Aircraft
function triggerReactionFire(s, actingVehicle, moving = false) {
  if (!actingVehicle || actingVehicle.casualty || !s.units.includes(actingVehicle)) return [];
  const vp = profile(s, actingVehicle);
  if (!vp || (vp.targetClass !== 'V' && vp.targetClass !== 'A') || vp.highAltitude) return [];
  const vc = G.at(s, actingVehicle);
  if (!vc || vc.y === 0) return [];

  const oppSide = actingVehicle.side === 'friendly' ? 'enemy' : 'friendly';
  const reactors = G.shuffle(s.units.filter(u => {
    if (u.side !== oppSide || u.casualty || u.atDone) return false;
    const uc = G.at(s, u);
    if (!uc || uc.y === 0) return false;
    // Unspotted enemy AT units reveal themselves if they fire reaction fire? No: spotted or active enemy AT fires (8.5 / 10.5.4)
    if (!isAtCapable(s, u)) return false;
    const sp = profile(s, u);
    const dist = Math.max(Math.abs(uc.x - vc.x), Math.abs(uc.y - vc.y));
    if (sp.fire[dist] === null || sp.fire[dist] === undefined) return false;
    return G.canSeeInVis(s, uc, vc, u);
  }));

  const notes = [];
  for (const r of reactors) {
    if (actingVehicle.casualty || !s.units.includes(actingVehicle)) break;
    // If an enemy unspotted AT unit fires reaction fire, it reveals its card (8.5)
    const rc = G.at(s, r);
    if (r.side === 'enemy' && rc && rc.marks.includes('未發現')) {
      rc.marks = rc.marks.filter(m => m !== '未發現');
      notes.push(r.name + ' 開火暴露位置（移除未發現）');
    }
    notes.push(...resolveAtEngagement(s, r, actingVehicle, { reaction: true, targetMoving: moving }));
  }
  return notes;
}

// Find valid AT targets for a shooter right now
function validTargetsFor(s, shooter) {
  if (!shooter || shooter.casualty || !isAtCapable(s, shooter)) return [];
  const sp = profile(s, shooter), sc = G.at(s, shooter);
  if (!sp?.fire || !sc || sc.y === 0) return [];
  const oppSide = shooter.side === 'friendly' ? 'enemy' : 'friendly';
  return s.units.filter(t => {
    if (t.side !== oppSide || t.casualty) return false;
    const tp = profile(s, t);
    if (!tp || (tp.targetClass !== 'V' && tp.targetClass !== 'A') || tp.highAltitude || tp.def === null) return false;
    const tc = G.at(s, t);
    if (!tc || tc.y === 0 || tc.marks.includes('未發現')) return false;
    const dist = Math.max(Math.abs(sc.x - tc.x), Math.abs(sc.y - tc.y));
    if (sp.fire[dist] === null || sp.fire[dist] === undefined) return false;
    return G.canSeeInVis(s, sc, tc, shooter);
  });
}

// 10.5.1 Execute one Enemy Vehicle / AT Unit impulse
function runEnemyImpulse(s) {
  const candidates = G.shuffle(s.units.filter(u => u.side === 'enemy' && !u.casualty && u.atActivated && !u.atDone));
  for (const e of candidates) {
    const ep = profile(s, e);
    if (!ep) { markMovedFired(e); continue; }
    const targets = validTargetsFor(s, e);

    // 10.5.1 Note: Immobile AT Gun with no LOS target is skipped for now (redrawn) unless no other enemy can act
    if (ep.targetClass === 'I') {
      if (!targets.length) continue;
      e.atActedThisPhase = true;
      const tgt = targets[0];
      const logs = resolveAtEngagement(s, e, tgt, { reaction: false, targetMoving: false });
      G.updateActivityLevel?.(s);
      return '敵方反戰車行動（10.5.1）：' + logs.join('；');
    }

    // Enemy Ground Vehicle AI (FM2 p.25 & 10.5)
    e.atActedThisPhase = true;
    const notes = [];
    const startVof = resolveVofAgainstVehicle(s, e, false);
    if (startVof) notes.push(startVof);
    if (e.casualty || !s.units.includes(e)) return '敵方車輛行動（10.5.1）：' + notes.join('；');

    // Priority 1: Shoot visible friendly vehicle immediately
    if (targets.length) {
      const tgt = targets[0];
      notes.push(...resolveAtEngagement(s, e, tgt, { reaction: false, targetMoving: false }));
      notes.push(...triggerReactionFire(s, e, false));
      markMovedFired(e);
      G.updateActivityLevel?.(s);
      return '敵方車輛行動（10.5.1）：' + notes.join('；');
    }

    // Priority 2: Move toward nearest friendly HQ / unit
    const fHqs = s.units.filter(u => u.side === 'friendly' && !u.casualty && u.y > 0);
    if (fHqs.length && ep.mobile) {
      const goal = fHqs.sort((a, b) => (Math.abs(a.x - e.x) + Math.abs(a.y - e.y)) - (Math.abs(b.x - e.x) + Math.abs(b.y - e.y)))[0];
      const neighbors = s.map.filter(c => c.y > 0 && !G.same(e, c) && G.near(e, c) && G.terrain(c.t)?.vehicle !== 'no');
      neighbors.sort((a, b) => (Math.abs(a.x - goal.x) + Math.abs(a.y - goal.y)) - (Math.abs(b.x - goal.x) + Math.abs(b.y - goal.y)));
      const dest = neighbors[0];
      if (dest) {
        e.x = dest.x; e.y = dest.y; e.atMoved = true;
        for (const p of passengers(s, e)) { p.x = dest.x; p.y = dest.y; p.exposed = true; }
        notes.push(e.name + ' 機動推進至 ' + G.nameAt(dest) + '（10.5.2C）');
        const destVof = resolveVofAgainstVehicle(s, e, true);
        if (destVof) notes.push(destVof);
        if (!e.casualty && s.units.includes(e)) {
          notes.push(...triggerReactionFire(s, e, true));
        }
        // 10.5.2D Move & Shoot if now in LOS of a friendly vehicle and has moveShoot capability!
        if (!e.casualty && s.units.includes(e) && ep.moveShoot !== null) {
          const postTargets = validTargetsFor(s, e);
          if (postTargets.length) {
            notes.push(...resolveAtEngagement(s, e, postTargets[0], { reaction: false, targetMoving: false }));
          }
        }
      }
    }
    if (s.units.includes(e) && !e.casualty) markMovedFired(e);
    G.updateActivityLevel?.(s);
    return '敵方車輛行動（10.5.1）：' + (notes.join('；') || e.name + ' 就地警戒待命');
  }

  // Mark any remaining targetless enemy AT units as done for this phase
  for (const e of candidates) markMovedFired(e);
  return '';
}

// End of Phase 3.6 ('vehicles') wrap-up (10.5.1 final paragraph & 10.7 Pinned auto-recovery)
function finishVehiclesPhase(s) {
  const notes = [];
  // 1. Re-introduce any undamaged aborted FAC / Attack Helicopters next turn, or handle 10.8.6 5-turn FAC limit
  for (const u of s.units.filter(x => !x.casualty && isVehicleOrAircraft(s, x))) {
    // 10.5.1 Resolve VOF against vehicles that did NOT take an action this phase
    if (!u.atActedThisPhase && u.y > 0) {
      const msg = resolveVofAgainstVehicle(s, u, false);
      if (msg) notes.push(msg);
    }
    // 10.7 Pinned vehicle not attacked at all during this phase removes Pinned!
    if (!u.casualty && s.units.includes(u) && u.pinned && !u.atAttackedThisPhase && isGroundVehicle(s, u)) {
      u.pinned = false;
      notes.push(u.name + ' 本階段未受攻擊，依 (10.7) 自動解除受壓制');
    }
    // 10.8.6 O-2 FAC automatic departure on its 5th turn on map
    if (!u.casualty && profileKey(s, u) === 'o-2') {
      u.facTurns = (u.facTurns || 1) + 1;
      if (u.facTurns > 5) {
        s.units = s.units.filter(x => x.id !== u.id);
        notes.push(u.name + ' 停留滿 5 回合，依 (10.8.6) 自動返航離場');
      }
    }
    // 10.8.5 Attack Helicopters stay at most 2 turns
    if (!u.casualty && profileKey(s, u) === 'uh-1m') {
      u.heliTurns = (u.heliTurns || 1) + 1;
      if (u.heliTurns > 2) {
        s.units = s.units.filter(x => x.id !== u.id);
        notes.push(u.name + ' 支援滿 2 回合，依 (10.8.5) 返航離場');
      }
    }
  }
  if (notes.length) G.note(s, '依規則 (10.5.1 / 10.7) 車輛階段收尾結算：' + notes.join('；') + '。');
}

window.FOF_AT = {
  PROFILES,
  profileKey,
  profile,
  isVehicleOrAircraft,
  isGroundVehicle,
  isAircraft,
  isAtCapable,
  isImmobileGun,
  passengers,
  passengerSteps,
  activateUnit,
  markMovedFired,
  resetPhaseFlags,
  expMod,
  spendAtAmmo,
  ambushModifier,
  applyAtResult,
  resolveVofAgainstVehicle,
  resolveAtEngagement,
  triggerReactionFire,
  validTargetsFor,
  runEnemyImpulse,
  finishVehiclesPhase
};
})();
