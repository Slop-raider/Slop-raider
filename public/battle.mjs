import {cube} from './voxels.mjs';
import {relicIcon} from './relic-art.mjs';
import {ink,cream,gold,scenery,canopy,ground,hero,swordLength,slime,chest,glint,coin,measure} from './art.mjs';
import {night,ledge,embers,aura} from './night.mjs';
import {ATTACK,DEFEND,HEAL,FIREBALL,NOVA,spells,unavailable,
  maxHP,maxMP,nextLevel,foe,intent,potency,strike,actionFrames,realmBonuses,chestType} from './world.mjs';

const cyan='66f7fa',pink='ff6582',green='8ef989',muted='9ba8da';

export function frame(a,x,y,w,h){
  a.box(x,y+2,w,h,ink,4);
  a.box(x,y,w,h,ink,4);
  a.box(x+2,y+2,w-4,h-4,'7a86c8',2);
  a.rect(x+4,y+2,w-8,1,'e1eeff');
  a.box(x+3,y+3,w-6,h-6,'141739',2);
  a.box(x+4,y+4,w-8,h-8,'202354',2);
  a.rect(x+5,y+4,w-10,Math.floor(h*.38),'282e68');
  a.rect(x+5,y+4,w-10,2,'383d82');
  for(const u of [x+2,x+w-5])for(const v of [y+2,y+h-5]){
    a.rect(u,v,3,3,'ab7337');
    a.rect(u,v,2,2,gold);
    a.rect(u,v,1,1,cream);
  }
}
function gauge(a,x,y,w,name,n,max,c){
  a.text(name,x,y,c,1,'left');
  const label=n+'/'+max,bar=w-(max>999?74:68);
  a.rect(x+15,y,bar,8,ink);
  const fill=Math.ceil((bar-2)*n/max);
  a.rect(x+16,y+1,fill,5,c);
  a.rect(x+16,y+1,fill,1,cream);
  a.text(label,x+w,y,cream,1,'right');
}
export function playerPanel(a,g,x,y,w){
  frame(a,x,y,w,54);
  a.text('LV '+g.level,x+10,y+9,gold,1,'left');
  a.text('EXP '+g.exp+'/'+nextLevel(g),x+w-10,y+9,muted,1,'right');
  gauge(a,x+10,y+22,w-20,'HP',g.hp,maxHP(g),pink);
  gauge(a,x+10,y+35,w-20,'MP',g.mp,maxMP(g),cyan);
}
export function arena(w,h,stage){
  const stacked=h>=450;
  const height=stacked?Math.min(266,Math.round(h*.40)):h>340?116:96;
  const bottom=h-height-10,base=bottom-Math.min(55,Math.round(bottom*.102));
  const boss=stage===2;
  const bg=boss?night(w,h,base,true):scenery(w,h,base,stage);
  bg.base=base;
  const edge=Math.round(w*.41);
  const terrain=[4,9].map(n=>(boss?ledge:ground)(edge+12,h-base,n));
  if(!boss)bg.a.blit(canopy(w,h,base));
  bg.a.blit(terrain[0],-20,base-48);
  bg.a.blit(terrain[1],w-edge-8,base-48);
  return {bg,base,bottom,height,stacked};
}

