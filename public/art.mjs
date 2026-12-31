import {templates,names} from './stage.mjs';
export const ink='#191729', cream='#fff1c8', gold='#ffc359', red='#ef4636', mint='#68e1be';
let g;
export function pen(ctx){
  g=ctx; g.lineJoin='round';g.lineCap='round';g.textAlign='center';g.textBaseline='middle';
}
export function push(x=0,y=0,s=1,r=0,sy=s){
  g.save();g.translate(x,y);if(r)g.rotate(r);if(s!==1||sy!==1)g.scale(s,sy);
}
export function pop(){g.restore()}
export function grad(y,h,...colors){
  const c=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v));return c;
}
export function glow(x,y,r,col){
  const c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,col);c.addColorStop(1,'rgba(250,163,70,0)');
  dot(x,y,r,c);
}
function paint(fill,stroke,lw=4){
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
}
export function dot(x,y,r,fill,stroke,lw,h=r){
  g.beginPath();g.ellipse(x,y,r,h,0,0,Math.PI*2);paint(fill,stroke,lw);
}
export function box(x,y,w,h,r,fill,stroke,lw){
  g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();paint(fill,stroke,lw);
}
const paths=new Map();
export function path(str,fill,stroke,lw){
  let p=paths.get(str);
  if(!p){
    p=str.match(/[MLCQZ]|-?[0-9.]+/g).map(t=>isNaN(t)?t:Number(t));
    paths.set(str,p);
  }
  g.beginPath();
  for(let i=0;i<p.length;){
    const c=p[i++];
    if(c==='M')g.moveTo(p[i++],p[i++]);
    else if(c==='L')g.lineTo(p[i++],p[i++]);
    else if(c==='Q')g.quadraticCurveTo(p[i++],p[i++],p[i++],p[i++]);
    else if(c==='C')g.bezierCurveTo(p[i++],p[i++],p[i++],p[i++],p[i++],p[i++]);
    else if(c==='Z')g.closePath();
    else throw Error('bad drawing '+str);
  }
  paint(fill,stroke,lw);
}
export function line(pts,stroke=ink,lw=3,fill){
  if(!pts.length)return;
  g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  paint(fill,stroke,lw);
}
export function label(txt,x,y,size,color=cream,style='',width=0,stroke='',lw=3){
  g.font=(style.includes('i')?'italic ':'')+(style.includes('b')?'900 ':'700 ')+size+'px '+(style.includes('s')?'Georgia, "DejaVu Serif", serif':style.includes('m')?'monospace':'"Trebuchet MS", "DejaVu Sans", sans-serif');
  const w=width?g.measureText(txt).width:0;
  push(x,y,width?Math.min(1.09,width/w):1,0,1);
  if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.strokeText(txt,0,0)}
  g.fillStyle=color;g.fillText(txt,0,0);
  pop();
}
export function spark(x,y,r,color=gold){
  push(x,y,r/12);
  path('M0 -15 Q1 -2 11 0 Q1 1 0 15 Q-2 2 -11 0 Q-2 -1 0 -15Z',color);
  pop();
}
function screw(x,y,r=6){
  dot(x,y,r,'#c4854a',ink,2);dot(x-1,y-2,r*.72,'#ffdb85');line([x-r*.5,y+r*.5,x+r*.5,y-r*.5],ink,1.7)
}
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function mountain(x,y,w,h,col,lit,snow){
  push(x,y,w/200,0,h/115);
  path('M-205 119 L-132 75 L-104 68 L-60 39 L-43 35 L-28 18 L0 0 L29 23 L44 27 L78 61 L107 69 L172 114Z',col);
  path('M0 0 L29 23 L44 27 L78 61 L107 69 L164 112 L73 80 L34 44 L42 58 L9 36 L-18 50 L-7 21Z',lit);
  if(snow)path('M-60 39 L-43 35 L-28 18 L0 0 L29 23 L44 27 L67 51 L24 31 L33 42 L3 19 L-13 30 L-10 21 L-36 38 L-32 31Z',snow);
  pop()
}
function pine(x,y,s,c){
  push(x,y,s);
  path('M0 -78 L12 -43 L7 -45 L19 -24 L11 -27 L25 -5 L3 -9 L3 1 L-3 1 L-3 -8 L-24 -4 L-12 -26 L-19 -22 L-7 -47 L-12 -42Z',c);pop();
}
export function cabin(w,time,ride,phone){
  const a=w/2, bottom=phone?400:262, zoom=bottom/262;
  push(0,0,1,0,zoom);
  const win=Math.min(a-34,860);
  box(-a-60,-60,w+120,390,0,'#452638');
  for(let x=-a;x<a+30;x+=55)line([x,-55,x,288],'#2e2030',5);
  for(const [d,c,b] of [[32,'#995039',ink],[24,'#df8750',ink],[16,'#392c3f',ink],[6,'#267382','#ffbf6a']]){
    box(-win-d,-85,2*(win+d),318+d,54+d,c,b,4)
  }
  push();
  box(-win,-65,2*win,298,54,grad(0,224,'#101735','#243773','#65529e','#ee8390'),ink,5);
  g.clip();
  const rand=rng(774);
  for(let i=0;i<120;i++){
    const x=(rand()-.5)*1550,y=rand()*155;
    if(i%11===0)spark(x,y,3+rand()*3,cream);
    else dot(x,y,.5+rand()*1.25,cream);
  }
  const moon=phone?0:-Math.min(181,Math.max(157,w*.13));
  push(moon,phone?106:78,phone?.78:Math.min(1,w/1240),0,phone?.52:Math.min(1,w/1240));
  glow(0,0,100,'rgba(255,221,157,.38)');
  dot(0,0,42,'#fff5c3');
  for (const [x,y,r] of [[-21,-16,10],[-8,-24,5],[19,12,8],[6,22,4],[-28,3,4]])dot(x,y,r,'#ffe5a7');
  pop();
  for(let i=0;i<11;i++){
    const x=((rand()*1800+time*8)%1800)-900,y=80+rand()*65;
    dot(x,y,38+rand()*75,'rgba(247,175,179,.32)',null,0,rand()*3+1);
  }
  for(let i=-6;i<7;i++)mountain(i*180+30,95+rand()*43,220,110,'#624d97','#9471bc','#dea3c4');
  for(let i=-5;i<6;i++)mountain(i*245+112,98+rand()*54,222,107,'#2d376e','#4a549a','#9ba0d5');
  for(let i=-6;i<7;i++)mountain(i*164-40,142+rand()*28,205,83,'#202957','#29356a');
  box(-win,193,2*win,50,0,grad(193,50,'#ae74ab','#386697','#233562'));
  for(let i=0;i<18;i++)dot(moon+(rand()-.5)*54,193+rand()*40,rand()*36,'#ffb291',null,0,1);
  for(let i=0;i<80;i++){
    const x=((i*43+time*36)%1920)-960,y=179+rand()*18;
    box(x,y,15,12,0,'#252450');
    line([x-3,y,x+7,y-7,x+18,y],null,0,'#191e44');
    line([x+3,y+4,x+5,y+4],gold,3);dot(x+11,y+4,1.5,cream);
  }
  for(let i=0;i<90;i++)pine((i*39+time*124)%2100-1050,250,rand()*1.18+.31,'#151931');
  for(let i=0;i<10;i++){
    const x=(i*375+time*500)%2400-1200,y=210+rand()*20;
    line([x,y,x+rand()*120,y],'#8c6091',1.8);
  }
  if(ride.event?.type==='tunnel'&&ride.warn){
    const x=-win+2*win*(1+(ride.event.at-ride.time)/-.75);
    box(x-2*win,-50,2*win,300,0,'#171329');line([x,-50,x,250],'#d35f43',12)
  }
  for(let x of [-win*.52,win*.52]){
    box(x-8,-40,16,280,2,'#443149',ink,4);line([x+4,0,x+4,240],'#bf795a',3)
  }
  path('M-360 -10 L-292 -10 L-459 243 L-526 243Z M-276 -10 L-253 -10 L-420 243 L-441 243Z M207 -14 L308 -14 L166 240 L69 240Z','rgba(151,213,255,.07)');
  pop();
  for(let dir of [-1,1]){
    push(dir*win,0,dir,0,1);
    for(let i=0;i<5;i++)screw(12,21+i*42,5);
    // Gathered velvet curtains
    push(4,-4,phone?.55:1,0,1.08);
    path('M-136 -45 Q-106 82 -28 158 Q-71 201 -83 264 L92 264 L92 -50Z','#751e39',ink,5);
    path('M-118 -18 Q-93 70 -25 149 Q-73 65 -81 -17 M-54 -20 Q-53 79 -15 147 L-14 -20 M-29 176 Q-57 217 -58 263 L-33 262Z','#c33942');
    path('M-97 -10 Q-79 51 -46 96 M-47 -5 Q-39 77 -23 106',null,'#f35941',4);
    path('M-39 150 L26 138 L34 157 L-29 174Z',gold,ink,4);
    line([-34,156,22,146],cream,3);pop();pop();
  }
  box(-a-40,254,w+80,42,2,'#4e2834',ink,5);
  line([-a,259,a,259],'#f09955',5);
  pop()
}

