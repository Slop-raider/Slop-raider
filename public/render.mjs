import {cube} from './voxels.mjs';
import {drawRelics} from './relic-art.mjs';
import {playerPanel,arena,battle} from './battle.mjs';
import {drawWager} from './chest.mjs';
import {drawOverworld} from './overworld.mjs';
import {Art,ink,cream,gold,random,scenery,canopy,ground,hero,greatsword,slime,chest,glint,coin,heart,makeLogo,measure,tuft} from './art.mjs';
import {night,ledge,embers,aura} from './night.mjs';
import {names,levels,gate,width,raidFoeScale,LEFT,RIGHT,JUMP,stats,cost,maxHP,damage,defence,guardMP,spells,realmBonuses,chestOf} from './world.mjs';

function panel(a,x,y,w,h,top='27243f',bot='100f26'){
  a.box(x,y+2,w,h,ink,3);
  a.box(x,y,w,h,ink,3);
  a.box(x+2,y+2,w-4,h-4,bot,2);
  a.box(x+2,y+2,w-4,h-7,top,2);
  a.rect(x+4,y+2,w-8,1,'635b7b');
}
function button(a,x,y,str,active,down=false){
  const w=measure(str,2)+str.length+40,h=34;
  x-=Math.floor(w/2);
  const area=[x,y,w,h+4];
  a.box(x-1,y+4,w+2,h+2,'101628',5);
  if(down) y+=4;
  a.box(x-1,y,w+2,h+2,ink,5);
  a.box(x+1,y+2,w-2,h, '7b2020',4);
  a.box(x+1,y+2,w-2,h-4,active?'ff8d19':'ec3a17',4);
  a.box(x+3,y+3,w-6,h-9,active?'ffb724':'ff5b1e',3);
  a.rect(x+5,y+3,w-10,2,active?'fff99c':'ffb341');
  a.rect(x+3,y+6,2,h-16,'ff9428');
  a.rect(x+6,y+5,5,2,'ffed96');
  for(const d of [2,0]){
    const c=d?'93231b':'fffadd';
    for(let i=-6;i<=6;i++)a.rect(x+14,y+16+d+i,10-Math.abs(i)*1.5,1,c);
    let pos=x+30;
    for(const l of str){
      a.text(l,pos,y+9+d,c,2,'left');
      a.text(l,pos+1,y+9+d,c,2,'left');
      pos+=measure(l,2)+3;
    }
  }
  return area;
}
function trophy(a,x,y){
  a.sprite(x,y,['  yyyyyyyyy  ','oooyyyyyyyooo','y oyhyyyyoo y','y oyhyyyooo y',' yyoyyyyoyyy ','   oyyyyo    ','    oooo     ','     yy      ','     yo      ','    yyyy     ','   oooooo    '],{o:'df8b17',y:gold,h:cream});
}
const cyan='64fff2',lilac='bb9cf5',cherry='ff5771';
function ornament(a,cx,y,text){
  const w=Math.round(measure(text,1,3)/2);
  for(const d of [-1,1]){
    const x=cx+d*(w+10);
    a.line(x,y,x+d*36,y,'ce8549');
    cube(a,x-2,y-2,5,gold);
    a.rect(x+d*41-1,y-1,3,3,gold);
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=2;j++)a.text(text,cx+i,y-4+j,ink,1,'center',3);
  a.text(text,cx,y-4,'ffe487',1,'center',3);
}
function smallButton(a,ui,add,id,label,x,y,w=114){
  const on=ui.hover===id;
  panel(a,x-w/2,y,w,23,on?'423959':'241f40','100f26');
  a.text(label,x,y+8,on?gold:cream,1,'center',2);
  add(id,label,[x-w/2,y,w,25]);
}
function square(a,x,y,kind,on){
  panel(a,x,y,24,23,on?'483b5d':'27243f');
  const c=on?gold:cream;
  x+=12; y+=11;
  if(kind==='pause'){
    a.rect(x-5,y-5,4,10,c);a.rect(x+2,y-5,4,10,c);
  } else if(kind==='full'){
    for(const i of [1,-1]) for(const j of [1,-1]){
      a.rect(x+(i>0?2:-6),y+(j>0?4:-6),5,2,c);
      a.rect(x+(i>0?5:-6),y+(j>0?1:-6),2,5,c);
    }
  } else {
    a.rect(x-7,y-2,4,5,c);
    for(let i=0;i<5;i++)a.rect(x-5+i,y-i-1,1,3+i*2,c);
    if(kind==='sound'){
      a.rect(x+1,y-2,1,5,c);a.rect(x+5,y-3,2,7,c);
      for(const i of [-1,1])a.rect(x+3,y+i*4-1,2,2,c);
    }else{
      a.line(x+2,y-2,x+6,y+2,c,2);a.line(x+2,y+2,x+6,y-2,c,2);
    }
  }
}
function portal(a,x,y,t,locked){
  a.box(x-19,y-46,38,46,ink,7);
  a.box(x-16,y-44,32,44,'2b686b',6);
  a.box(x-13,y-41,26,41,'3cf1eb',6);
  a.box(x-11,y-39,22,39,'0578a4',5);
  for(let i=0;i<9;i++)a.rect(x-8+i*2,y-4-((t*.5+i*7)%29),2,3,'7deee4');
  for(const i of [-1,1]){
    for(let j=0;j<4;j++) panel(a,x+i*18-6,y-11*(j+1),12,10,'66745b');
    tuft(a,x+i*18,y-43,.4);
  }
  panel(a,x-24,y-55,48,13,'698363');
  a.text(locked?'LOCKED':'EXIT',x,y-52,locked?gold:cream);
  if(locked){
    a.box(x-5,y-30,10,12,ink,2);
    a.box(x-3,y-28,6,9,cream,1);
    a.rect(x-1,y-26,2,6,ink);
    a.box(x-8,y-22,16,12,ink,2);
    a.box(x-6,y-20,12,8,gold,1);
    a.rect(x-1,y-18,2,4,ink);
  }else{
    for(let i=-5;i<=5;i++)a.rect(x+2-Math.abs(i)+Math.sin(t*.1)*2,y-21+i,4,1,cream);
  }
}
function movingWater(a,bg,t,x){
  const r=random(246);
  for(const [u,v,w] of bg.falls){
    const len=bg.base+10-v;
    if(len<=0)continue;
    for(let i=0;i<w;i++){
      const n=(t*(.45+r(4)*.35)+r(100))%len;
      a.rect(x+u+r(w),v+n,1+r(2),Math.min(3+r(10),len-n),'c9fff3');
    }
    for(let i=0;i<w;i+=4)a.oval(x+u+i,bg.base+14+Math.round(Math.sin(t*.1+i)*2),4,3,'e6fff6');
  }
  for(let i=0;i<a.w/7;i++)a.rect((r(a.w)+t*.16)%a.w,bg.base+21+r(18),3+r(13),1,'b6fffa');
}
function motes(a,t){
  const r=random(6436);
  for(let i=0;i<a.w/9;i++){
    const x=r(a.w)+Math.sin(t*.014+i)*5,y=(r(a.h)+a.h-t*.14%a.h)%a.h;
    if(i%4===0) a.rect(x,y,2,2,'fff990');
    else a.rect(x,y,1,1,cream);
  }
}
export class Renderer {
  constructor(w,h){
    this.a=new Art(w,h);
    this.logo=makeLogo(w<590?4:5);

    this.cache='';
    this.camera=0;
  }
  background(stage,base,title,theme=stage){
    const {w,h}=this.a;
    const k=stage+' '+theme+' '+base+' '+title;
    if(this.cache===k)return;
    this.cache=k;
    if(title){
      this.bg=night(w,h,base);
      this.edge=Math.round(w/2-Math.min(79,w*.198));
      this.terrain=[ledge(this.edge+16,h-base+3,3),ledge(this.edge+16,h-base+3,5)];
    }else{
      const boss=stage===2;
      this.trim=boss?null:canopy(w,h,base);
      this.bg=boss?night(w+160,h,base,true):scenery(w+160,h,base,theme);
      this.bg.base=base;
      this.camera=null;
      this.terrain=levels[stage].map(([x,y,w,f],i)=>(boss?ledge:ground)(w,f?30:h-base+224-y,i+3,f));
    }
  }
  draw(ui){
    this.buttons=[];
    const a=this.a,{w,h}=a,cx=Math.round(w/2),cy=Math.round(h/2), t=ui.t;
    const add=(id,label,area)=>this.buttons.push({id,label,area});
    const action=(id,label,y)=>add(id,label,button(a,cx,y,label,ui.hover===id,ui.down===id));
    const title=ui.mode==='title'||(ui.mode==='guide'&&ui.back!=='paused');
    if(title){
      const base=218+Math.round((h-288)*.72);
      this.background(0,base,true);
      a.blit(this.bg.a,0,0,true);
      const e=this.edge,scale=w>=500?3:h>=550?2.5:w>=360||h>470?2:1.5;
      const sx=Math.round(e*(h>=550?.52:.37)),tx=w-Math.round(e*(w<375?.48:.54));
      a.blit(this.terrain[0],-24,base-48);
      a.blit(this.terrain[1],w-e-8,base-48);
      a.oval(sx,base+2,Math.round(scale*10),3,'201432');
      // Stand the blade upright beside the logo on compact screens.
      const upright=scale===3?w<650:w<378&&h<470;
      hero(a,sx,base,t,1,scale,{angle:upright?-1.22:-.96});
      a.oval(tx,base,Math.round(scale*13),4,'201432');
      aura(a,tx,base-1,t,scale+.5);
      slime(a,tx,base,t,-1,scale+.5,2);
      embers(a,t,w*.18);
      const ly=Math.round((w<590?31:16)+(h-288)*.31);
      a.blit(this.logo,cx-Math.floor(this.logo.w/2),ly);
      const s=(this.logo.h-7)/22;
      for(const [x,y,i] of [[-16,2,0],[16,8,1],[-24,16,3],[24,12,2],[13,21,4]]){
        glint(a,cx+x*s,ly+y*s,3+Math.round(1.7*Math.sin(t*.07+i*3)));
      }
      const sub=ly+this.logo.h+10;
      ornament(a,cx,sub,'RELIC HUNT');
      if(ui.mode==='title'){
        const by=sub+19+Math.round((h-288)*.085);
        action('start','START RAID',by);
        smallButton(a,ui,add,'guide','HOW TO PLAY',cx,by+48);
      }
      const best=String(ui.best).padStart(5,'0'),bw=measure(best)+61;
      panel(a,10,10,bw,23);
      trophy(a,16,15);
      a.text('BEST',34,18,gold,1,'left');
      a.text(best,64,18,cream,1,'left');
    }else if(ui.g.view==='overworld'){
      this.playerY=200;
      drawOverworld(a,ui,add);
    }else if(ui.g.battle){
      const theme=ui.g.raid?.theme??ui.g.stage;
      if(this.sceneStage!==theme){
        this.sceneStage=theme;
        this.arena=arena(w,h,this.sceneStage);
      }
      battle(a,ui,add,this.arena);
    }else this.play(ui,add);
    if(ui.mode==='relics'||(ui.mode==='play'&&ui.g.offer)){
      this.buttons=[];
      drawRelics(a,ui,add,smallButton,ornament);
      return a;
    }
    if(ui.mode==='play'&&ui.g.wager){
      this.buttons=[];
      drawWager(a,ui,add);
      square(a,cx+122,cy-127,'pause',ui.hover==='pause');
      add('pause','Pause',[cx+122,cy-127,24,25]);
      return a;
    }
    if(ui.mode==='guide')this.guide(ui,add);
    if(ui.mode==='shop')this.shop(ui,add);
    if(['paused','won','lost'].includes(ui.mode)){
      const pause=ui.mode==='paused',win=ui.mode==='won';
      a.shade(0,0,w,h,.58);
      panel(a,cx-133,cy-124,266,244);
      a.text(pause?'PAUSED':win?'RAID COMPLETE!':'YOU DIED',cx,cy-109,win||pause?gold:cherry,2);
      a.text('SCORE '+ui.g.score+'   BEST '+ui.best,cx,cy-86,cream);
      const count=Object.values(ui.g.relics).reduce((a,b)=>a+b,0);
      smallButton(a,ui,add,'relics','MY RELICS  '+count,cx,cy-70,148);
      if(pause){
        const shop=!ui.g.battle&&!ui.g.wait&&!ui.g.offer;
        smallButton(a,ui,add,'guide','HOW TO PLAY',shop?cx-60:cx,cy-38);
        if(shop)smallButton(a,ui,add,'shop','GOLD SHOP',cx+60,cy-38);
      }else{
        a.text('LV '+ui.g.level+'   '+ui.g.gold+' GOLD   '+ui.g.kills+' KILLS   '+ui.g.deaths+' DEATHS',cx,cy-40,cyan);
        const reward=ui.g.enemies[0]?.reward??100;
        a.text(win?'SLOP KING  +'+reward+' EXP  +'+reward+' GOLD':'RETURN TO OVERWORLD WITH STATS',cx,cy-22,lilac);
      }
      const canRetreat=pause&&ui.g.view==='raid'&&!ui.g.battle&&!ui.g.wait&&!ui.g.offer;
      action('retry',pause?'RESUME':win?'RAID AGAIN':'REVIVE',cy+1);
      if(canRetreat){
        smallButton(a,ui,add,'retreat','OVERWORLD',cx-60,cy+53);
        smallButton(a,ui,add,'menu','MAIN MENU',cx+60,cy+53);
      }else smallButton(a,ui,add,'menu','MAIN MENU',cx,cy+53);
      if(ui.offline)a.text('LOCAL PLAY - BALLOT OFFLINE',cx,cy+96,lilac);
      else if(ui.toast?.endsWith('EARNED'))a.text(ui.toast,cx,cy+96,gold);
    }
    if(['guide','shop'].includes(ui.mode))return a;
    if(ui.mode==='play'&&ui.g.battle){
      const x=cx-12,y=w>=382?36:8;
      square(a,x,y,'pause',ui.hover==='pause');
      add('pause','Pause',[x,y,24,25]);
      return a;
    }
    let right=w-34;
    for(const [id,label,kind] of [['full','Toggle fullscreen','full'],['sound',ui.mute?'Enable sound':'Mute sound',ui.mute?'mute':'sound'],['pause','Pause','pause']]){
      if(id==='full'&&!ui.full)continue;
      if(id==='pause'&&ui.mode!=='play')continue;
      if(ui.mode==='play'&&w<400&&id!=='pause')continue;
      square(a,right,10,kind,ui.hover===id);
      add(id,label,[right,10,24,25]);
      right-=29;
    }
    if(ui.toast&&ui.mode==='play'&&this.playerY>135){
      const width=measure(ui.toast)+20,top=ui.g.view==='overworld'&&ui.g.ow.banner?108:ui.g.stage===2?76:61;
      panel(a,cx-Math.round(width/2),top,width,21);
      a.text(ui.toast,cx,top+7,gold);
    }
    return a;
  }
  play(ui,add){
    const {g,t}=ui,p=g.p,a=this.a,{w,h}=a,cx=w/2;
    // Keep high jumps clear of the HUD, especially on short touch screens.
    const bottom=ui.touch?Math.max(0,24-Math.floor((h-288)/3)):0;
    const base=216+Math.round((h-288)*.67)-bottom;
    const dy=Math.max(base-216,Math.round((g.stage===2?105:88)-p.y));
    this.playerY=p.y+dy;
    const theme=g.raid?.theme??g.stage;
    this.background(g.stage,base,false,theme);
    const target=Math.max(0,Math.min(width(g)-w,p.x-w*.36));
    this.camera??=target;
    this.camera+=(target-this.camera)*.17;
    const shake=ui.shake||0;
    const off=Math.round((width(g)<w?(w-width(g))/2:-this.camera)+shake*Math.sin(t*5));
    const bx=-Math.round(160*Math.max(0,this.camera)/Math.max(1,width(g)-w));
    a.blit(this.bg.a,bx,0,true);
    if(g.stage!==2)movingWater(a,this.bg,t,bx);
    else embers(a,t,70);
    if(this.trim)a.blit(this.trim);
    for(const [i,[x,y,ww]] of levels[g.stage].entries()){
      if(x+off>w+10||x+off+ww< -10) continue;
      a.blit(this.terrain[i],x+off-8,y+dy-48);
    }
    if(g.stage<2)portal(a,gate(g)+off,levels[g.stage].at(-1)[1]+dy,t,g.enemies.some(e=>e.hp));
    const box=chestOf(g);
    if(box&&box.state!=='fled'){
      const x=box.x+off,y=box.y+dy;
      // It only peeks while the raider is close, or thinks nobody is looking.
      const peek=box.state==='shut'&&t%150<(Math.abs(p.x-box.x)<150?46:14);
      a.oval(x,y,11,2,'19273a');
      chest(a,x,y,t,-1,1,box.state==='open'?'open':peek?'peek':'shut');
    }
    for(const c of g.coins){
      if(!c.got && c.x+off>=-10 && c.x+off<w+10){
        const x=c.x+off,y=c.y+dy+Math.sin((t+c.x)*.063)*1.8;
        if(c.heart) heart(a,x,y);
        else coin(a,x,y,t+c.x*.2);
      }
    }
    motes(a,t);
    for(const e of g.enemies){
      if(!e.hp)continue;
      const boss=e.type===2,x=e.x+off,y=e.y+dy,s=raidFoeScale(e);
      if(e.type!==3)a.oval(x,y,11*s,2,'19273a');
      if(boss)aura(a,x,y,t,s);
      slime(a,x,y,t+x,-1,s,e.type);
      const mark=y-(boss?98:44)+Math.sin(t*.1)*2;
      a.box(x-5,mark,11,14,ink,2);
      a.text('!',x,mark+3,gold);
    }
    if(p.floor>=0)a.oval(p.x+off,p.y+dy,9,2,'19273a');
    hero(a,p.x+off,p.y+dy,p.floor<0?t:p.vx?p.step:t,p.face,1,{
      moving:!!p.vx,air:p.floor<0,power:g.stats[1]
    });
    for(const f of ui.particles)cube(a,f.x+off,f.y+dy,f.size,f.color);
    this.hud(ui,add);
    if(this.playerY>138&&!ui.toast&&((!g.stage && p.x<125&&g.time<240)||g.wait||(g.time<90 && g.stage>0))){
      const text=g.wait?(g.stage===3?'SKIRMISH WON!':'LAIR SEALED!'):g.stage===2?'DEFEAT THE KING':names[g.stage]+' ';
      const ww=measure(text,2)+26,yy=Math.max(76,Math.round(dy*.5)+76);
      panel(a,cx-ww/2,yy,ww,33);
      a.text(text,cx,yy+9,gold,2);
      if(!g.wait && g.stage!==2){
        for(let i=-5;i<=5;i++)a.rect(cx+ww/2-12-Math.abs(i),yy+16+i,3,1,gold);
      }
    }
  }
  hud(ui,add){
    const {g,t,touch}=ui,a=this.a,{w,h}=a,cx=w/2;
    const play=ui.mode==='play'&&!g.wait;
    playerPanel(a,g,7,7,130);
    const mid=Math.max(182,cx);
    panel(a,mid-42,9,84,36);
    a.text(g.stage===3?'SKIRMISH':'LAIR '+(g.stage+1)+'/3',mid,16,cream);
    a.text(g.enemies.filter(e=>!e.hp).length+'/'+g.enemies.length+' FOES',mid,29,gold);
    if(g.enemies.some(e=>e.hp&&e.x<g.p.x)){
      for(let i=-4;i<=4;i++)a.rect(mid-35+Math.abs(i),32+i,3,1,gold);
    }
    const rb=realmBonuses(g);
    if(rb.buildings>0&&w>=400){
      const buff='REALM +'+rb.hp+'HP +'+rb.atk+'ATK +'+rb.def+'DEF';
      const bw=measure(buff)+16;
      panel(a,mid-Math.floor(bw/2),48,bw,18);
      a.text(buff,mid,54,'8ef989');
    }
    const canBuy=g.stats.some((level,i)=>level<5&&g.gold>=cost(g,i));
    const sx=w-96;
    panel(a,sx,38,86,24,ui.hover==='shop'?'484168':canBuy?'18404b':'27243f');
    coin(a,sx+11,50,12);
    a.text(String(g.gold),sx+30,47,gold);
    a.box(sx+44,44,37,13,canBuy?gold:cream,2);
    a.text(touch?'SHOP':'SHOP B',sx+62,47,ink);
    if(play)add('shop','Gold shop (B)',[sx,38,86,26]);
    if(!touch){
      panel(a,cx-138,h-37,276,24);
      a.text('A D  MOVE     HOLD SPACE  JUMP     B  SHOP',cx,h-29,cream);
    }else{
      const controls=[['left','Left',LEFT,10],['right','Right',RIGHT,62],['jump','Jump',JUMP,w-58]];
      for(const [id,label,bit,x] of controls){
        const y=h-54,on=ui.keys&bit;
        panel(a,x,y,48,42,on?'674066':'27243f');
        const c=on?gold:cream;
        for(let i=-8;i<=8;i++){
          if(bit===JUMP)a.rect(x+24+i,y+13+Math.abs(i),1,6,c);
          else a.rect(x+21+(bit===LEFT?1:-1)*(Math.abs(i)-4),y+20+i,6,1,c);
        }
        if(play)add(id,label,[x,y,48,44]);
      }
    }
  }
  guide(ui,add){
    const a=this.a,cx=a.w/2,y=a.h/2-134;
    a.shade(0,0,a.w,a.h,.67);
    panel(a,cx-153,y,306,267);
    a.text('HOW TO PLAY',cx,y+13,gold,2);
    const line=(n,str,c=cream)=>a.text(str,cx,y+n,c);
    line(36,'OVERWORLD STRATEGY (TURN-BASED)',gold);
    line(48,ui.touch?'TAP TILES TO BUILD, DESCEND OR END TURN':'ARROWS PICK TILE   1-4 BUILD   E END TURN',cyan);
    line(59,'VILLAGE +HP  FORGE +ATK  SHRINE +MP  TOWER +DEF');
    line(70,'MATCH TERRAIN FOR SYNERGIES! TOWERS WEAKEN FOES');
    line(85,'RAIDS - DEFEAT ALL FOES TO EXIT',gold);
    line(97,'BODY CONTACT STARTS BATTLE. JUMP TO DODGE!');
    line(108,ui.touch?'MOVE, JUMP & TAP COMMANDS IN BATTLE':'A D MOVE  HOLD SPACE JUMP  1-3 BATTLE  B SHOP',cyan);
    line(119,'DEFEND BLOCKS 80% ONCE AND RESTORES '+guardMP+' MP');
    line(130,'LEVEL UP OR CLEAR A RAID TO PICK 1 OF 3 RELICS',cyan);
    line(142,'EXIT CHESTS - TAKE THE GOLD OR FIGHT FOR DOUBLE',gold);
    line(158,'ABILITIES (BOOSTED BY SHRINES)',gold);
    spells.forEach((s,i)=>{
      const yy=y+170+i*11;
      a.text(s.name,cx-116,yy,cream,1,'left');
      a.text(s.cost+' MP',cx-20,yy,cyan);
      a.text(['HEAL 45%+ HP','2.1X+ DMG','4X+ DMG'][i],cx+116,yy,cream,1,'right');
    });
    line(205,'RELICS STACK THIS RUN. SEE THEM IN PAUSE OR I',gold);
    line(217,'SEAL LAIR 1 FOR A VOTE / SLOP KING FOR AN IDEA',cyan);
    smallButton(a,ui,add,'back','BACK',cx,y+234);
  }
  shop(ui,add){
    const a=this.a,g=ui.g,cx=a.w/2,y=a.h/2-131;
    a.shade(0,0,a.w,a.h,.66);
    panel(a,cx-144,y,288,262);
    a.text('GOLD SHOP',cx,y+14,gold,2);
    a.text(g.gold+' GOLD AVAILABLE',cx,y+38,cyan);
    const values=[maxHP(g)+' HP',damage(g)+' ATK',defence(g)+' DEF'];
    let yy=y+55;
    stats.forEach((name,i)=>{
      const height=i===1?76:32,id='buy'+i,n=g.stats[i],price=cost(g,i);
      const ok=n<5&&g.gold>=price;
      panel(a,cx-130,yy,260,height,ok&&ui.hover===id?'4a4165':'1b1933');
      a.text((i+1)+' '+name,cx-121,yy+7,cream,1,'left');
      for(let j=0;j<5;j++)a.rect(cx-110+j*10,yy+20,8,4,j<n?cyan:'514969');
      a.text(values[i],cx-24,yy+13,cream);
      a.text(n===5?'MAX':(['+20','+5','+3'][i]+' / '+price+' GOLD'),cx+120,yy+13,ok?gold:'9992ac',1,'right');
      if(i===1){
        greatsword(a,cx-109,yy+51,ui.t,1,2,n);
        a.text('GREATSWORD',cx+60,yy+40,cyan,1,'center',2);
        a.text(n===5?'MAX SIZE':'POWER GROWS THE BLADE',cx+60,yy+55,gold);
      }
      if(ok)add(id,'Upgrade '+name+(i===1?' and grow your sword':'')+' for '+price+' gold',[cx-130,yy,260,height+2]);
      yy+=height+4;
    });
    a.text('EACH DEF POINT BLOCKS 1 DAMAGE PER HIT',cx,y+212,lilac);
    smallButton(a,ui,add,'back','BACK',cx,y+227);
  }
}
