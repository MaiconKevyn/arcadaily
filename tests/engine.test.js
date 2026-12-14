import test from 'node:test';
import assert from 'node:assert/strict';
import {cells,challenge,start,dayNumber,streak,trace,optimal,inZone,placeMask,sortedShape,record} from '../app/src/main/assets/engine.js';

test('dias civis inclusive ano bissexto e sequências sem duplicação',()=>{
  assert.equal(dayNumber('2028-03-01')-dayNumber('2028-02-28'),2);
  assert.equal(dayNumber('2026-12-31'),-1);
  const h={};
  const r=start('Solo','2026-12-31');
  r.hits=[1,1,0,1,1];
  record(h,r);r.hits=[0,0,0,0,1];record(h,r);
  assert.equal(streak(h,'2027-01-01'),1);
  assert.equal(streak(h,'2027-01-02'),0);
  assert.equal(h[r.key].Solo.score,4);
  r.key='2027-01-01';r.practice=true;record(h,r);
  assert.equal(streak(h,'2027-01-02'),0);
  r.practice=false;record(h,r);
  assert.equal(streak(h,'2027-01-02'),2);
  const m=start('Mosaic',r.key);m.moves=4;record(h,m);m.moves=7;record(h,m);
  assert.equal(h[m.key].Mosaic.score,4);
});
test('encaixes recusam borda, sobreposição e área bloqueada',()=>{
 const shape=[[0,0],[1,0],[1,1]];
 assert.equal(placeMask(shape,3,0),0);
 assert.equal(placeMask(shape,4,1<<9),0);
 assert.equal(placeMask(shape,9,0,2),16+32+512);
});
for(let cycle=-1;cycle<=2;cycle++){
 test('todos os 1.825 desafios do ciclo '+cycle,()=>{
   for(const n of cells(365)){
     const get=name=>challenge(name,n+cycle*365);
     const m=get('Mosaic');
     const pieces=m.shapes.map(sortedShape);
     const solve=(i,occupied)=>{
       if(i===4)return Number(occupied===65535);
       let found=0;
       for(let t=0;t<16;t++){
         const mask=placeMask(pieces[i],t,occupied);
         if(mask)found+=solve(i+1,occupied|mask);
       }
       return found;
     };
     assert.equal(solve(0,m.holes),1);
     const p=get('Prism');
     const answers=cells(64).filter(b=>trace(p,b).won);
     assert.deepEqual(answers,[optimal(p)]);
     assert.notEqual(answers[0],p.start);
     assert.deepEqual(get('Echo').map(a=>new Set(a).size),[3,4,5]);
     for(const row of get('Solo')){
       const counts=Array.from(new Set(row),value=>row.filter(x=>x===value).length);
       assert.deepEqual(counts.sort(),[1,2,2,2,2]);
     }
     for(const a of get('Pulse')){
       const [t,l,w]=a;
       assert.ok(w*t/100>=200);
       assert.ok(inZone(a,l*t/100+.1)&&inZone(a,(l+w)*t/100-.1));
       assert.ok(!inZone(a,l*t/100-.1)&&!inZone(a,(l+w)*t/100+.1));
     }
   }
 });
}