export function table(w,h,top){
  push(0,top);
  box(-w,-25,2*w,h+200,0,grad(0,h-top,'#48212b','#994332','#5e2e2e','#39202c'));
  const rand=rng(433);
  for(let y=0;y<h-top+160;y+=110){
    line([-w,y,w,y],ink,6);line([-w,y+5,w,y+5],'#aa5440',3);
    for(let i=0;i<80;i++){
      const x=(rand()-.5)*w*1.3,dy=y+rand()*102+5;
      dot(x,dy,rand()*134,rand()>.5?'rgba(26,12,33,.26)':'rgba(250,138,66,.16)',null,0,rand()*1.6);
    }
    for(let i=0;i<4;i++){
      const x=(rand()-.5)*w,v=y+18+rand()*75;
      dot(x,v,42,null,'#40202b',1.4,6);dot(x,v,20,'#40202b',null,0,3);
    }
  }
  pop()
}

const tones=[
  ['#ffd492','#ffb478','#e47756','#ad4641'],
  ['#eaa065','#c77551','#9f493d','#70283a'],
  ['#ffdcac','#ffbf91','#e9846d','#b95549'],
  ['#bc7250','#9e523d','#7a3434','#542131']
];
const stripes=['#27466a','#225858','#953142','#35416c','#36645b'];
function clampCuff(w){return Math.max(274,Math.min(415,w*.4))}
export function arm(w,index){
  const [light,skin,shadow,rim]=tones[index%4];
  push();
  const outline='M-1500 -123 L-665 -108 Q-454 -106 -254 -143 C-63 -185 168 -211 365 -180 Q445 -173 555 -189 L1500 -135 L1500 170 Q880 112 530 155 C222 208 -134 190 -315 143 Q-481 89 -735 107 L-1500 118Z';
  push(0,38);path(outline,'#27172a',ink,9);pop();
  push(0,24);path(outline,'#482231',ink,7);pop();
  path(outline,grad(-180,350,light,skin,skin,shadow),ink,7);
  g.clip();
  path('M-1000 -127 Q-663 -63 -328 -102 C-27 -133 87 -201 507 -146 L738 -230 L-1051 -211Z',light);
  path('M-1300 38 Q-688 8 -293 96 Q-86 146 159 131 Q412 120 437 10 L1000 -67 L1000 223 L-1371 240Z',shadow);
  path('M-1500 80 Q-448 83 -230 138 Q170 210 361 103 L412 -165 L665 -142 L807 232 L-1500 184Z',rim);
  path('M-267 -126 Q-100 -171 105 -170 Q-79 -151 -159 -132Z M193 -165 Q233 -168 282 -159 L249 -153Z','#ffe4a3');
  const rand=rng(931);
  for(let i=0;i<125;i++){
    const x=rand()*920-482,y=(rand()-.5)*359;
    if(Math.abs(x)<160&&Math.abs(y)<148)continue;
    if(i%6===1)line([x,y,x+8,y-5],rim,2);
    else dot(x,y,rand()*2.2+.65,i%3?shadow:rim);
  }
  for(let i=0;i<30;i++)dot(272+i*3,87+Math.sin(i*1.4)*9,1.2,rim);
  for(const [x,y] of [[-229,-54],[-248,54],[238,35],[280,-94],[-506,27]]){
    push(x,y);path('M0 0 Q11 -8 19 -8 M16 6 Q25 -2 30 -1',null,'#8e483e',2.4);pop()
  }
  pop();
  // Rolled cuff at the elbow
  push(clampCuff(w),-12,1,.11);
  const cloth=stripes[index%5];
  path('M-17 -182 Q71 -217 203 -201 L1100 -210 L1100 218 L80 191 L-42 156Z',cloth,ink,7);
  path('M0 -173 L68 -190 Q283 -187 342 -203 L291 -129 Q212 -157 141 -132 L93 -77 L84 -133 L34 -75Z','#41628b');
  path('M36 -95 Q71 -62 223 -123 L118 -41 L74 72 L208 30 Q282 -3 406 -10 L259 59 L113 134 L580 113 L483 254 L12 196Z','#17263f');
  path('M-63 -194 Q-18 -218 44 -193 Q73 -183 53 -118 Q33 -38 51 9 Q37 129 62 174 Q58 215 -34 206 Q-72 205 -81 154 Q-91 81 -69 27 Q-84 -41 -76 -69 Q-98 -181 -63 -194Z','#bdaaa0',ink,7);
  path('M-65 -176 Q-36 -212 33 -190 Q-1 -177 -1 -131 Q-40 -46 -33 32 Q-54 74 -44 133 Q-40 161 17 200 L-52 185 L-71 113 L-58 24 L-70 -83Z',cream);
  path('M-64 -145 Q-34 -127 7 -149 M-70 -80 Q-62 -68 -39 -64 M-71 41 L-26 24 M-78 102 Q-52 79 -24 80 M44 132 L-15 145',null,'#6a565a',4);
  path('M96 -186 Q66 -64 82 -13 Q68 138 117 193 M119 -184 Q90 -66 103 -8 Q92 130 140 194',null,'#f4d296',9);
  pop()
}

