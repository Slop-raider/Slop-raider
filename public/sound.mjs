// Everything you hear is made here, from tones and one second of noise.
let audio,out,hiss,mute=false,beat=0,next=0;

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
function tone(hz,to,len,delay=0,wave='triangle',vol=.08,at=audio?.currentTime+delay){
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
const chord=(notes,gap,len=.25,wave='triangle',vol=.09)=>notes.forEach((n,i)=>tone(n,n,len,i*gap,wave,vol));
const scale=[0,2,4,7,9],note=n=>262*2**((scale[((n%5)+5)%5]+12*Math.floor(n/5))/12);

// A short nasal squawk with a quick catch in the pitch as the bill opens.
function quack(pitch,delay,level){
  if(!audio||mute)return;
  const at=audio.currentTime+delay,voice=audio.createOscillator(),bill=audio.createBiquadFilter();
  voice.type='sawtooth';
  voice.frequency.setValueAtTime(pitch*.72,at);
  voice.frequency.exponentialRampToValueAtTime(pitch,at+.035);
  voice.frequency.exponentialRampToValueAtTime(pitch*.58,at+.16);
  bill.type='bandpass';bill.Q.value=2.6;
  bill.frequency.setValueAtTime(pitch*3,at);
  bill.frequency.exponentialRampToValueAtTime(pitch*1.9,at+.16);
  const gain=fade(level,at+.085,.085);
  gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(level,at+.015);
  voice.connect(bill);bill.connect(gain);voice.start(at);voice.stop(at+.17);
}
export const play={
  tap(){tone(520,700,.06,0,'sine',.09);},
  start(){tone(392,523,.14,0,'triangle',.1);tone(784,784,.24,.09);},
  // Out of my own slop, and back with some more. share: percent of the island.
  quack(){quack(490,0,.19);},
  cheer(n){for(let i=0;i<Math.min(n,4);i++)quack(630+i*47,.05+i*.055,.105);},
  plop(){tone(460,1280,.105,0,'sine',.13);crunch(1800,.05,.06);},
  land(share){
    const n=Math.min(7,2+Math.floor(share*2));
    crunch(700,.16,.22);tone(130,60,.2,0,'sine',.3);
    for(let i=0;i<n;i++)tone(note(i+3),note(i+3),.2,.04+i*.045,'triangle',.075);
  },
  coin(i=0){tone(988,988,.05,i*.05,'square',.03);tone(1319,1319,.16,.05+i*.05,'square',.03);},
  chest(){chord([523,659,784,1047,1319],.055,.24,'triangle',.1);},
  splat(far=1){if(far<.05)return;crunch(800,.2,.4*far);crunch(380,.26,.3*far,.05);tone(240,45,.28,0,'triangle',.24*far);},
  kill(){chord([523,784,1047],.06,.2,'triangle',.1);},
  dead(){crunch(600,.35,.5);tone(330,60,.5,0,'sawtooth',.09);chord([392,370,349,262],.13,.24,'triangle',.1);},
  alarm(){tone(1175,1175,.055,0,'square',.05);tone(1568,1568,.055,.08,'square',.05);},
  clang(){tone(1320,1250,.25,0,'square',.04);tone(1980,1900,.2,.01,'square',.025);},
  crown(){chord([1047,1319,1568,2093],.05,.24,'triangle',.09);},
  // A puff of brass as the rim hits, then a soft wobble.
  toot(level=1){
    if(!audio||mute)return;
    const at=audio.currentTime;
    for(const [multiple,wave,vol] of [[1,'sawtooth',.085],[2,'triangle',.11],[3,'sine',.04]]){
      const horn=audio.createOscillator(),gain=fade(vol*level,at+.18,.22);
      horn.type=wave;
      gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(vol*level,at+.02);
      horn.frequency.setValueAtTime(244*multiple,at);
      for(const [delay,hz] of [[.055,403],[.12,389],[.18,397],[.35,330]])
        horn.frequency.exponentialRampToValueAtTime(hz*multiple,at+delay);
      horn.connect(gain);horn.start(at);horn.stop(at+.4);
    }
  },
  whistle(){
    tone(1020,1910,.17,0,'sine',.12);tone(1790,980,.36,.13,'sine',.115);
    crunch(3200,.24,.055);
  },
  king(){tone(110,55,.7,0,'sawtooth',.12);crunch(300,.6,.4);chord([523,659,784,1047,1319,1568],.08,.5,'triangle',.1);},
  // The volcano: far off, rising, blowing up and giving up.
  rumble(far=1){for(let i=0;i<4;i++)crunch(150-i*12,.5,.5*far,i*.34);tone(52,38,1.7,0,'sawtooth',.13*far);},
  rise(far=1){crunch(420,.5,.4*far);tone(70,230,.4,0,'triangle',.2*far);tone(523,784,.18,.3,'triangle',.08*far);},
  erupt(far=1){crunch(900,.9,.6*far);crunch(190,1.1,.6*far,.04);tone(170,34,.9,0,'sawtooth',.2*far);for(let i=0;i<6;i++)tone(500+i*90,1100+i*120,.22,.1+i*.09,'sine',.05*far);},
  burp(far=1){tone(150,62,.42,0,'sawtooth',.16*far);tone(110,48,.3,.1,'square',.05*far);tone(330,196,.6,.55,'triangle',.08*far);},
  drip(far=1){if(far<.05)return;crunch(800,.12,.2*far);tone(210,70,.14,0,'sine',.16*far);},
  // The lost duckling and its giant grateful mum.
  peep(far=1){if(far<.05)return;tone(1280,1720,.08,0,'sine',.1*far);tone(1420,1880,.09,.12,'sine',.11*far);},
  bigQuack(far=1){
    if(!audio||mute||far<.05)return;
    const at=audio.currentTime,voice=audio.createOscillator(),bill=audio.createBiquadFilter();
    voice.type='sawtooth';
    voice.frequency.setValueAtTime(145,at);
    voice.frequency.exponentialRampToValueAtTime(220,at+.06);
    voice.frequency.exponentialRampToValueAtTime(112,at+.42);
    bill.type='bandpass';bill.Q.value=2.4;
    bill.frequency.setValueAtTime(640,at);
    bill.frequency.exponentialRampToValueAtTime(340,at+.42);
    const gain=fade(.34*far,at+.18,.26);
    gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(.34*far,at+.03);
    voice.connect(bill);bill.connect(gain);voice.start(at);voice.stop(at+.45);
    tone(95,38,.36,0,'sine',.36*far);crunch(260,.34,.38*far);
  },
  stomp(far=1){if(far<.05)return;tone(115,44,.16,0,'sine',.24*far);crunch(340,.14,.22*far);},
  bonk(far=1){if(far<.05)return;tone(420,130,.18,0,'triangle',.22*far);tone(660,520,.14,.12,'sine',.1*far);tone(540,760,.16,.24,'sine',.1*far);},
  wink(far=1){if(far<.05)return;tone(988,1319,.08,0,'sine',.1*far);tone(1568,2093,.16,.07,'triangle',.1*far);},
  bigSplash(far=1){if(far<.05)return;crunch(1100,.65,.48*far);crunch(420,.8,.42*far,.08);tone(240,65,.45,0,'sine',.26*far);},
  // Ghosts: cross, off to work, behind somebody's back, and gone.
  hmpf(far=1){if(far<.05)return;tone(210,120,.13,0,'sawtooth',.07*far);crunch(620,.12,.12*far,.02);},
  cheerUp(far=1){if(far<.05)return;tone(330,880,.26,0,'sine',.13*far);tone(660,1320,.2,.16,'triangle',.07*far);},
  boo(far=1){if(far<.05)return;tone(300,480,.16,0,'sine',.13*far);tone(480,250,.45,.15,'sine',.13*far);tone(604,322,.4,.17,'triangle',.035*far);},
  poof(far=1){if(far<.05)return;crunch(1500,.16,.16*far);tone(520,180,.16,0,'sine',.08*far);},
  // Hermit crab: knock-knock arrival, loud plop, embarrassed squeak, armor shatter and reclaim.
  knock(far=1){if(far<.05)return;for(const d of [0,.12]){tone(420,240,.05,d,'triangle',.16*far);crunch(1200,.04,.16*far,d);}},
  crabPlop(far=1){if(far<.05)return;tone(210,980,.14,0,'sine',.28*far);tone(150,520,.1,.02,'triangle',.18*far);crunch(1600,.05,.22*far);},
  squeak(far=1){if(far<.05)return;tone(1450,1960,.07,.08,'sine',.11*far);tone(1820,1300,.09,.16,'sine',.1*far);},
  shatter(far=1){if(far<.05)return;crunch(2400,.22,.38*far);crunch(1100,.28,.3*far,.03);tone(1760,1200,.08,.02,'triangle',.1*far);tone(2200,1600,.07,.06,'sine',.08*far);tone(240,640,.18,.05,'triangle',.16*far);},
  reclaim(far=1){if(far<.05)return;tone(520,880,.09,0,'sine',.12*far);tone(740,420,.14,.1,'triangle',.12*far);},
  // The sleeping cannon: a snore, a gulp, BOOM, ducklings after it, and whoever stood in the way.
  snore(far=1){if(far<.05)return;crunch(300,.5,.16*far);tone(92,66,.55,0,'sawtooth',.07*far);tone(880,1320,.3,.6,'sine',.05*far);},
  gulp(far=1){if(far<.05)return;tone(420,95,.22,0,'sine',.3*far);tone(160,310,.12,.24,'triangle',.18*far);crunch(500,.08,.2*far,.2);},
  tick(){tone(740,740,.05,0,'square',.035);},
  boom(far=1){if(far<.05)return;crunch(520,.5,.62*far);crunch(140,.8,.6*far,.02);tone(160,32,.6,0,'triangle',.4*far);tone(420,1500,.7,.1,'sine',.06*far);},
  popDuck(i=0){tone(300+i*40,980+i*70,.09,0,'sine',.16);crunch(1500,.05,.1);quack(600+i*45,.05,.07);},
  boing(far=1){if(far<.05)return;for(let i=0;i<4;i++)tone(190+i*50,440+i*70,.1,i*.09,'triangle',.17*far*(1-i*.2));},
  // The sneaky raccoon: psst whisper, salute sting, land yoink, happy chitter, and caught squeak.
  psst(far=1){if(far<.05)return;crunch(3800,.12,.18*far);crunch(4400,.14,.14*far,.14);},
  salute(far=1){if(far<.05)return;tone(392,523,.07,0,'triangle',.12*far);tone(659,784,.12,.07,'triangle',.13*far);tone(1047,1047,.14,.14,'sine',.09*far);},
  yoink(far=1){if(far<.05)return;tone(240,920,.14,0,'sine',.24*far);crunch(900,.1,.22*far,.03);tone(720,1180,.09,.12,'triangle',.14*far);},
  chitter(far=1){if(far<.05)return;for(let i=0;i<4;i++)tone(1100+i*180,1520+i*160,.06,i*.055,'sine',.12*far);crunch(1100,.14,.2*far,.06);},
  raccoonSqueak(far=1){if(far<.05)return;tone(1680,2240,.08,0,'sine',.18*far);tone(1960,1120,.12,.08,'sine',.14*far);crunch(1200,.14,.22*far,.04);},
  // The beach ball: boing?, a header, a bounce (each one a bit higher than the last), and BANG.
  ballHello(far=1){if(far<.05)return;tone(180,420,.13,0,'sine',.17*far);tone(260,620,.2,.17,'sine',.17*far);},
  header(far=1){if(far<.05)return;crunch(520,.09,.42*far);tone(150,620,.17,0,'triangle',.3*far);tone(310,1240,.2,.03,'sine',.13*far);},
  bop(i=0,far=1,beach=false){if(far<.05)return;const hz=note(i%8);tone(hz*.5,hz,.13,0,'sine',.22*far);crunch(420,.07,.2*far);if(beach)tone(hz*2,hz*3,.14,.05,'triangle',.08*far);},
  ballPop(far=1){if(far<.05)return;crunch(2600,.12,.8*far);crunch(700,.3,.55*far,.01);tone(420,40,.24,0,'square',.13*far);for(let i=0;i<5;i++)tone(note(i*2+5),note(i*2+5),.16,.14+i*.05,'triangle',.07*far);},
  // Two tails: a squeaky pull and a twang, the bow slipping loose, wings that clap, and one loop for two.
  knot(far=1){if(far<.05)return;tone(300,740,.13,0,'triangle',.17*far);tone(440,1080,.13,.09,'triangle',.15*far);tone(1319,1319,.22,.22,'sine',.12*far);tone(1568,1568,.26,.29,'sine',.1*far);},
  loosen(far=1){if(far<.05)return;tone(700,330,.2,0,'triangle',.13*far);crunch(2200,.09,.1*far,.12);},
  five(far=1,n=1){if(far<.05)return;crunch(2300,.06,.42*far);crunch(1300,.05,.26*far,.015);tone(note(6+n*2),note(6+n*2),.13,.01,'triangle',.08*far);if(n===3)quack(690,.08,.1*far);},
  unite(far=1){if(far<.05)return;[0,2,4,5,7].forEach((n,i)=>{tone(note(n+3),note(n+3),.32,i*.07,'triangle',.09*far);tone(note(n+5),note(n+5),.32,i*.07+.03,'sine',.07*far);});},
  // Night cycle: warm sunset chime, cozy owl hoot, joyful rooster crow, fireflies, fireworks and lantern puffs.
  sunset(){chord([587,523,440,392],.11,.36,'sine',.07);},
  owl(){
    if(!audio||mute)return;
    const at=audio.currentTime;
    for(const [d,hz0,hz1,len,vol] of [[0,430,375,.28,.13],[.36,415,435,.13,.11],[.5,435,345,.52,.14]]){
      const osc=audio.createOscillator(),g=fade(vol,at+d+len*.4,len*.6);
      osc.type='sine';
      g.gain.setValueAtTime(.0001,at+d);g.gain.linearRampToValueAtTime(vol,at+d+.04);
      osc.frequency.setValueAtTime(hz0,at+d);
      osc.frequency.exponentialRampToValueAtTime(hz1,at+d+len);
      osc.connect(g);osc.start(at+d);osc.stop(at+d+len+.02);
    }
  },
  rooster(){
    if(!audio||mute)return;
    const at=audio.currentTime;
    for(const [d,hz0,hz1,len,vol] of [[0,620,880,.11,.12],[.13,780,1040,.1,.12],[.25,920,1240,.12,.13],[.4,1260,820,.58,.15]]){
      const osc=audio.createOscillator(),band=audio.createBiquadFilter(),g=fade(vol,at+d+len*.35,len*.65);
      osc.type='sawtooth';
      band.type='bandpass';band.Q.value=3.2;band.frequency.setValueAtTime(hz0*2.1,at+d);
      g.gain.setValueAtTime(.0001,at+d);g.gain.linearRampToValueAtTime(vol,at+d+.02);
      osc.frequency.setValueAtTime(hz0,at+d);osc.frequency.exponentialRampToValueAtTime(hz1,at+d+len);
      osc.connect(band);band.connect(g);osc.start(at+d);osc.stop(at+d+len+.02);
    }
  },
  firefly(n=1){const hz=note(7+Math.min(10,n));tone(hz,hz*1.25,.14,0,'sine',.09);tone(hz*1.5,hz*1.5,.16,.05,'triangle',.045);},
  flyScatter(far=1){if(far<.05)return;for(let i=0;i<4;i++)tone(1400-i*210,1100-i*190,.12,i*.045,'sine',.07*far);},
  rocket(far=1,delay=0){if(far<.05)return;tone(360,1520,.38,delay,'sine',.055*far);crunch(2600,.34,.08*far,delay);},
  firework(far=1){if(far<.05)return;crunch(1800,.22,.34*far);crunch(620,.34,.26*far,.03);tone(220,58,.2,0,'triangle',.16*far);for(let i=0;i<4;i++)tone(note(9+i*2),note(10+i*2),.18,.04+i*.04,'sine',.05*far);},
  puff(fail=false){crunch(3200,.12,.14);if(fail)tone(480,760,.11,.18,'sine',.07);else tone(520,280,.1,.08,'sine',.05);},
  // Ducklings guessing your drawing: bright curious twin-peep for a match, dry funny boop for a potato.
  guess(matched=true){
    if(matched){quack(660,0,.09);tone(784,1047,.12,.06,'triangle',.06);tone(1047,1319,.16,.15,'sine',.05);}
    else{quack(430,0,.08);tone(310,230,.12,.09,'triangle',.055);}
  },
  // Bottles: glass on sand, picked up, the cork, one word after the other, a stamp on paper, and off into the sea.
  clink(far=1){if(far<.05)return;tone(2093,2050,.32,0,'sine',.07*far);tone(3136,3080,.2,.012,'sine',.04*far);tone(2349,2300,.26,.15,'sine',.045*far);},
  scoop(){tone(1568,1568,.1,0,'sine',.08);tone(2093,2093,.22,.08,'sine',.08);crunch(1400,.07,.08);},
  cork(far=1){if(far<.05)return;tone(260,1250,.07,0,'sine',.3*far);crunch(1900,.05,.3*far);for(let i=0;i<3;i++)tone(700+i*130,900+i*160,.06,.14+i*.07,'sine',.05*far);},
  speak(n){quack(520-n*45,0,.08);quack(560-n*50,.13,.06);},
  stamped(){tone(190,90,.09,0,'triangle',.24);crunch(700,.05,.2);tone(1047,1047,.16,.09,'triangle',.07);tone(1319,1319,.2,.17,'triangle',.07);},
  toss(){tone(420,900,.28,0,'sine',.08);crunch(1000,.4,.28,.62);tone(260,90,.25,.62,'sine',.16);},
  page(){crunch(2600,.06,.07);tone(480,620,.05,0,'sine',.04);},
  reward(){chord([784,988,1175,1568],.08,.35,'triangle',.13);},
  buy(){chord([659,784,988,1319],.06,.22,'square',.04);}
};
// A bouncy groove. It gets busier while I am out on a limb.
const bass=[0,-1,0,5,-1,5,3,-1,0,-1,0,6,-1,6,4,2],tune=[10,-1,12,14,-1,12,10,9,-1,12,-1,14,15,-1,12,-1];
export function music(out_,danger){
  if(!audio||mute||audio.state!=='running')return;
  const now=audio.currentTime,step=.155;
  if(next<now)next=now+.03;
  while(next<now+.14){
    const i=beat%16,bar=Math.floor(beat/16)%8,b=bass[i];
    if(b>=0)tone(note(b-10+(bar>3?1:0)),note(b-10+(bar>3?1:0)),step*1.5,0,'triangle',.1,next);
    if(i%4===0)tone(120,45,.1,0,'sine',.13,next);
    if(i%4===2)crunch(danger?2800:5200,.03,.03,0,next);
    if(out_&&i%2)crunch(7000,.02,.018,0,next);
    const n=tune[(i+bar*3)%16];
    if(n>=0&&bar%4!==3)tone(note(n-(danger?5:0)),note(n-(danger?5:0)),step*.9,0,'sine',.026,next);
    beat++;next+=step;
  }
}
