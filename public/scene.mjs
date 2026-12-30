// The world in the notebook: paper, crayon ground and everybody running over it.
import {dice,NEED} from './track.mjs';
import {CRAYONS} from './doodles.mjs';
import {LINES,GRID,REACH} from './legs.mjs';
import {INKY,PAPER,mix,trace} from './paint.mjs';
import {write} from './letters.mjs';

const COLORS={start:'#8fd694',run:'#8fd694',bumps:'#ffd447',pits:'#b79cf0',stairs:'#ffab5c',cliff:'#ff8b7e',slide:'#9fdcf5',tunnel:'#a9b4c8',pool:'#f2d48f',spring:'#ff9ecb',finish:'#8fd694'};
const DEEP=16;
export const ICON=Object.fromEntries(Object.entries(LINES).map(([k,f])=>[k,f()]));
// The line of a pair of legs, as a path of one unit per unit.
export function legPath({pts,spoke},side=1){
  const p=trace(new Path2D(),pts.length,i=>[pts[i][0]*side,-pts[i][1]*side]);
  if(spoke){p.moveTo(0,0);p.lineTo(spoke[1][0]*side,-spoke[1][1]*side);}
  return p;
}
const icons={};
export function icon(ctx,kind,x,y,size,color=INKY,width=.22){
  const p=icons[kind]??=trace(new Path2D(),ICON[kind].length/2,i=>[ICON[kind][i*2]/GRID/REACH,-ICON[kind][i*2+1]/GRID/REACH]);
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(p);
  ctx.beginPath();ctx.ellipse(0,0,.16,.16,0,0,Math.PI*2);ctx.fillStyle='#e63946';ctx.fill();ctx.restore();
}
// Everything about a track that never changes, as paths. Two of each, which take turns: the drawing trembles.
export class Land{
  constructor(track){
    this.track=track;this.pieces=[];
    let from=-14;
    const {sections}=track;
    for(const s of sections){
      if(s.x0>from+.01)this.piece('run',from,s.x0);
      this.piece(s.kind,s.x0,s.x1,s.hill);
      from=s.x1;
    }
    this.signs=sections.filter(s=>NEED[s.kind]).map(s=>({x:s.x0-4.6,need:NEED[s.kind],hill:s.hill?.n?s.hill:null}));
    this.roofs=track.roofs.map((roof,i)=>{
      const {x0,x1,y}=roof,r=dice(i+5),top=8.2,fill=new Path2D(),hatch=new Path2D();
      fill.moveTo(x0,-y);fill.lineTo(x1,-y);
      for(let k=0;k<=8;k++)fill.lineTo(x1-(x1-x0)*k/8,-(top+(k%2)*.7-r()*.4));
      fill.closePath();
      for(let x=x0+.5;x<x1-.3;x+=.55){const h=y+.4+r()*1.5;hatch.moveTo(x,-h);hatch.lineTo(Math.min(x1-.15,x+.45),-h-1-r()*3.2);}
      return {x0,x1,fill,hatch};
    });
  }
  piece(kind,a,b,hill){
    const {track}=this,r=dice(Math.round(a*100)+77),pts=[];
    for(let i=0;i<track.X.length;i++)if(track.X[i]>=a-.001&&track.X[i]<=b+.001)pts.push([track.X[i],track.Y[i]]);
    if(!pts.length||pts[0][0]>a+.01)pts.unshift([a,track.height(a)]);
    if(pts.at(-1)[0]<b-.01)pts.push([b,track.height(b)]);
    const fill=new Path2D();
    fill.moveTo(a-.02,DEEP);
    for(const [x,y] of pts)fill.lineTo(x,-y);
    fill.lineTo(b+.02,DEEP);fill.closePath();
    const edges=[0,1].map(()=>{
      const p=new Path2D();
      p.moveTo(pts[0][0],-pts[0][1]);
      for(let i=1;i<pts.length;i++){
        const [x0,y0]=pts[i-1],[x1,y1]=pts[i],n=Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/.7));
        for(let k=1;k<=n;k++){const end=k===n,j=end?.02:.05;p.lineTo(x0+(x1-x0)*k/n+(r()-.5)*j,-(y0+(y1-y0)*k/n+(r()-.5)*j));}
      }
      return p;
    });
    const hatch=new Path2D();
    for(let x=a+.1;x<b;x+=.38){
      const y=track.height(x)-.24-r()*.2,long=.7+r()*2.3,u=x-long*.42,v=y-long;
      if(u<a||[.33,.66,1].some(k=>y-long*k>track.height(x-long*.42*k)-.15))continue;
      hatch.moveTo(x,-y);hatch.quadraticCurveTo(x-long*.3,-(y-long*.45),u,-v);
    }
    const color=hill?mix(CRAYONS[hill.c]||COLORS.run,'#ffffff',.4):COLORS[kind];
    this.pieces.push({kind,a,b,fill,edges,hatch,color,dark:mix(color,INKY,.2)});
  }
  backdrop(ctx,cam,time){
    const {w,h,u}=cam;
    ctx.fillStyle=PAPER;ctx.fillRect(0,0,w,h);
    // Squared paper, a bit slower than the ground.
    ctx.beginPath();
    const g=u*1.5,ox=-((cam.x*u*.5)%g)-g,oy=((cam.y*u*.5)%g)-g;
    for(let x=ox;x<w+g;x+=g){ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for(let y=oy;y<h+g;y+=g){ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.strokeStyle='#dbe7ee';ctx.lineWidth=1;ctx.stroke();
    const ground=cam.sy(0);
    // A sun with a face, some clouds and hills in the distance.
    const sx=w*.83,sy=Math.max(74,ground*.2+cam.y*3),sr=Math.min(34,w*.07);
    ctx.strokeStyle='#ffc917';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();
    for(let i=0;i<11;i++){const a=i/11*6.283+Math.floor(time*3)%2*.12,q=sr*(i%2?1.75:1.5);ctx.moveTo(sx+Math.cos(a)*sr*1.25,sy+Math.sin(a)*sr*1.25);ctx.lineTo(sx+Math.cos(a)*q,sy+Math.sin(a)*q);}
    ctx.stroke();
    ctx.beginPath();ctx.ellipse(sx,sy,sr,sr,0,0,6.283);ctx.fillStyle='#ffdf5e';ctx.fill();ctx.stroke();
    ctx.strokeStyle=INKY;ctx.lineWidth=2.5;ctx.beginPath();
    ctx.moveTo(sx-sr*.35,sy-sr*.25);ctx.lineTo(sx-sr*.35,sy-sr*.1);ctx.moveTo(sx+sr*.35,sy-sr*.25);ctx.lineTo(sx+sr*.35,sy-sr*.1);
    ctx.moveTo(sx-sr*.4,sy+sr*.2);ctx.quadraticCurveTo(sx,sy+sr*.65,sx+sr*.4,sy+sr*.2);ctx.stroke();
    for(let i=0;i<4;i++){
      const q=u*(1.1+i%2*.4),span=w+q*8,x=(((i*.31+.1)*span-cam.x*u*.12-time*4)%span+span)%span-q*4,y=ground*(.16+(i*.37%1)*.4)+q*.3;
      ctx.beginPath();ctx.moveTo(x-q*1.4,y+q*.4);ctx.quadraticCurveTo(x-q*1.9,y-q*.3,x-q*.9,y-q*.3);ctx.quadraticCurveTo(x-q*.5,y-q*1.1,x+q*.3,y-q*.6);
      ctx.quadraticCurveTo(x+q*1.3,y-q*.7,x+q*1.2,y);ctx.quadraticCurveTo(x+q*1.8,y+q*.4,x+q*1.1,y+q*.4);ctx.closePath();
      ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle='#b9cfdf';ctx.lineWidth=2.5;ctx.stroke();
    }
    for(const [slow,high,wave,color] of [[.12,5.2,9,'#d8ecd9'],[.25,3.1,6,'#c0e2c4']]){
      const at=x=>ground-u*(high*.55+Math.sin((x/u+cam.x*slow)/wave*3)*high*.25+Math.sin((x/u+cam.x*slow)/wave*7.1)*high*.1);
      ctx.beginPath();ctx.moveTo(-9,h);
      for(let x=-9;x<=w+u;x+=u*.8)ctx.lineTo(x,at(x));
      ctx.lineTo(w+u,h);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=mix(color,INKY,.18);ctx.lineWidth=2;ctx.stroke();
    }
  }
  ground(ctx,cam,time){
    const flip=Math.floor(time*4)%2,{left,right,u}=cam;
    ctx.save();ctx.translate(cam.sx(0),cam.sy(0));ctx.scale(u,u);
    ctx.lineCap='round';ctx.lineJoin='round';
    for(const s of this.track.springs)if(s.x1>left&&s.x0<right){
      ctx.beginPath();ctx.moveTo(s.x0+.2,0);
      for(let i=0;i<9;i++)ctx.lineTo(s.x0+.3+i*.25,i%2?-.05:-.3);
      ctx.strokeStyle=INKY;ctx.lineWidth=.09;ctx.stroke();
      ctx.beginPath();ctx.moveTo(s.x0,-.32);ctx.quadraticCurveTo(s.x0+1.3,-.5-Math.sin(time*7)*.08,s.x1,-.32);ctx.strokeStyle='#e63946';ctx.lineWidth=.26;ctx.stroke();
    }
    for(const r of this.roofs)if(r.x1>left&&r.x0<right){
      ctx.fillStyle='#a9b4c8';ctx.fill(r.fill);ctx.strokeStyle='#8b97b0';ctx.lineWidth=.13;ctx.stroke(r.hatch);ctx.strokeStyle=INKY;ctx.lineWidth=.13;ctx.stroke(r.fill);
    }
    for(const p of this.pieces)if(p.b>left&&p.a<right){
      ctx.fillStyle=p.color;ctx.fill(p.fill);
      ctx.strokeStyle=p.dark;ctx.lineWidth=.13;ctx.stroke(p.hatch);
      ctx.strokeStyle=INKY;ctx.lineWidth=.14;ctx.stroke(p.edges[flip]);
    }
    ctx.restore();
  }
  posts(ctx,cam){
    const {u}=cam;
    for(const s of this.signs)if(s.x>cam.left-5&&s.x<cam.right+5){
      const x=cam.sx(s.x),y=cam.sy(0),q=u*.95;
      ctx.strokeStyle=INKY;ctx.lineCap='round';ctx.lineWidth=u*.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-u*2.4);ctx.stroke();
      ctx.beginPath();ctx.rect(x-q,y-u*2.4-q*2,q*2,q*2);ctx.fillStyle='#ffe7b3';ctx.fill();ctx.lineWidth=u*.11;ctx.stroke();
      icon(ctx,s.need,x,y-u*2.4-q,s.need==='small'?q*.95:q*.8);
      if(s.hill){write(ctx,'HILL BY',x+u*6,y-u*7.1,u*.5,{edge:'#ffffff'});write(ctx,s.hill.n,x+u*6,y-u*6.2,u*.75,{edge:'#ffffff',color:CRAYONS[s.hill.c]});}
    }
  }
  // The finish and the start are banners between two pencils. You run through the finish and past the start.
  banners(ctx,cam,front){
    const {u}=cam;
    for(const [x0,words,high] of [[3.1,'START',4.6],[this.track.finish,'FINISH',5.6]]){
      const x=cam.sx(x0),y=cam.sy(0),near=words==='FINISH';
      if(x<-u*4||x>cam.w+u*4||front&&!near)continue;
      ctx.lineCap='butt';ctx.lineWidth=u*.3;
      for(const side of near?[front?-1:1]:[-1,1]){ctx.strokeStyle=front?'#ffc917':'#e8a90c';ctx.beginPath();ctx.moveTo(x+side*u*1.6,y);ctx.lineTo(x+side*u*1.6,y-u*(high-.2));ctx.stroke();}
      if(near&&!front)continue;
      ctx.beginPath();ctx.rect(x-u*2,y-u*high,u*4,u*1.2);ctx.fillStyle=near?'#e63946':'#2fae5b';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=u*.12;ctx.stroke();
      write(ctx,words,x,y-u*(high-.6),u*.62,{color:'#ffffff'});
    }
    if(front)return;
    const x=cam.sx(this.track.finish),y=cam.sy(0),q=u*.32;
    if(x>-u&&x<cam.w+u){ctx.fillStyle=INKY;for(let i=0;i<8;i++)ctx.fillRect(x+(i%2)*q,y+i*q*.5,q,q*.5);}
  }
  water(ctx,cam,time){
    const {u}=cam;
    for(const p of this.track.pools)if(p.x1>cam.left&&p.x0<cam.right){
      // Down to the floor of the pool and no further.
      const {track}=this,a=p.x0,b=p.x1,wave=x=>-(p.y+Math.sin(x*1.7+time*3)*.07);
      ctx.save();ctx.translate(cam.sx(0),cam.sy(0));ctx.scale(u,u);
      ctx.beginPath();
      let on=false;
      for(let x=a;x<=b;x+=.4)if(track.height(x)<p.y){if(on)ctx.lineTo(x,wave(x));else ctx.moveTo(x,wave(x));on=true;}
      for(let x=b;x>=a;x-=.4)if(track.height(x)<p.y)ctx.lineTo(x,-track.height(x));
      ctx.closePath();ctx.globalAlpha=.55;ctx.fillStyle='#48b4e8';ctx.fill();ctx.globalAlpha=1;
      ctx.beginPath();on=false;
      for(let x=a;x<=b;x+=.4)if(track.height(x)<p.y){if(on)ctx.lineTo(x,wave(x));else ctx.moveTo(x,wave(x));on=true;}
      ctx.strokeStyle='#2f86e0';ctx.lineWidth=.14;ctx.stroke();
      ctx.beginPath();
      for(let i=0;i<9;i++){const x=a+2+(i*2.3+Math.sin(time+i)*.3)%(b-a-4.5),y=1+i*7%5*.4;if(track.height(x)<-y-.3){ctx.moveTo(x,y);ctx.quadraticCurveTo(x+.25,y-.18,x+.5,y);ctx.quadraticCurveTo(x+.75,y+.18,x+1,y);}}
      ctx.globalAlpha=.6;ctx.strokeStyle='#ffffff';ctx.lineWidth=.08;ctx.stroke();ctx.globalAlpha=1;
      ctx.restore();
    }
  }
}
