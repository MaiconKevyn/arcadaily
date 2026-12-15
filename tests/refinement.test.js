import test from 'node:test';
import assert from 'node:assert/strict';
import {trace,editionNumber,featuredGame,dayProgress,bestStreak,titles} from '../app/src/main/assets/engine.js';
import {difficulty,stage,precision,presets,soloThemes} from '../app/src/main/assets/difficulty.js';
import {answerFor,validateHardMode,newPuzzle,submit,displayWord,decks,tableSizes,newMatch,deal,reveal,collect,matchGrade} from '../app/src/main/assets/duels.js';
import {createRun,settle,finishRun,statsFor,nextDailyGame,shareText,dailyShareText} from '../app/src/main/assets/session.js';
import {banks} from '../app/src/main/assets/banks.js';

test('Prism trace preserves second star state even when entering a mirror cycle',()=>{
  // Build a board where the beam passes through second star and then enters a 4-mirror square loop.
  const loopBoard={
    row:1,
    mirrors:[6,8,16,18], // (1,1), (3,1), (1,3), (3,3)
    star:2,
    second:5, // (0,1) before first mirror
    exit:[5,0]
  };
  // Mirrors at (1,1):\, (3,1):/, (3,3):\, (1,3):/ -> 1,0,1,0? Let's trace bits=0b0101 or check loop directly.
  // Entering (1,1) going right (1,0): bit=1 -> (0,1) down. At (1,3) going down: bit=0 -> (-1,0) left (exits).
  // Try bit 0 at (1,1) -> up, exits. Let's make a true 4-mirror loop:
  // Start row 1 going right -> hits (1,1) going down (bit=1: [dy,dx]=[0,1]).
  // Hits (1,3) going right (bit=1: [dy,dx]=[1,0]).
  // Hits (3,3) going up (bit=0: [-dy,-dx]=[0,-1]).
  // Hits (3,1) going left (bit=0: [-dy,-dx]=[-1,0]).
  // Returns to (1,1) going left -> bit=1 -> up -> exits. For a closed cycle, enter at (2,1) or put second at (0,1) and loop among (1,1)-(3,1)-(3,3)-(1,3) via 3 bounces:
  const p={row:0,mirrors:[1,11,13,3],star:24,second:0,exit:[5,4]};
  // Enter row 0 going right -> hits second at (0,0) -> hits mirror 0 at (1,0) going down (bit0=1) ->
  // hits mirror 1 at (1,2) going right (bit1=1) -> hits mirror 2 at (3,2) going up (bit2=0) ->
  // hits mirror 3 at (3,0) going left (bit3=0) -> hits mirror 0 at (1,0) going down (bit0=1) -> CYCLE!
  const res=trace(p,0b0011);
  assert.equal(res.won,false);
  assert.equal(res.second,true);
});

test('Palavra Endless does not walk the sequential Daily rotation and supports Hard Mode + accents',()=>{
  const dailySeq=[0,1,2,3,4,5].map(r=>answerFor({seed:10,round:r,mode:'daily'}));
  const endlessSeq=[0,1,2,3,4,5].map(r=>answerFor({seed:10,round:r,mode:'endless'}));
  assert.notDeepEqual(endlessSeq,dailySeq);
  assert.equal(displayWord('LIMAO','LIMÃO'),'LIMÃO');
  assert.equal(displayWord('PRACA','PRAÇA'),'PRAÇA');
  const p=newPuzzle(true);
  p.draft='PRATO';
  assert.equal(submit(p,'PRAIA'),undefined);
  // PRATO vs PRAIA -> P(2), R(2), A(2), T(0), O(0). Next guess must start with PRA.
  p.draft='SABER';
  const err=submit(p,'PRAIA');
  assert.ok(err&&err.includes('Modo difícil'));
  assert.equal(p.rows.length,1);
  p.draft='PRATA';
  assert.equal(submit(p,'PRAIA'),undefined);
  assert.equal(p.rows.length,2);
  assert.equal(validateHardMode(p,'PRAIA','PRAIA'),undefined);
});

