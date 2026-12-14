import {cells, placeMask, sortedShape} from './engine.js';

// A deterministic, local random stream. Each puzzle is independent of UI effects.
export function random(seed) {
  let n=seed|0;
  return ()=>{
    n=(n+0x6D2B79F5)|0;
    let t=Math.imul(n^(n>>>15),1|n);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
export function shuffled(values,rng){
  const a=[...values];
  for(let i=a.length-1;i>0;--i){
    const j=Math.floor(rng()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function options(shape,size,holes) {
  const s=sortedShape(shape);
  return cells(size*size).map(target=>({target,mask:placeMask(s,target,holes,0,size)})).filter(p=>p.mask);
}
// Search only on request (hint or generation). Try the most constrained piece first.
export function solutions(board,placed=[],limit=2) {
  const {shapes,holes,size=4}=board;
  const used=placed.reduce((mask,p)=>mask|p.mask,holes);
  const remaining=shapes.map((s,id)=>({id,opts:options(s,size,used)}))
    .filter(p=>!placed.some(q=>p.id===q.id)).sort((a,b)=>a.opts.length-b.opts.length);
  const found=[];
  function visit(i,mask,steps){
    if(i===remaining.length){
      if(mask===(1<<(size*size))-1)found.push(steps);
      return;
    }
    const {id,opts}=remaining[i];
    for(const p of opts){
      if(!(p.mask&mask))visit(i+1,mask|p.mask,[...steps,{id,...p}]);
      if(found.length>=limit)return;
    }
  }
  visit(0,used,[]);
  return found;
}
