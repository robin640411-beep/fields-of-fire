(() => {
'use strict';
const C=window.FOF_CAMPAIGNS,S=window.FOF_SERIES,G=window.FOF,A=window.FOF_CAMPAIGN_AIR;
window.FOF_CAMPAIGN_UI=({state,slots,switchTo,edit,dialog,button,close,tell,esc,missionChoice,entryBrief,result,render})=>{
 const h=v=>esc(v), b=button,$=id=>document.getElementById(id);
 const opt=(v,label,selected=false)=>'<option value="'+h(v)+'"'+(selected?' selected':'')+'>'+h(label)+'</option>';
 const opts=(o,selected)=>Object.entries(o).map(([k,v])=>opt(k,v,k===selected)).join('');
 const labels={patrol:'三排巡邏',offensive:'進攻',assault:'進攻',defense:'防禦'};
 const action=(a,label,v,cls='tiny')=>b('cam'+a,label,cls,v);
 function flightNumber(m,p){
  const face=FOF_VEHICLE_AUDIT.aircraft(m,p);
  return face?p.model+' '+face.slice('aircraft-'.length):p.model+'（待配發機號）';
 }
 function flightCounter(m,p){
  const id=FOF_VEHICLE_AUDIT.aircraft(m,p),entry=FOF_COUNTERS.get(id),label=flightNumber(m,p);
  if(!entry)return h(label);
  return '<span class="flight-counter" tabindex="0" data-piece-art="'+h(id)+'" data-piece-name="'+h(label)+'" data-piece-info="'+h('機位 '+p.key)+'"><img src="'+h(entry.art)+'" alt="">'+h(label)+'</span>';
 }
 function directory(){return '<div class="book-list">'+['N','K','H','V'].map(k=>{const book=C.books[k],save=slots()['campaign-'+k];return '<button class="choice" data-action="camBook" data-value="'+k+'"><span class="code">'+k+'</span><span><strong>'+book.label+'</strong><small>'+book.missions.length+' 個獨立任務・'+book.order.length+' 場連續戰役'+(save?'・已存至任務 '+G.scenario(save.id).number:'')+'</small></span></button>';}).join('')+'</div>';}
 function illustration(id,bookLabel){
  const art=window.FOF_HISTORY_FIGURES[id];
  const source=bookLabel+'任務書・第 '+art.page+' 頁';
  return '<figure class="history-figure"><button type="button" data-history-figure="'+h(id)+'" aria-haspopup="dialog" aria-label="'+h('放大圖片，'+art.caption)+'">'+
   '<img loading="lazy" decoding="async" src="'+h(art.src)+'" alt="'+h(art.caption)+'" width="'+art.width+'" height="'+art.height+'"></button>'+
   '<figcaption><span>'+h(art.caption)+'</span><small>'+h(art.kind+'・'+source)+'</small></figcaption></figure>';
 }
 function historyArticle(bookKey,missionId){
  const book=window.FOF_HISTORY[bookKey],label=C.books[bookKey].label;
  const article=missionId ? book.missions[missionId] : book;
  const heading=missionId ? '受領任務' : article.headline;
  const lead=missionId ? '<p class="briefing-lead">'+h(article.briefing)+'</p><small>'+h(label)+'任務書・第 '+article.page+' 頁</small>' : '';
  const sections=article.sections.map(section=>{
   const text=section.paragraphs.map(p=>'<p>'+h(p)+'</p>').join('');
   const figures=section.figures?.map(id=>illustration(id,label)).join('')||'';
   return '<section class="history-section"><h4>'+h(section.title)+'</h4>'+text+
    '<small class="history-source">原書第 '+h(section.pages)+' 頁</small>'+
    (figures?'<div class="history-figures">'+figures+'</div>':'')+'</section>';
  }).join('');
  return '<article class="history-article" data-history="'+h(missionId||bookKey)+'"><header><span class="history-date">'+h(article.date||article.period)+
   '</span><h3>'+h(heading)+'</h3>'+lead+'</header>'+sections+'</article>';
 }
 function campaignIntro(k){
  const book=C.books[k];
  dialog('campaignIntro',book.label+'戰役歷史背景',historyArticle(k)+
   '<div class="buttonrow">'+action('Missions','選擇遊玩方式',k,'primary')+b('close','返回棋桌')+'</div>',k);
 }
 function missionBriefing(m){
  return historyArticle(m.book,m.id)+'<h3>勝利條件</h3><p>'+h(m.objective)+'</p><h3>設置</h3><ul>'+
   m.setupNotes.map(note=>'<li>'+h(note)+'</li>').join('')+'</ul><p class="tagline">'+h(C.books[m.book].label)+
   '任務書，第 '+h(m.page)+'–'+h(m.lastPage)+' 頁。特殊配屬、敵軍組合與額外效果請依任務書處理。</p>';
 }
 function bookPage(k){
  const book=C.books[k];if(!book)return;
  const save=slots()['campaign-'+k];
  let html='<h3>連續戰役</h3>';
  if(save)html+='<p>'+h(C.rules[save.series.rule])+'　'+h(G.scenario(save.id).title)+'　'+h(save.series.finished||('第 '+save.turn+' 回合'))+'</p>'+action('Resume','繼續戰役',k,'primary')+' '+action('New','重新開始戰役',k);
  else html+=action('New','建立戰役',k,'primary');
  html+='<h3>獨立任務</h3>'+book.missions.map(m=>missionChoice(m.id,m.id,m.title,labels[m.mode]+'・'+m.cols+' × '+m.rows+'・'+m.turns+' 回合')).join('');
  dialog('campaignBook',book.label+'戰役',html+action('Book','回顧戰役背景',k)+' '+b('close','返回棋桌','tiny'));
 }
 function newSeries(k,rule,formation){
  const book=C.books[k],save=slots()['campaign-'+k];
  const html='<p>'+book.order.length+' 場任務依序進行。每場結算後，連隊剩餘兵力、經驗與技能會帶入下一場。'+(k==='V'?'第七場選 Alpha 或 Bravo 連其中一路。':'')+'</p>'+
  '<label class="formgroup">戰役勝負<select id="campaignRule">'+opts(C.rules,rule)+'</select></label><p class="hint">標準模式要求完成每場非巡邏任務。生存者模式追蹤連指揮部是否生還。硬派模式同時檢查兩項條件。</p>'+form(k,formation)+
  (save?'<p>開始後會取代這本任務書的戰役進度。</p>':'')+action('Launch','閱讀第一場任務簡報',k,'primary')+' '+action('Missions','返回',k);
  dialog('seriesSetup',book.label+'戰役設置',html);
 }
 function form(k,formation){return k==='V'?'<label class="formgroup">連隊編制<select id="campaignForm">'+opt('mortar81','81 公釐迫砲分隊')+opt('fourthPlatoon','第 4 步槍排',formation==='fourthPlatoon')+'</select></label>':'';}
 function reader(id,page){
  const m=G.scenario(id);if(!m)return;
  const book=C.books[m.book],pages=book.refPages;
  page=pages.includes(Number(page))?Number(page):m.mapPage;
  const ref=m.references||{},choices={'編制':m.book==='H'||m.book==='K'?11:12,'任務':m.page,'設置圖':m.mapPage,'事件表':ref.friendly||m.tablePage||Math.min(m.page+2,m.lastPage),'接敵表':ref.contact||m.contactPage||m.lastPage,'勘誤':book.refPages.at(-1)};
  const refButton=(name,p,cl)=>action('Ref',name,id+'|'+p,cl);
  const pos=pages.indexOf(page),nav='<div class="ref-navigation">'+b('camRef','上一頁','tiny',id+'|'+pages[pos-1],!pos)+'<label>第 <select id="bookPage" data-id="'+id+'">'+pages.map(p=>opt(p,p,p===page)).join('')+'</select> 頁</label>'+b('camRef','下一頁','tiny',id+'|'+pages[pos+1],pos===pages.length-1)+'</div>';
  dialog('bookReader',book.label+'任務書　'+m.id,'<div class="ref-tabs">'+Object.entries(choices).map(([n,p])=>refButton(n,p,'tiny')).join('')+'</div>'+nav+
   '<img class="book-page" alt="'+book.label+'任務書第 '+page+' 頁" src="assets/campaign/'+m.book+'/'+page+'.webp">'+nav.replace('id="bookPage"','class="secondary-page"')+b('close','返回棋桌','secondary'));
 }
 document.addEventListener('change',e=>{if(e.target.matches('#bookPage,.secondary-page'))reader(e.target.dataset.id,e.target.value);});
 function status(s){
   const f=s.series,book=C.books[f.book],m=G.scenario(s.id);
   let html='<p>'+book.label+'　'+C.rules[f.rule]+'　'+(f.index+1)+' / '+book.order.length+' 場</p>';
   if(f.history.length)html+='<ol>'+f.history.map(v=>'<li>'+h(G.scenario(v.id).title)+'　'+(v.outcome==='win'?'成功':'未完成')+'　'+v.xp+' XP</li>').join('')+'</ol>';
   if(f.finished)html+='<p><strong>'+h(f.finished)+'</strong></p>';
   else if(s.outcome)html+=action('Settle',s.settlement?'繼續整補':'結算本場戰役','', 'primary');
   else html+='<p>目前任務　'+h(m.title)+'</p>';
   dialog('seriesStatus','戰役紀錄',html+action('Missions','任務書目錄',f.book));
 }
 const input=(id,name,value,max=500)=>'<label>'+h(name)+' <input type="number" id="'+id+'" min="0" max="'+max+'" value="'+Number(value||0)+'"></label>';
 function settle(){
  const s=state(),m=G.scenario(s.id);
  if(!s.settlement&&!s.series.finished){
    if(!edit(()=>S.openSettlement(s))){tell('本次任務仍可重試，請先完成允許的嘗試。');return;}
  }
  if(s.series.finished){status(s);return;}
  const t=s.settlement,stages={report:'任務記錄',rebuild:'重組與提升經驗',replace:'分配補充兵',skills:'技能與下一場'};
  let html='<p class="series-steps">'+Object.entries(stages).map(([k,n])=>k===t.phase?'<strong>'+n+'</strong>':n).join('　›　')+'</p>';
  if(t.phase==='report'){
   const ab=t.autoBonus||{evac:0,pow:0,eCas:0,total:0};
   const mapXp=Math.max(0,t.xp-ab.total);
   const bdParts=['地圖目標／肅清 '+mapXp+' XP'];
   if(ab.evac)bdParts.push('後送傷患 '+ab.evac+' XP（5.1.7 / 12.1）');
   if(ab.pow)bdParts.push('敵軍俘虜 '+ab.pow+' XP（8.15 / 12.1）');
   if(ab.eCas)bdParts.push('俘獲敵傷亡 '+ab.eCas+' XP（8.15.1 / 12.1）');
   html+='<p>棋桌已自動結算 <b>'+t.xp+' XP</b>（'+bdParts.join(' ＋ ')+(t.spent?'；已於重試／巡邏間花費 '+t.spent+' XP':'')+'）。'+(t.escortsReturned?'押送俘虜的 <b>'+t.escortsReturned+' 階</b>看守兵力依 (12.2) 保留原經驗等級歸隊！':'')+'若有特殊事件得分或友軍被俘可於下方核對。</p><div class="series-inputs">'+
    (m.mode==='patrol'?[1,2,3].map(p=>input('extra'+p,'第 '+p+' 排額外 XP',0)).join(''):input('extra','額外事件 XP',0))+
    input('lost','本場累計損失階數（含俘虜及重試・12.4）',t.lost)+input('captured','其中被俘階數',0)+input('lat','可重組的有限行動小組階數（12.2）',t.lat,t.loss)+'</div>'+
    action('Report','確認記錄，開始重組','','primary');
  }else{
   html+='<div class="series-metrics"><b>剩餘 '+(t.xp+t.extra-t.spent)+' XP</b><span>小組／押俘歸隊 '+(t.lat+t.transfers.length)+(t.escortsReturned?'（含押俘原級 '+t.escortsReturned+' 階）':'')+'</span><span>新兵補充 '+t.green+'　歸隊老兵 '+t.veteran+(t.katusa?'　韓籍補充 '+t.katusa:'')+'</span></div>';
   if(s.outcome==='loss')html+='<p class="hint">生存者模式未完成任務（12.4 / 12.8）：本場無新兵補充，且不得以經驗點晉升連指揮部；每滿 4 階傷亡仍可獲得 1 階歸隊老兵。</p>';
   if(m.mode==='patrol')html+='<p>'+[1,2,3].map(p=>'第'+p+'排 '+((t.perPlatoon[p]||0)-(t.spentBy[p]||0))+' XP').join('　')+' <small>（12.3.1 隨行連屬武器組與幕僚可共用所隨行排之 XP）</small></p>';
   if(t.rotation||t.hqRotation||t.tour)html+='<p>輪調　'+(t.rotation?'先移除 '+t.rotation+' 階老兵。':'')+(t.hqRotation?'選一個有經驗的排部換為新兵。':'')+(t.tour?'任務 4 前另有 '+t.tour+' 階須換為新兵。'+(t.tourNeedsHQ&&!t.hqRotation?'若仍有符合條件的指揮部，至少選一個。':''):'')+'</p>';
   if(t.phase==='rebuild')html+='<p>依 (12.3 / 12.6) 點兵力階提升一次經驗：新兵升一般花 1 XP，一般升老兵花 3 XP（0 階重組之指揮部／幕僚起初鎖定為新兵）。可分遣兵力階，或將有限行動小組與押俘歸隊兵力編入單位。</p>';
   if(t.phase==='skills')html+='<p class="hint">依規則 (12.7)：排指揮部購買的技能可由<b>該排任一單位</b>使用；連指揮部與連幕僚的技能僅限<b>自身</b>使用。每個指揮部／幕僚上限 3 項，下一任務結束未用即失效。</p><label class="formgroup">要購買的技能（12.7）<select id="seriesSkill">'+Object.entries(S.skills).map(([k,c])=>opt(k,k+'　'+c+' XP')).join('')+'</select></label>';
   html+='<table class="series-table"><thead><tr><th>連隊單位</th><th>兵力階（12.6 綜合）</th><th>整補</th></tr></thead><tbody>'+t.rows.map((r,i)=>{
    const ctrl=(ac,label,idx='')=>action('Ledger',label,ac+'|'+i+'|'+idx);
    let controls='';
    if(t.phase==='rebuild'){
     if(t.rotation){if(r.ranks.some(z=>z.grade==='veteran'))controls=ctrl('rotate','輪調老兵');}
     else controls=(r.ranks.length?ctrl('detach','分遣'):'')+(r.ranks.length<r.max&&(t.lat||t.transfers.length)?ctrl('rebuild','編入'):'');
    }else if(t.phase==='replace'&&r.ranks.length<r.max)controls=(t.green?ctrl('fill','＋新兵','green'):'')+(t.veteran?ctrl('fill','＋老兵','veteran'):'')+(t.katusa&&r.rifle?ctrl('fill','＋韓籍','katusa'):'');
    else if(t.phase==='skills'){
     if(t.hqRotation&&r.platoon&&/排部|指揮部/.test(r.name)&&r.ranks[0]?.grade!=='green'&&r.ranks.length)controls+=ctrl('rotateHQ','排部換防');
     if(S.canTour(t,r))controls+=ctrl('tour','換為新兵');
     if(/排部|指揮部|副官|士官長/.test(r.name)&&r.ranks.length&&r.skills.length<3)controls+=ctrl('skill','購買技能');
    }
    const marks=r.ranks.map((z,j)=>t.phase==='rebuild'&&!t.rotation&&!z.locked&&z.grade!=='veteran'?ctrl('promote',C.gradeNames[z.grade]+' ↑',j):h(C.gradeNames[z.grade]));
    const comp=r.ranks.length?C.gradeNames[C.composite(r.ranks.map(z=>z.grade))]:'無兵力';
    return '<tr><th>'+h(r.name)+' <small>['+h(comp)+']</small>'+(r.skills.length?'<br><small>技能：'+r.skills.map(h).join('、')+'</small>':'')+'</th><td>'+marks.join(' ')+' <small>'+r.ranks.length+'/'+r.max+'</small></td><td>'+controls+'</td></tr>';
   }).join('')+'</tbody></table>';
   if(t.phase==='skills')html+=S.eligibleNext(s).map(id=>action('Next','進入 '+id+' '+G.scenario(id).title,id,'primary')).join(' ');
   else html+=action('Ledger',t.phase==='rebuild'?'完成重組，分配補充兵':'完成補充，分配技能',(t.phase==='rebuild'?'finishRebuild':'finishReplace')+'||','primary');
  }
  dialog('campaignSettlement',m.id+' 任務間整補（12.2–12.7）',html);
 }
 function fieldPromote(s){
  const m=G.scenario(s.id);
  const isPatrol=m.mode==='patrol';
  const avail=isPatrol
   ? (s.patrolHistory||[]).reduce((sum,r,i)=>sum+Math.max(0,(r.xp||0)-((s.patrolSpentBy?.[i+1])||0)),0)
   : Math.max(0,S.total(s)-(s.retrySpentXp||0));
  const units=s.units.filter(u=>u.side==='friendly'&&!u.casualty&&u.rosterId&&!u.katusa&&u.experience!=='veteran'&&(!isPatrol||s.patrolAttached?.includes(u.rosterId)&&Object.values(s.patrolAttachedBy||{}).some(arr=>arr.includes(u.rosterId))));
  let html='<p>依規則 ('+(isPatrol?'12.3.1':'3.9 / 12.1')+')，可花費前次嘗試／巡邏已取得的經驗點提升單位等級（新兵→一般 1 XP、一般→老兵 3 XP；每次整補每單位限升一級）。目前可用：<b>'+avail+' XP</b>。</p>';
  if(!units.length)html+='<p class="hint">目前場上沒有符合晉升條件的連隊單位。</p>';
  else html+='<table class="series-table"><thead><tr><th>單位</th><th>目前等級</th><th>晉升花費</th></tr></thead><tbody>'+units.map(u=>{
   const cost=(u.steps||1)*(u.experience==='green'?1:3);
   const locked=!!u.retryPromoted;
   return '<tr><th>'+h(u.name)+'（'+(u.steps||1)+' 階）</th><td>'+h(C.gradeNames[u.experience||'line'])+'</td><td>'+(locked?'<small>本次已晉升</small>':avail>=cost?action('ApplyFieldPromote','晉升（'+cost+' XP）',u.id,'tiny primary'):'<small>需 '+cost+' XP</small>')+'</td></tr>';
  }).join('')+'</tbody></table>';
  html+=b('close','返回棋桌','secondary');
  dialog('fieldPromote','重試／巡邏間經驗晉升（3.9 / 12.1）',html);
 }
 function setupPanel(s){const m=G.scenario(s.id);if(!m||s.id==='Q1')return '';
  let controls=m.book?action('Ref','翻閱任務書',s.id+'|'+m.mapPage):'';
  if(s.series)controls+=action('Status','戰役紀錄','');
  if(s.phase==='setup'&&m.katusa?.standalone&&!s.series)controls+=action('Katusa','選擇韓籍班','');
  if(s.phase==='setup'&&m.book==='V'&&!s.deploymentConfirmed&&s.attempt===1&&s.id!=='VN8')controls+=action('Form','連隊編制','');
  if(m.mode!=='patrol')controls+=action('TaskOrg',s.phase==='setup'?'任務編組與信號（2.3）':'查看編組與信號（2.3）','');
  if(m.mode==='patrol'&&s.phase==='setup'&&!s.deploymentConfirmed&&s.company?.length)controls+=action('Attach','巡邏配屬','');
  if(s.phase==='setup'&&(s.attempt>1||m.mode==='patrol'&&s.patrol>1))controls+=action('FieldPromote','經驗晉升（12.1）','');
  if(s.planes?.length&&s.phase!=='setup')controls+=action('Flight','飛行管制卡','');
  if(s.phase==='setup'&&m.book==='V')controls+=action('Deploy','編組與登場','');
  if(s.series&&m.patrol?.optionalInCampaign&&s.phase==='setup')controls+=action('Skip','略過本排巡邏','');
  const hasTown=s.map.some(c=>c.y&&!c.faceDown&&!c.urban&&['village','church','farm'].includes(String(G.terrain(c.t)?.type||'').toLowerCase()));
  if(m.book==='H'&&m.maxAdditionalRows||['K3','K4','VN5'].includes(s.id)||['N6','N7','K6','K7'].includes(s.id)||hasTown)controls+=action('MapTools','任務地圖調整','');
  let facing='';
  const tcmParts=[];
  if(m.mode==='defense'){
   const mlr=s.mlr??m.defense?.mlr??2;
   tcmParts.push('主抵抗線 MLR：第 '+mlr+' 列上緣（2.4.1B）');
   if(s.objectives?.outpost)tcmParts.push('戰鬥前哨 COP：'+G.nameAt(s.objectives.outpost));
  }else if(m.mode==='patrol'){
   tcmParts.push('主抵抗線 MLR：第 1 列下緣（2.4.1C）');
   if(s.objectives?.outpost)tcmParts.push('戰鬥前哨 COP：'+G.nameAt(s.objectives.outpost)+'（無 PC・2.6.1）');
  }else{
   if(m.staging)tcmParts.push('出發線 LOD：集結區與第 1 列間');
   tcmParts.push('左右邊界：A–'+String.fromCharCode(64+s.cols)+' 欄外緣');
   tcmParts.push('前進界限 LOA：第 '+s.rows+' 列上緣（2.4.1A）');
   if(s.phaseLines?.length)tcmParts.push('階段線：'+s.phaseLines.map((r,i)=>'PL'+(i+1)+'（第 '+r+' 列）').join('、'));
  }
  const tcmHtml=tcmParts.length?'<p class="hint" style="margin:4px 0"><b>戰術管制（2.4.1）</b>　'+h(tcmParts.join(' ｜ '))+'</p>':'';
  if(s.phase==='setup'){
   const total=s.rows*s.cols,backs=s.map.filter(c=>c.faceDown).length;
   const rule=m.revealFromStaging?'翻開集結區視線內的牌。':m.terrainSetup?.faceUp==='landingAndNeighbors'?'翻開每個著陸區及其相鄰牌。':'本任務的地形牌正面朝上。';
   facing='<p class="hint terrain-facing"><b>地形牌（2.2.1）</b>　'+(total-backs)+' 張正面・'+backs+' 張背面'+(m.staging?'・集結區使用異戰役牌背（2.5）':'')+'<br>'+(s.attempt>1?'重試沿用上次的牌面。':rule)+'</p>';
  }
  return facing+tcmHtml+'<div class="campaign-tools">'+controls+'</div>';
 }
 const PYRO_DIRECTIVES={
  none:'未指定信號用途',
  CF:'停火重接戰 CF（全場視線內友軍停火並依優先序重新接戰・4.4.1 / 4.2.4k）',
  XPL1:'跨越第 1 階段線 XPL1（鄰接階段線友軍直向前推進・4.4.1）',
  M2PO:'移入主要目標 M2PO（鄰接主要目標友軍移入該牌・4.4.1）',
  InfAP2PO:'自攻擊位置滲透主要目標 InfAP2PO（4.4.1 / 4.2.2c）',
  M2SO:'移入次要目標 M2SO（鄰接次要目標友軍移入該牌・4.4.1）',
  M2S:'移向信號牌 M2S（鄰接信號牌友軍移入信號牌・4.4.1）',
  FPF:'僅連指揮部：執行最後防護射擊 FPF（防禦・4.4.1 / 4.2.4m）',
  FPL:'僅連指揮部：執行最後防護射線 FPL（防禦・4.4.1 / 4.2.4m）',
  M2RP1:'移入路線點 M2RP#（巡邏・鄰接路線點友軍移入・4.4.1）',
  advancePL:'推進跨越階段線（全連獲得 +2 一般主動協調點・2.3.4 / 4.4.1）',
  shiftSmoke:'施放掩護煙幕推進（目標列前緣鋪設煙霧・2.3.4 / 4.4.1）',
  finalAssault:'發起總攻信號（同牌／鄰牌友軍解除壓制檢定・2.3.4 / 4.4.1）',
  rallyWithdraw:'重整收攏信號（受壓制友軍免費重整一次・2.3.4 / 4.4.1）'
 };
 function assignableUnits(s){
  return s.units.filter(u=>{
   if(u.side!=='friendly'||u.casualty)return false;
   if(/co-hq|co-xo|first-sgt|連指揮部|副官|士官長|排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((u.id||'')+' '+(u.name||'')+' '+(u.art||'')))return false;
   // Organic rifle squads & organic VN/KR platoon weapon teams have fixed platoon; company weapons & attachments are assignable (2.3.2 & 2.3.3)!
   const meta=(s.company||[]).find(c=>c.id===u.rosterId);
   if(meta?.platoon)return false;
   if(!s.company&&/^(?:p[234])?s[123]$/.test(u.id||''))return false;
   return true;
  });
 }
 function taskOrgDialog(s){
  const m=G.scenario(s.id),locked=s.phase!=='setup'||s.attempt>1,plLocked=s.phase!=='setup';
  const hasPlt4=s.units.some(u=>u.side==='friendly'&&(/第\s*4\s*排|vn-hq4|4 PLT/i.test((u.name||'')+' '+(u.id||''))));
  const plts=hasPlt4?[1,2,3,4]:[1,2,3];
  const list=assignableUnits(s);
  const pls=s.phaseLines||[];
  const pyro=s.pyroPlan||{red:'advancePL',green:'shiftSmoke',white:'rallyWithdraw'};
  let html='<p class="hint">'+(locked?(plLocked?'任務已開始：依規則 (2.3.3 / 2.3.4)，排級配屬關係與信號煙火指示於任務進行中<b>鎖定不得更改</b>。':'重試準備（3.9(12)）：排級配屬與信號指示維持鎖定（2.3.3 / 2.3.4），但可按需要<b>調整階段線</b>。'):'任務開始前，可依 (2.3.2 / 2.3.3) 將配屬部隊與連屬武器／車輛指派給特定排指揮部（未指派者維持連直屬，由連指揮部與幕僚指揮），並依 (2.3.4 / 2.4.1A) 設定階段線與信號煙火指示。')+'</p>';
  html+='<h3>排級任務編組（2.3.2–2.3.3）</h3>';
  if(!locked&&list.length)html+='<div class="buttonrow">'+action('TaskOrgEven','一鍵平均分配至各排（2.3.2 建議方案）','','tiny secondary')+'</div>';
  if(!list.length)html+='<p class="hint">本任務無額外連屬武器或配屬部隊可供指派。</p>';
  else html+='<div class="formation-grid">'+list.map(u=>{
   const cur=String(u.taskPlatoon||'');
   const tag=u.attached?'配屬部隊（一般級・2.3.2）':'連屬單位（2.3.3）';
   if(locked){
    const pTxt=cur?'第 '+cur+' 排指揮部管轄':'連直屬（連部／幕僚管轄）';
    return '<div class="detailrow"><label>'+h(u.name)+' <small>['+tag+']</small></label><b>'+h(pTxt)+'</b></div>';
   }
   return '<label>'+h(u.name)+' <small>['+tag+']</small><select class="task-org-plt" data-unit="'+h(u.id)+'">'+
    opt('','連直屬（未配屬排）',!cur)+
    plts.map(p=>opt(String(p),'配屬第 '+p+' 排',cur===String(p))).join('')+
    '</select></label>';
  }).join('')+'</div>';
  if(m.mode!=='defense'&&m.mode!=='patrol'){
   html+='<h3>進攻階段線設置（2.4.1A / 3.9(12)，最多 2 條）</h3>';
   if(plLocked){
    html+='<p>'+(pls.length?pls.map((r,i)=>'階段線 PL'+(i+1)+'：第 '+r+' 列上緣').join('　｜　'):'未設置階段線')+'</p>';
   }else{
    const rowOpts=sel=>opt('0','不設置',!sel)+Array.from({length:s.rows},(_,i)=>i+1).map(r=>opt(String(r),'第 '+r+' 列上緣',Number(sel)===r)).join('');
    html+='<div class="formation-grid"><label>階段線 PL 1 <select id="plLine1">'+rowOpts(pls[0]||0)+'</select></label><label>階段線 PL 2 <select id="plLine2">'+rowOpts(pls[1]||0)+'</select></label></div>';
   }
  }
  if(m.book!=='V'&&m.mode!=='patrol'){
   const curNet=s.coTacMode==='phone'?'phone':'radio';
   html+='<h3>連戰術網通信方式（4.3.3–4.3.5）</h3>';
   if(locked){
    html+='<p><b>'+(curNet==='phone'?'EE8 野戰電話網（紫色連線・4.3.4，含 4 條電話線）':'SCR536 無線電網（棕色連線・4.3.5A，需日間視線且掩蔽下不可用）')+'</b></p>';
   }else{
    html+='<div class="formation-grid"><label>連戰術網器材 <select id="coTacModeSel">'+
     opt('radio','SCR536 無線電（棕色連線・需視線且掩蔽下不可用・4.3.5A）',curNet==='radio')+
     opt('phone','EE8 野戰電話＋4 條電話線（紫色連線・掩蔽與壓制下可跨牌通話・4.3.4）',curNet==='phone')+
     '</select></label></div>';
   }
  }
  html+='<h3>信號煙火預設指令（2.3.4 / 4.4.1）</h3>';
  const colors=[['red','紅色星簇信號彈'],['green','綠色星簇信號彈'],['white','白色星簇信號彈']];
  if(locked){
   html+=colors.map(([k,n])=>'<div class="detailrow"><label>'+h(n)+(s.pyroFired?.[k]?'（已施放）':'')+'</label><small><b>'+h(PYRO_DIRECTIVES[pyro[k]]||PYRO_DIRECTIVES.none)+'</b></small></div>').join('');
  }else{
   html+='<div class="formation-grid">'+colors.map(([k,n])=>'<label>'+h(n)+'<select class="pyro-plan-sel" data-color="'+k+'">'+Object.entries(PYRO_DIRECTIVES).map(([dk,dn])=>opt(dk,dn,(pyro[k]||'none')===dk)).join('')+'</select></label>').join('')+'</div>';
  }
  html+='<div class="buttonrow">'+(!plLocked?action('ApplyTaskOrg',s.attempt>1?'確認調整階段線（3.9）':'確認任務編組與信號（2.3）','','primary'):'')+b('close','返回棋桌','secondary')+'</div>';
  dialog('taskOrg',m.id+' 任務編組、階段線與信號（2.3 / 2.4）',html);
 }
 function deployment(s){
  const m=G.scenario(s.id),all=s.units.filter(u=>u.side==='friendly'),cap=m.airlift?.oneLift?m.airlift.count*3:null;
  const ids=s.offboard||[],detached=m.detachedSquads;
  let html='<p>'+h(detached?'勾選兩個留置的步兵班。':cap?'本場首波運量 '+cap+' 階。':m.airlift?'依空中突擊規劃表（11.2.1）安排各波機位與出發回合。':'勾選本場登場的單位。其餘人員留在連隊名冊。')+'</p>';
  if(s.landing?.length===3&&m.terrainSetup.landingChoice==='contiguous')html+='<label>大型 LZ <select id="landingStart">'+Array.from({length:s.cols-2},(_,x)=>opt(x,G.nameAt({x,y:1})+' 至 '+G.nameAt({x:x+2,y:1}),x===C.coord(s.landing[0]).x)).join('')+'</select></label>';
  if(m.airlift){
    const planes=A.fleet(m).filter(p=>p.arrival===1),plan=s.planes?Object.fromEntries(s.planes.flatMap(p=>p.cargo.map(id=>[id,p.key]))):A.proposed(s);
    if(m.airlift.waves?.length>1){
     html+='<div class="formation-grid" style="margin-bottom:8px">'+m.airlift.waves.slice(1).map((_,idx)=>{
      const w=idx+2,cur=(s.planes?.find(p=>p.wave===w)?.departTurn)??(w-1);
      return '<label>第 '+w+' 波離接載區回合（11.2.1）<select class="wave-depart" data-wave="'+w+'">'+[1,2,3,4,5,6,7,8].map(t=>opt(t,'第 '+t+' 回合（預計 T'+(t+1)+' 著陸）',t===cur)).join('')+'</select></label>';
     }).join('')+'</div>';
    }
    html+='<p>每枚算子選擇機位（UH-1 載 3 階、CH-47 載 12 階）。可按「拆出 1 階」將多階班拆出分遣突擊組（11.2.1）以靈活填滿 3 階機位。</p><div class="formation-grid">'+[...all,...ids].filter(u=>!A.armored(u)).map(u=>'<label>'+h(u.name)+'（'+u.steps+' 階）'+(u.steps>=2?' '+action('SplitSquad','拆出 1 階',u.id,'tiny secondary'):'')+'<select class="flight-seat" data-unit="'+h(u.id)+'">'+opt('','留置',!plan[u.id])+planes.map(p=>opt(p.key,flightNumber(m,p),plan[u.id]===p.key)).join('')+'</select></label>').join('')+'</div>';
  }else html+='<div class="formation-grid">'+[...all,...ids].filter(u=>!detached||/步兵班|第\d+班/.test(u.name)).map(u=>'<label><input class="deploy-check" type="checkbox" value="'+h(u.id)+'" '+((detached?ids:all).some(q=>q.id===u.id)?'checked':'')+'> '+h(u.name)+' · '+u.steps+'階</label>').join('')+'</div>';html+=action('ApplyDeploy','確認編組','','primary');
  dialog('campaignDeployment',m.id+' 編組與登場',html);
 }
 function flight(s){
  const curLz=($('flightLanding')?.value)||(s.landing||[])[0]||'';
  const lzCell=curLz?G.at(s,C.coord(curLz)):null;
  const occ=curLz?A.lzOccupancy(s,curLz):0,infSt=lzCell?A.groundInfantrySteps(s,lzCell):0;
  const smokeTag=lzCell?(A.hasColoredSmoke(lzCell)?'已施放彩煙':'未施放彩煙'):'';
  const items=s.planes.map(p=>{
   const statusTxt=p.destroyed?'已擊落／迫降（10.7）':p.grounded?'受損停飛（10.7）':p.arrival>s.turn?'第 '+p.arrival+' 回合到場':A.stages[p.stage];
   const cargoNames=p.cargo.map(id=>h((s.offboard||[]).find(u=>u.id===id)?.name||id)).join('、')||(p.supplyAmmo?'機槍彈藥補給':'—');
   let btns='';
   if(!p.destroyed&&!p.grounded&&p.arrival<=s.turn){
    if(p.stage===0||p.stage===4)btns=action('FlightMove','移至進場格',p.key,'tiny primary');
    else if(p.stage===1)btns=action('FlightMove','降落著陸區',p.key,'tiny primary')+' '+action('FlightLoiter','盤旋延後（11.1.2）',p.key,'tiny secondary');
    else if(p.stage===5)btns=action('FlightMove','降落著陸區',p.key,'tiny primary')+' '+action('FlightAbort','放棄返航（11.1.2）',p.key,'tiny secondary');
    else if(p.stage===2)btns=action('FlightMove','起飛返航（含後送）',p.key,'tiny primary');
    else if(p.stage===3)btns=action('FlightMove','返回接載區',p.key,'tiny secondary');
   }
   return '<tr><th>'+flightCounter(G.scenario(s.id),p)+'</th><td>'+h(statusTxt)+'</td><td>'+cargoNames+'</td><td>'+btns+'</td></tr>';
  }).join('');
  const lzSummary=curLz?'<p class="hint">目前選定著陸區 <b>'+h(curLz)+'</b>：機具＋殘骸堆疊 <b>'+occ+'/4</b>（11.1.3）・地面步兵 <b>'+infSt+'/16 階</b>（11.2.1）'+(smokeTag?'・'+h(smokeTag):'')+'。著陸與起飛將依 (11.1.5) 自動檢查敵火與反應射擊！</p>':'';
  dialog('campaignFlight','直升機管制卡（11.1 / 11.2）','<p>依規則 (11.1 / 11.2) 管理接載區、進場格、盤旋格、著陸區與返航格。可按下方按鈕一鍵推進當回波次，或逐架指定降落與盤旋。</p><label>目標著陸區 LZ <select id="flightLanding">'+(s.landing||[]).map(k=>opt(k,k,k===curLz)).join('')+'</select></label>'+lzSummary+'<div class="buttonrow">'+action('FlightWave','一鍵推進本回合直升機波次（11.2.2）','','primary wide')+'</div><table class="series-table"><thead><tr><th>機位</th><th>目前區域</th><th>搭載算子／補給</th><th>管制行動</th></tr></thead><tbody>'+items+'</tbody></table>');
 }
 function handle(a,v){
  if(!a.startsWith('cam'))return false;const s=state(),m=G.scenario(s.id);
  switch(a){
   case 'camBook':campaignIntro(v);break;
   case 'camMissions':bookPage(v);break;
   case 'camHistory':dialog('campaignHistory',C.books[v].label+'戰役背景',historyArticle(v)+b('brief','返回本場簡報','secondary'));break;
   case 'camNew':newSeries(v);break;
   case 'camLaunch':{
    const rule=$('campaignRule').value,formation=$('campaignForm')?.value;
    entryBrief(C.books[v].order[0][0],()=>switchTo(C.launch(v,rule,formation),'戰役開局'),()=>newSeries(v,rule,formation));
    break;
   }
   case 'camResume':{
    const saved=slots()['campaign-'+v];
    if(!saved)break;
    if(saved.settlement||saved.outcome){switchTo(saved);if(saved.settlement)settle();}
    else entryBrief(saved.id,()=>switchTo(saved),()=>bookPage(v),'繼續戰役・第 '+saved.turn+' 回合');
    break;
   }
   case 'camRef':{const [id,page]=v.split('|');reader(id,page);break;}
   case 'camStatus':status(s);break;
   case 'camForm':{
    const eligible=s.company.filter(u=>u.initialGrades?.length),fresh=!(s.series?.index>0)&&s.patrol===1;
    let html='<p>本場編制　'+h(s.startingForm==='mortar81'?'81 公釐迫砲分隊':'第 4 步槍排')+'</p>'+action('SwapForm',s.startingForm==='mortar81'?'改用第 4 步槍排':'改用 81 公釐分隊',s.startingForm==='mortar81'?'fourthPlatoon':'mortar81');
    if(fresh)html+='<p>初始經驗依任務書階數池預先分配。可調換各兵力階，並依規則 12.6 合併為單位經驗。</p><div class="formation-grid">'+eligible.map(u=>'<label>'+h(u.name)+' '+u.initialGrades.map((gr,i)=>'<select class="initial-rank" data-id="'+h(u.id)+'" data-i="'+i+'">'+Object.entries(C.gradeNames).map(([k,n])=>opt(k,n,k===gr)).join('')+'</select>').join('')+'</label>').join('')+'</div>'+action('ApplyRanks','套用經驗分配','','primary');
    dialog('companyForm','越南連隊編制',html);break;
   }
   case 'camSwapForm':if(edit(()=>C.switchFormation(s,v)))handle('camForm','');break;
   case 'camApplyRanks':{
    const inputs=[...document.querySelectorAll('.initial-rank')],pool=C.books.V.rosterOptions[s.startingForm].pool;
    if(Object.entries(pool).some(([g,n])=>inputs.filter(el=>el.value===g).length!==n)){tell('每種經驗的階數須符合編制表：'+Object.entries(pool).map(([g,n])=>C.gradeNames[g]+n).join('、'));break;}
    edit(()=>{for(const el of inputs){s.company.find(u=>u.id===el.dataset.id).initialGrades[Number(el.dataset.i)]=el.value;}
      for(const u of s.company.filter(u=>u.initialGrades)){u.experience=C.composite(u.initialGrades);const piece=s.units.find(p=>p.rosterId===u.id);if(piece)piece.experience=u.experience;}});close();break;
   }
   case 'camKatusa':{const available=s.company.filter(u=>u.rifle);
    dialog('katusa','韓籍班編組','<p>選兩個不同步兵班。任務書指定的經驗會隨選擇套用。</p>'+m.katusa.standalone.map((g,i)=>'<label class="formgroup">'+C.gradeNames[g]+' <select id="katusa'+i+'">'+available.map((u,j)=>opt(u.id,u.name,j===i*3)).join('')+'</select></label>').join('')+action('ApplyKatusa','套用韓籍編組','','primary'));break;}
   case 'camApplyKatusa':{
    const picks=[$('katusa0').value,$('katusa1').value];if(picks[0]===picks[1]){tell('請選兩個不同的班。');break;}
    edit(()=>{const base=C.books.K.roster;for(const u of s.company.filter(u=>u.rifle)){const i=picks.indexOf(u.id),meta=base.find(q=>q.id===u.id);u.katusa=i>=0;u.art=i>=0?C.katusaArt(i):meta.art;u.name=meta.name+(i>=0?'（韓籍班）':'');u.experience=i>=0?m.katusa.standalone[i]:meta.experience;const p=s.units.find(z=>z.rosterId===u.id);if(p)Object.assign(p,{name:u.name,art:u.art,experience:u.experience});}});close();break;}
   case 'camAttach':{
    const choices=[...s.company.filter(u=>!u.platoon&&u.art!=='co-hq'&&u.id!=='81mm Sec'&&u.steps>0),...C.attachments(m).filter(u=>!u.vehicle)];
    dialog('patrolAttachment','第 '+s.patrol+' 排巡邏配屬','<p>依本場編組表選擇參與本次巡邏的連屬單位與配屬算子。</p><div class="formation-grid">'+choices.map((u,i)=>'<label><input type="checkbox" class="patrol-extra" value="'+i+'" '+(s.units.some(p=>p.id==='company-'+u.id)?'checked':'')+'> '+h(u.name)+'</label>').join('')+'</div>'+action('ApplyAttach','確認巡邏編組','','primary'));break;}
   case 'camApplyAttach':{
    const choices=[...s.company.filter(u=>!u.platoon&&u.art!=='co-hq'&&u.id!=='81mm Sec'&&u.steps>0),...C.attachments(m).filter(u=>!u.vehicle)];
    const selected=[...document.querySelectorAll('.patrol-extra:checked')].map(el=>choices[Number(el.value)]);
    edit(()=>{s.patrolAttached=selected.map(u=>u.id);(s.patrolAttachedBy??={})[s.patrol]=selected.map(u=>u.id);s.units=s.units.filter(u=>!choices.some(z=>u.id==='company-'+z.id));
     const pos=s.units.find(u=>u.side==='friendly')||s.map[0];for(const u of selected)s.units.push({...G.piece('company-'+u.id,u.name,u.id,u.steps,pos.x,pos.y,'friendly',u.art),rosterId:u.attachment?null:u.id,experience:u.experience,ammo:u.ammo,skills:structuredClone(u.skills||[])});});close();break;
   }
   case 'camTaskOrg':taskOrgDialog(s);break;
   case 'camTaskOrgEven':{
    if(s.phase!=='setup')break;
    const hasPlt4=s.units.some(u=>u.side==='friendly'&&(/第\s*4\s*排|vn-hq4|4 PLT/i.test((u.name||'')+' '+(u.id||''))));
    const plts=hasPlt4?[1,2,3,4]:[1,2,3];
    edit(()=>{
     assignableUnits(s).forEach((u,idx)=>{
      const p=String(plts[idx%plts.length]);
      u.taskPlatoon=p;
      const pHq=s.units.find(x=>x.side==='friendly'&&!x.casualty&&String(x.platoon||'')===p&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((x.name||'')+' '+(x.id||'')));
      if(pHq){u.x=pHq.x;u.y=pHq.y;}
     });
     s.pyroPlan||={red:'advancePL',green:'shiftSmoke',white:'rallyWithdraw'};
     G.note(s,'已依 (2.3.2) 將連屬武器與配屬部隊平均指派至各步槍排指揮部，並移至與所屬排部相同的集結牌上。');
    });
    taskOrgDialog(s);break;
   }
   case 'camApplyTaskOrg':{
    if(s.phase!=='setup'){tell('依規則 (2.3.3 / 2.3.4)，任務進行中不得更改排級編組或信號煙火指示。');break;}
    edit(()=>{
     for(const sel of document.querySelectorAll('.task-org-plt')){
      const u=s.units.find(x=>x.id===sel.dataset.unit);
      if(u){
       if(sel.value){
        u.taskPlatoon=sel.value;
        const pHq=s.units.find(x=>x.side==='friendly'&&!x.casualty&&String(x.platoon||'')===String(sel.value)&&/排部|排指揮部|^hq\d*$|^vn-hq4$/i.test((x.name||'')+' '+(x.id||'')));
        if(pHq){u.x=pHq.x;u.y=pHq.y;}
       }else delete u.taskPlatoon;
      }
     }
     const pl1=Number($('plLine1')?.value||0),pl2=Number($('plLine2')?.value||0);
     const pls=[...new Set([pl1,pl2].filter(r=>r>=1&&r<=s.rows))].sort((a,b)=>a-b);
     s.phaseLines=pls;
     const netSel=$('coTacModeSel')?.value;
     if(netSel==='phone'||netSel==='radio'){
      const prevNet=s.coTacMode||'radio';
      s.coTacMode=netSel;
      if(netSel==='phone'&&prevNet!=='phone'){
       let wires=4;
       for(const u of s.units.filter(x=>x.side==='friendly'&&!x.casualty&&/連指揮部|排部|排指揮部|副官/.test(x.name))){
        if(wires>0){u.phoneWire=(u.phoneWire||0)+1;wires--;}
       }
      }else if(netSel==='radio'&&prevNet==='phone'){
       for(const u of s.units.filter(x=>x.side==='friendly'))delete u.phoneWire;
      }
     }
     const plan={};
     for(const sel of document.querySelectorAll('.pyro-plan-sel'))plan[sel.dataset.color]=sel.value;
     if(Object.keys(plan).length)s.pyroPlan=plan;
     const assignedCnt=assignableUnits(s).filter(u=>u.taskPlatoon).length;
     G.note(s,'已完成任務編組（2.3.2–2.3.4）：指派 '+assignedCnt+' 個單位隸屬各排'+(pls.length?'，設置階段線 '+pls.map((r,i)=>'PL'+(i+1)+'(第'+r+'列)').join('、'):'')+'，並鎖定信號煙火計畫。');
    });
    close();break;
   }
   case 'camFieldPromote':fieldPromote(s);break;
   case 'camApplyFieldPromote':{
    const u=s.units.find(x=>x.id===v);
    if(!u||u.retryPromoted||u.experience==='veteran'||u.katusa)break;
    const cost=(u.steps||1)*(u.experience==='green'?1:3);
    const ok=edit(()=>{
     if(m.mode==='patrol'){
      const p=[1,2,3].find(k=>s.patrolAttachedBy?.[k]?.includes(u.rosterId)&&((s.patrolHistory?.[k-1]?.xp||0)-((s.patrolSpentBy?.[k])||0))>=cost);
      if(!p)return false;
      (s.patrolSpentBy??={})[p]=((s.patrolSpentBy?.[p])||0)+cost;
     }else{
      if(S.total(s)-(s.retrySpentXp||0)<cost)return false;
      s.retrySpentXp=(s.retrySpentXp||0)+cost;
     }
     const nextGrade=u.experience==='green'?'line':'veteran';
     u.experience=nextGrade;u.retryPromoted=true;
     const meta=s.company?.find(c=>c.id===u.rosterId);
     if(meta)meta.experience=nextGrade;
     G.note(s,'依規則 ('+(m.mode==='patrol'?'12.3.1':'3.9 / 12.1')+') 花費 '+cost+' XP 將 '+u.name+' 提升為'+C.gradeNames[nextGrade]+'！');
     return true;
    });
    if(ok)fieldPromote(s);else tell('可用經驗點不足或不符合晉升條件。');
    break;
   }
   case 'camSettle':settle();break;
   case 'camDeploy':deployment(s);break;
   case 'camSplitSquad':{if(edit(()=>A.splitSquad(s,v)))deployment(s);break;}
   case 'camFlight':flight(s);break;
   case 'camFlightMove':{if(edit(()=>{const ok=A.move(s,v,$('flightLanding')?.value);if(ok)s.airMovedTurn=s.turn;return ok;}))flight(s);break;}
   case 'camFlightLoiter':{if(edit(()=>{const ok=A.move(s,v,'',{loiter:true});if(ok)s.airMovedTurn=s.turn;return ok;}))flight(s);break;}
   case 'camFlightAbort':{if(edit(()=>{const ok=A.move(s,v,'',{abort:true});if(ok)s.airMovedTurn=s.turn;return ok;}))flight(s);break;}
   case 'camFlightWave':{if(edit(()=>{const ok=A.advanceWaveCycle(s,$('flightLanding')?.value);if(ok)s.airMovedTurn=s.turn;return ok;}))flight(s);break;}
   case 'camApplyDeploy':{
    if(m.airlift){
     const assignments=Object.fromEntries([...document.querySelectorAll('.flight-seat')].map(e=>[e.dataset.unit,e.value])),start=$('landingStart')?Number($('landingStart').value):null;
     const waveTurns=Object.fromEntries([...document.querySelectorAll('.wave-depart')].map(e=>[Number(e.dataset.wave),Number(e.value)]));
     if(!edit(()=>{if(!A.commit(s,assignments,waveTurns))return false;if(start!==null){s.map.forEach(c=>c.marks=c.marks.filter(z=>z!=='著陸區 LZ'));s.landing=[0,1,2].map(i=>G.nameAt({x:start+i,y:1}));s.landing.forEach(k=>G.at(s,C.coord(k)).marks.push('著陸區 LZ'));}return true;}))tell('請核對每個機位容量。分波任務須替每枚登場算子指定機位。');else close();break;
    }
    const picked=new Set([...document.querySelectorAll('.deploy-check:checked')].map(e=>e.value));
    const pool=[...s.units.filter(u=>u.side==='friendly'),...(s.offboard||[])];
    const deployed=pool.filter(u=>m.detachedSquads?!picked.has(u.id):picked.has(u.id));
    if(m.detachedSquads&&picked.size!==m.detachedSquads){tell('請選擇兩個步兵班。');break;}
    if(!deployed.length||m.airlift?.oneLift&&deployed.reduce((n,u)=>n+u.steps,0)>m.airlift.count*3){tell('請選擇符合運量的登場兵力。');break;}
    const start=$('landingStart')?Number($('landingStart').value):null;
    edit(()=>{
      if(start!==null){s.map.forEach(c=>c.marks=c.marks.filter(z=>z!=='著陸區 LZ'));s.landing=[0,1,2].map(i=>G.nameAt({x:start+i,y:1}));s.landing.forEach(k=>G.at(s,C.coord(k)).marks.push('著陸區 LZ'));deployed.forEach((u,i)=>Object.assign(u,C.coord(s.landing[i%3])));}
      s.offboard=pool.filter(u=>!deployed.includes(u));s.units=[...s.units.filter(u=>u.side!=='friendly'),...deployed];s.deploymentConfirmed=true;
    });close();break;
   }
   case 'camSkip':dialog('skipPatrol','略過第 '+s.patrol+' 排巡邏','<p>本排將記錄為未出發，取得 0 XP。</p>'+action('SkipYes','確認略過','','primary')+' '+b('close','返回'));break;
   case 'camSkipYes':{const next=S.nextPatrol(s,true);if(next){switchTo(next,'巡邏交接');if(next.outcome)result();}break;}
   case 'camReport':{
    const n=id=>Number($(id)?.value||0);
    const ok=edit(()=>S.ledger(s,'report',{extra:n('extra'),captured:n('captured'),lost:n('lost'),lat:n('lat'),patrolExtra:[1,2,3].map(i=>n('extra'+i))}));
    if(ok)settle();else tell('請核對人數及經驗數字。');break;}
   case 'camLedger':{const [command,index,idx]=v.split('|'),row=s.settlement?.rows[Number(index)],skill=$('seriesSkill')?.value;
    if(edit(()=>S.ledger(s,command,{id:row?.id,index:Number(idx),grade:idx,skill})))settle();else tell('可用兵力、經驗或輪調條件尚未符合。');break;}
   case 'camNext':{
    if(S.canAdvance(s,v))entryBrief(v,()=>switchTo(S.advance(s,v),'戰役推進・進入下一個任務'),settle);
    else tell('請先完成任務間輪調。');
    break;
   }
   case 'camMapTools':mapTools(s);break;
   case 'camMapApply':{
    if(v==='urbanize'){
     if(edit(()=>{const n=window.FOF_URBAN?.urbanizeMapCards(s)||0;if(!n)return false;G.note(s,'已依第 13 章（13.1）將地圖上 '+n+' 張村莊／教堂／農場牌轉換為多區域城鎮地形牌！');return true;}))close();
     else tell('地圖上沒有可轉換的村莊／教堂／農場地形牌。');
     break;
    }
    if(edit(()=>C.adjustMap(s,v))){close();}else tell('此地圖已達範圍上限。');break;}
   default:return false;
  }return true;
 }
 function mapTools(s){const m=G.scenario(s.id);
   let html='<p>依任務事件或任務書授權的擴圖條件調整。</p>';
   if(m.maxAdditionalRows&&s.rows===m.rows)html+=action('MapApply','新增前方一列','row');
   if(['K3','K4','VN5'].includes(s.id))html+='<p>主抵抗線在第 '+(s.mlr||2)+' 列上方。</p>'+action('MapApply','前移主抵抗線','mlr+')+action('MapApply','後移主抵抗線','mlr-');
   if(['K6','K7','N6','N7'].includes(s.id))html+=action('MapApply','新增左側縱欄','left')+action('MapApply','新增右側縱欄','right');
   const hasTown=s.map.some(c=>c.y&&!c.faceDown&&!c.urban&&['village','church','farm'].includes(String(G.terrain(c.t)?.type||'').toLowerCase()));
   if(hasTown)html+='<p>城鎮街廓選項（13.1）：將地圖上的村莊、教堂與農場轉為具四側街道、建築與圍院的城鎮戰地形牌。</p>'+action('MapApply','啟用城鎮街廓區域（13.1）','urbanize','primary');
   dialog('mapTools','任務地圖',html);
 }
 return {directory,missionBriefing,reader,setupPanel,status,handle,form};
};
})();
