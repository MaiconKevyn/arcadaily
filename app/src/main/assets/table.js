import {icon} from './icons.js';
import {cells} from './engine.js';
import {random} from './puzzles.js';
import {normalize} from './words-pt-BR.js';
import {botChoice,collect,reveal,matchGrade,newMatch,levels,symbols,cardCount,maxMisses,
  newPuzzle,marks,keyboard,maxGuesses,hintPosition,submit,wordGrade} from './duels.js';
import {burst} from './feedback.js';

const faceArt=[
  ['#ffad08',icon('sun')],
  ['#724ee9','<path d="M20 16A10 10 0 0 1 8 3a9.6 9.6 0 1 0 12 13Z"/>'],
  ['#ff9400',icon('star')],
  ['#f03061',icon('heart')],
  ['#7952ef','<path d="M15 1 4 14h7L9 23l11-14h-7Z"/>'],
  ['#ee48a3','<path d="M8 7a4 4 0 0 1 8 0 4 4 0 0 1 3 8 4 4 0 0 1-7 5 4 4 0 0 1-7-5 4 4 0 0 1 3-8Z"/><circle cx="12" cy="12" r="3" fill="#ffe250"/>'],
  ['#138bee','<path d="M12 1C9 6 4 10 4 15a8 8 0 0 0 16 0C20 10 15 6 12 1Z"/><path d="M8 14q0 3 2 4" fill="none" stroke="white" stroke-width="2"/>'],
  ['#4093de','<path d="M6 19A5 5 0 0 1 5 9a7 7 0 0 1 14 1 4.6 4.6 0 0 1 0 9Z"/>'],
  ['#30ac50','<path d="M5 18Q-1 3 22 2q-1 23-17 16"/><path stroke="#fffa" d="M4 20 16 8" stroke-width="2"/>'],
  ['#d91d47','<path d="M6 15q5-4 6-12 6 3 6 12" fill="none" stroke="#448324" stroke-width="2"/><circle cx="6" cy="16" r="5"/><circle cx="17" cy="17" r="5"/>'],
  ['#009fa6','<path d="M1 9 6 3h12l5 6-11 13Z"/><path d="M2 9h20M12 3 7 9l5 12 5-12-5-6" stroke="#fff9" fill="none" stroke-width="1.4"/>']
];
function face(id){
  const [tone,art]=faceArt[id];
  return '<span class="face" style="color:'+tone+'">'+(art.startsWith('<svg')?art:
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">'+art+'</svg>')+'</span>';
}
export function featureArt(game){
  return game==='Memória'?'<div class="fan"><i>'+icon('star')+'</i><i>'+icon('star')+'</i><i>'+face(3)+'</i></div>':
    '<div class="blocks-sol"><i>S</i><i>O</i><i>L</i></div>';
}
export function opponentMenu(last){
  return '<div class="duel-art">'+featureArt('Memória')+'</div><h3>Desafie o bot</h3><p>Quem fizer mais pares vence. Acertou? Jogue de novo!</p>'+
    '<div class="difficulties">'+['easy','medium','hard'].map(id=>'<button aria-pressed="'+(id===last)+'" data-act="choose:'+id+'">'+levels[id].label+'</button>').join('')+'</div>';
}

function memoryBoard(solo){
  const cards=cells(cardCount).map(i=>'<button data-flip="'+i+'" style="--tilt:'+((i*7+5)%11-5)+'deg" disabled>'+
    '<span class="turn-card"><span class="back-card">'+icon('star')+'</span></span></button>').join('');
  const score='<div class="versus"><strong id="you"></strong><b>'+(solo?'·':'×')+'</b><strong id="bot"></strong></div>';
  return {instruction:'Distribuindo as cartas…',play:'<div class="cards">'+cards+'</div>',tools:score};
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
export function tableBoard(r){
  return r.game==='Memória'?memoryBoard(r.opponent==='solo'):wordBoard();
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
    const m=r.match??=newMatch(r.opponent||'medium'),deck=board.deck;
    const buttons=[...app.querySelectorAll('[data-flip]')];
    const solo=m.level==='solo';
    let busy=true;
    function update(){
      const yours=m.turn==='you';
      $('#you').textContent=solo?m.you+' / 11 pares':'Você  '+m.you;
      $('#bot').textContent=solo?m.misses+' / '+maxMisses+' erros':m.bot+'  Bot · '+levels[m.level].label;
      $('.versus').classList.toggle('thinking',!yours);
      $('.play').classList.toggle('bot-turn',!yours);
      buttons.forEach((el,i)=>{
        const up=m.open.includes(i),out=m.removed.includes(i);
        el.disabled=busy||!yours||up||out;
        el.classList.toggle('up',up||out);
        el.setAttribute('aria-hidden',String(out));
        el.classList.toggle('gone',out);
        el.setAttribute('aria-label','Carta '+(i+1)+(out?', retirada':up?', '+symbols[deck[i]]:', virada para baixo'));
        const inner=el.firstElementChild;
        if(up&&!inner.querySelector('.face'))inner.insertAdjacentHTML('beforeend',face(deck[i]));
      });
    }
    function next(){
      const grade=matchGrade(m);
      if(grade){
        const summary=solo?'11 pares · '+m.misses+(m.misses===1?' erro':' erros'):('Você '+m.you+' × '+m.bot+' Bot · '+levels[m.level].label);
        complete(grade,summary);
        return;
      }
      if(m.open.length===2){
        const hit=deck[m.open[0]]===deck[m.open[1]];
        busy=true;update();
        say(hit?(m.turn==='you'?'Você fez um par!':'Par do bot!'):'Cartas diferentes');
        after(hit?460:860,()=>{
          if(hit){
            sound('pair');
            for(const i of m.open)burst(buttons[i],6);
          }else sound('returnCards');
          collect(m,deck);
          persist();update();
          after(hit?330:280,next);
        });
        return;
      }
      busy=m.turn==='bot';
      say(busy?'O bot está pensando…':m.open.length?'Vire mais uma carta':solo?'Encontre os 11 pares':'Sua vez · Vire duas cartas');
      update();
      if(busy)after(m.open.length?720:940,()=>{
        const rng=random(r.seed^Math.imul(r.round+1,0x157bd)^Math.imul(m.flips+1,0x37739));
        flip(botChoice(m,rng),'bot');
      });
    }
    function flip(i,actor='you'){
      if((busy&&actor==='you')||!reveal(m,deck,i,actor))return;
      sound(actor==='you'?'flip':'botFlip');
      persist();next();
    }
    if(fresh&&!reduced){
      update();
      const bounds=$('.cards').getBoundingClientRect();
      const offsets=buttons.map(el=>{
        const b=el.getBoundingClientRect();
        return [bounds.x+(bounds.width-b.width)/2-b.x,bounds.y+(bounds.height-b.height)/2-b.y];
      });
      buttons.forEach((el,i)=>{
        const [x,y]=offsets[i];
        const start=i*51;
        el.animate([
          {transform:'translate('+x+'px,'+y+'px) rotate('+(i%5-2)+'deg) scale(.91)'},
          {transform:'translate('+(-x*.035)+'px,'+(-y*.035)+'px) rotate(var(--tilt)) scale(1.04)',offset:.79},
          {transform:'rotate(var(--tilt))'}
        ],{duration:395,delay:start,easing:'cubic-bezier(.24,.64,.34,1)',fill:'backwards'});
        after(start,()=>sound('deal'));
      });
      after(395+51*(buttons.length-1),next);
    }else next();
    return {cancel,flip};
  }

  const {answer}=board;
  const p=r.puzzle??={...newPuzzle(),answer};
  const rows=[...app.querySelectorAll('.guess')];
  let busy=false;
  function prompt(){
    const clue=p.hint===null?'':' · '+(p.hint+1)+'ª letra '+normalize(answer)[p.hint];
    say('Tentativa '+(p.rows.length+1)+' de 6'+clue);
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
    rows.forEach((row,j)=>{
      const word=p.rows[j],current=j===p.rows.length;
      row.classList.toggle('current',current);
      const colors=word&&marks(answer,word);
      [...row.children].forEach((tile,i)=>{
        const l=word?word[i]:current?p.draft[i]||'':'';
        tile.textContent=l;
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
      complete(grade,answer+' · '+p.rows.length+'/6'+(p.hint!==null?' com dica':''));
      return;
    }
    busy=false;paint();prompt();
  }
  function type(key){
    if(busy)return;
    const row=rows[p.rows.length];
    if(key==='Enter'){
      const error=submit(p);
      if(error){
        say(error);sound('invalid');
        if(!reduced)row.animate([0,-5,5,-3,3,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:265});
        return;
      }
      busy=true;
      for(const button of app.querySelectorAll('[data-type]'))button.disabled=true;
      persist();sound('confirmWord');
      const colors=marks(answer,p.rows.at(-1));
      [...row.children].forEach((tile,i)=>{
        if(!reduced)tile.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(90deg)'},{transform:'rotateX(0deg)'}],
          {duration:300,delay:85*i});
        after(reduced?0:150+85*i,()=>{tile.dataset.mark=colors[i];if(!reduced)sound('letter'+colors[i])});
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
