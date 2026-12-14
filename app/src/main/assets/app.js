import {titles,dayKey,dayNumber,streak,cells,challenge,start,trace,placeMask,sortedShape,uniqueIndex,inZone,record} from './engine.js';
import {icon} from './icons.js';
import {drawGame,help,updateBeam,showShapes,scoreText} from './games.js';

const app=document.querySelector('#app'), sheet=document.querySelector('#sheet');
const $=sel=>app.querySelector(sel);
const storage='arcadaily.v1';
let state={history:{},saved:{},sound:true,haptic:true};
let view='home',run,board,selected=null,lock=false,clock=0,delay=0,toast=0,phase='',startedAt=0;
let activeDate=dayKey(), audio,drag;
try {Object.assign(state,JSON.parse(localStorage.getItem(storage)))} catch {notice('O histórico local não pôde ser lido.')}
function notice(msg){
  const node=document.querySelector('#notice');
  node.textContent=msg;
  clearTimeout(toast);
  toast=setTimeout(()=>node.textContent='',2400);
}
function save(){
  try{localStorage.setItem(storage,JSON.stringify(state))}
  catch {notice('Sem espaço para salvar no aparelho.')}
}
function persist(){
  if(!run.practice){
    state.saved[run.game]=run;
    save();
  }
}
function chime(freq=510,duration=.08,haptic=false){
  if(haptic&&state.haptic){
    if(window.Device)window.Device.tap();
    else navigator.vibrate?.(15);
  }
  if(!state.sound || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    if(audio.state==='suspended')audio.resume();
    const oscillator=audio.createOscillator(),volume=audio.createGain();
    oscillator.type='sine';
    oscillator.frequency.value=freq;
    volume.gain.setValueAtTime(.09,audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(); oscillator.stop(audio.currentTime+duration);
  } catch { /* Sound is optional. */ }
}
function stop(){
  cancelAnimationFrame(clock);
  clearTimeout(delay);
  clearDrag();
}
function overlay(title,body,controls){
  stop();
  sheet.innerHTML='<h2 id="sheet-title">'+title+'</h2>'+body+controls.map(([act,text],i)=>
    '<button data-act="'+act+'" class="'+(i?'cream':'hot')+'">'+text+'</button>').join('');
  if(!sheet.open)sheet.showModal();
}
const brand='<div class="brand">Arcadaily<svg viewBox="0 0 180 14" aria-hidden="true"><path d="M1 13 Q40 -2 109 4 Q170 10 178 1 Q178 16 109 10 Q48 5 1 13" fill="currentColor"/></svg></div>';
const tiles=[
  [29,503,410,397,183,813,103,72],[454,503,415,397,607,813,103,72],
  [25,916,844,284,121,1061,110,92],[27,1212,414,368,174,1476,109,80],
  [454,1212,415,368,606,1476,109,80]
];
// Use per-card illustration regions from the approved artwork. All badges, interactions,
// daily data, navigation and game boards are live, independent controls.
function tile(game,i){
  const [x,y,w,h,bx,by,bw,bh]=tiles[i],pct=n=>n*100+'%';
  const result=state.history[activeDate]?.[game];
  const status=state.saved[game]?'pause':result?.star?'star':result?'check':'play';
  const label={check:'concluído',star:'estrela conquistada',pause:'retomar',play:'jogar'}[status];
  const art='background-size:'+pct(898/w)+' '+pct(1752/h)+';background-position:'+pct(x/(898-w))+' '+pct(y/(1752-h));
  const badge='left:'+pct((bx-x)/w)+';top:'+pct((by-y)/h)+';width:'+pct(bw/w)+';height:'+pct(bh/h);
  return '<button class="tile '+game+'" style="'+art+'" aria-label="'+game+', '+label+'" data-game="'+game+'"><span class="badge '+status+'" style="'+badge+'">'+icon(status)+'</span></button>';
}
function navigate(next='home'){
  stop();
  sheet.close();
  run=null;view=next;activeDate=dayKey();
  const count=streak(state.history,activeDate);
  const completed=Object.keys(state.history[activeDate]||{}).length;
  const nav=['home','history','profile'].map((pane,i)=>'<button data-nav="'+pane+'" class="'+(pane===view?'chosen':'')+'">'+icon(pane)+['Início','Histórico','Perfil'][i]+'</button>').join('');
  const title={home:'Desafios do dia',history:'Histórico',profile:'Perfil'}[view];
  const steps=cells(5).map(i=>i<completed?'<b class="done">'+icon('check')+'</b>':'<b></b>').join('');
  const line=view==='home'?'<div class="steps">'+completed+'/5 '+steps+'</div>':'';
  app.innerHTML='<div class="page lobby"><header class="beach">'+brand+
   '<button class="streak cream" data-act="streak">'+icon('flame')+count+(count===1?' dia':' dias')+'</button>'+
   '<div class="daily"><h1>'+title+'</h1>'+line+'</div></header>'+
   (view==='home'?'<div class="tiles">'+titles.map(tile).join('')+'</div>':panel())+
   '<nav class="cream">'+nav+'</nav></div>';
}
function panel(){
  const entries=Object.entries(state.history).sort(([a],[b])=>b.localeCompare(a));
  const total=entries.flatMap(([,games])=>Object.values(games));
  const metric=(n,desc)=>'<strong>'+n+'</strong> '+desc;
  const summary='<div class="summary">'+metric(total.length,'desafios')+metric(total.filter(r=>r.star).length,'estrelas')+'</div>';
  if(view==='profile'){
    const toggle=(key,name)=>'<button class="pref" data-pref="'+key+'" aria-pressed="'+state[key]+'">'+name+'<span>'+ (state[key]?'Ligado':'Desligado')+'</span></button>';
    return '<section class="panel cream">'+summary+toggle('sound','Som')+(window.Device||navigator.vibrate?toggle('haptic','Vibração'):'')+
     '<button data-act="practice" class="hot">Treino livre</button><p>Suas partidas ficam neste aparelho. Os desafios mudam à meia-noite, mesmo sem internet.</p><small>Arcadaily · Clube Solar · 0.1.1</small></section>';
  }
  return '<section class="panel cream">'+summary+(entries.length?entries.map(([date,records])=>
    '<h3>'+new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'long',year:'numeric'})+'</h3>'+
    titles.filter(k=>records[k]).map(k=>'<div class="record">'+icon(records[k].star?'star':'check')+k+'<span>'+scoreText(k,records[k])+'</span></div>').join('')
  ).join(''):'<h3>Seu primeiro desafio</h3><p>Termine uma partida diária para ver seu resultado aqui. Guardamos o melhor de cada dia.</p><button class="hot" data-nav="home">Escolher jogo</button>')+'</section>';
}
function enter(game,practice=false,restore=true){
  if(run&&run.practice&&!practice){
    run=null;
    navigate();
  }
  const old=state.saved[game];
  if(!practice&&restore&&old&&old.key!==dayKey()){
    overlay('Partida de outro dia','<p>'+game+' · '+old.key.split('-').reverse().join('/')+'</p><p>Se continuar, o resultado contará para a data de início. Começar o de hoje substitui a partida pendente.</p>',
      [['old:'+game,'Continuar'],['new:'+game,'Começar o de hoje'],['close','Voltar']]);
    return;
  }
  let seed=dayNumber(dayKey());
  if(practice)seed+=1+Math.floor(Math.random()*364);
  run=practice||!restore||!old?start(game,dayKey(),practice,seed):old;
  view='game';selected=null;
  board=challenge(game,run.seed);
  persist();
  renderGame();
}
function renderGame(){
  stop();sheet.close();lock=false;
  const game=run.game;
  phase='play';
  app.innerHTML=drawGame(run,board,brand,state.sound);
  if(game==='Echo')memory();
  if(game==='Pulse')preparePulse(false);
  if(game==='Mosaic')mosaic();
  if(game==='Prism')updateBeam(app,board,run.bits);
}
function finish(){
  stop();lock=true;phase='finished';
  const r=record(state.history,run);
  if(!run.practice){delete state.saved[run.game];save()}
  chime(880,.42,true);
  const title=r.star?'Estrela conquistada!':run.practice?'Treino concluído!':'Desafio concluído!';
  const goal=r.low?'Resolva em '+r.goal+(run.game==='Prism'?' giros':' colocações'):'Faça pelo menos '+r.goal+' acertos';
  const detail=r.star?'Você atingiu a meta.':goal+' para ganhar a estrela.';
  overlay(title,'<div class="medal">'+icon(r.star?'star':'check')+'</div><h3>'+run.game+' · '+scoreText(run.game,r)+'</h3><p>'+detail+'</p>',
    [['home','Voltar ao início'],['again',run.practice?'Novo treino':'Jogar novamente'],[run.practice?'daily':'train',run.practice?'Desafio do dia':'Treino livre']]);
}
function nextRound(score,time){
  lock=true;
  run.hits.push(score);
  run.round++;
  run.picks=[];
  if(run.round===board.length) {finish();return}
  persist();
  delay=setTimeout(run.game==='Pulse'?advancePulse:renderGame,time);
}
function memory(){
  const targets=board[run.round];
  const pads=[...app.querySelectorAll('[data-cell]')];
  function recall(){
    phase='recall';
    $('.instruction').textContent='Toque nas casas que acenderam';
    pads.forEach((el,i)=>{
      el.classList.toggle('lit',run.picks.includes(i));
      el.setAttribute('aria-pressed',String(run.picks.includes(i)));
    });
    $('.meter').innerHTML=run.picks.length+' / '+targets.length;
  }
  if(run.picks.length){recall();return}
  phase='memorize';
  targets.forEach(i=>{pads[i].classList.add('lit');pads[i].setAttribute('aria-pressed','true')});
  startedAt=performance.now();
  function tick(now){
    const t=Math.max(0,3000-(now-startedAt));
    $('.fill').style.transform='scaleX('+t/3000+')';
    const seconds=Math.ceil(t/1000)+' s';
    if($('.seconds').textContent!==seconds) $('.seconds').textContent=seconds;
    if(t>0)clock=requestAnimationFrame(tick);
    else {recall();chime(700)}
  }
  clock=requestAnimationFrame(tick);
}
function pick(i){
  if(lock||sheet.open)return;
  const row=board[run.round];
  if(run.game==='Echo'&&phase==='recall'&&!run.picks.includes(i)){
    run.picks.push(i);
    const pad=$('[data-cell="'+i+'"]');
    pad.setAttribute('aria-pressed','true');pad.classList.add('lit');chime(425+i*17,.12,true);
    $('.meter').textContent=run.picks.length+' / '+row.length;
    if(run.picks.length!==row.length){persist();return}
    let score=0;
    for(const j of new Set([...row,...run.picks])){
      const ok=row.includes(j)&&run.picks.includes(j);
      if(ok)score++;
      $('[data-cell="'+j+'"]').classList.add(ok?'right':row.includes(j)?'missed':'wrong');
    }
    nextRound(score,930);
  }else if(run.game==='Solo'){
    const answer=uniqueIndex(row);
    $('[data-cell="'+answer+'"]').classList.add('right');
    if(i!==answer)$('[data-cell="'+i+'"]').classList.add('wrong');
    chime(answer===i?700:175,.19,true);
    nextRound(Number(i===answer),710);
  }else if(run.game==='Prism'){
    const id=board.mirrors.indexOf(i);
    if(id<0)return;
    run.bits^=1<<id;
    run.moves++;
    chime(555,.1,true);
    $('.sub').textContent=run.moves+(run.moves===1?' giro':' giros');
    if(updateBeam(app,board,run.bits))finish();
    else persist();
  }else if(run.game==='Mosaic'){
    if(selected!==null)place(i);
    else notice('Escolha uma peça abaixo do tabuleiro.');
  }
}
// Keep the deck and the illustrated header mounted between attempts.
function advancePulse(){
  const [,left,width]=board[run.round];
  $('.sub').textContent='Tentativa '+(run.round+1)+'/10';
  $('.zone').style.left=left+'%';
  $('.zone').style.width=width+'%';
  $('.marker').style.transform='';
  $('.pulse-btn').classList.remove('right','wrong');
  const dots=app.querySelectorAll('.dots i');
  const scored=run.hits[run.round-1];
  dots[run.round-1].className=scored?'hit':'miss';
  dots[run.round-1].innerHTML=scored?icon('check'):'×';
  dots[run.round].className='active';
  lock=false;
  preparePulse(true);
}
function preparePulse(automatic){
  phase='ready';
  $('.instruction').textContent=automatic?'Prepare-se para a próxima passagem':'Toque para iniciar a passagem';
  $('.pulse-btn').textContent=automatic?'PRÓXIMA':'INICIAR';
  if(automatic)delay=setTimeout(launch,750);
}
function launch(){
  if(phase!=='ready'||sheet.open)return;
  phase='sweep';
  clearTimeout(delay);
  $('.instruction').textContent='Toque quando o marcador entrar na faixa';
  $('.pulse-btn').textContent='TOCAR';
  const marker=$('.marker'),duration=board[run.round][0];
  const width=marker.parentElement.clientWidth;
  startedAt=performance.now();
  function tick(now){
    const elapsed=Math.max(0,now-startedAt);
    marker.style.transform='translate3d('+(width*Math.min(1,elapsed/duration))+'px,0,0)';
    if(elapsed>=duration)resolvePulse(elapsed);
    else clock=requestAnimationFrame(tick);
  }
  clock=requestAnimationFrame(tick);
}
function resolvePulse(elapsed){
  cancelAnimationFrame(clock);
  phase='feedback';
  const hit=inZone(board[run.round],elapsed);
  const marker=$('.marker');
  marker.style.transform='translate3d('+(marker.parentElement.clientWidth*Math.min(1,elapsed/board[run.round][0]))+'px,0,0)';
  $('.pulse-btn').textContent=hit?'ACERTOU!':'QUASE!';
  $('.pulse-btn').classList.add(hit?'right':'wrong');
  chime(hit?770:160,.2,true);
  nextRound(Number(hit),680);
}
function pulse(at=performance.now()){
  if(lock||sheet.open)return;
  if(phase==='ready')launch();
  else if(phase==='sweep')resolvePulse(Math.max(0,at-startedAt));
}

