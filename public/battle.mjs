import {cube} from './voxels.mjs';
import {relicIcon} from './relic-art.mjs';
import {frame,button,tipFor,cyan,pink,green,muted} from './ui.mjs';
import {ink,cream,gold,scenery,canopy,ground,hero,swordLength,slime,chest,glint,coin,measure} from './art.mjs';
import {night,ledge,embers,aura} from './night.mjs';
import {ATTACK,DEFEND,HEAL,FIREBALL,NOVA,spells,unavailable,
  maxHP,maxMP,foe,intent,potency,strike,impactFrame,actionFrames,chestType} from './world.mjs';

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
  frame(a,x,y,w,41);
  gauge(a,x+10,y+11,w-20,'HP',g.hp,maxHP(g),pink);
  gauge(a,x+10,y+24,w-20,'MP',g.mp,maxMP(g),cyan);
}
export function arena(w,h,stage){
  const stacked=h>=450;
  const height=stacked?150:84;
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

const icons={
  attack:['        www','       wwcc','      wwccc','     wwccc ',' y  wwccc  ','  ywwccc   ','  yoycc    ','  o yy     ',' y   y     ','yy         '],
  defend:['     y     ','   yywyy   ',' yyccwccyy ',' ycccwcccy ',' ywwwwwwwy ',' ycccwcccy ','  yccwccy  ','  yccwccy  ','   yywyy   ','     y     '],
  abilities:['     w     ','  v  y  v  ','   v y v   ','    ywy    ','wyywwwwwyyw','    ywy    ','   v y v   ','  v  y  v  ','     w     '],
  heal:['    ggg    ','    gwg    ','    gwg    ',' ggggwgggg ',' gwwwwwwwg ',' ggggwgggg ','    gwg    ','    gwg    ','    ggg    '],
  fireball:['       o   ','    o  o   ','    oo oo  ','  o ooooo  ','  ooooyyo  ',' ooooyyyoo ',' ooyyywyyo ','  oyywwwy  ','   oyyyy   '],
  nova:[' v   w   v ','  p  w  p  ','   v w v   ','    pwp    ','wwwwwwwwwww','    pwp    ','   v w v   ','  p  w  p  ',' v   w   v '],
  back:['   w       ','  ww       ',' www       ','wwwwwwwww  ',' www    ww ','  ww    ww ','   w    ww ','     wwww  ']
};
const palette={w:'ffffff',c:'3cd5ff',y:gold,o:'ff7239',v:'975dff',p:'f497ff',g:green};
export const moves={attack:ATTACK,defend:DEFEND,heal:HEAL,fireball:FIREBALL,nova:NOVA};
const commands=[
  [['attack','Attack'],['defend','Defend'],['abilities','Abilities']],
  [['heal','Heal'],['fireball','Fireball'],['nova','Super Nova'],['back','Back']]
];
// What the selected command will do, in one line.
function describe(g,id){
  const key=moves[id],problem=key&&unavailable(g,key);
  if(problem)return problem;
  if(id==='abilities')return 'Spend MP on magic';
  if(id==='back')return 'Back to attack and defend';
  const n=potency(g,key);
  if(id==='heal')return 'Restore '+n+' HP';
  const {hits,total}=strike(g,key);
  if(id==='defend')return 'Block 80%'+(n?' and get '+n+' MP':'')+(total?'. Hit back for '+total:'');
  return (hits>1?hits+' hits for ':'Deal ')+total+' damage';
}
function drawCommands(a,ui,menu,x,y,w,h){
  const {g}=ui,b=g.battle,choosing=b.phase==='choose',tip=tipFor(ui);
  const list=commands[ui.magic?1:0],gap=4,top=y+20;
  frame(a,x,y,w,h);
  const bw=Math.floor((w-12-gap*(list.length-1))/list.length),bh=h-28;
  const size=list.every(([,name])=>measure(name,2)<=bw-10)?2:1;
  list.forEach(([id,name],i)=>{
    const cost=spells.find(s=>s.key===moves[id])?.cost;
    const problem=moves[id]&&unavailable(g,moves[id]),bx=x+6+i*(bw+gap);
    const on=choosing?menu(id,name+(cost?', '+cost+' MP. ':'. ')+describe(g,id),[bx,top,bw,bh]):b.command===moves[id];
    button(a,on,'',bx,top,bw,bh,{disabled:!!problem||!choosing&&!on});
    const mid=top+Math.floor(bh/2),big=bh>70?2:1;
    a.sprite(bx+bw/2-5.5*big,mid-9-9*big,icons[id],palette,big);
    a.text(name,bx+bw/2,mid,problem?muted:on?'fff387':cream,size);
    if(cost)a.text(cost+' MP',bx+bw/2,mid+(size>1?16:11),problem?muted:cyan);
  });
  const id=list[Math.min(ui.slot||0,list.length-1)][0];
  const line=!choosing?b.phase==='enemy'?foe(g).name+' uses '+b.intent.name:'':tip||describe(g,id);
  a.text(line,x+w/2,y+9,tip&&choosing?gold:cream);
}
function creature(a,x,y,t,f,s,type,flash){
  if(type===chestType)chest(a,x,y,t,f,s,'awake',flash);
  else slime(a,x,y,t,f,s,type,flash);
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
// Say what is coming, and what to do about it.
function warning({name,power,heavy,swordMult}){
  if(swordMult>1)return ['Resting: '+swordMult+'X sword',green];
  if(heavy)return ['Big hit next: '+power,pink];
  return [name+' next: '+power,cream];
}
export function battle(a,ui,menu,scene){
  const {g,t}=ui,{w}=a,cx=w/2,b=g.battle,e=foe(g);
  const {bg,base,bottom,height,stacked}=scene;
  const choosing=b.phase==='choose',enemy=b.phase==='enemy',acting=b.phase==='hero';
  const move=choosing?intent(g):b.intent;
  const k=b.command,age=b.timer,progress=age/actionFrames;
  const hit=age>=impactFrame&&age<26;
  const boss=e.type===2;
  const dx=Math.round(Math.min(w*.252,160));
  const x=cx-dx,tx=cx+dx;
  const scale=stacked?3:w<380?2:3;
  const size=boss?(base>=200?5:4):b.chest?scale:scale+1;
  const dive=Math.sin(progress*Math.PI);
  const slash=acting&&k===ATTACK;
  const blast=enemy&&move.heavy;
  const rush=enemy&&b.hit&&!blast;
  const power=g.ranks[1],length=swordLength(power);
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
  const enraged=boss&&e.hp<=e.max/2;
  if(boss)embers(a,t,enraged?180:70);
  for(let i=0;i<24;i++)glint(a,(i*73+t*.21)%w,base-(i*33+t*.22)%(base-10),i%4?1:2);
  a.oval(hx,base+2,scale*10,3,'241c36');
  if(e.hp||age<20){
    a.oval(ex,base,size*11,4,'241c36');
    if(boss)aura(a,ex,fy,enraged?t*2:t,size);
    if(!rush)creature(a,ex,fy,t,-1,size,e.type,flash);
  }else{
    for(let i=-1;i<=1;i++)coin(a,tx+i*(age-12)*2,base-20-(age-16)*3+i*i*8,t+i*5,2);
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
    a.sprite(u-11,base-45,icons.defend,palette,2);
  }
  if(acting&&b.strike?.hits)relicFX(a,g,age,x,tx,base-36);
  if(choosing&&b.charge){
    for(let i=0;i<6;i++)glint(a,x+Math.sin(i*7+t*.03)*26,base-(i*11+t*.65)%63,2,gold);
  }
  if(age>=16){
    const self=k===HEAL||k===DEFEND;
    const yy=base-60-(age-16);
    if(enemy&&b.hit)popup(a,x,yy,'-'+b.hit,pink);
    if(acting)popup(a,self?x:tx,yy,(self?'+':'-')+b.amount,self?green:cream);
    if(acting&&k===DEFEND&&b.strike.total)popup(a,tx,yy,'-'+b.strike.total,gold);
    if(acting&&b.strike?.heal)popup(a,x,yy,'+'+b.strike.heal,green);
    if(acting&&b.strike?.mana)popup(a,x,yy+24,'+'+b.strike.mana,cyan);
  }
  if(ui.mode!=='play')return;
  // The top right corner belongs to the details and pause buttons.
  const pw=Math.min(155,Math.floor((w-76)/2));
  playerPanel(a,g,7,7,pw);
  const left=pw+11,wide=measure(e.name,2)<pw-16;
  frame(a,left,7,pw,54);
  a.text(e.name,left+pw/2,wide?12:17,boss?pink:gold,wide?2:1);
  gauge(a,left+10,31,pw-20,'HP',e.hp,e.max,pink);
  const [text,color]=warning(move);
  a.text(text,left+pw/2,45,color);
  const panelW=Math.min(482,w-16);
  drawCommands(a,ui,menu,Math.round(cx-panelW/2),bottom,panelW,height);
}
