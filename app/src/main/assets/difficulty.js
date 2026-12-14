import {deal,answerFor} from './duels.js';
import {calendar} from './boards.js';
import {banks} from './banks.js';
import {cells,challenge,optimal} from './engine.js';
import {random,shuffled} from './puzzles.js';

export const tuning={
  Echo:{step:5,maxSide:7,base:3,maxTargets:12,every:2,exposure:[3200,1650],decay:16,recallBase:1200,perTap:760},
  Solo:{step:5,maxSide:6,baseShapes:10,pairEvery:3,scan:[5600,2900],decay:16,perTile:190},
  Pulse:{width:[31,8.5],decay:13,travel:[1600,1260],speedFrom:9,speedDecay:18,perfect:.24,great:.59},
  Mosaic:{expand:7,six:14,spare:5,step:4},
  Prism:{double:10,turnEvery:3,max:6,spare:6,step:5}
};
export const circuits={
  Echo:[1,2,4,5,7,9], Solo:[1,2,4,5,6,8,10,12],
  Pulse:cells(12).map(i=>1+Math.floor(i*1.5)), Mosaic:[1,5,9], Prism:[1,6,11], Memória:[1], Palavra:[1]
};
const curve=([start,end],x,scale)=>end+(start-end)*Math.exp(-x/scale);
export function difficulty(game,level){
  const c=tuning[game],x=Math.max(0,level-1);
  switch(game){
    case 'Echo':return {
      size:Math.min(c.maxSide,4+Math.floor(x/c.step)),
      count:Math.min(c.maxTargets,c.base+Math.floor(x/c.every)),
      ms:Math.round(curve(c.exposure,x,c.decay)),scatter:Math.min(1,x/16)
    };
    case 'Solo':{
      const size=Math.min(c.maxSide,3+Math.floor(x/c.step));
      const types=Math.ceil(size*size/2);
      const twins=Math.min(Math.floor(types/2),Math.max(types-c.baseShapes,Math.floor(x/c.pairEvery)));
      return {size,types,twins,ms:Math.round(curve(c.scan,x,c.decay)+size*size*c.perTile)};
    }
    case 'Pulse':return {width:curve(c.width,x,c.decay),
      ms:Math.round(curve(c.travel,Math.max(0,level-c.speedFrom),c.speedDecay))};
    case 'Mosaic':{
      const count=level>=c.six?6:level>=c.expand?5:4;
      const offset=level-(count===6?c.six:count===5?c.expand:1);
      const density=Math.min(1,offset/(count===6?10:6));
      return {size:count>4?5:4,count,density,limit:count+Math.max(1,c.spare-Math.floor(x/c.step))};
    }
    case 'Prism':{
      const goal=Math.min(c.max,1+Math.floor(x/c.turnEvery));
      return {size:5,count:level>=c.double?8:6,goal,limit:goal+Math.max(1,c.spare-Math.floor(x/c.step))};
    }
  }
}
function echo(c,rng){
  const {size:n,count}=c;
  // Build small clusters at entry, then favour layouts occupying several rows and columns.
  const pool=cells(n*n);
  const distance=(a,b)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n));
  const chosen=[pool.splice(Math.floor(rng()*pool.length),1)[0]];
  while(chosen.length<count){
    const scores=pool.map(i=>{
      const d=Math.min(...chosen.map(j=>distance(i,j)));
      return rng()+(d===1 ? .52*(1-c.scatter) : .31*c.scatter);
    });
    chosen.push(pool.splice(scores.indexOf(Math.max(...scores)),1)[0]);
  }
  return {...c,row:chosen,bonusMs:tuning.Echo.recallBase+c.count*tuning.Echo.perTap};
}
function solo(c,rng){
  // Even area needs a trio, otherwise the unpaired tile cannot be unique.
  const n=tuning.Solo.baseShapes;
  const base=shuffled(cells(n),rng).slice(0,c.types-c.twins);
  const ids=shuffled([...base,...base.slice(0,c.twins).map(i=>i+n)],rng);
  const row=[...ids,...ids.slice(1)];
  if(c.size%2===0)row.push(ids[1]);
  return {...c,row:shuffled(row,rng)};
}
function mosaic(c,rng){
  const bank=c.count===4?banks.small:c.count===5?banks.five:banks.six;
  const rank=Math.floor((.76*c.density+.24*rng())*bank.length);
  const source=c.count===4?calendar[bank[rank].index].Mosaic:bank[rank];
  const n=c.size,rotation=Math.floor(rng()*4),reflect=rng()<.5;
  function rotate([x,y]){
    if(reflect)x=n-1-x;
    for(let j=0;j<rotation;j++)[x,y]=[y,n-1-x];
    return [x,y];
  }
  let holes=0;
  for(let i=0;i<n*n;i++)if(source.holes&(1<<i)){
    const [x,y]=rotate([i%n,Math.floor(i/n)]);
    holes|=1<<(x+y*n);
  }
  const shapes=shuffled(source.shapes,rng).map(s=>{
    const a=s.map(rotate),min=k=>Math.min(...a.map(t=>t[k]));
    const left=min(0),top=min(1);
    return a.map(([x,y])=>[x-left,y-top]);
  });
  return {...c,holes,shapes,goal:c.count};
}
function prism(c,rng){
  const i=Math.floor(rng()*(c.count===6?calendar.length:banks.light.length));
  const p=c.count===6?{...calendar[i].Prism,solution:banks.classic[i]}:{...banks.light[i]};
  if(rng()<.5){
    const flip=i=>i%5+5*(4-Math.floor(i/5));
    p.mirrors=p.mirrors.map(flip);p.star=flip(p.star);
    if(p.second!=null)p.second=flip(p.second);
    p.exit=[p.exit[0],4-p.exit[1]];p.row=4-p.row;
    p.solution^=(1<<c.count)-1;
  }
  const changed=shuffled(cells(c.count),rng).slice(0,c.goal);
  return {...c,...p,start:changed.reduce((bits,k)=>bits^(1<<k),p.solution)};
}
export function stage(run){
  const {game,seed,round,level,legacy}=run;
  if(legacy){
    const d=challenge(game,seed);
    if(game==='Echo'||game==='Solo')return {row:d[round],size:game==='Echo'?4:3,ms:game==='Echo'?3000:0};
    if(game==='Pulse'){const [ms,left,width]=d[round];return {ms,left,width}}
    return game==='Prism'?{...d,solution:optimal(d),size:5}:{...d,size:4};
  }
  const rng=random(seed^Math.imul(round+1,0x45d9f3b));
  const c=difficulty(game,level);
  switch(game){
    case 'Memória':return {deck:deal(seed,round)};
    case 'Palavra':return {answer:run.puzzle?.answer||answerFor(run)};
    case 'Echo':return echo(c,rng);
    case 'Solo':return solo(c,rng);
    case 'Mosaic':return mosaic(c,rng);
    case 'Prism':return prism(c,rng);
    case 'Pulse':{
      // Shuffled lanes make consecutive zones distinct without a predictable centre.
      const batch=Math.floor(round/3);
      const lanes=shuffled([0,1,2],random(seed^Math.imul(batch+1,0x1b873593)));
      const lane=lanes[round%3];
      const right=lane===2;
      const center=right?68+rng()*12:lane===1?50+rng()*10:29+rng()*12;
      return {...c,left:center-c.width/2};
    }
  }
}
export function precision({ms,left,width},elapsed){
  const delta=elapsed-ms*(left+width/2)/100;
  const offset=Math.abs(delta)/(ms*width/200);
  const {perfect,great}=tuning.Pulse;
  return {grade:offset<=perfect?'perfect':offset<=great?'great':offset<=1+1e-9?'good':'miss',delta:Math.round(delta)};
}
