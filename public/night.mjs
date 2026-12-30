// Night sky palette, mood calculation, and ready-made stamps for lanterns, eyes, fireflies and glows.
// Everything is flat hex colors and cached stamps so phones stay fast without real lighting.
import {HZ} from './world.mjs';
import {INK,PAPER,YELLOW,disc,poly,slab,star,mix} from './look.mjs';
import {stamp} from './stamp.mjs';

const DAY={sea:'#2fb5cf',foam1:'#45c6db',foam2:'#8ee6ea',beach:'#b98a4c',sand:'#f8edcf',checker:'#f0dfb4',dark:0};
const ORANGE={sea:'#e07240',foam1:'#f49456',foam2:'#ffd296',beach:'#9c5533',sand:'#f2a96e',checker:'#de8f54',dark:.28};
const DUSK={sea:'#3a346e',foam1:'#554a8c',foam2:'#8a76b5',beach:'#4b3b63',sand:'#4c4470',checker:'#3f3761',dark:.68};
const DEEP={sea:'#0b1433',foam1:'#162757',foam2:'#294480',beach:'#1c2547',sand:'#152042',checker:'#111a37',dark:1};
const DAWN={sea:'#5fa3c7',foam1:'#88bdd4',foam2:'#ffe1a8',beach:'#c28657',sand:'#f7cf9c',checker:'#ebb883',dark:.22};

function blend(a,b,u){
  return {
    sea:mix(a.sea,b.sea,u),foam1:mix(a.foam1,b.foam1,u),foam2:mix(a.foam2,b.foam2,u),
    beach:mix(a.beach,b.beach,u),sand:mix(a.sand,b.sand,u),checker:mix(a.checker,b.checker,u),
    dark:a.dark+(b.dark-a.dark)*u
  };
}
// 12 discrete sky steps so the ground picture only repaints a handful of times across sunset and dawn.
// 0: day, 1..6: sunset (day -> orange -> dusk -> deep blue), 7: full night, 8..11: dawn (deep blue -> warm sunrise -> day).
export const SKY=[
  DAY,
  blend(DAY,ORANGE,.48),
  ORANGE,
  blend(ORANGE,DUSK,.52),
  DUSK,
  blend(DUSK,DEEP,.58),
  blend(DUSK,DEEP,.86),
  DEEP,
  blend(DEEP,DAWN,.45),
  DAWN,
  blend(DAWN,DAY,.5),
  blend(DAWN,DAY,.82)
];

export function nightMood(night,now){
  if(!night||now<night.dusk||now>=night.end)return {phase:'day',dark:0,sunset:0,dawn:0,step:0,left:0};
  if(now<night.dark){
    const u=Math.max(0,Math.min(1,(now-night.dusk)/Math.max(1,night.dark-night.dusk)));
    const step=1+Math.min(5,Math.floor(u*6));
    return {phase:'sunset',dark:SKY[step].dark,sunset:u<.5?u*2:(1-u)*2,dawn:0,step,left:(night.dark-now)/HZ};
  }
  if(now<night.dawn){
    return {phase:'night',dark:1,sunset:0,dawn:0,step:7,left:(night.dawn-now)/HZ};
  }
  const u=Math.max(0,Math.min(1,(now-night.dawn)/Math.max(1,night.end-night.dawn)));
  const step=8+Math.min(3,Math.floor(u*4));
  return {phase:'dawn',dark:SKY[step].dark,sunset:0,dawn:Math.sin(u*Math.PI),step,left:(night.end-now)/HZ};
}

// Soft layered glow halo cached as one small picture.
function glowArt(c,main,light){
  c.globalAlpha=.14;disc(c,0,0,1,1,main);
  c.globalAlpha=.22;disc(c,0,0,.68,.68,main);
  c.globalAlpha=.3;disc(c,0,0,.38,.38,light);
  c.globalAlpha=1;
}
export function glow(c,key,main,light,r,scale){
  c.save();c.scale(r,r);
  stamp(c,'glow_'+key,Math.min(48,scale*r),-1.05,-1.05,2.1,2.1,g=>glowArt(g,main,light));
  c.restore();
}