const icons=[
  ['        www','       wwcc','      wwccc','     wwccc ',' y  wwccc  ','  ywwccc   ','  yoycc    ','  o yy     ',' y   y     ','yy         '],
  ['     y     ','   yywyy   ',' yyccwccyy ',' ycccwcccy ',' ywwwwwwwy ',' ycccwcccy ','  yccwccy  ','  yccwccy  ','   yywyy   ','     y     '],
  ['     w     ','  v  y  v  ','   v y v   ','    ywy    ','wyywwwwwyyw','    ywy    ','   v y v   ','  v  y  v  ','     w     '],
  ['    ggg    ','    gwg    ','    gwg    ',' ggggwgggg ',' gwwwwwwwg ',' ggggwgggg ','    gwg    ','    gwg    ','    ggg    '],
  ['       o   ','    o  o   ','    oo oo  ','  o ooooo  ','  ooooyyo  ',' ooooyyyoo ',' ooyyywyyo ','  oyywwwy  ','   oyyyy   '],
  [' v   w   v ','  p  w  p  ','   v w v   ','    pwp    ','wwwwwwwwwww','    pwp    ','   v w v   ','  p  w  p  ',' v   w   v '],
  ['   w       ','  ww       ',' www       ','wwwwwwwww  ',' www    ww ','  ww    ww ','   w    ww ','     wwww  ']
];
const palette={w:'ffffff',c:'3cd5ff',y:gold,o:'ff7239',v:'975dff',p:'f497ff',g:green};
function commands(a,ui,add,x,y,w,h){
  const {g,magic,t}=ui;
  const list=magic?[...spells,{name:'Back'}]:
    [{name:'Attack',key:ATTACK},{name:'Defend',key:DEFEND},{name:'Abilities'}];
  const selected=ui.cursor||0;
  const row=Math.floor((h-12)/list.length);
  frame(a,x,y,w,h);
  for(const [i,s] of list.entries()){
    const top=y+6+row*i,mid=top+Math.floor(row/2);
    const on=i===selected,disabled=unavailable(g,s.key);
    if(on){
      a.box(x+6,top+1,w-12,row-2,'5247a8',2);
      a.rect(x+8,top+1,w-16,1,'9e86f1');
      for(let d=-4;d<=4;d++)a.rect(x+11+Math.round(Math.sin(t*.12)),mid+d,6-Math.abs(d),1,gold);
    }
    a.sprite(x+21,mid-5,icons[i+(magic?3:0)],palette);
    const size=w>=(magic?200:180)?2:1;
    const c=disabled?muted:on?'fff387':cream;
    a.text(s.name,x+36,mid-3*size-(size-1),c,size,'left',size===1&&!magic?2:1);
    if(s.cost)a.text(s.cost+' MP',x+w-10,mid-3,disabled?muted:cyan,1,'right');
    else if(!ui.touch){
      a.box(x+w-24,mid-7,14,14,ink);
      a.text(String(i+1),x+w-17,mid-3,on?gold:muted);
    }
    const label=s.key===ATTACK?'Attack with greatsword, '+potency(g,ATTACK)+' damage':s.name;
    add('command'+i,label+(s.cost?' '+s.cost+' MP':'')+(disabled?' - '+disabled:''),[x+5,top,w-10,row]);
  }
  return list[selected];
}

