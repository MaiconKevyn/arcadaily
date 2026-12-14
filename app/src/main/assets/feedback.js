// Original two-layer voices, one interactive Web Audio context, no network or samples.
const voices={
  Echo:[392,'sine',2.01,.28],Solo:[523.25,'triangle',1.5,.12],
  Mosaic:[261.63,'triangle',3.2,.105],Prism:[493.88,'sine',2.99,.32],
  Pulse:[329.63,'triangle',2,.15],menu:[369.99,'sine',1.5,.11]
};
// Semitones, inter-note spacing in seconds, gain.
export const cues={
  button:[[0],0,.046],select:[[0],0,.082],start:[[0,7],.075,.085],
  recall:[[7,0],.05,.06],hit:[[4,7],.054,.09],perfect:[[4,7,12],.055,.095],
  miss:[[0,-5],.095,.08],combo:[[7,12,16],.055,.083],
  level:[[0,7,12],.07,.064],complete:[[0,4,7,12],.087,.09],
  record:[[4,7,12,16,19],.076,.092],victory:[[0,7,12,16],.088,.086],
  defeat:[[7,4,0,-5],.095,.07]
};
export function createFeedback(settings){
  let ctx,master,turn=0,lastTap=-Infinity;
  function unlock(){
    if(!settings.sound||!window.AudioContext)return;
    try{
      if(!ctx){
        ctx=new AudioContext({latencyHint:'interactive'});
        master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination);
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{ctx=null}
  }
  function mute(){
    if(master)master.gain.setTargetAtTime(settings.sound?.9:0,ctx.currentTime,.006);
  }
  function vibrate(event){
    if(!settings.haptic||['level','recall','start'].includes(event))return;
    const now=performance.now();
    if(now-lastTap<48)return;
    lastTap=now;
    const type=event==='miss'||event==='defeat'?2:
      ['perfect','record','victory','complete','combo'].includes(event)?1:0;
    try{
      if(window.Device?.feedback)window.Device.feedback(type);
      else if(window.Device?.tap)window.Device.tap();
      else navigator.vibrate?.([8,17,24][type]);
    }catch{/* Device or user policy can disable vibration. */}
  }
  function play(event,r={},wait=0){
    if(!wait)vibrate(event);
    if(!settings.sound)return;
    unlock();
    if(!ctx)return;
    const [base,wave,harmonic,decay]=voices[r.game]||voices.menu;
    const [notes,spacing,volume]=cues[event];
    const shift=event==='select'?[0,2,4,7][turn++%4]:
      ['miss','button','defeat'].includes(event)?0:Math.min(5,Math.floor((r.combo||0)/3))+Math.min(3,Math.floor((r.level||0)/6));
    const duration=event==='button'?.066:decay;
    const t=ctx.currentTime+wait+.002;
    notes.forEach((note,i)=>{
      const at=t+spacing*i;
      const pitch=base*2**((note+shift)/12);
      for(const overtone of [false,true]){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        const length=overtone?duration*.42:duration;
        osc.type=overtone?'sine':wave;
        osc.frequency.value=pitch*(overtone?harmonic:1);
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(volume*(overtone?.32:1),at+.004);
        gain.gain.exponentialRampToValueAtTime(.0001,at+length);
        osc.connect(gain).connect(master);osc.start(at);osc.stop(at+length+.005);
      }
    });
  }
  return {play,unlock,mute};
}
export function burst(node,count=9){
  if(!node||matchMedia('(prefers-reduced-motion: reduce)').matches||!node.animate)return;
  const rect=node.getBoundingClientRect();
  const root=node.closest('dialog')||document.body;
  for(let i=0;i<count;i++){
    const dot=document.createElement('i'),a=Math.PI*2*i/count,d=26+Math.random()*(count>10?80:30);
    dot.className='spark';
    dot.style.left=rect.left+rect.width*.5+'px';
    dot.style.top=rect.top+rect.height*.5+'px';
    dot.style.background=['#ffbe02','#ff6432','#00c6c5','#fff7cc'][i%4];
    root.append(dot);
    const anim=dot.animate([{opacity:1,transform:'scale(.9)'},{opacity:0,
      transform:'translate('+Math.sin(a)*d+'px,'+(Math.cos(a)*d-12)+'px) rotate(150deg) scale(.45)'}],
      {easing:'cubic-bezier(.17,.7,.29,1)',duration:count>10?760:430});
    anim.onfinish=()=>dot.remove();
  }
}
