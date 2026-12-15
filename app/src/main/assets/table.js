import {icon} from './icons.js';
import {cells} from './engine.js';
import {random} from './puzzles.js';
import {normalize} from './words-pt-BR.js';
import {botChoice,collect,reveal,matchGrade,newMatch,levels,decks,tableSizes,
  newPuzzle,marks,keyboard,maxGuesses,hintPosition,submit,wordGrade,displayWord} from './duels.js';
import {burst} from './feedback.js';

// Four rich multi-layer SVG card decks (12 icons each = 48 unique illustrations).
const deckArt={
 solar:[
  ['#ff9f0a','<circle cx="12" cy="12" r="5"/><path d="M12 1.5v2.5m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8M4.6 19.4l1.8-1.8m11.2-11.2 1.8-1.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="10.5" cy="10.5" r="1.5" fill="#fff7b8"/>'],
  ['#6c4ce6','<path d="M20 15.5A9.5 9.5 0 0 1 8.5 3a9.3 9.3 0 1 0 11.5 12.5Z"/><circle cx="16.5" cy="6.5" r="1.4" fill="#ffd95e"/><circle cx="19" cy="10" r="1" fill="#ffd95e"/>'],
  ['#ff8800','<path d="M12 2l3.1 6.3L22 9.4l-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1.1Z"/><path d="M12 5.4l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9Z" fill="#fff3a8" opacity=".5"/>'],
  ['#f02d5e','<path d="M12 21C-5 10 4.5-1 12 6.5 19.5-1 29 10 12 21Z"/><path d="M7.5 7.5q1.5-2 3.2-.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".65"/>'],
  ['#7950f2','<path d="M15 1 4 14h7L9 23l11-14h-7Z"/><path d="M13.5 4.5 7.8 12h4.6" fill="none" stroke="#ffe570" stroke-width="1.5" stroke-linecap="round"/>'],
  ['#ee459e','<path d="M8 7a4 4 0 0 1 8 0 4 4 0 0 1 3 8 4 4 0 0 1-7 5 4 4 0 0 1-7-5 4 4 0 0 1 3-8Z"/><circle cx="12" cy="12" r="3.2" fill="#ffe250"/>'],
  ['#1289ee','<path d="M12 1.5C9 6.5 4 10.2 4 15a8 8 0 0 0 16 0C20 10.2 15 6.5 12 1.5Z"/><path d="M8.2 14.2q0 3 2.2 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'],
  ['#3c95e8','<path d="M6.5 19A5 5 0 0 1 5.5 9.2a6.8 6.8 0 0 1 13.4 1.2 4.4 4.4 0 0 1-.4 8.6Z"/><path d="M8 14h8" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>'],
  ['#2ca84c','<path d="M5 18.5Q0 3.5 21.5 2.5q-1 22-16.5 16"/><path stroke="#e8ffdf" d="M4.5 19.5 16 8" stroke-width="2" stroke-linecap="round"/>'],
  ['#d91c48','<path d="M6.5 15q4.5-4 5.5-11.5 5.5 3 5.5 11.5" fill="none" stroke="#428722" stroke-width="2.1" stroke-linecap="round"/><circle cx="6.5" cy="16.5" r="4.8"/><circle cx="17" cy="17.2" r="4.8"/><circle cx="5.2" cy="15" r="1.2" fill="#fff" opacity=".6"/><circle cx="15.7" cy="15.8" r="1.2" fill="#fff" opacity=".6"/>'],
  ['#00a0a8','<path d="M1.5 9 6 3h12l4.5 6L12 22Z"/><path d="M2.2 9h19.6M12 3 7.5 9 12 21 16.5 9Z" stroke="#fff" fill="none" stroke-width="1.4" opacity=".7"/>'],
  ['#f26f43','<path d="M12 3c5.5 0 9.5 4.2 9 10.2L17 20H7L3 13.2C2.5 7.2 6.5 3 12 3Z"/><path d="M12 3v17M7.5 5l2.5 15M16.5 5L14 20" stroke="#fff4d4" stroke-width="1.4" opacity=".65"/>']
 ],
 fruits:[
  ['#d91c48','<path d="M6.5 15q4.5-4 5.5-11.5 5.5 3 5.5 11.5" fill="none" stroke="#3f8520" stroke-width="2.1"/><circle cx="6.5" cy="16.5" r="4.8"/><circle cx="17" cy="17.2" r="4.8"/>'],
  ['#f4c400','<ellipse cx="12" cy="12.5" rx="9" ry="7" transform="rotate(-24 12 12.5)"/><path d="M15 4q3-2 4 1-2 3-4-1Z" fill="#469e28"/><path d="M7.5 11.5q3-2 6-1" stroke="#fff9cc" stroke-width="1.6" fill="none" stroke-linecap="round"/>'],
  ['#ee3b55','<path d="M3 13a9 9 0 0 0 18 0Z" fill="#2f9e44"/><path d="M5 13a7 7 0 0 0 14 0Z"/><circle cx="9.5" cy="15.5" r="1" fill="#3a1022"/><circle cx="12" cy="17" r="1" fill="#3a1022"/><circle cx="14.5" cy="15.5" r="1" fill="#3a1022"/>'],
  ['#f3a114','<path d="M9 6 7 2l4 2 1-2.5L13 4l4-2-2 4Z" fill="#2f9e44"/><rect x="6.5" y="6.5" width="11" height="15" rx="5.5"/><path d="M8 10l8 7M16 10l-8 7" stroke="#c86800" stroke-width="1.3" opacity=".6"/>'],
  ['#e52d50','<path d="M12 21.5C6 18 4.5 11.5 6.5 8.5c1.8-2.4 9.2-2.4 11 0 2 3 .5 9.5-5.5 13Z"/><path d="M7.5 7.5 12 4.5l4.5 3-3 1.2L12 7.2l-1.5 1.5Z" fill="#38a13c"/><circle cx="9.5" cy="12" r=".9" fill="#ffe98a"/><circle cx="14.5" cy="12" r=".9" fill="#ffe98a"/><circle cx="12" cy="16" r=".9" fill="#ffe98a"/>'],
  ['#7d39c9','<path d="M12 2v3m0 0q4-2 5 1" stroke="#458b28" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="9" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="7.5" cy="13.5" r="3"/><circle cx="12" cy="13.5" r="3"/><circle cx="16.5" cy="13.5" r="3"/><circle cx="12" cy="18.2" r="3"/>'],
  ['#ff7b00','<circle cx="12" cy="13" r="8"/><path d="M12 5V2.5M12 4.5q4-2 5 1-3 2-5-1Z" fill="#3fa32b" stroke="#3fa32b" stroke-width="1.3"/><circle cx="9" cy="10.5" r="1.4" fill="#fff4c4" opacity=".6"/>'],
  ['#ff6d59','<path d="M12 21c-6-2-8.5-7-7-11.5C6.3 5.8 10.5 6 12 8.2c1.5-2.2 5.7-2.4 7 1.3C20.5 14 18 19 12 21Z"/><path d="M12 7.5q3-3.5 5-2-2 3.5-5 2Z" fill="#3ea12e"/>'],
  ['#68b82e','<circle cx="12" cy="12" r="9" fill="#9c6631"/><circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.6" fill="#efffa8"/><path d="M12 7.5v1.3m0 6.4v1.3M7.5 12h1.3m6.4 0h1.3" stroke="#3d1e12" stroke-width="1.3" stroke-linecap="round"/>'],
  ['#de2c2c','<path d="M12 21c-5.5 0-8-4.5-8-9.2C4 7.8 7 6 9.8 6.8c1 .3 1.6.9 2.2 1.2.6-.3 1.2-.9 2.2-1.2C17 6 20 7.8 20 11.8 20 16.5 17.5 21 12 21Z"/><path d="M12 7V3m0 2q3-2.5 5-1" stroke="#3c8d22" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  ['#7f4f24','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.2" fill="#fffdf6"/><circle cx="12" cy="12" r="3.2" fill="#d9eef5"/>'],
  ['#f7c316','<path d="M17.5 4c2.8 5.8.2 13.8-7.5 16.2-2.6.8-5 .4-6-1 3.8-1 9.5-5 11.5-13.5Z"/><path d="M16.5 3.5l1.5 2" stroke="#805018" stroke-width="2.2" stroke-linecap="round"/>']
 ],
 ocean:[
  ['#ff7a22','<path d="M3 12c3-5.2 9-6.5 13-2.5L21 6.5v11l-5-3c-4 4-10 2.7-13-2.5Z"/><circle cx="8" cy="11" r="1.4" fill="#fff"/><circle cx="8" cy="11" r=".7" fill="#2d1222"/>'],
  ['#a846e6','<circle cx="12" cy="9.5" r="6"/><path d="M6.5 14q-2 4 .5 6m2.8-5q-.5 4 1 6m4.4-6q.5 4-1 6m2.8-5q2 4-.5 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="10" cy="9.5" r="1.1" fill="#fff"/><circle cx="14" cy="9.5" r="1.1" fill="#fff"/>'],
  ['#1a78d6','<path d="M3 14c0-5 4-8 10-8 4.2 0 7 2.4 7 6.5 0 2.8-2 5.5-6.5 5.5H7.5C4.5 18 3 16.5 3 14Z"/><path d="M18 13l4-3v6Z"/><circle cx="8" cy="12.5" r="1.2" fill="#fff"/>'],
  ['#2ca45b','<ellipse cx="12" cy="12.5" rx="6.5" ry="7.2"/><circle cx="12" cy="4" r="2.2"/><path d="M5.5 9.5 3 8m15.5 1.5L21 8M6 17l-2.2 2m14.2-2 2.2 2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="12" cy="12.5" rx="3.4" ry="4" fill="#9cf2a8" opacity=".55"/>'],
  ['#ff5964','<path d="M12 2l2.9 6.6 7.1.8-5.3 4.8 1.5 7L12 17.5 5.8 21.2l1.5-7L2 9.4l7.1-.8Z"/><circle cx="12" cy="12.2" r="2.2" fill="#ffe180"/>'],
  ['#e53935','<ellipse cx="12" cy="14" rx="6.5" ry="4.8"/><path d="M6 11C3 9 3 5.5 6 5m12 6c3-2 3-5.5 0-6M5.5 16l-2.5 2m15.5-2 2.5 2M7 18.5l-1.5 2.5m11.5-2.5 1.5 2.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="9.8" cy="12.5" r="1" fill="#fff"/><circle cx="14.2" cy="12.5" r="1" fill="#fff"/>'],
  ['#1e5f8a','<circle cx="12" cy="5.5" r="2.3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 8v12.5M7.5 11.5h9M5 14.5a7 7 0 0 0 14 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'],
  ['#f48c5b','<path d="M12 3c5.5 0 9.5 4.2 9 10.2L17 20H7L3 13.2C2.5 7.2 6.5 3 12 3Z"/><path d="M12 3v17M7.5 5l2.5 15M16.5 5L14 20" stroke="#fff3d6" stroke-width="1.4" opacity=".65"/>'],
  ['#ff4d8d','<path d="M12 21V9m0 5-5-5m5 2 5-4m-5 9-4-3m4 1 4-2M7 9V5m10 3V4" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" fill="none"/>'],
  ['#00a6c7','<path d="M4 16c2-7 8-11 14-9-2 2-2 5 2 6-5 2-7 5-6 8-4-2-7-2-10-5Z"/><circle cx="13.5" cy="9.5" r="1" fill="#fff"/>'],
  ['#e856c5','<path d="M5 12a7 7 0 0 1 14 0Z"/><path d="M7.5 12.5v7.5m3-7.5v8.5m3-8.5v8.5m3-8.5v7.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>'],
  ['#4ecdc4','<path d="M3 13c1.5-5.5 16.5-5.5 18 0-1.5 5.5-16.5 5.5-18 0Z"/><circle cx="12" cy="13" r="3.4" fill="#fffdf5"/><circle cx="10.8" cy="11.8" r="1" fill="#c7f5ff"/>']
 ],
 cosmos:[
  ['#f04747','<path d="M12 2c4.5 3.2 5.5 8.5 5 13.5L12 18l-5-2.5C6.5 10.5 7.5 5.2 12 2Z"/><path d="M7 13.5 3.5 18l3.5-1M17 13.5l3.5 4.5-3.5-1" fill="#ff9f1c"/><circle cx="12" cy="9.5" r="2.2" fill="#b8f2ff"/><path d="M10 18.5 12 22l2-3.5Z" fill="#ffd43b"/>'],
  ['#3a86ff','<circle cx="12" cy="12" r="6.2"/><ellipse cx="12" cy="12" rx="10.5" ry="3.3" transform="rotate(-22 12 12)" fill="none" stroke="#ffbe0b" stroke-width="2.2"/>'],
  ['#ff9f1c','<circle cx="16.5" cy="7.5" r="4.3"/><path d="M13 10.5 3 20.5M14.5 12.5 8 19M11.5 9.5 5 16" stroke="#ff595e" stroke-width="2.2" stroke-linecap="round"/>'],
  ['#ffbe0b','<path d="M12 1.5 14.8 9.2 22.5 12l-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8Z"/><circle cx="12" cy="12" r="2.2" fill="#fff9db"/>'],
  ['#7251b5','<path d="M20 15.5A9.5 9.5 0 0 1 8.5 3a9.3 9.3 0 1 0 11.5 12.5Z"/>'],
  ['#ff6b00','<circle cx="12" cy="12" r="5.5"/><path d="M12 2v2.5m0 15V22M2 12h2.5m15 0H22M5 5l1.8 1.8m10.4 10.4L19 19M5 19l1.8-1.8m10.4-10.4L19 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
  ['#00b4d8','<rect x="9" y="9" width="6" height="6" rx="1.4"/><rect x="2" y="10" width="5.5" height="4" rx=".8" fill="#4361ee"/><rect x="16.5" y="10" width="5.5" height="4" rx=".8" fill="#4361ee"/><path d="M12 6V3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'],
  ['#9b5de5','<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(35 12 12)" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-35 12 12)" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
  ['#00bbf9','<path d="M12 2 20 9.5 16.5 21h-9L4 9.5Z"/><path d="M12 2v19M4 9.5h16" stroke="#fff" stroke-width="1.3" opacity=".6"/>'],
  ['#d65a31','<path d="M6 7 12 3l7 3 2 7-4 8-8-1-5-6Z"/><circle cx="10" cy="10" r="1.8" fill="#8d3317" opacity=".5"/><circle cx="15" cy="14" r="1.4" fill="#8d3317" opacity=".5"/>'],
  ['#2ec4b6','<ellipse cx="12" cy="13.5" rx="9.5" ry="3.8"/><path d="M7.5 11.5a4.5 4.5 0 0 1 9 0Z" fill="#90f1ef"/><circle cx="8" cy="14" r="1" fill="#ffe66d"/><circle cx="12" cy="14.5" r="1" fill="#ffe66d"/><circle cx="16" cy="14" r="1" fill="#ffe66d"/>'],
  ['#f15bb5','<circle cx="12" cy="12" r="3.2"/><path d="M12 12c-5-7 7-10 8-2 1 6-6 9-11 6-4-2-5-8-1-11" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>']
 ]
};

function face(id,theme='solar'){
  const pack=deckArt[theme]||deckArt.solar;
  const [tone,art]=pack[id%pack.length];
  return '<span class="face" style="color:'+tone+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+art+'</svg></span>';
}
export function featureArt(game){
  return game==='Memória'?'<span class="tile-art art-memoria" aria-hidden="true"></span>':
    '<span class="tile-art art-palavra" aria-hidden="true"></span>';
}
export function opponentMenu(opts,daily=false){
  const level=opts.level||'medium',size=opts.size||'classic',deck=opts.deck||'auto',peek=!!opts.peek;
  const botRow='<div class="difficulties">'+['easy','medium','hard'].map(id=>'<button aria-pressed="'+(id===level)+'" data-act="choose:'+id+'">'+levels[id].label+'</button>').join('')+'</div>';
  if(daily){
    return '<div class="duel-art">'+featureArt('Memória')+'</div><h3>Desafie o bot</h3><p>Quem fizer mais pares vence. Acertou? Jogue de novo!</p>'+botRow;
  }
  const sizeRow='<div class="opt-group"><small>Mesa</small><div class="difficulties">'+
    Object.entries(tableSizes).map(([k,s])=>'<button aria-pressed="'+(k===size)+'" data-act="memSize:'+k+'">'+s.cards+'</button>').join('')+'</div></div>';
  const deckRow='<div class="opt-group"><small>Baralho</small><div class="difficulties deck-picks">'+
    [['auto','Auto'],['solar','Solar'],['fruits','Frutas'],['ocean','Oceano'],['cosmos','Cosmos']].map(([k,lbl])=>
      '<button aria-pressed="'+(k===deck)+'" data-act="memDeck:'+k+'">'+lbl+'</button>').join('')+'</div></div>';
  const peekRow='<button class="pref compact" data-act="memPeek" aria-pressed="'+peek+'">Prévia inicial (2 s)<span>'+(peek?'Ligada':'Desligada')+'</span></button>';
  return '<div class="duel-art">'+featureArt('Memória')+'</div><h3>Configure a partida</h3>'+botRow+sizeRow+deckRow+peekRow;
}

function memoryBoard(r,data){
  const totalCards=data.cardCount||22;
  const sizeKey=data.sizeKey||'classic';
  const solo=r.opponent==='solo';
  const cards=cells(totalCards).map(i=>'<button data-flip="'+i+'" style="--tilt:'+((i*7+5)%11-5)+'deg" disabled>'+
    '<span class="turn-card"><span class="back-card">'+icon('star')+'</span></span></button>').join('');
  const score='<div class="versus"><strong id="you"></strong><b>'+(solo?'·':'×')+'</b><strong id="bot"></strong></div>';
  return {instruction:'Distribuindo as cartas…',play:'<div class="cards size-'+sizeKey+'">'+cards+'</div>',tools:score};
}
const keyRows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
const markNames=['ausente','em outra posição','posição certa'];
function wordBoard(){
  const rows=cells(maxGuesses).map(()=>'<div class="guess">'+'<b></b>'.repeat(5)+'</div>').join('');
  const keys=keyRows.map((row,i)=>'<div>'+[...row].map(l=>'<button data-type="'+l+'">'+l+'</button>').join('')+
    (i===2?'<button data-type="Backspace" aria-label="Apagar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 12 9 4h13v16H9Z M11 9l6 6m0-6-6 6"/></svg></button>':'')+'</div>').join('');
  return {instruction:'Encontre a palavra',play:'<div class="word-grid">'+rows+'</div>',tools:
    '<div class="keyboard">'+keys+'<div><button class="hot" data-type="Enter">Confirmar</button>'+
    '<button class="cream" data-type="Hint">'+icon('idea')+' Dica</button></div></div>'};
}
export function tableBoard(r,data={}){
  return r.game==='Memória'?memoryBoard(r,data):wordBoard();
}

// Every delayed flip, bot move and sound belongs to this view. On return, resume
// from open cards / committed guesses instead of replaying a move or a score.
export function playTable({app,r,board,persist,sound,complete}){
  const timers=new Set();
  const $=sel=>app.querySelector(sel);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function after(ms,fn){
    const id=setTimeout(()=>{timers.delete(id);fn()},ms);
    timers.add(id);
  }
  const cancel=()=>{for(const id of timers)clearTimeout(id);timers.clear()};
  const say=text=>$('.instruction').textContent=text;
  if(r.game==='Memória'){
    const fresh=!r.match;
    const sizeKey=board.sizeKey||'classic';
    const theme=board.theme||'solar';
    const names=(decks[theme]||decks.solar).names;
    const m=r.match??=newMatch(r.opponent||'medium',sizeKey),deck=board.deck;
    const buttons=[...app.querySelectorAll('[data-flip]')];
    const solo=m.level==='solo',local=m.level==='local';
    const pairs=m.pairs||deck.length/2;
    const limit=m.maxMisses??11;
    let busy=true,peeking=false;
    function updateHud(){
      const pts=$('#points'),cmb=$('#combo');
      if(pts)pts.textContent=r.points+(m.livePoints||0);
      if(cmb){
        const st=m.streak||0;
        cmb.textContent=st+' · ×'+Math.min(4,Math.max(1,st));
      }
    }
    function update(){
      const yours=m.turn==='you';
      $('#you').textContent=solo?m.you+' / '+pairs+' pares':local?'J1  '+m.you:'Você  '+m.you;
      $('#bot').textContent=solo?m.misses+' / '+limit+' erros':local?m.bot+'  J2':m.bot+'  Bot · '+levels[m.level].label;
      $('.versus').classList.toggle('thinking',!yours);
      $('.play').classList.toggle('bot-turn',!yours);
      updateHud();
      buttons.forEach((el,i)=>{
        const up=peeking||m.open.includes(i),out=m.removed.includes(i);
        const canTap=!busy&&!peeking&&!up&&!out&&(local||yours);
        el.disabled=!canTap;
        el.classList.toggle('up',up||out);
        el.setAttribute('aria-hidden',String(out));
        el.classList.toggle('gone',out);
        el.setAttribute('aria-label','Carta '+(i+1)+(out?', retirada':up?', '+names[deck[i]%names.length]:', virada para baixo'));
        const inner=el.firstElementChild;
        if(up&&!inner.querySelector('.face'))inner.insertAdjacentHTML('beforeend',face(deck[i],theme));
      });
    }
    function next(){
      const grade=matchGrade(m);
      if(grade){
        const summary=solo?pairs+' pares · '+m.misses+(m.misses===1?' erro':' erros'):
          local?('Jogador 1 '+m.you+' × '+m.bot+' Jogador 2'):
          ('Você '+m.you+' × '+m.bot+' Bot · '+levels[m.level].label);
        complete(grade,summary);
        return;
      }
      if(m.open.length===2){
        const hit=deck[m.open[0]]===deck[m.open[1]];
        busy=true;update();
        const pairStreak=hit&&m.turn==='you'?(m.streak||0)+1:0;
        const msg=hit?(local?(m.turn==='you'?'Par do Jogador 1!':'Par do Jogador 2!'):
          m.turn==='you'?(pairStreak>=2?'Par seguido! ×'+Math.min(4,pairStreak):'Você fez um par!'):'Par do bot!'):'Cartas diferentes';
        say(msg);
        if(!hit&&!reduced){
          after(320,()=>{
            for(const i of m.open)buttons[i]?.animate([0,-4,4,-2,0].map(x=>({transform:'rotate(var(--tilt)) translateX('+x+'px)'})),{duration:220});
          });
        }
        after(hit?420:780,()=>{
          if(hit){
            sound('pair');
            for(const i of m.open)burst(buttons[i],pairStreak>=2?10:6);
            $('#points')?.classList.add('pop');
            if(pairStreak>=2)$('#combo')?.classList.add('pop');
          }else sound('returnCards');
          collect(m,deck);
          persist();update();
          after(hit?300:260,next);
        });
        return;
      }
      busy=!local&&m.turn==='bot';
      say(busy?'O bot está pensando…':
        local?(m.turn==='you'?'Vez do Jogador 1':'Vez do Jogador 2'):
        m.open.length?'Vire mais uma carta':solo?'Encontre os '+pairs+' pares':'Sua vez · Vire duas cartas');
      update();
      if(busy)after(m.open.length?660:860,()=>{
        const rng=random(r.seed^Math.imul(r.round+1,0x157bd)^Math.imul(m.flips+1,0x37739));
        flip(botChoice(m,rng),'bot');
      });
    }
    function flip(i,actor){
      const who=actor||(local?m.turn:'you');
      if((busy&&who==='you')||peeking||!reveal(m,deck,i,who))return;
      sound(who==='you'||local?'flip':'botFlip');
      persist();next();
    }
    function startPlay(){
      if(fresh&&board.peek){
        peeking=true;
        say('Memorize as cartas…');
        update();
        after(2100,()=>{peeking=false;sound('returnCards');update();after(260,next)});
      }else next();
    }
    if(fresh&&!reduced){
      update();
      const bounds=$('.cards').getBoundingClientRect();
      const offsets=buttons.map(el=>{
        const b=el.getBoundingClientRect();
        return [bounds.x+(bounds.width-b.width)/2-b.x,bounds.y+(bounds.height-b.height)/2-b.y];
      });
      const step=Math.min(38,Math.floor(540/Math.max(1,buttons.length)));
      buttons.forEach((el,i)=>{
        const [x,y]=offsets[i];
        const start=i*step;
        el.animate([
          {transform:'translate('+x+'px,'+y+'px) rotate('+(i%5-2)+'deg) scale(.91)'},
          {transform:'translate('+(-x*.035)+'px,'+(-y*.035)+'px) rotate(var(--tilt)) scale(1.04)',offset:.79},
          {transform:'rotate(var(--tilt))'}
        ],{duration:340,delay:start,easing:'cubic-bezier(.24,.64,.34,1)',fill:'backwards'});
        if(i%2===0)after(start,()=>sound('deal'));
      });
      after(340+step*(buttons.length-1),startPlay);
    }else startPlay();
    return {cancel,flip};
  }

  const {answer}=board;
  const p=r.puzzle??={...newPuzzle(!!board.hard),answer};
  const rows=[...app.querySelectorAll('.guess')];
  let busy=false;
  function prompt(){
    const clue=p.hint===null?'':' · '+(p.hint+1)+'ª letra '+normalize(answer)[p.hint];
    const tag=p.hard?' · Difícil':'';
    say('Tentativa '+(p.rows.length+1)+' de 6'+clue+tag);
  }
  function paint(){
    const best=keyboard(answer,p.rows);
    for(const el of app.querySelectorAll('[data-type]')){
      const l=el.dataset.type;
      if(l==='Enter')el.disabled=busy||p.draft.length!==5;
      else if(l==='Hint')el.disabled=busy||p.hint!==null;
      else if(l==='Backspace')el.disabled=busy||!p.draft;
      else{
        el.disabled=busy;
        if(best[l]!==undefined){
          el.dataset.mark=best[l];
          el.setAttribute('aria-label',l+', '+markNames[best[l]]);
        }
      }
    }
    const hintLetter=p.hint!==null?normalize(answer)[p.hint]:null;
    rows.forEach((row,j)=>{
      const word=p.rows[j],current=j===p.rows.length;
      row.classList.toggle('current',current);
      const colors=word&&marks(answer,word);
      const shown=word?displayWord(word,answer):null;
      [...row.children].forEach((tile,i)=>{
        const l=shown?shown[i]:current?p.draft[i]||'':'';
        tile.textContent=l;
        const showGhost=current&&!l&&p.hint===i&&hintLetter;
        tile.classList.toggle('hinted',!!showGhost);
        if(showGhost)tile.dataset.hint=hintLetter;
        else delete tile.dataset.hint;
        if(word){
          tile.dataset.mark=colors[i];
          tile.setAttribute('aria-label',l+', '+markNames[colors[i]]);
        }
      });
    });
  }
  function next(){
    const grade=wordGrade(p,answer);
    if(grade){
      if(grade!=='miss'&&!reduced){
        const winRow=rows[p.rows.length-1];
        [...winRow.children].forEach((tile,i)=>{
          tile.animate([{transform:'translateY(0)'},{transform:'translateY(-10px) scale(1.06)',offset:.45},{transform:'translateY(0)'}],
            {duration:380,delay:65*i,easing:'cubic-bezier(.2,.8,.3,1)'});
        });
      }
      complete(grade,answer+' · '+p.rows.length+'/6'+(p.hard?' · Difícil':'')+(p.hint!==null?' com dica':''));
      return;
    }
    busy=false;paint();prompt();
  }
  function type(key){
    if(busy)return;
    const row=rows[p.rows.length];
    if(key==='Enter'){
      const error=submit(p,answer);
      if(error){
        say(error);sound('invalid');
        if(!reduced)row.animate([0,-6,6,-4,4,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:265});
        return;
      }
      busy=true;
      for(const button of app.querySelectorAll('[data-type]'))button.disabled=true;
      persist();sound('confirmWord');
      const committed=p.rows.at(-1);
      const colors=marks(answer,committed);
      const shown=displayWord(committed,answer);
      [...row.children].forEach((tile,i)=>{
        if(!reduced)tile.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(90deg)'},{transform:'rotateX(0deg)'}],
          {duration:300,delay:85*i});
        after(reduced?0:150+85*i,()=>{
          tile.textContent=shown[i];
          tile.dataset.mark=colors[i];
          if(!reduced)sound('letter'+colors[i]);
        });
      });
      after(reduced?70:670,()=>{paint();next()});
      return;
    }
    if(key==='Hint'){
      if(p.hint!==null)return;
      const pos=hintPosition(p,answer);
      if(pos===undefined){say('Você já tem as cinco pistas verdes!');return}
      p.hint=pos;
      sound('recall');
    }else if(key==='Backspace'){
      if(!p.draft)return;
      p.draft=p.draft.slice(0,-1);sound('erase');
    }else if(/^[A-Z]$/.test(normalize(key))&&p.draft.length<5){
      const tile=row.children[p.draft.length];
      p.draft+=normalize(key);
      if(!reduced)tile.animate([{transform:'scale(.88)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:145});
      sound('type');
    }else return;
    persist();paint();prompt();
  }
  paint();next();
  return {cancel,type};
}
