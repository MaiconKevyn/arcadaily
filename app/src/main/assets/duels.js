import {cells} from './engine.js';
import {random,shuffled} from './puzzles.js';
import {answers,isWord,normalize} from './words-pt-BR.js';

export const levels={
  easy:{label:'Fácil',capacity:6,recall:.65},
  medium:{label:'Médio',capacity:9,recall:.78},
  hard:{label:'Difícil',capacity:22,recall:1},
  solo:{label:'Sozinho',capacity:0,recall:0}
};
export const cardCount=22;
export const maxMisses=11;
export const symbols=['Sol','Lua','Estrela','Coração','Raio','Flor','Gota','Nuvem','Folha','Cerejas','Diamante'];
export function deal(seed,round){
  const faces=cells(symbols.length);
  return shuffled([...faces,...faces],random(seed^Math.imul(round+1,0x23db341)));
}
export function newMatch(level){
  return {level,open:[],removed:[],seen:[],turn:'you',you:0,bot:0,misses:0,flips:0};
}
// The bot receives only public information. Newly observed faces displace older ones.
// Its random stream is independent of the shuffle and reproducible after a pause.
export function botChoice({open,seen,removed,level},rng){
  const options=cells(cardCount).filter(i=>!open.includes(i)&&!removed.includes(i));
  const choose=a=>a[Math.floor(rng()*a.length)];
  const memory=new Map(seen);
  const known=options.filter(i=>memory.has(i));
  if(rng()<levels[level].recall){
    const pair=known.find(i=>open.length?memory.get(i)===memory.get(open[0]):
      known.some(j=>j!==i&&memory.get(i)===memory.get(j)));
    if(pair!==undefined)return pair;
    const hidden=options.filter(i=>!memory.has(i));
    if(hidden.length)return choose(hidden);
  }
  return choose(options);
}
export function reveal(m,deck,i,actor){
  if(actor!==m.turn||m.open.length>=2||m.open.includes(i)||m.removed.includes(i)||
    !Number.isInteger(i)||i<0||i>=cardCount)return false;
  m.open.push(i);
  m.flips++;
  const {capacity}=levels[m.level];
  if(capacity)m.seen=[...m.seen.filter(([pos])=>pos!==i),[i,deck[i]]].slice(-capacity);
  return true;
}
export function collect(m,deck){
  if(m.open.length!==2)return;
  const [a,b]=m.open;
  const hit=deck[a]===deck[b];
  if(hit){
    m[m.turn]++;
    m.removed.push(a,b);
    m.seen=m.seen.filter(([i])=>i!==a&&i!==b);
  }else{
    if(m.turn==='you')m.misses++;
    if(m.level!=='solo')m.turn=m.turn==='you'?'bot':'you';
  }
  m.open=[];
  return hit;
}
export function matchGrade(m){
  if(m.removed.length!==cardCount)return;
  if(m.level==='solo')return m.misses>maxMisses?'miss':m.misses<=5?'perfect':m.misses<=8?'great':'good';
  if(m.you<m.bot)return 'miss';
  return m.you>=9?'perfect':m.you>=7?'great':'good';
}

const rotation=shuffled(answers,random(0xaaaa301));
export function answerFor({seed,round}){
  const n=rotation.length;
  return rotation[((seed+round)%n+n)%n];
}
// Reserve exact matches first. Each other occurrence may only be spent once.
export function marks(answer,guess){
  const remaining=[...normalize(answer)];
  const letters=[...normalize(guess)];
  const result=letters.map((letter,i)=>{
    if(remaining[i]!==letter)return 0;
    remaining[i]=null;
    return 2;
  });
  letters.forEach((letter,i)=>{
    if(result[i])return;
    const j=remaining.indexOf(letter);
    if(j!==-1){result[i]=1;remaining[j]=null}
  });
  return result;
}
export function keyboard(answer,rows){
  const best={};
  for(const word of rows)marks(answer,word).forEach((value,i)=>{
    const key=word[i];
    best[key]=Math.max(best[key]??-1,value);
  });
  return best;
}
export const maxGuesses=6;
export const newPuzzle=()=>({rows:[],draft:'',hint:null});
export function submit(puzzle){
  const word=normalize(puzzle.draft);
  if(word.length!==5)return 'Digite cinco letras';
  if(!isWord(word))return 'Palavra fora da lista';
  if(puzzle.rows.includes(word))return 'Você já tentou essa';
  puzzle.rows.push(word);
  puzzle.draft='';
}
export function wordGrade(puzzle,answer){
  const n=puzzle.rows.length;
  if(puzzle.rows[n-1]===normalize(answer)){
    return puzzle.hint!==null?'good':n<=3?'perfect':n<=5?'great':'good';
  }
  if(n>=maxGuesses)return 'miss';
}
export function hintPosition(puzzle,answer){
  const target=normalize(answer);
  return cells(5).find(i=>!puzzle.rows.some(row=>row[i]===target[i]));
}
