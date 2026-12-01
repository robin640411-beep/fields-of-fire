(() => {
'use strict';
const G=window.FOF,$=id=>document.getElementById(id);
const Q=window.FOF_QUICK;const quick=()=>s.id==='Q1';
const C=window.FOF_COURSE, draws=window.FOF_DRAW_VIEW, piles=window.FOF_TABLE_DRAW;
const key='fields-of-fire.table.v1', $modal=$('panel');
const catalog=new Map([...window.FOF_PIECES,...(window.FOF_COURSE_PIECES||[]),...window.FOF_CAMPAIGN_PIECES].map(p=>[p.id,p]));
const actLabels=['未接敵','接敵','交戰','激烈交戰'];
const objectiveName=k=>({primary:'主要目標',secondary:'次要目標',position:'攻擊陣地',outpost:'戰鬥前哨'})[k]||'路線點 '+k.slice(3);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'), pic=(src,cls='',alt='')=>'<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt)+'">';
const button=(action,label,cl='',value='',dis=false)=>'<button type="button" data-action="'+action+'" data-value="'+esc(value)+'" class="'+cl+'" '+(dis?'disabled':'')+'>'+esc(label)+'</button>';
const box=(title,body)=>'<section class="cardbox sidebox"><h3>'+esc(title)+'</h3>'+body+'</section>';
const title=id=>C.has(id)?C.lessons[id].title:id==='T1'?'啟動與移動':id==='Q1'?'特雷維耶爾快戰':G.scenario(id).title;
const readPos=v=>{const [x,y]=String(v).split(',').map(Number);return {x,y};};
const campaigns=window.FOF_CAMPAIGNS,series=window.FOF_SERIES;
let slots={},s,storageOK=true;
try{const b=JSON.parse(localStorage.getItem(key)||'null');if(b?.slots){for(const [id,st] of Object.entries(b.slots)){if(id===campaigns.key(st)&&G.validSave(st))slots[id]=C.has(id)?C.restore(st):campaigns.restore(st);}s=slots[b.active];}}catch{storageOK=false;}
s=s||C.start('P1');slots[campaigns.key(s)]=s;
let selected=null,focus=null,mode='',group=false,sideTab='play',modal='',modalData=null,toastTimer,origin=null;
let nextSpotlightId=null,mobileBriefUnitId=null,pendingMotionEvents=null,pendingCombatMeta=null,lastCombatReplay=null;
let unitActTab='',cmdDrawerOpen=false,cmdSheetPinned=false,mobileSheetFull=false;
const boardLayers={comms:true,pdf:true,combat:true};
const aidDrawerState={open:false,tab:'action',mode:'both',wide:false,zoom:100};
try{
 if(localStorage.getItem('fof_cmd_pinned')==='1')cmdSheetPinned=true;
 const savedLayers=JSON.parse(localStorage.getItem('fof_board_layers')||'null');
 if(savedLayers&&typeof savedLayers==='object'){
  for(const k of ['comms','pdf','combat'])if(typeof savedLayers[k]==='boolean')boardLayers[k]=savedLayers[k];
 }
}catch{}
const unitMenuMemo=new Map();
const history=[];
const selectedUnit=()=>s.units.find(u=>u.id===selected);
const motion=window.FOF_TABLE_MOTION.create(catalog);
let gesture={},holdLessonPanel=false,deferredMotionTask=null,lastDrawDuelHtml='',lastSingleShotCaption='';
function flushBatchDrawsWithoutPopup(){
 if(s.pendingDraws?.length){
  s.recentDraws=s.pendingDraws.splice(0);
 }
}
function animateAction(scene,before,context={}){
 const beats=window.FOF_MOTION_EVENTS.plan(before,s,{selected,at:focus&&G.nameAt(focus),...gesture,...context});
 if(context.combatRecords?.length||context.events?.some(e=>e.kind==='fire')){
  lastCombatReplay={
   scene,
   beats,
   records:context.combatRecords||context.events.filter(e=>e.kind==='fire').map(e=>e.label),
   roles:context.combatRoles||new Map(),
   turn:s.turn,
   phase:s.phase
  };
  renderBoard();renderSide();
 }
 const runPlay=()=>motion.play(scene,beats,()=>{if(holdLessonPanel){holdLessonPanel=false;renderSide();renderRoster();}});
 if(!course()&&(s.pendingDraws?.length>0||draws.isOpen())&&beats.length>0&&typeof document.getElementById('drawViewer')?.showModal==='function'){
  deferredMotionTask=runPlay;
  draws.setHasMotion?.(true);
 }else{
  deferredMotionTask=null;
  runPlay();
 }
}
const conf=()=>G.scenario(s.id);
const course=()=>C.has(s.id);
const isTable=()=>!course()&&G.isTable(s);
const lessons=window.FOF_LESSON_UI({state:()=>s,slots:()=>slots,switchState:(st,start)=>{s=st;resetView(start);},edit,render,dialog,close,tell,button,esc,box,tokenPic,logView,lastRow});
const commandDisplay=window.FOF_COMMAND_DISPLAY.create({state:()=>s,esc,button,edit});
const campaignUI=window.FOF_CAMPAIGN_UI({state:()=>s,slots:()=>slots,switchTo:(st,start)=>{s=st;resetView(start);},edit,dialog,button,close,tell,esc,missionChoice,entryBrief,result,render});
function drawGroups(){
 if(s.tableRun){
  const read=piles.frames(s.tableRun).slice(0,s.tableRun.shown).filter(f=>f.id);
  return read.map(f=>({why:f.why,ids:[f.id]}));
 }
 return s.recentDraws?.length?s.recentDraws:s.last.length?[{why:'行動牌',ids:s.last}]:[];}
function visiblePiles(){
 if(s.tableRun){
  const frame=piles.frames(s.tableRun)[s.tableRun.shown-1];
  return {remaining:frame.remaining,top:frame.id};
 }
 return {remaining:s.deck.length,top:s.discard.at(-1)};
}
function drawProgress(){
 const run=s.tableRun,frames=piles.frames(run),next=frames[run.shown];
 if(!next.id)return '已抽足本次張數。點牌組重洗。';
 return next.why+'・點牌背翻下一張';
}
function renderPiles(){
 const {remaining,top}=visiblePiles();
 const deck=$('drawPile'),discard=$('discardPile'),img=$('discardFace');
 $('deckRemaining').textContent='剩 '+remaining+' 張';
 deck.disabled=!s.tableRun;
 deck.setAttribute('aria-label','行動牌組（剩 '+remaining+' 張，請點擊行動或階段按鈕直接抽牌）');
 deck.classList.toggle('ready',Boolean(s.tableRun));
 $('pilePrompt').textContent=s.tableRun?drawProgress():'';
 discard.disabled=!top;img.hidden=!top;
 if(top){
  const title=top===51?'重洗牌':'行動牌 #'+pad(top);
  img.src='assets/action/'+pad(top)+'.webp';img.alt=title+'・完整正面';
  discard.setAttribute('aria-label','棄牌堆頂・'+title);
 }else{img.removeAttribute('src');discard.setAttribute('aria-label','棄牌堆為空');}
}
function focusDraw(){
 const deck=$('drawPile');deck?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function executeDrawOrder(order){
 if(!piles.validForState(s,order))return;
 close();
 const run=piles.prepare(s,order);
 if(!run){delete s.drawOrder;persist();render();tell('目前無法執行這項抽牌。');return;}
 delete s.drawOrder;delete s.tableRun;
 const before=s,scene=motion.capture();
 history.push(JSON.stringify(s));if(history.length>35)history.shift();
 const events=piles.battleEvents(s,run);
 const oldPhase=s.phase;
 s=run.after;
 window.FOF_TERRAIN_VISIBILITY.refresh(s);
 if(course())lessons.reset();
 if(order.type==='advance')afterAdvance(oldPhase);
 if(order.type==='contact'||order.type==='group')focus=G.at(s,order);
 if(!course())tell(s.log.at(-1)?.text||'抽牌完成。');
 holdLessonPanel=course()&&s.cursor!==before.cursor;
 persist();render();
 animateAction(scene,before,{order,events});
}
function armDraw(order){
 executeDrawOrder(order);
}
function flipAction(){
 if(draws.isOpen()||$modal.open)return;
 let run=s.tableRun;
 if(!run){
  const order=s.drawOrder||(isTable()&&!quick()?null:piles.defaultOrder(s));
  if(!order)return;
  run=piles.prepare(s,order);
  if(!run){delete s.drawOrder;persist();render();tell('目前無法執行這項抽牌。');return;}
  delete s.drawOrder;history.push(JSON.stringify(s));if(history.length>35)history.shift();
  s.tableRun=run;
 }
 const frames=piles.frames(run),before=s,scene=motion.capture(),frame=frames[run.shown];
 const coordMatch=frame?.why&&/\b([A-F][0-5])\b/.exec(frame.why);
 if(coordMatch){const col=coordMatch[1].charCodeAt(0)-65,row=Number(coordMatch[1].slice(1));const c=G.at(s,{x:col,y:row});if(c)focus=c;}
 let events;
 run.shown++;
 if(run.shown>=frames.length){
  events=piles.battleEvents(s,run);
  const oldPhase=s.phase;
  s=piles.finish(run);window.FOF_TERRAIN_VISIBILITY.refresh(s);
  if(course())lessons.reset();
  if(run.order.type==='advance')afterAdvance(oldPhase);
  if(run.order.type==='contact'||run.order.type==='group')focus=G.at(s,run.order);
  if(!course())tell(s.log.at(-1)?.text||'抽牌完成。');
 }
 holdLessonPanel=course()&&s.cursor!==before.cursor;
 persist();render();
 animateAction(scene,before,{frame,order:run.order,partial:s===before&&!!s.tableRun,events});
}
function showPending(){
 if(!s.pendingDraws?.length||draws.isOpen())return;
 const owner=s,reading=course()&&s.reading;
 const reshuffleNote=s.pendingDraws.some(g=>g.ids.includes(51))?'（翻出重洗牌：依規則 2.2.3 不計入本次要求張數，自動補抽下一張，並於本次判定後重新洗混全副 51 張牌。）':'';
 const latestLog=lastSingleShotCaption||((quick()&&s.phase==='review'&&s.roundReport?.length)?s.roundReport.join(' '):(s.log.at(-1)?.text||''));
 const duelHtml=lastDrawDuelHtml;
 lastDrawDuelHtml='';lastSingleShotCaption='';
 const caption=reading?C.current(s).detail:[latestLog,reshuffleNote].filter(Boolean).join('\n');
 const heading=duelHtml?'單筆交戰抽牌判定':'本次抽牌';
 draws.show(s.pendingDraws,heading,caption,()=>{
  const scene=motion.capture(),before=structuredClone(owner);
  owner.recentDraws=owner.pendingDraws.splice(0);
  if(reading){C.complete(owner);lessons.reset();holdLessonPanel=true;}
  persist();render();
  if(reading)animateAction(scene,before);
  else if(deferredMotionTask){const fn=deferredMotionTask;deferredMotionTask=null;fn();}
 },{duelHtml,hasMotion:Boolean(deferredMotionTask)});
}
let lastNotice='';
function tell(v){lastNotice=v;const box=$('liveNotice');if(box){box.textContent=v;box.hidden=false;}if($modal.open){let msg=$modal.querySelector('.modalmessage');if(!msg){msg=document.createElement('p');msg.className='modalmessage';msg.setAttribute('role','status');$modal.querySelector('.modalhead').after(msg);}msg.textContent=v;}}
function persist(){slots[campaigns.key(s)]=s;try{localStorage.setItem(key,JSON.stringify({version:1,active:campaigns.key(s),slots}));storageOK=true;}catch{storageOK=false;} $('savedStatus').textContent=storageOK?'✓ 本機自動存檔':'目前僅保留在此頁　請匯出存檔';}
function edit(fn){
 const last=JSON.stringify(s),cursor=s.cursor,scene=motion.capture();
 pendingMotionEvents=null;pendingCombatMeta=null;
 const wasHidden=new Set((s.map||[]).filter(c=>c.faceDown).map(c=>G.nameAt(c)));
 const ok=fn();if(ok===false){pendingMotionEvents=null;pendingCombatMeta=null;return false;}
 const evs=pendingMotionEvents,cMeta=pendingCombatMeta;
 pendingMotionEvents=null;pendingCombatMeta=null;
 nextSpotlightId=null;mobileBriefUnitId=null;
 window.FOF_TERRAIN_VISIBILITY.refresh(s);
 const revealed=(s.map||[]).filter(c=>!c.faceDown&&wasHidden.has(G.nameAt(c)));
 if(revealed.length){
  const list=revealed.map(c=>G.nameAt(c)+'（'+(G.terrain(c.t)?.name||'地形')+'）').join('、');
  const msg='因友軍視野（LOS）可看見該處（2.4），系統自動翻開未知地形：'+list+'。';
  G.note(s,msg);
  lastNotice=(lastNotice?lastNotice+' ':'')+msg;
 }
 if(isTable()&&!quick()&&s.phase!=='setup'&&s.phase!=='combat')G.syncVofAndPdf?.(s);
 history.push(last);if(history.length>35)history.shift();
 holdLessonPanel=course()&&cursor!==s.cursor;
 persist();render();animateAction(scene,JSON.parse(last),{...(evs?{events:evs}:{}),...(cMeta||{})});return true;
}
function campaignAddress(book){
 const url=new URL(location.href);
 if(book)url.searchParams.set('campaign',book);
 else url.searchParams.delete('campaign');
 if(url.href!==location.href)window.history.replaceState(window.history.state,'',url);
}
function closeAidDrawer(){
 aidDrawerState.open=false;
 const dr=$('aidDrawer');
 if(dr)dr.hidden=true;
 document.body?.classList?.remove('aid-drawer-open','aid-drawer-wide');
}
function close(){
 if(modal==='campaignIntro')campaignAddress(null);
 if($modal.open)$modal.close();
 $modal.classList?.remove('non-modal-sheet','sheet-expanded');
 modal='';modalData=null;
 closeAidDrawer();
}
function dialog(type,heading,html,data=null){
 if(type==='campaignIntro'||modal==='campaignIntro')campaignAddress(type==='campaignIntro'?data:null);
 tabletop.dismiss();
 if($modal.open)$modal.close();
 modal=type;modalData=data;$modal.dataset.kind=type;
 const nonModal=(type==='unit'||type==='pile');
 $modal.classList?.toggle('non-modal-sheet',nonModal);
 $modal.classList?.toggle('sheet-expanded',nonModal&&mobileSheetFull);
 const sheetBtn=nonModal?button('toggleSheetHeight',mobileSheetFull?'⤡ 半高':'⤢ 展開','tiny sheet-size-btn',''):'';
 $('modalBody').innerHTML='<div class="modalhead"><h2>'+esc(heading)+'</h2><div class="modalhead-acts">'+sheetBtn+button('close','×','','')+'</div></div><div class="modalcontent">'+html+'</div>';
 if(nonModal&&typeof $modal.show==='function'){$modal.show();$modal.open=true;}
 else if(!$modal.open)$modal.showModal();
 $modal.scrollTop=0;
}
function resetView(startLabel){
 motion.stop();lessons.reset();selected=null;focus=null;mode='';group=false;sideTab='play';unitActTab='';cmdDrawerOpen=false;nextSpotlightId=null;mobileBriefUnitId=null;lastCombatReplay=null;deferredMotionTask=null;lastDrawDuelHtml='';lastSingleShotCaption='';if(s?.activeCombat)delete s.activeCombat;history.length=0;origin=null;close();persist();render();
 if(startLabel)motion.play(motion.capture(),[[{kind:'map',region:'board',label:startLabel}]]);
}
function activeProgress(){if(!isTable())return {v:G.atThird(s),n:7,label:'抵達第 3 列'};const gs=G.goals(s);return {v:gs.filter(g=>g.done).length,n:gs.length,label:'達成任務條件'};}
function renderHero(){
 const book=quick()?null:conf()?.book;
 for(const link of document.querySelectorAll('.campaign-nav a')){
  if(link.dataset.value===book)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 }
 if(course()){$('hero').innerHTML=lessons.hero();return;}
 const m=conf();
 const section=m?campaigns.labels[m.book]+'戰役・任務 '+pad(m.number):'野戰手冊・演練 01';
 const kind=quick()?'單人快戰':m?(s.series?'連續戰役':'獨立任務'):'基礎演練';
 const wVis=m&&G.weatherVis?G.weatherVis(s):0;
 const tVis=m&&G.totalVis?G.totalVis(s):Number(s.vis||0);
 const visTag=tVis>=2?'受限能見度 +'+tVis+(wVis>=2?'（雨霧）':'（夜間）'):tVis===1?'能見度 +1（晨昏）':(campaigns.moon(s)&&!s.vis?'待抽月光牌':'日間 +0');
 const light=m?(visTag+(m.mode==='patrol'?'・第 '+s.patrol+' 排巡邏':'')):'日間 +0';
 $('hero').innerHTML='<div class="mission-name"><small>'+esc(section)+'</small><h1>'+esc(title(s.id))+'</h1></div><span class="mission-context">'+esc(kind+' ／ '+light)+'</span><div class="hero-acts">'+(m&&!quick()?button('brief','任務簡報'):'')+button('courses','教學目錄','heroquick')+button('missions','任務選單')+'</div>';
}
function shortAbbr(u){return u.abbr||u.name.split(' · ')[0];}
const faceOf=u=>FOF_COUNTERS.art(s,u);
function tokenPic(u){return FOF_COUNTERS.picture(s,u,pic,esc,'',u.name)||'<b>'+esc(shortAbbr(u).slice(0,3))+'</b>';}
function cardBack(staging){
 const lesson=C.lessons[s.id];
 if(lesson||s.id==='T1')return {face:lesson?.backFace||lesson?.layout?.staging||'assets/terrain-back.webp',name:lesson?.backName||'諾曼第地形牌背'};
 const book=conf()?.book||'N';
 const deck=staging?(book==='N'?'K':'N'):book;
 const faces={N:'assets/terrain-back.webp',K:'assets/staging-naktong.webp',H:'assets/campaign/HBRback.webp',V:'assets/fm2/terrain/VNback.webp'};
 return {face:faces[deck],name:campaigns.labels[deck]+'地形牌背'};
}
const backFace=staging=>cardBack(staging).face;
const backName=staging=>cardBack(staging).name;
function getUnitCombatRole(item){
 if(isTable()&&!quick()&&s.phase==='combat'){
  const pCells=getPendingCombatCells();
  const duel=pCells[0]?previewNextCombatDuel(pCells[0]):null;
  if(duel&&!duel.isEmpty){
   if(duel.targetId===item.id)return {role:'target',badge:'',detail:'即將承受【'+duel.atkWho+'】射擊（'+duel.breakdown+'）'};
   if(duel.atkIds?.includes(item.id))return {role:'attacker',badge:'',detail:'即將對【'+duel.targetName+'】發動射擊'};
  }
 }
 return null;
}
const tabletop=window.FOF_TERRAIN_TABLE({
 state:()=>s,catalog,esc,pic,terrain:G.terrain,backFace,backName,objectiveName,
 unitVisualState:item=>unitVisualState(item),
 combatRole:item=>getUnitCombatRole(item),
 spotlightId:()=>nextSpotlightId
});
function destination(c){
 if(course())return lessons.target(c);
 if(isTable()&&!quick()&&mode==='move'&&selectedUnit())return canMoveToCell(selectedUnit(),c);
 if(quick())return Q.canMove(s,selectedUnit(),c);
 return !isTable()&&selected&&G.allowedMove(s,selected,c,group);
}
function updateMobileSummary(){
 const el=$('mobileCommandSummary');
 if(!el)return;
 const prompt=$('pilePrompt')?.textContent?.trim()||'';
 if(course()){
  const step=C.lessons[s.id]?.steps?.[s.cursor];
  el.textContent=prompt||step?.phase||'點擊指揮表查看狀態';
  return;
 }
 if(!isTable()){
  const remain=s.phase==='command'?Math.min(s.points,6-s.spent):s.points;
  el.textContent=prompt||('可用命令 '+Math.max(0,remain)+' 點');
  return;
 }
 el.textContent=prompt||(G.phaseNames[s.phase]||'指揮狀態');
}
function restoreCommandDisplay(){
 const cd=$('command-display'),host=$('cmdSheetDrawer')||document.querySelector('.table-supply');
 if(cd&&host&&cd.parentElement!==host)host.append(cd);
}
function openCommandSheetModal(){
 const cd=$('command-display');
 if(!cd)return;
 dialog('commandSheet','指揮顯示表','<div id="commandSheetHost"></div><div class="buttonrow">'+button('close','關閉','secondary')+'</div>');
 $('commandSheetHost')?.append(cd);
 $('panel')?.addEventListener('close',restoreCommandDisplay,{once:true});
}
function currentPhaseLabel(){
 const marker=$('commandPaper')?.querySelector('[data-piece-art="phase"]');
 const sheetPhase=marker?.dataset.pieceName;
 if(sheetPhase){
  const label=sheetPhase.endsWith('階段')?sheetPhase:sheetPhase+'階段';
  const turnText=s.turn?'第 '+s.turn+' 回合':'';
  return turnText?turnText+'・'+label:label;
 }
 if(course()){
  const step=C.lessons[s.id]?.steps?.[s.cursor];
  if(!step)return '';
  const turnText=step.roundLabel||(step.turn?'第 '+step.turn+' 回合':'任務設置');
  return step.phase?turnText+'・'+step.phase:turnText;
 }
 const phaseText=s.outcome?'已結算':(G.phaseNames[s.phase]||'巡邏結算');
 const actText=isTable()&&!quick()?'・'+actLabels[s.activity||0]:'';
 return 'R'+pad(s.turn)+'・'+phaseText+actText;
}
function syncBoardLayerDom(){
 const board=$('board');
 if(!board)return;
 const docked=course()||cmdSheetPinned;
 board.classList.toggle('cmd-sheet-docked',docked);
 board.classList.toggle('cmd-sheet-collapsed',!docked);
 board.classList.toggle('cmd-drawer-open',!docked&&cmdDrawerOpen);
 board.dataset.hideComms=String(!boardLayers.comms);
 board.dataset.hidePdf=String(!boardLayers.pdf);
 board.dataset.hideCombat=String(!boardLayers.combat);
 const cmdBtn=$('cmdDrawerBtn'),pinBtn=$('pinCmdDrawerBtn');
 if(cmdBtn){
  cmdBtn.hidden=course();
  cmdBtn.setAttribute('aria-pressed',String(docked||cmdDrawerOpen));
  cmdBtn.textContent=docked?'📋 指揮表(釘選)':cmdDrawerOpen?'📋 收合指揮表':'📋 指揮表';
 }
 if(pinBtn){
  pinBtn.setAttribute('aria-pressed',String(cmdSheetPinned));
  pinBtn.textContent=cmdSheetPinned?'📌 取消釘選':'📌 釘選常駐';
 }
 const cBtn=$('layerCommsBtn'),pBtn=$('layerPdfBtn'),bBtn=$('layerCombatBtn');
 if(cBtn)cBtn.setAttribute('aria-pressed',String(boardLayers.comms));
 if(pBtn)pBtn.setAttribute('aria-pressed',String(boardLayers.pdf));
 if(bBtn)bBtn.setAttribute('aria-pressed',String(boardLayers.combat));
 const lBar=$('boardLayerBar');
 if(lBar)lBar.hidden=!!C.lessons[s.id]?.worksheet;
}
function renderCmdChainBar(){
 const bar=$('cmdChainBar');
 if(!bar)return;
 if(!isTable()||quick()||C.lessons[s.id]?.worksheet||s.outcome){
  bar.hidden=true;bar.innerHTML='';return;
 }
 bar.hidden=false;
 if(s.phase!=='orders'){
  const pName=G.phaseNames[s.phase]||s.phase;
  const setupHint=s.phase==='setup'?'自由配置集結區與武器所屬排':'點上方「📋 指揮表」查看保留命令標記';
  bar.innerHTML='<div class="ccb-steps"><span class="ccb-pill is-current">📍 '+esc(pName)+'</span><span class="ccb-sub">'+esc(setupHint)+'</span></div>';
  return;
 }
 const curTier=nextDrawTier();
 const actHq=s.activeCmd&&s.activeCmd!=='general'?friendlyHqs().find(x=>x.id===s.activeCmd):null;
 const activeTierNum=s.activeCmd==='general'?6:actHq?(isBnHq(actHq)?0:isCoHq(actHq)?(isCoActivatedForStep(actHq)?1:3):isSubordinateActivatedForStep(actHq)?2:hqTier(actHq)===3?4:5):(curTier?curTier.tier:7);
 const stepDefs=[
  ...(friendlyHqs().some(isBnHq)?[[0,'營部','cmd-co']]:[]),
  ...(friendlyHqs().some(u=>isCoHq(u)&&(isCoActivatedForStep(u)||s.coWasActivatedTurn===true))?[[1,'① 連啟動','cmd-co']]:[]),
  ...(friendlyHqs().some(u=>hqTier(u)>=2&&isSubordinateActivatedForStep(u))||(activeTierNum<=1&&friendlyHqs().some(u=>isCoHq(u)&&isCoActivatedForStep(u)))?[[2,'② 受啟動幕僚/排','cmd-staff']]:[]),
  ...(friendlyHqs().some(u=>isCoHq(u)&&!isCoActivatedForStep(u)&&s.coWasActivatedTurn!==true)?[[3,'連主動','cmd-co']]:[]),
  ...(friendlyHqs().some(u=>hqTier(u)===3&&!isSubordinateActivatedForStep(u))?[[4,'③ 排主動','cmd-plt']]:[]),
  ...(friendlyHqs().some(u=>hqTier(u)===2&&!isSubordinateActivatedForStep(u))?[[5,'④ 幕僚主動','cmd-staff']]:[]),
  [6,'⑤ 一般主動','cmd-gen']
 ];
 const pills=stepDefs.map(([t,lbl,theme])=>{
  const cls=t<activeTierNum?'is-done':t===activeTierNum?('is-current '+theme):'is-wait';
  return '<span class="ccb-pill '+cls+'">'+(t<activeTierNum?'✓ ':'')+esc(lbl)+'</span>';
 }).join('<i class="ccb-arrow">➔</i>');
 const netTag=s.coTacMode==='phone'?'<span class="ccb-net phone">☎️ 電話網</span>':'<span class="ccb-net radio">📡 無線電</span>';
 const activeSummary=s.activeCmd?(esc(activeCmdName())+'・<b>'+totalCmdPoints()+' 點</b>'):(curTier?'待啟動：<b>'+esc(curTier.title)+'</b>':'時段完成');
 bar.innerHTML='<div class="ccb-steps">'+pills+'</div><div class="ccb-right">'+netTag+'<span class="ccb-status">'+activeSummary+'</span></div>';
}
function renderBoard(){
 tabletop.dismiss();
 const sheet=!!C.lessons[s.id]?.worksheet;
 $('board').classList.toggle('worksheet-mode',sheet);
 $('boardTitle').textContent=sheet?'連隊編制':'地形棋桌';
 $('boardPhase').textContent=currentPhaseLabel();
 $('airPlanButton').hidden=s.id!=='H1';
 document.querySelector('.command-record').hidden=sheet;
 $('roster').hidden=course()&&!s.units.length;
 $('terrainTools').hidden=sheet;$('mapKey').hidden=sheet;
 syncBoardLayerDom();
 renderCmdChainBar();
 const nextBtn=$('nextUnitBtn');
 if(nextBtn){
  nextBtn.hidden=sheet||course()||!!s.outcome;
  if(!nextBtn.hidden){
   const actCount=getActionableUnits().length;
   const needTier=isTable()&&!quick()&&s.phase==='orders'&&!!nextDrawTier();
   nextBtn.textContent=actCount>0?'下一個 ('+actCount+')':'下一個';
   nextBtn.disabled=!needTier&&actCount===0;
  }
 }
 $('board').closest('.board-pane').classList.toggle('worksheet-pane',sheet);
 if(sheet){$('mapSize').textContent='任務間';$('terrainGrid').innerHTML=lessons.worksheet();renderCommsOverlay();return;}
 $('mapSize').textContent=s.cols+' × '+s.rows;
 const cells=s.map.slice().sort((a,b)=>b.y-a.y||a.x-b.x);
 const chosen=course()?lessons.chosen():selected;
 $('board').classList.toggle('choosing-cell',course()?lessons.awaitingCell():mode==='move');
 const grid=$('terrainGrid');
 grid.style.setProperty('--cols',s.cols);
 grid.innerHTML=cells.map(c=>tabletop.tile(s,c,destination(c),G.same(focus,c),chosen)).join('');
 sizeBoard();
 renderCommsOverlay();
}
const scaleSteps=[46,60,72,88,104,128,152,180,220,268,325];
let fixedWidth=null,faceWidth=152;
function sizeBoard(){
 if(C.lessons[s.id]?.worksheet)return;
 const port=$('mapViewport');
 if(!port.clientHeight)return;
 const rows=new Set(s.map.map(c=>c.y));
 const extra=Array.from(rows,y=>Math.max(...s.map.filter(c=>c.y===y).map(c=>c.faceDown?0:c.h))).reduce((sum,n)=>sum+n,0);
 const usableWidth=port.clientWidth-24,usableHeight=port.clientHeight-16;
 const sheetControls=$('sheetSelection').offsetHeight;
 const docked=course()||cmdSheetPinned;
 const sheetFit=Math.floor(Math.min(usableWidth*.35,(usableHeight-sheetControls-54)/(792/612+.29*1.4),510));
 const supplyReserve=docked?sheetFit:154;
 const stacked=window.innerWidth<=768;
 const colSpace=stacked?(usableWidth-12*(s.cols-1))/s.cols:(usableWidth-supplyReserve-16-12*(s.cols-1))/s.cols;
 const inlineCaption=stacked||colSpace>=124;
 const captionHeight=stacked?18:(inlineCaption?20:31), gap=6;
 const hFit=(port.clientHeight-16-gap*(rows.size-1)-captionHeight*rows.size)/(rows.size*1.4+extra*.22);
 const fitWidth=Math.max(18,Math.floor(stacked?Math.min(130,colSpace):Math.min(290,hFit,colSpace)));
 faceWidth=fixedWidth??fitWidth;
 const board=$('board');
 board.style.setProperty('--sheet-w',Math.round(sheetFit*faceWidth/fitWidth)+'px');
 board.style.setProperty('--piles-w',Math.max(136,Math.min(176,Math.round(150*faceWidth/fitWidth)))+'px');
 board.style.setProperty('--face-w',faceWidth+'px');
 board.style.setProperty('--slot-w',Math.max(faceWidth,Math.min(colSpace,inlineCaption?126:83))+'px');
 board.style.setProperty('--caption-h',captionHeight+'px');
 board.classList.toggle('inline-caption',inlineCaption);
 $('boardScale').textContent=Math.round(faceWidth/152*100)+'%';
 $('fitBoard').setAttribute('aria-pressed',String(fixedWidth===null));
 document.querySelector('[data-action="zoomOut"]').disabled=faceWidth<=scaleSteps[0];
 document.querySelector('[data-action="zoomIn"]').disabled=faceWidth>=scaleSteps.at(-1);
 renderCommsOverlay();
}
function boardZoom(direction){
 if(!direction){fixedWidth=null;}
 else if(direction>0){fixedWidth=scaleSteps.find(n=>n>faceWidth)??scaleSteps.at(-1);}
 else{fixedWidth=scaleSteps.slice().reverse().find(n=>n<faceWidth)??scaleSteps[0];}
 sizeBoard();
 if(fixedWidth===null)$('mapViewport').scrollTo(0,0);
 else if(focus)revealCell(focus);
}
function revealCell(c){
 $('board').querySelector('[data-action="cell"][data-value="'+c.x+','+c.y+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
const rosterGroupOpen={};
function rosterButton(u){
 const face=faceOf(u),t=catalog.get(face);
 const vis=unitVisualState(u);
 const aff=u.taskPlatoon?'隸屬第'+u.taskPlatoon+'排':'';
 const st=[u.casualty?'傷亡':u.pinned?'壓制':u.exposed?'暴露':G.nameAt(u),aff,vis?.pill&&!u.casualty?vis.pill:''].filter(Boolean).join('・');
 const badge=u.casualty?'<i class="ubtn-badge casualty" title="傷亡">✕</i>':u.pinned?'<i class="ubtn-badge pinned" title="壓制">P</i>':u.exposed?'<i class="ubtn-badge exposed" title="暴露">E</i>':u.covered?'<i class="ubtn-badge covered" title="掩蔽">C</i>':'';
 return '<button class="ubtn '+(selected===u.id?'selected ':'')+(vis?.state?'unit-'+vis.state:'')+'" data-action="unit" data-value="'+esc(u.id)+'" data-unit-key="'+esc(u.id)+'" data-piece-name="'+esc(u.name)+'" data-piece-art="'+esc(face||'')+'" data-piece-info="'+esc(st)+'">'+(t?FOF_COUNTERS.picture(s,u,pic,esc,u.exposed?'faded':''):'<span class="piece-icon">◇</span>')+'<span><b>'+esc(u.name)+'</b><small>'+esc(st)+'</small></span>'+badge+'</button>';
}
function rosterGroupKey(u){
 if(u.taskPlatoon)return 'p'+u.taskPlatoon;
 if(u.platoon)return 'p'+u.platoon;
 if(/^(company-)?(co-|first-sgt|runner|mtr|rcl|hmg|lmg|at)/.test(u.id||''))return 'hq';
 return 'att';
}
function renderRoster(){
 if(holdLessonPanel)return;
 if(course()){$('roster').innerHTML=lessons.roster();return;}
 const full=isTable(),list=full?s.units.filter(u=>u.side==='friendly'):s.units;
 const en=window.FOF_LANG==='en';
 if(!full||list.length<=8){
  $('roster').innerHTML='<div class="cardbox rosterbox"><div class="rosterhead"><h2>'+(full?(en?'Friendly Roster':'友軍編組'):(en?'1st Platoon Roster':'第 1 排編組'))+'</h2><span class="turnpill">'+list.length+(en?' units':' 枚算子')+'</span></div><div class="rostergrid">'+list.map(rosterButton).join('')+'</div></div>';
  return;
 }
 const order=['hq','p1','p2','p3','p4','att'];
 const labels=en
  ? {hq:'Company HQ & Weapons',p1:'1st Platoon',p2:'2nd Platoon',p3:'3rd Platoon',p4:'4th Platoon',att:'Attachments'}
  : {hq:'連部與重兵器',p1:'第 1 排',p2:'第 2 排',p3:'第 3 排',p4:'第 4 排',att:'配屬單位'};
 const buckets=Object.fromEntries(order.map(k=>[k,[]]));
 for(const u of list){const k=rosterGroupKey(u);(buckets[k]||buckets.att).push(u);}
 const groups=order.filter(k=>buckets[k].length).map(k=>{
  const isOpen=rosterGroupOpen[k]!==undefined?rosterGroupOpen[k]:(k==='hq'||k==='p1');
  return '<details class="roster-group" data-rgroup="'+k+'"'+(isOpen?' open':'')+'><summary><span>'+esc(labels[k])+'</span><small>'+buckets[k].length+'</small></summary><div class="rostergrid">'+buckets[k].map(rosterButton).join('')+'</div></details>';
 }).join('');
 $('roster').innerHTML='<div class="cardbox rosterbox"><div class="rosterhead"><h2>'+(en?'Friendly Roster':'友軍編組')+'</h2><span class="turnpill">'+list.length+(en?' units':' 枚算子')+'</span></div>'+groups+'</div>';
 $('roster').querySelectorAll('.roster-group').forEach(el=>{
  el.addEventListener('toggle',()=>{rosterGroupOpen[el.dataset.rgroup]=el.open;});
 });
}
function goalBox(){
 const p=activeProgress();const goal=isTable()?conf().objective:'讓七枚算子全部抵達第 3 列。三個步兵班可分別練習穿越不同的行。';
 return box('任務目標','<p class="hint">'+esc(goal)+'</p><div class="progressline"><i style="width:'+(p.n?p.v/p.n*100:0)+'%"></i></div><div class="row" style="display:flex;justify-content:space-between"><small>'+p.label+'</small><b class="mono">'+p.v+' / '+p.n+'</b></div>');
}
function logView(){return '<ul class="loglist">'+s.log.slice().reverse().map(e=>'<li><time>R'+pad(e.turn)+'</time>'+esc(e.text)+'</li>').join('')+'</ul>';}
function lastRow(){const last=drawGroups().at(-1)?.ids.at(-1);
 if(course()&&!last)return '<div class="lastcard-button"><span>行動牌組</span><small>尚未抽牌</small></div>';
 return '<button class="lastcard-button" data-action="'+(last?'last':'deck')+'"><span>▧　'+(last?'最近抽牌':'行動牌堆')+' <b>'+(last?'#'+pad(last):s.deck.length)+'</b></span><small>'+(last?'看牌面':'檢視牌組')+'</small></button>';}
function trainingPanel(){
 const stateInfo={ready:['抽取啟動命令牌','抽一張行動牌，讀取鋼盔裡的大數字。'],command:['結束排部命令','選擇一枚與排部同牌的單位，再點選有虛線框的相鄰地形。'],initiative:['結束回合','一般主動點可讓任一未暴露單位移動。結束回合時移除暴露標記。']};
 const [lab,hint]=stateInfo[s.phase];const u=selectedUnit(), remain=s.phase==='command'?Math.min(s.points,6-s.spent):s.points;
 const actUnits=getActionableUnits();
 let a='<div class="command-strip"><span>可用命令 <b>'+Math.max(0,remain)+'</b></span><small>保留 '+(s.phase==='command'?Math.min(6,s.points):s.saved)+'</small></div><p class="hint">'+hint+'</p>';
 if(u&&s.phase!=='ready')a+=buildUnitChineseBrief(u)+'<div class="selected-info"><b>'+esc(u.name)+'</b>　'+esc(G.nameAt(u))+'<br>'+esc(G.trainingStatus(s,u)||(group?'全排移動，花費 2 點':'單位移動，花費 1 點'))+'</div>';
 else if(actUnits.length)a+='<div class="buttonrow">'+button('nextUnit','下一個可行動算子（共 '+actUnits.length+' 枚） ▸','next-unit-btn wide')+'</div>';
 if(s.phase==='command'&&u?.id==='hq')a+=button('group',group?'✓ 全排移動（2 點）':'改用全排移動（2 點）','tiny '+(group?'highlight':''),'',!group&&(remain<2||!!G.trainingStatus(s,u)))+' ';
 a+=button('advance',lab,'primary wide')+'<div class="row"><small class="tagline">'+(s.guided?'手冊示範牌序':'隨機牌序')+'</small>'+button('undo','復原上一步','flat tiny','',!history.length)+'</div>';return a;
}
let pendingCmdAction=null;
function baseCounterFace(u){
 if(!u)return '';
 const resolved=window.FOF_US_FACES?.resolve?.(s,{...u,namedFireTeam:false});
 return resolved||window.FOF_US_FACES?.reverseOf?.[u.art]||u.art||'';
}
function isNamedFireTeamFace(u){
 return Boolean(u&&!u.casualty&&(u.namedFireTeam||window.FOF_US_FACES?.reverseOf?.[u.art]));
}
function hasNamedFireReverse(u){
 if(!u||u.side!=='friendly'||u.casualty||u.latType||(u.steps||1)!==1)return false;
 const base=baseCounterFace(u);
 return Boolean(base&&window.FOF_US_FACES?.namedFire?.[base]);
}
function latKind(u){
 if(!u||u.casualty||u.side==='marker')return '';
 if(u.latType)return u.latType;
 const tag=(u.art||'')+' '+(u.name||'');
 if(/paralyzed|癱瘓/i.test(tag))return 'paralyzed';
 if(/litter|擔架/i.test(tag))return 'litter';
 if(/(?:^|\b)(?:us-(?:kr-|vn-)?(?:eng-)?)?assault|突擊組/i.test(tag)&&(u.steps||1)===1)return 'assault';
 if(isNamedFireTeamFace(u))return 'named-fire';
 if(/(?:^|\b)(?:fire|us-bar-fire|us-vn-fire|us-vn-grenadier|us-vn-eng-(?:mg|fire)|army-katusa-fireteam)|通用火力組|重編火力組|分遣火力組/i.test(tag)&&(u.steps||1)===1)return 'fire';
 return '';
}
function isLimitedActionTeam(u){
 return Boolean(latKind(u));
}
function isGenericLat(u){
 // 1.2.3F & 4.0 Generic LATs (Paralyzed, Litter, Fire Team, Assault Team) belong to NO platoon and accept orders from any HQ/Staff.
 // By contrast, Named Fire Teams (reverse side of 1-step HQs, Staff, FOs, Weapons) keep their unit/platoon identity & 4.1.4 rules!
 if(!u||isNamedFireTeamFace(u))return false;
 const lk=latKind(u);
 return lk==='paralyzed'||lk==='litter'||lk==='fire'||lk==='assault';
}
function isReconstitutableDeadHq(d){
 // 4.1.4 & 6.5.2 Only Company HQ and Platoon HQs reduced to Casualty OR generic LAT may be reconstituted (NEVER Staff!)
 if(!d||d.side!=='friendly'||isCoStaff(d)||isBnHq(d))return false;
 if(!/指揮部|排部|HQ/i.test((d.name||'')+' '+(d.id||'')+' '+(d.abbr||'')))return false;
 return Boolean(d.casualty||isGenericLat(d));
}
function isNonCombatFace(u){
 if(!u||u.casualty||u.side!=='friendly'||FOF_COUNTERS.isVehicle(s,u)||window.FOF_AT?.isVehicleOrAircraft(s,u))return false;
 const lk=latKind(u);
 if(lk)return lk==='paralyzed'||lk==='litter';
 const curFace=window.FOF_COUNTERS?.art?.(s,u)||u.art||'';
 const rows=window.FOF_US_FACES?.faces?.[curFace];
 if(rows)return rows.some(([k])=>k==='下方兩側留白');
 return /^(co-hq|co-xo|first-sgt|hq\d*|vn-hq4|bn|kr-hmg-hq|arty-fo|fo|kr-fac|vn-fac|runner\d*)$/i.test(u.id||'');
}
function cellHasEnemyVof(c){
 if(!c)return false;
 if(c.marks.some(m=>/VOF|來襲|空襲|間接迫砲|敵軍榴彈|友軍榴彈|致命榴彈|榴彈未命中|爆破攻擊|爆破未命中|火焰攻擊|地雷命中|詭雷/.test(m)))return true;
 return !isUnspottedCell(c)&&G.unitsAt(s,c).some(x=>x.side==='enemy'&&!x.casualty);
}
function attemptDrawCount(base,mod=0){
 // 4.2 Clarification: Except for Spotting (4.2.4a), attempts have NO minimum draw count; <= 0 cannot be attempted!
 return Math.max(0,Number(base||0)+Number(mod||0));
}
function rallyDrawsFor(pool,u){
 // 4.2.3 Rally actions modify draw count by Initiator's experience (ordering HQ/Staff via pool.hqId, or self in un-assisted General Initiative)
 const cmdrId=pool?.hqId||(pool&&pool.id!=='general'?pool.id:null);
 const cmdr=cmdrId?s.units.find(x=>x.id===cmdrId):u;
 const effExp=cmdr&&isNamedFireTeamFace(cmdr)?'green':(cmdr||u)?.experience;
 const mod=effExp==='veteran'?1:effExp==='green'?-1:0;
 return attemptDrawCount(2,mod)+consumeSkillBonusDraws();
}
function rallyPreviewDraws(u,actionKind='rally',extraOpts={}){
 const pools=eligibleCommanders(u,{actionKind,...extraOpts});
 if(!pools.length)return attemptDrawCount(2,expDrawMod(u));
 return Math.max(...pools.map(p=>{
  const cmdrId=p.hqId||(p.id!=='general'?p.id:null);
  const cmdr=cmdrId?s.units.find(x=>x.id===cmdrId):u;
  const effExp=cmdr&&isNamedFireTeamFace(cmdr)?'green':(cmdr||u)?.experience;
  return attemptDrawCount(2,effExp==='veteran'?1:effExp==='green'?-1:0);
 }));
}
function isBnHq(u){
 return Boolean(u&&/營長|營指揮部|\bbn\b/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')+' '+(u.art||'')));
}
function isCoHq(u){
 return Boolean(u&&!isBnHq(u)&&/連指揮部|CO HQ/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')));
}
function isCoStaff(u){
 return Boolean(u&&/副官|士官長|\bXO\b|1\s*SGT|GySgt|first-sgt|co-xo/i.test((u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')+' '+(u.art||'')));
}
function hqCommandRank(u){
 // 4.1 Command Reference Table seniority: Bn HQ (0) > CO HQ (1) > XO (2) > 1st Sgt (3) > GySgt (4) > Plt/Sec/Tank HQ (5)
 if(!u)return 99;
 if(isBnHq(u))return 0;
 if(isCoHq(u))return 1;
 const tag=(u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')+' '+(u.art||'');
 if(/副官|\bXO\b|co-xo/i.test(tag))return 2;
 if(/GySgt|槍砲士官長/i.test(tag))return 4;
 if(/士官長|1\s*SGT|first-sgt/i.test(tag))return 3;
 if(/HQ|排部|指揮部/i.test(tag))return 5;
 return 99;
}
function totalRunnersInPlay(){
 const onMap=s.units.filter(u=>u.side==='friendly'&&!u.casualty&&(u.isRunner||/^runner\d*$/i.test(u.id||''))).length;
 return Math.max(0,Number(s.coRunners||0))+onMap;
}
function isSinglePlatoonMission(){
 if(conf()?.mode==='patrol')return true;
 const plts=new Set();
 for(const u of s.units){
  if(u.side!=='friendly'||u.casualty)continue;
  const p=unitPlatoon(u);
  if(p&&/^[1-4]$/.test(p))plts.add(p);
 }
 return plts.size<=1;
}
function friendlyHqs(){
 // 4.1.4 HQs/Staff flipped to Named Fire Team face retain saved points & draw Initiative (cannot be activated; order self only)
 return s.units.filter(u=>{
  if(u.side!=='friendly'||u.casualty)return false;
  const lk=latKind(u);
  if(lk&&lk!=='named-fire')return false;
  return isBnHq(u)||/HQ|排部|指揮部|副官|士官長/.test((u.name||'')+' '+(u.abbr||''));
 });
}
function cmdDrawMods(hqUnit){
 // 4.1.2 Command Draw Modifiers (A: Status, B: Strongest VOF, C: No Contact)
 if(!hqUnit)return {total:0,tags:[]};
 let total=0;const tags=[];
 const hqCell=G.at(s,hqUnit);
 // 4.1.2A Status of HQ or Staff
 if(hqUnit.pinned){total-=1;tags.push('壓制 −1');}
 const effExp=isNamedFireTeamFace(hqUnit)?'green':hqUnit.experience;
 if(effExp==='green'){total-=1;tags.push('新兵 −1');}
 else if(effExp==='veteran'){total+=1;tags.push('老兵 +1');}
 const hasCoverMark=!!(hqCell&&hqUnit.covered&&hqCell.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|^殘骸/.test(m)));
 const inUrbanOrCover=!!(hqCell&&(window.FOF_URBAN?.isUrban(hqCell)?window.FOF_URBAN.inCoverForCmdOrAi(hqCell,hqUnit):(hqUnit.covered||hasCoverMark)));
 if(inUrbanOrCover){total+=1;tags.push('掩蔽／建築 +1');}
 // 4.1.2B Strongest single VOF affecting the HQ or Staff (y > 0)
 if(hqCell&&hqCell.y>0){
  const mks=hqCell.marks||[];
  const sameEn=mks.includes('未發現')?[]:G.livingUnitsAt(s,hqCell,'enemy');
  if(mks.some(m=>/^VOF\s+H\b|VOF\s+S!|^(?:來襲|空襲|間接迫砲|敵軍榴彈|致命榴彈|友軍榴彈|爆破攻擊|火焰攻擊)/i.test(m))||sameEn.some(e=>/迫擊砲|反戰車砲|75mm|狙擊|mtr|sniper/i.test((e.name||'')+(e.art||'')))){
   total-=3;tags.push('重火力／狙擊／砲火 −3');
  }else if(mks.some(m=>/^VOF\s+A\b/i.test(m))||sameEn.some(e=>/機槍|突擊|衝鋒|hmg|lmg|smg|assault/i.test((e.name||'')+(e.art||'')))){
   total-=2;tags.push('自動武器火力 −2');
  }else if(mks.some(m=>/^VOF\s+[SP]\b/i.test(m))||sameEn.length>0){
   total-=1;tags.push('輕兵器火力 −1');
  }
 }
 // 4.1.2C Activity Level is No Contact (0)
 if(Number(s.activity||0)===0){total+=1;tags.push('未接敵 +1');}
 return {total,tags};
}
function hqTier(u){
 // 4.0 & 4.1.1 Sequential Command Hierarchy: 0 = Bn HQ -> 1 = CO HQ -> 2 = Company Staff (XO, 1st Sgt, GySgt) -> 3 = Platoon / Weapon / Tank HQs
 if(isBnHq(u))return 0;
 if(isCoHq(u))return 1;
 if(isCoStaff(u))return 2;
 return 3;
}
function isCoActivatedForStep(coHq){
 // 3.3.1a–b & 4.1.4: CO HQ is activated in 3.3.1b ONLY if on its Command face (!isNamedFireTeamFace), !coCommsLost,
 // and either Bn HQ is off-map OR on-map Bn HQ activated CO HQ in 3.3.1a!
 if(!coHq||!isCoHq(coHq)||isNamedFireTeamFace(coHq)||s.coCommsLost)return false;
 const bnOnMap=friendlyHqs().find(isBnHq);
 if(bnOnMap){
  const bnDone=(s.activatedHqs||[]).includes(bnOnMap.id)||(s.finishedHqs||[]).includes(bnOnMap.id);
  return bnDone?Boolean(s.coActivatedByBn):(!isNamedFireTeamFace(bnOnMap)&&inComms(bnOnMap,coHq));
 }
 return true;
}
function isSubordinateActivatedForStep(u){
 // 3.3.1c & 4.1.4: Subordinate Platoon HQ or Staff on Command face activated by CO HQ (4.2.1a), Runner (4.3.2), or off-map CO HQ
 if(!u||hqTier(u)<2||isNamedFireTeamFace(u))return false;
 if(s.hqActivatedByCo?.[u.id])return true;
 const coInForce=s.units.some(isCoHq);
 return Boolean(!coInForce&&!isCoStaff(u)&&!s.coCommsLost);
}
function sortCommandersForTier(list){
 return [...list].sort((a,b)=>{
  const actDiff=Number(isSubordinateActivatedForStep(b))-Number(isSubordinateActivatedForStep(a));
  if(actDiff!==0)return actDiff;
  const pa=unitPlatoon(a)||'99',pb=unitPlatoon(b)||'99';
  const rankDiff=hqCommandRank(a)-hqCommandRank(b);
  if(rankDiff!==0)return rankDiff;
  return String(pa).localeCompare(String(pb),'zh-Hant',{numeric:true});
 });
}
function isHqImpulseDone(id){
 return Boolean((s.finishedHqs||[]).includes(id)||((s.activatedHqs||[]).includes(id)&&s.activeCmd!==id&&(s.finishedHqs!==undefined||['saved','done'].includes(s.commandAreas?.[id]))));
}
function nextDrawTier(){
 // 3.3.1 & 3.3.2 Exact Sequential Friendly Command Phase Order:
 // 3.3.1a Bn HQ -> 3.3.1b Activated CO HQ -> 3.3.1c Activated Platoon HQs & Staff (draw Helmet) ->
 // 3.3.2a Unactivated CO HQ Initiative -> 3.3.2b Unactivated Platoon HQs Initiative (draw Star) ->
 // 3.3.2c Unactivated Company Staff Initiative (fixed 1 pt) -> 3.3.2d General Initiative
 if(s.activeCmd)return null;
 const hqs=friendlyHqs(),drawn=new Set(s.activatedHqs||[]),done=new Set(s.finishedHqs||[]);
 const pending=u=>!drawn.has(u.id)&&!done.has(u.id);
 const t0=sortCommandersForTier(hqs.filter(u=>isBnHq(u)&&pending(u)));
 if(t0.length)return {tier:0,step:'3.3.1a',stepLabel:'營指揮部（3.3.1a）',title:'營指揮部啟動時段（3.3.1a）',hqs:t0};
 const t1Act=sortCommandersForTier(hqs.filter(u=>isCoHq(u)&&pending(u)&&isCoActivatedForStep(u)));
 if(t1Act.length)return {tier:1,step:'3.3.1b',stepLabel:'連指揮部啟動（3.3.1b）',title:'連指揮部啟動時段（3.3.1b・可命令單位算子或啟動排部／幕僚）',hqs:t1Act};
 const subAct=sortCommandersForTier(hqs.filter(u=>hqTier(u)>=2&&pending(u)&&isSubordinateActivatedForStep(u)));
 if(subAct.length)return {tier:2,step:'3.3.1c',stepLabel:'已啟動排／幕僚（3.3.1c）',title:'已啟動之排指揮部／連部幕僚時段（3.3.1c・抽鋼盔牌決定行動點數）',hqs:subAct};
 const t1Init=sortCommandersForTier(hqs.filter(u=>isCoHq(u)&&pending(u)&&!isCoActivatedForStep(u)));
 if(t1Init.length)return {tier:3,step:'3.3.2a',stepLabel:'連指揮部主動（3.3.2a）',title:'連指揮部主動行動時段（3.3.2a・未受啟動，抽星形牌）',hqs:t1Init};
 const pltInit=sortCommandersForTier(hqs.filter(u=>hqTier(u)===3&&pending(u)&&!isSubordinateActivatedForStep(u)));
 if(pltInit.length)return {tier:4,step:'3.3.2b',stepLabel:'排指揮部主動（3.3.2b）',title:'排指揮部主動行動時段（3.3.2b・未受連部啟動，抽星形牌）',hqs:pltInit};
 const staffInit=sortCommandersForTier(hqs.filter(u=>hqTier(u)===2&&pending(u)&&!isSubordinateActivatedForStep(u)));
 if(staffInit.length)return {tier:5,step:'3.3.2c',stepLabel:'連部幕僚主動（3.3.2c）',title:'連部幕僚主動行動時段（3.3.2c・未受連部啟動，領固定 1 點）',hqs:staffInit};
 if(!drawn.has('general')&&!done.has('general')){
  return {tier:6,step:'3.3.2d',stepLabel:'一般主動（3.3.2d）',title:'一般主動行動時段（3.3.2d・抽星形牌）',hqs:[]};
 }
 return null;
}
function nextImpulseTransitionHint(){
 const savedActive=s.activeCmd,savedFin=[...(s.finishedHqs||[])];
 s.activeCmd=null;
 if(savedActive&&!savedFin.includes(savedActive))s.finishedHqs=[...savedFin,savedActive];
 const nxt=nextDrawTier();
 s.activeCmd=savedActive;s.finishedHqs=savedFin;
 if(!nxt)return '完成全連所有指揮時段';
 if(nxt.step==='3.3.1b')return '接著啟動連指揮部（3.3.1b）';
 if(nxt.step==='3.3.1c')return '接著由已啟動之排部／幕僚抽鋼盔牌決定行動點數（3.3.1c）';
 if(nxt.step==='3.3.2a')return '接著進入連指揮部主動時段（3.3.2a）';
 if(nxt.step==='3.3.2b')return '接著進入未受啟動之排指揮部主動時段（3.3.2b）';
 if(nxt.step==='3.3.2c')return '接著進入未受啟動之連部幕僚主動時段（3.3.2c）';
 if(nxt.step==='3.3.2d')return '接著抽取一般主動點（3.3.2d）';
 return '進入下一時段';
}
function finishCurrentImpulseInEdit(){
 const curId=s.activeCmd;
 if(!curId)return '';
 s.finishedHqs=s.finishedHqs||[];
 delete s.canUrge;
 if(curId==='general'){
  const rem=Number(s.generalPoints||0);
  s.generalPoints=0;
  if(!s.finishedHqs.includes('general'))s.finishedHqs.push('general');
  s.activeCmd=null;
  return '依規則 (3.3.2d) 結束一般主動行動時段'+(rem>0?'（未花費的 '+rem+' 點一般主動點不予保留）':'')+'。';
 }
 const hq=s.units.find(x=>x.id===curId);
 const nm=hq?.name||curId;
 if(!s.finishedHqs.includes(curId))s.finishedHqs.push(curId);
 s.commandAreas=s.commandAreas||{};
 if(hq&&isBnHq(hq)){
  s.tracks[curId]=0;
  s.commandAreas[curId]='done';
  s.activeCmd=null;
  return '依規則 (3.3.1a) 結束「'+nm+'」時段（營指揮部不保留命令點，標記移至啟動完成格）。';
 }
 const saveCap=hqSaveCap(hq);
 const curPts=Math.max(0,Number(s.tracks[curId]||0));
 const saved=Math.min(curPts,saveCap);
 const dropped=curPts-saved;
 s.tracks[curId]=saved;
 s.commandAreas[curId]=saved>0?'saved':'done';
 s.activeCmd=null;
 return '依規則 (4.1 / 4.1.3) 結束「'+nm+'」行動時段：'+(saved>0?'保留 '+saved+' 點命令滑入保留命令區（啟動完成面鎖定，本回合後續時段不再動用）':'剩餘 0 點置於啟動完成格')+(dropped>0?'，超額捨棄 '+dropped+' 點（保留上限 '+saveCap+'）':'')+'。';
}
function impulseEndBtnLabel(cmdId){
 if(cmdId==='general')return '一般主動行動結束';
 const hq=s.units.find(x=>x.id===cmdId);
 if(!hq)return '行動結束';
 if(isBnHq(hq))return '營行動結束';
 if(isCoHq(hq))return '連行動結束';
 if(isCoStaff(hq))return '幕僚行動結束（'+hq.name+'）';
 return '排行動結束（'+hq.name+'）';
}
function openTierDrawModal(){
 if(s.phase!=='orders'||s.outcome)return;
 if(s.activeCmd){
  const nm=activeCmdName();
  const rem=activeCmdPoints();
  const nextHint=nextImpulseTransitionHint();
  const endLbl=impulseEndBtnLabel(s.activeCmd);
  const body='<p class="hint">依規則 (4.0 / 4.1)，<b>每次只能由單一指揮部／幕僚執行其行動時段</b>；決定不再使用目前命令點數後，請點擊下方「<b>'+esc(endLbl)+'</b>」，接著再選擇下一位要行動的幕僚或排並抽牌決定命令點數！</p>'+
   '<div class="selected-info"><b>目前進行中時段：'+esc(nm)+'</b>（本時段尚可花費 <b>'+rem+'</b> 點；結束後將'+esc(nextHint)+'）</div>'+
   '<div class="buttonrow">'+button('finishHqImpulse',endLbl,'primary wide',s.activeCmd)+button('close','返回棋桌繼續下令','secondary')+'</div>';
  dialog('tierDraw','目前指揮時段進行中（4.1）',body);
  return;
 }
 const cur=nextDrawTier();
 if(!cur){close();render();return;}
 let body=cur.step==='3.3.1c'
  ? '<p class="hint"><b>剛剛被連指揮部啟動的幕僚與排已翻至「可用命令面」（停留在指揮表最上列，僅獲得行動資格、尚未獲得點數）。</b>請選擇下一個要先行動的是幕僚還是排，點選後立即翻開 1 張行動牌（鋼盔數字）決定其命令點數！</p>'
  : '<p class="hint">依規則 (3.3.1–3.3.2 / 4.0 / 4.1)：<b>連指揮部啟動時（3.3.1b）</b>可直接花點命令單位算子（不抽行動點數牌），也可花 1 點啟動排指揮部與幕僚使其獲得行動資格（標記停留在最上列翻至可用命令面）；連行動結束後，再由玩家選擇先啟動哪個已獲資格的幕僚或排並翻牌決定命令點數（<b>3.3.1c</b>）。未被連部啟動者則依「<b>排主動（3.3.2b）➔ 幕僚主動（3.3.2c）➔ 一般主動（3.3.2d）</b>」順序進行。</p>';
 if(cur.step==='3.3.2d'){
  const singleNote=isSinglePlatoonMission()?'（單排任務自動折半無條件捨去・3.3.2d）':'';
  body+='<div class="buttonrow">'+button('drawGeneralInit','抽取一般主動點'+singleNote+'（3.3.2d）','primary wide')+'</div>';
 }else{
  body+=cur.hqs.map(u=>{
   const namedFace=isNamedFireTeamFace(u);
   const carried=Math.max(0,Number(s.tracks[u.id]||0));
   const carryTxt=carried>0?'（含上回保留 '+carried+' 點）':'';
   const roleKind=isCoStaff(u)?'幕僚':'排';
   let drawLbl='抽牌啟動此時段';
   if(isBnHq(u))drawLbl='開始營部行動（領 '+(G.totalVis(s)>=2?4:6)+' 點・3.3.1a）';
   else if(isCoHq(u)){
    const isAct=isCoActivatedForStep(u);
    drawLbl=isAct?'翻開行動牌開始連行動（鋼盔牌・3.3.1b）':'翻開行動牌開始連主動行動（星形牌・3.3.2a）';
   }else if(isSubordinateActivatedForStep(u)){
    drawLbl='選擇'+roleKind+'「'+u.name+'」行動（翻牌決定點數・3.3.1c）';
   }else if(isCoStaff(u)){
    drawLbl='開始幕僚主動行動（領固定 1 點・3.3.2c）';
   }else{
    drawLbl='翻開行動牌開始排主動行動（星形牌・3.3.2b）';
   }
   return '<div class="detailrow"><label>['+(isBnHq(u)?'營':isCoHq(u)?'連':roleKind)+'] '+esc(u.name)+carryTxt+(namedFace?' <small><b>[火力組面僅能命令自身・4.1.4]</b></small>':isSubordinateActivatedForStep(u)?' <small><b>[已獲行動資格・待翻牌]</b></small>':'')+'</label>'+button('drawHqCmd',drawLbl,'tiny primary',u.id)+'</div>';
  }).join('');
 }
 dialog('tierDraw','選擇指揮行動・'+cur.title,body);
}
function setupPlatoonNumbers(){
 const set=new Set();
 for(const u of s.units||[]){
  if(u.side==='friendly'&&!u.casualty&&u.platoon&&/^[1-4]$/.test(String(u.platoon)))set.add(Number(u.platoon));
 }
 return [...set].sort((a,b)=>a-b);
}
function findPlatoonHqUnit(plt){
 const p=String(plt);
 return (s.units||[]).find(x=>x.side==='friendly'&&!x.casualty&&String(x.platoon||'')===p&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((x.name||'')+' '+(x.id||'')));
}
function isOrganicPlatoonMember(u){
 return Boolean(u&&u.side==='friendly'&&!u.casualty&&u.platoon&&!u.taskPlatoon&&!isCoHq(u)&&!isCoStaff(u)&&!isBnHq(u));
}
function isSetupAssignableUnit(u){
 if(!u||u.side!=='friendly'||u.casualty||u.isRunner)return false;
 if(isCoHq(u)||isCoStaff(u)||isBnHq(u))return false;
 if(u.platoon)return false;
 const meta=(s.company||[]).find(c=>c.id===u.rosterId);
 if(meta?.platoon)return false;
 if(!s.company&&/^(?:p[234])?s[123]$/.test(u.id||''))return false;
 return true;
}
function isWeaponForAutoPlatoon(u){
 return Boolean(isSetupAssignableUnit(u)&&!isFoOrFacUnit(u));
}
function validSetupDestCells(u){
 if(!u)return [];
 return (s.map||[]).filter(c=>campaigns.canMove(s,u,c)&&(c.y===0||FOF_COUNTERS.isVehicle(s,u)||(G.infantryStepsAt(s,c,'friendly')+(u.steps||1))<=16)).sort((a,b)=>a.y-b.y||a.x-b.x);
}
function applySetupPlacementInEdit(u,c){
 if(!u||!c)return false;
 const dest={x:c.x,y:c.y};
 if(s.attempt===1&&conf()?.mode!=='patrol'){
  if(isOrganicPlatoonMember(u)){
   const plt=String(u.platoon);
   const grp=s.units.filter(x=>x.side==='friendly'&&!x.casualty&&(String(x.platoon||'')===plt||String(x.taskPlatoon||'')===plt));
   for(const m of grp){
    if(m.side!=='marker')M.onMove(s,m,dest);
    m.x=dest.x;m.y=dest.y;
   }
   const names=grp.map(x=>x.name).join('、');
   lastNotice='已將第 '+plt+' 排全排（排部、受指揮班與所屬配屬武器共 '+grp.length+' 枚算子）一併部署至 '+G.nameAt(c)+'！';
   G.note(s,lastNotice+'（'+names+'）');
   return true;
  }
  if(isWeaponForAutoPlatoon(u)){
   if(u.side!=='marker')M.onMove(s,u,dest);
   u.x=dest.x;u.y=dest.y;
   const pltHqsOnCard=G.livingUnitsAt(s,c,'friendly').filter(x=>x.id!==u.id&&x.platoon&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((x.name||'')+' '+(x.id||'')));
   if(pltHqsOnCard.length>=1){
    const chosenPlt=pltHqsOnCard.some(h=>String(h.platoon)===String(u.taskPlatoon))?String(u.taskPlatoon):String(pltHqsOnCard[0].platoon);
    u.taskPlatoon=chosenPlt;
    lastNotice='已將「'+u.name+'」部署至 '+G.nameAt(c)+'（與第 '+chosenPlt+' 排部同牌，自動編制隸屬第 '+chosenPlt+' 排）！';
   }else{
    delete u.taskPlatoon;
    lastNotice='已將「'+u.name+'」自由部署至 '+G.nameAt(c)+'（目前無排部同牌，設為連直屬）！';
   }
   G.note(s,lastNotice);
   return true;
  }
  if(u.side!=='marker')M.onMove(s,u,dest);
  u.x=dest.x;u.y=dest.y;
  lastNotice='已將「'+u.name+'」自由部署至 '+G.nameAt(c)+'！';
  G.note(s,lastNotice);
  return true;
 }
 applyPatrolMove(u,{x:u.x,y:u.y},dest);
 lastNotice=u.name+' 已部署至 '+G.nameAt(c)+'。';
 return true;
}
function buildSetupDeploymentBox(){
 const m=conf();
 if(!m||s.phase!=='setup'||s.attempt>1||m.mode==='patrol'||m.airlift)return '';
 const plts=setupPlatoonNumbers();
 const weapons=s.units.filter(u=>isWeaponForAutoPlatoon(u));
 const freeUnits=s.units.filter(u=>u.side==='friendly'&&!u.casualty&&!u.isRunner&&!isOrganicPlatoonMember(u)&&!isWeaponForAutoPlatoon(u));
 const refU=s.units.find(u=>u.side==='friendly'&&!u.casualty);
 const cards=validSetupDestCells(refU);
 if(!cards.length)return '';
 let html='<section class="setup-deploy-box" aria-label="任務開始部隊與武器配置">'+
  '<h4>📦 任務開始部隊配置與武器排級編制（2.3）</h4>'+
  '<p class="hint" style="margin:0 0 6px">排與旗下受指揮的班保持在<b>同一張背面地形牌</b>上整排分配；連部、幕僚與觀測／車輛可<b>自由部署</b>；武器點擊下方排別按鈕即可<b>編入該排並自動移至該排相同的背面地形牌</b>！</p>';
 if(plts.length){
  html+='<div style="font-weight:700;color:#166534;margin:4px 0 2px">① 各排與旗下受指揮的班（整排同牌配置）</div>';
  for(const p of plts){
   const pHq=findPlatoonHqUnit(p)||s.units.find(x=>x.side==='friendly'&&!x.casualty&&Number(x.platoon)===p);
   if(!pHq)continue;
   const grp=s.units.filter(x=>x.side==='friendly'&&!x.casualty&&(String(x.platoon||'')===String(p)||String(x.taskPlatoon||'')===String(p)));
   const wCnt=grp.filter(x=>String(x.taskPlatoon||'')===String(p)).length;
   const curLoc=G.nameAt(pHq);
   html+='<div class="setup-deploy-row"><div><b>第 '+p+' 排</b> <small>（含排部與班共 '+grp.length+' 枚'+(wCnt?'・含配屬武器 '+wCnt:'')+'・目前在 <b>'+esc(curLoc)+'</b>）</small></div>'+
    '<div class="buttonrow">'+cards.slice(0,6).map(c=>button('setupPlaceUnitCell',G.nameAt(c),'tiny '+(G.same(pHq,c)?'primary':'secondary'),pHq.id+'|'+c.x+','+c.y)).join('')+'</div></div>';
  }
 }
 if(weapons.length&&plts.length){
  html+='<div style="font-weight:700;color:#1e40af;margin:8px 0 2px">② 武器分配至所屬排（自動放置於該排相同的背面地形牌並標注編制）</div>';
  for(const w of weapons){
   const curP=String(w.taskPlatoon||'');
   const badge=curP?'<span class="setup-plt-badge">隸屬第 '+esc(curP)+' 排・'+esc(G.nameAt(w))+'</span>':'<span class="setup-co-badge">連直屬・'+esc(G.nameAt(w))+'</span>';
   html+='<div class="setup-deploy-row"><div><b>'+esc(w.name)+'</b> '+badge+'</div>'+
    '<div class="buttonrow">'+
    plts.map(p=>{
     const pHq=findPlatoonHqUnit(p);
     const loc=pHq?'('+G.nameAt(pHq)+')':'';
     return button('setupAssignWeaponPlt','配屬第'+p+'排'+loc,'tiny '+(curP===String(p)?'primary':'secondary'),w.id+'|'+p);
    }).join('')+
    button('setupAssignWeaponPlt','連直屬','tiny '+(!curP?'highlight':'secondary'),w.id+'|')+
    '</div></div>';
  }
 }
 if(freeUnits.length){
  html+='<div style="font-weight:700;color:#4b5563;margin:8px 0 2px">③ 連指揮部、幕僚與觀測／支援單位（自由部署）</div>';
  for(const fu of freeUnits){
   const fuCards=validSetupDestCells(fu);
   html+='<div class="setup-deploy-row"><div><b>'+esc(fu.name)+'</b> <small>（目前在 <b>'+esc(G.nameAt(fu))+'</b>）</small></div>'+
    '<div class="buttonrow">'+fuCards.slice(0,6).map(c=>button('setupPlaceUnitCell',G.nameAt(c),'tiny '+(G.same(fu,c)?'primary':'secondary'),fu.id+'|'+c.x+','+c.y)).join('')+'</div></div>';
  }
 }
 html+='</section>';
 return html;
}
function unitPlatoon(u){
 if(!u)return null;
 if(u.taskPlatoon)return String(u.taskPlatoon); // 2.3.2 & 2.3.3 Task Organization assignment
 if(u.platoon)return String(u.platoon);
 const id=String(u.id||''), name=String(u.name||'');
 if(/重機槍排|HMG/i.test(name)||/^hmg/i.test(id))return 'hmg';
 if(/戰車排|tank/i.test(name+' '+id))return 'tank';
 const m=/第\s*([1-4])\s*排/.exec(name)||/^(?:hq|p|mg-|baz-)([1-4])/.exec(id);
 if(m)return m[1];
 if(id==='hq'||/^s[1-3]$/.test(id))return '1';
 return null;
}
function isUnspottedCell(c){
 return !!(c&&c.marks.includes('未發現')&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
}
function spotDrawCount(u,tc,enemy){
 // 8.5 Spotting Enemy Units Draw Modifiers Table (base 2 cards, minimum 1 card)
 let n=2+expDrawMod(u);
 const uc=u?G.at(s,u):null;
 const targetE=enemy||(tc?G.unitsAt(s,tc).find(e=>e.side==='enemy'&&!e.casualty):null);
 // Observer at Higher Elevation (+1)
 if(uc&&tc&&G.elevationOf(s,uc,u)>G.elevationOf(s,tc,targetE))n+=1;
 // Target Card Terrain Cover & Concealment (* use lower value across white open edge per 8.5 / 5.2.3)
 let cov=0;
 if(window.FOF_URBAN?.isUrban(tc)){
  cov=window.FOF_URBAN.sectorCover(tc,targetE?.urbanZone||'B1',targetE?.urbanLevel||0);
 }else if(tc&&!tc.faceDown){
  const sameCard=Boolean(uc&&G.same(uc,tc));
  cov=G.terrainCoverFor(s,tc,{isIncomingOrIndirect:false,isSameCardOnly:sameCard,attackerCells:uc&&!sameCard?[uc]:[]});
 }
 if(cov>=3)n-=1;
 else if(cov===0)n+=1;
 // Target in Cover (-1)
 const inCover=window.FOF_URBAN?.isUrban(tc)
  ? window.FOF_URBAN.inCoverForCmdOrAi(tc,targetE)
  : Boolean(targetE?.covered||tc?.marks?.some(m=>/掩蔽|掩體|碉堡|戰壕|散兵坑|洞穴|輕型建築|堅固建築|^殘骸/.test(m)));
 if(inCover)n-=1;
 // Target is Sniper or Forward Observer (-1)
 if(/狙擊|觀測|sniper|spotter|observer|\bfo\b/i.test((targetE?.name||'')+' '+(targetE?.art||'')))n-=1;
 // Target Experience: Veteran (-1), Green (+1)
 if(targetE?.experience==='veteran')n-=1;
 else if(targetE?.experience==='green')n+=1;
 // Target on Same Card as Observer (+1)
 if(uc&&tc&&G.same(uc,tc))n+=1;
 // Target is Exposed (+2)
 if(targetE?.exposed)n+=2;
 // Target Unit Firepower: H or G! (+2), A (+1)
 const prof=targetE?G.unitFireProfile?.(s,targetE):null;
 const dist=uc&&tc?Math.max(Math.abs(tc.x-uc.x),Math.abs(tc.y-uc.y)):1;
 if(prof?.fire==='H'||prof?.hasGrenade||tc?.marks?.some(m=>/^VOF\s+H\b/i.test(m)))n+=2;
 else if(prof?.fire==='A'||(prof?.fire==='A/S'&&dist===0)||tc?.marks?.some(m=>/^VOF\s+A\b/i.test(m)))n+=1;
 return Math.max(1,n);
}
function bestSpotEnemyOnCell(u,tc){
 const list=tc?G.unitsAt(s,tc).filter(e=>e.side==='enemy'&&!e.casualty):[];
 if(!list.length)return null;
 return list.reduce((best,cur)=>spotDrawCount(u,tc,cur)>spotDrawCount(u,tc,best)?cur:best,list[0]);
}
function isFoOrFacUnit(x){
 return Boolean(x&&/觀測|空管|\bfo\b|arty-fo|fac/i.test((x.id||'')+' '+(x.name||''))&&!isCoHq(x)&&!isBnHq(x)&&!isCoStaff(x));
}
function hasRadio(u){
 if(!u||u.commsLost)return false;
 if(u.radio)return true;
 const s1=String(u.id||'')+' '+String(u.name||'');
 return /^(?:company-)?(co-hq|co-xo|first-sgt|hq\d*|vn-hq4|mtr|arty-fo|fo|fac|hmg-hq|tank)/i.test(u.id||'')||/指揮部|排部|HQ|副官|士官長|觀測員|FAC|迫砲|迫擊砲|戰車/i.test(s1);
}
function hasCoTacRadio(u){
 // 4.3.3(1) Forward Observers and FACs CANNOT use the CO TAC network!
 return Boolean(u&&!u.casualty&&hasRadio(u)&&!isFoOrFacUnit(u));
}
function findPhonePath(a,b){
 // 4.3.4 Field Telephones & Wire + 4.3.3(1) CO HQ Hub Rule:
 // - Phone units themselves count as phone wire nodes ("電話算子本身也視為電話線，可延伸網路"), including phones of other nets!
 // - Staging Area (y === 0) has built-in phone wire connecting all Staging cards and adjacent Row 1 phone/wire cards (2.5A).
 // - CO TAC phone network MUST include the CO HQ phone in its connected wire component (no need to connect to Staging if CO HQ is in the component!).
 if(!a||!b||a.commsLost||b.commsLost||!hasRadio(a)||!hasRadio(b))return null;
 if(isFoOrFacUnit(a)||isFoOrFacUnit(b))return null;
 const phoneMode=s.coTacMode==='phone';
 const anyWireOnMap=s.map.some(c=>c.y>0&&c.marks.includes('電話線'));
 if(!phoneMode&&!anyWireOnMap)return null;
 const start=G.at(s,a),goal=G.at(s,b);
 if(!start||!goal)return null;
 const isPhoneNode=c=>{
  if(!c)return false;
  if(c.y===0||c.marks.includes('電話線'))return true;
  if(phoneMode)return G.livingUnitsAt(s,c,'friendly').some(x=>!x.commsLost&&hasRadio(x));
  return false;
 };
 if(!isPhoneNode(start)||!isPhoneNode(goal))return null;
 const adjNodes=cur=>s.map.filter(nxt=>{
  if(G.same(cur,nxt)||!isPhoneNode(nxt))return false;
  if(cur.y===0&&nxt.y===0)return Math.abs(cur.x-nxt.x)===1;
  return G.near(cur,nxt);
 });
 // 1) Find full connected component from start to verify 4.3.3(1) CO HQ hub requirement
 const compSeen=new Set([G.nameAt(start)]),compQ=[start];
 while(compQ.length){
  const cur=compQ.shift();
  for(const nxt of adjNodes(cur)){
   const k=G.nameAt(nxt);
   if(!compSeen.has(k)){compSeen.add(k);compQ.push(nxt);}
  }
 }
 if(!compSeen.has(G.nameAt(goal)))return null;
 const coInMission=s.units.some(isCoHq);
 if(coInMission){
  const coHub=s.units.find(x=>x.side==='friendly'&&!x.casualty&&isCoHq(x)&&!x.commsLost&&!s.coCommsLost&&hasRadio(x));
  const coCell=coHub&&G.at(s,coHub);
  if(!coCell||!isPhoneNode(coCell)||!compSeen.has(G.nameAt(coCell)))return null;
 }else if(![...compSeen].some(k=>k.endsWith('0'))){
  return null;
 }
 // 2) Reconstruct shortest cell-by-cell wire path from start to goal
 const parent=new Map([[G.nameAt(start),null]]),cellByKey=new Map([[G.nameAt(start),start]]),q=[start];
 while(q.length){
  const cur=q.shift(),ck=G.nameAt(cur);
  if(G.same(cur,goal)){
   const path=[];let p=ck;
   while(p){path.unshift(cellByKey.get(p));p=parent.get(p);}
   return path;
  }
  for(const nxt of adjNodes(cur)){
   const nk=G.nameAt(nxt);
   if(parent.has(nk))continue;
   parent.set(nk,ck);cellByKey.set(nk,nxt);q.push(nxt);
  }
 }
 return null;
}
function hasPhoneLink(a,b){
 return Boolean(findPhonePath(a,b));
}
function findRadioPath(hq,u){
 // 4.3.5A/B/C Radio Networks + 4.3.3(1) CO HQ Hub Rule
 if(!hq||!u||hq.commsLost||u.commsLost)return null;
 const hc=G.at(s,hq),uc=G.at(s,u);
 if(!hc||!uc)return null;
 const AT=window.FOF_AT,up=AT?.profile(s,u);
 // 10.1.1 Tank Platoon & Armored Vehicle Radio Net
 if(up&&(up.targetClass==='V'||up.targetClass==='A')&&!up.softSkin){
  if(unitPlatoon(hq)==='tank'&&unitPlatoon(u)==='tank')return [hc,uc];
  if(hasRadio(hq))return [hc,uc];
  return null;
 }
 // 4.3.5C Advanced Hand-Held Squad Radios (ICOM / PRR): Platoon HQ <-> own platoon squads on same/adjacent card
 if((u.squadRadio||hq.squadRadio||conf()?.squadRadios)&&unitPlatoon(hq)&&unitPlatoon(hq)===unitPlatoon(u)&&(G.same(hc,uc)||G.near(hc,uc))){
  return [hc,uc];
 }
 // 4.3.3(2) BN TAC Net (Bn HQ <-> CO HQ via SCR300/PRC25 backpack VHF radio)
 if(((isBnHq(hq)&&isCoHq(u))||(isCoHq(hq)&&isBnHq(u)))&&hasRadio(hq)&&hasRadio(u)&&!s.coCommsLost){
  return [hc,uc];
 }
 // 4.3.3(1) If CO TAC is configured to Field Telephones ('phone'), CO TAC cannot mix radios!
 if(s.coTacMode==='phone')return null;
 if(!hasCoTacRadio(hq)||!hasCoTacRadio(u))return null;
 const bk=conf()?.book;
 const isEarlyScr536=(bk==='N'||bk==='K'||bk==='H')&&!conf()?.vhfCoTac;
 const canDirectCoTac=(x,y)=>{
  if(!hasCoTacRadio(x)||!hasCoTacRadio(y))return false;
  if(!isEarlyScr536)return true; // 4.3.5B Backpack / VHF-FM (PRC25) works anywhere on map/staging
  // 4.3.5A Early Hand-Held SCR536: CANNOT operate under Cover on map (y > 0), and requires Daylight LOS ignoring smoke!
  if((x.y>0&&x.covered)||(y.y>0&&y.covered))return false;
  const cx=G.at(s,x),cy=G.at(s,y);
  if(window.FOF_URBAN&&(window.FOF_URBAN.isUrban(cx)||window.FOF_URBAN.isUrban(cy))&&!window.FOF_URBAN.canSeeCells(s,cx,cy,x))return false;
  return Boolean(G.canTraceDaylightRadioLos?.(s,cx,cy,x,y));
 };
 const coInMission=s.units.some(isCoHq);
 if(coInMission){
  // 4.3.3(1) Company HQ's radio is the CO TAC hub; units without LOS to CO HQ cannot communicate via CO TAC!
  const coHub=s.units.find(x=>x.side==='friendly'&&!x.casualty&&isCoHq(x));
  if(!coHub||s.coCommsLost||!hasCoTacRadio(coHub))return null;
  const coCell=G.at(s,coHub);
  if(hq.id===coHub.id)return canDirectCoTac(coHub,u)?[hc,uc]:null;
  if(u.id===coHub.id)return canDirectCoTac(hq,coHub)?[hc,uc]:null;
  if(!canDirectCoTac(hq,coHub)||!canDirectCoTac(coHub,u))return null;
  if(canDirectCoTac(hq,u)||G.same(hc,coCell)||G.same(uc,coCell))return [hc,uc];
  return [hc,coCell,uc];
 }
 return canDirectCoTac(hq,u)?[hc,uc]:null;
}
function commsLinkDetail(hq,u,actionKind=''){
 if(!hq||!u)return null;
 const hc=G.at(s,hq),uc=G.at(s,u);
 if(!hc||!uc)return null;
 if(hq.id===u.id)return {kind:'self',cells:[hc]};
 const AT=window.FOF_AT,up=AT?.profile(s,u);
 // 10.8.1 Soft-skinned vehicles (Jeep/Truck) have no radio; require embarked, same card unpinned, or Staging
 if(up&&(up.targetClass==='V'||up.targetClass==='A')&&up.softSkin){
  if(hq.embarkedOn===u.id||(hq.x===u.x&&hq.y===u.y&&!hq.pinned&&!u.pinned))return {kind:'visual',cells:[hc]};
  if(hq.y===0&&u.y===0)return {kind:'staging',cells:[hc,uc]};
  return null;
 }
 // 4.3.1 Visual / Verbal communication: same card & same location (same cover state or urban comms), both unpinned
 // Exception (4.3.1): Unpinned HQ/Staff MAY issue Remove Pin (4.2.3a) & subsequent Urge (4.2.1b) to a Pinned unit via Visual/Verbal!
 if(hq.x===u.x&&hq.y===u.y){
  const sameCoverLoc=Boolean(hq.covered)===Boolean(u.covered)&&(!hq.covered||String(hq.upperStory||'')===String(u.upperStory||''));
  const sameLoc=window.FOF_URBAN?.isUrban(uc)?window.FOF_URBAN.sameUrbanComms(uc,hq,u):sameCoverLoc;
  const pinOk=!hq.pinned&&(!u.pinned||actionKind==='rally'||actionKind==='urgeRally');
  if(sameLoc&&pinOk)return {kind:'visual',cells:[hc]};
 }
 // 4.3.4 Field Telephone network (Purple line — works across cards, different cover locations, or while Pinned!)
 const phoneCells=findPhonePath(hq,u);
 if(phoneCells)return {kind:'phone',cells:phoneCells};
 // 4.3.5 Radio network (Brown line — works across cards, different cover locations, or while Pinned!)
 const radioCells=findRadioPath(hq,u);
 if(radioCells)return {kind:'radio',cells:radioCells};
 // 2.5A Primary Staging Area cards share communication within y === 0
 if(hq.y===0&&u.y===0)return {kind:'staging',cells:[hc,uc]};
 return null;
}
function inComms(hq,u,actionKind=''){
 return Boolean(commsLinkDetail(hq,u,actionKind));
}
function centerMostUnitOnCell(cell,cardEl,boardRect){
 // When a terrain card has multiple units, pick the single unit closest to the center of the card (grid-area p1)!
 const living=G.unitsAt(s,cell).filter(x=>x.side!=='marker'&&!x.casualty);
 if(!living.length)return null;
 if(cardEl&&boardRect&&boardRect.width>0){
  const faceEl=cardEl.querySelector('.board-face');
  const fr=faceEl?.getBoundingClientRect();
  if(fr&&fr.width>0&&fr.height>0){
   const cx=fr.left+fr.width/2,cy=fr.top+fr.height/2;
   let bestUnit=null,bestDist=Infinity,bestPos=null;
   for(const u of living){
    const el=cardEl.querySelector('[data-counter-id="'+CSS.escape(u.id)+'"]');
    const r=el?.getBoundingClientRect();
    if(r&&r.width>0&&r.height>0){
     const ux=r.left+r.width/2,uy=r.top+r.height/2;
     const d=Math.hypot(ux-cx,uy-cy);
     if(d<bestDist-0.5){
      bestDist=d;bestUnit=u;
      bestPos={x:ux-boardRect.left,y:uy-boardRect.top,isUnit:true,unitId:u.id};
     }
    }
   }
   if(bestPos)return bestPos;
  }
 }
 // Deterministic fallback (first unit in contents() sits in grid-area p1 at the exact center of the card!)
 const u0=living[0];
 return {x:cell.x*140+70,y:(s.rows-cell.y)*190+95,isUnit:true,unitId:u0.id};
}
function cellOverlayAnchor(cell,boardRect){
 const grid=$('terrainGrid');
 const cardEl=grid?.querySelector?.('.card-location[data-coord="'+cell.x+','+cell.y+'"]')||null;
 const unitHit=centerMostUnitOnCell(cell,cardEl,boardRect);
 if(unitHit)return unitHit;
 if(cardEl&&boardRect&&boardRect.width>0){
  const wireEl=cardEl.querySelector('[data-piece-art="phone-line"]');
  const wr=wireEl?.getBoundingClientRect();
  if(wr&&wr.width>0&&wr.height>0){
   return {x:wr.left-boardRect.left+wr.width/2,y:wr.top-boardRect.top+wr.height/2,isUnit:true,unitId:'phone-line'};
  }
  const faceEl=cardEl.querySelector('.board-face');
  const fr=faceEl?.getBoundingClientRect();
  if(fr&&fr.width>0&&fr.height>0){
   return {x:fr.left-boardRect.left+fr.width/2,y:fr.top-boardRect.top+fr.height/2,isUnit:false,unitId:''};
  }
 }
 return {x:cell.x*140+70,y:(s.rows-cell.y)*190+95,isUnit:false,unitId:cell.marks?.includes('電話線')?'phone-line':''};
}
function renderCommsOverlay(){
 const svg=$('commsNetSvg');
 if(!svg)return;
 if(!isTable()||quick()||course()||s.outcome||s.phase!=='orders'||!s.activeCmd||s.activeCmd==='general'){
  svg.innerHTML='';svg.hidden=true;return;
 }
 const actHq=friendlyHqs().find(x=>x.id===s.activeCmd);
 const hqCell=actHq&&G.at(s,actHq);
 if(!actHq||!hqCell){svg.innerHTML='';svg.hidden=true;return;}
 const boardEl=$('board');
 const br=boardEl?.getBoundingClientRect?.()||{left:0,top:0,width:0,height:0};
 const segMap=new Map(); // Deduplicate shared segments (especially shared Phone Wire trunks!)
 for(const u of s.units){
  if(u.side!=='friendly'||u.casualty||u.id===actHq.id)continue;
  if(!hasExecutableAction(u))continue;
  const link=commsLinkDetail(actHq,u)||((u.pinned&&commsLinkDetail(actHq,u,'rally'))||null);
  if(!link||(link.kind!=='radio'&&link.kind!=='phone'))continue;
  const cells=link.cells||[];
  if(cells.length<2&&G.same(hqCell,G.at(s,u)))continue;
  for(let i=0;i<cells.length-1;i++){
   const cA=cells[i],cB=cells[i+1];
   if(!cA||!cB||G.same(cA,cB))continue;
   const kA=G.nameAt(cA),kB=G.nameAt(cB);
   const pairKey=link.kind+':'+(kA<kB?kA+'-'+kB:kB+'-'+kA);
   if(!segMap.has(pairKey)){
    segMap.set(pairKey,{kind:link.kind,fromCell:cA,toCell:cB,fromKey:kA,toKey:kB,stagingBus:link.kind==='phone'&&cA.y===0&&cB.y===0});
   }
  }
 }
 if(!segMap.size){svg.innerHTML='';svg.hidden=true;return;}
 const w=Math.max(1,boardEl?.scrollWidth||boardEl?.offsetWidth||600);
 const h=Math.max(1,boardEl?.scrollHeight||boardEl?.offsetHeight||600);
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 let defs='<defs>'+
  '<marker id="comms-arrow-radio" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#92400e" stroke="#fef3c7" stroke-width="0.8"/></marker>'+
  '<marker id="comms-arrow-phone" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#7e22ce" stroke="#f3e8ff" stroke-width="0.8"/></marker>'+
  '</defs>';
 let linesHtml='';
 for(const seg of segMap.values()){
  const pA=cellOverlayAnchor(seg.fromCell,br);
  const pB=cellOverlayAnchor(seg.toCell,br);
  const dx=pB.x-pA.x,dy=pB.y-pA.y,len=Math.hypot(dx,dy);
  if(len<2)continue;
  const ux=dx/len,uy=dy/len;
  const trimA=pA.isUnit?Math.min(13,len*0.26):4;
  const trimB=pB.isUnit?Math.min(13,len*0.26):4;
  const x1=(pA.x+ux*trimA).toFixed(1),y1=(pA.y+uy*trimA).toFixed(1);
  const x2=(pB.x-ux*trimB).toFixed(1),y2=(pB.y-uy*trimB).toFixed(1);
  const isPhone=seg.kind==='phone';
  const stroke=isPhone?'#7e22ce':'#92400e';
  const halo=isPhone?'#f3e8ff':'#fef3c7';
  const dash=seg.stagingBus?' stroke-dasharray="7 5"':'';
  const markers=seg.stagingBus?'':' marker-start="url(#comms-arrow-'+seg.kind+')" marker-end="url(#comms-arrow-'+seg.kind+')"';
  linesHtml+='<g class="comms-net-seg comms-'+seg.kind+'" data-comms-type="'+seg.kind+'" data-from-card="'+seg.fromKey+'" data-to-card="'+seg.toKey+'" data-from-unit="'+(pA.unitId||'')+'" data-to-unit="'+(pB.unitId||'')+'">'+
   '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+halo+'" stroke-width="6.5" stroke-linecap="round" opacity="0.9"/>'+
   '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" stroke-width="3.6" stroke-linecap="round"'+dash+markers+'/>'+
   '</g>';
 }
 svg.innerHTML=defs+linesHtml;
 svg.hidden=false;
}
function isTripodMG(u){
 return /重機槍|HMG|\.30|\.50/i.test((u?.name||'')+(u?.id||'')+(u?.art||''));
}
function isMortarUnit(u){
 return /迫擊砲|迫砲|mtr|mortar|60mm|81mm/i.test((u?.name||'')+(u?.id||'')+(u?.art||''))&&!/觀測|fo\b/i.test((u?.name||'')+(u?.id||''));
}
function isRclOrRocket(u){
 return /無後座|巴祖卡|火箭|rcl|baz|at\d*$/i.test((u?.name||'')+(u?.id||'')+(u?.art||''));
}
function isEngineerOrDemo(u){
 return /工兵|爆破|eng|demo/i.test((u?.name||'')+(u?.id||'')+(u?.art||''));
}
function isFlameUnit(u){
 return /火焰|噴火|flame/i.test((u?.name||'')+(u?.id||'')+(u?.art||''));
}
function isWeaponTeamUnit(u){
 if(!u)return false;
 const tag=(u.name||'')+' '+(u.id||'')+' '+(u.art||'')+' '+(u.abbr||'');
 return /武器|機槍|迫擊砲|迫砲|無後座|巴祖卡|反戰車|火箭|火焰|噴火|狙擊|lmg|hmg|mtr|mortar|rcl|baz|at\d*$|flame|sniper|\bw\b/i.test(tag)&&!/排部|指揮部|HQ|觀測|\bfo\b/i.test(tag);
}
function hasHeavyVofOrTripod(u){
 // 4.2.2c / 4.2.2d / 4.2.2g: Units on normal face with Tripod symbol OR H VOF cannot infiltrate (Named Fire Team reverse is S/A, not H!)
 if(!u||isNamedFireTeamFace(u))return Boolean(u&&isTripodMG(u));
 if(isTripodMG(u)||isMortarUnit(u))return true;
 const prof=G.unitFireProfile?.(s,u);
 return Boolean(prof&&(prof.tripod||prof.fire==='H'));
}
function maxAmmoFor(u){
 if(u&&typeof u.maxAmmo==='number')return u.maxAmmo;
 return isTripodMG(u)?6:isMortarUnit(u)?4:3;
}
function mortarIndirectBlockReason(u,c){
 // 7.3.1 & 7.3.2 Mortar indirect fire restrictions (smoke on mortar card does NOT block indirect fire, but exposed/woods/jungle/building/bunker do!)
 if(!u||!c)return '位置無效。';
 if(u.y===0||c.y===0)return '集結區內的迫擊砲不可射擊（2.5）。';
 if((u.steps||1)<2||latKind(u))return '迫擊砲至少須有 2 階正常狀態兵力才可執行間接射擊（4.2.4j / 7.3.2）。';
 if(u.exposed)return '迫擊砲處於暴露狀態時完全不能射擊（7.3.1）。';
 if(typeof u.ammo==='number'&&u.ammo<1)return '迫擊砲彈藥已耗盡（7.18）。';
 const urbanInBldg=window.FOF_URBAN?.isUrban(c)&&(window.FOF_URBAN.ensureUnitZone(c,u),window.FOF_URBAN.isBuildingZone(u.urbanZone)&&!window.FOF_URBAN.isRoofLevel(c,u.urbanZone,u.urbanLevel||0));
 const enclosed=urbanInBldg||(c.marks.some(m=>/建築|掩體|洞穴|碉堡/.test(m))&&u.covered);
 if(enclosed)return '迫擊砲不能從建築、掩體、洞穴或碉堡內射擊（7.3.1）。';
 const tt=!c.faceDown?G.terrain(c.t):null;
 if(tt&&/woods|jungle|樹林|叢林/i.test((tt.type||'')+(tt.name||'')))return '迫擊砲不能從樹林或叢林地形射擊（7.3.1）。';
 return null;
}
function eligibleReconstituteDeadHqs(u){
 // 4.2.1d–e Exact matching of dead/LAT HQs that unit u is eligible to reconstitute
 if(!u||u.casualty||u.pinned||latKind(u))return [];
 const deadList=s.units.filter(d=>d.id!==u.id&&isReconstitutableDeadHq(d));
 if(!deadList.length)return [];
 const hasXoAlive=s.units.some(x=>x.side==='friendly'&&!x.casualty&&!isGenericLat(x)&&hqCommandRank(x)===2);
 return deadList.filter(d=>{
  if(isCoHq(d)){
   if(hasXoAlive)return hqCommandRank(u)===2;
   return /排部|排指揮部|^hq|砲兵|arty-fo|士官長|first-sgt|GySgt/i.test((u.name||'')+' '+(u.id||''));
  }
  const dPlt=unitPlatoon(d);
  return isCoStaff(u)||(Boolean(dPlt)&&unitPlatoon(u)===dPlt);
 });
}
function filterHqForDeadHq(deadHq){
 if(!deadHq)return null;
 if(isCoHq(deadHq)){
  // 4.2.1e Initiator: Bn HQ or Company Staff (if neither exists alive on map, allow highest eligible Platoon HQ / FO to self-order per 6.5.2)
  const hasBnOrStaff=friendlyHqs().some(hq=>!isNamedFireTeamFace(hq)&&(isBnHq(hq)||isCoStaff(hq)));
  return hasBnOrStaff?(hq=>isBnHq(hq)||isCoStaff(hq)):(hq=>!isNamedFireTeamFace(hq));
 }
 // 4.2.1d Initiator: CO HQ or Company Staff (or Bn HQ)
 return hq=>isCoHq(hq)||isCoStaff(hq)||isBnHq(hq);
}
function canWeaponJam(u){
 if(!u)return false;
 if(conf()?.book==='V'&&/班|sqd/i.test(u.name||''))return false; // 7.7 M79/M203 exempt from jam
 return isTripodMG(u)||isMortarUnit(u)||isRclOrRocket(u)||/機槍|LMG|mg-|反戰車砲|75mm/i.test((u.name||'')+(u.id||''));
}
function isJamCard(card){
 // 2.8.2 Card #49 carries the Jam! icon (does NOT count as spotting or concentrate-fire crosshair success!)
 return Boolean(card&&(card.jam||card.id===49));
}
function isSpotCard(card){
 return Boolean(card&&(card.spot||card.sight)&&!isJamCard(card));
}
function inBunkerPillboxOrCave(u,c){
 if(!u||!c||!u.covered||u.upperStory)return false;
 if(u.coverKind==='bunker'||u.coverKind==='pillbox'||u.coverKind==='cave')return true;
 const hasFort=c.marks.some(m=>/掩體|碉堡|洞穴/.test(m));
 const hasOther=c.marks.some(m=>/基本掩蔽|散兵坑|戰壕|輕型建築|堅固建築|^掩蔽(\s*\+\d+)?$/.test(m));
 return hasFort&&!hasOther;
}
function unitCarryCapacity(u){
 if(!u||FOF_COUNTERS.isVehicle(s,u))return Number(window.FOF_AT?.profile(s,u)?.cap||0);
 return Math.max(1,Number(u.steps||1)); // 5.1.6A Infantry has 1 capacity point per step
}
function isOverburdened(u){
 if(!u||FOF_COUNTERS.isVehicle(s,u))return false;
 const cap=unitCarryCapacity(u);
 const cas=Number(u.carryingCasualties||0);
 const ammoUnits=u.carriedAmmo?Math.ceil((u.carriedAmmo.amount||0)/({mg:6,mortar:2,rcl:3,flame:1}[u.carriedAmmo.type]||1)):0;
 if(cas>0&&ammoUnits>0)return true; // 5.1.6A Cannot carry both casualties and bulk ammo simultaneously
 if((cas+ammoUnits)>cap)return true;
 if(Number(u.demoCharges||0)>2||Number(u.equipCount||0)>6)return true;
 return false;
}
function dropUnitLoadOnCell(u,c){
 // 5.1.6B / 5.1.6E Drop carried casualties and equipment onto current card
 if(!u||!c)return '';
 const dropped=[];
 const cas=Number(u.carryingCasualties||0);
 if(cas>0){
  const casPiece=G.piece('cas'+(++s.serial),'友軍傷亡','CAS',cas,c.x,c.y,'friendly','casualty');
  casPiece.casualty=true;
  s.units.push(casPiece);
  u.carryingCasualties=0;
  dropped.push(cas+' 階傷亡人員');
 }
 if(u.carrying){
  if(!c.marks.includes(u.carrying))c.marks.push(u.carrying);
  dropped.push(u.carrying);
  delete u.carrying;
 }
 if(u.carriedAmmo){
  if(!c.marks.includes('彈藥補給'))c.marks.push('彈藥補給');
  dropped.push('攜帶彈藥');
  delete u.carriedAmmo;
 }
 return dropped.length?dropped.join('、'):'';
}
function weaponFireBlockReason(u,c,sameCardTarget=false){
 if(!u||!c)return null;
 if(u.y===0||c.y===0)return '依規則 (2.5)，集結區內的單位不得射擊、呼叫地圖外火力或發現敵軍，也不會受到射擊。';
 if(!sameCardTarget&&!window.FOF_URBAN?.isUrban(c)&&G.hasLosBlockingMark(s,c))return '依規則 (4.4.3 / 5.4)，位於煙霧／白磷／CS 瓦斯／來襲砲火／空襲牌內的單位不能向牌外射擊或觀察（仍可在同牌內射擊）。';
 if(sameCardTarget&&inBunkerPillboxOrCave(u,c))return '依規則 (5.3.2 / 5.3.4)，掩體、碉堡與洞穴內的單位不能向同牌貼近距離射擊（僅能沿射界箭頭向牌外射擊）。';
 const lk=latKind(u);
 if(lk==='paralyzed'||lk==='litter')return (lk==='paralyzed'?'癱瘓組':'擔架組')+'無火力量與射程（1.2.3F），不可射擊或建立火力量。';
 if(isNonCombatFace(u))return '正面為指揮／觀測／傳令正常面，無火力量與射程（1.2.3B/C/I）；須先「翻至具名火力組面（4.2.3j）」才可投射基本火力或集中火力。';
 if(u.ammo===0&&!/彈藥耗盡/.test(u.condition||'')&&FOF_COUNTERS.isVehicle(s,u))return '戰車彈藥耗盡，已失去戰鬥能力（7.18.1G）。';
 if(isTripodMG(u)&&u.exposed)return '三腳架機槍處於暴露狀態時完全不能射擊（7.2.1）。';
 const urbanInBldg=window.FOF_URBAN?.isUrban(c)&&(window.FOF_URBAN.ensureUnitZone(c,u),window.FOF_URBAN.isBuildingZone(u.urbanZone)&&!window.FOF_URBAN.isRoofLevel(c,u.urbanZone,u.urbanLevel||0));
 const enclosed=urbanInBldg||(c.marks.some(m=>/建築|掩體|洞穴|碉堡/.test(m))&&u.covered);
 if(isMortarUnit(u)){
  if(u.exposed)return '迫擊砲處於暴露狀態時完全不能射擊（7.3.1）。';
  if(sameCardTarget)return '迫擊砲不能在零距離（自身所在牌）射擊（7.3.1）。';
  if(enclosed)return '迫擊砲不能從建築、掩體、洞穴或碉堡內射擊（7.3.1）。';
  const tt=!c.faceDown?G.terrain(c.t):null;
  if(tt&&/woods|jungle|樹林|叢林/i.test((tt.type||'')+(tt.name||'')))return '迫擊砲不能從樹林或叢林地形射擊（7.3.1）。';
 }
 if(isRclOrRocket(u)){
  if(enclosed)return '火箭發射器與無後座力砲不能從建築、掩體、洞穴或碉堡內射擊（7.4）。';
  if(/75mm|75\s*公釐/i.test(u.name||'')&&u.exposed)return '重型無後座力砲（H 火力量）暴露時不能射擊（7.4）。';
 }
 return null;
}
function consumeAmmo(u,amt=1){
 if(!u||typeof u.ammo!=='number')return '';
 u.ammo=Math.max(0,u.ammo-amt);
 if(u.ammo>0)return '（剩餘彈藥 '+u.ammo+'）';
 // 7.18.2 Out of Ammo handling
 if(FOF_COUNTERS.isVehicle(s,u)){
  u.casualty=true;
  return '（7.18.1G 戰車彈藥耗盡，撤離移出遊戲！）';
 }
 if((u.steps||1)===1){
  u.name=u.name.replace(/（彈藥耗盡）$/,'')+'（火力組・彈藥耗盡）';
  u.condition=[u.condition,'彈藥耗盡'].filter(Boolean).join('・');
  return '（7.18.2 彈藥耗盡，1 階武器組翻至 S 火力量火力組面！）';
 }
 u.condition=[u.condition,'彈藥耗盡'].filter(Boolean).join('・');
 return '（7.18.2 彈藥耗盡，放置彈藥耗盡標記，降為 S 火力量！）';
}
function checkMineEntry(u,c){
 if(!u||!c||!c.marks.some(m=>/^地雷|^雷區/.test(m)))return '';
 const mCards=G.draw(s,3,'進入雷區檢查 '+u.name+'（7.9.1）');
 if(mCards.some(x=>x.bursts>0||x.short)){
  u.minePinned=true;
  if(!c.marks.includes('地雷命中 −4'))c.marks.push('地雷命中 −4');
  return ' 觸發地雷（7.9.1 抽 3 張出現爆炸圖示），本回合不可再移動並將於戰鬥階段承受地雷命中！';
 }
 return ' 通過雷區檢查（7.9.1 抽 3 張未引爆）。';
}
function unitBlockReason(u,action='move'){
 if(!u||u.side!=='friendly')return '非友軍單位。';
 if(u.casualty)return '已傷亡／擊毀（6.7 / 10.7），不可行動。';
 if(u.embarkedOn)return '已搭載於車輛內（10.2.1），須先於車輛階段下車才可獨立行動。';
 const AT=window.FOF_AT,up=AT?.profile(s,u);
 // 5.1 & 10.8.4 Immobile AT / AA Guns cannot move (inter-card or intra-card), infiltrate, or seek cover while on normal gun face
 if(AT?.isImmobileGun(s,u)&&['move','cover','intraCover','infiltrate','intraInfiltrate','urbanIntra'].includes(action)){
  return '固定式反戰車砲／高射砲（5.1 / 10.8.4），正常狀態面不可牌內移動、移至鄰牌、滲透或尋找掩蔽。';
 }
 // 5.1.6A Units exceeding carrying capacity cannot move (inter-card or intra-card)
 if(isOverburdened(u)&&['move','intraCover','infiltrate','intraInfiltrate','urbanIntra'].includes(action)){
  return '超出運載量上限（5.1.6A：步兵每階 1 點運載量），須先免費放下多餘物品才可移動。';
 }
 // 10.1.2 & 10.4 Vehicles in Orders phase vs Vehicles phase
 if(up&&(up.targetClass==='V'||up.targetClass==='A')){
  if(s.phase==='orders'){
   if(action==='move'||action==='cover')return '依規則 (10.1.2 / 10.4)，車輛於友軍指揮階段僅能執行「啟動（10.4）」、上下車裝卸（10.2）或重整；實際移動與反戰車射擊於「反戰車戰鬥與車輛移動階段（3.6）」執行。';
  }else if(s.phase==='vehicles'&&action==='move'){
   if(up.targetClass!=='V')return '航空器不逐牌進行地面移動（10.0）。';
   if(s.atTurnSide==='enemy'&&s.units.some(e=>e.side==='enemy'&&!e.casualty&&e.atActivated&&!e.atDone))return '依規則 (10.5.1) 防禦／交替順序，請先執行敵方車輛／反戰車行動。';
   if(u.atDone)return '本階段已完成行動並標記「已移動／射擊（10.4）」。';
   if(!u.atActivated&&!u.atMoved)return '本回合尚未在指揮階段啟動（10.4），僅能執行被動反應射擊（10.5.4）。';
   if(u.atStopped)return '已進入 SLOW 緩行地形停下（10.5.2C），不得繼續移動（仍可執行移動並射擊或下車）。';
   if(up.uncrewed&&AT.passengers(s,u).length===0)return '無車組車輛（10.8.1 / 10.8.8）目前無乘員擔任駕駛，不可移動。';
   return null;
  }
 }
 if(u.minePinned&&action==='move')return '本回合觸發地雷標記（7.9.1），不可移動。';
 if(u.urbanStoppedTurn===s.turn&&(action==='move'||action==='urbanIntra'))return '依規則 (13.2.5)，本回合移入新火力量區域後已強制停止，不可再牌內移動或移至鄰牌。';
 const lk=latKind(u);
 if(lk==='paralyzed'&&action==='cover')return '癱瘓組（1.2.3F / 4.2.5）不可尋找掩蔽或作戰，僅能重整轉為擔架組（4.2.3b）或後撤至集結區／無火力己方牌。';
 // 5.1.6E Pinned or Paralyzed unit carrying casualties or equipment must voluntarily drop them (0 pts) or rally before moving!
 if((u.pinned||lk==='paralyzed')&&(Number(u.carryingCasualties||0)>0||u.carrying)&&['move','intraCover','urbanIntra'].includes(action)){
  return '依規則 (4.2.5 / 5.1.6E)，受壓制或癱瘓單位攜帶傷亡人員／裝備時，須先點選「免費放下載荷（0 點）」或重整後才可移動！';
 }
 // 4.2.5 Pinned infantry MAY use 4.2.2a Move (only to Staging or VOF-free friendly card!), 4.2.2e Seek Cover, 4.2.2f Intra-card Move, & 4.2.3a Rally; NO combat/infiltrate!
 if(u.pinned&&!['rally','atActivate','move','cover','intraCover','urbanIntra'].includes(action)){
  return '受壓制（4.2.5 / 6.5）：不可執行戰鬥或滲透行動，且不能使用目視／口令通訊（除移除壓制 4.3.1 外）。';
 }
 if(u.exposed&&action==='move')return '本回合已暴露（4.2.2a / 5.1.3），不可移往鄰牌（仍可執行牌內移動 4.2.2f / 5.1.1）。';
 if(isTable()&&conf()?.mode==='patrol'&&action==='move'){
  const uPlt=unitPlatoon(u);
  const isPatrolAttached=Boolean(u.attached||(u.rosterId&&s.patrolAttached?.includes(u.rosterId)));
  if(!isGenericLat(u)&&!isPatrolAttached&&uPlt&&/^[1-4]$/.test(uPlt)&&s.patrol&&Number(uPlt)!==Number(s.patrol)){
   return '非本次巡邏排單位（第 '+s.patrol+' 排巡邏中・2.6.1），駐守陣地／戰鬥前哨單位不可主動移動，但仍可抽取命令點並以火力支援巡邏隊。';
  }
 }
 if(s.phase==='orders'&&eligibleCommanders(u,{actionKind:action}).length===0){
  if(!s.activeCmd){
   const nxt=nextDrawTier();
   if(nxt)return '尚未啟動目前指揮時段（'+nxt.stepLabel+'・4.1.1）：請先於右側行動面板點擊啟動該指揮部／幕僚時段！';
  }
  if(s.activeCmd&&s.activeCmd!=='general'){
   const actHq=s.units.find(x=>x.id===s.activeCmd);
   if(actHq){
    const cap=hqSpendCap(),pts=Number(s.tracks[actHq.id]||0),spent=Number(s.hqSpentTurn?.[actHq.id]||0);
    if(pts<1)return '目前時段「'+actHq.name+'」命令點已用盡，請點擊右側「結束時段」進入下一位指揮部／幕僚（4.1）。';
    if(spent>=cap)return actHq.name+' 本時段已達支出上限 '+cap+' 點（'+(G.totalVis(s)>=2?'9.1 受限能見度 4 點':'4.1.3 每時段 6 點')+'），請結束此時段保留剩餘點數。';
    if(isNamedFireTeamFace(actHq)&&actHq.id!==u?.id)return '依規則 (4.1.4)，「'+actHq.name+'」目前翻至火力組面，在重整翻回指揮面前只能命令自身！';
    if(!canHqOrderReceiver(actHq,u))return '不在目前時段「'+actHq.name+'」的指揮職權內（4.1 指揮參考表：排部僅能命令自身、本排單位或通用有限行動小組；幕僚不得命令上級）。';
    if(u&&!inComms(actHq,u,action))return '與目前時段「'+actHq.name+'」失去通訊（4.3）：受壓制不能用目視／口令（除移除壓制外・4.3.1），SCR536 在掩蔽下不可使用（4.3.5A）。';
   }
  }
  return activeCmdPoints()>0
   ? '失去通訊或不在目前發令者的指揮鏈內（4.1.1 / 4.3）。'
   : '目前時段已無可用命令點，請結束目前時段或進入下一指揮階段（3.3 / 4.1）。';
 }
 return null;
}
function canMoveToCell(u,c){
 if(!u||!c||G.same(u,c))return false;
 if(s.phase!=='setup'&&unitBlockReason(u,'move'))return false;
 if(!(s.phase==='setup'||G.near(u,c)))return false;
 if(!campaigns.canMove(s,u,c))return false;
 const AT=window.FOF_AT,isVeh=FOF_COUNTERS.isVehicle(s,u)||AT?.isGroundVehicle(s,u);
 // Vehicle NO-entry & 5.1.5 4-vehicle stacking limit (10.5.2C / 10.7)
 if(isVeh){
  if(c.y===0&&s.phase==='vehicles')return false;
  const t=!c.faceDown?G.terrain(c.t):null;
  if(t?.vehicle==='no')return false;
  if(c.y>0){
   const isLz=c.marks.some(m=>/著陸區|LZ/.test(m));
   const vehCount=G.unitsAt(s,c).filter(x=>x.side===u.side&&( (!x.casualty&&(FOF_COUNTERS.isVehicle(s,x)||AT?.isVehicleOrAircraft(s,x))) || (isLz&&x.casualty&&x.vehicleLoss&&x.vehicleLoss!=='retreated') )).length;
   if(vehCount>=4)return false;
  }
 }
 // 1.2.1, 1.2.3G & 5.1.5(1) Terrain card holds max 16 infantry steps PER SIDE (embarked, casualties & markers do NOT count!; Staging y===0 unlimited)
 if(!isVeh&&c.y>0&&(G.infantryStepsAt(s,c,u.side)+(u.steps||1))>16)return false;
 // 5.1.2 Neither friendly nor enemy units may cross a Primary Direction of Fire (PDF) when moving diagonally!
 if(s.phase!=='setup'){
  const curCell=G.at(s,u);
  if(curCell&&G.isDiagonalBlockedByPdf(s,curCell,c))return false;
  // 5.2.1 Note: Black impassable terrain borders prevent movement across that border
  if(curCell&&curCell.y>0&&c.y>0){
   const dx=Math.sign(c.x-curCell.x),dy=Math.sign(c.y-curCell.y);
   const dir=(dy>0?'N':dy<0?'S':'')+(dx>0?'E':dx<0?'W':'');
   const opp=(dy>0?'S':dy<0?'N':'')+(dx>0?'W':dx<0?'E':'');
   const ft=!curCell.faceDown?G.terrain(curCell.t):null,tt=!c.faceDown?G.terrain(c.t):null;
   if(ft?.impassableEdges?.includes(dir)||tt?.impassableEdges?.includes(opp))return false;
  }
 }
 // Same-card enemy engagement, 1.2.3F/4.2.5 Pinned & LAT destination limits & Chapter 13 Urban exit restrictions in orders phase
 if(s.phase==='orders'&&!isVeh){
  const lk=latKind(u);
  // 4.2.5 Pinned units AND Paralyzed / Litter / Fire Teams can ONLY move to Staging (y===0) or a friendly-occupied card with NO VOF!
  if((u.pinned||lk==='paralyzed'||lk==='litter'||lk==='fire'||lk==='named-fire')&&c.y>0){
   if(!G.isOccupied(s,c,'friendly')||cellHasEnemyVof(c))return false;
  }
  const cur=G.at(s,u);
  if(window.FOF_URBAN?.isUrban(cur)){
   window.FOF_URBAN.ensureUnitZone(cur,u);
   if(cur.urban.kind==='compound'&&!window.FOF_URBAN.isStreetZone(u.urbanZone)&&!window.FOF_URBAN.areConnectedBuildings(cur,c))return false;
   if((u.urbanLevel||0)>=1&&!(window.FOF_URBAN.areConnectedBuildings(cur,c)&&window.FOF_URBAN.isUpperFloor(cur,u.urbanZone,u.urbanLevel||0)))return false;
  }
  const engaged=cur&&G.unitsAt(s,cur).some(e=>e.side==='enemy'&&!e.casualty&&(!window.FOF_URBAN?.isUrban(cur)||e.urbanZone===u.urbanZone&&(e.urbanLevel||0)===(u.urbanLevel||0)));
  if(engaged&&c.y>u.y)return false;
 }
 return true;
}
function hqSpendCap(){
 return G.totalVis(s)>=2?4:6;
}
function hqSaveCap(hq){
 // 4.1.3 Save Caps: Green 3 (LimVis 2), Line 6 (LimVis 4), Veteran 9 (LimVis 6); Bn HQ never saves (0)
 if(isBnHq(hq))return 0;
 const exp=hq?.experience==='veteran'?'veteran':hq?.experience==='green'?'green':'line';
 return G.totalVis(s)>=2?(exp==='veteran'?6:exp==='green'?2:4):(exp==='veteran'?9:exp==='green'?3:6);
}
function canObserveCell(u,tc){
 if(!u||!tc)return false;
 const uc=G.at(s,u);
 return !!(uc&&G.canSeeInVis(s,uc,tc,u));
}
function canHqOrderReceiver(hq,u,opts={}){
 if(!hq||hq.casualty)return false;
 if(opts.coOnly&&(!isCoHq(hq)||isNamedFireTeamFace(hq)))return false;
 if(opts.platoonOnly){
  if(isNamedFireTeamFace(hq))return false;
  const hp=unitPlatoon(hq);
  if(!hp||hqTier(hq)!==3)return false;
  return !u||hp===unitPlatoon(u);
 }
 if(!u||hq.id===u.id)return true;
 // 4.1.4 HQ/Staff flipped to Named Fire Team face can ONLY order itself until rallied back to Command face!
 if(isNamedFireTeamFace(hq))return false;
 // 4.2.4k Cease Fire & 4.2.4l Shift Fire ignore chain of command!
 if(opts.ignoreChain)return true;
 // 4.1 Command Reference Table seniority check: lower HQ/Staff cannot order higher HQ/Staff
 // Bn HQ (0) > CO HQ (1) > XO (2) > 1st Sgt (3) > GySgt (4) > Plt/Sec/Tank HQ (5)
 const hr=hqCommandRank(hq),ur=hqCommandRank(u);
 if(hr<=4&&ur<=4&&ur<hr)return false;
 // Platoon / Weapon / Tank HQs (tier 3) may command ONLY themselves, their own platoon, OR any generic Limited Action Team (1.2.3F / 4.0 / 4.1)
 if(hqTier(hq)===3){
  const hqPlt=unitPlatoon(hq),uPlt=unitPlatoon(u);
  if(!isGenericLat(u)&&(!hqPlt||hqPlt!==uPlt))return false;
 }
 return true;
}
function eligibleCommanders(u,opts={}){
 const cost=Math.max(1,Number(opts.cost||1));
 const actionKind=opts.actionKind||'';
 const pools=[];
 const cap=hqSpendCap();
 const finished=new Set(s.finishedHqs||[]);
 // 4.0 & 4.1 Sequential Impulse Enforcement:
 // When a commander's impulse is active (s.activeCmd), ONLY that single commander may spend Command Points!
 if(s.activeCmd==='general'){
  const gp=Number(s.generalPoints||0);
  if(gp>=cost&&!opts.noGeneral){
   if(opts.hqInitiated||opts.coOnly||opts.platoonOnly){
    const initHq=friendlyHqs().find(hq=>(!opts.filterHq||opts.filterHq(hq))&&canHqOrderReceiver(hq,u,opts)&&(!u||inComms(hq,u,actionKind)));
    if(initHq)pools.push({id:'general',label:'一般主動點（由 '+initHq.name+' 發起・4.1.3）',pts:gp,totalPts:gp,spent:0,cap:99,hqId:initHq.id});
   }else{
    pools.push({id:'general',label:'一般主動點（3.3.2d）',pts:gp,totalPts:gp,spent:0,cap:99,hqId:null});
   }
  }
  return pools;
 }
 if(s.activeCmd){
  const hq=friendlyHqs().find(x=>x.id===s.activeCmd);
  if(!hq||finished.has(hq.id))return pools;
  if(opts.filterHq&&!opts.filterHq(hq))return pools;
  if(!canHqOrderReceiver(hq,u,opts))return pools;
  const pts=Number(s.tracks[hq.id]||0);
  const spent=Number(s.hqSpentTurn?.[hq.id]||0);
  const usable=Math.min(pts,Math.max(0,cap-spent));
  if(usable<cost)return pools;
  if(u&&!inComms(hq,u,actionKind))return pools;
  pools.push({id:hq.id,label:hq.name,pts:usable,totalPts:pts,spent,cap,hqId:hq.id});
  return pools;
 }
 // When s.activeCmd is null: any HQ that already finished its impulse or has saved/carried/done Command Area is strictly locked!
 for(const hq of friendlyHqs()){
  if(finished.has(hq.id))continue;
  const area=s.commandAreas?.[hq.id];
  if(area==='saved'||area==='carried'||area==='done'||area==='ready'||area==='activated')continue;
  if(opts.filterHq&&!opts.filterHq(hq))continue;
  if(!canHqOrderReceiver(hq,u,opts))continue;
  const pts=Number(s.tracks[hq.id]||0);
  const spent=Number(s.hqSpentTurn?.[hq.id]||0);
  const usable=Math.min(pts,Math.max(0,cap-spent));
  if(usable<cost)continue;
  if(u&&!inComms(hq,u,actionKind))continue;
  pools.push({id:hq.id,label:hq.name,pts:usable,totalPts:pts,spent,cap,hqId:hq.id});
 }
 const gp=Number(s.generalPoints||0);
 if(gp>=cost&&!opts.noGeneral&&!finished.has('general')){
  if(opts.hqInitiated||opts.coOnly||opts.platoonOnly){
   const initHq=friendlyHqs().find(hq=>(!opts.filterHq||opts.filterHq(hq))&&canHqOrderReceiver(hq,u,opts)&&(!u||inComms(hq,u,actionKind)));
   if(initHq)pools.push({id:'general',label:'一般主動點（由 '+initHq.name+' 發起・4.1.3）',pts:gp,totalPts:gp,spent:0,cap:99,hqId:initHq.id});
  }else{
   pools.push({id:'general',label:'一般主動點（3.3.2d）',pts:gp,totalPts:gp,spent:0,cap:99,hqId:null});
  }
 }
 return pools;
}
function deductPool(poolId,cost=1){
 if(poolId==='general'){s.generalPoints=Math.max(0,Number(s.generalPoints||0)-cost);return;}
 s.tracks[poolId]=Math.max(0,Number(s.tracks[poolId]||0)-cost);
 s.hqSpentTurn=s.hqSpentTurn||{};
 s.hqSpentTurn[poolId]=Number(s.hqSpentTurn[poolId]||0)+cost;
 if(s.tracks[poolId]===0&&s.commandAreas&&s.activeCmd!==poolId)s.commandAreas[poolId]='done';
}
function runWithCommandCost(u,actionLabel,onPaid,opts={}){
 const cost=Math.max(1,Number(opts.cost||1));
 const pools=eligibleCommanders(u,opts);
 if(!pools.length){tell(unitBlockReason(u,opts.actionKind||'move')||('目前沒有可對 '+(u?.name||'目標')+' 下達「'+actionLabel+'」的可用命令點或通訊（4.1 / 4.3）。'));return;}
 if(pools.length===1){
  onPaid(pools[0]);
  return;
 }
 pendingCmdAction={u,actionLabel,onPaid,opts};
 const body='<p class="hint">有多個層級可指揮 <b>'+esc(u?.name||'單位')+'</b>，請選擇本次「'+esc(actionLabel)+'」要消耗哪個層級的 '+cost+' 點命令：</p>'+
  pools.map(p=>button('chooseCmdPool',p.label+'（本回可用 '+p.pts+' 點）','primary wide',p.id)).join('')+
  '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
 dialog('chooseCmdPool','選擇消耗的命令點數',body);
}
function totalCmdPoints(){
 if(s.activeCmd==='general')return Math.max(0,Number(s.generalPoints||0));
 const cap=hqSpendCap();
 if(s.activeCmd){
  const hq=friendlyHqs().find(x=>x.id===s.activeCmd);
  if(!hq||(s.finishedHqs||[]).includes(hq.id))return 0;
  const pts=Math.max(0,Number(s.tracks[hq.id]||0));
  const spent=Number(s.hqSpentTurn?.[hq.id]||0);
  return Math.min(pts,Math.max(0,cap-spent));
 }
 const finished=new Set(s.finishedHqs||[]);
 return friendlyHqs().reduce((sum,hq)=>{
  if(finished.has(hq.id)||['saved','carried','done','ready','activated'].includes(s.commandAreas?.[hq.id]))return sum;
  const pts=Math.max(0,Number(s.tracks[hq.id]||0));
  const spent=Number(s.hqSpentTurn?.[hq.id]||0);
  return sum+Math.min(pts,Math.max(0,cap-spent));
 },0)+Math.max(0,Number(s.generalPoints||0));
}
function activeCmdPoints(){return totalCmdPoints();}
function activeCmdName(){
 if(s.activeCmd==='general')return '④ 一般主動行動時段';
 if(s.activeCmd){
  const hq=friendlyHqs().find(x=>x.id===s.activeCmd);
  if(hq)return hq.name+' 時段';
 }
 const nxt=nextDrawTier();
 return nxt?'待啟動：'+nxt.stepLabel:'全連時段已完成';
}
function spendCmdPoint(cost=1){
 const pools=eligibleCommanders(selectedUnit());
 if(!pools.length)return false;
 deductPool(pools[0].id,cost);
 return true;
}
function expDrawMod(u){
 // 4.2 & 4.2.5: Named Fire Teams & generic Fire / Litter / Paralyzed Teams act as Green (-1); generic Assault Teams act as Line (0)
 if(!u)return 0;
 if(isNamedFireTeamFace(u))return -1;
 const lk=latKind(u);
 if(lk==='fire'||lk==='litter'||lk==='paralyzed')return -1;
 if(lk==='assault')return 0;
 return u.experience==='veteran'?1:u.experience==='green'?-1:0;
}
function consumeSkillBonusDraws(){
 const b=Number(s.skillBonusDraws||0);
 if(b>0){s.skillBonusDraws=0;return b;}
 return 0;
}
function isUnitInActiveCommandChain(u){
 // Strict 4.1 Chain of Command + 4.1.4 Fire Team self-only + 4.3 Communication check for the currently active commander
 if(!u||u.side!=='friendly'||u.casualty)return false;
 if(!s.activeCmd||s.activeCmd==='general')return true;
 const actHq=friendlyHqs().find(x=>x.id===s.activeCmd);
 if(!actHq)return false;
 if(!canHqOrderReceiver(actHq,u))return false;
 return inComms(actHq,u)||(Boolean(u.pinned)&&inComms(actHq,u,'rally'));
}
function isUnitInHqCommandRange(u){
 if(!u||u.side!=='friendly'||u.casualty)return false;
 if(quick())return true;
 if(!isTable())return s.phase==='initiative'||!/不在排部/.test(G.trainingStatus(s,u)||'');
 if(s.phase==='orders'){
  if(s.activeCmd==='general')return true;
  if(s.activeCmd)return isUnitInActiveCommandChain(u);
 }
 if(isCoHq(u)||isBnHq(u))return true;
 return friendlyHqs().some(hq=>!hq.casualty&&canHqOrderReceiver(hq,u)&&inComms(hq,u));
}
function getCachedActionMenu(u){
 if(!u)return '';
 if(unitMenuMemo.has(u.id))return unitMenuMemo.get(u.id);
 const html=buildUnitActionMenu(u,false);
 unitMenuMemo.set(u.id,html);
 return html;
}
const ENABLED_UNIT_ACT_RE=/<button\b[^>]*\bdata-action="(?!(?:openTierDraw|drawHqCmd|advance|openUnitMenu|cancelMoveMode|nextUnit|replayCombat|clearCombatOverlay|tableVof|chooseVofTarget|playerAids|openAidZoom|openEnemyFlowchart|uactTab|toggleSheetHeight)\b)[A-Za-z0-9_]+"(?![^>]*\bdisabled\b)/;
function hasExecutableAction(u){
 if(!u||u.side!=='friendly'||u.casualty||s.outcome||s.tableRun||s.drawOrder)return false;
 if(course())return C.current(s)?.unit===u.id;
 if(quick())return ['command','initiative'].includes(s.phase)&&(Q.canAct(s,u,'cover')||Q.canAct(s,u,'rally')||s.map.some(c=>Q.canMove(s,u,c)));
 if(!isTable())return ['command','initiative'].includes(s.phase)&&!G.trainingStatus(s,u)&&s.map.some(c=>G.allowedMove(s,u.id,c,group));
 if(s.phase==='setup')return !u.embarkedOn&&s.map.some(c=>canMoveToCell(u,c)&&campaigns.canMove(s,u,c));
 if(s.phase==='vehicles'){
  const AT=window.FOF_AT;
  return Boolean(u.atActivated&&!u.atDone&&!u.embarkedOn&&(s.map.some(c=>canMoveToCell(u,c))||AT?.validTargetsFor(s,u)?.length||AT?.passengers(s,u)?.length||ENABLED_UNIT_ACT_RE.test(getCachedActionMenu(u))));
 }
 if(s.phase==='orders'){
  if(nextDrawTier())return false;
  if(s.activeCmd&&s.activeCmd!=='general'){
   if(!isUnitInActiveCommandChain(u)||activeCmdPoints()<1)return false;
  }else if(s.activeCmd==='general'){
   if(activeCmdPoints()<1)return false;
  }
  return ENABLED_UNIT_ACT_RE.test(getCachedActionMenu(u));
 }
 return false;
}
function getActionableUnits(){
 return (s.units||[]).filter(u=>u.side==='friendly'&&!u.casualty&&hasExecutableAction(u));
}
function unitVisualState(u){
 if(!u||u.side!=='friendly'||course()||s.outcome)return null;
 const live=s.units.find(x=>x.id===u.id)||u;
 if(live.casualty)return {state:'cannot-act',pill:'已傷亡（灰階）',corner:'',label:'已成為傷亡，無法執行行動'};
 if(!['orders','vehicles','command','initiative','setup'].includes(s.phase))return null;
 // Table game Friendly Command Phase (3.3 / 4.0):
 // Blue border for CO/Bn HQ chain, Yellow border for Staff chain, Green border for Platoon HQ chain; Grayscale for unable-to-act units!
 if(isTable()&&!quick()&&s.phase==='orders'){
  if(s.activeCmd&&s.activeCmd!=='general'){
   const actHq=friendlyHqs().find(x=>x.id===s.activeCmd);
   const canAct=hasExecutableAction(live);
   if(!canAct){
    return {state:'cannot-act',pill:'無法行動',corner:'',label:unitBlockReason(live,'move')||'不在目前指揮鏈／通訊範圍內，或目前無法執行行動'};
   }
   if(actHq&&(isCoHq(actHq)||isBnHq(actHq))){
    const isSubHq=live.id!==actHq.id&&friendlyHqs().some(h=>h.id===live.id);
    return {state:'cmd-co',pill:'連指揮鏈（藍框）',corner:'',label:isSubHq?'在'+actHq.name+'指揮鏈與通訊範圍內，可花 1 點啟動獲得行動資格（4.2.1a）或直接執行行動':'在'+actHq.name+'指揮鏈與通訊範圍內，可接受命令執行行動（4.1 / 4.2）'};
   }
   if(actHq&&isCoStaff(actHq)){
    return {state:'cmd-staff',pill:'幕僚指揮鏈（黃框）',corner:'',label:'在'+actHq.name+'指揮鏈與通訊範圍內，可接受命令執行行動（4.1 / 4.2）'};
   }
   return {state:'cmd-plt',pill:'排指揮鏈（綠框）',corner:'',label:'在'+(actHq?.name||'排指揮部')+'指揮鏈與通訊範圍內，可接受命令執行行動（4.1 / 4.2）'};
  }
  if(s.activeCmd==='general'){
   const canAct=hasExecutableAction(live);
   if(!canAct)return {state:'cannot-act',pill:'無法行動',corner:'',label:unitBlockReason(live,'move')||'目前無法執行行動'};
   return {state:'actionable',pill:'一般主動可行動',corner:'',label:'可使用一般主動命令點執行行動（3.3.2d）'};
  }
  if(nextDrawTier()){
   return {state:'cannot-act',pill:'待啟動指揮官',corner:'',label:'請先於右側行動面板啟動目前輪到的指揮部／幕僚時段（3.3 / 4.1）'};
  }
 }
 const inCmd=(s.phase==='vehicles'||s.phase==='setup')?true:isUnitInHqCommandRange(live);
 const canAct=hasExecutableAction(live);
 if(!inCmd&&!canAct)return {state:'out-of-cmd',pill:'不在指揮範圍',corner:'失聯',label:'不在指揮部通訊範圍內，且目前無可用一般主動點（4.1 / 4.3）'};
 if(!inCmd&&canAct)return {state:'out-of-cmd-init',pill:'不在指揮範圍（可用主動點）',corner:'失聯',label:'不在指揮部通訊範圍內，僅能使用一般主動點行動（3.3.2d）'};
 if(!canAct)return {state:'cannot-act',pill:'無法行動',corner:'',label:unitBlockReason(live,'move')||'目前沒有可合法執行的行動'};
 return {state:'actionable',pill:'可行動',corner:'',label:'目前可合法執行行動'};
}
function describeUnitRoleZh(u){
 const tag=(u.name||'')+' '+(u.abbr||'')+' '+(u.id||'')+' '+(u.art||'');
 const lk=latKind(u);
 if(lk==='paralyzed')return '受創產生的 1 階「癱瘓組」：無火力量與射程，不可主動接敵或尋找掩蔽，僅能撤往安全牌，須由指揮部重整恢復作戰能力。';
 if(lk==='litter')return '負責傷患後送的 1 階「擔架組」：無火力量與射程，專責搬運傷亡算子撤往傷亡收集點（CCP）或集結區。';
 if(lk==='assault')return '機動靈活的 1 階「突擊組」：配備近戰自動／步槍火力，可向前推進、偵察、投擲手榴彈或與其他小組重新合併。';
 if(lk==='fire'||isNamedFireTeamFace(u))return '防禦為主的「火力組」：可投射基本火力支援同牌與鄰牌，但移動受限（僅能移往集結區或己方無敵火之安全牌）。';
 if(isBnHq(u))return '「營級指揮官」：上級督導指揮單位，當回合提供額外啟動命令點（回合結束不保留點數）。';
 if(isCoHq(u))return '「連指揮部（CO HQ）」：全連最高指揮與無線電／電話網核心，可指揮全連各單位、派遣傳令兵、指定戰術管制標記及呼叫支援火力。';
 if(/副官|co-xo|\bxo\b/i.test(tag))return '「連副官（XO）」：連部副指揮官，可協助指揮通訊範圍內單位、重組散兵與協調支援任務。';
 if(/士官長|first-sgt|1sgt/i.test(tag))return '「連士官長（1SG）」：連部資深士官幕僚，負責彈藥補給、傷患後送管制與散兵收編重整。';
 if(/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test(tag))return '「排指揮部（PLT HQ）」：步兵排／重兵器排指揮核心，負責指揮本排所屬班組與有限行動小組，可發動整排移動與排級榴彈齊投。';
 if(/傳令兵|runner/i.test(tag))return '「傳令兵（Runner）」：徒步通信聯絡兵，可在無線電或電話中斷時往返連部與各排部傳遞命令。';
 if(/空管|fac\b/i.test(tag))return '「前進空中管制員（FAC）」：空地協同管制專員，可發射白磷標定火箭並引導密接空中支援（CAS）與空投照明。';
 if(/砲兵前進觀測|arty-fo/i.test(tag))return '「砲兵前進觀測員（Arty FO）」：透過砲兵無線電／電話網觀察敵蹤，呼叫地圖外榴彈砲營執行轟擊、白磷煙幕或照明任務。';
 if(/迫擊砲前進觀測|迫砲前進觀測|^fo\b|mfo/i.test(tag))return '「迫擊砲前進觀測員（Mtr FO）」：透過迫砲射擊指揮網觀察目標，引導地圖外或陣地內迫擊砲實施間接火力支援。';
 if(/工兵|eng\b/i.test(tag))return '「戰鬥工兵班（Engineers）」：專業攻堅與工程步兵，可使用爆破包摧毀敵方碉堡掩體、清除障礙及構築防禦工事。';
 if(/\.50|hmg50|quad/i.test(tag))return '「.50 重機槍單位」：具備重武器火力量（H / −3）與遠射程壓制力，可執行集中火力與輕裝甲反制（暴露時三腳架機槍不可射擊）。';
 if(/重機槍|hmg/i.test(tag))return '「三腳架重機槍組（HMG）」：提供持續自動武器火力量（A / −1）與交叉火力，集中火力額外多抽 1 張牌（暴露狀態時不可射擊）。';
 if(/輕機槍|lmg|mg-/i.test(tag))return '「輕機槍組（LMG）」：排級機動自動火力支援組（火力量 A / −1），可隨步兵推進建立主要射向（PDF）與集中火力。';
 if(/無後座力|rcl/i.test(tag))return '「無後座力砲組（RCL）」：直射反裝甲與攻堅火砲，可啟動執行反戰車射擊或遠距榴彈攻堅（不可於建築或掩體內射擊）。';
 if(/反戰車|巴祖卡|baz|at\d*$/i.test(tag))return '「反戰車火箭組（Bazooka / AT）」：攜帶反戰車火箭筒，可於指揮階段啟動後對敵裝甲車輛實施反戰車射擊，或發動遠距榴彈攻擊。';
 if(/迫擊砲|迫砲|mtr|usmtr/i.test(tag))return '「迫擊砲單位（Mortar）」：曲射支援火器；2 階以上分隊可由觀測員引導執行「間接瞄準（−3）」或施放煙霧／照明彈（暴露、樹林叢林或建築掩體內不可射擊）。';
 if(/戰車|雪曼|潘興|巴頓|sherman|m10|m4|m26|m48|tank/i.test(tag))return '「裝甲戰鬥車輛」：具備裝甲防護、主砲與同軸機槍；須於指揮階段啟動，並在車輛階段（3.6）逐牌機動與執行反戰車／步兵火力壓制。';
 if(/卡車|吉普|truck|jeep/i.test(tag))return '「無裝甲運輸車輛」：可快速載運步兵班組、傷患與彈藥補給品，但乘員與車體易受敵方輕兵器火力威脅。';
 if(/uh-1|ch-47|aircraft/i.test(tag))return '「軍用航空器／直升機」：執行空中突擊運輸、傷患醫療後送（MEDEVAC）或空中火箭機槍支援。';
 return '「主力步兵班（Rifle Squad）」：標準 3 階戰鬥步兵單位（基本火力量 S / 0，射程 1 格），可推進接敵、尋找掩蔽、挖掘散兵坑、投擲手榴彈、近距突擊或拆分為小組。';
}
function summarizeLegalActionsZh(u){
 if(!isTable()||quick()){
  const acts=[];
  if(quick()){
   if(s.map.some(c=>Q.canMove(s,u,c)))acts.push('移至相鄰地形牌');
   if(Q.canAct(s,u,'cover'))acts.push('尋找掩蔽');
   if(Q.canAct(s,u,'rally'))acts.push('重整');
  }else if(!G.trainingStatus(s,u)&&s.map.some(c=>G.allowedMove(s,u.id,c,group))){
   acts.push('移至金色虛線目的牌');
  }
  return acts;
 }
 if(s.phase==='setup')return ['調整初始部署位置'];
 const html=getCachedActionMenu(u);
 const labels=[];
 const re=/<button\b[^>]*\bdata-action="(?!(?:openTierDraw|advance|openUnitMenu|cancelMoveMode|nextUnit|replayCombat|clearCombatOverlay|playerAids|openAidZoom|openEnemyFlowchart|uactTab|toggleSheetHeight)\b)([A-Za-z0-9_]+)"(?![^>]*\bdisabled\b)[^>]*>([\s\S]*?)<\/button>/g;
 let m;
 while((m=re.exec(html))&&labels.length<5){
  const tMatch=/<strong class="uact-title">([\s\S]*?)<\/strong>/.exec(m[2]);
  const rawTxt=tMatch?tMatch[1]:m[2];
  const clean=rawTxt.replace(/<[^>]+>/g,'').replace(/（[^）]*）/g,'').trim();
  if(clean&&!labels.includes(clean))labels.push(clean);
 }
 return labels;
}
function buildUnitChineseBrief(u,idxText=''){
 if(!u||u.side!=='friendly')return '';
 const c=G.at(s,u),t=c&&!c.faceDown?G.terrain(c.t):null;
 const loc=G.nameAt(u)+'（'+(u.y===0?'集結區':c?.faceDown?'未揭開地形':(t?.name||'地形'))+'）';
 const exp=u.experience&&campaigns.gradeNames?.[u.experience]?campaigns.gradeNames[u.experience]:'一般';
 const conds=[u.steps+' 階（'+exp+'）',u.covered&&(u.upperStory==='tower'?'教堂塔樓 +3':u.upperStory?'上層掩蔽':'掩蔽中'),u.pinned&&'⚡受壓制',u.exposed&&'暴露',u.casualty&&'傷亡',typeof u.ammo==='number'&&('彈藥 '+u.ammo)].filter(Boolean).join('・');
 const vis=unitVisualState(u);
 const actList=summarizeLegalActionsZh(u);
 const actionableAll=getActionableUnits();
 const posIdx=actionableAll.findIndex(x=>x.id===u.id);
 const badge=idxText||(posIdx>=0?'可行動 '+(posIdx+1)+'/'+actionableAll.length:(vis?.pill||'狀態說明'));
 const fp=isTable()&&!quick()?G.unitFireProfile?.(s,u):null;
 const rangeNames={0:'貼近 0 格',1:'近距 C(1格)',2:'遠距 L(2格)',3:'極遠 V(3格)'};
 const fireInfo=fp?'火力 '+fp.fire+'・'+(fp.minRange>=1?fp.minRange+'–'+fp.maxRange+'格':(rangeNames[fp.maxRange]||fp.maxRange+'格'))+(fp.canGraze?'・掠射':fp.canOverhead?'・超越射擊':''):'';
 const activePdfs=(c?.pdfs||[]).filter(p=>p.side==='friendly').map(p=>'→ '+p.to);
 const affNote=u.taskPlatoon?'隸屬第 '+u.taskPlatoon+' 排':(!u.platoon&&!isCoHq(u)&&!isCoStaff(u)&&!isBnHq(u)&&isWeaponForAutoPlatoon(u)?'連直屬':'');
 return '<section class="unit-zh-brief compact-unit-brief" aria-label="算子中文說明">'+
  '<header><div class="cub-title"><b>📍 '+esc(u.name)+'</b> <small>（'+esc(shortAbbr(u))+'）</small>'+(affNote?' <span class="'+(u.taskPlatoon?'setup-plt-badge':'setup-co-badge')+'">'+esc(affNote)+'</span>':'')+'</div><span class="brief-idx">'+esc(badge)+'</span></header>'+
  '<p class="brief-meta cub-status-line"><b>目前狀態</b>：'+esc(loc)+' ｜ '+esc(conds)+(fireInfo?' ｜ '+esc(fireInfo):'')+(vis?.pill?' ｜ <b>'+esc(vis.pill)+'</b>':'')+'</p>'+
  (activePdfs.length?'<p class="brief-meta cub-pdf-line"><b>🎯 主要射向</b>：'+esc(activePdfs.join('、'))+'</p>':'')+
  '<details class="unit-brief-fold"><summary>ⓘ 兵種圖鑑說明與可行動作摘要'+(actList.length?'（'+actList.length+' 項可行）':'')+'</summary>'+
   '<div class="ubf-body"><p>'+esc(describeUnitRoleZh(u))+'</p>'+
   (vis?.label?'<p class="brief-meta"><b>指揮與通訊</b>：'+esc(vis.label)+'</p>':'')+
   (actList.length?'<p class="brief-meta"><b>合法可行動作</b>：'+esc(actList.join('、'))+'</p>':'')+
   '</div></details>'+
  '</section>';
}
function jumpNextActionableUnit(){
 if(isTable()&&!quick()&&s.phase==='orders'&&nextDrawTier()){
  tell('請先完成本階段指揮抽牌（3.3）取得命令點，即可按「下一個」依序跳轉可行動算子！');
  openTierDrawModal();
  return;
 }
 const list=getActionableUnits();
 if(!list.length){
  nextSpotlightId=null;mobileBriefUnitId=null;render();
  tell('目前沒有其他合法可執行行動的我方單位算子（可點擊「完成此階段」推進流程）。');
  return;
 }
 const curIdx=list.findIndex(u=>u.id===selected);
 const nextIdx=(curIdx+1)%list.length;
 const u=list[nextIdx];
 const keepUnitModal=modal==='unit';
 if(!keepUnitModal)close();
 selected=u.id;unitActTab='';nextSpotlightId=u.id;mobileBriefUnitId=u.id;group=false;focus=G.at(s,u);sideTab='play';mode='';
 render();
 const escId=typeof CSS!=='undefined'&&CSS.escape?CSS.escape(u.id):String(u.id).replace(/"/g,'\\"');
 const counterEl=$('board')?.querySelector('.map-chit[data-value="'+escId+'"]')||$('board')?.querySelector('[data-action="cell"][data-value="'+u.x+','+u.y+'"]');
 if(counterEl)counterEl.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});
 const idxLabel='第 '+(nextIdx+1)+'/'+list.length+' 枚';
 tell('【'+idxLabel+'】已跳轉至「'+u.name+'」（'+G.nameAt(u)+'）：'+describeUnitRoleZh(u).split('：')[0]+'。');
 if(keepUnitModal&&isTable()&&!quick())unitDialog(u.id);
}
function getPendingCombatCells(){
 if(!isTable()||quick()||s.phase!=='combat'||G.nextPC(s)||G.pcCandidates(s).length>1||s.map.some(c=>c.pending))return [];
 const fought=new Set(s.foughtCells||[]);
 const activeCoord=(s.activeCombat?.turn===s.turn&&s.activeCombat.shots?.length>0)?s.activeCombat.coord:null;
 const AT=window.FOF_AT;
 const canInfTgt=u=>{
  if(!u||u.casualty||u.side==='marker'||AT?.isVehicleOrAircraft(s,u))return false;
  if(!u.embarkedOn)return true;
  const host=s.units.find(h=>h.id===u.embarkedOn),hp=AT?.profile(s,host);
  return !!(hp?.softSkin||hp?.tankRider);
 };
 const list=s.map.filter(c=>{
  const coord=G.nameAt(c);
  if(c.y===0||fought.has(coord))return false;
  if(activeCoord&&coord===activeCoord)return true;
  const all=G.unitsAt(s,c);
  const hasF=all.some(u=>u.side==='friendly'&&canInfTgt(u));
  const hasE=!isUnspottedCell(c)&&all.some(u=>u.side==='enemy'&&canInfTgt(u));
  if(hasF&&hasE)return true;
  const inc=G.incomingFireSummary?G.incomingFireSummary(s,c):{friendlyShooters:[],enemyShooters:[]};
  if(hasF){
   if(inc.enemyShooters.length>0)return true;
   const hasEnemyVofMark=c.marks.some(m=>{
    if(/^(?:VOF\s+S!|來襲|空襲|地雷命中|詭雷|闊刀|敵軍榴彈|敵集中火力|榴彈未命中|爆破未命中)/i.test(m))return true;
    if(/^VOF\s+[SAHP]\b/i.test(m)){
     if(c._friendlyFpl||c._friendlyShiftVof===m)return false;
     if(c.pdfVof===m)return Boolean(c.pdfVofSides?.enemy);
     return true;
    }
    return false;
   });
   if(hasEnemyVofMark)return true;
  }
  if(hasE){
   if(inc.friendlyShooters.length>0)return true;
   const hasFriendlyVofMark=c.marks.some(m=>{
    if(/^(?:來襲|空襲|間接迫砲|友軍榴彈|致命榴彈|集中火力|致命集中|爆破攻擊|爆破未命中|火焰攻擊|榴彈未命中)/i.test(m))return true;
    if(/^VOF\s+[SAHP]\b/i.test(m)){
     if(c._friendlyFpl||c._friendlyShiftVof===m)return true;
     if(c.pdfVof===m)return Boolean(c.pdfVofSides?.friendly);
     return true;
    }
    return false;
   });
   if(hasFriendlyVofMark)return true;
  }
  return false;
 });
 if(activeCoord)list.sort((a,b)=>(G.nameAt(a)===activeCoord?-1:G.nameAt(b)===activeCoord?1:0));
 return list;
}
function renderEnemyActivityReportBox(){
 const rep=s.enemyActReport;
 if(!rep||rep.turn!==s.turn||!rep.entries?.length)return '';
 return '<div class="enemy-activity-box" aria-label="本回合敵軍活動檢查明細">'+
  '<h4><span>📋 本回合敵軍活動檢查明細（8.6.2 查表與行動說明）</span><span>'+button('openEnemyFlowchart','查表速查','flat tiny')+button('clearEnemyActReport','收合','flat tiny')+'</span></h4>'+
  '<div class="enemy-act-meta"><b>本場適用優先表</b>：'+esc(rep.tableTitle)+'<br><b>隨機卡牌檢查順序（8.6.2）</b>：'+esc(rep.cardSeqText||'—')+'（每牌依序：① 有限行動小組／受壓制 ➔ ② 正常狀態單位 ➔ ③ 指揮官）</div>'+
  '<ol class="enemy-act-list">'+rep.entries.map(it=>
   '<li class="enemy-act-item">'+
    '<div class="ea-head"><span>#'+it.idx+' ['+esc(it.coord)+'] '+esc(it.unitName)+'</span><span class="ea-tier">'+esc(it.tierBadge)+'</span></div>'+
    '<div class="ea-step"><b>查表與狀況</b>：'+esc(it.tableUsed)+' ｜ 符合「<b>'+esc(it.condition)+'</b>」</div>'+
    '<div class="ea-step"><b>判定結果</b>：'+esc(it.rollText)+' ➔ 【<b>'+esc(it.actionTitle)+'</b>】</div>'+
    '<div class="ea-how">'+esc(it.howText)+'</div>'+
   '</li>'
  ).join('')+'</ol></div>';
}
function openAidZoom(src,title,caption){
 if(!historyViewer||!historyImage)return;
 historyImage.src=src;historyImage.alt=caption||title;
 $('historyFigureSource').textContent=title||'遊戲速查表';
 $('historyFigureCaption').textContent=caption||'可點擊上方「原尺寸」放大檢視完整圖表細節。';
 fitIllustration(false);historyViewer.showModal();$('historyDone').focus({preventScroll:true});
}
const ACTION_MENU_TABLE_DATA=[
 {
  sec:'4.2.1 指揮與管制行動',
  sub:'所有指揮與管制行動均自動成功，不抽行動卡（標註 ¹ 者即使在一般主動行動時段，仍須由 HQ 或幕僚下令・4.1.3）',
  rows:[
   ['a. 啟動下屬指揮部或幕僚','1','自動','連HQ、營HQ','連HQ：任何下屬HQ或幕僚；營HQ：僅連HQ','下令者與執行者都須處於指揮面（1.2.3B、3.3.1）。只有營HQ可啟動連HQ；只有連HQ可啟動排HQ或連幕僚。將已啟動HQ的指揮標記翻至「可用命令點」面。'],
   ['b. 鼓舞（督促）¹','1','自動','任一HQ或幕僚','剛嘗試失敗的單位','每次失敗的嘗試可宣告此行動一次，再抽一張行動卡。'],
   ['c. 施放信號煙火','1','自動','任一HQ或幕僚','有信號煙火裝備的正常狀態單位，或未受壓制的突擊組／火力組','從指揮顯示表或與單位堆疊的裝備下取出該信號煙火，翻至施放面，放在施放單位同一卡牌；空中裝置亦可放相鄰卡牌。若任務紀錄表為此裝置指定行動，執行或嘗試所有被觸發行動（4.4.1、9.2）。'],
   ['d. 重組排HQ¹','1','自動','連HQ或連幕僚','連幕僚，或該排任何正常狀態單位','執行者減少一階，或移除連幕僚；在該卡牌以新兵經驗重新放置排HQ（6.5.2）。'],
   ['e. 重組連HQ¹','1','自動','營HQ或連幕僚','合資格HQ或幕僚','可由連副官（XO）重組連HQ。若XO已移出遊戲，依序使用任一排HQ、砲兵前進觀測員、連幕僚（按軍階排序）（6.5.2）。'],
   ['f. 編組傳令兵¹','1','自動','連HQ','任何正常狀態單位或未受壓制突擊組／火力組','執行者減少一階，將一般經驗傳令兵放在指揮顯示表連HQ裝備欄。場上任何時候最多兩名傳令兵（4.3.2）。'],
   ['g. 派遣傳令兵¹','1','自動','連HQ','連HQ裝備欄的傳令兵','將傳令兵放在地圖上、與下回合希望啟動的任一排HQ或連幕僚同一卡牌，並標為暴露（4.3.2）。'],
   ['h. 解編傳令兵¹','1','自動','連HQ','正常狀態傳令兵','移除傳令兵，並將一階加入與連HQ在同一卡牌相同區域、能再容納至少一階的正常狀態單位（4.3.2）。'],
   ['i. 啟動反戰車戰鬥與車輛移動','1','自動','任一HQ或幕僚','任一車輛或未受壓制且具反戰車能力的步兵','將單位標為已啟動。反戰車戰鬥與車輛移動階段可執行車輛行動，如反戰車射擊、車輛移動等（10.5）。'],
   ['j. 將無線電／電話切換至另一通訊網','1','自動','任一HQ或幕僚','配有無線電或電話的單位','以同種類、已移出遊戲的無線電或電話替換。例如 SCR300 營戰術網無線電損毀後，可將 SCR300 迫擊砲射擊指揮網無線電切換為 SCR300 營戰術網無線電（4.3.4、4.3.5）。'],
   ['k. 修復被切斷的電話線','1','自動','與被切斷電話線在同一卡牌的HQ或幕僚','與被切斷電話線在同一卡牌的正常狀態單位','將電話線標記翻回正常面（4.3.4）。'],
   ['l. 指定新戰術管制¹','1','自動','連HQ或連幕僚；單排任務可由排HQ下令','HQ自身','在花費命令點的HQ所在卡牌放置新戰術管制標記（傷亡人員收集點與傷員後送著陸區見 5.1.7；著陸區見 11.1.3）。']
  ]
 },
 {
  sec:'4.2.2 移動行動',
  sub:'命令抽卡修正依「執行者」經驗（老兵 +1、新兵 −1）；標註 ¹ 受壓制與有限行動小組依 4.2.5 受限適用；標註 ² 正常狀態面「不可移動」單位不可執行',
  rows:[
   ['a. 移往相鄰卡牌²','1','自動','任一HQ或幕僚','未標暴露的正常狀態單位¹','移往相鄰卡牌，標為暴露；若有掩蔽標記，可置於其下。若從第一張卡牌的戰壕、掩體或碉堡掩蔽移至第二張卡牌同類掩蔽，不標暴露（5.1.2）；在兩張市區地形卡牌的相連建築物間移動亦同（13.7）。'],
   ['b. 全排移往相鄰卡牌²','2','自動','排HQ','同一卡牌上、未標暴露的該排所有正常狀態單位','該排各單位分別執行「移往相鄰卡牌」（5.1.2），都移至同一卡牌。與下令者失去通訊的單位留在原處。'],
   ['c. 嘗試滲透至相鄰卡牌²','1','2（±）','任一HQ或幕僚','未標暴露、沒有三腳架圖示或H火力量的正常狀態單位¹','起點或預定目的地卡牌須有火力量標記。抽行動卡找滲透圖示；成功則移往相鄰卡牌而不標暴露，有掩蔽時可置於其下；失敗仍依一般「移往相鄰卡牌」移至原定目的地並標暴露（5.1.4）。'],
   ['d. 全排嘗試滲透至相鄰卡牌²','2','2（±）','排HQ','同一卡牌上、未標暴露且無三腳架圖示或H火力量的該排所有正常狀態單位','各單位分別依自身經驗嘗試滲透至相鄰卡牌（5.1.4），都移至同一卡牌。與下令者失去通訊的單位留在原處。'],
   ['e. 嘗試尋找掩蔽²','1','掩蔽值張數（±）','任一HQ或幕僚','正常狀態單位¹，所在卡牌未達掩蔽潛力上限，且自身未在掩蔽標記下','依卡牌的掩蔽抽卡數抽行動卡，找「Cover」。成功則將單位置於新掩蔽標記下並標為暴露；失敗無事發生（5.1.1）。'],
   ['f. 在卡牌內移動²','1','自動','任一HQ或幕僚','任何正常狀態單位¹','放到卡牌指定區域（掩蔽下、掩蔽外或市區地形卡牌的另一區域等），並標為暴露（5.1.1）。（本行動可在同一時段重複執行）'],
   ['g. 嘗試在卡牌內滲透²','1','2（±）','任一HQ或幕僚','未標暴露、無三腳架圖示或H火力量的正常狀態單位¹','卡牌上須有火力量標記。抽行動卡找滲透圖示；成功則移到卡牌指定區域且不標暴露；失敗則執行一般「在卡牌內移動」（5.1.4）。市區地形卡牌上不可使用（13.2.1）。'],
   ['h. 拾取、裝載、卸載、登車','1','自動','任一HQ或幕僚','任何正常狀態單位¹','步兵可從卡牌或其他單位拾取物品、在車輛裝載／卸載物品，或登車。車輛可搭載所在區域全部步兵及傷亡人員，並裝卸物品。參與的步兵均標為暴露（5.1.6）。丟棄物品無須行動（5.1.6B）；下車屬車輛行動的一部分（10.2.2）。']
  ]
 },
 {
  sec:'4.2.3 重整行動',
  sub:'命令抽卡修正依「下令者」經驗（老兵 +1、新兵 −1）；標註 ¹ 即使在一般主動時段仍須由 HQ 或幕僚下令（4.1.3）',
  rows:[
   ['a. 嘗試移除受壓制標記','1','2（±）；無火力量時自動','任一HQ或幕僚','受壓制標記下的任一單位','若執行者所在卡牌有任何火力量標記，抽行動卡找「Rally」，抽到即移除受壓制標記，失敗無事發生；若該卡牌沒有火力量標記，自動成功（6.5.1）。'],
   ['b. 嘗試將癱瘓組轉為擔架組','1','2（±）；無火力量時自動','任一HQ或幕僚','未受壓制的癱瘓組','若所在卡牌有火力量標記，抽行動卡找「Rally」，成功則以擔架組替換癱瘓組；若無火力量標記，自動成功（6.5.1）。'],
   ['c. 嘗試將擔架組轉為火力組','1','2（±）；無火力量時自動','任一HQ或幕僚','未受壓制的擔架組','若所在卡牌有火力量標記，抽行動卡找「Rally」，成功則以火力組替換擔架組；若無火力量標記，自動成功（6.5.1）。'],
   ['d. 嘗試將火力組轉為突擊組','1','2（±）；無火力量時自動','任一HQ或幕僚','未受壓制的火力組','若所在卡牌有火力量標記，抽行動卡找「Rally」，成功則以突擊組替換火力組；若無火力量標記，自動成功（6.5.1）。'],
   ['e. 將突擊組轉為火力組','1','自動','任一HQ或幕僚','未受壓制的突擊組','直接以火力組替換突擊組。'],
   ['f. 嘗試將有火力組面的單位翻回正面','1','2（±）；無火力量時自動','任一HQ或幕僚','未受壓制且有名稱的火力組（包括下令HQ本身）','若所在卡牌有火力量標記，抽行動卡找「Rally」，成功則將火力組面翻回正常狀態面；若無火力量標記，自動成功（6.5.1）。'],
   ['g. 分出小組','1','自動','任一HQ或幕僚','正常狀態的 3 至 4 階步兵班，或 2 階武器小組','步兵班或武器小組減少一階，在同一卡牌放置突擊組或火力組；裝備可自由轉交分出的小組。2 階步兵班不可藉此分成兩個小組。'],
   ['h. 補充步兵班','1','自動','任一HQ或幕僚','正常狀態的 2 至 3 階步兵班，及未受壓制的火力組／突擊組','移除該小組，並將其一階加入步兵班（依綜合經驗表更新經驗・12.6）。'],
   ['i. 嘗試重組步兵班¹','1','2（±）','任一HQ或幕僚','2 至 4 個未受壓制突擊組或火力組','抽行動卡找「Rally」。若抽到，移除 2 至 4 個小組，換成先前已移出遊戲、兵力階數相同的步兵班；失敗無事發生（6.5.2）。'],
   ['j. 將有火力組面的單位翻至火力組面','1','自動','任一HQ或幕僚','有火力組面的正常狀態單位','將正常狀態面翻至火力組面。']
  ]
 },
 {
  sec:'4.2.4 戰鬥行動',
  sub:'命令抽卡修正依「執行者」經驗（老兵 +1、新兵 −1）；標註 ¹ 一般主動仍須 HQ 下令；標註 ² 突擊組／火力組依 4.2.5 可執行',
  rows:[
   ['a. 嘗試發現敵軍','1','2（依發現表修正，最少 1）','任一HQ或幕僚','能看見未被發現敵軍的正常狀態單位²','依發現敵軍嘗試抽卡修正表調整張數，找準星圖示（卡彈圖示不計成功）。成功則移除代表敵軍未被發現的標記；否則無事發生（8.5）。'],
   ['b. 嘗試集中火力','1','2（±）','任一HQ或幕僚','正常狀態、S／A／A/S／H 火力量的單位²，正在對有已被發現敵軍的卡牌施加火力量','選掩蔽標記下的一疊單位，或掩蔽外隨機一個單位為目標。抽行動卡找準星圖示；成功則放集中火力標記，若須記錄彈藥消耗 2 點而非 1 點；失敗無事發生（7.11）。'],
   ['c. 全排嘗試集中火力','2','2（±）','排HQ','同一卡牌上、正常狀態且具有 S／A／A/S／H 火力量、正在向有已被發現敵軍的卡牌施加火力量的該排所有單位','選掩蔽下的一疊單位或掩蔽外區域為目標；各單位依自身經驗分別嘗試集中火力（7.11）。'],
   ['d. 嘗試榴彈攻擊','1','2（±）','任一HQ或幕僚','任何正常狀態單位²','選掩蔽下的一疊或掩蔽外一個單位為目標。抽行動卡找榴彈圖示；成功放榴彈火力量標記，失敗在卡牌放榴彈未命中修正標記。同牌未受壓制目標可免費以榴彈反擊（7.10）。'],
   ['e. 嘗試投擲爆破筒','1','2（±）','任一HQ或幕僚','有爆破筒且可執行爆破的單位','抽行動卡找榴彈圖示；成功在目標放爆破攻擊火力量標記，失敗在卡牌放爆破未命中修正標記（7.13）。'],
   ['f. 放置爆破筒','1','自動','任一HQ或幕僚','有爆破筒、可執行爆破，且未受火力量影響的單位','自動在目標放爆破攻擊火力量標記（7.13）。'],
   ['g. 火焰噴射器攻擊','1','自動','任一HQ或幕僚','持有火焰噴射器的單位','自動在目標放火焰攻擊火力量標記（7.14）。'],
   ['h. 全排嘗試榴彈攻擊','2','2（±）','排HQ','同一卡牌上、該排全部正常狀態單位','以掩蔽外單一單位或掩蔽標記下的一疊單位為目標，各單位依自身經驗分別嘗試榴彈攻擊。'],
   ['i. 嘗試呼叫地圖外火力支援（含空襲與攻擊直升機）','1','依任務指示（±）','任一HQ或幕僚','依任務指示合資格的觀測員','依任務指示與經驗修正抽行動卡找爆炸圖示；若已依 7.16.5 註冊射擊再多抽一張。成功則扣除一次可用火力任務，在目標卡牌放待命火力任務標記（7.16）。'],
   ['j. 呼叫地圖上迫擊砲間接射擊','1','自動','任一HQ或幕僚','地圖上任一迫擊砲單位（至少 2 階）','在下令者視線內、且在迫擊砲射程內的已被發現敵軍卡牌，放適當火力量標記。迫擊砲至少須有 2 階，並消耗彈藥（7.3.2）。'],
   ['k. 停止射擊','1','自動','任一HQ或幕僚','任何正在施加火力量且可通訊的單位，不論指揮系統','移除該卡牌全體單位造成的火力量／主要射向。命令發出後，卡牌上所有單位不論能否通訊都要執行。若視線內有敵軍，單位會立即依優先序自動開火（6.3.3）。'],
   ['l. 轉移射擊','1','自動','任一HQ或幕僚','任何正在施加火力量且可通訊的單位，不論指揮系統','將火力量／主要射向移往指定方向，射擊下令者視線內的其他合資格卡牌（包括無人卡牌，但不包括有未被發現敵軍的卡牌）。卡牌上所有單位不論能否通訊都要執行（6.1）。'],
   ['m. 發動最後防護射擊／最後防護線¹','1','自動','連HQ','FPL：有 FPL 標記的正常狀態單位；FPF：自身','FPF：在 FPF 標記所在卡牌放待命火力任務標記（7.16.2D）。FPL：依 FPL 箭頭方向，沿視線內所有卡牌放重武器火力量標記（7.2.4）。']
  ]
 }
];
const ENEMY_DEFENSE_TABLE_ROWS=[
 ['與美軍單位同卡牌，在掩蔽外','1：移入掩蔽或尋找掩蔽<br>2：嘗試榴彈攻擊<br>3–4：後撤（8.6.3）','1–2：移入掩蔽或尋找掩蔽<br>3：嘗試榴彈攻擊<br>4：後撤（8.6.3）','1–2：移入掩蔽或尋找掩蔽<br>3：嘗試榴彈攻擊'],
 ['與美軍單位同卡牌，在掩蔽內','1：不行動<br>2–3：嘗試榴彈攻擊<br>4–5：後撤（8.6.3）','1：不行動<br>2–3：嘗試榴彈攻擊<br>4：後撤（8.6.3）','嘗試榴彈攻擊'],
 ['標有彈藥耗盡且未與美軍單位同卡牌','後撤（8.6.3）','1：不行動<br>2–3：後撤（8.6.3）','1：不行動<br>2：後撤（8.6.3）'],
 ['未受美軍火力量影響，視線內無美軍單位','移除單位，放 PC 標記（8.6.2）','移除單位，放 PC 標記（8.6.2）','移除單位，放 PC 標記（8.6.2）'],
 ['未受美軍火力量影響，沿主要射向有美軍單位','1–2：不行動<br>3：榴彈攻擊（或集中火力）<br>4：後撤（8.6.3）','1：不行動<br>2：榴彈攻擊（或集中火力）','榴彈攻擊（或集中火力）'],
 ['受美軍火力量影響，在掩蔽外','1–2：移入掩蔽或尋找掩蔽<br>3–5：後撤（8.6.3）','1–2：移入掩蔽或尋找掩蔽<br>3：後撤（8.6.3）','移入掩蔽或尋找掩蔽'],
 ['承受與主要射向不同方向的火力量','1：不行動<br>2：榴彈攻擊（或集中火力）<br>3：將主要射向轉至來襲火力方向<br>4–5：後撤（8.6.3）','1：不行動<br>2：榴彈攻擊（或集中火力）<br>3–4：將主要射向轉至來襲火力方向<br>5：後撤（8.6.3）','1：不行動<br>2：榴彈攻擊（或集中火力）<br>3–4：將主要射向轉至來襲火力方向'],
 ['已開火（放主要射向）的 A／H 火力量單位','1–2：不行動<br>3：嘗試集中火力','1：不行動<br>2–3：嘗試集中火力','嘗試集中火力'],
 ['交火中且本單位火力量低於（優於）美軍最佳單位','1–2：不行動<br>3：榴彈攻擊（或集中火力）','1：不行動<br>2：榴彈攻擊（或集中火力）','1：不行動<br>2–3：榴彈攻擊（或集中火力）'],
 ['交火中且本單位火力量等於或高於（劣於）美軍最佳單位','1：不行動<br>2：榴彈攻擊（或集中火力）<br>3：後撤（8.6.3）','1–2：不行動<br>3–4：榴彈攻擊（或集中火力）<br>5：後撤（8.6.3）','1：不行動<br>2：榴彈攻擊（或集中火力）']
];
const ENEMY_OFFENSE_TABLE_ROWS=[
 ['與美軍單位同卡牌，在掩蔽外','1：移入掩蔽或尋找掩蔽<br>2–3：嘗試榴彈攻擊','1：移入掩蔽或尋找掩蔽<br>2：嘗試榴彈攻擊<br>3–4：筆直前進'],
 ['與美軍單位同卡牌，在掩蔽內','嘗試榴彈攻擊','1：嘗試榴彈攻擊<br>2–3：筆直前進'],
 ['標有彈藥耗盡且未與美軍單位同卡牌','1：不行動<br>2：後撤（8.6.3）','1：後撤（8.6.3）<br>2–3：筆直前進'],
 ['沿主要射向有美軍單位','1：榴彈攻擊（或集中火力）<br>2：向最近美軍單位滲透','1：榴彈攻擊（或集中火力）<br>2–4：筆直前進'],
 ['其他所有情況','向最近美軍單位滲透','筆直前進']
];
const ENEMY_LAT_PINNED_TABLE_ROWS=[
 ['受壓制，與美軍同卡牌且在掩蔽外','1–2：移入掩蔽或尋找掩蔽<br>3：重整<br>4：後撤（8.6.3）','1：不行動<br>2：移入掩蔽或尋找掩蔽<br>3：重整<br>4–5：後撤（8.6.3）'],
 ['受壓制，與美軍同卡牌且在掩蔽內','1：不行動<br>2–3：重整','1–2：不行動<br>3：重整<br>4–5：後撤（8.6.3）'],
 ['受壓制且在掩蔽外','1：不行動<br>2：移入掩蔽或尋找掩蔽<br>3：重整','1–2：不行動<br>3：移入掩蔽或尋找掩蔽<br>4：重整<br>5：後撤（8.6.3）'],
 ['受壓制且在掩蔽內','重整','1–2：不行動<br>3：重整<br>4：後撤（8.6.3）'],
 ['至少兩個突擊組／火力組，未與美軍同卡牌','嘗試重組步兵班','不適用（維持各小組單獨檢定）'],
 ['突擊組與美軍單位同卡牌','嘗試榴彈攻擊','1：不行動<br>2：嘗試榴彈攻擊'],
 ['突擊組未與美軍單位同卡牌','1：不行動<br>2–3：向最近美軍單位滲透','1：不行動<br>2：向最近美軍單位滲透'],
 ['火力組在掩蔽外且與美軍單位同卡牌','1：不行動<br>2–3：移入掩蔽或尋找掩蔽<br>4：後撤（8.6.3）','1：不行動<br>2：移入掩蔽或尋找掩蔽<br>3–5：後撤（8.6.3）'],
 ['火力組在掩蔽內且與美軍單位同卡牌','1：不行動<br>2：嘗試榴彈攻擊<br>3：後撤（8.6.3）','1–2：不行動<br>3：嘗試榴彈攻擊<br>4–5：後撤（8.6.3）'],
 ['指揮官在火力組面','重整','1：不行動<br>2–3：重整'],
 ['觀測員、狙擊手或武器組在火力組面','重整','1：不行動<br>2：重整'],
 ['擔架組與傷亡人員在同一區域（掩蔽內／外）','攜傷亡人員後撤（8.6.3）','1：不行動<br>2–3：攜傷亡人員後撤（8.6.3）'],
 ['擔架組視線內有傷亡人員','1：不行動<br>2：移往最近傷亡人員','1：不行動<br>2–3：移往最近傷亡人員'],
 ['擔架組視線內無傷亡人員','1：不行動<br>2：重整','1–2：不行動<br>3：重整'],
 ['癱瘓組未與美軍單位同卡牌','1：不行動<br>2：重整','不行動']
];
function buildGuideBodyHtml(){
 const en=window.FOF_LANG==='en';
 const restrictions=en
  ? '<h3>Unit Action &amp; Command Restrictions</h3><ul>'+
    '<li><b>Chain of Command &amp; Comms (3.3 / 3.4 / 4.1.1)</b>: Platoon HQs may only command themselves or units in their own platoon. Commanders must share the same card, Staging Area, radio net, or have a friendly Runner present; otherwise use General Initiative (3.3.2d).</li>'+
    '<li><b>Pinned (6.5)</b>: Cannot move, seek cover, or attack; may only attempt Rally (4.2.3a).</li>'+
    '<li><b>Exposed (4.2.2a)</b>: Units marked Exposed after moving cannot move again this turn.</li>'+
    '<li><b>Casualty / Paralyzed / Litter (6.7)</b>: Casualties cannot act; Paralyzed units cannot move or act until rallied; Litter Teams may only perform evacuation moves.</li>'+
    '<li><b>Engaged with Enemy (4.2.2)</b>: Units sharing a card with revealed enemies cannot advance forward—fight in place or withdraw rearward.</li>'+
    '<li><b>Visibility &amp; Illumination (9.0–9.3)</b>: In Limited Visibility (≥ +2), each HQ spends at most 4 pts/turn (save cap Green 2 / Line 4 / Vet 6) and normal LOS is capped to adjacent cards unless targeting an Illuminated card (9.2.1) or using Passive IR / Thermal (9.3).</li>'+
    '<li><b>Vehicles, AT Combat &amp; Aircraft (10.0–10.8)</b>: Vehicles activate in Command (10.4) and act in Phase 3.6 (cannot enter NO terrain, must stop in SLOW terrain, ignore en-route PCs), triggering VOF vs Vehicles (10.5.3), Reaction Fire (10.5.4), Rapid Fire (10.6.1), G! checks (10.6.2), and AT Ambush (10.8.3).</li>'+
    '</ul>'
  : '<h3>無法行動與指揮限制（規則速查）</h3><ul>'+
    '<li><b>指揮鏈與通訊（3.3 / 3.4 / 4.1.1）</b>：排指揮部只能指揮自己或本排所屬單位，且發令者與受令單位須在同牌、同在集結區、具備無線電／電話網或有傳令兵在場；失去通訊時僅能使用一般主動點（3.3.2d）。</li>'+
    '<li><b>受壓制（6.5）</b>：不可攻擊，移動限往集結區或己方佔據無火力牌，可尋找掩蔽或消耗 1 點嘗試移除壓制（4.2.3a）。</li>'+
    '<li><b>已暴露（4.2.2a）</b>：本回合移動後標記為暴露的單位，本回合不可再次執行鄰牌移動（仍可執行牌內移動 4.2.2f）。</li>'+
    '<li><b>傷亡／癱瘓／擔架組（6.7 / 4.2.5）</b>：傷亡不可行動；癱瘓組僅能後送撤離或重整轉擔架組；擔架組無戰鬥行動。</li>'+
    '<li><b>與敵軍同牌交戰（4.2.2）</b>：與已現身敵軍同牌時不可向前推進，僅能就地交戰或向後方／側翼撤離。</li>'+
    '<li><b>受限能見度與照明（9.0–9.3）</b>：能見度 ≥ +2 時，每指揮部本回最多支出 4 點命令（保留上限 新兵 2／一般 4／老兵 6），一般視線上限為相鄰牌（1 格）；照亮牌（9.2.1）可從正常射程觀察與射擊。</li>'+
    '<li><b>車輛、反戰車與航空器（10.0–10.8）</b>：車輛須於指揮階段先「啟動（10.4）」，並於車輛階段（3.6）逐牌移動與反戰車射擊。</li>'+
    '</ul>';
 return '<div class="aid-note-box"><b>💡 側邊速查模式</b>：此抽屜不會遮擋中央棋桌！您可以一邊翻閱規則與表格，一邊直接在左方棋桌點選算子、懸停查看地形牌或操作行動。</div>'+
  '<div class="buttonrow" style="margin-bottom:10px">'+button('courses','🎓 開啟手冊逐步教學','primary tiny')+button('lessonTurnGuide','🔄 回合階段流程表','secondary tiny')+'</div>'+
  '<h3>第一次遊玩快速步驟</h3><ol><li>在任務設置階段自由調整集結區部署與武器所屬排，放置目標標記後進入第 1 回合。</li><li>依「連指揮部 ➔ 受啟動幕僚／排 ➔ 排主動 ➔ 幕僚主動 ➔ 一般主動」順序啟動指揮官。</li><li>點選外框發光（藍／黃／綠）的可行動算子，於右側分類頁籤下達戰鬥、移動、重整或指揮行動。</li><li>隨時按右下角常駐「⏭ 下一個」跳轉可行動單位，或按「連／幕僚／排行動結束」推進時段。</li></ol>'+
  restrictions+
  '<h3>牌堆與存檔</h3><p>抽到重洗牌時會先抽滿本次所需張數，再洗混整副牌。每次行動都會自動存到瀏覽器，也可於頂部「存檔」匯出 JSON 備份。</p>'+
  '<p class="tagline">依《Fields of Fire Deluxe》第三版規則 (2–13)、兩冊《野戰手冊》與四本戰役任務書改編。原作 GMT Games。</p>';
}
function openPlayerAidModal(rawSpec='action'){
 const [tabPart,modePart]=String(rawSpec||'action').split('|');
 const tab=tabPart==='enemy'?'enemy':tabPart==='guide'?'guide':'action';
 const viewMode=modePart==='sheet'?'sheet':modePart==='table'?'table':modePart==='both'?'both':(aidDrawerState.mode||'both');
 aidDrawerState.open=true;
 aidDrawerState.tab=tab;
 aidDrawerState.mode=viewMode;
 const zoomPct=aidDrawerState.zoom||100;
 const headTitle=tab==='enemy'?'敵軍活動檢查流程表（8.6.2）':tab==='guide'?'遊戲說明與規則速查':'行動選單表格（4.2.1–4.2.4）';
 const toolbar='<div class="aid-toolbar">'+
  '<div class="buttonrow aid-tab-pills">'+
   button('playerAids','📋 行動選單表 (4.2)',tab==='action'?'primary tiny':'secondary tiny','action|'+viewMode)+
   button('playerAids','🎯 敵軍流程表 (8.6.2)',tab==='enemy'?'primary tiny':'secondary tiny','enemy|'+viewMode)+
   button('playerAids','📖 遊戲說明',tab==='guide'?'primary tiny':'secondary tiny','guide|'+viewMode)+
  '</div>'+
  (tab!=='guide'?'<div class="buttonrow aid-mode-pills">'+
   button('playerAids','表格＋原圖',viewMode==='both'?'highlight tiny':'secondary tiny',tab+'|both')+
   button('playerAids','僅看表格',viewMode==='table'?'highlight tiny':'secondary tiny',tab+'|table')+
   button('playerAids','官方原圖',viewMode==='sheet'?'highlight tiny':'secondary tiny',tab+'|sheet')+
   (viewMode!=='table'?'<span class="aid-zoom-inline">'+button('aidInlineZoom','−','tiny secondary','-20',zoomPct<=70)+'<b>'+zoomPct+'%</b>'+button('aidInlineZoom','＋','tiny secondary','20',zoomPct>=180)+'</span>':'')+
  '</div>':'')+
  '</div>';
 let content='';
 const sheetStyle=zoomPct!==100?' style="--aid-img-scale:'+(zoomPct/100)+'"':'';
 if(tab==='guide'){
  content=buildGuideBodyHtml();
 }else if(tab==='action'){
  if(viewMode!=='table'){
   content+='<div class="aid-sec-title"><span>📄 官方《行動選單》繁體中文圖表頁（點擊圖片可全螢幕原尺寸檢視）</span><small>共 2 頁</small></div>'+
    '<div class="aid-sheets-grid"'+sheetStyle+'>'+
     '<figure class="aid-sheet-card"><figcaption><span>第 1 頁：4.2.1 指揮與管制行動、4.2.4 戰鬥行動</span>'+button('openAidZoom','🔍 全螢幕','tiny secondary','assets/aids/action-menu-p1.webp|行動選單（第 1 頁）|4.2.1 指揮與管制行動 ＆ 4.2.4 戰鬥行動')+'</figcaption><div class="aid-sheet-scroll"><img src="assets/aids/action-menu-p1.webp" alt="行動選單 第 1 頁" data-action="openAidZoom" data-value="assets/aids/action-menu-p1.webp|行動選單（第 1 頁）|4.2.1 指揮與管制行動 ＆ 4.2.4 戰鬥行動"></div></figure>'+
     '<figure class="aid-sheet-card"><figcaption><span>第 2 頁：4.2.2 移動行動、4.2.3 重整行動</span>'+button('openAidZoom','🔍 全螢幕','tiny secondary','assets/aids/action-menu-p2.webp|行動選單（第 2 頁）|4.2.2 移動行動 ＆ 4.2.3 重整行動')+'</figcaption><div class="aid-sheet-scroll"><img src="assets/aids/action-menu-p2.webp" alt="行動選單 第 2 頁" data-action="openAidZoom" data-value="assets/aids/action-menu-p2.webp|行動選單（第 2 頁）|4.2.2 移動行動 ＆ 4.2.3 重整行動"></div></figure>'+
    '</div>';
  }
  if(viewMode!=='sheet'){
   content+='<div class="aid-note-box"><b>📌 行動選單總則（4.2）</b>：移動與戰鬥行動的抽卡張數依<b>執行者</b>經驗修正（老兵 +1、新兵 −1）；重整行動則依<b>下令者</b>經驗修正。所有指揮與管制行動自動成功，不抽行動卡。執行排行動時，排指揮部也算該排一個單位；各單位按自身經驗分別抽卡嘗試。單位可在同一行動時段執行多項行動，但除「<b>在卡牌內移動（4.2.2f）</b>」外，不得在同一行動時段重複執行相同行動。<br><b>📌 受壓制與有限行動小組限制（4.2.5）</b>：<b>受壓制</b>（可移往集結區／己方無火力牌、尋找掩蔽、牌內移動、移除壓制；不可目視口令通訊，移除壓制與其督促除外）｜<b>突擊組</b>（一般經驗；可移動、滲透、掩蔽、牌內移動／滲透、拾取裝卸登車、轉火力組、補班、重組班、發現、集中火力、榴彈、停火、轉火）｜<b>火力組</b>（新兵經驗；鄰牌移動與滲透限往己方無火力牌／集結區，其餘同突擊組，重整為轉突擊組或具名翻回正面）｜<b>擔架組</b>（新兵經驗；移動同火力組、可掩蔽、牌內移動／滲透、拾取裝卸登車、重整轉火力組；無戰鬥行動）｜<b>癱瘓組</b>（新兵經驗；僅能移往集結區／己方無火力牌，及重整轉擔架組）。</div>';
   for(const grp of ACTION_MENU_TABLE_DATA){
    content+='<div class="aid-sec-title"><span>'+esc(grp.sec)+'</span><small>'+esc(grp.sub)+'</small></div>'+
     '<div class="aid-table-wrap"><table class="aid-table"><thead><tr><th style="width:17%">名稱</th><th style="width:6%">成本</th><th style="width:11%">抽卡</th><th style="width:14%">下令者</th><th style="width:18%">執行者</th><th>詳細規則</th></tr></thead><tbody>'+
     grp.rows.map(r=>'<tr><td><b>'+esc(r[0])+'</b></td><td class="mono">'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td>'+esc(r[3])+'</td><td>'+esc(r[4])+'</td><td>'+esc(r[5])+'</td></tr>').join('')+
     '</tbody></table></div>';
   }
  }
 }else{
  const m=conf();
  const isDefMode=m?.mode==='defense';
  const rawTac=(s.counterUntil&&s.counterUntil>=s.turn)?'進攻突擊（反擊生效中）':String(m?.enemy?.tactics||m?.tactics||(isDefMode?'突擊':'周密防禦'));
  const isOff=Boolean(isDefMode||(s.counterUntil&&s.counterUntil>=s.turn)||/突擊|迂迴|蹂躪|輾壓|攻勢|進攻/i.test(rawTac));
  const offCol=/迂迴|蹂躪|輾壓|bypass|overrun/i.test(rawTac)?2:1;
  const defCol=/遲滯|delay/i.test(rawTac)?1:/倉促|hasty/i.test(rawTac)?2:3;
  const expKey=m?.enemy?.experience||m?.enemyExperience||'line';
  const expZh=campaigns.gradeNames?.[expKey]||'一般';
  if(viewMode!=='table'){
   content+='<div class="aid-sec-title"><span>📄 官方《敵軍活動檢查流程表》繁體中文圖表頁（點擊圖片可全螢幕原尺寸檢視）</span><small>共 2 頁</small></div>'+
    '<div class="aid-sheets-grid"'+sheetStyle+'>'+
     '<figure class="aid-sheet-card"><figcaption><span>第 1 頁：8.6.2 選擇順序、敵軍防禦活動檢查優先序</span>'+button('openAidZoom','🔍 全螢幕','tiny secondary','assets/aids/enemy-flowchart-p1.webp|敵軍活動檢查流程表（第 1 頁）|8.6.2 選擇順序 ＆ 敵軍防禦活動檢查優先序')+'</figcaption><div class="aid-sheet-scroll"><img src="assets/aids/enemy-flowchart-p1.webp" alt="敵軍活動檢查流程表 第 1 頁" data-action="openAidZoom" data-value="assets/aids/enemy-flowchart-p1.webp|敵軍活動檢查流程表（第 1 頁）|8.6.2 選擇順序 ＆ 敵軍防禦活動檢查優先序"></div></figure>'+
     '<figure class="aid-sheet-card"><figcaption><span>第 2 頁：敵軍進攻活動檢查優先序、受壓制／有限行動小組優先序</span>'+button('openAidZoom','🔍 全螢幕','tiny secondary','assets/aids/enemy-flowchart-p2.webp|敵軍活動檢查流程表（第 2 頁）|敵軍進攻活動檢查優先序 ＆ 有限行動小組／受壓制活動檢查優先序')+'</figcaption><div class="aid-sheet-scroll"><img src="assets/aids/enemy-flowchart-p2.webp" alt="敵軍活動檢查流程表 第 2 頁" data-action="openAidZoom" data-value="assets/aids/enemy-flowchart-p2.webp|敵軍活動檢查流程表（第 2 頁）|敵軍進攻活動檢查優先序 ＆ 有限行動小組／受壓制活動檢查優先序"></div></figure>'+
    '</div>';
  }
  if(viewMode!=='sheet'){
   content+='<div class="aid-note-box"><b>📌 目前任務敵軍設定</b>：戰術「<b>'+esc(rawTac)+'</b>」（表格中已用黃底高亮目前任務適用欄）・預設經驗「<b>'+esc(expZh)+'</b>」<br><b>📌 8.6.2 單位選取順序</b>：① 隨機決定所有敵軍佔據卡牌的檢查順序 ➔ ② 每張卡牌依序檢查：<b>有限行動小組／受壓制單位 ➔ 正常狀態單位 ➔ 敵軍指揮官</b>（本回上級事件已放置／行動者不重複檢查；車輛依 8.12 於 3.6 階段行動；所有反戰車步兵自動啟動）。若抽中該單位無法合法執行的行動，依 8.6.2 自動排除並於該列合法選項間抽決；所有行動嘗試張數均依敵軍經驗修正，同區域有正常狀態敵軍指揮官再 +1 張（8.9）。</div>'+
    '<div class="aid-sec-title"><span>一、敵軍防禦活動檢查優先序（8.6.2）</span><small>由上而下採用第一個符合情況列</small></div>'+
    '<div class="aid-table-wrap"><table class="aid-table"><thead><tr><th style="width:28%">情況（由上而下優先）</th><th class="'+(!isOff&&defCol===1?'aid-col-active':'')+'">遲滯（Delay）</th><th class="'+(!isOff&&defCol===2?'aid-col-active':'')+'">倉促（Hasty）</th><th class="'+(!isOff&&defCol===3?'aid-col-active':'')+'">周密（Deliberate）</th></tr></thead><tbody>'+
    ENEMY_DEFENSE_TABLE_ROWS.map(r=>'<tr><td><b>'+r[0]+'</b></td><td class="'+(!isOff&&defCol===1?'aid-col-active':'')+'">'+r[1]+'</td><td class="'+(!isOff&&defCol===2?'aid-col-active':'')+'">'+r[2]+'</td><td class="'+(!isOff&&defCol===3?'aid-col-active':'')+'">'+r[3]+'</td></tr>').join('')+
    '</tbody></table></div>'+
    '<div class="aid-sec-title"><span>二、敵軍進攻活動檢查優先序（8.6.2）</span><small>第 1 列筆直前進時：迂迴戰術移出地圖突破；突擊戰術朝美軍單位移動</small></div>'+
    '<div class="aid-table-wrap"><table class="aid-table"><thead><tr><th style="width:34%">情況（由上而下優先）</th><th class="'+(isOff&&offCol===1?'aid-col-active':'')+'">突擊（Assault）</th><th class="'+(isOff&&offCol===2?'aid-col-active':'')+'">迂迴／進攻蹂躪（Bypass / Overrun）</th></tr></thead><tbody>'+
    ENEMY_OFFENSE_TABLE_ROWS.map(r=>'<tr><td><b>'+r[0]+'</b></td><td class="'+(isOff&&offCol===1?'aid-col-active':'')+'">'+r[1]+'</td><td class="'+(isOff&&offCol===2?'aid-col-active':'')+'">'+r[2]+'</td></tr>').join('')+
    '</tbody></table></div>'+
    '<div class="aid-sec-title"><span>三、敵軍有限行動小組／受壓制活動檢查優先序（8.6.2）</span><small>同卡牌同一區域有正常狀態敵軍指揮官時用「有指揮官」欄</small></div>'+
    '<div class="aid-table-wrap"><table class="aid-table"><thead><tr><th style="width:38%">情況（由上而下優先）</th><th>有指揮官</th><th>無指揮官</th></tr></thead><tbody>'+
    ENEMY_LAT_PINNED_TABLE_ROWS.map(r=>'<tr><td><b>'+r[0]+'</b></td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('')+
    '</tbody></table></div>'+
    '<div class="aid-note-box"><b>📌 特殊正常狀態單位專則摘要</b>：<b>狙擊手（8.8）</b>未發現則潛伏射擊；已發現且視線無美軍則恢復未發現；已發現且不在野戰工事／洞穴／圍院／加固建築內則後撤，否則留守射擊。｜<b>間接火力觀測員（8.10）</b>對視線內最高優先目標（校射目標 ➔ 車輛 ➔ 最多兵力階 ➔ 最近）呼叫砲火（待命 −4），任務耗盡移出遊戲。｜<b>孤立 1 階迫砲（8.6.5）</b>與具火力量美軍同牌且無友軍時翻火力組開火。｜<b>單獨指揮官（8.9）</b>自動翻至火力組面。｜<b>彈藥耗盡（8.11.1）</b>未發現者移出遊戲；已發現 1 階武器翻火力組並後撤。｜<b>人海（8.14）</b>永不壓制，無美軍同牌則前進，同牌則榴彈攻擊。</div>';
  }
 }
 const drawerInner='<div class="aid-drawer-head"><div><small>側邊不遮盤速查抽屜</small><h2>'+esc(headTitle)+'</h2></div><div class="modalhead-acts">'+
  button('aidWide',aidDrawerState.wide?'⤡ 標準寬':'⤢ 加寬','tiny secondary')+
  button('closeAidDrawer','×','','')+
  '</div></div><div class="aid-drawer-content"><div class="player-aid-modal">'+toolbar+content+'</div></div>';
 const dr=$('aidDrawer'),drBody=$('aidDrawerBody');
 if(dr&&drBody){
  drBody.innerHTML=drawerInner;
  dr.hidden=false;
  dr.classList.toggle('is-wide',!!aidDrawerState.wide);
  document.body?.classList?.add('aid-drawer-open');
  document.body?.classList?.toggle('aid-drawer-wide',!!aidDrawerState.wide);
 }
 if(!$modal.open)$('modalBody').innerHTML=drawerInner;
}
function openEnemyFlowchartGuide(){openPlayerAidModal('enemy|both');}
function renderCombatReplayBox(){
 if(!lastCombatReplay||lastCombatReplay.turn!==s.turn||!lastCombatReplay.records?.length)return '';
 return '<div class="combat-replay-box"><h4><span>⚔ 最新戰鬥交戰明細（誰攻擊誰）</span>'+button('clearCombatOverlay','隱藏標示','flat tiny')+'</h4>'+
  '<ul class="combat-replay-list">'+lastCombatReplay.records.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ul>'+
  '<div class="buttonrow" style="margin-top:4px">'+button('replayCombat','▶ 重播戰鬥攻擊／壓制／受傷動畫','primary wide')+'</div></div>';
}
function mergeCombatRole(roles,uid,role,badge,detail){
 if(!uid)return;
 const prev=roles.get(uid);
 if(prev){
  if(prev.role==='attacker'&&role!=='attacker'){
   roles.set(uid,{role,badge:'⚔攻・'+badge.replace(/^[⚔💥⚡🛡💀]+\s*/,''),detail:prev.detail+'；'+detail});
  }else if(role==='attacker'&&prev.role!=='attacker'){
   roles.set(uid,{role:prev.role,badge:'⚔攻・'+prev.badge.replace(/^[⚔💥⚡🛡💀]+\s*/,''),detail:detail+'；'+prev.detail});
  }else{
   roles.set(uid,{role,badge,detail:prev.detail+'；'+detail});
  }
 }else{
  roles.set(uid,{role,badge,detail});
 }
}
function emitDirectAttackMotion(shooter,tc,target,outcome,fatal,detailShort){
 if(!shooter||!tc)return;
 const roles=new Map(lastCombatReplay?.turn===s.turn&&lastCombatReplay.roles?lastCombatReplay.roles:[]);
 mergeCombatRole(roles,shooter.id,'attacker','⚔攻擊','對 '+G.nameAt(tc)+(target?' '+target.name:'')+' 發動攻擊');
 if(target)mergeCombatRole(roles,target.id,outcome==='hit'?'hit':outcome==='pin'?'pinned':'miss',outcome==='hit'?(fatal?'💀摧毀':'💥命中'):outcome==='pin'?'⚡壓制':'🛡未中',detailShort);
 const line='【'+G.nameAt(shooter)+' '+shooter.name+'】 ➔ 攻擊 ➔ 【'+G.nameAt(tc)+(target?' '+target.name:' 目標牌')+'】：'+detailShort;
 pendingMotionEvents=[{
  kind:'fire',
  side:shooter.side||'friendly',
  shooters:[shooter.id],
  shooter:shooter.id,
  from:G.nameAt(shooter),
  target:target?.id||null,
  targetPiece:target?{id:target.id,name:target.name,art:FOF_COUNTERS.art(s,target),side:target.side}:null,
  to:G.nameAt(tc),
  outcome,
  fatal:!!fatal,
  impactTag:outcome==='miss'?'Miss!':(detailShort||(outcome==='hit'?(fatal?'傷亡退場!':'命中!'):'受壓制!')),
  impactSub:'',
  label:line
 }];
 const prevRecs=lastCombatReplay?.turn===s.turn&&lastCombatReplay.records?lastCombatReplay.records.slice(-5):[];
 pendingCombatMeta={combatRecords:[...prevRecs,line],combatRoles:roles};
}
function formatSnapAttackers(snapList,fallbackLabel){
 if(!snapList?.length)return fallbackLabel;
 const head=snapList.slice(0,2).map(a=>G.nameAt(a)+' '+a.name).join('、');
 return snapList.length>2?head+'等 '+snapList.length+' 單位':head;
}
function prepareCellCombatContext(c){
 const AT=window.FOF_AT;
 const all=G.unitsAt(s,c).filter(u=>!u.casualty&&u.side!=='marker');
 const canInfTarget=u=>{
  if(AT?.isVehicleOrAircraft(s,u))return false;
  if(!u.embarkedOn)return true;
  const host=s.units.find(h=>h.id===u.embarkedOn),hp=AT?.profile(s,host);
  return !!(hp?.softSkin||hp?.tankRider);
 };
 const canShootBasicVof=u=>{
  const up=AT?.profile(s,u);
  if(up?.tankRider&&AT.passengers(s,u).length>0)return false;
  if(u.embarkedOn){
   const host=s.units.find(h=>h.id===u.embarkedOn),hp=AT?.profile(s,host);
   return !!hp?.softSkin;
  }
  return true;
 };
 const dedupUnits=arr=>{const seen=new Set();return arr.filter(x=>x&&!seen.has(x.id)&&(seen.add(x.id),true));};
 const friends=all.filter(u=>u.side==='friendly'&&canInfTarget(u));
 const enemies=all.filter(u=>u.side==='enemy'&&canInfTarget(u));
 const fShooters=all.filter(u=>u.side==='friendly'&&canShootBasicVof(u));
 const eShooters=all.filter(u=>u.side==='enemy'&&canShootBasicVof(u));
 const unspottedE=isUnspottedCell(c);
 const hasWreckCover=c.marks.some(m=>/^殘骸/.test(m))||all.some(u=>u.vehicleLoss==='destroyed');
 const baseVisOnCell=G.effectiveVisFor(s,c,null,0,c);

 const incFire=G.incomingFireSummary?G.incomingFireSummary(s,c):{friendlyShooters:[],enemyShooters:[],attackerCells:[],friendlyAttackerCells:[],enemyAttackerCells:[],bestNetWithVis:null,friendlyBestNetWithVis:null,enemyBestNetWithVis:null,friendlyCrossfire:false,enemyCrossfire:false};
 const isHostileBasicVofMark=(m,forEnemy)=>{
  if(!/^VOF\s+[SAHP]\b/i.test(m))return false;
  if(forEnemy){
   if(c._friendlyFpl||c._friendlyShiftVof===m)return true;
   if(c.pdfVof===m)return Boolean(c.pdfVofSides?.friendly);
   return true;
  }
  if(c._friendlyFpl||c._friendlyShiftVof===m)return false;
  if(c.pdfVof===m)return Boolean(c.pdfVofSides?.enemy);
  return true;
 };
 const fDirect=fShooters.filter(a=>!a.pinned&&!weaponFireBlockReason(a,c,true));
 const fCross=incFire.friendlyShooters.length
  ? incFire.friendlyShooters
  : (c.marks.some(m=>isHostileBasicVofMark(m,true)||/^(?:集中火力|致命集中|友軍榴彈|致命榴彈)/i.test(m))
     ? s.map.filter(ac=>ac.y>0&&!G.same(ac,c)).flatMap(ac=>G.livingUnitsAt(s,ac,'friendly').filter(fu=>!fu.pinned&&!weaponFireBlockReason(fu,ac,false)&&G.canSeeInVis(s,ac,c,fu)))
     : []);
 const fMortars=c.marks.some(m=>/間接迫砲/.test(m))
  ? s.units.filter(fu=>fu.side==='friendly'&&!fu.casualty&&!fu.pinned&&isMortarUnit(fu)&&(fu.steps||1)>1)
  : [];
 let fAttackers=dedupUnits([...fDirect,...fCross,...fMortars]);
 if(!fAttackers.length&&fShooters.some(a=>a.pinned&&!isNonCombatFace(a)&&latKind(a)!=='paralyzed'&&latKind(a)!=='litter')){
  fAttackers=fShooters.filter(a=>a.pinned&&!isNonCombatFace(a)&&latKind(a)!=='paralyzed'&&latKind(a)!=='litter');
 }
 const fHazardMark=c.marks.find(m=>/^(?:來襲|空襲|間接迫砲|友軍榴彈|致命榴彈|爆破攻擊|火焰攻擊)/.test(m))||'友軍支援火力';

 const eDirect=eShooters.filter(a=>!a.pinned&&!weaponFireBlockReason(a,c,true));
 const eCross=incFire.enemyShooters.length
  ? incFire.enemyShooters
  : (c.marks.some(m=>isHostileBasicVofMark(m,false))
     ? s.map.filter(ac=>ac.y>0&&!G.same(ac,c)).flatMap(ac=>G.livingUnitsAt(s,ac,'enemy').filter(eu=>!eu.pinned&&G.canSeeInVis(s,ac,c,eu)))
     : []);
 let eAttackers=dedupUnits([...eDirect,...eCross]);
 if(!eAttackers.length&&eShooters.some(a=>a.pinned&&!isNonCombatFace(a)&&latKind(a)!=='paralyzed'&&latKind(a)!=='litter')){
  eAttackers=eShooters.filter(a=>a.pinned&&!isNonCombatFace(a)&&latKind(a)!=='paralyzed'&&latKind(a)!=='litter');
 }
 const eSniper=s.units.find(eu=>eu.side==='enemy'&&!eu.casualty&&/狙擊|sniper/i.test((eu.name||'')+(eu.art||'')));
 const eHazardMark=c.marks.find(m=>/^(?:地雷命中|詭雷|闊刀|來襲|空襲|敵軍榴彈|VOF\s+S!)/i.test(m))||'敵軍火力';

 const markNetVof=(marks,forEnemy=false)=>{
  const candidates=[];
  for(const m of marks){
   let hit;
   if(!forEnemy&&/地雷命中|詭雷\s*[−-]4|闊刀/.test(m))candidates.push(-4);
   else if(forEnemy&&/致命榴彈/.test(m))candidates.push(-8);
   else if(forEnemy&&(hit=/友軍榴彈\s*[−-](\d+)/.exec(m)))candidates.push(-Number(hit[1]));
   else if(!forEnemy&&(hit=/敵軍榴彈\s*[−-](\d+)/.exec(m)))candidates.push(-Number(hit[1]));
   else if(/間接迫砲\s*[−-]3/.test(m)&&forEnemy)candidates.push(-3);
   else if((hit=/來襲\s*[−-](\d+)/.exec(m)))candidates.push(-Number(hit[1]));
   else if(/來襲砲火/.test(m))candidates.push(-4);
   else if(isHostileBasicVofMark(m,forEnemy)){
    if(/VOF\s+H/i.test(m))candidates.push(-3+baseVisOnCell);
    else if(/VOF\s+A/i.test(m))candidates.push(-1+baseVisOnCell);
    else if(/VOF\s+S\b/i.test(m))candidates.push(0+baseVisOnCell);
    else if(/VOF\s+P\b/i.test(m))candidates.push(2+baseVisOnCell);
   }
  }
  const sideBest=forEnemy?(incFire.friendlyBestNetWithVis??null):(incFire.enemyBestNetWithVis??null);
  if(sideBest!==null)candidates.push(sideBest);
  if(!candidates.length&&marks.some(m=>/爆破未命中/.test(m)))candidates.push(-2);
  if(!candidates.length&&marks.some(m=>/榴彈未命中/.test(m)))candidates.push(-1);
  return candidates.length?Math.min(...candidates):null;
 };
 const bestUnitNetVof=(attackers,sameCard=true)=>{
  const active=attackers.filter(a=>!a.pinned&&!weaponFireBlockReason(a,c,sameCard));
  if(!active.length)return attackers.some(a=>a.pinned&&!isNonCombatFace(a)&&latKind(a)!=='paralyzed'&&latKind(a)!=='litter')?2+baseVisOnCell:null;
  let best=Infinity;
  for(const a of active){
   let uVof=0;
   if(!/彈藥耗盡/.test(a.condition||'')){
    const tag=(a.name||'')+(a.id||'');
    if(/迫砲|戰車|反戰車|高射砲|75mm|mortar|tank/i.test(tag)&&!isNamedFireTeamFace(a))uVof=-3;
    else if(isNamedFireTeamFace(a)){
     const fRows=window.FOF_US_FACES?.faces?.[window.FOF_COUNTERS?.art?.(s,a)||'']||[];
     if(fRows.some(([k])=>/^H\b/.test(k)))uVof=-3;
     else if(fRows.some(([k])=>/^A ·/.test(k)))uVof=-1;
     else if(fRows.some(([k])=>/^A\/S/.test(k)))uVof=sameCard?-1:0;
     else uVof=0;
    }else if(/機槍|HMG|LMG|mg|突擊|M16|AK/i.test(tag)||(conf()?.book==='V'&&/班|sq|火力組|fire/i.test(tag))){
     uVof=(/突擊|M16|AK|班|sq|火力組|fire/i.test(tag)&&!/機槍|HMG|LMG|mg/i.test(tag)&&!sameCard)?0:-1;
    }
   }
   const uVis=G.effectiveVisFor(s,c,a,sameCard?0:1,c);
   best=Math.min(best,uVof+uVis);
  }
  return Number.isFinite(best)?best:null;
 };
 const vofMods=(marks,forEnemy=false,targetHadCover=false)=>{
  let mod=0;
  const hasCross=c.crossfireSides?(forEnemy?c.crossfireSides.friendly:c.crossfireSides.enemy):marks.some(m=>/交叉火力/.test(m));
  if(hasCross)mod-=1;
  if(forEnemy){
   const concCount=marks.filter(m=>m==='集中火力').length;
   const critCount=marks.filter(m=>m==='致命集中').length;
   // 7.11.4 Critical Hit strips cover + -1, or -2 against target with no cover to strip
   mod-=concCount+critCount*(targetHadCover?1:2);
  }else{
   mod-=marks.filter(m=>/敵集中火力/.test(m)).length;
  }
  if(marks.some(m=>/榴彈未命中/.test(m)))mod-=1;
  if(marks.some(m=>/爆破未命中/.test(m)))mod-=2;
  return mod;
 };
 const fmtSigned=n=>(n>=0?'+':'')+n;
 const calcNcmInfo=(target,netVofWithVis,stripCover=false)=>{
  const forEnemy=target.side==='enemy';
  const isInc=c.marks.some(m=>/^(?:來襲|空襲)/.test(m)||(forEnemy&&/間接迫砲/.test(m)));
  const isGren=c.marks.some(m=>forEnemy?/友軍榴彈|致命榴彈/.test(m):/敵軍榴彈/.test(m));
  const oppSide=forEnemy?'friendly':'enemy';
  const sideCrossCells=forEnemy?(incFire.friendlyAttackerCells||[]):(incFire.enemyAttackerCells||[]);
  const crossCells=sideCrossCells.length
   ? sideCrossCells
   : s.map.filter(ac=>ac.y>0&&!G.same(ac,c)&&G.livingUnitsAt(s,ac,oppSide).some(a=>!a.pinned&&G.canSeeInVis(s,ac,c,a)));
  const isSameOnly=!isInc&&crossCells.length===0&&!c.marks.some(m=>isHostileBasicVofMark(m,forEnemy));
  const tCov=G.terrainCoverFor(s,c,{isIncomingOrIndirect:isInc,isSameCardOnly:isSameOnly,attackerCells:crossCells});
  const rawUCov=unitCoverBonus(target,c,hasWreckCover);
  const vMod=vofMods(c.marks,forEnemy,stripCover&&rawUCov>0);
  const uCov=!stripCover?rawUCov:0;
  let crowdMod=0;
  if(target.covered&&(isInc||isGren)){
   const pbGren=isGren&&(forEnemy?fShooters.length>0:eShooters.length>0);
   const heavyFortExempt=!pbGren&&!target.upperStory&&c.marks.some(m=>/^掩體/.test(m)||(/^(?:碉堡|洞穴)/.test(m)&&Number(/\((\d+)\)/.exec(m)?.[1]||0)>3));
   if(!heavyFortExempt){
    const locSteps=G.livingUnitsAt(s,c,target.side).filter(x=>!FOF_COUNTERS.isVehicle(s,x)&&!x.embarkedOn&&x.covered&&String(x.upperStory||'')===String(target.upperStory||'')).reduce((sum,x)=>sum+(x.steps||1),0);
    if(locSteps>3)crowdMod=-(locSteps-3);
   }
  }
  const rawNcm=netVofWithVis+vMod+tCov+uCov+crowdMod+(target.pinned?1:0)+(target.exposed?-1:0);
  const ncm=Math.max(-4,Math.min(6,rawNcm));
  const parts=['火力 '+fmtSigned(netVofWithVis)];
  if(vMod)parts.push('集中/交叉/未中 '+fmtSigned(vMod));
  if(tCov)parts.push('地形 '+fmtSigned(tCov));
  if(uCov)parts.push('掩蔽 +'+uCov);
  if(stripCover&&target.covered)parts.push('致命命中忽略掩蔽');
  if(crowdMod)parts.push('掩蔽擁擠 '+fmtSigned(crowdMod));
  if(target.pinned)parts.push('壓制 +1');
  if(target.exposed)parts.push('暴露 −1');
  return {ncm,breakdown:parts.join('、')+' ➔ NCM '+fmtSigned(ncm)};
 };
 const calcNcm=(target,netVofWithVis,stripCover=false)=>calcNcmInfo(target,netVofWithVis,stripCover).ncm;
 const applyHitEffect=(target,label)=>{
  const prevSteps=Math.max(1,target.steps||1);
  const hitCard=G.draw(s,1,'② 命中效果：因【'+target.name+'】遭 HIT 命中而加抽（6.4.3）')[0];
  const hitDrawGrp=s.pendingDraws?.at(-1);
  const grade=target.experience==='veteran'?'veteran':target.experience==='green'?'green':'line';
  const gradeZh=grade==='veteran'?'老兵':grade==='green'?'新兵':'一般';
  const raw=(hitCard?.hitEffect?.[grade]||hitCard?.hit?.[grade]||'C').toUpperCase();
  const isWave=/人海|wave/i.test((target.name||'')+(target.art||''));
  const isFanatic=target.side==='enemy'&&!!(conf()?.enemy?.fanatic||/狂熱|fanatic/i.test((target.name||'')+(conf()?.enemy?.tactics||'')));
  const letters=raw.split('').slice(0,prevSteps);
  let lost=0,lastLat='',flippedNamed=false;
  const effs=[];
  for(const ch of letters){
   const eff=isWave?'C':isFanatic?(ch==='L'?'F':ch==='P'?'C':ch):ch;
   if(eff==='C'){lost++;effs.push('C 傷亡');}
   else if(eff==='P'){lost++;lastLat='paralyzed';effs.push('P 癱瘓組');}
   else if(eff==='L'){lost++;lastLat='litter';effs.push('L 擔架組');}
   else if(eff==='F'){
    if(hasNamedFireReverse(target)&&!target.namedFireTeam){target.namedFireTeam=true;flippedNamed=true;}
    else if(target.side==='enemy'&&(target.steps||1)===1&&window.FOF_ENEMY_AUDIT?.fireTeam?.(target.art)&&!target.fireTeam){target.fireTeam=true;flippedNamed=true;}
    effs.push('F 火力組');
   }else if(eff==='A'){
    if(hasNamedFireReverse(target)&&!target.namedFireTeam){target.namedFireTeam=true;flippedNamed=true;}
    else if(target.side==='enemy'&&(target.steps||1)===1&&window.FOF_ENEMY_AUDIT?.fireTeam?.(target.art)&&!target.fireTeam){target.fireTeam=true;flippedNamed=true;}
    effs.push('A 突擊組');
   }
  }
  if(hitDrawGrp)hitDrawGrp.detail='讀「'+gradeZh+'」經驗欄（'+prevSteps+' 階取前 '+letters.length+' 碼）➔ 【'+raw+'：'+effs.join('＋')+'】';
  target.steps=Math.max(0,prevSteps-lost);
  if(!isWave)target.pinned=true;
  if(target.steps<=0){
   if(target.side==='friendly'&&s.tracks?.[target.id]>0){
    s.tracks[target.id]=0;
    if(s.commandAreas)s.commandAreas[target.id]='done';
   }
   if(lastLat){
    target.steps=1;target.latType=lastLat;delete target.namedFireTeam;
    target.name=target.name.replace(/（(?:具名火力組|癱瘓組|擔架組)）$/,'')+'（'+(lastLat==='paralyzed'?'癱瘓組':'擔架組')+'）';
    return label+'命中 '+target.name+'（6.4.3 效果 '+raw+'：轉為'+(lastLat==='paralyzed'?'癱瘓組':'擔架組')+'並壓制，4.1.4 清除保留命令點）';
   }
   let eqNote='';
   if(target.side==='friendly'&&hasRadio(target)){
    const r2=G.draw(s,1,'③ 通信機完好檢定：因攜帶通信機之【'+target.name+'】陣亡退場而加抽（4.3）')[0]?.rand?.[2]||1;
    const eqGrp=s.pendingDraws?.at(-1);
    if(eqGrp)eqGrp.detail='讀牌面底部隨機數 R2='+r2+' ➔ '+(r2===1?'通信器材損毀':'通信器材完好遺落於本牌');
    if(r2===1){
     target.commsLost=true;
     if(isCoHq(target))s.coCommsLost=true;
     eqNote='，4.3 通信器材損毀（R2=1）';
    }else{
     if(!c.marks.includes('遺落通信機'))c.marks.push('遺落通信機');
     eqNote='，4.3 通信器材完好遺落於本牌（R2=2，可依 4.2.2h 拾取）';
    }
   }
   const dropNote=dropUnitLoadOnCell(target,c);
   if(typeof target.ammo==='number')target.ammo=0;
   target.casualty=true;
   target.casualtySteps=prevSteps;
   if(target.side==='enemy')target.awaitCapture=true;
   return label+'命中 '+target.name+'（6.4.3 效果 '+raw+'：'+effs.join('+')+'，退場'+(dropNote?'，5.1.6E 遺落 '+dropNote:'')+eqNote+'）';
  }
  if(flippedNamed)target.name=target.name.replace(/（具名火力組）$/,'')+'（具名火力組）';
  return label+'命中 '+target.name+'（6.4.3 效果 '+raw+'：'+effs.join('+')+(flippedNamed?'，依 1.2.3 翻至具名火力組面':'，剩 '+target.steps+' 階')+(target.pinned?'並壓制':'')+'）';
 };

 // 6.4.1 Simultaneous combat: snapshot attacker net VOF before applying hits
 const fUnitNet=fShooters.length?bestUnitNetVof(fShooters,true):null;
 const fMarkNet=markNetVof(c.marks,true);
 const fVof=[fUnitNet,fMarkNet].filter(v=>v!==null).length?Math.min(...[fUnitNet,fMarkNet].filter(v=>v!==null)):null;
 const eVofList=[bestUnitNetVof(eShooters,true),markNetVof(c.marks,false)].filter(v=>v!==null);
 const eVof=eVofList.length?Math.min(...eVofList):null;
 const hasEVof=eVof!==null&&Number.isFinite(eVof);
 let sniperVictim=null;
 if(c.marks.some(m=>/VOF\s+S!/i.test(m))&&friends.length){
  const expFriends=friends.filter(u=>u.exposed);
  const pool=expFriends.length?expFriends:friends;
  sniperVictim=pool[0];
 }
 const stripEnemyCover=c.marks.some(m=>/致命榴彈|致命集中/.test(m));
 return {AT,all,dedupUnits,friends,enemies,fShooters,eShooters,unspottedE,hasWreckCover,baseVisOnCell,incFire,fAttackers,fHazardMark,eAttackers,eSniper,eHazardMark,markNetVof,bestUnitNetVof,vofMods,fmtSigned,calcNcmInfo,calcNcm,applyHitEffect,fVof,eVof,hasEVof,sniperVictim,stripEnemyCover};
}
function buildPlannedCombatShots(c,ctx){
 const toSnap=arr=>arr.slice(0,4).map(a=>({id:a.id,name:a.name,x:a.x,y:a.y}));
 const fSnap=toSnap(ctx.fAttackers);
 const eSnap=toSnap(ctx.eAttackers);
 const shots=[];
 if(c.marks.some(m=>/^爆破攻擊/.test(m))){
  for(const e of ctx.enemies){
   shots.push({kind:'demo',side:'friendly',targetId:e.id,atkSnap:fSnap,fallbackLabel:'友軍工兵爆破包',fallbackFrom:{x:c.x,y:Math.max(0,c.y-1)},specialDesc:'工兵爆破包直接摧毀（7.13，免抽牌）'});
  }
 }
 if(c.marks.some(m=>/^火焰攻擊/.test(m))){
  for(const e of ctx.enemies){
   shots.push({kind:'flame',side:'friendly',targetId:e.id,atkSnap:fSnap,fallbackLabel:'友軍火焰噴射器',fallbackFrom:{x:c.x,y:Math.max(0,c.y-1)},specialDesc:'火焰噴射器自動命中（7.14，抽 1 張命中效果牌）'});
  }
 }
 let ammoUserIds=[];
 if(ctx.fVof!==null&&ctx.enemies.some(e=>!e.casualty)&&!ctx.unspottedE){
  for(const e of ctx.enemies.filter(x=>!x.casualty)){
   shots.push({kind:'friendly',side:'friendly',targetId:e.id,baseV:ctx.fVof,stripCover:ctx.stripEnemyCover,isSniped:false,atkSnap:fSnap,fallbackLabel:ctx.fHazardMark,fallbackFrom:{x:c.x,y:0}});
  }
  ammoUserIds=ctx.dedupUnits([...ctx.fShooters,...ctx.incFire.friendlyShooters]).filter(a=>{
   if(typeof a.ammo!=='number'||a.ammo<=0||a._ammoSpentTurn===s.turn)return false;
   const sameHere=G.same(a,c);
   const up=ctx.AT?.profile(s,a);
   if(up&&(up.targetClass==='V'||up.targetClass==='A'))return up.vof==='A'||up.vof==='H';
   return !a.pinned&&!weaponFireBlockReason(a,G.at(s,a),sameHere);
  }).map(a=>a.id);
 }
 if((ctx.hasEVof||ctx.sniperVictim)&&ctx.friends.length){
  const sniperNet=-3+ctx.baseVisOnCell;
  for(const u of ctx.friends){
   const isSniped=!!(ctx.sniperVictim&&ctx.sniperVictim.id===u.id);
   const baseV=isSniped?(ctx.eVof!==null?Math.min(ctx.eVof,sniperNet):sniperNet):(ctx.eVof??ctx.baseVisOnCell);
   const curESnap=isSniped&&ctx.eSniper?toSnap(ctx.dedupUnits([ctx.eSniper,...ctx.eAttackers])):eSnap;
   const curEFallback=isSniped?'敵方狙擊手（S!）':ctx.eHazardMark;
   shots.push({kind:'enemy',side:'enemy',targetId:u.id,baseV,stripCover:false,isSniped,atkSnap:curESnap,fallbackLabel:curEFallback,fallbackFrom:{x:c.x,y:s.rows}});
  }
 }
 return {shots,ammoUserIds,unspottedBlocked:Boolean(ctx.unspottedE&&ctx.friends.length&&!shots.some(sh=>sh.side==='friendly'))};
}
function previewNextCombatDuel(c){
 if(!c)return null;
 const coord=G.nameAt(c);
 if(window.FOF_URBAN?.isUrban(c)){
  return {isUrban:true,coord,x:c.x,y:c.y,idx:1,total:1,side:'friendly',atkWho:coord+' 城鎮各區交戰雙方',atkIds:[],targetId:null,targetName:coord+' 城鎮區域敵我單位',targetShort:'城鎮各區交戰',breakdown:'依規則 13.8.1 城鎮近接與分區交戰結算'};
 }
 const ctx=prepareCellCombatContext(c);
 const active=(s.activeCombat?.turn===s.turn&&s.activeCombat.coord===coord&&s.activeCombat.shots?.length>0)?s.activeCombat:null;
 const rawShots=active?active.shots:buildPlannedCombatShots(c,ctx).shots;
 const shot=rawShots.find(sh=>{const t=s.units.find(u=>u.id===sh.targetId);return t&&!t.casualty;});
 if(!shot){
  return {isEmpty:true,coord,x:c.x,y:c.y,idx:1,total:1,side:'friendly',atkWho:coord,atkIds:[],targetId:null,targetName:coord,targetShort:coord,breakdown:ctx.unspottedE&&ctx.friends.length?'敵軍尚未被發現（8.5），友軍無法開火':'本牌目前無有效雙向火力檢定'};
 }
 const target=s.units.find(u=>u.id===shot.targetId);
 const atkWho=formatSnapAttackers(shot.atkSnap,shot.fallbackLabel);
 const ncmInfo=(shot.kind==='friendly'||shot.kind==='enemy')?ctx.calcNcmInfo(target,shot.baseV,shot.stripCover):null;
 const idx=active?(active.done+1):1;
 const total=active?active.total:rawShots.length;
 return {coord,x:c.x,y:c.y,idx,total,kind:shot.kind,side:shot.side,isSniped:!!shot.isSniped,atkWho,atkIds:(shot.atkSnap||[]).map(a=>a.id),targetId:target.id,targetName:coord+' '+target.name,targetShort:target.name,ncm:ncmInfo?.ncm??null,breakdown:ncmInfo?.breakdown||shot.specialDesc||''};
}
function ensureActiveCombatOnCell(c,ctx){
 const coord=G.nameAt(c);
 if(s.activeCombat?.turn===s.turn&&s.activeCombat.coord===coord&&Array.isArray(s.activeCombat.shots)){
  return s.activeCombat;
 }
 const plan=buildPlannedCombatShots(c,ctx);
 s.activeCombat={
  turn:s.turn,
  coord,
  x:c.x,
  y:c.y,
  total:plan.shots.length,
  done:0,
  ammoUserIds:plan.ammoUserIds,
  unspottedBlocked:plan.unspottedBlocked,
  summary:[],
  shots:plan.shots
 };
 return s.activeCombat;
}
function executeNextActiveShot(c,active,ctx,acc,buildSingleModal=false){
 let shot=null,target=null;
 while(active.shots.length){
  const cand=active.shots.shift();
  const t=s.units.find(u=>u.id===cand.targetId);
  if(t&&!t.casualty){shot=cand;target=t;break;}
 }
 if(!shot||!target)return false;
 active.done=(active.done||0)+1;
 const coord=G.nameAt(c);
 const atkWho=formatSnapAttackers(shot.atkSnap,shot.fallbackLabel);
 const describeHitPop=tgt=>{
  if(tgt.casualty)return {tag:'傷亡退場!',sub:''};
  if(tgt.latType==='paralyzed')return {tag:'轉癱瘓組!',sub:tgt.pinned?'並放置壓制標記':''};
  if(tgt.latType==='litter')return {tag:'轉擔架組!',sub:tgt.pinned?'並放置壓制標記':''};
  if(tgt.namedFireTeam||tgt.fireTeam)return {tag:'翻至火力組!',sub:tgt.pinned?'剩 '+tgt.steps+' 階・受壓制':'剩 '+tgt.steps+' 階'};
  return {tag:'命中! 剩 '+tgt.steps+' 階',sub:tgt.pinned?'並放置壓制標記':''};
 };
 const recordShotSnap=(side,atkSnap,fallbackLabel,fallbackFrom,tgt,outcome,fatal,wasUnpinned,detailShort,fullNote)=>{
  for(const a of (atkSnap||[]))mergeCombatRole(acc.roles,a.id,'attacker','⚔攻擊','對 '+coord+' '+tgt.name+' 發動攻擊');
  const tRole=outcome==='hit'?'hit':outcome==='pin'?'pinned':'miss';
  const tBadge=outcome==='hit'?(fatal?'💀傷亡':'💥受傷'):outcome==='pin'?'⚡受壓制':'🛡未中';
  mergeCombatRole(acc.roles,tgt.id,tRole,tBadge,fullNote||detailShort);
  const shooterIds=(atkSnap||[]).slice(0,4).map(a=>a.id);
  const fromCoord=atkSnap?.[0]?G.nameAt(atkSnap[0]):(fallbackFrom?G.nameAt(fallbackFrom):coord);
  const atkLabel=formatSnapAttackers(atkSnap,fallbackLabel);
  const line='【'+atkLabel+'】 ➔ 攻擊 ➔ 【'+coord+' '+tgt.name+'】：'+detailShort;
  const hitPop=outcome==='hit'?describeHitPop(tgt):null;
  acc.events.push({
   kind:'fire',side,shooters:shooterIds,shooter:shooterIds[0]||null,
   from:fromCoord,target:tgt.id,
   targetPiece:{id:tgt.id,name:tgt.name,art:FOF_COUNTERS.art(s,tgt),side:tgt.side},
   to:coord,outcome,fatal:!!fatal,unpinned:!!wasUnpinned,
   impactTag:outcome==='miss'?'Miss!':outcome==='pin'?'受壓制!':hitPop.tag,
   impactSub:outcome==='miss'?(wasUnpinned?'解除壓制':''):outcome==='pin'?'放置壓制標記':hitPop.sub,
   label:line
  });
  acc.records.push(line);
  return line;
 };
 if(shot.kind==='demo'){
  c.marks=c.marks.map(m=>/掩體|碉堡/.test(m)?'散兵坑 +1':m);
  const prevS=Math.max(1,target.steps||1);
  target.casualty=true;target.steps=0;target.casualtySteps=prevS;
  const msg=target.name+' 遭爆破包摧毀成為傷亡（7.13）';
  active.summary.push(msg);
  const line=recordShotSnap('friendly',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'hit',true,false,'💀 爆破包摧毀退場',msg);
  if(buildSingleModal)lastSingleShotCaption=line;
  return true;
 }
 if(shot.kind==='flame'){
  c.marks=c.marks.filter(m=>!/掩體|碉堡/.test(m));
  const msg=ctx.applyHitEffect(target,'火焰噴射器（7.14）');
  active.summary.push(msg);
  if(!target.casualty){target.covered=false;target.exposed=true;}
  const line=recordShotSnap('friendly',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'hit',!!target.casualty,false,target.casualty?'💀 火焰命中傷亡退場':'💥 火焰命中（剩 '+target.steps+' 階・失去掩蔽）',msg);
  if(buildSingleModal){
   lastDrawDuelHtml='<div class="ddb-vs"><span class="ddb-atk">⚔ 攻擊方：'+esc(atkWho)+'</span><span class="ddb-arrow">➔</span><span class="ddb-tgt">🎯 受擊方：'+esc(coord+' '+target.name)+'</span></div><div class="ddb-meta"><b>第 '+active.done+' / '+active.total+' 筆交戰檢定</b>｜火焰噴射器自動命中（7.14）</div>';
   lastSingleShotCaption=line;
  }
  return true;
 }
 const ncmInfo=ctx.calcNcmInfo(target,shot.baseV,shot.stripCover);
 const ncm=ncmInfo.ncm;
 const card=G.draw(s,1,'① 戰鬥命中檢定：【'+atkWho+'】➔ 射擊【'+coord+' '+target.name+'】（6.4'+(shot.isSniped?' / 7.15 狙擊':'')+'）')[0];
 const hitGrp=s.pendingDraws?.at(-1);
 const r=card.results[ncm+4];
 const rZh=r==='HIT'?'HIT 命中！（需再抽 1 張命中效果牌）':r==='PIN'?'PIN 壓制':'MISS 未命中';
 if(hitGrp)hitGrp.detail=ncmInfo.breakdown+' ➔ 讀左側戰鬥欄得【'+rZh+'】';
 let line='';
 if(shot.side==='friendly'){
  if(r==='HIT'){
   const msg=ctx.applyHitEffect(target,'友軍');
   active.summary.push(msg);
   line=recordShotSnap('friendly',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'hit',!!target.casualty,false,target.casualty?'💀 命中成為傷亡退場':'💥 命中受傷！（剩 '+target.steps+' 階'+(target.pinned?'・受壓制':'')+'）',msg);
  }else if(r==='PIN'){
   if(!/人海|wave/i.test(target.name))target.pinned=true;
   const msg='友軍壓制 '+target.name+'（6.4.2B，NCM '+ctx.fmtSigned(ncm)+'）';
   active.summary.push(msg);
   line=recordShotSnap('friendly',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'pin',false,false,'⚡ 受壓制！（NCM '+ctx.fmtSigned(ncm)+'）',msg);
  }else{
   const wasPin=!!target.pinned;
   const unpin=wasPin?(target.pinned=false,'，解除原壓制 6.4.2A'):'';
   const msg='友軍射擊 '+target.name+' 未命中（MISS，NCM '+ctx.fmtSigned(ncm)+unpin+'）';
   active.summary.push(msg);
   line=recordShotSnap('friendly',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'miss',false,wasPin,'🛡 未命中（NCM '+ctx.fmtSigned(ncm)+(wasPin?'・解除壓制':'')+'）',msg);
  }
 }else{
  const hitLbl=shot.isSniped?'狙擊手':'敵軍';
  if(r==='HIT'){
   const msg=ctx.applyHitEffect(target,hitLbl);
   active.summary.push(msg);
   line=recordShotSnap('enemy',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'hit',!!target.casualty,false,target.casualty?'💀 命中成為傷亡退場':'💥 命中受傷！（剩 '+target.steps+' 階'+(target.pinned?'・受壓制':'')+'）',msg);
  }else if(r==='PIN'){
   target.pinned=true;
   const msg=target.name+' 遭'+(shot.isSniped?'狙擊':'敵軍')+'壓制（6.4.2B，NCM '+ctx.fmtSigned(ncm)+'）';
   active.summary.push(msg);
   line=recordShotSnap('enemy',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'pin',false,false,'⚡ 受壓制！（NCM '+ctx.fmtSigned(ncm)+'）',msg);
  }else{
   const wasPin=!!target.pinned;
   const unpin=wasPin?(target.pinned=false,'，依 6.4.2A 解除壓制'):'';
   const msg=target.name+' 承受射擊未命中（MISS，NCM '+ctx.fmtSigned(ncm)+unpin+'）';
   active.summary.push(msg);
   line=recordShotSnap('enemy',shot.atkSnap,shot.fallbackLabel,shot.fallbackFrom,target,'miss',false,wasPin,'🛡 未命中（NCM '+ctx.fmtSigned(ncm)+(wasPin?'・解除壓制':'')+'）',msg);
  }
 }
 if(buildSingleModal){
  const stepTag='第 '+active.done+' / '+active.total+' 筆交戰檢定 · 座標 '+coord+(shot.side==='enemy'?'（規則 6.4.1 敵我同時射擊）':'');
  lastDrawDuelHtml=
   '<div class="ddb-vs">'+
    '<span class="ddb-atk">⚔ 攻擊方：'+esc(atkWho)+'</span>'+
    '<span class="ddb-arrow">➔</span>'+
    '<span class="ddb-tgt">🎯 受擊方：'+esc(coord+' '+target.name)+'</span>'+
   '</div>'+
   '<div class="ddb-meta"><b>'+esc(stepTag)+'</b>｜修正：'+esc(ncmInfo.breakdown)+'</div>';
  lastSingleShotCaption=line;
 }
 return true;
}
function finalizeActiveCombatOnCell(c,active,ctx){
 for(const uid of (active.ammoUserIds||[])){
  const u=s.units.find(x=>x.id===uid&&!x.casualty);
  if(!u||typeof u.ammo!=='number'||u.ammo<=0||u._ammoSpentTurn===s.turn)continue;
  u._ammoSpentTurn=s.turn;
  const up=ctx.AT?.profile(s,u);
  const ammoMsg=consumeAmmo(u,1);
  if(ammoMsg)active.summary.push(u.name+((up&&(up.targetClass==='V'||up.targetClass==='A'))?' 基本火力量消耗彈藥（10.3）':' 射擊消耗彈藥')+ammoMsg);
 }
 if(active.unspottedBlocked)active.summary.push('敵軍尚未被發現（8.5），友軍無法開火');
 if(c.marks.includes('電話線')){
  let cutReason='';
  if(c.marks.some(m=>/^(?:來襲|空襲)/.test(m))){
   const r2=G.draw(s,1,'④ 電話線損毀檢定：'+G.nameAt(c)+' 受砲擊／空襲檢查（4.3.4）')[0]?.rand?.[2]||2;
   const wg=s.pendingDraws?.at(-1);
   if(wg)wg.detail='讀底部隨機數 R2='+r2+' ➔ '+(r2===1?'電話線被炸斷':'電話線完好');
   if(r2===1)cutReason='受來襲砲火／空襲切斷（R2=1，4.3.4）';
  }
  if(!cutReason){
   const hasNormEnemy=G.livingUnitsAt(s,c,'enemy').some(e=>!e.pinned&&!latKind(e));
   const hasNormFriend=G.livingUnitsAt(s,c,'friendly').some(f=>!f.pinned&&!latKind(f));
   if(hasNormEnemy&&!hasNormFriend){
    const r3=G.draw(s,1,'④ 電話線損毀檢定：'+G.nameAt(c)+' 敵軍切斷檢查（4.3.4）')[0]?.rand?.[3]||3;
    const wg=s.pendingDraws?.at(-1);
    if(wg)wg.detail='讀底部隨機數 R3='+r3+' ➔ '+(r3<=2?'遭敵軍切斷':'電話線未被發現');
    if(r3<=2)cutReason='遭敵軍發現並切斷（R3='+r3+'，4.3.4）';
   }
  }
  if(cutReason){
   c.marks=c.marks.map(m=>m==='電話線'?'電話線（斷線）':m);
   active.summary.push(G.nameAt(c)+' 電話線'+cutReason+'，翻至斷線面（可依 4.2.1k 修復）');
  }
 }
 if(!(s.foughtCells||[]).includes(G.nameAt(c)))s.foughtCells=[...(s.foughtCells||[]),G.nameAt(c)];
 G.updateActivityLevel?.(s);
 G.note(s,G.nameAt(c)+' 雙方戰鬥同時結算（6.4 / 7.0）：'+(active.summary.join('；')||'本牌無有效火力。'));
 delete s.activeCombat;
}
function resolveCombatOnCell(c,acc){
 const ctx=prepareCellCombatContext(c);
 if(window.FOF_URBAN?.isUrban(c)){
  if(!(s.foughtCells||[]).includes(G.nameAt(c)))s.foughtCells=[...(s.foughtCells||[]),G.nameAt(c)];
  const recordUrban=(side,atkUnits,fallbackLabel,fallbackFrom,target,outcome,fatal,wasUnpinned,detailShort,fullNote)=>{
   for(const a of atkUnits)mergeCombatRole(acc.roles,a.id,'attacker','⚔攻擊','對 '+G.nameAt(c)+' '+target.name+' 發動攻擊');
   const tRole=outcome==='hit'?'hit':outcome==='pin'?'pinned':'miss';
   const tBadge=outcome==='hit'?(fatal?'💀傷亡':'💥受傷'):outcome==='pin'?'⚡受壓制':'🛡未中';
   mergeCombatRole(acc.roles,target.id,tRole,tBadge,fullNote||detailShort);
   const shooterIds=atkUnits.slice(0,4).map(a=>a.id);
   const fromCoord=atkUnits[0]?G.nameAt(atkUnits[0]):G.nameAt(fallbackFrom);
   const atkLabel=atkUnits.length?atkUnits.slice(0,2).map(a=>G.nameAt(a)+' '+a.name).join('、')+(atkUnits.length>2?'等 '+atkUnits.length+' 單位':''):fallbackLabel;
   const line='【'+atkLabel+'】 ➔ 攻擊 ➔ 【'+G.nameAt(c)+' '+target.name+'】：'+detailShort;
   acc.events.push({kind:'fire',side,shooters:shooterIds,shooter:shooterIds[0]||null,from:fromCoord,target:target.id,targetPiece:{id:target.id,name:target.name,art:FOF_COUNTERS.art(s,target),side:target.side},to:G.nameAt(c),outcome,fatal:!!fatal,unpinned:!!wasUnpinned,impactTag:outcome==='miss'?'Miss!':outcome==='pin'?'受壓制!':(fatal?'傷亡退場!':'命中! 剩 '+target.steps+' 階'),impactSub:outcome==='miss'?(wasUnpinned?'解除壓制':''):'',label:line});
   acc.records.push(line);
  };
  const snap=new Map([...ctx.friends,...ctx.enemies].map(u=>[u.id,{steps:u.steps,pinned:!!u.pinned,casualty:!!u.casualty}]));
  const uSum=window.FOF_URBAN.resolveUrbanCombatCell(s,c,{weaponFireBlockReason,consumeAmmo,applyHitEffect:ctx.applyHitEffect});
  for(const e of ctx.enemies){
   const b=snap.get(e.id);if(!b)continue;
   if(e.casualty||e.steps<b.steps)recordUrban('friendly',ctx.fAttackers,ctx.fHazardMark,{x:c.x,y:0},e,'hit',!!e.casualty,false,e.casualty?'💀 命中成為傷亡':'💥 命中受傷（剩 '+e.steps+' 階）','城鎮交戰命中');
   else if(e.pinned&&!b.pinned)recordUrban('friendly',ctx.fAttackers,ctx.fHazardMark,{x:c.x,y:0},e,'pin',false,false,'⚡ 遭火力壓制','城鎮交戰壓制');
   else if(ctx.fAttackers.length)recordUrban('friendly',ctx.fAttackers,ctx.fHazardMark,{x:c.x,y:0},e,'miss',false,b.pinned&&!e.pinned,'🛡 未命中','城鎮交戰未命中');
  }
  for(const u of ctx.friends){
   const b=snap.get(u.id);if(!b)continue;
   if(u.casualty||u.steps<b.steps)recordUrban('enemy',ctx.eAttackers,ctx.eHazardMark,{x:c.x,y:s.rows},u,'hit',!!u.casualty,false,u.casualty?'💀 命中成為傷亡':'💥 命中受傷（剩 '+u.steps+' 階）','城鎮交戰命中');
   else if(u.pinned&&!b.pinned)recordUrban('enemy',ctx.eAttackers,ctx.eHazardMark,{x:c.x,y:s.rows},u,'pin',false,false,'⚡ 遭敵火壓制','城鎮交戰壓制');
   else if(ctx.eAttackers.length)recordUrban('enemy',ctx.eAttackers,ctx.eHazardMark,{x:c.x,y:s.rows},u,'miss',false,b.pinned&&!u.pinned,'🛡 未命中','城鎮交戰未命中');
  }
  G.updateActivityLevel?.(s);
  G.note(s,G.nameAt(c)+' 城鎮雙方戰鬥同時結算（13.8.1）：'+(uSum.join('；')||'本牌各區域無有效火力。'));
  return;
 }
 const active=ensureActiveCombatOnCell(c,ctx);
 while(active.shots.length){
  if(!executeNextActiveShot(c,active,ctx,acc,false))break;
 }
 finalizeActiveCombatOnCell(c,active,ctx);
}
function stepCombatShotOnCell(c){
 if(window.FOF_URBAN?.isUrban(c))return resolveCombatCellsInEdit([c]);
 lastDrawDuelHtml='';lastSingleShotCaption='';
 const prevRoles=lastCombatReplay?.turn===s.turn&&lastCombatReplay.roles?lastCombatReplay.roles:[];
 const prevRecs=lastCombatReplay?.turn===s.turn&&lastCombatReplay.records?lastCombatReplay.records:[];
 const acc={events:[],records:[...prevRecs],roles:new Map(prevRoles)};
 const ctx=prepareCellCombatContext(c);
 const active=ensureActiveCombatOnCell(c,ctx);
 const fired=executeNextActiveShot(c,active,ctx,acc,true);
 const hasMoreLive=active.shots.some(sh=>{const t=s.units.find(u=>u.id===sh.targetId);return t&&!t.casualty;});
 if(!fired||!hasMoreLive){
  finalizeActiveCombatOnCell(c,active,ctx);
 }else{
  G.updateActivityLevel?.(s);
  G.note(s,lastSingleShotCaption||(G.nameAt(c)+' 完成單筆交戰檢定'));
 }
 if(acc.events.length){
  pendingMotionEvents=acc.events;
  pendingCombatMeta={combatRecords:acc.records,combatRoles:acc.roles};
 }
 focus=c;
 return true;
}
function resolveCombatCellsInEdit(cells){
 lastDrawDuelHtml='';lastSingleShotCaption='';
 const prevRoles=lastCombatReplay?.turn===s.turn&&lastCombatReplay.roles?lastCombatReplay.roles:[];
 const prevRecs=lastCombatReplay?.turn===s.turn&&lastCombatReplay.records?lastCombatReplay.records:[];
 const acc={events:[],records:[...prevRecs],roles:new Map(prevRoles)};
 for(const c of cells)resolveCombatOnCell(c,acc);
 flushBatchDrawsWithoutPopup();
 if(acc.events.length){
  pendingMotionEvents=acc.events;
  pendingCombatMeta={combatRecords:acc.records,combatRoles:acc.roles};
 }
 return true;
}
function buildUnitActionMenu(u,inDialog=false){
 if(!u||u.side!=='friendly'||u.casualty)return '';
 const AT=window.FOF_AT;
 const uc=G.at(s,u),ut=uc&&!uc.faceDown?G.terrain(uc.t):null;
 const up=AT?.profile(s,u),isVeh=!!(up&&(up.targetClass==='V'||up.targetClass==='A'));
 const inOrders=s.phase==='orders'&&!s.outcome;
 const inVeh=s.phase==='vehicles'&&!s.outcome;
 const curTier=s.phase==='orders'?nextDrawTier():null;
 const blockMove=(inOrders||inVeh)?unitBlockReason(u,'move'):null;
 const blockCover=inOrders?unitBlockReason(u,'cover'):null;
 const pools=inOrders?eligibleCommanders(u):[];
 const hasPts=pools.length>0;
 const hasRallyPts=inOrders&&eligibleCommanders(u,{actionKind:'rally'}).length>0;
 const uLk=latKind(u),uNamedFire=isNamedFireTeamFace(u);
 const canCombatAct=!u.pinned&&(!uLk||uLk==='assault'||uLk==='fire'||uLk==='named-fire');
 const coverN=attemptDrawCount(ut?.coverDraws||0,expDrawMod(u));
 const coverPotentialLeft=uc&&ut?G.coverCountAt(uc)<Number(ut.coverLimit||1):false;
 const canCover=inOrders&&!isVeh&&!blockCover&&!u.covered&&u.y>0&&(ut?.coverDraws||0)>0&&coverN>0&&coverPotentialLeft;
 const canRally=inOrders&&!!u.pinned&&hasRallyPts&&(rallyPreviewDraws(u,'rally')>0||!cellHasEnemyVof(uc));
 const engaged=uc&&G.unitsAt(s,uc).some(e=>e.side==='enemy'&&!e.casualty);
 const riders=isVeh?AT.passengers(s,u):[];
 const uPlt=unitPlatoon(u);
 const isPltHq=Boolean(uPlt&&!uNamedFire&&!uLk&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((u.name||'')+' '+(u.id||'')));
 const URB=window.FOF_URBAN,isUrbCard=!!URB?.isUrban(uc);
 if(isUrbCard)URB.ensureUnitZone(uc,u,'S');
 const fireBlock=weaponFireBlockReason(u,uc,engaged);
 const spottedOnMap=s.map.find(c=>!isUnspottedCell(c)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
 const hasAmmoSupplyHere=Boolean(u.y===0||G.unitsAt(s,uc).some(x=>x.side==='friendly'&&!x.casualty&&/co-hq|first-sgt|連指揮部|士官長|truck|jeep/i.test((x.id||'')+(x.name||'')))||uc?.marks.some(m=>/彈藥/.test(m)));
 const canResupply=typeof u.ammo==='number'&&hasAmmoSupplyHere;

 let c2Acts='',moveActs='',rallyActs='',combatActs='',vehActs='',skillActs='';
 const unavail=[];

 // --- 4.2.1 Command & Control Actions ---
 if(inOrders){
  if(s.canUrge){
   const urgeTarget=s.units.find(x=>x.id===s.canUrge.unitId&&!x.casualty);
   if(urgeTarget&&(urgeTarget.id===u.id||(friendlyHqs().some(h=>h.id===u.id)&&canHqOrderReceiver(u,urgeTarget,{hqInitiated:true})&&inComms(u,urgeTarget,s.canUrge.kind==='rally'?'urgeRally':'')))){
    const urgeKind=s.canUrge.kind==='rally'?'urgeRally':'';
    const hasUrgePts=eligibleCommanders(urgeTarget,{hqInitiated:true,actionKind:urgeKind}).length>0;
    const whoTxt=urgeTarget.id===u.id?'':'「'+urgeTarget.name+'」';
    c2Acts+=button('tableUrge','督促'+whoTxt+'重試：'+s.canUrge.label+'（再抽 1 張・1 點・4.2.1b）','tiny highlight',urgeTarget.id,!hasUrgePts);
   }
  }
  // Allow starting this HQ/Staff directly from its counter menu if it is currently pending in curTier!
  if(!s.activeCmd&&curTier&&curTier.hqs.some(h=>h.id===u.id)){
   c2Acts+=button('drawHqCmd','⚡ 立即啟動「'+u.name+'」行動時段（抽牌／領取命令點）','tiny primary',u.id);
  }
  // 4.2.1a Activate subordinate HQ / Staff directly from unit menu when Bn HQ or CO HQ impulse is active!
  if(s.activeCmd){
   const actIssuer=s.units.find(x=>x.id===s.activeCmd);
   if(actIssuer&&isBnHq(actIssuer)&&!isNamedFireTeamFace(actIssuer)&&isCoHq(u)&&!uNamedFire&&!s.coActivatedByBn&&!(s.activatedHqs||[]).includes(u.id)){
    const bnUsable=Math.min(Number(s.tracks[actIssuer.id]||0),Math.max(0,hqSpendCap()-Number(s.hqSpentTurn?.[actIssuer.id]||0)));
    c2Acts+=button('activateSubHq','⚡ 由營指揮部啟動連指揮部（1 點・於 3.3.1b 抽鋼盔牌決定行動點數・4.2.1a）','tiny primary',u.id,bnUsable<1||!inComms(actIssuer,u));
   }else if(actIssuer&&isCoHq(actIssuer)&&!isNamedFireTeamFace(actIssuer)&&s.coWasActivatedTurn!==false&&hqTier(u)>=2&&!uNamedFire&&!s.hqActivatedByCo?.[u.id]&&!(s.activatedHqs||[]).includes(u.id)){
    const coUsable=Math.min(Number(s.tracks[actIssuer.id]||0),Math.max(0,hqSpendCap()-Number(s.hqSpentTurn?.[actIssuer.id]||0)));
    c2Acts+=button('activateSubHq','⚡ 由連指揮部啟動此'+(isCoStaff(u)?'幕僚':'排指揮部')+'（耗連部 1 點・標記留頂列翻至可用命令面獲行動資格・4.2.1a）','tiny primary',u.id,coUsable<1||!inComms(actIssuer,u));
   }
  }
  // 4.2.1i Activate Vehicle or Unpinned AT-capable Infantry
  if(!u.embarkedOn&&!u.atActivated&&(isVeh||(!u.pinned&&AT?.isAtCapable(s,u)&&!uNamedFire&&(!uLk||uLk==='assault'||uLk==='fire')))){
   c2Acts+=button('tableAtActivate','啟動車輛／反戰車（1 點・4.2.1i / 10.4）','tiny primary',u.id,!hasPts);
  }
  if(!isVeh){
   const coPts=eligibleCommanders(u,{coOnly:true,hqInitiated:true}).length>0;
   const isRunnerUnit=Boolean(u.isRunner||/^runner\d*$/i.test(u.id||''));
   // 4.2.1g Dispatch Runner from CO HQ box (4.2.5: C2 actions on CO HQ are NOT blocked by Pinned!)
   if(isCoHq(u)&&!uNamedFire&&(s.coRunners||0)>0&&friendlyHqs().some(sub=>hqTier(sub)>=2&&!isNamedFireTeamFace(sub))){
    c2Acts+=button('tableDispatchRunner','派遣傳令兵（庫存 '+s.coRunners+'・1 點・4.2.1g）','tiny secondary',u.id,!coPts);
   }
   // 4.2.1h Disband Runner (either on-map normal Runner OR from CO HQ equipment box s.coRunners > 0 into same-card/zone normal unit!)
   if(isRunnerUnit&&!u.pinned){
    const coHere=s.units.find(c=>isCoHq(c)&&!c.casualty&&c.x===u.x&&c.y===u.y&&Boolean(c.covered)===Boolean(u.covered));
    const recvUnit=coHere&&uc?G.unitsAt(s,uc).find(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!latKind(x)&&x.id!==u.id&&x.id!==coHere.id&&Boolean(x.covered)===Boolean(coHere.covered)&&((x.steps||1)<(((s.company||[]).find(m=>m.id===x.rosterId)?.max)||x.max||3))):null;
    if(coHere&&recvUnit)c2Acts+=button('tableDisbandRunner','解編傳令兵併入 '+recvUnit.name+'（1 點・4.2.1h）','tiny secondary',u.id,!coPts);
   }else if((s.coRunners||0)>0&&!isRunnerUnit){
    const coHere=isCoHq(u)?u:s.units.find(c=>isCoHq(c)&&!c.casualty&&!isNamedFireTeamFace(c)&&c.x===u.x&&c.y===u.y&&Boolean(c.covered)===Boolean(u.covered));
    const recvUnit=coHere&&uc?(isCoHq(u)
     ? G.unitsAt(s,uc).find(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!latKind(x)&&x.id!==coHere.id&&Boolean(x.covered)===Boolean(coHere.covered)&&((x.steps||1)<(((s.company||[]).find(m=>m.id===x.rosterId)?.max)||x.max||3)))
     : (!u.pinned&&!uLk&&((u.steps||1)<(((s.company||[]).find(m=>m.id===u.rosterId)?.max)||u.max||3))?u:null)):null;
    if(coHere&&recvUnit){
     const boxCoPts=eligibleCommanders(coHere,{coOnly:true,hqInitiated:true}).length>0;
     c2Acts+=button('tableDisbandRunner','解編連部格傳令兵併入 '+recvUnit.name+'（1 點・4.2.1h）','tiny secondary','box|'+recvUnit.id,!boxCoPts);
    }
   }
   // 4.2.1j Switch Radio / Phone to another net (4.2.5: NOT restricted by Pinned; no Footnote 1 so General Initiative allowed!)
   const canSwitchToCoNet=Boolean(s.coCommsLost&&!isCoHq(u)&&(hasRadio(u)||u.radio)&&!u.commsLost&&(!uLk||uLk==='named-fire'));
   if((u.commsLost||(isCoHq(u)&&s.coCommsLost)||canSwitchToCoNet)&&(!uLk||uLk==='named-fire')){
    c2Acts+=button('tableSwitchNet',(canSwitchToCoNet&&!u.commsLost?'將通信器材切換支援連／營戰術網':'切換備用通信網恢復通訊')+'（1 點・4.2.1j）','tiny primary',u.id,!hasPts);
   }
   // 4.2.1l Designate New TCM (Executor is HQ itself, NOT restricted by Pinned per 4.2.5!)
   if(u.y>0&&!uNamedFire&&(isCoHq(u)||isCoStaff(u)||(isSinglePlatoonMission()&&isPltHq))){
    const tcmPts=eligibleCommanders(u,{hqInitiated:true}).length>0;
    if(!uc.marks.includes('傷亡收集點'))c2Acts+=button('tableDesignateTcm','指定傷亡收集點 CCP（1 點・4.2.1l）','tiny secondary',u.id+'|ccp',!tcmPts);
    if(!uc.marks.includes('校射目標'))c2Acts+=button('tableDesignateTcm','指定登錄目標 TRP（1 點・4.2.1l）','tiny secondary',u.id+'|trp',!tcmPts);
   }
   if(!u.pinned){
    // 4.2.1f Create Runner (Normal unit OR unpinned Assault / Fire Team)
    if(!isRunnerUnit&&!isCoHq(u)&&!isBnHq(u)&&(!uLk||uLk==='assault'||uLk==='fire'||uLk==='named-fire')&&totalRunnersInPlay()<2&&s.units.some(c=>isCoHq(c)&&!c.casualty)){
     c2Acts+=button('tableCreateRunner','編組傳令兵（減 1 階入連部格・1 點・4.2.1f）','tiny secondary',u.id,!coPts);
    }
    // 4.2.1d & 4.2.1e Reconstitute Platoon HQ / Company HQ (strictly filtered to eligible units & initiators!)
    const deadHqsForU=eligibleReconstituteDeadHqs(u);
    if(deadHqsForU.length){
     const hasRecHqPts=deadHqsForU.some(dh=>eligibleCommanders(u,{hqInitiated:true,filterHq:filterHqForDeadHq(dh)}).length>0);
     const recTitle=deadHqsForU.length===1?('戰地重組「'+deadHqsForU[0].name+'」（1 點・自動・'+(isCoHq(deadHqsForU[0])?'4.2.1e':'4.2.1d')+'）'):'戰地重組陣亡／失能指揮部（'+deadHqsForU.length+' 項可選・1 點・4.2.1d–e）';
     c2Acts+=button('tableReconstituteHq',recTitle,'tiny highlight',u.id,!hasRecHqPts);
    }
    // 4.2.1k Repair Cut Phone Wire (Normal unit on card with cut wire; HQ impulse requires same-card HQ/Staff, General Init allowed!)
    if(uc?.marks.includes('電話線（斷線）')&&!uLk){
     const wireOpts=s.activeCmd==='general'?{}:{filterHq:hq=>hq.x===u.x&&hq.y===u.y};
     const wirePts=eligibleCommanders(u,wireOpts).length>0;
     c2Acts+=button('tableRepairWire','修復切斷的電話線（1 點・4.2.1k）','tiny primary',u.id,!wirePts);
    }
    // 4.2.1c Discharge Pyrotechnics (Normal unit OR unpinned Assault / Fire / Named-Fire Team!)
    if(u.y>0&&(!uLk||uLk==='assault'||uLk==='fire'||uLk==='named-fire')&&s.pyroPlan){
     const availPyro=Object.entries(s.pyroPlan).filter(([col,dir])=>dir&&dir!=='none'&&!s.pyroFired?.[col]);
     if(availPyro.length)c2Acts+=button('tableFirePyroSignal','施放預設信號煙火（1 點・4.2.1c / 4.4.1）','tiny secondary',u.id,!hasPts);
    }
    if(u.y>0&&canCombatAct){
     if(isUrbCard){
      const sTargets=URB.legalGrenadeOrPyroTargets(s,u,true);
      if(sTargets.length)c2Acts+=button('tableUrbanSmoke','城鎮投擲煙霧／白磷（1 點・4.2.1c / 13.9）','tiny secondary',u.id,!hasPts);
     }else{
      c2Acts+=button('tableSmoke','施放煙霧／白磷／CS 遮蔽（1 點・4.2.1c / 4.4.3）','tiny secondary',u.id,!hasPts);
     }
     if(G.lightVis(s)>=1)c2Acts+=button('tableIllum','發射照明彈（1 點・4.2.1c / 4.4.2）','tiny primary',u.id,!hasPts);
     if(s.planes?.length){
      const kHere=G.nameAt(uc);
      if(ut&&window.FOF_CAMPAIGN_AIR?.isLandable(ut)&&!(s.landing||[]).includes(kHere)&&!uNamedFire&&(isCoHq(u)||isCoStaff(u)||(isSinglePlatoonMission()&&isPltHq))){
       const lzPts=eligibleCommanders(u,{hqInitiated:true}).length>0;
       c2Acts+=button('tableDesignateLz','指定本牌為著陸區 LZ（1 點・4.2.1l / 11.1.3）','tiny secondary',u.id,!lzPts);
      }
      if((s.landing||[]).includes(kHere)&&!window.FOF_CAMPAIGN_AIR?.hasColoredSmoke(uc)){
       c2Acts+=button('tableSignalSmoke','施放彩色煙霧標示 LZ（1 點・4.2.1c / 11.1.3）','tiny secondary',u.id,!hasPts);
      }
      if(/連指揮部|CO HQ/i.test((u.name||'')+(u.id||''))&&s.planes.some(p=>!p.destroyed&&!p.grounded&&p.arrival<=s.turn&&(p.stage===4||(p.stage===0&&!p.planned)))){
       c2Acts+=button('tableActivatePzHeli','啟動接載區直升機支援（1 點・11.1.1）','tiny primary',u.id,!hasPts);
      }
     }
    }
   }
  }
 }

 // --- 4.2.2 Movement Actions ---
 if(inOrders&&!isVeh){
  const legalAdj=s.map.filter(c=>canMoveToCell(u,c));
  const canMoveSingle=!blockMove&&!curTier&&legalAdj.length>0;
  if(mode==='move'&&selected===u.id&&!inDialog){
   moveActs+=button('cancelMoveMode','取消移動選牌（目前已標示金色虛線目的牌）','tiny highlight',u.id);
  }else{
   moveActs+=button('moveMode','移至相鄰牌（1 點・4.2.2a）','tiny primary',u.id,!canMoveSingle);
  }
  if(!canMoveSingle){
   unavail.push('4.2.2a 移至相鄰牌：'+(curTier?'請先完成本回合指揮抽牌（3.3）':blockMove||'相鄰地形牌目前無合法移動目的地'));
  }
  // 4.2.2b Platoon Move & 4.2.2d Platoon Infiltrate (Platoon HQ can order even if HQ itself is already exposed, as long as unexposed platoon members exist on card!)
  const pltHqHere=isPltHq?u:(uPlt&&!uLk&&!u.pinned&&!u.exposed?G.unitsAt(s,uc).find(h=>h.side==='friendly'&&!h.casualty&&!h.pinned&&!isNamedFireTeamFace(h)&&!latKind(h)&&unitPlatoon(h)===uPlt&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((h.name||'')+' '+(h.id||''))):null);
  if(pltHqHere&&!pltHqHere.pinned){
   const pltMovers=G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!x.exposed&&!latKind(x)&&!FOF_COUNTERS.isVehicle(s,x)&&!AT?.isImmobileGun(s,x)&&unitPlatoon(x)===unitPlatoon(pltHqHere)&&(x.id===pltHqHere.id||inComms(pltHqHere,x)));
   const refMover=pltMovers[0];
   const pltAdj=refMover?s.map.filter(c=>canMoveToCell(refMover,c)):[];
   if(pltMovers.length>0&&pltAdj.length>0){
    const hasPltPts2=eligibleCommanders(pltHqHere,{cost:2,platoonOnly:true}).length>0;
    const prefix=pltHqHere.id===u.id?'':'由'+pltHqHere.name+'下令：';
    moveActs+=button('tablePlatoonMove',prefix+'全排移至鄰牌（'+pltMovers.length+' 單位・2 點・4.2.2b）','tiny primary',pltHqHere.id,!hasPltPts2||!!curTier);
    const infMovers=pltMovers.filter(x=>!hasHeavyVofOrTripod(x)&&attemptDrawCount(2,expDrawMod(x))>0);
    const hasInfilVof=infMovers.length>0&&(cellHasEnemyVof(uc)||pltAdj.some(c=>c.y>0&&cellHasEnemyVof(c)));
    if(hasInfilVof)moveActs+=button('tablePlatoonInfiltrate',prefix+'全排嘗試滲透鄰牌（2 點・4.2.2d）','tiny secondary',pltHqHere.id,!hasPltPts2||!!curTier);
   }
  }
  if(!u.pinned&&!u.exposed&&!hasHeavyVofOrTripod(u)&&!AT?.isImmobileGun(s,u)&&uLk!=='paralyzed'){
   const infilN=attemptDrawCount(2,expDrawMod(u));
   const infilCands=infilN>0?s.map.filter(c=>c.y>0&&canMoveToCell(u,c)&&(cellHasEnemyVof(uc)||cellHasEnemyVof(c))):[];
   if(infilCands.length)moveActs+=button('tableInfiltrate','嘗試滲透至鄰牌（1 點・抽 '+infilN+' 張・4.2.2c）','tiny secondary',u.id,!hasPts);
   else unavail.push('4.2.2c 嘗試滲透至鄰牌：起始牌或相鄰目的牌至少須有一張具火力量標記（5.1.4）');
  }
  if(canCover)moveActs+=button('tableCover','尋找掩蔽（1 點・抽 '+coverN+' 張・4.2.2e / 5.3）','tiny secondary',u.id,!hasPts);
  else unavail.push('4.2.2e 嘗試尋找掩蔽：'+(u.y===0?'位於集結區（2.5）不可尋找掩蔽':u.covered?'單位已處於掩蔽標記下（5.1.1）':!coverPotentialLeft?'本牌掩蔽潛力已達上限（5.3）':blockCover||'經驗修正後抽牌數為 0'));
  if(u.y>0&&!isUrbCard&&canCombatAct&&!u.covered&&!AT?.isImmobileGun(s,u)&&!uLk){
   moveActs+=button('tableDigIn','挖掘散兵坑（1 點・5.3.2）','tiny secondary',u.id,!hasPts);
  }
  if(!isUrbCard&&u.y>0&&uLk!=='paralyzed'&&!AT?.isImmobileGun(s,u)&&(u.covered||uc?.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|塔樓|^殘骸/.test(m)))){
   const hasIntraPts=eligibleCommanders(u,{actionKind:'intraCover'}).length>0;
   moveActs+=button('tableIntraCover',(u.covered?'離開掩蔽':'進入既有掩蔽')+'（牌內移動・1 點・4.2.2f / 5.1.1）','tiny secondary',u.id,!hasIntraPts);
   const hasUpperMk=uc.marks.some(m=>/上層掩蔽|教堂塔樓|塔樓/.test(m));
   if(hasUpperMk&&!u.upperStory){
    moveActs+=button('tableEnterUpper','移入上層掩蔽／塔樓（+1 高度・1 點・5.2.2B）','tiny secondary',u.id,!hasIntraPts);
   }
   const intraInfN=attemptDrawCount(2,expDrawMod(u));
   if(!u.pinned&&!u.exposed&&!hasHeavyVofOrTripod(u)&&cellHasEnemyVof(uc)&&intraInfN>0){
    moveActs+=button('tableIntraInfiltrate','嘗試牌內滲透'+(u.covered?'離開':'進入')+'掩蔽（1 點・抽 '+intraInfN+' 張・4.2.2g / 5.1.4）','tiny secondary',u.id,!hasPts);
   }
  }else if(!isUrbCard&&u.y>0){
   unavail.push('4.2.2f 牌內移動：本牌目前尚無既有掩蔽標記可供進出');
  }
  if(isUrbCard&&u.y>0&&u.urbanStoppedTurn!==s.turn&&uLk!=='paralyzed'&&!AT?.isImmobileGun(s,u)){
   const hasUrbIntraPts=eligibleCommanders(u,{actionKind:'urbanIntra'}).length>0;
   moveActs+=button('tableUrbanIntra','城鎮牌內移動（1 點・4.2.2f / 13.2）','tiny primary',u.id,!hasUrbIntraPts);
  }
  // 4.2.2h Pick up, Load, Unload, Embark (Normal units + unpinned Assault/Fire/Litter Teams; NOT Pinned or Paralyzed!)
  if(!u.pinned&&uLk!=='paralyzed'){
   if(uc?.marks.includes('遺落通信機')){
    moveActs+=button('tablePickupComms','拾取遺落通信機（1 點・4.2.2h）','tiny secondary',u.id,!hasPts);
   }
   const mapCasHere=uc?G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&x.casualty&&!x.vehicleLoss&&!x.evacuated):[];
   if(mapCasHere.length>0&&(Number(u.carryingCasualties||0)<unitCarryCapacity(u))&&!u.carriedAmmo){
    moveActs+=button('tablePickupCasualty','拾取本牌友軍傷亡（攜帶 '+Number(u.carryingCasualties||0)+'/'+unitCarryCapacity(u)+'・1 點・4.2.2h）','tiny secondary',u.id,!hasPts);
   }
   if(!u.embarkedOn&&canResupply&&(u.ammo<maxAmmoFor(u)||/彈藥耗盡/.test(u.condition||''))){
    moveActs+=button('tableResupply','補充武器彈藥（目前 '+u.ammo+'/'+maxAmmoFor(u)+'・1 點・4.2.2h / 7.18.3）','tiny primary',u.id,!hasPts);
   }
   if(!u.embarkedOn&&typeof u.ammo!=='number'&&hasAmmoSupplyHere&&!u.carriedAmmo&&Number(u.carryingCasualties||0)===0){
    moveActs+=button('tableCarryAmmo','領取／拾取彈藥補給攜行（1 點・4.2.2h / 5.1.6）','tiny secondary',u.id,!hasPts);
   }
   const carrierAlly=uc?G.unitsAt(s,uc).find(x=>x.side==='friendly'&&!x.casualty&&x.id!==u.id&&(Number(x.carryingCasualties||0)>0||x.carriedAmmo||x.carrying)):null;
   if(carrierAlly&&((Number(carrierAlly.carryingCasualties||0)>0&&!u.carriedAmmo&&Number(u.carryingCasualties||0)<unitCarryCapacity(u))||(carrierAlly.carriedAmmo&&!u.carriedAmmo&&Number(u.carryingCasualties||0)===0)||(carrierAlly.carrying&&!u.carrying))){
    moveActs+=button('tableTakeFromUnit','從「'+carrierAlly.name+'」接手傷亡／補給（1 點・4.2.2h）','tiny secondary',u.id+'|'+carrierAlly.id,!hasPts);
   }
   const vehHere=uc&&AT?G.unitsAt(s,uc).find(v=>v.side==='friendly'&&!v.casualty&&AT.isVehicleOrAircraft(s,v)&&((AT.profile(s,v)?.cap||0)-AT.passengerSteps(s,v))>=(u.steps||1)):null;
   if(vehHere&&!u.embarkedOn){
    moveActs+=button('tableBoardSelf','登上「'+vehHere.name+'」（1 點・4.2.2h / 10.2.1）','tiny primary',u.id+'|'+vehHere.id,!hasPts);
   }
  }
 }
 if(inOrders&&isVeh&&(up?.cap||0)>0){
  const usedSteps=AT.passengerSteps(s,u)+Number(u.carryingCasualties||0);
  const boardable=uc?G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&x.id!==u.id&&!x.embarkedOn&&!x.vehicleLoss&&!x.evacuated&&!AT.isVehicleOrAircraft(s,x)&&(x.casualty?1:(x.steps||1))<=(up.cap-usedSteps)):[];
  if(boardable.length)moveActs+=button('tableEmbark','搭載同牌步兵／傷患（1 點・容量 '+usedSteps+'/'+up.cap+'・4.2.2h / 10.2.1）','tiny secondary',u.id,!hasPts);
 }
 if(!s.outcome&&(Number(u.carryingCasualties||0)>0||u.carrying||u.carriedAmmo)){
  moveActs+=button('tableDropLoad','免費放下載荷（0 點・不暴露・5.1.6B）','tiny primary',u.id);
 }

 // --- 4.2.3 Rally Actions ---
 if(inOrders&&isVeh&&u.pinned){
  if(canRally)rallyActs+=button('tableRally','嘗試移除車輛壓制（1 點・4.2.3a）','tiny primary',u.id,!hasRallyPts);
 }
 if(inOrders&&!isVeh){
  if(u.pinned){
   if(canRally)rallyActs+=button('tableRally','嘗試移除壓制（1 點・4.2.3a）','tiny primary',u.id,!hasRallyPts);
   else unavail.push('4.2.3a 嘗試移除壓制：目前無通訊內可用指揮點或抽牌數為 0');
  }else{
   unavail.push('4.2.3a 嘗試移除壓制：單位目前未受壓制');
   if(hasNamedFireReverse(u)&&!uNamedFire){
    rallyActs+=button('tableFlipFireTeam','翻至具名火力組面（1 點・自動・1.2.3 / 4.2.3j）','tiny secondary',u.id,!hasPts);
   }
   if(uNamedFire&&!/彈藥耗盡/.test(u.condition||'')&&(rallyPreviewDraws(u)>0||!cellHasEnemyVof(uc))){
    rallyActs+=button('tableFlipNormal','重整翻回正常面（1 點・1.2.3 / 4.2.3f）','tiny primary',u.id,!hasPts);
   }
   const canLatRally=rallyPreviewDraws(u)>0||!cellHasEnemyVof(uc);
   if(uLk==='paralyzed'&&canLatRally)rallyActs+=button('tableConvertLat','重整轉為擔架組（1 點・1.2.6 / 4.2.3b）','tiny primary',u.id,!hasPts);
   else if(uLk==='litter'&&canLatRally)rallyActs+=button('tableConvertLat','重整轉為火力組（1 點・1.2.6 / 4.2.3c）','tiny primary',u.id,!hasPts);
   else if(uLk==='fire'&&canLatRally)rallyActs+=button('tableConvertLat','重整轉為突擊組（1 點・1.2.6 / 4.2.3d）','tiny primary',u.id,!hasPts);
   else if(uLk==='assault')rallyActs+=button('tableConvertLat','轉換為火力組（1 點・自動・1.2.6 / 4.2.3e）','tiny secondary',u.id,!hasPts);
   // 4.2.3g Detach a Team: 3–4 step Squad OR 2-step Weapon Team -> choose Assault Team or Fire Team!
   const isDetachable=!uLk&&(((u.steps||1)>=3)||((u.steps||1)===2&&isWeaponTeamUnit(u)));
   if(isDetachable){
    rallyActs+=button('tableDetachTeam','分出 1 階突擊組（1 點・自動・4.2.3g）','tiny secondary',u.id+'|assault',!hasPts)+
               button('tableDetachTeam','分出 1 階火力組（1 點・自動・4.2.3g）','tiny secondary',u.id+'|fire',!hasPts);
   }
   // 4.2.3h Bolster a Squad: shown on BOTH 2–3 step Squad AND same-card unpinned generic Fire/Assault Team!
   const uMax=((s.company||[]).find(m=>m.id===u.rosterId)?.max)||u.max||3;
   if(!uLk&&/班|sq|katusa|eng/i.test((u.name||'')+(u.id||''))&&(u.steps||1)>=2&&(u.steps||1)<uMax&&uc&&G.unitsAt(s,uc).some(t=>t.side==='friendly'&&!t.casualty&&t.id!==u.id&&!t.pinned&&isGenericLat(t)&&(latKind(t)==='fire'||latKind(t)==='assault'))){
    rallyActs+=button('tableAbsorbTeam','補充步兵班（合併同牌小組・1 點・4.2.3h）','tiny primary',u.id,!hasPts);
   }else if(isGenericLat(u)&&(uLk==='fire'||uLk==='assault')&&uc){
    const targetSq=G.unitsAt(s,uc).find(sq=>sq.side==='friendly'&&!sq.casualty&&!sq.pinned&&!latKind(sq)&&/班|sq|katusa|eng/i.test((sq.name||'')+(sq.id||''))&&(sq.steps||1)>=2&&(sq.steps||1)<(((s.company||[]).find(m=>m.id===sq.rosterId)?.max)||sq.max||3));
    if(targetSq)rallyActs+=button('tableAbsorbTeam','併入補充「'+targetSq.name+'」（1 點・4.2.3h）','tiny primary',targetSq.id+'|'+u.id,!hasPts);
   }
   if(isGenericLat(u)&&(uLk==='fire'||uLk==='assault')&&uc&&G.unitsAt(s,uc).filter(t=>t.side==='friendly'&&!t.casualty&&!t.pinned&&isGenericLat(t)&&(latKind(t)==='fire'||latKind(t)==='assault')).length>=2&&s.units.some(d=>d.side==='friendly'&&d.casualty&&!d.latType&&/班|sq|katusa|eng/i.test((d.name||'')+(d.id||'')))){
    const hasRecSqPts=eligibleCommanders(u,{hqInitiated:true}).length>0&&rallyPreviewDraws(u,'rally',{hqInitiated:true})>0;
    rallyActs+=button('tableReconstituteSquad','嘗試重組步兵班（合併同牌小組・1 點・4.2.3i）','tiny primary',u.id,!hasRecSqPts);
   }
  }
 }

 // --- 4.2.4 Combat Actions ---
 if(inOrders&&!isVeh){
  if(u.y===0){
   unavail.push('4.2.4 戰鬥行動（發現／集中火力／榴彈／呼叫火力／停火／轉火）：單位位於集結區（2.5），須先移入第 1 列以上地形牌才可執行戰鬥與觀測行動');
  }else if(!canCombatAct){
   unavail.push('4.2.4 戰鬥行動：受壓制單位、癱瘓組與擔架組不可執行戰鬥行動（4.2.5）');
  }else{
   // 4.2.4a Attempt to Spot Enemy Units
   const unspottedCands=s.map.filter(c=>isUnspottedCell(c)&&canObserveCell(u,c));
   if(unspottedCands.length){
    const bestDraws=spotDrawCount(u,unspottedCands[0],bestSpotEnemyOnCell(u,unspottedCands[0]));
    combatActs+=button('tableSpot','嘗試發現敵軍（'+(unspottedCands.length>1?unspottedCands.length+' 處可選':'抽 '+bestDraws+' 張・'+G.nameAt(unspottedCands[0]))+'・1 點・4.2.4a / 8.5）','tiny primary',u.id,!hasPts);
   }else unavail.push('4.2.4a 嘗試發現敵軍：視線內目前沒有「未發現」狀態的敵軍');
   // 4.2.4d, e, f, g, h (Grenade, Demo Toss / Place, Flamethrower, Platoon Grenade)
   if(isUrbCard){
    if(isEngineerOrDemo(u)&&(URB.isStreetZone(u.urbanZone)||u.urbanZone==='CY')&&attemptDrawCount(2,expDrawMod(u))>0){
     combatActs+=button('tableUrbanBreachDemo','爆破筒開闢突破口（1 點・4.2.4e / 13.6.1）','tiny primary',u.id,!hasPts);
    }
    const gTargets=attemptDrawCount(2,expDrawMod(u))>0?URB.legalGrenadeOrPyroTargets(s,u,false):[];
    if(gTargets.length)combatActs+=button('tableUrbanGrenade','城鎮手榴彈攻擊（1 點・4.2.4d / 13.9）','tiny primary',u.id,!hasPts);
    if(isFlameUnit(u)&&!(typeof u.ammo==='number'&&u.ammo<1)&&!URB.isBuildingZone(u.urbanZone)&&!isUnspottedCell(uc)&&G.unitsAt(s,uc).some(e=>e.side==='enemy'&&!e.casualty&&URB.isBuildingZone(e.urbanZone))){
     combatActs+=button('tableUrbanFlame','火焰噴射器攻堅建築（1 點・4.2.4g / 7.14）','tiny primary',u.id,!hasPts);
    }
   }else{
    const uProf=G.unitFireProfile?.(s,u);
    const rangedGrenTargets=(uProf?.hasGrenade&&!uNamedFire&&!engaged&&!fireBlock&&uc?.y>0&&!(typeof u.ammo==='number'&&u.ammo<1))
     ? s.map.filter(c=>c.y>0&&!G.same(uc,c)&&!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))<=Math.max(1,uProf.maxRange||1)&&canObserveCell(u,c))
     : [];
    if(((engaged&&!isUnspottedCell(uc))||rangedGrenTargets.length>0)&&attemptDrawCount(2,expDrawMod(u))>0){
     combatActs+=button('tableGrenade',(engaged?'同牌':'遠距（最遠 '+Math.max(1,uProf?.maxRange||1)+' 格）')+'嘗試榴彈攻擊（1 點・4.2.4d / 7.10）','tiny primary',u.id,!hasPts);
    }else unavail.push('4.2.4d 榴彈攻擊：射程與視線內尚無已發現敵軍（或非榴彈 G! 武器對跨牌目標）');
    const hasDemoTarget=(engaged&&!isUnspottedCell(uc))||uc?.marks.some(m=>/地雷|雷區|鐵絲網|路障/.test(m));
    if(!uLk&&isEngineerOrDemo(u)&&hasDemoTarget){
     const demoUnderVof=cellHasEnemyVof(uc);
     if(!demoUnderVof){
      combatActs+=button('tableDemo','放置爆破筒（無火力量自動・1 點・4.2.4f / 7.13）','tiny primary',u.id,!hasPts);
     }else if(attemptDrawCount(2,expDrawMod(u))>0){
      combatActs+=button('tableDemo','嘗試投擲爆破筒（抽 '+attemptDrawCount(2,expDrawMod(u))+' 張・1 點・4.2.4e / 7.13）','tiny primary',u.id,!hasPts);
     }
    }
    if(!uLk&&isFlameUnit(u)&&!(typeof u.ammo==='number'&&u.ammo<1)&&engaged&&!isUnspottedCell(uc)){
     combatActs+=button('tableFlame','火焰噴射器攻擊（自動・1 點・4.2.4g / 7.14）','tiny primary',u.id,!hasPts);
    }
   }
   // 4.2.4h Platoon Grenade Attack (Platoon HQ orders all normal units of its platoon on same card!)
   if(isPltHq&&engaged&&!isUnspottedCell(uc)){
    const pltThrowers=G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!latKind(x)&&unitPlatoon(x)===uPlt&&(x.id===u.id||inComms(u,x))&&attemptDrawCount(2,expDrawMod(x))>0);
    if(pltThrowers.length){
     const pltPts2=eligibleCommanders(u,{cost:2,platoonOnly:true}).length>0;
     combatActs+=button('tablePlatoonGrenade','全排嘗試榴彈攻擊（'+pltThrowers.length+' 單位・2 點・4.2.4h）','tiny secondary',u.id,!pltPts2);
    }
   }
   if(!uLk&&isRclOrRocket(u)&&!fireBlock&&!(typeof u.ammo==='number'&&u.ammo<1)&&s.map.some(c=>URB?.isUrban(c)&&(c.urban.barricaded||c.urban.kind==='compound')&&(G.same(uc,c)||G.near(uc,c)))){
    combatActs+=button('tableUrbanBreachHeavy','重武器破障開突破口（1 點・13.6.2）','tiny secondary',u.id,!hasPts);
   }
   const uProf2=G.unitFireProfile?.(s,u);
   const curFriendlyPdfs=(uc?.pdfs||[]).filter(p=>p.side==='friendly');
   if(curFriendlyPdfs.length){
    const pdfNotes=curFriendlyPdfs.map(p=>{
     const tc=G.coordCell?.(s,p.to);
     return '→ '+p.to+(tc?.marks.includes('交叉火力')?'（⚡已形成交叉火力 −1）':'');
    }).join('、');
    combatActs+='<p class="hint" style="margin:4px 0 6px;color:#7f1d1d"><b>🎯 本牌主要射向（PDF）</b>：'+esc(pdfNotes)+'</p>';
   }
   if(!fireBlock){
    combatActs+=button('tableVof','遠程射擊／主要射向 PDF 與交叉火網（0 點自動・6.1）','tiny secondary',u.id,false);
   }
   // 4.2.4k Cease Fire & 4.2.4l Shift Fire: ANY unit exerting VOF on this card (or HQ/Staff on a card with firing units), regardless of chain of command!
   const cardShooters=G.livingUnitsAt(s,uc,'friendly').map(fu=>({fu,prof:G.unitFireProfile?.(s,fu)})).filter(({fu,prof})=>prof&&prof.hasBasicVof&&!weaponFireBlockReason(fu,uc,engaged));
   const isCardExertingVof=curFriendlyPdfs.length>0||(engaged&&cardShooters.length>0);
   if((!fireBlock&&uProf2?.hasBasicVof)||((friendlyHqs().some(h=>h.id===u.id)||curFriendlyPdfs.length>0)&&cardShooters.length>0)){
    const hasIgnoreChainPts=eligibleCommanders(u,{ignoreChain:true}).length>0;
    const maxSR=Math.max(1,...cardShooters.map(x=>x.prof.maxRange),uProf2?.maxRange||1);
    const activeIssuer=s.activeCmd&&s.activeCmd!=='general'?s.units.find(x=>x.id===s.activeCmd):u;
    const hasShiftCand=s.map.some(c=>{
     if(c.y===0||c.faceDown||G.same(uc,c)||isUnspottedCell(c))return false;
     const dx=c.x-uc.x,dy=c.y-uc.y,dist=Math.max(Math.abs(dx),Math.abs(dy));
     if((dx!==0&&dy!==0&&Math.abs(dx)!==Math.abs(dy))||dist>maxSR)return false;
     const inOrdererLos=activeIssuer?canObserveCell(activeIssuer,c):canObserveCell(u,c);
     return inOrdererLos&&cardShooters.some(({fu,prof})=>dist>=prof.minRange&&dist<=prof.maxRange&&G.canSeeInVis(s,uc,c,fu));
    });
    combatActs+=button('tableShiftFire','轉移射擊方向（1 點・最遠 '+maxSR+' 格・4.2.4l）','tiny secondary',u.id,!hasIgnoreChainPts||!hasShiftCand);
    combatActs+=button('tableCeaseFire','停止射擊（1 點・4.2.4k）','tiny secondary',u.id,!hasIgnoreChainPts||!isCardExertingVof);
   }else if(fireBlock){
    unavail.push('4.2.4b/k/l 射擊與轉移火力：'+fireBlock);
   }
   // 4.2.4b Attempt to Concentrate Fire (S / A / A/S / H firepower unit exerting VOF on card with spotted enemy)
   const hasSashVof=Boolean(uProf2?.hasBasicVof&&['S','A','A/S','H'].includes(uProf2.fire));
   const concTargets=(!fireBlock&&hasSashVof&&!(typeof u.ammo==='number'&&u.ammo<2))
    ? s.map.filter(c=>c.y>0&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))>=uProf2.minRange&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))<=uProf2.maxRange&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty))
    : [];
   if(!fireBlock&&concTargets.length>0&&attemptDrawCount(2+(isTripodMG(u)?1:0),expDrawMod(u))>0){
    combatActs+=button('tableConcFire','嘗試集中火力（1 點・射程 '+uProf2.maxRange+' 格・4.2.4b / 7.11）','tiny secondary',u.id,!hasPts);
   }else if(!fireBlock){
    unavail.push('4.2.4b 嘗試集中火力：武器射程與視線內尚無已發現敵軍，或彈藥不足 2 點');
   }
   // 4.2.4c Platoon Attempt to Concentrate Fire (OUTSIDE !fireBlock so Platoon HQ on Command face sees and executes it!)
   if(isPltHq){
    const pltShooters=G.unitsAt(s,uc).filter(x=>{
     if(x.side!=='friendly'||x.casualty||x.pinned||latKind(x)||unitPlatoon(x)!==uPlt)return false;
     if(!(x.id===u.id||inComms(u,x)))return false;
     if(typeof x.ammo==='number'&&x.ammo<2)return false;
     const xp=G.unitFireProfile?.(s,x);
     if(!xp?.hasBasicVof||!['S','A','A/S','H'].includes(xp.fire))return false;
     if(weaponFireBlockReason(x,uc,engaged))return false;
     return attemptDrawCount(2+(isTripodMG(x)?1:0),expDrawMod(x))>0&&s.map.some(c=>c.y>0&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))>=xp.minRange&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))<=xp.maxRange&&G.canSeeInVis(s,uc,c,x)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
    });
    if(pltShooters.length){
     const pltPts2=eligibleCommanders(u,{cost:2,platoonOnly:true}).length>0;
     combatActs+=button('tablePlatoonConcFire','全排嘗試集中火力（'+pltShooters.length+' 單位・2 點・4.2.4c）','tiny secondary',u.id,!pltPts2);
    }
   }
   // 4.2.4j Call On-Map Mortar Indirect Fire (2+ step mortar in range & spotter HQ/FO in LOS; shown on Mortar OR spotting HQ/FO!)
   if(!uLk&&isMortarUnit(u)&&!mortarIndirectBlockReason(u,uc)){
    const mMaxR=Math.max(2,G.unitFireProfile?.(s,u)?.maxRange||2);
    const activeOrderer=s.activeCmd&&s.activeCmd!=='general'?s.units.find(x=>x.id===s.activeCmd):null;
    const spotters=activeOrderer?[activeOrderer,...s.units.filter(f=>f.side==='friendly'&&!f.casualty&&isFoOrFacUnit(f)&&hasRadio(f))]:s.units.filter(f=>f.side==='friendly'&&!f.casualty&&(friendlyHqs().some(h=>h.id===f.id)||isFoOrFacUnit(f)));
    const mTargets=s.map.filter(c=>c.y>0&&!G.same(u,c)&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))<=mMaxR&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&spotters.some(sp=>canObserveCell(sp,c)));
    if(mTargets.length)combatActs+=button('tableMortarIndirect','呼叫地圖上迫擊砲間接射擊（射程 '+mMaxR+' 格・1 點・4.2.4j）','tiny primary',u.id,!hasPts);
   }else if(!uLk&&(friendlyHqs().some(h=>h.id===u.id)||isFoOrFacUnit(u))){
    const mtrAlly=s.units.find(m=>m.side==='friendly'&&!m.casualty&&isMortarUnit(m)&&!mortarIndirectBlockReason(m,G.at(s,m))&&(inComms(u,m)||(hasRadio(u)&&hasRadio(m)))&&s.map.some(c=>c.y>0&&!G.same(m,c)&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-m.x),Math.abs(c.y-m.y))<=Math.max(2,G.unitFireProfile?.(s,m)?.maxRange||2)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)));
    if(mtrAlly){
     const mPts=eligibleCommanders(mtrAlly).length>0;
     combatActs+=button('tableMortarIndirect','引導「'+mtrAlly.name+'」迫砲間接射擊（1 點・4.2.4j）','tiny secondary',mtrAlly.id,!mPts);
    }
   }
   // 4.2.4i Attempt to Call Off-Map Fire Support (including CAS & Attack Helicopters)
   if(!uLk&&hasRadio(u)&&(friendlyHqs().some(h=>h.id===u.id)||isFoOrFacUnit(u))){
    const isDedFO=/觀測|fo\b|fac/i.test((u.name||'')+(u.id||''))&&!uNamedFire;
    const hasAnyReg=s.map.some(c=>c.marks.some(m=>/校射目標|集中目標/.test(m)));
    if(attemptDrawCount((isDedFO?3:2)+(hasAnyReg?1:0),expDrawMod(u))>0){
     combatActs+=button('tableFireMission','嘗試呼叫地圖外火力支援（1 點・4.2.4i / 7.16）','tiny secondary',u.id,!hasPts);
    }
    if(conf()?.book==='V'&&attemptDrawCount((isDedFO?3:2),expDrawMod(u))>0){
     combatActs+=button('tableCallAttackHeli','呼叫攻擊直升機（1 點・4.2.4i / 10.8.5）','tiny secondary',u.id,!hasPts);
    }
   }
   // 4.2.4m Initiate Final Protective Fires (FPF: CO HQ self; FPL: normal unit with FPL / Tripod MG ordered by CO HQ)
   if(conf()?.mode==='defense'){
    if(isCoHq(u)&&!uNamedFire){
     const coPts=eligibleCommanders(u,{coOnly:true,hqInitiated:true}).length>0;
     combatActs+=button('tableFpfFpl','發動最後防護射擊／防護線 FPF/FPL（1 點・4.2.4m）','tiny highlight',u.id,!coPts);
    }else if(!uLk&&(uc?.marks.some(m=>/FPL|最後防護/.test(m))||isTripodMG(u))){
     const fplPts=eligibleCommanders(u,{coOnly:true,hqInitiated:true}).length>0;
     combatActs+=button('tableFpfFpl','發動最後防護線 FPL（由連HQ下令・1 點・4.2.4m）','tiny highlight',u.id+'|fpl',!fplPts);
    }
   }
  }
 }
 if(inOrders&&up?.key==='o-2'){
  combatActs+=button('tableFacWp','白磷火箭標示鄰牌（1 點・10.8.6）','tiny primary',u.id,!hasPts);
  if(conf()?.book==='V')combatActs+=button('tableCallAttackHeli','呼叫攻擊直升機（1 點・10.8.5）','tiny secondary',u.id,!hasPts);
 }
 if(inOrders&&!isVeh){
  for(const sk of availableSkillsFor(u)){
   const costTag=sk.free?'免費':'1 點';
   const srcTag=sk.holderId===u.id?'':sk.holderName+'・';
   skillActs+=button('triggerSkill','技能：'+sk.skill+'（'+srcTag+costTag+'・12.7）','tiny highlight',sk.holderId+'|'+sk.idx+'|'+u.id,!sk.free&&!hasPts);
  }
 }
 if(inVeh&&(u.atActivated||u.atMoved)&&!u.atDone){
  const waitEnemy=s.atTurnSide==='enemy'&&s.units.some(e=>e.side==='enemy'&&!e.casualty&&e.atActivated&&!e.atDone);
  if(isVeh&&!blockMove){
   vehActs+=button('moveMode','選擇車輛移動目的牌（10.5.2C）','tiny primary',u.id,waitEnemy);
  }
  const atTargets=AT?.validTargetsFor(s,u)||[];
  const canShootAfterMove=!u.atMoved||up?.moveShoot!==null;
  if(atTargets.length&&canShootAfterMove)vehActs+=button('vehAtFire',(u.atMoved?'移動後':'')+'反戰車射擊（10.6）','tiny primary',u.id,waitEnemy);
  if(isVeh&&isUrbCard&&!u.atStopped&&up?.targetClass==='V')vehActs+=button('vehUrbanStreet','車輛繞行相鄰街道（13.2.2）','tiny secondary',u.id,waitEnemy);
  if(isVeh&&riders.length)vehActs+=button('vehDisembark','乘員下車（'+riders.length+' 單位・10.2.2）','tiny primary',u.id,waitEnemy);
  if(isVeh&&!u.atMoved&&!u.pinned&&spottedOnMap&&(!up?.tankRider||!riders.length))vehActs+=button('vehConcFire','車輛集中火力（10.5.2B）','tiny secondary',u.id,waitEnemy);
  const unspForVeh=isVeh&&!u.atMoved&&!u.pinned?s.map.find(c=>isUnspottedCell(c)&&canObserveCell(u,c)):null;
  if(unspForVeh)vehActs+=button('vehSpot','車輛發現敵軍（10.5.2E）','tiny secondary',u.id,waitEnemy);
  vehActs+=button('vehFinishAct',u.atMoved?'結束本車移動（翻至已移動／射擊）':'略過行動（翻至已移動／射擊）','tiny secondary',u.id,waitEnemy);
 }

 const urbBadge=isUrbCard?'　<small><b>['+esc(URB.zoneLabel(uc,u.urbanZone,u.urbanLevel||0))+']</b>（'+esc(URB.cardSummary(uc))+'）</small>':'';
 const latBadge=uNamedFire?'　<small><b>[具名火力組反面・1.2.3]</b></small>':uLk?'　<small><b>[有限行動小組・1.2.3F]</b></small>':'';
 const covBadge=u.covered&&!isUrbCard?'　<small><b>['+(u.upperStory==='tower'?'教堂塔樓 +3・5.2.2B':u.upperStory?'上層掩蔽・5.2.2B':'掩蔽下・4.3.1')+']</b></small>':'';
 const comBadge=u.commsLost?'　<small><b>[通信機損毀・4.3]</b></small>':'';

 const affBadge=u.taskPlatoon?'　<span class="setup-plt-badge">[隸屬第 '+esc(u.taskPlatoon)+' 排]</span>':(isWeaponForAutoPlatoon(u)?'　<span class="setup-co-badge">[連直屬]</span>':'');

 let out='<div class="selected-info unit-action-menu">';
 if(!inDialog){
  out+='<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><div><b>'+esc(u.name)+'</b>　'+G.nameAt(u)+affBadge+latBadge+covBadge+comBadge+urbBadge+(typeof u.ammo==='number'?'　<small>彈藥 '+u.ammo+'</small>':'')+(isCoHq(u)&&(s.coRunners||0)>0?'　<small>傳令兵×'+s.coRunners+'</small>':'')+'</div><div class="buttonrow" style="margin:0;gap:4px">'+button('playerAids','行動選單表','tiny secondary','action')+button('openUnitMenu','彈出行動選單（4.2）','tiny secondary',u.id)+'</div></div>';
 }else{
  out+='<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px"><span>'+(affBadge||'')+'</span>'+button('playerAids','📋 查看行動選單表格（4.2.1–4.2.4）','tiny secondary','action')+'</div>';
 }
 if(u.skills?.length)out+='<div><small>持有技能：'+esc(u.skills.join('、'))+'</small></div>';
 if(s.skillBonusDraws>0)out+='<div><small><b>額外抽卡 +'+s.skillBonusDraws+' 待生效（12.7）</b></small></div>';
 if(riders.length)out+='<div><small>搭載：'+esc(riders.map(r=>r.name).join('、'))+'</small></div>';
 if(up?.tankRider&&riders.length)out+='<p class="rule-block-note">戰車搭載步兵中（10.8.2）：乘員下車前戰車無法射擊；若遭爆燃／擊毀／壓制，乘員自動承受命中！</p>';

 if(s.phase==='setup'){
  const missObj=G.needed(s).some(k=>!s.objectives[k]);
  const sPlts=setupPlatoonNumbers();
  const sCards=validSetupDestCells(u);
  if(s.attempt===1&&conf()?.mode!=='patrol'&&!conf()?.airlift){
   if(isSetupAssignableUnit(u)&&sPlts.length){
    const curP=String(u.taskPlatoon||'');
    out+='<div class="act-group" style="margin:6px 0"><div style="font-size:.82rem;font-weight:700;color:#1e40af;margin-bottom:4px">🔧 分配所屬排（分配後自動放置於與該排相同的背面地形牌上・2.3.2–2.3.3）</div><div class="buttonrow">'+
     sPlts.map(p=>{
      const pHq=findPlatoonHqUnit(p);
      const pLoc=pHq?'（移至 '+G.nameAt(pHq)+' 與第'+p+'排同牌）':'';
      return button('setupAssignWeaponPlt','配屬第 '+p+' 排'+pLoc,'tiny '+(curP===String(p)?'primary':'secondary'),u.id+'|'+p);
     }).join('')+
     button('setupAssignWeaponPlt','設為連直屬（不隸屬排・自由部署）','tiny '+(!curP?'highlight':'secondary'),u.id+'|')+
     '</div></div>';
   }
   if(sCards.length){
    const isOrgPlt=isOrganicPlatoonMember(u);
    const hdrTxt=isOrgPlt
     ? '📍 分配第 '+u.platoon+' 排全排位置（排部、旗下受指揮的班與已配屬武器一同移至同一張背面地形牌）'
     : '📍 自由部署位置（點選下方背面地形牌直接配置，或點選棋桌移動）';
    out+='<div class="act-group" style="margin:6px 0"><div style="font-size:.82rem;font-weight:700;color:#166534;margin-bottom:4px">'+hdrTxt+'</div><div class="buttonrow">'+
     sCards.slice(0,8).map(c=>button('setupPlaceUnitCell',(isOrgPlt?'全排配置至 ':'部署至 ')+G.nameAt(c),'tiny '+(G.same(u,c)?'primary':'secondary'),u.id+'|'+c.x+','+c.y)).join('')+
     button('moveMode','於棋桌上點選地形牌部署','tiny secondary',u.id)+
     '</div></div>';
   }
  }else if(sCards.length){
   out+='<div class="act-group" style="margin:6px 0"><div class="buttonrow">'+button('moveMode','於棋桌上選擇初始部署地形牌','tiny primary',u.id)+'</div></div>';
  }
  out+='<p class="rule-block-note">目前為<b>任務設置階段（2.0）</b>：'+(missObj?'完成部隊與武器配置後，請於棋桌點選地形牌放置任務目標標記，再按「完成設置」':'目標已就位，調整完部隊與武器配置後請點擊「完成設置」')+'進入「友軍指揮階段（3.3）」！</p>';
  if(!missObj)out+='<div class="buttonrow">'+button('advance','完成設置並進入第 1 回合友軍指揮階段（3.3）','primary wide')+'</div>';
 }else if(inOrders){
  if(curTier){
   out+='<div class="sidebox" style="margin:6px 0;padding:8px;background:#fff8e1;border:1px solid #d9b85f;border-radius:4px"><small><b>尚未完成指揮抽牌（3.3 / 4.1.1）：</b>請先按層級抽取本回合指揮命令點，即可解鎖下方第 4 章單位行動！</small><div class="buttonrow" style="margin-top:6px">'+button('openTierDraw','立即開啟指揮抽牌視窗（'+curTier.title+'）','primary wide')+'</div></div>';
  }else if(pools.length){
   out+='<div style="margin:4px 0;font-size:.83rem;color:#2c4a34"><b>可用命令來源（4.1 / 4.3）：</b>'+pools.map(p=>esc(p.label)+'（<b>'+p.pts+'</b> 點）').join('、')+'</div>';
  }else{
   out+='<p class="rule-block-note">'+esc(totalCmdPoints()>0?'此單位目前與有剩餘點數的指揮部失去通訊或不在指揮鏈內（4.1 / 4.3）。':'本回合所有指揮部與一般主動命令點均已用盡，請按「完成此階段」推進流程。')+'</p>';
  }
 }else if(!inVeh){
  out+='<p class="rule-block-note">目前為<b>'+esc(G.phaseNames[s.phase]||s.phase)+'</b>；第 4 章友軍單位行動選單於「友軍指揮階段（3.3）」開放下達。</p>';
 }

 if(blockMove&&!curTier)out+='<p class="rule-block-note">'+esc(blockMove)+'</p>';
 if(!isVeh&&fireBlock&&u.y>0)out+='<p class="rule-block-note">'+esc(fireBlock)+'</p>';
 if(engaged&&!isVeh&&!blockMove)out+='<p class="rule-block-note">與敵軍同牌交戰中（4.2.2）：不可向前推進，僅能就地交戰或向後方撤離。</p>';

 function upgradeButtonsToCards(raw){
  if(!raw)return {html:'',total:0,enabled:0};
  let total=0,enabled=0;
  const html=raw.replace(/<button type="button" data-action="([^"]+)" data-value="([^"]*)" class="([^"]*)"\s*(disabled)?\s*>([\s\S]*?)<\/button>/g,(_m,act,val,cls,dis,lbl)=>{
   total++;
   if(!dis)enabled++;
   const disAttr=dis?' disabled':'';
   const plain=lbl.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
   const pIdx=plain.lastIndexOf('（');
   let titleTxt=plain,metaTxt='';
   if(pIdx>0&&plain.endsWith('）')){
    titleTxt=plain.slice(0,pIdx).trim();
    metaTxt=plain.slice(pIdx+1,-1).trim();
   }
   let costTag='',drawTag='';
   const subParts=[];
   if(metaTxt){
    for(const seg of metaTxt.split('・').map(s=>s.trim()).filter(Boolean)){
     if(!costTag&&/^(?:耗連部\s*)?\d+\s*點(?:自動)?$|^免費$/.test(seg)){
      if(seg.endsWith('自動')&&seg!=='免費'){costTag=seg.replace(/自動$/,'');drawTag='自動';}
      else costTag=seg;
     }else if(!drawTag&&/^(?:再)?抽\s*\d+\s*張$|^無火力量自動$|^自動$/.test(seg)){
      drawTag=seg;
     }else{
      subParts.push(seg);
     }
    }
   }
   return '<button type="button" data-action="'+act+'" data-value="'+val+'" class="'+cls+' uact-card"'+disAttr+'>'+
    '<span class="uact-main"><strong class="uact-title">'+esc(titleTxt)+'</strong>'+(subParts.length?'<small class="uact-sub">'+esc(subParts.join('・'))+'</small>':'')+'</span>'+
    ((drawTag||costTag)?'<span class="uact-pills">'+(drawTag?'<em class="uact-draw">'+esc(drawTag)+'</em>':'')+(costTag?'<b class="uact-cost">'+esc(costTag)+'</b>':'')+'</span>':'')+
    '</button>';
  });
  return {html,total,enabled};
 }

 if(s.phase!=='setup'){
  const cCombat=upgradeButtonsToCards(combatActs+vehActs);
  const cMove=upgradeButtonsToCards(moveActs);
  const cRally=upgradeButtonsToCards(rallyActs+skillActs);
  const cC2=upgradeButtonsToCards(c2Acts);
  const catDefs=[
   {key:'combat',label:'⚔ 戰鬥 4.2.4',full:'4.2.4 戰鬥與火力行動'+(vehActs?' ／ 3.6 車輛':''),data:cCombat,match:/^4\.2\.4/},
   {key:'move',label:'🏃 移動 4.2.2',full:'4.2.2 移動與裝載行動',data:cMove,match:/^4\.2\.2/},
   {key:'rally',label:'🛠 重整 4.2.3',full:'4.2.3 重整與編組行動'+(skillActs?' ／ 12.7 技能':''),data:cRally,match:/^4\.2\.3/},
   {key:'c2',label:'📡 指揮 4.2.1',full:'4.2.1 指揮與管制行動',data:cC2,match:/^4\.2\.1/}
  ];
  let activeCat=unitActTab&&catDefs.some(d=>d.key===unitActTab&&d.data.total>0)?unitActTab:'';
  if(!activeCat){
   if((u.pinned||uLk==='paralyzed'||uLk==='litter')&&cRally.enabled>0)activeCat='rally';
   else if((c2Acts.includes('drawHqCmd')||c2Acts.includes('activateSubHq'))&&cC2.enabled>0)activeCat='c2';
   else activeCat=(catDefs.find(d=>d.data.enabled>0)||catDefs.find(d=>d.data.total>0)||catDefs[0]).key;
  }
  out+='<div class="uact-tabs" role="tablist" aria-label="單位行動分類">'+
   catDefs.map(d=>{
    const on=d.key===activeCat;
    const cntCls=d.data.enabled>0?'has-act':d.data.total>0?'has-dis':'is-zero';
    return '<button type="button" role="tab" aria-selected="'+on+'" data-action="uactTab" data-value="'+d.key+'" class="uact-tab'+(on?' is-active':'')+'"><span>'+d.label+'</span><i class="uact-cnt '+cntCls+'">'+d.data.enabled+'</i></button>';
   }).join('')+'</div>';
  for(const d of catDefs){
   const on=d.key===activeCat;
   const catReasons=unavail.filter(x=>d.match.test(x));
   const emptyMsg=catReasons.length
    ? '<ul class="uact-empty-reasons">'+catReasons.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ul>'
    : '<p class="uact-empty">目前狀態下無此類別可用行動。</p>';
   out+='<div class="uact-pane'+(on?' is-active':'')+'" data-uact-pane="'+d.key+'"><div class="uact-pane-hdr">'+esc(d.full)+'</div>'+
    (d.data.total>0?'<div class="uact-grid">'+d.data.html+'</div>':emptyMsg)+'</div>';
  }
 }

 if(inOrders&&unavail.length){
  out+='<details class="uact-unavail-fold"><summary>查看其他第 4 章行動未開放原因（'+unavail.length+' 項）</summary><ul>'+unavail.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></details>';
 }
 out+='</div>';
 return out;
}
const FREE_SKILLS=new Set(['一般主動行動','產生小組','額外抽卡']);
function availableSkillsFor(u){
 if(!u||u.side!=='friendly'||u.casualty)return [];
 const out=[];
 const uPlt=unitPlatoon(u);
 const isParalyzed=u.latType==='paralyzed'||/paralyzed|癱瘓/i.test((u.art||'')+(u.name||''));
 for(const holder of s.units){
  if(holder.side!=='friendly'||holder.casualty||!holder.skills?.length)continue;
  const hPlt=unitPlatoon(holder);
  const isPlatoonHq=!!hPlt&&/排部|指揮部|HQ/i.test((holder.name||'')+(holder.id||''));
  // 12.7 Platoon HQ skills may be used by any unit in that platoon; CO HQ & Staff skills ONLY by themselves (or rallying a Paralyzed LAT in comms)
  const canShare=holder.id===u.id||(isPlatoonHq&&uPlt===hPlt);
  holder.skills.forEach((sk,idx)=>{
   const rallySkill=sk==='癱瘓組轉為突擊組'||sk==='癱瘓組轉為火力組';
   if(!canShare&&!(rallySkill&&isParalyzed&&inComms(holder,u)))return;
   if(rallySkill){
    const hasPt=isParalyzed||s.units.some(p=>p.side==='friendly'&&!p.casualty&&(p.latType==='paralyzed'||/paralyzed|癱瘓/i.test((p.art||'')+(p.name||'')))&&inComms(holder,p));
    if(!hasPt)return;
   }
   if(sk==='產生小組'){
    const hasSq=(u.steps||1)>=3&&!u.latType||s.units.some(sq=>sq.side==='friendly'&&!sq.casualty&&!sq.latType&&(sq.steps||1)>=3&&(sq.x===u.x&&sq.y===u.y||(isPlatoonHq&&unitPlatoon(sq)===hPlt)));
    if(!hasSq)return;
   }
   if(sk==='自動發現'&&!(u.y>0&&s.map.some(c=>isUnspottedCell(c)&&canObserveCell(u,c))))return;
   if(sk==='自動掩蔽'){
    const uc=G.at(s,u),ut=uc&&!uc.faceDown?G.terrain(uc.t):null;
    if(!(u.y>0&&!u.pinned&&!u.covered&&(ut?.coverDraws||0)>0))return;
   }
   if(sk==='自動集中射擊'){
    const uc=G.at(s,u);
    if(weaponFireBlockReason(u,uc,false)||(typeof u.ammo==='number'&&u.ammo<2)||!s.map.some(c=>!isUnspottedCell(c)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)))return;
   }
   if(sk==='自動滲透'){
    if(u.pinned||u.exposed||!s.map.some(c=>canMoveToCell(u,c)))return;
   }
   if(sk==='自動榴彈'){
    const uc=G.at(s,u),sameE=uc&&G.unitsAt(s,uc).some(e=>e.side==='enemy'&&!e.casualty);
    const okSame=sameE&&!isUnspottedCell(uc);
    const okRanged=!sameE&&isRclOrRocket(u)&&!weaponFireBlockReason(u,uc,false)&&!(typeof u.ammo==='number'&&u.ammo<1)&&s.map.some(c=>G.near(u,c)&&!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
    if(!okSame&&!okRanged)return;
   }
   out.push({holderId:holder.id,holderName:holder.name,idx,skill:sk,free:FREE_SKILLS.has(sk)});
  });
 }
 return out;
}
function tablePanel(){
 const setup=s.phase==='setup',next=setup?G.needed(s).find(k=>!s.objectives[k]):null;
 const enemies=s.units.filter(u=>u.side==='enemy'&&!u.casualty);
 const activeCombat=s.map.some(c=>G.unitsAt(s,c).some(u=>u.side==='friendly'&&!u.casualty)&&G.unitsAt(s,c).some(u=>u.side==='enemy'&&!u.casualty));
 const hasRetreatables=s.units.some(u=>!u.casualty&&/paralyzed|litter|癱瘓|擔架/.test((u.art||'')+(u.name||'')));
 const hasVehicles=s.units.some(u=>!u.casualty&&FOF_COUNTERS.isVehicle(s,u));
 const evKey=s.turn+'-'+(s.phase==='events'?'friendly':'enemy');
 const evDetail=s.events?.[evKey];
 let hintText='';
 if(mode==='move')hintText='請選擇所選算子的目的地。';
 else if(setup)hintText=next?'下一個標記為「'+objectiveName(next)+'」。請點選地圖上的地形卡放置。':'目標已就位，可按「完成設置」開始第 1 回合。';
 else if(s.phase==='events')hintText=s.turn<2?'第 1 回合依規則 (3.1) 略過友軍上級事件，可直接進入下一階段。':evDetail?'本回合友軍上級事件已檢定完成（3.1）。':'依規則 (3.1) 抽 1 張行動牌檢查友軍上級事件。';
 else if(s.phase==='orders')hintText='依規則 (3.3 / 4.0 / 4.1) 嚴格按「① 連指揮部 ➔ ② 連部幕僚 ➔ ③ 排指揮部 ➔ ④ 一般主動」逐一時段進行：每次僅啟動一位指揮官抽牌，花費或不花費保留其命令點並結束該時段後，才可接著啟動下一位！';
 else if(s.phase==='enemy'){
  const isDef=conf()?.mode==='defense';
  if(isDef){
   const pcOnMap=s.map.filter(c=>c.y>0&&c.pc);
   const pcWithFriend=G.eligiblePCs?s.map.filter(c=>c.y>0&&c.pc&&G.livingUnitsAt(s,c,'friendly').length>0):pcOnMap;
   const evPart=s.turn<2?'第 1 回合依規則 (3.2.1) 略過敵軍上級事件；':evDetail?'敵軍上級事件已檢定（3.2.1）；':'請先檢查敵軍上級事件（3.2.1），完成後系統將依 (3.2.2) 自動放置本回合時程 PC 標記；';
   const pcPart=s.defPcPlacedTurn===s.turn?(pcOnMap.length?'已依 (3.2.2 / 8.2.2) 放置 '+pcOnMap.length+' 枚時程 PC（其中 '+pcWithFriend.length+' 枚與友軍同牌，將於 3.7.2 判定接敵）。':'本回合時程無新增 PC。'):'';
   const actPart=enemies.length?'場上有 '+enemies.length+' 枚敵軍，請執行敵軍活動檢定（3.2.2 / 8.6.2）。':(s.turn<2||evDetail?'目前場上尚無現身敵軍，可直接按「完成此階段」進入友軍指揮階段（3.3）。':'');
   hintText=evPart+pcPart+actPart;
  }else{
   const evPart=s.turn<2?'第 1 回合依規則 (3.4.1) 略過敵軍上級事件。':evDetail?'敵軍上級事件已檢定。':'請先檢查敵軍上級事件（3.4.1）。';
   const actPart=enemies.length?'地圖上有 '+enemies.length+' 枚敵軍單位，依規則 (3.4.2) 檢查敵軍活動。':'目前地圖上尚無已現身敵軍，依規則 (3.4.2) 本步驟無事發生，可直接完成此階段。';
   hintText=evPart+actPart;
  }
 }
 else if(s.phase==='retreat')hintText=hasRetreatables?'依規則 (3.5) 處理癱瘓組、擔架組俘虜與撤退。':'目前地圖上沒有癱瘓組、擔架組或可俘虜單位，依規則 (3.5) 本階段無事發生，可直接完成此階段。';
 else if(s.phase==='vehicles')hintText=hasVehicles?'依規則 (3.6 / 10.5) 攻方先行並交替行動：點選已啟動車輛直接移往金色虛線鄰牌（自動結算 10.5.3 火力量與 10.5.4 反應射擊），或執行反戰車射擊、集中火力、發現敵軍與下車。':'目前地圖上沒有已啟動的車輛或反戰車戰鬥目標，依規則 (3.6) 本階段無事發生，可直接完成此階段。';
 else if(s.phase==='combat'){
  const nextPc=G.nextPC(s),elig=G.pcCandidates(s);
  const combatCells=getPendingCombatCells(),combatCell=combatCells[0]||null;
  if(nextPc)hintText='依規則 (3.7.2) 請先判定 '+G.nameAt(nextPc)+' 的潛在接敵（PC '+nextPc.pc+'）。';
  else if(elig.length>1)hintText='有多枚同級 PC 需依規則 (3.7.2) 抽牌決定結算順序。';
  else if(combatCell)hintText='所有 PC 已結算，請按下方按鈕依規則 (3.7.4) 自動結算 '+(combatCells.length>1?combatCells.map(G.nameAt).join('、')+' 共 '+combatCells.length+' 處':G.nameAt(combatCell))+' 的雙方戰鬥（含攻守射線與壓制／受傷動畫）。';
  else hintText='目前地圖上沒有待結算的 PC 或交火中敵軍，依規則 (3.7) 本階段已完成，可直接進入整理階段。';
 }
 else if(s.phase==='cleanup')hintText='依規則 (3.8) 按「結束回合」後，系統將自動移除暴露標記、檢查目標並進入下一回合。';
 else hintText='查看巡邏記錄，結算本次結果。';

 const noticeText=lastNotice||s.log.at(-1)?.text||'';
 let cueArt='<img class="cue-card" src="assets/action-back.webp" alt="行動牌背面">',cueCap='',cueTitle='依階段指示操作',cueGesture='點擊下方主按鈕推進目前階段。';
 const selU=selectedUnit();
 if(setup&&next){
  cueTitle='放置'+objectiveName(next);cueGesture=positionHint(next)+' 請點選地圖上的地形牌。';
 }else if(s.phase==='orders'&&selU&&selU.side==='friendly'&&!selU.casualty){
  const uFace=faceOf(selU),uEntry=catalog.get(uFace);
  cueArt=uEntry?'<span class="cue-counter is-picked">'+FOF_COUNTERS.picture(s,selU,pic,esc,'')+'</span>':'<span class="cue-number">★</span>';
  cueCap=G.nameAt(selU);
  cueTitle='已選取 '+selU.name;
  cueGesture=mode==='move'?'請直接點選棋桌上有金色虛線的相鄰地形牌移動（消耗 1 點・4.2.2a）。':(selU.exposed?'此單位已暴露不可移往鄰牌，仍可執行牌內移動或下方可用行動。':'請點擊下方行動按鈕或先完成指揮抽牌（3.3 / 4.1）。');
 }else if(s.phase==='orders'){
  cueTitle=activeCmdPoints()>0?'選擇要行動的友軍單位':'啟動指揮部取得命令點';
  cueGesture=activeCmdPoints()>0?'點選棋桌上的地形牌或下方編組中的友軍算子（依行動選單 4.2 消耗命令點）。':'點擊下方指揮部的「抽牌啟動」翻開行動牌取得命令點（3.3 / 4.1）。';
 }else if(s.phase==='combat'){
  const nextPc=G.nextPC(s);
  if(nextPc){cueCap=G.nameAt(nextPc);cueTitle='判定潛在接敵（PC '+nextPc.pc+'）';cueGesture='點擊下方按鈕抽牌判定是否發現敵軍（3.7.2）。';}
  else{cueTitle='雙方戰鬥結算';cueGesture='點擊下方按鈕依規則 (3.7.4) 自動結算或完成此階段。';}
 }else{
  cueTitle=G.phaseNames[s.phase]||'階段操作';
  cueGesture='確認上方說明後，點擊下方按鈕執行或進入下一階段。';
 }
 const hasCombatNow=Boolean(lastCombatReplay&&lastCombatReplay.turn===s.turn&&lastCombatReplay.records?.length);
 const hasEnemyRepNow=Boolean(s.enemyActReport&&s.enemyActReport.turn===s.turn&&s.enemyActReport.entries?.length);
 let h='<details class="phase-guide-details"'+(selU&&s.phase==='orders'?'':' open')+'><summary><span>📌 '+esc(G.phaseNames[s.phase]||'階段說明')+'</span><small>說明 ▾</small></summary><p>'+esc(hintText)+'</p></details>'+
  '<div class="lesson-instruction compact-cue"><div class="lesson-art">'+cueArt+(cueCap?'<span class="cue-coordinate">'+esc(cueCap)+'</span>':'')+'</div><div><h2 class="lesson-prompt">'+esc(cueTitle)+'</h2><p class="lesson-gesture">'+esc(cueGesture)+'</p></div></div>'+
  (noticeText?'<div class="lesson-feedback compact-feedback"><small>最新結果</small><p id="liveNotice">'+esc(noticeText)+'</p></div>':'<p id="liveNotice" hidden></p>');
 if(hasCombatNow){
  h+='<button type="button" class="intel-jump-banner combat" data-action="tab" data-value="intel"><span>⚔ 最新交戰明細（'+lastCombatReplay.records.length+' 筆・含重播動畫）</span><b>查看戰報 ▸</b></button>';
 }
 if(hasEnemyRepNow){
  h+='<button type="button" class="intel-jump-banner enemy" data-action="tab" data-value="intel"><span>📋 本回敵軍 8.6.2 活動明細（'+s.enemyActReport.entries.length+' 筆）</span><b>查看明細 ▸</b></button>';
 }
 if(next)h+='<div class="selected-info">'+esc(positionHint(next))+'</div>';
 if(setup)h+=buildSetupDeploymentBox();
 if(selectedUnit()){
  h+=buildUnitChineseBrief(selectedUnit())+buildUnitActionMenu(selectedUnit(),false);
 }
 if(s.turn>=2&&['events','enemy'].includes(s.phase)&&!s.outcome){
  const evRule=s.phase==='events'?'3.1':(conf()?.mode==='defense'?'3.2.1':'3.4.1');
  h+=evDetail?'<div class="selected-info">'+esc(evDetail)+'</div>':button('hqEvent','檢查'+(s.phase==='events'?'友軍':'敵軍')+'上級事件（'+evRule+'）','primary wide');
 }
 if(s.phase==='enemy'&&enemies.length&&!s.outcome&&!s.enemyActedTurn?.[s.turn]){
  h+=button('autoEnemyAct','自動執行敵軍活動檢查（'+enemies.length+' 枚・8.6.2）','primary wide')+
     button('openEnemyFlowchart','查看敵軍活動檢查流程表（8.6.2）','secondary wide');
 }
 if(s.phase==='retreat'&&!s.outcome&&!s.retreatDoneTurn?.[s.turn]){
  const hasRetWork=s.units.some(u=>(!u.casualty&&(/paralyzed|litter|癱瘓|擔架/.test((u.art||'')+(u.name||''))||u.latType))||(u.side==='enemy'&&u.casualty&&u.awaitCapture))||s.map.some(c=>c.marks.some(m=>/CS\s*瓦斯/.test(m)));
  if(hasRetWork)h+=button('autoRetreatPhase','自動執行雙方俘虜與撤退（3.5 / 4.4.3 / 8.15）','primary wide');
 }
 if(s.phase==='vehicles'&&!s.outcome&&window.FOF_AT){
  const fAct=s.units.filter(u=>u.side==='friendly'&&!u.casualty&&(u.atActivated||u.atMoved)&&!u.atDone);
  const eAct=s.units.filter(u=>u.side==='enemy'&&!u.casualty&&u.atActivated&&!u.atDone);
  const pendHelis=s.units.filter(u=>!u.casualty&&u.art==='aircraft-uh1m-pending');
  const ac47=s.units.find(u=>!u.casualty&&window.FOF_AT.profileKey(s,u)==='ac-47');
  const activeTransport=(s.planes||[]).filter(p=>!p.destroyed&&!p.grounded&&p.arrival<=s.turn&&(p.stage===1||p.stage===2||p.stage===3||p.stage===5||(p.stage===0&&p.planned&&p.cargo?.length>0)));
  if(activeTransport.length&&s.airMovedTurn!==s.turn){
   h+=button('advanceHeliWave','推進本回合運輸直升機波次（'+activeTransport.length+' 架・11.2.2）','primary wide');
  }
  if(s.planes?.length){
   h+=button('camFlight','開啟直升機管制卡（盤旋／指定 LZ・11.1）','secondary wide');
  }
  if(pendHelis.length)h+=button('activateAttackHeli','翻面啟動攻擊直升機編隊（10.8.5）','primary wide');
  if(ac47&&!ac47.atDone)h+=button('useAc47','部署／執行 AC-47 砲艇機火力與照明（10.8.7）','primary wide',ac47.id);
  else if(conf()?.book==='V'&&G.lightVis(s)>=2&&conf()?.mode==='defense'&&!ac47&&!s.ac47UsedTurn?.[s.turn]){
   h+=button('useAc47','召喚 AC-47 幽靈砲艇機進場支援（10.8.7）','secondary wide','spawn');
  }
  if(conf()?.book==='V'&&conf()?.mode!=='defense'&&!s.units.some(u=>!u.casualty&&window.FOF_AT.profileKey(s,u)==='o-2')&&!(s.facTotalTurns>=5)){
   h+=button('deployFac','部署 O-2 前進空中管制機進場（10.8.6）','secondary wide');
  }
  if(eAct.length&&(s.atTurnSide==='enemy'||!fAct.length)){
   h+=button(fAct.length?'enemyAtImpulse':'autoEnemyVehicles',fAct.length?'執行敵方交替車輛／反戰車行動（10.5.1）':'自動結算敵方車輛與反戰車行動（'+eAct.length+' 枚・10.5.1）','primary wide');
  }
  if(fAct.length||eAct.length){
   h+='<div class="sidebox" style="margin:6px 0;padding:8px 10px;background:#eef1e3;border:1px solid var(--line);border-radius:4px"><small><b>本階段待行動單位（10.5.1）：</b></small>'+
    fAct.map(u=>'<div class="detailrow"><label>友軍：'+esc(u.name)+'（'+G.nameAt(u)+'）</label>'+button('unit','選取','tiny primary',u.id)+'</div>').join('')+
    (eAct.length?'<div class="detailrow"><label>敵軍已啟動反戰車／車輛</label><b class="mono">'+eAct.length+' 枚</b></div>':'')+
    '</div>';
  }
 }
 if(s.phase==='orders'&&!s.outcome){
  const curTier=nextDrawTier();
  const hqs=friendlyHqs();
  const limVis=G.totalVis(s)>=2;
  h+='<div class="command-strip"><span>'+esc(activeCmdName())+' <b>'+totalCmdPoints()+'</b></span><small>每時段支出上限 '+(limVis?'4 點（9.1）':'6 點（4.1.3）')+'</small></div>';
  if(limVis){
   h+='<div class="selected-info" style="font-size:.86rem"><b>受限能見度（9.1，目前 +'+G.totalVis(s)+'）</b>：每指揮部本回最多支出 4 點；結束指揮時保留上限 新兵 2／一般 4／老兵 6；未照亮牌視線上限 1 格（相鄰牌）。</div>';
  }
  const unspottedCells=s.map.filter(isUnspottedCell);
  if(unspottedCells.length){
   h+='<div class="selected-info" style="font-size:.85rem;border-color:#d97706;background:#fffbeb"><b>🔍 場上有未發現敵軍（'+unspottedCells.map(G.nameAt).join('、')+'）</b>：依規則 (8.5)，友軍無法直接射擊未發現敵軍；請點選視線內的友軍執行「<b>嘗試發現敵軍（4.2.4a）</b>」，發現後視線與射程內友軍將自動開火！</div>';
  }else if(s.units.filter(u=>u.side==='friendly'&&!u.casualty).every(u=>u.y===0)&&s.map.some(c=>c.y>0&&c.pc)){
   h+='<div class="selected-info" style="font-size:.85rem"><b>📍 推進提示（2.5 / 3.7.2）</b>：目前全體友軍位於集結區（第 0 列），請點選友軍移入第 1 列以上帶有 PC 標記的地形牌，即可於戰鬥階段（3.7.2）觸發潛在接敵判定！</div>';
  }
  if(curTier){
   const stepDefs=[
    ...(friendlyHqs().some(isBnHq)?[[0,'營部 3.3.1a']]:[]),
    ...(friendlyHqs().some(u=>isCoHq(u)&&(isCoActivatedForStep(u)||s.coWasActivatedTurn===true))?[[1,'連啟動 3.3.1b']]:[]),
    ...(friendlyHqs().some(u=>hqTier(u)>=2&&isSubordinateActivatedForStep(u))||curTier.tier<=1&&friendlyHqs().some(u=>isCoHq(u)&&isCoActivatedForStep(u))?[[2,'受啟動排／幕僚 3.3.1c']]:[]),
    ...(friendlyHqs().some(u=>isCoHq(u)&&!isCoActivatedForStep(u)&&s.coWasActivatedTurn!==true)?[[3,'連主動 3.3.2a']]:[]),
    ...(friendlyHqs().some(u=>hqTier(u)===3&&!isSubordinateActivatedForStep(u))?[[4,'排主動 3.3.2b']]:[]),
    ...(friendlyHqs().some(u=>hqTier(u)===2&&!isSubordinateActivatedForStep(u))?[[5,'幕僚主動 3.3.2c']]:[]),
    [6,'一般主動 3.3.2d']
   ];
   const stepPills=stepDefs.map(([t,lbl])=>{
    const stCls=t<curTier.tier?'background:#d1fae5;color:#065f46;border-color:#6ee7b7':t===curTier.tier?'background:#fef3c7;color:#92400e;border-color:#f59e0b;font-weight:700':'background:#f3f4f6;color:#6b7280;border-color:#d1d5db';
    return '<span style="padding:2px 7px;border:1px solid;border-radius:999px;font-size:.75rem;'+stCls+'">'+(t<curTier.tier?'✓ ':'')+esc(lbl)+'</span>';
   }).join('<span style="color:#9ca3af;font-size:.75rem">➔</span>');
   let startBtns='';
   if(curTier.step==='3.3.2d'){
    const singleNote=isSinglePlatoonMission()?'（單排任務自動折半捨去）':'';
    startBtns=button('drawGeneralInit','抽取一般主動點'+singleNote+'（3.3.2d）','primary wide');
   }else{
    startBtns=curTier.hqs.map(u=>{
     const namedFace=isNamedFireTeamFace(u);
     const carried=Math.max(0,Number(s.tracks[u.id]||0));
     const carryTxt=carried>0?'（含上回保留 '+carried+' 點）':'';
     const nfTxt=namedFace?' [火力組面僅命令自身・4.1.4]':'';
     const roleKind=isCoStaff(u)?'幕僚':'排';
     let actLbl='';
     if(isBnHq(u))actLbl='開始「'+u.name+'」行動（領最高 '+(G.totalVis(s)>=2?4:6)+' 點・3.3.1a）';
     else if(isCoHq(u)){
      const isAct=isCoActivatedForStep(u);
      actLbl='翻開行動牌開始「'+u.name+'」行動（'+(isAct?'鋼盔牌・3.3.1b':'星形主動牌・3.3.2a')+'）'+carryTxt+nfTxt;
     }else if(isSubordinateActivatedForStep(u)){
      actLbl='選擇'+roleKind+'「'+u.name+'」行動（翻開行動牌決定命令點數・3.3.1c）'+carryTxt;
     }else if(isCoStaff(u)){
      actLbl='選擇幕僚「'+u.name+'」主動行動（領固定 1 點・3.3.2c）'+carryTxt+nfTxt;
     }else{
      actLbl='選擇排「'+u.name+'」主動行動（翻開星形牌決定點數・3.3.2b）'+carryTxt+nfTxt;
     }
     return button('drawHqCmd',actLbl,'primary wide',u.id);
    }).join('');
   }
   const stepGuideTxt=curTier.step==='3.3.1c'
    ? '連行動已結束！剛剛被連指揮部啟動的幕僚與排目前停留在指揮表最上列「可用命令面」（已獲行動資格、尚未獲得點數）。請選擇下一個要先行動的是幕僚還是排，點選後立即翻開行動牌決定命令點數！'
    : '依規則 (3.3 / 4.0 / 4.1)：連啟動時可直接命令單位算子（不抽點數牌），也可花 1 點啟動排與幕僚使其獲得行動資格（標記停留在最上列翻至可用命令面）；按「連行動結束」後，再由玩家選擇先啟動哪位幕僚或排並翻牌決定命令點數。';
   h+='<div class="sidebox" style="margin:6px 0;padding:10px;background:#fffdf5;border:1.5px solid #d97706;border-radius:6px">'+
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:6px">'+stepPills+'</div>'+
    '<div style="font-size:.86rem;margin-bottom:6px"><b>目前輪到：'+esc(curTier.title)+'</b><br><small style="color:#555">'+esc(stepGuideTxt)+'</small></div>'+
    '<div class="buttonrow" style="flex-direction:column;gap:5px">'+startBtns+'</div></div>';
  }else if(s.activeCmd){
   const cap=hqSpendCap();
   const nextHint=nextImpulseTransitionHint();
   const endBtnTxt=impulseEndBtnLabel(s.activeCmd);
   if(s.activeCmd==='general'){
    const gp=Math.max(0,Number(s.generalPoints||0));
    h+='<div class="sidebox" style="margin:6px 0;padding:10px;background:#ecfdf5;border:1.5px solid #059669;border-radius:6px">'+
     '<div style="font-size:.9rem;color:#065f46;margin-bottom:4px"><b>⚡ 目前行動時段：一般主動行動（3.3.2d）</b></div>'+
     '<div style="font-size:.84rem;margin-bottom:8px">可用命令點：<b>'+gp+' 點</b>（可命令場上任意友軍，無法行動算子顯示灰階，結束時不保留點數；結束後'+esc(nextHint)+'）</div>'+
     button('finishHqImpulse',endBtnTxt,'primary wide','general')+
     '</div>';
   }else{
    const actHq=friendlyHqs().find(x=>x.id===s.activeCmd);
    if(actHq){
     const pts=Math.max(0,Number(s.tracks[actHq.id]||0));
     const spent=Number(s.hqSpentTurn?.[actHq.id]||0);
     const usable=Math.min(pts,Math.max(0,cap-spent));
     const saveAfter=isBnHq(actHq)?0:Math.min(pts,hqSaveCap(actHq));
     const boxTheme=(isCoHq(actHq)||isBnHq(actHq))
      ? {bg:'#eff6ff',bd:'#2563eb',fg:'#1e40af',tag:'🔵 藍框標示連指揮鏈內可啟動／可行動算子（無法行動者顯示灰階）'}
      : isCoStaff(actHq)
      ? {bg:'#fefce8',bd:'#ca8a04',fg:'#854d0e',tag:'🟡 黃框標示幕僚指揮鏈內可行動算子（無法行動者顯示灰階）'}
      : {bg:'#f0fdf4',bd:'#16a34a',fg:'#166534',tag:'🟢 綠框標示排指揮鏈內可行動算子（無法行動者顯示灰階）'};
     let subActBox='';
     if(isBnHq(actHq)&&!isNamedFireTeamFace(actHq)){
      const co=friendlyHqs().find(u=>isCoHq(u)&&!isNamedFireTeamFace(u)&&!s.coActivatedByBn&&!(s.activatedHqs||[]).includes(u.id));
      if(co){
       const okComms=inComms(actHq,co);
       subActBox='<div style="margin:6px 0;padding:6px 8px;background:#fff;border:1px solid #cbd5e1;border-radius:4px;font-size:.82rem"><b>營部啟動下屬（4.2.1a）</b>：'+
        (okComms?button('activateSubHq','花 1 點啟動「'+co.name+'」（獲得行動資格，待營行動結束後翻牌）','tiny secondary',co.id,usable<1):'<small style="color:#b45309">與連指揮部失聯，無法啟動</small>')+'</div>';
      }
     }else if(isCoHq(actHq)&&!isNamedFireTeamFace(actHq)&&s.coWasActivatedTurn!==false){
      const subs=sortCommandersForTier(friendlyHqs().filter(u=>hqTier(u)>=2&&!(s.activatedHqs||[]).includes(u.id)));
      if(subs.length){
       const canAny=usable>=1&&subs.some(sub=>!isNamedFireTeamFace(sub)&&!s.hqActivatedByCo?.[sub.id]&&inComms(actHq,sub));
       subActBox='<div style="margin:6px 0;padding:7px 8px;background:#fff;border:1px solid #bfdbfe;border-radius:4px;font-size:.82rem">'+
        '<div style="margin-bottom:4px"><b>📡 連部啟動排指揮部／幕僚（4.2.1a，各耗連部 1 點）</b><br><small style="color:#555">被啟動的幕僚或排<b>現在不會獲得點數</b>，而是將指揮表最上列標記翻至「<b>可用命令面</b>」獲得行動資格；待按下「<b>連行動結束</b>」後，再由玩家選擇先啟動幕僚或排並翻開行動牌決定命令點數！</small></div>'+
        (canAny?'<div class="buttonrow" style="margin-bottom:4px">'+button('activateAllSubHqs','一鍵啟動所有通訊內排部與幕僚','tiny secondary')+'</div>':'')+
        subs.map(sub=>{
         const nf=isNamedFireTeamFace(sub),already=Boolean(s.hqActivatedByCo?.[sub.id]),okC=!nf&&inComms(actHq,sub);
         const tagTxt=already?'<span style="color:#059669;font-weight:700">✓ 已翻至可用命令面（獲行動資格・待連行動結束後翻牌）</span>':nf?'<small style="color:#b45309">火力組面不可被啟動（4.1.4）</small>':!okC?'<small style="color:#b45309">失聯（無法啟動）</small>':button('activateSubHq','花 1 點啟動','tiny secondary',sub.id,usable<1);
         return '<div class="detailrow" style="padding:2px 0"><label>'+(isCoStaff(sub)?'[幕僚] ':'[排部] ')+esc(sub.name)+'</label><span>'+tagTxt+'</span></div>';
        }).join('')+'</div>';
      }
     }
     const netModeTag=s.coTacMode==='phone'?'☎️ 野戰電話網（紫色連線・4.3.4）':'📡 無線電網（棕色連線・4.3.5）';
     h+='<div class="sidebox" style="margin:6px 0;padding:10px;background:'+boxTheme.bg+';border:2px solid '+boxTheme.bd+';border-radius:6px">'+
      '<div style="font-size:.9rem;color:'+boxTheme.fg+';margin-bottom:3px"><b>🎖 目前行動時段：'+esc(actHq.name)+'</b>'+(isNamedFireTeamFace(actHq)?' <small>[火力組面僅能命令自身・4.1.4]</small>':'')+'</div>'+
      '<div style="font-size:.8rem;color:'+boxTheme.fg+';margin-bottom:4px">'+boxTheme.tag+'　｜　'+netModeTag+'</div>'+
      '<div style="font-size:.83rem;color:#1f2937;margin-bottom:4px">本時段尚可花費 <b>'+usable+' 點</b>　｜　持有 '+pts+' 點・已花 '+spent+'/'+cap+' 點'+(isBnHq(actHq)?'（營部不保留）':'・保留上限 '+hqSaveCap(actHq))+'</div>'+
      '<div style="font-size:.78rem;color:#4b5563;margin-bottom:6px">不再使用命令點數時請按下方按鈕（'+(saveAfter>0?'保留 '+saveAfter+' 點':'剩餘 0 點')+' ➔ '+esc(nextHint)+'）：</div>'+
      subActBox+
      button('finishHqImpulse',endBtnTxt,'primary wide',actHq.id)+
      '</div>';
    }
   }
  }
  if(hqs.length){
   const cap=hqSpendCap();
   const drawnSet=new Set(s.activatedHqs||[]),finSet=new Set(s.finishedHqs||[]);
   h+='<details class="cmd-chain-overview"><summary><span>🎖 全連指揮鏈狀態一覽（'+hqs.length+' 部・4.0 / 4.1）</span><small>展開 ▾</small></summary><div class="cco-body">'+
    sortCommandersForTier(hqs).sort((a,b)=>hqTier(a)-hqTier(b)).map(u=>{
     const pts=Number(s.tracks[u.id]||0),spent=Number(s.hqSpentTurn?.[u.id]||0),nf=isNamedFireTeamFace(u);
     const nfBadge=nf?'[火力組面・4.1.4] ':'';
     const stTxt=s.activeCmd===u.id?'🟢 進行中（'+pts+' 點・已用 '+spent+'/'+cap+'）':finSet.has(u.id)?'✓ 已完成（保留 '+pts+' 點）':isSubordinateActivatedForStep(u)&&!drawnSet.has(u.id)?'⚡ 已啟動（待 3.3.1c 抽鋼盔牌'+(pts>0?'・原存 '+pts+' 點':'')+'）':!drawnSet.has(u.id)?'⏸ '+nfBadge+'待輪到'+(pts>0?'（保留 '+pts+' 點）':''):pts+' 點';
     return '<div class="detailrow"><label>'+esc(u.name)+'</label><b class="mono" style="font-size:.8rem">'+stTxt+'</b></div>';
    }).join('')+
    '<div class="detailrow"><label>一般主動點（3.3.2d）</label><b class="mono" style="font-size:.8rem">'+(s.activeCmd==='general'?'🟢 進行中（'+Number(s.generalPoints||0)+' 點）':finSet.has('general')?'✓ 已完成':'⏸ 待輪到')+'</b></div></div></details>';
  }
 }
 if(s.phase==='combat'){
  const nextPc=G.nextPC(s),eligible=G.pcCandidates(s);
  const combatCells=!nextPc&&!(eligible.length>1)?getPendingCombatCells():[];
  const combatCell=combatCells[0]||null;
  if(nextPc)h+=button('checkPC','判定 '+G.nameAt(nextPc)+'・PC '+nextPc.pc+'（3.7.2）','primary wide',nextPc.x+','+nextPc.y);
  else if(eligible.length>1)h+=button('choosePC','抽牌決定同級 PC 順序（3.7.2）','primary wide');
  else if(combatCell){
   const duel=previewNextCombatDuel(combatCell);
   if(duel&&!duel.isEmpty){
    h+='<div class="combat-duel-preview">'+
     '<div class="cdp-head"><span>⚔ 待結算交戰（'+esc(duel.coord)+'・第 '+duel.idx+'/'+duel.total+' 筆）</span><small>'+(duel.side==='enemy'?'6.4.1 敵我同時還擊':'6.4 戰鬥檢定')+'</small></div>'+
     '<div class="cdp-vs"><b>攻擊方：'+esc(duel.atkWho)+'</b> ➔ <b style="color:#991b1b">受擊方：'+esc(duel.targetName)+'</b></div>'+
     '<div class="cdp-sub">'+esc(duel.breakdown)+'（單筆檢定僅抽 1 張牌；若 HIT 命中才加抽 1 張命中效果牌）</div>'+
    '</div>';
   }
   const stepLbl=(duel&&!duel.isUrban&&!duel.isEmpty)?'⚔ 抽牌檢定：攻擊「'+duel.targetShort+'」（'+duel.idx+'/'+duel.total+'）':'⚔ 結算 '+G.nameAt(combatCell)+' 交戰（3.7.4）';
   h+=button('stepCombatShot',stepLbl,'primary wide',combatCell.x+','+combatCell.y)+
      button('autoCombatCell','⚡ 快速結算 '+G.nameAt(combatCell)+' 本牌交戰（略過翻牌窗直接看動畫）','secondary wide',combatCell.x+','+combatCell.y)+
      (combatCells.length>1?button('autoCombatAll','⚡ 快速結算全部 '+combatCells.length+' 處交戰（略過翻牌窗直接看動畫）','flat wide'):'');
  }
 }
 return h+campaignUI.setupPanel(s);
}
function positionHint(k){const o=conf().objectives;if(k==='outpost')return '在第 2 列選擇前哨。';if(k.startsWith('way'))return '在第 '+o.waypointRows.join('、')+' 列選擇尚未使用的路線點。';const r=o[k+'Row'];return '在第 '+r+' 列放置'+objectiveName(k)+(k==='position'?'，須鄰接指定目標。':'。');}
function explainFlippedCard(cur){
 const card=cur.id===51?null:G.card(cur.id);
 if(!card)return '抽到重洗牌（不計張數，抽完後依 2.2.3 重洗）';
 if(/發現|集中火力/.test(cur.why))return isJamCard(card)?'抽到卡彈圖示 Jam!（不代表發現成功・2.8.2 / 8.5）':isSpotCard(card)?'出現準星圖示（成功・2.8.2）':'無準星圖示';
 if(/潛在接敵|PC/.test(cur.why))return card.contact?'出現接敵圖示（觸發敵軍・3.7.2）':'無接敵圖示（安全・3.7.2）';
 if(/掩蔽/.test(cur.why))return card.cover?'出現掩蔽圖示（找到掩蔽・4.2.2e）':'無掩蔽圖示（4.2.2e）';
 if(/滲透/.test(cur.why))return card.infiltrate?'出現滲透圖示（成功不暴露・4.2.2c）':'無滲透圖示（4.2.2c）';
 if(/重整/.test(cur.why))return card.rally?'出現重整圖示（重整成功・4.2.3）':'無重整圖示（4.2.3）';
 if(/HQ|事件/.test(cur.why))return card.hq?'出現 HQ 圖示（觸發事件・3.1）':'無 HQ 圖示（無事發生・3.1）';
 if(/射擊|效果/.test(cur.why))return '依牌面戰鬥結果欄判讀（6.4）';
 if(/命令/.test(cur.why))return '鋼盔啟動命令 '+card.command+' 點（4.1）';
 if(/主動/.test(cur.why))return '主動行動值 '+card.initiative+'（4.1）';
 if(/隨機數字|R#/.test(cur.why)&&card.rand)return 'R2='+card.rand[2]+'・R3='+card.rand[3]+'・R4='+card.rand[4]+'・R6='+card.rand[6]+'・R10='+card.rand[10]+'・R12='+card.rand[12]+'（1.2.7）';
 return '已翻開 #'+pad(cur.id);
}
function liveDrawLog(){
 if(!s.tableRun||!s.tableRun.shown)return '';
 const frames=piles.frames(s.tableRun).slice(0,s.tableRun.shown);
 return '<ul class="loglist">'+frames.reverse().map((f,idx)=>'<li><time>#'+(frames.length-idx)+'</time><b>'+esc(f.why)+'</b>：'+esc(explainFlippedCard(f))+'</li>').join('')+'</ul>';
}
function buildStickyFooterHtml(){
 const actCount=getActionableUnits().length;
 const needTier=isTable()&&!quick()&&s.phase==='orders'&&!!nextDrawTier();
 const showNext=!course()&&!s.outcome&&['orders','vehicles','command','initiative','setup'].includes(s.phase);
 const nextBtnHtml=showNext?button('nextUnit',actCount>0?'⏭ 下一個 ('+actCount+')':'⏭ 下一個','next-unit-btn dock-next-btn','',!needTier&&actCount===0):'';
 if(s.outcome){
  return '<footer class="dock-sticky-foot"><div class="dock-foot-primary">'+button('result','查看結算','primary wide')+'</div><div class="dock-foot-meta">'+lastRow()+button('undo','復原','flat tiny','',!history.length)+'</div></footer>';
 }
 if(!isTable()||quick()){
  const defOrd=piles.defaultOrder(s);
  const qBtn=defOrd&&defOrd.type==='advance'?button('advance',piles.label(s,defOrd),'primary dock-main-btn'):button('advance',s.phase==='review'?'進入下一回合':'完成此階段','primary dock-main-btn');
  return '<footer class="dock-sticky-foot"><div class="dock-foot-primary">'+nextBtnHtml+qBtn+'</div><div class="dock-foot-meta">'+lastRow()+button('undo','復原上一步','flat tiny','',!history.length)+'</div></footer>';
 }
 const setup=s.phase==='setup',missNext=setup?G.needed(s).find(k=>!s.objectives[k]):null;
 const advAct=s.phase==='patrolresult'?'patrolFinish':'advance';
 const advLbl=setup?'完成設置':s.phase==='patrolresult'?'結算本次巡邏':s.phase==='cleanup'?'結束回合':'完成此階段';
 let primaryBtnHtml='',subAdvHtml='';
 if(s.weatherDue){
  primaryBtnHtml=button('weatherCheck','抽牌檢定天候（3.1）','primary dock-main-btn');
 }else if(setup&&campaigns.moon(s)&&!s.vis){
  primaryBtnHtml=button('moonlightCheck','抽牌決定月光能見度','primary dock-main-btn');
 }else if(s.phase==='events'&&s.turn>=2&&!s.events?.[s.turn+'-friendly']){
  primaryBtnHtml=button('hqEvent','抽牌檢查友軍上級事件','primary dock-main-btn');
  subAdvHtml=button('advance',advLbl,'flat tiny');
 }else if(s.phase==='orders'){
  const curTier=nextDrawTier();
  if(s.activeCmd){
   primaryBtnHtml=button('finishHqImpulse',impulseEndBtnLabel(s.activeCmd),'primary dock-main-btn',s.activeCmd);
   subAdvHtml=button('advance','結束指揮階段','flat tiny');
  }else if(curTier){
   if(curTier.step==='3.3.2d')primaryBtnHtml=button('drawGeneralInit','抽取一般主動點','primary dock-main-btn');
   else if(curTier.hqs.length===1)primaryBtnHtml=button('drawHqCmd','啟動「'+curTier.hqs[0].name+'」','primary dock-main-btn',curTier.hqs[0].id);
   else primaryBtnHtml=button('openTierDraw','選擇啟動指揮官 ('+curTier.hqs.length+')','primary dock-main-btn');
   subAdvHtml=button('advance','略過至下一階段','flat tiny');
  }else{
   primaryBtnHtml=button(advAct,advLbl,'primary dock-main-btn');
  }
 }else if(s.phase==='combat'){
  const nextPc=G.nextPC(s),elig=G.pcCandidates(s),cCells=!nextPc&&!(elig.length>1)?getPendingCombatCells():[];
  if(nextPc){primaryBtnHtml=button('checkPC','判定 '+G.nameAt(nextPc)+'・PC '+nextPc.pc,'primary dock-main-btn',nextPc.x+','+nextPc.y);}
  else if(elig.length>1){primaryBtnHtml=button('choosePC','抽牌決定 PC 順序','primary dock-main-btn');}
  else if(cCells.length>=1){
   const duel=previewNextCombatDuel(cCells[0]);
   const lbl=(duel&&!duel.isUrban&&!duel.isEmpty)?'⚔ 抽牌：攻擊「'+duel.targetShort+'」('+duel.idx+'/'+duel.total+')':'⚔ 結算 '+G.nameAt(cCells[0])+' 交戰';
   primaryBtnHtml=button('stepCombatShot',lbl,'primary dock-main-btn',cCells[0].x+','+cCells[0].y);
   subAdvHtml=button('advance',advLbl,'flat tiny');
  }else{primaryBtnHtml=button(advAct,advLbl,'primary dock-main-btn');}
 }else if(s.phase==='enemy'){
  const enemies=s.units.filter(u=>u.side==='enemy'&&!u.casualty);
  const evKey=s.turn+'-enemy';
  if(s.turn>=2&&!s.events?.[evKey]){
   primaryBtnHtml=button('hqEvent','檢查敵軍上級事件','primary dock-main-btn');
   subAdvHtml=button('advance',advLbl,'flat tiny');
  }else if(enemies.length&&!s.enemyActedTurn?.[s.turn]){
   primaryBtnHtml=button('autoEnemyAct','執行敵軍活動 ('+enemies.length+')','primary dock-main-btn');
   subAdvHtml=button('advance',advLbl,'flat tiny');
  }else{
   primaryBtnHtml=button(advAct,advLbl,'primary dock-main-btn');
  }
 }else{
  primaryBtnHtml=button(advAct,advLbl,'primary dock-main-btn','',!!missNext);
 }
 return '<footer class="dock-sticky-foot">'+
  '<div class="dock-foot-primary">'+nextBtnHtml+primaryBtnHtml+'</div>'+
  '<div class="dock-foot-meta">'+lastRow()+'<span class="dock-foot-links">'+subAdvHtml+button('undo','復原','flat tiny','',!history.length)+'</span></div>'+
  '</footer>';
}
function renderSide(){
 if(holdLessonPanel)return;
 const panel=$('side'),dock=$('commandDock');
 if(course()){
  if(dock)dock.dataset.sideTab='course';
  const key=s.id+'-'+s.cursor;
  const stepChanged=panel.dataset.lessonStep!==key;
  panel.innerHTML=lessons.side(s.tableRun?drawProgress():'')+'<div class="sidebox" style="margin-top:8px;padding:8px 10px;font-size:.84rem;background:#f5f2e8;border:1px solid var(--line);border-radius:4px">目前為<b>野戰手冊逐步教學模式</b>（依手冊腳本引導）。若要自由點選我方算子開啟<b>完整第 4 章單位行動選單（4.2.1–4.2.4）</b>，請切換至正式任務：<div class="buttonrow" style="margin-top:6px">'+button('missions','進入正式戰役／獨立任務（開啟完整 4.2 行動選單）','primary wide','N')+'</div></div>';
  panel.dataset.lessonStep=key;
  if(stepChanged)panel.closest('.command-dock').scrollTop=0;
  return;
 }
 delete panel.dataset.lessonStep;
 if(s.tableRun||s.drawOrder){
  if(dock)dock.dataset.sideTab='draw';
  const order=s.tableRun?.order||s.drawOrder;
  const progress=s.tableRun?drawProgress():'請點上方行動牌背開始翻牌。';
  $('side').innerHTML='<section class="draw-guidance"><h3>'+esc(piles.label(s,order))+'</h3><p>'+esc(progress)+'</p>'+liveDrawLog()+'<div class="buttonrow">'+
   (s.tableRun?button('finishDrawRun','一次翻完剩餘抽牌','primary tiny')+button('last','檢視已翻的牌','tiny'):button('cancelDraw','取消待抽操作','tiny'))+'</div></section>';
  return;
 }
 const normTab=(sideTab==='intel'||sideTab==='log')?'intel':sideTab==='org'?'org':'play';
 if(dock)dock.dataset.sideTab=normTab;
 const stages=quick()?['ready','command','initiative','combat','review']:isTable()?['setup','events',...(conf().mode==='defense'?['enemy','orders']:['orders','enemy']),'retreat','vehicles','combat','cleanup']:['ready','command','initiative'];
 let cmdBadgeHtml='';
 if(isTable()&&!quick()&&s.phase==='orders'&&!s.outcome){
  const actHq=s.activeCmd&&s.activeCmd!=='general'?friendlyHqs().find(x=>x.id===s.activeCmd):null;
  const bCls=s.activeCmd==='general'?'cmd-gen':actHq?((isCoHq(actHq)||isBnHq(actHq))?'cmd-co':isCoStaff(actHq)?'cmd-staff':'cmd-plt'):'cmd-wait';
  const bTxt=s.activeCmd?(activeCmdName()+' · '+totalCmdPoints()+' 點'):(nextDrawTier()?.step||'待啟動');
  cmdBadgeHtml='<span class="dock-cmd-pill '+bCls+'">'+esc(bTxt)+'</span>';
 }
 const stickyTop='<div class="dock-sticky-top">'+
  '<div class="dst-row1">'+
   '<div class="dst-turn"><b class="dst-rnum">R'+pad(s.turn)+'</b><span class="dst-phase">'+esc(s.outcome?'已結算':G.phaseNames[s.phase]||'巡邏結算')+(isTable()?' <small>/'+campaigns.turnLimit(s)+'</small>':'')+'</span></div>'+
   cmdBadgeHtml+
   '<div class="dst-aids">'+button('playerAids','行動選單','tiny','action')+button('playerAids','敵軍表','tiny','enemy')+button('lessonTurnGuide','流程','tiny')+'</div>'+
  '</div>'+
  '<div class="phase-track compact-track">'+stages.map((p,i)=>'<i class="'+(p===s.phase?'on':i<stages.indexOf(s.phase)?'past':'')+'"></i>').join('')+'</div>'+
  '</div>';

 let playBody='';
 if(s.outcome)playBody='<h3>'+(isTable()&&conf().mode==='patrol'?'三次巡邏已結算':s.outcome==='win'?'任務完成':'任務結束')+'</h3><p class="hint">'+esc(s.log.at(-1)?.text)+'</p>';
 else playBody=quick()?quickPanel():isTable()?tablePanel():(trainingPanel()+'<div class="sidebox" style="margin-top:8px;padding:8px 10px;font-size:.84rem;background:#f5f2e8;border:1px solid var(--line);border-radius:4px">目前為<b>基礎移動演練模式</b>。若要使用<b>完整第 4 章單位行動選單（4.2.1–4.2.4）</b>，請切換至正式戰役任務：<div class="buttonrow" style="margin-top:6px">'+button('missions','切換至正式任務（開啟完整 4.2 行動選單）','secondary wide','N')+'</div></div>');

 const combatBoxHtml=renderCombatReplayBox();
 const enemyBoxHtml=renderEnemyActivityReportBox();
 const intelCount=(lastCombatReplay&&lastCombatReplay.turn===s.turn?(lastCombatReplay.records?.length||0):0)+(s.enemyActReport&&s.enemyActReport.turn===s.turn?(s.enemyActReport.entries?.length||0):0);
 const friendlyCount=isTable()?s.units.filter(u=>u.side==='friendly'&&!u.casualty).length:s.units.length;

 const intelBody=((combatBoxHtml+enemyBoxHtml)||'<p class="hint" style="margin:0 0 8px">本回合尚無交戰重播或敵軍活動查表明細；發生戰鬥或敵軍行動後將自動記錄於此。</p>')+
  (isTable()&&s.phase!=='setup'?'<div class="buttonrow" style="margin-bottom:8px">'+button('ledger','📋 開啟命令軌／彈藥／傷亡完整紀錄','secondary wide')+'</div>':'')+
  '<div class="intel-log-sec"><h3>📜 任務日誌</h3>'+logView()+'</div>';

 const orgBody=goalBox()+'<p class="hint" style="margin:8px 2px 4px;font-size:.8rem">下方列出友軍各排編組與命令標記明細（點選算子可切換至行動分頁）：</p>';

 const mainTabs='<div class="dock-main-tabs" role="tablist">'+
  '<button type="button" data-action="tab" data-value="play" class="dmt-btn'+(normTab==='play'?' on':'')+'">⚡ 指揮與行動</button>'+
  '<button type="button" data-action="tab" data-value="intel" class="dmt-btn'+(normTab==='intel'?' on':'')+'">⚔ 戰報／敵情'+(intelCount>0?' <i class="dmt-badge">'+intelCount+'</i>':'')+'</button>'+
  '<button type="button" data-action="tab" data-value="org" class="dmt-btn'+(normTab==='org'?' on':'')+'">🪖 編組／目標 <small>'+friendlyCount+'</small></button>'+
  '</div>';

 $('side').innerHTML='<section class="cardbox dock-cardbox">'+
  stickyTop+
  mainTabs+
  '<div class="dock-scroll-body">'+
   '<div class="dock-pane'+(normTab==='play'?' is-active':'')+'" data-pane="play">'+playBody+'</div>'+
   '<div class="dock-pane'+(normTab==='intel'?' is-active':'')+'" data-pane="intel">'+intelBody+'</div>'+
   '<div class="dock-pane'+(normTab==='org'?' is-active':'')+'" data-pane="org">'+orgBody+'</div>'+
  '</div>'+
  buildStickyFooterHtml()+
  '</section>';
}
function renderMobileBar(){
 const bar=$('mobileActionBar');
 if(!bar)return;
 const en=window.FOF_LANG==='en';
 const phaseName=s.outcome?(en?'Ended':'已結算'):(G.phaseNames[s.phase]||'');
 let pts='';
 if(isTable()&&!quick()&&s.phase==='orders'){
  pts=' · '+totalCmdPoints()+(en?' pts':' 點');
 }else if(quick()&&(s.phase==='command'||s.phase==='initiative')){
  pts=' · '+(s.points||0)+(en?' pts':' 點');
 }
 const primaryBtn=$('side')?.querySelector('.dock-sticky-foot button.primary:not([disabled])')||$('side')?.querySelector('button.primary:not([disabled])');
 const primaryLabel=primaryBtn?primaryBtn.textContent.trim():'';
 const jumpLabel=en?'Panel':'行動面板';
 const nextLabel=en?'Next':'下一個';
 const showNext=!course()&&!s.outcome&&['orders','vehicles','command','initiative','setup'].includes(s.phase);
 bar.innerHTML='<div class="mab-info"><span class="mab-turn">T'+pad(s.turn)+'</span><span class="mab-phase">'+esc(phaseName+pts)+'</span></div>'+
  '<div class="mab-acts">'+
   (showNext?'<button type="button" class="tiny mab-next" id="mabNext">'+esc(nextLabel)+'</button>':'')+
   (primaryLabel?'<button type="button" class="primary mab-primary" id="mabPrimary">'+esc(primaryLabel)+'</button>':'')+
   '<button type="button" class="tiny mab-jump" id="mabJump">'+esc(jumpLabel)+'</button>'+
  '</div>';
 const nEl=$('mabNext');
 if(nEl)nEl.onclick=()=>jumpNextActionableUnit();
 const pEl=$('mabPrimary');
 if(pEl&&primaryBtn)pEl.onclick=()=>primaryBtn.click();
 const jEl=$('mabJump');
 if(jEl)jEl.onclick=()=>{
  const side=$('side');
  if(!side)return;
  const r=side.getBoundingClientRect();
  if(r.top<window.innerHeight*0.5&&r.bottom>120){
   $('board')?.scrollIntoView({behavior:'smooth',block:'start'});
  }else{
   side.scrollIntoView({behavior:'smooth',block:'start'});
  }
 };
 let toast=$('mobileUnitToast');
 const briefU=mobileBriefUnitId?s.units.find(x=>x.id===mobileBriefUnitId&&x.side==='friendly'&&!x.casualty):null;
 if(briefU&&window.innerWidth<=768&&!$modal.open){
  if(!toast){
   toast=document.createElement('aside');
   toast.id='mobileUnitToast';
   toast.className='mobile-unit-toast';
   document.body.appendChild(toast);
  }
  const actList=summarizeLegalActionsZh(briefU);
  const actionableAll=getActionableUnits();
  const posIdx=actionableAll.findIndex(x=>x.id===briefU.id);
  toast.innerHTML='<div class="toast-head"><b>📍 '+esc(briefU.name)+'（'+esc(G.nameAt(briefU))+'）'+(posIdx>=0?'・'+(posIdx+1)+'/'+actionableAll.length:'')+'</b><button type="button" class="toast-close" data-action="dismissMobileBrief" aria-label="關閉說明">×</button></div>'+
   '<p>'+esc(describeUnitRoleZh(briefU))+'</p>'+
   (actList.length?'<p style="margin-top:3px;color:#065f46"><b>可行動作</b>：'+esc(actList.join('、'))+'</p>':'')+
   '<div class="toast-acts">'+(isTable()&&!quick()?button('openUnitMenu','開啟行動選單','tiny primary',briefU.id):'')+button('nextUnit','下一個 ▸','tiny next-unit-btn')+'</div>';
  toast.hidden=false;
 }else if(toast){
  toast.hidden=true;
 }
 // Collapsible phase guide on mobile
 const guide=$('side')?.querySelector('.phase-guide');
 if(guide&&!guide.querySelector('.phase-guide-toggle')){
  const isMobile=window.innerWidth<=768;
  const pref=localStorage.getItem('fof_guide_expanded');
  const expanded=pref!==null?pref==='1':!isMobile;
  guide.classList.toggle('collapsed',!expanded);
  const tbtn=document.createElement('button');
  tbtn.type='button';
  tbtn.className='phase-guide-toggle';
  const setTxt=()=>{
   const col=guide.classList.contains('collapsed');
   tbtn.textContent=en?(col?'More ▾':'Less ▴'):(col?'展開說明 ▾':'收合 ▴');
  };
  setTxt();
  tbtn.onclick=()=>{
   const nowCol=guide.classList.toggle('collapsed');
   localStorage.setItem('fof_guide_expanded',nowCol?'0':'1');
   setTxt();
  };
  guide.appendChild(tbtn);
 }
}
function render(){unitMenuMemo.clear();if(lastCombatReplay&&lastCombatReplay.turn!==s.turn)lastCombatReplay=null;renderHero();commandDisplay.render();renderBoard();renderPiles();renderSide();renderRoster();updateMobileSummary();renderMobileBar();queueMicrotask(showPending);}
function missionMenu(tab='quick'){
 const tabs=[['quick','快速與教學'],['N','諾曼第'],['K','洛東江'],['H','傷心嶺'],['V','越南']];
 let body='<div class="book-tabs">'+tabs.map(([k,label])=>button('missions',label,tab===k?'on':'',k)).join('')+'</div>';
 if(tab==='quick'){
  body+='<h3>野戰手冊 1</h3>'+button('courses','基礎訓練・六次逐步演練','primary wide','1')+
   '<h3>野戰手冊 2</h3>'+button('courses','進階作戰・七堂逐步教學','primary wide','2')+
   '<h3>城鎮戰演練（第 13 章）</h3>'+missionChoice('U1','U1','順化街廓與圍院攻堅（13.0–13.9）','3 × 3 城鎮街廓・相連建築／路障破障／圍院／多層屋頂')+
   '<h3>自由演練</h3>'+missionChoice('T1','01','啟動與移動','固定地圖・七枚算子・自動判定')+
   '<h3>單人快戰</h3>'+missionChoice('Q1','Q1','特雷維耶爾快戰','六個班・十回合・接敵與戰鬥自動結算');
 }else{
  const book=window.FOF_BOOKS?.[tab];
  const list=book?.missions||[];
  body+='<p class="hint">獨立任務模式：可直接單獨遊玩以下任一「'+esc(book?.label||tab)+'」劇本，不需綁定連續戰役進度。</p>';
  body+=list.map(m=>{
   const sub=[m.cols&&m.rows?m.cols+'×'+m.rows:'',m.turns?m.turns+' 回合':'',m.date||''].filter(Boolean).join('・');
   return missionChoice(m.id,m.id,m.title,sub||'獨立劇本');
  }).join('');
 }
 dialog('missions','獨立任務選單',body);
}
function missionChoice(id,code,n,sub){return '<button class="choice" data-action="missionInfo" data-value="'+id+'"><span class="code">'+code+'</span><span><strong>'+esc(n)+'</strong><small>'+esc(sub)+(slots[id]?' ・ 已有進度':'')+'</small></span></button>';}
function entryBrief(id,enter,back,context=''){
 const m=G.scenario(id);
 const heading=campaigns.labels[m.book]+'戰役・'+id+' '+m.title;
 const controls='<div class="buttonrow">'+button('enterMission','進入棋桌','primary')+button('entryBack','上一步')+'</div>';
 dialog('missionEntry','任務簡報', '<h3 class="entry-title">'+esc(heading)+'</h3>'+
  (context?'<p class="hint">'+esc(context)+'</p>':'')+campaignUI.missionBriefing(m)+controls,{enter,back});
}
function dismissPanel(){
 if(modal==='missionEntry')modalData.back();
 else close();
}
function missionInfo(id,atTable=false,formation){
 const m=G.scenario(id);
 let body=m?.urbanScenario
  ? '<p>'+esc(m.brief)+'</p><h3>勝利條件</h3><p>'+esc(m.objective)+'</p><h3>城鎮戰規則與設置（13.0–13.9）</h3><ul>'+m.setupNotes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>'
  : m?campaignUI.missionBriefing(m):'<p>全體七枚算子從 B0 出發。全部抵達第 3 列即完成演練，沒有回合上限。</p><ol><li>抽取命令牌，依大數字取得排部命令。</li><li>點選編組中的單位，再點選相鄰地形。單位移動耗 1 點，同牌全排移動耗 2 點。</li><li>結束排部命令後，讀取下一張牌的小數字，折半捨去，作為一般主動點。</li></ol><p class="tagline">《野戰手冊 1》頁 7–14。手冊牌序重現前五回合，另可選擇隨機開局。</p>';
 if(id==='Q1')body=quickIntro();
 else if(m&&m.book){
  body+=button('camRef','查看任務書設置圖','secondary',m.id+'|'+m.mapPage);
  if(atTable){
   body+='<div class="buttonrow">'+button('close','返回棋桌','primary')+button('camHistory','閱讀戰役背景','',m.book)+'</div>';
   dialog('missionInfo',title(id),body,id);return;
  }
  if(slots[id])body+='<p class="hint">已存進度・第 '+slots[id].turn+' 回合</p>';
  body+=campaignUI.form(m.book,formation);
 }else if(m&&atTable){
  body+='<div class="buttonrow">'+button('close','返回棋桌','primary')+'</div>';
  dialog('missionInfo',title(id),body,id);return;
 }
 if(slots[id])body+='<div class="buttonrow">'+button('resume',m&&id!=='Q1'?'進入棋桌':id===s.id&&!s.series?'返回棋桌':'繼續已存進度','primary',id)+button('restart','重新設置','',id)+'</div>';
 else body+='<div class="buttonrow">'+button('start',id==='Q1'?'開始快戰':m?'進入棋桌':'使用示範牌序','primary',id)+(m?'':button('start','隨機開局','','random'))+'</div>';
 body+='<div class="buttonrow">'+(m&&m.book&&id!=='Q1'?button('camMissions','返回'+campaigns.labels[m.book]+'戰役','flat tiny',m.book):button('missions','任務選單','flat tiny'))+'</div>';
 dialog('missionInfo',m&&id!=='Q1'?'任務簡報・'+m.id+' '+title(id):title(id),body,id);
}
function quickIntro(){return '<p>以諾曼第第一項任務的 4 × 3 地圖、十回合時限與原版行動牌，進行可獨立完成的快戰改編。</p><h3>目標</h3><p>十回合結束時，肅清第 1、2 列，並讓友軍留在已肅清的 A3 和 D3。</p><h3>本模式的改編規則</h3><ul><li>六枚班算子各有三階。全連共用鋼盔命令點，每回合最多 6 點，下回合最多保留 3 點；另抽一張讀左上角的小數字取得主動點。</li><li>移動一格、嘗試尋找掩蔽或重整各花 1 點。每個班每回合至多移動一次。掩蔽成功給予 +2，移動後失去。</li><li>雙方戰鬥時自動檢查有友軍的 PC，接敵以同格的一階敵方算子表示。每枚未壓制友軍提供 −1 敵方檢定修正，最多 −3。友軍檢定採地形值、掩蔽與暴露（−2）。</li><li>HIT 減一階並壓制，PIN 壓制，MISS 無效果。無敵軍同牌時於整理階段恢復。全體退場或回合用盡時結算。</li></ul><p class="tagline">正式任務的編制、命令鏈、事件、射界與特殊兵種另收在「諾曼第戰役」輔助棋桌。</p>';}
function quickPanel(){
 const u=selectedUnit();
 const help={ready:'抽行動牌取得全連共用命令。',command:'選擇友軍，再點虛線目的牌；也可花 1 點尋找掩蔽或重整。',initiative:'左上角的小數字提供主動點。用完後即可進入雙方戰鬥階段。',combat:'依規則 3.7.2 與 3.7.4 逐項結算每個潛在接敵（PC）與戰鬥檢定。',review:'已完成接敵、戰鬥與整理。'};
 let h='<div class="selected-info" style="margin-bottom:8px;padding:6px 8px;background:rgba(139,94,26,.08);border:1px solid rgba(139,94,26,.28);border-radius:4px;font-size:.82rem"><b>目前為「快戰改編模式」</b>：精簡了命令鏈與行動選單。若要體驗第 4 章完整單位行動選單（4.2.1–4.2.4），請切換至正式戰役或獨立任務。<div class="buttonrow" style="margin-top:4px">'+button('missions','切換至正式戰役／獨立任務','tiny primary')+'</div></div>'+
  '<div class="command-strip"><span>可用命令 <b>'+s.points+'</b></span><small>保留 '+s.saved+'</small></div><p class="hint">'+help[s.phase]+'</p>';
 if((s.phase==='review'||s.phase==='combat')&&s.roundReport?.length)h+='<p class="mini-check">'+s.roundReport.slice(-5).map(esc).join('<br>')+'</p>';
 if(u)h+=buildUnitChineseBrief(u)+'<div class="selected-info"><b>'+esc(u.name)+'</b>　'+u.steps+' 階　'+(u.pinned?'壓制 ':'')+(u.covered?'掩蔽 ':'')+G.nameAt(u)+'</div><div class="actionpair">'+button('qact','尋找掩蔽','tiny','cover',!Q.canAct(s,u,'cover'))+button('qact','重整','tiny','rally',!Q.canAct(s,u,'rally'))+'</div>';
 else if(getActionableUnits().length)h+='<div class="buttonrow">'+button('nextUnit','下一個可行動算子（共 '+getActionableUnits().length+' 枚） ▸','next-unit-btn wide')+'</div>';
 return h+'<div class="buttonrow">'+button('advance',Q.nextActionLabel(s),'primary wide')+'</div><div class="row">'+button('brief','快戰規則','flat tiny')+button('undo','復原上一步','flat tiny','',!history.length)+'</div>';
}
function guide(){
 openPlayerAidModal('guide');
}
function cellControls(c){
 let b='<p class="mini-check"><b>牌面狀態</b>：'+esc(G.cardStatusLabel(s,c))+(c.y>0?'　｜　步兵容量 '+G.infantryStepsAt(s,c)+'/16 階（傷亡不計・1.2.3G）':'')+'</p>';
  const needed=G.needed(s),ref=needed.find(k=>!s.objectives[k]);
  if(s.phase==='setup'&&needed.length){
   if(ref)b+='<p class="hint">'+esc(positionHint(ref))+'</p>';
   b+='<div class="buttonrow">'+needed.map(k=>{
    const here=s.objectives[k]&&G.same(s.objectives[k],c);
    const label=(here?'✓ ':'放置')+objectiveName(k);
    const cls=k===ref?'primary':here?'highlight':'secondary';
    return button('putObj',label,cls,k);
   }).join('')+'</div>';
  }
  if(c.pc){
   b+='<p>潛在接敵　<b>'+(c.hidden?'?':c.pc)+'</b></p>';
   if(G.pcCandidates(s).length>1&&!G.nextPC(s))b+=button('choosePC','抽牌決定同級 PC 順序','primary');
   else b+=button('checkPC','判定接敵','primary','',G.nextPC(s)!==c);
  }
  if(c.contactDetail)b+='<div class="selected-info">'+esc(c.contactDetail)+'</div>';
  if(!b)b+='<p class="hint">系統會依抽牌與規則自動配置本牌的算子與標記。</p>';
  return b;
}
const M=window.FOF_MARKERS;
function options(rows,current=''){
 return rows.map(([v,n])=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(n)+'</option>').join('');
}
function configureMark(art,existing=null,legacy=null){
 const def=catalog.get(art);if(!def)return;
 const origin=existing||focus,cell=G.at(s,origin),at=G.nameAt(cell);
 const role=M.role(art),on=G.unitsAt(s,cell).filter(u=>u.side!=='marker');
 let body='';
 if(role==='cover'){
  body='<fieldset class="formgroup"><legend>在此掩蔽內的算子</legend>'+on.map(u=>'<label><input name="occupants" type="checkbox" value="'+esc(u.id)+'" '+(existing&&u.shelter===existing.id?'checked':'')+'> '+esc(u.name)+'</label>').join('')+'<small>留空即在本牌放置一處無人佔據的掩蔽。</small></fieldset>';
  if(['bunker','pillbox'].includes(art)){const fixed=Number.isFinite(existing?.facing);body+='<label class="formgroup">工事射界<select id="fortFacing" '+(fixed?'disabled':'')+'>'+options([['','選擇箭頭朝向'],...['上','右上','右','右下','下','左下','左','左上'].map((n,i)=>[String(45*i),n])],fixed?String(existing.facing):'')+'</select></label>';}
 }else if(role==='direction'||role==='boundary'){
  const boundary=role==='boundary';
  const lines=s.map.filter(p=>{const dx=Math.abs(p.x-cell.x),dy=Math.abs(p.y-cell.y);return boundary?dx+dy===1:!G.same(p,cell)&&(!dx||!dy||dx===dy);});
  body='<div class="formgroup"><label for="markDirection">'+(boundary?'鐵絲網放在 '+at+' 與哪張牌之間？':'從 '+at+' 射向哪一張牌？')+'</label><select id="markDirection">'+options([['',boundary?'選擇相鄰牌':'選擇目標牌'],...lines.map(p=>[G.nameAt(p),G.nameAt(p)])],existing?.toward||'')+'</select></div>';
 }else if(role==='target'||role==='vof'||role==='claymore'){
  let rows=[];
  if(role==='claymore')rows.push(['card','預置於本牌，尚未觸發']);
  if(role==='vof'){
   rows=[['top','牌外射入，影響全牌']];
   if(!art.startsWith('incoming-'))rows.push(['friendly','同牌友軍射出，置右上'],['enemy','同牌敵軍射出，置左下']);
  }
  if(art==='unspotted'&&on.some(u=>u.side==='enemy'))rows.push(['card','本牌全部敵軍']);
  const stackTarget=['conc','grenade','mine-blast'].includes(art);
  if(stackTarget)for(const cover of M.shelters(s,cell)){
   if(on.some(u=>u.shelter===cover.key))rows.push(['stack:'+cover.key,'掩蔽疊・'+cover.label]);
  }
  if(!art.startsWith('incoming-'))for(const u of on){
   if(stackTarget&&u.shelter||art==='unspotted')continue;
   if(art.startsWith('kr-fpl')&&!/重機槍|\.30|\.50|HMG|hm[0-9]/i.test([u.name,u.art,u.abbr].join(' ')))continue;
   if(role==='vof'&&!/雪曼|坦克|戰車|車輛|戰車砲|吉普|半履帶|sherman|panzer|vehicle|truck|jeep|tank|M5|M10|veh-/i.test([u.name,u.art].join(' ')))continue;
   rows.push(['unit:'+u.id,'算子・'+u.name]);
  }
  const value=existing?.coverId?'stack:'+existing.coverId:existing?.members?.length?'unit:'+existing.members[0]:existing?.scope||'';
  body='<div class="formgroup"><label for="markTarget">標記作用對象</label><select id="markTarget">'+options([['','選擇對象'],...rows],value)+'</select></div>';
 }
 body+='<div class="buttonrow">'+button('commitMark',existing?'更新標記':'放置標記','primary')+(existing?button('removeAsk','移出棋桌','',existing.id):'')+'</div>';
 dialog('marker',at+'・'+def.name.split(' · ')[0],body,{art,id:existing?.id,legacy,cell:{x:cell.x,y:cell.y}});
}
function applyMark(){
 const {id,art,legacy,cell}=modalData||{},def=catalog.get(art),at=cell&&G.at(s,cell);
 if(!def||!at)return;
 const target=$('markTarget')?.value,toward=$('markDirection')?.value;
 if(target===''||toward===''||$('fortFacing')?.value==='')return tell('請先選擇標記的作用對象或射向。');
 const occupants=[...document.querySelectorAll('input[name="occupants"]:checked')].map(el=>el.value);
 const warning=M.occupancyError(art,s.units.filter(u=>occupants.includes(u.id)));if(warning)return tell(warning);
 const old=id&&s.units.find(u=>u.id===id);
 if(id&&!old)return;
 const ok=edit(()=>{
  const on=G.unitsAt(s,at),owner=target?.startsWith('unit:')&&on.find(u=>u.id===target.slice(5)&&u.side!=='marker');
  if(['exposed','pinned'].includes(art)&&owner){
   owner[art]=true;if(old)s.units=s.units.filter(m=>m!==old);
  }else{
   if(['grenade-miss','crossfire','unspotted'].includes(art)&&(on.some(m=>m.art===art&&m!==old)||at.marks.some((m,i)=>i!==legacy&&M.symbol(m)===art))){tell('本牌已有這枚標記。');return false;}
   let m=old;
   if(!m){const name=def.name.split(' · ')[0];m=G.piece('u'+(++s.serial),name,name,1,at.x,at.y,'marker',art);s.units.push(m);}
   m.art=art;
   delete m.coverId;delete m.members;delete m.toward;delete m.scope;
   if($('fortFacing'))m.facing=Number($('fortFacing').value);
   if(toward)m.toward=toward;
   if(owner){m.members=[owner.id];m.scope='unit';}
   else if(target?.startsWith('stack:')){m.coverId=target.slice(6);m.scope='stack';}
   else if(target)m.scope=target;
   if(M.role(art)==='cover'){
    for(const u of on.filter(u=>u.side!=='marker')){
     if(occupants.includes(u.id)&&u.shelter!==m.id){M.leave(s,u);u.shelter=m.id;}
     else if(!occupants.includes(u.id)&&u.shelter===m.id)M.leave(s,u);
    }
   }
  }
  if(Number.isInteger(legacy))at.marks.splice(legacy,1);
  G.note(s,at&&G.nameAt(at)+'・'+(old?'更新':'放置')+def.name.split(' · ')[0]);return true;
 });
 if(ok){close();tell('已更新棋桌標記');}
}
function shelterField(u){
 const covers=M.shelters(s,G.at(s,u));
 if(!covers.length)return '';
 return '<label for="shelterKey">所在掩蔽</label><select id="shelterKey">'+options([['','掩蔽外'],...covers.map(c=>[c.key,c.label])],u.shelter)+'</select>';
}
function unitDialog(id){
 const u=s.units.find(q=>q.id===id);if(!u)return;
 const face=u.side==='marker'&&!catalog.has(u.art)?M.symbol(u.name,s,G.at(s,u)):faceOf(u);
 if(u.side==='marker'&&catalog.has(face)&&isTable()&&!quick()&&!s.outcome){configureMark(face,u);return;}
 const art=catalog.get(face);
 const st=[u.steps+' 階',u.experience&&campaigns.gradeNames[u.experience],u.exposed&&'暴露',u.pinned&&'受壓制',u.covered&&(u.upperStory==='tower'?'教堂塔樓':u.upperStory?'上層掩蔽':'掩蔽'),u.casualty&&'傷亡'].filter(Boolean).join('・');
 let b='<div class="unitrow" data-unit-key="'+esc(u.id)+'" data-piece-name="'+esc(u.name)+'" data-piece-art="'+esc(face||'')+'" data-piece-info="'+esc([G.nameAt(u),st].filter(Boolean).join('　'))+'" '+(u.side==='marker'?'data-marker="" ':'')+'tabindex="0">'+(art?(u.side==='marker'?pic(art.art,'piece-icon'):FOF_COUNTERS.picture(s,u,pic,esc,'piece-icon')):'')+'　<div><b>'+esc(u.name)+'（'+esc(shortAbbr(u))+'）</b><br><small>位置 '+G.nameAt(u)+(st?'　｜　'+esc(st):'')+(u.ammo!=null?'　｜　彈藥 '+u.ammo:'')+'</small></div></div>';
 if(u.side==='friendly')b+=buildUnitChineseBrief(u);
 if(isTable()&&!quick()&&!s.outcome&&u.side==='friendly'&&!u.casualty){
  b+=buildUnitActionMenu(u,true);
 }else if(u.side==='enemy'){
  b+='<p class="hint">敵方算子於敵軍活動階段（3.4）與雙方戰鬥階段（3.7）依規則自動結算。</p>';
 }
 b+='<div class="buttonrow" style="margin-top:8px">'+button('close','關閉選單','secondary wide')+'</div>';
 dialog('unit','單位行動選單・'+u.name+'（'+G.nameAt(u)+'）',b,id);
}
function library(cat='friendly',q=''){
 const pool=[...catalog.values()].filter(t=>FOF_COUNTERS.permitted(s,t)&&t.category===cat&&(FOF_COUNTERS.title(t.id)+' '+t.name+' '+t.id).toLowerCase().includes(q.toLowerCase()));
 const list=pool.map(t=>'<button data-action="placePiece" data-value="'+esc(t.id)+'" data-piece-art="'+esc(t.id)+'" data-piece-name="'+esc(FOF_COUNTERS.title(t.id))+'">'+pic(t.art,'','')+'<span>'+esc(FOF_COUNTERS.title(t.id))+'</span></button>').join('');
 if(modal==='library'&&document.getElementById('pieceList')){$('pieceList').innerHTML=list;return;}
 dialog('library','放置算子・'+G.nameAt(focus),'<div class="formgroup"><select id="pieceCat"><option value="friendly">友軍</option><option value="enemy">敵軍</option><option value="marker">遊戲標記</option></select><input id="pieceQuery" type="search" placeholder="搜尋名稱或代號" aria-label="搜尋算子"></div><div id="pieceList" class="gallery">'+list+'</div><p class="tagline">找不到所需算子時，可以名稱建立自訂棋子。</p><div class="buttonrow"><input id="customName" class="control" maxlength="40" placeholder="自訂名稱" aria-label="自訂名稱">'+button('customPiece','放置')+'</div>');
}
function combatOptions(target){return s.units.filter(u=>u.side!=='marker'&&!u.casualty&&(!target||u.id!==target.id)).map(u=>'<option value="'+esc(u.id)+'">'+esc(G.nameAt(u)+'・'+u.name)+'</option>').join('');}
function resolveDiscoveredCover(c,u){
 // 5.2.2B, 5.3.1 & 5.3.3 Place discovered Cover marker (rolling Mission Book Urban Cover Table on Farm/Village/Church!)
 const t=c&&!c.faceDown?G.terrain(c.t):null;
 let baseMark='基本掩蔽 +1',extraMsg='';
 if(t?.building){
  const bk=conf()?.book||'N';
  if(bk==='N'){
   const r8=G.draw(s,1,'城鎮掩蔽表檢定・R8（5.3.3）')[0]?.rand?.[8]||6;
   baseMark=r8<=2?'堅固建築 +3':r8<=5?'輕型建築 +2':'基本掩蔽 +1';
  }else if(bk==='V'){
   const r5=G.draw(s,1,'越南村莊掩蔽表檢定・R5（5.3.3）')[0]?.rand?.[5]||2;
   baseMark=r5===1?'堅固建築 +3':'輕型建築 +2';
  }else{
   const r5=G.draw(s,1,'洛東江村莊掩蔽表檢定・R5（5.3.3）')[0]?.rand?.[5]||5;
   baseMark=r5<=2?'堅固建築 +3':r5<=4?'輕型建築 +2':'基本掩蔽 +1';
  }
  if(/建築/.test(baseMark)){
   const isStrong=/堅固/.test(baseMark);
   if(t.multiStory){
    const upMk='上層掩蔽 +'+(isStrong?'3':'2');
    if(!c.marks.includes(upMk))c.marks.push(upMk);
    extraMsg='（5.2.2B / 5.3.3 多層建築：額外獲得「'+upMk+'」，不計入掩蔽潛力）';
   }
   if(t.op){
    if(!c.marks.includes('教堂塔樓 +3'))c.marks.push('教堂塔樓 +3');
    extraMsg+='（5.2.2B / 5.3.3 教堂 OP：額外獲得「教堂塔樓 +3」，容量 1 階，不計入掩蔽潛力）';
   }
  }
 }
 // Increment ×N if same cover label already exists so G.coverCountAt(c) accurately tracks Cover Potential (5.3)!
 const existIdx=c.marks.findIndex(m=>m===baseMark||m.startsWith(baseMark+' ×'));
 if(existIdx>=0){
  const curN=Number(/×\s*(\d+)/.exec(c.marks[existIdx])?.[1]||1);
  c.marks[existIdx]=baseMark+' ×'+(curN+1);
 }else{
  c.marks.push(baseMark);
 }
 u.covered=true;u.exposed=true;delete u.upperStory;
 return '「'+baseMark+'」'+extraMsg;
}
function unitCoverBonus(u,c,hasWreckCover=false){
 // 5.3.1–5.3.4 Cover marker NCM bonus (+1 Basic/Foxhole/Wreck, +2 Trench/Light Bldg, +3 Bunker/Strong Bldg/Cave/Steeple, +4 Pillbox)
 if(!u?.covered)return hasWreckCover?1:0;
 if(u.upperStory==='tower')return 3;
 if(u.upperStory)return c?.marks.some(m=>/上層掩蔽\s*\+3|堅固建築/.test(m))?3:2;
 let best=hasWreckCover?1:0;
 for(const m of c?.marks||[]){
  if(/碉堡/.test(m))best=Math.max(best,4);
  else if(/掩體|堅固建築|洞穴/.test(m))best=Math.max(best,3);
  else if(/戰壕|輕型建築/.test(m))best=Math.max(best,2);
  else if(/散兵坑|基本掩蔽|^掩蔽|^殘骸/.test(m))best=Math.max(best,1);
 }
 return Math.max(1,best);
}
function autoNcmFor(u){
 if(!u)return 0;
 const c=G.at(s,u),t=c&&!c.faceDown?G.terrain(c.t):null;
 let ncm=Number(t?.cover||0)+unitCoverBonus(u,c,false);
 if(u.pinned)ncm+=1;
 if(u.exposed)ncm-=1;
 return Math.max(-4,Math.min(6,ncm));
}
function tableDraw(){
 const u=selectedUnit(),c=u?G.at(s,u):null,t=c&&!c.faceDown?G.terrain(c.t):null;
 const inOrders=s.phase==='orders'&&!s.outcome;
 const canCover=inOrders&&!!u&&u.side==='friendly'&&!u.casualty&&!u.pinned&&!u.covered&&u.y>0&&(t?.coverDraws||0)>0&&G.coverCountAt(c)<Number(t?.coverLimit||1);
 const canRally=inOrders&&!!u&&u.side==='friendly'&&!u.casualty&&!!u.pinned;
 const coverN=Math.max(1,Number(t?.coverDraws||1));
 const coverLabel=canCover?'尋找掩蔽（'+G.nameAt(c)+' 抽 '+coverN+' 張・4.2.2e）':'尋找掩蔽（需選取未掩蔽友軍且掩蔽潛力未滿・5.3）';
 const rallyLabel=canRally?'嘗試重整（'+u.name+' 抽 1 張・4.2.3a）':'嘗試重整（需選取受壓制之友軍・4.2.3a）';
 const quickDraws='<p class="hint">僅開放目前階段與所選單位符合規則條件的抽牌動作：</p><div class="buttonrow">'+
  button('autoDraw','一般主動（1 張・3.3.2d）','primary','1',!inOrders)+
  button('autoDraw',coverLabel,'secondary',String(coverN),!canCover)+
  button('autoDraw',rallyLabel,'secondary','1',!canRally)+
  '</div><hr class="divider"><h3>隨機數字產生器 R#（1.2.7）</h3><p class="hint">需要在多個同等優先選項間隨機選擇或查表時，可抽 1 張行動牌讀取底部 R2–R12 隨機數列（不消耗命令點）：</p><div class="buttonrow">'+
  button('drawRandomR','抽取隨機數字 R#（讀 R2–R12・1.2.7）','primary wide')+
  '</div>';
 dialog('draw','行動牌工具',quickDraws+'<hr class="divider">'+button('deck','檢視行動牌組','tiny'));
}
function ledger(){
 const known=s.units.filter(u=>u.side==='friendly'&&(/HQ|排部|指揮部|副官|士官長/.test(u.name+' '+u.abbr))), names=[...new Set([...known.map(u=>u.id),...Object.keys(s.tracks)])];
 const ammoUnits=s.units.filter(u=>u.side==='friendly'&&Number.isFinite(u.ammo));
 const ammoHtml=ammoUnits.length?'<h3>彈藥存量（自動追蹤）</h3>'+ammoUnits.map(u=>'<div class="detailrow"><label>'+esc(u.name)+'</label><b class="mono">'+u.ammo+' 發</b></div>').join(''):'';
 const evEntries=Object.entries(s.events||{});
 const evHtml=evEntries.length?'<h3>特殊事件紀錄（自動追蹤）</h3><ul class="loglist">'+evEntries.map(([k,v])=>'<li><time>'+esc(k)+'</time>'+esc(v)+'</li>').join('')+'</ul>':'';
 const mapFriendlyCas=s.units.filter(u=>u.side==='friendly'&&u.casualty&&!u.vehicleLoss).reduce((n,u)=>n+Math.max(1,u.steps||1),0);
 const mapEnemyCas=s.units.filter(u=>u.side==='enemy'&&u.casualty&&u.awaitCapture).length;
 const holdHtml='<h3>指揮展示板置放格（1.2.5C）</h3>'+
  '<div class="detailrow"><label>俘虜格（含傷亡俘虜 '+Number(s.capturedCasualties||0)+' 階）</label><b class="mono">'+Number(s.capturedEnemySteps||0)+' 階</b></div>'+
  '<div class="detailrow"><label>看守俘虜兵力（任務間原級歸隊・12.2）</label><b class="mono">'+Number(s.escortSteps||0)+' 階</b></div>'+
  '<div class="detailrow"><label>已後送友軍傷亡（12.1）</label><b class="mono">'+Number(s.evacuatedSteps||0)+' 階</b></div>'+
  '<div class="detailrow"><label>場上待後送友軍傷亡／待俘敵傷亡（1.2.3G）</label><b class="mono">友 '+mapFriendlyCas+' ／ 敵 '+mapEnemyCas+' 階</b></div>';
 let b='<div class="selected-info">目前活動等級：<b>'+esc(actLabels[s.activity])+'</b>（依規則 8.1 接敵時自動更新）</div><h3>命令軌（4.1・唯讀總覽）</h3>'+names.map(id=>'<div class="detailrow"><label>'+esc(s.units.find(u=>u.id===id)?.name||id)+'</label><b class="mono">'+Number(s.tracks[id]||0)+' 點</b></div>').join('')+holdHtml+ammoHtml+evHtml+'<div class="formgroup"><label for="notes">任務筆記（個人備忘）</label><textarea id="notes" maxlength="10000">'+esc(s.notes)+'</textarea></div>'+button('saveLedger','儲存筆記','primary');
 dialog('ledger','命令與紀錄',b);
}
function recordPatrol(u,from,to){
 if(conf()?.mode!=='patrol'||s.phase==='setup'||u.side!=='friendly'||u.casualty)return;
 if(G.same(s.objectives.primary,to)&&!s.visits.primary){s.visits.primary=true;G.note(s,'巡邏單位走訪主要目標。');}
 if(s.visits.way<4&&G.same(s.objectives['way'+(s.visits.way+1)],to)){s.visits.way++;G.note(s,'依序走訪路線點 '+s.visits.way+'。');}
 if(from.y===(conf().objectives.returnFromRow||2)&&to.y===(conf().objectives.returnToRow||1)&&s.visits.primary&&s.visits.way===4)s.visits.returned=true;
}
function goalLines(){return G.goals(s).map(g=>'<p class="mini-check">'+(g.done?'✓':'□')+'　'+esc(g.name)+'</p>').join('');}
function scoreTable(){
 return series.score(s);
}
function result(){
 const owner=s;if(motion.defer(()=>{if(s===owner)result();}))return;
 const m=conf();let b='<p>完成回合　<b>'+s.turn+'</b>　｜　累計抽牌　<b>'+s.drawCount+'</b></p>';
 if(!m)b+='<p>七枚算子全數到達第 3 列。</p>';
 else if(m.mode==='patrol')b+='<h3>巡邏記錄</h3>'+s.patrolHistory.map((r,i)=>'<p>第 '+(i+1)+' 次　'+(r.ok?'成功':'未完成')+'　'+r.xp+' XP</p>').join('');
 else {const vals={...s.xpCards};for(const [k,v] of Object.entries(scoreTable()))vals[k]=Math.max(vals[k]||0,v);
  const mapXp=Object.values(vals).reduce((a,v)=>a+v,0),bx=series.bonusXp?series.bonusXp(s):{total:0};
  b+=goalLines()+'<p>任務取得經驗　<b>'+(mapXp+bx.total)+' XP</b>（地圖 '+mapXp+' XP'+(bx.total?' ＋ 後送／俘虜 '+bx.total+' XP':'')+'）</p><p class="tagline">其他事件經驗與連隊整補依任務紀錄（12.1–12.7）結算。</p>';
  if(!quick()&&s.outcome==='loss'&&s.attempt<=m.retries)b+=button('retry','保留棋桌重試（3.9）','primary');}
 if(s.series&&!(s.outcome==='loss'&&m?.mode!=='patrol'&&s.attempt<=m.retries&&!(s.series.rule!=='standard'&&s.series.coLost)))b+=button(s.series.finished?'camStatus':'camSettle',s.series.finished?'查看戰役紀錄':s.settlement?'繼續整補':'戰役結算與整補（12.2）','primary');
 b+='<div class="buttonrow">'+(m&&!quick()?button('camMissions','返回'+campaigns.labels[m.book]+'戰役','',m.book):button('missions','任務選單'))+button('close','查看棋桌')+'</div>';dialog('result',m?.mode==='patrol'?'巡邏結算':s.outcome==='win'?'任務完成':'任務結束',b);
}
function saveMenu(){dialog('saves','存檔管理','<p>'+esc(storageOK?'每次行動都會自動存檔。切換任務時，各自保留進度。':'瀏覽器目前無法寫入存檔。請使用匯出檔案保存進度。')+'</p><p class="tagline">目前任務　'+esc(title(s.id))+'　／　第 '+s.turn+' 回合</p><div class="buttonrow">'+button('export','匯出全部進度','primary')+button('import','匯入存檔')+'</div>');}
function start(id,guided=true,form=$('campaignForm')?.value){
 s=id==='T1'?G.training(guided):id==='Q1'?Q.start():campaigns.create(id,{form});resetView('任務開始・'+title(s.id));
}
function editCell(c){dialog('editcell','地圖標記・'+G.nameAt(c),'<div class="formgroup"><label for="marks">本牌標記（每行一項）</label><textarea id="marks" maxlength="800">'+esc(c.marks.join('\n'))+'</textarea><label for="pcType">潛在接敵</label><select id="pcType">'+['','A','B','C'].map(v=>'<option value="'+v+'" '+(v===(c.pc||'')?'selected':'')+'>'+esc(v||'無')+'</option>').join('')+'</select><label><input id="pcHidden" type="checkbox" '+(c.hidden?'checked':'')+'> 標記背面朝上</label></div>'+button('saveCell','套用地圖標記','primary')+c.marks.map((label,i)=>{const art=M.symbol(label,s,c);return catalog.has(art)&&['target','direction','vof','boundary','claymore'].includes(M.role(art))?button('legacyMark','指定「'+label+'」的位置','tiny',String(i)):'';}).join(''));}
function addPiece(type,name,art){
 const isMark=type==='marker';
 if(isMark&&!catalog.has(art))art=M.symbol(name,s,focus)||art;
 const data=catalog.get(art);
 if(art==='ccp'&&conf()?.book==='K'&&s.phase==='setup'&&G.at(s,focus)?.faceDown){tell('傷亡收集點須設在已翻開的地形或集結區。');return false;}
 if(art?.startsWith('pc-')){const c=G.at(s,focus);if(art==='pc-hidden'){if(!c.pc){tell('請以「編輯圖上標記」選擇等級。');return false;}c.hidden=true;}else{G.setPC(s,c,art.slice(3).toUpperCase(),false,true);G.note(s,G.nameAt(c)+' 放置標記後為 PC '+c.pc+'。');}return true;}
 const id='u'+(++s.serial);const [cn,ab]=name.split(' · ');
 const u=G.piece(id,cn,ab||cn,(isMark?data?.steps:FOF_COUNTERS.strength(art))??1,focus.x,focus.y,type,art||'');if(data?.casualty||['casualty','de-casualty'].includes(art))u.casualty=true;
 s.units.push(u);G.note(s,'在 '+G.nameAt(focus)+' 放置'+(isMark?'標記':'算子')+'「'+cn+'」。');return true;
}
function patrolFinish(){
 campaigns.restore(s);
 edit(()=>{const next=series.nextPatrol(s);if(!next)return false;s=next;});selected=null;focus=null;mode='';close();render();if(s.outcome)result();
}
function campaignRetry(){
 edit(()=>{
  // 3.9(1) Lock earned map-card XP so cards are never double-scored across attempts
  for(const [k,v] of Object.entries(scoreTable()))s.xpCards[k]=Math.max(s.xpCards[k]||0,v);
  // 3.9(5) Snapshot all Secured cards (friendly-occupied & cleared) for redeployment!
  const securedCoords=s.map.filter(c=>G.secured(s,c)).map(c=>G.nameAt(c));
  s.retrySecuredCards=securedCoords;
  // 3.9(9) & 3.9(10) Clean VOF/Smoke/Illum/Grenade/ConcFire & flip burning wreck marks FIRST so 3.9(5) & 3.9(8) Cover checks see exact surviving cover!
  for(const c of s.map){
   c.marks=(c.marks||[]).map(m=>m==='殘骸（燃燒・阻擋視線）'?'殘骸 +1 掩蔽':m).filter(m=>!/^(?:VOF\s|PDF|來襲|空襲|待發|間接迫砲|友軍榴彈|敵軍榴彈|致命榴彈|榴彈未命中|集中火力|致命集中|敵集中火力|爆破|火焰|煙霧|.*煙霧|.*照明|信號彈|空管白磷)/.test(m));
  }
  const hasCellCover=cell=>Boolean(cell&&cell.marks.some(mk=>/掩蔽|散兵坑|戰壕|掩體|碉堡|^殘骸/.test(mk)));
  // 3.9(3) Collect friendly LATs on board (excluding off-map POW escorts!) to rebuild depleted organic units
  let latPool=0;
  const keep=[];
  for(const u of s.units){
   if(u.side==='marker'){keep.push(u);continue;}
   // 3.9(9) Flip burning wrecks to normal wrecks; 3.9(6) remove all non-wreck casualties & enemy Paralyzed/Litter teams
   if(u.vehicleLoss){
    if(u.vehicleLoss==='burning'){u.vehicleLoss='destroyed';u.art=u.art?.replace('burning-wreck','wreck')||u.art;}
    keep.push(u);continue;
   }
   if(u.casualty)continue;
   if(u.side==='enemy'){
    if(u.latType==='paralyzed'||u.latType==='litter'||/癱瘓|擔架|paralyzed|litter/i.test((u.name||'')+(u.art||'')))continue;
    if(typeof u.ammo==='number')u.ammo=Math.max(u.ammo,4);
    u.exposed=false;u.pinned=false;delete u.atActivated;delete u.atMoved;delete u.atDone;delete u.atStopped;
    // 3.9(8) Enemies with cover keep it; remaining enemies take best available cover on their card
    const ec=G.at(s,u);
    if(!u.covered&&hasCellCover(ec))u.covered=true;
    keep.push(u);continue;
   }
   // Friendly unit: 3.9(2) Restore 1-step weapons/FOs/HQs on Fire Team or Jammed face back to normal face
   u.name=u.name.replace(/（(?:具名火力組|火力組.*|卡彈.*)）$/,'');
   u.condition=(u.condition||'').split('・').filter(x=>x&&x!=='彈藥耗盡').join('・');
   delete u.namedFireTeam;delete u.retryPromoted;delete u.minePinned;delete u.atActivated;delete u.atMoved;delete u.atDone;delete u.atStopped;
   u.exposed=false;u.pinned=false;u.moved='';
   const meta=(s.company||[]).find(m=>m.id===u.rosterId);
   if(meta?.ammo!=null)u.ammo=meta.ammo;
   else if(typeof u.ammo==='number')u.ammo=isTripodMG(u)?6:isMortarUnit(u)?4:3;
   if(u.latType||(!u.rosterId&&['fire','assault','litter','paralyzed'].includes(u.art))){
    latPool+=(u.steps||1);
    if(u.rosterId&&meta){u.steps=0;delete u.latType;u.name=meta.name;u.art=meta.art;keep.push(u);}
    continue;
   }
   keep.push(u);
  }
  // 3.9(3) Rebuild depleted organic units using Green LAT steps (rebuilt 0-step HQ/Staff locked to Green)
  for(const u of keep.filter(x=>x.side==='friendly'&&!x.casualty&&x.rosterId)){
   const meta=(s.company||[]).find(m=>m.id===u.rosterId),maxSt=meta?.max||u.max||1;
   const isLeader=/HQ|指揮部|排部|副官|士官長/i.test((u.name||'')+' '+(u.id||''));
   const ranks=Array.from({length:u.steps||0},()=>u.experience||'line');
   while(ranks.length<maxSt&&latPool>0){
    latPool--;
    ranks.push('green');
    if(ranks.length===1&&isLeader)u.retryPromoted=true; // 3.9(3) Newly rebuilt HQ/Staff stays Green and cannot promote
   }
   u.steps=ranks.length;
   if(ranks.length)u.experience=campaigns.composite(ranks);
  }
  const survivors=keep.filter(x=>!(x.side==='friendly'&&x.rosterId&&x.steps===0&&!x.vehicleLoss));
  // 3.9(5) Redeploy friendly units onto Secured cards (or Staging Area if none secured yet) and place under existing cover!
  const defaultSec=securedCoords.length?G.at(s,campaigns.coord(securedCoords[0])):(s.map.find(c=>c.y===0)||s.map[0]||{x:0,y:1});
  for(const u of survivors.filter(x=>x.side==='friendly'&&!x.casualty&&!x.vehicleLoss)){
   const curKey=G.nameAt(u);
   if(u.y>0&&!securedCoords.includes(curKey)){u.x=defaultSec.x;u.y=defaultSec.y;}
   const uc=G.at(s,u);
   u.covered=hasCellCover(uc);
  }
  // 3.9(4) Any unused LATs become Fire Teams
  const anchor=defaultSec;
  while(latPool>0){
   latPool--;
   const ft=G.piece('u'+(++s.serial),'重編火力組','火力組',1,anchor.x,anchor.y,'friendly','fire');
   ft.latType='fire';ft.experience='green';ft.covered=hasCellCover(anchor);
   survivors.push(ft);
  }
  s.units=survivors;
  // 3.9(11)–(13) Clear saved commands, resupply pyrotechnics/fire missions, reset Turn to 1
  s.attempt++;s.outcome='';s.turn=1;s.phase='setup';s.vis=campaigns.light(s);s.tracks={};s.commandAreas={};s.hqSpentTurn={};s.activatedHqs=[];s.hqActivatedByCo={};s.generalPoints=0;s.skillBonusDraws=0;s.activity=0;s.events={};s.counterUntil=0;s.foughtCells=[];delete s.pyroFired;delete s.pinRecoveredTurn;
  window.FOF_TERRAIN_VISIBILITY?.refresh(s);
  G.note(s,'重試第 '+s.attempt+' 次嘗試（3.9 十四步程序）：已結算前次 XP、重組有限行動小組、將友軍部署至已控制牌（'+(securedCoords.join('、')||'集結區')+'）既有掩蔽下、敵軍就地入掩蔽、補充彈藥與信號煙火並清除火力量。可於設置階段調整部署／階段線或按「經驗晉升（12.1）」花費 XP！');
 });
 close();
}
function applyPatrolMove(u,from,p){recordPatrol(u,from,p);if(u.side!=='marker')M.onMove(s,u,p);u.x=p.x;u.y=p.y;if(s.phase==='setup'&&s.attempt>1){const dc=G.at(s,p);u.covered=Boolean(dc&&dc.marks.some(mk=>/掩蔽|散兵坑|戰壕|掩體|碉堡|^殘骸/.test(mk)));}if(s.phase!=='setup'&&u.side!=='marker'&&(from.y||p.y))u.exposed=true;G.note(s,u.name+(s.phase==='orders'&&u.side==='friendly'?' 消耗 1 點命令（4.2.2a），':' ')+'移至 '+G.nameAt(p)+(u.exposed?' 並標為暴露':u.covered?'（3.9(5) 進入既有掩蔽下）':'')+'。');}
function selectCell(v){
 const p=readPos(v),c=G.at(s,p);
 if(!c)return;
 if(isTable()&&!quick()&&s.phase==='setup'&&!s.outcome&&mode!=='move'){
  const nextObj=G.needed(s).find(k=>!s.objectives[k]);
  if(nextObj){
   if(edit(()=>{if(!G.placeObjective(s,nextObj,c))return false;G.note(s,objectiveName(nextObj)+' 位於 '+G.nameAt(c)+'。');return true;})){
    focus=c;render();tell('已放置'+objectiveName(nextObj)+'於 '+G.nameAt(c));return;
   }else{
    focus=c;renderSide();tell(positionHint(nextObj)+' 請確認位置符合條件。');return;
   }
  }
 }
 if(quick()&&selected&&Q.canMove(s,selectedUnit(),c)){
  edit(()=>Q.move(s,selectedUnit(),c));focus=c;selected=null;render();tell('單位已移至 '+G.nameAt(c));return;
 }
 if(!isTable()&&selected&&!s.outcome&&G.allowedMove(s,selected,c,group)){
  edit(()=>G.moveTraining(s,selected,c,group));focus=c;selected=null;group=false;render();
  if(s.outcome)result();else tell('單位已移至 '+G.nameAt(c));return;
 }
 if(isTable()&&mode==='move'&&selectedUnit()&&!s.outcome){
  const u=selectedUnit();if(G.same(u,c)){tell('請選擇另一張地形牌。');return;}
  if(s.phase==='vehicles'&&u.side==='friendly'&&window.FOF_AT?.isGroundVehicle(s,u)){
   const blk=unitBlockReason(u,'move');
   if(blk){tell(blk);mode='';render();return;}
   if(!canMoveToCell(u,c)){tell('此地形對地面車輛為禁止進入（NO）、超出堆疊上限或不在相鄰格（10.5.2C）。');return;}
   edit(()=>{
    const AT=window.FOF_AT,notes=[];
    if(!u.atMoved){
     const startMsg=AT.resolveVofAgainstVehicle(s,u,false);
     if(startMsg)notes.push(startMsg);
    }
    if(!u.casualty&&s.units.includes(u)){
     const fromCell=G.at(s,u),fromName=G.nameAt(u),toName=c.faceDown?'未揭開地形':(G.terrain(c.t)?.name||'地形');
     let stTag='';
     if(window.FOF_URBAN?.isUrban(c)){
      const uOpts=window.FOF_URBAN.entryOptions(s,fromCell,c,u);
      u.urbanZone=uOpts[0]?.zone||'S';u.urbanLevel=0;
      stTag='・進入'+window.FOF_URBAN.zoneLabel(c,u.urbanZone,0)+'（13.2.2 車輛僅限街道）';
     }else{delete u.urbanZone;delete u.urbanLevel;}
     M.onMove(s,u,p);
     u.x=p.x;u.y=p.y;u.atMoved=true;u.atActedThisPhase=true;
     for(const r of AT.passengers(s,u)){r.x=p.x;r.y=p.y;r.exposed=true;if(u.urbanZone){r.urbanZone=u.urbanZone;r.urbanLevel=0;}else{delete r.urbanZone;delete r.urbanLevel;}}
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     notes.push(u.name+' 從 '+fromName+' 駛入 '+G.nameAt(c)+'（'+toName+stTag+'，途經 PC 忽略・10.5.2C）');
     const destMsg=AT.resolveVofAgainstVehicle(s,u,true);
     if(destMsg)notes.push(destMsg);
     if(!u.casualty&&s.units.includes(u)){
      notes.push(...AT.triggerReactionFire(s,u,true));
     }
    }
    const survived=!u.casualty&&s.units.includes(u);
    const isSlow=survived&&!c.faceDown&&G.terrain(c.t)?.vehicle==='slow';
    if(!survived){
     selected=null;mode='';
     const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
     s.atTurnSide='friendly';
    }else if(isSlow){
     u.atStopped=true;mode='';
     notes.push(G.nameAt(c)+' 為 SLOW 緩行地形，'+u.name+' 必須停止移動（10.5.2C）');
     const up=AT.profile(s,u);
     const canStillAct=(up?.moveShoot!==null&&AT.validTargetsFor(s,u).length>0)||AT.passengers(s,u).length>0;
     if(!canStillAct){
      AT.markMovedFired(u);selected=null;
      const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
      s.atTurnSide='friendly';
     }
    }
    G.updateActivityLevel?.(s);
    lastNotice=notes.join('；');
    G.note(s,lastNotice);
   });
   focus=c;render();
   return;
  }
  if(s.phase!=='orders'&&s.phase!=='setup'){tell('僅能在友軍命令階段（3.3）或車輛階段（3.6）移動單位。');mode='';render();return;}
  if(s.phase==='orders'&&u.side==='friendly'){
   if(!s.activeCmd&&nextDrawTier()){
    const nxt=nextDrawTier();
    tell('依規則 (4.0 / 4.1)，請先於右側面板啟動目前指揮時段（'+nxt.stepLabel+'）取得命令點，再下令移動單位！');
    mode='';render();return;
   }
   if(u.exposed){tell('已暴露的單位不可執行鄰牌移動（4.2.2a）。');mode='';render();return;}
   if(!G.near(u,c)){tell('依規則 (4.2.2a) 每次移動僅能移往相鄰的地形卡。');return;}
   if(!campaigns.canMove(s,u,c)){tell(conf()?.mode==='defense'?'依防禦任務規則（2.4.1B），友軍不得跨越主抵抗線（MLR），僅能往返戰鬥前哨（COP）或由突擊組向前偵察至主抵抗線前方 1 列。':'此任務的地圖移動限制不允許這個目的地。');return;}
   if(c.y>0&&(G.infantryStepsAt(s,c,u.side)+(u.steps||1))>16){tell('依規則 (1.2.1 / 1.2.3G / 5.1.5)，每張地形牌每方最多容納 16 階非傷亡步兵（乘車與傷亡不計，集結區無上限）。');return;}
   if(!canMoveToCell(u,c)){
    const curCell=G.at(s,u);
    if(curCell&&G.isDiagonalBlockedByPdf(s,curCell,c)){
     tell('依規則 (5.1.2)，敵我單位均不得在斜向移動時穿越主要射向（PDF）！');
     return;
    }
    const lk=latKind(u);
    if(u.pinned||lk==='paralyzed'||lk==='litter'||lk==='fire'||lk==='named-fire'){
     tell('依規則 (4.2.5)，受壓制單位、癱瘓組、擔架組與火力組移至鄰牌時，目的牌必須為「集結區」或「己方佔據且無火力量之牌」（且受壓制單位不能用目視／口令通訊・4.3.1）。');
    }else{
     tell('依規則 (4.2.2 / 5.2.1 / 13.3 / 13.4)，同牌交戰中不可向前推進、不可跨越黑色禁行邊界，或城鎮上層／圍院須先移至一樓／街道才可移往鄰牌。');
    }
    return;
   }
   const URB=window.FOF_URBAN,fromCell=G.at(s,u);
   if(URB?.isUrban(c)){
    const opts=URB.entryOptions(s,fromCell,c,u);
    if(!opts.length){tell('依城鎮戰規則（13.2 / 13.7），目前無法從此方向直接進入該城鎮牌。');return;}
    if(opts.length>1){
     const body='<p class="hint">選擇 <b>'+esc(u.name)+'</b> 進入城鎮牌 <b>'+G.nameAt(c)+'</b> 的目標區域（13.2.1 / 13.6 / 13.7）：</p>'+
      opts.map((o,idx)=>button('chooseUrbanEntry',o.label,'primary wide',u.id+'|'+c.x+','+c.y+'|'+idx)).join('')+
      '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
     dialog('chooseUrbanEntry','選擇進入城鎮區域（13.2）',body);
     return;
    }
    const chosen=opts[0];
    runWithCommandCost(u,'移往 '+G.nameAt(c)+' '+chosen.label,pool=>{
     edit(()=>{
      delete s.canUrge;
      const wasVof=URB.isUnitUnderVof(s,fromCell,u);
      deductPool(pool.id,1);
      const fromCoord=G.nameAt(u);
      if(u.phoneWire>0&&fromCell?.y>0&&!fromCell.marks.includes('電話線')){fromCell.marks.push('電話線');u.phoneWire--;}
      recordPatrol(u,{x:u.x,y:u.y},p);
      if(u.side!=='marker')M.onMove(s,u,p);
      u.x=p.x;u.y=p.y;u.urbanZone=chosen.zone;u.urbanLevel=chosen.level||0;
      if(chosen.expose!==false)u.exposed=true;
      window.FOF_TERRAIN_VISIBILITY?.refresh(s);
      const nowVof=!chosen.ignoreStreetVof&&URB.isUnitUnderVof(s,c,u);
      let stopMsg='';
      if(nowVof&&!wasVof){u.urbanStoppedTurn=s.turn;stopMsg='（依 13.2.5 移入新火力量區域，強制停止！）';}
      const mineNote=checkMineEntry(u,c);
      G.updateActivityLevel?.(s);
      lastNotice=u.name+' 從 '+fromCoord+' 移入 '+G.nameAt(c)+'「'+chosen.label+'」，消耗 '+pool.label+' 1 點命令'+(chosen.expose===false?'（13.7 相連建築穿越不標暴露）':'並標為暴露')+stopMsg+'。'+mineNote;
      G.note(s,lastNotice);
     });
     focus=c;mode='';selected=null;render();
    },{actionKind:'move'});
    return;
   }
   runWithCommandCost(u,'移往 '+G.nameAt(c),pool=>{
    const fromCoord=G.nameAt(u),toCoord=G.nameAt(c),toName=c.faceDown?'未揭開地形':(G.terrain(c.t)?.name||'地形');
    // 4.2.2a & 5.1.2 Moving from Trench/Bunker/Pillbox cover on start card to Trench/Bunker/Pillbox cover on dest card does NOT mark Exposed!
    const protectedTrenchMove=Boolean(u.covered&&fromCell?.marks.some(m=>/戰壕|掩體|碉堡/.test(m))&&c.marks.some(m=>/戰壕|掩體|碉堡/.test(m)));
    const exposeMove=!(fromCell?.y===0&&c.y===0)&&!protectedTrenchMove;
    // 5.1.2 & 5.3 Can enter unoccupied or friendly-occupied Cover on destination card (never enemy-occupied Cover!)
    const enemyInDestCover=G.livingUnitsAt(s,c,'enemy').some(e=>e.covered&&!e.upperStory);
    const destHasCover=c.y>0&&!enemyInDestCover&&c.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|^殘骸/.test(m));
    const dropNote=(u.pinned||latKind(u)==='paralyzed')&&u.carrying?'（4.2.5 移動前丟下攜帶物品）':'';
    const moveMsg=u.name+' 從 '+fromCoord+' 移至 '+toCoord+'（'+toName+'），消耗 '+pool.label+' 1 點命令'+(destHasCover?'並置於既有掩蔽下':'')+(exposeMove?'、標為暴露（4.2.2a）':protectedTrenchMove?'（4.2.2a / 5.1.2 戰壕／掩體／碉堡間移動不標暴露）':'（2.5A / 5.1.3 集結區牌間移動不標記暴露）')+dropNote+'。';
    lastNotice=moveMsg;
    edit(()=>{
     delete s.canUrge;
     const wasVof=URB?URB.isUnitUnderVof(s,fromCell,u):false;
     deductPool(pool.id,1);
     if(u.pinned||latKind(u)==='paralyzed')delete u.carrying; // 4.2.5 / 5.1.6E
     let wireNote='';
     if(u.phoneWire>0&&fromCell?.y>0&&!fromCell.marks.includes('電話線')){
      fromCell.marks.push('電話線');u.phoneWire--;
      wireNote=' 自動於 '+fromCoord+' 留下電話線標記（4.3.4）。';
     }
     recordPatrol(u,{x:u.x,y:u.y},p);
     if(u.side!=='marker')M.onMove(s,u,p);
     u.x=p.x;u.y=p.y;delete u.urbanZone;delete u.urbanLevel;delete u.upperStory;
     u.covered=destHasCover;
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     if(s.phase!=='setup'&&u.side!=='marker'&&exposeMove&&(fromCoord!==toCoord))u.exposed=true;
     if(URB&&URB.isUnitUnderVof(s,c,u)&&!wasVof)u.urbanStoppedTurn=s.turn;
     const mineNote=checkMineEntry(u,c);
     G.updateActivityLevel?.(s);
     G.note(s,moveMsg+wireNote+mineNote);
    });
    focus=c;mode='';selected=null;render();
   },{actionKind:'move'});
   return;
  }
  if(!campaigns.canMove(s,u,c)){tell(conf()?.mode==='defense'?'依防禦任務設置規則（2.3.5 / 2.4.1B），友軍須部署於主抵抗線後方（或單一排進駐戰鬥前哨 COP）。':'依設置規則（2.3.5），請部署於最下方背面朝上的集結區地形牌（A0–D0）！');return;}
  edit(()=>applySetupPlacementInEdit(u,c));focus=c;mode='';selected=null;render();tell(lastNotice||('已移至 '+G.nameAt(c)));return;
 }
 focus=c;
 const grid=$('terrainGrid');
 grid.querySelector('.tile.focused')?.classList.remove('focused');
 grid.querySelector('.tile[data-value="'+c.x+','+c.y+'"]')?.classList.add('focused');
 renderSide();
}
function pickUnit(id){const u=s.units.find(x=>x.id===id);if(!u)return;if(selected!==id)unitActTab='';close();selected=id;nextSpotlightId=null;mobileBriefUnitId=u.side==='friendly'?id:null;group=false;focus=G.at(s,u);sideTab='play';mode='';render();
 if(quick()){tell(u.casualty?'算子已退場':u.side!=='friendly'?'敵方算子由系統結算':'已選擇 '+u.name);if(u.side==='friendly'&&Q.able(s,u))scrollBoard();return;}
 if(isTable()){
  if(u.casualty){tell(u.name+' 已退場。');return;}
  if(u.side!=='friendly'){tell(u.name+' 為敵方算子，於雙方戰鬥階段由系統結算。');return;}
  if(s.phase==='vehicles'){
   const reason=unitBlockReason(u,'move');
   if(!reason){
    mode='move';render();scrollBoard();
    tell('已選擇已啟動車輛 '+u.name+'，點選金色虛線相鄰牌逐牌移動（10.5.2C），或使用行動選單執行反戰車射擊／下車。');
    return;
   }
   mode='';render();
   tell(u.name+'：'+reason);
   return;
  }
  if(s.phase==='orders'){
   tell('已選取 '+u.name+'：請於行動選單選擇第 4 章行動（4.2.1 指揮管制／4.2.2 移動／4.2.3 重整／4.2.4 戰鬥）。');
   return;
  }
  if(s.phase==='setup'){
   tell(isOrganicPlatoonMember(u)?'已選取 '+u.name+'：可將第 '+u.platoon+' 排與旗下受指揮的班整排配置於同一張背面地形牌上。':isSetupAssignableUnit(u)?'已選取 '+u.name+'：可點擊按鈕分配至所屬排（自動移至該排相同的背面地形牌），或自由部署至任一背面地形牌。':'已選取 '+u.name+'：可自由部署至任一背面地形牌。');
   return;
  }
  tell('已選擇 '+u.name+'（目前為'+G.phaseNames[s.phase]+'，單位行動於友軍指揮階段執行）。');
  return;
 }
 const msg=G.trainingStatus(s,u);if(!msg)scrollBoard();tell(msg||'已選擇 '+u.name+'，點金色虛線格移動。');}
function scrollBoard(){if(focus&&fixedWidth!==null)revealCell(focus);}
function step(){
 if(s.outcome)return;
 if(s.phase==='setup'&&!s.deploymentConfirmed&&(conf()?.airlift||conf()?.detachedSquads)){campaignUI.handle('camDeploy','');return;}
 const next=piles.defaultOrder(s);
 if(next&&['advance','moonlight','event','weather'].includes(next.type)){armDraw(next);return;}
 if(isTable()&&!quick()&&s.phase==='combat'&&s.map.some(c=>c.pending||c.pc&&G.unitsAt(s,c).some(u=>u.side==='friendly'&&!u.casualty))){tell('請先完成地圖上待處理的接敵檢查與配置。');return;}
 const old=s.phase,previousTurn=s.turn;
 edit(()=>{
  if(isTable()&&!quick()&&s.phase==='orders'&&s.activeCmd){
   finishCurrentImpulseInEdit();
  }
  if(isTable()&&!quick()&&s.phase==='combat'){
   const remCombat=getPendingCombatCells();
   if(remCombat.length)resolveCombatCellsInEdit(remCombat);
  }
  const ok=quick()?Q.advance(s):isTable()?G.advanceTable(s):G.advanceTraining(s);
  if(ok&&isTable()&&!quick()&&s.turn!==previousTurn)window.FOF_COMMAND_DISPLAY.newRound(s);
  return ok;
 });
 afterAdvance(old);render();if(s.outcome)result();else if(selected)scrollBoard();
}
function afterAdvance(old){
 selected=null;group=false;mode='';close();
 if(!isTable()&&s.phase==='command'&&old==='ready'){
  const u=s.units.find(q=>q.id==='s1'&&!G.trainingStatus(s,q))||s.units.find(q=>!G.trainingStatus(s,q));selected=u?.id||null;focus=u?G.at(s,u):null;
 }else if(!isTable()&&s.phase==='initiative'){
  const u=s.units.find(q=>q.y<s.rows&&!G.trainingStatus(s,q));selected=u?.id||null;focus=u?G.at(s,u):null;
 }
 if(quick()&&['command','initiative'].includes(s.phase)){selected=s.units.find(u=>Q.able(s,u)&&!u.pinned&&!u.exposed)?.id||null;focus=selected?G.at(s,selectedUnit()):null;}
}
const historyViewer=$('historyViewer'),historyImage=$('historyFullImage');
function fitIllustration(fullSize){
 historyViewer.classList.toggle('full-size',fullSize);
 $('historyZoom').setAttribute('aria-pressed',String(fullSize));
 $('historyZoom').textContent=fullSize?'適合視窗':'原尺寸';
 historyViewer.querySelector('.history-canvas').scrollTo(0,0);
}
$modal.addEventListener('click',ev=>{
 const opener=ev.target.closest('[data-history-figure]');
 if(!opener)return;
 const figure=window.FOF_HISTORY_FIGURES[opener.dataset.historyFigure];
 historyImage.src=figure.src;historyImage.alt=figure.caption;
 $('historyFigureSource').textContent=campaigns.labels[opener.dataset.historyFigure[0]]+'戰役任務書・第 '+figure.page+' 頁・'+figure.kind;
 $('historyFigureCaption').textContent=figure.caption;
 fitIllustration(false);historyViewer.showModal();$('historyDone').focus({preventScroll:true});
});
$('historyZoom').addEventListener('click',()=>fitIllustration(!historyViewer.classList.contains('full-size')));
$('historyDone').addEventListener('click',()=>historyViewer.close());
historyViewer.addEventListener('click',ev=>{
 if(ev.target!==historyViewer)return;
 const bounds=historyViewer.getBoundingClientRect();
 if(ev.clientX<bounds.left||ev.clientX>bounds.right||ev.clientY<bounds.top||ev.clientY>bounds.bottom)historyViewer.close();
});
historyViewer.addEventListener('close',()=>{historyImage.removeAttribute('src');});
document.addEventListener('submit',ev=>{
 if(ev.target.id!=='lessonAmount')return;
 gesture={action:'lessonAmount',label:'登記演練數值'};queueMicrotask(()=>{gesture={};});
 ev.preventDefault();
 if(course()&&C.current(s)?.kind==='amount')lessons.handle('lessonAmount',new FormData(ev.target).get('amount'));
});
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,v=el.dataset.value||'';
 gesture={action:a,value:v,label:el.getAttribute('aria-label')||el.textContent.trim()};queueMicrotask(()=>{gesture={};});
 if(el.matches('.campaign-nav a')){
  if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
  ev.preventDefault();
 }
 if(modal==='missionEntry'){
  if(a==='enterMission')modalData.enter();
  else if(a==='entryBack'||a==='close')dismissPanel();
  return;
 }
 if(a==='flipAction'){flipAction();return;}
 if(a==='lessonDraw'){executeDrawOrder({type:'lesson'});return;}
 if(a==='weatherCheck'){executeDrawOrder({type:'weather'});return;}
 if(a==='moonlightCheck'){executeDrawOrder({type:'moonlight'});return;}
 if(a==='finishDrawRun'){if(s.tableRun){const frames=piles.frames(s.tableRun);s.tableRun.shown=Math.max(0,frames.length-1);flipAction();}return;}
 if(a==='focusDraw'){if(course())executeDrawOrder({type:'lesson'});else focusDraw();return;}
 if(a==='cancelDraw'){delete s.drawOrder;persist();render();return;}
 if(a==='inspectDiscard'){const id=visiblePiles().top;if(id)draws.show([{why:'棄牌堆頂',ids:[id]}],'棄牌堆','');return;}
 if(a==='openAidZoom'){const [src,t,cap]=v.split('|');openAidZoom(src,t,cap);return;}
 if(a==='playerAids'){openPlayerAidModal(v||'action');return;}
 if(a==='closeAidDrawer'){closeAidDrawer();return;}
 if(a==='aidWide'){aidDrawerState.wide=!aidDrawerState.wide;openPlayerAidModal(aidDrawerState.tab+'|'+aidDrawerState.mode);return;}
 if(a==='aidInlineZoom'){aidDrawerState.zoom=Math.max(70,Math.min(180,(aidDrawerState.zoom||100)+Number(v||0)));openPlayerAidModal(aidDrawerState.tab+'|'+aidDrawerState.mode);return;}
 if(a==='toggleCmdDrawer'){
  if(cmdSheetPinned){cmdSheetPinned=false;cmdDrawerOpen=false;try{localStorage.setItem('fof_cmd_pinned','0');}catch{}}
  else cmdDrawerOpen=!cmdDrawerOpen;
  syncBoardLayerDom();sizeBoard();return;
 }
 if(a==='pinCmdDrawer'){
  cmdSheetPinned=!cmdSheetPinned;
  if(cmdSheetPinned)cmdDrawerOpen=false;
  try{localStorage.setItem('fof_cmd_pinned',cmdSheetPinned?'1':'0');}catch{}
  syncBoardLayerDom();sizeBoard();return;
 }
 if(a==='toggleLayer'){
  if(v in boardLayers){
   boardLayers[v]=!boardLayers[v];
   try{localStorage.setItem('fof_board_layers',JSON.stringify(boardLayers));}catch{}
   syncBoardLayerDom();
   renderCommsOverlay();
  }
  return;
 }
 if(a==='toggleSheetHeight'){
  mobileSheetFull=!mobileSheetFull;
  $modal.classList?.toggle('sheet-expanded',mobileSheetFull);
  const sBtn=$modal.querySelector('.sheet-size-btn');
  if(sBtn)sBtn.textContent=mobileSheetFull?'⤡ 半高':'⤢ 展開';
  return;
 }
 if(a==='uactTab'){
  unitActTab=v;
  unitMenuMemo.clear();
  renderSide();
  if(modal==='unit'&&modalData)unitDialog(modalData);
  return;
 }
 if((s.tableRun||s.drawOrder)&&!['zoomIn','zoomOut','fitBoard','focusUnit','last','saves','export','import','acceptImport','close','missions','missionInfo','courses','courseInfo','courseStart','courseRestart','courseResume','resume','start','restart','guide','playerAids','openAidZoom','openEnemyFlowchart','lessonTurnGuide','lessonCardKey','lessonFigure','deck','camBook','camMissions','camNew','camLaunch','camResume','camRef','camStatus','brief','camHistory'].includes(a)){tell('請先完成桌上的抽牌。');return;}
 if(campaignUI.handle(a,v))return;
 if(commandDisplay.handle(a,v))return;
 const isMobileTouch=()=>window.matchMedia('(max-width: 768px), (hover: none)').matches;
 function openCardInspect(key){
  const c=G.at(s,readPos(key));
  if(!c)return;
  focus=c;
  const {title,html}=tabletop.inspectCard(s,c,course()?lessons.chosen():selected);
  let acts='';
  if(destination(c))acts+=button('pileCell','移入此牌','primary',key);
  else if(course()&&lessons.awaitingCell())acts+=button('pileCell','選擇此牌','primary',key);
  else if(isTable()&&!quick()&&!s.outcome){
   if(s.phase==='setup'){
    const needed=G.needed(s),ref=needed.find(k=>!s.objectives[k]);
    acts+=needed.map(k=>{
     const here=s.objectives[k]&&G.same(s.objectives[k],c);
     return button('putObj',(here?'✓ ':'放置')+objectiveName(k),k===ref?'primary':here?'highlight':'secondary',k);
    }).join('');
   }else if(s.phase==='combat'&&c.pc&&G.nextPC(s)===c){
    acts+=button('checkPC','判定接敵（PC '+c.pc+'）','primary');
   }
  }
  dialog('pile',title,html+'<div class="buttonrow">'+acts+button('close','關閉','secondary')+'</div>');
 }
 if(a==='boardPiece'||a==='boardPile'){
  const key=el.closest('.card-location')?.dataset.coord;
  if(course()){
   if(key&&lessons.awaitingCell()){lessons.handle('cell',key);return;}
   if(a==='boardPile'&&key){openCardInspect(key);return;}
   if(a==='boardPiece'){close();lessons.handle('lessonPick',v);}
   return;
  }
  if(key){
   const c=G.at(s,readPos(key));
   if((mode==='move'||quick()||!isTable())&&destination(c)){
    selectCell(key);
    return;
   }
   if(a==='boardPile'){
    openCardInspect(key);
    return;
   }
  }
  if(a==='boardPiece'){
   close();
   pickUnit(v);
   const pu=s.units.find(x=>x.id===v);
   if(isTable()&&!quick()&&!s.outcome&&pu&&pu.side==='friendly'&&!pu.casualty){
    unitDialog(v);
   }
  }
  return;
 }
 if(a==='cell'&&isMobileTouch()){
  const c=G.at(s,readPos(v));
  if(c&&!(course()?lessons.awaitingCell():(mode==='move'||destination(c)))){
   openCardInspect(v);
   return;
  }
 }
 if(a==='pileCell'){
  close();if(course())lessons.handle('cell',v);else selectCell(v);return;
 }
 if(a==='dismissMobileBrief'){mobileBriefUnitId=null;renderMobileBar();return;}
 if(lessons.handle(a,v))return;
 if(modal==='unit'&&a==='nextUnit'){jumpNextActionableUnit();return;}
 if(modal==='unit'&&a!=='close'&&a!=='openUnitMenu')close();
 switch(a){
 case 'nextUnit':jumpNextActionableUnit();break;
 case 'replayCombat':
  if(lastCombatReplay?.beats?.length){
   close();
   motion.play(motion.capture(),lastCombatReplay.beats);
  }
  break;
 case 'clearCombatOverlay':
  lastCombatReplay=null;
  renderBoard();renderSide();
  break;
 case 'openUnitMenu':selected=v;focus=selectedUnit()?G.at(s,selectedUnit()):focus;sideTab='play';mode='';render();unitDialog(v);break;
 case 'cancelMoveMode':mode='';render();tell('已取消移動選牌模式。');break;
 case 'openCommandSheet':openCommandSheetModal();break;
 case 'close':restoreCommandDisplay();close();break;
 case 'zoomOut':boardZoom(-1);break;
 case 'zoomIn':boardZoom(1);break;
 case 'fitBoard':boardZoom(0);break;
 case 'focusUnit':{
  const target=selectedUnit()||s.units.find(u=>u.side==='friendly'&&!u.casualty);
  if(target){
   const cellEl=$('board')?.querySelector('[data-action="cell"][data-value="'+target.x+','+target.y+'"]');
   if(cellEl){
    cellEl.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});
    cellEl.classList.add('focus-pulse');
    setTimeout(()=>cellEl.classList.remove('focus-pulse'),900);
   }
  }
  break;
 }
 case 'guide':guide();break;
 case 'saves':saveMenu();break;
 case 'missions':missionMenu(v||'quick');break;
 case 'brief':missionInfo(s.id,!!conf()&&!quick());break;
 case 'missionInfo':missionInfo(v);break;
 case 'resume':s=slots[v];resetView();break;
 case 'restart':
  if(G.scenario(v)&&v!=='Q1'){
   const formation=$('campaignForm')?.value;
   entryBrief(v,()=>start(v,true,formation),()=>missionInfo(v,false,formation),'進入棋桌後，將以新任務取代這個獨立任務的進度。');
   break;
  }
  dialog('restart','重新設置任務','<p>將取代「'+esc(title(v))+'」的現有進度。可以先到存檔管理匯出備份。</p><div class="buttonrow">'+button('start',v==='T1'?'使用示範牌序':'建立新棋桌','primary',v)+(v==='T1'?button('start','隨機開局','','random'):'')+button('close','取消')+'</div>');break;
 case 'start':start(v==='random'?'T1':v,v!=='random');break;
 case 'tab':sideTab=v;renderSide();break;
 case 'undo':if(history.length){s=JSON.parse(history.pop());selected=null;focus=null;group=false;mode='';close();persist();render();tell('已復原上一步');}break;
 case 'qact':if(Q.canAct(s,selectedUnit(),v))armDraw({type:v,unit:selected});break;
 case 'group':group=!group;render();break;
 case 'cell':selectCell(v);break;
 case 'unit':pickUnit(v);break;
 case 'advance':step();break;
 case 'result':result();break;
 case 'deck':{
  const topId=s.discard.at(-1),tc=topId?G.card(topId):null;
  let topInfo='';
  if(tc){
   const icons=[tc.contact&&'Contact 接敵',tc.cover&&'Cover 掩蔽',tc.rally&&'Rally 重整',isSpotCard(tc)&&'準星（發現／集中）',tc.infiltrate&&'滲透',tc.grenade&&'榴彈',tc.bursts>0&&('爆炸×'+tc.bursts+(tc.bursts>=3?'（營級齊射）':'')),tc.short&&'Short 落短彈／觸雷',tc.hq&&'HQ 上級事件',isJamCard(tc)&&'卡彈 Jam!（不計發現成功・2.8.2 / 8.5）'].filter(Boolean).join('、')||'無特殊圖示';
   topInfo='<div class="selected-info" style="margin:8px 0"><b>棄牌堆頂・行動牌 #'+pad(tc.id)+' 牌面五區判讀（2.8）</b>'+
    '<div class="detailrow"><label>2.8.1 命令區（鋼盔／星形）</label><b class="mono">啟動 '+tc.command+' ／ 主動 '+tc.initiative+'</b></div>'+
    '<div class="detailrow"><label>2.8.2 行動嘗試區＋AT 修正</label><b>'+esc(icons)+' ｜ AT +'+tc.at+'</b></div>'+
    '<div class="detailrow"><label>2.8.3 戰鬥判定（NCM −4..+6）</label><b class="mono">'+tc.results[0]+' / '+tc.results[4]+' / '+tc.results[10]+'</b></div>'+
    '<div class="detailrow"><label>2.8.4 命中效果（老／般／新）</label><b class="mono">'+tc.hitEffect.veteran+' ／ '+tc.hitEffect.line+' ／ '+tc.hitEffect.green+'</b></div>'+
    '<div class="detailrow"><label>2.8.5 隨機數列（R2/R6/R10/R12）</label><b class="mono">'+tc.rand[2]+' / '+tc.rand[6]+' / '+tc.rand[10]+' / '+tc.rand[12]+'</b></div></div>';
  }
  const deckBody='<p>全副共 <b>50 張行動牌＋1 張重洗牌</b>（2.2.3）。目前牌堆剩 <b>'+s.deck.length+'</b> 張、棄牌堆 <b>'+s.discard.length+'</b> 張（本局累計抽牌 '+s.drawCount+' 張）。</p>'+
   '<p class="hint"><b>抽牌與重洗規則（2.2.3）</b>：為確保正確機率分布，即使提早抽中所需圖示仍須抽滿指定張數；抽到重洗牌時不計入要求張數，先抽滿本次張數後自動將全副 51 張重新洗混。</p>'+
   topInfo+
   '<h3>認識行動牌組五大分區（2.8.1–2.8.5）</h3><ul>'+
   '<li><b>2.8.1 命令區</b>：左上鋼盔大數字為受上級啟動命令點（3.3.1）；右下方星形小數字為自行主動行動命令點（3.3.2）。</li>'+
   '<li><b>2.8.2 行動嘗試區</b>：右上深色長方形區，列出接敵（Contact）、掩蔽（Cover）、重整（Rally）、準星（發現敵軍／集中火力）、滲透、榴彈、單爆／三爆（呼叫火力或觸雷，三爆可觸發營級火力）、落短彈（Short，火力偏差或觸雷）、上級事件（HQ）、反戰車數字（AT）及卡彈（Jam，遠距榴彈或機槍／無後座力砲集中火力嚴重失敗，不計發現成功）。</li>'+
   '<li><b>2.8.3 戰鬥判定區</b>：左側縱列 −4 至 +6 淨戰鬥修正值（NCM），對應 HIT（命中）、PIN（壓制）或 MISS（未命中，6.4.2）。</li>'+
   '<li><b>2.8.4 命中效果區</b>：行動嘗試區正下方，步兵遭命中時依老兵／一般／新兵經驗欄讀取兵力轉換字母（6.4.3）。</li>'+
   '<li><b>2.8.5 隨機數字區（R#）</b>：底部列出 R2–R12 隨機結果（1.2.7）。</li></ul>'+
   '<div class="buttonrow">'+button('tableDraw','開啟行動牌與 R# 工具（1.2.7）','primary')+button('close','關閉','secondary')+'</div>';
  dialog('deck','行動牌組與牌面五區指南（2.2.3 / 2.8）',deckBody);
  break;
 }
 case 'last':draws.show(drawGroups(),'最近抽牌','');break;
 case 'putObj':case 'putChosen':{
  const k=a==='putChosen'?$('objKey').value:v;
  if(edit(()=>{if(!G.placeObjective(s,k,focus))return false;G.note(s,objectiveName(k)+' 位於 '+G.nameAt(focus)+'。');return true;})){close();tell('已放置'+objectiveName(k));}else tell(positionHint(k)+' 請確認位置符合條件。');
  break;}
 case 'library':case 'editCell':case 'saveCell':case 'track':case 'unitApply':case 'removeAsk':case 'removeUnit':case 'drawBatch':case 'combatDraw':case 'commitMark':case 'legacyMark':case 'placePiece':case 'customPiece':tell('此項目已改由系統依規則自動執行。');break;
 case 'openEnemyFlowchart':openEnemyFlowchartGuide();break;
 case 'clearEnemyActReport':if(s.enemyActReport){delete s.enemyActReport;persist();renderSide();}break;
 case 'autoEnemyAct':{
  const isDefMode=conf()?.mode==='defense';
  const enemies=s.units.filter(u=>u.side==='enemy'&&!u.casualty);
  if(!enemies.length&&!(isDefMode&&s.defPcPlacedTurn!==s.turn))break;
  edit(()=>{
   s.enemyActedTurn=s.enemyActedTurn||{};
   s.enemyActedTurn[s.turn]=true;
   const notes=[],reportEntries=[],motionEvs=[];
   if(isDefMode&&s.defPcPlacedTurn!==s.turn){
    campaigns.placeDefensePCs?.(s);
   }
   // 3.4.2 & 8.6.4 Cease fire on cards with no living non-casualty targets and re-engage valid targets per 6.1.1 (Attack / Patrol)
   if(!isDefMode){
    G.refreshEnemyVofAndPdf?.(s);
   }
   const mConf=conf();
   const rawTac=(s.counterUntil&&s.counterUntil>=s.turn)?'進攻突擊（反擊生效）':String(mConf?.enemy?.tactics||mConf?.tactics||(isDefMode?'突擊':'周密防禦'));
   const isEnemyOffensive=Boolean(isDefMode||(s.counterUntil&&s.counterUntil>=s.turn)||/突擊|迂迴|蹂躪|輾壓|攻勢|進攻/i.test(rawTac));
   const offCol=/迂迴|蹂躪|輾壓|bypass|overrun/i.test(rawTac)?'bypass':'assault';
   const defCol=/遲滯|delay/i.test(rawTac)?'delay':/倉促|hasty/i.test(rawTac)?'hasty':'deliberate';
   const defColName={delay:'遲滯防禦欄',hasty:'倉促防禦欄',deliberate:'周密防禦欄'}[defCol];
   const offColName={assault:'突擊戰術欄',bypass:'迂迴（進攻蹂躪／輾壓）戰術欄'}[offCol];
   const mainTableTitle=isEnemyOffensive?('敵軍進攻活動檢查優先序・'+offColName):('敵軍防禦活動檢查優先序・'+defColName);
   const defaultEnemyExp=mConf?.enemy?.experience||mConf?.enemyExperience||'line';

   const tagOf=u=>(u?.name||'')+' '+(u?.abbr||'')+' '+(u?.art||'')+' '+(u?.id||'');
   const isVeh=u=>Boolean(FOF_COUNTERS.isVehicle(s,u)||window.FOF_AT?.isGroundVehicle?.(s,u)||window.FOF_AT?.isVehicleOrAircraft?.(s,u));
   const isLeader=u=>/領隊|指揮官|\bleader/i.test(tagOf(u));
   const isSniper=u=>/狙擊|sniper/i.test(tagOf(u));
   const isFO=u=>/觀測|spotter|observer|\bfo\b/i.test(tagOf(u));
   const isATGun=u=>/反戰車砲|75mm|76mm|88mm|高射砲|at-gun|de-75|de-ig|de88/i.test(tagOf(u))&&!/無後座力|RCL|type36|type56/i.test(tagOf(u));
   const isMortar=u=>/迫擊砲|迫砲|mortar|\bmtr/i.test(tagOf(u))&&!isFO(u);
   const isWave=u=>/人海|wave/i.test(tagOf(u));
   const isFireReverse=u=>Boolean(u&&(u.fireTeam||u.namedFireTeam||u.faceMode==='fire'||/-fire\b|火力組/.test((u.art||'')+' '+(u.name||''))));
   const eLatKind=u=>{
    if(!u||u.casualty)return '';
    const t=tagOf(u);
    if(u.latType==='paralyzed'||/癱瘓|paralyzed/i.test(t))return 'paralyzed';
    if(u.latType==='litter'||/擔架|litter/i.test(t))return 'litter';
    if(u.latType==='assault'||((u.steps||1)===1&&/突擊組|assault(?:-|\b)/i.test(t)))return 'assault';
    if(isLeader(u)&&(isFireReverse(u)||u.latType==='fire'))return 'leader-fire';
    if(!isLeader(u)&&(isFO(u)||isSniper(u)||isMortar(u)||isATGun(u)||/機槍|無後座力|火箭|lmg|hmg|\bmg-|rpg|b40|pzrschck|type36|type56/i.test(t))&&(isFireReverse(u)||u.latType==='fire'))return 'spec-fire';
    if(u.latType==='fire'||((u.steps||1)===1&&isFireReverse(u)))return 'fire';
    return '';
   };
   const eExpMod=u=>{
    const lk=eLatKind(u);
    const g=(lk&&lk!=='assault')?'green':lk==='assault'?'line':(u?.experience||defaultEnemyExp||'line');
    return g==='veteran'?1:g==='green'?-1:0;
   };
   const inEnemyCover=(u,cell)=>{
    if(!cell)return false;
    if(window.FOF_URBAN?.isUrban(cell)){
     window.FOF_URBAN.ensureUnitZone(cell,u,'B1');
     return Boolean(window.FOF_URBAN.inCoverForCmdOrAi(cell,u));
    }
    return Boolean(u?.covered);
   };
   const sameCommsZone=(a,b,cell)=>{
    if(!a||!b||!cell||a.x!==b.x||a.y!==b.y)return false;
    if(window.FOF_URBAN?.isUrban(cell))return Boolean(window.FOF_URBAN.sameUrbanComms(cell,a,b));
    return Boolean(a.covered)===Boolean(b.covered)&&(!a.covered||String(a.upperStory||'')===String(b.upperStory||''));
   };
   const hasNormalLeaderInZone=(u,cell)=>{
    if(!cell)return false;
    return G.livingUnitsAt(s,cell,'enemy').some(ldr=>ldr.id!==u.id&&!ldr.pinned&&isLeader(ldr)&&!eLatKind(ldr)&&sameCommsZone(ldr,u,cell));
   };
   const inAnyFriendlyLos=cell=>{
    if(!cell||cell.y===0)return false;
    return s.units.some(f=>f.side==='friendly'&&!f.casualty&&f.y>0&&G.canSeeInVis(s,G.at(s,f),cell,f));
   };
   const syncSpotted=cell=>{
    if(!cell||!cell.marks.includes('未發現'))return;
    const es=G.livingUnitsAt(s,cell,'enemy');
    const fs=G.livingUnitsAt(s,cell,'friendly');
    if(es.length>1||fs.length>0)cell.marks=cell.marks.filter(m=>m!=='未發現');
   };
   const isUnderFriendlyFire=cell=>{
    if(!cell||cell.y===0)return false;
    // Flowchart Grey Box: Active VOF affecting enemy; excludes un-triggered mines and pending fire missions ('待發')!
    if(G.livingUnitsAt(s,cell,'friendly').some(f=>G.unitFireProfile?.(s,f)))return true;
    const inc=G.incomingFireSummary?G.incomingFireSummary(s,cell):null;
    if(inc?.friendlyShooters?.length>0)return true;
    return cell.marks.some(m=>/^(?:友軍榴彈|致命榴彈|集中火力|間接迫砲|來襲|空襲|榴彈未命中|爆破攻擊|爆破未命中|火焰攻擊|地雷命中)/.test(m)||(inc&&!G.livingUnitsAt(s,cell,'friendly').length&&/^VOF\s+[SAHP]\b/i.test(m)));
   };
   const cellHasAnyActiveVof=cell=>{
    if(!cell||cell.y===0)return false;
    return isUnderFriendlyFire(cell)||G.livingUnitsAt(s,cell,'enemy').some(x=>G.unitFireProfile?.(s,x))||cell.marks.some(m=>/^(?:VOF\s+|敵軍榴彈|敵集中火力|地雷|雷區|詭雷)/.test(m));
   };
   const bestExistingCoverForEnemy=(cell,u)=>{
    if(!cell||cell.y===0)return null;
    if(window.FOF_URBAN?.isUrban(cell)){
     window.FOF_URBAN.ensureUnitZone(cell,u,'B1');
     if(window.FOF_URBAN.inCoverForCmdOrAi(cell,u))return null;
     const bm=window.FOF_URBAN.intraMovesFor(s,cell,u).find(m=>!m.blocked&&window.FOF_URBAN.isBuildingZone(m.zone));
     return bm?{kind:'urban',move:bm,label:window.FOF_URBAN.zoneLabel(cell,bm.zone,bm.level||0)}:null;
    }
    if(u.covered)return null;
    const groundCovers=cell.marks.filter(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|^殘骸/.test(m)&&!/上層掩蔽|塔樓/.test(m));
    if(!groundCovers.length)return null;
    const friendOccupying=G.livingUnitsAt(s,cell,'friendly').some(f=>f.covered&&!f.upperStory);
    if(friendOccupying&&groundCovers.length<=1)return null;
    if(groundCovers.length===1&&/掩體|碉堡|洞穴/.test(groundCovers[0])){
     const cap=/碉堡/.test(groundCovers[0])?2:/洞穴/.test(groundCovers[0])?3:4;
     const curSteps=G.livingUnitsAt(s,cell,'enemy').filter(x=>x.covered&&!x.upperStory).reduce((sum,x)=>sum+(x.steps||1),0);
     if((curSteps+(u.steps||1))>cap)return null;
    }
    const best=groundCovers.slice().sort((a,b)=>(Number(/\+(\d+)/.exec(b)?.[1]||1))-(Number(/\+(\d+)/.exec(a)?.[1]||1)))[0];
    return {kind:'mark',label:best};
   };
   const canEnemySeekNewCover=(cell,u,hasLdr)=>{
    if(!cell||cell.y===0||window.FOF_URBAN?.isUrban(cell)||u.covered||isATGun(u)||eLatKind(u)==='paralyzed')return false;
    const t=!cell.faceDown?G.terrain(cell.t):null;
    const baseDraws=Number(t?.coverDraws||0);
    if(baseDraws<=0)return false;
    if(G.coverCountAt(cell)>=Number(t?.coverLimit||1))return false;
    return (baseDraws+eExpMod(u)+(hasLdr?1:0))>0;
   };
   const canEnemyMoveBetween=(u,fromCell,toCell)=>{
    if(!fromCell||!toCell||toCell.y<1||G.same(fromCell,toCell)||!G.near(fromCell,toCell))return false;
    if(isATGun(u)&&!eLatKind(u))return false;
    if(G.isDiagonalBlockedByPdf(s,fromCell,toCell))return false;
    if((G.infantryStepsAt(s,toCell,'enemy')+(u.steps||1))>16)return false;
    const dx=Math.sign(toCell.x-fromCell.x),dy=Math.sign(toCell.y-fromCell.y);
    const dir=(dy>0?'N':dy<0?'S':'')+(dx>0?'E':dx<0?'W':'');
    const opp=(dy>0?'S':dy<0?'N':'')+(dx>0?'W':dx<0?'E':'');
    const ft=!fromCell.faceDown?G.terrain(fromCell.t):null,tt=!toCell.faceDown?G.terrain(toCell.t):null;
    if(ft?.impassableEdges?.includes(dir)||tt?.impassableEdges?.includes(opp))return false;
    return true;
   };
   const cardTotalCoverScore=dc=>{
    if(!dc||dc.y===0)return 0;
    let sc=Number((!dc.faceDown&&G.terrain(dc.t)?.cover)||0);
    for(const mk of dc.marks||[]){
     const hm=/\+(\d+)/.exec(mk);
     if(hm&&/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|建築|殘骸/.test(mk))sc=Math.max(sc,Number(hm[1]));
    }
    return sc;
   };
   const enterBestCoverOnArrival=(u,dest)=>{
    if(window.FOF_URBAN?.isUrban(dest)){
     window.FOF_URBAN.ensureUnitZone(dest,u,'B1');
     delete u.covered;delete u.upperStory;
     return;
    }
    delete u.urbanZone;delete u.urbanLevel;delete u.upperStory;
    const cov=bestExistingCoverForEnemy(dest,u);
    u.covered=Boolean(cov);
   };
   const retreatDestinations=(u,fromCell)=>{
    if(isATGun(u)&&!eLatKind(u))return {canExit:false,cands:[]};
    if(u.y>=s.rows)return {canExit:true,cands:[]};
    const nextY=u.y+1;
    let cands=[u.x-1,u.x,u.x+1].map(nx=>G.at(s,{x:nx,y:nextY})).filter(dc=>canEnemyMoveBetween(u,fromCell,dc));
    if(!cands.length){
     // 8.6.3 Note: if rearward row blocked, move away from friendly units
     const fUnits=s.units.filter(f=>f.side==='friendly'&&!f.casualty&&f.y>0);
     const curD=fUnits.length?Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-u.x),Math.abs(f.y-u.y)))):0;
     cands=s.map.filter(dc=>canEnemyMoveBetween(u,fromCell,dc)&&(!fUnits.length||Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-dc.x),Math.abs(f.y-dc.y))))>=curD));
    }
    return {canExit:false,cands};
   };
   const advanceDestinations=(u,fromCell)=>{
    if(isATGun(u)&&!eLatKind(u))return {exitBypass:false,cands:[]};
    if(u.y===1&&offCol==='bypass'&&isEnemyOffensive)return {exitBypass:true,cands:[]};
    const fUnits=s.units.filter(f=>f.side==='friendly'&&!f.casualty&&f.y>0);
    const lzCells=(s.landing||[]).map(k=>G.coordCell?.(s,k)).filter(Boolean);
    if(u.y===1){
     // Row 1 Assault tactic: move toward nearest player unit on map!
     if(!fUnits.length)return {exitBypass:false,cands:[]};
     const curMin=Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-u.x),Math.abs(f.y-u.y))));
     const cands=s.map.filter(dc=>canEnemyMoveBetween(u,fromCell,dc)&&Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-dc.x),Math.abs(f.y-dc.y))))<curMin);
     return {exitBypass:false,cands};
    }
    // Move 1 card toward player MLR / Staging (y - 1) or toward LZ if airlift mission without Staging
    const targetCells=(!mConf?.staging&&lzCells.length)?lzCells:fUnits;
    const straight=G.at(s,{x:u.x,y:u.y-1});
    const rowDown=[u.x,u.x-1,u.x+1].map(nx=>G.at(s,{x:nx,y:u.y-1})).filter(dc=>canEnemyMoveBetween(u,fromCell,dc));
    if(rowDown.length){
     rowDown.sort((a,b)=>{
      if(targetCells.length){
       const da=Math.min(...targetCells.map(t=>Math.max(Math.abs(t.x-a.x),Math.abs(t.y-a.y))));
       const db=Math.min(...targetCells.map(t=>Math.max(Math.abs(t.x-b.x),Math.abs(t.y-b.y))));
       if(da!==db)return da-db;
      }
      if(a===straight&&b!==straight)return -1;
      if(b===straight&&a!==straight)return 1;
      return cardTotalCoverScore(b)-cardTotalCoverScore(a);
     });
     return {exitBypass:false,cands:rowDown};
    }
    if(targetCells.length){
     const curMin=Math.min(...targetCells.map(t=>Math.max(Math.abs(t.x-u.x),Math.abs(t.y-u.y))));
     const alt=s.map.filter(dc=>canEnemyMoveBetween(u,fromCell,dc)&&Math.min(...targetCells.map(t=>Math.max(Math.abs(t.x-dc.x),Math.abs(t.y-dc.y))))<curMin);
     return {exitBypass:false,cands:alt};
    }
    return {exitBypass:false,cands:[]};
   };
   const findEnemyGrenadeTarget=(u,cell,hasLdr)=>{
    const lk=eLatKind(u);
    if(u.pinned||lk==='paralyzed'||lk==='litter')return null;
    if((2+eExpMod(u)+(hasLdr?1:0))<=0)return null;
    if(G.livingUnitsAt(s,cell,'friendly').length>0){
     // Point-blank grenade on same card (leave Bunker/Pillbox/Cave if needed per Flowchart Grey Box!)
     if(isLeader(u)&&!lk&&!u.hasGrenadeEquip)return null;
     return {tc:cell,sameCard:true,leaveFort:inBunkerPillboxOrCave(u,cell)};
    }
    const prof=G.unitFireProfile?.(s,u);
    const hasGEquip=Boolean(u.hasGrenadeEquip);
    if((!prof?.hasGrenade&&!hasGEquip)||prof?.blocked)return null;
    if(typeof u.ammo==='number'&&u.ammo<=0)return null;
    const maxR=Math.max(1,prof?.maxRange||1),minR=Math.max(1,prof?.minRange||1);
    const ePdf=(cell.pdfs||[]).find(p=>p.side==='enemy');
    const cands=s.map.filter(tc=>{
     if(!tc||tc.y===0||G.same(cell,tc))return false;
     if(ePdf&&ePdf.to!==G.nameAt(tc))return false; // 7.10 Ranged G! with existing PDF must fire along PDF
     const d=Math.max(Math.abs(tc.x-cell.x),Math.abs(tc.y-cell.y));
     if(d<minR||d>maxR||!G.canSeeInVis(s,cell,tc,u))return false;
     return G.livingUnitsAt(s,tc,'friendly').some(f=>!FOF_COUNTERS.isVehicle(s,f));
    });
    if(!cands.length)return null;
    cands.sort((a,b)=>G.livingUnitsAt(s,b,'friendly').reduce((n,x)=>n+(x.steps||1),0)-G.livingUnitsAt(s,a,'friendly').reduce((n,x)=>n+(x.steps||1),0));
    return {tc:cands[0],sameCard:false,leaveFort:false};
   };
   const findEnemyConcTarget=(u,cell,hasLdr)=>{
    const lk=eLatKind(u);
    if(u.pinned||lk==='paralyzed'||lk==='litter')return null;
    const prof=G.unitFireProfile?.(s,u);
    if(!prof||!prof.hasBasicVof||prof.blocked)return null;
    if(isMortar(u)&&(u.steps||1)<2&&!lk)return null; // 1-step mortar team cannot concentrate fire (Weapons Chart)
    if(/無後座力|火箭|rpg|b40|pzrschck/i.test(tagOf(u))&&prof.fire!=='H'&&!lk)return null; // Light RCL/rocket cannot concentrate fire
    if(typeof u.ammo==='number'&&u.ammo<1)return null;
    const draws=2+(prof.tripod?1:0)+eExpMod(u)+(hasLdr?1:0);
    if(draws<=0)return null;
    const ePdf=(cell.pdfs||[]).find(p=>p.side==='enemy');
    if(G.livingUnitsAt(s,cell,'friendly').length>0&&prof.minRange===0){
     return {tc:cell,draws};
    }
    if(ePdf){
     const pdfCell=G.coordCell?.(s,ePdf.to);
     if(pdfCell&&G.livingUnitsAt(s,pdfCell,'friendly').length>0&&G.canSeeInVis(s,cell,pdfCell,u)){
      const d=Math.max(Math.abs(pdfCell.x-cell.x),Math.abs(pdfCell.y-cell.y));
      if(d>=prof.minRange&&d<=prof.maxRange)return {tc:pdfCell,draws};
     }
    }
    const cands=s.map.filter(tc=>{
     if(!tc||tc.y===0||G.same(cell,tc))return false;
     return G.livingUnitsAt(s,tc,'friendly').length>0&&G.canEngageTargetAlongRay?.(s,u,prof,cell,tc,true);
    });
    if(!cands.length)return null;
    cands.sort((a,b)=>G.livingUnitsAt(s,b,'friendly').reduce((n,x)=>n+(x.steps||1),0)-G.livingUnitsAt(s,a,'friendly').reduce((n,x)=>n+(x.steps||1),0));
    return {tc:cands[0],draws};
   };
   const incomingShooterCellsDiffFromPdf=(u,cell)=>{
    const inc=G.incomingFireSummary?G.incomingFireSummary(s,cell):null;
    const shooters=inc?.friendlyShooters||[];
    if(!shooters.length)return [];
    const ePdf=(cell.pdfs||[]).find(p=>p.side==='enemy');
    const pdfCell=ePdf?G.coordCell?.(s,ePdf.to):null;
    const pdfDir=pdfCell?Math.sign(pdfCell.x-cell.x)+','+Math.sign(pdfCell.y-cell.y):'';
    const srcCells=[];
    const seen=new Set();
    for(const sh of shooters){
     const sc=G.at(s,sh);
     if(!sc||G.same(sc,cell))continue;
     const dir=Math.sign(sc.x-cell.x)+','+Math.sign(sc.y-cell.y);
     if(pdfDir&&dir===pdfDir)continue;
     const k=G.nameAt(sc);
     if(!seen.has(k)){seen.add(k);srcCells.push(sc);}
    }
    return srcCells;
   };
   const isEnemyActionLegal=(u,cell,act,hasLdr)=>{
    if(act==='none'||act==='removeForPc')return true;
    if(act==='cover')return Boolean(bestExistingCoverForEnemy(cell,u)||canEnemySeekNewCover(cell,u,hasLdr));
    if(act==='retreat'||act==='evacRetreat'){
     const r=retreatDestinations(u,cell);
     return Boolean(r.canExit||r.cands.length>0);
    }
    if(act==='advance'){
     const a=advanceDestinations(u,cell);
     return Boolean(a.exitBypass||a.cands.length>0);
    }
    if(act==='infiltrate'){
     // Grey Box: "若可行，嘗試滲透；否則按「筆直前進」執行" -> legal if either infiltrate OR advance is legal!
     if(isATGun(u)&&!eLatKind(u))return false;
     const a=advanceDestinations(u,cell);
     return Boolean(a.exitBypass||a.cands.length>0);
    }
    if(act==='grenade')return Boolean(findEnemyGrenadeTarget(u,cell,hasLdr));
    if(act==='concFire')return Boolean(findEnemyConcTarget(u,cell,hasLdr));
    if(act==='grenadeOrConc')return Boolean(findEnemyGrenadeTarget(u,cell,hasLdr)||findEnemyConcTarget(u,cell,hasLdr));
    if(act==='shiftPdf'){
     const prof=G.unitFireProfile?.(s,u);
     if(!prof||!prof.hasBasicVof||prof.blocked)return false;
     return incomingShooterCellsDiffFromPdf(u,cell).some(sc=>G.canEngageTargetAlongRay?.(s,u,prof,cell,sc,true));
    }
    if(act==='rally'){
     if(!isUnderFriendlyFire(cell))return true;
     return (2+eExpMod(u)+(hasLdr?1:0))>0;
    }
    if(act==='reconstituteSq'){
     const teams=G.livingUnitsAt(s,cell,'enemy').filter(x=>!x.pinned&&(eLatKind(x)==='assault'||eLatKind(x)==='fire'));
     return teams.length>=2;
    }
    if(act==='moveToCas'){
     const casCells=s.units.filter(x=>x.side==='enemy'&&x.casualty&&!x.vehicleLoss&&!G.same(x,cell)&&G.canSeeInVis(s,cell,G.at(s,x),u));
     if(!casCells.length)return false;
     return s.map.some(dc=>canEnemyMoveBetween(u,cell,dc)&&casCells.some(k=>Math.max(Math.abs(k.x-dc.x),Math.abs(k.y-dc.y))<Math.max(Math.abs(k.x-cell.x),Math.abs(k.y-cell.y))));
    }
    return true;
   };
   const ACT_TITLES={
    none:'不行動',
    cover:'移入掩蔽或尋找掩蔽',
    retreat:'後撤（8.6.3）',
    advance:'筆直前進',
    infiltrate:'向最近美軍單位滲透',
    grenade:'嘗試榴彈攻擊',
    grenadeOrConc:'榴彈攻擊（或集中火力）',
    concFire:'嘗試集中火力',
    shiftPdf:'將主要射向轉至來襲火力方向',
    removeForPc:'移除單位，放 PC 標記（8.6.2）',
    rally:'重整',
    reconstituteSq:'嘗試重組步兵班',
    evacRetreat:'攜傷亡人員後撤（8.6.3）',
    moveToCas:'移往最近傷亡人員'
   };
   const rollTableRow=(u,cell,colSpec,hasLdr,whyLabel)=>{
    // colSpec: { auto: 'act' } OR array of { act, w, range }
    if(colSpec.auto){
     if(!isEnemyActionLegal(u,cell,colSpec.auto,hasLdr)){
      return {act:'none',rollText:'原為「自動：'+ACT_TITLES[colSpec.auto]+'」，因目前無法合法執行，依 8.6.2 改為不行動'};
     }
     return {act:colSpec.auto,rollText:'自動執行（不需抽隨機數牌）'};
    }
    const legal=colSpec.filter(o=>isEnemyActionLegal(u,cell,o.act,hasLdr));
    if(!legal.length)return {act:'none',rollText:'本列無可合法執行選項，依 8.6.2 不行動'};
    const origTotal=colSpec.reduce((sum,o)=>sum+o.w,0);
    const legalTotal=legal.reduce((sum,o)=>sum+o.w,0);
    if(legal.length===1){
     const only=legal[0];
     const skipNote=legalTotal<origTotal?'（排除無法合法執行選項後唯一合法結果・8.6.2）':'';
     return {act:only.act,rollText:(only.range||('1/'+legalTotal))+skipNote};
    }
    const pool=legalTotal===origTotal?colSpec:legal;
    const rMax=pool.reduce((sum,o)=>sum+o.w,0);
    const dCard=G.draw(s,1,whyLabel+'・讀 R'+rMax+'（8.6.2）')[0];
    const rv=Number(dCard?.rand?.[rMax]||1);
    let acc=0,picked=pool[pool.length-1];
    let lo=1,hi=1;
    for(const o of pool){
     lo=acc+1;acc+=o.w;hi=acc;
     if(rv<=acc){picked=o;break;}
    }
    const rangeTxt=lo===hi?(lo+'/'+rMax):(lo+'–'+hi+'/'+rMax);
    const filterNote=legalTotal<origTotal?'（8.6.2 僅於合法選項間抽決）':'';
    return {act:picked.act,rollText:'抽行動牌 #'+(dCard?pad(dCard.id):'??')+' 讀 R'+rMax+' = '+rv+'（對照 '+rangeTxt+'）'+filterNote};
   };
   const executeEnemyAction=(e,fromCell,act,hasLdr,checkedIds)=>{
    const startCoord=G.nameAt(fromCell);
    if(act==='none'){
     return {actionTitle:'不行動',howText:'行動方式：留守 '+startCoord+' 原陣地，本回合不再額外移動或執行嘗試行動（若已交戰則持續維持射擊與火力量）。',note:e.name+'（'+startCoord+'）不行動（維持既有射擊）'};
    }
    if(act==='removeForPc'){
     const pcLet=['A','B','C'].includes(e.originPC)?e.originPC:'B';
     s.units=s.units.filter(x=>x.id!==e.id);
     let pcMsg='';
     if(!fromCell.pc){
      if(!G.livingUnitsAt(s,fromCell,'enemy').length){
       G.setPC(s,fromCell,pcLet,false);
       pcMsg='並於 '+startCoord+' 換放「PC '+pcLet+'」標記';
      }else{
       fromCell._revertPcIfCleared=pcLet;
       pcMsg='待同牌敵軍亦撤離後於 '+startCoord+' 換放「PC '+pcLet+'」';
      }
     }else{
      pcMsg=startCoord+' 已有 PC '+fromCell.pc+'，不再追加標記';
     }
     return {actionTitle:'移除單位，放 PC 標記',howText:'行動方式：未受美軍火力量影響且視線內無美軍單位，依 8.6.2 將 '+e.name+' 從地圖隱匿移除，'+pcMsg+'。',note:e.name+' 未受火力且看不見美軍，依 (8.6.2) 移除單位（'+pcMsg+'）'};
    }
    if(act==='cover'){
     const existCov=bestExistingCoverForEnemy(fromCell,e);
     if(existCov){
      if(existCov.kind==='urban'){
       e.urbanZone=existCov.move.zone;e.urbanLevel=existCov.move.level||0;e.exposed=true;
      }else{
       e.covered=true;e.exposed=true;
      }
      return {actionTitle:'移入既有最佳掩蔽',howText:'行動方式：'+startCoord+' 已有可用掩蔽「'+existCov.label+'」，依流程表圖例與 8.6.1E 直接牌內移入該最佳掩蔽下，並依 8.6.1C 標記暴露。',note:e.name+' 於 '+startCoord+' 牌內移入既有掩蔽「'+existCov.label+'」並標記暴露（8.6.1C/E）'};
     }
     const t=!fromCell.faceDown?G.terrain(fromCell.t):null;
     const draws=Math.max(1,Number(t?.coverDraws||1)+eExpMod(e)+(hasLdr?1:0));
     const cards=G.draw(s,draws,'敵軍尋找掩蔽 '+e.name+'（8.6.2）');
     const cardList=cards.map(c=>'#'+pad(c.id)).join('、');
     if(cards.some(c=>c.cover)){
      const found=resolveDiscoveredCover(fromCell,e);
      return {actionTitle:'尋找掩蔽成功',howText:'行動方式：'+startCoord+' 目前無可用掩蔽，依地形掩蔽值抽 '+draws+' 張牌（'+cardList+(hasLdr?'，含指揮官 +1 張':'')+'）嘗試尋找掩蔽 ➔ 出現 Cover 圖示，放置「'+found+'」進入掩蔽並標記暴露！',note:e.name+' 於 '+startCoord+' 抽 '+draws+' 張找到「'+found+'」進入掩蔽並標為暴露（8.6.2）'};
     }
     return {actionTitle:'尋找掩蔽未果',howText:'行動方式：'+startCoord+' 無既有掩蔽，抽 '+draws+' 張牌（'+cardList+'）嘗試尋找掩蔽 ➔ 未出現 Cover 圖示，仍留於掩蔽外。',note:e.name+' 於 '+startCoord+' 抽 '+draws+' 張尋找掩蔽未成功'};
    }
    if(act==='retreat'||act==='evacRetreat'){
     const carriedCas=act==='evacRetreat'?G.unitsAt(s,fromCell).find(x=>x.side==='enemy'&&x.casualty&&!x.vehicleLoss&&sameCommsZone(x,e,fromCell)):null;
     const rInfo=retreatDestinations(e,fromCell);
     if(rInfo.canExit){
      s.units=s.units.filter(x=>x.id!==e.id&&x!==carriedCas);
      return {actionTitle:act==='evacRetreat'?'攜傷亡人員撤出地圖':'後撤移出地圖（8.6.3）',howText:'行動方式：已位於敵方地圖邊緣（'+startCoord+'），依 8.6.3 優先序第 1 項'+(carriedCas?'攜帶同區域傷亡人員':'')+'朝己方一側撤出地圖並移出遊戲。',note:e.name+(carriedCas?' 攜傷亡人員':'')+'依 (8.6.3) 自 '+startCoord+' 撤出地圖移出遊戲'};
     }
     const outLos=G.shuffle(rInfo.cands.filter(dc=>!inAnyFriendlyLos(dc)));
     let dest=outLos[0]||null,prioWhy='優先序第 2 項：美軍視線外的地形牌';
     if(!dest){
      const shuffled=G.shuffle(rInfo.cands);
      shuffled.sort((a,b)=>cardTotalCoverScore(b)-cardTotalCoverScore(a));
      dest=shuffled[0];
      prioWhy='優先序第 3 項：掩蔽與隱蔽值最高的地形牌';
     }
     if(!dest)return {actionTitle:'無法後撤',howText:'行動方式：後方路線受阻，留守 '+startCoord+'。',note:e.name+' 無合法後撤牌，留守 '+startCoord};
     const wasSpotted=!fromCell.marks.includes('未發現');
     e.x=dest.x;e.y=dest.y;e.exposed=true;
     enterBestCoverOnArrival(e,dest);
     if(carriedCas){carriedCas.x=dest.x;carriedCas.y=dest.y;}
     if(dest.faceDown)dest.faceDown=false;
     let hideNote='';
     if((isSniper(e)||e.outOfAmmoFireTeam)&&!inAnyFriendlyLos(dest)&&!G.livingUnitsAt(s,dest,'friendly').length&&G.livingUnitsAt(s,dest,'enemy').length===1){
      if(!dest.marks.includes('未發現'))dest.marks.push('未發現');
      hideNote='，因脫離所有美軍視線立即恢復「未發現」狀態';
     }else if(wasSpotted){
      syncSpotted(dest);
     }
     return {actionTitle:act==='evacRetreat'?'攜傷亡人員後撤':'後撤（8.6.3）',howText:'行動方式：朝敵方地圖邊緣後撤 1 張牌（依 8.6.3 '+prioWhy+'），由 '+startCoord+(carriedCas?' 攜帶傷亡人員':'')+'移至 '+G.nameAt(dest)+(e.covered?' 並進入既有掩蔽':'')+'、標記暴露'+hideNote+'。',note:e.name+(carriedCas?' 攜傷亡人員':'')+'依 (8.6.3) 由 '+startCoord+' 後撤至 '+G.nameAt(dest)+' 並標記暴露'+hideNote};
    }
    if(act==='advance'){
     const aInfo=advanceDestinations(e,fromCell);
     if(aInfo.exitBypass){
      s.enemyExitedSteps=(s.enemyExitedSteps||0)+(e.steps||1);
      s.units=s.units.filter(x=>x.id!==e.id);
      return {actionTitle:'筆直前進突破離場',howText:'行動方式：位於第 1 列（'+startCoord+'）且採「迂迴」戰術，依流程表圖例由第 1 列向前突破移出地圖！',note:e.name+' 於 '+startCoord+' 依進攻迂迴戰術向前突破移出地圖'};
     }
     const dest=aInfo.cands[0];
     if(!dest)return {actionTitle:'無法前進',howText:'行動方式：前方路線受阻，留守 '+startCoord+'。',note:e.name+' 留守 '+startCoord};
     const wasSpotted=!fromCell.marks.includes('未發現');
     e.x=dest.x;e.y=dest.y;e.exposed=true;
     enterBestCoverOnArrival(e,dest);
     if(dest.faceDown)dest.faceDown=false;
     if(wasSpotted||G.livingUnitsAt(s,dest,'friendly').length>0)dest.marks=dest.marks.filter(m=>m!=='未發現');
     else syncSpotted(dest);
     return {actionTitle:'筆直前進',howText:'行動方式：朝美軍主抵抗線／單位方向筆直前進 1 張牌，由 '+startCoord+' 推進至 '+G.nameAt(dest)+(e.covered?'（進入可用掩蔽）':'')+'並依 8.6.1C 標記暴露。',note:e.name+' 依進攻表「筆直前進」由 '+startCoord+' 推進至 '+G.nameAt(dest)+' 並標記暴露'};
    }
    if(act==='infiltrate'){
     const fUnits=s.units.filter(f=>f.side==='friendly'&&!f.casualty&&f.y>0);
     let dest=null;
     if(fUnits.length){
      const curD=Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-e.x),Math.abs(f.y-e.y))));
      const cands=s.map.filter(dc=>canEnemyMoveBetween(e,fromCell,dc)&&Math.min(...fUnits.map(f=>Math.max(Math.abs(f.x-dc.x),Math.abs(f.y-dc.y))))<curD);
      cands.sort((a,b)=>cardTotalCoverScore(b)-cardTotalCoverScore(a));
      dest=cands[0]||null;
     }
     if(!dest)dest=advanceDestinations(e,fromCell).cands[0]||null;
     if(!dest)return executeEnemyAction(e,fromCell,'advance',hasLdr,checkedIds);
     const draws=2+eExpMod(e)+(hasLdr?1:0);
     const canTryInf=!e.exposed&&!isTripodMG(e)&&!isMortar(e)&&!isATGun(e)&&draws>0&&(cellHasAnyActiveVof(fromCell)||cellHasAnyActiveVof(dest));
     if(!canTryInf){
      const advRes=executeEnemyAction(e,fromCell,'advance',hasLdr,checkedIds);
      advRes.howText='行動方式：目前不符滲透條件（起訖牌無火力量或武器限制），依流程表圖例改按「筆直前進」執行 ➔ '+advRes.howText.replace(/^行動方式：/,'');
      return advRes;
     }
     const cards=G.draw(s,draws,'敵軍嘗試滲透 '+e.name+' → '+G.nameAt(dest)+'（8.6.2）');
     const ok=cards.some(c=>c.infiltrate);
     const wasSpotted=!fromCell.marks.includes('未發現');
     e.x=dest.x;e.y=dest.y;
     enterBestCoverOnArrival(e,dest);
     e.exposed=!ok;
     if(dest.faceDown)dest.faceDown=false;
     if(wasSpotted||G.livingUnitsAt(s,dest,'friendly').length>0)dest.marks=dest.marks.filter(m=>m!=='未發現');
     else syncSpotted(dest);
     return {
      actionTitle:ok?'滲透成功（不暴露）':'滲透失敗改一般移動',
      howText:'行動方式：朝最近美軍方向對 '+G.nameAt(dest)+' 嘗試滲透，抽 '+draws+' 張牌（'+cards.map(c=>'#'+pad(c.id)).join('、')+'）找滲透圖示 ➔ '+(ok?'出現滲透圖示，悄然移入 '+G.nameAt(dest)+' 且不標記暴露！':'未出現滲透圖示，改為一般移動進入 '+G.nameAt(dest)+' 並標記暴露。'),
      note:e.name+' 自 '+startCoord+' 向 '+G.nameAt(dest)+' 嘗試滲透（抽 '+draws+' 張）：'+(ok?'成功潛入不暴露':'未中改一般移動並標為暴露')
     };
    }
    if(act==='grenade'||act==='grenadeOrConc'){
     const gInfo=findEnemyGrenadeTarget(e,fromCell,hasLdr);
     if(!gInfo&&act==='grenadeOrConc'){
      const cRes=executeEnemyAction(e,fromCell,'concFire',hasLdr,checkedIds);
      cRes.howText='行動方式：目前無合法榴彈攻擊目標，依流程表圖例「榴彈攻擊（或集中火力）」改執行集中火力 ➔ '+cRes.howText.replace(/^行動方式：/,'');
      return cRes;
     }
     if(!gInfo)return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
     let fortNote='';
     if(gInfo.leaveFort){
      e.covered=false;e.exposed=true;
      fortNote='先依流程表圖例離開掩體／碉堡／洞穴（標為暴露），再';
     }
     if(!gInfo.sameCard&&typeof e.ammo==='number'&&e.ammo>0)e.ammo--;
     const draws=Math.max(1,2+eExpMod(e)+(hasLdr?1:0));
     const cards=G.draw(s,draws,'敵軍嘗試榴彈攻擊 '+e.name+' → '+G.nameAt(gInfo.tc)+'（7.10 / 8.6.2）');
     const hits=cards.filter(c=>c.grenade).length;
     const tgtF=G.livingUnitsAt(s,gInfo.tc,'friendly')[0]||null;
     let resTxt='',outKind='miss';
     if(hits>=2){
      if(!gInfo.tc.marks.includes('敵軍榴彈 −8'))gInfo.tc.marks.push('敵軍榴彈 −8');
      resTxt='出現 '+hits+' 個榴彈圖示達成「致命命中」，於 '+G.nameAt(gInfo.tc)+' 放置「敵軍榴彈 −8」（戰鬥階段忽略掩蔽標記）！';
      outKind='hit';
     }else if(hits===1){
      const mk=/60mm|60\s*公釐/.test(tagOf(e))?'敵軍榴彈 −3':'敵軍榴彈 −4';
      if(!gInfo.tc.marks.includes(mk))gInfo.tc.marks.push(mk);
      resTxt='出現 1 個榴彈圖示命中，於 '+G.nameAt(gInfo.tc)+' 放置「'+mk+'」！';
      outKind='pin';
     }else{
      if(!gInfo.tc.marks.includes('榴彈未命中'))gInfo.tc.marks.push('榴彈未命中');
      resTxt='未出現榴彈圖示，於 '+G.nameAt(gInfo.tc)+' 放置「榴彈未命中（−1）」。';
     }
     motionEvs.push({kind:'fire',side:'enemy',shooters:[{piece:e.id,name:e.name,from:{x:e.x,y:e.y}}],shooter:e.id,from:{x:e.x,y:e.y},attackerTag:'💣 敵榴彈',target:tgtF?.name||G.nameAt(gInfo.tc),targetPiece:tgtF?.id||null,to:{x:gInfo.tc.x,y:gInfo.tc.y},outcome:outKind,fatal:hits>=2,impactTag:hits>=2?'💥 致命榴彈 −8！':hits===1?'💣 敵軍榴彈 −4！':'榴彈未命中 −1',impactSub:e.name+' 榴彈攻擊',label:'【'+startCoord+' '+e.name+'】➔ 對 '+G.nameAt(gInfo.tc)+' 投擲榴彈'});
     return {actionTitle:'嘗試榴彈攻擊',howText:'行動方式：'+fortNote+'對 '+G.nameAt(gInfo.tc)+' 美軍抽 '+draws+' 張牌（'+cards.map(c=>'#'+pad(c.id)).join('、')+'）嘗試榴彈攻擊（7.10） ➔ '+resTxt,note:e.name+' 對 '+G.nameAt(gInfo.tc)+' 嘗試榴彈攻擊（抽 '+draws+' 張）：'+resTxt};
    }
    if(act==='concFire'){
     const cInfo=findEnemyConcTarget(e,fromCell,hasLdr);
     if(!cInfo)return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
     if(typeof e.ammo==='number'&&e.ammo>0)e.ammo--;
     const cards=G.draw(s,cInfo.draws,'敵軍嘗試集中火力 '+e.name+' → '+G.nameAt(cInfo.tc)+'（7.11 / 8.6.2）');
     const hits=cards.filter(isSpotCard).length;
     const tgtF=G.livingUnitsAt(s,cInfo.tc,'friendly')[0]||null;
     let resTxt='',outKind='miss';
     if(hits>=2){
      cInfo.tc.marks.push('敵集中火力','敵集中火力');
      resTxt='出現 '+hits+' 個準星圖示達成「致命集中火力」，於 '+G.nameAt(cInfo.tc)+' 疊加 2 枚「敵集中火力（共 −2）」！';
      outKind='hit';
     }else if(hits===1){
      cInfo.tc.marks.push('敵集中火力');
      resTxt='出現 1 個準星圖示成功，於 '+G.nameAt(cInfo.tc)+' 放置「敵集中火力（−1）」！';
      outKind='pin';
     }else{
      resTxt='未出現準星圖示（卡彈圖示不計成功），集中火力未命中。';
     }
     motionEvs.push({kind:'fire',side:'enemy',shooters:[{piece:e.id,name:e.name,from:{x:e.x,y:e.y}}],shooter:e.id,from:{x:e.x,y:e.y},attackerTag:'🎯 敵集中火力',target:tgtF?.name||G.nameAt(cInfo.tc),targetPiece:tgtF?.id||null,to:{x:cInfo.tc.x,y:cInfo.tc.y},outcome:outKind,fatal:false,impactTag:hits>=2?'🎯 致命集中 −2！':hits===1?'🎯 敵集中火力 −1！':'集中未中',impactSub:e.name+' 集中火力',label:'【'+startCoord+' '+e.name+'】➔ 對 '+G.nameAt(cInfo.tc)+' 集中火力'});
     return {actionTitle:'嘗試集中火力',howText:'行動方式：沿射線對 '+G.nameAt(cInfo.tc)+' 抽 '+cInfo.draws+' 張牌（'+cards.map(c=>'#'+pad(c.id)).join('、')+'）找準星圖示（7.11） ➔ '+resTxt,note:e.name+' 對 '+G.nameAt(cInfo.tc)+' 嘗試集中火力（抽 '+cInfo.draws+' 張）：'+resTxt};
    }
    if(act==='shiftPdf'){
     const prof=G.unitFireProfile?.(s,e);
     const cands=G.shuffle(incomingShooterCellsDiffFromPdf(e,fromCell).filter(sc=>prof&&G.canEngageTargetAlongRay?.(s,e,prof,fromCell,sc,true)));
     const tc=cands[0];
     if(!tc)return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
     G.setCardPdf(s,fromCell,'enemy',G.nameAt(tc),true);
     return {actionTitle:'轉移主要射向至來襲火力方向',howText:'行動方式：受到來自 '+G.nameAt(tc)+' 的美軍火力射擊，將 '+startCoord+' 的敵軍主要射向（PDF）轉向 '+G.nameAt(tc)+' 並投射火力量反擊！',note:e.name+' 於 '+startCoord+' 將主要射向轉向來襲火力來源 '+G.nameAt(tc)+'（8.6.2）'};
    }
    if(act==='rally'){
     const underF=isUnderFriendlyFire(fromCell);
     let ok=false,drawExplain='本牌目前未受美軍火力量影響，依流程表圖例「重整」自動成功（不需抽牌）';
     if(underF){
      const draws=Math.max(1,2+eExpMod(e)+(hasLdr?1:0));
      const cards=G.draw(s,draws,'敵軍嘗試重整 '+e.name+'（8.6.2'+(hasLdr?' / 8.9':'')+'）');
      ok=cards.some(c=>c.rally);
      drawExplain='本牌受火力量影響，抽 '+draws+' 張牌（'+cards.map(c=>'#'+pad(c.id)).join('、')+(hasLdr?'，含指揮官 +1 張':'')+'）找重整 Rally 圖示 ➔ '+(ok?'出現 Rally 圖示，重整成功':'未出現 Rally 圖示，重整未成功');
     }else{
      ok=true;
     }
     if(!ok){
      return {actionTitle:'重整未成功',howText:'行動方式：'+drawExplain+'，維持原狀態。',note:e.name+' 於 '+startCoord+' 重整未成功'};
     }
     if(e.pinned){
      e.pinned=false;
      return {actionTitle:'重整解除壓制',howText:'行動方式：'+drawExplain+'，成功移除受壓制標記！',note:e.name+' 於 '+startCoord+' 重整成功，移除受壓制標記（8.6.2）'};
     }
     const lk=eLatKind(e);
     if(lk==='paralyzed'){
      e.latType='litter';
      e.name=e.name.replace(/癱瘓組|（.*）$/g,'')+'（擔架組）';
      return {actionTitle:'重整升級為擔架組',howText:'行動方式：'+drawExplain+'，由「癱瘓組」重整轉換為高一級的「擔架組」！',note:e.name+' 於 '+startCoord+' 重整轉為擔架組'};
     }
     if(lk==='litter'){
      e.latType='fire';
      e.name=e.name.replace(/擔架組|（.*）$/g,'')+'（火力組）';
      return {actionTitle:'重整升級為火力組',howText:'行動方式：'+drawExplain+'，由「擔架組」重整轉換為高一級的「火力組」！',note:e.name+' 於 '+startCoord+' 重整轉為火力組'};
     }
     delete e.fireTeam;delete e.namedFireTeam;delete e.latType;delete e.faceMode;
     e.name=e.name.replace(/（.*火力組.*）$|\s*火力組$/,'');
     return {actionTitle:'重整翻回正常狀態面',howText:'行動方式：'+drawExplain+'，由火力組背面翻回正常狀態面！',note:e.name+' 於 '+startCoord+' 重整翻回正常狀態面'};
    }
    if(act==='reconstituteSq'){
     const teams=G.livingUnitsAt(s,fromCell,'enemy').filter(x=>!x.pinned&&(eLatKind(x)==='assault'||eLatKind(x)==='fire')).slice(0,3);
     if(teams.length<2)return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
     const ldr=G.livingUnitsAt(s,fromCell,'enemy').find(x=>!x.pinned&&isLeader(x)&&!eLatKind(x))||e;
     const underF=isUnderFriendlyFire(fromCell);
     let ok=!underF,drawExplain='本牌未受美軍火力量影響，重組自動成功';
     if(underF){
      const draws=Math.max(1,2+eExpMod(ldr)+1);
      const cards=G.draw(s,draws,'敵軍指揮官重組步兵班 '+startCoord+'（6.5.2 / 8.6.2）');
      ok=cards.some(c=>c.rally);
      drawExplain='抽 '+draws+' 張牌（'+cards.map(c=>'#'+pad(c.id)).join('、')+'）找 Rally 圖示 ➔ '+(ok?'出現 Rally 圖示':'未出現 Rally 圖示');
     }
     for(const tm of teams)checkedIds.add(tm.id);
     if(!ok)return {actionTitle:'嘗試重組步兵班未果',howText:'行動方式：由同牌指揮官下令合併 '+teams.length+' 枚突擊組／火力組嘗試重組步兵班，'+drawExplain+'，各小組維持原狀。',note:startCoord+' 敵軍嘗試重組步兵班未成功'};
     const pool=(window.FOF_ENEMY_AUDIT?.squadPool?.(s)||[]).filter(artId=>!s.units.some(u=>!u.casualty&&u.art===artId));
     const chosenArt=G.shuffle(pool)[0]||(mConf?.book==='V'?'army-nva-11':mConf?.book==='K'||mConf?.book==='H'?'army-nkpa-111':'de-gr1');
     const entry=catalog.get(chosenArt);
     const sqName=(entry?.name?.split(' · ')[0]||('敵軍重組步兵班')).replace(/（\d+\s*階）/,'');
     const ranks=teams.map(t=>eLatKind(t)==='assault'?'line':'green');
     const newSq=G.piece('u'+(++s.serial),sqName,'SQ',teams.length,fromCell.x,fromCell.y,'enemy',chosenArt);
     newSq.experience=campaigns.composite(ranks);
     newSq.covered=Boolean(teams[0].covered);
     if(teams[0].urbanZone){newSq.urbanZone=teams[0].urbanZone;newSq.urbanLevel=teams[0].urbanLevel||0;}
     const rm=new Set(teams.map(t=>t.id));
     s.units=s.units.filter(x=>!rm.has(x.id));
     s.units.push(newSq);
     checkedIds.add(newSq.id);
     return {actionTitle:'成功重組敵軍步兵班',howText:'行動方式：同牌有指揮官且有 '+teams.length+' 枚突擊組／火力組，'+drawExplain+'，合併重組為 '+teams.length+' 階「'+newSq.name+'」（6.5.2）！',note:startCoord+' 敵軍成功合併 '+teams.length+' 枚小組重組為「'+newSq.name+'」（'+teams.length+' 階）'};
    }
    if(act==='moveToCas'){
     const casList=s.units.filter(x=>x.side==='enemy'&&x.casualty&&!x.vehicleLoss&&!G.same(x,fromCell)&&G.canSeeInVis(s,fromCell,G.at(s,x),e));
     casList.sort((a,b)=>Math.max(Math.abs(a.x-e.x),Math.abs(a.y-e.y))-Math.max(Math.abs(b.x-e.x),Math.abs(b.y-e.y)));
     const targetCas=casList[0];
     const cands=targetCas?s.map.filter(dc=>canEnemyMoveBetween(e,fromCell,dc)&&Math.max(Math.abs(targetCas.x-dc.x),Math.abs(targetCas.y-dc.y))<Math.max(Math.abs(targetCas.x-fromCell.x),Math.abs(targetCas.y-fromCell.y))):[];
     const dest=cands[0];
     if(!dest)return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
     e.x=dest.x;e.y=dest.y;e.exposed=true;enterBestCoverOnArrival(e,dest);
     return {actionTitle:'移往最近傷亡人員',howText:'行動方式：視線內 '+G.nameAt(targetCas)+' 有敵軍傷亡人員，擔架組移往 '+G.nameAt(dest)+' 接近傷患並標記暴露。',note:e.name+' 移往 '+G.nameAt(dest)+' 接近傷亡人員並標記暴露'};
    }
    return executeEnemyAction(e,fromCell,'none',hasLdr,checkedIds);
   };

   // 8.12 Flowchart Note 2: Activate all AT-capable enemy units each turn for Phase 3.6 AT / Vehicle Combat
   for(const eu of enemies){
    if(!eu.pinned&&window.FOF_AT?.isAtCapable?.(s,eu))window.FOF_AT.activateUnit(eu);
   }

   // 8.6.2 Step 1: Randomize the order of all enemy-occupied cards, then within each card:
   // Tier 0: Pinned / Limited Action Teams -> Tier 1: Normal Units -> Tier 2: Leaders!
   const cardKeys=G.shuffle([...new Set(enemies.map(e=>e.x+','+e.y))]);
   const cardSeqText=cardKeys.map(k=>G.nameAt(readPos(k))).join(' ➔ ');
   const ordered=[];
   for(const ck of cardKeys){
    const [cx,cy]=ck.split(',').map(Number);
    const onCard=G.shuffle(enemies.filter(e=>e.x===cx&&e.y===cy));
    const tierOf=u=>isVeh(u)?3:(u.pinned||eLatKind(u))?0:isLeader(u)?2:1;
    onCard.sort((a,b)=>tierOf(a)-tierOf(b));
    ordered.push(...onCard);
   }

   const checkedIds=new Set();
   let seqIdx=0;
   for(const e of ordered){
    if(e.casualty||!s.units.includes(e)||checkedIds.has(e.id))continue;
    checkedIds.add(e.id);
    const c=G.at(s,e);
    if(!c)continue;
    const coord=G.nameAt(c);
    // 8.14 Human Wave is never pinned
    if(isWave(e)&&e.pinned)e.pinned=false;
    const lk=eLatKind(e);
    const tierBadge=isVeh(e)?'車輛（8.12）':(e.pinned||lk)?'① 有限行動小組／受壓制':isLeader(e)?'③ 指揮官':'② 正常狀態單位';
    const addEntry=(tableUsed,condition,rollText,actionTitle,howText,noteTxt)=>{
     seqIdx++;
     reportEntries.push({idx:seqIdx,unitId:e.id,unitName:e.name,coord,tierBadge,tableUsed,condition,rollText,actionTitle,howText});
     if(noteTxt)notes.push(noteTxt);
    };

    // 3.2.1 & 3.4.1 Units placed or acted during Higher HQ Event step this turn do NOT check again!
    if(e.hqEventTurn===s.turn){
     addEntry('規則 3.2.1 / 3.4.1 / 8.6.2','本回合已於敵軍上級指揮部事件放置或行動','略過檢定','不行動','行動方式：已於本回合上級指揮部事件步驟中放置或行動，依 8.6.2 本回合不再重複檢查活動。',e.name+' 本回合已受上級事件影響，依 (3.2.1 / 3.4.1) 略過活動檢定');
     continue;
    }
    // 8.12 Enemy Vehicles do NOT use general infantry Enemy Activity Tables
    if(isVeh(e)){
     addEntry('規則 8.12 車輛專則','敵軍裝甲／地面車輛','自動啟動','待 3.6 車輛階段行動','行動方式：敵軍車輛不使用步兵活動優先表（8.12），已自動啟動並將於「3.6 反戰車戰鬥與車輛移動階段」依任務指示機動與射擊。',e.name+' 已依 (8.12) 啟動，將於 3.6 車輛階段行動');
     continue;
    }

    const sameFriends=G.livingUnitsAt(s,c,'friendly');
    const hasFriend=sameFriends.length>0;
    const otherEnemies=G.livingUnitsAt(s,c,'enemy').filter(u=>u.id!==e.id);
    const hasLdr=hasNormalLeaderInZone(e,c);
    const inCov=inEnemyCover(e,c);
    const isUnspotted=c.marks.includes('未發現');
    const isOutOfAmmo=Boolean(e.ammo===0||e.outOfAmmoFireTeam||/彈藥耗盡/.test((e.condition||'')+' '+(e.name||'')));

    // 8.11.1 Step 3a: Remove any Unspotted Out-of-Ammo unit (Fire Team or Out-of-Ammo marker)
    if(isOutOfAmmo&&isUnspotted&&!hasFriend){
     s.units=s.units.filter(x=>x.id!==e.id);
     addEntry('規則 8.11.1 彈藥耗盡程序','未被發現且彈藥耗盡','自動執行','移出遊戲','行動方式：此單位彈藥已耗盡且處於「未發現」狀態，依 8.11.1 步驟 3 自動移出遊戲。',e.name+' 未被發現且彈藥耗盡，依 (8.11.1) 移出遊戲');
     continue;
    }
    // 8.11.1 Step 1 & 3b: Spotted 1-step weapon unit with S or A/S Fire Team reverse that ran out of ammo flips & Retreats!
    if(e.ammo===0&&(e.steps||1)===1&&!e.pinned&&(e.outOfAmmoFireTeam||(!lk&&window.FOF_ENEMY_AUDIT?.fireTeam?.(e.art)))){
     e.fireTeam=true;e.outOfAmmoFireTeam=true;
     const res=executeEnemyAction(e,c,'retreat',hasLdr,checkedIds);
     addEntry('規則 8.11.1 彈藥耗盡程序','已被發現且耗盡彈藥之 1 階武器火力組','自動執行',res.actionTitle,'行動方式：1 階武器組彈藥耗盡翻至火力組面，依 8.11.1 取代一般優先表直接執行後撤 ➔ '+res.howText.replace(/^行動方式：/,''),res.note+'（彈藥耗盡・8.11.1）');
     continue;
    }

    // =========================================================================
    // TABLE 1: 敵軍有限行動小組／受壓制活動檢查優先序 (15 Rows × 2 Cols: 有指揮官 | 無指揮官)
    // =========================================================================
    if(e.pinned||lk){
     const tblName='有限行動小組／受壓制表［'+(hasLdr?'有指揮官欄':'無指揮官欄')+'］';
     let cond='',spec=null;
     if(e.pinned){
      if(hasFriend&&!inCov){
       cond='受壓制，與美軍同卡牌且在掩蔽外';
       spec=hasLdr?[{act:'cover',w:2,range:'1–2/4'},{act:'rally',w:1,range:'3/4'},{act:'retreat',w:1,range:'4/4'}]:[{act:'none',w:1,range:'1/5'},{act:'cover',w:1,range:'2/5'},{act:'rally',w:1,range:'3/5'},{act:'retreat',w:2,range:'4–5/5'}];
      }else if(hasFriend&&inCov){
       cond='受壓制，與美軍同卡牌且在掩蔽內';
       spec=hasLdr?[{act:'none',w:1,range:'1/3'},{act:'rally',w:2,range:'2–3/3'}]:[{act:'none',w:2,range:'1–2/5'},{act:'rally',w:1,range:'3/5'},{act:'retreat',w:2,range:'4–5/5'}];
      }else if(!inCov){
       cond='受壓制且在掩蔽外';
       spec=hasLdr?[{act:'none',w:1,range:'1/3'},{act:'cover',w:1,range:'2/3'},{act:'rally',w:1,range:'3/3'}]:[{act:'none',w:2,range:'1–2/5'},{act:'cover',w:1,range:'3/5'},{act:'rally',w:1,range:'4/5'},{act:'retreat',w:1,range:'5/5'}];
      }else{
       cond='受壓制且在掩蔽內';
       spec=hasLdr?{auto:'rally'}:[{act:'none',w:2,range:'1–2/4'},{act:'rally',w:1,range:'3/4'},{act:'retreat',w:1,range:'4/4'}];
      }
     }else{
      const unpinnedTeamsHere=G.livingUnitsAt(s,c,'enemy').filter(x=>!x.pinned&&(eLatKind(x)==='assault'||eLatKind(x)==='fire'));
      if(!hasFriend&&hasLdr&&unpinnedTeamsHere.length>=2&&(lk==='assault'||lk==='fire')){
       cond='至少兩個突擊組／火力組，未與美軍同卡牌';
       spec={auto:'reconstituteSq'};
      }else if(lk==='assault'&&hasFriend){
       cond='突擊組與美軍單位同卡牌';
       spec=hasLdr?{auto:'grenade'}:[{act:'none',w:1,range:'1/2'},{act:'grenade',w:1,range:'2/2'}];
      }else if(lk==='assault'&&!hasFriend){
       cond='突擊組未與美軍單位同卡牌';
       spec=hasLdr?[{act:'none',w:1,range:'1/3'},{act:'infiltrate',w:2,range:'2–3/3'}]:[{act:'none',w:1,range:'1/2'},{act:'infiltrate',w:1,range:'2/2'}];
      }else if((lk==='fire'||lk==='leader-fire'||lk==='spec-fire')&&!inCov&&hasFriend){
       cond='火力組在掩蔽外且與美軍單位同卡牌';
       spec=hasLdr?[{act:'none',w:1,range:'1/4'},{act:'cover',w:2,range:'2–3/4'},{act:'retreat',w:1,range:'4/4'}]:[{act:'none',w:1,range:'1/5'},{act:'cover',w:1,range:'2/5'},{act:'retreat',w:3,range:'3–5/5'}];
      }else if((lk==='fire'||lk==='leader-fire'||lk==='spec-fire')&&inCov&&hasFriend){
       cond='火力組在掩蔽內且與美軍單位同卡牌';
       spec=hasLdr?[{act:'none',w:1,range:'1/3'},{act:'grenade',w:1,range:'2/3'},{act:'retreat',w:1,range:'3/3'}]:[{act:'none',w:2,range:'1–2/5'},{act:'grenade',w:1,range:'3/5'},{act:'retreat',w:2,range:'4–5/5'}];
      }else if(lk==='leader-fire'){
       cond='指揮官在火力組面';
       spec=hasLdr?{auto:'rally'}:[{act:'none',w:1,range:'1/3'},{act:'rally',w:2,range:'2–3/3'}];
      }else if(lk==='spec-fire'){
       cond='觀測員、狙擊手或武器組在火力組面';
       spec=hasLdr?{auto:'rally'}:[{act:'none',w:1,range:'1/2'},{act:'rally',w:1,range:'2/2'}];
      }else if(lk==='litter'){
       const sameZoneCas=G.unitsAt(s,c).some(x=>x.side==='enemy'&&x.casualty&&!x.vehicleLoss&&sameCommsZone(x,e,c));
       const losCas=!sameZoneCas&&s.units.some(x=>x.side==='enemy'&&x.casualty&&!x.vehicleLoss&&G.canSeeInVis(s,c,G.at(s,x),e));
       if(sameZoneCas){
        cond='擔架組與傷亡人員在同一區域（掩蔽內／外）';
        spec=hasLdr?{auto:'evacRetreat'}:[{act:'none',w:1,range:'1/3'},{act:'evacRetreat',w:2,range:'2–3/3'}];
       }else if(losCas){
        cond='擔架組視線內有傷亡人員';
        spec=hasLdr?[{act:'none',w:1,range:'1/2'},{act:'moveToCas',w:1,range:'2/2'}]:[{act:'none',w:1,range:'1/3'},{act:'moveToCas',w:2,range:'2–3/3'}];
       }else{
        cond='擔架組視線內無傷亡人員';
        spec=hasLdr?[{act:'none',w:1,range:'1/2'},{act:'rally',w:1,range:'2/2'}]:[{act:'none',w:2,range:'1–2/3'},{act:'rally',w:1,range:'3/3'}];
       }
      }else if(lk==='paralyzed'&&!hasFriend){
       cond='癱瘓組未與美軍單位同卡牌';
       spec=hasLdr?[{act:'none',w:1,range:'1/2'},{act:'rally',w:1,range:'2/2'}]:{auto:'none'};
      }else{
       cond='無其他適用情況列（維持現狀）';
       spec={auto:'none'};
      }
     }
     const picked=rollTableRow(e,c,spec,hasLdr,e.name+' 受壓制／小組活動表');
     const res=executeEnemyAction(e,c,picked.act,hasLdr,checkedIds);
     addEntry(tblName,cond,picked.rollText,res.actionTitle,res.howText,res.note);
     continue;
    }

    // =========================================================================
    // SPECIAL NORMAL-STATE ENEMY RULES (8.6.5, 8.8, 8.9, 8.10, 8.14)
    // =========================================================================
    // 8.6.5 Isolated 1-step G! Mortar sharing card with armed friendly flips to Fire Team & opens fire
    if(isMortar(e)&&(e.steps||1)===1&&!otherEnemies.length&&sameFriends.some(f=>G.unitFireProfile?.(s,f))){
     e.fireTeam=true;
     if(!/火力組/.test(e.name||''))e.name+='（火力組）';
     addEntry('規則 8.6.5 孤立迫擊砲反應','1 階 G! 迫擊砲單獨與具火力量美軍同牌','自動執行','翻至火力組面開火','行動方式：1 階迫擊砲成為本牌唯一敵軍且與美軍同牌，依 8.6.5 立即翻至火力組背面並以輕兵器向同牌美軍開火！',e.name+' 依 (8.6.5) 孤立迫砲翻至火力組面開火');
     continue;
    }
    // 8.9 Normal Enemy Leader
    if(isLeader(e)){
     if(!otherEnemies.length){
      e.fireTeam=true;
      if(!/火力組/.test(e.name||''))e.name+='（火力組）';
      addEntry('規則 8.9 敵軍指揮官專則','指揮官單獨留在地形牌上','自動執行','翻至火力組面','行動方式：本牌已無其他敵軍單位，敵軍指揮官依 8.9 自動翻至火力組背面自衛作戰。',e.name+' 依 (8.9) 單獨留牌翻至火力組面');
      continue;
     }
     if(!e.hasGrenadeEquip){
      addEntry('規則 8.9 敵軍指揮官專則','正常狀態指揮官與所屬部隊同牌','自動執行','維持現場指揮加成','行動方式：留守 '+coord+' 指揮同牌敵軍（提供同區域敵軍行動嘗試 +1 張牌及受壓制／小組「有指揮官」欄加成・8.9）。',e.name+' 於 '+coord+' 維持指揮加成（8.9）');
      continue;
     }
    }
    // 8.8 Normal Enemy Sniper
    if(isSniper(e)){
     const anyFriendInLos=s.map.some(fc=>fc.y>0&&G.livingUnitsAt(s,fc,'friendly').length>0&&G.canSeeInVis(s,c,fc,e));
     const inFortOrCompound=Boolean(window.FOF_URBAN?.isUrban(c)?(c.urban?.kind==='compound'||c.urban?.barricaded):c.marks.some(m=>/散兵坑|戰壕|掩體|碉堡|洞穴|堅固建築/.test(m)));
     if(isUnspotted){
      addEntry('規則 8.8 敵軍狙擊手專則','正常狀態，未被發現','自動執行','不行動（潛伏狙擊）','行動方式：狙擊手目前處於「未發現」狀態，依 8.8 不移動，持續依 6.1.1 / 7.15 對視線內目標施加狙擊火力量！',e.name+' 維持未發現潛伏狙擊（8.8）');
     }else if(!anyFriendInLos){
      if(!hasFriend&&otherEnemies.length===0&&!c.marks.includes('未發現'))c.marks.push('未發現');
      addEntry('規則 8.8 敵軍狙擊手專則','正常狀態，視線內沒有美軍單位','自動執行','不行動並恢復未發現','行動方式：視線內目前已無美軍單位，依 8.8 留守原地並立即恢復為「未發現」潛伏狀態。',e.name+' 視線內無美軍，恢復未發現狀態（8.8）');
     }else if(!inFortOrCompound){
      const res=executeEnemyAction(e,c,'retreat',hasLdr,checkedIds);
      addEntry('規則 8.8 敵軍狙擊手專則','正常狀態，已被發現且未在野戰工事／洞穴／圍院／加固建築內','自動執行',res.actionTitle,'行動方式：已被美軍發現且不在加固工事內，依 8.8 執行後撤嘗試脫離美軍視線 ➔ '+res.howText.replace(/^行動方式：/,''),res.note);
     }else{
      addEntry('規則 8.8 敵軍狙擊手專則','正常狀態，已被發現但位於野戰工事／洞穴／圍院／加固建築內','自動執行','留守工事持續狙擊','行動方式：雖已被發現，但位於堅固工事／圍院保護內，依 8.8 例外留守原地持續射擊！',e.name+' 位於工事內留守原地射擊（8.8）');
     }
     continue;
    }
    // 8.10 Normal Enemy Indirect Fire Observer (Spotter)
    if(isFO(e)){
     if(e.missionsLeft===0){
      s.units=s.units.filter(x=>x.id!==e.id);
      addEntry('規則 8.10 敵軍觀察員專則','正常狀態且無剩餘火力任務','自動執行','移出遊戲','行動方式：可用間接火力任務次數已全部耗盡，依 8.10 於本次敵軍活動階段自動撤離移出遊戲。',e.name+' 已耗盡火力任務，依 (8.10) 移出遊戲');
      continue;
     }
     const fCells=G.shuffle(s.map.filter(fc=>fc.y>0&&G.livingUnitsAt(s,fc,'friendly').length>0&&G.canSeeInVis(s,c,fc,e)));
     const hasObsTarget=fc=>fc.marks.some(m=>/校射目標|目標標記/.test(m))||G.unitsAt(s,fc).some(x=>x.side==='marker'&&/target/.test(x.art||''));
     const hasFriendlyVeh=fc=>G.livingUnitsAt(s,fc,'friendly').some(u=>FOF_COUNTERS.isVehicle(s,u));
     const fStepsAt=fc=>G.livingUnitsAt(s,fc,'friendly').reduce((sum,u)=>sum+(u.steps||1),0);
     const distTo=fc=>Math.max(Math.abs(fc.x-c.x),Math.abs(fc.y-c.y));
     fCells.sort((a,b)=>{
      const ta=Number(hasObsTarget(a)),tb=Number(hasObsTarget(b));
      if(tb!==ta)return tb-ta; // Priority 1: Observer Target marker
      const va=Number(hasFriendlyVeh(a)),vb=Number(hasFriendlyVeh(b));
      if(vb!==va)return vb-va; // Priority 2: Friendly Vehicle
      const sa=fStepsAt(a),sb=fStepsAt(b);
      if(sb!==sa)return sb-sa; // Priority 3: Most friendly steps
      return distTo(a)-distTo(b); // Priority 4: Closest card
     });
     const tgt=fCells[0];
     if(!tgt){
      addEntry('規則 8.10 敵軍觀察員專則','正常狀態，視線內目前無美軍目標','自動執行','不行動（待命觀測）','行動方式：視線內目前沒有美軍佔據的地形牌，依 8.10 留守原地待命（不消耗火力任務）。',e.name+' 視線內無美軍目標，待命觀測（8.10）');
      continue;
     }
     if(e.missionsLeft===undefined)e.missionsLeft=3;
     const baseDraws=Number(e.missionDraws||2)+(hasObsTarget(tgt)?1:0); // 8.10 Note: missionDraws already includes enemy experience!
     const cards=G.draw(s,baseDraws,'敵軍觀察員呼叫火力 '+e.name+' → '+G.nameAt(tgt)+'（8.10）');
     const ok=cards.some(x=>x.bursts>0||x.short);
     const prioReason=hasObsTarget(tgt)?'優先序 1：目標標記牌':hasFriendlyVeh(tgt)?'優先序 2：美軍車輛所在牌':'優先序 3/4：兵力最多／最近之美軍牌';
     if(ok){
      e.missionsLeft=Math.max(0,e.missionsLeft-1);
      if(!tgt.marks.includes('來襲 −4'))tgt.marks.push('來襲 −4');
      const tgtF=G.livingUnitsAt(s,tgt,'friendly')[0]||null;
      motionEvs.push({kind:'fire',side:'enemy',shooters:[{piece:e.id,name:e.name,from:{x:e.x,y:e.y}}],shooter:e.id,from:{x:e.x,y:e.y},attackerTag:'📡 呼叫砲擊',target:tgtF?.name||G.nameAt(tgt),targetPiece:tgtF?.id||null,to:{x:tgt.x,y:tgt.y},outcome:'hit',fatal:false,impactTag:'💥 來襲砲火 −4！',impactSub:e.name+' 呼叫火力命中',label:'【'+coord+' '+e.name+'】➔ 呼叫砲火轟擊 '+G.nameAt(tgt)});
      addEntry('規則 8.10 敵軍觀察員專則','正常狀態且仍有火力任務（鎖定 '+G.nameAt(tgt)+'・'+prioReason+'）','抽 '+baseDraws+' 張（'+cards.map(x=>'#'+pad(x.id)).join('、')+'）出現爆炸圖示','成功呼叫間接火力','行動方式：對 '+G.nameAt(tgt)+' 呼叫地圖外間接火力成功，放置「來襲 −4」（剩餘火力任務 '+e.missionsLeft+' 次）！',e.name+' 依 (8.10) 成功呼叫間接火力至 '+G.nameAt(tgt)+'（來襲 −4，剩 '+e.missionsLeft+' 次）');
     }else{
      addEntry('規則 8.10 敵軍觀察員專則','正常狀態且仍有火力任務（鎖定 '+G.nameAt(tgt)+'・'+prioReason+'）','抽 '+baseDraws+' 張（'+cards.map(x=>'#'+pad(x.id)).join('、')+'）未出現爆炸','呼叫間接火力未果','行動方式：對 '+G.nameAt(tgt)+' 嘗試呼叫火力未抽中爆炸圖示，依 8.10 不消耗火力任務次數（仍剩 '+e.missionsLeft+' 次）。',e.name+' 依 (8.10) 對 '+G.nameAt(tgt)+' 呼叫火力未中（不扣任務次數）');
     }
     continue;
    }
    // 8.14 Human Wave
    if(isWave(e)&&!hasFriend){
     const res=executeEnemyAction(e,c,'advance',hasLdr,checkedIds);
     addEntry('規則 8.14 人海戰術專則','人海衝鋒單位（永不受壓制）','自動執行',res.actionTitle,'行動方式：依 8.14 人海戰術向美軍防線猛烈推進 ➔ '+res.howText.replace(/^行動方式：/,''),res.note);
     continue;
    }

    // Shared tactical state evaluation for Normal Units on Defensive / Offensive Tables
    const prof=G.unitFireProfile?.(s,e);
    const printedAGH=Boolean(prof&&['A','G!','H'].includes(prof.fire))||/機槍|迫擊砲|迫砲|無後座力|反戰車砲|75mm|88mm|hmg|lmg|\bmg-|mtr|type36|type56/i.test(tagOf(e));
    const hasOoaMarkAGH=isOutOfAmmo&&printedAGH;
    const underFire=isUnderFriendlyFire(c);
    const seesFriendly=s.map.some(fc=>fc.y>0&&G.livingUnitsAt(s,fc,'friendly').length>0&&G.canSeeInVis(s,c,fc,e));
    const ePdf=(c.pdfs||[]).find(p=>p.side==='enemy');
    const pdfTgtCell=ePdf?G.coordCell?.(s,ePdf.to):null;
    const validAlongPdf=Boolean(pdfTgtCell&&G.livingUnitsAt(s,pdfTgtCell,'friendly').length>0&&G.canSeeInVis(s,c,pdfTgtCell,e));
    const gWithoutPdfValid=Boolean(!ePdf&&(prof?.fire==='G!'||prof?.hasGrenade)&&findEnemyGrenadeTarget(e,c,hasLdr));
    const hasValidPdfOrGTarget=validAlongPdf||gWithoutPdfValid;

    // =========================================================================
    // TABLE 3: 敵軍進攻活動檢查優先序 (5 Rows × 2 Cols: 突擊 | 迂迴)
    // =========================================================================
    if(isEnemyOffensive){
     const tblName='進攻活動表［'+offColName+'］';
     let cond='',spec=null;
     if(hasFriend&&!inCov){
      cond='與美軍單位同一卡牌且在掩蔽外';
      spec=offCol==='assault'
       ? [{act:'none',w:1,range:'1/5'},{act:'cover',w:2,range:'2–3/5'},{act:'retreat',w:1,range:'4/5'},{act:'grenade',w:1,range:'5/5'}]
       : [{act:'none',w:1,range:'1/6'},{act:'retreat',w:1,range:'2/6'},{act:'advance',w:2,range:'3–4/6'},{act:'grenade',w:2,range:'5–6/6'}];
     }else if(hasFriend&&inCov){
      cond='與美軍單位同一卡牌且在掩蔽內';
      spec=offCol==='assault'
       ? [{act:'none',w:1,range:'1/5'},{act:'grenade',w:4,range:'2–5/5'}]
       : [{act:'none',w:1,range:'1/6'},{act:'retreat',w:1,range:'2/6'},{act:'advance',w:2,range:'3–4/6'},{act:'grenade',w:2,range:'5–6/6'}];
     }else if(hasOoaMarkAGH){
      cond='有彈藥耗盡標記的 A／G!／H 火力量單位';
      spec=offCol==='assault'
       ? [{act:'none',w:2,range:'1–2/3'},{act:'retreat',w:1,range:'3/3'}]
       : [{act:'none',w:1,range:'1/2'},{act:'advance',w:1,range:'2/2'}];
     }else if(printedAGH&&hasValidPdfOrGTarget){
      cond='沿主要射向有有效目標的 A／G!／H 火力量單位';
      spec=offCol==='assault'
       ? {auto:'grenadeOrConc'}
       : [{act:'none',w:1,range:'1/4'},{act:'grenadeOrConc',w:2,range:'2–3/4'},{act:'advance',w:1,range:'4/4'}];
     }else{
      cond='其他所有情況';
      spec=offCol==='assault'
       ? [{act:'none',w:1,range:'1/4'},{act:'infiltrate',w:2,range:'2–3/4'},{act:'advance',w:1,range:'4/4'}]
       : [{act:'infiltrate',w:1,range:'1/3'},{act:'advance',w:2,range:'2–3/3'}];
     }
     const picked=rollTableRow(e,c,spec,hasLdr,e.name+' 進攻活動表');
     const res=executeEnemyAction(e,c,picked.act,hasLdr,checkedIds);
     addEntry(tblName,cond,picked.rollText,res.actionTitle,res.howText,res.note);
     continue;
    }

    // =========================================================================
    // TABLE 2: 敵軍防禦活動檢查優先序 (10 Rows × 3 Cols: 遲滯 | 倉促 | 周密)
    // =========================================================================
    const tblName='防禦活動表［'+defColName+'］';
    const diffIncomingCells=incomingShooterCellsDiffFromPdf(e,c);
    const isFiringAH=Boolean(ePdf&&prof&&(prof.fire==='A'||prof.fire==='H'));
    const oppFriendlyUnits=[
     ...sameFriends,
     ...(G.incomingFireSummary?.(s,c)?.friendlyShooters||[]),
     ...(pdfTgtCell?G.livingUnitsAt(s,pdfTgtCell,'friendly'):[])
    ];
    const isEngaged=Boolean(underFire||validAlongPdf||gWithoutPdfValid);
    const myVofVal=prof?prof.vofAt(hasFriend?0:1).val:0;
    const bestFriendVofVal=oppFriendlyUnits.length
     ? Math.min(...oppFriendlyUnits.map(f=>{const fp=G.unitFireProfile?.(s,f);return fp?fp.vofAt(G.same(f,c)?0:1).val:0;}))
     : 0;

    let cond='',spec=null;
    if(hasFriend&&!inCov){
     cond='與美軍單位同一卡牌且在掩蔽外';
     spec=defCol==='delay'
      ? [{act:'none',w:1,range:'1/5'},{act:'cover',w:1,range:'2/5'},{act:'retreat',w:2,range:'3–4/5'},{act:'grenade',w:1,range:'5/5'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/4'},{act:'cover',w:1,range:'2/4'},{act:'retreat',w:1,range:'3/4'},{act:'grenade',w:1,range:'4/4'}]
      : [{act:'cover',w:1,range:'1/3'},{act:'retreat',w:1,range:'2/3'},{act:'grenade',w:1,range:'3/3'}];
    }else if(hasFriend&&inCov){
     cond='與美軍單位同一卡牌且在掩蔽內';
     spec=defCol==='delay'
      ? [{act:'none',w:1,range:'1/4'},{act:'retreat',w:2,range:'2–3/4'},{act:'grenade',w:1,range:'4/4'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/3'},{act:'retreat',w:1,range:'2/3'},{act:'grenade',w:1,range:'3/3'}]
      : [{act:'none',w:1,range:'1/3'},{act:'grenade',w:2,range:'2–3/3'}];
    }else if(hasOoaMarkAGH){
     cond='有彈藥耗盡標記的 A／G!／H 火力量單位';
     spec=defCol==='delay'
      ? {auto:'retreat'}
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/3'},{act:'retreat',w:2,range:'2–3/3'}]
      : [{act:'none',w:1,range:'1/2'},{act:'retreat',w:1,range:'2/2'}];
    }else if(!underFire&&!seesFriendly){
     cond='未遭火力攻擊且看不見美軍單位';
     spec={auto:'removeForPc'};
    }else if(!underFire&&hasValidPdfOrGTarget){
     cond='未遭火力攻擊但沿主要射向有有效目標';
     spec=defCol==='delay'
      ? [{act:'none',w:2,range:'1–2/3'},{act:'grenadeOrConc',w:1,range:'3/3'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/2'},{act:'grenadeOrConc',w:1,range:'2/2'}]
      : {auto:'grenadeOrConc'};
    }else if(underFire&&!inCov){
     cond='遭火力攻擊且在掩蔽外';
     spec=defCol==='delay'
      ? [{act:'none',w:1,range:'1/5'},{act:'cover',w:1,range:'2/5'},{act:'retreat',w:2,range:'3–4/5'},{act:'grenadeOrConc',w:1,range:'5/5'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/5'},{act:'cover',w:2,range:'2–3/5'},{act:'retreat',w:1,range:'4/5'},{act:'grenadeOrConc',w:1,range:'5/5'}]
      : [{act:'cover',w:2,range:'1–2/3'},{act:'grenadeOrConc',w:1,range:'3/3'}];
    }else if(underFire&&diffIncomingCells.length>0){
     cond='來襲火力方向不同於自身主要射向';
     spec=defCol==='delay'
      ? [{act:'none',w:1,range:'1/5'},{act:'grenadeOrConc',w:1,range:'2/5'},{act:'shiftPdf',w:1,range:'3/5'},{act:'retreat',w:2,range:'4–5/5'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/5'},{act:'grenadeOrConc',w:1,range:'2/5'},{act:'shiftPdf',w:2,range:'3–4/5'},{act:'retreat',w:1,range:'5/5'}]
      : [{act:'none',w:1,range:'1/4'},{act:'grenadeOrConc',w:1,range:'2/4'},{act:'shiftPdf',w:2,range:'3–4/4'}];
    }else if(isFiringAH){
     cond='已開火（放主要射向）的 A／H 火力量單位';
     spec=defCol==='delay'
      ? [{act:'none',w:2,range:'1–2/3'},{act:'concFire',w:1,range:'3/3'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/3'},{act:'concFire',w:2,range:'2–3/3'}]
      : {auto:'concFire'};
    }else if(isEngaged&&myVofVal<bestFriendVofVal){
     cond='交火中且本單位火力量優於（數值低於）美軍最佳單位';
     spec=defCol==='delay'
      ? [{act:'none',w:2,range:'1–2/3'},{act:'grenadeOrConc',w:1,range:'3/3'}]
      : defCol==='hasty'
      ? [{act:'none',w:1,range:'1/2'},{act:'grenadeOrConc',w:1,range:'2/2'}]
      : [{act:'none',w:1,range:'1/3'},{act:'grenadeOrConc',w:2,range:'2–3/3'}];
    }else if(isEngaged){
     cond='交火中且本單位火力量等於或劣於（數值高於）美軍最佳單位';
     spec=defCol==='delay'
      ? [{act:'none',w:1,range:'1/3'},{act:'grenadeOrConc',w:1,range:'2/3'},{act:'retreat',w:1,range:'3/3'}]
      : defCol==='hasty'
      ? [{act:'none',w:2,range:'1–2/5'},{act:'grenadeOrConc',w:2,range:'3–4/5'},{act:'retreat',w:1,range:'5/5'}]
      : [{act:'none',w:1,range:'1/2'},{act:'grenadeOrConc',w:1,range:'2/2'}];
    }else{
     cond='無符合條件列（維持警戒）';
     spec={auto:'none'};
    }
    const picked=rollTableRow(e,c,spec,hasLdr,e.name+' 防禦活動表');
    const res=executeEnemyAction(e,c,picked.act,hasLdr,checkedIds);
    addEntry(tblName,cond,picked.rollText,res.actionTitle,res.howText,res.note);
   }

   for(const mc of s.map||[]){
    if(mc._revertPcIfCleared){
     if(!mc.pc&&!G.livingUnitsAt(s,mc,'enemy').length)G.setPC(s,mc,mc._revertPcIfCleared,false);
     delete mc._revertPcIfCleared;
    }
   }
   if(motionEvs.length)pendingMotionEvents=motionEvs;
   s.enemyActReport={turn:s.turn,tableTitle:mainTableTitle,cardSeqText,entries:reportEntries};
   G.syncVofAndPdf?.(s);
   G.updateActivityLevel?.(s);
   flushBatchDrawsWithoutPopup();
   lastNotice='依規則 ('+(isDefMode?'3.2.2':'3.4.2')+' / 8.6.2 敵軍活動檢查流程表・'+mainTableTitle+') 完成 '+reportEntries.length+' 項敵軍活動判定：'+(notes.length?notes.join('；'):'本階段無敵軍活動')+'。';
   G.note(s,lastNotice);
  });
  break;
 }
 case 'autoRetreatPhase':{
  if(s.phase!=='retreat')break;
  edit(()=>{
   s.retreatDoneTurn=s.retreatDoneTurn||{};
   s.retreatDoneTurn[s.turn]=true;
   const notes=[];
   const noPOW=conf()?.takePrisoners===false||window.FOF_BOOKS?.[conf()?.book]?.takePrisoners===false;
   // 8.15.1 Capture uncontested enemy casualties (no guard step needed)
   for(const ec of s.units.filter(u=>u.side==='enemy'&&u.casualty&&u.awaitCapture)){
    const cell=G.at(s,ec);
    if(!cell){ec.awaitCapture=false;continue;}
    const fHere=G.unitsAt(s,cell).some(u=>u.side==='friendly'&&!u.casualty);
    const eHere=G.unitsAt(s,cell).some(u=>u.side==='enemy'&&!u.casualty);
    const mode=conf()?.mode;
    const hasMlr=mode==='defense'||mode==='patrol';
    const mlr=mode==='patrol'?1:(s.mlr??conf()?.defense?.mlr??2);
    // 3.5.1 & 8.15.1 Unoccupied enemy casualties ahead of MLR are NOT captured!
    const canCap=hasMlr?(cell.y<=mlr?(!eHere&&!cell.pc):fHere):(fHere||(!eHere&&!cell.pc));
    if(canCap){
     ec.awaitCapture=false;
     s.capturedEnemySteps=(s.capturedEnemySteps||0)+1;
     s.capturedCasualties=(s.capturedCasualties||0)+1;
     notes.push('依 (3.5.1 / 8.15.1) 俘獲 '+G.nameAt(cell)+' 敵軍傷亡人員（移入俘虜格，無須看守兵力，+1 XP）');
    }
   }
   // 3.5.1 Capture isolated Paralyzed / Litter teams & 3.5.2 Retreat step
   for(const u of s.units.filter(x=>!x.casualty&&(x.latType==='paralyzed'||x.latType==='litter'||/paralyzed|litter|癱瘓|擔架/i.test((x.art||'')+(x.name||''))))){
    const cell=G.at(s,u);if(!cell)continue;
    const isLitter=u.latType==='litter'||/litter|擔架/i.test((u.art||'')+(u.name||''));
    const allies=G.unitsAt(s,cell).filter(x=>x.side===u.side&&!x.casualty&&x.id!==u.id&&x.latType!=='paralyzed'&&x.latType!=='litter'&&!/paralyzed|litter|癱瘓|擔架/i.test((x.art||'')+(x.name||'')));
    const captors=G.unitsAt(s,cell).filter(x=>x.side!==u.side&&x.side!=='marker'&&!x.casualty&&!x.pinned&&!isNonCombatFace(x)&&!FOF_COUNTERS.isVehicle(s,x));
    if(!allies.length&&captors.length){
     u.casualty=true;
     if(noPOW){
      notes.push(u.name+' 於 '+G.nameAt(cell)+' 孤立遭俘，依戰役不收俘虜規則（3.5.1 / 8.15）轉為傷亡');
     }else{
      const guard=captors[0];
      const guardGrade=guard.experience||'line';
      guard.steps=Math.max(0,(guard.steps||1)-1);
      if(guard.steps===0)guard.casualty=true;
      if(guard.side==='friendly'){
       s.escortSteps=(s.escortSteps||0)+1;
       s.escortGrades=[...(s.escortGrades||[]),guardGrade];
      }
      if(u.side==='enemy'){
       const nPow=u.steps||1;
       s.capturedEnemySteps=(s.capturedEnemySteps||0)+nPow;
       s.capturedPows=(s.capturedPows||0)+nPow;
      }
      notes.push(u.name+' 於 '+G.nameAt(cell)+' 孤立被俘（3.5.1 / 8.15），由 '+guard.name+' 派出 1 階看守押送離場（任務間保留原級歸隊・12.2）');
     }
     continue;
    }
    // 3.5.2 Retreat step: ONLY unpinned AND unexposed (!u.pinned && !u.exposed) Paralyzed / Litter teams under VOF retreat!
    const underVof=cell.marks.some(m=>/VOF|來襲|空襲|榴彈|間接迫砲|地雷|雷區|詭雷/.test(m))||captors.length>0;
    if(!u.pinned&&!u.exposed&&underVof){
     // 3.5.2 Litter Team WITHOUT a same-card casualty does NOT retreat; WITH a casualty automatically picks up 1 casualty and carries it!
     const carriedCas=isLitter?G.unitsAt(s,cell).find(x=>x.side===u.side&&x.casualty&&!x.vehicleLoss&&!x.evacuated):null;
     if(isLitter&&!carriedCas){
      notes.push(u.name+' 同牌無傷亡人員可攜帶，依 (3.5.2) 留守原地不撤退');
      continue;
     }
     // 3.5.2 Enemy on own map edge (y === s.rows) exits map and is removed from play without expanding map!
     if(u.side==='enemy'&&u.y>=s.rows){
      u.casualty=true;u.retreatedOffMap=true;u.steps=0;
      if(carriedCas)s.units=s.units.filter(x=>x!==carriedCas);
      notes.push(u.name+' 受火力影響位於敵方地圖邊緣，依 (3.5.2) 撤離地圖移出遊戲');
      continue;
     }
     const ny=u.side==='friendly'?Math.max(0,u.y-1):Math.min(s.rows,u.y+1);
     const rearCands=[u.x,u.x-1,u.x+1].map(nx=>G.at(s,{x:nx,y:ny})).filter(c=>c&&!G.same(u,c)&&!G.isDiagonalBlockedByPdf(s,cell,c));
     // Friendly units may also retreat to an adjacent LZ (3.5.2 / 11.1.3), respecting 5.1.2 diagonal PDF block
     if(u.side==='friendly'){
      for(const lz of s.map.filter(c=>G.near(u,c)&&c.marks.some(m=>/著陸區|LZ/.test(m))&&!G.isDiagonalBlockedByPdf(s,cell,c))){
       if(!rearCands.includes(lz))rearCands.push(lz);
      }
     }
     const hasCellVof=dc=>dc.y>0&&(dc.marks.some(m=>/VOF|來襲|空襲|榴彈|間接迫砲|地雷|雷區|詭雷/.test(m))||G.unitsAt(s,dc).some(x=>x.side!==u.side&&x.side!=='marker'&&!x.casualty));
     const coverScore=dc=>{
      if(dc.y===0)return 99;
      let sc=Number((!dc.faceDown&&G.terrain(dc.t)?.cover)||0);
      for(const mk of dc.marks){const hm=/\+(\d+)/.exec(mk);if(hm&&/掩蔽|散兵坑|戰壕|掩體|碉堡|彈坑|殘骸/.test(mk))sc=Math.max(sc,Number(hm[1]));}
      return sc;
     };
     rearCands.sort((a,b)=>{
      const va=hasCellVof(a)?1:0,vb=hasCellVof(b)?1:0;
      if(va!==vb)return va-vb; // Priority 1: Card free of VOF
      const ca=coverScore(a),cb=coverScore(b);
      return cb-ca||Math.abs(a.x-u.x)-Math.abs(b.x-u.x); // Priority 2: Best Cover & Concealment
     });
     const dest=rearCands[0];
     if(dest){
      u.x=dest.x;u.y=dest.y;u.exposed=true;
      if(carriedCas){carriedCas.x=dest.x;carriedCas.y=dest.y;}
      notes.push(u.name+(carriedCas?' 自動拾起並攜帶傷亡人員':'')+'受火力影響，依 (3.5.2) 優先選擇無火力／最佳掩蔽牌撤退至 '+G.nameAt(dest)+' 並標記暴露');
     }
    }
   }
   s.units=s.units.filter(x=>!x.retreatedOffMap);
   // 4.4.3 CS Tear Gas in Retreat Step (3.5.2): unprotected normal infantry convert to Fire Team & roll 2/3 to retreat (else Pinned); unprotected vehicles auto-Pin!
   for(const csCell of s.map.filter(c=>c.y>0&&c.marks.some(m=>/CS\s*瓦斯/.test(m)))){
    for(const u of G.unitsAt(s,csCell).filter(x=>x.side!=='marker'&&!x.casualty&&!x.gasMask)){
     const isV=FOF_COUNTERS.isVehicle(s,u)||window.FOF_AT?.isVehicleOrAircraft(s,u);
     if(isV){
      if(!u.pinned){u.pinned=true;notes.push(u.name+' 於 '+G.nameAt(csCell)+' 受 CS 瓦斯影響且無防毒面具，依 (4.4.3) 自動受壓制');}
      continue;
     }
     const lk=latKind(u);
     if(!u.pinned&&!lk){
      if(hasNamedFireReverse(u)){
       u.namedFireTeam=true;u.name=u.name.replace(/（具名火力組）$/,'')+'（具名火力組）';
      }else{
       u.latType='fire';u.art=u.side==='friendly'?'fire':u.art;u.experience='green';
       u.name=u.name.replace(/（火力組）$/,'')+'（火力組）';
      }
     }
     if(u.exposed){u.pinned=true;notes.push(u.name+' 受 CS 瓦斯影響但已暴露不撤退，依 (4.4.3) 受壓制');continue;}
     const r3=G.draw(s,1,'CS 瓦斯撤退檢定 '+u.name+'（4.4.3）')[0]?.rand?.[3]||2;
     const adj=s.map.filter(dc=>G.near(csCell,dc)&&(u.side==='friendly'?dc.y>=0:dc.y>0)&&!G.isDiagonalBlockedByPdf(s,csCell,dc));
     if(r3<=2&&adj.length){
      const opp=u.side==='friendly'?'enemy':'friendly';
      const inOppLos=dc=>dc.y>0&&s.units.some(e=>e.side===opp&&!e.casualty&&G.canSeeInVis(s,G.at(s,e),dc,e));
      adj.sort((a,b)=>(inOppLos(a)?1:0)-(inOppLos(b)?1:0)||(Number((!b.faceDown&&G.terrain(b.t)?.cover)||0)-Number((!a.faceDown&&G.terrain(a.t)?.cover)||0)));
      const dest=adj[0];
      // 5.1.6E Forced retreat drops any carried casualties or equipment on the starting card!
      const dropTxt=dropUnitLoadOnCell(u,csCell);
      u.x=dest.x;u.y=dest.y;u.exposed=true;u.covered=false;delete u.upperStory;
      notes.push(u.name+' 受 CS 瓦斯影響（4.4.3 轉火力組且 R3='+r3+(dropTxt?'，依 5.1.6E 留下 '+dropTxt:'')+'），撤退至 '+G.nameAt(dest)+' 並標記暴露');
     }else{
      u.pinned=true;
      notes.push(u.name+' 受 CS 瓦斯影響（4.4.3 R3='+r3+' 未撤退），受壓制');
     }
    }
   }
   G.updateActivityLevel?.(s);
   flushBatchDrawsWithoutPopup();
   G.note(s,'依規則 (3.5 / 4.4.3 / 8.15) 完成雙方俘虜與撤退階段：'+(notes.join('；')||'目前無符合俘虜或強制後撤條件之單位')+'。');
  });
  break;
 }
 case 'editCell':editCell(G.at(s,focus));break;
 case 'saveCell':{const c=G.at(s,focus);edit(()=>{c.marks=$('marks').value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,35);if(c.pc!==($('pcType').value||null)||!!c.hidden!==$('pcHidden').checked)G.setPC(s,c,$('pcType').value||null,$('pcHidden').checked);G.note(s,'更新 '+G.nameAt(c)+' 的地圖標記。');});close();break;}
 case 'editUnit':unitDialog(v);break;
 case 'useUnitSkill':{const u=selectedUnit(),i=Number(v);if(u?.skills?.[i]){edit(()=>G.note(s,u.name+' 使用技能「'+u.skills.splice(i,1)[0]+'」。'));unitDialog(u.id);}break;}
 case 'triggerSkill':{
  const [hid,idxStr,uid]=v.split('|'),idx=Number(idxStr);
  const holder=s.units.find(x=>x.id===hid),u=s.units.find(x=>x.id===uid);
  const sk=holder?.skills?.[idx];
  if(!holder||!u||!sk||s.phase!=='orders')break;
  const useSk=()=>holder.skills.splice(idx,1)[0];
  // 12.7 Free (0-pt) skills
  if(sk==='一般主動行動'){
   edit(()=>{
    useSk();
    s.generalPoints=Number(s.generalPoints||0)+1;
    G.note(s,holder.name+' 使用技能「一般主動行動（12.7，免費）」，立即獲得 +1 點一般主動命令點（目前共 '+s.generalPoints+' 點）！');
   });
   render();break;
  }
  if(sk==='額外抽卡'){
   edit(()=>{
    useSk();
    s.skillBonusDraws=Number(s.skillBonusDraws||0)+1;
    G.note(s,u.name+' 使用 '+holder.name+' 的技能「額外抽卡（12.7，免費）」，下次執行抽牌判定時自動多抽 1 張行動牌！');
   });
   render();break;
  }
  if(sk==='產生小組'){
   const hPlt=unitPlatoon(holder),isPltHq=!!hPlt&&/排部|指揮部|HQ/i.test((holder.name||'')+(holder.id||''));
   const sq=(u.steps||1)>=3&&!u.latType?u:s.units.find(q=>q.side==='friendly'&&!q.casualty&&!q.latType&&(q.steps||1)>=3&&(q.x===u.x&&q.y===u.y||(isPltHq&&unitPlatoon(q)===hPlt)));
   if(!sq)return tell('目前沒有可分遣小組的 3–4 階步兵班（12.7）。');
   edit(()=>{
    useSk();
    sq.steps-=1;
    const tid='u'+(++s.serial);
    const tm=G.piece(tid,sq.name+' 分遣突擊組','突擊組',1,sq.x,sq.y,'friendly','assault');
    tm.latType='assault';tm.experience=sq.experience||'line';tm.platoon=sq.platoon;
    s.units.push(tm);
    G.note(s,sq.name+' 使用 '+holder.name+' 的技能「產生小組（12.7，免費）」，無須消耗命令點於 '+G.nameAt(sq)+' 拆出 1 階「'+tm.name+'」！');
   });
   render();break;
  }
  // 12.7 1-Command-Point skills
  if(sk==='癱瘓組轉為突擊組'||sk==='癱瘓組轉為火力組'){
   const isPt=x=>x&&x.side==='friendly'&&!x.casualty&&(x.latType==='paralyzed'||/paralyzed|癱瘓/i.test((x.art||'')+(x.name||'')));
   const pt=isPt(u)?u:s.units.find(p=>isPt(p)&&inComms(holder,p));
   if(!pt)return tell('通訊範圍內沒有可重整的癱瘓組（12.7）。');
   runWithCommandCost(pt,'使用技能「'+sk+'」（12.7）',pool=>{
    edit(()=>{
     deductPool(pool.id,1);useSk();
     const toAssault=sk==='癱瘓組轉為突擊組';
     pt.latType=toAssault?'assault':'fire';
     pt.art=toAssault?'assault':'fire';
     pt.pinned=false;
     pt.experience=toAssault?'line':'green';
     pt.name=pt.name.replace(/（癱瘓組）$/,'')+'（'+(toAssault?'突擊組':'火力組')+'）';
     G.note(s,pt.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「'+sk+'（12.7）」，即使在火力量影響下仍自動重整為未壓制之'+(toAssault?'突擊組':'火力組')+'！');
    });
    render();
   });
   break;
  }
  if(sk==='自動發現'){
   const tc=s.map.find(c=>isUnspottedCell(c)&&canObserveCell(u,c));
   if(!tc)return tell('視線範圍內沒有未發現的敵軍（12.7 / 8.5）。');
   runWithCommandCost(u,'使用技能「自動發現」發現 '+G.nameAt(tc)+'（12.7）',pool=>{
    edit(()=>{
     deductPool(pool.id,1);useSk();
     tc.marks=tc.marks.filter(m=>m!=='未發現');
     G.syncVofAndPdf?.(s);
     G.updateActivityLevel?.(s);
     const tgtE=G.livingUnitsAt(s,tc,'enemy')[0]||null;
     emitDirectAttackMotion(u,tc,tgtE,'pin',false,'🔍 自動發現 '+G.nameAt(tc)+' 敵軍！');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動發現（12.7）」，無須抽牌直接發現 '+G.nameAt(tc)+' 的敵軍（視線與射程內友軍依 6.1.1 自動交火）！');
    });
    render();
   });
   break;
  }
  if(sk==='自動掩蔽'){
   const c=G.at(s,u);
   runWithCommandCost(u,'使用技能「自動掩蔽」（12.7）',pool=>{
    edit(()=>{
     deductPool(pool.id,1);useSk();
     u.covered=true;
     if(c&&!c.marks.includes('基本掩蔽 +1'))c.marks.push('基本掩蔽 +1');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動掩蔽（12.7）」，無須抽牌直接於 '+G.nameAt(c)+' 取得基本掩蔽 +1！');
    });
    render();
   });
   break;
  }
  if(sk==='自動集中射擊'){
   const cur=G.at(s,u),fb=weaponFireBlockReason(u,cur,false);
   if(fb)return tell(fb);
   if(typeof u.ammo==='number'&&u.ammo<2)return tell('依規則 (7.18.4)，至少需 2 點彈藥才可執行集中火力。');
   const tc=s.map.find(c=>!isUnspottedCell(c)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
   if(!tc)return tell('視線範圍內沒有已被發現的敵軍（12.7 / 7.11）。');
   runWithCommandCost(u,'使用技能「自動集中射擊」攻擊 '+G.nameAt(tc)+'（12.7*）',pool=>{
    edit(()=>{
     deductPool(pool.id,1);useSk();
     const draws=Math.max(1,2+expDrawMod(u)+(isTripodMG(u)?1:0)+consumeSkillBonusDraws());
     const cards=G.draw(s,draws,'自動集中射擊檢定致命／卡彈 '+u.name+'（12.7*）');
     if(canWeaponJam(u)&&cards.some(isJamCard)){
      u.name=u.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
      u.condition=[u.condition,'彈藥耗盡'].filter(Boolean).join('・');
      G.note(s,u.name+' 使用技能「自動集中射擊（12.7*）」抽中卡彈牌（7.12），成功遭抵銷並降轉為通用火力組！');
      return;
     }
     const ammoMsg=consumeAmmo(u,1);
     const hits=cards.filter(isSpotCard).length;
     if(hits>=2){
      tc.marks.push('集中火力','集中火力','致命集中');
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動集中射擊（12.7*）」，抽中 '+hits+' 個準星達成「集中火力致命命中」！'+ammoMsg);
     }else{
      tc.marks.push('集中火力');
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動集中射擊（12.7*）」，自動成功並於 '+G.nameAt(tc)+' 放置「集中火力（−1）」！'+ammoMsg);
     }
    });
    render();
   });
   break;
  }
  if(sk==='自動榴彈'){
   const cur=G.at(s,u),sameEnemies=cur?G.unitsAt(s,cur).filter(e=>e.side==='enemy'&&!e.casualty):[];
   const isRanged=!sameEnemies.length&&isRclOrRocket(u);
   const tc=sameEnemies.length?cur:s.map.find(c=>G.near(u,c)&&!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
   if(!tc||isUnspottedCell(tc))return tell('射程內沒有已發現的敵軍目標（12.7 / 7.10）。');
   runWithCommandCost(u,'使用技能「自動榴彈」攻擊 '+G.nameAt(tc)+'（12.7*）',pool=>{
    edit(()=>{
     deductPool(pool.id,1);useSk();
     const ammoMsg=isRanged?consumeAmmo(u,1):'';
     const draws=Math.max(1,2+expDrawMod(u)+consumeSkillBonusDraws());
     const cards=G.draw(s,draws,'自動榴彈檢定致命／卡彈 '+u.name+'（12.7*）');
     const notes=[];
     if(isRanged&&canWeaponJam(u)&&cards.some(isJamCard)){
      u.name=u.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
      if(!tc.marks.includes('榴彈未命中'))tc.marks.push('榴彈未命中');
      notes.push(u.name+' 遠距自動榴彈抽中卡彈（7.12），轉為火力組並放置「榴彈未命中（−1）」');
     }else{
      const gHits=cards.filter(x=>x.grenade).length;
      if(gHits>=2){
       tc.marks.push('致命榴彈 −8');
       notes.push(u.name+' 使用 '+holder.name+' 的技能「自動榴彈（12.7*）」抽中 '+gHits+' 個榴彈達成「榴彈致命命中（−8）」'+ammoMsg);
      }else{
       const curVal=tc.marks.find(m=>/^友軍榴彈\s*[−-](\d+)/.test(m))?Number(RegExp.$1)+4:4;
       tc.marks=tc.marks.filter(m=>!/^友軍榴彈/.test(m));
       tc.marks.push('友軍榴彈 −'+curVal);
       notes.push(u.name+' 使用 '+holder.name+' 的技能「自動榴彈（12.7*）」自動命中，放置「友軍榴彈 −'+curVal+'」'+ammoMsg);
      }
     }
     if(!isRanged){
      for(const e of sameEnemies.filter(x=>!x.pinned)){
       const eDraws=Math.max(1,2+(e.experience==='veteran'?1:e.experience==='green'?-1:0));
       const eCards=G.draw(s,eDraws,'敵軍免費榴彈反擊 '+e.name+'（7.10.5）');
       const eHits=eCards.filter(x=>x.grenade).length;
       if(eHits>=1){
        const ev=eHits>=2?8:4;
        if(!tc.marks.includes('敵軍榴彈 −'+ev))tc.marks.push('敵軍榴彈 −'+ev);
        notes.push(e.name+' 依 (7.10.5) 免費榴彈反擊命中（敵軍榴彈 −'+ev+'）');
       }
      }
     }
     G.note(s,'依規則 (12.7* / 7.10) 自動榴彈結算：'+notes.join('；')+'。');
    });
    render();
   });
   break;
  }
  if(sk==='自動滲透'){
   const cands=s.map.filter(c=>canMoveToCell(u,c));
   if(!cands.length)return tell('目前沒有可滲透進入的相鄰地形牌（12.7 / 5.1.4）。');
   const execInf=tc=>{
    runWithCommandCost(u,'使用技能「自動滲透」移入 '+G.nameAt(tc)+'（12.7 / 5.1.4）',pool=>{
     edit(()=>{
      deductPool(pool.id,1);useSk();
      const fromCoord=G.nameAt(u);
      recordPatrol(u,{x:u.x,y:u.y},{x:tc.x,y:tc.y});
      if(u.side!=='marker')M.onMove(s,u,{x:tc.x,y:tc.y});
      u.x=tc.x;u.y=tc.y;u.exposed=false;
      window.FOF_TERRAIN_VISIBILITY?.refresh(s);
      const mineNote=checkMineEntry(u,tc);
      G.updateActivityLevel?.(s);
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動滲透（12.7 / 5.1.4）」，從 '+fromCoord+' 悄然滲透進入 '+G.nameAt(tc)+'（不標記暴露）！'+mineNote);
     });
     focus=tc;mode='';selected=null;render();
    });
   };
   if(cands.length===1){execInf(cands[0]);break;}
   const body='<p class="hint">選擇 <b>'+esc(u.name)+'</b> 使用「自動滲透（12.7 / 5.1.4）」移入的相鄰地形牌（移動後<b>不標記暴露</b>）：</p>'+
    cands.map(c=>button('chooseInfiltrateCell',G.nameAt(c)+'（'+(c.faceDown?'未翻開':G.terrain(c.t)?.name||'地形')+'）','primary wide',hid+'|'+idx+'|'+u.id+'|'+c.x+','+c.y)).join('')+
    '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
   dialog('chooseInfiltrateCell','選擇自動滲透目的牌（12.7）',body);
   break;
  }
  break;
 }
 case 'chooseInfiltrateCell':{
  const [hid,idxStr,uid,pos]=v.split('|'),idx=Number(idxStr);
  const holder=s.units.find(x=>x.id===hid),u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!holder||!u||!tc||holder.skills?.[idx]!=='自動滲透'||s.phase!=='orders')break;
  runWithCommandCost(u,'使用技能「自動滲透」移入 '+G.nameAt(tc)+'（12.7 / 5.1.4）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);holder.skills.splice(idx,1);
    const fromCoord=G.nameAt(u);
    recordPatrol(u,{x:u.x,y:u.y},{x:tc.x,y:tc.y});
    if(u.side!=='marker')M.onMove(s,u,{x:tc.x,y:tc.y});
    u.x=tc.x;u.y=tc.y;u.exposed=false;
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    const mineNote=checkMineEntry(u,tc);
    G.updateActivityLevel?.(s);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並使用 '+holder.name+' 的技能「自動滲透（12.7 / 5.1.4）」，從 '+fromCoord+' 悄然滲透進入 '+G.nameAt(tc)+'（不標記暴露）！'+mineNote);
   });
   focus=tc;mode='';selected=null;render();
  });
  break;
 }
 case 'unitApply':{const u=selectedUnit(),n=Number($('steps').value);if(!Number.isInteger(n)||n<0||n>16)return tell('兵力階須介於 0 至 16');
 const lost=$('vehicleLoss')?!!$('vehicleLoss').value:$('casualty').checked;
 if(n!==u.steps&&!lost&&u.art&&u.side!=='marker'){
  const candidate=FOF_COUNTERS.art(s,{...u,steps:n,casualty:false,faceChoice:undefined});
  const dots=FOF_COUNTERS.rows[candidate]?.some(([label])=>label.includes('●'));
  if(dots&&!n)return tell('兵力歸零時，請勾選傷亡，或使用「移出棋桌」。');
  if(dots&&FOF_COUNTERS.strength(candidate)!==n)return tell('這枚算子沒有 '+n+' 階面，請核對兵力階。');
 }
 const dest=$('shelterKey')?.value;if(dest){const shelter=M.shelters(s,G.at(s,u)).find(m=>m.key===dest);const warning=M.occupancyError(shelter?.art,[...G.unitsAt(s,u).filter(q=>q.id!==u.id&&q.shelter===dest),{...u,steps:n}]);if(warning)return tell(warning);}
 edit(()=>{if($('shelterKey')&&($('shelterKey').value||'')!==(u.shelter||'')){M.leave(s,u);u.shelter=$('shelterKey').value;}const chosen=$('unitFace')?.value;
  if(chosen&&chosen!==faceOf(u))u.faceChoice=chosen;
  if(u.steps!==n)delete u.faceChoice;
  u.steps=n;u.notes=$('unitNote').value;u.exposed=$('exposed').checked;u.pinned=$('pinned').checked;if($('vehicleLoss')){u.vehicleLoss=$('vehicleLoss').value;u.casualty=!!u.vehicleLoss;}
  else u.casualty=$('casualty').checked;if(s.series&&u.art==='co-hq'&&(u.casualty||!u.steps))s.series.coLost=true;G.note(s,'更新「'+u.name+'」的算子狀態。');});close();break;}
 case 'moveMode':selected=v;mode='move';close();render();tell('點選目的地形牌');break;
 case 'setupAssignWeaponPlt':{
  if(s.phase!=='setup'||s.attempt>1)break;
  const [uid,plt]=v.split('|');
  const u=s.units.find(x=>x.id===uid);
  if(!u||!isSetupAssignableUnit(u))break;
  edit(()=>{
   if(plt){
    u.taskPlatoon=String(plt);
    const pHq=findPlatoonHqUnit(plt);
    if(pHq){
     if(u.side!=='marker')M.onMove(s,u,{x:pHq.x,y:pHq.y});
     u.x=pHq.x;u.y=pHq.y;
    }
    lastNotice='已將「'+u.name+'」編制隸屬於第 '+plt+' 排，並放置於 '+G.nameAt(u)+'（與第 '+plt+' 排部相同的背面地形牌上）！';
   }else{
    delete u.taskPlatoon;
    const coHq=s.units.find(x=>x.side==='friendly'&&!x.casualty&&isCoHq(x));
    const samePltHere=G.livingUnitsAt(s,G.at(s,u),'friendly').some(x=>x.platoon&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((x.name||'')+' '+(x.id||'')));
    if(coHq&&samePltHere){
     if(u.side!=='marker')M.onMove(s,u,{x:coHq.x,y:coHq.y});
     u.x=coHq.x;u.y=coHq.y;
    }
    lastNotice='已將「'+u.name+'」設為連直屬（不隸屬特定排，目前位於 '+G.nameAt(u)+'，可自由部署至任意集結牌）！';
   }
   G.note(s,lastNotice);
  });
  focus=G.at(s,u);close();render();tell(lastNotice);
  break;
 }
 case 'setupPlaceUnitCell':{
  if(s.phase!=='setup')break;
  const [uid,pos]=v.split('|');
  const u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  if(!u||!tc||!campaigns.canMove(s,u,tc))break;
  edit(()=>applySetupPlacementInEdit(u,tc));
  focus=tc;mode='';close();render();tell(lastNotice);
  break;
 }
 case 'removeAsk':dialog('remove','移出棋桌','<p>移出「'+esc(selectedUnit()?.name)+'」？此步驟可復原。</p>'+button('removeUnit','移出','primary',v)+' '+button('close','取消'));break;
 case 'removeUnit':edit(()=>{const u=s.units.find(q=>q.id===v);if(!u)return false;if(s.series&&u.art==='co-hq')s.series.coLost=true;G.note(s,'移出「'+u.name+'」。');for(const member of s.units)if(member.shelter===v)M.leave(s,member);s.units=s.units.filter(q=>q.id!==v&&q.coverId!==v&&!q.members?.includes(v));});selected=null;close();render();break;
 case 'hqEvent':armDraw({type:'event'});break;
 case 'choosePC':armDraw({type:'order'});break;
 case 'rerollContact':case 'checkPC':{
  const target=v?G.at(s,readPos(v)):(focus||G.nextPC(s));
  if(target){focus=target;armDraw({type:a==='checkPC'?'contact':'group',x:target.x,y:target.y});}
  break;
 }
 case 'emptyContact':case 'finishContact':edit(()=>{const c=G.at(s,focus);if(!c?.pending)return false;s.activity=Number($('contactActivity').value);c.pending=false;G.note(s,G.nameAt(c)+(a==='emptyContact'?' 無可用組合，未發生接敵。':' 已完成接敵配置。')+'活動程度為'+actLabels[s.activity]+'。');});close();break;
 case 'tableDraw':tableDraw();break;
 case 'stepCombatShot':{
  const c=v?G.at(s,readPos(v)):getPendingCombatCells()[0];
  if(!c)break;
  edit(()=>stepCombatShotOnCell(c));
  break;
 }
 case 'autoCombatAll':{
  const cells=getPendingCombatCells();
  if(!cells.length)break;
  edit(()=>resolveCombatCellsInEdit(cells));
  break;
 }
 case 'autoCombatCell':{
  const c=G.at(s,readPos(v));
  if(!c)break;
  edit(()=>resolveCombatCellsInEdit([c]));
  break;
 }
 case 'openTierDraw':openTierDrawModal();break;
 case 'tableDesignateLz':{
  const u=s.units.find(x=>x.id===v),A=window.FOF_CAMPAIGN_AIR;
  if(!u||s.phase!=='orders'||!A)break;
  const uc=G.at(s,u),ut=uc&&!uc.faceDown?G.terrain(uc.t):null,k=uc&&G.nameAt(uc);
  if(!uc||!A.isLandable(ut))return tell('依規則 (11.1.3)，僅能將印有直升機著陸圖示的可著陸地形牌指定為著陸區（LZ）。');
  runWithCommandCost(u,'指定 '+k+' 為新著陸區 LZ（11.1.3）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    s.landing=[...(s.landing||[]),k];
    if(!uc.marks.includes('著陸區 LZ'))uc.marks.push('著陸區 LZ');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1l / 11.1.3) 將可著陸地形牌 '+k+' 指定為新著陸區 LZ（同時可作傷患後送 LZ）！');
   });
   render();
  });
  break;
 }
 case 'tableSignalSmoke':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')break;
  const uc=G.at(s,u);if(!uc)break;
  runWithCommandCost(u,'於 '+G.nameAt(uc)+' 施放彩色信號煙霧標示 LZ（11.1.3）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    if(!uc.marks.includes('黃色煙霧'))uc.marks.push('黃色煙霧');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.4.3 / 11.1.3) 於著陸區 '+G.nameAt(uc)+' 施放「黃色煙霧」，引導直接支援運輸直升機降落！');
   });
   render();
  });
  break;
 }
 case 'tableActivatePzHeli':{
  const u=s.units.find(x=>x.id===v),A=window.FOF_CAMPAIGN_AIR;
  if(!u||s.phase!=='orders'||!A||!s.planes?.length)break;
  const pzList=s.planes.filter(p=>!p.destroyed&&!p.grounded&&p.arrival<=s.turn&&(p.stage===4||(p.stage===0&&!p.planned)));
  if(!pzList.length)return tell('接載區目前沒有可啟動的直接支援運輸直升機（11.1.1）。');
  runWithCommandCost(u,'連指揮部啟動接載區運輸直升機（11.1.1）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    // 11.1.1 One CO HQ activation command activates ALL direct-support helicopters in the same zone, and loads supplies/offboard!
    const offAvail=(s.offboard||[]).filter(x=>!s.planes.some(p=>p.cargo.includes(x.id)));
    for(const p of pzList){
     p.planned=false;
     let free=p.capacity-(p.cargo||[]).reduce((n,id)=>n+((s.offboard||[]).find(x=>x.id===id)?.steps||1),0);
     while(offAvail.length&&(offAvail[0].steps||1)<=free){
      const nextU=offAvail.shift();
      p.cargo.push(nextU.id);
      free-=(nextU.steps||1);
     }
     if(!p.cargo.length)p.supplyAmmo=true; // Carry ammo resupply if no troops waiting!
     A.move(s,p.key,'');
    }
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (11.1.1) 一次啟動接載區內全部 '+pzList.length+' 架直接支援直升機裝載補給／人員並移入進場格（下回合需彩煙標示 LZ 降落）！');
   });
   render();
  });
  break;
 }
 case 'advanceHeliWave':{
  const A=window.FOF_CAMPAIGN_AIR;if(!A||s.phase!=='vehicles')break;
  edit(()=>{
   if(A.advanceWaveCycle(s))s.airMovedTurn=s.turn;
  });
  render();
  break;
 }
 case 'tableAtActivate':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders'||!window.FOF_AT)break;
  runWithCommandCost(u,'啟動 '+u.name+' 進行車輛移動／反戰車戰鬥（10.4）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    window.FOF_AT.activateUnit(u);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1i / 10.4) 放置「已啟動」標記，將於反戰車戰鬥與車輛移動階段（3.6）行動！');
   });
   render();
  });
  break;
 }
 case 'tableEmbark':{
  const veh=s.units.find(x=>x.id===v),AT=window.FOF_AT;
  if(!veh||s.phase!=='orders'||!AT)break;
  const vp=AT.profile(s,veh),vc=G.at(s,veh);
  if(!vp?.cap||!vc)break;
  const avail=vp.cap-AT.passengerSteps(s,veh)-Number(veh.carryingCasualties||0);
  const infCands=G.unitsAt(s,vc).filter(x=>x.side==='friendly'&&!x.casualty&&x.id!==veh.id&&!x.embarkedOn&&!AT.isVehicleOrAircraft(s,x)&&(x.steps||1)<=avail);
  const casCands=G.unitsAt(s,vc).filter(x=>x.side==='friendly'&&x.casualty&&!x.vehicleLoss&&!x.evacuated);
  if(!infCands.length&&(!casCands.length||avail<=0))return tell('本牌沒有符合剩餘容量（'+avail+' 階）的步兵或傷亡人員可搭載（4.2.2h / 10.2.1）。');
  runWithCommandCost(veh,'同牌步兵與傷患搭載至 '+veh.name+'（4.2.2h / 10.2.1）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    let capLeft=avail;
    const boarded=[];
    for(const p of infCands){
     if((p.steps||1)>capLeft)continue;
     capLeft-=(p.steps||1);
     p.embarkedOn=veh.id;
     p.exposed=true; // 5.1.6 / 10.2.1 Boarding marks infantry Exposed
     M.leave(s,p);
     boarded.push(p.name);
    }
    let casLoaded=0;
    for(const cas of casCands){
     if(capLeft<=0)break;
     const st=Math.max(1,cas.steps||1);
     const take=Math.min(capLeft,st);
     casLoaded+=take;capLeft-=take;
     if(take>=st)s.units=s.units.filter(x=>x.id!==cas.id);
     else cas.steps=st-take;
    }
    if(casLoaded>0){
     veh.carryingCasualties=Number(veh.carryingCasualties||0)+casLoaded;
     boarded.push('友軍傷患×'+casLoaded+'階');
    }
    G.note(s,veh.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 10.2.1) 執行搭載行動：'+boarded.join('、')+' 上車（目前搭載 '+(AT.passengerSteps(s,veh)+Number(veh.carryingCasualties||0))+'/'+vp.cap+' 階）！');
   });
   render();
  });
  break;
 }
 case 'tableBoardSelf':{
  const [uid,vid]=v.split('|'),AT=window.FOF_AT;
  const u=s.units.find(x=>x.id===uid),veh=s.units.find(x=>x.id===vid);
  if(!u||!veh||u.pinned||latKind(u)==='paralyzed'||u.embarkedOn||s.phase!=='orders'||!AT)break;
  const vp=AT.profile(s,veh),avail=(vp?.cap||0)-AT.passengerSteps(s,veh)-Number(veh.carryingCasualties||0);
  if(avail<(u.steps||1))return tell(veh.name+' 剩餘運載容量不足（剩 '+avail+' 階・10.2.1）。');
  runWithCommandCost(u,'登上 '+veh.name+'（4.2.2h / 10.2.1）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    u.embarkedOn=veh.id;
    u.exposed=true;
    M.leave(s,u);
    selected=veh.id;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 10.2.1) 登上同牌「'+veh.name+'」並標為暴露！');
   });
   render();
  });
  break;
 }
 case 'tableFacWp':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')break;
  const uc=G.at(s,u);
  const cands=s.map.filter(c=>c.y>0&&!c.faceDown&&(G.same(uc,c)||G.near(uc,c)));
  if(!cands.length)return tell('近距離內沒有已翻開地形牌可發射白磷火箭（10.8.6）。');
  cands.sort((a,b)=>Number(G.unitsAt(s,b).some(e=>e.side==='enemy'&&!e.casualty))-Number(G.unitsAt(s,a).some(e=>e.side==='enemy'&&!e.casualty)));
  const tc=cands[0];
  runWithCommandCost(u,'O-2 管制機發射白磷火箭標示 '+G.nameAt(tc)+'（10.8.6）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    if(!tc.marks.includes('空管白磷火箭'))tc.marks.push('空管白磷火箭');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (10.8.6) 向鄰牌 '+G.nameAt(tc)+' 發射「空管白磷火箭」（提供煙霧 +1 遮蔽並標定空襲／攻擊直升機目標，無火力量）！');
   });
   render();
  });
  break;
 }
 case 'tableCallAttackHeli':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')break;
  if(s.units.some(x=>!x.casualty&&(x.art==='aircraft-uh1m'||x.art==='aircraft-uh1m-pending')))return tell('依規則 (10.8.5)，同時只能有一個攻擊直升機編隊在場！');
  const tc=s.map.find(c=>c.marks.some(m=>/空管白磷火箭|煙/.test(m))&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty))||s.map.find(c=>!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty))||G.at(s,u);
  if(!tc||tc.y===0)return tell('請先選擇有效的地圖目標牌呼叫攻擊直升機（10.8.5）。');
  const draws=Math.max(1,(/觀測|fac|o-2/i.test((u.name||'')+(u.art||''))?3:2)+expDrawMod(u));
  runWithCommandCost(u,'呼叫 UH-1M 攻擊直升機編隊至 '+G.nameAt(tc)+'（10.8.5）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const drawsUsed=draws+consumeSkillBonusDraws();
    const cards=G.draw(s,drawsUsed,'呼叫攻擊直升機 '+G.nameAt(tc)+'（10.8.5）');
    let dest=tc,shortNote='';
    if(cards.some(x=>x.short)){
     const adj=s.map.filter(c=>c.y>0&&!G.same(c,tc)&&G.near(c,tc));
     if(adj.length)dest=G.shuffle(adj)[0];
     shortNote='（抽中落短彈 Short！編隊依 10.8.5 偏移至鄰牌 '+G.nameAt(dest)+'，且不執行第二次鄰牌攻擊）';
    }else if(!cards.some(x=>x.bursts>0)){
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (10.8.5) 抽 '+draws+' 張未出現爆炸圖示，呼叫攻擊直升機未成功。');
     return;
    }
    for(let i=1;i<=2;i++){
     const id='u'+(++s.serial);
     const hUnit=G.piece(id,'UH-1M 攻擊直升機 '+i,'UH-1M',1,dest.x,dest.y,'friendly','aircraft-uh1m-pending');
     hUnit.heliShort=!!shortNote;
     s.units.push(hUnit);
    }
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (10.8.5) 成功呼叫兩架 UH-1M 攻擊直升機編隊，以待執行面放置於 '+G.nameAt(dest)+shortNote+'！可於車輛階段翻面生效。');
   });
   render();
  });
  break;
 }
 case 'activateAttackHeli':{
  const AT=window.FOF_AT;if(s.phase!=='vehicles'||!AT)break;
  const helis=s.units.filter(u=>!u.casualty&&u.art==='aircraft-uh1m-pending');
  if(!helis.length)break;
  edit(()=>{
   const notes=[];
   const tc=G.at(s,helis[0]);
   const wasShort=!!helis[0].heliShort;
   for(const hUnit of helis){
    hUnit.art='aircraft-uh1m';hUnit.atActedThisPhase=true;
    // 10.8.5 Resolve card VOF & Reaction Fire WITHOUT +1 moving target modifier!
    const vMsg=AT.resolveVofAgainstVehicle(s,hUnit,false);
    if(vMsg)notes.push(vMsg);
    if(!hUnit.casualty&&s.units.includes(hUnit))notes.push(...AT.triggerReactionFire(s,hUnit,false));
    if(!hUnit.casualty&&s.units.includes(hUnit))AT.markMovedFired(hUnit);
   }
   const survivors=helis.filter(hUnit=>!hUnit.casualty&&s.units.includes(hUnit));
   if(survivors.length>=1&&tc){
    if(!tc.marks.includes('來襲 −3'))tc.marks.push('來襲 −3');
    notes.push(survivors.length+' 架 UH-1M 生效，對目標牌 '+G.nameAt(tc)+' 施加直升機重武器火力量（來襲 −3，影響全牌・10.8.5）');
    if(survivors.length>=2&&!wasShort){
     const adjE=s.map.find(c=>c.y>0&&!G.same(c,tc)&&G.near(c,tc)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
     if(adjE&&!adjE.marks.includes('來襲 −3')){
      adjE.marks.push('來襲 −3');
      notes.push('兩架均未受損，依 (10.8.5) 追加攻擊鄰牌 '+G.nameAt(adjE)+'（來襲 −3）');
     }
    }
   }
   G.updateActivityLevel?.(s);
   G.note(s,'依規則 (10.8.5) 攻擊直升機編隊翻面啟動：'+notes.join('；')+'。');
  });
  render();
  break;
 }
 case 'useAc47':{
  const AT=window.FOF_AT;if(s.phase!=='vehicles'||!AT)break;
  edit(()=>{
   let ac=s.units.find(u=>!u.casualty&&AT.profileKey(s,u)==='ac-47');
   const center=s.map.find(c=>c.y>0&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty))||s.map.find(c=>c.y>=2)||s.map.find(c=>c.y>0);
   if(!center)return false;
   if(!ac){
    const id='u'+(++s.serial);
    ac=G.piece(id,'AC-47 幽靈砲艇機','AC-47',1,center.x,center.y,'friendly','aircraft-ac47');
    s.units.push(ac);
   }else{
    ac.x=center.x;ac.y=center.y;
   }
   ac.atActedThisPhase=true;AT.markMovedFired(ac);
   (s.ac47UsedTurn??={})[s.turn]=true;
   const zone=s.map.filter(c=>c.y>0&&(G.same(c,center)||G.near(c,center)));
   zone.sort((a,b)=>Number(G.unitsAt(s,b).some(e=>e.side==='enemy'&&!e.casualty))-Number(G.unitsAt(s,a).some(e=>e.side==='enemy'&&!e.casualty)));
   const picked=zone.slice(0,3);
   for(const tc of picked){
    if(!tc.marks.includes('來襲 −3'))tc.marks.push('來襲 −3');
    if(G.lightVis(s)>=1&&!tc.marks.includes('空投照明'))tc.marks.push('空投照明');
   }
   window.FOF_TERRAIN_VISIBILITY?.refresh(s);
   G.updateActivityLevel?.(s);
   G.note(s,'依規則 (10.8.7) AC-47 幽靈砲艇機（高空飛行不受反戰車攻擊）進駐 '+G.nameAt(center)+'，於 '+picked.map(G.nameAt).join('、')+' 分配重武器火力量（來襲 −3）'+(G.lightVis(s)>=1?'與空投照明（−3／鄰牌 −1）':'')+'！');
  });
  render();
  break;
 }
 case 'deployFac':{
  const AT=window.FOF_AT;if(s.phase!=='vehicles'||!AT)break;
  edit(()=>{
   const dest=s.map.find(c=>c.y>=2&&!c.faceDown)||s.map.find(c=>c.y>0&&!c.faceDown);
   if(!dest)return false;
   const id='u'+(++s.serial);
   const fac=G.piece(id,'O-2 前進空中管制機','O-2 FAC',1,dest.x,dest.y,'friendly','aircraft-o2');
   fac.facTurns=1;fac.atActedThisPhase=true;
   s.facTotalTurns=(s.facTotalTurns||0)+1;
   s.units.push(fac);
   const notes=[fac.name+' 無須命令進駐 '+G.nameAt(dest)+'（最多停留 5 回合・10.8.6）'];
   const vMsg=AT.resolveVofAgainstVehicle(s,fac,false);if(vMsg)notes.push(vMsg);
   if(!fac.casualty&&s.units.includes(fac)){
    notes.push(...AT.triggerReactionFire(s,fac,false));
    if(!fac.casualty&&s.units.includes(fac))AT.markMovedFired(fac);
   }
   window.FOF_TERRAIN_VISIBILITY?.refresh(s);
   G.note(s,'依規則 (10.8.6) '+notes.join('；')+'。');
  });
  render();
  break;
 }
 case 'vehAtFire':{
  const AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!AT||!u||s.phase!=='vehicles')break;
  const targets=AT.validTargetsFor(s,u);
  if(!targets.length)return tell('視線與射程內沒有可攻擊的敵方車輛／航空器（10.5.2A）。');
  if(targets.length===1){
   edit(()=>{
    const notes=[];
    u.atActedThisPhase=true;
    if(!u.atMoved&&AT.isVehicleOrAircraft(s,u)){
     const vMsg=AT.resolveVofAgainstVehicle(s,u,false);if(vMsg)notes.push(vMsg);
    }
    if(!u.casualty&&s.units.includes(u)){
     const t0=targets[0],tc0=G.at(s,t0),wasPin=!!t0.pinned;
     notes.push(...AT.resolveAtEngagement(s,u,t0,{reaction:false,targetMoving:false}));
     const dead=!!(t0.casualty||t0.vehicleLoss||!s.units.includes(t0));
     emitDirectAttackMotion(u,tc0,t0,dead?'hit':(t0.pinned&&!wasPin?'pin':'miss'),dead,dead?'💀 反戰車射擊摧毀／癱瘓目標':(t0.pinned&&!wasPin?'⚡ 反戰車射擊壓制目標':'🛡 反戰車射擊未擊穿'));
     if(AT.isVehicleOrAircraft(s,u)&&!u.casualty&&s.units.includes(u))notes.push(...AT.triggerReactionFire(s,u,false));
    }
    const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
    s.atTurnSide='friendly';
    G.updateActivityLevel?.(s);
    G.note(s,notes.join('；'));
   });
   mode='';selected=null;render();
   break;
  }
  const body='<p class="hint">選擇 <b>'+esc(u.name)+'</b> 的反戰車射擊目標（10.5.2A / 10.6）：</p>'+
   targets.map(t=>button('chooseAtTarget',t.name+'（'+G.nameAt(t)+'）','primary wide',u.id+'|'+t.id)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseAtTarget','選擇反戰車射擊目標',body);
  break;
 }
 case 'chooseAtTarget':{
  const AT=window.FOF_AT,[sid,tid]=v.split('|');
  const u=s.units.find(x=>x.id===sid),tgt=s.units.find(x=>x.id===tid);
  close();
  if(!AT||!u||!tgt||s.phase!=='vehicles')break;
  edit(()=>{
   const notes=[];
   u.atActedThisPhase=true;
   if(!u.atMoved&&AT.isVehicleOrAircraft(s,u)){
    const vMsg=AT.resolveVofAgainstVehicle(s,u,false);if(vMsg)notes.push(vMsg);
   }
   if(!u.casualty&&s.units.includes(u)){
    const tc0=G.at(s,tgt),wasPin=!!tgt.pinned;
    notes.push(...AT.resolveAtEngagement(s,u,tgt,{reaction:false,targetMoving:false}));
    const dead=!!(tgt.casualty||tgt.vehicleLoss||!s.units.includes(tgt));
    emitDirectAttackMotion(u,tc0,tgt,dead?'hit':(tgt.pinned&&!wasPin?'pin':'miss'),dead,dead?'💀 反戰車射擊摧毀／癱瘓目標':(tgt.pinned&&!wasPin?'⚡ 反戰車射擊壓制目標':'🛡 反戰車射擊未擊穿'));
    if(AT.isVehicleOrAircraft(s,u)&&!u.casualty&&s.units.includes(u))notes.push(...AT.triggerReactionFire(s,u,false));
   }
   const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
   s.atTurnSide='friendly';
   G.updateActivityLevel?.(s);
   G.note(s,notes.join('；'));
  });
  mode='';selected=null;render();
  break;
 }
 case 'vehDisembark':{
  const AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!AT||!u||s.phase!=='vehicles')break;
  edit(()=>{
   const notes=[],uc=G.at(s,u);
   u.atActedThisPhase=true;
   // 10.2.2 Even if stationary, disembarking counts as a movement action: resolve VOF & Reaction Fire BEFORE passengers disembark!
   if(!u.atMoved){
    const vMsg=AT.resolveVofAgainstVehicle(s,u,false);if(vMsg)notes.push(vMsg);
    if(!u.casualty&&s.units.includes(u))notes.push(...AT.triggerReactionFire(s,u,false));
   }
   const riders=AT.passengers(s,u);
   if(!u.casualty&&s.units.includes(u)&&riders.length){
    for(const r of riders){
     delete r.embarkedOn;
     r.x=uc.x;r.y=uc.y;r.exposed=true;
    }
    notes.push(riders.map(r=>r.name).join('、')+' 於 '+G.nameAt(uc)+' 下車並標記暴露（10.2.2）');
    AT.markMovedFired(u);
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
   }
   const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
   s.atTurnSide='friendly';
   G.updateActivityLevel?.(s);
   G.note(s,'依規則 (10.2.2) 車輛下車行動：'+notes.join('；')+'。');
  });
  mode='';selected=null;render();
  break;
 }
 case 'vehConcFire':{
  const AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!AT||!u||s.phase!=='vehicles'||u.pinned)break;
  const tc=s.map.find(c=>!isUnspottedCell(c)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
  if(!tc)return tell('視線內沒有已發現的敵軍步兵目標（10.5.2B）。');
  edit(()=>{
   const notes=[];u.atActedThisPhase=true;
   const vMsg=AT.resolveVofAgainstVehicle(s,u,false);if(vMsg)notes.push(vMsg);
   if(!u.casualty&&s.units.includes(u)){
    const up=AT.profile(s,u);
    const draws=Math.max(1,2+AT.expMod(s,u));
    const cards=G.draw(s,draws,u.name+' 車輛集中火力（10.5.2B）');
    // 10.5.2B Jam has NO effect on vehicles! G! vehicle without basic VOF checks Grenade icon instead of Sight!
    const useGrenade=!!(up?.gCheck&&!up?.vof);
    const hits=cards.filter(c=>useGrenade?c.grenade:c.spot).length;
    if(hits>=2){
     const aMsg=AT.spendAtAmmo(s,u);
     tc.marks.push(useGrenade?'致命榴彈':'集中火力',useGrenade?'友軍榴彈 −4':'致命集中');
     notes.push(u.name+' 依 (10.5.2B) 抽 '+draws+' 張達成致命集中命中'+aMsg);
    }else if(hits===1){
     const aMsg=AT.spendAtAmmo(s,u);
     tc.marks.push(useGrenade?'友軍榴彈 −4':'集中火力');
     notes.push(u.name+' 依 (10.5.2B) 於 '+G.nameAt(tc)+' 放置'+(useGrenade?'榴彈火力量 −4':'集中火力 −1')+aMsg);
    }else{
     notes.push(u.name+' 依 (10.5.2B) 抽 '+draws+' 張未命中');
    }
    notes.push(...AT.triggerReactionFire(s,u,false));
    if(!u.casualty&&s.units.includes(u))AT.markMovedFired(u);
   }
   const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
   s.atTurnSide='friendly';
   G.note(s,notes.join('；'));
  });
  mode='';selected=null;render();
  break;
 }
 case 'vehSpot':{
  const AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!AT||!u||s.phase!=='vehicles'||u.pinned)break;
  const tc=s.map.find(c=>isUnspottedCell(c)&&canObserveCell(u,c));
  if(!tc)return tell('視線內沒有未發現的敵軍（10.5.2E）。');
  edit(()=>{
   const notes=[];u.atActedThisPhase=true;
   const vMsg=AT.resolveVofAgainstVehicle(s,u,false);if(vMsg)notes.push(vMsg);
   if(!u.casualty&&s.units.includes(u)){
    const enemy=bestSpotEnemyOnCell(u,tc);
    const n=spotDrawCount(u,tc,enemy);
    const cards=G.draw(s,n,u.name+' 車輛發現敵軍 '+G.nameAt(tc)+'（10.5.2E）');
    if(cards.some(isSpotCard)){
     tc.marks=tc.marks.filter(m=>m!=='未發現');
     G.syncVofAndPdf?.(s);
     notes.push(u.name+' 依 (10.5.2E) 抽 '+n+' 張成功發現 '+G.nameAt(tc)+' 敵軍');
    }else{
     notes.push(u.name+' 依 (10.5.2E) 抽 '+n+' 張未能發現 '+G.nameAt(tc)+' 敵軍');
    }
    notes.push(...AT.triggerReactionFire(s,u,false));
    if(!u.casualty&&s.units.includes(u))AT.markMovedFired(u);
   }
   const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
   s.atTurnSide='friendly';
   G.updateActivityLevel?.(s);
   G.note(s,notes.join('；'));
  });
  mode='';selected=null;render();
  break;
 }
 case 'vehFinishAct':{
  const AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!AT||!u||s.phase!=='vehicles')break;
  edit(()=>{
   AT.markMovedFired(u);
   const notes=[u.name+' 結束行動並翻至「已移動／射擊」（10.5.1）'];
   const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
   s.atTurnSide='friendly';
   G.note(s,notes.join('；'));
  });
  mode='';selected=null;render();
  break;
 }
 case 'enemyAtImpulse':{
  const AT=window.FOF_AT;if(!AT||s.phase!=='vehicles')break;
  edit(()=>{
   const eLog=AT.runEnemyImpulse(s);
   s.atTurnSide='friendly';
   G.note(s,eLog||'敵方目前已啟動單位視線內暫無目標，輪到友軍行動（10.5.1）。');
  });
  render();
  break;
 }
 case 'autoEnemyVehicles':{
  const AT=window.FOF_AT;if(!AT||s.phase!=='vehicles')break;
  edit(()=>{
   const logs=[];
   let safety=0;
   while(safety++<20){
    const msg=AT.runEnemyImpulse(s);
    if(!msg)break;
    logs.push(msg);
   }
   s.atTurnSide='friendly';
   G.note(s,logs.length?logs.join('；'):'敵方所有反戰車與車輛單位已完成檢查（10.5.1）。');
  });
  render();
  break;
 }
 case 'chooseCmdPool':{
  if(!pendingCmdAction)break;
  const act=pendingCmdAction;pendingCmdAction=null;
  const pool=eligibleCommanders(act.u,act.opts||{}).find(p=>p.id===v);
  close();
  if(pool)act.onPaid(pool);
  break;
 }
 case 'selectCmd':s.activeCmd=v;persist();render();break;
 case 'finishHqImpulse':{
  if(s.phase!=='orders'||!s.activeCmd)break;
  edit(()=>{
   const msg=finishCurrentImpulseInEdit();
   if(msg){lastNotice=msg;G.note(s,msg);}
  });
  mode='';close();render();
  break;
 }
 case 'drawGeneralInit':{
  if(s.phase!=='orders')return tell('僅能在友軍指揮階段（3.3.2d）抽取一般主動點。');
  if((s.activatedHqs||[]).includes('general'))return tell('本回合已抽取過一般主動點。');
  edit(()=>{
   let prevMsg='';
   if(s.activeCmd&&s.activeCmd!=='general')prevMsg=finishCurrentImpulseInEdit()+' ';
   const card=G.draw(s,1,'一般主動點（3.3.2d）')[0];
   const raw=Number(card?.initiative||0);
   const single=isSinglePlatoonMission();
   s.generalPoints=single?Math.floor(raw/2):raw;
   s.activatedHqs=[...(s.activatedHqs||[]),'general'];
   if(s.generalPoints>0){
    s.activeCmd='general';
    lastNotice=prevMsg+'依規則 (3.3.2d) 進入「④ 一般主動行動時段」：牌面星形主動值 '+raw+(single?'，單一排任務折半捨去為 '+s.generalPoints+' 點':' 點')+'（可命令場上任意友軍，未用完不保留）！';
   }else{
    s.finishedHqs=[...(s.finishedHqs||[]),'general'];
    s.activeCmd=null;
    lastNotice=prevMsg+'依規則 (3.3.2d) 抽取一般主動點：牌面星形主動值 '+raw+(single?'（折半捨去為 0 點）':'（0 點）')+'，本回合全部指揮時段已完成，可按「完成此階段」！';
   }
   G.note(s,lastNotice);
  });
  close();render();
  break;
 }
 case 'tableCover':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.covered||s.phase!=='orders')return;
  const c=G.at(s,u),t=c&&!c.faceDown?G.terrain(c.t):null;
  const maxSpots=Number(t?.coverLimit||1);
  if(G.coverCountAt(c)>=maxSpots)return tell('依規則 (5.3)，本牌掩蔽潛力已滿（'+G.coverCountAt(c)+'/'+maxSpots+' 處），無法再搜尋新掩蔽；請改用「牌內移動（4.2.2f）」進入既有掩蔽！');
  const rawN=attemptDrawCount(t?.coverDraws||0,expDrawMod(u));
  if(rawN<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試尋找掩蔽！');
  runWithCommandCost(u,'尋找掩蔽（4.2.2e / 5.3）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const n=rawN+consumeSkillBonusDraws();
    const cards=G.draw(s,n,'尋找掩蔽 '+u.name+'（4.2.2e）');
    const ok=cards.some(x=>x.cover);
    if(ok){
     const foundTxt=resolveDiscoveredCover(c,u);
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2e / 5.3) 抽 '+n+' 張牌出現 Cover 圖示，成功找到'+foundTxt+'並標為暴露！');
    }else{
     s.canUrge={unitId:u.id,kind:'cover',label:'尋找掩蔽'};
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2e) 抽 '+n+' 張牌未出現 Cover 圖示，未能找到掩蔽（可宣告督促 4.2.1b 再抽 1 張）。');
    }
   });
   render();
  },{actionKind:'cover'});
  break;
 }
 case 'tableSpot':case 'chooseSpotTarget':{
  const isChosen=a==='chooseSpotTarget';
  const [uid,pos]=isChosen?v.split('|'):[v,''];
  const u=s.units.find(x=>x.id===uid);
  if(isChosen)close();
  if(!u||s.phase!=='orders')return;
  if(u.y===0)return tell('依規則 (2.5 / 8.5)，單位不能從集結區發現敵軍。');
  const cands=s.map.filter(c=>isUnspottedCell(c)&&canObserveCell(u,c));
  if(!cands.length)return tell(s.map.some(c=>isUnspottedCell(c))?'受限能見度或地形阻擋，視線不及目標牌（9.1 僅限相鄰牌，除非目標牌已被照亮 9.2.1 或配備夜視鏡 9.3）。':'地圖上目前沒有「未發現」狀態的敵軍（8.5）。');
  if(!isChosen&&cands.length>1){
   const uc=G.at(s,u);
   const body='<p class="hint">依規則 (4.2.4a / 8.5)，選擇 <b>'+esc(u.name)+'</b> 要嘗試觀測發現的「未發現敵軍」地形牌（基本抽 2 張，最少 1 張；抽中準星即成功，卡彈圖示不計成功；發現後視線與射程內友軍將依 6.1.1 自動開火）：</p>'+
    cands.map(c=>{
     const bestE=bestSpotEnemyOnCell(u,c);
     const draws=spotDrawCount(u,c,bestE);
     const dist=uc?Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y)):1;
     const tName=c.faceDown?'未揭開':(G.terrain(c.t)?.name||'地形');
     return button('chooseSpotTarget','發現 '+G.nameAt(c)+'・'+tName+'（距離 '+dist+' 格・抽 '+draws+' 張）','primary wide',u.id+'|'+c.x+','+c.y);
    }).join('')+
    '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
   dialog('chooseSpotTarget','選擇嘗試發現敵軍目標牌（4.2.4a / 8.5）',body);
   break;
  }
  const tc=isChosen?G.at(s,readPos(pos)):cands[0];
  if(!tc||!isUnspottedCell(tc))break;
  const enemy=bestSpotEnemyOnCell(u,tc);
  runWithCommandCost(u,'嘗試發現 '+G.nameAt(tc)+' 敵軍（4.2.4a / 8.5）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const n=spotDrawCount(u,tc,enemy)+consumeSkillBonusDraws();
    const cards=G.draw(s,n,'嘗試發現敵軍 '+G.nameAt(tc)+'（4.2.4a / 8.5）');
    const ok=cards.some(isSpotCard);
    if(ok){
     tc.marks=tc.marks.filter(m=>m!=='未發現');
     G.syncVofAndPdf?.(s);
     G.updateActivityLevel?.(s);
     emitDirectAttackMotion(u,tc,enemy,'pin',false,'🔍 成功發現 '+G.nameAt(tc)+' 敵軍！');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4a / 8.5) 抽 '+n+' 張牌出現準星圖示，成功發現 '+G.nameAt(tc)+' 的敵軍（移除未發現標記，合格友軍依 6.1.1 自動接戰，目前活動等級：'+actLabels[s.activity||0]+'）！');
    }else{
     s.canUrge={unitId:u.id,kind:'spot',targetPos:tc.x+','+tc.y,label:'發現敵軍 '+G.nameAt(tc)};
     const jamNote=cards.some(isJamCard)?'（其中抽中卡彈圖示，依 2.8.2 / 8.5 不代表發現成功）':'';
     emitDirectAttackMotion(u,tc,enemy,'miss',false,'🔎 未能發現 '+G.nameAt(tc)+' 敵軍');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4a / 8.5) 抽 '+n+' 張牌未出現有效準星圖示'+jamNote+'，未能發現 '+G.nameAt(tc)+' 的敵軍（可宣告督促 4.2.1b）。');
    }
   });
   render();
  });
  break;
 }
 case 'tableDigIn':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  runWithCommandCost(u,'挖掘散兵坑（5.2）',pool=>{
   const c=G.at(s,u);
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const cards=G.draw(s,1+consumeSkillBonusDraws(),'挖掘散兵坑 '+u.name+'（5.2）');
    const ok=cards.some(card=>card.cover||(card.rand?.[10]||10)<=5+expDrawMod(u));
    if(ok){
     u.covered=true;
     if(!c.marks.includes('散兵坑 +1'))c.marks.push('散兵坑 +1');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (5.2) 挖掘散兵坑成功，獲得散兵坑 +1 掩蔽！');
    }else{
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (5.2) 嘗試挖掘散兵坑未完成。');
    }
   });
   render();
  });
  break;
 }
 case 'tableVof':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const cur=G.at(s,u),sameE=cur&&!isUnspottedCell(cur)&&G.unitsAt(s,cur).some(e=>e.side==='enemy'&&!e.casualty);
  const fb=weaponFireBlockReason(u,cur,sameE);
  if(fb)return tell(fb);
  const prof=G.unitFireProfile?.(s,u);
  if(!prof||!prof.hasBasicVof)return tell('此算子目前面無基本火力量（6.2.2），請先翻至火力組面或使用特殊武器行動。');
  if(cur.y===0)return tell('依規則 (2.5)，單位在集結區時不可射擊或建立主要射向，請先移入第 1 列以上地形牌。');
  if(sameE&&prof.minRange===0){
   edit(()=>G.syncVofAndPdf(s));
   render();
   return tell(u.name+' 與同牌敵軍處於貼近零距離交戰（6.2.1b：同牌不放 PDF 箭頭，直接於雙方戰鬥步驟以 '+prof.vofAt(0).mark+' 結算）！');
  }
  const existingPdfs=(cur.pdfs||[]).filter(p=>p.side==='friendly');
  const cands=s.map.filter(tc=>tc.y>0&&!G.same(cur,tc)&&!isUnspottedCell(tc)&&G.livingUnitsAt(s,tc,'enemy').length>0&&G.canEngageTargetAlongRay(s,u,prof,cur,tc,false));
  if(!cands.length){
   edit(()=>G.syncVofAndPdf(s));
   render();
   return tell(existingPdfs.length?'本牌目前已沿主要射向 '+existingPdfs.map(p=>'→ '+p.to).join('、')+' 持續射擊（若要改射其他牌或無人牌，請用「轉移火力方向 4.2.4l」）。':'目前在 '+u.name+' 的射程（最遠 '+prof.maxRange+' 格）與視線內沒有已被發現的敵軍牌（若敵軍帶有「未發現」標記，請先執行 4.2.4a 發現敵軍；發現後系統即自動依 6.1.1 建立遠程射擊與交叉火網！）。');
  }
  const willFormCrossfire=tc=>{
   const myDir=(Math.sign(cur.x-tc.x)+','+Math.sign(cur.y-tc.y));
   const otherDirs=G.incomingFireSummary(s,tc).hits.filter(h=>h.srcCoord!==G.nameAt(cur)).map(h=>Math.sign(h.srcCell.x-tc.x)+','+Math.sign(h.srcCell.y-tc.y));
   return new Set([myDir,...otherDirs]).size>=2;
  };
  if(cands.length===1&&!existingPdfs.length){
   const tc=cands[0];
   edit(()=>{
    G.setCardPdf(s,cur,'friendly',G.nameAt(tc),false);
    const cross=tc.marks.includes('交叉火力');
    const tgtE=G.livingUnitsAt(s,tc,'enemy')[0]||null;
    emitDirectAttackMotion(u,tc,tgtE,'pin',false,'🎯 建立主要射向 → '+G.nameAt(tc)+'（'+prof.vofAt(Math.max(Math.abs(tc.x-cur.x),Math.abs(tc.y-cur.y))).mark+(cross?'・⚡形成交叉火力 −1！':'')+'）');
    G.note(s,u.name+' 依規則 (6.1.1 / 6.3.1) 自動免費（0 點）向距離 '+Math.max(Math.abs(tc.x-cur.x),Math.abs(tc.y-cur.y))+' 格的 '+G.nameAt(tc)+' 開火：於 '+G.nameAt(cur)+' 牌緣放置「主要射向 → '+G.nameAt(tc)+'」箭頭、目標牌放置 '+prof.vofAt(1).mark+(cross?'，並與其他射向匯聚形成「交叉火力（−1）」（6.2.4）':'')+'！');
   });
   render();
   return;
  }
  const body='<p class="hint">依規則 (6.1 / 6.2.2 / 6.3)，尚未交戰單位對射程（<b>'+u.name+' 最遠 '+prof.maxRange+' 格</b>）與視線內的已發現敵軍自動免費開火，於本牌邊緣放置 <b>PDF 主要射向箭頭</b>；當<b>至少兩條不同方向的主要射向</b>指向同一目標牌時，自動放置 <b>交叉火力（−1）</b>（6.2.4）！'+(existingPdfs.length?'<br><b>注意（6.1.2）</b>：本牌已有主要射向（'+existingPdfs.map(p=>'→ '+p.to).join('、')+'），更換射向將改走「轉移火力（1 點・4.2.4l）」。':'')+'</p>'+
   cands.map(tc=>{
    const dist=Math.max(Math.abs(tc.x-cur.x),Math.abs(tc.y-cur.y));
    const cross=willFormCrossfire(tc);
    const isCur=existingPdfs.some(p=>p.to===G.nameAt(tc));
    return button(existingPdfs.length&&!isCur?'chooseShiftFire':'chooseVofTarget',(isCur?'✓ 目前射向 ':'瞄準 ')+G.nameAt(tc)+'（距離 '+dist+' 格・'+prof.vofAt(dist).mark+(cross?'・⚡形成交叉火力 −1！':'')+'）',cross?'primary wide':'secondary wide',u.id+'|'+tc.x+','+tc.y);
   }).join('')+
   '<div class="buttonrow">'+button('close','關閉','secondary')+'</div>';
  dialog('chooseVofTarget','遠程射擊・主要射向（PDF）與交叉火網（6.1–6.3）',body);
  break;
 }
 case 'chooseVofTarget':{
  const [uid,pos]=v.split('|'),u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos)),cur=u&&G.at(s,u);
  close();
  if(!u||!tc||!cur||isUnspottedCell(tc)||s.phase!=='orders')break;
  const prof=G.unitFireProfile?.(s,u);
  if(!prof||!prof.hasBasicVof)break;
  const dist=Math.max(Math.abs(tc.x-cur.x),Math.abs(tc.y-cur.y));
  edit(()=>{
   G.setCardPdf(s,cur,'friendly',G.nameAt(tc),false);
   const cross=tc.marks.includes('交叉火力');
   const tgtE=G.livingUnitsAt(s,tc,'enemy')[0]||null;
   emitDirectAttackMotion(u,tc,tgtE,'pin',false,'🎯 主要射向 → '+G.nameAt(tc)+'（'+prof.vofAt(dist).mark+(cross?'・⚡交叉火力 −1':'')+'）');
   G.note(s,u.name+' 依規則 (6.1.1 / 6.3.1) 免費向距離 '+dist+' 格的 '+G.nameAt(tc)+' 建立遠程射擊：於 '+G.nameAt(cur)+' 邊緣放置「主要射向 → '+G.nameAt(tc)+'」箭頭、目標放置 '+prof.vofAt(dist).mark+(cross?'，並形成「交叉火力（−1）」（6.2.4）':'')+'！');
  });
  render();
  break;
 }
 case 'tableConcFire':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const cur=G.at(s,u),prof=G.unitFireProfile?.(s,u);
  const fb=weaponFireBlockReason(u,cur,false);
  if(fb)return tell(fb);
  if(typeof u.ammo==='number'&&u.ammo<2)return tell('依規則 (7.18.4)，彈藥不足以支付集中火力與戰鬥射擊（至少需 2 點彈藥）。');
  const maxR=prof?.maxRange??2,minR=prof?.minRange??0;
  // 6.3.2 Concentrate Fire is resolved on same-card enemy OR along the card's active PDF!
  const pdfTo=(cur?.pdfs||[]).find(p=>p.side==='friendly')?.to;
  const pdfCell=pdfTo?G.coordCell(s,pdfTo):null;
  const allTargets=s.map.filter(c=>c.y>0&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-cur.x),Math.abs(c.y-cur.y))>=minR&&Math.max(Math.abs(c.x-cur.x),Math.abs(c.y-cur.y))<=maxR&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
  const tc=(minR===0&&allTargets.find(c=>G.same(cur,c)))||(pdfCell&&allTargets.find(c=>G.same(pdfCell,c)))||allTargets[0];
  if(!tc)return tell('武器射程（'+maxR+' 格）與視線範圍內沒有已被發現的敵軍可執行集中火力（7.11.1 / 9.1）。');
  const baseDraws=attemptDrawCount(2+(isTripodMG(u)?1:0),expDrawMod(u));
  if(baseDraws<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試集中火力！');
  runWithCommandCost(u,'集中火力攻擊 '+G.nameAt(tc)+'（4.2.4b / 7.11）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if(!G.same(cur,tc)&&!(cur.pdfs||[]).some(p=>p.side==='friendly'&&p.to===G.nameAt(tc))){
     G.setCardPdf(s,cur,'friendly',G.nameAt(tc),false);
    }
    const draws=baseDraws+consumeSkillBonusDraws();
    const cards=G.draw(s,draws,'集中火力 '+u.name+'（4.2.4b / 7.11.2）');
    const jammed=canWeaponJam(u)&&cards.some(isJamCard);
    if(jammed){
     u.name=u.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
     u.condition=[u.condition,'彈藥耗盡'].filter(Boolean).join('・');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令嘗試集中火力，抽中卡彈牌（7.12），本次成功全數抵銷並降轉為通用火力組！');
     return;
    }
    const hits=cards.filter(isSpotCard).length;
    const tgtE=G.unitsAt(s,tc).find(e=>e.side==='enemy'&&!e.casualty)||null;
    if(hits>=2){
     const ammoMsg=consumeAmmo(u,1);
     tc.marks.push('致命集中');
     emitDirectAttackMotion(u,tc,tgtE,'hit',false,'致命集中 −1 並剝奪掩蔽!');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (7.11.4) 抽 '+draws+' 張出現 '+hits+' 個準星，達成「集中火力致命命中」（目標失去掩蔽或承受 −2 修正）！'+ammoMsg);
    }else if(hits===1){
     const ammoMsg=consumeAmmo(u,1);
     tc.marks.push('集中火力');
     emitDirectAttackMotion(u,tc,tgtE,'pin',false,'集中火力 −1!');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4b / 7.11.2) 抽 '+draws+' 張出現準星，於 '+G.nameAt(tc)+' 放置「集中火力（−1）」！'+ammoMsg);
    }else{
     s.canUrge={unitId:u.id,kind:'concFire',targetPos:tc.x+','+tc.y,label:'集中火力 '+G.nameAt(tc)};
     emitDirectAttackMotion(u,tc,tgtE,'miss',false,'Miss!');
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4b / 7.11.2) 抽 '+draws+' 張未出現準星，集中火力未成功（可宣告督促 4.2.1b）。');
    }
   });
   render();
  });
  break;
 }
 case 'tableMortarIndirect':case 'chooseMortarIndirect':{
  const isChosen=a==='chooseMortarIndirect';
  const [uid,pos]=isChosen?v.split('|'):[v,''];
  const u=s.units.find(x=>x.id===uid);
  if(isChosen)close();
  if(!u||s.phase!=='orders')return;
  const uc=G.at(s,u);
  const blk=mortarIndirectBlockReason(u,uc);
  if(blk)return tell(blk);
  const mMaxR=Math.max(2,G.unitFireProfile?.(s,u)?.maxRange||2);
  const activeOrderer=s.activeCmd&&s.activeCmd!=='general'?s.units.find(x=>x.id===s.activeCmd):null;
  const spotters=activeOrderer?[activeOrderer,...s.units.filter(f=>f.side==='friendly'&&!f.casualty&&isFoOrFacUnit(f)&&hasRadio(f))]:s.units.filter(f=>f.side==='friendly'&&!f.casualty&&(friendlyHqs().some(h=>h.id===f.id)||isFoOrFacUnit(f)));
  const cands=s.map.filter(c=>c.y>0&&!G.same(u,c)&&!isUnspottedCell(c)&&Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))<=mMaxR&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&spotters.some(sp=>canObserveCell(sp,c)));
  if(!cands.length)return tell('下令者／觀測員視線與迫擊砲射程（'+mMaxR+' 格）內沒有非同牌且已被發現的敵軍目標（4.2.4j / 7.3.2）。');
  if(!isChosen&&cands.length>1){
   const body='<p class="hint">依規則 (4.2.4j / 7.3.2)，選擇 <b>'+esc(u.name)+'</b>（至少 2 階，自動命中無須抽牌，消耗 1 點彈藥）要間接轟擊的下令者視線內敵軍地形牌：</p>'+
    cands.map(c=>button('chooseMortarIndirect','間接轟擊 '+G.nameAt(c)+'（距離 '+Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y))+' 格・放置重火力量 −3）','primary wide',u.id+'|'+c.x+','+c.y)).join('')+
    '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
   dialog('chooseMortarIndirect','呼叫地圖上迫擊砲間接射擊（4.2.4j / 7.3.2）',body);
   break;
  }
  const tc=isChosen?G.at(s,readPos(pos)):cands[0];
  if(!tc)break;
  runWithCommandCost(u,'迫擊砲間接瞄準 '+G.nameAt(tc)+'（4.2.4j / 7.3.2）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const ammoMsg=consumeAmmo(u,1);
    if(!tc.marks.includes('間接迫砲 −3'))tc.marks.push('間接迫砲 −3');
    const tgtE=G.unitsAt(s,tc).find(e=>e.side==='enemy'&&!e.casualty)||null;
    emitDirectAttackMotion(u,tc,tgtE,'hit',false,'💥 迫擊砲間接轟擊！（放置重火力量 −3）');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4j / 7.3.2) 執行「呼叫地圖上迫擊砲間接射擊」，自動於 '+G.nameAt(tc)+' 放置重武器火力量（−3）！'+ammoMsg);
   });
   render();
  });
  break;
 }
 case 'tableSmoke':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const c=G.at(s,u);if(!c)return;
  const has40mm=conf()?.book==='V'&&/班|sqd/i.test(u.name||'')&&!latKind(u);
  const body='<p class="hint">依規則 (4.2.1c / 4.4.3)，選擇 <b>'+esc(u.name)+'</b> 要施放的非空中遮蔽裝置（煙霧阻擋全高度跨牌視線與向外射擊，牌內仍可射擊）：</p>'+
   button('chooseSmokeKind','施放 HC 煙霧彈（本牌 +1 隱蔽遮蔽・4.4.3）','primary wide',u.id+'|hc|'+c.x+','+c.y)+
   button('chooseSmokeKind','施放白磷煙霧 WP（本牌 +2 隱蔽遮蔽・4.4.3）','secondary wide',u.id+'|wp|'+c.x+','+c.y)+
   button('chooseSmokeKind','施放 CS 催淚瓦斯（本牌 +1 隱蔽，撤退步驟迫使無面具步兵轉火力組後撤／壓制、車輛自動壓制・4.4.3）','secondary wide',u.id+'|cs|'+c.x+','+c.y)+
   (has40mm?s.map.filter(dc=>dc.y>0&&G.near(c,dc)).map(dc=>button('chooseSmokeKind','40mm 榴彈發射器向鄰牌 '+G.nameAt(dc)+' 施放 CS 瓦斯（免抽牌・4.4.3）','secondary wide',u.id+'|cs|'+dc.x+','+dc.y)).join(''):'')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseSmokeKind','施放遮蔽煙霧／白磷／CS 瓦斯（4.4.3）',body);
  break;
 }
 case 'chooseSmokeKind':{
  const [uid,kind,pos]=v.split('|'),u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!u||!tc||s.phase!=='orders')break;
  const mk=kind==='wp'?'白磷煙霧 +2':kind==='cs'?'CS 瓦斯 +1':'煙霧';
  runWithCommandCost(u,'於 '+G.nameAt(tc)+' 施放'+mk+'（4.4.3）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if(!tc.marks.includes(mk))tc.marks.push(mk);
    if(kind==='wp'&&!tc.marks.includes('煙霧'))tc.marks.push('煙霧');
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1c / 4.4.3) 於 '+G.nameAt(tc)+' 施放「'+mk+'」！');
   });
   render();
  });
  break;
 }
 case 'tableGrenade':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const cur=G.at(s,u),prof=G.unitFireProfile?.(s,u);
  const sameEnemies=cur?G.unitsAt(s,cur).filter(e=>e.side==='enemy'&&!e.casualty):[];
  const canRangedG=Boolean(prof?.hasGrenade||isRclOrRocket(u));
  const isRanged=!sameEnemies.length&&canRangedG;
  const maxGRange=Math.max(1,prof?.maxRange||1);
  const pdfTo=(cur?.pdfs||[]).find(p=>p.side==='friendly')?.to;
  const rangedCands=isRanged?s.map.filter(c=>c.y>0&&!G.same(cur,c)&&Math.max(Math.abs(c.x-cur.x),Math.abs(c.y-cur.y))<=maxGRange&&!isUnspottedCell(c)&&canObserveCell(u,c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)):[];
  const tc=sameEnemies.length?cur:(rangedCands.find(c=>G.nameAt(c)===pdfTo)||rangedCands[0]);
  if(!tc)return tell('射程（'+(canRangedG?maxGRange+' 格':'同牌')+'）與視線內沒有可進行榴彈攻擊的已發現敵軍單位（7.10.1）。');
  if(isUnspottedCell(tc))return tell('依規則 (8.5)，不能對「未發現」的敵軍發動榴彈攻擊！');
  if(isRanged){
   const fb=weaponFireBlockReason(u,cur,false);
   if(fb)return tell(fb);
   if(typeof u.ammo==='number'&&u.ammo<1)return tell('遠距榴彈武器彈藥已耗盡（7.18.4）。');
  }
  const baseDraws=attemptDrawCount(2,expDrawMod(u));
  if(baseDraws<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試榴彈攻擊！');
  runWithCommandCost(u,(isRanged?'遠距':'同牌')+'榴彈攻擊 '+G.nameAt(tc)+'（4.2.4d / 7.10）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const ammoMsg=isRanged?consumeAmmo(u,1):'';
    const draws=baseDraws+consumeSkillBonusDraws();
    const cards=G.draw(s,draws,'榴彈攻擊 '+u.name+'（4.2.4d / 7.10.1）');
    const jammed=isRanged&&canWeaponJam(u)&&cards.some(isJamCard);
    const notes=[];
    if(jammed){
     u.name=u.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
     if(!tc.marks.includes('榴彈未命中'))tc.marks.push('榴彈未命中');
     notes.push(u.name+' 遠距榴彈抽中卡彈（7.12），轉為火力組並放置「榴彈未命中（−1）」');
    }else{
     const gHits=cards.filter(x=>x.grenade).length;
     const tgtE=G.unitsAt(s,tc).find(e=>e.side==='enemy'&&!e.casualty)||null;
     if(gHits>=2){
      tc.marks.push('致命榴彈 −8');
      emitDirectAttackMotion(u,tc,tgtE,'hit',false,'💥 榴彈致命命中！（放置 −8 並剝奪掩蔽）');
      notes.push(u.name+' 抽 '+draws+' 張出現 '+gHits+' 個榴彈圖示，達成「榴彈致命命中（7.10.3）」（剝奪目標掩蔽或 −8 榴彈火力）'+ammoMsg);
     }else if(gHits===1){
      const curVal=tc.marks.find(m=>/^友軍榴彈\s*[−-](\d+)/.test(m))?Number(RegExp.$1)+4:4;
      tc.marks=tc.marks.filter(m=>!/^友軍榴彈/.test(m));
      tc.marks.push('友軍榴彈 −'+curVal);
      emitDirectAttackMotion(u,tc,tgtE,'hit',false,'💥 榴彈命中！（放置友軍榴彈 −'+curVal+'）');
      notes.push(u.name+' 抽 '+draws+' 張出現榴彈圖示，成功放置「友軍榴彈 −'+curVal+'（7.10.2）」'+ammoMsg);
     }else{
      if(!tc.marks.includes('榴彈未命中'))tc.marks.push('榴彈未命中');
      s.canUrge={unitId:u.id,kind:'grenade',targetPos:tc.x+','+tc.y,label:'榴彈攻擊 '+G.nameAt(tc)};
      emitDirectAttackMotion(u,tc,tgtE,'miss',false,'🛡 榴彈未命中（放置 −1 標記）');
      notes.push(u.name+' 抽 '+draws+' 張未出現榴彈圖示，放置「榴彈未命中（−1，7.10.4）」（可宣告督促 4.2.1b）'+ammoMsg);
     }
    }
    if(!isRanged){
     for(const e of sameEnemies.filter(x=>!x.pinned)){
      const eDraws=Math.max(1,2+(e.experience==='veteran'?1:e.experience==='green'?-1:0));
      const eCards=G.draw(s,eDraws,'敵軍免費榴彈反擊 '+e.name+'（7.10.5）');
      const eHits=eCards.filter(x=>x.grenade).length;
      if(eHits>=1){
       const ev=eHits>=2?8:4;
       if(!tc.marks.includes('敵軍榴彈 −'+ev))tc.marks.push('敵軍榴彈 −'+ev);
       notes.push(e.name+' 依 (7.10.5) 免費榴彈反擊命中（敵軍榴彈 −'+ev+'）');
      }else{
       if(!tc.marks.includes('榴彈未命中'))tc.marks.push('榴彈未命中');
       notes.push(e.name+' 依 (7.10.5) 免費榴彈反擊未命中');
      }
     }
    }
    G.note(s,'依規則 (4.2.4d / 7.10) 榴彈攻擊結算：'+notes.join('；')+'（將於雙方戰鬥步驟結算傷害）。');
   });
   render();
  });
  break;
 }
 case 'tableDemo':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const c=G.at(s,u);if(!c||isUnspottedCell(c))return;
  const hasVof=cellHasEnemyVof(c);
  if(hasVof&&attemptDrawCount(2,expDrawMod(u))<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試投擲爆破筒！');
  runWithCommandCost(u,(hasVof?'嘗試投擲爆破筒（4.2.4e）':'放置爆破筒（4.2.4f）'),pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const clearObstacle=()=>{
     const hadObs=c.marks.some(m=>/地雷|雷區|鐵絲網|路障/.test(m));
     if(hadObs)c.marks=c.marks.filter(m=>!/地雷|雷區|鐵絲網|路障/.test(m));
     return hadObs?'，並清除本牌雷區／路障障礙（7.9.3 / 7.13）':'';
    };
    if(!hasVof){
     if(G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&!c.marks.includes('爆破攻擊'))c.marks.push('爆破攻擊');
     const obsTxt=clearObstacle();
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，本牌未受火力量影響，依 (4.2.4f / 7.13) 自動成功放置爆破筒'+obsTxt+'！');
    }else{
     const draws=attemptDrawCount(2,expDrawMod(u))+consumeSkillBonusDraws();
     const cards=G.draw(s,draws,'投擲爆破筒 '+u.name+'（4.2.4e / 7.13）');
     if(cards.some(x=>x.grenade)){
      if(G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&!c.marks.includes('爆破攻擊'))c.marks.push('爆破攻擊');
      const obsTxt=clearObstacle();
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4e / 7.13) 抽 '+draws+' 張出現榴彈圖示，投擲爆破筒成功命中'+obsTxt+'！');
     }else{
      if(!c.marks.includes('爆破未命中'))c.marks.push('爆破未命中');
      s.canUrge={unitId:u.id,kind:'demo',targetPos:c.x+','+c.y,label:'投擲爆破筒'};
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4e / 7.13) 抽 '+draws+' 張未出現榴彈圖示，放置「爆破未命中（全牌 −2）」（可宣告督促 4.2.1b）。');
     }
    }
   });
   render();
  });
  break;
 }
 case 'tableFlame':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const c=G.at(s,u);if(!c||isUnspottedCell(c))return;
  if(c.marks.some(m=>/建築|掩體|碉堡/.test(m))&&u.covered)return tell('依規則 (7.14)，不能從建築、掩體或碉堡內部使用火焰噴射器。');
  runWithCommandCost(u,'火焰噴射器攻擊（4.2.4g / 7.14）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const ammoMsg=consumeAmmo(u,1);
    if(!c.marks.includes('火焰攻擊'))c.marks.push('火焰攻擊');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4g / 7.14) 無須抽牌直接放置「火焰噴射器攻擊」（戰鬥步驟自動命中並摧毀掩體／碉堡）！'+ammoMsg);
   });
   render();
  });
  break;
 }
 case 'tableIllum':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  if(G.lightVis(s)<1)return tell('目前為日間光線（+0），無須發射照明（9.2 照明僅能抵銷夜間／晨昏光線修正，無法抵銷雨霧或煙霧）。');
  const tag=(u.name||'')+' '+(u.id||'')+' '+(u.art||'');
  const isArty=/砲兵|arty-fo|co-hq|連指揮部/i.test(tag);
  const isAir=/空管|fac/i.test(tag);
  const isMtr=isMortarUnit(u)||/迫砲觀測|迫擊砲觀測|\bfo\b/i.test(tag);
  const isMission=isArty||isAir||/觀測|\bfo\b/i.test(tag);
  const markName=isAir?'空投照明':isArty?'砲兵照明':isMtr?'迫擊砲照明':'手持照明';
  const modDesc=isAir||isArty?'本牌 −3、鄰牌 −1':isMtr?'本牌 −2、鄰牌 −1':'本牌 −1（僅照亮本牌）';
  if(isMortarUnit(u)&&typeof u.ammo==='number'&&u.ammo<1&&!(u.illumination>0))return tell('迫擊砲彈藥已耗盡，無法發射照明彈（7.18 / 9.2）。');
  const uc=G.at(s,u);
  const cands=s.map.filter(c=>c.y>0&&!c.faceDown&&(isMission||isMortarUnit(u)||G.same(uc,c)||G.near(uc,c)));
  if(!cands.length)return tell('範圍內沒有已翻開的地形牌可放置照明（9.2）。');
  cands.sort((a,b)=>{
   const score=c=>{
    const hasE=G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)?4:0;
    const hasPc=c.pc?2:0;
    const hasF=G.unitsAt(s,c).some(f=>f.side==='friendly'&&!f.casualty)?-2:0;
    const unlit=G.illumOffset(s,c)===0?1:0;
    return hasE+hasPc+unlit+hasF;
   };
   return score(b)-score(a)||b.y-a.y||a.x-b.x;
  });
  const warnWeather=G.weatherVis(s)>=2?'<p class="rule-block-note">注意：目前天候修正 ≥ +2，依 (9.2.1 例外) 任何卡牌皆不會視為受照亮遠距目標！</p>':'';
  const body='<p class="hint">選擇要放置 <b>'+esc(markName)+'</b>（'+esc(modDesc)+'）的地形牌。依 (4.4.2 / 9.2 / 7.16.2E) 照明不需視線且立即生效，整理階段移除；注意照亮友軍所在牌會使全場敵軍看見該牌（9.2.1）！</p>'+warnWeather+
   cands.slice(0,12).map(c=>{
    const eCnt=G.unitsAt(s,c).filter(e=>e.side==='enemy'&&!e.casualty).length;
    const fCnt=G.unitsAt(s,c).filter(f=>f.side==='friendly'&&!f.casualty).length;
    const curOff=G.illumOffset(s,c);
    const meta=[eCnt?'敵軍×'+eCnt:'',c.pc?'PC '+c.pc:'',curOff?'已有照明 '+curOff:'',fCnt?'含友軍（9.2.1 慎選）':''].filter(Boolean).join('・');
    return button('chooseIllumCell',G.nameAt(c)+(meta?'（'+meta+'）':''),'primary wide',u.id+'|'+c.x+','+c.y);
   }).join('')+'<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseIllumCell','選擇照明目標牌（4.4.2 / 9.2）',body);
  break;
 }
 case 'chooseIllumCell':{
  const [uid,pos]=v.split('|');
  const u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!u||!tc||s.phase!=='orders')break;
  const tag=(u.name||'')+' '+(u.id||'')+' '+(u.art||'');
  const isArty=/砲兵|arty-fo|co-hq|連指揮部/i.test(tag);
  const isAir=/空管|fac/i.test(tag);
  const isMtr=isMortarUnit(u)||/迫砲觀測|迫擊砲觀測|\bfo\b/i.test(tag);
  const isOffMap=(isArty||isAir||/觀測|\bfo\b/i.test(tag))&&!isMortarUnit(u);
  const markName=isAir?'空投照明':isArty?'砲兵照明':isMtr?'迫擊砲照明':'手持照明';
  runWithCommandCost(u,'於 '+G.nameAt(tc)+' 施放'+markName+'（4.4.2 / 9.2）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if(isOffMap){
     const isDed=/觀測|\bfo\b|fac/i.test(tag);
     const draws=attemptDrawCount(isDed?3:2,expDrawMod(u));
     if(draws<=0){G.note(s,u.name+' 依 (4.2 澄清) 抽牌數降至 0 張，無法呼叫照明火力。');return;}
     const cards=G.draw(s,draws,'呼叫'+markName+'任務 '+G.nameAt(tc)+'（7.16.2E / 9.2）');
     if(cards.some(x=>x.bursts>0||x.short)){
      if(!tc.marks.includes(markName))tc.marks.push(markName);
      window.FOF_TERRAIN_VISIBILITY?.refresh(s);
      const newEff=G.effectiveVisFor(s,tc,null,0,tc);
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (7.16.2E / 9.2) 抽 '+draws+' 張成功呼叫「'+markName+'」，無須待發立即放置於 '+G.nameAt(tc)+'（該牌目前有效能見度 +'+newEff+'）！');
     }else{
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (7.16.2E / 9.2) 抽 '+draws+' 張未出現爆炸圖示，照明任務未成功。');
     }
    }else{
     let ammoMsg='';
     if(isMortarUnit(u)){
      if(u.illumination>0){u.illumination--;ammoMsg='（剩餘照明彈 '+u.illumination+'）';}
      else ammoMsg=consumeAmmo(u,1);
     }
     if(!tc.marks.includes(markName))tc.marks.push(markName);
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     const newEff=G.effectiveVisFor(s,tc,null,0,tc);
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.4.2 / 9.2) 直接於 '+G.nameAt(tc)+' 放置「'+markName+'」（該牌目前有效能見度 +'+newEff+'）！'+ammoMsg);
    }
   });
   render();
  });
  break;
 }
 case 'tableFireMission':case 'chooseFireMissionCell':{
  const isChosen=a==='chooseFireMissionCell';
  const [uid,pos,mType]=isChosen?v.split('|'):[v,'','he'];
  const u=s.units.find(x=>x.id===uid);
  if(isChosen)close();
  if(!u||s.phase!=='orders')return;
  if(u.y===0)return tell('依規則 (2.5)，集結區內的單位不得呼叫地圖外火力任務。');
  const obsCell=G.at(s,u);
  const isDedicatedFO=/觀測|fo\b|fac/i.test((u.name||'')+(u.id||''))&&!isNamedFireTeamFace(u);
  const cands=s.map.filter(c=>c.y>0&&!c.faceDown&&(canObserveCell(u,c)||c.marks.some(m=>/校射目標|集中目標|空管白磷火箭/.test(m))));
  cands.sort((a,b)=>{
   const sc=c=>(G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&!isUnspottedCell(c)?6:0)+(c.marks.some(m=>/校射目標|集中目標/.test(m))?3:0)+(c.pc?2:0)-(G.unitsAt(s,c).some(f=>f.side==='friendly'&&!f.casualty)?4:0);
   return sc(b)-sc(a)||b.y-a.y||a.x-b.x;
  });
  const spottedEnemyCands=cands.filter(c=>!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty));
  if(!isChosen&&cands.length>1&&(spottedEnemyCands.length!==1||cands.some(c=>c.marks.some(m=>/校射目標/.test(m))))){
   const body='<p class="hint">依規則 (4.2.4i / 7.16)，選擇觀測員 <b>'+esc(u.name)+'</b> 視線內（或已登錄校射目標 TRP）的目標地形牌呼叫地圖外火力（含高爆轟擊與白磷煙幕）：</p>'+
    cands.slice(0,10).map(c=>{
     const reg=c.marks.some(m=>/校射目標|集中目標/.test(m));
     const dr=attemptDrawCount((isDedicatedFO?3:2)+(reg?1:0),expDrawMod(u));
     const eCnt=!isUnspottedCell(c)?G.unitsAt(s,c).filter(e=>e.side==='enemy'&&!e.casualty).length:0;
     const meta=[eCnt?'已發現敵軍×'+eCnt:'',reg?'TRP +1張':'',c.pc?'PC '+c.pc:'','抽 '+dr+' 張'].filter(Boolean).join('・');
     return dr>0?(button('chooseFireMissionCell','轟擊 '+G.nameAt(c)+'（'+meta+'）','primary wide',u.id+'|'+c.x+','+c.y+'|he')+
      button('chooseFireMissionCell','白磷煙幕 '+G.nameAt(c)+'（待命白磷 +2・'+meta+'）','secondary wide',u.id+'|'+c.x+','+c.y+'|wp')):'';
    }).join('')+
    '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
   dialog('chooseFireMissionCell','呼叫地圖外火力支援（4.2.4i / 7.16）',body);
   break;
  }
  const target=isChosen?G.at(s,readPos(pos)):(spottedEnemyCands[0]||cands[0]||obsCell);
  const hasReg=target&&target.marks.some(m=>/校射目標|集中目標/.test(m));
  const baseDraws=attemptDrawCount((isDedicatedFO?3:2)+(hasReg?1:0),expDrawMod(u));
  if(baseDraws<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試呼叫地圖外火力！');
  const isWp=mType==='wp';
  runWithCommandCost(u,'呼叫地圖外'+(isWp?'白磷煙幕':'火力')+'任務 → '+G.nameAt(target)+'（4.2.4i / 7.16）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const draws=baseDraws+consumeSkillBonusDraws();
    const cards=G.draw(s,draws,'呼叫火力任務 '+u.name+'（4.2.4i / 7.16.3）');
    if(cards.some(x=>x.short)){
     let shortCell=target;
     if(obsCell&&target&&!G.same(obsCell,target)){
      const sx=target.x-Math.sign(target.x-obsCell.x),sy=target.y-Math.sign(target.y-obsCell.y);
      shortCell=G.at(s,{x:sx,y:sy})||target;
     }else if(target){
      const adj=s.map.filter(c=>!G.same(c,target)&&G.near(c,target));
      if(adj.length)shortCell=adj[0];
     }
     const pendMk=isWp?'白磷煙霧 +2':'待發 −4';
     if(shortCell&&!shortCell.marks.includes(pendMk))shortCell.marks.push(pendMk);
     if(isWp&&shortCell&&!shortCell.marks.includes('煙霧'))shortCell.marks.push('煙霧');
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令呼叫火力，抽中「落短彈 Short（7.16.4）」！'+pendMk+' 偏差落於 '+G.nameAt(shortCell)+'！');
     return;
    }
    const burstCards=cards.filter(x=>x.bursts>0);
    if(burstCards.length){
     if(isWp){
      if(target&&!target.marks.includes('白磷煙霧 +2'))target.marks.push('白磷煙霧 +2');
      if(target&&!target.marks.includes('煙霧'))target.marks.push('煙霧');
      window.FOF_TERRAIN_VISIBILITY?.refresh(s);
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4i / 7.16.2C) 抽 '+draws+' 張出現爆炸圖示，成功於 '+G.nameAt(target)+' 施放地圖外「白磷煙霧 +2」！');
      return;
     }
     const bnMass=burstCards.some(x=>x.bursts>=3);
     if(target&&!target.marks.includes('待發 −4'))target.marks.push('待發 −4');
     for(const mc of s.map)mc.marks=mc.marks.filter(m=>m!=='校射目標');
     if(target)target.marks.push('校射目標');
     let bnNote='';
     if(bnMass&&target){
      const extra=s.map.filter(c=>!G.same(c,target)&&G.near(c,target)&&(c.pc||G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty))).slice(0,2);
      for(const ec of extra)if(!ec.marks.includes('待發 −4'))ec.marks.push('待發 −4');
      if(extra.length)bnNote='，且抽中三連爆觸發「營級火力任務（7.16.2B）」波及鄰牌 '+extra.map(G.nameAt).join('、');
     }
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4i / 7.16.3) 抽 '+draws+' 張出現爆炸圖示，於 '+G.nameAt(target)+' 放置「待發 −4」與校射目標（7.16.5）'+bnNote+'（將於戰鬥階段翻為來襲生效）！');
    }else{
     s.canUrge={unitId:u.id,kind:'fireMission',targetPos:target?target.x+','+target.y:'',label:'呼叫火力任務'};
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.4i / 7.16.3) 抽 '+draws+' 張未出現爆炸圖示，火力任務呼叫未成功（可宣告督促 4.2.1b）。');
    }
   });
   render();
  });
  break;
 }
 case 'tableResupply':{
  const u=s.units.find(x=>x.id===v);if(!u||s.phase!=='orders')return;
  const uc=G.at(s,u);
  runWithCommandCost(u,'拾取／補充彈藥（4.2.2h / 7.18.3）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const hasUnlimitedSource=Boolean(u.y===0||G.unitsAt(s,uc).some(x=>x.side==='friendly'&&!x.casualty&&/co-hq|first-sgt|連指揮部|士官長|truck|jeep/i.test((x.id||'')+(x.name||''))));
    if(!hasUnlimitedSource&&uc?.marks.includes('彈藥補給')){
     const idx=uc.marks.indexOf('彈藥補給');
     if(idx>=0)uc.marks.splice(idx,1);
    }
    u.ammo=maxAmmoFor(u);
    u.exposed=true; // 5.1.6 / 7.18.3 Pickup exposes the unit
    u.name=u.name.replace(/（(?:具名火力組|火力組・彈藥耗盡)）$/,'');
    delete u.namedFireTeam;
    u.condition=(u.condition||'').split('・').filter(x=>x&&x!=='彈藥耗盡').join('・');
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 7.18.3) 完成彈藥補給（恢復 '+u.ammo+' 點彈藥，武器組恢復正常狀態並標為暴露）！');
   });
   render();
  });
  break;
 }
 case 'tableCarryAmmo':{
  const u=s.units.find(x=>x.id===v),uc=u&&G.at(s,u);
  if(!u||!uc||u.pinned||latKind(u)==='paralyzed'||u.carriedAmmo||Number(u.carryingCasualties||0)>0||s.phase!=='orders')break;
  runWithCommandCost(u,'領取／拾取彈藥補給攜行（4.2.2h / 5.1.6）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const hasUnlimitedSource=Boolean(u.y===0||G.unitsAt(s,uc).some(x=>x.side==='friendly'&&!x.casualty&&/co-hq|first-sgt|連指揮部|士官長|truck|jeep/i.test((x.id||'')+(x.name||''))));
    if(!hasUnlimitedSource&&uc.marks.includes('彈藥補給')){
     const idx=uc.marks.indexOf('彈藥補給');
     if(idx>=0)uc.marks.splice(idx,1);
    }
    u.carriedAmmo={type:'mg',amount:6};
    u.exposed=true;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 5.1.6) 拾取／領取彈藥補給攜行並標為暴露（移抵前線武器組同牌後可按「免費放下載荷」提供補給）！');
   });
   render();
  });
  break;
 }
 case 'tableTakeFromUnit':{
  const [uid,aid]=v.split('|'),u=s.units.find(x=>x.id===uid),ally=s.units.find(x=>x.id===aid);
  if(!u||!ally||u.pinned||latKind(u)==='paralyzed'||u.x!==ally.x||u.y!==ally.y||s.phase!=='orders')break;
  runWithCommandCost(u,'從「'+ally.name+'」接手物品／傷患（4.2.2h / 5.1.6）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const items=[];
    if(Number(ally.carryingCasualties||0)>0&&!u.carriedAmmo){
     const capLeft=Math.max(0,unitCarryCapacity(u)-Number(u.carryingCasualties||0));
     const take=Math.min(capLeft,Number(ally.carryingCasualties||0));
     if(take>0){
      ally.carryingCasualties-=take;
      u.carryingCasualties=Number(u.carryingCasualties||0)+take;
      items.push(take+' 階傷亡人員');
     }
    }
    if(ally.carriedAmmo&&!u.carriedAmmo&&Number(u.carryingCasualties||0)===0){
     u.carriedAmmo=ally.carriedAmmo;
     delete ally.carriedAmmo;
     items.push('攜行彈藥補給');
    }
    if(ally.carrying&&!u.carrying){
     u.carrying=ally.carrying;
     delete ally.carrying;
     items.push(u.carrying);
    }
    u.exposed=true;ally.exposed=true; // 4.2.2h / 5.1.6 All participating infantry are marked Exposed!
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 5.1.6) 從同牌「'+ally.name+'」接手 '+(items.join('、')||'裝備')+'，雙方參與步兵均標為暴露！');
   });
   render();
  });
  break;
 }
 case 'tableRally':{
  const u=s.units.find(x=>x.id===v);
  if(!u||!u.pinned||s.phase!=='orders')return;
  const c=G.at(s,u);
  const underFire=cellHasEnemyVof(c);
  runWithCommandCost(u,'嘗試移除壓制（4.2.3a / 6.5.1）',pool=>{
   const n=underFire?rallyDrawsFor(pool,u):1;
   if(underFire&&n<=0){tell('依規則 (4.2 澄清)，發起者經驗修正後抽牌數降至 0 張，不可嘗試移除壓制！');return;}
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if(!underFire){
     u.pinned=false;
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，所在卡牌無火力量標記，依 (4.2.3a / 6.5.1) 自動成功移除受壓制標記！');
    }else{
     const cards=G.draw(s,n,'嘗試移除壓制 '+u.name+'（4.2.3a）');
     if(cards.some(x=>x.rally)){
      u.pinned=false;
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.3a) 抽 '+n+' 張牌出現 Rally 圖示，成功移除受壓制標記！');
     }else{
      s.canUrge={unitId:u.id,kind:'rally',label:'移除壓制'};
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.3a) 抽 '+n+' 張牌未出現 Rally 圖示，仍維持受壓制（可依 4.2.1b / 4.3.1 宣告督促再抽 1 張）。');
     }
    }
   });
   render();
  },{actionKind:'rally'});
  break;
 }
 case 'tableFlipFireTeam':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.pinned||!hasNamedFireReverse(u)||isNamedFireTeamFace(u)||s.phase!=='orders')break;
  runWithCommandCost(u,'翻至具名火力組面（1.2.3 / 4.2.3j）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    u.namedFireTeam=true;
    u.name=u.name.replace(/（具名火力組）$/,'')+'（具名火力組）';
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.3 / 4.2.3j) 自動翻至「具名火力組」反面（獲得基本火力量與射程 C，保留命令點但僅能命令自身・4.1.4）！');
   });
   render();
  });
  break;
 }
 case 'tableFlipNormal':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.pinned||!isNamedFireTeamFace(u)||s.phase!=='orders')break;
  const c=G.at(s,u),underFire=cellHasEnemyVof(c);
  runWithCommandCost(u,'重整翻回正常面（1.2.3 / 4.2.3f）',pool=>{
   const n=underFire?rallyDrawsFor(pool,u):1;
   if(underFire&&n<=0){tell('依規則 (4.2 澄清)，發起者經驗修正後抽牌數降至 0 張，不可嘗試重整翻回正面！');return;}
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const restore=()=>{
     delete u.namedFireTeam;
     if(window.FOF_US_FACES?.reverseOf?.[u.art])u.art=window.FOF_US_FACES.reverseOf[u.art];
     u.name=u.name.replace(/（具名火力組）$/,'');
    };
    if(!underFire){
     restore();
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，所在牌無火力量，依 (1.2.3 / 4.2.3f / 6.5.1) 自動重整翻回正常面！');
    }else{
     const cards=G.draw(s,n,'重整具名火力組翻回正面 '+u.name+'（4.2.3f）');
     if(cards.some(x=>x.rally)){
      restore();
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.3 / 4.2.3f) 抽 '+n+' 張出現 Rally，成功重整翻回正常面！');
     }else{
      s.canUrge={unitId:u.id,kind:'flipNormal',label:'重整翻回正常面'};
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.3f) 抽 '+n+' 張未出現 Rally，維持具名火力組面（可宣告督促 4.2.1b）。');
     }
    }
   });
   render();
  });
  break;
 }
 case 'tableConvertLat':{
  const u=s.units.find(x=>x.id===v);
  const lk=latKind(u);
  if(!u||u.pinned||!['paralyzed','litter','fire','assault'].includes(lk)||s.phase!=='orders')break;
  const c=G.at(s,u),underFire=cellHasEnemyVof(c);
  const mapNext={
   paralyzed:{to:'litter',art:'litter',exp:'green',label:'擔架組',rule:'4.2.3b',auto:false},
   litter:{to:'fire',art:'fire',exp:'green',label:'火力組',rule:'4.2.3c',auto:false},
   fire:{to:'assault',art:'assault',exp:'line',label:'突擊組',rule:'4.2.3d',auto:false},
   assault:{to:'fire',art:'fire',exp:'green',label:'火力組',rule:'4.2.3e',auto:true}
  }[lk];
  runWithCommandCost(u,'轉換有限行動小組為'+mapNext.label+'（1.2.6 / '+mapNext.rule+'）',pool=>{
   const n=(mapNext.auto||!underFire)?1:rallyDrawsFor(pool,u);
   if(!mapNext.auto&&underFire&&n<=0){tell('依規則 (4.2 澄清)，發起者經驗修正後抽牌數降至 0 張，不可嘗試重整轉換！');return;}
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const applyConv=()=>{
     u.latType=mapNext.to;u.art=mapNext.art;u.experience=mapNext.exp;
     u.name=u.name.replace(/（(?:癱瘓組|擔架組|火力組|突擊組)）$/,'').replace(/^(?:重編|分遣)?(?:癱瘓組|擔架組|火力組|突擊組)$/,'通用小組')+'（'+mapNext.label+'）';
    };
    if(mapNext.auto||!underFire){
     applyConv();
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.6 / '+mapNext.rule+') '+(mapNext.auto?'自動轉換':'因無火力量自動重整轉換')+'為「'+mapNext.label+'」！');
    }else{
     const cards=G.draw(s,n,'重整轉換小組 '+u.name+'（'+mapNext.rule+'）');
     if(cards.some(x=>x.rally)){
      applyConv();
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.6 / '+mapNext.rule+') 抽 '+n+' 張出現 Rally，成功轉換為「'+mapNext.label+'」！');
     }else{
      s.canUrge={unitId:u.id,kind:'convertLat',mapNext,label:'轉換為'+mapNext.label};
      G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 ('+mapNext.rule+') 抽 '+n+' 張未出現 Rally，轉換未成功（可宣告督促 4.2.1b）。');
     }
    }
   });
   render();
  });
  break;
 }
 case 'tableDetachTeam':{
  const [uid,teamKindRaw]=v.split('|');
  const u=s.units.find(x=>x.id===uid);
  const canDet=u&&!u.pinned&&!latKind(u)&&(((u.steps||1)>=3)||((u.steps||1)===2&&isWeaponTeamUnit(u)));
  if(!canDet||s.phase!=='orders')break;
  const toFire=teamKindRaw==='fire';
  const tmLbl=toFire?'火力組':'突擊組';
  runWithCommandCost(u,'分出 1 階'+tmLbl+'（1.2.6 / 4.2.3g）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    u.steps-=1;
    const tid='u'+(++s.serial);
    const tm=G.piece(tid,u.name+' 分遣'+tmLbl,tmLbl,1,u.x,u.y,'friendly',toFire?'fire':'assault');
    tm.latType=toFire?'fire':'assault';
    tm.experience=toFire?'green':'line';
    tm.platoon=u.platoon;
    tm.covered=Boolean(u.covered);
    if(u.upperStory)tm.upperStory=u.upperStory;
    if(u.urbanZone){tm.urbanZone=u.urbanZone;tm.urbanLevel=u.urbanLevel||0;}
    s.units.push(tm);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.6 / 4.2.3g) 減少 1 階兵力（剩 '+u.steps+' 階），於 '+G.nameAt(u)+' 分離出 1 階「'+tm.name+'」！');
   });
   render();
  });
  break;
 }
 case 'tableAbsorbTeam':{
  const [sqId,prefTeamId]=v.split('|');
  const u=s.units.find(x=>x.id===sqId),c=u?G.at(s,u):null;
  if(!u||!c||u.pinned||latKind(u)||s.phase!=='orders')break;
  const uMax=((s.company||[]).find(m=>m.id===u.rosterId)?.max)||u.max||3;
  if((u.steps||1)<2||(u.steps||1)>=uMax)break;
  const teams=G.unitsAt(s,c).filter(t=>t.side==='friendly'&&!t.casualty&&t.id!==u.id&&!t.pinned&&isGenericLat(t)&&(latKind(t)==='fire'||latKind(t)==='assault'));
  teams.sort((a,b)=>(a.id===prefTeamId?-2:0)-(b.id===prefTeamId?-2:0)||(latKind(b)==='assault'?1:0)-(latKind(a)==='assault'?1:0));
  const tm=teams[0];
  if(!tm)break;
  runWithCommandCost(u,'吸收 '+tm.name+' 補充步兵班（1.2.6 / 4.2.3h）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const curRanks=Array.from({length:u.steps||2},()=>u.experience||'line');
    curRanks.push(latKind(tm)==='assault'?'line':'green');
    u.steps+=1;
    u.experience=campaigns.composite(curRanks);
    s.units=s.units.filter(x=>x.id!==tm.id);
    selected=u.id;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (1.2.6 / 4.2.3h) 合併同牌「'+tm.name+'」補充 1 階兵力（恢復為 '+u.steps+' 階・綜合經驗 '+campaigns.gradeNames[u.experience]+'）！');
   });
   render();
  });
  break;
 }
 case 'tableReconstituteSquad':{
  const u=s.units.find(x=>x.id===v),c=u?G.at(s,u):null;
  if(!u||!c||u.pinned||!isGenericLat(u)||!(latKind(u)==='fire'||latKind(u)==='assault')||s.phase!=='orders')break;
  const deadSq=s.units.find(d=>d.side==='friendly'&&d.casualty&&!d.latType&&/班|sq|katusa|eng/i.test((d.name||'')+(d.id||'')));
  const maxSt=((s.company||[]).find(m=>m.id===deadSq?.rosterId)?.max)||deadSq?.max||3;
  const teams=G.unitsAt(s,c).filter(t=>t.side==='friendly'&&!t.casualty&&!t.pinned&&isGenericLat(t)&&(latKind(t)==='fire'||latKind(t)==='assault')).slice(0,maxSt);
  if(!deadSq||teams.length<2)break;
  runWithCommandCost(u,'嘗試重組「'+deadSq.name+'」（4.2.3i / 6.5.2）',pool=>{
   const n=rallyDrawsFor(pool,u);
   if(n<=0){tell('依規則 (4.2 澄清)，發起者經驗修正後抽牌數降至 0 張，不可嘗試重組步兵班！');return;}
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const cards=G.draw(s,n,'嘗試重組步兵班 '+deadSq.name+'（4.2.3i / 6.5.2）');
    if(cards.some(x=>x.rally)){
     // Preserve any un-evacuated wounded casualty steps on deadSq's old card as a generic casualty marker!
     if(!deadSq.evacuated&&Number(deadSq.casualtySteps||deadSq.steps||0)>0&&deadSq.y>0){
      const casSt=Number(deadSq.casualtySteps||deadSq.steps||1);
      const keptCas=G.piece('cas'+(++s.serial),'友軍傷亡','CAS',casSt,deadSq.x,deadSq.y,'friendly','casualty');
      keptCas.casualty=true;
      s.units.push(keptCas);
     }
     const ranks=teams.map(t=>latKind(t)==='assault'?'line':'green');
     const removeIds=new Set(teams.map(t=>t.id));
     s.units=s.units.filter(x=>!removeIds.has(x.id));
     deadSq.casualty=false;delete deadSq.evacuated;delete deadSq.casualtySteps;
     deadSq.steps=teams.length;deadSq.x=c.x;deadSq.y=c.y;deadSq.pinned=false;deadSq.exposed=false;deadSq.covered=Boolean(u.covered);
     if(u.urbanZone){deadSq.urbanZone=u.urbanZone;deadSq.urbanLevel=u.urbanLevel||0;}else{delete deadSq.urbanZone;delete deadSq.urbanLevel;}
     delete deadSq.latType;delete deadSq.namedFireTeam;
     deadSq.name=deadSq.name.replace(/（.*）$/,'');
     deadSq.experience=campaigns.composite(ranks);
     selected=deadSq.id;
     G.note(s,'消耗 '+pool.label+' 1 點命令，依 (4.2.3i / 6.5.2) 抽 '+n+' 張出現 Rally，成功以 '+teams.length+' 個小組於 '+G.nameAt(c)+' 重組「'+deadSq.name+'」（'+deadSq.steps+' 階・綜合經驗 '+campaigns.gradeNames[deadSq.experience]+'）！');
    }else{
     s.canUrge={unitId:u.id,kind:'reconstituteSquad',deadSqId:deadSq.id,label:'重組步兵班 '+deadSq.name};
     G.note(s,'消耗 '+pool.label+' 1 點命令，依 (4.2.3i) 抽 '+n+' 張未出現 Rally，重組步兵班「'+deadSq.name+'」未成功（可宣告督促 4.2.1b）。');
    }
   });
   render();
  },{hqInitiated:true});
  break;
 }
 case 'tableReconstituteHq':case 'chooseReconstituteHq':{
  const isChosen=a==='chooseReconstituteHq';
  const [uid,did]=isChosen?v.split('|'):[v,''];
  const u=s.units.find(x=>x.id===uid),c=u?G.at(s,u):null;
  if(isChosen)close();
  if(!u||!c||u.casualty||u.pinned||latKind(u)||s.phase!=='orders')break;
  const allDeadHqs=s.units.filter(d=>d.id!==u.id&&isReconstitutableDeadHq(d));
  if(!allDeadHqs.length)return tell('目前沒有可重組的連指揮部或排指揮部（4.1.4：連部幕僚不可重組）。');
  const eligDead=eligibleReconstituteDeadHqs(u);
  if(!eligDead.length){
   const anyDeadCo=allDeadHqs.find(isCoHq);
   if(anyDeadCo){
    const hasXoAlive=s.units.some(x=>x.side==='friendly'&&!x.casualty&&!isGenericLat(x)&&hqCommandRank(x)===2);
    return tell(hasXoAlive?'依規則 (4.2.1e)，連副官（XO）仍在場時，必須優先以連副官重組連指揮部！':'依規則 (4.2.1e)，副官不在場時，須依序以排指揮部、砲兵前進觀測員或連部幕僚重組連指揮部。');
   }
   return tell('依規則 (4.2.1d)，重組排指揮部僅能使用連部幕僚或該排的正常狀態單位！');
  }
  if(!isChosen&&eligDead.length>1){
   const body='<p class="hint">選擇要由 <b>'+esc(u.name)+'</b> 於 <b>'+G.nameAt(c)+'</b> 重組哪個指揮部（4.2.1d–e / 6.5.2）：</p>'+
    eligDead.map(dh=>button('chooseReconstituteHq','重組「'+dh.name+'」（'+(isCoHq(dh)?'4.2.1e':'4.2.1d')+'・以新兵等級放回）','primary wide',u.id+'|'+dh.id)).join('')+
    '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
   dialog('chooseReconstituteHq','選擇重組的指揮部（4.2.1d–e）',body);
   break;
  }
  const deadHq=isChosen?eligDead.find(d=>d.id===did):eligDead[0];
  if(!deadHq)break;
  const isDeadCo=isCoHq(deadHq);
  const filterHq=filterHqForDeadHq(deadHq);
  runWithCommandCost(u,'戰地重組「'+deadHq.name+'」（'+(isDeadCo?'4.2.1e':'4.2.1d')+' / 6.5.2）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    u.steps=Math.max(0,(u.steps||1)-1);
    if(u.steps===0){u.casualty=true;u.evacuated=true;} // Removed from play as replacement HQ, not a wounded casualty on map!
    if(!deadHq.casualty&&isGenericLat(deadHq)){
     const lkOld=latKind(deadHq);
     const lblMap={paralyzed:'癱瘓組',litter:'擔架組',fire:'火力組',assault:'突擊組'};
     const keptLat=G.piece('u'+(++s.serial),'通用'+(lblMap[lkOld]||'小組'),lblMap[lkOld]||'LAT',1,deadHq.x,deadHq.y,'friendly',lkOld||'paralyzed');
     keptLat.latType=lkOld;keptLat.pinned=Boolean(deadHq.pinned);keptLat.exposed=Boolean(deadHq.exposed);keptLat.covered=Boolean(deadHq.covered);
     s.units.push(keptLat);
    }else if(deadHq.casualty&&!deadHq.evacuated&&Number(deadHq.casualtySteps||0)>0&&deadHq.y>0){
     const keptCas=G.piece('cas'+(++s.serial),'友軍傷亡','CAS',1,deadHq.x,deadHq.y,'friendly','casualty');
     keptCas.casualty=true;
     s.units.push(keptCas);
    }
    deadHq.casualty=false;delete deadHq.evacuated;delete deadHq.casualtySteps;
    deadHq.steps=1;deadHq.x=c.x;deadHq.y=c.y;deadHq.pinned=false;deadHq.exposed=false;deadHq.covered=Boolean(u.covered);
    deadHq.experience='green';
    if(s.tracks)s.tracks[deadHq.id]=0; // 4.1.4 Reconstituted HQ starts with 0 saved Command Points
    delete deadHq.latType;delete deadHq.namedFireTeam;delete deadHq.commsLost;
    deadHq.name=deadHq.name.replace(/（.*）$/,'');
    if(s.series&&isDeadCo)s.series.coLost=false;
    selected=deadHq.id;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令並'+(u.casualty?'替補轉任':'撥出 1 階兵力')+'，依 ('+(isDeadCo?'4.2.1e':'4.2.1d')+' / 4.1.4 / 6.5.2) 於 '+G.nameAt(c)+' 自動重組新兵等級之「'+deadHq.name+'」！');
   });
   render();
  },{hqInitiated:true,filterHq});
  break;
 }
 case 'activateSubHq':case 'activateAllSubHqs':{
  if(s.phase!=='orders')break;
  const bnAct=s.activeCmd?friendlyHqs().find(u=>u.id===s.activeCmd&&isBnHq(u)&&!isNamedFireTeamFace(u)):null;
  if(bnAct&&a==='activateSubHq'){
   const targetCo=s.units.find(x=>x.id===v);
   const cap=hqSpendCap();
   const usable=Math.min(Number(s.tracks[bnAct.id]||0),Math.max(0,cap-Number(s.hqSpentTurn?.[bnAct.id]||0)));
   if(!targetCo||!isCoHq(targetCo)||isNamedFireTeamFace(targetCo)||usable<1||!inComms(bnAct,targetCo))break;
   edit(()=>{
    deductPool(bnAct.id,1);
    s.coActivatedByBn=true;
    (s.commandAreas??={})[targetCo.id]=Number(s.tracks?.[targetCo.id]||0)>0?'carried':'activated';
    lastNotice=bnAct.name+' 消耗 1 點命令，依 (3.3.1a / 4.2.1a) 啟動「'+targetCo.name+'」（標記保留在最上列並翻至可用命令面獲得行動資格，待營行動結束後翻牌決定命令點數）！';
    G.note(s,lastNotice);
   });
   render();
   break;
  }
  const coHq=friendlyHqs().find(u=>isCoHq(u)&&!isNamedFireTeamFace(u));
  if(!coHq||(s.activeCmd&&s.activeCmd!==coHq.id)||(s.finishedHqs||[]).includes(coHq.id)||s.coWasActivatedTurn===false)break;
  const cap=hqSpendCap();
  const targets=a==='activateSubHq'?[s.units.find(x=>x.id===v)].filter(Boolean):sortCommandersForTier(friendlyHqs().filter(u=>hqTier(u)>=2&&!isNamedFireTeamFace(u)&&!(s.activatedHqs||[]).includes(u.id)));
  edit(()=>{
   s.hqActivatedByCo=s.hqActivatedByCo||{};
   s.commandAreas=s.commandAreas||{};
   const names=[];
   for(const sub of targets){
    const usable=Math.min(Number(s.tracks[coHq.id]||0),Math.max(0,cap-Number(s.hqSpentTurn?.[coHq.id]||0)));
    if(usable<1||isNamedFireTeamFace(sub)||s.hqActivatedByCo[sub.id]||!inComms(coHq,sub))continue;
    deductPool(coHq.id,1);
    s.hqActivatedByCo[sub.id]=true;
    s.commandAreas[sub.id]=Number(s.tracks[sub.id]||0)>0?'carried':'activated';
    names.push(sub.name);
   }
   if(names.length){
    lastNotice=coHq.name+' 花費 '+names.length+' 點命令啟動：'+names.join('、')+'（標記停留在最上列並翻至「可用命令面」獲得行動資格，現在不獲得點數；待點擊「連行動結束」後，再選擇先由幕僚或排行動並翻開行動牌決定命令點數）！';
    G.note(s,lastNotice);
   }
  });
  render();
  break;
 }
 case 'drawHqCmd':{
  if(s.phase!=='orders')return tell('僅能在友軍指揮階段（3.3）啟動指揮部。');
  if((s.activatedHqs||[]).includes(v))return tell('該指揮部本回合已執行過時段。');
  const hqUnit=s.units.find(u=>u.id===v);
  if(!hqUnit)return;
  const nm=hqUnit?.name||v;
  const mods=cmdDrawMods(hqUnit);
  const modStr=mods.tags.length?'（4.1.2 修正：'+mods.tags.join('、')+'）':'';
  const namedFace=isNamedFireTeamFace(hqUnit); // 4.1.4 Named Fire Team HQ/Staff CANNOT be activated -> Initiative only!
  edit(()=>{
   let prevMsg='';
   if(s.activeCmd&&s.activeCmd!==v)prevMsg=finishCurrentImpulseInEdit()+' ';
   let pts=0,logMsg='';
   if(isBnHq(hqUnit)){
    // 3.3.1a Battalion HQ on map receives max points (6 in Daylight, 4 in Limited Vis), never saves
    pts=G.totalVis(s)>=2?4:6;
    logMsg=nm+' 依規則 (3.3.1a) 開始營指揮部時段，取得最高命令點數 '+pts+' 點（營指揮部不保留命令點）。';
   }else if(isCoHq(hqUnit)){
    // 3.3.1b vs 3.3.2a: Activated if isCoActivatedForStep(hqUnit) (!namedFace, !coCommsLost, and Bn HQ off-map or activated it)
    const isAct=isCoActivatedForStep(hqUnit);
    s.coWasActivatedTurn=isAct;
    const card=G.draw(s,1,nm+(isAct?' 啟動命令（3.3.1b）':' 主動命令（3.3.2a）'))[0];
    const rawPts=Number(isAct?card?.command:card?.initiative)||0;
    pts=Math.max(isAct?1:0,rawPts+mods.total);
    logMsg='開始「'+nm+'」行動時段：依 ('+(isAct?'3.3.1b 營部啟動，鋼盔 ':'3.3.2a 連部主動，星形 ')+rawPts+'）'+modStr+'獲得 '+pts+' 點命令'+(namedFace?'（4.1.4 火力組面僅能命令自身）':'')+'。';
   }else if(isSubordinateActivatedForStep(hqUnit)){
    // 3.3.1c Subordinate Platoon HQ or Staff activated by CO HQ / Runner / off-map CO HQ: Helmet, min 1
    const card=G.draw(s,1,nm+' 受啟動命令（3.3.1c）')[0];
    const rawPts=Number(card?.command||0);
    pts=Math.max(1,rawPts+mods.total);
    logMsg='開始「'+nm+'」行動時段：依 (3.3.1c 已啟動) 抽鋼盔數字 '+rawPts+modStr+'，獲得 '+pts+' 點命令。';
   }else if(isCoStaff(hqUnit)){
    // 3.3.2c Unactivated Company Staff receives fixed 1 Command Point without drawing a card & NO 4.1.2 modifiers!
    pts=1;
    logMsg='開始「'+nm+'」主動時段：未在 3.3.1 被連部啟動，依 (3.3.2c / 4.1.2) 不抽牌且不套用修正，獲得固定 1 點命令'+(namedFace?'（4.1.4 火力組面僅能命令自身）':'')+'。';
   }else{
    // 3.3.2b Unactivated Platoon HQ draws Initiative (Star), min 0
    const card=G.draw(s,1,nm+' 排部主動命令（3.3.2b）')[0];
    const rawPts=Number(card?.initiative||0);
    pts=Math.max(0,rawPts+mods.total);
    logMsg='開始「'+nm+'」主動時段：未在 3.3.1 被連部啟動，依 (3.3.2b) 抽星形主動值 '+rawPts+modStr+'，獲得 '+pts+' 點命令'+(namedFace?'（4.1.4 火力組面僅能命令自身）':'')+'。';
   }
   s.tracks[v]=Math.max(0,Number(s.tracks[v]||0)+pts);
   s.commandAreas=s.commandAreas||{};
   s.activatedHqs=[...(s.activatedHqs||[]),v];
   if(s.tracks[v]>0){
    s.commandAreas[v]='available';
    s.activeCmd=v;
    lastNotice=prevMsg+logMsg+'（目前本時段共 '+s.tracks[v]+' 點可用；不再使用命令點數時請按「'+impulseEndBtnLabel(v)+'」！）';
   }else{
    s.commandAreas[v]='done';
    s.finishedHqs=[...(s.finishedHqs||[]),v];
    s.activeCmd=null;
    lastNotice=prevMsg+logMsg+'（合計 0 點可用，自動完成「'+nm+'」時段，請選擇下一位指揮官！）';
   }
   G.note(s,lastNotice);
  });
  close();render();
  break;
 }
 case 'chooseUrbanEntry':{
  const URB=window.FOF_URBAN,[uid,pos,idxStr]=v.split('|'),idx=Number(idxStr);
  const u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!URB||!u||!tc||s.phase!=='orders')break;
  const fromCell=G.at(s,u),opts=URB.entryOptions(s,fromCell,tc,u),chosen=opts[idx];
  if(!chosen)break;
  runWithCommandCost(u,'移往 '+G.nameAt(tc)+' '+chosen.label,pool=>{
   edit(()=>{
    const wasVof=URB.isUnitUnderVof(s,fromCell,u);
    deductPool(pool.id,1);
    const fromCoord=G.nameAt(u),dest={x:tc.x,y:tc.y};
    recordPatrol(u,{x:u.x,y:u.y},dest);
    if(u.side!=='marker')M.onMove(s,u,dest);
    u.x=tc.x;u.y=tc.y;u.urbanZone=chosen.zone;u.urbanLevel=chosen.level||0;
    if(chosen.expose!==false)u.exposed=true;
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    const nowVof=!chosen.ignoreStreetVof&&URB.isUnitUnderVof(s,tc,u);
    let stopMsg='';
    if(nowVof&&!wasVof){u.urbanStoppedTurn=s.turn;stopMsg='（依 13.2.5 移入新火力量區域，強制停止！）';}
    const mineNote=checkMineEntry(u,tc);
    G.updateActivityLevel?.(s);
    lastNotice=u.name+' 從 '+fromCoord+' 移入 '+G.nameAt(tc)+'「'+chosen.label+'」，消耗 '+pool.label+' 1 點命令'+(chosen.expose===false?'（13.7 相連建築穿越不標暴露）':'並標為暴露')+stopMsg+'。'+mineNote;
    G.note(s,lastNotice);
   });
   focus=tc;mode='';selected=null;render();
  });
  break;
 }
 case 'tableUrbanIntra':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const c=G.at(s,u);if(!URB.isUrban(c))break;
  if(u.urbanStoppedTurn===s.turn)return tell('依規則 (13.2.5)，本回合移入新火力量區域後已強制停止，不可再移動！');
  const moves=URB.intraMovesFor(s,c,u);
  if(!moves.length)return tell('目前所在位置沒有可移動的相鄰區域（13.2）。');
  const body='<p class="hint">選擇 <b>'+esc(u.name)+'</b> 在 <b>'+G.nameAt(c)+'</b>（目前：'+esc(URB.zoneLabel(c,u.urbanZone,u.urbanLevel||0))+'）的牌內移動目標（1 點命令，即使已暴露仍可多次執行・13.2.3）：</p>'+
   moves.map((m,i)=>m.blocked
    ?'<div class="rule-block-note"><b>'+esc(m.label)+'</b>：'+esc(m.blocked)+'</div>'
    :button('chooseUrbanIntra',m.label,'primary wide',u.id+'|'+i)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseUrbanIntra','城鎮牌內移動（13.2 / 13.3 / 13.4）',body);
  break;
 }
 case 'chooseUrbanIntra':{
  const URB=window.FOF_URBAN,[uid,idxStr]=v.split('|'),idx=Number(idxStr);
  const u=s.units.find(x=>x.id===uid),c=u&&G.at(s,u);
  close();
  if(!URB||!u||!URB.isUrban(c)||s.phase!=='orders')break;
  const m=URB.intraMovesFor(s,c,u)[idx];
  if(!m||m.blocked)break;
  runWithCommandCost(u,G.nameAt(c)+' 牌內'+m.label,pool=>{
   edit(()=>{
    const wasVof=URB.isUnitUnderVof(s,c,u);
    deductPool(pool.id,1);
    const oldLoc=URB.zoneLabel(c,u.urbanZone,u.urbanLevel||0);
    u.urbanZone=m.zone;u.urbanLevel=m.level||0;u.exposed=true;
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    const nowVof=URB.isUnitUnderVof(s,c,u);
    let stopMsg='';
    if(nowVof&&!wasVof){u.urbanStoppedTurn=s.turn;stopMsg='（依 13.2.5 移入先前未影響的新火力量區域，必須立即停止，本回合不可再移動！）';}
    G.updateActivityLevel?.(s);
    lastNotice=u.name+' 於 '+G.nameAt(c)+' 消耗 '+pool.label+' 1 點命令，由「'+oldLoc+'」'+m.label+' 並標為暴露（13.2.3）'+stopMsg+'。';
    G.note(s,lastNotice);
   });
   render();
  });
  break;
 }
 case 'tableUrbanBreachDemo':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const c=G.at(s,u);if(!URB.isUrban(c))break;
  runWithCommandCost(u,'使用爆破包開闢突破口（13.6.1）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const res=URB.resolveDemoBreach(s,u,expDrawMod(u),consumeSkillBonusDraws());
    if(res?.log){lastNotice=res.log;G.note(s,res.log);}
    G.updateActivityLevel?.(s);
   });
   render();
  });
  break;
 }
 case 'tableUrbanBreachHeavy':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const uc=G.at(s,u);
  const cands=s.map.filter(c=>URB.isUrban(c)&&(c.urban.barricaded||c.urban.kind==='compound')&&(G.same(uc,c)||G.near(uc,c)));
  if(!cands.length)return tell('射程內沒有設路障或圍院的城鎮地形牌（13.6.2）。');
  const rows=[];
  for(const tc of cands){
   const zones=G.same(uc,tc)?[URB.isStreetZone(u.urbanZone)?u.urbanZone:'S']:URB.entryOptions(s,uc,tc,u).filter(o=>URB.isStreetZone(o.zone)).map(o=>o.zone);
   for(const z of [...new Set(zones.length?zones:['S'])]){
    if(!(tc.urban.breaches||[]).includes(z))rows.push({tc,z,label:G.nameAt(tc)+'・'+URB.zoneLabel(tc,z,0)+'（'+URB.cardSummary(tc)+'）'});
   }
  }
  if(!rows.length)return tell('目標方向已開闢突破口（13.6）。');
  const body='<p class="hint">選擇 <b>'+esc(u.name)+'</b> 要以重武器轟開突破口的目標牆面（消耗 1 點命令與 1 點彈藥・13.6.2）：</p>'+
   rows.map(r=>button('chooseUrbanBreachHeavy',r.label,'primary wide',u.id+'|'+r.tc.x+','+r.tc.y+'|'+r.z)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseUrbanBreachHeavy','重武器破障射擊（13.6.2）',body);
  break;
 }
 case 'chooseUrbanBreachHeavy':{
  const URB=window.FOF_URBAN,[uid,pos,z]=v.split('|');
  const u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!URB||!u||!URB.isUrban(tc)||s.phase!=='orders')break;
  runWithCommandCost(u,'對 '+G.nameAt(tc)+' 重武器破障射擊（13.6.2）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const ammoMsg=consumeAmmo(u,1);
    const res=URB.resolveHeavyWeaponBreach(s,u,tc,z,expDrawMod(u),consumeSkillBonusDraws());
    if(res?.log){lastNotice=res.log+ammoMsg;G.note(s,lastNotice);}
   });
   render();
  });
  break;
 }
 case 'tableUrbanGrenade':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const targets=URB.legalGrenadeOrPyroTargets(s,u,false);
  if(!targets.length)return tell('依城鎮手榴彈合法目標表（13.9），目前位置視線內沒有可投擲手榴彈的已發現敵軍區域。');
  const body='<p class="hint">依規則 (13.9.1 / 13.9.2) 城鎮手榴彈合法目標表，選擇投擲目標區域（致命命中將忽略該區域建築掩蔽值・13.8.1）：</p>'+
   targets.map((t,i)=>button('chooseUrbanGrenade',t.label,'primary wide',u.id+'|'+i)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseUrbanGrenade','城鎮手榴彈攻擊（13.9）',body);
  break;
 }
 case 'chooseUrbanGrenade':{
  const URB=window.FOF_URBAN,[uid,idxStr]=v.split('|'),idx=Number(idxStr);
  const u=s.units.find(x=>x.id===uid);
  close();
  if(!URB||!u||s.phase!=='orders')break;
  const tgt=URB.legalGrenadeOrPyroTargets(s,u,false)[idx];
  if(!tgt)break;
  runWithCommandCost(u,'城鎮手榴彈攻擊 '+tgt.label+'（13.9）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const draws=Math.max(1,2+expDrawMod(u)+consumeSkillBonusDraws());
    const cards=G.draw(s,draws,'城鎮手榴彈 '+u.name+' → '+tgt.label+'（13.9 / 7.10）');
    const gHits=cards.filter(x=>x.grenade).length;
    const tk=URB.zoneKey(tgt.zone,tgt.level);
    tgt.cell.urban.sectorMarks=tgt.cell.urban.sectorMarks||{};
    const arr=tgt.cell.urban.sectorMarks[tk]||(tgt.cell.urban.sectorMarks[tk]=[]);
    const notes=[];
    if(gHits>=2){
     arr.push('致命榴彈 −8');
     notes.push(u.name+' 抽 '+draws+' 張出現 '+gHits+' 個榴彈達成「致命命中」（13.8.1 忽略區域掩蔽值，以 −8 結算）');
    }else if(gHits===1){
     arr.push('友軍榴彈 −4');
     notes.push(u.name+' 抽 '+draws+' 張命中 '+tgt.label+'（放置區域榴彈 −4，現可依 13.2.2 衝入該建築區域！）');
    }else{
     if(!tgt.cell.marks.includes('榴彈未命中'))tgt.cell.marks.push('榴彈未命中');
     notes.push(u.name+' 抽 '+draws+' 張未命中，依 (13.8.1) 放置影響全牌的「榴彈未命中（−1）」');
    }
    // 7.10.5 Free grenade counterattack by unpinned enemies in target sector if they can throw back per 13.9!
    const uc=G.at(s,u);
    if(URB.canThrowUrban(tgt.cell,tgt.zone,tgt.level,uc,u.urbanZone,u.urbanLevel||0)){
     const eInSec=G.unitsAt(s,tgt.cell).filter(e=>e.side==='enemy'&&!e.casualty&&!e.pinned&&e.urbanZone===tgt.zone&&(e.urbanLevel||0)===tgt.level);
     const uk=URB.zoneKey(u.urbanZone,u.urbanLevel||0);
     for(const e of eInSec){
      const eCards=G.draw(s,Math.max(1,2+(e.experience==='veteran'?1:e.experience==='green'?-1:0)),'敵軍城鎮榴彈反擊 '+e.name+'（7.10.5 / 13.9）');
      const eh=eCards.filter(x=>x.grenade).length;
      if(eh>=1){
       uc.urban.sectorMarks=uc.urban.sectorMarks||{};
       (uc.urban.sectorMarks[uk]??=[]).push('敵軍榴彈 −'+(eh>=2?8:4));
       notes.push(e.name+' 依 (7.10.5 / 13.9) 回擲榴彈反擊命中（−'+(eh>=2?8:4)+'）');
      }
     }
    }
    lastNotice='依規則 (13.9) 城鎮手榴彈結算：'+notes.join('；')+'。';
    G.note(s,lastNotice);
   });
   render();
  });
  break;
 }
 case 'tableUrbanSmoke':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const targets=URB.legalGrenadeOrPyroTargets(s,u,true);
  if(!targets.length)return tell('目前位置沒有合法煙霧投擲區域（13.9）。');
  const body='<p class="hint">依規則 (13.9.1–13.9.3) 選擇投擲煙霧的區域（街道煙霧阻擋所有高度穿街視線；建築煙霧僅留在該區且阻擋區內向外視線；牌上有煙霧即可依 13.2.2 進入敵占建築！）：</p>'+
   targets.map((t,i)=>button('chooseUrbanSmoke',t.label,'primary wide',u.id+'|'+i)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseUrbanSmoke','城鎮投擲煙霧／白磷（13.9）',body);
  break;
 }
 case 'chooseUrbanSmoke':{
  const URB=window.FOF_URBAN,[uid,idxStr]=v.split('|'),idx=Number(idxStr);
  const u=s.units.find(x=>x.id===uid);
  close();
  if(!URB||!u||s.phase!=='orders')break;
  const tgt=URB.legalGrenadeOrPyroTargets(s,u,true)[idx];
  if(!tgt)break;
  runWithCommandCost(u,'向 '+tgt.label+' 投擲煙霧（13.9）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    tgt.cell.urban.sectorSmoke=tgt.cell.urban.sectorSmoke||{};
    tgt.cell.urban.sectorSmoke[URB.zoneKey(tgt.zone,URB.isStreetZone(tgt.zone)?0:tgt.level)]='煙霧';
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    lastNotice=u.name+' 消耗 '+pool.label+' 1 點命令，依 (13.9.1–13.9.3) 向 '+tgt.label+' 投擲煙霧（阻斷該區向外視線'+(URB.isStreetZone(tgt.zone)?'及全高度穿街視線':'')+'）！';
    G.note(s,lastNotice);
   });
   render();
  });
  break;
 }
 case 'tableUrbanFlame':{
  const URB=window.FOF_URBAN,u=s.units.find(x=>x.id===v);
  if(!URB||!u||s.phase!=='orders')break;
  const c=G.at(s,u);if(!URB.isUrban(c))break;
  URB.ensureUnitZone(c,u);
  if(URB.isBuildingZone(u.urbanZone))return tell('依規則 (7.14)，不能從建築內部使用火焰噴射器！');
  const bZone=Object.keys(URB.specOf(c).zones).find(z=>URB.isBuildingZone(z)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty&&e.urbanZone===z));
  if(!bZone)return tell('依規則 (13.1)，街道與庭院不能成為火焰噴射器目標，僅能針對有敵軍的建築區域發動！');
  runWithCommandCost(u,'對 '+URB.zoneLabel(c,bZone,0)+' 發動火焰噴射器攻堅（13.1 / 7.14）',pool=>{
   edit(()=>{
    deductPool(pool.id,1);
    const ammoMsg=consumeAmmo(u,1);
    c.urban.flameTargetZone=bZone;
    lastNotice=u.name+' 消耗 '+pool.label+' 1 點命令，依 (13.1 / 7.14) 自外部向 '+G.nameAt(c)+'「'+URB.zoneLabel(c,bZone,0)+'」噴射火焰（戰鬥階段自動命中該建築區敵軍）！'+ammoMsg;
    G.note(s,lastNotice);
   });
   render();
  });
  break;
 }
 case 'vehUrbanStreet':{
  const URB=window.FOF_URBAN,AT=window.FOF_AT,u=s.units.find(x=>x.id===v);
  if(!URB||!AT||!u||s.phase!=='vehicles')break;
  const c=G.at(s,u);if(!URB.isUrban(c))break;
  URB.ensureUnitZone(c,u,'S');
  const curZ=URB.isStreetZone(u.urbanZone)?u.urbanZone:'S';
  const adjStreets=URB.DIRS[curZ].adj;
  const body='<p class="hint">依規則 (13.2.2)，地面車輛只能進入或穿越街道區域，且於同牌街道間移動時須<b>分別結算起點街道與終點街道的火力量（即使來自同一來源）與反應射擊</b>：</p>'+
   adjStreets.map(st=>button('chooseVehUrbanStreet','駛往 '+G.nameAt(c)+'・'+URB.zoneLabel(c,st,0),'primary wide',u.id+'|'+st)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseVehUrbanStreet','車輛牌內街道移動（13.2.2）',body);
  break;
 }
 case 'chooseVehUrbanStreet':{
  const URB=window.FOF_URBAN,AT=window.FOF_AT,[uid,st]=v.split('|');
  const u=s.units.find(x=>x.id===uid),c=u&&G.at(s,u);
  close();
  if(!URB||!AT||!u||!URB.isUrban(c)||!URB.isStreetZone(st)||s.phase!=='vehicles')break;
  edit(()=>{
   const notes=[];
   const oldLabel=URB.zoneLabel(c,u.urbanZone||'S',0);
   // 13.2.2 Resolve start street VOF AND destination street VOF separately (even if same VOF!), plus Reaction Fire!
   const startMsg=AT.resolveVofAgainstVehicle(s,u,false);if(startMsg)notes.push('起點街道：'+startMsg);
   if(!u.casualty&&s.units.includes(u)){
    u.urbanZone=st;u.urbanLevel=0;u.atMoved=true;u.atActedThisPhase=true;
    for(const r of AT.passengers(s,u)){r.urbanZone=st;r.urbanLevel=0;r.exposed=true;}
    notes.push(u.name+' 於 '+G.nameAt(c)+' 由 '+oldLabel+' 繞行至 '+URB.zoneLabel(c,st,0)+'（13.2.2）');
    const destMsg=AT.resolveVofAgainstVehicle(s,u,true);if(destMsg)notes.push('終點街道：'+destMsg);
    if(!u.casualty&&s.units.includes(u))notes.push(...AT.triggerReactionFire(s,u,true));
   }
   if(u.casualty||!s.units.includes(u)){
    selected=null;mode='';
    const eLog=AT.runEnemyImpulse(s);if(eLog)notes.push(eLog);
    s.atTurnSide='friendly';
   }
   G.updateActivityLevel?.(s);
   lastNotice=notes.join('；');
   G.note(s,lastNotice);
  });
  render();
  break;
 }
 case 'tableUrge':{
  const u=s.units.find(x=>x.id===v);
  const urge=s.canUrge;
  if(!u||!urge||urge.unitId!==u.id||s.phase!=='orders')break;
  const urgeKind=urge.kind==='rally'?'urgeRally':'';
  runWithCommandCost(u,'督促重試「'+urge.label+'」（4.2.1b）',pool=>{
   edit(()=>{
    s.canUrge=null; // 4.2.1b Maximum ONCE per failed attempt!
    deductPool(pool.id,1);
    const card=G.draw(s,1,'督促重試 '+u.name+'・'+urge.label+'（4.2.1b）')[0];
    const uc=G.at(s,u),tc=urge.targetPos?G.at(s,readPos(urge.targetPos)):uc;
    let msg='';
    if(urge.kind==='cover'){
     if(card?.cover&&uc){
      const foundTxt=resolveDiscoveredCover(uc,u);
      msg='抽中 Cover 圖示，成功找到'+foundTxt+'並標為暴露！';
     }else msg='未出現 Cover 圖示，督促仍未成功。';
    }else if(urge.kind==='rally'){
     if(card?.rally){u.pinned=false;msg='抽中 Rally 圖示，成功移除受壓制標記！';}
     else msg='未出現 Rally 圖示，仍維持受壓制。';
    }else if(urge.kind==='flipNormal'){
     if(card?.rally){
      delete u.namedFireTeam;
      if(window.FOF_US_FACES?.reverseOf?.[u.art])u.art=window.FOF_US_FACES.reverseOf[u.art];
      u.name=u.name.replace(/（具名火力組）$/,'');
      msg='抽中 Rally 圖示，成功重整翻回正常面！';
     }else msg='未出現 Rally 圖示，維持具名火力組面。';
    }else if(urge.kind==='convertLat'&&urge.mapNext){
     if(card?.rally){
      u.latType=urge.mapNext.to;u.art=urge.mapNext.art;u.experience=urge.mapNext.exp;
      u.name=u.name.replace(/（(?:癱瘓組|擔架組|火力組|突擊組)）$/,'').replace(/^(?:重編|分遣)?(?:癱瘓組|擔架組|火力組|突擊組)$/,'通用小組')+'（'+urge.mapNext.label+'）';
      msg='抽中 Rally 圖示，成功轉換為「'+urge.mapNext.label+'」！';
     }else msg='未出現 Rally 圖示，轉換未成功。';
    }else if(urge.kind==='reconstituteSquad'){
     const deadSq=s.units.find(d=>d.id===urge.deadSqId&&d.casualty);
     const maxSt=((s.company||[]).find(m=>m.id===deadSq?.rosterId)?.max)||deadSq?.max||3;
     const teams=uc?G.unitsAt(s,uc).filter(t=>t.side==='friendly'&&!t.casualty&&!t.pinned&&(latKind(t)==='fire'||latKind(t)==='assault')).slice(0,maxSt):[];
     if(card?.rally&&deadSq&&teams.length>=2){
      const ranks=teams.map(t=>latKind(t)==='assault'?'line':'green');
      const removeIds=new Set(teams.map(t=>t.id));
      s.units=s.units.filter(x=>!removeIds.has(x.id));
      deadSq.casualty=false;deadSq.steps=teams.length;deadSq.x=uc.x;deadSq.y=uc.y;deadSq.pinned=false;deadSq.exposed=false;
      delete deadSq.latType;delete deadSq.namedFireTeam;
      deadSq.name=deadSq.name.replace(/（.*）$/,'');
      deadSq.experience=campaigns.composite(ranks);
      selected=deadSq.id;
      msg='抽中 Rally 圖示，成功重組「'+deadSq.name+'」！';
     }else msg='未出現 Rally 圖示，重組班未成功。';
    }else if(urge.kind==='spot'&&tc){
     if(isSpotCard(card)){
      tc.marks=tc.marks.filter(m=>m!=='未發現');
      G.syncVofAndPdf?.(s);
      G.updateActivityLevel?.(s);
      msg='抽中準星圖示，成功發現 '+G.nameAt(tc)+' 的敵軍（合格友軍依 6.1.1 自動接戰）！';
     }else msg=isJamCard(card)?'抽到卡彈圖示（依 2.8.2 / 8.5 不代表成功），仍未發現敵軍。':'未出現準星圖示，仍未發現敵軍。';
    }else if(urge.kind==='concFire'&&tc){
     if(canWeaponJam(u)&&isJamCard(card)){
      u.name=u.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
      u.condition=[u.condition,'彈藥耗盡'].filter(Boolean).join('・');
      msg='抽中卡彈牌（7.12），降轉為通用火力組！';
     }else if(isSpotCard(card)){
      const ammoMsg=consumeAmmo(u,1);
      tc.marks.push('集中火力');
      msg='抽中準星圖示，於 '+G.nameAt(tc)+' 放置「集中火力（−1）」！'+ammoMsg;
     }else msg='未出現準星圖示，集中火力仍未成功。';
    }else if(urge.kind==='grenade'&&tc){
     if(card?.grenade){
      tc.marks=tc.marks.filter(m=>m!=='榴彈未命中');
      tc.marks.push('友軍榴彈 −4');
      msg='抽中榴彈圖示，轉為成功命中並放置「友軍榴彈 −4」！';
     }else msg='未出現榴彈圖示，仍維持榴彈未命中。';
    }else if(urge.kind==='demo'&&tc){
     if(card?.grenade){
      tc.marks=tc.marks.filter(m=>m!=='爆破未命中');
      if(!tc.marks.includes('爆破攻擊'))tc.marks.push('爆破攻擊');
      msg='抽中榴彈圖示，爆破裝藥成功命中！';
     }else msg='未出現榴彈圖示，仍維持爆破未命中。';
    }else if(urge.kind==='fireMission'&&tc){
     if(card?.short){
      if(!tc.marks.includes('待發 −4'))tc.marks.push('待發 −4');
      msg='抽中落短彈 Short（7.16.4），放置待發 −4！';
     }else if(card?.bursts>0){
      if(!tc.marks.includes('待發 −4'))tc.marks.push('待發 −4');
      msg='抽中爆炸圖示，於 '+G.nameAt(tc)+' 成功放置「待發 −4」！';
     }else msg='未出現爆炸圖示，呼叫火力仍未成功。';
    }else if(urge.kind==='infiltrate'){
     if(card?.infiltrate){u.exposed=false;msg='抽中滲透圖示，改判滲透成功並移除暴露標記！';}
     else msg='未出現滲透圖示，維持暴露狀態。';
    }
    G.note(s,'消耗 '+pool.label+' 1 點命令執行「督促（4.2.1b）」對 '+u.name+' 再抽 1 張行動牌：'+msg);
   });
   render();
  },{hqInitiated:true,actionKind:urgeKind});
  break;
 }
 case 'tablePlatoonMove':case 'tablePlatoonInfiltrate':{
  const hq=s.units.find(x=>x.id===v);
  if(!hq||hq.pinned||isNamedFireTeamFace(hq)||s.phase!=='orders')break;
  const isInf=a==='tablePlatoonInfiltrate';
  const uc=G.at(s,hq),plt=unitPlatoon(hq);
  const AT=window.FOF_AT;
  const movers=G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!x.exposed&&!latKind(x)&&!FOF_COUNTERS.isVehicle(s,x)&&!AT?.isImmobileGun(s,x)&&unitPlatoon(x)===plt&&(x.id===hq.id||inComms(hq,x))&&(!isInf||(!hasHeavyVofOrTripod(x)&&attemptDrawCount(2,expDrawMod(x))>0)));
  if(!movers.length)return tell(isInf?'本牌目前沒有未暴露且可滲透的本排正常狀態單位（4.2.2d）。':'本牌目前沒有未暴露的本排正常狀態單位可執行全排移動（4.2.2b）。');
  const refMover=movers[0];
  const cands=s.map.filter(c=>canMoveToCell(refMover,c)&&(!isInf||(c.y>0&&(cellHasEnemyVof(uc)||cellHasEnemyVof(c)))));
  if(!cands.length)return tell(isInf?'相鄰合法牌與本牌均無火力量標記，無須／不可執行全排滲透（4.2.2d）。':'目前沒有可全排移動的相鄰合法地形牌（4.2.2b）。');
  const actName=isInf?'choosePlatoonInfiltrate':'choosePlatoonMove';
  const body='<p class="hint">依規則 ('+(isInf?'4.2.2d 全排滲透':'4.2.2b 全排移動')+')，消耗排指揮部 <b>2 點命令</b>，帶領同牌、未暴露且保持通訊的本排正常狀態單位（'+movers.map(m=>esc(m.name)).join('、')+'）一併前往同一張相鄰牌'+(isInf?'（各單位依自身經驗分別抽牌・4.2 註 2）':'')+'：</p>'+
   cands.map(c=>button(actName,'前往 '+G.nameAt(c)+'（'+(c.faceDown?'未揭開':G.terrain(c.t)?.name||'地形')+'）','primary wide',hq.id+'|'+c.x+','+c.y)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog(actName,isInf?'選擇全排滲透目的地（4.2.2d）':'選擇全排移動目的地（4.2.2b）',body);
  break;
 }
 case 'choosePlatoonMove':case 'choosePlatoonInfiltrate':{
  const [hid,pos]=v.split('|'),hq=s.units.find(x=>x.id===hid),tc=G.at(s,readPos(pos));
  const isInf=a==='choosePlatoonInfiltrate';
  close();
  if(!hq||!tc||s.phase!=='orders')break;
  const plt=unitPlatoon(hq),fromCell=G.at(s,hq),AT=window.FOF_AT;
  const members=G.unitsAt(s,fromCell).filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!x.exposed&&!latKind(x)&&!FOF_COUNTERS.isVehicle(s,x)&&!AT?.isImmobileGun(s,x)&&unitPlatoon(x)===plt&&(x.id===hq.id||inComms(hq,x))&&canMoveToCell(x,tc)&&(!isInf||(!hasHeavyVofOrTripod(x)&&attemptDrawCount(2,expDrawMod(x))>0)));
  if(!members.length)break;
  runWithCommandCost(hq,(isInf?'全排滲透至 ':'全排移至 ')+G.nameAt(tc)+'（'+(isInf?'4.2.2d':'4.2.2b')+'）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,2);
    const enemyInDestCover=G.livingUnitsAt(s,tc,'enemy').some(e=>e.covered&&!e.upperStory);
    const destHasCover=tc.y>0&&!enemyInDestCover&&tc.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|^殘骸/.test(m));
    const notes=[];
    for(const m of members){
     if(tc.y>0&&(G.infantryStepsAt(s,tc,m.side)+(m.steps||1))>16)continue;
     const protectedTrench=Boolean(m.covered&&fromCell?.marks.some(mk=>/戰壕|掩體|碉堡/.test(mk))&&tc.marks.some(mk=>/戰壕|掩體|碉堡/.test(mk)));
     let expFlag=!(fromCell?.y===0&&tc.y===0)&&!protectedTrench;
     if(isInf){
      const n=attemptDrawCount(2,expDrawMod(m));
      const cards=G.draw(s,n,'全排滲透 '+m.name+'（4.2.2d）');
      if(cards.some(x=>x.infiltrate))expFlag=false;
     }
     recordPatrol(m,{x:m.x,y:m.y},{x:tc.x,y:tc.y});
     M.onMove(s,m,{x:tc.x,y:tc.y});
     m.x=tc.x;m.y=tc.y;m.covered=destHasCover;delete m.urbanZone;delete m.urbanLevel;delete m.upperStory;
     if(expFlag)m.exposed=true;
     checkMineEntry(m,tc);
     notes.push(m.name+(isInf?(expFlag?'（滲透失敗轉一般移動暴露）':'（滲透成功不暴露）'):''));
    }
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    G.updateActivityLevel?.(s);
    G.note(s,hq.name+' 消耗 '+pool.label+' 2 點命令執行「'+(isInf?'全排滲透（4.2.2d）':'全排移動（4.2.2b）')+'」移往 '+G.nameAt(tc)+'：'+notes.join('、')+'。');
   });
   focus=tc;mode='';render();
  },{cost:2,platoonOnly:true});
  break;
 }
 case 'tableInfiltrate':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.pinned||u.exposed||hasHeavyVofOrTripod(u)||window.FOF_AT?.isImmobileGun(s,u)||s.phase!=='orders')break;
  const rawN=attemptDrawCount(2,expDrawMod(u));
  if(rawN<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試滲透！');
  const uc=G.at(s,u);
  const cands=s.map.filter(c=>c.y>0&&canMoveToCell(u,c)&&(cellHasEnemyVof(uc)||cellHasEnemyVof(c)));
  if(!cands.length)return tell('依規則 (4.2.2c)，起始牌或目的牌至少須有一張具火力量標記才可嘗試滲透。');
  const body='<p class="hint">依規則 (4.2.2c)，選擇 <b>'+esc(u.name)+'</b> 要嘗試滲透進入的相鄰地形牌（抽 '+rawN+' 張找滲透圖示；成功則移入且<b>不標記暴露</b>，失敗則改為一般移動並標記暴露）：</p>'+
   cands.map(c=>button('chooseInfiltrate','滲透至 '+G.nameAt(c)+'（'+(c.faceDown?'未揭開':G.terrain(c.t)?.name||'地形')+'）','primary wide',u.id+'|'+c.x+','+c.y)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseInfiltrate','嘗試滲透至相鄰牌（4.2.2c）',body);
  break;
 }
 case 'chooseInfiltrate':{
  const [uid,pos]=v.split('|'),u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos));
  close();
  if(!u||!tc||!canMoveToCell(u,tc)||s.phase!=='orders')break;
  const rawN=attemptDrawCount(2,expDrawMod(u));
  if(rawN<=0)break;
  runWithCommandCost(u,'嘗試滲透至 '+G.nameAt(tc)+'（4.2.2c）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const n=rawN+consumeSkillBonusDraws();
    const cards=G.draw(s,n,'嘗試滲透 '+u.name+' → '+G.nameAt(tc)+'（4.2.2c）');
    const ok=cards.some(x=>x.infiltrate);
    const fromCoord=G.nameAt(u);
    const destHasCover=tc.y>0&&tc.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|^殘骸/.test(m));
    recordPatrol(u,{x:u.x,y:u.y},{x:tc.x,y:tc.y});
    M.onMove(s,u,{x:tc.x,y:tc.y});
    u.x=tc.x;u.y=tc.y;u.covered=destHasCover;delete u.urbanZone;delete u.urbanLevel;
    if(!ok){
     u.exposed=true;
     s.canUrge={unitId:u.id,kind:'infiltrate',targetPos:tc.x+','+tc.y,label:'滲透至 '+G.nameAt(tc)};
    }
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    const mineNote=checkMineEntry(u,tc);
    G.updateActivityLevel?.(s);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令自 '+fromCoord+' 嘗試滲透至 '+G.nameAt(tc)+'（4.2.2c，抽 '+n+' 張）：'+(ok?'出現滲透圖示，成功潛入且不標記暴露！':'未出現滲透圖示，改執行一般移動並標為暴露（可宣告督促 4.2.1b）。')+mineNote);
   });
   focus=tc;mode='';render();
  });
  break;
 }
 case 'tableIntraCover':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||window.FOF_URBAN?.isUrban(c)||s.phase!=='orders')break;
  const blk=unitBlockReason(u,'intraCover');
  if(blk)return tell(blk);
  if(!c.marks.some(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|塔樓|^殘骸/.test(m)))return tell('本牌目前尚無既有掩蔽標記可供進出（4.2.2f / 5.1.1）。');
  if(!u.covered){
   // 5.3 Single-side occupancy & 5.3.2–5.3.4 strict printed step capacity check!
   const groundCovers=c.marks.filter(m=>/掩蔽|散兵坑|戰壕|掩體|碉堡|洞穴|輕型建築|堅固建築|^殘骸/.test(m)&&!/上層掩蔽|塔樓/.test(m));
   const enemyOccupying=G.livingUnitsAt(s,c,'enemy').some(e=>e.covered&&!e.upperStory);
   if(enemyOccupying&&groundCovers.length<=1)return tell('依規則 (5.3)，同一掩蔽標記在同一時間只能由一方單位佔據（目前為敵軍佔據）！');
   if(groundCovers.length===1&&/掩體|碉堡|洞穴/.test(groundCovers[0])){
    const cap=/碉堡/.test(groundCovers[0])?2:/洞穴/.test(groundCovers[0])?3:4;
    const curSteps=G.livingUnitsAt(s,c,'friendly').filter(x=>x.covered&&!x.upperStory).reduce((sum,x)=>sum+(x.steps||1),0);
    if((curSteps+(u.steps||1))>cap)return tell('依規則 (5.3.2–5.3.4)，「'+groundCovers[0]+'」兵力容量上限為 '+cap+' 階（目前已有 '+curSteps+' 階）！');
   }
  }
  // 5.1.1 Bullet 4: Moving between multiple Trenches, Bunkers, or Pillboxes on the SAME card does NOT mark Exposed!
  const trenchWorks=c.marks.reduce((cnt,m)=>cnt+(/戰壕|掩體|碉堡/.test(m)?Number(/×\s*(\d+)/.exec(m)?.[1]||1):0),0);
  const switchTrench=Boolean(u.covered&&!u.upperStory&&trenchWorks>=2);
  runWithCommandCost(u,(switchTrench?'於同牌戰壕／掩體／碉堡間轉移':u.covered?'離開掩蔽':'進入既有掩蔽')+'（牌內移動・4.2.2f / 5.1.1）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if(switchTrench){
     u.covered=true;
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令執行「牌內移動（5.1.1）」，於 '+G.nameAt(c)+' 多個戰壕／掩體／碉堡間轉移，不標記暴露！');
    }else{
     u.covered=!u.covered;
     delete u.upperStory;
     u.exposed=true;
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令執行「牌內移動（4.2.2f / 5.1.1）」，於 '+G.nameAt(c)+(u.covered?' 進入既有掩蔽標記下':' 離開掩蔽至掩蔽外區域')+'並標為暴露！');
    }
   });
   render();
  },{actionKind:'intraCover'});
  break;
 }
 case 'tableEnterUpper':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||window.FOF_URBAN?.isUrban(c)||s.phase!=='orders')break;
  const blk=unitBlockReason(u,'intraCover');
  if(blk)return tell(blk);
  const hasTower=c.marks.some(m=>/教堂塔樓|塔樓/.test(m));
  const hasUpper=c.marks.some(m=>/上層掩蔽/.test(m));
  if(!hasTower&&!hasUpper)return tell('本牌尚無上層掩蔽或教堂塔樓標記（5.2.2B / 5.3.3）。');
  const useTower=hasTower&&!hasUpper;
  if(useTower){
   const towerSteps=G.livingUnitsAt(s,c,'friendly').filter(x=>x.id!==u.id&&x.upperStory==='tower').reduce((sum,x)=>sum+(x.steps||1),0);
   if((towerSteps+(u.steps||1))>1)return tell('依規則 (5.2.2B / 5.3.3)，教堂塔樓觀測哨（OP）容量嚴格限制為 1 階兵力！');
  }
  if(G.livingUnitsAt(s,c,'enemy').some(e=>Boolean(e.upperStory)))return tell('依規則 (5.3)，上層掩蔽目前已被敵軍佔據，同一掩蔽只能容納一方單位！');
  runWithCommandCost(u,'移入'+(useTower?'教堂塔樓 OP':'上層掩蔽')+'（5.2.2B）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    u.covered=true;
    u.upperStory=useTower?'tower':'upper';
    u.exposed=true;
    window.FOF_TERRAIN_VISIBILITY?.refresh(s); // 5.2.2B +1 elevation may reveal face-down terrain cards!
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2f / 5.2.2B) 移入 '+G.nameAt(c)+' 的'+(useTower?'「教堂塔樓 +3（OP，容量 1 階）」':'「上層掩蔽」')+'（高度 +1 層，視線優勢為雙向）並標為暴露！');
   });
   render();
  },{actionKind:'intraCover'});
  break;
 }
 case 'tableIntraInfiltrate':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||window.FOF_URBAN?.isUrban(c)||u.pinned||u.exposed||hasHeavyVofOrTripod(u)||window.FOF_AT?.isImmobileGun(s,u)||s.phase!=='orders')break;
  const blk=unitBlockReason(u,'intraInfiltrate');
  if(blk)return tell(blk);
  // 5.1.4 Intra-Card Infiltrate requires a VOF marker on the card!
  if(!cellHasEnemyVof(c))return tell('依規則 (4.2.2g / 5.1.4)，牌內滲透要求該牌必須具有火力量標記！');
  const rawN=attemptDrawCount(2,expDrawMod(u));
  if(rawN<=0)return tell('依規則 (4.2 澄清)，經驗修正後抽牌數降至 0 張，不可嘗試牌內滲透！');
  runWithCommandCost(u,'嘗試牌內滲透（4.2.2g / 5.1.4）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const n=rawN+consumeSkillBonusDraws();
    const cards=G.draw(s,n,'嘗試牌內滲透 '+u.name+'（4.2.2g / 5.1.4）');
    const ok=cards.some(x=>x.infiltrate);
    u.covered=!u.covered;
    if(!u.covered)delete u.upperStory;
    if(!ok){
     u.exposed=true;
     s.canUrge={unitId:u.id,kind:'infiltrate',label:'牌內滲透'};
    }
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令於 '+G.nameAt(c)+' 執行「嘗試牌內滲透（4.2.2g / 5.1.4，抽 '+n+' 張）」'+(u.covered?'進入掩蔽':'離開掩蔽')+'：'+(ok?'成功不標記暴露！':'未出現滲透圖示，改為一般牌內移動並標記暴露（可宣告督促 4.2.1b）。'));
   });
   render();
  });
  break;
 }
 case 'tablePickupCasualty':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||u.pinned||latKind(u)==='paralyzed'||u.carriedAmmo||s.phase!=='orders')break;
  const availCap=unitCarryCapacity(u)-Number(u.carryingCasualties||0);
  const casList=G.unitsAt(s,c).filter(x=>x.side==='friendly'&&x.casualty&&!x.vehicleLoss&&!x.evacuated);
  if(availCap<=0||!casList.length)break;
  runWithCommandCost(u,'拾取本牌友軍傷亡人員（4.2.2h / 5.1.6B）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    let left=availCap,picked=0;
    for(const cas of casList){
     if(left<=0)break;
     const st=Math.max(1,cas.steps||1);
     const take=Math.min(left,st);
     picked+=take;left-=take;
     if(take>=st)s.units=s.units.filter(x=>x.id!==cas.id);
     else cas.steps=st-take;
    }
    u.carryingCasualties=Number(u.carryingCasualties||0)+picked;
    u.exposed=true; // 5.1.6B Picking up items/casualties marks unit Exposed!
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 5.1.6B) 拾取 '+picked+' 階友軍傷亡人員（目前攜帶 '+u.carryingCasualties+'/'+unitCarryCapacity(u)+' 階）並標為暴露！');
   });
   render();
  });
  break;
 }
 case 'tableDropLoad':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||s.outcome)break;
  if(!(Number(u.carryingCasualties||0)>0||u.carrying||u.carriedAmmo))break;
  edit(()=>{
   const dropped=dropUnitLoadOnCell(u,c);
   G.note(s,u.name+' 依規則 (5.1.6B) 免費（0 點命令）於 '+G.nameAt(c)+' 放下「'+dropped+'」，不標記暴露'+(c.marks.includes('傷亡收集點')||c.y===0?'（傷亡人員已置於後送點，將於清理階段依 5.1.7 自動撤離後送！）':'')+'。');
  });
  render();
  break;
 }
 case 'tablePickupComms':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||u.pinned||!c.marks.includes('遺落通信機')||s.phase!=='orders')break;
  runWithCommandCost(u,'拾取遺落通信機（4.2.2h）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    c.marks=c.marks.filter(m=>m!=='遺落通信機');
    delete u.commsLost;u.radio=true;u.exposed=true;
    if(isCoHq(u))s.coCommsLost=false;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.2h / 4.3.4 / 4.3.5) 拾取本牌遺落的通信器材並標為暴露！');
   });
   render();
  });
  break;
 }
 case 'tableCreateRunner':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.pinned||totalRunnersInPlay()>=2||s.phase!=='orders')break;
  runWithCommandCost(u,'編組傳令兵（4.2.1f / 4.3.2）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    if((u.steps||1)<=1){
     if(isGenericLat(u)){
      s.units=s.units.filter(x=>x.id!==u.id);
     }else{
      u.steps=0;u.casualty=true;u.evacuated=true;
     }
     selected=null;
    }else{
     u.steps-=1;
    }
    s.coRunners=Math.min(2,(s.coRunners||0)+1);
    G.note(s,'連指揮部消耗 '+pool.label+' 1 點命令，依 (4.2.1f / 4.3.2) 自 '+u.name+' 撥出 1 階兵力編組一般等級傳令兵，置入連指揮部裝備格（目前可用傳令兵：'+s.coRunners+'，全場上限 2）！');
   });
   render();
  },{coOnly:true,hqInitiated:true});
  break;
 }
 case 'tableDispatchRunner':{
  const co=s.units.find(x=>x.id===v);
  if(!co||!isCoHq(co)||isNamedFireTeamFace(co)||(s.coRunners||0)<1||s.phase!=='orders')break;
  const subs=friendlyHqs().filter(sub=>hqTier(sub)>=2&&!isNamedFireTeamFace(sub));
  if(!subs.length)return tell('目前場上沒有可派遣傳令兵前往的排指揮部或連部幕僚（4.2.1g）。');
  const body='<p class="hint">依規則 (4.2.1g / 4.3.2)，選擇要將連指揮部裝備格內的傳令兵派往哪個排指揮部或幕僚所在牌（放置後標記暴露；若撐過戰鬥階段未被命中或壓制，下回合自動啟動該下屬並返回連部格）：</p>'+
   subs.map(sub=>button('chooseDispatchRunner','派往 '+sub.name+'（'+G.nameAt(sub)+'）','primary wide',co.id+'|'+sub.id)).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseDispatchRunner','派遣傳令兵（4.2.1g / 4.3.2）',body);
  break;
 }
 case 'chooseDispatchRunner':{
  const [cid,sid]=v.split('|'),co=s.units.find(x=>x.id===cid),sub=s.units.find(x=>x.id===sid);
  close();
  if(!co||!sub||(s.coRunners||0)<1||s.phase!=='orders')break;
  runWithCommandCost(co,'派遣傳令兵至 '+sub.name+'（4.2.1g）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    s.coRunners=Math.max(0,(s.coRunners||0)-1);
    const rid='runner'+(++s.serial);
    const rn=G.piece(rid,'傳令兵','RUN',1,sub.x,sub.y,'friendly','fire');
    rn.isRunner=true;rn.runnerTargetHqId=sub.id;rn.experience='line';rn.exposed=true;rn.covered=Boolean(sub.covered);
    s.units.push(rn);
    G.note(s,co.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1g / 4.3.2) 派遣傳令兵至 '+G.nameAt(sub)+'（'+sub.name+' 旁）並標記暴露（下回合指揮階段自動啟動該下屬）！');
   });
   render();
  },{coOnly:true,hqInitiated:true});
  break;
 }
 case 'tableDisbandRunner':{
  if(s.phase!=='orders')break;
  if(v.startsWith('box|')){
   const recvId=v.slice(4),recv=s.units.find(x=>x.id===recvId);
   const coHere=recv&&s.units.find(c=>isCoHq(c)&&!c.casualty&&!isNamedFireTeamFace(c)&&c.x===recv.x&&c.y===recv.y&&Boolean(c.covered)===Boolean(recv.covered));
   if(!recv||!coHere||(s.coRunners||0)<1||recv.pinned||latKind(recv))break;
   const rMax=((s.company||[]).find(m=>m.id===recv.rosterId)?.max)||recv.max||3;
   if((recv.steps||1)>=rMax)break;
   runWithCommandCost(coHere,'解編連部格傳令兵併入 '+recv.name+'（4.2.1h）',pool=>{
    edit(()=>{
     delete s.canUrge;
     deductPool(pool.id,1);
     s.coRunners=Math.max(0,(s.coRunners||0)-1);
     const curRanks=Array.from({length:recv.steps||1},()=>recv.experience||'line');
     curRanks.push('line');
     recv.steps=(recv.steps||1)+1;
     recv.experience=campaigns.composite(curRanks);
     selected=recv.id;
     G.note(s,coHere.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1h / 4.3.2) 解編連指揮部裝備格內的傳令兵，將 1 階一般等級兵力併入同區域之「'+recv.name+'」（現為 '+recv.steps+' 階）！');
    });
    render();
   },{coOnly:true,hqInitiated:true});
   break;
  }
  const rn=s.units.find(x=>x.id===v),uc=rn&&G.at(s,rn);
  const coHere=rn&&!rn.pinned&&s.units.find(c=>isCoHq(c)&&!c.casualty&&c.x===rn.x&&c.y===rn.y&&Boolean(c.covered)===Boolean(rn.covered));
  const recv=coHere&&uc?G.unitsAt(s,uc).find(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!latKind(x)&&x.id!==rn.id&&x.id!==coHere.id&&Boolean(x.covered)===Boolean(coHere.covered)&&((x.steps||1)<(((s.company||[]).find(m=>m.id===x.rosterId)?.max)||x.max||3))):null;
  if(!rn||!coHere||!recv)break;
  runWithCommandCost(rn,'解編傳令兵併入 '+recv.name+'（4.2.1h）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const curRanks=Array.from({length:recv.steps||1},()=>recv.experience||'line');
    curRanks.push('line');
    recv.steps=(recv.steps||1)+1;
    recv.experience=campaigns.composite(curRanks);
    s.units=s.units.filter(x=>x.id!==rn.id);
    selected=recv.id;
    G.note(s,coHere.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1h / 4.3.2) 解編傳令兵，將 1 階一般等級兵力併入同區域之「'+recv.name+'」（現為 '+recv.steps+' 階）！');
   });
   render();
  },{coOnly:true,hqInitiated:true});
  break;
 }
 case 'tableRepairWire':{
  const u=s.units.find(x=>x.id===v),c=u&&G.at(s,u);
  if(!u||!c||u.pinned||latKind(u)||!c.marks.includes('電話線（斷線）')||s.phase!=='orders')break;
  const wireOpts=s.activeCmd==='general'?{}:{filterHq:hq=>hq.x===u.x&&hq.y===u.y};
  runWithCommandCost(u,'修復被切斷的電話線（4.2.1k）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    c.marks=c.marks.map(m=>m==='電話線（斷線）'?'電話線':m);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1k / 4.3.4) 將 '+G.nameAt(c)+' 的切斷電話線修復翻回正常面！');
   });
   render();
  },wireOpts);
  break;
 }
 case 'tableSwitchNet':{
  const u=s.units.find(x=>x.id===v);
  const uLk=latKind(u);
  if(!u||(uLk&&uLk!=='named-fire')||s.phase!=='orders')break;
  runWithCommandCost(u,'將無線電／電話切換至另一通訊網（4.2.1j）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const switchedCoNet=Boolean(s.coCommsLost&&!isCoHq(u)&&!u.commsLost);
    delete u.commsLost;
    if(isCoHq(u)||switchedCoNet)s.coCommsLost=false;
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1j / 4.3.4 / 4.3.5) 將同種類無線電／電話切換至所需通訊網'+(switchedCoNet?'（替換損毀之連／營戰術網器材，恢復全連指揮通訊）':'，恢復指揮通訊')+'！');
   });
   render();
  });
  break;
 }
 case 'tableDesignateTcm':{
  const [uid,kind]=v.split('|'),u=s.units.find(x=>x.id===uid),c=u&&G.at(s,u);
  if(!u||!c||u.y===0||isNamedFireTeamFace(u)||s.phase!=='orders')break;
  const mark=kind==='trp'?'校射目標':'傷亡收集點';
  runWithCommandCost(u,'指定新戰術管制點「'+mark+'」（4.2.1l）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    // 5.1.7 & 7.16.5 Only ONE CCP / TRP may exist on the map at any time; designating a new one relocates it!
    for(const mc of s.map)mc.marks=mc.marks.filter(m=>m!==mark);
    c.marks.push(mark);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，依 (4.2.1l / 5.1.7) 於自身所在牌 '+G.nameAt(c)+' 指定新戰術管制點「'+mark+'」（場上僅保留唯一一處）'+(kind==='ccp'?'，傷亡人員運抵放下後於清理階段自動後送（+2 XP／階）':'，呼叫火力可額外抽 1 張（7.16.5）')+'！');
   });
   render();
  },{hqInitiated:true});
  break;
 }
 case 'tablePlatoonConcFire':{
  const hq=s.units.find(x=>x.id===v),uc=hq&&G.at(s,hq);
  if(!hq||!uc||hq.pinned||isNamedFireTeamFace(hq)||s.phase!=='orders')break;
  const plt=unitPlatoon(hq);
  const sameEnHere=!isUnspottedCell(uc)&&G.unitsAt(s,uc).some(e=>e.side==='enemy'&&!e.casualty);
  const shooters=G.unitsAt(s,uc).filter(x=>{
   if(x.side!=='friendly'||x.casualty||x.pinned||latKind(x)||unitPlatoon(x)!==plt)return false;
   if(!(x.id===hq.id||inComms(hq,x)))return false;
   if(typeof x.ammo==='number'&&x.ammo<2)return false;
   const xp=G.unitFireProfile?.(s,x);
   if(!xp?.hasBasicVof||!['S','A','A/S','H'].includes(xp.fire))return false;
   return !weaponFireBlockReason(x,uc,sameEnHere)&&attemptDrawCount(2+(isTripodMG(x)?1:0),expDrawMod(x))>0;
  });
  if(!shooters.length)return tell('本牌沒有具備足夠彈藥與 S/A/A/S/H 火力量可參與全排集中火力的本排正常單位（4.2.4c）。');
  const pdfTo=(uc?.pdfs||[]).find(p=>p.side==='friendly')?.to;
  const cands=s.map.filter(c=>c.y>0&&!isUnspottedCell(c)&&G.unitsAt(s,c).some(e=>e.side==='enemy'&&!e.casualty)&&shooters.some(sh=>{
   const sp=G.unitFireProfile?.(s,sh);
   const d=Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y));
   return sp&&d>=sp.minRange&&d<=sp.maxRange&&G.canSeeInVis(s,uc,c,sh);
  }));
  const tc=cands.find(c=>G.same(uc,c))||cands.find(c=>G.nameAt(c)===pdfTo)||cands[0];
  if(!tc)return tell('本排武器射程與視線內沒有已被發現的敵軍目標（4.2.4c）。');
  runWithCommandCost(hq,'全排嘗試集中火力攻擊 '+G.nameAt(tc)+'（4.2.4c）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,2);
    const dist=Math.max(Math.abs(tc.x-uc.x),Math.abs(tc.y-uc.y));
    if(dist>0&&!(uc.pdfs||[]).some(p=>p.side==='friendly'&&p.to===G.nameAt(tc))){
     G.setCardPdf(s,uc,'friendly',G.nameAt(tc),false);
    }
    const logs=[];
    for(const sh of shooters){
     const sp=G.unitFireProfile?.(s,sh);
     if(!sp||dist<sp.minRange||dist>sp.maxRange||!G.canSeeInVis(s,uc,tc,sh))continue;
     const n=attemptDrawCount(2+(isTripodMG(sh)?1:0),expDrawMod(sh));
     const cards=G.draw(s,n,'全排集中火力 '+sh.name+'（4.2.4c）');
     if(canWeaponJam(sh)&&cards.some(isJamCard)){
      sh.name=sh.name.replace(/（卡彈.*）$/,'')+'（卡彈轉火力組）';
      sh.condition=[sh.condition,'彈藥耗盡'].filter(Boolean).join('・');
      logs.push(sh.name+' 卡彈');continue;
     }
     const hits=cards.filter(isSpotCard).length;
     if(hits>=1){
      consumeAmmo(sh,1);
      if(hits>=2)tc.marks.push('致命集中');
      else tc.marks.push('集中火力');
      logs.push(sh.name+' 命中×'+hits);
     }else logs.push(sh.name+' 未中');
    }
    const tgtE=G.unitsAt(s,tc).find(e=>e.side==='enemy'&&!e.casualty)||null;
    emitDirectAttackMotion(shooters[0]||hq,tc,tgtE,tc.marks.includes('致命集中')?'hit':tc.marks.includes('集中火力')?'pin':'miss',false,'⚡ 全排集中火力（'+logs.join('、')+'）');
    G.note(s,hq.name+' 消耗 '+pool.label+' 2 點命令對 '+G.nameAt(tc)+' 執行「全排嘗試集中火力（4.2.4c）」：'+logs.join('、')+'！');
   });
   render();
  },{cost:2,platoonOnly:true});
  break;
 }
 case 'tablePlatoonGrenade':{
  const hq=s.units.find(x=>x.id===v),uc=hq&&G.at(s,hq);
  if(!hq||!uc||hq.pinned||isNamedFireTeamFace(hq)||isUnspottedCell(uc)||s.phase!=='orders')break;
  const plt=unitPlatoon(hq);
  const throwers=G.unitsAt(s,uc).filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!latKind(x)&&unitPlatoon(x)===plt&&(x.id===hq.id||inComms(hq,x))&&attemptDrawCount(2,expDrawMod(x))>0);
  if(!throwers.length)break;
  runWithCommandCost(hq,'全排嘗試榴彈攻擊 '+G.nameAt(uc)+'（4.2.4h）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,2);
    const logs=[];
    for(const th of throwers){
     const n=attemptDrawCount(2,expDrawMod(th));
     const cards=G.draw(s,n,'全排榴彈 '+th.name+'（4.2.4h）');
     const g=cards.filter(x=>x.grenade).length;
     if(g>=2){uc.marks.push('致命榴彈 −8');logs.push(th.name+' 致命命中');}
     else if(g===1){
      const curVal=uc.marks.find(m=>/^友軍榴彈\s*[−-](\d+)/.test(m))?Number(RegExp.$1)+4:4;
      uc.marks=uc.marks.filter(m=>!/^友軍榴彈/.test(m));
      uc.marks.push('友軍榴彈 −'+curVal);
      logs.push(th.name+' 命中');
     }else{if(!uc.marks.includes('榴彈未命中'))uc.marks.push('榴彈未命中');logs.push(th.name+' 未中');}
    }
    for(const e of G.unitsAt(s,uc).filter(x=>x.side==='enemy'&&!x.casualty&&!x.pinned)){
     const eDraws=Math.max(1,2+(e.experience==='veteran'?1:e.experience==='green'?-1:0));
     const eHits=G.draw(s,eDraws,'敵軍免費榴彈反擊 '+e.name+'（7.10.5）').filter(x=>x.grenade).length;
     if(eHits>=1){
      const ev=eHits>=2?8:4;
      if(!uc.marks.includes('敵軍榴彈 −'+ev))uc.marks.push('敵軍榴彈 −'+ev);
      logs.push(e.name+' 反擊 −'+ev);
     }
    }
    G.note(s,hq.name+' 消耗 '+pool.label+' 2 點命令於 '+G.nameAt(uc)+' 執行「全排嘗試榴彈攻擊（4.2.4h）」：'+logs.join('、')+'！');
   });
   render();
  },{cost:2,platoonOnly:true});
  break;
 }
 case 'tableCeaseFire':{
  const u=s.units.find(x=>x.id===v),uc=u&&G.at(s,u);
  if(!u||!uc||s.phase!=='orders')break;
  runWithCommandCost(u,'停止射擊（4.2.4k / 6.3.3）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    G.clearCardPdfs?.(s,uc,'friendly');
    for(const c of s.map.filter(dc=>Math.max(Math.abs(dc.x-uc.x),Math.abs(dc.y-uc.y))<=3)){
     if(!G.livingUnitsAt(s,c,'enemy').length)c.marks=c.marks.filter(m=>!/^VOF\s+[PSAH]\b/.test(m));
    }
    G.syncVofAndPdf?.(s);
    const newPdf=(uc.pdfs||[]).find(p=>p.side==='friendly')?.to;
    G.note(s,'消耗 '+pool.label+' 1 點命令向 '+G.nameAt(uc)+' 下達「停止射擊（4.2.4k）」（不受指揮鏈限制並傳達同牌全體友軍，移除無敵軍牌舊火力量與 PDF'+(newPdf?'；依 6.3.3 自動對射程與視線內優先敵軍 '+newPdf+' 重新放置主要射向與火力量':'')+'）！');
   });
   render();
  },{ignoreChain:true});
  break;
 }
 case 'tableShiftFire':{
  const u=s.units.find(x=>x.id===v),uc=u&&G.at(s,u);
  if(!u||!uc||s.phase!=='orders')break;
  if(uc.y===0)return tell('依規則 (2.5)，單位在集結區時不可射擊或轉移主要射向。');
  const sameEn=!isUnspottedCell(uc)&&G.unitsAt(s,uc).some(e=>e.side==='enemy'&&!e.casualty);
  const cardShooters=G.livingUnitsAt(s,uc,'friendly').map(fu=>({fu,prof:G.unitFireProfile?.(s,fu)})).filter(({fu,prof})=>prof&&prof.hasBasicVof&&!weaponFireBlockReason(fu,uc,sameEn)&&prof.maxRange>=1);
  const maxShiftRange=cardShooters.length?Math.max(...cardShooters.map(x=>x.prof.maxRange)):(G.unitFireProfile?.(s,u)?.maxRange||1);
  const activeIssuer=s.activeCmd&&s.activeCmd!=='general'?s.units.find(x=>x.id===s.activeCmd):u;
  const cands=s.map.filter(c=>{
   if(c.y===0||c.faceDown||G.same(uc,c)||isUnspottedCell(c))return false;
   const dx=c.x-uc.x,dy=c.y-uc.y,dist=Math.max(Math.abs(dx),Math.abs(dy));
   if((dx!==0&&dy!==0&&Math.abs(dx)!==Math.abs(dy))||dist>maxShiftRange)return false;
   const inOrdererLos=activeIssuer?canObserveCell(activeIssuer,c):canObserveCell(u,c);
   return inOrdererLos&&(cardShooters.some(({fu,prof})=>dist>=prof.minRange&&dist<=prof.maxRange&&G.canSeeInVis(s,uc,c,fu))||canObserveCell(u,c));
  });
  if(!cands.length)return tell('下令者視線與射程（最遠 '+maxShiftRange+' 格）內沒有可轉移射擊的合法地形牌（4.2.4l：可對無人牌射擊，但不可對有未發現敵軍之牌射擊）。');
  const willFormCrossfire=tc=>{
   const myDir=(Math.sign(uc.x-tc.x)+','+Math.sign(uc.y-tc.y));
   const otherDirs=G.incomingFireSummary(s,tc).hits.filter(h=>h.srcCoord!==G.nameAt(uc)).map(h=>Math.sign(h.srcCell.x-tc.x)+','+Math.sign(h.srcCell.y-tc.y));
   return new Set([myDir,...otherDirs]).size>=2;
  };
  const body='<p class="hint">依規則 (4.2.4l / 6.1)，選擇將 <b>'+G.nameAt(uc)+'</b> 牌上全體友軍主要射向（PDF 箭頭）轉移至哪張下令者視線內的地形牌（最遠 <b>'+maxShiftRange+' 格</b>；不受指揮鏈限制，亦可對無人牌壓制射擊；若與其他射向從不同角度匯聚將自動形成 <b>交叉火力 −1</b>）：</p>'+
   cands.slice(0,14).map(c=>{
    const dist=Math.max(Math.abs(c.x-uc.x),Math.abs(c.y-uc.y));
    const cross=willFormCrossfire(c);
    const tag=G.livingUnitsAt(s,c,'enemy').length?'已發現敵軍':'無人／壓制牌';
    return button('chooseShiftFire','轉移主要射向 → '+G.nameAt(c)+'（距離 '+dist+' 格・'+tag+(cross?'・⚡形成交叉火力 −1！':'')+'）',cross?'primary wide':'secondary wide',u.id+'|'+c.x+','+c.y);
   }).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('chooseShiftFire','轉移射擊與主要射向 PDF（4.2.4l）',body);
  break;
 }
 case 'chooseShiftFire':{
  const [uid,pos]=v.split('|'),u=s.units.find(x=>x.id===uid),tc=G.at(s,readPos(pos)),uc=u&&G.at(s,u);
  close();
  if(!u||!tc||!uc||isUnspottedCell(tc)||s.phase!=='orders')break;
  runWithCommandCost(u,'轉移主要射向至 '+G.nameAt(tc)+'（4.2.4l）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    G.setCardPdf(s,uc,'friendly',G.nameAt(tc),true);
    const vof=tc.pdfVof||(/迫砲|戰車|75mm|mortar|tank/i.test((u.name||'')+(u.id||''))?'VOF H':/機槍|HMG|LMG|mg/i.test((u.name||'')+(u.id||''))?'VOF A':'VOF S');
    if(!tc.marks.includes(vof)){tc.marks.push(vof);tc._friendlyShiftVof=vof;}
    const cross=Boolean(tc.crossfireSides?.friendly);
    const tgtE=G.livingUnitsAt(s,tc,'enemy')[0]||null;
    emitDirectAttackMotion(u,tc,tgtE,'pin',false,'轉移射向 → '+G.nameAt(tc));
    G.note(s,'消耗 '+pool.label+' 1 點命令向 '+G.nameAt(uc)+' 下達「轉移射擊（4.2.4l）」，於 '+G.nameAt(uc)+' 邊緣放置「主要射向 → '+G.nameAt(tc)+'」箭頭，傳達同牌全體友軍將 '+vof+' 投射至 '+G.nameAt(tc)+(cross?'，並與其他射向形成「交叉火力（−1）」（6.2.4）':'')+'！');
   });
   render();
  },{ignoreChain:true});
  break;
 }
 case 'tableFpfFpl':{
  const [uid,fplMode]=v.split('|');
  const u=s.units.find(x=>x.id===uid);
  if(!u||conf()?.mode!=='defense'||s.phase!=='orders')break;
  const onlyFpl=fplMode==='fpl'||!isCoHq(u);
  if(onlyFpl&&(u.pinned||latKind(u)))break;
  runWithCommandCost(u,'發動'+(onlyFpl?'最後防護線 FPL':'最後防護射擊／防護線 FPF/FPL')+'（4.2.4m）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    const mlr=s.mlr??conf()?.defense?.mlr??2;
    const fplRow=s.map.filter(c=>c.y===mlr+1&&!c.faceDown);
    if(onlyFpl){
     for(const rc of fplRow){if(!rc.marks.includes('VOF H'))rc.marks.push('VOF H');rc._friendlyFpl=true;}
     G.note(s,u.name+' 受連指揮部命令消耗 '+pool.label+' 1 點命令，依 (4.2.4m / 7.2.4) 發動「最後防護線 FPL」，沿視線內前緣卡牌放置重武器火力量 VOF H！');
    }else{
     const fpfCell=s.map.find(c=>c.marks.some(m=>/FPF|最後防護|校射目標/.test(m)))||s.map.find(c=>c.y===mlr+1&&G.livingUnitsAt(s,c,'enemy').length>0)||s.map.find(c=>c.y===mlr+1);
     if(fpfCell&&!fpfCell.marks.includes('待發 −4'))fpfCell.marks.push('待發 −4');
     for(const rc of fplRow){if(!rc.marks.includes('VOF H'))rc.marks.push('VOF H');rc._friendlyFpl=true;}
     G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令執行「最後防護射擊／防護線（4.2.4m）」：於 '+(fpfCell?G.nameAt(fpfCell)+' 放置待發 −4（FPF・7.16.2D）':'前線')+'，並沿主抵抗線前緣放置重武器火力量 VOF H（FPL・7.2.4）！');
    }
   });
   render();
  },{coOnly:true,hqInitiated:true});
  break;
 }
 case 'tableFirePyroSignal':{
  const u=s.units.find(x=>x.id===v);
  if(!u||u.y===0||u.pinned||s.phase!=='orders'||!s.pyroPlan)break;
  const colorNames={red:'紅色星簇信號彈',green:'綠色星簇信號彈',white:'白色星簇信號彈',smoke:'有色信號煙霧'};
  const dirNames={
   CF:'停火重接戰 CF（視線內友軍停火並依優先序重新開火・4.4.1）',
   XPL1:'跨越第 1 階段線 XPL1（鄰接階段線友軍直向前跨越・4.4.1）',
   M2PO:'移入主要目標 M2PO（鄰接主要目標友軍移入該牌・4.4.1）',
   InfAP2PO:'自攻擊位置滲透主要目標 InfAP2PO（4.4.1 / 4.2.2c）',
   M2SO:'移入次要目標 M2SO（鄰接次要目標友軍移入該牌・4.4.1）',
   InfAP2SO:'自攻擊位置滲透次要目標 InfAP2SO（4.4.1 / 4.2.2c）',
   M2S:'移向信號牌 M2S（鄰接信號牌友軍移入信號牌・4.4.1）',
   FPF:'僅連指揮部：執行最後防護射擊 FPF（4.4.1 / 4.2.4m）',
   FPL:'僅連指揮部：執行最後防護射線 FPL（4.4.1 / 4.2.4m）',
   M2RP1:'移入路線點 M2RP#（鄰接路線點友軍移入・4.4.1）',
   advancePL:'推進跨越階段線（全連 +2 一般主動協調點）',
   shiftSmoke:'施放掩護煙幕推進（於階段線／前緣鋪設煙霧）',
   finalAssault:'發起總攻信號（同牌／鄰牌受壓制友軍檢定重整）',
   rallyWithdraw:'重整收攏信號（受壓制友軍免費重整一次）'
  };
  const avail=Object.entries(s.pyroPlan).filter(([col,dir])=>dir&&dir!=='none'&&!s.pyroFired?.[col]);
  if(!avail.length)return tell('本任務預設的信號煙火均已施放完畢（2.3.4 / 4.2.1c）。');
  const uc=G.at(s,u);
  const adjOpts=[uc,...s.map.filter(c=>c.y>0&&G.near(uc,c))]; // 4.4 Aerial pyrotechnics may be placed on firer's card OR any adjacent card!
  const body='<p class="hint">依規則 (2.3.4 / 4.2.1c / 4.4.1)，空中信號彈全場可見，可置於施放者所在牌或任一相鄰牌（有色煙霧於月光 +2 夜間不可作信號）：</p>'+
   avail.flatMap(([col,dir])=>adjOpts.slice(0,col==='smoke'?1:4).map(tc=>button('execPyroSignal',(colorNames[col]||col)+(G.same(tc,uc)?'（本牌 '+G.nameAt(tc)+'）':'（鄰牌 '+G.nameAt(tc)+'）')+'：'+(dirNames[dir]||dir),'primary wide',u.id+'|'+col+'|'+tc.x+','+tc.y))).join('')+
   '<div class="buttonrow">'+button('close','取消','secondary')+'</div>';
  dialog('choosePyro','施放預設信號煙火（4.2.1c / 4.4.1）',body);
  break;
 }
 case 'execPyroSignal':{
  const parts=v.split('|'),uid=parts[0],col=parts[1],pos=parts[2];
  const u=s.units.find(x=>x.id===uid),dir=s.pyroPlan?.[col];
  close();
  if(!u||!dir||dir==='none'||s.pyroFired?.[col]||s.phase!=='orders')break;
  if(col==='smoke'&&G.lightVis(s)>=2)return tell('依規則 (4.4.1)，夜間任務（月光 +2 或更高）不能使用有色煙霧傳遞信號！');
  if((dir==='FPF'||dir==='FPL')&&!isCoHq(u))return tell('依規則 (4.4.1)，FPF／FPL 信號僅能由連指揮部施放！');
  const colorNames={red:'紅色星簇信號彈',green:'綠色星簇信號彈',white:'白色星簇信號彈',smoke:'有色信號煙霧'};
  const tc=pos?G.at(s,readPos(pos)):G.at(s,u);
  runWithCommandCost(u,'施放'+(colorNames[col]||col)+'（4.2.1c / 4.4.1）',pool=>{
   edit(()=>{
    delete s.canUrge;
    deductPool(pool.id,1);
    (s.pyroFired??={})[col]=true;
    const sigCell=tc||G.at(s,u);
    const cname=colorNames[col]||col;
    if(sigCell&&!sigCell.marks.includes(cname))sigCell.marks.push(cname);
    const moveEligibleTo=(destCell,infiltrate=false)=>{
     if(!destCell)return [];
     const moved=[];
     for(const f of s.units.filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!x.exposed&&!FOF_COUNTERS.isVehicle(s,x)&&G.near(x,destCell)&&canMoveToCell(x,destCell))){
      let exp=true;
      if(infiltrate&&!hasHeavyVofOrTripod(f)&&attemptDrawCount(2,expDrawMod(f))>0){
       if(G.draw(s,attemptDrawCount(2,expDrawMod(f)),'信號滲透 '+f.name+'（4.4.1）').some(c=>c.infiltrate))exp=false;
      }
      recordPatrol(f,{x:f.x,y:f.y},{x:destCell.x,y:destCell.y});
      M.onMove(s,f,{x:destCell.x,y:destCell.y});
      f.x=destCell.x;f.y=destCell.y;if(exp)f.exposed=true;
      moved.push(f.name);
     }
     return moved;
    };
    let effectMsg='';
    if(dir==='CF'){
     for(const c of s.map)if(!G.livingUnitsAt(s,c,'enemy').length)c.marks=c.marks.filter(m=>!/^VOF\s+[SAH]\b/.test(m));
     effectMsg='觸發「停火 CF（4.4.1）」，全場友軍清除空牌舊火力量並依 6.1.1 重新向視線內敵軍開火！';
    }else if(dir==='XPL1'){
     const plRow=s.phaseLines?.[0]||1;
     const moved=[];
     for(const f of s.units.filter(x=>x.side==='friendly'&&!x.casualty&&!x.pinned&&!x.exposed&&!FOF_COUNTERS.isVehicle(s,x)&&x.y===plRow)){
      const dc=G.at(s,{x:f.x,y:plRow+1});
      if(dc&&canMoveToCell(f,dc)){recordPatrol(f,{x:f.x,y:f.y},{x:dc.x,y:dc.y});M.onMove(s,f,{x:dc.x,y:dc.y});f.y=dc.y;f.exposed=true;moved.push(f.name);}
     }
     effectMsg='觸發「跨越階段線 XPL1（4.4.1）」'+(moved.length?'，直向前推進：'+moved.join('、')+'！':'（目前無鄰接階段線之未暴露單位）。');
    }else if(dir==='M2PO'||dir==='InfAP2PO'){
     const mv=moveEligibleTo(s.objectives?.primary&&G.at(s,s.objectives.primary),dir==='InfAP2PO');
     effectMsg='觸發「'+(dir==='InfAP2PO'?'滲透主要目標 InfAP2PO':'移入主要目標 M2PO')+'（4.4.1）」'+(mv.length?'：'+mv.join('、')+'！':'（無鄰接合格單位）。');
    }else if(dir==='M2SO'||dir==='InfAP2SO'){
     const mv=moveEligibleTo(s.objectives?.secondary&&G.at(s,s.objectives.secondary),dir==='InfAP2SO');
     effectMsg='觸發「'+(dir==='InfAP2SO'?'滲透次要目標 InfAP2SO':'移入次要目標 M2SO')+'（4.4.1）」'+(mv.length?'：'+mv.join('、')+'！':'（無鄰接合格單位）。');
    }else if(dir==='M2S'){
     const mv=moveEligibleTo(sigCell,false);
     effectMsg='觸發「移向信號 M2S（4.4.1）」'+(mv.length?'：'+mv.join('、')+' 移入 '+G.nameAt(sigCell)+'！':'（無鄰接合格單位）。');
    }else if(dir==='M2RP1'){
     const wp=s.objectives?.way1||s.objectives?.way2;
     const mv=moveEligibleTo(wp&&G.at(s,wp),false);
     effectMsg='觸發「移入路線點 M2RP#（4.4.1）」'+(mv.length?'：'+mv.join('、')+'！':'（無鄰接合格單位）。');
    }else if(dir==='FPF'||dir==='FPL'){
     const mlr=s.mlr??conf()?.defense?.mlr??2;
     if(dir==='FPF'&&sigCell&&!sigCell.marks.includes('待發 −4'))sigCell.marks.push('待發 −4');
     if(dir==='FPL')for(const rc of s.map.filter(c=>c.y===mlr+1&&!c.faceDown))if(!rc.marks.includes('VOF H'))rc.marks.push('VOF H');
     effectMsg='觸發防禦信號「'+dir+'（4.4.1 / 4.2.4m）」！';
    }else if(dir==='advancePL'){
     s.generalPoints=Number(s.generalPoints||0)+2;
     effectMsg='觸發預設指令「推進跨越階段線」，協調全連推進獲得 +2 點一般主動命令點！';
    }else if(dir==='shiftSmoke'){
     const targetRow=s.phaseLines?.[0]||Math.min(s.rows,u.y+1);
     const rowCells=s.map.filter(c=>c.y===targetRow&&!c.faceDown);
     rowCells.forEach(c=>{if(!c.marks.includes('煙霧'))c.marks.push('煙霧');});
     window.FOF_TERRAIN_VISIBILITY?.refresh(s);
     effectMsg='觸發預設指令「施放掩護煙幕」，於第 '+targetRow+' 列鋪設煙霧遮蔽！';
    }else{
     const rallied=[];
     for(const f of s.units.filter(x=>x.side==='friendly'&&!x.casualty&&x.pinned&&(dir==='rallyWithdraw'||G.same(x,u)||G.near(x,u)))){
      const fc=G.at(s,f);
      if(!cellHasEnemyVof(fc)||G.draw(s,2,'信號觸發重整 '+f.name+'（4.4.1）').some(c=>c.rally)){
       f.pinned=false;rallied.push(f.name);
      }
     }
     effectMsg='觸發預設重整／總攻指令'+(rallied.length?'，成功解除壓制：'+rallied.join('、')+'！':'（受火力量壓制單位檢定未過）。');
    }
    window.FOF_TERRAIN_VISIBILITY?.refresh(s);
    G.updateActivityLevel?.(s);
    G.note(s,u.name+' 消耗 '+pool.label+' 1 點命令，於 '+G.nameAt(sigCell)+' 施放「'+cname+'」（4.2.1c / 4.4.1）：'+effectMsg);
   });
   render();
  });
  break;
 }
 case 'drawRandomR':{
  let drawn=null;
  edit(()=>{
   drawn=G.draw(s,1,'隨機數字判定 R#（1.2.7）')[0];
  });
  if(drawn?.rand){
   const cols=[2,3,4,5,6,7,8,9,10,11,12];
   const grid=cols.map(k=>'<div class="detailrow"><label><b>R'+k+'</b>（1–'+k+'）</label><b class="mono">'+drawn.rand[k]+'</b></div>').join('');
   const body='<p class="hint">已依規則 (1.2.7) 抽出行動牌 <b>#'+pad(drawn.id)+'</b>，底部隨機數列如下：</p>'+grid+
    '<div class="buttonrow" style="margin-top:10px">'+button('drawRandomR','再抽一張 R#（1.2.7）','primary')+button('close','完成','secondary')+'</div>';
   dialog('randomR','隨機數字結果・#'+pad(drawn.id)+'（1.2.7）',body);
  }
  render();
  break;
 }
 case 'autoDraw':armDraw({type:'batch',n:Math.max(1,Math.min(12,Number(v)||1))});break;
 case 'drawBatch':{const n=Number($('drawN').value);if(!Number.isInteger(n)||n<1||n>12)return tell('請輸入 1 至 12');armDraw({type:'batch',n});break;}
 case 'combatDraw':armDraw({type:'combat',n:Number($('ncm').value),exp:$('exp').value,target:$('combatTarget').value,shooter:$('combatSource').value});break;
 case 'ledger':ledger();break;
 case 'track':{const [id,delta]=v.split('|');const notes=$('notes').value,activity=Number($('activity').value);edit(()=>{s.notes=notes;s.activity=activity;window.FOF_COMMAND_DISPLAY.adjust(s,id,Number(delta));});ledger();break;}
 case 'openLedgerSheet':case 'saveLedger':edit(()=>{if($('activity'))s.activity=Number($('activity').value);s.notes=$('notes').value;G.note(s,'更新任務備忘紀錄。');});close();if(a==='openLedgerSheet'){$('command-display').focus({preventScroll:true});$('command-display').scrollIntoView({block:'nearest',inline:'start'});}break;
 case 'patrolFinish':patrolFinish();break;
 case 'retry':entryBrief(s.id,campaignRetry,result,'第 '+(s.attempt+1)+' 次嘗試');break;
 case 'export':{const obj={version:1,active:campaigns.key(s),slots};const url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='Fields-of-Fire-存檔.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}
 case 'import':$('importFile').click();break;
 case 'acceptImport':{const imported=modalData;slots=Object.assign({},slots,imported.slots);s=slots[imported.active];resetView();tell('存檔已匯入');break;}
 }
});
document.addEventListener('input',e=>{if(e.target.id==='pieceQuery')library($('pieceCat').value,e.target.value);});
document.addEventListener('change',e=>{if(e.target.id==='combatTarget'){const target=s.units.find(u=>u.id===e.target.value);$('combatSource').innerHTML='<option value="">牌外支援或多個來源</option>'+(target?combatOptions(target):'');if(target){const ncmEl=$('ncm'),expEl=$('exp');if(ncmEl)ncmEl.value=String(autoNcmFor(target));if(expEl&&target.experience)expEl.value=target.experience;}}
 if(e.target.id==='pieceCat')library(e.target.value,$('pieceQuery').value);});
$('importFile').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>5e6)throw Error();const raw=JSON.parse(await f.text());
  if(raw.version!==1||!raw.slots||!raw.slots[raw.active]||Object.entries(raw.slots).length>6+window.FOF_SCENARIOS.length+C.ids.length||!Object.entries(raw.slots).every(([id,st])=>id===campaigns.key(st)&&G.validSave(st)))throw Error();
  for(const [id,entry] of Object.entries(raw.slots))raw.slots[id]=C.has(id)?C.restore(entry):campaigns.restore(entry);
  dialog('importConfirm','確認匯入','<p>匯入 '+Object.keys(raw.slots).length+' 個任務進度。相同任務會以檔案中的進度取代。</p>'+button('acceptImport','匯入','primary')+' '+button('close','取消'),raw);
 }catch{tell('無法讀取此存檔，原有進度仍保留。');}
});
$modal.addEventListener('click',e=>{if(e.target!==$modal)return;const r=$modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissPanel();});
$modal.addEventListener('cancel',e=>{e.preventDefault();dismissPanel();});
new ResizeObserver(sizeBoard).observe($('mapViewport'));
render();persist();
const entry=new URL(location.href),manual=entry.searchParams.get('manual');
const campaign=entry.searchParams.get('campaign');
if(Object.hasOwn(campaigns.books,campaign)){
 campaignUI.handle('camBook',campaign);
}else if(entry.searchParams.get('campaigns')==='1'){
 dialog('campaignDirectory','戰役目錄',campaignUI.directory());
 entry.searchParams.delete('campaigns');
 window.history.replaceState(window.history.state,'',entry);
}else if(manual==='1'||manual==='2')lessons.menu(manual);
})();