// A passenger leaning in from the bench.
export function sailor(index,time,mood='wait'){
  const [light,skin,shadow,rim]=tones[index%4], cloth=stripes[index%5],hair=['#222034','#461f2b','#a0352c','#191625','#4a2935'][index%5];
  const angry=mood==='hurt',wow=mood==='wow',happy=mood==='happy',blink=(time%3.8)<.14;
  push(0,Math.sin(time*2.9)*2);
  path('M-159 179 Q-145 89 -68 80 L-51 63 L45 45 Q122 40 170 81 Q207 100 232 184Z',cloth,ink,7);
  path('M78 53 Q152 38 205 125 L162 105 L128 128 L110 92 L108 155 L76 170Z','#172032');
  path('M83 56 Q142 75 147 132 M104 56 Q169 82 169 143',null,cream,7);
  path('M-72 72 Q-61 153 -1 154 Q63 121 77 51 L37 32Z',shadow,ink,6);
  path('M-86 78 L-34 134 Q40 100 62 47 L92 53 Q73 120 -24 151 L-72 139Z',red,ink,6);
  push(0,0,1,-.12+Math.sin(time*1.7)*.032);
  path('M-76 21 Q-107 -58 -53 -82 Q12 -108 72 -70 Q105 -57 96 -9 Q123 58 61 74 L45 66Z',hair,ink,6);
  path('M-77 -39 C-101 20 -70 90 -7 104 Q52 107 72 49 Q99 50 102 17 Q101 -10 77 1 L62 -47Z',skin,ink,6);
  path('M-76 -28 Q-95 45 -44 71 Q19 101 55 42 L71 32 Q60 98 -1 99 Q-80 95 -80 -5Z',shadow);
  path('M-78 -33 Q-32 -6 33 -39 Q35 -7 60 -1 L62 24 Q75 20 79 -5 L81 -55Z',hair,ink,4);
  path('M78 23 Q86 5 93 16 L86 31',null,rim,4);
  dot(84,46,10,gold,ink,4,14);dot(83,42,4,cream);
  if(index%5===1||index%5===4){
    path('M-92 -58 Q-114 -123 0 -115 Q82 -117 86 -43 L43 -21 L-74 -23Z',cloth,ink,6);
    dot(-10,-117,21,gold,ink,5);
    for(const x of [-67,-32,7,43])line([x*.68,-99,x,-43],'#171c36',4);
    path('M-97 -58 Q-13 -87 82 -72 Q91 -62 87 -37 Q0 -53 -92 -21 Q-102 -40 -97 -58Z',index%5===1?'#e6533f':'#ebad54',ink,6);
    for(let i=0;i<14;i++){
      const x=-84+12*i,y=-38-x*.096+x*x*.001;
      line([x,y-15,x+2,y],'rgba(70,23,47,.42)',3);
    }
    spark(26,-56,13,cream);
  }else if(index%5===3){
    path('M-95 -29 Q-97 -61 -76 -73 Q-68 -113 -29 -103 Q-5 -130 31 -109 Q77 -114 81 -69 Q115 -57 93 -10 L72 3 L45 -35 Q6 -13 -14 -31 Q-68 -3 -95 -29Z',hair,ink,5);
    path('M-92 -47 Q-21 -87 89 -68 L90 -49 Q-9 -66 -92 -29Z',red,ink,4);
    path('M67 -60 Q61 -121 108 -92 Q128 -62 75 -57 Q132 -63 113 -20 Q77 -7 67 -60Z',red,ink,5);
    dot(71,-57,12,gold,ink,5);
  }else{
  // Cap, band and a little navy insignia
  path('M-74 -44 Q-142 -104 -66 -109 Q-28 -145 30 -118 Q80 -123 80 -85 Q88 -68 61 -55Z',cream,ink,6);
  path('M-74 -53 Q-50 -86 -68 -102 Q-28 -92 -29 -69 L14 -72 Q50 -78 48 -112 Q72 -105 69 -85 L61 -65Z','#e7b989');
  path('M-90 -65 Q-36 -85 66 -84 L72 -48 Q14 -57 -85 -27Z',cream,ink,5);
  path('M-84 -39 Q-14 -64 69 -58',null,cloth,5);
  dot(-14,-63,21,cloth,ink,3);dot(-14,-70,4,null,gold,2.4);
  path('M-14 -66 L-14 -51 M-21 -63 L-7 -63 M-26 -61 Q-16 -42 -3 -61',null,gold,3);
  }
  dot(-70,24,12,'#e96551',null,0,9);dot(31,26,17,'#e96551',null,0,10);
  for(const x of [-74,-68,25,32,39])line([x-2,27,x+1,22],rim,1.8);
  for(const x of [-57,9]){
    const d=x<0?-1:1;
    push(x,3,1,angry?-d*.42:d*.06);
    path('M-15 -13 Q-11 -26 9 -20 L15 -13 Q4 -16 -15 -10Z',hair,ink,3);
    if(blink||happy)path('M-10 7 Q0 -5 11 7',null,ink,5);
    else {
      dot(0,4,wow?13:10,cream,ink,3.8,wow?16:13);dot(-3,7,6,ink,null,0,9);dot(-4,3,2,cream);
    }
    pop()
  }
  if(happy||wow){
    dot(-15,64,16,ink,ink,3,17);dot(-15,74,9,red,null,0,4);
  }else if(angry)path('M-34 74 Q-16 60 3 75',null,ink,4);
  else path('M-32 64 Q-10 81 5 58 Q-8 66 -32 64Z',cream,ink,3);
  if(index%2===0){
    path('M-23 31 C-52 5 -67 66 -94 35 Q-84 83 -23 53 Q38 83 57 32 C23 64 5 4 -23 31Z',hair,ink,5);
    path('M-73 53 Q-62 55 -49 44 M-4 40 Q15 54 28 51',null,'#624153',3);
  }
  path('M-30 6 Q-55 27 -38 34 Q-25 43 -10 29',shadow,ink,4);
  dot(-34,21,6,light,null,0,4);
  if(happy){spark(112,-51,14);spark(-105,-7,11)}
  if(angry)path('M53 -20 Q74 1 54 4 Q43 3 53 -20Z','#83e1ef',ink,3);
  pop();pop()
}

