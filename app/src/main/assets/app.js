import {titles,dayKey,streak,bestStreak,dayProgress,editionNumber,featuredGame,cells,placeMask,sortedShape,uniqueIndex} from './engine.js';
import {levels,decks,tableSizes} from './duels.js';
import {opponentMenu,playTable} from './table.js';
import {solutions} from './puzzles.js';
import {precision,presets,soloThemes} from './difficulty.js';
import {icon} from './icons.js';
import {drawGame,instructions,updateBeam,showShapes,scoreText,statusLine,hearts} from './games.js';
import {modeNames,labels,createRun,recover,prepare,statsFor,accuracy,settle,finishRun,nextGoal,puzzleGrade,nextDailyGame,shareText,dailyShareText} from './session.js';
import {createFeedback,burst,clearSparks} from './feedback.js';

const app=document.querySelector('#app'), sheet=document.querySelector('#sheet');
const $=sel=>app.querySelector(sel);
const storage='arcadaily.v1';
const state={mode:'endless',stats:{},endless:{},history:{},saved:{},prefs:{},sound:true,haptic:true};
let table,pendingMatch,roundResult,calMonth='',calDay='',tuneDraft=null;
let view='home',run,board,selected=null,lock=false,clock=0,delay=0,toast=0,phase='',startedAt=0;
let recallAt=0,finalResult,activeDate=dayKey(),drag,deadline=0,seqTimers=[];
const feedback=createFeedback(state);
const sound=(event,wait=0)=>feedback.play(event,run||{},wait);

function loadState(){
  try{
    const raw=localStorage.getItem(storage);
    if(!raw)return;
    const parsed=JSON.parse(raw);
    if(!parsed||typeof parsed!=='object')return;
    Object.assign(state,parsed);
    if(!['endless','daily'].includes(state.mode))state.mode='endless';
    for(const k of ['stats','endless','history','saved','prefs']){
      if(!state[k]||typeof state[k]!=='object'||Array.isArray(state[k]))state[k]={};
    }
    state.sound=state.sound!==false;
    state.haptic=state.haptic!==false;
  }catch{notice('O histórico local não pôde ser lido.')}
}
loadState();

function notice(msg){
  const node=document.querySelector('#notice');
  node.textContent=msg;
  clearTimeout(toast);
  toast=setTimeout(()=>node.textContent='',2400);
}
function save(){
  try{localStorage.setItem(storage,JSON.stringify(state))}
  catch{notice('Sem espaço para salvar no aparelho.')}
}
function persist(){
  if(!run||run.mode==='practice'||phase==='finished'||phase==='ending'||phase==='tableEnd')return;
  state[run.mode==='daily'?'saved':'endless'][run.game]=run;
  save();
}
function prefsFor(game){
  const p=state.prefs[game]||{};
  if(game==='Memória')return {level:p.level||state.botLevel||'medium',size:p.size||'classic',deck:p.deck||'auto',peek:!!p.peek};
  if(game==='Palavra')return {hard:!!p.hard};
  if(game==='Echo')return {preset:p.preset||'classic',ordered:!!p.ordered};
  if(game==='Solo')return {preset:p.preset||'classic',theme:p.theme||'auto'};
  return {preset:p.preset||'classic'};
}
function runPreset(r){
  return r?.mode==='daily'?'classic':(r?.opts?.preset||'classic');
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
  for(const id of seqTimers)clearTimeout(id);
  seqTimers=[];
  clearDrag();
  clearSparks();
}
function overlay(title,body,controls){
  stop();
  const hideBoard=!!run&&phase!=='finished'&&phase!=='between';
  sheet.classList.toggle('paused',hideBoard);
  app.classList.toggle('obscured',hideBoard);
  sheet.innerHTML='<h2 id="sheet-title">'+title+'</h2>'+body+controls.map(([act,text,cls],i)=>
    '<button data-act="'+act+'" class="'+(cls||(i?'cream':'hot'))+'">'+text+'</button>').join('');
  if(!sheet.open)sheet.showModal();
}
function closeSheet(){
  sheet.close();
  app.classList.remove('obscured');
}
async function copyText(text){
  try{
    if(navigator.clipboard?.writeText){
      await navigator.clipboard.writeText(text);
    }else{
      const ta=document.createElement('textarea');
      ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
      document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();
    }
    notice('Resultado copiado!');
  }catch{
    notice('Não foi possível copiar neste aparelho.');
  }
}

const brand='<div class="brand">Arcadaily<svg viewBox="0 0 180 14" aria-hidden="true"><path d="M1 13 Q40 -2 109 4 Q170 10 178 1 Q178 16 109 10 Q48 5 1 13" fill="currentColor"/></svg></div>';
const cardOrder=['Memória','Palavra','Echo','Solo','Mosaic','Prism','Pulse'];
const cardSlug={Echo:'echo',Solo:'solo',Mosaic:'mosaic',Prism:'prism',Pulse:'pulse',Memória:'memoria',Palavra:'palavra'};

