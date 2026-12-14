import assert from 'node:assert/strict';
import {prepare} from '../app/src/main/assets/session.js';
import {normalize} from '../app/src/main/assets/words-pt-BR.js';
import {newMatch} from '../app/src/main/assets/duels.js';

export async function exerciseTables(p){
  const click=s=>p.locator(s).first().click();
  const action=k=>click('[data-act="'+k+'"]');
  const card=i=>click('[data-flip="'+i+'"]');
  const key=k=>click('[data-type="'+k+'"]');
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
  const run=async game=>(await data()).endless[game];
  const words=()=>run('Palavra');
  const memory=()=>run('Memória');
  const open=async game=>{await p.reload();await click('.tile.'+game)};
  const send=async text=>{
    for(const l of text)await key(l);
    await key('Enter');
  };
  await click('[data-select=endless]');
  const before=await data();
  await click('.tile.Memória');
  await action('choose:easy');
  await action('duel');
  assert.equal((await memory()).opponent,'easy');
  const {deck}=prepare(await memory());
  await card(0);
  await p.evaluate(()=>document.querySelector('[data-flip="0"]').click());
  assert.deepEqual((await memory()).match.open,[0]);
  await open('Memória');
  assert.equal(await p.locator('.up').count(),1);
  await card(deck.findIndex(x=>x!==deck[0]));
  await p.waitForSelector('.bot-turn');
  assert.equal(await p.locator('[data-flip]:enabled').count(),0);
  await p.evaluate(()=>window.arcPause());
  const frozen=(await memory()).match;
  assert.equal(frozen.turn,'bot');
  await p.waitForTimeout(1250);
  assert.deepEqual((await memory()).match,frozen);
  await action('resume');
  await p.waitForSelector('.bot-turn .up:not(.gone)');
  await p.waitForFunction(()=>document.querySelectorAll('.bot-turn .up:not(.gone)').length===2);
  assert.equal((await memory()).match.open.length,2);
  await action('pause');await action('again');
  await action('alone');
  assert.equal((await memory()).match.level,'solo');
  const solo=prepare(await memory()).deck;
  for(const f of new Set(solo)){
    await card(solo.indexOf(f));await card(solo.lastIndexOf(f));
  }
  await action('nextRound');
  assert.equal((await memory()).level,2);
  assert.equal((await memory()).points,100);
  await action('home');
  // Resume just before a defeat on the third life. The last visible pair must
  // be awarded to the bot after a reload, exactly once.
  const losing=await memory();
  const m=newMatch('hard'),cards=prepare(losing).deck;
  m.turn='bot';m.you=4;m.bot=6;m.flips=30;
  m.removed=cards.flatMap((x,i)=>x===cards[0]?[]:[i]);
  m.open=[0,cards.lastIndexOf(cards[0])];
  losing.match=m;losing.lives=1;losing.opponent='hard';
  await p.evaluate(r=>{
    const s=JSON.parse(localStorage.getItem('arcadaily.v1'));
    s.endless[r.game]=r;localStorage.setItem('arcadaily.v1',JSON.stringify(s));
  },losing);
  await open('Memória');
  await p.waitForSelector('dialog[open] .medal');
  assert.match(await p.locator('dialog h3').innerText(),/4 × 7/);
  assert.equal(await memory(),undefined);
  assert.equal((await data()).stats.Memória.plays,1);
  await click('dialog [data-act=home]');
  console.log('Memória: easy bot, paused bot turn, solo win, hard bot win after reload');
  await click('.tile.Palavra');
  const correct=normalize((await words()).puzzle.answer);
  await send('ZZZZZ');
  assert.equal((await words()).puzzle.rows.length,0);
  assert.match(await p.locator('.instruction').innerText(),/fora da lista/);
  for(let i=0;i<5;i++)await key('Backspace');
  const wrong=correct==='PRAIA'?'GATOS':'PRAIA';
  await send(wrong);
  await p.waitForSelector('[data-type=Hint]:enabled');
  assert.equal(await p.locator('.guess [data-mark]').count(),5);
  await key('Hint');
  await key(correct[0]);
  await open('Palavra');
  const puzzle=(await words()).puzzle;
  assert.equal(puzzle.draft,correct[0]);
  assert.deepEqual(puzzle.rows,[wrong]);
  assert.equal(await p.locator('[data-type=Hint]').isDisabled(),true);
  await send(correct.slice(1));
  await action('nextRound');
  assert.equal((await words()).points,60);
  assert.equal((await words()).level,2);
  for(let life=3;life>0;life--){
    const target=normalize((await words()).puzzle.answer);
    const errors=['PRAIA','GATOS','SABER','VENTO','PILHA','NOITE','FALTA'].filter(w=>w!==target).slice(0,6);
    for(const error of errors)await send(error);
    await p.waitForSelector('dialog[open] .medal');
    assert.ok((await p.locator('dialog h3').innerText()).includes('6/6'));
    if(life>1){
      await action('nextRound');
      assert.equal((await words()).lives,life-1);
    }
  }
  assert.equal(await words(),undefined);
  assert.equal((await data()).stats.Palavra.best,60);
  await click('dialog [data-act=home]');
  assert.deepEqual((await data()).history,before.history);
  console.log('Palavra: invalid input, hint, partial draft restored, win and three losses');
}
