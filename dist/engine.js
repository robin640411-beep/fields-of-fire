/* Card-table state and rules. No network or DOM dependency. */
(() => {
"use strict";
const E = window.FOF = {};
const card = id => window.FOF_CARDS.find(c => c.id === id);
const terrain = id => typeof id==='string'?(window.FOF_COURSE_TERRAIN?.find(c=>c.id===id)||window.FOF_CAMPAIGN_TERRAIN?.find(c=>c.id===id)):window.FOF_TERRAIN.find(c => c.id === id);
E.terrainCode=t=>t.code??(typeof t.id==='number'?'N'+String(t.id).padStart(2,'0'):t.id);
const scenario = id => window.FOF_SCENARIOS.find(s => s.id === (id==='Q1'?'N1':id));
const nameAt = p => String.fromCharCode(65 + p.x) + p.y;
const same = (a,b) => a && b && a.x === b.x && a.y === b.y;
const near = (a,b) => Math.max(Math.abs(a.x-b.x), Math.abs(a.y-b.y)) === 1;
const shuffle = arr => {
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];}
  return a;
};
function note(s,msg){ s.log.push({turn:s.turn,text:msg}); if(s.log.length>500)s.log.shift(); }
function newDeck(guided){
  const pack = shuffle([...window.FOF_CARDS.map(c=>c.id),51]);
  if(!guided)return pack;
  const demo = [30,25,24,27,11,16,23,13,3,18];
  return [...demo,...pack.filter(id=>!demo.includes(id))];
}
function recordDraw(s,ids,why,remaining,reshuffle=false){
 const group={why,ids:ids.slice()};
 if(remaining)Object.assign(group,{remaining,reshuffle});
 (s.pendingDraws??=[]).push(group);
 s.last=ids.filter(id=>id!==51);
 s.drawCount+=s.last.length;
 note(s,why+'　'+ids.map(id=>id===51?'重洗牌':'#'+String(id).padStart(2,'0')).join('、'));
}
function draw(s,n,why){
  if(!Number.isInteger(n)||n<1||n>12)throw Error('抽牌數量超出範圍');
  let reshuffle=false, out=[], seen=[], remaining=[];
  while(out.length<n){
    if(!s.deck.length){
      const used=s.discard.filter(id=>!out.includes(id));
      s.deck=shuffle(used.length?used:window.FOF_CARDS.map(c=>c.id).filter(id=>!out.includes(id)));
      s.discard=s.discard.filter(id=>!s.deck.includes(id)); reshuffle=true;
    }
    const id=s.deck.shift();
    remaining.push(s.deck.length);
    seen.push(id);
    if(id===51){reshuffle=true;continue;}
    out.push(id);s.discard.push(id);
  }
  recordDraw(s,seen,why,remaining,reshuffle);
  if(reshuffle){s.deck=newDeck(false);s.discard=[];note(s,'依規則 §2 抽到重洗牌，完成本次抽牌後自動重新洗混全副 51 張行動牌。');}
  return out.map(card);
}
const templates=[
  ['hq','第 1 排部','HQ',1],['s1','第 1 班','1/1',3],['s2','第 2 班','2/1',3],['s3','第 3 班','3/1',3],
  ['lmg','輕機槍組','1/LMG',1],['at','巴祖卡組','1/AT',1],['fo','前進觀測員','Mtr FO',1]
];
const piece = (id,name,abbr,steps,x,y,side='friendly',art=id) => ({id,name,abbr,steps,x,y,side,art,exposed:false,moved:'',pinned:false,notes:''});
function hillLayers(cell){
  // Older saves recorded elevation but did not store the individual hill IDs.
  return cell.hills || Array(cell.h).fill(null);
}
const blank = (x,y,t,hills) => ({x,y,t,h:hills.length,hills,pc:null,hadPC:false,pending:false,marks:[]});
function base(id,cols,rows,guided){
  return {version:1,id,cols,rows,guided,turn:1,phase:'ready',points:0,saved:0,spent:0,
    last:[],deck:newDeck(guided),discard:[],drawCount:0,units:[],map:[],log:[],
    outcome:'',serial:0,activity:0,tracks:{},patrol:1,notes:'',objectives:{},lastPatrol:false};
}
function training(guided=true){
  const s=base('T1',3,3,guided);
  const rows=[[0,0,0],[41,42,43],[9,44,10],[17,18,19]];
  rows.forEach((r,y)=>r.forEach((t,x)=>s.map.push(blank(x,y,t,y===3&&x===1?[1]:[]))));
  s.units=templates.map(([id,n,a,steps])=>piece(id,n,a,steps,1,0));
  note(s,'七枚算子已放在 B0 集結區。'+(guided?'使用手冊前五回合的示範牌序。':'行動牌已洗混。'));
  return s;
}
function isTable(s){return s.id!=='T1';}
function at(s,p){return s.map.find(c=>same(c,p));}
function unitsAt(s,p){return s.units.filter(u=>same(u,p));}
function livingUnitsAt(s,p,side){
 return unitsAt(s,p).filter(u=>!u.casualty&&u.side!=='marker'&&(!side||u.side===side));
}
function infantryStepsAt(s,p,side){
 return livingUnitsAt(s,p,side).reduce((sum,u)=>{
  if(u.embarkedOn||u.embarked)return sum; // 5.1.5(1) Passengers embarked on vehicles do not count against card stacking
  const isVeh=window.FOF_COUNTERS?.isVehicle?.(s,u)||window.FOF_AT?.isVehicleOrAircraft?.(s,u);
  return sum+(isVeh?0:(u.steps||1));
 },0);
}
// 1.2.6 Unoccupied / Occupied / Cleared / Secured (ignoring casualties & VOF markers per 1.2.6 Note!)
function isUnoccupied(s,c){return !!c && !c.pc && !c.pending && livingUnitsAt(s,c).length===0;}
function isOccupied(s,c,side){return !!c && livingUnitsAt(s,c,side).length>0;}
function isClear(s,c){return !!c?.hadPC && !c.pc && !c.pending && !isOccupied(s,c,'enemy');}
function secured(s,c){return isClear(s,c)&&isOccupied(s,c,'friendly');}
function cardStatusLabel(s,c){
 if(!c)return '';
 if(c.y===0)return '集結區（無堆疊上限・1.2.6）';
 const f=isOccupied(s,c,'friendly'),e=isOccupied(s,c,'enemy');
 if(secured(s,c))return '已控制牌（己方佔據＋已肅清・1.2.6）';
 if(isClear(s,c))return '已肅清牌（無人・1.2.6）';
 if(f&&e)return '有人牌：雙方共同佔據（1.2.6）';
 if(f)return '有人牌：己方佔據'+(c.pc||c.pending?'（尚有 PC 待結算）':'')+'（1.2.6）';
 if(e)return '有人牌：敵方佔據（1.2.6）';
 if(c.pc||c.pending)return '潛在接敵牌（無單位但有 PC，非無人牌・1.2.6）';
 return '無人牌（1.2.6）';
}
function atThird(s){return s.units.filter(u=>u.y===3).length;}
function validPos(s,p){return p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<s.cols&&p.y>=0&&p.y<=s.rows&&!!at(s,p);}
function trainingStatus(s,u){
 if(!u)return '請選擇單位';
 if(!['command','initiative'].includes(s.phase))return '請先抽取命令牌';
 if(u.exposed||u.moved===s.phase)return '本時段已移動';
 if(s.phase==='command'&&!same(u,s.units.find(q=>q.id==='hq')))return '未與排部同牌';
 if(s.points<1||s.phase==='command'&&s.spent>=6)return '可用命令已用盡';
 return '';
}
function movers(s,uid,group){
 const u=s.units.find(q=>q.id===uid);
 if(trainingStatus(s,u))return [];
 if(!group)return [u];
 if(u.id!=='hq'||s.phase!=='command'||s.points<2||s.spent+2>6)return [];
 return unitsAt(s,u).filter(q=>!trainingStatus(s,q));
}
function allowedMove(s,uid,p,group=false){
 if(s.outcome||!validPos(s,p))return false;
 const u=s.units.find(q=>q.id===uid);
 if(!u||!near(u,p))return false;
 const moving=movers(s,uid,group);
 return moving.length>0&&(p.y===0||unitsAt(s,p).filter(v=>!v.casualty&&v.side!=='marker').concat(moving).reduce((sum,v)=>sum+(v.steps||1),0)<=16);
}
function moveTraining(s,uid,p,group=false){
 if(!allowedMove(s,uid,p,group))return false;
 const us=movers(s,uid,group),cost=group?2:1;
 for(const u of us){if(p.y!==0||u.y!==0)u.exposed=true;u.x=p.x;u.y=p.y;u.moved=s.phase;}
 s.points-=cost;s.spent+=cost;
 note(s,(group?'全排移動（'+us.length+' 枚）':us[0].name)+'移至 '+nameAt(p)+'，花費 '+cost+' 點；依規則 §4.2.2a 抵達新牌後自動標記暴露並失去原本掩蔽。');
 if(atThird(s)===7){s.outcome='win';note(s,'七枚算子全數抵達第三列，演練完成。');}
 return true;
}
function advanceTraining(s){
 if(s.outcome)return false;
 if(s.phase==='ready'){
  const c=draw(s,1,'排部啟動')[0];s.phase='command';s.spent=0;s.points=s.saved+c.command;s.saved=0;
  note(s,'依規則 §4 抽取啟動命令 '+c.command+' 點，本時段最多花費 6 點。');
 }else if(s.phase==='command'){
  s.saved=Math.min(6,s.points);const c=draw(s,1,'一般主動行動')[0];s.phase='initiative';s.spent=0;
  s.points=Math.floor(c.initiative/2);note(s,'依規則 §4 排部保留 '+s.saved+' 點；主動值 '+c.initiative+'，單排折半捨去後可用 '+s.points+' 點一般主動點。');
 }else if(s.phase==='initiative'){
  for(const u of s.units){u.exposed=false;u.moved='';}
  note(s,'依規則 §3 整理階段自動移除所有單位的暴露標記，準備進入下一回合。');s.turn++;s.phase='ready';s.points=0;s.spent=0;
 }else return false;
 return true;
}
const phases=['events','orders','enemy','retreat','vehicles','combat','cleanup'];
const phaseNames={review:'回合報告',setup:'任務設置',ready:'等待啟動',command:'排部命令',initiative:'一般主動',events:'友軍上級事件',orders:'友軍指揮',enemy:'敵軍活動',retreat:'雙方俘虜與撤退',vehicles:'反戰車戰鬥與車輛移動',combat:'雙方戰鬥',cleanup:'清理'};
function pcFor(raw){if(!raw)return null;const values=String(raw).replace('?','').split('/');return values[Math.floor(Math.random()*values.length)];}
function tabletop(id,previous=null,deferMoonlight=false,options={}){
 const m=scenario(id);if(!m)throw Error('未知任務');
 const s=base(id,m.cols,m.rows,false);s.phase='setup';
 s.vis=m.mode==='patrol'&&(!m.book||m.book==='N')&&!deferMoonlight?1+draw(s,1,'月光能見度')[0].rand[4]:0;
 s.patrolHistory=[];s.visits={way:0,primary:false,returned:false};s.xpCards={};s.attempt=1;
 if(m.urbanScenario&&window.FOF_URBAN)return window.FOF_URBAN.setupScenario(s,m);
 const campaign=window.FOF_CAMPAIGNS;
 if(campaign&&m.book&&m.book!=='N'){
   campaign.init(s,m,previous,options);note(s,'已依任務書設置地形與起始編組。');return s;
 }
 const retained=new Set((previous?.map||[]).filter(c=>c.x<m.cols&&c.y<=m.rows&&c.y>0).flatMap(c=>[c.t,...hillLayers(c).map(id=>id??1)]));
 let pool=shuffle(window.FOF_TERRAIN.map(t=>t.id).filter(id=>!retained.has(id)));
 for(let y=0;y<=m.rows;y++)for(let x=0;x<m.cols;x++){
  if(!y&&!m.staging)continue;
  let t=0,hills=[];
  if(y>0){
   const old=previous&&at(previous,{x,y});
   if(old?.t){t=old.t;hills=hillLayers(old).slice();}else{
    t=pool.pop();while(terrain(t)?.type==='hill'&&pool.length){hills.push(t);t=pool.pop();}
   }
  }
  const c=blank(x,y,t,hills);
  if(y>0){const raw=m.pcRows[y-1];c.pc=pcFor(raw);c.hidden=String(raw||'').startsWith('?');c.hadPC=!!c.pc;}
  if(m.foxholes?.row===y)c.marks.push('散兵坑 ×2');
  if(previous){const prior=at(previous,c);if(prior)c.marks=[...new Set([...c.marks,...prior.marks.filter(v=>/掩蔽|雷區|散兵坑/.test(v))])];}
  s.map.push(c);
 }
 for(const raw of new Set(m.pcRows.filter(r=>String(r).startsWith('?')))){
  const cells=s.map.filter(c=>c.y&&m.pcRows[c.y-1]===raw);
  const bag=shuffle(raw.slice(1).split('/').flatMap(ch=>Array(Math.min(16,cells.length)).fill(ch)));
  cells.forEach((c,i)=>{c.pc=bag[i];});
 }
 for(const c of s.map)c.originalPC=c.pc;
 const initialY=m.mode==='patrol'?1:m.staging?0:1;
 if(m.mode!=='patrol'){
  s.units.push(piece('co','連指揮部','CO HQ',1,1,initialY,'friendly','co-hq'));
  for(let i=1;i<=3;i++){
   const x=Math.min(i-1,m.cols-1);
   s.units.push(piece('hq'+i,'第 '+i+' 排部',i+' HQ',1,x,initialY,'friendly',i===1?'hq':'hq'+i));
   for(let j=1;j<=3;j++)s.units.push(piece('s'+i+j,j+'/'+i+' 班',j+'/'+i,3,x,initialY,'friendly',i===1?'s'+j:'p'+i+'s'+j));
  }
  for(const [i,k] of ['co-xo','first-sgt','mtr','hmg50','lmg','lmg2','at','at2','at3',...(id==='N1'?['arty-fo']:[])].entries()){
    const q=window.FOF_PIECES.find(a=>a.id===k);if(q)s.units.push(piece('base-'+k,q.name.split(' · ')[0],q.name.split(' · ')[1]||q.name,k==='mtr'?3:1,i%m.cols,initialY,'friendly',k));
  }
 }else{s.units=templates.slice(0,4).map(([key,n,a,hp])=>piece(key,n,a,hp,0,initialY));}
 if(previous){for(const u of previous.units.filter(u=>u.side==='marker'&&['cover','mines','foxhole','trench','bunker','pillbox'].includes(u.art))){s.units.push({...u,id:'u'+(++s.serial)});}}
 if(campaign&&id!=='Q1')campaign.init(s,m,previous,options);
 note(s,previous?'沿用前次任務的重疊地形。':'已設置地形。');
 note(s,'依任務書確認編組、配屬與起點，再放置目標。');return s;
}
function placeObjective(s,key,p){
 const m=scenario(s.id);if(!m||s.phase!=='setup'||!validPos(s,p)||p.y<1)return false;
 if(window.FOF_CAMPAIGNS&&!window.FOF_CAMPAIGNS.canPlace(m,key,p))return false;
 const obj=m.objectives;
 const wanted={primary:obj.primaryRow,secondary:obj.secondaryRow,position:obj.positionRow};
 if(key==='outpost'){if(!m.outpost||p.y!==m.outpost.row)return false;}
 else if(key.startsWith('way')){if(!obj.waypointRows?.includes(p.y)||!/^way[1-4]$/.test(key)||Number(key.slice(3))>obj.waypoints)return false;}
 else if(!(key in wanted)||wanted[key]==null||p.y!==wanted[key])return false;
 if(Object.entries(s.objectives).some(([k,v])=>k!==key&&same(v,p)&&(m.mode!=='patrol'||(key.startsWith('way')&&k.startsWith('way')))))return false;
 if(key==='outpost'){const old=at(s,s.objectives.outpost);if(old){old.pc=old.originalPC;old.hadPC=!!old.pc;}const now=at(s,p);now.pc=null;now.hadPC=false;}
 if(key==='position'){
  const targets=obj.positionAdjacentTo==='secondary'?[s.objectives.secondary]:[s.objectives.primary,s.objectives.secondary];
  if(!targets.some(v=>v&&near(v,p)))return false;
 }
 s.objectives[key]={x:p.x,y:p.y};
 if(key==='primary'||key==='secondary'){
  const pos=s.objectives.position;
  if(pos&&!(obj.positionAdjacentTo==='secondary'?[s.objectives.secondary]:[s.objectives.primary,s.objectives.secondary]).some(v=>v&&near(v,pos)))delete s.objectives.position;
 }
 return true;
}
function needed(s){
 const o=scenario(s.id).objectives;
 const a=[];if(scenario(s.id).outpost)a.push('outpost');if(o.primaryRow)a.push('primary');if(o.secondaryRow)a.push('secondary');if(o.positionRow)a.push('position');
 for(let i=1;i<=o.waypoints;i++)a.push('way'+i);
 return a;
}
function goals(s){
 const m=scenario(s.id),o=m.objectives, result=[];
 const bookGoals=window.FOF_CAMPAIGNS?.goals(s);if(bookGoals)return bookGoals;
 if(m.mode==='patrol')return [{name:'走訪主要目標',done:s.visits.primary},{name:'路線點 '+s.visits.way+' / 4',done:s.visits.way===4},{name:'由第二列返回第一列',done:s.visits.returned}];
 for(const k of ['primary','secondary'])if(o[k+'Row']){const p=s.objectives[k];result.push({name:k==='primary'?'確保主要目標':'確保次要目標',done:!!p&&secured(s,at(s,p))});}
 for(const y of o.clearRows||[]){const row=s.map.filter(c=>c.y===y);result.push({name:'肅清第 '+y+' 列',done:row.every(c=>isClear(s,c))});}
 return result;
}
const actNames=['未接敵','接敵','交戰','激烈交戰'];
function updateActivityLevel(s){
 if(!isTable(s))return s?.activity||0;
 let hasAnyVofOrMine=false,hasSpottedEnemy=false,occupiedUnderFire=0,sharedUnderFire=0;
 for(const c of s.map){
  const us=unitsAt(s,c).filter(u=>!u.casualty&&u.side!=='marker');
  const f=us.filter(u=>u.side==='friendly'),e=us.filter(u=>u.side==='enemy');
  const unspotted=c.marks.includes('未發現');
  if(e.length&&!unspotted)hasSpottedEnemy=true;
  const cardHasVofMark=c.marks.some(m=>/^(VOF|PDF|來襲|待發|地雷|雷區|友軍榴彈|敵軍榴彈|致命榴彈|間接迫砲|詭雷)/i.test(m));
  if(cardHasVofMark)hasAnyVofOrMine=true;
  const underFire=(us.length>0)&&(cardHasVofMark||(f.length>0&&e.length>0&&!unspotted));
  if(underFire){
   occupiedUnderFire++;
   if(f.length>0&&e.length>0)sharedUnderFire++;
  }
 }
 let next=s.activity||0;
 if(occupiedUnderFire>=2&&sharedUnderFire>=1)next=3; // 8.1 Heavily Engaged
 else if(occupiedUnderFire>=2)next=2; // 8.1 Engaged
 else if(occupiedUnderFire>=1||hasSpottedEnemy)next=1; // 8.1 Contact
 else if(!hasAnyVofOrMine&&!hasSpottedEnemy)next=0; // 8.1 Drops to No Contact ONLY when both hold
 else next=Math.max(1,next===0?0:1);
 s.activity=next;
 return next;
}
function isPhaseEmpty(s,p){
 const enemies=s.units.filter(u=>u.side==='enemy'&&!u.casualty);
 if(p==='events')return s.turn<2;
 if(p==='enemy')return s.turn<2&&enemies.length===0;
 if(p==='retreat')return !s.units.some(u=>(!u.casualty&&(/paralyzed|litter|癱瘓|擔架/.test((u.art||'')+(u.name||''))||u.latType))||(u.side==='enemy'&&u.casualty&&u.awaitCapture));
 if(p==='vehicles')return !s.units.some(u=>!u.casualty&&(window.FOF_COUNTERS?.isVehicle?.(s,u)||window.FOF_AT?.isVehicleOrAircraft?.(s,u)||u.atActivated))&&!(s.planes||[]).some(pl=>!pl.destroyed&&!pl.grounded&&pl.arrival<=s.turn&&(pl.stage===1||pl.stage===2||pl.stage===3||pl.stage===5||(pl.stage===0&&pl.planned&&pl.cargo?.length>0)));
 if(p==='combat')return !nextPC(s)&&pcCandidates(s).length===0&&enemies.length===0&&!s.map.some(c=>c.marks.some(m=>/來襲|待發|地雷命中|詭雷/.test(m)));
 return false;
}
function skipReason(s,p){
 if(p==='events')return '自動略過友軍上級事件（3.1）：第 1 回合不檢查上級事件。';
 if(p==='enemy')return '自動略過敵軍活動（3.4）：第 1 回合無敵軍事件且場上尚無敵軍。';
 if(p==='retreat')return '自動略過雙方俘虜與撤退（3.5）：場上沒有癱瘓組或擔架組。';
 if(p==='vehicles')return '自動略過反戰車與車輛階段（3.6）：場上沒有車輛單位。';
 if(p==='combat')return '自動略過雙方戰鬥（3.7）：目前沒有待判定 PC 或交火中敵軍。';
 return '';
}
function weatherVis(s){
 const m=scenario(s.id);
 if(m?.weather)return Number(s.vis||0);
 if(m?.visibilityName==='霧'||(s.id==='K1'&&s.attempt===3))return Number(s.vis||0);
 return s.raining?2:0;
}
function lightVis(s){
 return Math.max(0,Number(s.vis||0)-weatherVis(s));
}
function totalVis(s){
 return Number(s.vis||0);
}
function illumOffset(s,cell){
 if(!cell)return 0;
 let best=0;
 const check=(c,sameCard)=>{
  for(const m of c.marks||[]){
   if(/待發|pending/i.test(m))continue;
   if(/砲兵照明|空投照明|artillery.*illum|air.*illum/i.test(m))best=Math.min(best,sameCard?-3:-1);
   else if(/迫擊砲照明|迫砲照明|mortar.*illum/i.test(m))best=Math.min(best,sameCard?-2:-1);
   else if(/手持照明|照明彈|照明|hand.*illum|illumination/i.test(m)){
    if(sameCard)best=Math.min(best,-1);
    else if(/鄰牌/.test(m))best=Math.min(best,-1);
   }
  }
  for(const u of unitsAt(s,c)){
   if(u.side!=='marker')continue;
   if(u.art==='illum-artillery'||u.art==='illum-air')best=Math.min(best,sameCard?-3:-1);
   else if(u.art==='illum-mortar')best=Math.min(best,sameCard?-2:-1);
   else if(u.art==='illum-handheld'&&sameCard)best=Math.min(best,-1);
  }
 };
 check(cell,true);
 for(const adj of s.map||[])if(!same(adj,cell)&&near(adj,cell))check(adj,false);
 return best;
}
function isIlluminated(s,cell){
 // 9.2.1 Exception: If weather modifier is >= +2, no card is ever considered illuminated.
 return weatherVis(s)<2&&illumOffset(s,cell)<0;
}
function nightVisionType(u){
 if(!u)return '';
 const txt=[u.name,u.notes,u.condition,u.art,...(u.skills||[])].filter(Boolean).join(' ');
 if(/熱像|熱顯像|thermal/i.test(txt))return 'thermal';
 if(/星光|被動紅外|夜視鏡|starlight|passive\s*ir|an\/pvs|nvg/i.test(txt))return 'passive';
 if(/主動紅外|紅外線探照|active\s*ir/i.test(txt))return 'active';
 return '';
}
function smokeModAt(s,cell){
 if(!cell)return 0;
 let mod=0;
 for(const m of cell.marks||[]){
  if(/信號|[紅綠黃紫藍橙]色?煙|待發|pending/i.test(m))continue;
  if(/HC\s*煙|\+2/.test(m))mod=Math.max(mod,2);
  else if(/煙霧|煙幕|白磷|WP|CS\s*瓦斯|燃燒殘骸/i.test(m))mod=Math.max(mod,1);
 }
 return mod;
}
function effectiveVisFor(s,targetCell,shooter=null,dist=0,fromCell=null){
 const nv=nightVisionType(shooter);
 if(nv==='thermal')return 0; // 9.3.3 Thermal ignores all visibility modifiers (light, weather, smoke) at any range
 const w=weatherVis(s);
 const lit=isIlluminated(s,targetCell);
 // 9.2 Illumination offsets light only and can never make light better than Daylight (0)
 let l=Math.max(0,lightVis(s)+illumOffset(s,targetCell));
 if(nv==='passive'&&!lit)l=0; // 9.3.1 Passive IR gives 0 light modifier unless target card is illuminated
 else if(nv==='active'){
  const isVeh=/sherman|m10|m26|m48|m4|quad|tank|戰車|半履帶/i.test((shooter?.art||'')+(shooter?.name||''));
  if(dist===0||(isVeh&&dist<=1))l=0; // 9.3.2 Active IR: infantry at point-blank (0), vehicles up to close range (<=1)
 }
 const smk=Math.max(smokeModAt(s,targetCell),fromCell?smokeModAt(s,fromCell):0);
 return l+w+smk;
}
const compassDir=(dx,dy)=>(dy>0?'N':dy<0?'S':'')+(dx>0?'E':dx<0?'W':'');
function hasLosBlockingMark(s,cell){
 // 5.4 Smoke, WP, CS Gas, Burning Wreck, Incoming! & Air Strike! block LOS out of or through the card (non-reciprocal: can see IN!)
 if(!cell)return false;
 const isBlk=str=>!/信號|訊號|有色|彩色|[紅黃綠紫藍橙]色?煙|待發|待命|pending|signal|colou?red/i.test(str)
  &&/煙霧|煙幕|白磷|WP|CS\s*瓦斯|燃燒殘骸|^(?:來襲|空襲|間接迫砲)|\b(?:smoke|incoming|air strike)\b|burning.wreck/i.test(str);
 if((cell.marks||[]).some(isBlk))return true;
 return unitsAt(s,cell).some(u=>u.side==='marker'&&isBlk((u.name||'')+' '+(u.art||'')));
}
function isUnitInUpperStory(u){
 return Boolean(u&&!u.casualty&&(u.upperStory||/上層|塔樓|tower/i.test(u.shelter||'')));
}
function elevationOf(s,cell,unit=null){
 // 5.2.2 Base elevation = 1; +1 per Hill card (or printed cell.level / Embankment); +1 for Upper-Story / Church Steeple (5.2.2B)
 if(!cell)return 1;
 const base=cell.faceDown?(cell.level||1):((cell.level||(1+Number(cell.h||0)))+Number(terrain(cell.t)?.type==='Embankment'));
 if(unit)return base+(isUnitInUpperStory(unit)?1:0);
 // 5.2.1 Reciprocal LOS: if any living unit on target/source card occupies Upper-Story/Steeple, basic LOS reaches that upper story
 const hasUpper=s&&!cell.faceDown&&livingUnitsAt(s,cell).some(isUnitInUpperStory);
 return base+(hasUpper?1:0);
}
function hasWhiteEdge(cell,dir){
 if(!cell||cell.faceDown||!dir)return false;
 return [cell.t,...hillLayers(cell)].every(id=>{
  const edges=terrain(id)?.openEdges;
  return !Array.isArray(edges)||edges.includes(dir);
 });
}
function clearBordersAt(cell,entryDir,exitDir){
 // 5.2.1 & 5.2.2A Intervening card must have white borders on BOTH entry and exit; lower Hill dark borders override upper white borders
 if(!cell||cell.faceDown)return false;
 return [cell.t,...hillLayers(cell)].every(id=>{
  const edges=terrain(id)?.openEdges;
  return Array.isArray(edges)&&edges.includes(entryDir)&&edges.includes(exitDir);
 });
}
function terrainCoverFor(s,targetCell,opts={}){
 // 5.2.3 Dual Cover & Concealment + Incoming Modifier
 if(!targetCell||targetCell.faceDown)return 0;
 const t=terrain(targetCell.t);
 if(!t)return 0;
 const high=Number(t.cover||0);
 const low=t.lowCover!=null?Number(t.lowCover):high;
 let base=high;
 if(t.lowCover!=null&&t.lowCover!==t.cover){
  if(opts.isIncomingOrIndirect||opts.isSameCardOnly){
   base=low;
  }else if(Array.isArray(opts.attackerCells)&&opts.attackerCells.length>0){
   let crossesDark=false;
   for(const ac of opts.attackerCells){
    if(!ac||same(ac,targetCell))continue;
    const dx=targetCell.x-ac.x,dy=targetCell.y-ac.y,dist=Math.max(Math.abs(dx),Math.abs(dy));
    const sx=Math.sign(dx),sy=Math.sign(dy),outDir=compassDir(sx,sy),inDir=compassDir(-sx,-sy);
    if(!hasWhiteEdge(ac,outDir)||!hasWhiteEdge(targetCell,inDir)){crossesDark=true;break;}
    for(let i=1;i<dist;i++){
     const mid=at(s,{x:ac.x+i*sx,y:ac.y+i*sy});
     if(mid&&!clearBordersAt(mid,inDir,outDir)){crossesDark=true;break;}
    }
    if(crossesDark)break;
   }
   base=crossesDark?high:low;
  }
 }
 const incMod=opts.isIncomingOrIndirect?Number(t.incoming||0):0;
 return base+incMod;
}
function coverCountAt(cell){
 // 5.3 Cover Potential counts Basic Cover, Light Building, and Strong Building (NOT Upper-Story, Steeple, Fortifications, or Wrecks)
 if(!cell)return 0;
 return (cell.marks||[]).reduce((n,m)=>{
  if(/上層掩蔽|塔樓|散兵坑|戰壕|掩體|碉堡|洞穴|殘骸/.test(m))return n;
  if(/基本掩蔽|輕型建築|堅固建築|^掩蔽(\s*\+\d+)?$/.test(m)){
   const mult=Number(/×\s*(\d+)/.exec(m)?.[1]||1);
   return n+Math.max(1,mult);
  }
  return n;
 },0);
}
function isDiagonalBlockedByPdf(s,fromCell,toCell){
 // 5.1.2 Neither friendly nor enemy units may cross a Primary Direction of Fire (PDF) when moving diagonally!
 if(!s||!fromCell||!toCell)return false;
 const dx=toCell.x-fromCell.x,dy=toCell.y-fromCell.y;
 if(Math.abs(dx)!==1||Math.abs(dy)!==1)return false;
 const orthA=at(s,{x:fromCell.x,y:toCell.y}),orthB=at(s,{x:toCell.x,y:fromCell.y});
 if(!orthA||!orthB)return false;
 const nameA=nameAt(orthA),nameB=nameAt(orthB);
 const pdfTargetsFrom=c=>{
  const out=[];
  for(const m of c.marks||[]){
   const hit=/^(?:PDF|主要射向)\s*(?:→|->)?\s*([A-Z]\d+)/i.exec(m);
   if(hit)out.push(hit[1].toUpperCase());
  }
  for(const u of unitsAt(s,c)){
   if(u.side==='marker'&&u.art==='pdf'){
    const tw=u.toward||/([A-Z]\d+)\s*$/.exec((u.name||'')+' '+(u.notes||''))?.[1];
    if(tw)out.push(tw.toUpperCase());
   }
  }
  return out;
 };
 // Check any PDF ray on map whose diagonal segment passes directly between orthA and orthB
 for(const src of s.map||[]){
  for(const tgtCode of pdfTargetsFrom(src)){
   const tx=tgtCode.charCodeAt(0)-65,ty=Number(tgtCode.slice(1));
   const rdx=tx-src.x,rdy=ty-src.y,steps=Math.max(Math.abs(rdx),Math.abs(rdy));
   if(steps<1||Math.abs(rdx)!==Math.abs(rdy))continue;
   const rx=Math.sign(rdx),ry=Math.sign(rdy);
   for(let i=0;i<steps;i++){
    const p1=nameAt({x:src.x+i*rx,y:src.y+i*ry}),p2=nameAt({x:src.x+(i+1)*rx,y:src.y+(i+1)*ry});
    if((p1===nameA&&p2===nameB)||(p1===nameB&&p2===nameA))return true;
   }
  }
 }
 return false;
}
function canSeeInVis(s,fromCell,toCell,observerUnit=null,targetUnit=null){
 if(!fromCell||!toCell||toCell.faceDown)return false;
 if(fromCell.y===0||toCell.y===0)return false; // 2.5 Staging Area units cannot spot/shoot or be targeted
 if(window.FOF_URBAN&&(window.FOF_URBAN.isUrban(fromCell)||window.FOF_URBAN.isUrban(toCell))){
  if(!window.FOF_URBAN.canSeeCells(s,fromCell,toCell,observerUnit))return false;
 }
 const dx=toCell.x-fromCell.x,dy=toCell.y-fromCell.y;
 const dist=Math.max(Math.abs(dx),Math.abs(dy));
 if(dist===0)return true;
 if(dist>3)return false;
 // 5.2.1 LOS can ONLY be traced along the 8 straight cardinal/diagonal lines (never knight's-move offsets!)
 const isAircraft=u=>Boolean(u&&/^aircraft-|直升機|直昇機|航空器|砲艇機|炮艇機|\b(?:UH-?1|CH-?47|AC-?47|AH-?1|aircraft|helicopter)\b/i.test((u.art||'')+' '+(u.name||'')));
 const airborne=isAircraft(observerUnit)||isAircraft(targetUnit);
 if(!airborne&&dx!==0&&dy!==0&&Math.abs(dx)!==Math.abs(dy))return false;
 const nv=nightVisionType(observerUnit);
 // 5.4 Non-reciprocal LOS: units inside Smoke/WP/CS/Burning Wreck/Incoming!/Air Strike! CANNOT see out (even to adjacent!), unless Thermal (9.3.3)
 if(nv!=='thermal'&&!airborne&&hasLosBlockingMark(s,fromCell))return false;
 if(totalVis(s)>=2&&dist>1&&nv!=='thermal'){
  // 9.1(2) & 9.2.1: Limited Visibility caps LOS to adjacent (1) unless target card is illuminated or observer has Passive IR in clear weather
  if(!isIlluminated(s,toCell)&&!(nv==='passive'&&weatherVis(s)<2))return false;
 }
 // 5.2.1 Adjacent cards ALWAYS have LOS regardless of border color
 if(dist===1||airborne)return true;
 // 5.2.1, 5.2.2 & 5.4 Trace across intervening cards (dist === 2 or 3)
 const sx=Math.sign(dx),sy=Math.sign(dy),entryDir=compassDir(-sx,-sy),exitDir=compassDir(sx,sy);
 const fromLevel=elevationOf(s,fromCell,observerUnit),toLevel=elevationOf(s,toCell,targetUnit);
 const low=Math.min(fromLevel,toLevel),high=Math.max(fromLevel,toLevel);
 for(let i=1;i<dist;i++){
  const mid=at(s,{x:fromCell.x+i*sx,y:fromCell.y+i*sy});
  if(!mid)return false;
  if(nv!=='thermal'&&hasLosBlockingMark(s,mid))return false; // 5.4 Cannot trace LOS THROUGH Smoke/Incoming/Air Strike
  const midLevel=elevationOf(s,mid,null);
  if(midLevel>high||(low<high&&midLevel===high))return false; // 5.2.2 Higher or same-elevation plateau blocks LOS to lower card
  if(midLevel<high&&midLevel<=low)continue; // 5.2.2 Higher elevation sees over strictly lower card regardless of dark borders
  if(!clearBordersAt(mid,entryDir,exitDir))return false; // 5.2.1 & 5.2.2 Slope/equal elevation requires white entry & exit borders
 }
 return true;
}
function refreshEnemyVofAndPdf(s){
 // 3.4.2 & 3.8: Enemies firing at cards with no valid (non-casualty) targets cease fire and re-engage per 6.1.1!
 for(const c of s.map){
  if(!livingUnitsAt(s,c).length){
   c.marks=c.marks.filter(mk=>!/^VOF\s+[PSAH]\b/i.test(mk));
  }
 }
 for(const eu of s.units.filter(u=>u.side==='enemy'&&!u.casualty&&!u.pinned)){
  if(/癱瘓|擔架|觀測|paralyzed|litter|observer|\bfo\b/i.test((eu.name||'')+(eu.art||'')))continue;
  const ec=at(s,eu);
  if(!ec||ec.marks.includes('未發現'))continue;
  const inFort=Boolean(eu.covered&&ec.marks.some(m=>/掩體|碉堡|洞穴/.test(m)));
  // 5.3.2 & 5.3.4 Exception to 6.2.1: units inside Bunker/Pillbox/Cave cannot fire at same card and continue projecting VOF along fixed arrow!
  if(livingUnitsAt(s,ec,'friendly').length>0&&!inFort)continue;
  const fixedPdf=inFort?ec.marks.map(m=>/^(?:PDF|主要射向)\s*(?:→|->)?\s*([A-Z]\d+)/i.exec(m)?.[1]).find(Boolean):null;
  const maxR=/重機槍|反戰車砲|75mm|hmg|at-gun/i.test((eu.name||'')+(eu.art||''))?3:/機槍|lmg|班|gr|sq|狙擊|sniper/i.test((eu.name||'')+(eu.art||''))?2:1;
  const fTargets=s.map.filter(tc=>tc.y>0&&(!fixedPdf||nameAt(tc)===fixedPdf.toUpperCase())&&livingUnitsAt(s,tc,'friendly').length>0&&Math.max(Math.abs(tc.x-ec.x),Math.abs(tc.y-ec.y))<=maxR&&canSeeInVis(s,ec,tc,eu));
  if(!fTargets.length)continue;
  fTargets.sort((a,b)=>{
   const da=Math.max(Math.abs(a.x-ec.x),Math.abs(a.y-ec.y)),db=Math.max(Math.abs(b.x-ec.x),Math.abs(b.y-ec.y));
   if(da!==db)return da-db;
   const ea=livingUnitsAt(s,a,'friendly').some(u=>u.exposed)?1:0,eb=livingUnitsAt(s,b,'friendly').some(u=>u.exposed)?1:0;
   if(eb!==ea)return eb-ea;
   return infantryStepsAt(s,b,'friendly')-infantryStepsAt(s,a,'friendly');
  });
  const tgt=fTargets[0];
  const vof=/反戰車砲|75mm|迫擊砲|mtr/i.test((eu.name||'')+(eu.art||''))?'VOF H':/機槍|hmg|lmg|突擊|assault/i.test((eu.name||'')+(eu.art||''))?'VOF A':'VOF S';
  if(!tgt.marks.includes(vof))tgt.marks.push(vof);
 }
}
function updatePendingFireMissions(s){
 // 3.7.1(1) Remove existing Incoming! & Air Strike! VOF markers; (2) Flip Pending markers to Active; (3) Update Activity Level
 const cleared=[],flipped=[];
 for(const c of s.map){
  const hadInc=c.marks.some(m=>/^(?:來襲|空襲|間接迫砲)/.test(m));
  if(hadInc){
   c.marks=c.marks.filter(m=>!/^(?:來襲|空襲|間接迫砲)/.test(m));
   cleared.push(nameAt(c));
  }
  const nextMarks=[];
  for(const m of c.marks){
   const hit=/^待發\s*[−-]?(\d+)/.exec(m);
   if(hit){
    const inc='來襲 −'+hit[1];
    if(!nextMarks.includes(inc))nextMarks.push(inc);
    flipped.push(nameAt(c)+'（'+inc+'）');
   }else nextMarks.push(m);
  }
  c.marks=nextMarks;
 }
 s.units=s.units.filter(u=>!(u.side==='marker'&&/^incoming-/.test(u.art||'')));
 for(const u of s.units){
  if(u.side==='marker'&&/^pending-(\d+)/.test(u.art||'')){
   u.art=u.art.replace(/^pending-/,'incoming-');
   u.name=u.name.replace('待發','來襲');
  }
 }
 updateActivityLevel(s);
 if(cleared.length||flipped.length){
  note(s,'依規則 (3.7.1 火力任務更新步驟)：'+(cleared.length?'移除既有來襲／空襲標記（'+cleared.join('、')+'）':'')+(cleared.length&&flipped.length?'；':'')+(flipped.length?'待發火力翻面生效 → '+flipped.join('、'):'')+'（目前活動等級：'+actNames[s.activity]+'）。');
 }
}
function cardHasVofOrMineForPin(s,c,forSide){
 if(!c||c.y===0)return false;
 // 3.7.3 Mines count as a VOF marker whether triggered or un-triggered!
 if(c.marks.some(m=>/^(?:VOF|來襲|空襲|間接迫砲|友軍榴彈|敵軍榴彈|致命榴彈|榴彈未命中|爆破|火焰|詭雷|闊刀|地雷|雷區)/i.test(m)))return true;
 if(unitsAt(s,c).some(u=>u.side==='marker'&&/^(?:vof-|incoming-|grenade|mine|claymore|booby-trap)/.test(u.art||'')))return true;
 const oppSide=forSide==='friendly'?'enemy':'friendly';
 if(oppSide==='enemy'&&c.marks.includes('未發現'))return false;
 return livingUnitsAt(s,c,oppSide).some(u=>!/癱瘓|擔架|paralyzed|litter/i.test((u.name||'')+(u.art||'')));
}
function pinRecoveryStep(s){
 // 3.7.3 Pin Recovery Step: Unpin any vehicle or infantry unit not under any VOF marker (including un-triggered mines)
 const unpinned=[];
 for(const u of s.units){
  if(u.casualty||u.side==='marker'||!u.pinned)continue;
  const c=at(s,u);
  if(!cardHasVofOrMineForPin(s,c,u.side)){
   u.pinned=false;
   unpinned.push(u.name+'（'+nameAt(u)+'）');
  }
 }
 s.pinRecoveredTurn=s.turn;
 if(unpinned.length)note(s,'依規則 (3.7.3 壓制恢復步驟) 未受任何火力量或地雷標記影響，自動移除壓制標記：'+unpinned.join('、')+'。');
 return unpinned;
}
function processRunnersForOrders(s){
 // 4.3.2 Runners dispatched in a previous turn deliver activation orders and return to CO HQ box if normal!
 const remaining=[];
 const delivered=[],returned=[];
 for(const u of s.units){
  const isRun=u.side==='friendly'&&(u.isRunner||/^runner\d*$/i.test(u.id||''));
  if(!isRun){remaining.push(u);continue;}
  if(u.casualty){continue;}
  if(u.pinned||u.namedFireTeam||u.latType){
   // 4.3.2 Pinned or Fire-Team-face Runner cannot deliver or return yet; stays on map until normal!
   remaining.push(u);continue;
  }
  const target=u.runnerTargetHqId?s.units.find(h=>h.id===u.runnerTargetHqId):s.units.find(h=>h.side==='friendly'&&!h.casualty&&h.id!==u.id&&h.x===u.x&&h.y===u.y&&/HQ|排部|指揮部|副官|士官長/.test((h.name||'')+' '+(h.abbr||'')));
  if(target&&!target.casualty&&!target.namedFireTeam&&!target.latType&&target.x===u.x&&target.y===u.y){
   (s.hqActivatedByCo??={})[target.id]=true;
   delivered.push(target.name+'（'+nameAt(target)+'）');
  }else{
   returned.push(u.name);
  }
  s.coRunners=Math.min(2,(s.coRunners||0)+1);
 }
 s.units=remaining;
 if(delivered.length||returned.length){
  note(s,'依規則 (4.3.2 傳令兵啟動)：'+(delivered.length?'傳令兵成功送達命令並啟動 '+delivered.join('、')+'，自動返回連指揮部裝備格':'')+(delivered.length&&returned.length?'；':'')+(returned.length?returned.join('、')+' 因目標不在原處／非指揮面而返回連指揮部裝備格':'')+'（目前連部可用傳令兵：'+(s.coRunners||0)+'）。');
 }
}
function advanceTable(s){
 const m=scenario(s.id);
 if(s.outcome)return false;
 if(s.phase==='setup'){
  if(needed(s).some(k=>!s.objectives[k]))return false;
  delete s.retrySecuredCards;
  if(s.attempt>1){
   // 3.9(14) Restarting turn sequence on retry immediately updates VOF/PDF & Activity Level per Section 6
   refreshEnemyVofAndPdf(s);
   updateActivityLevel(s);
  }
  s.phase='orders';processRunnersForOrders(s);note(s,'設置完成，進入第 1 回合友軍指揮階段（3.3）。');return true;
 }
 if(s.phase==='cleanup'){
  window.FOF_MARKERS?.cleanup(s);
  window.FOF_URBAN?.cleanup(s);
  // 3.8 & 5.1.7 Evacuate friendly casualties on designated evacuation cards (Staging Area y===0 or CCP)
  let evacCount=0;
  s.units=s.units.filter(u=>{
   if(u.side==='friendly'&&u.casualty&&!u.vehicleLoss&&!u.evacuated){
    const c=at(s,u);
    const onEvacCard=u.y===0||Boolean(c&&(c.marks.some(mk=>/傷亡收集點|醫療後送|CCP/i.test(mk))||unitsAt(s,c).some(x=>x.side==='marker'&&x.art==='ccp')));
    if(onEvacCard){
     const st=Math.max(1,u.steps||1);
     evacCount+=st;
     return false;
    }
   }
   return true;
  });
  if(evacCount>0){
   s.evacuatedSteps=(s.evacuatedSteps||0)+evacCount;
   note(s,'依規則 (3.8 / 5.1.7) 清理階段從後送點／集結區撤離 '+evacCount+' 階友軍傷亡人員至指揮展示板後送格（累計後送 '+s.evacuatedSteps+' 階，結算可獲 +2 XP／階・12.1）！');
  }
  // 3.8 & 8.2.2 Defense missions remove all unresolved PC markers during Cleanup
  if(m?.mode==='defense'){
   for(const c of s.map)if(c.pc){c.pc='';c.hidden=false;c.pending=false;}
  }
  // 3.8 Remove Sniper VOF ('VOF S!') from cards without vehicle targets & 8.11.1 remove unspotted 1-step out-of-ammo enemy Fire Teams
  for(const c of s.map){
   const hasVeh=livingUnitsAt(s,c).some(u=>window.FOF_COUNTERS?.isVehicle?.(s,u)||window.FOF_AT?.isVehicleOrAircraft?.(s,u));
   if(!hasVeh)c.marks=c.marks.filter(mk=>!/^VOF\s+S!/i.test(mk));
   if(c.marks.includes('未發現')){
    for(const eu of unitsAt(s,c).filter(u=>u.side==='enemy'&&!u.casualty&&u.steps===1&&/彈藥耗盡/.test(u.condition||''))){
     eu.casualty=true;
    }
   }
  }
  // 8.3 Enemies placed without initial VOF open fire at end of Cleanup
  for(const eu of s.units.filter(u=>u.side==='enemy'&&!u.casualty&&u.holdFireUntilCleanup)){
   eu.holdFireUntilCleanup=false;
   const fCell=s.map.find(cell=>near(eu,cell)&&unitsAt(s,cell).some(f=>f.side==='friendly'&&!f.casualty));
   if(fCell&&!fCell.marks.includes('VOF S'))fCell.marks.push('VOF S');
  }
  // 3.8 Cease fire on cards with no living targets & re-engage per 6.1.1
  refreshEnemyVofAndPdf(s);
  if(s.turn>=(window.FOF_CAMPAIGNS?.turnLimit(s)||m.turns)){
   if(m.mode==='patrol'){s.phase='patrolresult';note(s,'請依任務書登錄本次巡邏結果。');return true;}
   const gs=goals(s);s.outcome=gs.length&&gs.every(g=>g.done)?'win':'loss';note(s,s.outcome==='win'?'任務目標全部達成。':'回合用盡，尚有未達成的目標。');return true;
  }
  for(const u of s.units){u.exposed=false;u.moved='';u.minePinned=false;}
  window.FOF_AT?.resetPhaseFlags?.(s);
  updateActivityLevel(s);
  const prevVis=s.vis;
  s.turn++;s.phase='events';s.foughtCells=[];s.activatedHqs=[];s.hqActivatedByCo={};s.hqSpentTurn={};s.generalPoints=0;s.activeCmd=null;delete s.pinRecoveredTurn;delete s.canUrge;
  if(window.FOF_CAMPAIGNS&&!window.FOF_CAMPAIGNS.moon(s)&&!m?.weather)s.vis=window.FOF_CAMPAIGNS.light(s);
  const visNote=s.vis!==prevVis?'；新回合能見度更新為 +'+s.vis+(totalVis(s)>=2?'（受限能見度 9.1）':''):'';
  note(s,'依規則 (3.8 / 8.1 / 8.6.4 / 9.0) 清理階段自動移除暫時標記與空牌過期火力、更新活動等級為「'+actNames[s.activity]+'」'+visNote+'，進入第 '+s.turn+' 回合。');return true;
 }
 if(s.phase==='orders'){
  // 4.1.3 & 9.1(1) Enforce Command Point Save Caps when ending Friendly Command Phase
  const lim=totalVis(s)>=2;
  const trimmed=[];
  for(const u of s.units.filter(x=>x.side==='friendly'&&!x.casualty)){
   const cur=Number(s.tracks?.[u.id]||0);
   if(cur>0){
    // 3.3.1a Battalion HQ never saves Command Points
    if(/營長|營指揮部|\bbn\b/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')+' '+(u.art||''))){
     s.tracks[u.id]=0;(s.commandAreas??={})[u.id]='done';continue;
    }
    const exp=u.experience==='veteran'?'veteran':u.experience==='green'?'green':'line';
    const cap=lim?(exp==='veteran'?6:exp==='green'?2:4):(exp==='veteran'?9:exp==='green'?3:6);
    if(cur>cap){
     trimmed.push(u.name+' 超額捨棄 '+(cur-cap)+' 點（上限 '+cap+'）');
     s.tracks[u.id]=cap;
    }
    (s.commandAreas??={})[u.id]=s.tracks[u.id]>0?'saved':'done';
   }
  }
  s.generalPoints=0;
  s.hqSpentTurn={};
  delete s.canUrge;
  if(trimmed.length)note(s,'依規則 ('+(lim?'9.1 受限能見度保留上限':'4.1.3 指揮保留上限')+') 結算保留命令點：'+trimmed.join('、')+'。');
 }
 if(s.phase==='vehicles'){
  // 11.1.1 Fuel limit: airborne helicopters in Inbound/LZ/Outbound/Loiter must advance each turn if not already moved!
  if(s.planes?.length&&s.airMovedTurn!==s.turn){
   if(window.FOF_CAMPAIGN_AIR?.advanceWaveCycle?.(s))s.airMovedTurn=s.turn;
  }
  window.FOF_AT?.finishVehiclesPhase?.(s);
 }
 let idx=phases.indexOf(s.phase);if(idx<0||idx>=phases.length-1)return false;
 const skipped=[];
 do{
  idx++;
  s.phase=phases[idx];
  if(s.phase==='orders')processRunnersForOrders(s);
  if(s.phase==='vehicles'&&window.FOF_AT){
   // 10.4 & 10.5.1 Activate enemy vehicles & unpinned enemy AT units; Attacker goes first!
   for(const eu of s.units.filter(u=>u.side==='enemy'&&!u.casualty)){
    if(window.FOF_AT.isVehicleOrAircraft(s,eu)||(!eu.pinned&&window.FOF_AT.isAtCapable(s,eu)))window.FOF_AT.activateUnit(eu);
   }
   // Re-introduce any undamaged aborted aircraft from previous turn (10.7 / 10.8.5 / 10.8.6)
   if(Array.isArray(s.abortedAircraft)&&s.abortedAircraft.length){
    const back=s.abortedAircraft.filter(a=>(a.abortedTurn||0)<s.turn);
    s.abortedAircraft=s.abortedAircraft.filter(a=>(a.abortedTurn||0)>=s.turn);
    for(const a of back){a.atDone=false;window.FOF_AT.activateUnit(a);s.units.push(a);}
   }
   s.atTurnSide=m?.mode==='defense'?'enemy':'friendly';
  }
  if(s.phase==='combat'){
   revealPCs(s);
   updatePendingFireMissions(s);
   // 3.7.3 If no PCs are pending resolution, immediately run Pin Recovery Step before checking if Combat Effects is empty!
   if(!nextPC(s)&&pcCandidates(s).length===0)pinRecoveryStep(s);
  }
  if(s.phase!=='cleanup'&&s.phase!=='orders'&&isPhaseEmpty(s,s.phase)){
   skipped.push(skipReason(s,s.phase));
  }else{
   break;
  }
 }while(idx<phases.length-1);
 if(skipped.length)note(s,skipped.join(' ')+' 直接進入'+phaseNames[s.phase]+'。');
 else note(s,'依規則 (3) 順序進入'+phaseNames[s.phase]+'。');
 return true;
}
function eligiblePCs(s){
 return s.map.filter(c=>c.pc&&unitsAt(s,c).some(u=>u.side==='friendly'&&!u.casualty));
}
function setPC(s,c,grade,hidden,adding=false){
 if(!c||grade!==null&&!['A','B','C'].includes(grade))return false;
 if(adding&&c.pc&&grade){grade=[grade,c.pc].sort()[0];hidden=false;}
 c.pc=grade;c.hidden=!!grade&&hidden;
 if(s.phase==='setup'){c.originalPC=grade;c.hadPC=!!grade;}
 s.pcOrder=null;
 return true;
}
function revealPCs(s){for(const c of eligiblePCs(s))c.hidden=false;}
function pcCandidates(s){
 if(s.phase!=='combat'||s.map.some(c=>c.pending))return [];
 const list=eligiblePCs(s).sort((a,b)=>a.pc.localeCompare(b.pc)||a.y-b.y||a.x-b.x);
 const grade=list[0]?.pc;
 return list.filter(c=>c.pc===grade);
}
function nextPC(s){
 const list=pcCandidates(s);
 return list.find(c=>nameAt(c)===s.pcOrder)||(list.length===1?list[0]:null);
}
function choosePC(s){
 const list=pcCandidates(s);if(nextPC(s)||list.length<2)return false;
 revealPCs(s);
 // With more than twelve tied cards, use two printed columns and redraw unused slots.
 let index;
 if(list.length<=12)index=draw(s,1,'同級 PC 順序・R'+list.length)[0].rand[list.length]-1;
 else{const groups=Math.ceil(list.length/12);
   do{const row=draw(s,1,'同級 PC 順序・分組')[0].rand[groups]-1;
      index=row*12+draw(s,1,'同級 PC 順序・組內')[0].rand[12]-1;
   }while(index>=list.length);
 }
 s.pcOrder=nameAt(list[index]);note(s,'同級候選依序為 '+list.map(nameAt).join('、')+'。下一枚 PC 為 '+s.pcOrder+'。');return true;
}
function resolveContactPlacement(s,c,maxRange,allowSame){
 // 9.1(2) & 9.2.1 Limited Visibility caps LOS to adjacent (1) unless friendly trigger card c is illuminated
 const rangeCap=(totalVis(s)>=2&&!isIlluminated(s,c))?Math.min(maxRange,1):maxRange;
 const dirs=[
  {dx:0,dy:1,label:'前方'},
  {dx:-1,dy:1,label:'左前方'},
  {dx:1,dy:1,label:'右前方'},
  {dx:-1,dy:0,label:'左側'},
  {dx:1,dy:0,label:'右側'}
 ];
 const rCard=draw(s,1,'敵軍接觸方向 '+nameAt(c)+'（8.4.2）')[0];
 const startIdx=((rCard?.rand?.[5]||1)-1)%dirs.length;
 const order=[...dirs.slice(startIdx),...dirs.slice(0,startIdx)];
 const isLegal=cell=>{
  if(!cell)return false;
  const us=unitsAt(s,cell);
  if(us.some(u=>u.side==='enemy'&&!u.casualty))return false;
  if(us.some(u=>u.side==='friendly'&&!u.casualty))return false;
  if(cell.marks.some(m=>/^VOF\b/i.test(m)))return false;
  return true;
 };
 for(const dir of order){
  let best=null,bestDist=0;
  for(let d=1;d<=rangeCap;d++){
   const cell=at(s,{x:c.x+dir.dx*d,y:c.y+dir.dy*d});
   if(!cell)break;
   // Cannot fire through other friendly units on intermediate cards (8.4.3)
   if(d>1){
    const prev=at(s,{x:c.x+dir.dx*(d-1),y:c.y+dir.dy*(d-1)});
    if(prev&&unitsAt(s,prev).some(u=>u.side==='friendly'&&!u.casualty))break;
   }
   if(isLegal(cell)){best=cell;bestDist=d;}
  }
  if(best){
   // 8.4.4 Remove intervening same-elevation PC markers along line of fire
   const removedPCs=[];
   for(let d=1;d<bestDist;d++){
    const mid=at(s,{x:c.x+dir.dx*d,y:c.y+dir.dy*d});
    if(mid&&mid.pc&&(mid.h||0)<=(c.h||0)){
     removedPCs.push(nameAt(mid)+' (PC '+mid.pc+')');
     mid.pc='';mid.hidden=false;mid.pending=false;
    }
   }
   if(best.faceDown)best.faceDown=false;
   return {cell:best,dirLabel:dir.label,dist:bestDist,removedPCs};
  }
 }
 return {cell:c,dirLabel:'同牌（零距離）',dist:0,removedPCs:[]};
}
function autoDeployContact(s,c,item,rollNote){
 const t=item.title||'';
 const spawned=[],addedEnemyMarks=[],addedTargetMarks=[];
 const isHazardOnly=/地雷|來襲砲火|砲擊|迫擊砲火力|照明/.test(t)&&!/狙擊|機槍|碉堡|據點|陣地|指揮|反戰車|高射砲|巡邏|機動|火力基地/.test(t);
 const maxRange=/狙擊手|重機槍|高射砲|反戰車|迫擊砲|火力基地/.test(t)?3:/巡邏|機動/.test(t)?1:2;
 const place=isHazardOnly?{cell:c,dirLabel:'同牌',dist:0,removedPCs:[]}:resolveContactPlacement(s,c,maxRange,false);
 const ec=place.cell;
 const originGrade=c.contactGrade||c.originalPC||'B';
 const addEnemy=(name,abbr,art,steps=2,extra={})=>{
  const id='auto-'+s.turn+'-'+(s.units.length+1)+'-'+Math.random().toString(36).slice(2,5);
  const u=piece(id,name,abbr,steps,ec.x,ec.y,'enemy',art);
  u.originPC=originGrade;
  u.experience=scenario(s.id)?.enemy?.experience||'line';
  if(window.FOF_URBAN?.isUrban(ec)){
   // 13.8.3 Urban PC placement: patrols/vehicles deploy in Street; defenders/snipers deploy in Building / Upper Floor
   const inSt=/巡邏|機動|街口|反戰車砲/.test(name+t);
   u.urbanZone=inSt?'S':'B1';
   u.urbanLevel=(!inSt&&/狙擊|觀測/.test(name)&&window.FOF_URBAN.maxLevelFor(ec,'B1')>=1)?1:0;
  }
  Object.assign(u,extra);
  s.units.push(u);
  spawned.push(name);
 };
 const addEnemyMark=m=>{
  // 8.5 Cannot mark Unspotted if card is point-blank (dist===0) or already has spotted enemies
  if(m==='未發現'){
   const existingSpotted=unitsAt(s,ec).some(u=>u.side==='enemy'&&!u.casualty&&!ec.marks.includes('未發現')&&!spawned.includes(u.name));
   if(place.dist===0||existingSpotted)return;
  }
  if(!ec.marks.includes(m)){ec.marks.push(m);addedEnemyMarks.push(m);}
 };
 const addTargetMark=m=>{
  if(!c.marks.includes(m)){c.marks.push(m);addedTargetMarks.push(m);}
 };
 if(/地雷/.test(t)){
  addTargetMark('地雷');
  for(const u of unitsAt(s,c).filter(x=>!x.casualty&&x.side!=='marker')){
   const mCards=draw(s,3,'地雷觸發檢查 '+u.name+'（7.9.1 / 8.7.1）');
   if(mCards.some(x=>x.bursts>0||x.short)){
    u.minePinned=true;
    if(!c.marks.includes('地雷命中 −4'))c.marks.push('地雷命中 −4');
   }
  }
 }
 if(/詭雷/.test(t)){addTargetMark('詭雷 −4');}
 if(/來襲砲火|砲擊|迫擊砲火力/.test(t)){addTargetMark('來襲砲火');addTargetMark('VOF H');}
 if(/照明/.test(t)){addTargetMark('手持照明');window.FOF_TERRAIN_VISIBILITY?.refresh(s);}
 if(/狙擊手/.test(t)){addEnemy('德軍狙擊手','Sniper','de-sniper',1);addEnemyMark('未發現');addTargetMark('VOF S');addTargetMark('VOF S!');}
 if(/重機槍/.test(t)){addEnemy('德軍重機槍組','1/HMG','de-hmg',2,{ammo:6});addEnemyMark('未發現');addTargetMark('VOF A');}
 else if(/輕機槍|機槍巢/.test(t)){addEnemy('德軍輕機槍組','1/LMG','de-lmg',2,{ammo:6});addTargetMark('VOF A');}
 if(/碉堡/.test(t)){addEnemy('德軍重機槍組','1/HMG','de-hmg',2,{ammo:6});addEnemy('德軍第 1 擲彈兵班','1/Gp','de-gr1',2);addEnemyMark('碉堡 +4');addEnemyMark('未發現');addTargetMark('VOF A');}
 else if(/強化防禦|堅固據點/.test(t)){addEnemy('德軍第 1 擲彈兵班','1/Gp','de-gr1',3);addEnemy('德軍輕機槍組','1/LMG','de-lmg',2,{ammo:6});addEnemyMark('掩體 +3');addTargetMark('VOF A');}
 else if(/防禦陣地/.test(t)){addEnemy('德軍第 1 擲彈兵班','1/Gp','de-gr1',2);addEnemyMark('戰壕 +2');addTargetMark('VOF S');}
 if(/指揮所/.test(t)){addEnemy('德軍領隊','Leader','de-leader',1);addEnemy('德軍第 1 擲彈兵班','1/Gp','de-gr1',2);addEnemyMark('散兵坑 +1');}
 if(/迫擊砲/.test(t)){addEnemy('德軍迫擊砲班','81mm Mtr','de-mtr',2,{ammo:4});addEnemyMark('散兵坑 +1');addEnemyMark('未發現');}
 if(/高射砲|反戰車|重武器/.test(t)){addEnemy('德軍反戰車砲','75mm AT','de-75',2,{ammo:4});addEnemyMark('掩體 +3');addEnemyMark('未發現');addTargetMark('VOF H');}
 if(/人海/.test(t)){addEnemy('敵軍人海衝鋒第 1 班','Wave 1','de-assault',3);addEnemy('敵軍人海衝鋒第 2 班','Wave 2','de-assault',3);addTargetMark('VOF A');}
 else if(/巡邏|機動/.test(t)){addEnemy('德軍突擊組','Assault','de-assault',2,{holdFireUntilCleanup:true});} // 8.3 Spotted, holds VOF until Cleanup
 if(/火力基地/.test(t)){addEnemy('德軍重機槍組','1/HMG','de-hmg',2,{ammo:6});addEnemy('德軍火力組','Fire','de-fire',2);addEnemyMark('戰壕 +2');addTargetMark('VOF A');}
 if(!spawned.length&&!addedEnemyMarks.length&&!addedTargetMarks.length){
  addEnemy('敵軍火力組','Enemy','de-fire',2);addTargetMark('VOF S');
 }
 // 8.5 If any spotted enemy shares ec, clear Unspotted
 if(ec.marks.includes('未發現')&&place.dist===0)ec.marks=ec.marks.filter(m=>m!=='未發現');
 c.pending=false;
 const prevAct=s.activity;
 updateActivityLevel(s);
 const actNote=s.activity!==prevAct?'；活動等級依 (8.1) 由「'+actNames[prevAct]+'」更新為「'+actNames[s.activity]+'」':'（目前活動等級：'+actNames[s.activity]+'）';
 const parts=[];
 if(spawned.length)parts.push('敵軍配置於 '+nameAt(ec)+'（方向：'+place.dirLabel+(place.dist?'・距離 '+place.dist+' 格':'')+'）：'+spawned.join('、')+(addedEnemyMarks.length?'（'+addedEnemyMarks.join('、')+'）':''));
 if(addedTargetMarks.length)parts.push('觸發牌 '+nameAt(c)+' 標記：'+addedTargetMarks.join('、'));
 if(place.removedPCs.length)parts.push('依 (8.4.4) 移除射線同高度 PC：'+place.removedPCs.join('、'));
 const reason='依規則 (8.3 / 8.4) 抽中「'+t+'」'+rollNote+'，'+parts.join('；')+actNote+'。';
 c.contactDetail='組合 '+item.id+'・'+t+rollNote+' — '+reason;
 note(s,nameAt(c)+' '+c.contactDetail);
}
function contactGroup(s,c){
 const tabs=window.FOF_TABLES?.[s.id]?.contact;
 const grade=c.contactGrade||c.originalPC;
 if(!c.pending||!tabs)return false;
 const book=window.FOF_BOOKS?.[scenario(s.id).book];
 const chosen=book?.selectContact?book.selectContact(s,c,grade):window.FOF_CAMPAIGNS?.selectTab(s,c,tabs)||tabs[grade];
 if(!chosen)return false;
 if(chosen.fixed||chosen.automatic){
  const item=chosen.fixed||chosen.results[0];
  autoDeployContact(s,c,item,'（固定組合）');
  return true;
 }
 const r=draw(s,1,'接敵組合 '+nameAt(c))[0].rand[chosen.rand], item=chosen.results[r-1];
 autoDeployContact(s,c,item,'（R'+chosen.rand+'＝'+r+'）');
 return true;
}
function pcCheck(s,c){
 if(!isTable(s)||!c||nextPC(s)!==c)return false;
 revealPCs(s);updateActivityLevel(s);s.pcOrder=null;
 const actIdx=s.activity||0;
 const n=({A:[0,7,5,3],B:[0,5,3,2],C:[4,3,2,1]})[c.pc]?.[actIdx];if(n===undefined)return false;
 const grade=c.pc;const cs=n?draw(s,n,'潛在接敵 '+nameAt(c)+'（PC '+grade+'・'+actNames[actIdx]+'・8.2.4）'):[];
 c.pending=n===0||cs.some(a=>a.contact);c.hidden=false;c.pc=null;
 c.contactGrade=grade;c.contactDetail='';
 if(c.pending){
  if(n===0)note(s,nameAt(c)+' 的 PC '+grade+' 在「'+actNames[actIdx]+'」狀態依規則 (8.2.4) 為 Auto（自動觸發接敵，無須抽牌）！');
  contactGroup(s,c);
 }else{
  updateActivityLevel(s);
  note(s,nameAt(c)+'（PC '+grade+'，活動等級：'+actNames[actIdx]+'）依規則 (8.2.4) 抽 '+n+' 張牌未出現 Contact 圖示，安全移除 PC 標記。');
 }
 // 3.7.3 Once the final PC on the map is resolved, automatically execute Pin Recovery Step before 3.7.4 Combat Effects!
 if(!nextPC(s)&&pcCandidates(s).length===0&&s.pinRecoveredTurn!==s.turn){
  pinRecoveryStep(s);
 }
 return true;
}
function hqEvent(s){
 const side=s.phase==='events'?'friendly':s.phase==='enemy'?'enemy':null;
 if(!side||s.turn<2||s.outcome||!window.FOF_TABLES?.[s.id])return false;
 const k=s.turn+'-'+side;if(s.events?.[k])return false;s.events=s.events||{};
 const first=draw(s,1,side==='friendly'?'友軍 HQ 檢查':'敵軍 HQ 檢查')[0];
 const sideLabel=side==='friendly'?'友軍':'敵軍';
 let detail='依規則 (3) 檢查'+sideLabel+'上級事件：抽出的行動牌未出現 HQ 圖示，本階段沒有觸發額外事件。';
 if(first.hq){const tab=window.FOF_TABLES[s.id][side].find(t=>t.from<=s.turn&&t.to>=s.turn);const n=draw(s,1,'上級事件表')[0].rand[tab.rand],e=tab.results[n-1];
  detail='依規則 (3) 牌面出現 HQ 圖示，觸發'+sideLabel+'事件「'+e.title+'」（R'+tab.rand+'＝'+n+'）：'+e.text+(e.xp?' 達成後可另記 '+e.xp+' XP。':'');
  if(['反攻','反擊'].includes(e.title)){
   s.counterUntil=s.turn+2;
   // 8.2.3 Counterattack adds PC A on top-row or friendly-adjacent cards (highest letter kept, revealed)
   const added=[];
   for(const cell of s.map){
    if(cell.y===s.rows&&!unitsAt(s,cell).some(u=>u.side==='enemy'&&!u.casualty)){
     setPC(s,cell,'A',false,true);
     added.push(nameAt(cell));
    }
   }
   if(added.length)detail+='（依 8.2.3 於 '+added.join('、')+' 追加／升級為 PC A。）';
  }
  if(e.title==='彈藥補給'){
   const u=s.units.find(x=>x.side==='friendly'&&Number.isFinite(x.ammo));
   if(u){u.ammo+=4;detail+='（系統已自動為 '+u.name+' 增加 4 發彈藥，目前共 '+u.ammo+' 發。）';}
  }
  if(side==='enemy'&&/滲透|增援|小隊|班|組/.test(e.title+' '+e.text)&&!/反攻|反擊/.test(e.title)){
   const topCells=s.map.filter(c=>c.y===s.rows);
   const ec=topCells[draw(s,1,'敵軍上級事件進場位置')[0].rand[Math.max(2,topCells.length)]-1]||topCells[0];
   if(ec){
    const eu=piece('u'+(++s.serial),'事件增援敵軍','Enemy',2,ec.x,ec.y,'enemy','de-fire');
    eu.hqEventTurn=s.turn; // 3.2.1 & 3.4.1 Exempt from Activity Check this turn!
    s.units.push(eu);
    updateActivityLevel(s);
    detail+='（依 3.2.1 / 3.4.1 於 '+nameAt(ec)+' 部署事件敵軍，本回合不再重複作活動檢定。）';
   }
  }
 }s.events[k]=detail;note(s,detail);return detail;
}
function validSave(s,inDraw=false){
 if(!s)return false;
 if(s.series&&!window.FOF_SERIES?.valid(s))return false;
 if(s.drawOrder&&!window.FOF_TABLE_DRAW?.validForState(s,s.drawOrder))return false;
 if(s.tableRun){
  const run=s.tableRun;
  if(inDraw||s.drawOrder||!run.after||run.after.id!==s.id||run.after.drawOrder||!window.FOF_TABLE_DRAW?.validForState(s,run.order)||!validSave(run.after,true))return false;
  const groups=run.after.pendingDraws;
  if(!groups?.length||!groups.every(g=>Array.isArray(g.remaining)&&g.remaining.length===g.ids.length&&g.remaining.every(n=>Number.isInteger(n)&&n>=0&&n<=51)))return false;
  if(window.FOF_COURSE?.has(s.id)){
   const cards=window.FOF_COURSE.current(s)?.cards;
   if(s.reading||!run.after.reading||run.after.cursor!==s.cursor||groups.length!==1||groups[0].ids.length!==cards?.length||
      !cards.every((id,i)=>id===groups[0].ids[i])||!!groups[0].reshuffle!==cards.includes(51))return false;
  }
  const total=groups.reduce((n,g)=>n+g.ids.length+Number(!!g.reshuffle),0);
  if(!Number.isInteger(run.shown)||run.shown<1||run.shown>=total)return false;
 }
 if(s?.commandAreas!==undefined&&(!s.commandAreas||typeof s.commandAreas!=='object'||Array.isArray(s.commandAreas)||!Object.values(s.commandAreas).every(area=>['ready','available','saved','done','carried'].includes(area))))return false;
 if(!s||![s.pendingDraws,s.recentDraws].every(b=>b===undefined||(Array.isArray(b)&&b.length<=2000&&b.every(g=>g&&typeof g.why==='string'&&Array.isArray(g.ids)&&g.ids.length>0&&g.ids.length<=60&&g.ids.every(id=>Number.isInteger(id)&&id>=1&&id<=51)))))return false;
 if(window.FOF_COURSE?.has(s.id))return window.FOF_COURSE.validSave(s);
 if(!s||s.version!==1||!(s.id==='T1'||scenario(s.id))||!Array.isArray(s.map)||!Array.isArray(s.units)||!Array.isArray(s.log)||!Array.isArray(s.deck)||!Array.isArray(s.discard)||!Array.isArray(s.last)||typeof s.objectives!=='object'||!s.objectives||!s.tracks||!Number.isInteger(s.turn)||s.turn<1)return false;
 const m=scenario(s.id),cols=m?m.cols:3, rows=m?m.rows:3;
 const extendX=m&&['N6','N7','K6','K7'].includes(s.id)?2:0,extendY=m?.maxAdditionalRows||Number(s.id==='VN5');
 if(!Number.isInteger(s.cols)||!Number.isInteger(s.rows)||s.cols<cols||s.cols>cols+extendX||s.rows<rows||s.rows>rows+extendY||s.map.length!==(s.rows+(m&&!m.staging?0:1))*s.cols||s.units.length>900||s.log.length>500)return false;
 if(!(s.id==='T1'?['ready','command','initiative']:s.id==='Q1'?['ready','command','initiative','review']:['setup','patrolresult',...phases]).includes(s.phase)||!['','win','loss'].includes(s.outcome))return false;
 if(!s.deck.concat(s.discard,s.last).every(n=>Number.isInteger(n)&&n>=1&&n<=51)||!s.last.every(n=>n!==51))return false;
 if(!s.map.every(c=>c&&validPos(s,c)&&(!c.y||terrain(c.t))&&Array.isArray(c.marks)&&(!c.pc||['A','B','C'].includes(c.pc))))return false;
 if(!s.map.every(c=>Number.isInteger(c.h)&&c.h>=0&&c.h<=(Array.isArray(c.hills)?55:6)&&
     (c.hills===undefined||(Array.isArray(c.hills)&&c.hills.length===c.h&&
       c.hills.every(id=>id===null||terrain(id)?.type==='hill')))))return false;
 if(window.FOF_TERRAIN_VISIBILITY&&!window.FOF_TERRAIN_VISIBILITY.validReserve(s,m))return false;
 if(new Set(s.map.map(nameAt)).size!==s.map.length)return false;
 if(!s.units.every(u=>u&&validPos(s,u)&&typeof u.name==='string'&&typeof u.id==='string'&&['friendly','enemy','marker'].includes(u.side)))return false;
 if(!s.log.every(e=>e&&typeof e.text==='string')||!Object.values(s.objectives).every(p=>validPos(s,p)))return false;
 if(new Set(s.units.map(u=>u.id)).size!==s.units.length||s.units.some(u=>!Number.isInteger(u.steps)||u.steps<0||u.steps>16||typeof u.abbr!=='string'))return false;
 if(s.id!=='T1'){
  if(!Number.isInteger(s.vis)||s.vis<0||s.vis>5||!Number.isInteger(s.patrol)||s.patrol<1||s.patrol>3||!s.visits||!Number.isInteger(s.visits.way)||s.visits.way<0||s.visits.way>4||!Array.isArray(s.patrolHistory)||s.patrolHistory.length>3||!s.xpCards||typeof s.xpCards!=='object'||!Number.isInteger(s.attempt))return false;
  if(!s.patrolHistory.every(p=>p&&typeof p.ok==='boolean'&&Number.isInteger(p.xp))||!Object.values(s.xpCards).every(Number.isFinite))return false;
  if(s.id==='Q1'&&(!Array.isArray(s.roundReport)||s.roundReport.some(v=>typeof v!=='string')))return false;
 }
 if(s.id==='T1'&&(s.units.length!==7||!templates.every(t=>s.units.some(u=>u.id===t[0]))))return false;
 return ['points','saved','spent','serial','drawCount','activity'].every(k=>Number.isInteger(s[k])&&s[k]>=0)&&s.activity<=3;
}
Object.assign(E,{hillLayers,hqEvent,card,terrain,scenario,nameAt,same,near,at,unitsAt,livingUnitsAt,infantryStepsAt,isUnoccupied,isOccupied,cardStatusLabel,shuffle,note,draw,recordDraw,training,tabletop,isTable,trainingStatus,atThird,movers,allowedMove,moveTraining,advanceTraining,advanceTable(s){const old=s.phase,ok=advanceTable(s);if(ok&&window.FOF_CAMPAIGNS&&s.id!=='Q1'&&scenario(s.id)?.book)window.FOF_CAMPAIGNS.afterPhase(s,old);return ok;},placeObjective,needed,goals,pcCheck,pcCandidates,nextPC,choosePC,contactGroup,setPC,secured,isClear,phaseNames,validSave,piece,updateActivityLevel,weatherVis,lightVis,totalVis,illumOffset,isIlluminated,nightVisionType,smokeModAt,effectiveVisFor,hasLosBlockingMark,isUnitInUpperStory,elevationOf,hasWhiteEdge,clearBordersAt,terrainCoverFor,coverCountAt,isDiagonalBlockedByPdf,canSeeInVis,updatePendingFireMissions,pinRecoveryStep,refreshEnemyVofAndPdf,processRunnersForOrders});
})();
