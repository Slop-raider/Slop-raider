import {relics} from './relics.mjs';
import {miniature} from './island.mjs';
import {cube} from './voxels.mjs';
import {ink,cream,gold,glint,coin,slime,measure,random} from './art.mjs';
import {
  MAP_W,MAP_H,SANCTUARY,LAIR_DEFS,BUILDINGS,REPAIR_COST,
  terrainAt,tileIndex,buildingAt,unitAt,lairAt,buildingSynergy,
  realmBonuses,canBuild,canDescend,canRepair,canDemolish,enemyNextTarget
} from './map.mjs';

const cyan='66f7fa',pink='ff6582',green='8ef989',muted='9ba8da',lilac='bb9cf5',amber='ff9d3b';

function frame(a,x,y,w,h,top='282e68',bot='181b44'){
  a.box(x,y+2,w,h,ink,3);
  a.box(x,y,w,h,ink,3);
  a.box(x+2,y+2,w-4,h-4,'6f7cc0',2);
  a.rect(x+4,y+2,w-8,1,'d9e8ff');
  a.box(x+3,y+3,w-6,h-6,bot,2);
  a.rect(x+4,y+3,w-8,Math.max(4,Math.floor(h*.36)),top);
  for(const u of [x+2,x+w-5])for(const v of [y+2,y+h-5]){
    a.rect(u,v,3,3,'9e6830');
    a.rect(u,v,2,2,gold);
  }
}

function btn(a,ui,add,id,label,x,y,w,h,opts={}){
  const {disabled=false,primary=false,accent=false,sub='',tag='',small=false,icon}=opts;
  const hover=!disabled&&ui.hover===id;
  const bgTop=disabled?'1f1d38':primary?(hover?'ff8e26':'e64e24'):accent?(hover?'2e6c6f':'1d5257'):(hover?'4a4288':'2c2860');
  const bgBot=disabled?'141328':primary?'99261b':accent?'12353d':'18173c';
  a.box(x,y+1,w,h,ink,2);
  a.box(x+1,y+1,w-2,h-2,bgBot,2);
  a.box(x+1,y+1,w-2,Math.max(4,h-5),bgTop,2);
  if(!disabled)a.rect(x+3,y+1,w-6,1,primary?'ffe680':accent?cyan:'9d95e8');
  const c=disabled?muted:primary||hover?'fff6a8':cream;
  if(sub){
    const inset=icon?32:6;
    if(icon)miniature(a,icon,x+1,y+Math.floor((h-26)/2),26,26);
    a.text(label,x+inset,y+4,c,1,'left');
    a.text(sub,x+inset,y+h-10,disabled?muted:accent?green:gold,1,'left');
    if(tag)a.text(tag,x+w-5,y+4,disabled?muted:gold,1,'right');
  }else if(tag){
    if(icon)miniature(a,icon,x+1,y+1,20,20);
    a.text(label,x+(icon?24:5),y+Math.floor((h-7)/2),c,1,'left');
    a.text(tag,x+w-5,y+Math.floor((h-7)/2),disabled?muted:accent?green:gold,1,'right');
  }else{
    const sz=!small&&h>=28&&measure(label,2)<=w-14?2:1;
    a.text(label,x+w/2,y+Math.floor((h-7*sz)/2),c,sz,'center');
  }
  if(!disabled)add(id,label+(tag?' '+tag:''),[x,y,w,h]);
}

function drawOcean(a,t){
  a.gradient(0,a.h,'113264','174a85','16629e','124b82','0d2b57');
  const r=random(901);
  for(let i=0;i<70;i++){
    const x=(r(a.w)+Math.floor(t*.12*(1+i%2)))%a.w;
    const y=r(a.h);
    a.rect(x,y,5+r(10),1,i%3?'2d80ba':'53b2d9');
  }
}

function construction(ow,b){
  if(ow.fxTimer>0&&ow.fx.some(f=>f.kind==='build'&&f.x===b.x&&f.y===b.y)){
    return Math.min(4,1+Math.floor((22-ow.fxTimer)/5));
  }
  return 4;
}

