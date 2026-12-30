// Shapes, colours and hats. Everything is drawn with paths, so there is nothing to load.
import {N,COIN,SLIME,CHEST,GOLD} from './world.mjs';
import {sheet,stamp,recall,keep} from './stamp.mjs';

export const INK='#2b1b4d',PAPER='#fff8e6',YELLOW='#ffd23f',FONT='"Arial Rounded MT Bold","Nunito","Trebuchet MS","DejaVu Sans",system-ui,sans-serif';
export const mix=(a,b,u)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-u)+parseInt(b.slice(i,i+2),16)*u).toString(16).padStart(2,'0')).join('');
// Two neighbours in this list never look alike.
export const COLORS=[null,...('#ff4f79,#3f8cff,#2fc45c,#ff9626,#a25bff,#17bfae,#ff6fd0,#8bc926,#e2483d,#5661e8,#f2b705,#1fa3e0,#c93f9f,#4aa36a,#ff7d5c,#7d7bff,'+
  '#b5761f,#e0559a,#35b58c,#c65bff,#d99a1c,#4d79c9,#9aa32b,#ef6a86').split(',').map(main=>({main,dark:mix(main,INK,.42),light:mix(main,'#ffffff',.45),deep:mix(main,INK,.68)}))];
export const KINGLY={main:'#6d3fd1',dark:mix('#6d3fd1',INK,.45),light:mix('#6d3fd1','#ffffff',.45),deep:INK};

export function disc(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();}
export function poly(c,color,...p){
  c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fill();
}
export function slab(c,x,y,w,h,r,color){
  r=Math.min(r,w/2,h/2);
  c.fillStyle=color;c.beginPath();
  c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);
  c.closePath();c.fill();
}

// The border of all cells of the grid that hold `id`, as soft closed curves. The grid is N wide, and nobody
// owns its outermost cells. box: [left,top,right,bottom] with all of them inside.
const W=N+1,ways=new Int32Array(W*W*2).fill(-1),corners=[];
let xs=new Float64Array(4096),ys=new Float64Array(4096);
export function outline(grid,id,box){
  const [l,t,r,b]=box,path=new Path2D(),dots=[];
  const add=(from,to)=>{if(ways[from*2]<0){ways[from*2]=to;corners.push(from);}else ways[from*2+1]=to;};
  for(let y=t;y<=b;y++)for(let x=l,c=y*N+l;x<=r;x++,c++){
    if(grid[c]!==id)continue;
    const v=y*W+x,up=grid[c-N]===id,right=grid[c+1]===id,down=grid[c+N]===id,left=grid[c-1]===id;
    if(up&&right&&down&&left){
      // A few lighter bubbles in the slop, always at the same places.
      const h=x*73856093^y*19349663;
      if((h>>>3)%23===0)dots.push([x+.5,y+.5,.16+((x*31+y*17)%5)*.06]);
      continue;
    }
    if(!up)add(v,v+1);
    if(!right)add(v+1,v+W+1);
    if(!down)add(v+W+1,v+W);
    if(!left)add(v+W,v);
  }
  for(const start of corners){
    // Where two corners touch, two curves start.
    while(ways[start*2]>=0){
      let at=start,way=0,n=0;
      do{
        let to=ways[at*2];
        const other=ways[at*2+1];
        // Stay with the same cell: turn right.
        if(other>=0&&other-at===(way===1?W:way===W?-1:way===-1?-W:1)){to=other;ways[at*2+1]=-1;}
        else{ways[at*2]=other;ways[at*2+1]=-1;}
        way=to-at;
        if(n+2>xs.length){const x=xs,y=ys;xs=new Float64Array(n*2+4);ys=new Float64Array(n*2+4);xs.set(x);ys.set(y);}
        xs[n]=(at%W+to%W)/2;ys[n++]=(Math.floor(at/W)+Math.floor(to/W))/2;
        at=to;
      }while(at!==start);
      // Crumbs of a cell or two would shrink to nothing.
      for(let pass=n>10?0:2;pass<2;pass++)for(const p of [xs,ys]){
        const first=p[0];
        let before=p[n-1];
        for(let i=0;i<n;i++){const now=p[i];p[i]=(before+2*now+(i+1<n?p[i+1]:first))/4;before=now;}
      }
      xs[n]=xs[0];ys[n]=ys[0];
      path.moveTo((xs[0]+xs[1])/2,(ys[0]+ys[1])/2);
      // Straight stretches become one line, however long they are.
      let lineX=0,lineY=0,straight=false;
      for(let i=1;i<=n;i++){
        const j=i===n?1:i+1,x=xs[i],y=ys[i],X=(x+xs[j])/2,Y=(y+ys[j])/2;
        if((x-xs[i-1])*(ys[j]-y)===(y-ys[i-1])*(xs[j]-x)){straight=true;lineX=X;lineY=Y;continue;}
        if(straight){path.lineTo(lineX,lineY);straight=false;}
        path.quadraticCurveTo(x,y,X,Y);
      }
      if(straight)path.lineTo(lineX,lineY);
      path.closePath();
    }
  }
  corners.length=0;
  return {path,dots,box};
}

