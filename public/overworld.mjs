import {miniature} from './island.mjs';
import {cube} from './voxels.mjs';
import {frame,button,tipFor,cyan,pink,green,muted,amber} from './ui.mjs';
import {ink,cream,gold,glint,coin,slime,greatsword,measure,random} from './art.mjs';
import {
  MAP_W,MAP_H,SANCTUARY,LAIR_DEFS,BUILDINGS,MAX_RANK,REPAIR_COST,
  terrainAt,tileIndex,buildingAt,unitAt,lairAt,hasSynergy,buildingValue,upgradeCost,
  realmBonuses,canBuild,canDescend,canRepair,canUpgrade,enemyNextTarget,nextStep
} from './map.mjs';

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
    if(hasSynergy(ow,tx,ty,b.type)&&t%36<22)glint(a,x+w-5,y+5,2,gold);
  }
  if(ch==='S'||l?.sealed)glint(a,cx,y+Math.round(h*.24),t%30<15?2:1,cyan);
  if(l&&!l.sealed){
    if(l.id<2)glint(a,cx+3,cy+3,t%24<12?2:1);
    else if(!ow.lairs[0].sealed||!ow.lairs[1].sealed){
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

  // Show the reach of the selected tower, or of one about to be built.
  const selB=buildingAt(ow,ow.cx,ow.cy);
  const towers=selB?selB.type===3:ui.open&&ui.slot===3&&terrainAt(ow.cx,ow.cy)==='.';
  const showRange=towers?hasSynergy(ow,ow.cx,ow.cy,3)?3:2:0;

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

      const label=u?u.name:l?LAIR_DEFS[l.id].name:b?BUILDINGS[b.type].name:
        {S:'Your keep',R:'River',B:'Bridge',F:'Forest',M:'Mountain'}[ch]||'Build site';
      add('tile'+tileIndex(tx,ty),label+' ('+(tx+1)+','+(ty+1)+')',[x,y,tw,th]);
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
      }else if(['build','upgrade','repair'].includes(f.kind)){
        const bx=mx+(f.x+.5)*tw,by=my+(f.y+.4)*th;
        glint(a,bx,by,Math.max(1,Math.round(5*(1-p))),f.kind==='repair'?green:gold);
      }
    }
  }

  // The chosen block rises inside the brackets.
  const sx=mx+ow.cx*tw,sy=my+ow.cy*th;
  const pulse=t%28<14?cream:'9fe8ff';
  const len=Math.max(4,Math.floor(tw*.26));
  // Corner brackets
  a.rect(sx,sy,len,2,pulse);a.rect(sx,sy,2,len,pulse);
  a.rect(sx+tw-len,sy,len,2,pulse);a.rect(sx+tw-2,sy,2,len,pulse);
  a.rect(sx,sy+th-2,len,2,pulse);a.rect(sx,sy+th-len,2,len,pulse);
  a.rect(sx+tw-len,sy+th-2,len,2,pulse);a.rect(sx+tw-2,sy+th-len,2,len,pulse);
  // One big arrow points at the next step.
  const next=nextStep(g),ax=mx+Math.floor((next.x+.5)*tw),ay=my+next.y*th-3+Math.round(Math.sin(t*.13)*3);
  if(!next.wait)for(const [c,d] of [[ink,2],[gold,0]]){
    a.rect(ax-3-d,ay-11-d,7+2*d,7+2*d,c);
    for(let i=0;i<8+d;i++)a.rect(ax-7-d+i,ay-4-d+i,15+2*d-2*i,1+d,c);
  }
  if(!next.wait)a.rect(ax-3,ay-11,2,7,cream);
}

