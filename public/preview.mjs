// Local-only loop preview: what you would win if you went straight home right now.
import {N,KING,isle,lineCells} from './world.mjs';
import {INK,PAPER,YELLOW,outline,disc} from './look.mjs';

// Exact Euclidean nearest owned cell and closest border point on that cell.
export function nearestHome(owner,id,px,py,box){
  const cx=Math.max(0,Math.min(N-1,Math.floor(px))),cy=Math.max(0,Math.min(N-1,Math.floor(py)));
  const [l,t,right,bottom]=box??[0,0,N-1,N-1];
  let best=Infinity,gx=-1,gy=-1,hx=px,hy=py;
  const check=(x,y)=>{
    if(owner[y*N+x]!==id)return;
    const tx=px<x?x:px>x+1?x+1:px,ty=py<y?y:py>y+1?y+1:py;
    const d2=(tx-px)*(tx-px)+(ty-py)*(ty-py);
    if(d2<best){best=d2;gx=x;gy=y;hx=tx;hy=ty;}
  };
  // Only visit the parts of each ring that intersect the player's land bounds.
  // Keep the original visit order so equidistant cells still break ties the same way.
  let maxR=Math.max(cx-l,right-cx,cy-t,bottom-cy);
  for(let r=Math.max(0,l-cx,cx-right,t-cy,cy-bottom);r<=maxR;r++){
    const up=cy-r>=t&&cy-r<=bottom,down=r>0&&cy+r>=t&&cy+r<=bottom;
    if(up||down)for(let x=Math.max(l,cx-r);x<=Math.min(right,cx+r);x++){
      if(up)check(x,cy-r);
      if(down)check(x,cy+r);
    }
    const left=cx-r>=l&&cx-r<=right,east=cx+r>=l&&cx+r<=right;
    if(left||east)for(let y=Math.max(t,cy-r+1);y<=Math.min(bottom,cy+r-1);y++){
      if(left)check(cx-r,y);
      if(east)check(cx+r,y);
    }
    if(best===0)break;
    if(best<Infinity){
      const limit=Math.ceil(Math.sqrt(best))+1;
      if(limit<maxR)maxR=limit;
    }
  }
  return gx<0?null:{gx,gy,x:hx,y:hy,dist:Math.sqrt(best)};
}

export {lineCells};

export class Preview{
  #wall=new Uint32Array(N*N);
  #seen=new Uint32Array(N*N);
  #mask=new Uint32Array(N*N);
  #stack=new Int32Array(N*N);
  #gen=0;
  #filled=0;
  #walls=0;
  #version=-1;
  #spared=0;
  #id=0;
  #ally=0;
  #box=[N,N,0,0];
  #boxKey='';
  #key='';
  active=false;
  count=0;
  path=null;
  from=null;
  home=null;
  dist=0;
  other=null; // The loose end of whoever my tail is tied to: [x,y,x,y,length].

  clear(){
    this.active=false;this.count=0;this.path=null;this.from=null;this.home=null;this.dist=0;this.other=null;this.#key='';
  }

