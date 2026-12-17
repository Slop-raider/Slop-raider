// Top-down SNES-style ActRaiser overworld renderer and interactive controls.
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
  const {disabled=false,primary=false,accent=false,sub='',tag='',small=false}=opts;
  const hover=!disabled&&ui.hover===id;
  const bgTop=disabled?'1f1d38':primary?(hover?'ff8e26':'e64e24'):accent?(hover?'2e6c6f':'1d5257'):(hover?'4a4288':'2c2860');
  const bgBot=disabled?'141328':primary?'99261b':accent?'12353d':'18173c';
  a.box(x,y+1,w,h,ink,2);
  a.box(x+1,y+1,w-2,h-2,bgBot,2);
  a.box(x+1,y+1,w-2,Math.max(4,h-5),bgTop,2);
  if(!disabled)a.rect(x+3,y+1,w-6,1,primary?'ffe680':accent?cyan:'9d95e8');
  const c=disabled?muted:primary||hover?'fff6a8':cream;
  if(sub){
    a.text(label,x+6,y+4,c,1,'left');
    a.text(sub,x+6,y+h-10,disabled?muted:accent?green:gold,1,'left');
    if(tag)a.text(tag,x+w-5,y+4,disabled?muted:gold,1,'right');
  }else if(tag){
    a.text(label,x+5,y+Math.floor((h-7)/2),c,1,'left');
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

function drawTileBase(a,ch,x,y,tw,th,tx,ty,t){
  const r=random(tx*31+ty*97+17);
  if(ch==='R'){
    a.rect(x,y,tw,th,'187aa8');
    a.rect(x+1,y+1,tw-2,th-2,'26a8cf');
    for(let i=0;i<4;i++){
      const wy=y+3+((i*6+Math.floor(t*.15))%(th-5));
      a.rect(x+3+(i*7)%(tw-10),wy,6,1,'9cfcf6');
    }
    a.rect(x,y,2,th,'11547a');
    a.rect(x+tw-2,y,2,th,'11547a');
    return;
  }
  if(ch==='B'){
    drawTileBase(a,'R',x,y,tw,th,tx,ty,t);
    const by=y+Math.floor(th*.22),bh=Math.max(10,Math.floor(th*.56));
    a.rect(x,by-1,tw,bh+2,ink);
    a.rect(x,by,tw,bh,'9b5c2c');
    a.rect(x,by+1,tw,bh-3,'cc8542');
    for(let px=x+3;px<x+tw-2;px+=5)a.rect(px,by,1,bh,'693a1a');
    a.rect(x,by,tw,2,'e8b56b');
    a.rect(x,by+bh-2,tw,2,'5a2e14');
    return;
  }
  // Lush grass base for plains, forest, mountain, sanctuary, lairs.
  const alt=(tx+ty)&1;
  a.rect(x,y,tw,th,alt?'2b8c3e':'349b44');
  a.rect(x+1,y+1,tw-2,th-2,alt?'3aa347':'45b34c');
  a.rect(x+1,y+1,tw-2,1,'6fd058');
  for(let i=0;i<3;i++){
    const gx=x+3+r(Math.max(2,tw-6)),gy=y+3+r(Math.max(2,th-6));
    a.rect(gx,gy,2,1,'7ee05a');
    if(ch==='.'&&i===0&&!r(3))a.rect(gx,gy-1,1,1,r(2)?'fff078':'ff8da6');
  }
  if(ch==='F'){
    // Dense emerald forest canopy.
    const cx=x+Math.floor(tw/2),cy=y+Math.floor(th/2);
    for(const [dx,dy] of [[-7,-3],[6,-4],[0,3],[-6,4],[7,3]]){
      const ux=cx+Math.round(dx*tw/34),uy=cy+Math.round(dy*th/32);
      a.oval(ux,uy+2,5,4,'113e33');
      a.oval(ux,uy,5,4,'186e3b');
      a.oval(ux-1,uy-1,3,2,'50c446');
    }
  }else if(ch==='M'){
    // Craggy mountain peak with snow & gold ore flecks.
    const cx=x+Math.floor(tw/2),bot=y+th-3,h=Math.max(12,th-6),mw=Math.floor(tw*.42);
    for(let i=0;i<h;i++){
      const w=Math.max(1,Math.round(mw*(i/h)));
      a.rect(cx-w,bot-h+i,w*2+1,1,i<h*.28?'e8f0ff':i<h*.45?'8995b8':'4a4d75');
      a.rect(cx,bot-h+i,w+1,1,i<h*.28?'b7c9e8':'343559');
    }
    a.rect(cx-3,bot-4,2,2,gold);
    a.rect(cx+2,bot-6,1,2,'ffe98a');
  }else if(ch==='S'){
    // Sanctuary / Keep
    const cx=x+Math.floor(tw/2),bot=y+th-3;
    a.box(cx-10,bot-13,20,13,ink,2);
    a.rect(cx-9,bot-12,18,11,'d5dced');
    a.rect(cx-9,bot-12,8,11,'ffffff');
    a.rect(cx-3,bot-7,6,6,'2a3159');
    a.rect(cx-2,bot-6,4,5,cyan);
    // Battlements & golden roof
    for(let i=-9;i<=7;i+=4)a.rect(cx+i,bot-15,3,3,'b0bdd9');
    a.rect(cx-6,bot-18,12,4,gold);
    a.rect(cx-4,bot-20,8,2,cream);
    // Fluttering banner
    const wave=Math.round(Math.sin(t*.12));
    a.rect(cx,bot-24,1,6,ink);
    a.rect(cx+1,bot-24+wave,5,3,'ff3b52');
    glint(a,cx,bot-17,2,cyan);
  }
}

function drawBuilding(a,b,ow,x,y,tw,th,t){
  const cx=x+Math.floor(tw/2),bot=y+th-3;
  const syn=buildingSynergy(ow,b.x,b.y,b.type).active;
  if(b.type===0){
    // Village cottages
    a.box(cx-9,bot-10,18,10,ink,1);
    a.rect(cx-8,bot-9,16,8,'f5deb3');
    a.rect(cx-2,bot-6,4,5,'6e3e1f');
    a.rect(cx-6,bot-7,3,3,'ffdf5c');
    a.rect(cx+3,bot-7,3,3,'ffdf5c');
    for(let i=0;i<6;i++)a.rect(cx-10+i,bot-10-i,20-i*2,1,i<2?'b32b2b':'e04736');
    // Animated chimney smoke
    const sy=bot-17-(Math.floor(t*.08)%4);
    a.rect(cx+4,bot-14,3,4,'6e657a');
    a.rect(cx+5,sy,2,2,'e6eef5');
  }else if(b.type===1){
    // Smithy Forge
    a.box(cx-9,bot-11,18,11,ink,1);
    a.rect(cx-8,bot-10,16,9,'5c6178');
    a.rect(cx-8,bot-10,16,2,'8991ab');
    a.rect(cx-3,bot-7,6,6,'241624');
    a.rect(cx-2,bot-6,4,4,t%20<10?'ff6c24':'ffbd2e');
    a.rect(cx+4,bot-16,4,7,'3a3d52');
    if(t%16<8)a.rect(cx+5,bot-18-(t%6),2,2,'ff9a38');
  }else if(b.type===2){
    // Sacred Shrine
    a.rect(cx-9,bot-3,18,3,'95a2c4');
    a.rect(cx-7,bot-11,3,8,'e4ecff');
    a.rect(cx+4,bot-11,3,8,'c4d0ed');
    a.rect(cx-9,bot-13,18,3,'ffffff');
    const bob=Math.round(Math.sin(t*.1)*1.5);
    a.oval(cx,bot-17+bob,3,4,'29a8f0');
    a.rect(cx-1,bot-18+bob,2,2,'ffffff');
  }else if(b.type===3){
    // Watchtower
    a.box(cx-6,bot-16,12,16,ink,1);
    a.rect(cx-5,bot-15,10,14,'687494');
    a.rect(cx-5,bot-15,4,14,'8e9bb8');
    a.rect(cx-7,bot-18,14,4,'495370');
    for(let i=-6;i<=4;i+=4)a.rect(cx+i,bot-20,3,3,'8e9bb8');
    a.rect(cx-1,bot-11,2,4,gold);
    if(syn)glint(a,cx,bot-21,2,gold);
  }
  if(syn&&t%36<22)glint(a,x+tw-5,y+5,2,gold);
  if(b.hp<b.maxHp){
    const bw=tw-8;
    a.rect(x+4,y+2,bw,3,ink);
    a.rect(x+5,y+3,Math.max(1,Math.floor((bw-2)*b.hp/b.maxHp)),1,green);
  }
}

function drawLair(a,l,ow,x,y,tw,th,t){
  const cx=x+Math.floor(tw/2),bot=y+th-3;
  if(l.sealed){
    // Purified golden monument!
    a.rect(cx-8,bot-4,16,4,'c9a353');
    a.rect(cx-5,bot-12,10,8,'f5ebd0');
    a.rect(cx-3,bot-16,6,4,gold);
    glint(a,cx,bot-17,2+(t%30<15?1:0),cyan);
    return;
  }
  if(l.id===0){
    // Sunlit Ruins monster lair
    a.box(cx-10,bot-11,20,11,ink,2);
    a.rect(cx-9,bot-10,18,9,'49574e');
    a.rect(cx-6,bot-14,12,5,'5e6e58');
    a.oval(cx,bot-6,5,4,'1b2e26');
    a.oval(cx,bot-6,3,3,t%24<12?'78f244':'34b84b');
  }else if(l.id===1){
    // Ember Falls volcanic lair
    a.box(cx-10,bot-12,20,12,ink,2);
    a.rect(cx-9,bot-11,18,10,'4a2334');
    a.rect(cx-6,bot-15,12,5,'6e2c3d');
    a.oval(cx,bot-6,5,4,'ff5224');
    a.oval(cx,bot-6,3,2,t%20<10?'ffe159':'ff942e');
  }else{
    // Slop King's Citadel
    const locked=!(ow.lairs[0].sealed&&ow.lairs[1].sealed);
    a.box(cx-11,bot-16,22,16,ink,2);
    a.rect(cx-10,bot-15,20,14,'2d1d4d');
    a.rect(cx-10,bot-19,4,6,'442970');
    a.rect(cx+6,bot-19,4,6,'442970');
    a.rect(cx-3,bot-21,6,8,'573187');
    a.rect(cx-3,bot-8,6,7,locked?'5a4585':'ff294d');
    if(locked){
      // Glowing purple barrier ring
      a.rect(x+2,y+2,tw-4,1,'bb7eff');
      a.rect(x+2,y+th-3,tw-4,1,'bb7eff');
      a.rect(x+2,y+2,1,th-4,'bb7eff');
      a.rect(x+tw-3,y+2,1,th-4,'bb7eff');
    }else if(t%18<10){
      glint(a,cx,bot-21,3,'ff4563');
    }
  }
  if(l.id<2){
    // Spawn timer badge
    a.box(x+tw-11,y+2,9,9,ink,1);
    a.text(String(l.spawnIn),x+tw-6,y+3,l.spawnIn<=1?pink:gold);
  }
}

function drawUnit(a,u,ow,x,y,tw,th,t){
  const cx=x+Math.floor(tw/2),cy=y+Math.floor(th*.66);
  const bob=Math.round(Math.sin(t*.14+u.id)*1.5);
  const col=u.type===4?['9d1639','ff6d28','ffc545']:['067342','30bf29','a8ff47'];
  a.oval(cx,cy+2,7,3,'172624');
  a.oval(cx,cy-2+bob,7,5,ink);
  a.oval(cx,cy-2+bob,6,4,col[0]);
  a.oval(cx,cy-3+bob,5,3,col[1]);
  a.rect(cx-3,cy-5+bob,3,1,col[2]);
  a.rect(cx-3,cy-3+bob,2,2,ink);
  a.rect(cx+1,cy-3+bob,2,2,ink);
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
      drawTileBase(a,ch,x,y,tw,th,tx,ty,t);
      // Subtle grid bevel
      a.rect(x,y+th-1,tw,1,'1d4d31');
      a.rect(x+tw-1,y,1,th,'1d4d31');

      if(showRange>0&&Math.abs(tx-ow.cx)+Math.abs(ty-ow.cy)<=showRange&&!(tx===ow.cx&&ty===ow.cy)){
        a.rect(x+2,y+2,tw-4,1,'ffe77a');
        a.rect(x+2,y+th-3,tw-4,1,'ffe77a');
        a.rect(x+2,y+2,1,th-4,'ffe77a');
        a.rect(x+tw-3,y+2,1,th-4,'ffe77a');
      }

      const l=lairAt(ow,tx,ty);
      if(l)drawLair(a,l,ow,x,y,tw,th,t);
      const b=buildingAt(ow,tx,ty);
      if(b)drawBuilding(a,b,ow,x,y,tw,th,t);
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

  // Selected tile cursor + ActRaiser hovering golden angel marker
  const sx=mx+ow.cx*tw,sy=my+ow.cy*th;
  const pulse=t%28<14?gold:'fff7b0';
  const len=Math.max(4,Math.floor(tw*.26));
  // Corner brackets
  a.rect(sx,sy,len,2,pulse);a.rect(sx,sy,2,len,pulse);
  a.rect(sx+tw-len,sy,len,2,pulse);a.rect(sx+tw-2,sy,2,len,pulse);
  a.rect(sx,sy+th-2,len,2,pulse);a.rect(sx,sy+th-len,2,len,pulse);
  a.rect(sx+tw-len,sy+th-2,len,2,pulse);a.rect(sx+tw-2,sy+th-len,2,len,pulse);
  // Tiny hovering angel/wings icon above cursor
  const ay=sy-4+Math.round(Math.sin(t*.16)*1.5),ax=sx+Math.floor(tw/2);
  a.rect(ax-5,ay,3,2,cream);a.rect(ax+3,ay,3,2,cream);
  a.rect(ax-2,ay-1,5,3,gold);a.rect(ax-1,ay-2,3,1,'ffffff');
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

  const bodyY=compact?py+18:py+50;
  const footH=compact?22:28;
  const footY=py+ph-footH-6;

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
          {disabled:!ok,accent:syn&&ok,tag:def.cost+'G',small:true});
      });
    }else{
      // 4 crisp vertical rows showing stat & synergy!
      const avail=footY-bodyY-6;
      const rh=Math.min(34,Math.floor((avail-9)/4));
      BUILDINGS.forEach((def,i)=>{
        const by=bodyY+i*(rh+3);
        const syn=buildingSynergy(ow,ow.cx,ow.cy,i);
        const ok=canBuild(g,ow.cx,ow.cy,i);
        const label=(i+1)+' '+def.name+(syn.active?' *'+syn.name:'');
        btn(a,ui,play?add:()=>{},'ow_build'+i,label,px+7,by,pw-14,rh,
          {disabled:!ok,accent:syn.active&&ok,sub:rh>=26?(syn.active?syn.bonus:def.base):'',tag:def.cost+'G'});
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
      a.text('PLATFORM + RPG BATTLE',px+pw/2,by+bh+10,cyan);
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
    const tw=Math.floor((w-24)/MAP_W),th=tw;
    const mw=tw*MAP_W,mh=th*MAP_H;
    const mx=Math.floor((w-mw)/2),my=72;
    drawMap(a,ui,add,mx,my,tw,th);

    const py=my+mh+10,ph=Math.min(256,h-py-8);
    frame(a,6,py,w-12,ph);
    drawActionContent(a,ui,add,6,py,w-12,ph,false);

    if(h-(py+ph)>44){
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
    const tw=Math.min(36,Math.floor((w-20)/MAP_W)),th=23;
    const mw=tw*MAP_W,mh=th*MAP_H;
    const mx=Math.floor((w-mw)/2),my=38;
    drawMap(a,ui,add,mx,my,tw,th);
    const py=my+mh+6,ph=h-py-4;
    frame(a,6,py,w-12,ph);
    drawActionContent(a,ui,add,6,py,w-12,ph,true);
  }

  // Celebratory banner when returning from a Lair or Skirmish victory
  if(ow.banner&&ui.mode==='play'){
    const bw=Math.min(w-24,274),bh=46,bx=Math.round((w-bw)/2),by=44;
    frame(a,bx,by,bw,bh,'3d357a','1b1642');
    a.text(ow.banner.title,w/2,by+7,gold);
    a.text(ow.banner.sub,w/2,by+19,cyan);
    a.text(ow.banner.detail,w/2,by+31,green);
  }
}
