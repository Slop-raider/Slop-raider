import {Art,ink,cream,gold,random,scenery,canopy,ground,hero,slime,glint,coin,heart,makeLogo,measure,tuft} from './art.mjs';
import {names,levels,gate,width,LEFT,RIGHT,JUMP,HIT} from './world.mjs';

function panel(a,x,y,w,h,top='243748',bot='142233'){
  a.box(x,y+2,w,h,ink,3);
  a.box(x,y,w,h,ink,3);
  a.box(x+2,y+2,w-4,h-4,bot,2);
  a.box(x+2,y+2,w-4,h-7,top,2);
  a.rect(x+4,y+2,w-8,1,'53606a');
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
function controls(a,y,touch){
  const cx=a.w/2;
  if(touch){
    a.text('TOUCH CONTROLS',cx,y+4,cream,1,'center',2);
    return;
  }
  let x=cx-117;
  for(const [keys,action] of [[['A','D'],'MOVE'],[['SPACE'],'JUMP'],[['J'],'ATTACK']]){
    for(const k of keys){
      const w=k==='SPACE'?38:15;
      a.box(x-1,y,w+2,16,ink,2);
      a.box(x,y+1,w,14,'a18a69',2);
      a.box(x,y+1,w,12,cream,2);
      a.text(k,x+w/2,y+4,ink);
      x+=w+2;
    }
    a.text(action,x+4,y+5,cream,1,'left',2);
    x+=measure(action,1,2)+24;
  }
}
function square(a,x,y,kind,on){
  panel(a,x,y,24,23,on?'425669':'25394a');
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
    this.logo=makeLogo(w<440?4:5);

    this.cache='';
    this.camera=0;
  }
  background(stage,base,title){
    const {w,h}=this.a;
    const k=stage+' '+base+' '+title;
    if(this.cache===k)return;
    this.cache=k;
    this.trim=canopy(w,h,base);
    this.bg=scenery(w+(title?0:160),h,base,stage);
    this.bg.base=base;
    if(title){
      const gap=Math.min(158,Math.round(w*.31)),edge=Math.round((w-gap)/2);
      this.edge=edge;
      this.terrain=[ground(edge+16,h-base+3,3),ground(edge+16,h-base+3,5)];
    } else {
      this.camera=0;
      this.terrain=levels[stage].map(([x,y,w,f],i)=>ground(w,f?30:300-y+Math.round((h-288)*.33),i+3,f));
    }
  }
  draw(ui){
    this.buttons=[];
    const a=this.a,{w,h}=a,cx=Math.round(w/2),cy=Math.round(h/2), t=ui.t;
    const add=(id,label,area)=>this.buttons.push({id,label,area});
    const action=(id,label,y)=>add(id,label,button(a,cx,y,label,ui.hover===id,ui.down===id));
    const title=ui.mode==='title';
    if(title){
      const base=h-68;
      this.background(0,base,true);
      a.blit(this.bg.a,0,0,true);
      movingWater(a,this.bg,t,0);
      a.blit(this.trim);
      const e=this.edge;
      a.blit(this.terrain[0],-24,base-48);
      a.blit(this.terrain[1],w-e-8,base-45);
      const sx=e-Math.min(55,Math.max(49,Math.floor(w*.11))),tx=w-e+Math.min(46,Math.floor(w*.1));
      a.oval(sx,base+1,19,3,'32792b');
      hero(a,sx,base,t,1,2);
      a.oval(tx,base+4,20,3,'32792b');
      slime(a,tx,base+3,t,-1,2);
      if(w>425)slime(a,tx+44,base+3,t+20);
      for(let i=-2;i<=2;i++){
        const x=cx+i*(cx-e)*.46, y=base-19+i*i*4+Math.sin(t*.055+i)*2;
        coin(a,x,y,t*.78+i*9,1);
        if((Math.floor(t/14)+i*2)%9===0)glint(a,x+5,y-5,2);
      }
      motes(a,t);
      const ly=Math.round((w<440?36:25)+(base-220)*.39);
      a.blit(this.logo,cx-Math.floor(this.logo.w/2),ly);
      const s=(this.logo.h-7)/22;
      for(const [x,y,i] of [[-17,2,0],[18,8,1],[-24,16,3],[24,12,2],[13,21,4]]){
        glint(a,cx+x*s,ly+y*s,3+Math.round(1.7*Math.sin(t*.07+i*3)));
      }
      action('start','START RAID',ly+this.logo.h+10+Math.round((base-220)*.13));
      for(let j=0;j<36;j++)a.shade(0,h-36+j,w,1,Math.min(.94,j*.08));
      controls(a,h-26,ui.touch);
      const best=String(ui.best).padStart(5,'0'),bw=measure(best)+61;
      panel(a,10,10,bw,23);
      trophy(a,16,15);
      a.text('BEST',34,18,gold,1,'left');
      a.text(best,64,18,cream,1,'left');
    } else {
      this.play(ui);
      if(ui.mode==='play'&&ui.touch){
        for(const [id,label,bit,x] of [['left','Left',LEFT,9],['right','Right',RIGHT,55],['attack','Attack',HIT,w-96],['jump','Jump',JUMP,w-50]]){
          const y=h-48,c=ui.keys&bit?gold:cream;
          panel(a,x,y,41,38,ui.keys&bit?'455457':'233949');
          if(bit===HIT){
            a.line(x+14,y+24,x+26,y+12,c,4);
            a.line(x+12,y+17,x+21,y+26,gold,3);
          }else{
            for(let i=-7;i<=7;i++){
              if(bit===JUMP)a.rect(x+20+i,y+10+Math.abs(i),1,5,c);
              else a.rect(x+18+(bit===LEFT?1:-1)*(Math.abs(i)-4),y+18+i,5,1,c);
            }
          }
          add(id,label,[x,y,41,41]);
        }
      }
      if(ui.mode!=='play'){
        const pause=ui.mode==='paused',win=ui.mode==='won';
        a.shade(0,0,w,h,.58);
        panel(a,cx-130,cy-74,260,151);
        if(ui.offline){
          panel(a,cx-90,cy+84,180,20);
          a.text('LOCAL PLAY - BALLOT OFFLINE',cx,cy+90,cream);
        }
        a.text(pause?'PAUSED':win?'RAID COMPLETE!':'RAID OVER',cx,cy-58,gold,2);
        a.text('SCORE '+ui.g.score+'   BEST '+ui.best,cx,cy-32,cream);
        if(pause)controls(a,cy-18,ui.touch);
        else a.text(ui.g.coinsTaken+' COINS   '+ui.g.cleared+'/3 STAGES',cx,cy-15,'79efce');
        action('retry',pause?'RESUME':'RAID AGAIN',cy+5);
        a.text('MAIN MENU',cx,cy+55,ui.hover==='menu'?gold:cream,1,'center',2);
        add('menu','Main menu',[cx-49,cy+47,98,23]);
      }
    }
    let right=w-34;
    for(const [id,label,kind] of [['full','Toggle fullscreen','full'],['sound',ui.mute?'Enable sound':'Mute sound',ui.mute?'mute':'sound'],['pause','Pause','pause']]){
      if(id==='pause'&&ui.mode!=='play'||id==='full'&&!ui.full)continue;
      square(a,right,10,kind,ui.hover===id);
      add(id,label,[right,10,24,25]);
      right-=29;
    }
    if(ui.toast){
      const width=measure(ui.toast)+20;
      panel(a,cx-Math.round(width/2),39,width,21);
      a.text(ui.toast,cx,46,gold);
    }
    return a;
  }
  play(ui){
    const {g,t}=ui,p=g.p,a=this.a,{w,h}=a,cx=w/2;
    const dy=Math.round((h-288)*.67),base=dy+216;
    this.background(g.stage,base,false);
    const target=Math.min(width(g)-w,Math.max(0,p.x-w*.36));
    this.camera+=(target-this.camera)*.17;
    const shake=ui.shake||0;
    const off=Math.round((width(g)<w?(w-width(g))/2:-this.camera)+shake*Math.sin(t*5));
    const bx=-Math.round(160*Math.max(0,this.camera)/Math.max(1,width(g)-w));
    a.blit(this.bg.a,bx,0,true);
    movingWater(a,this.bg,t,bx);
    a.blit(this.trim);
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
      if(e.hp<=0)continue;
      const boss=e.type===2;
      slime(a,e.x+off,e.y+dy,t+e.lo,e.x>p.x?-1:1,boss?3:1,e.type,e.flash%6>=3,boss&&e.age>(e.hp<=6?62:83));
    }
    if(!p.inv || p.inv%6<4)hero(a,p.x+off,p.y+dy,p.floor<0?t:p.vx?p.step:t,p.face,1,!!p.vx,p.floor<0,p.attack);
    for(const f of ui.particles)a.rect(f.x+off,f.y+dy,f.size,f.size,f.color);
    panel(a,9,10,79,23);
    for(let i=0;i<5;i++)heart(a,23+i*13,22,1,i<g.hp);
    panel(a,9,38,66,19);
    coin(a,20,47,10);
    a.text(String(g.score).padStart(5,'0'),32,44,cream,1,'left');
    panel(a,cx-40,10,80,23);
    a.text('STAGE '+(g.stage+1)+'/3',cx,18,gold);
    if(g.stage===2){
      panel(a,cx-61,40,122,22);
      a.text('SLOP KING',cx,44,cream);
      a.rect(cx-55,54,110,4,ink);
      a.rect(cx-55,54,110*g.enemies[0].hp/12,4,'ff414e');
    }
    if((!g.stage && p.x<125&&g.time<480)||g.wait||(g.time<115 && g.stage>0)){
      const text=g.wait?'STAGE CLEAR!':g.stage===2?'DEFEAT THE KING':names[g.stage]+' ';
      const ww=measure(text,2)+26;
      panel(a,cx-ww/2,dy*.5+74,ww,33);
      a.text(text,cx,dy*.5+83,gold,2);
      if(!g.wait && g.stage!==2){
        for(let i=-5;i<=5;i++)a.rect(cx+ww/2-12-Math.abs(i),dy*.5+90+i,3,1,gold);
      }
    }
  }
}
