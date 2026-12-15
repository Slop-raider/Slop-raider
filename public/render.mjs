import {Art,ink,cream,gold,random,scenery,canopy,ground,hero,slime,glint,coin,heart,makeLogo,measure,tuft} from './art.mjs';
import {night,ledge,embers,wisp,aura} from './night.mjs';
import {names,levels,gate,width,LEFT,RIGHT,JUMP,HIT,HEAVY,LUNGE,ROLL,CAST,spells,stats,cost,maxHP,damage,defence,moves,threats} from './world.mjs';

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
    for(let i=-3;i<=3;i++)a.rect(x-3+Math.abs(i),y+i,7-2*Math.abs(i),1,gold);
    a.rect(x-1,y-1,3,3,ink);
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
function portal(a,x,y,t){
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
  a.text('EXIT',x,y-52,cream);
  for(let i=-5;i<=5;i++)a.rect(x+2-Math.abs(i)+Math.sin(t*.1)*2,y-21+i,4,1,cream);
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
    this.logo=makeLogo(w<420?4:5);

    this.cache='';
    this.camera=0;
  }
  background(stage,base,title){
    const {w,h}=this.a;
    const k=stage+' '+base+' '+title;
    if(this.cache===k)return;
    this.cache=k;
    if(title){
      this.bg=night(w,h,base);
      this.edge=Math.round(w/2-Math.min(79,w*.198));
      this.terrain=[ledge(this.edge+16,h-base+3,3),ledge(this.edge+16,h-base+3,5)];
    }else{
      this.trim=stage===2?null:canopy(w,h,base);
      this.bg=stage===2?night(w+160,h,base,true):scenery(w+160,h,base,stage);
      this.bg.base=base;
      this.camera=null;
      this.terrain=levels[stage].map(([x,y,w,f],i)=>(stage===2?ledge:ground)(w,f?30:h-base+224-y,i+3,f));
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
      const e=this.edge,scale=w>=478?3:w>=360||h>420?2:1.5;
      const sx=Math.round(e*(w<375?.48:.54)),tx=w-sx;
      a.blit(this.terrain[0],-24,base-48);
      a.blit(this.terrain[1],w-e-8,base-48);
      a.oval(sx,base+2,Math.round(scale*10),3,'201432');
      hero(a,sx,base,t,1,scale);
      if(t%120<42)glint(a,sx+17*scale,base-17*scale,Math.round(4*Math.sin(t%120*.074)));
      a.oval(tx,base+2,Math.round(scale*13),3,'201432');
      aura(a,tx,base,t,scale+.5);
      slime(a,tx,base,t,-1,scale+.5,2,false,false,true);
      embers(a,t,w*.18);
      const ly=Math.round((w<420?31:16)+(h-288)*.31);
      a.blit(this.logo,cx-Math.floor(this.logo.w/2),ly);
      const s=(this.logo.h-7)/22;
      for(const [x,y,i] of [[-16,2,0],[16,8,1],[-24,16,3],[24,12,2],[13,21,4]]){
        glint(a,cx+x*s,ly+y*s,3+Math.round(1.7*Math.sin(t*.07+i*3)));
      }
      const sub=ly+this.logo.h+10;
      ornament(a,cx,sub,'SOULS AWAKEN');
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
    }else this.play(ui,add);
    if(ui.mode==='guide')this.guide(ui,add);
    if(ui.mode==='shop')this.shop(ui,add);
    if(['paused','won','lost'].includes(ui.mode)){
      const pause=ui.mode==='paused',win=ui.mode==='won';
      a.shade(0,0,w,h,.58);
      panel(a,cx-133,cy-101,266,202);
      a.text(pause?'PAUSED':win?'RAID COMPLETE!':'YOU DIED',cx,cy-84,win||pause?gold:cherry,2);
      a.text('SCORE '+ui.g.score+'   BEST '+ui.best,cx,cy-59,cream);
      if(pause){
        smallButton(a,ui,add,'guide','HOW TO PLAY',cx-60,cy-38);
        smallButton(a,ui,add,'shop','SPEND SOULS',cx+60,cy-38);
      }else{
        a.text(ui.g.kills+' KILLS   '+ui.g.earned+' SOULS   '+ui.g.deaths+' DEATHS',cx,cy-40,cyan);
        a.text(win?'THE SLOP KING HAS FALLEN':'KEEP SOULS AND STATS - DANGER FALLS',cx,cy-22,lilac);
      }
      action('retry',pause?'RESUME':win?'RAID AGAIN':'REVIVE',cy+1);
      smallButton(a,ui,add,'menu','MAIN MENU',cx,cy+53);
      if(ui.offline)a.text('LOCAL PLAY - BALLOT OFFLINE',cx,cy+86,lilac);
      else if(ui.toast?.endsWith('EARNED'))a.text(ui.toast,cx,cy+86,gold);
    }
    if(['guide','shop'].includes(ui.mode))return a;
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
      const width=measure(ui.toast)+20,top=ui.g.stage===2?76:61;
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
    this.background(g.stage,base,false);
    const target=Math.max(0,Math.min(width(g)-w,p.x-w*.36));
    this.camera??=target;
    this.camera+=(target-this.camera)*.17;
    const shake=ui.shake||0;
    const off=Math.round((width(g)<w?(w-width(g))/2:-this.camera)+shake*Math.sin(t*5));
    const bx=-Math.round(160*Math.max(0,this.camera)/Math.max(1,width(g)-w));
    a.blit(this.bg.a,bx,0,true);
    if(g.stage<2)movingWater(a,this.bg,t,bx);
    else embers(a,t,70);
    if(this.trim)a.blit(this.trim);
    for(const [i,[x,y,ww]] of levels[g.stage].entries()){
      if(x+off>w+10||x+off+ww< -10) continue;
      a.blit(this.terrain[i],x+off-8,y+dy-48);
    }
    if(g.stage<2)portal(a,gate(g)+off,levels[g.stage].at(-1)[1]+dy,t);
    for(const c of g.coins){
      if(!c.got && c.x+off>=-10 && c.x+off<w+10){
        const x=c.x+off,y=c.y+dy+Math.sin((t+c.x)*.063)*1.8;
        if(c.heart) heart(a,x,y);
        else coin(a,x,y,t+c.x*.2);
      }
    }
    motes(a,t);
    for(const e of g.enemies){
      if(!e.hp||e.tier>g.threat)continue;
      const boss=e.type===2,x=e.x+off,y=e.y+dy,s=boss?3:1;
      if(e.phantom){
        aura(a,x,y,t,s);
        if(e.shot<=30&&!p.hidden)glint(a,x,y-24*s,3+Math.round(2*Math.sin(t*.25)),cherry);
      }
      slime(a,x,y,t+e.lo,e.x>p.x?-1:1,s,e.type,e.flash%6>=3,boss&&!e.phantom&&e.age>(e.hp<=e.max/2?62:83),e.phantom);
      if(!boss&&e.hp<e.max){
        a.rect(x-11,y-26,22,4,ink);a.rect(x-10,y-25,20*e.hp/e.max,2,cherry);
      }
    }
    const x=p.x+off,y=p.y+dy,m=moves[p.move];
    if(p.roll){
      a.oval(x,y-8,10,9,ink);
      a.oval(x,y-8,8,7,'627ca6');
      const u=Math.cos(t*.5)*7,v=Math.sin(t*.5)*7;
      a.line(x-u,y-v-9,x+u,y+v-9,'ff4748',3);
      a.rect(x-17*p.face-5,y-7,10,1,cream);
    }else{
      const swing=m&&p.attack>m.recover?{
        heavy:p.move===HEAVY,lunge:p.move===LUNGE,
        progress:(m.recover+m.active-p.attack)/(m.active-1)
      }:null;
      if(p.hidden){
        // Draw the knight as a translucent silhouette.
        this.ghost??=new Art(52,36);
        const b=this.ghost;
        b.data.fill(0);
        hero(b,26,34,t,p.face);
        for(let i=0;i<b.data.length;i++)if(b.data[i]&&(i+Math.floor(i/b.w))%2)b.data[i]=0;
        a.blit(b,x-26,y-34);
      }else hero(a,x,y,p.floor<0?t:p.vx?p.step:t,p.face,1,!!p.vx,p.floor<0,swing,p.buff,p.inv%8>=4);
      if(p.buff||p.hidden||swing?.progress<0)glint(a,x+14*p.face,y-14,4,p.hidden?lilac:gold);
    }
    if(p.combo>1){
      a.box(x-23,y-45,46,12,ink);
      a.text('CHAIN '+p.combo,x,y-43,gold);
    }
    for(const s of g.shots){
      for(let j=5;j>=0;j--){
        a.oval(s.x+off-j*s.vx,s.y+dy-j*s.vy,7-j,7-j,s.hostile?'9c115b':'ec3721');
        a.oval(s.x+off-j*s.vx,s.y+dy-j*s.vy,5-j,5-j,s.hostile?'ff4279':'ffab23');
      }
      glint(a,s.x+off,s.y+dy,4);
    }
    for(const f of ui.particles){
      if(f.value){
        const fx=f.x+off,fy=f.y+dy;
        a.box(fx-18,fy-7,36,14,ink);
        wisp(a,fx-11,fy+2,t);a.text('+'+f.value,fx+5,fy-3,cyan);
      }else a.rect(f.x+off,f.y+dy,f.size,f.size,f.color);
    }
    this.hud(ui,add);
    if(this.playerY>138&&!ui.toast&&((!g.stage && p.x<125&&g.time<480)||g.wait||(g.time<90 && g.stage>0))){
      const text=g.wait?'STAGE CLEAR!':g.stage===2?'DEFEAT THE KING':names[g.stage]+' ';
      const ww=measure(text,2)+26,yy=Math.max(76,Math.round(dy*.5)+76);
      panel(a,cx-ww/2,yy,ww,33);
      a.text(text,cx,yy+9,gold,2);
      if(!g.wait && g.stage!==2){
        for(let i=-5;i<=5;i++)a.rect(cx+ww/2-12-Math.abs(i),yy+16+i,3,1,gold);
      }
    }
  }
  hud(ui,add){
    const {g,t,touch}=ui,p=g.p,a=this.a,{w,h}=a,cx=w/2;
    const play=ui.mode==='play';
    panel(a,8,9,108,44);
    const gauges=[['HP',g.hp,maxHP(g),'ff465c'],['ST',p.stamina,100,'75ef6b'],['MP',p.mana,100,'48c7ff']];
    gauges.forEach(([label,value,max,c],i)=>{
      const y=15+i*12;
      a.text(label,14,y,c,1,'left');
      a.rect(29,y,59,8,ink);
      const n=57*value/max;
      a.rect(30,y+1,n,6,c);a.rect(30,y+1,n,1,cream);
      a.text(String(Math.floor(value)),110,y,cream,1,'right');
    });
    const mid=Math.max(163,cx);
    panel(a,mid-41,9,82,35);
    a.text('STAGE '+(g.stage+1)+'/3',mid,16,cream);
    const danger=[cyan,gold,'ff8646',cherry][g.threat];
    a.text(threats[g.threat],mid,29,danger,1,'center',2);
    const canBuy=g.stats.some((level,i)=>level<5&&g.souls>=cost(g,i));
    panel(a,w-101,38,91,23,ui.hover==='shop'?'484168':canBuy?'18404b':'27243f');
    wisp(a,w-90,51,t);
    a.text(g.souls+' SOULS',w-57,46,cyan);
    a.box(w-29,43,14,13,canBuy?gold:cream,2);
    a.text(touch?'+':'B',w-22,46,ink);
    if(play)add('shop','Spend Souls (B)',[w-101,38,91,25]);
    if(w>=400){
      coin(a,21,66,10);a.box(30,60,45,13,ink);
      a.text(String(g.score).padStart(5,'0'),52,63,cream);
    }
    if(g.stage===2){
      panel(a,cx-49,49,98,22);
      a.text('SLOP KING',cx,53,cream);
      a.rect(cx-44,63,88,4,ink);
      a.rect(cx-44,63,88*g.enemies[0].hp/g.enemies[0].max,4,cherry);
    }
    const spell=spells[g.spell],cols=['68fa9c','ff9041','ff6370','c9a1ff'];
    const compact=touch&&w<448;
    const sy=h-(compact?79:43),sx=compact?9:cx-89;
    for(let i=0;i<4;i++){
      const x=sx+27*i,chosen=g.spell===i,c=cols[i];
      a.box(x,sy,26,26,chosen?gold:ink,3);
      a.box(x+2,sy+2,22,22,chosen?'543853':'24223e',2);
      if(!touch)a.text(String(i+1),x+3,sy+3,chosen?gold:cream);
      spellIcon(a,x+14,sy+15,i,c);
      if(play)add('spell'+i,chosen?'Selected '+spell.name:spells[i].name,[x,sy,26,26]);
    }
    const sx2=sx+109;
    panel(a,sx2,sy,70,25);
    a.text(spell.name,sx2+35,sy+5,cols[g.spell]);
    a.text(spell.cost+' MP',sx2+35,sy+14,p.mana<spell.cost?cherry:cream);
    if(p.buff||p.hidden){
      const bx=compact?w-112:sx,by=compact?68:sy-15;
      a.box(bx,by,102,14,ink);
      a.text([p.buff?'FURY '+Math.ceil(p.buff/60):'',p.hidden?'HIDE '+Math.ceil(p.hidden/60):''].join(' '),bx+51,by+3,cream);
    }
    if(!touch){
      if(w>=444){
        panel(a,8,h-45,114,31);
        a.text('A D MOVE SPACE JUMP',65,h-39,cream);
        a.text('SHIFT ROLL   E CAST',65,h-27,gold);
        panel(a,w-123,h-45,115,31);
        a.text('J LIGHT   K HEAVY',w-66,h-39,cream);
        a.text('L LUNGE   1-4 MAGIC',w-66,h-27,gold);
      }else a.text('J K L ATTACK   E CAST   SHIFT ROLL',cx,h-12,cream);
    }else{
      const controls=[
        ['left','LEFT',LEFT,8,0],['right','RIGHT',RIGHT,48,0],['roll','ROLL',ROLL,88,0],
        ['attack','LIGHT',HIT,w-128,0],['heavy','HEAVY',HEAVY,w-88,0],['jump','JUMP',JUMP,w-48,0],
        ['lunge','LUNGE',LUNGE,w-88,-39],['cast','CAST',CAST,w-48,-39]
      ];
      for(const [id,label,bit,x,dy] of controls){
        const y=h-45+dy,on=ui.keys&bit;
        panel(a,x,y,38,35,on?'674066':'27243f');
        const c=on?gold:bit===CAST?cyan:cream;
        if(bit===LEFT||bit===RIGHT||bit===JUMP){
          for(let i=-7;i<=7;i++){
            if(bit===JUMP)a.rect(x+19+i,y+10+Math.abs(i),1,5,c);
            else a.rect(x+17+(bit===LEFT?1:-1)*(Math.abs(i)-4),y+17+i,5,1,c);
          }
        }else a.text(label,x+19,y+14,c);
        if(play)add(id,label,[x,y,38,37]);
      }
    }
  }
  guide(ui,add){
    const a=this.a,cx=a.w/2,y=a.h/2-134;
    a.shade(0,0,a.w,a.h,.67);
    panel(a,cx-153,y,306,267);
    a.text('HOW TO PLAY',cx,y+13,gold,2);
    a.text('REACH THE GATES AND DEFEAT THE SLOP KING',cx,y+36,cream);
    const line=(n,str,c=cream)=>a.text(str,cx,y+n,c);
    line(53,ui.touch?'ARROWS MOVE   HOLD UP TO JUMP HIGH':'A D MOVE   HOLD SPACE TO JUMP   SHIFT ROLL',cyan);
    line(66,ui.touch?'TAP LIGHT / HEAVY / LUNGE TO CHAIN':'J LIGHT   K HEAVY   L LUNGE',gold);
    line(79,'MIX ATTACKS FOR UP TO 50% MORE DAMAGE');
    line(91,'REST BETWEEN ATTACKS TO REFILL STAMINA');
    line(108,ui.touch?'TAP A SPELL THEN CAST':'1-4 SELECT MAGIC   E CAST',cyan);
    for(const [i,s] of spells.entries()){
      const yy=y+123+i*14;
      a.text((i+1)+' '+s.name,cx-134,yy,gold,1,'left');
      a.text(s.info,cx-62,yy,cream,1,'left');
    }
    line(186,ui.touch?'TAP SOULS TO UPGRADE YOUR STATS':'B SPEND SOULS   ESC PAUSE',cyan);
    line(199,'KILLS RAISE DANGER AND BRING MORE FOES');
    line(211,'WOUNDS AND DEATHS LOWER DANGER');
    line(223,'AT MAX DANGER RED PHANTOMS HUNT YOU',cherry);
    smallButton(a,ui,add,'back','BACK',cx,y+235);
  }
  shop(ui,add){
    const a=this.a,g=ui.g,cx=a.w/2,y=a.h/2-109;
    a.shade(0,0,a.w,a.h,.66);
    panel(a,cx-144,y,288,218);
    a.text('SPEND SOULS',cx,y+14,gold,2);
    a.text(g.souls+' SOULS AVAILABLE',cx,y+38,cyan);
    const values=[maxHP(g)+' HP',damage(g)+' ATK',defence(g)+'%'];
    stats.forEach((name,i)=>{
      const yy=y+55+i*36,id='buy'+i,n=g.stats[i],price=cost(g,i);
      const ok=n<5&&g.souls>=price;
      panel(a,cx-130,yy,260,32,ok&&ui.hover===id?'4a4165':'1b1933');
      a.text((i+1)+' '+name,cx-121,yy+7,cream,1,'left');
      for(let j=0;j<5;j++)a.rect(cx-110+j*10,yy+20,8,4,j<n?cyan:'514969');
      a.text(values[i],cx-24,yy+13,cream);
      a.text(n===5?'MAX':(['+20','+2','+10%'][i]+' / '+price+' SOULS'),cx+120,yy+13,ok?gold:'9992ac',1,'right');
      if(ok)add(id,'Upgrade '+name+' for '+price+' Souls',[cx-130,yy,260,34]);
    });
    a.text('UPGRADES LAST UNTIL YOU LEAVE THE RAID',cx,y+168,lilac);
    smallButton(a,ui,add,'back','BACK',cx,y+183);
  }
}
function spellIcon(a,x,y,i,c){
  if(i===0){
    a.rect(x-6,y-2,13,5,c);a.rect(x-2,y-6,5,13,c);
    a.rect(x-1,y-1,3,3,cream);
  }else if(i===1){
    a.oval(x-1,y+1,6,5,c);
    for(let j=0;j<3;j++)a.line(x-4+j*4,y,x-1+j*4,y-5-j,c,2);
    a.oval(x-1,y+2,3,3,'ffeb65');
  }else if(i===2){
    a.line(x-5,y+5,x+5,y-5,c,3);a.line(x-5,y,x,y+5,gold,2);
    a.line(x-1,y+1,x+5,y-5,cream);
  }else{
    a.oval(x,y,6,5,c);a.oval(x+2,y,5,4,ink);glint(a,x+4,y-2,2);
  }
}
