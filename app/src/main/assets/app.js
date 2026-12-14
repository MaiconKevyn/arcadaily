import {titles,dayKey,streak,cells,placeMask,sortedShape,uniqueIndex} from './engine.js';
import {levels} from './duels.js';
import {opponentMenu,featureArt,playTable} from './table.js';
import {solutions} from './puzzles.js';
import {precision} from './difficulty.js';
import {icon} from './icons.js';
import {drawGame,instructions,updateBeam,showShapes,scoreText,statusLine,hearts} from './games.js';
import {modeNames,labels,createRun,recover,prepare,statsFor,accuracy,settle,finishRun,nextGoal,puzzleGrade} from './session.js';
import {createFeedback,burst} from './feedback.js';

const app=document.querySelector('#app'), sheet=document.querySelector('#sheet');
const $=sel=>app.querySelector(sel);
const storage='arcadaily.v1';
const state={mode:"endless",stats:{},endless:{},history:{},saved:{},sound:true,haptic:true};
let table,pendingMatch,roundResult;
let view='home',run,board,selected=null,lock=false,clock=0,delay=0,toast=0,phase='',startedAt=0;
let recallAt=0,finalResult,activeDate=dayKey(),drag,deadline=0;
const feedback=createFeedback(state);
const sound=(event,wait=0)=>feedback.play(event,run||{},wait);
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
  if(!run||run.mode==='practice'||phase==='finished'||phase==='ending'||phase==='tableEnd')return;
  state[run.mode==='daily'?'saved':'endless'][run.game]=run;
  save();
}
function trackRecall(){
  if(!recallAt)return;
  const now=performance.now();
  run.recallMs=(run.recallMs||0)+now-recallAt;
  recallAt=now;
}
function freeze(){
  if(run&&phase==='recall'&&recallAt){
    trackRecall();recallAt=0;persist();
  }
  if(run&&deadline&&['memorize','scan'].includes(phase)){
    run.remaining=Math.max(0,deadline-performance.now());
    deadline=0;
    persist();
  }
}
function stop(){
  table?.cancel();
  table=null;
  recallAt=0;
  cancelAnimationFrame(clock);
  clearTimeout(delay);
  clearDrag();
}
function overlay(title,body,controls){
  stop();
  sheet.classList.toggle('paused',!!run&&phase!=='finished');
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
  const pct=n=>n*100+'%';
  const result=state.history[activeDate]?.[game];
  const infinite=state.mode==='endless';
  const best=statsFor(state,game).best;
  const status=infinite?(state.endless[game]?'pause':'play'):state.saved[game]?'pause':result?.star?'star':result?'check':'play';
  const label={check:'concluído',star:'estrela conquistada',pause:'retomar',play:'jogar'}[status];
  if(!tiles[i]){
    return '<button class="tile feature '+game+'" aria-label="'+game+', '+label+'" data-game="'+game+'">'+
      featureArt(game)+'<strong>'+game+'</strong><span class="badge '+status+'">'+icon(status)+'</span>'+
      (infinite&&best?'<span class="tile-best">'+icon('cup')+best+'</span>':'')+'</button>';
  }
  const [x,y,w,h,bx,by,bw,bh]=tiles[i];
  const art='background-size:'+pct(898/w)+' '+pct(1752/h)+';background-position:'+pct(x/(898-w))+' '+pct(y/(1752-h));
  const badge='left:'+pct((bx-x)/w)+';top:'+pct((by-y)/h)+';width:'+pct(bw/w)+';height:'+pct(bh/h);
  return '<button class="tile '+game+'" style="'+art+'" aria-label="'+game+', '+label+'" data-game="'+game+'"><span class="badge '+status+'" style="'+badge+'">'+icon(status)+'</span>'+(infinite&&best?'<span class="tile-best">'+icon('cup')+best+'</span>':'')+'</button>';
}
function navigate(next='home'){
  freeze();stop();
  sheet.close();
  run=null;view=next;activeDate=dayKey();
  const count=streak(state.history,activeDate);
  const completed=Object.keys(state.history[activeDate]||{}).length;
  const nav=['home','history','profile'].map((pane,i)=>'<button data-nav="'+pane+'" class="'+(pane===view?'chosen':'')+'">'+icon(pane)+['Início','Histórico','Perfil'][i]+'</button>').join('');
  const title={home:state.mode==='daily'?'Desafios do dia':'Bata seu recorde',history:'Histórico',profile:'Perfil'}[view];
  const line=view==='home'?'<div class="modes">'+
    '<button data-select="endless" aria-pressed="'+(state.mode==='endless')+'">'+icon('infinity')+' Infinito</button>'+
    '<button data-select="daily" aria-pressed="'+(state.mode==='daily')+'">Diário <span class="steps">'+completed+'/'+titles.length+'</span></button></div>':'';
  app.innerHTML='<div class="page lobby"><header class="beach">'+brand+
   '<button class="streak cream" data-act="streak">'+icon('flame')+count+(count===1?' dia':' dias')+'</button>'+
   '<div class="daily"><h1>'+title+'</h1>'+line+'</div></header>'+
   (view==='home'?'<div class="tiles">'+[...titles.slice(tiles.length),...titles.slice(0,tiles.length)].map(g=>tile(g,titles.indexOf(g))).join('')+'</div>':panel())+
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
     '<h3>Recordes · Infinito</h3>'+titles.map(g=>{
       const s=statsFor(state,g);
       return '<button class="pref high" data-act="stats:'+g+'">'+g+'<span>'+s.best+' pts · Nível '+(s.level||1)+'</span></button>';
     }).join('')+'<button data-act="practice" class="hot">Treino livre</button><p>Suas partidas ficam neste aparelho. Os desafios mudam à meia-noite, mesmo sem internet.</p><small>Arcadaily · Clube Solar · 0.3.0</small><details><summary>Créditos das palavras</summary><p>Palpites de 5 letras adaptados de br.ispell, Ricardo Ueda Karpischek e Paulo Feofiloff (IME-USP). Sem acentos ou nomes próprios.<br>https://users.ime.usp.br/~pf/dicios/<br>CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/</p></details></section>';
  }
  return '<section class="panel cream">'+summary+(entries.length?entries.map(([date,records])=>
    '<h3>'+new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'long',year:'numeric'})+'</h3>'+
    titles.filter(k=>records[k]).map(k=>'<div class="record">'+icon(records[k].star?'star':'check')+k+'<span>'+scoreText(k,records[k])+'</span></div>').join('')
  ).join(''):'<h3>Seu primeiro desafio</h3><p>Termine uma partida diária para ver seu resultado aqui. Guardamos o melhor de cada dia.</p><button class="hot" data-nav="home">Escolher jogo</button>')+'</section>';
}