// What the selected square is and what can be done there, most useful first.
function inspect(g){
  const ow=g.ow,x=ow.cx,y=ow.cy,ch=terrainAt(x,y);
  const target=canDescend(g,x,y),l=lairAt(ow,x,y),b=buildingAt(ow,x,y);
  const actions=[];
  if(target?.unit){
    const u=target.unit;
    return {title:u.name,color:pink,line:u.owHp<u.maxOwHp?'WOUNDED BY YOUR TOWER':'WIN '+u.bounty+' GOLD AND A RELIC',
      actions:[{id:'fight',name:'Fight',primary:true}]};
  }
  if(l){
    const def=LAIR_DEFS[l.id],title='Lair '+(l.id+1)+': '+def.name;
    if(l.sealed)return {title,color:green,line:'SEALED. '+def.blessing,actions};
    if(target.locked)return {title,color:muted,line:'SEAL LAIRS 1 AND 2 FIRST',actions};
    return {title,color:amber,line:['WIN A VOTE AND A RELIC','WIN 35 GOLD AND A RELIC','BEAT THE SLOP KING FOR AN IDEA'][l.id],
      actions:[{id:'fight',name:'Fight',primary:true}]};
  }
  const repair=hp=>{
    if(hp)actions.push({id:'repair',name:'Repair',tag:REPAIR_COST+'G',disabled:!canRepair(g,x,y)});
  };
  if(ch==='S'){
    repair(ow.sanctuaryHp<ow.sanctuaryMaxHp);
    return {title:'Your keep',color:cyan,line:'PROTECT IT. HP '+ow.sanctuaryHp+'/'+ow.sanctuaryMaxHp,actions};
  }
  if(b){
    const def=BUILDINGS[b.type],rank=g.ranks[b.type];
    if(rank<MAX_RANK)actions.push({id:'upgrade',name:'Upgrade',tag:upgradeCost(g,b.type)+'G',disabled:!canUpgrade(g,x,y),
      sub:'+'+def.rank+' '+def.stat+(b.type===1?', BIGGER SWORD':'')});
    repair(b.hp<b.maxHp);
    return {title:def.name+(rank?' +'+rank:''),color:gold,
      line:'+'+(buildingValue(ow,x,y,b.type)+rank*def.rank)+' '+def.stat+(rank<MAX_RANK?'':'. FULLY UPGRADED'),actions};
  }
  if(ch==='.')return {title:'Build here',color:green,line:'',actions:BUILDINGS.map((def,i)=>({
    id:'build'+i,name:def.name,sub:'+'+buildingValue(ow,x,y,i)+' '+def.stat,
    tag:def.cost+'G',icon:def.key,disabled:!canBuild(g,x,y,i)}))};
  return {title:{R:'River',B:'Bridge',F:'Forest',M:'Mountain'}[ch],color:muted,line:'NOTHING TO DO HERE',actions};
}

