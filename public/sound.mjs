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
    tone(hot?620:430,hot?150:90,.09,0,'square',.045*far);
    tone(210,60,.1,0,'sine',.22*far);
    crunch(hot?2600:1500,.05,.16*far);
  },
  hit(){tone(880,1250,.045,0,'square',.035);},
  sting(){tone(300,110,.12,0,'sawtooth',.06);crunch(900,.08,.2);},
  splat(far){
    if(far<.04)return;
    crunch(900,.22,.55*far);crunch(420,.3,.4*far,.05);tone(260,40,.3,0,'triangle',.3*far);
    if(far===1)chord([523,784,1047],.06,.18,'square',.045);
  },
  hop(){tone(240,420,.1,0,'sine',.12);},
  hurt(){tone(240,50,.32,0,'sawtooth',.09);crunch(700,.2,.35);run=0;},
  bump(){tone(210,330,.11,0,'sine',.16);tone(300,190,.12,.07,'sine',.1);},
  spot(){tone(620,620,.06,0,'square',.05);tone(930,930,.12,.08,'square',.05);},
  windup(){tone(150,420,.32,0,'sawtooth',.03);},
  cut(){crunch(4200,.08,.22);tone(1500,700,.09,0,'triangle',.08);},
  clang(){tone(1320,1250,.3,0,'square',.05);tone(1980,1900,.25,.01,'square',.03);},
  leap(){tone(190,620,.2,0,'triangle',.18);},
  land(){tone(150,45,.18,0,'triangle',.3);crunch(500,.12,.3);},
  relic(){chord([523,659,784,1047,1319],.055,.22,'square',.05);},
  fade(){tone(660,220,.2,0,'triangle',.1);},
  tier(){chord([392,523,659,784],.075,.3,'square',.05);tone(98,98,.4,0,'triangle',.25);},
  reward(){chord([784,988,1175,1568],.08,.35,'triangle',.14);},
  king(){tone(110,55,.9,0,'sawtooth',.13);tone(116,58,.9,.05,'sawtooth',.13);crunch(300,.8,.4);},
  feast(){[0,.12,.24,.4].forEach((d,i)=>{crunch(1500-260*i,.13,.5,d);tone(170-25*i,50,.2,d,'triangle',.35);});chord([523,659,784,1047,1319,1568],.07,.5);},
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

// A small bouncy loop that speeds up as the slop grows.
const bass=[0,0,5,0,3,3,8,3,1,1,6,1,4,4,3,2], tune=[10,12,-1,14,12,-1,10,9,-1,10,12,-1,9,7,-1,8];
export function music(tier,danger){
  if(!audio||mute||audio.state!=='running')return;
  const now=audio.currentTime,step=.158-.006*tier;
  if(next<now)next=now+.03;
  while(next<now+.14){
    const i=beat%16,bar=Math.floor(beat/16)%4;
    if(i%2===0)tone(note(bass[i]-10),note(bass[i]-10),step*1.6,0,'triangle',.13,next);
    if(i%4===2)crunch(danger?3000:6500,.035,.05,0,next);
    const n=tune[(i+bar*3)%16];
    if(n>=0&&(bar!==3||i<8))tone(note(n-(danger?6:0)),note(n-(danger?6:0)),step*.9,0,'square',.012,next);
    beat++;next+=step;
  }
}
