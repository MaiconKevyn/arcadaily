import test from 'node:test';
import assert from 'node:assert/strict';
import {banks} from '../app/src/main/assets/banks.js';
import {cells,dayNumber,trace,uniqueIndex,countBits,titles,originalTitles,start} from '../app/src/main/assets/engine.js';
import {stage,circuits,difficulty,precision} from '../app/src/main/assets/difficulty.js';
import {solutions} from '../app/src/main/assets/puzzles.js';
import {createRun,settle,finishRun,prepare,recover,multiplier,puzzleGrade} from '../app/src/main/assets/session.js';
const key='2026-12-14';
const fresh=()=>({stats:{},history:{}});
test('Mosaic and Prism banks have exactly one solution, even with two stars',()=>{
  for(const spec of [...banks.five,...banks.six])assert.equal(solutions(spec).length,1);
  for(const p of banks.light){
    assert.notEqual(p.star,p.second);
    assert.ok(!p.mirrors.includes(p.star)&&!p.mirrors.includes(p.second));
    assert.deepEqual(cells(1<<p.mirrors.length).filter(bits=>trace(p,bits).won),[p.solution]);
  }
});
test('730 daily circuits per game, reproducible and solvable at every stage',()=>{
 let checked=0;
 for(const game of titles)for(let day=-365;day<365;day++){
   const state=fresh(),d=new Date(Date.UTC(2027,0,1+day)).toISOString().slice(0,10);
   const r=createRun(game,'daily',d,124);
   assert.equal(r.seed,day);
   for(const [index,n] of circuits[game].entries()){
     assert.equal(r.level,n);assert.equal(r.round,index);
     const b=prepare(r);
     assert.deepEqual(stage({...r,seed:dayNumber(d)}),b);
     if(game==='Echo')assert.equal(new Set(b.row).size,b.count);
     if(game==='Solo')assert.ok(uniqueIndex(b.row)>=0);
     if(game==='Mosaic')assert.equal(solutions(b).length,1);
     if(game==='Prism'){
       assert.equal(r.bits,b.start);
       assert.equal(trace(b,r.bits).won,false);
       assert.ok(trace(b,b.solution).won);
       assert.equal(countBits(b.solution^b.start),b.goal);
     }
     if(game==='Pulse')assert.equal(precision(b,b.ms*(b.left+b.width/2)/100).grade,'perfect');
     assert.equal(settle(state,r,'perfect').done,index===circuits[game].length-1);
     checked++;
   }
   const result=finishRun(state,r);
   assert.ok(result.star&&result.score===circuits[game].length);
   assert.deepEqual(state.stats,{});
 }
 console.log('Daily stages checked:',checked);
});
test('Endless: 100 seeds × 50 levels in each game including even Solo sizes',()=>{
  for(let seed=0;seed<100;seed++){
    for(let n=1;n<=50;n++){
      const board=game=>stage({game,seed,level:n,round:n-1});
      const a=board('Echo');
      assert.equal(a.row.length,new Set(a.row).size);
      assert.ok(a.row.every(x=>x>=0&&x<a.size**2));
      assert.ok(a.size<=7&&a.count<=12&&a.ms>=1650);
      const b=board('Solo');
      assert.equal(b.row.length,b.size**2);
      const counts=new Set(b.row);
      assert.ok(b.row.every(id=>id>=0&&id<20));
      const reps=[...counts].map(id=>b.row.filter(x=>id===x).length);
      assert.equal(reps.filter(i=>i===1).length,1);
      assert.equal(reps.filter(i=>i===3).length,b.size%2===0?1:0);
      assert.ok(reps.every(i=>i<=3));
      assert.ok(b.ms>=b.row.length*190);
      const p=board('Pulse'),window=p.width*p.ms/100;
      assert.ok(p.left>=0&&p.left+p.width<=100&&window>=107);
      for(const [rel,grade] of [[0,'perfect'],[.3,'great'],[.7,'good'],[1,'good'],[1.01,'miss']]){
        for(const side of [-1,1])assert.equal(precision(p,p.ms*p.left/100+window*(1+side*rel)/2).grade,grade);
      }
      const m=board('Mosaic'),l=board('Prism');
      assert.equal(solutions(m).length,1);
      assert.ok(m.limit>=m.shapes.length);
      assert.equal(countBits(l.start^l.solution),l.goal);
      assert.ok(l.goal<l.count&&l.limit>=l.goal);
      assert.ok(!trace(l,l.start).won&&trace(l,l.solution).won);
    }
  }
});
test('Curves and precision windows: shrink first, add speed only after level 9',()=>{
  const echo=[],solo=[];
  for(let level=1;level<=60;level++){
    const a=difficulty('Echo',level),b=difficulty('Solo',level),p=difficulty('Pulse',level);
    echo.push(a.size);solo.push(b.size);
    if(level<=9)assert.equal(p.ms,1600);
    if(level>1){
      const prev=difficulty('Pulse',level-1);
      assert.ok(p.width<prev.width&&p.ms<=prev.ms);
      assert.ok(a.ms<=difficulty('Echo',level-1).ms);
      assert.ok(b.ms/b.size**2<difficulty('Solo',level-1).ms/difficulty('Solo',level-1).size**2);
    }
  }
  assert.deepEqual([...new Set(echo)],[4,5,6,7]);
  assert.deepEqual([...new Set(solo)],[3,4,5,6]);
});
test('Shared scoring, combo cap and reset, three lives, record and retry isolation',()=>{
  for(const game of titles){
    const state=fresh(),r=createRun(game,'endless',key,77);
    for(let i=0;i<18;i++){
      const {gain,mult,done}=settle(state,r,'perfect');
      assert.equal(mult,Math.min(4,1+Math.floor((i+1)/3)));
      assert.equal(gain,(100+i*5)*mult);assert.equal(done,false);
    }
    assert.equal(multiplier(999),4);
    const best=r.points;
    assert.equal(state.stats[game].best,best);
    for(let i=1;i<=3;i++){
      assert.equal(settle(state,r,'miss').done,i===3);
      assert.equal(r.combo,0);assert.equal(r.lives,3-i);assert.equal(r.level,19);
    }
    assert.ok(finishRun(state,r).best);
    const retry=createRun(game,'endless',key,78,best);
    settle(state,retry,'good');
    assert.equal(retry.points,60);assert.equal(state.stats[game].best,best);
    assert.equal(state.stats[game].plays,1);assert.deepEqual(state.history,{});
    const training=createRun(game,'practice',key,56);
    const before=JSON.stringify(state);
    for(const level of circuits[game])settle(state,training,'perfect');
    finishRun(state,training);assert.equal(JSON.stringify(state),before);
  }
  assert.equal(puzzleGrade({moves:4,assists:1},{goal:4}),'good');
  for(const [game,extra] of [['Prism',2],['Mosaic',1]]){
    const grade=(moves)=>puzzleGrade({game,moves,assists:0},{goal:4});
    assert.equal(grade(4),'perfect');
    assert.equal(grade(4+extra),'great');
    assert.equal(grade(4+2*extra),'good');
  }
});
test('Recovery maintains the previous daily identity, state and best score',()=>{
 const state=fresh();
 for(const game of originalTitles){
   const old=start(game,key);
   if(game==='Echo')old.picks=[2];
   const upgraded=recover(old);
   assert.ok(upgraded.legacy);
   const b=prepare(upgraded);
   if(game==='Echo')assert.deepEqual(upgraded.picks,[2]);
   if(game==='Prism')assert.ok(trace(b,b.solution).won);
   assert.deepEqual(recover(upgraded),upgraded);
 }
 const r=recover(start('Solo',key));r.hits=[1,1,1,1,1];
 finishRun(state,r);
 const worse=createRun('Solo','daily',key,1);
 finishRun(state,worse);
 assert.equal(state.history[key].Solo.score,5);
});