function drawPanel(a,ui,add,menu,px,py,pw,ph,compact){
  const {g}=ui,{ow}=g,first=ui.learned&&!ui.learned.has('map');
  const info=first?{title:'The map',color:gold,line:'',actions:[]}:inspect(g);
  const {actions}=info,{wait}=nextStep(g);
  if(wait&&ow.cx===SANCTUARY.x&&ow.cy===SANCTUARY.y)info.line='EARN GOLD FOR THE NEXT UPGRADE';
  if(!actions.length&&!(wait&&ow.cx===SANCTUARY.x&&ow.cy===SANCTUARY.y))actions.push({id:'go',name:first?'Go':'Go to next step',primary:true});
  const building=['build0','upgrade'].includes(actions[0]?.id);
  const tip=first||building?tipFor(ui):'';
  const line=tip||info.line;
  frame(a,px,py,pw,ph);
  // Long lines wrap once in the narrow side panel.
  const rows=[''];
  for(const word of line.split(' ')){
    const longer=(rows.at(-1)+' '+word).trim();
    if(measure(longer)<=pw-18)rows[rows.length-1]=longer;
    else rows.push(word);
  }
  let y=py+(compact?8:10);
  a.text(info.title,px+9,y,info.color,1,'left');
  if(compact&&measure(info.title+line)<pw-34){
    a.text(line,px+pw-9,y,tip?gold:cream,1,'right');
    y+=12;
  }else{
    y+=13;
    if(line)for(const row of rows){a.text(row,px+9,y,tip?gold:cream,1,'left');y+=11;}
    y+=compact?-1:3;
  }

  const foot=py+ph-(compact?27:36),room=foot-y-4;
  const cols=compact&&actions.length>2?2:1,lines=Math.ceil(actions.length/cols);
  const bh=Math.min(compact?28:a.w<480?44:34,Math.floor(room/lines)-3),bw=Math.floor((pw-14-(cols-1)*4)/cols);
  // Give the selected piece a close-up where there is space to spare.
  if(room-lines*(bh+3)>=78&&!building||room-lines*(bh+3)>=100){
    const x=ow.cx,ty=ow.cy,unit=unitAt(ow,x,ty),b=buildingAt(ow,x,ty),ch=terrainAt(x,ty);
    const kind=b?BUILDINGS[b.type].key:lairAt(ow,x,ty)?.sealed?'sealed':ch;
    if(kind!=='.'||unit){
      const cx=px+Math.floor(pw/2),bob=Math.round(2*Math.sin(ui.t*.065));
      if(b?.type===1){
        // The blade itself shows what the forge has done so far.
        greatsword(a,px+28,y+48,ui.t,1,2,g.ranks[1]);
        y+=82;
      }else{
        a.oval(cx,y+66,29,3,ink);
        miniature(a,kind==='R'||kind==='B'?'water':'plinth',cx-32,y+bob,64,64);
        if(unit)slime(a,cx,y+bob+48,ui.t,-1,2,unit.type);
        else if(kind!=='R')miniature(a,kind,cx-32,y+bob,64,64,0,b?construction(ow,b):4);
        y+=74;
      }
    }
  }
  actions.forEach((o,i)=>{
    const col=i%cols,area=[px+7+col*(bw+4),y+Math.floor(i/cols)*(bh+3),bw,bh];
    const label=o.name+(o.sub?', '+o.sub:'')+(o.tag?', '+o.tag.replace('G',' gold'):'');
    const chosen=menu(o.id,label,area);
    const on=!ui.end&&chosen&&(ui.open||actions.length===1);
    button(a,on,o.name,...area,{...o,sub:bh<24?'':o.sub});
  });
  if(first)return;
  const area=[px+7,foot,pw-14,compact?21:27];
  button(a,ui.end||ui.hover==='end','END TURN  +'+realmBonuses(g).goldPerTurn+' GOLD',...area,{small:true,primary:!!wait});
  add('end','End turn, +'+realmBonuses(g).goldPerTurn+' gold. Enemies move',area);
}

export function drawOverworld(a,ui,add,menu){
  const {g,t}=ui,{w,h}=a;
  drawOcean(a,t);
  const wide=w>=480,tall=!wide&&h>=450;
  // Only the gold to spend and how far there is to go.
  const topW=w-76;
  frame(a,6,6,topW,28);
  coin(a,20,20,t);
  a.text(g.gold+' GOLD',32,17,gold,1,'left');
  a.text(g.cleared+'/3 LAIRS SEALED',topW-6,17,cream,1,'right');
  if(wide){
    const panelW=Math.min(208,Math.max(188,Math.floor(w*.38)));
    const tw=Math.min(38,Math.floor((w-panelW-32)/MAP_W)),th=Math.min(36,Math.floor((h-68)/MAP_H));
    const mw=tw*MAP_W,mx=Math.max(10,Math.floor((w-mw-12-panelW)/2));
    drawMap(a,ui,add,mx,52,tw,th);
    drawPanel(a,ui,add,menu,mx+mw+12,42,panelW,h-48,false);
  }else{
    const tw=Math.min(tall?99:36,Math.floor((w-(tall?24:20))/MAP_W));
    const th=Math.min(tw,Math.floor((h-(tall?260:154))/MAP_H));
    const mw=tw*MAP_W,my=tall?54:41,py=my+th*MAP_H+(tall?12:6);
    drawMap(a,ui,add,Math.floor((w-mw)/2),my,tw,th);
    drawPanel(a,ui,add,menu,6,py,w-12,Math.min(tall?280:120,h-py-6),!tall);
  }
}