function drawTile(a,ow,ch,tx,ty,x,y,w,h,t,l,b){
  const water=ch==='R'||ch==='B';
  miniature(a,water?'water':'grass',x,y,w,h,(tx+ty*5)%6);
  if(water){
    for(let i=0;i<4;i++){
      const wy=y+((i*6+Math.floor(t*.15)+ty*8)%(h-2));
      a.rect(x+4+(i*7)%(w-12),wy,6,1,'90fbff');
    }
    if(ch==='R')return;
  }
  const kind=b?BUILDINGS[b.type].key:l?.sealed?'sealed':ch;
  if(kind==='.')return;
  if(!water)a.box(x+3,y+Math.round(h*.58),w-6,Math.round(h*.22),'257746',2);
  miniature(a,kind,x,y,w,h,0,b?construction(ow,b):4);
  const cx=x+Math.round(w*.5),cy=y+Math.round(h*.58);
  if(b){
    if(b.type<2){
      const rise=Math.floor(t*.1)%5;
      cube(a,x+Math.floor(w*.75)+Math.floor(rise/2),y+4-rise,2,b.type?'ff9238':'d2f3ff');
    }
    if(buildingSynergy(ow,tx,ty,b.type).active&&t%36<22)glint(a,x+w-5,y+5,2,gold);
  }
  if(ch==='S'||l?.sealed)glint(a,cx,y+Math.round(h*.24),t%30<15?2:1,cyan);
  if(l&&!l.sealed){
    if(l.id<2){
      glint(a,cx+3,cy+3,t%24<12?2:1);
      const bw=measure(String(l.spawnIn))+4;
      a.box(x+w-bw-1,y+1,bw,10,ink,1);
      a.text(String(l.spawnIn),x+w-1-bw/2,y+2,l.spawnIn<=1?pink:gold);
    }else if(!ow.lairs[0].sealed||!ow.lairs[1].sealed){
      a.box(cx-4,cy-5,9,10,ink,1);
      a.box(cx-2,cy-4,5,6,cream,1);
      a.rect(cx-1,cy-3,3,4,ink);
      a.rect(cx-3,cy,7,5,'cf92ff');
      a.rect(cx,cy+1,1,3,ink);
    }else glint(a,cx+3,cy,3,'ff4563');
  }
  if(b&&b.hp<b.maxHp){
    a.rect(x+4,y+2,w-8,3,ink);
    a.rect(x+5,y+3,Math.max(1,Math.floor((w-10)*b.hp/b.maxHp)),1,green);
  }
}

function drawUnit(a,u,ow,x,y,tw,th,t){
  const cx=x+Math.floor(tw/2),cy=y+Math.floor(th*.66);
  const bob=Math.round(Math.sin(t*.14+u.id)*1.5);
  a.oval(cx,cy,10,3,'172624');
  slime(a,cx,cy+bob,t,-1,th>=32?.84:.68,u.type);
  // HP pips underneath
  const pipW=Math.floor((tw-8)/u.maxOwHp);
  for(let i=0;i<u.maxOwHp;i++){
    a.rect(x+4+i*pipW,y+th-4,Math.max(2,pipW-1),2,i<u.owHp?pink:'2a243d');
  }
  // March intent indicator toward next step
  const next=enemyNextTarget(ow,u);
  if(next){
    const dx=Math.sign(next[0]-u.x),dy=Math.sign(next[1]-u.y);
    const ax=cx+dx*Math.floor(tw*.38),ay=cy-2+dy*Math.floor(th*.34);
    a.rect(ax-1,ay-1,3,3,t%24<12?'ffdf59':'ff5c5c');
  }
}

