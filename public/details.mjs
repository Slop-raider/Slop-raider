// Every number the main screens leave out: stats, synergies, blessings, relics.
import {cream,gold} from './art.mjs';
import {frame,button,cyan,green,muted} from './ui.mjs';
import {drawCards} from './relic-art.mjs';
import {damage,defence,maxHP,maxMP,nextLevel,guardMP} from './world.mjs';
import {BUILDINGS,LAIR_DEFS,MAX_RANK,realmBonuses,hasSynergy} from './map.mjs';

export const detailPages=g=>1+Math.ceil(Object.keys(g.relics).length/4);

function drawStats(a,g){
  const cx=Math.round(a.w/2),y=Math.round(a.h/2)-138,b=realmBonuses(g);
  frame(a,cx-154,y,308,242);
  a.text('DETAILS',cx,y+11,gold,2);
  const pairs=[
    ['LEVEL',g.level],['EXP',g.exp+'/'+nextLevel(g)],
    ['MAX HP',maxHP(g)],['MAX MP',maxMP(g)],
    ['ATTACK',damage(g)],['ARMOUR',defence(g)],
    ['SPELLS','+'+b.spellPct+'%'],['SPEED','+'+b.speedPct+'%'],
    ['GOLD A TURN',b.goldPerTurn],['MP A FIGHT TURN',b.mpRegen]
  ];
  pairs.forEach(([name,n],i)=>{
    const x=cx+(i%2?8:-142),yy=y+34+(i>>1)*12;
    a.text(name,x,yy,muted,1,'left');
    a.text(String(n),x+134,yy,cream,1,'right');
  });
  a.text('SYNERGIES: BUILD NEXT TO THE RIGHT SPOT',cx,y+101,gold);
  BUILDINGS.forEach((def,i)=>{
    const yy=y+115+i*12,own=g.ow.buildings.filter(b=>b.type===i);
    const on=own.some(b=>hasSynergy(g.ow,b.x,b.y,i));
    a.text(def.name+' '+(own.length?g.ranks[i]+'/'+MAX_RANK:''),cx-142,yy,own.length?cream:muted,1,'left');
    a.text((on?'ACTIVE: ':'NEEDS ')+def.rule,cx+142,yy,on?green:muted,1,'right');
  });
  a.text('LAIRS',cx,y+168,gold);
  LAIR_DEFS.slice(0,2).forEach((def,i)=>{
    const l=g.ow.lairs[i],yy=y+182+i*12;
    a.text(def.name,cx-142,yy,cream,1,'left');
    a.text(l.sealed?def.blessing:'NEW ENEMIES IN '+l.spawnIn+(l.spawnIn===1?' TURN':' TURNS'),cx+142,yy,l.sealed?green:muted,1,'right');
  });
  a.text('DEFEND BLOCKS 80% AND GIVES '+guardMP+' MP',cx,y+213,cyan);
  a.text('10 COINS IN A RAID REPAIR YOUR REALM',cx,y+225,cyan);
  return y+247;
}
export function drawDetails(a,ui,menu,ornament){
  const {g}=ui,pages=detailPages(g),page=ui.page||0,cx=Math.round(a.w/2);
  a.shade(0,0,a.w,a.h,.7);
  const y=page?drawCards(a,ui,Object.keys(g.relics).slice(page*4-4,page*4),'MY RELICS','THIS RUN',null,ornament):drawStats(a,g);
  const items=pages>1?[['next',page?'NEXT':'MY RELICS'],['back','BACK']]:[['back','BACK']];
  items.forEach(([id,label],i)=>{
    const area=[cx+(items.length>1?i*104-102:-50),y,100,22];
    button(a,menu(id,label,area),label,...area);
  });
}