function message(a,ui,selected,x,y,w,h){
  const {g}=ui,b=g.battle,cx=x+w/2;
  const choosing=b.phase==='choose',enemy=b.phase==='enemy';
  const key=choosing?selected.key:b.command;
  const s=spells.find(s=>s.key===key);
  const problem=choosing&&unavailable(g,key);
  const title=choosing?'Your Turn':enemy?foe(g).name:s?.name||(key===ATTACK?'Attack':'Defend');
  const mid=y+Math.round(h/2),color=enemy?pink:cyan;
  frame(a,x,y,w,h);
  a.text(title,cx,mid-32,color,measure(title,2)>w-18?1:2);
  a.rect(x+13,mid-11,w-26,1,'5a609a');
  const amount=choosing&&key?potency(g,key):b.amount;
  const attack=choosing?(key&&key!==HEAL?strike(g,key):null):b.strike;
  const guard=key===DEFEND&&(attack?.hits||g.relics.drum);
  const line=enemy?b.intent.name:problem||(
    guard?'Block 80%  +'+amount+' MP':
    key===DEFEND?'Block 80% this turn':
    key===HEAL?'Restore '+amount+' HP':
    attack?.hits>1?attack.hits+' hits / '+amount+' DMG':
    key?'Deal '+amount+' damage':
    selected?.name==='Back'?'Return to commands':'Spend MP on magic');
  a.text(line,cx,mid-1,problem?pink:cream);
  const charge=b.charge+(choosing&&key===DEFEND?g.relics.drum||0:0);
  const detail=enemy?(b.hit?b.hit+' damage':'No damage'):
    guard?[attack.total?attack.total+' counter':'',charge?'+'+charge*100+'% next':''].filter(Boolean).join('  '):
    key===DEFEND?(amount?'Recover '+amount+' MP':'MP full'):
    problem?'Choose another spell':
    attack?.heal||attack?.mana?[attack.heal?'+'+attack.heal+' HP':'',attack.mana?'+'+attack.mana+' MP':''].join('  '):
    charge?'Charged +'+charge*100+'%':
    choosing&&b.turnRegen?'Shrine +'+b.turnRegen+' MP':
    choosing?(ui.touch?'Tap to choose':'Arrows + Enter'):'';
  a.text(detail,cx,mid+16,gold);
}
function creature(a,x,y,t,f,s,type,flash){
  if(type===chestType)chest(a,x,y,t,f,s,'awake',flash);
  else slime(a,x,y,t,f,s,type,flash);
}
function proceed(a,ui,add,cx,mid,text,label){
  a.box(cx-58,mid+14,116,24,ink);
  a.box(cx-56,mid+15,112,20,ui.hover==='continue'?'ff9735':'e65329');
  a.rect(cx-54,mid+15,108,1,gold);
  a.text(text,cx,mid+22,cream,1,'center',2);
  add('continue',label,[cx-58,mid+12,116,28]);
}
function result(a,ui,add,x,y,w,h){
  const {g,t}=ui,e=foe(g),b=g.battle,cx=x+w/2;
  const mid=y+Math.round(h/2);
  frame(a,x,y,w,h);
  if(b.chest){
    const won=b.phase==='victory';
    a.text(won?'Double gold!':'It ran off!',cx,mid-36,won?gold:pink,2);
    if(won){
      coin(a,cx-38,mid-9,t);
      a.text('+'+b.gold+' GOLD',cx+8,mid-12,gold);
    }else a.text('IT KEPT THE '+e.gold+' GOLD INSIDE',cx,mid-12,cream);
    a.text(won?'THE CHEST IS EMPTY NOW':'YOU KEEP THE REST. HP RESTORED',cx,mid+1,won?cream:green);
    return proceed(a,ui,add,cx,mid,'CONTINUE','Continue');
  }
  a.text(b.levelUp?'Level up!   LV '+g.level:'Victory!',cx,mid-36,gold,2);
  a.text('+'+e.reward+' EXP',cx-48,mid-12,cyan);
  coin(a,cx+14,mid-9,t);
  a.text('+'+e.reward+' GOLD',cx+51,mid-12,gold);
  a.text(b.levelUp?'HP AND MP REFILLED':b.recovery?'MP +'+b.recovery:'MP FULL',cx,mid+1,cream);
  proceed(a,ui,add,cx,mid,b.levelUp?'PICK RELIC':'CONTINUE',b.levelUp?'Pick a relic':'Continue');
}
function popup(a,x,y,label,c){
  const w=measure(label,2);
  a.box(x-w/2-5,y-4,w+10,22,ink,3);
  a.text(label,x,y,c,2);
}
function relicFX(a,g,age,x,tx,y){
  const {hits}=g.battle.strike;
  // Ducks follow separate arcs for each hit, meeting at the impact frame.
  const ducks=Math.min(12,hits*(g.relics.duck||0));
  if(age<18){
    for(let i=0;i<ducks;i++){
      const f=Math.max(0,(age-i)/(16-i));
      const height=26+12*(i%4);
      relicIcon(a,'duck',x+18+(tx-x-18)*f,y-height*Math.sin(f*Math.PI)+i%3*9,ducks>3?1:2);
    }
  }
  if(age>=11&&age<25){
    for(let i=1;i<Math.min(hits,8);i++){
      const angle=i*2.4,r=12+(age-11)*2;
      const u=tx+Math.sin(angle)*r,v=y+Math.cos(angle)*r;
      a.line(u-12,v+12,u+12,v-12,i%2?cyan:gold,3);
      glint(a,u,v,5);
    }
  }
}
function spellFX(a,t,key,x,y,tx,ty){
  const f=Math.min(1,t/16);
  if(key===HEAL){
    for(let i=0;i<8;i++){
      const u=x+Math.sin(i*9+t*.05)*40,v=y-(i*18+t*2)%78;
      a.rect(u-4,v-1,9,3,green);a.rect(u-1,v-4,3,9,green);glint(a,u,v,2);
    }
  }else if(key===FIREBALL){
    for(let i=8;i>=0;i--){
      const n=Math.max(0,f-i*.026);
      const u=x+(tx-x)*n,v=y-40-Math.sin(n*Math.PI)*42;
      const r=11-i+Math.max(0,t-16);
      a.oval(u,v,r,r,i<3?'ffb31e':'fa441a');
      if(!i){a.oval(u,v,r-4,r-4,'ffec4d');glint(a,u,v,6);}
    }
  }else if(key===NOVA){
    a.shade(0,0,a.w,a.h,.42);
    for(let i=0;i<14;i++){
      const theta=i*2.4+t*.04,rad=12+Math.abs(16-t)*6;
      const u=Math.cos(theta),v=Math.sin(theta);
      a.line(tx+u*rad,ty+v*rad,tx+u*rad*.55,ty+v*rad*.55,'dd77ff',3);
      glint(a,tx+u*rad,ty+v*rad,4);
    }
    glint(a,tx,ty,Math.round(65/(1+Math.abs(16-t)*.34)),'fff39c');
  }
}
function slashFX(a,x,y,age,scale,length,angle){
  if(age<11||age>24)return;
  // The arc trails the tip, then breaks into sparks at impact.
  const sweep=Math.max(0,1-Math.abs(age-16)/6);
  for(let i=0;i<60*sweep;i++){
    const theta=angle-i*.014,r=(length+1)*scale;
    const u=x+Math.cos(theta)*r,v=y+Math.sin(theta)*r;
    const thick=scale*(5*sweep-i/12);
    a.rect(u-thick,v,thick,scale,'31baf8');
    a.rect(u,v,scale,scale,'edffff');
  }
  if(age<16)return;
  const n=age-16;
  for(let i=0;i<9;i++){
    const theta=i*2.4,r=(5+n*(1+i%3))*scale;
    const u=x+(length-6)*scale,v=y;
    const dx=Math.cos(theta)*r,dy=Math.sin(theta)*r*.58;
    a.line(u+dx*.6,v+dy*.6,u+dx,v+dy,i%2?gold:cream,2);
    if(i%2)cube(a,u+dx,v+dy,Math.ceil((9-n)*.55),i%3?gold:cyan);
    else glint(a,u+dx,v+dy,Math.round((9-n)*.45));
  }
}
export function battle(a,ui,add,scene){
  const {g,t}=ui,{w}=a,cx=w/2,b=g.battle,e=foe(g);
  const {bg,base,bottom,height,stacked}=scene;
  const choosing=b.phase==='choose',win=b.phase==='victory',fled=b.phase==='escape',enemy=b.phase==='enemy',acting=b.phase==='hero';
  const move=choosing?intent(g):b.intent;
  const k=b.command,age=b.timer,progress=age/actionFrames;
  const hit=age>=16&&age<26;
  const boss=e.type===2;
  const dx=Math.round(Math.min(w*.252,160));
  const x=cx-dx,tx=cx+dx;
  const scale=stacked?3:w<380?2:3;
  const size=boss?(base>=200?5:4):b.chest?scale:scale+1;
  const dive=Math.sin(progress*Math.PI);
  const slash=acting&&k===ATTACK;
  const blast=enemy&&move.heavy;
  const rush=enemy&&b.hit&&!blast;
  const power=g.stats[1],length=swordLength(power);
  const headroom=base-(stacked?104:76)-8*scale;
  const rest=-Math.asin(Math.min(stacked?.82:.63,headroom/(length*scale)));
  // Wind up, cut across the target at frame 16, then recover.
  const windup=slash?Math.max(0,Math.min(age/9,(16-age)/7)):0;
  const swing=slash?Math.max(0,Math.min(1,(age-9)/7,(actionFrames-age)/11)):0;
  const angle=rest*(1-swing)-windup*.15+swing*Math.min(.16,(age-16)*.05);
  const hx=x-4*scale*windup+swing*(2*dx-(length+5)*scale)-(rush&&hit?7:0);
  const hy=base+4*windup-swing*8;
  const flash=hit&&acting&&b.strike?.total>0;
  const ex=tx-(rush?dive*(2*dx-22*scale):0)+(flash?6:0);
  const fy=base-(rush?dive*28:0);
  a.blit(bg.a,0,0,true);
  const enraged=boss&&e.hp<=e.max/2&&!win;
  if(boss)embers(a,t,enraged?180:70);
  for(let i=0;i<24;i++)glint(a,(i*73+t*.21)%w,base-(i*33+t*.22)%(base-10),i%4?1:2);
  a.oval(hx,base+2,scale*10,3,'241c36');
  if(fled){
    // Tiny legs, big strides, and a trail of dropped dignity.
    const u=tx+Math.max(0,age-22)*3.4,hop=Math.abs(Math.sin(age*.35))*3*size;
    if(u<w+size*20){
      a.oval(u,base,size*9,3,'241c36');
      chest(a,u,base-hop,age,1,size,'run');
      if(age>22)for(let i=1;i<5;i++)a.oval(u-size*(8+i*5),base-(age*2+i*5)%9,5-i,4-i>0?4-i:1,'b9a7c9');
      else a.text('!',u-size*18,base-size*27,gold,3);
    }
  }else if(!win){
    a.oval(ex,base,size*11,4,'241c36');
    if(boss)aura(a,ex,fy,enraged?t*2:t,size);
    if(!rush)creature(a,ex,fy,t,-1,size,e.type,flash);
  }else{
    for(let i=-1;i<=1;i++)coin(a,tx+i*24,base-35-Math.sin(t*.1+i)*6,t+i*5,2);
  }
  if(slash)slashFX(a,hx+11*scale,hy-10*scale,age,scale,length,angle);
  hero(a,hx,hy,t,1,scale,{flash:enemy&&b.hit>0&&hit,power,angle,swing});
  if(rush)creature(a,ex,fy,t,-1,size,e.type);
  if(acting)spellFX(a,age,k,x,base,tx,base-40);
  if(blast){
    // The warning gathers above the hero before the heavy strike lands.
    const color=boss?'ff3654':'ff893a';
    for(let i=-1;i<=1;i++){
      const u=x+i*28;
      if(age<16)glint(a,u,base-90,Math.round(2+age*.5),color);
      else{
        const r=Math.max(0,30-age);
        a.rect(u-r,0,r*2,base,color);
        a.rect(u-r*.5,0,r,base,'fff7bd');
        for(let j=0;j<6;j++)glint(a,u+Math.sin(j*3.4)*(28-r),base-(j*31+age*3)%77,3);
      }
    }
  }
  if((acting||enemy)&&k===DEFEND){
    const u=x+14*scale;
    a.oval(u,base-34,17,29,'2d70ea');a.oval(u,base-34,13,26,cyan);
    a.sprite(u-11,base-45,icons[1],palette,2);
  }
  if(acting&&b.strike?.hits)relicFX(a,g,age,x,tx,base-36);
  if(choosing&&b.charge){
    for(let i=0;i<6;i++)glint(a,x+Math.sin(i*7+t*.03)*26,base-(i*11+t*.65)%63,2,gold);
  }
  if(age>=16&&!fled){
    const self=k===HEAL||k===DEFEND;
    const yy=base-60-(age-16);
    if(enemy&&b.hit)popup(a,x,yy,'-'+b.hit,pink);
    if(acting)popup(a,self?x:tx,yy,(self?'+':'-')+b.amount,self?green:cream);
    if(acting&&k===DEFEND&&b.strike.total)popup(a,tx,yy,'-'+b.strike.total,gold);
    if(acting&&b.strike?.heal)popup(a,x,yy,'+'+b.strike.heal,green);
    if(acting&&b.strike?.mana)popup(a,x,yy+24,'+'+b.strike.mana,cyan);
  }
  if(ui.mode!=='play')return;
  const pw=Math.min(155,Math.floor((w-58)/2));
  playerPanel(a,g,7,7,pw);
  frame(a,w-7-pw,7,pw,54);
  a.text(enraged?'Slop King - Rage':e.weakened?e.name+' (HIT)':e.name,w-7-pw/2,16,boss?pink:e.weakened?cyan:gold,1,'center',enraged||e.weakened?1:2);
  gauge(a,w-7-pw+10,29,pw-20,'HP',e.hp,e.max,pink);
  const prediction=fled?'Got away':move.swordMult>1?'Rest - '+move.swordMult+'X sword ATK':
    'Next '+move.name+' '+move.power+(pw>=150?' DMG':'');
  a.text(win?'Defeated':prediction,w-7-pw/2,42,win||!move.power?green:move.heavy?pink:cream);
  const rb=realmBonuses(g);
  if(rb.buildings>0&&(w>=382||stacked)){
    const text='REALM +'+rb.hp+'HP +'+rb.atk+'ATK +'+rb.def+'DEF'+(rb.spellPct?' +'+rb.spellPct+'%SPL':'');
    const bw=measure(text)+14,by=65;
    a.box(cx-Math.floor(bw/2),by-3,bw,13,ink,2);
    a.box(cx-Math.floor(bw/2)+1,by-2,bw-2,11,'1c204a',1);
    a.text(text,cx,by,green);
  }
  if(w>=382||stacked){
    const y=w>=382?7:72;
    frame(a,cx-29,y,58,26);
    a.text('TURN '+b.turn,cx,y+9,gold);
  }
  const panelW=Math.min(482,w-16),left=cx-panelW/2;
  if(win||fled)result(a,ui,add,left,bottom,panelW,height);
  else if(stacked&&choosing){
    const selected=commands(a,ui,add,left,bottom+94,panelW,height-94);
    message(a,ui,selected,left,bottom,panelW,90);
  }else if(choosing){
    const commandW=Math.min(203,Math.round(panelW*.49));
    const selected=commands(a,ui,add,left,bottom,commandW,height);
    message(a,ui,selected,left+commandW+4,bottom,panelW-commandW-4,height);
  }else message(a,ui,null,cx-112,bottom,224,height);
}