function drawMap(a,ui,add,mx,my,tw,th){
  const {g,t}=ui,ow=g.ow;
  const mw=tw*MAP_W,mh=th*MAP_H;
  // Island cliff border
  a.box(mx-5,my-4,mw+10,mh+12,ink,4);
  a.box(mx-3,my-2,mw+6,mh+8,'574238',3);
  a.rect(mx-3,my+mh+2,mw+6,4,'38292b');
  a.rect(mx-2,my-2,mw+4,2,'89725e');

  // Check if selected tile is a Tower (or empty plains with Tower hover) to show range preview!
  const selB=buildingAt(ow,ow.cx,ow.cy);
  const showRange=selB?.type===3? (buildingSynergy(ow,ow.cx,ow.cy,3).active?3:2) :
    (ui.hover==='ow_build3'&&terrainAt(ow.cx,ow.cy)==='.'&&!selB&&!unitAt(ow,ow.cx,ow.cy)?
      (buildingSynergy(ow,ow.cx,ow.cy,3).active?3:2):0);

  for(let ty=0;ty<MAP_H;ty++){
    for(let tx=0;tx<MAP_W;tx++){
      const x=mx+tx*tw,y=my+ty*th;
      const ch=terrainAt(tx,ty);
      const l=lairAt(ow,tx,ty),b=buildingAt(ow,tx,ty);
      const selected=tx===ow.cx&&ty===ow.cy;
      if(selected) a.rect(x,y+th-3,tw,3,'873825');
      drawTile(a,ow,ch,tx,ty,x,y-(selected?2:0),tw,th,t,l,b);
      // Subtle grid bevel
      if(ch!=='R'&&ch!=='B')a.rect(x,y+th-1,tw,1,'27243f');
      a.rect(x+tw-1,y,1,th,'19514d');

      if(showRange>0&&Math.abs(tx-ow.cx)+Math.abs(ty-ow.cy)<=showRange&&!(tx===ow.cx&&ty===ow.cy)){
        a.rect(x+2,y+2,tw-4,1,'ffe77a');
        a.rect(x+2,y+th-3,tw-4,1,'ffe77a');
        a.rect(x+2,y+2,1,th-4,'ffe77a');
        a.rect(x+tw-3,y+2,1,th-4,'ffe77a');
      }

      if(tx===SANCTUARY.x&&ty===SANCTUARY.y&&ow.sanctuaryHp<ow.sanctuaryMaxHp){
        const bw=tw-8;
        a.rect(x+4,y+2,bw,3,ink);
        a.rect(x+5,y+3,Math.max(1,Math.floor((bw-2)*ow.sanctuaryHp/ow.sanctuaryMaxHp)),1,cyan);
      }
      const u=unitAt(ow,tx,ty);
      if(u)drawUnit(a,u,ow,x,y,tw,th,t);

      // Clickable tile hit area
      if(ui.mode==='play'){
        const idx=tileIndex(tx,ty);
        const label=l?LAIR_DEFS[l.id].name:u?u.name:b?BUILDINGS[b.type].name:
          ch==='S'?'Sanctuary':ch==='R'?'River':ch==='B'?'Bridge':ch==='F'?'Forest':ch==='M'?'Mountain':'Plains';
        add('tile'+idx,label+' ('+(tx+1)+','+(ty+1)+')',[x,y,tw,th]);
      }
    }
  }

  // Turn animation FX (Watchtower bolts, gold popups, hits)
  if(ow.fxTimer>0&&ow.fx.length){
    const p=1-ow.fxTimer/34;
    for(const f of ow.fx){
      if(f.kind==='shot'){
        const x1=mx+(f.x1+.5)*tw,y1=my+(f.y1+.35)*th;
        const x2=mx+(f.x2+.5)*tw,y2=my+(f.y2+.5)*th;
        a.line(x1,y1,x2,y2,gold,2);
        const bx=x1+(x2-x1)*Math.min(1,p*1.6),by=y1+(y2-y1)*Math.min(1,p*1.6);
        glint(a,bx,by,3,'fff8ad');
      }else if(f.kind==='gold'){
        const gx=mx+(f.x+.5)*tw,gy=my+f.y*th-Math.round(p*10);
        a.text('+'+f.amount+'G',gx,gy,gold);
      }else if(f.kind==='hit'){
        const hx=mx+(f.x+.5)*tw,hy=my+(f.y+.4)*th;
        a.oval(hx,hy,6,6,'ff425c');
        a.text('-'+f.dmg,hx,hy-8,cream);
      }else if(f.kind==='build'||f.kind==='repair'){
        const bx=mx+(f.x+.5)*tw,by=my+(f.y+.4)*th;
        glint(a,bx,by,Math.max(1,Math.round(5*(1-p))),f.kind==='repair'?green:gold);
      }
    }
  }

  // The chosen block rises inside the golden brackets.
  const sx=mx+ow.cx*tw,sy=my+ow.cy*th;
  const pulse=t%28<14?gold:'fff7b0';
  a.rect(sx,sy,tw,1,gold);a.rect(sx,sy+th-2,tw,1,gold);
  a.rect(sx,sy,1,th,gold);a.rect(sx+tw-1,sy,1,th,gold);
  const len=Math.max(4,Math.floor(tw*.26));
  // Corner brackets
  a.rect(sx,sy,len,2,pulse);a.rect(sx,sy,2,len,pulse);
  a.rect(sx+tw-len,sy,len,2,pulse);a.rect(sx+tw-2,sy,2,len,pulse);
  a.rect(sx,sy+th-2,len,2,pulse);a.rect(sx,sy+th-len,2,len,pulse);
  a.rect(sx+tw-len,sy+th-2,len,2,pulse);a.rect(sx+tw-2,sy+th-len,2,len,pulse);
  // A floating gold block marks the cursor.
  const ay=sy-4+Math.round(Math.sin(t*.16)*1.5),ax=sx+Math.floor(tw/2);
  a.rect(ax-5,ay,3,2,cream);a.rect(ax+3,ay,3,2,cream);
  cube(a,ax-1,ay-1,4,gold);
}