// Words are pictures, too: outlined letters are the slowest thing there is to draw.
let glass=1,ruler;
const widths=new Map(),font=size=>'900 '+size+'px '+FONT;
export const setGlass=ratio=>{glass=ratio;};
export function wide(words,size){
  const key=size+words;
  let w=widths.get(key);
  if(w===undefined){
    ruler??=sheet(1,1).getContext('2d');
    ruler.font=font(Math.round(size*10)/10);
    if(widths.size>500)widths.clear();
    widths.set(key,w=ruler.measureText(words).width);
  }
  return w;
}
// most: the widest it may get. grow: for words that swell or move, so that they need no new picture for it.
export function text(c,words,x,y,size,color=PAPER,align='left',edge=5,most=0,grow=0){
  size=Math.round(size*10)/10;
  const key=['T',words,size,color,edge,Math.round(most),glass].join('|');
  let s=recall(key);
  if(!s){
    let w=wide(words,size),fit=size;
    if(most&&w>most){fit=Math.round(size*most/w*10)/10;w=Math.min(most,wide(words,fit));}
    const pad=edge/2+fit*.15+2;
    s=keep(key,(w+2*pad)*glass,(fit*1.6+edge+2)*glass,g=>{
      const middle=g.canvas.height/2/glass,x=g.canvas.width/2/glass;
      g.setTransform(glass,0,0,glass,0,0);
      g.font=font(fit);g.textAlign='center';g.textBaseline='middle';
      if(edge){g.strokeStyle=INK;g.lineWidth=edge;g.strokeText(words,x,middle);}
      g.fillStyle=color;g.fillText(words,x,middle);
    },{w});
  }
  const {canvas,w}=s,wideNow=canvas.width/glass,high=canvas.height/glass,by=grow||1;
  let X=x+((align==='center'?0:align==='right'?-w/2:w/2)-wideNow/2)*by,Y=y-high/2*by;
  // Letters that stand still are sharpest on whole pixels.
  if(!grow){X=Math.round(X*glass)/glass;Y=Math.round(Y*glass)/glass;}
  c.drawImage(canvas,X,Y,wideNow*by,high*by);
}