export function print(lines,color=ink,size=6){
  for(const l of lines){
    line(l,color,size);
    if(l.length===2)dot(l[0],l[1],size/2,color)
  }
}
export function stencil(id,tone=0){
  g.setLineDash([6.7,9]);print(templates[id],tone%2?'#ffdead':'#774553',4.4);g.setLineDash([]);
}
export function napkin(id){
  const edge='M-121 -149 L105 -149 L125 -133 L123 137 L119 147 L-107 149 L-126 130 L-124 -122Z';
  push(5,11);path(edge,'rgba(39,14,30,.55)',ink,3);pop();
  path(edge,grad(-149,298,'#fff5ce','#ffebbb','#ebbf8c'),ink,5);
  path('M105 -148 L104 -125 L124 -133Z M-125 129 L-103 127 L-108 148Z','#daa674','#6b4840',2);
  box(-113,-136,225,272,4,null,'#bf8762',1.7);
  for(let i=0;i<30;i++){
    const x=-107+7.3*i;
    dot(x,-130,1.2,'#d59d72');dot(x,130,1.2,'#d59d72')
  }
  path('M-103 37 L0 24 L102 34 L2 31Z M11 -141 L-5 129 L-12 40Z','rgba(153,89,51,.1)');
  push(3,-144,1,.05);
  path('M-50 -19 L52 -18 L47 -13 L51 -7 L47 0 L50 4 L48 10 L52 17 L-51 19 L-47 11 L-52 4 L-48 -3 L-52 -9Z','rgba(237,181,96,.86)','#cc8652',1.4);
  line([-44,-13,41,-13],'#ffe19d',2);pop();
  label('R E Q U E S T',0,-100,16,'#9b3d34','b',126);
  line([-91,-100,-77,-100],'#9b3d34',2);line([91,-100,77,-100],'#9b3d34',2);
  spark(-85,-43,9,'#cc4934');spark(87,45,11,'#cc4934');spark(91,16,5,ink);spark(-92,-13,5,ink);
  push(0,-6,.62);
  const design=templates[id];
  if(id===0){
    line(design[0],ink,8,'#377988');line(design[1],ink,6,'#ffe9b1');
    line(design[2],ink,9,'#377988');
    path('M-3 -60 L-3 89 M-54 -34 L55 -34 M-94 43 Q-65 99 -1 105 Q65 99 95 43',null,'#8dc1aa',6);
  }else if(id===1){
    line(design[0],ink,6,'#df4a39');for(let i of [6,7])line(design[i],ink,5,'#48835c');
  }else if(id===2)line(design[0],ink,5,'#57aab2');
  else if(id===3)for(let i of [4,5,6])line(design[i],ink,6,ink);
  else {line(design[0],ink,6,red);line(design[1],ink,6,red)}
  if(id!==0)print(design,ink,7);
  pop();
  label(names[id]==='Mom'?'MOM':names[id],0,99,31,ink,'isb',174);
  path('M-55 119 Q0 113 59 119 L11 119Z','#ba4637');
}

