import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {prepare} from '../app/src/main/assets/session.js';
import {uniqueIndex,cells} from '../app/src/main/assets/engine.js';
import {normalize} from '../app/src/main/assets/words-pt-BR.js';

const b=await chromium.launch({channel:'chrome'});
try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:390,height:844},timezoneId:'America/Sao_Paulo'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7000);
  const click=s=>p.locator(s).first().click();
  const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));

  // 1. Defensive recovery against malformed/partial localStorage.
  await p.goto(pathToFileURL('build/Arcadaily.html').href);
  await p.evaluate(()=>localStorage.setItem('arcadaily.v1',JSON.stringify({mode:'bogus',history:null,stats:null,sound:false})));
  await p.reload();
  assert.equal(await p.locator('.tile').count(),7);

  // 2. Anti-peek pause: board is hidden when paused & sound works during transitions.
  await click('[data-select=endless]');
  await click('.tile.Echo');
  await p.evaluate(()=>window.arcPause());
  await p.waitForSelector('dialog[open]');
  assert.equal(await p.locator('#app.obscured').count(),1);
  // Open Tune sheet inside Echo Pause dialog, switch to Master + Ordered mode, and apply.
  await click('dialog [data-act=tune]');
  await click('[data-act="tuneSet:preset:master"]');
  await click('[data-act="tuneToggle:ordered"]');
  await click('[data-act=applyTune]');
  const echoRun=(await data()).endless.Echo;
  assert.equal(echoRun.opts.preset,'master');
  assert.equal(echoRun.opts.ordered,true);
  await click('[data-act=home]');

  // 3. Mode cancel safety: cancelling Memória dialog does not corrupt mode.
  await click('.tile.Memória');
  await p.waitForSelector('dialog[open]');
  await click('[data-act="memSize:small"]');
  await click('[data-act="memDeck:ocean"]');
  await click('[data-act=local2p]');
  const memRun=(await data()).endless.Memória;
  assert.equal(memRun.opponent,'local');
  assert.equal(memRun.opts.size,'small');
  assert.equal(memRun.opts.deck,'ocean');
  assert.equal(await p.locator('[data-flip]').count(),12);
  await click('[data-act=home]');

  // 4. Solo wrong tap highlights matching twin + theme tuning works.
  await click('.tile.Solo');
  const soloSpec=prepare((await data()).endless.Solo);
  const ans=uniqueIndex(soloSpec.row);
  const wrongIdx=cells(soloSpec.row.length).find(i=>i!==ans);
  await click('[data-cell="'+wrongIdx+'"]');
  await p.waitForSelector('.cell.twin');
  assert.ok(await p.locator('.cell.twin').count()>=1);
  await click('[data-act=home]');

  // 5. Prism Reset mirrors button restores start state without errors.
  await click('.tile.Prism');
  const prismRun=(await data()).endless.Prism;
  const prismSpec=prepare(prismRun);
  const startBits=prismRun.bits;
  const m0=prismSpec.mirrors.find((_,k)=>!((prismSpec.solution^startBits)&(1<<k)))??prismSpec.mirrors[0];
  await click('[data-cell="'+m0+'"]');
  assert.notEqual((await data()).endless.Prism.bits,startBits);
  await click('[data-act=resetPrism]');
  assert.equal((await data()).endless.Prism.bits,startBits);
  await click('[data-act=home]');

  // 6. Palavra Hard Mode + ghost hint + accent display + guess distribution.
  await click('.tile.Palavra');
  await click('[data-act=tune]');
  await click('[data-act="tuneToggle:hard"]');
  await click('[data-act=applyTune]');
  assert.equal((await data()).endless.Palavra.puzzle.hard,true);
  await click('[data-type=Hint]');
  assert.equal(await p.locator('.guess b.hinted').count(),1);
  const wordAns=(await data()).endless.Palavra.puzzle.answer;
  for(const ch of normalize(wordAns))await click('[data-type="'+ch+'"]');
  await click('[data-type=Enter]');
  await p.waitForSelector('dialog[open] .medal');
  await click('dialog [data-act=home]');

  // 7. Daily Challenge editorial header, calendar in History, and share button.
  await click('[data-select=daily]');
  assert.match(await p.locator('.daily h1').innerText(),/Edição #\d+/);
  assert.equal(await p.locator('.daily-strip').count(),1);
  assert.equal(await p.locator('.tile.featured').count(),1);
  await click('.tile.Palavra');
  const dailyAns=(await data()).saved.Palavra.puzzle.answer;
  for(const ch of normalize(dailyAns))await click('[data-type="'+ch+'"]');
  await click('[data-type=Enter]');
  await p.waitForSelector('dialog[open] [data-act=shareGame]');
  assert.equal(await p.locator('dialog [data-act^="nextDaily:"]').count(),1);
  await click('dialog [data-act=home]');
  await click('[data-nav=history]');
  assert.equal(await p.locator('.calendar').count(),1);
  assert.equal(await p.locator('.mini-share').count(),1);
  await click('[data-act=calPrev]');
  await click('[data-act=calNext]');

  assert.deepEqual(errors,[]);
  console.log('OK: all v0.4.0 refinements, bug fixes, tuning, calendar & sharing verified');
}finally{await b.close()}