function tileSummary(g){
  const ow=g.ow,x=ow.cx,y=ow.cy;
  const ch=terrainAt(x,y);
  const u=unitAt(ow,x,y);
  if(u){
    const weak=u.owHp<u.maxOwHp;
    return {
      kind:'unit',title:u.name,color:pink,
      line1:'HP '+u.owHp+'/'+u.maxOwHp+(weak?'  TOWER HIT!':'  BOUNTY '+u.bounty+'G'),
      line2:weak?'STARTS WEAKENED IN BATTLE!':'RAID FOR GOLD + LAIR DELAY'
    };
  }
  const l=lairAt(ow,x,y);
  if(l){
    const def=LAIR_DEFS[l.id];
    const locked=l.id===2&&!(ow.lairs[0].sealed&&ow.lairs[1].sealed);
    return {
      kind:l.sealed?'sealed':'lair',title:def.name,color:l.sealed?green:locked?lilac:amber,
      line1:l.sealed?'SEALED  +'+def.income+'G/T':locked?'SEAL RUINS & EMBER FIRST':
        (l.id===2?'FINAL BOSS - IDEA REWARD':'SPAWNS IN '+l.spawnIn+'T  +'+def.bounty+'G'),
      line2:l.sealed?def.desc:locked?'SEALED BY DARK BARRIER':def.blessing
    };
  }
  if(x===SANCTUARY.x&&y===SANCTUARY.y){
    const b=realmBonuses(g);
    return {
      kind:'sanctuary',title:'Sanctuary Keep',color:cyan,
      line1:'HP '+ow.sanctuaryHp+'/'+ow.sanctuaryMaxHp+'  +'+b.goldPerTurn+'G/T',
      line2:'ADJ VILLAGES & SHRINES BONUS'
    };
  }
  const b=buildingAt(ow,x,y);
  if(b){
    const def=BUILDINGS[b.type],syn=buildingSynergy(ow,x,y,b.type);
    return {
      kind:'building',title:def.name+(syn.active?' *'+syn.name:''),color:syn.active?gold:cream,
      line1:'HP '+b.hp+'/'+b.maxHp+'  '+def.base,
      line2:syn.active?'SYNERGY: '+syn.bonus:'TIP: '+syn.rule
    };
  }
  if(ch==='.'){
    const hits=BUILDINGS.filter(d=>buildingSynergy(ow,x,y,d.id).active).map(d=>d.name);
    return {
      kind:'plains',title:'Build Site',color:green,
      line1:hits.length?'SYNERGY: '+hits.join(' / '):'OPEN PLAINS - BUILD STRUCTURE',
      line2:'BUILDINGS BOOST YOUR RAIDER!'
    };
  }
  const tInfo={
    R:['River','ADJ VILLAGE: +10HP +3G/T'],
    B:['Bridge','ENEMY MARCH CROSSING'],
    F:['Forest','ADJ SHRINE: +6MP +2MP/T'],
    M:['Mountain','ADJ FORGE: +3ATK +10%SPD']
  }[ch]||['Terrain',''];
  return {kind:'terrain',title:tInfo[0],color:muted,line1:tInfo[1],line2:'PICK PLAINS, FOE OR LAIR'};
}

