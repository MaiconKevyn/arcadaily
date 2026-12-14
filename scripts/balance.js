// Reproducible sensitivity analysis. These are synthetic inputs, never player telemetry.
import {difficulty,stage,precision} from '../app/src/main/assets/difficulty.js';
import {random,options} from '../app/src/main/assets/puzzles.js';
const rng=random(53710);
const noise=Array.from({length:10000},()=>Math.sqrt(-2*Math.log(1-rng()))*Math.cos(2*Math.PI*rng()));
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function rate(b,sigma){
  const target={...b,left:50-b.width/2};
  return (100*mean(noise.map(z=>Number(precision(target,b.ms*.5+sigma*z).grade!=='miss')))).toFixed(1);
}
for(const level of [1,4,6,9,11,16,20,30,50]){
 const [e,s,p,m,l]=['Echo','Solo','Pulse','Mosaic','Prism'].map(g=>difficulty(g,level));
 const candidates=mean(Array.from({length:300},(_,seed)=>{
   const b=stage({game:'Mosaic',seed,round:level-1,level});
   return b.shapes.reduce((n,shape)=>n+options(shape,b.size,b.holes).length,0);
 }));
 const fields=[level,e.size,e.count,e.ms,s.size,s.twins,s.ms,(s.ms/s.size**2).toFixed(0),m.count,m.limit,candidates.toFixed(1),l.count,l.goal,l.limit,
   p.width.toFixed(1),p.ms,(p.width*p.ms/100).toFixed(0),rate(p,100),rate(p,50),rate({...p,ms:1600},100)];
 if(level===1)console.log('level,E.size,E.count,E.ms,S.size,S.twins,S.ms,S.msTile,M.count,M.limit,M.candidates,R.mirrors,R.goal,R.limit,P.width,P.ms,P.window,P.100,P.50,P.fixed100');
 console.log(fields.join(','));
}
