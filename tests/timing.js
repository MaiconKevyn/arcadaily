import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {stage} from '../app/src/main/assets/difficulty.js';
import {uniqueIndex} from '../app/src/main/assets/engine.js';

const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({hasTouch:true,offline:true,viewport:{width:360,height:720}});
 const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
 const click=s=>p.locator(s).first().click();
 const ready=()=>p.waitForSelector('.instruction:not(.earned)');
 const pause=async()=>{await p.evaluate(()=>window.arcPause());await p.waitForSelector('dialog[open]')};
 await p.goto(pathToFileURL('build/Arcadaily.html').href);
 await click('.tile.Echo');
 const spec=stage((await data()).endless.Echo);
 await p.waitForTimeout(650);await pause();
 const remaining=(await data()).endless.Echo.remaining;
 assert.ok(remaining<spec.ms-500&&remaining>0);
 await click('[data-act=resume]');await p.waitForSelector('.picked');
 await p.waitForTimeout(spec.bonusMs+100);
 for(const i of spec.row)await click('[data-cell="'+i+'"]');
 assert.equal((await data()).endless.Echo.points,80);
 await click('[data-act=home]');
 await click('.tile.Solo');
 await pause();
 await p.waitForTimeout(1000);
 const r=(await data()).endless.Solo;
 assert.equal(r.lives,3);
 await click('[data-act=resume]');
 await p.waitForSelector('.miss');
 assert.equal((await data()).endless.Solo.lives,2);
 for(let i=0;i<3;i++){
   await ready();
   const board=stage((await data()).endless.Solo);
   await click('[data-cell="'+uniqueIndex(board.row)+'"]');
   await p.waitForSelector('.earned');
 }
 assert.equal(await p.locator('#combo').textContent(),'3 · ×2');
 assert.equal((await data()).endless.Solo.points,425);
 await click('[data-act=home]');await click('.tile.Pulse');
 await click('[data-act=pulse]');await p.waitForSelector('.pulse-btn.miss');
 assert.equal((await data()).endless.Pulse.lives,2);
 console.log('OK: pause, Echo delayed bonus, Solo timer and 3-hit combo, Pulse timeout');
}finally{await b.close()}