  has(cell){return this.active&&this.count>0&&cell>=0&&cell<N*N&&this.#mask[cell]===this.#filled;}

  catches(x,y){
    if(!this.active||!this.count)return false;
    const gx=Math.floor(x),gy=Math.floor(y);
    return gx>=0&&gy>=0&&gx<N&&gy<N&&this.#mask[gy*N+gx]===this.#filled;
  }

  #bump(){
    if(++this.#gen>=0x7fffffff){this.#wall.fill(0);this.#seen.fill(0);this.#mask.fill(0);this.#gen=1;}
    return this.#gen;
  }

  #ownedBox(owner,id,ver){
    const k=id+':'+ver;
    if(this.#boxKey===k)return this.#box;
    let l=N,t=N,r=0,b=0;
    for(let y=0;y<N;y++){
      const row=y*N;
      for(let x=0;x<N;x++)if(owner[row+x]===id){
        if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
      }
    }
    this.#boxKey=k;
    return this.#box=[l,t,r,b];
  }

  // mate: whose tail mine is tied to, as {id,x,y,trail,box,ribbon}. Then it is about the loop of the two of us.
  update(island,me,trail,box,mate=null){
    const px=me?.sx??me?.x,py=me?.sy??me?.y;
    if(!me||!trail||!trail.length||!island.land[me.id]||!Number.isFinite(px)||!Number.isFinite(py)){this.clear();return;}
    const {owner}=island,id=me.id,ally=mate?mate.id:id;
    box??=this.#ownedBox(owner,id,island.ver);
    const home=nearestHome(owner,ally,px,py,mate?mate.box:box),loose=mate&&nearestHome(owner,id,mate.x,mate.y,box);
    if(!home){this.clear();return;}
    this.from=[px,py];this.home=[home.x,home.y];this.dist=home.dist;
    this.other=loose?[mate.x,mate.y,loose.x,loose.y,loose.dist]:null;

    let spared=0;
    for(const p of island.players.values())if(p.id!==id&&(p.flags&8))spared|=1<<(p.id-1);
    const gx=Math.max(0,Math.min(N-1,Math.floor(px))),gy=Math.max(0,Math.min(N-1,Math.floor(py)));
    const key=id+':'+me.trip+':'+gx+','+gy+':'+home.gx+','+home.gy+':'+trail.length+':'+(me.points?.length||0)+':'+island.ver+':'+spared+(mate?':'+[ally,Math.floor(mate.x),Math.floor(mate.y),mate.trail.length]:'');
    if(key===this.#key&&this.active)return;
    this.#key=key;

    const gen=this.#bump(),wall=this.#wall,seen=this.#seen,mask=this.#mask,stack=this.#stack;
    let [l,t,r,d]=box;
    if(mate?.box){const b=mate.box;l=Math.min(l,b[0]);t=Math.min(t,b[1]);r=Math.max(r,b[2]);d=Math.max(d,b[3]);}
    const wallCells=[];
    // New samples along a trail often cover exactly the same cells. Compare
    // unique cells against the previous wall before flooding or tracing again.
    let same=this.active&&gen>1&&this.#id===id&&this.#ally===ally&&this.#version===island.ver&&this.#spared===spared;
    const markWall=c=>{
      if(owner[c]===id||owner[c]===ally||wall[c]===gen)return;
      if(wall[c]!==gen-1)same=false;
      wall[c]=gen;wallCells.push(c);
      const x=c%N,y=(c-x)/N;
      if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>d)d=y;
    };

    const strand=(id,trail,box)=>{
      if(!trail.length)return;
      // Bridge small 1-2 tick sampling lag between trail[0] and the border where we exited.
      const sx=Math.max(0,Math.min(N-1,Math.floor(trail[0][0]))),sy=Math.max(0,Math.min(N-1,Math.floor(trail[0][1])));
      const touches=owner[sy*N+sx]===id||(sx>0&&owner[sy*N+sx-1]===id)||(sx+1<N&&owner[sy*N+sx+1]===id)||
        (sy>0&&owner[(sy-1)*N+sx]===id)||(sy+1<N&&owner[(sy+1)*N+sx]===id);
      if(!touches){
        const start=nearestHome(owner,id,trail[0][0],trail[0][1],box);
        if(start&&start.dist<=3.5)lineCells(start.gx+.5,start.gy+.5,trail[0][0],trail[0][1],markWall);
      }
      for(let i=0;i<trail.length-1;i++)lineCells(trail[i][0],trail[i][1],trail[i+1][0],trail[i+1][1],markWall);
    };
    strand(id,trail,box);
    if(mate){
      strand(ally,mate.trail,mate.box);
      lineCells(...mate.ribbon,markWall);
      if(loose)lineCells(mate.x,mate.y,loose.gx+.5,loose.gy+.5,markWall);
    }
    const last=trail[trail.length-1];
    lineCells(last[0],last[1],home.gx+.5,home.gy+.5,markWall);

    if(same&&wallCells.length===this.#walls)return;
    this.#walls=wallCells.length;this.#version=island.ver;this.#id=id;this.#ally=ally;this.#spared=spared;this.#filled=gen;
    if(!wallCells.length){this.active=true;this.count=0;this.path=null;return;}

    l=Math.max(0,l-1);t=Math.max(0,t-1);r=Math.min(N-1,r+1);d=Math.min(N-1,d+1);

    // Flood-fill outside from the bounding box perimeter (matches World.close).
    const pour=(start,collect)=>{
      let top=0;
      seen[start]=gen;stack[top++]=start;
      while(top){
        const c=stack[--top],x=c%N,y=(c-x)/N;
        if(collect)collect(c);
        if(x>l){const n=c-1;if(seen[n]!==gen&&wall[n]!==gen&&owner[n]!==id&&owner[n]!==ally){seen[n]=gen;stack[top++]=n;}}
        if(x<r){const n=c+1;if(seen[n]!==gen&&wall[n]!==gen&&owner[n]!==id&&owner[n]!==ally){seen[n]=gen;stack[top++]=n;}}
        if(y>t){const n=c-N;if(seen[n]!==gen&&wall[n]!==gen&&owner[n]!==id&&owner[n]!==ally){seen[n]=gen;stack[top++]=n;}}
        if(y<d){const n=c+N;if(seen[n]!==gen&&wall[n]!==gen&&owner[n]!==id&&owner[n]!==ally){seen[n]=gen;stack[top++]=n;}}
      }
    };
    const edge=c=>{if(seen[c]!==gen&&wall[c]!==gen&&owner[c]!==id&&owner[c]!==ally)pour(c,null);};
    for(let x=l;x<=r;x++){edge(t*N+x);edge(d*N+x);}
    for(let y=t;y<=d;y++){edge(y*N+l);edge(y*N+r);}

    let pl=N,pt=N,pr=0,pb=0,count=0;
    const take=c=>{
      if(!isle[c]||mask[c]===gen)return;
      const o=owner[c];
      if(o===id||o===ally||(o&&(spared&(1<<(o-1)))))return;
      mask[c]=gen;count++;
      const x=c%N,y=(c-x)/N;
      if(x<pl)pl=x;if(x>pr)pr=x;if(y<pt)pt=y;if(y>pb)pb=y;
    };
    for(const c of wallCells)take(c);
    for(const c of wallCells){
      const cx=c%N,cy=(c-cx)/N;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const x=cx+dx,y=cy+dy;
        if(x<l||x>r||y<t||y>d)continue;
        const o=y*N+x;
        if(seen[o]!==gen&&wall[o]!==gen&&owner[o]!==id&&owner[o]!==ally)pour(o,take);
      }
    }

    this.active=true;
    this.count=count;
    this.path=count?outline(mask,gen,[pl,pt,pr,pb]).path:null;
  }

  drawArea(c,ground,color,t,calm){
    if(!this.active||!this.path)return;
    const breathe=calm?0:Math.sin(t*3.8)*.035;
    ground();
    c.globalAlpha=.28+breathe;
    c.fillStyle=color.main;
    c.fill(this.path);
    c.globalAlpha=.14;
    c.fillStyle=color.light;
    c.fill(this.path);
    c.globalAlpha=.56;
    c.strokeStyle=color.main;
    c.lineWidth=.34;
    c.stroke(this.path);
    c.globalAlpha=1;
  }

  drawLine(c,ground,color,t,calm){
    if(this.active&&this.from&&this.home)this.#dots(c,ground,[...this.from,...this.home,this.dist],color,t,calm);
  }
  // The way of the other one to my land.
  drawOther(c,ground,color,t,calm){if(this.active&&this.other)this.#dots(c,ground,this.other,color,t,calm);}
  #dots(c,ground,[x0,y0,x1,y1,d],color,t,calm){
    if(d<.8)return;
    const dx=x1-x0,dy=y1-y0;
    const ux=dx/d,uy=dy/d,step=1.25,shift=calm?0:(t*2.4)%step;
    ground();
    // Anchor dot right where the shortest path touches your land.
    c.globalAlpha=.68;disc(c,x1,y1,.44,.44,INK);
    c.globalAlpha=.96;disc(c,x1,y1,.28,.28,color.light);
    for(const [alpha,r,fill] of [[.62,.32,INK],[.96,.2,PAPER]]){
      c.globalAlpha=alpha;c.fillStyle=fill;c.beginPath();
      for(let s=1.3+shift;s<d-.4;s+=step){const x=x0+ux*s,y=y0+uy*s;c.moveTo(x+r,y);c.ellipse(x,y,r,r,0,0,2*Math.PI);}
      c.fill();
    }
    c.globalAlpha=1;
  }

  drawRing(c,x,y,color,t,calm,king=false){
    const pulse=calm?1:1+Math.sin(t*7)*.045;
    const rx=(king?KING.r*1.2:1.68)*pulse,ry=(king?KING.r*1.04:1.48)*pulse,cy=y+(king?.3:.24);
    c.globalAlpha=.84;c.strokeStyle=INK;c.lineWidth=king?.5:.38;
    c.beginPath();c.ellipse(x,cy,rx,ry,0,0,2*Math.PI);c.stroke();
    c.globalAlpha=.96;c.strokeStyle=king?YELLOW:color.light;c.lineWidth=king?.26:.2;
    c.beginPath();c.ellipse(x,cy,rx,ry,0,0,2*Math.PI);c.stroke();
    c.globalAlpha=1;
  }
}