function crown(c,y,s=1){
  c.save();c.translate(0,y);c.scale(s,s);
  poly(c,INK,-.72,.05,-.91,-.97,-.37,-.63,0,-1.2,.37,-.63,.91,-.97,.72,.05);
  poly(c,YELLOW,-.63,-.06,-.76,-.77,-.33,-.48,0,-1,.33,-.48,.76,-.77,.63,-.06);
  poly(c,'#fff686',-.76,-.77,-.33,-.48,0,-1,-.28,-.35,-.65,-.42);
  slab(c,-.78,-.31,1.56,.42,.13,INK);
  slab(c,-.69,-.22,1.38,.24,.06,'#fa9125');
  slab(c,-.69,-.22,1.38,.13,.06,'#ffeb53');
  for(const sign of [-1,0,1]){
    const x=sign*.83,y=sign?-.85:-1.1;
    disc(c,x,y,.135,.135,INK);disc(c,x,y,.078,.078,YELLOW);
    if(sign){disc(c,sign*.46,-.14,.11,.11,INK);disc(c,sign*.46,-.14,.068,.068,'#56efff');}
  }
  poly(c,INK,0,-.63,.29,-.27,0,.1,-.29,-.27);
  poly(c,'#fc3166',0,-.5,.18,-.27,0,-.04,-.18,-.27);
  disc(c,-.044,-.32,.055,.064,PAPER);
  c.restore();
}
// The same crown by way of a picture. scale: real pixels in one unit.
export function coronet(c,y,s,scale){
  c.save();c.translate(0,y);c.scale(s,s);
  stamp(c,'crown',scale*s,-1.1,-1.35,2.2,1.65,g=>crown(g,0));
  c.restore();
}
export function star(c,x,y,r){
  for(const [color,size] of [[INK,1],[YELLOW,.72]]){
    const points=[];
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,d=r*size*(i%2?.54:1);
      points.push(x+Math.sin(a)*d,y-Math.cos(a)*d);
    }
    poly(c,color,...points);
  }
}
// Each hat sits at the top of a blob with radius 1; y is up when negative.
export const HATS=[
  {name:'BARE',price:0,draw(){}},
  {name:'PARTY',price:30,draw(c){poly(c,INK,-.56,.1,0,-1.3,.56,.1);poly(c,'#ff6fd0',-.44,.02,0,-1.1,.44,.02);poly(c,YELLOW,-.31,-.3,.31,-.3,.2,-.58,-.2,-.58);disc(c,0,-1.2,.2,.2,PAPER);}},
  {name:'CONE',price:60,draw(c){slab(c,-.82,-.08,1.64,.28,.1,INK);poly(c,INK,-.55,0,-.16,-1.2,.16,-1.2,.55,0);slab(c,-.74,-.02,1.48,.16,.06,'#ff7b1c');poly(c,'#ff7b1c',-.45,0,-.1,-1.1,.1,-1.1,.45,0);poly(c,PAPER,-.34,-.32,-.23,-.66,.23,-.66,.34,-.32);}},
  {name:'CHEF',price:100,draw(c){disc(c,-.4,-.72,.5,.46,INK);disc(c,.4,-.72,.5,.46,INK);disc(c,0,-.94,.52,.48,INK);slab(c,-.6,-.66,1.2,.78,.1,INK);disc(c,-.4,-.72,.41,.37,'#ffffff');disc(c,.4,-.72,.41,.37,'#ffffff');disc(c,0,-.94,.43,.39,'#ffffff');slab(c,-.51,-.62,1.02,.66,.06,'#ffffff');slab(c,-.51,-.2,1.02,.24,.05,'#dcd6ee');}},
  {name:'SPROUT',price:150,draw(c){slab(c,-.09,-.74,.18,.84,.08,'#2a7d3c');c.save();c.translate(0,-.68);c.rotate(-.5);disc(c,-.42,0,.46,.25,INK);disc(c,-.42,0,.37,.17,'#5fdc5a');c.rotate(1);disc(c,.42,0,.46,.25,INK);disc(c,.42,0,.37,.17,'#8bf071');c.restore();}},
  {name:'TOP HAT',price:220,draw(c){slab(c,-1,-.14,2,.3,.14,INK);slab(c,-.62,-1.24,1.24,1.2,.12,INK);slab(c,-.53,-1.15,1.06,1.04,.08,'#4a3a7a');slab(c,-.53,-.42,1.06,.24,.02,'#ff4f79');}},
  {name:'VIKING',price:300,draw(c){poly(c,INK,-.55,-.02,-1.22,-.36,-1.3,-1.12,-.86,-.62,-.42,-.5);poly(c,INK,.55,-.02,1.22,-.36,1.3,-1.12,.86,-.62,.42,-.5);poly(c,PAPER,-.58,-.14,-1.12,-.42,-1.2,-.88,-.84,-.52,-.46,-.42);poly(c,PAPER,.58,-.14,1.12,-.42,1.2,-.88,.84,-.52,.46,-.42);disc(c,0,-.14,.74,.62,INK);disc(c,0,-.16,.64,.52,'#aab4cc');slab(c,-.74,-.14,1.48,.28,.1,INK);slab(c,-.66,-.08,1.32,.16,.06,'#d9a520');}},
  {name:'PROPELLER',animated:true,price:400,draw(c,t){disc(c,0,-.05,.7,.52,INK);disc(c,0,-.08,.61,.43,'#3f8cff');poly(c,YELLOW,-.2,.24,-.12,-.5,.12,-.5,.2,.24);slab(c,-.06,-.86,.12,.4,.04,INK);const w=.2+.62*Math.abs(Math.cos(t*14));disc(c,-w*.55,-.88,w*.6,.13,INK);disc(c,w*.55,-.88,w*.6,.13,'#ff4f79');}},
  {name:'PIRATE',price:550,draw(c){poly(c,INK,-1.08,.12,-.98,-.34,-.4,-.9,.4,-.9,.98,-.34,1.08,.12);poly(c,'#40315f',-.92,.02,-.84,-.28,-.34,-.78,.34,-.78,.84,-.28,.92,.02);disc(c,0,-.44,.22,.2,PAPER);disc(c,-.08,-.45,.06,.06,INK);disc(c,.08,-.45,.06,.06,INK);slab(c,-.12,-.3,.24,.13,.03,PAPER);slab(c,-.94,-.04,1.88,.1,.03,YELLOW);}},
  {name:'HALO',animated:true,price:700,draw(c,t){c.lineWidth=.32;c.strokeStyle=INK;const y=-.62+Math.sin(t*3)*.07;c.beginPath();c.ellipse(0,y,.66,.24,0,0,7);c.stroke();c.lineWidth=.17;c.strokeStyle='#fff07a';c.beginPath();c.ellipse(0,y,.66,.24,0,0,7);c.stroke();}},
  {name:'SHARK',price:900,draw(c){poly(c,INK,-.72,.2,-.3,-.62,.62,-1.26,.4,-.5,.72,.2);poly(c,'#7f96b8',-.54,.1,-.2,-.54,.42,-1,.28,-.46,.54,.1);poly(c,'#a9bdd8',-.54,.1,-.2,-.54,.42,-1,-.06,-.36,-.2,.1);}},
  {name:'UFO',animated:true,price:1200,draw(c,t){const y=-.72+Math.sin(t*4)*.08;disc(c,0,y-.2,.5,.46,INK);disc(c,0,y-.22,.4,.37,'#a8f0ff');disc(c,0,y,1.08,.36,INK);disc(c,0,y-.02,.98,.27,'#b9b4d6');for(let i=-1;i<2;i++)disc(c,i*.55,y+.03,.12,.09,(Math.floor(t*6)+i)%3?'#5fdc5a':YELLOW);}},
  {name:'DONUT',price:1600,draw(c){disc(c,0,-.24,1.02,.54,INK);disc(c,0,-.22,.93,.45,'#d9964a');disc(c,0,-.32,.86,.37,'#ff7fc4');disc(c,0,-.34,.3,.13,INK);for(let i=0;i<9;i++)slab(c,Math.cos(i*.7)*.58-.05,-.33+Math.sin(i*.7)*.23-.03,.13,.06,.02,['#ffffff',YELLOW,'#3f8cff'][i%3]);}},
  {name:'UNICORN',price:2500,draw(c){['#ff4f79','#ff9626',YELLOW,'#2fc45c','#3f8cff'].forEach((h,i)=>disc(c,-.82+i*.13,.5-i*.2,.3,.3,h));poly(c,INK,-.26,.12,.32,-1.62,.42,.12);poly(c,'#fff3b8',-.13,.05,.28,-1.36,.31,.05);poly(c,'#e6b93a',-.06,-.2,.3,-.36,.3,-.2,-.09,-.04);poly(c,'#e6b93a',.06,-.6,.29,-.74,.3,-.6,.02,-.46);}}
];