function drawActionContent(a,ui,add,px,py,pw,ph,compact){
  const {g}=ui,ow=g.ow,b=realmBonuses(g);
  const info=tileSummary(g);
  const play=ui.mode==='play';

  // Header & info text
  a.text(info.title,px+8,py+7,info.color,1,'left');
  if(!compact){
    a.rect(px+8,py+18,pw-16,1,'4a528a');
    a.text(info.line1,px+8,py+23,cream,1,'left');
    a.text(info.line2,px+8,py+35,info.kind==='plains'&&info.line1.startsWith('SYNERGY')?gold:muted,1,'left');
  }else{
    a.text(info.line1,px+pw-8,py+7,cream,1,'right');
  }

  let bodyY=compact?py+18:py+50;
  const footH=compact?22:28;
  const footY=py+ph-footH-6;

  // Give individual pieces a close-up where the inspector has room.
  if(!compact&&info.kind!=='plains'&&footY-bodyY>=150){
    const x=ow.cx,y=ow.cy,unit=unitAt(ow,x,y),building=buildingAt(ow,x,y);
    const kind=building?BUILDINGS[building.type].key:info.kind==='sealed'?'sealed':terrainAt(x,y);
    const cx=px+Math.floor(pw/2),top=bodyY+Math.round(2*Math.sin(ui.t*.065));
    a.oval(cx,bodyY+64,29,3,ink);
    miniature(a,kind==='R'||kind==='B'?'water':'plinth',cx-32,top,64,64);
    if(unit)slime(a,cx,top+48,ui.t,-1,2,unit.type);
    else if(kind!=='R')miniature(a,kind,cx-32,top,64,64,0,building?construction(ow,building):4);
    bodyY+=66;
  }
  if(info.kind==='plains'){
    if(compact){
      // 2x2 compact build buttons
      const bw=Math.floor((pw-20)/2),bh=22;
      BUILDINGS.forEach((def,i)=>{
        const col=i%2,row=(i-col)/2;
        const bx=px+7+col*(bw+6),by=bodyY+row*(bh+4);
        const syn=buildingSynergy(ow,ow.cx,ow.cy,i).active;
        const ok=canBuild(g,ow.cx,ow.cy,i);
        btn(a,ui,play?add:()=>{},'ow_build'+i,(i+1)+' '+def.name+(syn?'*':''),bx,by,bw,bh,
          {icon:def.key,disabled:!ok,accent:syn&&ok,tag:def.cost+'G',small:true});
      });
    }else{
      // 4 crisp vertical rows showing stat & synergy!
      const avail=footY-bodyY-6;
      const rh=Math.min(34,Math.floor((avail-9)/4));
      BUILDINGS.forEach((def,i)=>{
        const by=bodyY+i*(rh+3);
        const syn=buildingSynergy(ow,ow.cx,ow.cy,i);
        const ok=canBuild(g,ow.cx,ow.cy,i);
        const name=(i+1)+' '+def.name;
        const full=name+' *'+syn.name;
        const label=!syn.active?name:measure(full)<pw-75?full:name+' *';
        btn(a,ui,play?add:()=>{},'ow_build'+i,label,px+7,by,pw-14,rh,
          {icon:def.key,disabled:!ok,accent:syn.active&&ok,sub:rh>=26?(syn.active?syn.bonus:def.base):'',tag:def.cost+'G'});
      });
    }
  }else if(info.kind==='lair'||info.kind==='unit'){
    const desc=canDescend(g,ow.cx,ow.cy);
    const locked=desc?.locked;
    const bh=compact?30:38;
    const by=bodyY+(compact?6:12);
    const label=locked?'SEAL 2 LAIRS FIRST':info.kind==='unit'?'DESCEND & FIGHT':'DESCEND & RAID';
    btn(a,ui,play?add:()=>{},'ow_descend',label,px+7,by,pw-14,bh,{disabled:locked,primary:!locked,small:compact});
    if(!compact){
      a.text(desc?.lair?.id===2?'FINAL BATTLE':'WIN A RELIC',px+pw/2,by+bh+10,cyan);
      a.text('FULL HP/MP + REALM BUFFS',px+pw/2,by+bh+22,gold);
    }else{
      a.text(info.line2,px+pw/2,by+bh+5,gold);
    }
  }else if(info.kind==='building'||info.kind==='sanctuary'){
    const rep=canRepair(g,ow.cx,ow.cy),dem=canDemolish(g,ow.cx,ow.cy);
    const bh=compact?24:30;
    const by=bodyY+(compact?6:10);
    if(compact){
      const bw=Math.floor((pw-20)/2);
      btn(a,ui,play?add:()=>{},'ow_repair','REPAIR',px+7,by,bw,bh,{disabled:!rep,accent:rep,tag:REPAIR_COST+'G',small:true});
      if(dem)btn(a,ui,play?add:()=>{},'ow_demolish','DEMOLISH',px+13+bw,by,bw,bh,{small:true});
      else a.text('KEEP SAFE',px+13+bw+bw/2,by+8,cyan);
    }else{
      btn(a,ui,play?add:()=>{},'ow_repair','REPAIR +50 HP',px+7,by,pw-14,bh,{disabled:!rep,accent:rep,tag:REPAIR_COST+'G'});
      if(dem)btn(a,ui,play?add:()=>{},'ow_demolish','DEMOLISH (+50% G)',px+7,by+bh+8,pw-14,bh);
    }
  }else{
    const mid=bodyY+Math.floor((footY-bodyY)/2)-12;
    a.text('PICK PLAINS TO BUILD',px+pw/2,mid,cream);
    a.text('OR LAIR/FOE TO RAID',px+pw/2,mid+13,gold);
  }

  // Footer: Shop (B) + End Turn (E)
  const shopW=Math.floor((pw-18)*.42);
  const turnW=pw-18-shopW;
  const canBuy=g.stats.some((lvl,i)=>lvl<5&&g.gold>=12+lvl*8);
  btn(a,ui,play?add:()=>{},'shop',compact?'SHOP B':'SHOP (B)',px+7,footY,shopW,footH,{accent:canBuy,small:true});
  btn(a,ui,play?add:()=>{},'ow_end','END TURN +'+b.goldPerTurn+'G',px+11+shopW,footY,turnW,footH,{primary:true,small:true});
}