// Tiny glowing paper lantern on a short stick. mode: 0 lit, 1 dim flicker, 2 blown out.
function lanternArt(c,mode){
  c.lineCap=c.lineJoin='round';
  if(mode===0){
    c.globalAlpha=.18;disc(c,0,.18,1.55,1.55,'#ff9626');
    c.globalAlpha=.32;disc(c,0,.18,.95,.95,YELLOW);
    c.globalAlpha=1;
  }else if(mode===1){
    c.globalAlpha=.15;disc(c,0,.18,.88,.88,'#ff9626');
    c.globalAlpha=1;
  }
  // Tiny hanging hook/string
  c.strokeStyle=INK;c.lineWidth=.14;c.beginPath();c.moveTo(0,-.58);c.lineTo(0,-.3);c.stroke();
  // Lantern body
  const fill=mode===0?'#ffb833':mode===1?'#d97829':'#8c899e';
  const core=mode===0?'#fff4a3':mode===1?'#ffd26b':'#b6b3c7';
  disc(c,0,.18,.44,.52,INK);
  disc(c,0,.18,.34,.42,fill);
  disc(c,0,.18,.21,.3,core);
  // Delicate paper ribs
  c.strokeStyle=mode===2?'#666278':'#cf6c19';c.lineWidth=.06;c.beginPath();
  c.moveTo(-.3,.05);c.quadraticCurveTo(0,.12,.3,.05);
  c.moveTo(-.3,.31);c.quadraticCurveTo(0,.38,.3,.31);
  c.stroke();
  // Top & bottom wooden caps
  slab(c,-.22,-.32,.44,.14,.05,INK);
  slab(c,-.2,.56,.4,.13,.05,INK);
  // Tiny tassel underneath
  c.strokeStyle=mode===2?'#7a768c':'#ff4f79';c.lineWidth=.08;c.beginPath();c.moveTo(0,.68);c.lineTo(0,.9);c.stroke();
}
export function lantern(c,mode,scale){
  stamp(c,'lantern'+mode,scale,-1.65,-1.45,3.3,3.3,g=>lanternArt(g,mode));
}

// A pair of glowing blinking eyes in the dark, with only a faint dark shadow behind them.
function nightEyesArt(c,blink){
  c.globalAlpha=.55;disc(c,0,-.62,1.02,.96,'#0a1026');c.globalAlpha=1;
  if(blink){
    c.strokeStyle='#e8f0ff';c.lineWidth=.12;c.lineCap='round';c.beginPath();
    for(const x of [-.32,.32]){c.moveTo(x-.2,-.76);c.quadraticCurveTo(x,-.66,x+.2,-.76);}
    c.stroke();
    return;
  }
  c.globalAlpha=.18;
  for(const x of [-.32,.32])disc(c,x,-.76,.46,.5,'#dbe8ff');
  c.globalAlpha=1;
  for(const x of [-.32,.32]){
    disc(c,x,-.76,.3,.35,INK);
    disc(c,x,-.76,.24,.29,'#fffbe6');
  }
}
function darkPupils(c){
  for(const x of [-.32,.32]){
    disc(c,x,-.76,.12,.14,INK);
    disc(c,x-.04,-.82,.045,.05,'#ffffff');
  }
}
export function nightEyes(c,{dir=0,t=0,scale=20}){
  const blink=(t*1.05)%3.2<.13;
  const ex=Math.cos(dir)*.18,ey=Math.sin(dir)*.12;
  c.save();c.translate(ex,ey);
  stamp(c,'nighteyes'+(blink?1:0),scale,-1.1,-1.7,2.2,2.1,g=>nightEyesArt(g,blink));
  if(!blink){
    c.save();c.translate(Math.cos(dir)*.08,Math.sin(dir)*.08);
    stamp(c,'nightpupils',scale,-.52,-1.05,1.04,.58,darkPupils);
    c.restore();
  }
  c.restore();
}

// One ready-made firefly stamp: soft warm yellow-green aura + bright little core + tiny wings.
function fireflyArt(c){
  c.globalAlpha=.18;disc(c,0,0,1.05,1.05,'#a8ff4f');
  c.globalAlpha=.36;disc(c,0,0,.62,.62,'#ffe966');
  c.globalAlpha=.7;
  disc(c,-.22,-.26,.22,.12,'#e6ffd6');
  disc(c,.22,-.26,.22,.12,'#e6ffd6');
  c.globalAlpha=1;
  disc(c,0,0,.3,.3,'#fffa9e');
  disc(c,0,0,.17,.17,'#ffffff');
}
export function firefly(c,scale){
  stamp(c,'firefly',scale,-1.15,-1.15,2.3,2.3,fireflyArt);
}

// Tiny golden star sparkle cached as a stamp (for the crown wearer at night).
export function sparkle(c,scale){
  stamp(c,'sparkle',scale,-1.1,-1.1,2.2,2.2,g=>star(g,0,0,1));
}

// Compact HUD icons for sunset, night, sunrise and firefly count.
function skyArt(c,kind){
  if(kind==='sunset'||kind==='dawn'){
    const top=kind==='sunset'?'#ff8d3b':'#ffd23f',bot=kind==='sunset'?'#ff4f79':'#ff9626';
    disc(c,0,.1,.78,.78,INK);
    disc(c,0,.1,.64,.64,top);
    disc(c,0,.22,.56,.44,bot);
    slab(c,-.92,.36,1.84,.36,.16,INK);
    slab(c,-.82,.44,1.64,.2,.08,'#2fb5cf');
  }else if(kind==='night'){
    disc(c,0,0,.82,.82,INK);
    disc(c,0,0,.66,.66,YELLOW);
    disc(c,.28,-.14,.56,.56,INK);
    star(c,.45,-.4,.26);
  }else{
    fireflyArt(c);
  }
}
export function skyIcon(c,kind,scale){
  stamp(c,'skyicon_'+kind,scale,-1.15,-1.15,2.3,2.3,g=>skyArt(g,kind));
}