// Two small pictures shared by the whole crowd. The pupils move independently
// so a change of heading never makes a new picture.
function pupils(c){
  for(const x of [-.31,.31]){
    disc(c,x,0,.13,.15,INK);
    disc(c,x-.04,-.06,.045,.05,'#ffffff');
  }
}
function face(c,blink,open,dead,king,royal,dizzy=false){
  for(const x of [-.31,.31]){
    if(dead){
      c.lineWidth=.13;c.lineCap='round';c.strokeStyle=INK;c.beginPath();c.moveTo(x-.15,-.15);c.lineTo(x+.15,.15);c.moveTo(x+.15,-.15);c.lineTo(x-.15,.15);c.stroke();
    }else if(dizzy){
      const r=x<0?.33:.25;
      disc(c,x,0,r,r,INK);disc(c,x,0,r-.06,r-.06,'#ffffff');
      disc(c,x,0,r*.55,r*.55,INK);disc(c,x,0,r*.3,r*.3,'#ffffff');
      disc(c,x,0,.07,.07,INK);
    }else{
      disc(c,x,0,.29,blink?.06:.33,INK);
      if(!blink)disc(c,x,0,.23,.27,'#ffffff');
    }
  }
  if(dizzy){
    disc(c,0,.48,.22,.22,INK);disc(c,0,.51,.12,.12,'#ff84a4');
  }else if(king){
    disc(c,-.16,.43,.22,.1,INK);disc(c,.16,.43,.22,.1,INK);
    if(!royal){disc(c,0,.56,.18,.17,'#ff84a4');disc(c,0,.56,.11,.1,INK);}
  }else if(open){disc(c,0,.45,.2,.15,INK);disc(c,0,.51,.11,.07,'#ff7d8c');}
  else{c.lineWidth=.09;c.lineCap='round';c.strokeStyle=INK;c.beginPath();c.ellipse(0,.37,.16,.12,0,.35,Math.PI-.35);c.stroke();}
}

