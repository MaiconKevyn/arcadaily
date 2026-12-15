import {cells} from './engine.js';
import {random,shuffled} from './puzzles.js';
import {answers,isWord,normalize} from './words-pt-BR.js';

export const levels={
  easy:{label:'Fácil',capacity:6,recall:.65},
  medium:{label:'Médio',capacity:9,recall:.78},
  hard:{label:'Difícil',capacity:24,recall:1},
  solo:{label:'Sozinho',capacity:0,recall:0},
  local:{label:'2 Jogadores',capacity:0,recall:0}
};
export const tableSizes={
  small:{label:'12 cartas',cards:12,pairs:6,maxMisses:7},
  medium:{label:'16 cartas',cards:16,pairs:8,maxMisses:9},
  classic:{label:'22 cartas',cards:22,pairs:11,maxMisses:11},
  large:{label:'24 cartas',cards:24,pairs:12,maxMisses:13}
};
export const cardCount=22;
export const maxMisses=11;
export const decks={
  solar:{label:'Clube Solar',names:['Sol','Lua','Estrela','Coração','Raio','Flor','Gota','Nuvem','Folha','Cerejas','Diamante','Concha']},
  fruits:{label:'Frutas',names:['Cereja','Limão','Melancia','Abacaxi','Morango','Uva','Laranja','Pêssego','Kiwi','Maçã','Coco','Banana']},
  ocean:{label:'Oceano',names:['Peixe','Polvo','Baleia','Tartaruga','Estrela-mar','Caranguejo','Âncora','Concha','Coral','Golfinho','Medusa','Pérola']},
  cosmos:{label:'Cosmos',names:['Foguete','Planeta','Cometa','Estrela','Lua','Sol','Satélite','Órbita','Cristal','Meteoro','Disco','Galáxia']}
};
export const deckIds=Object.keys(decks);
export const symbols=decks.solar.names.slice(0,11);
export function deal(seed,round,pairs=11){
  const faces=cells(pairs);
  return shuffled([...faces,...faces],random(seed^Math.imul(round+1,0x23db341)));
}
export function newMatch(level,sizeKey='classic'){
  const spec=tableSizes[sizeKey]||tableSizes.classic;
  return {level,sizeKey,cards:spec.cards,pairs:spec.pairs,maxMisses:spec.maxMisses,
    open:[],removed:[],seen:[],turn:'you',you:0,bot:0,misses:0,flips:0,streak:0,bestStreak:0,livePoints:0};
}
// The bot receives only public information. Newly observed faces displace older ones.
// Its random stream is independent of the shuffle and reproducible after a pause.
export function botChoice({open,seen,removed,level,cards=cardCount},rng){
  const options=cells(cards).filter(i=>!open.includes(i)&&!removed.includes(i));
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
  const totalCards=m.cards||deck.length||cardCount;
  if(actor!==m.turn||m.open.length>=2||m.open.includes(i)||m.removed.includes(i)||
    !Number.isInteger(i)||i<0||i>=totalCards)return false;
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
    if(m.turn==='you'){
      m.streak=(m.streak||0)+1;
      m.bestStreak=Math.max(m.bestStreak||0,m.streak);
      m.livePoints=(m.livePoints||0)+10*Math.min(4,m.streak);
    }
  }else{
    if(m.turn==='you'){
      m.misses++;
      m.streak=0;
    }
    if(m.level!=='solo')m.turn=m.turn==='you'?'bot':'you';
  }
  m.open=[];
  return hit;
}
export function matchGrade(m){
  const totalCards=m.cards||cardCount;
  const pairs=m.pairs||totalCards/2;
  const limit=m.maxMisses??maxMisses;
  if(m.removed.length!==totalCards)return;
  if(m.level==='solo'){
    const pCut=Math.max(2,Math.floor(pairs*.46));
    const gCut=Math.max(pCut+1,Math.floor(pairs*.73));
    return m.misses>limit?'miss':m.misses<=pCut?'perfect':m.misses<=gCut?'great':'good';
  }
  if(m.level==='local'){
    return m.you===m.bot?'good':Math.abs(m.you-m.bot)>=Math.ceil(pairs*.4)?'perfect':'great';
  }
  if(m.you<m.bot)return 'miss';
  if(m.you===m.bot)return 'good';
  return m.you>=Math.ceil(pairs*.8)?'perfect':m.you>=Math.ceil(pairs*.62)?'great':'good';
}

const rotation=shuffled(answers,random(0xaaaa301));
const accentMap=new Map(answers.map(w=>[normalize(w),w]));
export function displayWord(word,answer){
  const norm=normalize(word);
  if(answer&&norm===normalize(answer))return answer;
  return accentMap.get(norm)||word;
}
export function answerFor({seed,round,mode='daily'}){
  const n=rotation.length;
  if(mode==='daily')return rotation[((seed+round)%n+n)%n];
  // Separate deterministic sequence for non-daily modes so Endless never spoils upcoming Daily words.
  const rng=random((seed^0x5f3759df)+Math.imul(round+1,0x9e3779b1));
  const idx=Math.floor(rng()*n);
  return answers[idx];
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
export function validateHardMode(puzzle,answer,guess){
  if(!puzzle.hard||!puzzle.rows.length)return;
  const word=normalize(guess);
  const requiredPos=new Map();
  const minCount={};
  for(const prev of puzzle.rows){
    const m=marks(answer,prev);
    const rowCounts={};
    for(let i=0;i<5;i++){
      if(m[i]===2)requiredPos.set(i,prev[i]);
      if(m[i]>0)rowCounts[prev[i]]=(rowCounts[prev[i]]||0)+1;
    }
    for(const [ch,cnt] of Object.entries(rowCounts)){
      minCount[ch]=Math.max(minCount[ch]||0,cnt);
    }
  }
  for(const [pos,ch] of requiredPos){
    if(word[pos]!==ch)return 'Modo difícil: '+(pos+1)+'ª letra deve ser '+ch;
  }
  for(const [ch,cnt] of Object.entries(minCount)){
    const have=[...word].filter(c=>c===ch).length;
    if(have<cnt)return 'Modo difícil: precisa conter '+ch;
  }
}
export const maxGuesses=6;
export const newPuzzle=(hard=false)=>({rows:[],draft:'',hint:null,hard:!!hard});
export function submit(puzzle,answer){
  const word=normalize(puzzle.draft);
  if(word.length!==5)return 'Digite cinco letras';
  if(!isWord(word))return 'Palavra fora da lista';
  if(puzzle.rows.includes(word))return 'Você já tentou essa';
  if(puzzle.hard&&answer){
    const hardErr=validateHardMode(puzzle,answer,word);
    if(hardErr)return hardErr;
  }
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
