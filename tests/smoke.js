import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {challenge,placeMask,sortedShape,uniqueIndex,optimal,cells} from '../app/src/main/assets/engine.js';

const endpoint=process.env.ARC_CDP;
const b=endpoint?await chromium.connectOverCDP(endpoint,{noDefaults:true}):await chromium.launch({channel:'chrome'});
const p=endpoint?b.contexts()[0].pages().find(p=>p.url().endsWith('/assets/index.html')):
  await b.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,timezoneId:'America/Sao_Paulo'});
const errors=[];
p.on('pageerror',err=>errors.push(err.message));
p.setDefaultTimeout(6000);
const click=async sel=>p.locator(sel).click();
const game=g=>click('[data-game="'+g+'"]');
const action=a=>click('[data-act="'+a+'"]');
const cell=i=>click('[data-cell="'+i+'"]');
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
const saved=async g=>(await data()).saved[g];
const wait=selector=>p.waitForSelector(selector,{state:'visible'});
const snapshot=async game=>{
 if(process.env.ARC_SCREENSHOTS&&!endpoint)await p.screenshot({path:process.env.ARC_SCREENSHOTS+'/'+game+'.png'});
};
async function finish(game){
 await wait('dialog[open] .medal');
 console.log(game,await p.locator('dialog h3').innerText());
 await click('dialog [data-act=home]');
}
function solve(m,i=0,used=m.holes){
 if(i===4)return [];
 for(let target=0;target<16;target++){
   const mask=placeMask(sortedShape(m.shapes[i]),target,used);
   if(!mask)continue;
   const rest=solve(m,i+1,used|mask);
   if(rest)return [target,...rest];
 }
}
try{
 if(!endpoint)await p.goto(pathToFileURL('build/Arcadaily.html').href);
 else await p.reload();
 await wait('.tile.Echo');
 await p.evaluate(()=>document.fonts.ready);
 await snapshot('inicio');
 await game('Echo');
 await action('pause');await action('again');
 for(let round=0;round<3;round++){
   await p.waitForFunction(i=>document.querySelector('.sub')?.innerText==='Rodada '+(i+1)+'/3',round);
   await wait('.lit');
   const ids=await p.locator('.lit').evaluateAll(els=>els.map(el=>+el.dataset.cell));
   assert.equal(ids.length,3+round);
   if(round===1)await snapshot('echo');
   await p.waitForSelector('.lit',{state:'hidden'});
   for(const i of ids)await cell(i);
 }
 await finish('Echo');
 await game('Solo');
 let row=challenge('Solo',(await saved('Solo')).seed);
 for(let round=0;round<5;round++){
   await p.waitForFunction(i=>document.querySelector('.sub')?.innerText==='Rodada '+(i+1)+'/5',round);
   if(round===2)await snapshot('solo');
   await cell(uniqueIndex(row[round]));
 }
 await finish('Solo');
 await snapshot('dois');
 await game('Mosaic');
 const m=challenge('Mosaic',(await saved('Mosaic')).seed);
 const targets=solve(m);
 for(let i=0;i<4;i++){
   await click('[data-piece="'+i+'"]');
   await cell(targets[i]);
   if(i===1){
    await snapshot('mosaic');await p.reload();await game('Mosaic');
    assert.equal(await p.locator('.sub').innerText(),'2/4 peças');
   }
 }
 await finish('Mosaic');
 await game('Prism');await snapshot('prism');
 const r=await saved('Prism');
 const spec=challenge('Prism',r.seed);
 const target=optimal(spec)^r.bits;
 for(let i of cells(6))if(target&(1<<i))await cell(spec.mirrors[i]);
 await finish('Prism');
 await game('Pulse');
 const pad=await p.locator('.pulse-btn').boundingBox();
 const press=()=>p.mouse.click(pad.x+pad.width/2,pad.y+pad.height/2);
 await press();
 for(let i=0;i<10;i++){
   await p.waitForFunction(n=>document.querySelector('.sub')?.innerText==='Tentativa '+(n+1)+'/10'&&document.querySelector('.pulse-btn')?.innerText==='TOCAR',i);
   if(i===3&&!endpoint){
     await snapshot('pulse');
   }
   await p.waitForFunction(()=>{
     const marker=document.querySelector('.marker')?.getBoundingClientRect();
     const zone=document.querySelector('.zone')?.getBoundingClientRect();
     return marker&&zone&&marker.x+marker.width/2>=zone.x;
   });
   await press();
 }
 await finish('Pulse');
 const s=await data();
 assert.equal(Object.keys(s.history[r.key]).length,5);
 assert.equal(s.history[r.key].Echo.score,12);
 assert.equal(s.history[r.key].Solo.score,5);
 assert.equal(s.history[r.key].Mosaic.score,4);
 assert.equal(s.history[r.key].Prism.star,true);
 assert.ok(s.history[r.key].Pulse.score>=7);
 await click('[data-nav="history"]');
 assert.ok(await p.locator('.record').count()>=5);
 await click('[data-nav="profile"]');await action('practice');await action('train:Solo');
 for(let i=0;i<5;i++){
   await p.waitForFunction(n=>document.querySelector('.sub')?.innerText==='Rodada '+(n+1)+'/5',i);await cell(0);
 }
 await finish('Solo');
 assert.deepEqual((await data()).history,s.history);
 assert.deepEqual(errors,[]);
 console.log('OK: 5/5, reload, history, practice unchanged');
} catch(e){
 console.log(await p.evaluate(()=>document.body.innerText),errors);
 throw e;
} finally {await b.close()}