function tile(game){
  const result=state.history[activeDate]?.[game];
  const infinite=state.mode==='endless';
  const preset=prefsFor(game).preset||'classic';
  const best=statsFor(state,game,preset).best;
  const status=infinite?(state.endless[game]?'pause':'play'):state.saved[game]?'pause':result?.star?'star':result?'check':'play';
  const label={check:'concluído',star:'estrela conquistada',pause:'retomar',play:'jogar'}[status];
  const isFeatured=!infinite&&featuredGame(activeDate)===game&&!result;
  const isWide=game==='Mosaic';
  const badge='<span class="badge '+status+'">'+icon(status)+'</span>';
  const bestTag=infinite&&best?'<span class="tile-best">'+icon('cup')+best+'</span>':'';
  const featTag=isFeatured?'<span class="tile-feat">'+icon('sun')+' Hoje</span>':'';
  const art='<span class="tile-art art-'+cardSlug[game]+'" aria-hidden="true"></span>';
  if(isWide){
    return '<button class="tile wide '+game+(isFeatured?' featured':'')+'" aria-label="'+game+', '+label+'" data-game="'+game+'">'+
      '<span class="tile-copy"><strong>'+game+'</strong>'+badge+bestTag+'</span>'+art+featTag+'</button>';
  }
  return '<button class="tile '+game+(isFeatured?' featured':'')+'" aria-label="'+game+', '+label+'" data-game="'+game+'">'+
    art+'<strong>'+game+'</strong>'+badge+bestTag+featTag+'</button>';
}
function formatShortDate(key){
  return new Date(key+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'}).replace(/\.$/,'');
}
function navigate(next='home'){
  freeze();stop();
  closeSheet();
  run=null;view=next;activeDate=dayKey();
  const count=streak(state.history,activeDate);
  const prog=dayProgress(state.history,activeDate);
  const nav=['home','history','profile'].map((pane,i)=>'<button data-nav="'+pane+'" class="'+(pane===view?'chosen':'')+'">'+icon(pane)+['Início','Histórico','Perfil'][i]+'</button>').join('');
  const dailyHead=prog.perfect?'Dia Perfeito · #'+editionNumber(activeDate):'Edição #'+editionNumber(activeDate)+' · '+formatShortDate(activeDate);
  const title={home:state.mode==='daily'?dailyHead:'Bata seu recorde',history:'Histórico',profile:'Perfil'}[view];
  const shareDayBtn=view==='home'&&state.mode==='daily'&&prog.done>0?
    '<button class="share-mini" data-act="shareDay" aria-label="Copiar resumo do dia">'+icon('share')+'</button>':'';
  const line=view==='home'?'<div class="modes-row"><div class="modes">'+
    '<button data-select="endless" aria-pressed="'+(state.mode==='endless')+'">'+icon('infinity')+' Infinito</button>'+
    '<button data-select="daily" aria-pressed="'+(state.mode==='daily')+'">Diário <span class="steps">'+prog.done+'/'+prog.total+'</span></button></div>'+shareDayBtn+'</div>':'';
  const dailyBar=view==='home'&&state.mode==='daily'?
    '<div class="daily-strip'+(prog.perfect?' perfect':prog.complete?' complete':'')+'">'+
    '<span class="daily-stars">'+icon('star')+prog.stars+'/'+prog.total+' estrelas</span>'+
    '<span class="daily-pips">'+titles.map(g=>{
      const r=state.history[activeDate]?.[g];
      return '<i class="'+(r?.star?'star':r?'ok':'')+'" title="'+g+'"></i>';
    }).join('')+'</span></div>':'';
  app.innerHTML='<div class="page lobby'+(view==='home'&&state.mode==='daily'?' is-daily':'')+'"><header class="beach">'+brand+
   '<button class="streak cream" data-act="streak">'+icon('flame')+count+(count===1?' dia':' dias')+'</button>'+
   '<div class="daily"><h1>'+title+'</h1>'+line+'</div></header>'+
   (view==='home'?'<div class="home-body">'+dailyBar+'<div class="tiles">'+cardOrder.map(g=>tile(g)).join('')+'</div></div>':panel())+
   '<nav class="cream">'+nav+'</nav></div>';
}
function renderCalendar(entries){
  const curMonth=calMonth||activeDate.slice(0,7);
  const [yr,mo]=curMonth.split('-').map(Number);
  const first=new Date(yr,mo-1,1);
  const daysInMonth=new Date(yr,mo,0).getDate();
  const offset=first.getDay();
  const rawMonth=first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  const monthName=rawMonth[0].toUpperCase()+rawMonth.slice(1);
  const selectedDay=calDay||(state.history[activeDate]?activeDate:(entries[0]?.[0]||activeDate));
  const weekdays=['D','S','T','Q','Q','S','S'].map(d=>'<span>'+d+'</span>').join('');
  let cellsHtml='<i></i>'.repeat(offset);
  for(let d=1;d<=daysInMonth;d++){
    const k=curMonth+'-'+String(d).padStart(2,'0');
    const p=dayProgress(state.history,k);
    const cls=['cal-day',k===selectedDay?'selected':'',k===activeDate?'today':'',
      p.perfect?'perfect':p.complete?'complete':p.done?'played':''].filter(Boolean).join(' ');
    cellsHtml+='<button class="'+cls+'" data-act="calDay:'+k+'" aria-label="'+d+', '+p.done+' jogos">'+d+(p.stars?'<em></em>':'')+'</button>';
  }
  const dayRecs=state.history[selectedDay]||{};
  const dayKeys=titles.filter(k=>dayRecs[k]);
  const dayLabel=new Date(selectedDay+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
  const detail=dayKeys.length?
    '<div class="day-head"><h3>'+dayLabel+'</h3><button class="mini-share" data-act="shareDay:'+selectedDay+'">'+icon('share')+' Copiar</button></div>'+
    dayKeys.map(k=>'<div class="record">'+icon(dayRecs[k].star?'star':'check')+k+'<span>'+scoreText(k,dayRecs[k])+'</span></div>').join(''):
    '<h3>'+dayLabel+'</h3><p>Nenhum desafio diário registrado neste dia.</p>';
  return '<div class="calendar"><div class="cal-head">'+
    '<button class="cream round cal-nav" data-act="calPrev" aria-label="Mês anterior">'+icon('prev')+'</button>'+
    '<strong>'+monthName+'</strong>'+
    '<button class="cream round cal-nav" data-act="calNext" aria-label="Próximo mês">'+icon('chevron')+'</button></div>'+
    '<div class="cal-week">'+weekdays+'</div><div class="cal-grid">'+cellsHtml+'</div></div>'+detail;
}
function panel(){
  const entries=Object.entries(state.history).filter(([,g])=>g&&Object.keys(g).length).sort(([a],[b])=>b.localeCompare(a));
  const total=entries.flatMap(([,games])=>Object.values(games));
  const curStreak=streak(state.history,activeDate);
  const maxStreak=bestStreak(state.history);
  const metric=(n,desc)=>'<div><strong>'+n+'</strong><small>'+desc+'</small></div>';
  const summary='<div class="summary">'+metric(total.length,'desafios')+metric(total.filter(r=>r.star).length,'estrelas')+
    metric(curStreak,'sequência')+metric(maxStreak,'recorde')+'</div>';
  if(view==='profile'){
    const toggle=(key,name)=>'<button class="pref" data-pref="'+key+'" aria-pressed="'+state[key]+'">'+name+'<span>'+(state[key]?'Ligado':'Desligado')+'</span></button>';
    return '<section class="panel cream">'+summary+toggle('sound','Som')+(window.Device||navigator.vibrate?toggle('haptic','Vibração'):'')+
     '<h3>Recordes · Infinito</h3>'+titles.map(g=>{
       const s=statsFor(state,g,'classic');
       return '<button class="pref high" data-act="stats:'+g+'">'+g+'<span>'+s.best+' pts · Nível '+(s.level||1)+'</span></button>';
     }).join('')+'<button data-act="practice" class="hot">Treino livre</button><p>Suas partidas ficam neste aparelho. Os desafios mudam à meia-noite, mesmo sem internet.</p><small>Arcadaily · Clube Solar · 0.4.0</small><details><summary>Créditos das palavras</summary><p>Palpites de 5 letras adaptados de br.ispell, Ricardo Ueda Karpischek e Paulo Feofiloff (IME-USP). Sem acentos ou nomes próprios.<br>https://users.ime.usp.br/~pf/dicios/<br>CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/</p></details></section>';
  }
  return '<section class="panel cream">'+summary+(entries.length?renderCalendar(entries):
    '<h3>Seu primeiro desafio</h3><p>Termine uma partida diária para ver seu resultado aqui. Guardamos o melhor de cada dia.</p><button class="hot" data-nav="home">Escolher jogo</button>')+'</section>';
}

function enter(game,mode=state.mode,restore=true,opponent,customOpts){
  freeze();stop();
  const old=mode==='daily'?state.saved[game]:mode==='endless'?state.endless[game]:null;
  if(restore&&old&&mode==='daily'&&old.key!==dayKey()){
    navigate();
    overlay('Partida de outro dia','<p>'+game+' · '+old.key.split('-').reverse().join('/')+'</p><p>Continuar mantém a data de início. Começar o de hoje substitui a partida pendente.</p>',
      [['old:'+game,'Continuar'],['new:'+game,'Começar o de hoje'],['close','Voltar']]);
    return;
  }
  if(game==='Memória'&&!(restore&&old)&&!opponent){
    const prev=prefsFor('Memória');
    pendingMatch={mode,level:prev.level,size:prev.size,deck:prev.deck,peek:prev.peek};
    const daily=mode==='daily';
    const controls=[['duel','Jogar contra o bot'],['alone','Jogar sozinho'],...(daily?[]:[['local2p','2 Jogadores (local)']]),['close','Voltar']];
    overlay('Memória',opponentMenu(pendingMatch,daily),controls);
    return;
  }
  if(mode!=='practice'&&state.mode!==mode){state.mode=mode;save()}
  const opts=customOpts?{...customOpts}:mode==='daily'?(game==='Palavra'?{hard:prefsFor('Palavra').hard}:{}):prefsFor(game);
  const preset=mode==='daily'?'classic':(opts.preset||'classic');
  run=restore&&old?recover(old):createRun(game,mode,dayKey(),crypto.getRandomValues(new Uint32Array(1))[0],statsFor(state,game,preset).best,opts);
  if(opponent)run.opponent=opponent;
  view='game';sound('start');
  renderGame();
}
function renderGame(auto=false){
  stop();closeSheet();lock=false;deadline=0;selected=null;
  phase='play';
  const game=run.game;
  board=prepare(run);
  app.innerHTML=drawGame(run,board,brand,state.sound,statsFor(state,game,runPreset(run)).best);
  if(game==='Memória'||game==='Palavra'){
    table=playTable({app,r:run,board,persist,sound,complete:tableComplete});
  }
  if(game==='Echo')memory();
  if(game==='Solo'&&board.ms)timer('scan',()=>pick(-1));
  if(game==='Pulse')preparePulse(auto);
  if(game==='Mosaic')mosaic();
  if(game==='Prism')updateBeam(app,board,run.bits);
  if(run.assists&&run.mode==='endless'){const hb=$('[data-act=hint]');if(hb)hb.disabled=true}
  persist();
}
function tableComplete(grade,detail){
  if(lock)return;
  lock=true;
  phase='tableEnd';
  const infinite=run.mode==='endless',word=run.game==='Palavra',won=grade!=='miss';
  const local=run.match?.level==='local';
  const title=word?(won?'Você acertou!':'Não foi desta vez'):
    local?(run.match.you>run.match.bot?'Jogador 1 venceu!':run.match.bot>run.match.you?'Jogador 2 venceu!':'Empate!'):
    (won?(run.match.level!=='solo'&&run.match.you===run.match.bot?'Empate!':'Você venceu!'):
      run.match.level==='solo'?'Acima do limite de erros':'O bot venceu');
  const beforeProg=run.mode==='daily'?dayProgress(state.history,run.key):null;
  const {gain,done}=settle(state,run,grade);
  const entry=done?finishRun(state,run):null;
  const afterProg=run.mode==='daily'?dayProgress(state.history,run.key):null;
  const justFinishedDay=!!(beforeProg&&afterProg&&!beforeProg.complete&&afterProg.complete);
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
    $('#best').textContent=statsFor(state,run.game,runPreset(run)).best;
  }
  sound(won?'victory':'miss');
  if(won)burst($('.instruction'));
  roundResult={title,detail,won,gain,done,entry,justFinishedDay,afterProg};
  delay=setTimeout(showTableResult,word?1150:520);
}
function showTableResult(){
  const {title,detail,won,gain,done,entry,justFinishedDay,afterProg}=roundResult;
  const infinite=run.mode==='endless',daily=run.mode==='daily';
  phase=done?'finished':'between';
  const status=infinite?(done?(entry.best?'Novo recorde!':'Fim de partida'):run.lives+(run.lives===1?' vida restante':' vidas restantes')):
    daily?(won?'Estrela conquistada!':'Desafio concluído'):'Treino concluído';
  const dayBanner=justFinishedDay?
    '<div class="day-celebrate">'+icon(afterProg.perfect?'crown':'star')+(afterProg.perfect?' Dia Perfeito! 7/7 ★':' Todos os 7 desafios concluídos!')+'</div>':'';
  const summary='<div class="medal">'+icon(won?(daily?'star':'cup'):'check')+'</div>'+dayBanner+'<h3>'+detail+'</h3>'+
    '<div class="final-points">'+(won?'+'+gain+' pts · ':'')+status+'</div>'+
    (infinite?'<p>'+run.points+' pts · Recorde '+statsFor(state,run.game,runPreset(run)).best+'</p>':'');
  const again=daily?'Repetir desafio':infinite?'Jogar de novo':'Novo treino';
  const nextG=daily&&done?nextDailyGame(state.history,run.key,run.game):null;
  const controls=done?[
    ...(nextG?[['nextDaily:'+nextG,'Próximo: '+nextG]]:[]),
    ...(daily?[['shareGame','Copiar resultado',nextG?'cream':'hot']]:[]),
    ['again',again,'cream'],
    ...(daily?[]:[[infinite?'daily':'infinite',infinite?'Desafio do dia':'Jogar infinito','cream']])
  ]:[['nextRound',run.game==='Palavra'?'Próxima palavra':'Próxima partida']];
  overlay(title,summary,[...controls,['home','Voltar ao início','cream']]);
  if(justFinishedDay)burst(sheet.querySelector('.medal'),26);
}
function finish(r,justFinishedDay=false,afterProg=null){
  stop();lock=true;phase='finished';deadline=0;
  const endless=run.mode==='endless',daily=run.mode==='daily';
  const title=endless?r.best?'Novo recorde!':'Fim de partida':
    r.star?'Estrela conquistada!':run.mode==='practice'?'Treino concluído!':'Desafio concluído!';
  const target=r.low?r.goal+(run.game==='Prism'?' giros':' colocações'):r.goal+(r.puzzle?' soluções perfeitas':' acertos');
  const preset=runPreset(run);
  const detail=endless?nextGoal(statsFor(state,run.game,preset),run.points):r.star?'Meta alcançada!':'Estrela com '+target+'.';
  const personal=endless?' · Recorde '+statsFor(state,run.game,preset).best:'';
  const result=endless?'Nível '+run.level:scoreText(run.game,r);
  const dayBanner=justFinishedDay&&afterProg?
    '<div class="day-celebrate">'+icon(afterProg.perfect?'crown':'star')+(afterProg.perfect?' Dia Perfeito! 7/7 ★':' Todos os 7 desafios concluídos!')+'</div>':'';
  const summary='<div class="medal">'+icon(endless?'cup':r.star?'star':'check')+'</div>'+dayBanner+'<h3>'+run.game+' · '+result+'</h3>'+
    '<div class="final-points">'+run.points+' pts'+personal+'</div>'+
    '<div class="totals"><div>'+accuracy(run.correct,run.attempts)+'%<small>Precisão</small></div><div>'+run.peak+'<small>Combo máx.</small></div><div>'+run.perfect+'<small>Perfeitos</small></div></div>';
  const nextG=daily?nextDailyGame(state.history,run.key,run.game):null;
  const controls=[
    ...(nextG?[['nextDaily:'+nextG,'Próximo: '+nextG]]:[]),
    ...(daily?[['shareGame','Copiar resultado',nextG?'cream':'hot']]:[]),
    ['again',endless?'Jogar de novo':daily?'Repetir desafio':'Novo treino',daily?'cream':'hot'],
    ...(daily?[]:[[endless?'daily':'infinite',endless?'Desafio do dia':'Jogar infinito','cream']]),
    ['home','Voltar ao início','cream']
  ];
  overlay(title,summary+'<p>'+detail+'</p>',controls);
  sound(endless?r.best?'record':'defeat':r.star?'victory':'complete');
  if(r.best||r.star||justFinishedDay)burst(sheet.querySelector('.medal'),justFinishedDay?28:22);
}
function outcome(grade,correct,attempts,detail=''){
  if(lock)return;
  lock=true;cancelAnimationFrame(clock);deadline=0;phase='feedback';
  const hit=grade!=='miss',infinite=run.mode==='endless';
  const beforeProg=run.mode==='daily'?dayProgress(state.history,run.key):null;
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
    $('#best').textContent=statsFor(state,run.game,runPreset(run)).best;
    $('.hearts').innerHTML=hearts(run.lives);
    $('.hearts').setAttribute('aria-label',run.lives+' vidas');
  }
  if(hit&&infinite)$('.sub').textContent='Nível '+run.level+' ↑';
  if(!hit)$('.tray').classList.add('shake');
  if(grade==='perfect'||comboUp)burst($('.instruction'),comboUp?12:7);
  sound(hit?comboUp?'combo':grade==='perfect'?'perfect':'hit':'miss');
  if(recordBeaten&&run.previous)sound('record',.16);
  else if(hit&&run.level%5===0&&!done)sound('level',.15);
  let justFinishedDay=false,afterProg=null;
  if(done){
    // Drop the pending entry immediately, including when Android stops during feedback.
    finalResult=finishRun(state,run);
    afterProg=run.mode==='daily'?dayProgress(state.history,run.key):null;
    justFinishedDay=!!(beforeProg&&afterProg&&!beforeProg.complete&&afterProg.complete);
    if(run.mode!=='practice'){delete state[infinite?'endless':'saved'][run.game];save()}
  }else persist();
  const wait=run.game==='Echo'&&!hit?1200:run.game==='Solo'&&!hit?1050:hit?640:900;
  delay=setTimeout(()=>done?finish(finalResult,justFinishedDay,afterProg):renderGame(true),wait);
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
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function recall(){
    phase='recall';run.remaining=0;
    $('.instruction').textContent=board.ordered?'Toque na ordem em que acenderam':'Toque nas casas que acenderam';
    pads.forEach((el,i)=>{
      const pos=run.picks.indexOf(i);
      const lit=pos!==-1;
      el.classList.toggle('lit',lit);
      el.textContent=board.ordered&&lit?String(pos+1):'';
      el.setAttribute('aria-pressed',String(lit));
    });
    $('.meter').innerHTML='<span class="picked"></span>'+(board.bonusMs?'<span class="bonus">Bônus de rapidez</span>':'');
    $('.picked').textContent=run.picks.length+' / '+targets.length;
    if(board.bonusMs){
      recallAt=performance.now();
      const remaining=Math.max(0,board.bonusMs-(run.recallMs||0));
      const frac=Math.min(1,remaining/board.bonusMs);
      const bonus=$('.bonus');
      if(!remaining)bonus.hidden=true;
      else{
        bonus.style.setProperty('--left',String(frac));
        bonus.style.setProperty('--duration',remaining+'ms');
        delay=setTimeout(()=>bonus.hidden=true,remaining);
      }
    }
    persist();
  }
  if(run.picks.length||run.remaining===0){recall();return}
  if(board.ordered){
    const stepMs=Math.max(360,Math.floor((run.remaining??board.ms)/targets.length));
    targets.forEach((idx,order)=>{
      const id=setTimeout(()=>{
        pads.forEach(p=>{p.classList.remove('lit');p.textContent=''});
        pads[idx].classList.add('lit');
        pads[idx].textContent=String(order+1);
        sound('select');
      },order*stepMs);
      seqTimers.push(id);
    });
    timer('memorize',()=>{pads.forEach(p=>p.textContent='');recall();sound('recall')});
  }else{
    targets.forEach((i,idx)=>{
      pads[i].style.setProperty('--stagger',String(run.remaining!=null?0:idx));
      pads[i].classList.add('lit');
      pads[i].setAttribute('aria-pressed','true');
    });
    timer('memorize',()=>{recall();sound('recall')});
  }
}
function pick(i){
  if(lock||sheet.open)return;
  const row=board.row;
  if(run.game==='Echo'&&phase==='recall'&&!run.picks.includes(i)){
    run.picks.push(i);
    const pad=$('[data-cell="'+i+'"]');
    pad.setAttribute('aria-pressed','true');pad.classList.add('lit');
    if(board.ordered)pad.textContent=String(run.picks.length);
    $('.picked').textContent=run.picks.length+' / '+row.length;
    trackRecall();
    if(board.ordered&&row[run.picks.length-1]!==i){
      pad.classList.add('wrong');
      $('[data-cell="'+row[run.picks.length-1]+'"]').classList.add('missed');
      recallAt=0;clearTimeout(delay);
      outcome('miss',run.picks.length-1,row.length,'Ordem incorreta');
      return;
    }
    if(run.picks.length!==row.length){sound('select');persist();return}
    let score=0;
    for(const j of new Set([...row,...run.picks])){
      const ok=board.ordered?row.indexOf(j)===run.picks.indexOf(j):row.includes(j)&&run.picks.includes(j);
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
    if(i>=0&&i!==answer){
      $('[data-cell="'+i+'"]').classList.add('wrong');
      // Highlight the matching twin(s) of the tapped shape so the player sees immediately why it wasn't unique.
      row.forEach((sym,idx)=>{if(idx!==i&&sym===row[i])$('[data-cell="'+idx+'"]')?.classList.add('twin')});
    }
    const remaining=board.ms?(deadline-performance.now())/board.ms:1;
    outcome(i!==answer?'miss':remaining>.66?'perfect':remaining>.33?'great':'good',undefined,1,i<0?'Tempo esgotado':'');
  }else if(run.game==='Prism'){
    const id=board.mirrors.indexOf(i);
    if(id<0)return;
    run.bits^=1<<id;run.moves++;
    $('.suggested')?.classList.remove('suggested');
    $('.sub').textContent=statusLine(run,board);
    const win=updateBeam(app,board,run.bits);
    if(win)burst($('.portal'),14);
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
  const marker=$('.marker');
  if(marker&&board.reverse)marker.style.transform='translate3d('+(marker.parentElement.clientWidth)+'px,0,0)';
  if(automatic){
    $('.instruction').textContent=board.reverse?'Invertida · Prepare-se…':'Prepare-se…';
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
    const frac=Math.min(1,elapsed/duration);
    const pos=board.reverse?width*(1-frac):width*frac;
    marker.style.transform='translate3d('+pos+'px,0,0)';
    if(elapsed>=duration)resolvePulse(elapsed);
    else clock=requestAnimationFrame(tick);
  }
  clock=requestAnimationFrame(tick);
}
function resolvePulse(elapsed){
  cancelAnimationFrame(clock);
  const {grade,delta}=precision(board,elapsed);
  const marker=$('.marker'),ghost=$('.ghost-mark');
  const width=marker.parentElement.clientWidth;
  const frac=Math.min(1,elapsed/board.ms);
  const pos=board.reverse?width*(1-frac):width*frac;
  marker.style.transform='translate3d('+pos+'px,0,0)';
  if(ghost){
    ghost.style.transform='translate3d('+pos+'px,0,0)';
    ghost.classList.add('shown',grade);
  }
  $('.pulse-btn').textContent=labels[grade].toUpperCase();
  $('.pulse-btn').classList.add(grade,grade==='miss'?'wrong':'right');
  $('.dial')?.classList.add('ripple',grade);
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
    const target=$('[data-cell="'+board.mirrors[id]+'"]');
    const already=target.classList.contains('suggested');
    target.classList.remove('suggested');
    void target.offsetWidth;
    target.classList.add('suggested');
    $('.instruction').textContent='Gire o espelho destacado';
    if(already)return;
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
  const dead=run.placed.length&&!solutions(board,run.placed,1).length;
  if(dead){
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
  const won=run.placed.length===board.shapes.length;
  if(won)burst($('.mosaic-grid'),14);
  puzzleMove(won);
}
function clearDrag(){
  if(!drag)return;
  drag.ghost?.remove();
  drag=null;
  app.querySelectorAll('.preview').forEach(el=>el.classList.remove('preview'));
}
function dragCell(e,touchLift=0){
  const rect=$('.mosaic-grid').getBoundingClientRect();
  const x=Math.floor((e.clientX-rect.x)*board.size/rect.width);
  const y=Math.floor((e.clientY-touchLift-rect.y)*board.size/rect.height);
  return x>=0&&x<board.size&&y>=0&&y<board.size?x+board.size*y:-1;
}
app.addEventListener('pointerdown',e=>{
  if(lock||sheet.open||!e.isPrimary||e.button!==0)return;
  if(e.target.closest('.pulse-btn')){pulse(e.timeStamp);return}
  const piece=e.target.closest('[data-piece]');
  if(!piece)return;
  const id=Number(piece.dataset.piece);
  drag={id,anchor:Number(e.target.dataset.anchor||0),startX:e.clientX,startY:e.clientY,pointer:e.pointerId,piece,touch:e.pointerType==='touch',lift:0};
  piece.setPointerCapture(e.pointerId);
});
app.addEventListener('pointermove',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
    selected=drag.id;
    drag.ghost=drag.piece.firstElementChild.cloneNode(true);
    drag.ghost.classList.add('ghost');
    if(drag.touch)drag.ghost.classList.add('touch-lift');
    app.append(drag.ghost);
    drag.lift=drag.touch?drag.ghost.getBoundingClientRect().height*.82:0;
  }
  drag.ghost.style.left=e.clientX+'px';
  drag.ghost.style.top=(e.clientY-drag.lift)+'px';
  const mask=maskAt(dragCell(e,drag.lift),drag.anchor);
  app.querySelectorAll('[data-cell]').forEach(el=>el.classList.toggle('preview',!!(mask&(1<<Number(el.dataset.cell)))));
});
app.addEventListener('pointercancel',clearDrag);
app.addEventListener('pointerup',e=>{
  if(!drag||drag.pointer!==e.pointerId)return;
  const {ghost,id,anchor,lift}=drag;
  clearDrag();
  if(ghost){
    const i=dragCell(e,lift);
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
  // Never render the upcoming round behind the pause dialog when paused mid-feedback.
  if(lock){clearTimeout(delay);lock=false;phase='paused'}
  const preset=runPreset(run);
  const tag=run.mode==='daily'?'Desafio do dia':modeNames[run.mode]+(preset!=='classic'?' · '+presets[preset].label:'');
  const context='<p>'+run.game+' · '+tag+'</p>';
  const canTune=run.mode!=='daily'||run.game==='Palavra';
  overlay(info?run.game:'Pausa',info?instructions(run):context,
    info?[['resume','Entendi']]:[
      ['resume','Continuar'],
      ...(canTune?[['tune','Dificuldade e ajustes']]:[]),
      ['help','Como jogar'],['again','Reiniciar'],['home','Voltar ao início']
    ]);
}
function resume(){
  closeSheet();
  if(run)renderGame();
}
function openTune(){
  if(!run)return;
  freeze();
  const game=run.game;
  if(game==='Memória'){
    const prev=prefsFor('Memória');
    pendingMatch={mode:run.mode,level:run.opponent&&levels[run.opponent]&&!['solo','local'].includes(run.opponent)?run.opponent:prev.level,
      size:run.opts?.size||prev.size,deck:run.opts?.deck||prev.deck,peek:run.opts?.peek??prev.peek};
    const daily=run.mode==='daily';
    const controls=[['duel','Jogar contra o bot'],['alone','Jogar sozinho'],...(daily?[]:[['local2p','2 Jogadores (local)']]),['resume','Voltar à partida']];
    overlay('Ajustes · Memória',opponentMenu(pendingMatch,daily),controls);
    return;
  }
  tuneDraft={...prefsFor(game),...(run.opts||{})};
  let body='';
  if(game==='Palavra'){
    body='<p>No Modo Difícil, pistas verdes e amarelas precisam ser reutilizadas nos próximos palpites.</p>'+
      '<button class="pref compact" data-act="tuneToggle:hard" aria-pressed="'+!!tuneDraft.hard+'">Modo Difícil<span>'+(tuneDraft.hard?'Ligado':'Desligado')+'</span></button>';
  }else{
    body='<div class="opt-group"><small>Dificuldade</small><div class="difficulties">'+
      Object.entries(presets).map(([k,v])=>'<button aria-pressed="'+(k===(tuneDraft.preset||'classic'))+'" data-act="tuneSet:preset:'+k+'">'+v.label+'</button>').join('')+
      '</div><p class="tune-desc">'+presets[tuneDraft.preset||'classic'].desc+'</p></div>';
    if(game==='Echo'){
      body+='<button class="pref compact" data-act="tuneToggle:ordered" aria-pressed="'+!!tuneDraft.ordered+'">Modo Ordem (sequência)<span>'+(tuneDraft.ordered?'Ligado':'Desligado')+'</span></button>';
    }
    if(game==='Solo'){
      body+='<div class="opt-group"><small>Tema dos símbolos</small><div class="difficulties">'+
        [['auto','Auto'],...Object.entries(soloThemes).map(([k,v])=>[k,v.label])].map(([k,lbl])=>
          '<button aria-pressed="'+(k===(tuneDraft.theme||'auto'))+'" data-act="tuneSet:theme:'+k+'">'+lbl+'</button>').join('')+'</div></div>';
    }
  }
  overlay('Ajustes · '+game,body,[['applyTune','Aplicar'],['resume','Voltar']]);
}
function switchMode(){
  if(lock)return;
  freeze();
  const controls=[['infinite','Infinito'],['daily','Desafio do dia'],['train','Treino livre']].filter((_,i)=>['endless','daily','practice'][i]!==run.mode);
  overlay('Como jogar?','<p>No Infinito, você tem três vidas para bater seu recorde. O diário vale estrelas e calendário. O treino fica fora das estatísticas.</p>',[...controls,['resume','Continuar partida']]);
}
function stats(game){
  const s=statsFor(state,game,'classic');
  let extra='';
  if(game==='Palavra'&&s.dist?.some(n=>n>0)){
    const max=Math.max(1,...s.dist);
    extra='<div class="dist"><h4>Distribuição de acertos</h4>'+s.dist.map((n,i)=>
      '<div class="dist-row"><b>'+(i+1)+'</b><span><i style="width:'+Math.max(10,Math.round(100*n/max))+'%">'+n+'</i></span></div>').join('')+'</div>';
  }
  const byPreset=['relaxed','master'].map(p=>{
    const sp=statsFor(state,game,p);
    return sp.best?'<small>'+presets[p].label+': '+sp.best+' pts (Nv. '+(sp.level||1)+')</small>':'';
  }).filter(Boolean).join(' · ');
  overlay(game,'<div class="medal">'+icon('cup')+'</div><h3>'+s.best+' pontos</h3><p>Nível '+(s.level||1)+' · Melhor combo '+s.combo+'</p>'+
    '<p>'+s.hits+' acertos em '+s.rounds+' rodadas · '+accuracy(s.hits,s.rounds)+'%<br>'+s.perfect+' perfeitos · '+s.plays+' partidas completas</p>'+
    (byPreset?'<p class="preset-records">'+byPreset+'</p>':'')+extra,
    [['infinite:'+game,state.endless[game]?'Continuar':'Jogar infinito'],['close','Voltar']]);
}
const actions={
  choose:level=>{
    if(!Object.hasOwn(levels,level))return;
    pendingMatch.level=level;
    for(const btn of sheet.querySelectorAll('[data-act^="choose:"]'))btn.setAttribute('aria-pressed',btn.dataset.act==='choose:'+level);
  },
  memSize:size=>{
    if(!Object.hasOwn(tableSizes,size))return;
    pendingMatch.size=size;
    for(const btn of sheet.querySelectorAll('[data-act^="memSize:"]'))btn.setAttribute('aria-pressed',btn.dataset.act==='memSize:'+size);
  },
  memDeck:deck=>{
    if(deck!=='auto'&&!Object.hasOwn(decks,deck))return;
    pendingMatch.deck=deck;
    for(const btn of sheet.querySelectorAll('[data-act^="memDeck:"]'))btn.setAttribute('aria-pressed',btn.dataset.act==='memDeck:'+deck);
  },
  memPeek:()=>{
    pendingMatch.peek=!pendingMatch.peek;
    const btn=sheet.querySelector('[data-act="memPeek"]');
    if(btn){btn.setAttribute('aria-pressed',String(pendingMatch.peek));btn.querySelector('span').textContent=pendingMatch.peek?'Ligada':'Desligada'}
  },
  duel:()=>{
    state.botLevel=pendingMatch.level;
    state.prefs.Memória={level:pendingMatch.level,size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek};
    save();
    enter('Memória',pendingMatch.mode,false,pendingMatch.level,pendingMatch.mode==='daily'?{}:{size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek});
  },
  alone:()=>{
    state.prefs.Memória={level:pendingMatch.level,size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek};
    save();
    enter('Memória',pendingMatch.mode,false,'solo',pendingMatch.mode==='daily'?{}:{size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek});
  },
  local2p:()=>{
    state.prefs.Memória={level:pendingMatch.level,size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek};
    save();
    enter('Memória',pendingMatch.mode,false,'local',{size:pendingMatch.size,deck:pendingMatch.deck,peek:pendingMatch.peek});
  },
  tune:openTune,
  tuneSet:(arg)=>{
    const [key,val]=arg.split(':');
    tuneDraft[key]=val;
    for(const btn of sheet.querySelectorAll('[data-act^="tuneSet:'+key+':"]'))btn.setAttribute('aria-pressed',btn.dataset.act==='tuneSet:'+key+':'+val);
    if(key==='preset'){const d=sheet.querySelector('.tune-desc');if(d)d.textContent=presets[val].desc}
  },
  tuneToggle:(key)=>{
    tuneDraft[key]=!tuneDraft[key];
    const btn=sheet.querySelector('[data-act="tuneToggle:'+key+'"]');
    if(btn){btn.setAttribute('aria-pressed',String(tuneDraft[key]));btn.querySelector('span').textContent=tuneDraft[key]?'Ligado':'Desligado'}
  },
  applyTune:()=>{
    const game=run.game;
    state.prefs[game]={...tuneDraft};
    save();
    if(game==='Palavra'&&run.puzzle&&!run.puzzle.rows.length){
      run.opts={...(run.opts||{}),hard:!!tuneDraft.hard};
      run.puzzle.hard=!!tuneDraft.hard;
      persist();resume();return;
    }
    enter(game,run.mode,false,run.opponent,run.mode==='daily'?(game==='Palavra'?{hard:!!tuneDraft.hard}:{}):tuneDraft);
  },
  nextRound:()=>renderGame(),
  nextDaily:g=>enter(g,'daily'),
  shareGame:()=>{
    const entry=state.history[run.key]?.[run.game]||finalResult||roundResult?.entry;
    copyText(shareText(run.game,entry,run.key,streak(state.history,activeDate)));
  },
  shareDay:(date)=>{
    const k=date||activeDate;
    copyText(dailyShareText(state.history,k,streak(state.history,activeDate)));
  },
  calDay:d=>{calDay=d;calMonth=d.slice(0,7);navigate('history')},
  calPrev:()=>{
    const [y,m]=(calMonth||activeDate.slice(0,7)).split('-').map(Number);
    const prev=new Date(y,m-2,1);
    calMonth=prev.getFullYear()+'-'+String(prev.getMonth()+1).padStart(2,'0');
    navigate('history');
  },
  calNext:()=>{
    const [y,m]=(calMonth||activeDate.slice(0,7)).split('-').map(Number);
    const next=new Date(y,m,1);
    calMonth=next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0');
    navigate('history');
  },
  resetPrism:()=>{
    if(lock||run.game!=='Prism'||run.bits===board.start)return;
    run.bits=board.start;
    $('.suggested')?.classList.remove('suggested');
    updateBeam(app,board,run.bits);
    sound('undo');persist();
  },
  home:()=>navigate(),
  close:()=>{if(run)resume();else{closeSheet();newDay()}},
  pause:()=>pause(),help:()=>pause(true),resume,stats,hint,
  streak:()=>{
    const cur=streak(state.history,activeDate),best=bestStreak(state.history);
    const nextMilestone=[3,7,14,30,60,100].find(m=>m>cur)||cur+30;
    overlay('Sequência','<p>Atual: <strong>'+cur+(cur===1?' dia':' dias')+'</strong> · Melhor: <strong>'+best+(best===1?' dia':' dias')+'</strong></p>'+
      '<p>Complete pelo menos um desafio diário para manter a chama acesa. Próximo marco: '+nextMilestone+' dias!</p>',[['close','Entendi']]);
  },
  practice:()=>overlay('Treino livre','<p>Escolha um jogo. Os resultados não contam para o recorde ou o histórico.</p>',[...titles.map(g=>['train:'+g,g]),['close','Voltar']]),
  mode:switchMode,train:g=>enter(g||run.game,'practice'),infinite:g=>enter(g||run.game,'endless'),
  daily:()=>enter(run.game,'daily'),again:()=>enter(run.game,run.mode,false),
  old:g=>{if(!state.saved[g]){navigate();return}run=recover(state.saved[g]);view='game';sound('start');renderGame()},
  new:g=>enter(g,'daily',false),
  sound:()=>{
    state.sound=!state.sound;save();feedback.mute();
    const el=$('[data-act="sound"]');
    if(el)el.innerHTML=icon(state.sound?'sound':'mute');
    sound('button');
  },
  undo:()=>{if(!lock&&run.placed.length){run.placed.pop();selected=null;persist();mosaic()}}
};
function handle(e){
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const {act,cell,game,nav,pref,piece,select}=btn.dataset;
  if(act==='sound'){actions.sound();return}
  if(phase==='tableEnd'&&run&&!sheet.open){showTableResult();return}
  if(btn.dataset.flip!==undefined){table?.flip?.(+btn.dataset.flip);return}
  if(btn.dataset.type){table?.type?.(btn.dataset.type);return}
  if(act){
    const idx=act.indexOf(':');
    const action=idx<0?act:act.slice(0,idx),arg=idx<0?undefined:act.slice(idx+1);
    if(action==='pulse'){if(e.detail===0)pulse();return}
    if(phase==='ending'&&run&&!sheet.open){finish(finalResult);return}
    if(!['sound','again','infinite','daily','train','nextDaily'].includes(action))sound('button');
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
    else {closeSheet();newDay()}
    return true;
  }
  if(run){pause();return true}
  if(view!=='home'){navigate();return true}
  return false;
};
sheet.addEventListener('cancel',e=>{e.preventDefault();window.arcBack()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.open){e.preventDefault();window.arcBack()}});
window.arcPause=()=>{if(run&&!sheet.open)pause();feedback.suspend()};
function newDay(){
  if(!run&&!sheet.open&&dayKey()!==activeDate)navigate(view);
}
document.addEventListener('visibilitychange',()=>document.hidden?window.arcPause():newDay());
window.addEventListener('pageshow',newDay);
setInterval(newDay,15000);
navigate();