test('Difficulty presets scale Relaxed < Classic < Master across all 5 curve games',()=>{
  for(const game of ['Echo','Solo','Pulse','Mosaic','Prism']){
    const r=difficulty(game,1,'relaxed');
    const c=difficulty(game,1,'classic');
    const m=difficulty(game,1,'master');
    assert.ok(r&&c&&m);
    if(game==='Echo'||game==='Solo'){
      assert.ok(r.ms>c.ms&&c.ms>m.ms,game+' ms ordering');
    }
    if(game==='Pulse'){
      assert.ok(r.width>c.width&&c.width>m.width);
      assert.equal(m.reverseEligible,true);
    }
    if(game==='Mosaic'||game==='Prism'){
      assert.ok(r.limit>=c.limit&&m.count>=c.count);
    }
  }
  const rev={ms:1500,left:20,width:20,reverse:true};
  // Reverse center is at 100 - (20+10) = 70% of 1500 = 1050ms.
  assert.equal(precision(rev,1050).grade,'perfect');
  assert.equal(precision(rev,450).grade,'miss');
  assert.equal(Object.keys(presets).length,3);
  assert.equal(Object.keys(soloThemes).length,3);
});

test('Memória supports 4 decks, 4 sizes, live streak scoring, ties and 2-player local mode',()=>{
  assert.equal(Object.keys(decks).length,4);
  for(const d of Object.values(decks))assert.equal(d.names.length,12);
  for(const [sizeKey,spec] of Object.entries(tableSizes)){
    const deck=deal(99,0,spec.pairs);
    assert.equal(deck.length,spec.cards);
    const m=newMatch('medium',sizeKey);
    assert.equal(m.cards,spec.cards);
    // Find two consecutive pairs to verify live streak & points.
    const seenFaces=[...new Set(deck)].slice(0,2);
    for(const f of seenFaces){
      assert.ok(reveal(m,deck,deck.indexOf(f),'you'));
      assert.ok(reveal(m,deck,deck.lastIndexOf(f),'you'));
      assert.equal(collect(m,deck),true);
    }
    assert.equal(m.streak,2);
    assert.equal(m.livePoints,30);
  }
  // Tie on 16-card table (8 pairs -> 4x4) is an honourable 'good' grade.
  const tie=newMatch('medium','medium');
  tie.removed=Array.from({length:16},(_,i)=>i);
  tie.you=4;tie.bot=4;
  assert.equal(matchGrade(tie),'good');
  const loc=newMatch('local','small');
  loc.removed=Array.from({length:12},(_,i)=>i);
  loc.you=3;loc.bot=3;
  assert.equal(matchGrade(loc),'good');
});

test('Daily edition, progress, calendar streak, preset stats isolation, and spoiler-free sharing',()=>{
  assert.equal(editionNumber('2026-12-14'),1);
  assert.equal(editionNumber('2026-12-15'),2);
  assert.ok(titles.includes(featuredGame('2026-12-15')));
  const state={stats:{},history:{}};
  // Classic vs Master stats stay cleanly isolated.
  const rClassic=createRun('Solo','endless','2026-12-15',11,0,{preset:'classic'});
  settle(state,rClassic,'perfect');
  const rMaster=createRun('Solo','endless','2026-12-15',12,0,{preset:'master'});
  settle(state,rMaster,'great');
  assert.equal(statsFor(state,'Solo','classic').best,100);
  assert.equal(statsFor(state,'Solo','master').best,80);
  // Daily sharing & nextDailyGame.
  state.history['2026-12-14']={Echo:{score:6,max:6,star:true,points:1200}};
  state.history['2026-12-15']={Palavra:{score:1,max:1,star:true,points:100,hard:true,grid:[[0,1,0,0,2],[2,2,2,2,2]]}};
  assert.equal(bestStreak(state.history),2);
  assert.equal(dayProgress(state.history,'2026-12-15').done,1);
  const next=nextDailyGame(state.history,'2026-12-15','Palavra');
  assert.ok(next&&next!=='Palavra');
  const wordCard=shareText('Palavra',state.history['2026-12-15'].Palavra,'2026-12-15',2);
  assert.ok(wordCard.includes('Arcadaily #2')&&wordCard.includes('🟩🟩🟩🟩🟩')&&!wordCard.includes('LIMÃO'));
  const dayCard=dailyShareText(state.history,'2026-12-15',2);
  assert.ok(dayCard.includes('1/7')&&dayCard.includes('⭐'));
});