// One crown, the same size on the little blob as on the big King.
export const ROYAL_SCALE=1.9;
export function blob(c,{color,dir=1.2,t=0,go=1,hat=0,lead=false,king=false,royal=king,dizzy=false,hatHeight=royal?.16:1,mood='',scale=0}){
  const w=Math.sin(t*11)*.055*go,sx=1+w,top=-1.62*(1-w),lean=Math.cos(dir)*.16*go;
  const body=(g,fill)=>{
    c.fillStyle=fill;c.beginPath();
    c.moveTo(-sx-g,-.42);
    c.bezierCurveTo(-sx-g,-1.2,-.72+lean-g*.6,top-g,lean,top-g);
    c.bezierCurveTo(.72+lean+g*.6,top-g,sx+g,-1.2,sx+g,-.42);
    c.bezierCurveTo(sx+g,.2+g*.8,.62,.36+g,0,.36+g);
    c.bezierCurveTo(-.62,.36+g,-sx-g,.2+g*.8,-sx-g,-.42);
    c.closePath();c.fill();
  };
  body(.13,INK);body(0,color.dark);
  // The lit side.
  c.save();c.translate(0,-.14);c.scale(.95,.92);body(0,color.main);c.restore();
  c.save();c.translate(-.46+lean*.5,-1.04);c.rotate(-.5);disc(c,0,0,.15,.3,color.light);c.restore();
  disc(c,-.66,-.55,.09,.12,color.light);
  const ex=Math.cos(dir)*.3+lean*.5,ey=-.8+Math.sin(dir)*.2,px=Math.cos(dir)*.1,py=Math.sin(dir)*.1;
  const blink=!dizzy&&mood!=='dead'&&(t+(hat||0)*.7)%3.4<.12;
  c.save();c.translate(ex,ey);
  const open=mood==='yum'||mood==='brave';
  if(scale&&!king&&mood!=='dead'){
    stamp(c,'face'+(open?'open':'smile')+(blink?'blink':''),scale,-.64,-.36,1.28,1,g=>face(g,blink,open,false));
  }else face(c,blink,open,mood==='dead',king,royal,dizzy);
  if(!blink&&!dizzy&&mood!=='dead'){
    c.save();c.translate(px,py);
    if(scale)stamp(c,'pupils',scale,-.47,-.17,.94,.34,pupils);
    else pupils(c);
    c.restore();
    if(king)for(const s of [-1,1])poly(c,INK,s*.01,-.36,s*.31,-.3,s*.09,-.08);
  }
  c.restore();
  c.save();
  c.translate(lean,top+.17);c.rotate(lean*.6);
  if(!king){
    c.save();c.scale(1+(1-hatHeight)*.56,hatHeight);
    const style=HATS[hat];
    if(hat&&style&&scale&&!style.animated)stamp(c,'hat'+hat,scale,-1.34,-1.66,2.68,2.5,g=>style.draw(g));
    else style?.draw(c,t);
    c.restore();
    if(lead&&!royal)star(c,-.97,-.28,.47);
  }
  if(royal){
    const y=king?0:hat?-.35:-.07,s=king?1:ROYAL_SCALE;
    if(scale)coronet(c,y,s,scale);else crown(c,y,s);
  }
  c.restore();
}
// Things on the sand. The pictures hold still, so what moves is added here. scale: real pixels in one unit.
export function thing(c,kind,t,scale,night=false){
  if(kind===COIN)return stamp(c,'coin',scale,-.85,-.5,1.7,1.1,g=>still(g,kind));
  if(kind===CHEST){
    stamp(c,'chest',scale,-1.05,-1.3,2.1,1.75,g=>still(g,kind));
    const s=.5+.5*Math.sin(t*4);
    disc(c,.7,-1.3,.05+.1*s,.2+.16*s,'#ffffff');disc(c,.7,-1.3,.2+.16*s,.05+.1*s,'#ffffff');
    return;
  }
  const w=1+Math.sin(t*6)*.06;
  c.save();c.scale(w,1/w);
  stamp(c,'slime'+kind+(night?'n':''),scale,-1.1,-1.65,2.35,2.05,g=>still(g,kind,night));
  c.restore();
}
function still(c,kind,night=false){
  if(kind===COIN){
    for(const [x,y] of [[-.34,.08],[.36,.1],[0,-.12]]){disc(c,x,y+.1,.42,.33,INK);disc(c,x,y+.05,.34,.25,'#d9920f');disc(c,x,y-.03,.34,.25,YELLOW);disc(c,x-.06,y-.07,.14,.08,'#fff3b8');}
  }else if(kind===CHEST){
    slab(c,-.98,-1.24,1.96,1.6,.24,INK);
    slab(c,-.86,-.5,1.72,.74,.08,'#a3551f');slab(c,-.86,-1.12,1.72,.6,.22,'#cf7a30');
    slab(c,-.86,-.56,1.72,.13,0,INK);
    for(const x of [-.62,.42])slab(c,x,-1.12,.2,1.36,.03,YELLOW);
    slab(c,-.24,-.72,.48,.48,.1,INK);slab(c,-.16,-.64,.32,.32,.06,'#fff3b8');
  }else{
    const gold=kind===GOLD;
    for(const [g,fill] of [[.12,INK],[0,gold?YELLOW:'#7be04d']]){
      c.fillStyle=fill;c.beginPath();c.moveTo(-.72-g,.14+g);c.bezierCurveTo(-.8-g,-1.05-g,.8+g,-1.05-g,.72+g,.14+g);c.closePath();c.fill();
    }
    disc(c,-.3,-.42,.09,.15,gold?'#fff8d0':'#c8ffab');
    if(night){
      // Sleepy happy eyes and a cozy droopy nightcap!
      c.strokeStyle=INK;c.lineWidth=.1;c.lineCap='round';c.beginPath();
      c.moveTo(-.3,-.2);c.quadraticCurveTo(-.17,-.12,-.04,-.2);
      c.moveTo(.1,-.2);c.quadraticCurveTo(.23,-.12,.36,-.2);
      c.stroke();
      const cap=gold?'#6d3fd1':'#3f5ec9',stripe=gold?YELLOW:'#8cc4ff';
      const cone=(g,fill)=>{
        c.fillStyle=fill;c.beginPath();
        c.moveTo(-.56-g,-.68);c.quadraticCurveTo(-.15,-1.52-g,.48+g,-1.44-g);
        c.quadraticCurveTo(.92+g,-1.34-g,.96+g,-.88);c.quadraticCurveTo(.72,-.96,.52,-.68);
        c.closePath();c.fill();
      };
      cone(.11,INK);cone(0,cap);
      disc(c,.22,-1.16,.11,.11,stripe);disc(c,-.08,-1.02,.08,.08,stripe);
      slab(c,-.64,-.84,1.24,.28,.13,INK);slab(c,-.56,-.77,1.08,.15,.07,PAPER);
      disc(c,.95,-.86,.2,.2,INK);disc(c,.95,-.86,.13,.13,PAPER);
    }else{
      disc(c,-.17,-.2,.09,.13,INK);disc(c,.23,-.2,.09,.13,INK);
    }
  }
}
function mountain(c,lava,glow){
  const body=(g,fill,x=0,s=1)=>{
    c.fillStyle=fill;c.beginPath();c.moveTo(-1.4-g,.16);
    c.quadraticCurveTo(-.72-g,-.3,-.55-g,-1.5-g);c.lineTo(x+(.55+g)*s,-1.5-g);c.quadraticCurveTo(x+(.72+g)*s,-.3,x+(1.4+g)*s,.16);
    c.quadraticCurveTo(x,.62+g,-1.4-g,.16);c.closePath();c.fill();
  };
  body(.13,INK);body(0,'#70435c');body(0,'#a3647a',-.3,.72);
  disc(c,0,-1.5,.7,.25,INK);disc(c,0,-1.5,.56,.16,lava);disc(c,-.08,-1.53,.3,.07,glow);
  for(const [x,len] of [[-.4,.42],[-.08,.24],[.32,.56]]){slab(c,x-.03,-1.44,.24,len+.05,.12,INK);slab(c,x+.02,-1.46,.15,len,.08,lava);}
}
// A small volcano on 0,0, with its rim 1.5 above. rise: how far it is out of the ground. rage: 0 to 1.
export function volcano(c,{t=0,rise=1,rage=0,sad=false,color,scale=0}){
  const w=Math.sin(t*(5+rage*34))*(.02+rage*.025),lava=color?.main||'#ff7b1c',glow=color?.light||YELLOW;
  c.save();c.scale(1+w+(1-Math.min(1,rise))*.15,Math.max(.02,rise-w));
  if(scale&&!color)stamp(c,'mountain',scale,-1.6,-1.8,3.2,2.4,g=>mountain(g,lava,glow));
  else mountain(c,lava,glow);
  // It would like to be looped.
  for(const s of [-1,1]){
    const x=s*.3,y=-.62;
    disc(c,x,y,.2,.23,INK);disc(c,x,y,.15,.18,'#ffffff');disc(c,x+Math.sin(t*1.3)*.04,y+(sad?.07:-.02),.08,.1,INK);
    if(rage>.3||sad){const up=sad?-1:1;c.lineWidth=.1;c.lineCap='round';c.strokeStyle=INK;c.beginPath();c.moveTo(x-.16,y-.25+s*up*.07);c.lineTo(x+.16,y-.25-s*up*.07);c.stroke();}
  }
  if(sad){c.lineWidth=.09;c.lineCap='round';c.strokeStyle=INK;c.beginPath();c.ellipse(0,-.08,.16,.1,0,Math.PI+.3,2*Math.PI-.3);c.stroke();}
  else{disc(c,0,-.2,.13+rage*.08,.09+rage*.05,INK);disc(c,0,-.17,.07+rage*.05,.04+rage*.02,lava);}
  c.restore();
}
// The ground just before it comes. high: 0 to 1.
export function heap(c,high){
  const h=.25+.45*high;
  for(const [g,fill] of [[.12,INK],[0,'#70435c']]){c.fillStyle=fill;c.beginPath();c.moveTo(-1.1-g,.1);c.bezierCurveTo(-.7,-h*1.3-g,.7,-h*1.3-g,1.1+g,.1);c.quadraticCurveTo(0,.5+g,-1.1-g,.1);c.closePath();c.fill();}
  disc(c,0,-h*.86,.4,.12,INK);disc(c,0,-h*.86,.28,.07,'#ff7b1c');
  for(const [x,y,r] of [[-.62,.12,.16],[.5,.16,.2],[-.1,.24,.13]]){disc(c,x,y,r+.07,r*.8+.07,INK);disc(c,x,y,r,r*.8,'#a3647a');}
}
// A column of puffs that starts at 0,0 and drifts up.
export function smoke(c,t,n,high,color='#6f6385'){
  for(let i=0;i<n;i++){
    const u=(t*.45+i/n)%1,x=Math.sin(i*2.4+t*.8)*.5*u,r=.2+.5*u;
    c.globalAlpha=(1-u)*.8;disc(c,x,-u*high,r,r*.9,color);
    c.globalAlpha=(1-u)*.6;disc(c,x-r*.22,-u*high-r*.25,r*.6,r*.5,PAPER);
  }
  c.globalAlpha=1;
}
export {crown};
