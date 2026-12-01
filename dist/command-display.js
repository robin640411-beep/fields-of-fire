/* The WWII/Korea and Vietnam sheets have different ready boxes and turn tracks. */
(() => {
'use strict';
const imageRoot='assets/command/', boardImage=imageRoot+'us-wwii-korea.webp';
const sheets={
 standard:{image:boardImage,label:'二戰與韓戰',ready:['co','pl1','pl2','pl3','xo','sgt','hmg','tank1','tank2'],spacing:60.4,firstTurn:81,turnWidth:54,turns:12},
 vietnam:{image:'assets/fm2/us-vietnam.webp',label:'越戰',ready:['co','pl1','pl2','pl3','pl4','xo','sgt','tank1'],spacing:67.8,firstTurn:87,turnWidth:64.8,turns:10}
};
const printedCommands=new Set([...sheets.standard.ready,...sheets.vietnam.ready]);
const artSlots={'co-hq':'co',hq:'pl1',hq2:'pl2',hq3:'pl3','vn-hq4':'pl4','co-xo':'xo','first-sgt':'sgt','kr-hmg-hq':'hmg'};
const areas={ready:'待用（啟動完成面）',activated:'已獲行動資格（可用命令面・待翻牌決定點數）',available:'命令記錄區',saved:'保留命令點區',done:'啟動已完成'};
const phases={friendly:0,orders:2,enemy:3,retreat:4,vehicles:5,combat:6,cleanup:7};
const phaseLabels=['友軍上級事件','敵軍活動（防禦任務）','友軍命令','敵軍活動','雙方俘虜與撤退','反戰車戰鬥與車輛移動','雙方戰鬥','整理'];
const areaCodes=new Set([...Object.keys(areas),'carried']);
const number=n=>Math.max(0,Math.min(99,Math.trunc(Number(n)||0)));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function printedSlot(unit){
 if(!unit)return null;
 const name=(unit.name+' '+unit.abbr).replace(/\s/g,'');
 if(/第[2二]戰車排(?:部|HQ|指揮部)|2(?:nd)?TANKPLT/i.test(name))return 'tank2';
 if(/第[1一]戰車排(?:部|HQ|指揮部)|1(?:st)?TANKPLT/i.test(name))return 'tank1';
 // The Normandy roster numbers its vehicles, including the HQ vehicle, from 1.
 if(unit.abbr==='armor1'&&unit.art==='sherman')return 'tank1';
 if(unit.abbr==='armor1'&&unit.art==='m10')return 'tank2';
 if(unit.art==='kr-m26'&&/戰車排HQ/i.test(name))return 'tank2';
 if(/戰車排HQ|M48HQ/i.test(name))return 'tank1';
 if(/重機槍排(?:部|HQ)|HMGPLT(?:HQ)?/i.test(name))return 'hmg';
 if(Object.hasOwn(artSlots,unit.art))return artSlots[unit.art];
 return null;
}
function campaignMarkers(s){
 const eligible=s.units.filter(u=>u.side==='friendly'&&(printedSlot(u)||/HQ|排部|指揮部|副官|士官長/.test(u.name+' '+u.abbr)));
 const hasBnOnMap=eligible.some(u=>!u.casualty&&/營長|營指揮部|\bbn\b/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')));
 const drawnSet=new Set(s.activatedHqs||[]),doneSet=new Set(s.finishedHqs||[]);
 const ids=new Set([...eligible.map(u=>u.id),...Object.keys(s.tracks)]);
 return Array.from(ids,id=>{
  const u=eligible.find(v=>v.id===id)||(s.offboard||[]).find(v=>v.id===id),points=number(s.tracks[id]);
  const stored=s.commandAreas?.[id];
  const isCoLike=Boolean(u&&!/營長|營指揮部|\bbn\b/i.test((u.name||'')+' '+(u.abbr||''))&&/連指揮部|CO HQ/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')));
  const onCmdFace=Boolean(u&&!u.namedFireTeam&&!u.latType);
  const hasActEligibility=stored==='activated'||(s.phase==='orders'&&s.activeCmd!==id&&!drawnSet.has(id)&&!doneSet.has(id)&&onCmdFace&&Boolean(s.hqActivatedByCo?.[id]||(isCoLike&&!s.coCommsLost&&(s.coActivatedByBn||!hasBnOnMap))));
  let area=areaCodes.has(stored)?stored:points?'available':'ready';
  let face='complete';
  if(area==='carried'){
   area=points?'saved':'ready';
   face=hasActEligibility?'commands':'complete';
  }else if(area==='activated'||(area==='ready'&&hasActEligibility)){
   area='activated';
   face='commands';
  }else if(area==='available'){
   if(!points){
    area=hasActEligibility?'activated':'ready';
    face=hasActEligibility?'commands':'complete';
   }else{
    face='commands';
   }
  }
  return {id,label:u?.name||id,slot:printedSlot(u),points,area,face};
 });
}
function assign(s,id,area,points){
 if(!areaCodes.has(area)||!campaignMarkers(s).some(m=>m.id===id))return false;
 points=number(points);
 if(area==='ready'||area==='done'||area==='activated')points=0;
 else if(!points)area='done';
 (s.commandAreas??={})[id]=area;s.tracks[id]=points;
 return true;
}
function adjust(s,id,delta){
 const marker=campaignMarkers(s).find(m=>m.id===id);
 if(!marker)return false;
 const points=number(marker.points+delta);
 return assign(s,id,marker.area==='saved'?'saved':'available',points);
}
function newRound(s){
 for(const [id,area] of Object.entries(s.commandAreas||{})){
  if(area==='saved')assign(s,id,'carried',s.tracks[id]);
  if(area==='done'||area==='activated')assign(s,id,'ready',0);
 }
}
function snapshot(s){
 if(window.FOF_COURSE.has(s.id))return window.FOF_LESSON_COMMANDS(s.id,s.cursor,s.reading);
 if(s.id==='T1'||s.id==='Q1'){
  const shared=s.id==='Q1',active=s.phase==='command',between=s.phase==='ready';
  const points=active?s.points:s.saved;
  const area=active?(points?'available':'done'):between?(points?'available':'ready'):(points?'saved':'done');
  const markers=[{id:shared?'shared':'pl1',slot:shared?null:'pl1',label:shared?'連隊共用命令':'第 1 排部',area,face:active&&points?'commands':'complete',points}];
  if(s.phase==='initiative')markers.push({id:'general',label:'一般主動',points:s.points});
  return {markers,phase:s.phase==='review'?'cleanup':'orders'};
 }
 return {markers:campaignMarkers(s),phase:s.phase==='events'?'friendly':s.phase};
}
function bounds(marker,sheet){
 const {id,slot=id,area,points}=marker;
 if(area==='ready'||area==='activated'){
  const i=sheet.ready.indexOf(slot);
  return i<0?null:{x:31+i*sheet.spacing,y:59,w:55,h:55};
 }
 if(area==='done')return {x:578,y:36,w:121,h:76};
 if(area!=='available'&&area!=='saved')return null;
 const x=104+(clamp(points,1,10)-1)*59.8;
 return area==='saved'?{x,y:245,w:58,h:68}:{x,y:143,w:58,h:89};
}
function arrange(markers,sheet){
 const groups=new Map(),out=[];
 for(const m of markers){
  if(m.id==='general'||m.id==='shared')continue;
  const b=bounds(m,sheet);if(!b)continue;
  const key=b.x+','+b.y;if(!groups.has(key))groups.set(key,{b,items:[]});groups.get(key).items.push(m);
 }
 for(const {b,items} of groups.values()){
  let cols=1,side=0;
  for(let k=1;k<=items.length;k++){
   const fit=Math.min(44,(b.w-3)/k,(b.h-3)/Math.ceil(items.length/k));
   if(fit>side){cols=k;side=fit;}
  }
  const rows=Math.ceil(items.length/cols);
  items.forEach((m,i)=>{
   const row=Math.floor(i/cols),n=Math.min(cols,items.length-row*cols);
   out.push({m,x:b.x+b.w/2+(i%cols-(n-1)/2)*side,y:b.y+b.h/2+(row-(rows-1)/2)*side,side:side*.93});
  });
 }
 return out;
}
function create({state,esc,button,edit}){
 const by=id=>document.getElementById(id);
 let selected='';
 const manual=s=>!window.FOF_COURSE.has(s.id)&&s.id!=='T1'&&s.id!=='Q1';
 function textFor(m){return m.id==='general'?m.label+' '+m.points+' 點':m.label+'・'+areas[m.area]+(['available','saved'].includes(m.area)?' '+m.points+' 點':'');}
 const percent=(v,total)=>(100*v/total).toFixed(4)+'%';
 function position(x,y,w){return 'left:'+percent(x,734)+';top:'+percent(y,950)+';width:'+percent(w,734);}
 function chit(x,y,w,src,label,name,cls='',extra='',text='',marker=src){
  return '<span class="sheet-chit '+cls+'" style="'+position(x,y,w)+'" tabindex="0" role="img" aria-label="'+esc(name+'・'+label)+'" data-marker="'+esc(marker)+'" data-piece-name="'+esc(name)+'" data-piece-info="'+esc(label)+'" '+extra+'>'+
   (src?'<img src="'+imageRoot+src+'.webp" alt="'+esc(label)+'" draggable="false">':'<span class="sheet-custom">'+esc(label.split('・')[0])+'</span>')+(text?'<b>'+esc(text)+'</b>':'')+'</span>';
 }
 function hotspot(x,y,w,h,area,points,label){
  return '<button type="button" class="sheet-target" data-action="sheetPlace" data-value="'+area+'|'+points+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" style="left:'+percent(x,734)+';top:'+percent(y,950)+';width:'+percent(w,734)+';height:'+percent(h,950)+'"></button>';
 }
 function paper(s,data,interactive){
  let marks='';
  const sheet=s.id==='H1'||s.id==='R1'||window.FOF.scenario(s.id)?.book==='V'?sheets.vietnam:sheets.standard;
  if(interactive){
   for(let i=1;i<=10;i++){
    const x=103+(i-1)*59.9;
    marks+=hotspot(x,122,59.9,112,'available',i,'可用 '+i+' 點')+hotspot(x,234,59.9,82,'saved',i,'保留 '+i+' 點');
   }
   const target=data.markers.find(m=>m.id===selected);
   const rb=target&&bounds({...target,area:'ready'},sheet);
   if(rb)marks+=hotspot(rb.x,rb.y,rb.w,rb.h,'ready',0,'回到待用格');
   marks+=hotspot(577,32,125,83,'done',0,'移至啟動完成（零點）');
  }
  for(const {m,x,y,side} of arrange(data.markers,sheet)){
   const slot=m.slot===undefined?m.id:m.slot;
   const src=printedCommands.has(slot)?slot+'-'+(m.face||(m.area==='available'?'commands':'complete')):null;
   marks+=chit(x,y,side,src,textFor(m),'命令標記','command-token'+(interactive&&m.id===selected?' chosen':''),'data-command-id="'+esc(m.id)+'" data-area="'+esc(m.area)+'" data-points="'+number(m.points)+'"',m.points>10?String(m.points):'','command');
  }
  const pool=data.markers.find(m=>m.id==='shared');
  const box=pool&&bounds(pool,sheet);
  if(box){
   const label=textFor(pool);
   marks+='<span class="shared-pool-box" tabindex="0" data-pool-readout="'+esc(label)+'" aria-label="'+esc(label)+'" style="left:'+percent(box.x,734)+';top:'+percent(box.y,950)+';width:'+percent(box.w,734)+';height:'+percent(box.h,950)+'"></span>';
  }
  if(s.id==='C3'){
   const gear=[['營戰術網','bn-radio',100,452],['連戰術網','co-radio',164,452],['第 1 排部裝備','co-radio',166,563],['第 2 排部裝備','co-radio',364,563],['分隊裝備','co-radio',169,773]];
   for(const [key,asset,x,y] of gear)if(s.tracks[key])
    marks+=chit(x,y,38,asset,key+'・'+s.tracks[key],asset==='bn-radio'?'營無線電':'連無線電','equipment-token');
  }
  const turn=s.turn;
  if(turn>0&&!['I1','V2','R1'].includes(s.id))marks+=chit(sheet.firstTurn+sheet.turnWidth*clamp(turn-1,0,sheet.turns-1),350,34,'turn','第 '+turn+' 回合','回合標記','timing-token','',turn>sheet.turns?String(turn):'');
  const phase=phases[data.phase];if(phase!==undefined)marks+=chit(674,441+phase*63.7,29,'phase',phaseLabels[phase],'階段標記','timing-token');
  return '<span class="sheet-paper"><img class="printed-sheet" width="1836" height="2376" src="'+sheet.image+'" alt="美國陸軍'+sheet.label+'指揮顯示表" draggable="false">'+marks+'</span>';
 }
 function editor(current){
  return '<div class="sheet-edit"><h3>'+esc(current.label)+'</h3><p>目前可用命令點：<b>'+current.points+' 點</b>（由系統依 3.3 自動計算）</p></div>';
 }
 function render(){
  const s=state(),data=snapshot(s),markers=data.markers;
  if(!markers.some(m=>m.id===selected))selected=markers.find(m=>m.id!=='general')?.id||'';
  const cmds=markers.filter(m=>m.id!=='general');
  const current=cmds.find(m=>m.id===selected),editable=manual(s)&&!s.outcome&&!!current;
  by('commandPaper').innerHTML=paper(s,data,editable);
  by('sheetSelection').hidden=!editable;
  by('commandUnit').innerHTML=editable?cmds.map(m=>'<option value="'+esc(m.id)+'" '+(m.id===selected?'selected':'')+'>'+esc(m.label)+'</option>').join(''):'';
  const info=by('commandState');
  const rows=markers.map(m=>{
   const points=m.id==='general'?m.points+' 點':areas[m.area]+(['available','saved'].includes(m.area)?'・'+m.points+' 點':'');
   const face=m.id==='general'||m.id==='shared'?'':m.face==='commands'?'可用命令面':'啟動完成面';
   return '<li><strong>'+esc(m.label)+'</strong><span>'+esc(points)+'</span>'+(face?'<small>'+face+'</small>':'')+'</li>';
  }).join('');
  const mapCas=manual(s)?(s.units||[]).filter(u=>u.side==='friendly'&&u.casualty&&!u.vehicleLoss).reduce((n,u)=>n+Math.max(1,u.steps||1),0):0;
  const holdHtml=manual(s)?'<ul class="sheet-ledger" style="margin-top:6px;border-top:1px dashed var(--line);padding-top:6px">'+
   '<li><strong>俘虜格（1.2.5C）</strong><span>'+Number(s.capturedEnemySteps||0)+' 階</span><small>看守 '+Number(s.escortSteps||0)+' 階</small></li>'+
   '<li><strong>傷亡格（1.2.5C）</strong><span>後送 '+Number(s.evacuatedSteps||0)+' 階</span><small>場上 '+mapCas+' 階</small></li></ul>':'';
  info.innerHTML=(editable?editor(current):'')+'<ul class="sheet-ledger">'+rows+'</ul>'+holdHtml+(data.note?'<p>'+esc(data.note)+'</p>':'')+
    (cmds.some(m=>m.points>10)?'<p>超過 10 點的標記放在最右格，角標顯示實際點數。</p>':'');
 }
 function handle(action,value){
  const s=state();
  if(!manual(s)||s.outcome)return false;
  if(action==='sheetPlace'||action==='sheetArea'||action==='sheetDelta'){return true;
   edit(()=>{
    if(action==='sheetDelta')return adjust(s,selected,Number(value));
    const [area,points]=value.split('|');
    return assign(s,selected,area,points===undefined?s.tracks[selected]:points);
   });
   return true;
  }
  return false;
 }
 by('commandUnit').addEventListener('change',event=>{selected=event.target.value;render();});
 return {render,handle};
}
window.FOF_COMMAND_DISPLAY={create,adjust,newRound};
})();