// Lacquered coils, steel nib, rubber grip and a nitrile glove
export function machine(time){
  push(0,Math.sin(time*3)*3,1,-.73);
  path('M0 306 C-87 489 275 326 166 526',null,ink,18);
  path('M0 306 C-87 489 275 326 166 526',null,'#415369',4);
  path('M-8 50 L0 0 L9 50Z','#d4e5e3',ink,3);
  box(-16,40,32,102,5,'#809aab',ink,4);line([-7,45,-7,139],cream,4);
  box(-9,106,18,137,3,'#c7c9b9',ink,4);
  box(-22,59,44,82,12,'#272139',ink,6);
  for(let i=0;i<7;i++){
    box(-24,59+i*11,48,13,6,'#474160',ink,3);
    line([-15,63+i*11,-5,63+i*11],'#aaa3a6',3);
  }
  box(-20,47,40,14,5,gold,ink,4);
  box(-38,141,127,23,7,'#da833e',ink,5);
  box(74,114,22,171,8,'#39314a',ink,6);line([89,124,89,259],'#7a7891',3);
  box(-17,121,133,18,4,ink,ink,3);box(89,115,31,29,4,'#c58040',ink,4);
  for(let i=0;i<2;i++){
    const y=170+i*53;
    box(-11,y,104,51,9,'#8c2c32',ink,6);
    for(let j=0;j<10;j++){
      box(-3+j*9,y+3,9,43,4,grad(y,43,'#ffb74b','#ed5530','#8c2935'),'#612332',2);
      dot(1+j*9,y+12,2,'#ffdc7f',null,0,4)
    }
  }
  path('M-29 135 L-28 281 Q-25 303 5 301 L91 301 Q121 301 121 256 L120 145 L93 145 L93 266 L0 266 L0 135Z','#44516c',ink,6);
  line([-19,156,-19,275,-13,284,94,284,106,269,106,163],'#8994a0',4);
  for(const p of [[-13,148],[106,132],[107,235],[107,176],[68,283]])screw(...p,11);
  box(-13,301,59,21,4,'#996139',ink,4);line([-4,308,37,308],gold,4);
  push(0,0);
  path('M-115 429 C-111 372 -174 350 -143 245 Q-138 194 -96 163 Q-68 123 -41 146 Q-10 167 -67 213 L-17 280 Q23 277 39 320 Q80 414 105 451Z','#174157',ink,7);
  path('M-108 417 Q-177 296 -119 219 L-38 221 L-23 284 Q-47 307 -34 373Z','#26667a',ink,5);
  for(let i=0;i<3;i++){
    push(-89-i*8,200+i*40,1,-.29+i*.1);
    path('M-29 31 Q-39 -8 -9 -18 L65 -24 Q98 -21 88 6 Q83 22 42 21 L8 38','#397f8a',ink,5);
    path('M-20 1 Q7 -19 68 -17 L58 -11 L8 -8Z','#78c0ba');pop()
  }
  path('M-113 298 Q-140 237 -94 193 Q-89 149 -56 113 Q-29 106 -20 134 L-24 200 Q-1 214 -27 261 Q-72 300 -73 354','#276176',ink,6);
  path('M-112 268 Q-119 218 -80 192 Q-83 141 -52 119 Q-32 121 -33 146 L-43 193 Q-73 205 -112 268Z','#48929a');
  path('M-70 170 Q-65 133 -48 130 M-104 226 L-89 211',null,'#8bd1c4',5);
  path('M-90 193 Q-62 183 -45 208 M-91 242 Q-76 212 -57 212',null,ink,4);
  pop();pop()
}
export function supplies(){
  dot(0,0,124,'rgba(24,16,30,.6)',null,0,26);
  for(let i=0;i<24;i++)dot(126*Math.sin(i*37),18*Math.cos(i*19),i%4+1,ink);
  for(let i of [1,2]){
    push(37+i*38,4-i*11,1.3);
    path('M-16 -23 L-12 0 Q0 6 12 0 L16 -23Z','#988190',ink,3);
    dot(0,-23,16,cream,ink,3,7);dot(0,-22,12,i===1?ink:red,null,0,5);
    line([-9,-13,-7,-5],cream,2);pop()
  }
  path('M-26 -115 Q-26 -91 -49 -86 Q-63 -83 -63 -64 L-63 -3 Q-58 13 0 12 Q61 12 62 -4 L62 -69 Q62 -83 40 -90 L24 -110Z','#24203a',ink,6);
  box(-34,-140,68,35,6,'#392c44',ink,5);
  for(let x=-27;x<31;x+=7)line([x,-134,x,-113],x<-6?'#847080':ink,3);
  line([-44,-79,-25,-90],'#918699',5);
  line([-51,-72,-51,-7],'#56465c',7);
  path('M-54 -64 Q3 -55 54 -64 L54 -10 Q0 2 -54 -10Z','#e7b373',ink,3);
  path('M-51 -58 Q0 -50 51 -58 M-51 -15 Q0 -5 51 -15',null,'#9f4237',2);
  label('INK',0,-32,29,ink,'sb',73);spark(-43,-35,7,red);spark(43,-35,7,red);
}
export function cup(){
  dot(0,0,52,'#392034',null,0,12);
  box(17,-60,44,40,20,null,ink,18);box(17,-60,44,40,20,null,cream,9);
  path('M-42 -71 L-35 -7 Q-25 9 32 -4 L42 -71Z',cream,ink,4);
  dot(0,-71,42,cream,ink,4,13);dot(0,-70,36,'#451f25',null,0,8);
  label('JAVA',0,-32,18,red,'b');
}
export function title(){
  push(0,0,1,-.078);
  // Two-colour sign enamel with a long swash.
  for(let dir of [-1,1]){
    push(dir*82,35,dir,0,1);
    path('M-16 -4 Q53 -4 102 -30 Q78 -3 47 0 L81 -3 Q57 17 32 14 L55 18 Q43 30 -9 24Z',gold,ink,5);
    path('M-2 8 Q42 10 69 -8 M-5 17 Q22 20 47 13',null,'#a44b34',3);
    pop()
  }
  const big=(x,y,c,edge,width)=>{
    label('Midnight',x,y-24,67,c,'isb',344,edge,width);
    label('Ink',x-3,y+40,85,c,'isb',172,edge,width);
  };
  big(0,7,ink,ink,16);big(0,1,ink,ink,14);big(0,5,'#c14237','#962537',5);
  big(0,0,cream,'',0);
  path('M-96 94 Q-26 57 118 77 Q128 81 119 89 Q1 71 -96 94Z',red,ink,4);
  path('M-46 83 Q39 70 107 81 Q41 76 -46 83Z',gold);
  spark(-185,-55,14);spark(-162,-77,6,cream);spark(169,-74,10);spark(188,-48,5,cream);
  pop()
}
export function timer(value){
  for(const x of [-76,76]){
    box(x-8,-42,16,80,3,'#a76338',ink,4);line([x-3,-32,x-3,18],gold,3)
  }
  box(-119,12,238,113,24,'#773d2c',ink,6);
  box(-119,7,238,111,24,grad(7,110,'#ffec93','#d78942','#ffd17a'),ink,5);
  box(-110,15,220,95,18,'#211d31',ink,3);
  for(const x of [-99,99])for(const y of [29,96])screw(x,y,4.7);
  label('N E X T   S T O P',0,36,16,gold,'b',137);
  const c=value<=10?'#ff6348':cream;
  for(let i=0;i<4;i++){
    const x=[-65,-27,27,65][i];
    box(x-17,52,34,48,5,'#3b3343','#100f1e',2);
    label(('00'+String(value).padStart(2,'0'))[i],x,78,40,c,'m',29);
    line([x-16,76,x+16,76],'rgba(21,14,24,.38)',1.5)
  }
  dot(0,69,3.8,c);dot(0,85,3.8,c)
}
export function soundIcon(muted){
  path('M-17 -6 L-9 -6 L2 -15 L2 15 L-9 6 L-17 6Z',cream,cream,2);
  if(muted)line([9,-6,20,6],cream,3),line([9,6,20,-6],cream,3);
  else path('M9 -7 Q15 0 9 7 M15 -13 Q26 0 15 13',null,cream,3)
}
export function galleryIcon(){
  box(-17,-14,34,28,2,null,cream,3.2);
  dot(8,-6,3,gold);line([-14,9,-5,-3,3,5,8,1,14,9],cream,2)
}
export function nib(x,y,down,dir){
  push(x,y,dir,0,1);
  if(down){glow(0,0,23,'rgba(255,230,102,.9)');spark(0,0,10,cream)}
  else{dot(0,0,8,null,ink,4);dot(0,0,8,null,cream,2);dot(0,0,2,ink)}
  push(0,0,1,-.83);
  line([0,5,0,42],ink,5);line([0,5,0,42],cream,2);
  box(-7,28,14,41,4,'#afb7ba',ink,3);box(-12,39,24,56,7,'#3c3651',ink,4);
  for(let i=0;i<5;i++)line([-10,45+i*9,10,45+i*9],'#857386',3);
  box(-12,91,24,8,2,gold,ink,3);pop();pop()
}

