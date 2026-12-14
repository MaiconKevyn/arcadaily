import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {titles,uniqueIndex,cells} from '../app/src/main/assets/engine.js';
import {normalize} from '../app/src/main/assets/words-pt-BR.js';
import {solutions} from '../app/src/main/assets/puzzles.js';
import {prepare} from '../app/src/main/assets/session.js';
import {circuits} from '../app/src/main/assets/difficulty.js';

const endpoint=process.env.ARC_CDP;
const b=endpoint?await chromium.connectOverCDP(endpoint,{noDefaults:true}):await chromium.launch({channel:'chrome'});
const p=endpoint?b.contexts()[0].pages().find(p=>p.url().endsWith('/assets/index.html')):
  await b.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,timezoneId:'America/Sao_Paulo'});
const errors=[];
p.on('pageerror',err=>errors.push(err.message));
p.setDefaultTimeout(8500);
const click=sel=>p.locator(sel).first().click();
const act=a=>click('[data-act="'+a+'"]');
const cell=i=>click('[data-cell="'+i+'"]');
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
const wait=selector=>p.waitForSelector(selector,{state:'visible'});
const ready=()=>wait('.instruction:not(.earned)');
const roundDone=()=>wait('.earned,dialog[open] .medal');
try{
 if(endpoint)await p.reload();
 else await p.goto(pathToFileURL('build/Arcadaily.html').href);
 await click('[data-select=daily]');
 let key;
 for(const game of titles){
   await click('.tile.'+game);
   if(game==='Memória'){
     await act('choose:hard');
     await act('duel');
   }
   for(let n=0;n<circuits[game].length;n++){
     await ready();
     const run=(await data()).saved[game];
     assert.equal(run.round,n);
     key=run.key;
     const spec=prepare(run);
     if(game==='Palavra'){
       for(const letter of normalize(spec.answer))await click('[data-type="'+letter+'"]');
       await click('[data-type="Enter"]');
     }else if(game==='Memória'){
       assert.equal(run.opponent,'hard');
       for(const face of new Set(spec.deck)){
         await click('[data-flip="'+spec.deck.indexOf(face)+'"]');
         await click('[data-flip="'+spec.deck.lastIndexOf(face)+'"]');
       }
     }else if(game==='Echo'){
       const ids=await p.locator('.lit').evaluateAll(els=>els.map(el=>+el.dataset.cell));
       assert.deepEqual(ids.sort(),spec.row.slice().sort());
       await p.waitForSelector('.lit',{state:'hidden'});
       for(const i of ids)await cell(i);
     }else if(game==='Solo'){
       await cell(uniqueIndex(spec.row));
     }else if(game==='Mosaic'){
       const [steps]=solutions(spec);
       for(const [j,{id,target}] of steps.entries()){
         await click('[data-piece="'+id+'"]');await cell(target);
         if(j===1&&n===0){
           await p.reload();await click('.tile.Mosaic');
           assert.equal((await data()).saved.Mosaic.placed.length,2);
         }
       }
     }else if(game==='Prism'){
       for(const i of cells(spec.mirrors.length))if((spec.solution^spec.start)&(1<<i))await cell(spec.mirrors[i]);
     }else{
       if(!n)await act('pulse');
       await p.waitForFunction(()=>{
         const marker=document.querySelector('.marker').getBoundingClientRect();
         const zone=document.querySelector('.zone').getBoundingClientRect();
         return document.querySelector('.pulse-btn').innerText==='TOCAR'&&marker.x+marker.width/2>=zone.left+zone.width*.22;
       });
       const pad=await p.locator('.pulse-btn').boundingBox();
       await p.mouse.click(pad.x+pad.width/2,pad.y+pad.height/2);
     }
     await roundDone();
   }
   await wait('dialog[open] .medal');
   const result=(await data()).history[key][game];
   console.log(game,await p.locator('dialog h3').innerText(),result.points+' pts');
   assert.ok(result.star,game);
   if(game!=='Pulse')assert.equal(result.score,result.max);
   await click('dialog [data-act=home]');
 }
 const s=await data();
 assert.equal(Object.keys(s.history[key]).length,titles.length);
 await click('[data-nav=history]');
 assert.ok(await p.locator('.record').count()>=titles.length);
 await click('[data-nav=profile]');await act('practice');await act('train:Solo');
 for(const n of circuits.Solo){await ready();await cell(0);await roundDone()}
 await wait('dialog[open] .medal');
 assert.deepEqual((await data()).history,s.history);
 assert.deepEqual((await data()).stats,s.stats);
 assert.deepEqual(errors,[]);
 console.log('OK: seven daily circuits, reload, history, practice unchanged');
} catch(e){
 console.log(await p.evaluate(()=>document.body.innerText),errors);
 throw e;
} finally {await b.close()}