function enter(game,mode=state.mode,restore=true,opponent){
  freeze();stop();
  if(mode!=='practice')state.mode=mode;
  const old=mode==='daily'?state.saved[game]:mode==='endless'?state.endless[game]:null;
  if(restore&&old&&mode==='daily'&&old.key!==dayKey()){
    navigate();
    overlay('Partida de outro dia','<p>'+game+' · '+old.key.split('-').reverse().join('/')+'</p><p>Continuar mantém a data de início. Começar o de hoje substitui a partida pendente.</p>',
      [['old:'+game,'Continuar'],['new:'+game,'Começar o de hoje'],['close','Voltar']]);
    return;
  }
  if(game==='Memória'&&!(restore&&old)&&!opponent){
    navigate();
    pendingMatch={mode,level:state.botLevel||'medium'};
    overlay('Memória',opponentMenu(pendingMatch.level),[['duel','Jogar contra o bot'],['alone','Jogar sozinho'],['close','Voltar']]);
    return;
  }
  run=restore&&old?recover(old):createRun(game,mode,dayKey(),crypto.getRandomValues(new Uint32Array(1))[0],statsFor(state,game).best);
  if(opponent)run.opponent=opponent;
  view='game';sound('start');
  renderGame();
}
function renderGame(auto=false){
  stop();sheet.close();lock=false;deadline=0;selected=null;
  phase='play';
  const game=run.game;
  board=prepare(run);
  app.innerHTML=drawGame(run,board,brand,state.sound,statsFor(state,game).best);
  if(game==='Memória'||game==='Palavra'){
    table=playTable({app,r:run,board,persist,sound,complete:tableComplete});
  }
  if(game==='Echo')memory();
  if(game==='Solo'&&board.ms)timer('scan',()=>pick(-1));
  if(game==='Pulse')preparePulse(auto);
  if(game==='Mosaic')mosaic();
  if(game==='Prism')updateBeam(app,board,run.bits);
  if(run.assists&&run.mode==='endless')$('[data-act=hint]').disabled=true;
  persist();
}
function tableComplete(grade,detail){
  if(lock)return;
  lock=true;
  phase='tableEnd';
  const infinite=run.mode==='endless',word=run.game==='Palavra',won=grade!=='miss';
  const title=word?(won?'Você acertou!':'Não foi desta vez'):(won?'Você venceu!':run.match.level==='solo'?'Acima de 11 erros':'O bot venceu');
  const {gain,done}=settle(state,run,grade);
  const entry=done?finishRun(state,run):null;
  if(run.mode!=='practice'){
    const pending=infinite?state.endless:state.saved;
    if(done)delete pending[run.game];
    else pending[run.game]=run;
    save();
  }
  $('.instruction').textContent=word&&!won?'Era '+board.answer:title;
  $('.instruction').classList.add('earned',grade);
  $('#points').textContent=run.points;
  if(infinite){
    $('.hearts').innerHTML=hearts(run.lives);
    $('.hearts').setAttribute('aria-label',run.lives+' vidas');
    $('#best').textContent=statsFor(state,run.game).best;
  }
  sound(won?'victory':'miss');
  if(won)burst($('.instruction'));
  roundResult={title,detail,won,gain,done,entry};
  delay=setTimeout(showTableResult,word?1150:500);
}
function showTableResult(){
  const {title,detail,won,gain,done,entry}=roundResult;
  const infinite=run.mode==='endless',daily=run.mode==='daily';
  phase=done?'finished':'between';
  const status=infinite?(done?(entry.best?'Novo recorde!':'Fim de partida'):run.lives+(run.lives===1?' vida restante':' vidas restantes')):
    daily?(won?'Estrela conquistada!':'Desafio concluído'):'Treino concluído';
  const summary='<div class="medal">'+icon(won?(daily?'star':'cup'):'check')+'</div><h3>'+detail+'</h3>'+
    '<div class="final-points">'+(won?'+'+gain+' pts · ':'')+status+'</div>'+
    (infinite?'<p>'+run.points+' pts · Recorde '+statsFor(state,run.game).best+'</p>':'');
  const again=daily?'Repetir desafio':infinite?'Jogar de novo':'Novo treino';
  const controls=done?[['again',again],[infinite?'daily':'infinite',infinite?'Desafio do dia':'Jogar infinito']]:
    [['nextRound',run.game==='Palavra'?'Próxima palavra':'Próxima partida']];
  overlay(title,summary,[...controls,['home','Voltar ao início']]);
}
function finish(r){
  stop();lock=true;phase='finished';deadline=0;
  const endless=run.mode==='endless';
  const title=endless?r.best?'Novo recorde!':'Fim de partida':
    r.star?'Estrela conquistada!':run.mode==='practice'?'Treino concluído!':'Desafio concluído!';
  const target=r.low?r.goal+(run.game==='Prism'?' giros':' colocações'):r.goal+(r.puzzle?' soluções perfeitas':' acertos');
  const detail=endless?nextGoal(statsFor(state,run.game),run.points):r.star?'Meta alcançada!':'Estrela com '+target+'.';
  const personal=endless?' · Recorde '+statsFor(state,run.game).best:'';
  const result=endless?'Nível '+run.level:scoreText(run.game,r);
  const summary='<div class="medal">'+icon(endless?'cup':r.star?'star':'check')+'</div><h3>'+run.game+' · '+result+'</h3>'+
    '<div class="final-points">'+run.points+' pts'+personal+'</div>'+
    '<div class="totals"><div>'+accuracy(run.correct,run.attempts)+'%<small>Precisão</small></div><div>'+run.peak+'<small>Combo máx.</small></div><div>'+run.perfect+'<small>Perfeitos</small></div></div>';
  overlay(title,summary+'<p>'+detail+'</p>',[['again',endless?'Jogar de novo':run.mode==='daily'?'Repetir desafio':'Novo treino'],
    [endless?'daily':'infinite',endless?'Desafio do dia':'Jogar infinito'],['home','Voltar ao início']]);
  sound(endless?r.best?'record':'defeat':r.star?'victory':'complete');
  if(r.best||r.star)burst(sheet.querySelector('.medal'),22);
}
function outcome(grade,correct,attempts,detail=''){
  if(lock)return;
  lock=true;cancelAnimationFrame(clock);deadline=0;phase='feedback';
  const hit=grade!=='miss',infinite=run.mode==='endless';
  const result=settle(state,run,grade,correct,attempts);
  const {gain,mult,recordBeaten,comboUp,done}=result;
  const msg=recordBeaten&&run.previous?'Novo recorde!':comboUp?'Combo ×'+mult:labels[grade];
  $('.instruction').textContent=msg+(hit?'  +'+gain:detail?'  '+detail:'');
  $('.instruction').classList.add('earned',grade);
  $('#points').textContent=run.points;
  $('#points').classList.add('pop');
  $('#combo').textContent=run.combo+' · ×'+mult;
  if(comboUp)$('#combo').classList.add('pop');
  if(infinite){
    $('#best').textContent=statsFor(state,run.game).best;
    $('.hearts').innerHTML=hearts(run.lives);
    $('.hearts').setAttribute('aria-label',run.lives+' vidas');
  }
  if(hit&&infinite)$('.sub').textContent='Nível '+run.level+' ↑';
  if(!hit)$('.tray').classList.add('shake');
  if(grade==='perfect'||comboUp)burst($('.instruction'),comboUp?12:7);
  sound(hit?comboUp?'combo':grade==='perfect'?'perfect':'hit':'miss');
  if(recordBeaten&&run.previous)sound('record',.16);
  else if(hit&&run.level%5===0&&!done)sound('level',.15);
  if(done){
    // Drop the pending entry immediately, including when Android stops during feedback.
    finalResult=finishRun(state,run);
    if(run.mode!=='practice'){delete state[infinite?'endless':'saved'][run.game];save()}
  }else persist();
  const wait=run.game==='Echo'&&!hit?1200:hit?640:900;
  delay=setTimeout(()=>done?finish(finalResult):renderGame(true),wait);
  phase=done?'ending':'feedback';
}
function timer(kind,expired){
  phase=kind;
  deadline=performance.now()+(run.remaining??board.ms);
  const bar=$('.fill'),counter=$('.seconds');
  function tick(now){
    const remaining=Math.max(0,deadline-now);
    bar.style.transform='scaleX('+Math.min(1,remaining/board.ms)+')';
    const label=(Math.ceil(remaining/100)/10).toFixed(1).replace('.',',')+' s';
    if(counter.textContent!==label)counter.textContent=label;
    if(remaining>0)clock=requestAnimationFrame(tick);
    else {deadline=0;expired()}
  }
  tick(performance.now());
}
function memory(){
  const targets=board.row;
  const pads=[...app.querySelectorAll('[data-cell]')];
  function recall(){
    phase='recall';run.remaining=0;
    $('.instruction').textContent='Toque nas casas que acenderam';
    pads.forEach((el,i)=>{
      el.classList.toggle('lit',run.picks.includes(i));
      el.setAttribute('aria-pressed',String(run.picks.includes(i)));
    });
    $('.meter').innerHTML='<span class="picked"></span>'+(board.bonusMs?'<span class="bonus">Bônus de rapidez</span>':'');
    $('.picked').textContent=run.picks.length+' / '+targets.length;
    if(board.bonusMs){
      recallAt=performance.now();
      const remaining=Math.max(0,board.bonusMs-(run.recallMs||0));
      const bonus=$('.bonus');
      if(!remaining)bonus.hidden=true;
      else{
        bonus.style.setProperty('--duration',remaining+'ms');
        delay=setTimeout(()=>bonus.hidden=true,remaining);
      }
    }
    persist();
  }
  if(run.picks.length||run.remaining===0){recall();return}
  targets.forEach(i=>{pads[i].classList.add('lit');pads[i].setAttribute('aria-pressed','true')});
  timer('memorize',()=>{recall();sound('recall')});
}
function pick(i){
  if(lock||sheet.open)return;
  const row=board.row;
  if(run.game==='Echo'&&phase==='recall'&&!run.picks.includes(i)){
    run.picks.push(i);
    const pad=$('[data-cell="'+i+'"]');
    pad.setAttribute('aria-pressed','true');pad.classList.add('lit');
    $('.picked').textContent=run.picks.length+' / '+row.length;
    trackRecall();
    if(run.picks.length!==row.length){sound('select');persist();return}
    let score=0;
    for(const j of new Set([...row,...run.picks])){
      const ok=row.includes(j)&&run.picks.includes(j);
      if(ok)score++;
      $('[data-cell="'+j+'"]').classList.add(ok?'right':row.includes(j)?'missed':'wrong');
    }
    recallAt=0;clearTimeout(delay);
    const quick=run.legacy||run.recallMs<=board.bonusMs;
    outcome(score!==row.length?'miss':quick?'perfect':'great',score,row.length,score+'/'+row.length);
  }else if(run.game==='Solo'){
    if(deadline&&performance.now()>deadline)i=-1;
    const answer=uniqueIndex(row);
    $('[data-cell="'+answer+'"]').classList.add('right');
    if(i>=0&&i!==answer)$('[data-cell="'+i+'"]').classList.add('wrong');
    const remaining=board.ms?(deadline-performance.now())/board.ms:1;
    outcome(i!==answer?'miss':remaining>.66?'perfect':remaining>.33?'great':'good',undefined,1,i<0?'Tempo esgotado':'');
  }else if(run.game==='Prism'){
    const id=board.mirrors.indexOf(i);
    if(id<0)return;
    run.bits^=1<<id;run.moves++;
    $('.suggested')?.classList.remove('suggested');
    $('.sub').textContent=statusLine(run,board);
    const win=updateBeam(app,board,run.bits);
    puzzleMove(win);
  }else if(run.game==='Mosaic'){
    if(selected!==null)place(i);
    else notice('Escolha uma peça abaixo do tabuleiro.');
  }
}
function puzzleMove(win){
  if(win)outcome(puzzleGrade(run,board));
  else if(run.mode==='endless'&&run.moves>=board.limit)outcome('miss',0,1,'Limite de jogadas');
  else {sound('select');persist()}
}
function preparePulse(automatic){
  phase='ready';
  if(automatic){
    $('.instruction').textContent='Prepare-se…';
    $('.pulse-btn').textContent='PRÓXIMA';
    delay=setTimeout(launch,690);
  }
}
function launch(){
  if(phase!=='ready'||sheet.open)return;
  phase='sweep';clearTimeout(delay);
  $('.instruction').textContent='Toque na faixa verde';
  $('.pulse-btn').textContent='TOCAR';
  const marker=$('.marker'),duration=board.ms;
  const width=marker.parentElement.clientWidth;
  sound('select');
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
  const {grade,delta}=precision(board,elapsed);
  const marker=$('.marker');
  marker.style.transform='translate3d('+(marker.parentElement.clientWidth*Math.min(1,elapsed/board.ms))+'px,0,0)';
  $('.pulse-btn').textContent=labels[grade].toUpperCase();
  $('.pulse-btn').classList.add(grade,grade==='miss'?'wrong':'right');
  $('.timing-note').textContent=elapsed>=board.ms?'A passagem terminou':delta===0?'No centro!':Math.abs(delta)+' ms '+(delta>0?'depois':'antes')+' do centro';
  outcome(grade);
}
function pulse(at=performance.now()){
  if(lock||sheet.open)return;
  if(phase==='ready')launch();
  else if(phase==='sweep')resolvePulse(Math.max(0,at-startedAt));
}
function hint(){
  if(lock)return;
  if(run.game==='Prism'){
    const id=board.mirrors.findIndex((_,k)=>(run.bits^board.solution)&(1<<k));
    if(id<0)return;
    $('[data-cell="'+board.mirrors[id]+'"]').classList.add('suggested');
    $('.instruction').textContent='Gire o espelho destacado';
  }else{
    const next=solutions(board,run.placed,1)[0]?.[0];
    if(!next){notice('Sem saída. Desfaça a última jogada.');return}
    selected=next.id;
    mosaic();
    for(const i of cells(board.size**2))if(next.mask&(1<<i))$('[data-cell="'+i+'"]').classList.add('preview');
    $('[data-cell="'+next.target+'"]').classList.add('suggested');
  }
  run.assists++;
  if(run.mode==='endless')$('[data-act=hint]').disabled=true;
  persist();
}
function mosaic(){
  const undo=$('[data-act="undo"]');
  undo.disabled=!run.placed.length;
  $('.sub').textContent=statusLine(run,board);
  showShapes(app,run,board,selected);
  if(run.placed.length&&selected===null&&!solutions(board,run.placed,1).length){
    $('.instruction').textContent='Sem saída · Desfaça a última peça';
    undo.classList.add('suggested');
  }else undo.classList.remove('suggested');
}
function maskAt(i,anchor){
  const occupied=run.placed.reduce((mask,item)=>mask|item.mask,board.holes);
  return placeMask(sortedShape(board.shapes[selected]),i,occupied,anchor,board.size);
}
function place(i,anchor=0){
  const mask=maskAt(i,anchor);
  if(!mask){notice('A peça não encaixa aqui.');sound('miss');return}
  run.placed.push({id:selected,mask});
  run.moves++;selected=null;mosaic();
  app.querySelectorAll('.block').forEach(el=>{
    if(mask&(1<<Number(el.dataset.cell)))el.classList.add('drop');
  });
  puzzleMove(run.placed.length===board.shapes.length);
}
function clearDrag(){
  if(!drag)return;
  drag.ghost?.remove();
  drag=null;
  app.querySelectorAll('.preview').forEach(el=>el.classList.remove('preview'));
}
function dragCell(e){
  const rect=$('.mosaic-grid').getBoundingClientRect();
  const x=Math.floor((e.clientX-rect.x)*board.size/rect.width);
  const y=Math.floor((e.clientY-rect.y)*board.size/rect.height);
  return x>=0&&x<board.size&&y>=0&&y<board.size?x+board.size*y:-1;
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
    mosaic();sound('select');
  }
});
function pause(info=false){
  if(phase==='tableEnd'){showTableResult();return}
  if(!run||phase==='finished')return;
  if(phase==='ending'){finish(finalResult);return}
  freeze();
  if(lock){renderGame();freeze()}
  const context='<p>'+run.game+' · '+modeNames[run.mode]+'</p>';
  overlay(info?run.game:'Pausa',info?instructions(run):context,
    info?[['resume','Entendi']]:[['resume','Continuar'],['help','Como jogar'],['again','Reiniciar'],['home','Voltar ao início']]);
}
function resume(){
  sheet.close();
  if(run)renderGame();
}
function switchMode(){
  if(lock)return;
  freeze();
  const controls=[['infinite','Infinito'],['daily','Desafio do dia'],['train','Treino livre']].filter((_,i)=>['endless','daily','practice'][i]!==run.mode);
  overlay('Como jogar?', '<p>No Infinito, você tem três vidas para bater seu recorde. O diário vale estrelas. O treino fica fora das estatísticas.</p>',[...controls,['resume','Continuar partida']]);
}
function stats(game){
  const s=statsFor(state,game);
  overlay(game,'<div class="medal">'+icon('cup')+'</div><h3>'+s.best+' pontos</h3><p>Nível '+(s.level||1)+' · Melhor combo '+s.combo+'</p>'+
    '<p>'+s.hits+' acertos em '+s.rounds+' rodadas · '+accuracy(s.hits,s.rounds)+'%<br>'+s.perfect+' perfeitos · '+s.plays+' partidas completas</p>',
    [['infinite:'+game,state.endless[game]?'Continuar':'Jogar infinito'],['close','Voltar']]);
}
const actions={
  choose:level=>{
    if(!Object.hasOwn(levels,level))return;
    pendingMatch.level=level;
    for(const btn of sheet.querySelectorAll('.difficulties button'))btn.setAttribute('aria-pressed',btn.dataset.act==='choose:'+level);
  },
  duel:()=>{
    state.botLevel=pendingMatch.level;save();
    enter('Memória',pendingMatch.mode,false,pendingMatch.level);
  },
  alone:()=>enter('Memória',pendingMatch.mode,false,'solo'),
  nextRound:()=>renderGame(),
  home:()=>navigate(),close:()=>run?resume():sheet.close(),pause:()=>pause(),help:()=>pause(true),resume,stats,hint,
  streak:()=>overlay('Sequência','<p>Complete pelo menos um desafio diário para manter a chama acesa. O treino e o Infinito não alteram a sequência.</p>',[['close','Entendi']]),
  practice:()=>overlay('Treino livre','<p>Escolha um jogo. Os resultados não contam para o recorde ou o histórico.</p>',[...titles.map(g=>['train:'+g,g]),['close','Voltar']]),
  mode:switchMode,train:g=>enter(g||run.game,'practice'),infinite:g=>enter(g||run.game,'endless'),
  daily:()=>enter(run.game,'daily'),again:()=>enter(run.game,run.mode,false),
  old:g=>{run=recover(state.saved[g]);view='game';renderGame()},
  new:g=>enter(g,'daily',false),
  sound:()=>{
    state.sound=!state.sound;save();feedback.mute();
    $('[data-act="sound"]').innerHTML=icon(state.sound?'sound':'mute');
    sound('button');
  },
  undo:()=>{if(!lock&&run.placed.length){run.placed.pop();selected=null;persist();mosaic()}}
};
function handle(e){
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const {act,cell,game,nav,pref,piece,select}=btn.dataset;
  if(phase==='tableEnd'&&run&&!sheet.open){showTableResult();return}
  if(btn.dataset.flip!==undefined){table?.flip?.(+btn.dataset.flip);return}
  if(btn.dataset.type){table?.type?.(btn.dataset.type);return}
  if(act){
    const [action,arg]=act.split(':');
    if(action==='pulse'){if(e.detail===0)pulse();return}
    if(phase==='ending'&&run&&!sheet.open){finish(finalResult);return}
    if(!['sound','again','infinite','daily','train'].includes(action))sound('button');
    actions[action]?.(arg);
  }else if(game)enter(game);
  else if(select){state.mode=select;save();sound('button');navigate()}
  else if(nav){sound('button');navigate(nav)}
  else if(cell!==undefined)pick(Number(cell));
  else if(pref){state[pref]=!state[pref];save();feedback.mute();navigate('profile');sound('button')}
  else if(piece!==undefined&&e.detail===0&&!lock){selected=Number(piece);mosaic();sound('select')}
}
document.addEventListener('keydown',e=>{
  if(table?.type&&!lock&&!sheet.open&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.isComposing&&
    (e.key==='Backspace'||e.key==='Enter'||/^\p{L}$/u.test(e.key))){
    e.preventDefault();
    table.type(e.key);
  }
});
document.addEventListener('pointerdown',feedback.unlock,{capture:true,passive:true});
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
