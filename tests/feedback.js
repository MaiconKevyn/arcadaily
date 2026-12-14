import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {titles} from '../app/src/main/assets/engine.js';
const browser=await chromium.launch({channel:'chrome'});
try{
 const p=await browser.newPage({offline:true,viewport:{width:360,height:740},hasTouch:true});
 const source=readFileSync('app/src/main/assets/feedback.js','utf8');
 // Render the exact tone generator with the browser's audio DSP, without moving system volume.
 const result=await p.evaluate(async({source,titles})=>{
   const {createFeedback,cues,effects}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
   let ctx;
   window.AudioContext=class{
     constructor(){
       ctx=new OfflineAudioContext(1,48000,48000);
       return new Proxy(ctx,{get(o,k){
         if(k==='state')return 'running';
         return typeof o[k]==='function'?o[k].bind(o):o[k];
       }});
     }
   };
   const output=[];
   for(const game of titles)for(const cue of Object.keys({...cues,...effects})){
     createFeedback({sound:true,haptic:false}).play(cue,{game,level:12,combo:6});
     const samples=(await ctx.startRendering()).getChannelData(0);
     let peak=0,energy=0;
     for(const v of samples){peak=Math.max(peak,Math.abs(v));energy+=v*v}
     output.push({game,cue,peak,energy,onset:samples.findIndex(n=>Math.abs(n)>.001)/48});
   }
   return output;
 },{source,titles});
 assert.equal(result.length,titles.length*25);
 assert.ok(result.every(x=>x.peak>.015&&x.peak<1&&x.onset>=0&&x.onset<6));
 assert.equal(new Set(result.filter(x=>x.cue==='select').map(x=>x.energy)).size,titles.length);
 console.log('Offline render:',result.length,'cues. Peak',Math.max(...result.map(x=>x.peak)).toFixed(3),
   'maximum synthesized onset',Math.max(...result.map(x=>x.onset)).toFixed(2),'ms (excludes hardware)');
 await p.addInitScript(()=>{
   const Native=window.AudioContext;
   window.events=[];
   window.Device={feedback:type=>window.events.push('tap'+type)};
   window.AudioContext=class extends Native{
     constructor(config){super(config);window.events.push(config.latencyHint)}
     createOscillator(){window.events.push('tone');return super.createOscillator()}
   };
 });
 await p.goto(pathToFileURL('build/Arcadaily.html').href);
 const click=sel=>p.locator(sel).click();
 const counts=()=>p.evaluate(()=>[events.filter(x=>x==='tone').length,events.filter(x=>x.startsWith('tap')).length]);
 await click('[data-nav=profile]');
 assert.ok((await p.evaluate(()=>events)).includes('interactive'));
 await p.waitForTimeout(90);
 await click('[data-pref=sound]');
 const a=await counts();
 await p.waitForTimeout(90);
 await click('[data-nav=home]');
 const b=await counts();
 assert.equal(a[0],b[0]);assert.ok(b[1]>a[1]);
 await click('[data-nav=profile]');await click('[data-pref=haptic]');
 const c=await counts();
 await click('[data-pref=sound]');await click('[data-nav=home]');
 const d=await counts();
 assert.ok(d[0]>c[0]);assert.equal(c[1],d[1]);
 await p.reload();await click('[data-nav=profile]');
 assert.equal(await p.locator('[data-pref=haptic]').getAttribute('aria-pressed'),'false');
 assert.equal(await p.locator('[data-pref=sound]').getAttribute('aria-pressed'),'true');
 console.log('OK: sound/haptics independent including reload');
}finally{await browser.close()}