export function loupe(x,y,id,lines){
  dot(0,5,111,ink,ink,5);
  dot(0,0,110,gold,ink,5);
  dot(0,0,101,'#ffc386',ink);
  push();g.clip();push(-x*2.35,-y*2.35,2.35);
  stencil(id);print(lines);pop();
  path('M-86 -27 Q-73 -70 -23 -84',null,'rgba(255,255,255,.5)',6);
  dot(0,0,16,null,cream,3);dot(0,0,19,null,ink,2);spark(0,0,10,cream);pop();
}

export function station(w,h,t){
  const a=w/2;
  box(-a,0,w,h,0,grad(0,h,'#101733','#664984','#ea816d'));
  const rand=rng(784);
  for(let i=0;i<95;i++)dot(rand()*w-a,rand()*h*.42,rand()*1.7,cream);
  for(let i=0;i<30;i++)pine(rand()*w-a,h*.43,1+rand()*2.2,'#262445');
  // The train alongside the platform
  box(-a,h*.36,w,h*.4,0,'#1c2036',ink,6);
  box(-a,h*.385,w,h*.24,0,'#295361',ink,4);
  for(let i=-Math.ceil(w/350);i<Math.ceil(w/350);i++){
    const x=i*188;
    box(x-74,h*.411,148,h*.136,27,'#111a32','#d3955e',4);
    box(x-65,h*.411+9,130,h*.136-18,21,grad(h*.411,h*.136,'#ffb962','#ae4a43'));
    pathWindow(x,h);
    line([x-64,h*.462,x+64,h*.462],ink,6);
  }
  line([-a,h*.58,a,h*.58],gold,5);line([-a,h*.6,a,h*.6],'#df8042',3);
  box(-a,h*.74,w,h*.26,0,grad(h*.74,h*.26,'#96464a','#382238'),ink,5);
  for(let i=-9;i<=9;i++)line([i*120,h*.74,i*200,h],'#351e31',4);
  for(const p of [.77,.82,.9])line([-a,h*p,a,h*p],ink,3);
  line([-a,h*.75,a,h*.75],'#fcac5f',6);
  for(let d of [-1,1]){
    push(d*Math.min(670,a-62),h*.81,1);
    box(-18,-h*.6,36,h*.6,8,'#292438',ink,6);
    box(-31,-112,62,116,8,'#342b40',ink,6);
    for(let i of [0,1,2])box(-36,-88+i*34,72,12,4,'#74504b',ink,4);
    push(0,-h*.62);
    path('M-62 -81 L60 -81 L34 14 L-34 14Z',grad(-80,94,'#fff6b8','#ff943c'),ink,6);
    path('M-79 -81 L0 -134 L79 -81Z M-51 14 L51 14 L18 51 L-18 51Z','#453049',ink,6);
    line([-22,-81,-11,11],ink,5);line([22,-81,11,11],ink,5);
    dot(0,-134,12,gold,ink,4);glow(0,-46,163+4*Math.sin(t*5),'rgba(255,192,60,.6)');
    pop();pop()
  }
  box(-a,0,w,h,0,'rgba(14,9,29,.46)')
}
function pathWindow(x,h){
  push(x,h*.547-10,1,0,h/800);
  path('M-60 -3 L-54 -64 L-36 -14 Q-11 -7 -12 0 L-56 0Z M62 -8 L60 -56 L42 -11 L23 -2 L59 -2Z','#963549');
  pop()
}