function mosaic(){
  const undo=$('[data-act="undo"]');
  undo.disabled=!run.placed.length;
  $('.sub').textContent=run.placed.length+'/4 peças';
  showShapes(app,run,board,selected);
}
function maskAt(i,anchor){
  const occupied=run.placed.reduce((mask,item)=>mask|item.mask,board.holes);
  return placeMask(sortedShape(board.shapes[selected]),i,occupied,anchor);
}
function place(i,anchor=0){
  const mask=maskAt(i,anchor);
  if(!mask){notice('A peça não encaixa aqui.');chime(170);return}
  run.placed.push({id:selected,mask});
  run.moves++;selected=null;chime(655,.16,true);
  mosaic();
  if(run.placed.length===4)finish();else persist();
}
function clearDrag(){
  if(!drag)return;
  drag.ghost?.remove();
  drag=null;
  app.querySelectorAll('.preview').forEach(el=>el.classList.remove('preview'));
}
function dragCell(e){
  const rect=$('.mosaic-grid').getBoundingClientRect();
  const x=Math.floor((e.clientX-rect.x)*4/rect.width);
  const y=Math.floor((e.clientY-rect.y)*4/rect.height);
  return x>=0&&x<4&&y>=0&&y<4?x+4*y:-1;
}
app.addEventListener('pointerdown',e=>{
  if(lock||sheet.open||!e.isPrimary||e.button!==0)return;
  if(e.target.closest('.pulse-btn')) {pulse(e.timeStamp); return}
  const piece=e.target.closest('[data-piece]');
  if(!piece)return;
  const id=Number(piece.dataset.piece);
  drag={id,anchor:Number(e.target.dataset.anchor||0),startX:e.clientX,startY:e.clientY,pointer:e.pointerId,piece};
  piece.setPointerCapture(e.pointerId);
});
app.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
    selected=drag.id;
    drag.ghost=drag.piece.firstElementChild.cloneNode(true);
    drag.ghost.classList.add('ghost');
    app.append(drag.ghost);
  }
  drag.ghost.style.left=e.clientX+'px';
  drag.ghost.style.top=e.clientY+'px';
  const mask=maskAt(dragCell(e),drag.anchor);
  app.querySelectorAll('[data-cell]').forEach(el=>el.classList.toggle('preview',!!(mask&(1<<Number(el.dataset.cell)))));
});
app.addEventListener('pointercancel',clearDrag);
app.addEventListener('pointerup',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const {ghost,id,anchor}=drag;
  clearDrag();
  if(ghost){
    const i=dragCell(e);
    if(i>=0)place(i,anchor);else mosaic();
  }else{
    selected=selected===id?null:id;
    mosaic();chime();
  }
});
function pause(info=false){
  if(!run||phase==='finished')return;
  if(lock){renderGame()}
  overlay(info?run.game:'Pausa',info?'<p>'+help[run.game]+'</p>':'<p>'+run.game+' · '+(run.practice?'Treino livre':'Desafio do dia')+'</p>',
    info?[['resume','Entendi']]:[['resume','Continuar'],['help','Como jogar'],['again','Reiniciar'],['home','Voltar ao início']]);
}
function resume(){
  sheet.close();
  if(!run)return;
  if((run.game==='Echo'&&phase==='memorize')||run.game==='Pulse'||lock)renderGame();
}
function switchMode(){
  overlay(run.practice?'Desafio do dia':'Treino livre',
    '<p>'+(run.practice?'Sair do treino e abrir a partida diária?':'Jogue outros desafios sem alterar sua sequência. A partida diária fica salva.')+'</p>',
    [[run.practice?'daily':'train',run.practice?'Abrir desafio':'Começar treino'],['resume','Continuar partida']]);
}
const actions={
  home:()=>navigate(),close:()=>run?resume():sheet.close(),pause:()=>pause(),help:()=>pause(true),resume,
  streak:()=>overlay('Sequência','<p>Complete pelo menos um desafio por dia para manter a chama acesa. Cada dia vale uma vez. O treino livre não conta.</p>',[['close','Entendi']]),
  practice:()=>overlay('Treino livre','<p>Escolha um jogo para praticar.</p>',[...titles.map(g=>['train:'+g,g]),['close','Voltar']]),
  mode:switchMode,
  train:g=>enter(g||run.game,true),
  daily:()=>enter(run.game,false),
  again:()=>enter(run.game,run.practice,false),
  old:g=>{run=state.saved[g];board=challenge(g,run.seed);view='game';selected=null;renderGame()},
  new:g=>enter(g,false,false),
  sound:()=>{
    state.sound=!state.sound;save();
    $('[data-act="sound"]').innerHTML=icon(state.sound?'sound':'mute');
    chime();
  },
  undo:()=>{if(run.placed.length){run.placed.pop();selected=null;persist();mosaic();chime(350)}}
};
function handle(e){
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const {act,cell,game,nav,pref,piece}=btn.dataset;
  if(act){
    const [action,arg]=act.split(':');
    if(action==='pulse'){if(e.detail===0)pulse();return}
    actions[action]?.(arg);
  }else if(game){chime();enter(game)}
  else if(nav)navigate(nav);
  else if(cell!==undefined)pick(Number(cell));
  else if(pref){state[pref]=!state[pref];save();navigate('profile');chime(500,.1,true)}
  else if(piece!==undefined&&e.detail===0){selected=Number(piece);mosaic()}
}
document.addEventListener('click',handle);
window.arcBack=()=>{
  if(sheet.open){
    if(phase==='finished'&&run)navigate();
    else if(run)resume();
    else sheet.close();
    return true;
  }
  if(run){pause();return true}
  if(view!=='home'){navigate();return true}
  return false;
};
sheet.addEventListener('cancel',e=>{e.preventDefault();window.arcBack()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open){e.preventDefault();window.arcBack()}});
window.arcPause=()=>{if(run&&!sheet.open)pause()};
function newDay(){
  if(!run&&!sheet.open&&dayKey()!==activeDate)navigate(view);
}
document.addEventListener('visibilitychange',()=>document.hidden?window.arcPause():newDay());
window.addEventListener('pageshow',newDay);
setInterval(newDay,15000);
navigate();
