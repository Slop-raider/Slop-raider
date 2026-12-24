import {cube} from './voxels.mjs';
import {drawOffer} from './relic-art.mjs';
import {frame,button,tipFor,drawTip} from './ui.mjs';
import {playerPanel,arena,battle} from './battle.mjs';
import {drawWager} from './chest.mjs';
import {drawOverworld} from './overworld.mjs';
import {drawDetails} from './details.mjs';
import {Art,ink,cream,gold,random,scenery,canopy,ground,hero,slime,chest,glint,coin,heart,makeLogo,measure,tuft} from './art.mjs';
import {night,ledge,embers,aura} from './night.mjs';
import {names,levels,gate,width,raidFoeScale,LEFT,RIGHT,JUMP,chestOf} from './world.mjs';

function panel(a,x,y,w,h,top='27243f',bot='100f26'){
  a.box(x,y+2,w,h,ink,3);
  a.box(x,y,w,h,ink,3);
  a.box(x+2,y+2,w-4,h-4,bot,2);
  a.box(x+2,y+2,w-4,h-7,top,2);
  a.rect(x+4,y+2,w-8,1,'635b7b');
}
function startButton(a,x,y,str,active,down=false){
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
const lilac='bb9cf5',cherry='ff5771';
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
function square(a,x,y,kind,on){
  panel(a,x,y,24,23,on?'483b5d':'27243f');
  const c=on?gold:cream;
  x+=12; y+=11;
  if(kind==='pause'){
    a.rect(x-5,y-5,4,10,c);a.rect(x+2,y-5,4,10,c);
  }else if(kind==='details'){
    a.rect(x-1,y-6,3,3,c);a.rect(x-1,y-1,3,7,c);a.rect(x-3,y-1,3,2,c);a.rect(x-3,y+4,7,2,c);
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
    this.clear();
    const a=this.a,{w,h}=a,{g,t}=ui;
    const add=(id,label,area)=>this.buttons.push({id,label,area});
    // Menu buttons can also be picked with the arrows. True for the current one.
    const menu=(id,label,area)=>{
      add(id,label,area);
      return this.menu.push(id)-1===(ui.slot||0);
    };
    if(ui.mode==='title')this.title(ui,menu);
    else if(g.view==='overworld')drawOverworld(a,ui,add,menu);
    else if(g.battle){
      const {theme}=g.raid;
      if(this.sceneStage!==theme){
        this.sceneStage=theme;
        this.arena=arena(w,h,theme);
      }
      battle(a,ui,menu,this.arena);
    }else this.play(ui,add);
    if(ui.mode==='details'){
      this.clear();
      drawDetails(a,ui,menu,ornament);
      return a;
    }
    if(['paused','won','lost'].includes(ui.mode)){
      this.clear();
      this.over(ui,menu);
    }else if(ui.mode==='play'){
      if(g.offer){
        this.clear();
        drawOffer(a,ui,menu,ornament);
      }else if(g.wager){
        this.clear();
        drawWager(a,ui,menu);
      }
    }
    const icons=ui.mode==='play'?[['pause','Pause','pause'],['details','Details','details']]:
      [['sound',ui.mute?'Enable sound':'Mute sound',ui.mute?'mute':'sound'],...ui.full?[['full','Toggle fullscreen','full']]:[]];
    icons.forEach(([id,label,kind],i)=>{
      const x=w-34-i*29;
      square(a,x,10,kind,ui.hover===id);
      add(id,label,[x,10,24,25]);
    });
    if(ui.toast&&ui.mode==='play'&&!g.battle&&!g.offer&&!g.wager){
      const width=measure(ui.toast)+20,top=g.view==='overworld'?38:64;
      panel(a,Math.round((w-width)/2),top,width,21);
      a.text(ui.toast,w/2,top+7,gold);
    }
    return a;
  }
  clear(){this.buttons=[];this.menu=[];}
  title(ui,menu){
    const a=this.a,{w,h}=a,cx=Math.round(w/2),t=ui.t;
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
    const by=sub+25+Math.round((h-288)*.085);
    menu('start','START RAID',startButton(a,cx,by,'START RAID',true,ui.down==='start'));
    const best=String(ui.best).padStart(5,'0'),bw=measure(best)+61;
    panel(a,10,10,bw,23);
    trophy(a,16,15);
    a.text('BEST',34,18,gold,1,'left');
    a.text(best,64,18,cream,1,'left');
  }
  // Pause and both endings share one short list of buttons.
  over(ui,menu){
    const a=this.a,{w,h}=a,{g,mode}=ui,cx=Math.round(w/2);
    const items=[['resume',{paused:'RESUME',won:'RAID AGAIN',lost:'REVIVE'}[mode]],['details','DETAILS']];
    if(mode==='paused'&&g.view==='raid'&&!g.battle&&!g.wait&&!g.offer)items.push(['leave','LEAVE LAIR']);
    items.push(['menu','MAIN MENU']);
    const height=78+items.length*32,y=Math.round((h-height)/2);
    a.shade(0,0,w,h,.58);
    frame(a,cx-133,y,266,height);
    a.text({paused:'PAUSED',won:'RAID COMPLETE!',lost:g.ow.sanctuaryHp?'YOU DIED':'YOUR KEEP FELL'}[mode],cx,y+15,mode==='lost'?cherry:gold,2);
    const line=mode==='lost'?'YOU KEEP YOUR GOLD, RELICS AND BUILDINGS':'SCORE '+g.score+'   BEST '+ui.best;
    a.text(line,cx,y+38,cream);
    const note=ui.offline?'OFFLINE. NO VOTES OR IDEAS THIS RUN':ui.toast?.endsWith('EARNED')?ui.toast:'';
    a.text(note,cx,y+52,ui.offline?lilac:gold);
    items.forEach(([id,label],i)=>{
      const area=[cx-90,y+66+i*32,180,27];
      button(a,menu(id,label,area),label,...area,{primary:!i});
    });
  }
  play(ui,add){
    const {g,t}=ui,p=g.p,a=this.a,{w,h}=a,cx=w/2;
    // Keep high jumps clear of the HUD, especially on short touch screens.
    const bottom=ui.touch?Math.max(0,24-Math.floor((h-288)/3)):0;
    const base=216+Math.round((h-288)*.67)-bottom;
    const dy=Math.max(base-216,Math.round((g.stage===2?105:88)-p.y));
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
    const fleeing=box?.state==='fled'?g.time-box.fled:0;
    if(fleeing>0&&fleeing<200){
      // Tiny legs, big strides, and a trail of dropped dignity.
      const x=box.x+off+fleeing*2.6,y=box.y+dy-Math.abs(Math.sin(fleeing*.35))*5;
      for(let i=1;i<5;i++)a.oval(x-8-i*6,box.y+dy-(fleeing*2+i*5)%8,Math.max(1,4-i),Math.max(1,3-i),'b9a7c9');
      chest(a,x,y,t,1,1,'run');
    }else if(box&&box.state!=='fled'){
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
      moving:!!p.vx,air:p.floor<0,power:g.ranks[1]
    });
    for(const f of ui.particles)cube(a,f.x+off,f.y+dy,f.size,f.color);
    // Rewards rise from the raider without stopping the raid.
    for(const [i,f] of ui.pops?.entries()??[]){
      const y=p.y+dy-52-(ui.pops.length-1-i)*11-(70-f.age)*.25;
      for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]])a.text(f.text,p.x+off+u,y+v,ink);
      a.text(f.text,p.x+off,y,f.color);
    }
    this.hud(ui,add);
    const tip=ui.mode==='play'&&!ui.toast&&!g.offer?tipFor(ui):'';
    if(tip)drawTip(a,tip,cx,66);
    else if(!ui.toast&&(g.wait||g.time<90)){
      const text=g.wait?(g.stage===3?'SKIRMISH WON!':'LAIR SEALED!'):names[g.stage],ww=measure(text,2)+26;
      panel(a,cx-ww/2,90,ww,33);
      a.text(text,cx,99,gold,2);
    }
  }
  // Health, magic, gold, and how many foes still lock the gate.
  hud(ui,add){
    const {g,t}=ui,a=this.a,{w,h}=a;
    playerPanel(a,g,7,7,130);
    const left=g.enemies.filter(e=>e.hp),mid=Math.max(196,Math.round(w/2));
    if(left.length||g.stage!==2)panel(a,mid-50,10,100,23);
    if(left.length||g.stage!==2)a.text(left.length?left.length+(left.length>1?' FOES LEFT':' FOE LEFT'):'GO TO THE EXIT',mid,18,left.length?cream:gold);
    if(left.some(e=>e.x<g.p.x))for(let i=-4;i<=4;i++)a.rect(mid-44+Math.abs(i),21+i,3,1,gold);
    const gw=measure(String(g.gold))+27;
    panel(a,w-10-gw,38,gw,22);
    coin(a,w-gw+2,49,t);
    a.text(String(g.gold),w-17,46,gold,1,'right');
    if(!ui.touch||ui.mode!=='play'||g.wait)return;
    for(const [id,label,bit,x] of [['left','Left',LEFT,10],['right','Right',RIGHT,62],['jump','Jump',JUMP,w-58]]){
      const y=h-54,on=ui.keys&bit;
      panel(a,x,y,48,42,on?'674066':'27243f');
      const c=on?gold:cream;
      for(let i=-8;i<=8;i++){
        if(bit===JUMP)a.rect(x+24+i,y+13+Math.abs(i),1,6,c);
        else a.rect(x+21+(bit===LEFT?1:-1)*(Math.abs(i)-4),y+20+i,6,1,c);
      }
      add(id,label,[x,y,48,44]);
    }
  }
}
