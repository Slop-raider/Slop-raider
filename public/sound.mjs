// Everything you hear is made here, from tones and one second of noise.
let audio,out,hiss,mute=false,beat=0,next=0,run=0,lastBite=0;

export const setMute=on=>{mute=on;if(out)out.gain.value=on?0:.9;};
export function unlock(){
  try{
    if(!audio){
      audio=new AudioContext();
      out=audio.createGain();
      out.gain.value=mute?0:.9;
      const squeeze=audio.createDynamicsCompressor();
      out.connect(squeeze);squeeze.connect(audio.destination);
      hiss=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
      const data=hiss.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
export const rest=()=>{if(audio?.state==='running')audio.suspend().catch(()=>{});};
function fade(vol,at,len){
  const gain=audio.createGain();
  gain.gain.setValueAtTime(vol,at);
  gain.gain.exponentialRampToValueAtTime(.0001,at+len);
  gain.connect(out);
  return gain;
}
function tone(hz,to,len,delay=0,wave='square',vol=.05,at=audio?.currentTime+delay){
  if(!audio||mute)return;
  const osc=audio.createOscillator();
  osc.type=wave;
  osc.frequency.setValueAtTime(hz,at);
  osc.frequency.exponentialRampToValueAtTime(to,at+len);
  osc.connect(fade(vol,at,len));
  osc.start(at);osc.stop(at+len);
}
function crunch(hz,len,vol,delay=0,at=audio?.currentTime+delay){
  if(!audio||mute)return;
  const src=audio.createBufferSource(),band=audio.createBiquadFilter();
  src.buffer=hiss;
  band.type='bandpass';band.Q.value=1.2;
  band.frequency.setValueAtTime(hz,at);
  band.frequency.exponentialRampToValueAtTime(hz*.35,at+len);
  src.connect(band);band.connect(fade(vol,at,len));
  src.start(at,Math.random()*.6,len);
}
const chord=(notes,gap,len=.25,wave='square',vol=.045)=>notes.forEach((n,i)=>tone(n,n,len,i*gap,wave,vol));
const scale=[0,2,4,7,9];
const note=n=>262*2**((scale[((n%5)+5)%5]+12*Math.floor(n/5))/12);

export const play={
  // `share` is the bite's size next to the slop. Quick bites climb the scale.
  bite(share){
    if(!audio)return;
    const now=audio.currentTime;
    run=now-lastBite<.9?Math.min(run+1,14):0;
    if(now-lastBite<.028)return;
    lastBite=now;
    const hz=note(run);
    tone(hz*.6,hz*1.5,.085,0,'sine',.2);
    if(share>.35){
      crunch(1900-900*share,.07,.3*share);
      crunch(1300-600*share,.09,.35*share,.055);
      tone(190-80*share,60,.16,.02,'triangle',.3*share);
      tone(hz*2,hz*2,.1,.08,'square',.025);
    }
  },
  // far: from 1 right here down to nothing.
  shoot(far,hot){
    if(far<.04)return;
    tone(hot?460:340,hot?180:120,.085,0,'triangle',.06*far);
    tone(190,75,.09,0,'sine',.16*far);
    crunch(hot?1900:1200,.04,.07*far);
  },
  hit(){tone(740,1040,.045,0,'sine',.045);},
  sting(){tone(250,120,.11,0,'triangle',.08);crunch(750,.06,.12);},
  splat(far){
    if(far<.04)return;
    crunch(800,.2,.4*far);crunch(380,.26,.3*far,.05);tone(240,45,.28,0,'triangle',.24*far);
    if(far===1)chord([523,784,1047],.06,.18,'triangle',.06);
  },
  // A chest that has just found its legs, then on the run, and then flat on its lid.
  scream(far){
    if(far<.04)return;
    tone(420,1250,.16,0,'square',.07*far);
    for(let i=0;i<9;i++)tone(i%2?1120:1330,i%2?1330:1120,.075,.15+i*.07,'square',(.065-.004*i)*far);
    tone(1250,520,.22,.78,'square',.035*far);
  },
  yelp(far){
    if(far<.04)return;
    for(let i=0;i<4;i++)tone(i%2?1000:1240,i%2?1240:940,.07,i*.065,'square',.035*far);
  },
  trip(far){
    if(far<.04)return;
    tone(900,140,.24,0,'square',.05*far);tone(160,50,.18,.2,'triangle',.25*far);crunch(700,.14,.3*far,.2);
    chord([1568,1319,1760],.06,.09,'square',.025*far);
  },
  // A slime lets its air out, for `len` seconds after it has puffed up. deep: 0 squeaks and 1 rumbles.
  // Gives back what cuts it short.
  raspberry(far,deep,len,wait=.26){
    if(!audio||mute||far<.04)return null;
    const now=audio.currentTime,at=now+wait,end=at+len,hz=430*.15**deep,vol=(.05+.06*deep)*far;
    tone(hz*.8,hz*2.2,wait,0,'triangle',.07*far);
    const osc=audio.createOscillator(),lips=audio.createOscillator(),depth=audio.createGain(),flap=audio.createGain(),soft=audio.createBiquadFilter(),
      air=audio.createBufferSource(),band=audio.createBiquadFilter(),breath=audio.createGain(),all=audio.createGain();
    // The note wobbles all over the place and sinks at the end.
    osc.type='sawtooth';
    osc.frequency.setValueAtTime(hz*.7,at);
    const steps=Math.round(len/.11);
    for(let i=1;i<=steps;i++){
      const q=i/steps;
      osc.frequency.linearRampToValueAtTime(hz*(1.15-.55*q*q)*(.82+.4*Math.random()),at+len*q);
    }
    // Loose lips: the sound is chopped up, ever slower, until it only sputters.
    lips.type='square';
    lips.frequency.setValueAtTime(38-14*deep,at);
    lips.frequency.linearRampToValueAtTime(26-9*deep,at+len*.7);
    lips.frequency.linearRampToValueAtTime(8-2*deep,end);
    depth.gain.setValueAtTime(.42,at);
    flap.gain.setValueAtTime(.58,at);
    lips.connect(depth);depth.connect(flap.gain);
    soft.type='lowpass';soft.frequency.setValueAtTime(3400-2300*deep,at);
    air.buffer=hiss;air.loop=true;
    band.type='bandpass';band.Q.value=.8;band.frequency.setValueAtTime(3200-2300*deep,at);
    breath.gain.setValueAtTime(.8,at);
    osc.connect(soft);soft.connect(flap);air.connect(band);band.connect(breath);breath.connect(flap);
    all.gain.setValueAtTime(.0001,now);
    all.gain.setValueAtTime(.0001,at);
    all.gain.linearRampToValueAtTime(vol,at+.03);
    all.gain.linearRampToValueAtTime(vol*.75,at+len*.75);
    all.gain.linearRampToValueAtTime(.0001,end);
    flap.connect(all);all.connect(out);
    for(const s of [osc,lips,air]){s.start(at);s.stop(end+.02);}
    return ()=>{
      const t=audio.currentTime;
      if(t>=end)return;
      all.gain.cancelScheduledValues(t);
      all.gain.setTargetAtTime(0,t,.015);
      for(const s of [osc,lips,air])s.stop(Math.max(t,at)+.1);
    };
  },
  plop(far){
    if(far<.04)return;
    tone(300,70,.09,0,'triangle',.2*far);crunch(900,.09,.22*far,.02);
  },
  // A lock nearby has just opened.
  glint(){chord([1568,2349],.06,.22,'sine',.035);},
  // You just grew bigger than the Slop King.
  crown(){chord([1047,1319,1568,2093],.05,.24,'triangle',.09);tone(2093,2093,.28,.16,'sine',.06);},
  hop(){tone(240,420,.1,0,'sine',.1);},
  hurt(){tone(210,65,.26,0,'triangle',.14);crunch(600,.16,.22);run=0;},
  bump(){tone(210,330,.11,0,'sine',.12);tone(300,190,.12,.07,'sine',.08);},
  spot(){tone(520,520,.07,0,'triangle',.055);tone(690,690,.12,.09,'triangle',.055);},
  // A hunter behind my back is about to jump.
  alarm(){for(let i=0;i<2;i++){tone(1175,1175,.055,i*.085,'square',.06);tone(1760,1760,.055,i*.085,'triangle',.09);}},
  windup(){tone(150,360,.36,0,'triangle',.045);},
  clang(){tone(1320,1250,.3,0,'square',.05);tone(1980,1900,.25,.01,'square',.03);},
  leap(){tone(190,620,.2,0,'triangle',.18);},
  // Feet tuck back into the slop with a little squeak (rubbery and deeper for Frog Boots).
  squeak(boots){
    if(boots){
      tone(420,820,.07,0,'sine',.09);
      tone(820,480,.06,.06,'triangle',.065);
      tone(180,90,.08,0,'triangle',.08);
      return;
    }
    tone(680,1180,.055,0,'sine',.075);
    tone(1180,740,.05,.048,'sine',.055);
    tone(320,520,.04,.01,'triangle',.035);
  },
  land(){tone(150,45,.18,0,'triangle',.3);crunch(500,.12,.3);},
  relic(){chord([523,659,784,1047,1319],.055,.22,'square',.05);},
  fade(){tone(660,220,.2,0,'triangle',.1);},
  tier(){chord([392,523,659,784],.075,.3,'square',.05);tone(98,98,.4,0,'triangle',.25);},
  reward(){chord([784,988,1175,1568],.08,.35,'triangle',.14);},
  king(){tone(110,55,.9,0,'sawtooth',.13);tone(116,58,.9,.05,'sawtooth',.13);crunch(300,.8,.4);},
  feast(){[0,.12,.24,.4].forEach((d,i)=>{crunch(1500-260*i,.13,.5,d);tone(170-25*i,50,.2,d,'triangle',.35);});chord([523,659,784,1047,1319,1568],.07,.5);},
  // The last call begins, its last seconds tick by, and then the moon comes whistling down.
  call(){for(let i=0;i<3;i++){tone(988,988,.4,.35+i*.24,'triangle',.13);tone(1976,1976,.22,.35+i*.24,'sine',.05);}},
  tick(seconds){
    const hz=seconds>1?1047:1568;
    tone(hz,hz,.1,0,'square',.09);tone(hz*2,hz*2,.07,0,'triangle',.12);tone(150,60,.12,0,'triangle',.3);crunch(3200,.03,.25);
  },
  moon(){tone(1400,90,3.8,0,'sine',.09);tone(40,72,4,0,'sawtooth',.05);},
  flat(){tone(120,28,.9,0,'triangle',.5);crunch(900,.7,.6);chord([330,294,262,196],.16,.3,'triangle',.12);},
  start(){tone(392,523,.14);tone(784,784,.24,.09);},
  // deep: 0 for a coin to 1 for the moon.
  burp(deep){
    const hz=230-175*deep,beats=3+Math.round(6*deep);
    for(let i=0;i<beats;i++){
      const up=1+.35*Math.sin((i+1)/beats*3);
      tone(hz*up,hz*up*.72,.06+.03*deep,i*(.03+.015*deep),'sawtooth',.035+.075*deep);
    }
    crunch(520-300*deep,.1+.25*deep,.06+.2*deep);
  },
  tap(){tone(520,700,.06);}
};

// A warm, relaxed groove that lifts gently as the slop grows.
const bass=[0,0,5,0,3,3,8,3,1,1,6,1,4,4,3,2], tune=[10,12,-1,14,12,-1,10,9,-1,10,12,-1,9,7,-1,8];
export function music(tier,danger){
  if(!audio||mute||audio.state!=='running')return;
  const now=audio.currentTime,step=.21-.004*tier;
  if(next<now)next=now+.03;
  while(next<now+.14){
    const i=beat%16,bar=Math.floor(beat/16)%4;
    if(i%2===0)tone(note(bass[i]-10),note(bass[i]-10),step*1.6,0,'triangle',.11,next);
    if(i%4===2)crunch(danger?2800:5000,.03,.022,0,next);
    const n=tune[(i+bar*3)%16];
    if(n>=0&&(bar!==3||i<8))tone(note(n-(danger?5:0)),note(n-(danger?5:0)),step*.95,0,'sine',.028,next);
    beat++;next+=step;
  }
}
