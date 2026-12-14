import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {exerciseTables} from './tables.js';
import {originalTitles,uniqueIndex,cells} from '../app/src/main/assets/engine.js';
import {solutions} from '../app/src/main/assets/puzzles.js';
import {prepare,createRun} from '../app/src/main/assets/session.js';

const endpoint=process.env.ARC_CDP;
const browser=endpoint?await chromium.connectOverCDP(endpoint,{noDefaults:true}):await chromium.launch({channel:'chrome'});
const p=endpoint?browser.contexts()[0].pages().find(p=>p.url().endsWith('/assets/index.html')):
  await browser.newPage({offline:true,viewport:{width:360,height:740},hasTouch:true});
const errors=[];
p.on('pageerror',err=>errors.push(err.message));
p.setDefaultTimeout(8000);
const wait=selector=>p.waitForSelector(selector,{state:'visible'});
const click=sel=>p.locator(sel).first().click();
const act=a=>click('[data-act="'+a+'"]');
const cell=i=>click('[data-cell="'+i+'"]');
const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arcadaily.v1')));
const screen=async name=>{
  if(process.env.ARC_SCREENSHOTS)await p.screenshot({path:process.env.ARC_SCREENSHOTS+'/'+name+'.png'});
};
async function step(game,right){
  await wait('.instruction:not(.earned)');
  const r=(await data()).endless[game];
  const spec=prepare(r);
  if(game==='Echo'){
    await p.waitForSelector('.lit',{state:'hidden'});
    const picks=[...spec.row];
    if(!right)picks[0]=cells(spec.size**2).find(i=>!picks.includes(i));
    for(const i of picks)await cell(i);
  }else if(game==='Solo'){
    const answer=uniqueIndex(spec.row);
    await cell(right?answer:(answer+1)%spec.row.length);
  }else if(game==='Mosaic'){
    const [steps]=solutions(spec);
    if(!right)await act('hint');
    for(const {id,target} of steps){
      if(right||!(await p.locator('.chosen').count()))await click('[data-piece="'+id+'"]');
      await cell(target);
      if(!right){
        for(let j=1;j<spec.limit;j++){
          await act('undo');await click('[data-piece="'+id+'"]');await cell(target);
        }
        break;
      }
    }
  }else if(game==='Prism'){
    if(right){
      for(const i of cells(spec.mirrors.length))if((spec.solution^r.bits)&(1<<i))await cell(spec.mirrors[i]);
    }else{
      await act('hint');
      const k=spec.mirrors.findIndex((_,i)=>!((spec.solution^r.bits)&(1<<i)));
      for(let i=0;i<spec.limit;i++)await cell(spec.mirrors[k]);
    }
  }else{
    if((await p.locator('.pulse-btn').innerText())!=='TOCAR')await act('pulse');
    if(right)await p.waitForFunction(()=>{
      const marker=document.querySelector('.marker').getBoundingClientRect(),zone=document.querySelector('.zone').getBoundingClientRect();
      return marker.x+marker.width/2>=zone.left+zone.width*.33;
    });
    const pad=await p.locator('.pulse-btn').boundingBox();
    await p.mouse.click(pad.x+pad.width/2,pad.y+pad.height/2);
  }
  await wait('.earned');
  assert.equal(await p.locator('.earned.miss').count(),right?0:1,game+' grade');
}
try{
  if(!endpoint)await p.goto(pathToFileURL('build/Arcadaily.html').href);
  else await p.reload();
  await click('[data-select=endless]');
  const history=(await data()).history;
  for(const game of originalTitles){
    await click('.tile.'+game);
    await step(game,true);
    await wait('.instruction:not(.earned)');
    const saved=(await data()).endless[game];
    assert.equal(saved.level,2);assert.ok(saved.points>0);
    await act('home');await p.reload();await click('.tile.'+game);
    assert.equal((await data()).endless[game].seed,saved.seed);
    for(let i=0;i<3;i++)await step(game,false);
    await wait('dialog[open] .medal');
    const after=await data();
    assert.equal(after.endless[game],undefined);
    assert.equal(after.stats[game].best,saved.points);
    assert.equal(after.stats[game].plays,1);
    if(game==='Solo')await screen('result');
    await click('dialog [data-act=again]');
    assert.equal((await data()).endless[game].lives,3);
    assert.equal(await p.locator('#best').innerText(),String(saved.points));
    await act('home');
    console.log(game,'endless: scored, resumed, lost three lives, saved, restarted');
  }
  await screen('records');
  await click('[data-nav=profile]');await act('stats:Solo');
  assert.ok((await p.locator('dialog').innerText()).includes('4 rodadas'));
  await act('close');await click('[data-nav=home]');
  assert.deepEqual((await data()).history,history);
  if(!endpoint){
    for(const game of ['Echo','Solo','Prism','Mosaic']){
      const r=createRun(game,'endless','2027-01-01',123);
      r.level=22;
      await p.evaluate(r=>{const s=JSON.parse(localStorage.getItem('arcadaily.v1'));s.endless[r.game]=r;localStorage.setItem('arcadaily.v1',JSON.stringify(s))},r);
      await p.reload();await click('.tile.'+game);
      await step(game,true);assert.equal((await data()).endless[game].level,23);
      await act('home');
    }
    console.log('Level 22: 7×7 Echo, 6×6 Solo, 8 mirrors and 6 pieces solved');
  }
  await exerciseTables(p);
  assert.deepEqual(errors,[]);
}catch(e){console.log(await p.evaluate(()=>document.body.innerText),errors);throw e}
finally{await browser.close()}
