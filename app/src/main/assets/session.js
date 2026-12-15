import {levels,marks} from './duels.js';
import {dayNumber,record,countBits,editionNumber,titles,dayProgress} from './engine.js';
import {circuits,stage} from './difficulty.js';

export const rules={hearts:3,comboEvery:3,maxMultiplier:4,
  points:{good:60,great:80,perfect:100,miss:0},levelStep:5,bonusCap:100,
  stars:{Echo:5,Solo:6,Pulse:9,Mosaic:2,Prism:2,Memória:1,Palavra:1}};
export const modeNames={endless:'Infinito',daily:'Desafio do dia',practice:'Treino livre'};
export const labels={good:'Bom',great:'Ótimo',perfect:'Perfeito!',miss:'Quase!'};
export const emptyStats=()=>({best:0,level:0,combo:0,rounds:0,hits:0,perfect:0,plays:0});
export function statsFor(state,game,preset='classic'){
  const base=state.stats?.[game]||emptyStats();
  if(!preset||preset==='classic')return base;
  return base.byPreset?.[preset]||emptyStats();
}
function ensureStats(state,game,preset='classic'){
  const base=state.stats[game]??=emptyStats();
  if(!preset||preset==='classic')return base;
  base.byPreset??={};
  return base.byPreset[preset]??=emptyStats();
}
export function createRun(game,mode,key,seed,previous=0,opts={}){
  const daily=mode==='daily';
  const cleanOpts=opts&&Object.keys(opts).length?{...opts}:undefined;
  return {game,key,practice:!daily,seed:daily?dayNumber(key):seed,round:0,hits:[],grades:[],picks:[],placed:[],moves:0,mode,level:1,lives:rules.hearts,
    points:0,combo:0,peak:0,clears:0,perfect:0,previous,assists:0,remaining:null,correct:0,attempts:0,...(cleanOpts?{opts:cleanOpts}:{})};
}
// A pending v0.1.1 daily must retain its original board, picks and scoring contract.
export function recover(old){
  if(old.mode)return {grades:[],...old};
  return {...createRun(old.game,'daily',old.key),...old,legacy:true,level:old.round+1};
}
export const total=r=>r.legacy?({Echo:3,Solo:5,Prism:1,Mosaic:1,Pulse:10})[r.game]:circuits[r.game].length;
export function prepare(run){
  const b=stage(run);
  if(run.game==='Prism'){
    run.bits??=b.start;
    b.goal??=countBits(b.start^b.solution);
  }
  if(run.game==='Mosaic')b.goal??=b.shapes.length;
  return b;
}
export const multiplier=combo=>1+Math.min(rules.maxMultiplier-1,Math.floor(combo/rules.comboEvery));
export const accuracy=(hits,attempts)=>attempts?Math.round(100*hits/attempts):0;
export function puzzleGrade(run,b){
  if(run.assists>0)return 'good';
  // Undoing an incorrect binary mirror orientation costs two turns.
  const correction=run.game==='Prism'?2:1;
  return run.moves===b.goal?'perfect':run.moves<=b.goal+correction?'great':'good';
}
export function nextGoal(stats,points){
  if(!stats.best)return 'Acerte o primeiro desafio';
  if(points<stats.best&&stats.best-points<=250)return 'Supere '+stats.best+' pts';
  return 'Próxima meta · '+(Math.floor(points/250)+1)*250+' pts';
}
export function settle(state,r,grade,correct=Number(grade!=='miss'),attempts=1){
  const hit=grade!=='miss',perfect=grade==='perfect',endless=r.mode==='endless';
  const preset=r.mode==='daily'?'classic':(r.opts?.preset||'classic');
  r.combo=hit?r.combo+1:0;
  r.peak=Math.max(r.combo,r.peak);
  r.correct+=correct;r.attempts+=attempts;
  if(hit)r.clears++;
  if(perfect)r.perfect++;
  if(endless&&!hit)r.lives--;
  const mult=multiplier(r.combo);
  const bonus=Math.min(rules.bonusCap,(r.level-1)*rules.levelStep);
  const gain=hit?(rules.points[grade]+bonus)*mult:0;
  r.points+=gain;
  let recordBeaten=false;
  if(endless&&r.opponent!=='local'){
    const s=ensureStats(state,r.game,preset);
    recordBeaten=r.points>s.best&&s.best===r.previous;
    s.best=Math.max(s.best,r.points);
    s.level=Math.max(s.level,r.level+Number(hit));
    s.combo=Math.max(s.combo,r.combo);
    s.hits+=Number(hit);s.rounds++;s.perfect+=Number(perfect);
    if(!r.lives)s.plays++;
  } else if(!endless){
    r.hits.push(r.legacy?correct:Number(hit));
    r.grades??=[];
    r.grades.push(grade);
  }
  if(r.game==='Palavra'&&hit&&r.mode!=='practice'&&r.puzzle?.rows?.length){
    const s=ensureStats(state,'Palavra','classic');
    s.dist??=[0,0,0,0,0,0];
    const idx=Math.min(5,Math.max(0,r.puzzle.rows.length-1));
    s.dist[idx]=(s.dist[idx]||0)+1;
  }
  r.round++;
  const done=endless?r.lives<=0:r.round>=total(r);
  if(!done){
    r.level=endless?r.level+Number(hit):r.legacy?r.round+1:circuits[r.game][r.round];
    r.placed=[];r.picks=[];r.moves=0;r.assists=0;r.remaining=null;r.recallMs=0;
    delete r.bits;
    delete r.match;
    delete r.puzzle;
  }
  return {gain,grade,mult,done,recordBeaten,comboUp:hit&&r.combo%rules.comboEvery===0};
}
export function finishRun(state,r){
  if(r.legacy)return record(state.history,r);
  if(r.mode==='endless')return {best:r.opponent!=='local'&&r.points>r.previous,score:r.points};
  const puzzle=['Prism','Mosaic'].includes(r.game);
  const score=puzzle?r.perfect:r.clears,goal=rules.stars[r.game];
  const result={score,goal,star:score>=goal,max:total(r),points:r.points,puzzle};
  if(r.grades?.length)result.grades=[...r.grades];
  if(r.match){
    const pairs=r.match.pairs||11;
    result.summary=r.match.level==='solo'?r.match.misses+(r.match.misses===1?' erro':' erros'):
      r.match.level==='local'?'J1 '+r.match.you+' × '+r.match.bot+' J2':
      r.match.you+' × '+r.match.bot+' · '+levels[r.match.level].label;
    result.pairs=pairs;
  }
  if(r.puzzle){
    result.summary=(score?r.puzzle.rows.length+'/6':'—/6')+(r.puzzle.hard?' ★':'')+' · '+r.puzzle.answer;
    result.grid=r.puzzle.rows.map(w=>marks(r.puzzle.answer,w));
    if(r.puzzle.hard)result.hard=true;
  }
  if(r.mode==='daily'){
    const log=state.history[r.key]??={},prev=log[r.game];
    if(!prev||(!prev.star&&result.star)||(prev.star===result.star&&
      (prev.points==null||score>prev.score||(score===prev.score&&r.points>prev.points))))log[r.game]=result;
  }
  return result;
}
export function nextDailyGame(history,key,current){
  const done=history?.[key]||{};
  const idx=titles.indexOf(current);
  const order=idx>=0?[...titles.slice(idx+1),...titles.slice(0,idx)]:titles;
  return order.find(g=>!done[g])||null;
}
const gradeEmoji={perfect:'🟨',great:'🟩',good:'🟩',miss:'⬜'};
const wordEmoji=['⬛','🟨','🟩'];
export function shareText(game,entry,key,streakCount=0){
  const ed=editionNumber(key);
  const star=entry?.star?'⭐':'✅';
  const head='☀️ Arcadaily #'+ed+' · '+game+' '+star;
  if(game==='Palavra'&&entry?.grid?.length){
    const tries=(entry.score?entry.grid.length:'X')+'/6'+(entry.hard?' (Difícil)':'');
    const lines=entry.grid.map(row=>row.map(m=>wordEmoji[m]).join('')).join('\n');
    return head+' '+tries+'\n'+lines+(streakCount>1?'\n🔥 '+streakCount+' dias':'');
  }
  if(entry?.grades?.length){
    const row=entry.grades.map(g=>gradeEmoji[g]||'⬜').join('');
    return head+' ('+entry.score+'/'+entry.max+')\n'+row+(streakCount>1?'\n🔥 '+streakCount+' dias':'');
  }
  const detail=entry?.summary||((entry?.score??0)+'/'+(entry?.max??1));
  return head+' · '+detail+(streakCount>1?'\n🔥 '+streakCount+' dias':'');
}
export function dailyShareText(history,key,streakCount=0){
  const ed=editionNumber(key);
  const p=dayProgress(history,key);
  const day=history?.[key]||{};
  const icons=titles.map(g=>day[g]?(day[g].star?'⭐':'✅'):'⬜').join('');
  const badge=p.perfect?' · Dia Perfeito!':p.complete?' · Completo!':'';
  return '☀️ Arcadaily #'+ed+' · '+p.done+'/'+p.total+' ('+p.stars+'★)'+badge+'\n'+icons+
    (streakCount>0?'\n🔥 '+streakCount+(streakCount===1?' dia':' dias'):'');
}
