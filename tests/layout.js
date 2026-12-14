import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {titles} from '../app/src/main/assets/engine.js';
import {createRun} from '../app/src/main/assets/session.js';

const browser=await chromium.launch({channel:'chrome'});
try{
  const p=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
  await p.goto(pathToFileURL('build/Arcadaily.html').href);
  const runs=titles.map(g=>({...createRun(g,'endless','2026-12-14',1009),level:24,points:25300,combo:13}));
  await p.evaluate(runs=>localStorage.setItem('arcadaily.v1',JSON.stringify({
    endless:Object.fromEntries(runs.map(r=>[r.game,r])),sound:false,
    stats:Object.fromEntries(runs.map(r=>[r.game,{best:30000}]))
  })),runs);
  await p.reload();
  for(const [width,height] of [[320,568],[360,640],[393,852],[430,932],[768,1024]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>document.fonts.ready);
    const sizes=[];
    for(const game of titles){
      await p.locator('.tile.'+game).click();
      await p.waitForSelector('.arena');
      const dims=await p.evaluate(()=>{
        const elements=[...document.querySelectorAll('.brand,.sub,.progress,.hud,.instruction,.arena,.tools,footer,.tray,.piece,.round,.shape,.pulse-btn,[data-flip],[data-type],.guess,.versus')];
        const cut=elements.filter(el=>{
          const r=el.getBoundingClientRect();
          return r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||el.scrollWidth>el.clientWidth+2;
        }).map(el=>el.className);
        const bounds=sel=>document.querySelector(sel).getBoundingClientRect();
        const size=bounds('button[data-cell],.pulse-btn,[data-flip],[data-type]').width;
        const overlap=bounds('.instruction').bottom>bounds('.tray').top+1||bounds('.tray').bottom>bounds('.tools').top+1||
          bounds('.brand').bottom>bounds('.game-name').top+1;
        return {size,cut,overlap};
      });
      assert.deepEqual(dims.cut,[],game+' clipped at '+width+'×'+height);
      assert.equal(dims.overlap,false,game+' overlap at '+width+'×'+height);
      assert.ok(dims.size>=(game==='Palavra'?27:39),game+' tap width '+dims.size);
      sizes.push(Math.floor(dims.size));
      if(process.env.ARC_SCREENSHOTS&&width===393)await p.screenshot({path:process.env.ARC_SCREENSHOTS+'/'+game+'-late.png'});
      await p.locator('[data-act=home]').click();
    }
    console.log(width+'×'+height,'pass, button widths',sizes.join(', '));
  }
}finally{await browser.close()}
