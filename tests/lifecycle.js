import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {placeMask,sortedShape,cells} from '../app/src/main/assets/engine.js';

import {stage,circuits} from '../app/src/main/assets/difficulty.js';
const b=await chromium.launch({channel:'chrome'});
const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:360,height:640},timezoneId:'America/Sao_Paulo'});
p.setDefaultTimeout(4000);
const click=selector=>p.locator(selector).click();
const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
try{
 await p.clock.setFixedTime(new Date('2028-02-28T23:59:55-03:00'));
 await p.goto(pathToFileURL('build/Arcadaily.html').href);
 await click('[data-select=daily]');
 await click('.tile.Mosaic');
 const {seed}= (await read()).saved.Mosaic;
 const m=stage((await read()).saved.Mosaic);
 const shape=sortedShape(m.shapes[0]);
 const target=cells(16).find(i=>placeMask(shape,i,m.holes));
 const handle=p.locator('[data-piece="0"] [data-anchor="0"]');
 await handle.dragTo(p.locator('[data-cell="'+target+'"]'));
 assert.equal((await read()).saved.Mosaic.placed.length,1);
 await click('[data-act=undo]');
 assert.equal((await read()).saved.Mosaic.placed.length,0);
 await click('[data-act=home]');
 await click('.tile.Solo');
 await p.clock.setFixedTime(new Date('2028-02-29T00:01:00-03:00'));
 for(let i=0;i<circuits.Solo.length;i++){
  await p.waitForFunction(i=>!!document.querySelector('.instruction:not(.earned)'),i);
  await click('[data-cell="0"]');await p.waitForSelector('.earned');
 }
 await click('dialog [data-act=home]');
 assert.ok((await read()).history['2028-02-28'].Solo);
 assert.equal((await read()).history['2028-02-29'],undefined);
 assert.ok((await p.locator('.steps').innerText()).includes('0/5'));
 assert.equal((await p.locator('.streak').innerText()).trim(),'1 dia');
 await click('.tile.Mosaic');
 await click('[data-act="old:Mosaic"]');
 assert.equal((await read()).saved.Mosaic.seed,seed);
 await click('[data-act=home]');
 await click('.tile.Mosaic');
 await click('[data-act="new:Mosaic"]');
 assert.equal((await read()).saved.Mosaic.seed,seed+1);
 await click('[data-act=home]');
 await click('.tile.Pulse');
 await click('[data-act=pulse]');
 await p.evaluate(()=>window.arcPause());
 await p.waitForTimeout(1800);
 assert.equal((await read()).saved.Pulse.round,0);
 await click('[data-act=resume]');
 assert.equal((await p.locator('.pulse-btn').innerText()),'INICIAR');
 console.log('OK: drag, undo, leap-day rollover, continuation and paused Pulse.');
}finally{await b.close()}
