/* Display complete card fronts in draw order with clear reason, step & attacker-vs-target context. */
(() => {
'use strict';
const dialog=document.getElementById('drawViewer'), pictures=document.getElementById('drawFaces');
const duelBox=document.getElementById('drawDuelBox');
const count=document.getElementById('drawCount'), finish=document.getElementById('drawFinish');
const back=document.getElementById('drawPrev'), forward=document.getElementById('drawNext');
let entries=[],offset=0,enlarged=null,onClose=null,baseDesc='',duelHtml='',hasMotionAfter=false;
const pad=id=>String(id).padStart(2,'0');
const pageCap=()=>window.innerWidth<=640?4:8;
function cardZoneSummary(id){
 if(id===51)return '重洗牌（2.2.3）：不計入本次要求抽牌張數；完成當次抽牌後將全副 51 張洗混。';
 const c=window.FOF?.card?.(id);
 if(!c)return '';
 const icons=[c.contact&&'Contact',c.cover&&'Cover',c.rally&&'Rally',c.spot&&'準星',c.infiltrate&&'滲透',c.grenade&&'榴彈',c.bursts>0&&('爆炸×'+c.bursts),c.short&&'Short',c.hq&&'HQ',(c.jam||c.id===38||c.id===49)&&'卡彈Jam'].filter(Boolean).join('・')||'無圖示';
 return '2.8 判讀｜命令 '+c.command+'/'+c.initiative+' ｜ 嘗試區：'+icons+'（AT +'+c.at+'）｜ 命中 老'+c.hitEffect.veteran+'/般'+c.hitEffect.line+'/新'+c.hitEffect.green+' ｜ R6='+c.rand[6]+'・R10='+c.rand[10];
}
function render(){
 const cap=pageCap();
 const zoom=enlarged!==null;
 const list=zoom?[entries[enlarged]]:entries.slice(offset,offset+cap);
 const mobile=window.innerWidth<=640;
 const maxCols=mobile?2:4;
 const cols=Math.min(maxCols,Math.max(1,list.length<=maxCols?list.length:Math.ceil(list.length/2)));
 const rows=Math.ceil(list.length/cols);
 pictures.style.setProperty('--draw-cols',cols);
 const availableW=(innerWidth*(mobile?.92:.9)-36-(cols-1)*12)/cols;
 const duelH=duelBox&&!duelBox.hidden?76:0;
 const availableH=(innerHeight*.9-190-duelH)/rows-58;
 let width=Math.floor(Math.max(mobile?112:96,Math.min(mobile?210:280,availableW,availableH*5/7)));
 if(zoom)width=Math.floor(Math.min(mobile?280:380,innerWidth*.84,(innerHeight*.9-210)*5/7));
 pictures.style.setProperty('--draw-width',width+'px');
 pictures.replaceChildren();
 for(const [i,entry] of list.entries()){
  const figure=document.createElement('figure'),caption=document.createElement('figcaption');
  const order=document.createElement('span'),title=document.createElement('strong');
  order.className='draw-why';
  if(entry.id===51){
   order.textContent='🔄 翻出重洗牌（規則 2.2.3 不計入張數，自動補抽下一張）';
   title.textContent='重洗牌（Reshuffle）';
  }else{
   order.textContent=entry.why;
   title.textContent='行動牌 #'+pad(entry.id)+(entry.subIdx?'（第 '+entry.subIdx+'/'+entry.subTotal+' 張）':'');
  }
  caption.append(order,title);
  if(entry.detail&&entry.id!==51){
   const det=document.createElement('em');
   det.className='draw-detail';
   det.textContent=entry.detail;
   caption.append(det);
  }
  const btn=document.createElement('button'),img=document.createElement('img');
  btn.type='button';btn.className='draw-face';btn.disabled=entries.length===1;
  btn.title=zoom?'返回並排檢視':'點擊放大單張檢視';btn.setAttribute('aria-label',title.textContent+'・'+btn.title);
  img.width=750;img.height=1050;img.src='assets/action/'+pad(entry.id)+'.webp';img.alt=title.textContent+' 完整正面';img.draggable=false;
  btn.append(img);btn.onclick=()=>{enlarged=zoom?null:offset+i;render();};figure.append(caption,btn);pictures.append(figure);
 }
 const index=zoom?enlarged:offset,last=zoom?index:Math.min(entries.length-1,index+cap-1);
 count.textContent=(index+1)+(last===index?'':'–'+(last+1))+' / '+entries.length+' 張';
 back.disabled=index===0;forward.disabled=last>=entries.length-1;
 finish.textContent=onClose&&last<entries.length-1?'下一頁 ('+(last+2)+'–'+entries.length+')':onClose?(hasMotionAfter?'讀畢，觀看棋盤動畫 ▸':'讀畢，繼續'):'返回棋桌';
 const hint=document.getElementById('drawHint');
 const autoHint=baseDesc||(list.length===1?cardZoneSummary(list[0].id):'');
 if(hint){hint.textContent=autoHint;hint.hidden=!autoHint;}
 dialog.scrollTop=0;
}
function change(d){
 const cap=pageCap();
 if(enlarged!==null){enlarged=Math.max(0,Math.min(entries.length-1,enlarged+d));offset=Math.floor(enlarged/cap)*cap;}
 else offset=Math.max(0,Math.min(Math.floor((entries.length-1)/cap)*cap,offset+d*cap));
 render();
}
function dismiss(){
 const done=onClose;onClose=null;hasMotionAfter=false;dialog.close();entries=[];if(done)done();
}
function show(groups,heading,description,done,opts={}){
 if(dialog.open)return;
 entries=groups.flatMap(group=>{
  const nonReshuffle=group.ids.filter(x=>x!==51);
  let nrIdx=0;
  return group.ids.map(id=>{
   if(id===51)return {id,why:group.why,detail:''};
   nrIdx++;
   return {id,why:group.why,detail:group.detail||'',subIdx:nonReshuffle.length>1?nrIdx:0,subTotal:nonReshuffle.length};
  });
 });
 if(!entries.length)return;
 offset=0;enlarged=null;onClose=done||null;baseDesc=description||'';
 duelHtml=opts?.duelHtml||'';
 hasMotionAfter=Boolean(opts?.hasMotion);
 if(duelBox){duelBox.innerHTML=duelHtml;duelBox.hidden=!duelHtml;}
 document.getElementById('drawHeading').textContent=heading;
 const hint=document.getElementById('drawHint');hint.textContent=baseDesc;hint.hidden=!baseDesc;
 dialog.showModal();render();finish.focus({preventScroll:true});
}
finish.onclick=()=>{if(onClose&&!forward.disabled)change(1);else dismiss();};
back.onclick=()=>change(-1);forward.onclick=()=>change(1);
window.addEventListener('resize',()=>{if(dialog.open)render();});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(enlarged!==null){enlarged=null;render();}else dismiss();});
dialog.addEventListener('keydown',e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowLeft'?-1:1);}
});
function setHasMotion(v){hasMotionAfter=Boolean(v);if(dialog.open)render();}
window.FOF_DRAW_VIEW={show,isOpen:()=>dialog.open,setHasMotion};
})();
