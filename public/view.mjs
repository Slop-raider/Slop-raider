// The island and everybody on it.
import {N,MID,RADIUS,KING,GOLD,SLIME} from './world.mjs';
import {Parade} from './ducks.mjs';
import {Preview} from './preview.mjs';
import {COLORS,KINGLY,INK,PAPER,YELLOW,FONT,disc,poly,slab,outline,blob,thing,crown,star,ROYAL_SCALE,volcano,heap,smoke} from './look.mjs';
import {play} from './sound.mjs';

export const TILT=.8; // The ground is seen at an angle.
const THICK=.55;
export class View{
  parade=new Parade();
  preview=new Preview();
  lands=new Map();bits=[];words=[];flashes=[];lava=[];craters=[];shake=0;x=MID;y=MID;k=20;calm=false;
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');}
  reset(island,x,y){this.flight=null;this.parade=new Parade();this.preview.clear();this.lands.clear();this.bits=[];this.words=[];this.flashes=[];this.lava=[];this.craters=[];if(x!==undefined){this.x=x;this.y=y;}}
  // A second splat in midair redirects the same crown.
  toss(to,from,x,y,until){
    const start=this.flight?.pos??{x,y,z:from?2.3:3.6};
    this.flight=until?{to,start,pos:start,age:0}:null;
  }
  fly(ui,dt){
    const f=this.flight,{island,t}=ui;
    if(!f)return;
    const target=f.to?island.players.get(f.to):island.king;
    if(!target||island.crown!==f.to){this.flight=null;return;}
    const {x,y,z}=f.start,dx=target.sx-x,dy=target.sy-y;
    f.duration??=this.calm?.12:.62+Math.min(.76,Math.hypot(dx,dy)*.012);
    f.age+=dt;
    const u=Math.min(1,f.age/f.duration),ease=u*u*(3-2*u);
    const height=f.to?1.22*(target.hat?1.8:1.52)+((target.flags&1)?.12:THICK):3.5;
    f.pos={x:x+dx*ease,y:y+dy*ease,z:z+(height-z)*ease+4*u*(1-u)*5};
    if(u<1){
      f.spin=Math.sin(u*Math.PI*2)*.38;
      f.press=this.calm?0:Math.max(0,1-(1-u)*14);
      return;
    }
    this.flight=null;
    target.landed=t;
    if(ui.mode==='play'||ui.mode==='over')play.toot(f.to===island.you?1:.55);
    if(!this.calm&&f.to&&f.to===island.you)this.shake=Math.max(.45,this.shake);
  }
  // From the island to the glass, in CSS pixels.
  put(x,y,z=0){return [(x-this.x)*this.k+this.w/2,(y-this.y)*this.k*TILT+this.h/2-z*this.k];}
  splash(x,y,color,n=14,force=1){
    if(this.calm)n=Math.ceil(n/3);
    for(let i=0;i<n;i++){
      const a=Math.random()*2*Math.PI,v=(2+Math.random()*7)*force;
      this.bits.push({x,y,z:.6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:4+Math.random()*8*force,r:.14+Math.random()*.3,color,life:1});
    }
    if(this.bits.length>260)this.bits.splice(0,this.bits.length-260);
  }
  say(x,y,text,color=PAPER,big=1){this.words.push({x,y,text,color,big,t:0});if(this.words.length>12)this.words.shift();}
  flash(cells,color){
    const set=new Set();
    let l=N,t=N,r=0,b=0;
    for(let i=0;i<cells.length;i+=2)for(let c=cells[i],end=c+cells[i+1];c<end;c++){
      set.add(c);const x=c%N,y=(c-x)/N;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    this.flashes.push({...outline((x,y)=>x>=0&&x<N&&set.has(y*N+x),[l,t,r,b]),color,t:0});
    return set.size;
  }
  // Slop on its way through the air. blobs: [x,y,r,ticks...], n: the tick when it all began.
  erupt(x,y,blobs,color,n){
    this.sink(x,y,color);
    this.splash(x,y,color.main,50,1.7);
    for(let i=0;i<blobs.length;i+=4){
      const [X,Y,r,wait]=blobs.slice(i,i+4);
      this.lava.push({x0:x,y0:y,x:X,y:Y,r,from:n+i/4*1.5,to:n+wait,high:7+wait*.12,color});
    }
  }
  // What is left goes back into the ground. No color: a sad burp.
  sink(x,y,color){this.craters.push({x,y,color,t:0});}
  refresh(island){
    for(const id of island.dirty){
      if(!island.land[id]){this.lands.delete(id);continue;}
      const {owner}=island;
      this.lands.set(id,outline((x,y)=>x>=0&&y>=0&&x<N&&y<N&&owner[y*N+x]===id));
    }
    island.dirty.clear();
  }
  draw(ui,dt){
    const {c,canvas}=this,{island}=ui,ratio=this.ratio=canvas.width/ui.w,t=ui.t;
    this.w=ui.w;this.h=ui.h;
    this.fly(ui,dt);
    this.refresh(island);
    // Bigger land, wider view.
    const goal=Math.sqrt(ui.w*ui.h/1450)*(ui.mode==='play'||ui.mode==='over'?1:.86)/(1+Math.min(.45,island.percent(ui.eye)*.012));
    this.k+=(goal-this.k)*Math.min(1,dt*3);
    const who=ui.look;
    if(who){const s=Math.min(1,dt*(ui.mode==='play'?14:2.5));this.x+=(who[0]-this.x)*s;this.y+=(who[1]-this.y)*s;}
    this.shake=Math.max(0,this.shake-dt*2.4);
    const {k}=this,jolt=this.calm?0:this.shake*this.shake*9,ox=Math.sin(t*71)*jolt,oy=Math.cos(t*83)*jolt;
    const X=this.x,Y=this.y;
    const ground=(dx=0,dy=0)=>c.setTransform(k*ratio,0,0,k*TILT*ratio,(ui.w/2+ox-(X-dx)*k)*ratio,(ui.h/2+oy-(Y-dy)*k*TILT)*ratio);
    const stand=(x,y,s=1,z=0)=>c.setTransform(k*s*ratio,0,0,k*s*ratio,(ui.w/2+ox+(x-X)*k)*ratio,(ui.h/2+oy+(y-Y)*k*TILT-z*k)*ratio);
    const wide=ui.w/2/k+3,high=ui.h/2/k/TILT+4,seen=(x,y,m=0)=>Math.abs(x-X)<wide+m&&Math.abs(y-Y)<high+m;
    c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
    // The sea, with rings of foam.
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#2fb5cf';c.fillRect(0,0,canvas.width,canvas.height);
    ground();
    const far=Math.hypot(Math.abs(X-MID)+wide,Math.abs(Y-MID)+high);
    if(far>RADIUS-2){
      const swell=Math.sin(t*1.3)*.35;
      disc(c,MID,MID+1.6,RADIUS+6+swell,RADIUS+6+swell,'#45c6db');
      disc(c,MID,MID+1.6,RADIUS+3.4-swell,RADIUS+3.4-swell,'#8ee6ea');
      disc(c,MID,MID+1.7,RADIUS+1.5,RADIUS+1.5,'#b98a4c');
    }
    disc(c,MID,MID,RADIUS+1.4,RADIUS+1.4,'#f8edcf');
    // Checkered sand.
    const T=5,x0=Math.floor((X-wide)/T),x1=Math.ceil((X+wide)/T),y0=Math.floor((Y-high)/T),y1=Math.ceil((Y+high)/T);
    c.fillStyle='#f0dfb4';c.beginPath();
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if((x+y)%2===0){
      const d=Math.hypot(x*T+T/2-MID,y*T+T/2-MID);
      if(d<RADIUS-2.6)c.rect(x*T,y*T,T,T);
    }
    c.fill();
    // Slop on the ground: first all the sides, then all the tops.
    const lift=THICK/TILT;
    for(const [id,{path}] of this.lands){
      const color=COLORS[id];
      c.fillStyle=color.deep;ground(0,.22);c.fill(path);
      c.fillStyle=color.dark;ground(0,-lift*.35);c.fill(path);ground();c.fill(path);
    }
    for(const [id,{path,dots}] of this.lands){
      const color=COLORS[id];
      ground(0,-lift);
      c.fillStyle=color.main;c.fill(path);
      c.save();c.clip(path);
      ground(0,-lift+.42);
      c.strokeStyle=color.light;c.lineWidth=.42;c.stroke(path);
      c.restore();
      ground(0,-lift);
      c.fillStyle=color.light;c.globalAlpha=.55;c.beginPath();
      for(const [x,y,r] of dots)if(seen(x,y)){c.moveTo(x+r,y);c.ellipse(x,y,r,r,0,0,2*Math.PI);}
      c.fill();c.globalAlpha=1;
    }
    // Keep every tail (including its danger flash) visible over the parade.
    const me=island.players.get(island.you),trail=me&&island.tail(me),mineColor=me&&COLORS[me.id];
    if(ui.mode==='play'&&me&&trail)this.preview.update(island,me,trail);
    else this.preview.clear();
    if(mineColor){
      this.preview.drawArea(c,ground,mineColor,t,this.calm);
      this.preview.drawLine(c,ground,mineColor,t,this.calm);
      // Small ring under the feet of rivals and the Slop King currently inside your loop.
      if(this.preview.active&&this.preview.count){
        ground();
        const k=island.king;
        const v=island.volcano;
        if(v&&this.preview.catches(v.x,v.y))this.preview.drawRing(c,v.x,v.y,mineColor,t,this.calm,true);
        if(k&&this.preview.catches(k.sx,k.sy))this.preview.drawRing(c,k.sx,k.sy,mineColor,t,this.calm,true);
        for(const p of island.players.values())if(p.id!==island.you&&!(p.flags&8)&&seen(p.sx,p.sy,2)&&this.preview.catches(p.sx,p.sy)){
          this.preview.drawRing(c,p.sx,p.sy,mineColor,t,this.calm,false);
        }
      }
    }
    // Land that was just taken lights up and settles.
    for(const f of this.flashes){
      f.t+=dt*1.7;
      if(f.t>=1)continue;
      ground(0,-lift-(1-f.t)*(1-f.t)*1.1);
      c.globalAlpha=(1-f.t)*.85;c.fillStyle='#ffffff';c.fill(f.path);
      c.strokeStyle=f.color.light;c.lineWidth=.5;c.stroke(f.path);
      c.globalAlpha=1;
    }
    this.flashes=this.flashes.filter(f=>f.t<1);
    this.parade.follow(trail,me,t,dt,TILT,this.calm,Math.min(ui.w,ui.h)/(2*k));
    this.parade.draw(c,stand,t,this.calm);
    // Tails.
    const line=list=>{c.beginPath();c.moveTo(list[0][0],list[0][1]);for(let i=1;i<list.length;i++)c.lineTo(list[i][0],list[i][1]);c.stroke();};
    for(const p of island.players.values()){
      const list=p===me?trail:island.tail(p);
      if(!list||list.length<2)continue;
      const color=COLORS[p.id],mine=p.id===island.you,hot=mine&&ui.danger>0&&Math.sin(t*22)>0;
      ground(0,.3);c.strokeStyle=color.deep;c.lineWidth=1.3;line(list);
      if(p.flags&4){ground(0,-.1);c.strokeStyle='#ffffff';c.lineWidth=1.75;c.globalAlpha=.75;line(list);c.globalAlpha=1;}
      ground(0,-.1);c.strokeStyle=hot?'#ffffff':color.main;c.lineWidth=1.05;line(list);
      ground(-.04,-.32);c.strokeStyle=hot?'#ff4f79':color.light;c.lineWidth=.24;line(list);
    }
    // Everything that stands up, back to front.
    const up=[];
    for(const i of island.items.values()){
      if(!seen(i.x,i.y))continue;
      const u=Math.min(1,Math.max(0,(island.n-i.at)/9)),live=i.kind===SLIME||i.kind===GOLD;
      up.push({y:i.fy+(i.y-i.fy)*u,x:i.fx+(i.x-i.fx)*u,i,u,z:live?Math.sin(u*Math.PI)*.9:0});
    }
    const {king}=island;
    if(king)up.push({x:king.sx,y:king.sy,king});
    // Where the server is by now, in ticks, but smooth.
    const now=island.show+3,hill=island.volcano;
    if(hill&&seen(hill.x,hill.y,8))up.push({x:hill.x,y:hill.y,hill});
    for(const o of this.craters){o.t+=dt*1.4;if(o.t<1)up.push({x:o.x,y:o.y,crater:o});}
    this.craters=this.craters.filter(o=>o.t<1);
    const lead=ui.table[0];
    for(const p of island.players.values())if(seen(p.sx,p.sy,2))up.push({x:p.sx,y:p.sy,p});
    up.sort((a,b)=>a.y-b.y);
    for(const o of up){
      if(o.i){
        const s=o.i.kind===2?1.05:o.i.kind===GOLD?1.15:.85,born=o.i.kind===0||o.i.kind===2?Math.min(1,.2+o.u*1.1):1;
        ground();c.globalAlpha=.2;disc(c,o.x,o.y+.12,s*.95,s*.75,INK);c.globalAlpha=1;
        stand(o.x,o.y,s*born,o.z+(o.i.kind===0?Math.sin(t*3+o.i.id)*.08+.1:.1));
        thing(c,o.i.kind,t+o.i.id);
      }else if(o.hill){
        // First only smoke and a trembling heap, then all of it.
        const wait=hill.up-now,out=Math.min(1,Math.max(0,-wait/12)),late=Math.max(0,1-(hill.until-now)/240);
        const high=Math.max(0,1-wait/150),rise=wait>0?.15+.26*high:.22+.78*(out+Math.sin(out*Math.PI)*.35),tremble=this.calm||wait<=0?0:Math.sin(t*47)*.09;
        ground();
        c.strokeStyle='#ffffff';c.lineWidth=.3;c.globalAlpha=.8;
        for(let i=0;i<8;i++){const a=-t*.5+i*Math.PI/4;c.beginPath();c.ellipse(o.x,o.y,4.1,4.1,0,a,a+.45);c.stroke();}
        c.globalAlpha=.24;disc(c,o.x,o.y+.35,3.2,2.3,INK);c.globalAlpha=1;
        stand(o.x+tremble,o.y,2);
        if(wait>0)heap(c,high);else volcano(c,{t:this.calm?0:t,rise,rage:this.calm?0:late});
        stand(o.x,o.y,2,1.5*2*rise);
        smoke(c,this.calm?t*.4:t,wait>0?9:5,wait>0?5:2.2);
      }else if(o.crater){
        const {t:u,color}=o.crater,left=(1-u)*(1-u);
        stand(o.x,o.y,2);
        volcano(c,{t:this.calm?0:t,rise:color?left*(1+(this.calm?0:Math.sin(u*30)*.25)):left,rage:color?1:0,sad:!color,color});
        if(!color){stand(o.x,o.y,2,3*left+u*2);c.globalAlpha=1-u;disc(c,0,0,.3+u*.5,.26+u*.42,'#6f6385');c.globalAlpha=1;}
      }else if(o.king){
        ground();
        // Loop here.
        c.strokeStyle='#ffffff';c.lineWidth=.3;c.globalAlpha=.8;
        for(let i=0;i<8;i++){const a=t*.5+i*Math.PI/4;c.beginPath();c.ellipse(o.x,o.y,KING.r*1.75,KING.r*1.75,0,a,a+.45);c.stroke();}
        c.globalAlpha=.22;disc(c,o.x,o.y+.3,KING.r*1.1,KING.r*.95,INK);c.globalAlpha=1;
        stand(o.x,o.y,KING.r*.92,Math.abs(Math.sin(t*3.2))*.35);
        blob(c,{color:KINGLY,dir:king.sd,t:t*.6,king:true,royal:!this.flight});
      }else{
        const {p}=o,color=COLORS[p.id],mine=p.id===island.you,home=!(p.flags&1);
        ground();c.globalAlpha=.24;disc(c,o.x,o.y+.25,1.35,1.25,INK);c.globalAlpha=1;
        const grow=1.22*Math.min(1,.3+(island.n-p.born)/12);
        stand(o.x,o.y,grow,home?THICK:.12);
        // Hot Sauce burns behind the back, not in the face.
        if(p.flags&2)for(let i=0;i<3;i++){const u=(t*2.4+i/3)%1;c.globalAlpha=1-u;poly(c,i%2?'#ff9626':'#ff4f29',-.85+i*.85-.16,.1-u*.2,-.85+i*.85,-1.3-u*1.1,-.85+i*.85+.16,.1-u*.2);c.globalAlpha=1;}
        const royal=island.crown===p.id&&!this.flight;
        const released=t-p.released,landed=t-p.landed;
        const press=royal?1:this.flight?.to===p.id?this.flight.press:0;
        let hatHeight=1-.8*press;
        if(!this.calm){
          if(!royal&&released<.65)hatHeight=1-.8*Math.exp(-released*7)*Math.cos(released*21);
          if(royal&&landed<.35){
            const squash=.2*Math.sin(Math.PI*landed/.35)**2;
            c.scale(1+squash,1-squash);
          }
        }
        blob(c,{color,dir:p.sd,t:t+p.id*.37,hat:p.hat,lead:p===lead,royal,hatHeight,mood:home?'':'brave'});
        if(royal){
          if(!this.calm&&landed<.54){
            const u=landed/.54;
            for(let i=0;i<7;i++){
              const a=i*Math.PI/6,d=2.2+u*1.6;
              star(c,Math.cos(a)*d,-2-Math.sin(a)*d,.31*(1-u*u));
            }
          }
          for(const side of [-1,1]){
            const r=this.calm?.13:.12+.09*Math.sin(t*7+side*2);
            disc(c,side*1.72,-2.36,r,r*.27,PAPER);disc(c,side*1.72,-2.36,r*.27,r*1.25,PAPER);
          }
        }
        if(p.flags&12){
          c.globalAlpha=.2;disc(c,0,-.66,1.62,1.62,'#ffffff');c.globalAlpha=.9;
          c.strokeStyle='#ffffff';c.lineWidth=.11;c.beginPath();c.ellipse(0,-.66,1.62,1.62,0,royal?5.7:0,royal?10:2*Math.PI);c.stroke();
          c.lineWidth=.16;c.beginPath();c.ellipse(0,-.66,1.3,1.3,0,3.5,royal?3.85:4.4);c.stroke();c.globalAlpha=1;
        }
      }
    }
    // Slop from the volcano, and where it comes down.
    for(const b of this.lava){
      const u=(now-b.from)/(b.to-b.from);
      if(u<0)continue;
      if(u>=1){b.done=true;if(seen(b.x,b.y,3))this.splash(b.x,b.y,b.color.main,8,.8);continue;}
      const x=b.x0+(b.x-b.x0)*u,y=b.y0+(b.y-b.y0)*u,z=3+(.5-3)*u+4*u*(1-u)*b.high,s=b.r*.42;
      ground();c.globalAlpha=.12+.2*u;disc(c,b.x,b.y,b.r*(.3+.6*u),b.r*(.3+.6*u),b.color.deep);c.globalAlpha=1;
      // A short tail of drops behind it.
      for(let i=3;i>0;i--){
        const v=Math.max(0,u-i*.045);
        stand(b.x0+(b.x-b.x0)*v,b.y0+(b.y-b.y0)*v,s,3-2.5*v+4*v*(1-v)*b.high);
        disc(c,0,0,.75-i*.16,.75-i*.16,b.color.dark);
      }
      stand(x,y,s,z);
      disc(c,0,0,1.16,1.16,INK);disc(c,0,0,1,1,b.color.main);disc(c,-.3,-.34,.32,.26,b.color.light);
    }
    this.lava=this.lava.filter(b=>!b.done);
    // Drops of slop.
    for(const b of this.bits){
      b.vz-=24*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(b.z<0){b.z=0;b.vx=b.vy=0;b.life-=dt*2.2;}
      if(b.life<=0)continue;
      stand(b.x,b.y,1,b.z);
      disc(c,0,0,b.r*b.life*1.25,(b.z?b.r:b.r*.5)*b.life*1.25,b.color);
    }
    this.bits=this.bits.filter(b=>b.life>0);
    if(this.flight&&!this.calm){
      const {start,pos,spin}=this.flight;
      for(let i=1;i<=5;i++){
        const u=.022*i;
        stand(pos.x+(start.x-pos.x)*u,pos.y+(start.y-pos.y)*u,1,pos.z+Math.sin(i*3+t*18)*.4);
        star(c,0,0,.4-i*.05);
      }
      stand(pos.x,pos.y,1.22,pos.z);
      c.rotate(spin);crown(c,0,ROYAL_SCALE);
    }
    // Names, and words that float up.
    c.setTransform(ratio,0,0,ratio,ox*ratio,oy*ratio);
    const size=Math.max(10,Math.min(15,k*.62));
    for(const o of up)if(o.p&&o.p.id!==island.you){
      const [x,y]=this.put(o.x,o.y,-1.35);
      text(c,o.p.name,x,y,size,o.p.id===ui.nemesis?'#ff9db1':PAPER,'center',3.5);
    }
    for(const w of this.words){
      w.t+=dt*.8;
      if(w.t>=1)continue;
      const [x,y]=this.put(w.x,w.y,2.6+w.t*2.2),s=Math.min(1,w.t*9)*(1+.25*Math.max(0,1-w.t*7));
      c.globalAlpha=Math.min(1,(1-w.t)*3);
      text(c,w.text,x,y,Math.max(8,22*w.big*s),w.color,'center',6);
      c.globalAlpha=1;
    }
    this.words=this.words.filter(w=>w.t<1);
  }
}
export function text(c,words,x,y,size,color=PAPER,align='left',edge=5,most=0){
  c.font='900 '+Math.round(size*10)/10+'px '+FONT;
  if(most){const w=c.measureText(words).width;if(w>most){size*=most/w;c.font='900 '+Math.round(size*10)/10+'px '+FONT;}}
  c.textAlign=align;c.textBaseline='middle';
  if(edge){c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=edge;c.strokeText(words,x,y);}
  c.fillStyle=color;c.fillText(words,x,y);
}
export {crown,slab,disc,poly};