export function drawOverworld(a,ui,add){
  const {g,t}=ui,{w,h}=a,ow=g.ow,b=realmBonuses(g);
  drawOcean(a,t);

  const wide=w>=480;
  const tall=!wide&&h>=450;

  // Top HUD bar (leaves top-right icons clear: 98px on w>=400, 38px on w<400)
  const iconPad=w>=400?100:38;
  const topW=w-12-iconPad;
  frame(a,6,6,topW,28);
  a.text('LV '+g.level,14,17,gold,1,'left');
  coin(a,56,20,t);
  a.text(String(g.gold),66,17,gold,1,'left');
  a.text('T'+ow.turn,topW-4,17,cyan,1,'right');
  const lairStr='LAIRS '+g.cleared+'/3';
  if(topW>=240){
    a.text('POP '+b.pop,108,17,green,1,'left');
    a.text(lairStr,topW-34,17,b.citadelOpen?pink:cream,1,'right');
  }else{
    a.text(lairStr,Math.round(topW*.56),17,b.citadelOpen?pink:cream);
  }

  if(wide){
    const panelW=Math.min(208,Math.max(188,Math.floor(w*.38)));
    const tw=Math.min(38,Math.floor((w-panelW-32)/MAP_W));
    const th=Math.min(34,Math.floor((h-78)/MAP_H));
    const mw=tw*MAP_W,mh=th*MAP_H;
    const groupW=mw+12+panelW;
    const mx=Math.max(10,Math.floor((w-groupW)/2));
    const my=40;
    drawMap(a,ui,add,mx,my,tw,th);
    // Realm bonuses strip below the map
    const by=my+mh+8,bh=Math.max(26,h-by-6);
    frame(a,mx-2,by,mw+4,bh);
    a.text('REALM BUFFS',mx+8,by+6,gold,1,'left');
    a.text('SYN '+b.synergies+(b.sunlit?' *SUN':'')+(b.ember?' *EMB':''),mx+mw-6,by+6,cyan,1,'right');
    const buffLine='+'+b.hp+'HP  +'+b.atk+'ATK  +'+b.def+'DEF  +'+b.mp+'MP'+(b.spellPct?'  +'+b.spellPct+'%SPL':'');
    a.text(buffLine,mx+mw/2,by+bh-11,green);

    // Right side inspector & action panel
    const px=mx+mw+12,ph=h-46;
    frame(a,px,40,panelW,ph);
    drawActionContent(a,ui,add,px,40,panelW,ph,false);
  }else if(tall){
    // Portrait touch layout (e.g. 320x680)
    frame(a,6,38,w-12,26);
    a.text('+'+b.hp+'HP +'+b.atk+'ATK +'+b.def+'DEF +'+b.mp+'MP',w/2,47,green);
    const tw=Math.floor((w-24)/MAP_W),th=Math.min(tw,Math.floor((h-300)/MAP_H));
    const mw=tw*MAP_W,mh=th*MAP_H;
    const mx=Math.floor((w-mw)/2),my=72;
    drawMap(a,ui,add,mx,my,tw,th);

    const py=my+mh+10,ph=Math.min(256,h-py-8);
    frame(a,6,py,w-12,ph);
    drawActionContent(a,ui,add,6,py,w-12,ph,false);

    if(h-(py+ph)>=70){
      const oy=py+ph+6,oh=h-oy-6;
      frame(a,6,oy,w-12,oh);
      a.text('OBJECTIVES',w/2,oy+8,gold);
      LAIR_DEFS.forEach((d,i)=>{
        const sealed=ow.lairs[i].sealed;
        const txt=(sealed?'OK: ':'- ')+d.name+(i===0?' (VOTE)':i===2?' (IDEA)':'');
        a.text(txt,16,oy+21+i*12,sealed?green:cream,1,'left');
      });
    }
  }else{
    // Compact small landscape (320x288, 384x288)
    const tw=Math.min(36,Math.floor((w-20)/MAP_W)),th=Math.min(36,Math.floor((h-150)/MAP_H));
    const mw=tw*MAP_W,mh=th*MAP_H;
    const mx=Math.floor((w-mw)/2),my=38;
    drawMap(a,ui,add,mx,my,tw,th);
    const py=my+mh+6,ph=h-py-4;
    frame(a,6,py,w-12,ph);
    drawActionContent(a,ui,add,6,py,w-12,ph,true);
  }

  // Celebratory banner when returning from a Lair or Skirmish victory
  if(ow.banner&&ui.mode==='play'){
    const id=ow.banner.relic;
    const bw=Math.min(w-24,274),bh=id?59:46,bx=Math.round((w-bw)/2),by=44;
    frame(a,bx,by,bw,bh,'3d357a','1b1642');
    a.text(ow.banner.title,w/2,by+7,gold);
    a.text(ow.banner.sub,w/2,by+19,cyan);
    a.text(ow.banner.detail,w/2,by+31,green);
    if(id)a.text(relics[id].name+' x'+g.relics[id]+' EQUIPPED',w/2,by+43,gold);
  }
}