// A sliding compartment door and the ticket inspector.
export function conductor(width,phase){
  const reveal=Math.min(1,phase*5,(1-phase)*5);
  push(-width/2-278*(1-reveal),0);
  box(-80,-30,322,900,8,'#121329',ink,6);
  box(215,-30,34,900,3,'#9b513c',ink,5);
  line([239,-30,239,900],gold,3);
  push(176,171,1,.28);
  path('M-80 148 L-93 73 L-11 38 L46 69 L80 142Z','#354663',ink,6);
  path('M-4 64 L22 115 L42 66Z',cream,ink,4);
  dot(0,0,75,'#df895b',ink,6,84);
  path('M-67 -18 Q-93 -44 -98 -98 L-53 -131 L57 -132 L97 -91 L79 -32Z','#303859',ink,6);
  path('M-72 -51 Q-1 -67 83 -54 L80 -32 L-65 -28Z',gold,ink,4);
  path('M-69 -27 Q8 -41 82 -31 Q128 11 62 -8 Q20 -17 -69 -27Z',ink,ink,5);
  dot(14,-89,20,gold,ink,4);spark(14,-89,13,ink);
  for(const x of [-14,43]){
    dot(x,9,23,cream,ink,4);dot(x+6,10,7,ink);
  }
  path('M8 10 Q16 4 22 10',null,ink,4);
  path('M16 28 Q-22 16 -40 57 Q0 54 14 43 Q43 60 71 52 Q49 23 16 28Z','#ded6ba',ink,4);
  dot(15,61,10,ink,null,0,8);
  pop();
  box(-84,-10,194,780,3,'#673442',ink,6);
  box(-100,35,183,290,22,'#425978',gold,4);
  box(75,380,25,142,8,gold,ink,4);
  push(270,267,.9,-.08);
  box(-97,-29,194,58,27,cream,ink,5);
  label('Tickets!',0,0,29,ink,'isb',160);
  pop();pop()
}
