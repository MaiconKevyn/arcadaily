import { calendar } from './boards.js';

export const originalTitles = ['Echo','Solo','Mosaic','Prism','Pulse'];
export const titles = [...originalTitles,'Memória','Palavra'];
export const cells = n => Array.from({length:n}, (_,i)=>i);
export const countBits = v => v.toString(2).split('1').length-1;
export const dayKey = (date=new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
// Calendar arithmetic with date-only keys is independent of daylight saving and local timezone changes.
export const dayNumber = key => (Date.parse(key+'T00:00:00Z') - Date.UTC(2027,0,1))/86400000;
const launchDay = dayNumber('2026-12-14');
export const editionNumber = key => {
  const n = dayNumber(key) - launchDay + 1;
  return n > 0 ? n : dayNumber(key) + 366;
};
export const featuredGame = key => titles[((dayNumber(key)%titles.length)+titles.length)%titles.length];
export function dayProgress(log, key) {
  const day = log?.[key] || {};
  const done = titles.filter(g => day[g]).length;
  const stars = titles.filter(g => day[g]?.star).length;
  return {done, stars, total: titles.length, complete: done === titles.length, perfect: stars === titles.length};
}
export function bestStreak(log) {
  const days = [...new Set(Object.keys(log || {}).filter(d => Object.keys(log[d] || {}).length).map(dayNumber))].sort((a,b)=>a-b);
  let best = 0, cur = 0, prev = null;
  for (const d of days) {
    cur = prev !== null && d === prev + 1 ? cur + 1 : 1;
    if (cur > best) best = cur;
    prev = d;
  }
  return best;
}
export function streak(log,key) {
  const dates = new Set(Object.keys(log || {}).filter(d=>Object.keys(log[d] || {}).length).map(dayNumber));
  let i=dayNumber(key), n=0;
  if(!dates.has(i)) i--;
  while(dates.has(i--)) n++;
  return n;
}
export function challenge(game,seed) {
  const size=calendar.length;
  const cycle=Math.floor(seed/size);
  const base=calendar[((seed%size)+size)%size][game];
  if(cycle===0) return base;
  // Reuse vetted layouts after a year. Reflections preserve solvability.
  if(game==='Mosaic') {
    const flip=cycle&1, invert=cycle&2;
    const map=(x,y,w,h)=>[flip?w-x:x,invert?h-y:y];
    const shapes=base.shapes.map(s=>{
      const w=Math.max(...s.map(a=>a[0])),h=Math.max(...s.map(a=>a[1]));
      return s.map(([x,y])=>map(x,y,w,h));
    });
    let holes=0;
    for(const i of cells(16)) if(base.holes & (1<<i)) {
      const [x,y]=map(i%4,i>>2,3,3);
      holes |= 1<<(4*y+x);
    }
    return {holes,shapes};
  }
  if(game==='Prism') {
    const flip=i=>i%5+5*(4-Math.floor(i/5));
    const p=cycle&1 ? {row:4-base.row,star:flip(base.star),mirrors:base.mirrors.map(flip),
      exit:[base.exit[0],4-base.exit[1]],start:63^base.start} : base;
    const offset=(cycle>>1)&1;
    return offset ? {...p,mirrors:p.mirrors.slice().reverse(),start:parseInt(p.start.toString(2).padStart(6,'0').split('').reverse().join(''),2)} : p;
  }
  if(game==='Pulse') return base.map(([ms,x,w])=>[ms,cycle&1?100-x-w:x,w]);
  const shift=cycle&15;
  return base.map(row=>game==='Echo'?row.map(i=>i^shift):row.map(i=>(i+shift)%8));
}
export function start(game,key,practice=false,seed=dayNumber(key)) {
  const round={game,key,practice,seed,round:0,hits:[],picks:[],placed:[],moves:0};
  if(game==='Prism') round.bits=challenge(game,seed).start;
  return round;
}
export function trace(p,bits) {
  let x=-1,y=p.row,dx=1,dy=0,star=false,second=p.second==null;
  const path=[[0,y+.5]],visited=new Set();
  while(true){
    x+=dx; y+=dy;
    if(x<0||y<0||x>=5||y>=5){
      path.push([x+.5-dx*.5,y+.5-dy*.5]);
      return {path,star,second,won:star&&second&&x===p.exit[0]&&y===p.exit[1]};
    }
    const i=y*5+x, state=[i,dx,dy].join();
    if(visited.has(state)) return {path,star,second,won:false};
    visited.add(state);
    if(i===p.star)star=true;
    if(i===p.second)second=true;
    const k=p.mirrors.indexOf(i);
    if(k!==-1) {
      path.push([x+.5,y+.5]);
      [dx,dy]=(bits&(1<<k))?[dy,dx]:[-dy,-dx];
    }
  }
}
export function optimal(p){
  return cells(1<<p.mirrors.length).find(b=>trace(p,b).won);
}
// The contact tile, rather than an imaginary empty top-left corner, anchors a placement.
export function placeMask(shape,target,occupied,anchor=0,size=4) {
  if(!shape[anchor]||target<0||target>=size*size) return 0;
  const [ax,ay]=shape[anchor];
  let mask=0;
  for(const [x,y] of shape) {
    const cx=target%size+x-ax,cy=Math.floor(target/size)+y-ay;
    if(cx<0||cy<0||cx>=size||cy>=size) return 0;
    mask|=1<<(cy*size+cx);
  }
  return (mask & occupied)?0:mask;
}
export const sortedShape=shape=>shape.slice().sort(([x,y],[a,b])=>y-b||x-a);
export function uniqueIndex(row) {
  return row.findIndex(x=>row.indexOf(x)===row.lastIndexOf(x));
}
export function inZone([duration,x,width],elapsed){
  return elapsed*100>=duration*x && elapsed*100<=duration*(x+width);
}
export function result(run) {
  const game=run.game, data=challenge(game,run.seed);
  const score=run.hits.reduce((n,x)=>n+x,0);
  if(game==='Mosaic') return {score:run.moves,goal:4,low:true,star:run.moves===4};
  if(game==='Prism') {
    const goal=countBits(optimal(data)^data.start);
    return {score:run.moves,goal,low:true,star:run.moves===goal};
  }
  const [goal,max]={Echo:[10,12],Solo:[4,5],Pulse:[7,10]}[game];
  return {score,goal,max,star:score>=goal};
}
export function record(log,run) {
  const r=result(run);
  if(run.practice)return r;
  const day=log[run.key] ||= {};
  const prev=day[run.game];
  if (!prev || (r.low?r.score<prev.score:r.score>prev.score)) day[run.game]=r;
  return r;
}
