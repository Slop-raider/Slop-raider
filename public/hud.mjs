// Everything on the glass. Draws the menus and tells the page where its buttons are.
import {MID,RADIUS,VOTE,KING,HZ,COIN,N,ARTIST} from './world.mjs';
import {COLORS,HATS,INK,PAPER,YELLOW,blob,thing,coronet,star,disc,poly,slab,volcano,text,wide} from './look.mjs';
import {Plate,stamp} from './stamp.mjs';
import {waddle,mumState} from './ducks.mjs';
import {ghost,secondsLeft} from './ghosts.mjs';
import {house} from './crab.mjs';
import {cannonIcon} from './cannon.mjs';
import {artist,easel,mouseIcon,paw,thread} from './artist.mjs';
import {raccoonIcon} from './raccoon.mjs';
import {ballIcon} from './ball.mjs';
import {bow} from './knot.mjs';
import {SKY,nightMood,skyIcon} from './night.mjs';
import {bottle} from './bottle.mjs';
import {empty,letter,news,pen} from './post.mjs';
import {SHAPES} from './shapes.mjs';
import {drawContourShape,drawBestDrawingCard} from './sketch.mjs';

export const pct=n=>(n>=10?n.toFixed(0):n.toFixed(1))+'%';
export const DARES=[
  {id:'cut',goal:3,words:'Splat 3 rivals'},{id:'chest',goal:4,words:'Loop 4 treasure chests'},{id:'share',goal:8,words:'Own 8% of the island'},
  {id:'slime',goal:15,words:'Loop 15 slimes'},{id:'loop',goal:1,words:'Swallow a rival whole'},{id:'king',goal:1,words:'Loop the Slop King'},{id:'coin',goal:40,words:'Loop 40 coin piles'}];
export const PRIZE=80;
// The map and the direction marker share just two volcano poses.
function ventIcon(c,scale,rise=1){
  stamp(c,'vent'+rise,scale,-1.6,-1.8,3.2,2.4,g=>volcano(g,{rise}));
}
export const causes={cut:n=>n+' cut your tail',loop:n=>n+' looped you whole',ball:n=>n+'\'s beach ball rolled over your tail',land:n=>n+' took all your land',king:()=>'The Slop King stepped on your tail',mum:n=>n?n+'\'s giant duck stomped your tail':'A giant duck stomped your tail',left:()=>'You left the island',knot:n=>n?n+' cut your partner\'s tail':'Your partner\'s tail was cut',away:()=>'You fell asleep'};

export class Hud{
  buttons=[];faces=new Map();board=new Plate();chart=new Plate();charted='';chartAt=0;
  button(id,label,x,y,w,h,{color='#ff4f79',size=h*.42,icon,off=false}={}){
    const {ui}=this,down=ui.down===id&&!off?3:0,hot=ui.hover===id&&!off;
    let plate=this.faces.get(id);
    if(!plate)this.faces.set(id,plate=new Plate());
    this.buttons.push({id,label,x,y,w,h,off});
    this.on(plate,[label,color,size,down,hot,off].join('|'),x-5,y-5,w+10,h+14,()=>this.key(label,x,y,w,h,color,size,icon,off,down,hot));
  }
  // Paints on a plate, but only if there is something new to see.
  on(plate,key,x,y,w,h,paint){
    const {c}=this;
    plate.show(c,key,x,y,w,h,this.ui.r,g=>{this.c=g;try{paint();}finally{this.c=c;}});
  }
  key(label,x,y,w,h,color,size,icon,off,down,hot){
    const {c}=this;
    slab(c,x-3,y-3,w+6,h+10,18,INK);
    slab(c,x,y+4,w,h,15,off?'#6c6285':this.shade(color));
    slab(c,x,y+down,w,h-1,15,off?'#8b82a3':color);
    if(hot){c.globalAlpha=.18;slab(c,x,y+down,w,h-1,15,'#ffffff');c.globalAlpha=1;}
    c.globalAlpha=.28;slab(c,x+8,y+5+down,w-16,h*.2,6,'#ffffff');c.globalAlpha=1;
    if(icon)icon(x+w/2,y+h/2+down);
    else text(c,label,x+w/2,y+h/2+1+down,size,PAPER,'center',5,w-18);
  }
  shade(color){return {'#ff4f79':'#b92f58','#3f8cff':'#2a5cb4','#2fc45c':'#1f8745','#7d58d8':'#52359b','#ff9626':'#b86314'}[color]||'#52359b';}
  panel(x,y,w,h){const {c}=this;c.globalAlpha=.88;slab(c,x,y,w,h,20,INK);c.globalAlpha=1;}
  figure(x,y,s,o){const {c,ui}=this;c.setTransform(s*ui.r,0,0,s*ui.r,x*ui.r,y*ui.r);blob(c,{t:ui.t,scale:s*ui.r,...o});this.flat();}
  item(x,y,s,kind){const {c,ui}=this;c.setTransform(s*ui.r,0,0,s*ui.r,x*ui.r,y*ui.r);thing(c,kind,ui.t,s*ui.r);this.flat();}
  chick(x,y,size,pose){
    const {c}=this;
    c.save();c.translate(x,y);waddle(c,{size,...pose},size*this.ui.r);c.restore();
  }
  flat(){this.c.setTransform(this.ui.r,0,0,this.ui.r,0,0);}
  money(x,y,n,size=18,align='left'){
    const {c}=this,words=String(n);
    const all=wide(words,size)+size*1.35,l=align==='center'?x-all/2:align==='right'?x-all:x;
    this.item(l+size*.5,y+size*.08,size*.56,COIN);
    text(c,words,l+size*1.35,y,size,YELLOW,'left',4);
  }
  speaker(x,y){
    const {c,ui}=this;
    poly(c,PAPER,x-10,y-4,x-5,y-4,x+1,y-10,x+1,y+10,x-5,y+4,x-10,y+4);
    c.strokeStyle=PAPER;c.lineWidth=2.6;c.lineCap='round';c.beginPath();
    if(ui.mute){c.moveTo(x+6,y-5);c.lineTo(x+13,y+5);c.moveTo(x+13,y-5);c.lineTo(x+6,y+5);}
    else{c.ellipse(x+2,y,5,5,0,-.9,.9);c.moveTo(x+7.5,y-7);c.ellipse(x+2,y,10,10,0,-.9,.9);}
    c.stroke();
  }
  draw(c,ui){
    this.c=c;this.ui=ui;this.buttons=[];
    c.globalAlpha=1;this.flat();
    this[ui.mode==='join'?'title':ui.mode]();
    if(ui.toast&&ui.t<ui.toastEnd){
      const a=Math.min(1,(ui.toastEnd-ui.t)*3,(ui.t-ui.toastAt)*8),y=ui.mode==='play'?(ui.w<700?this.toastY:44):26;
      c.globalAlpha=Math.max(0,a);
      const room=ui.mode==='play'&&ui.w>=700?ui.w-480:ui.w-30;
      text(c,ui.toast,ui.w/2,y+(1-a)*-10,ui.w<700?18:26,ui.toastColor||PAPER,'center',7,room);
      c.globalAlpha=1;
    }
  }
  // Two strangers on the same postcard. They meet, tie a bow, and the first one home closes it for both.
  together(x,y,w,h){
    const {c,ui}=this,s=Math.min(w/340,h/150),scale=s*ui.r,{calm}=ui.view;
    const t=ui.t%8,A=COLORS[ui.color],b=ui.color%6+1,B=COLORS[b],met=t>=2.6,done=t>=6.2;
    c.save();c.translate(x+w/2-170*s,y+h/2-75*s);c.scale(s,s);
    this.postcard(scale);
    const land=(x,y,r,d,color)=>{
      disc(c,x,y+4,r,d,color.dark);disc(c,x,y,r,d,color.main);disc(c,x-r*.44,y-d*.32,r*.15,d*.13,color.light);
    };
    // Along the top to the middle, down side by side, and along the bottom to the land of the other one.
    const arc=(from,to)=>Array.from({length:25},(_,i)=>{const a=from+(to-from)*i/24;return [170+112*Math.cos(a),88-31*Math.sin(a)];});
    const down=x=>Array.from({length:14},(_,i)=>[x,57+i*4.6]);
    const out=[arc(Math.PI,Math.PI/2),arc(0,Math.PI/2)],back=[[...down(163),...arc(Math.PI*1.5,Math.PI*2)],[...down(177),...arc(Math.PI*1.5,Math.PI)]];
    if(done)for(const [dy,shade] of [[4,'dark'],[0,'main']])for(let i=0;i<4;i++){
      // What is nearer to your own stretch of tail: the top on your side, the bottom on the other.
      c.fillStyle=(i%2?B:A)[shade];c.beginPath();c.moveTo(170,88+dy);c.ellipse(170,88+dy,116,36,0,Math.PI*(1+i/2),Math.PI*(1.5+i/2));c.closePath();c.fill();
    }
    land(52,88,25,18,A);land(288,88,25,18,B);
    const u=Math.min(1,t/2.6),v=Math.max(0,Math.min(1,(t-3)/3.2)),heads=[];
    [A,B].forEach((color,i)=>{
      const line=out[i].slice(0,Math.max(2,Math.ceil(u*25))),more=v?back[i].slice(0,Math.ceil(v*(i?33:39))):[];
      heads.push(more.at(-1)||line.at(-1));
      if(done)return;
      for(const [col,dy] of [[color.dark,3],[color.main,0]]){
        c.strokeStyle=col;c.lineWidth=9;
        for(const part of [line,more])if(part.length>1){c.beginPath();for(const [X,Y] of part)c.lineTo(X,Y+dy);c.stroke();}
      }
    });
    if(met&&!done){c.save();c.translate(170,55);const p=calm?1:1+.35*Math.exp(-(t-2.6)*4)*Math.cos((t-2.6)*20);c.scale(15*p,15);bow(c,ui.color,b,15*scale);c.restore();}
    if(done)for(let i=0;i<3;i++)for(const f of [-1,1]){
      const clap=calm?0:Math.max(0,Math.sin((t-6.2)*9));
      this.chickOn(170+f*(11-clap*2),72+i*17-clap*4,18,{face:-f,cheer:true,step:0},18*scale);
    }
    [[A,ui.hat],[B,3]].forEach(([color,hat],i)=>{
      const [X,Y]=heads[i],f=i?-1:1;
      // Nose to nose, not on top of each other.
      const gap=met?9*(1-Math.min(1,Math.max(0,v*39-12)/6)):Math.max(0,u-.8)*45;
      c.save();c.translate(X-f*gap,Y+4);c.scale(15,15);
      blob(c,{t,scale:15*scale,color,dir:f>0?.3:2.8,hat,mood:done?'yum':'brave'});c.restore();
    });
    c.restore();
    text(c,done?'ONE LOOP, HALF EACH!':met?'2. REACH EACH OTHER\'S LAND':'1. BOTH OUT? MEET NOSE TO NOSE',x+w/2,y+h/2+63*s,15*s,YELLOW,'center',0,320*s);
  }
  chickOn(x,y,size,pose,scale){const {c}=this;c.save();c.translate(x,y);waddle(c,{size,...pose},scale);c.restore();}
  // The empty beach both lessons are drawn on.
  postcard(scale){
    stamp(this.c,'postcard',scale,-6,-6,352,164,g=>{
      slab(g,-4,-4,348,159,20,INK);
      slab(g,0,0,340,150,16,'#ffe6ad');g.clip();
      g.fillStyle='#ffbc93';g.fillRect(0,0,340,50);
      disc(g,251,33,23,23,'#fff797');
      for(const [x,y] of [[15,14],[175,19],[285,9]]){
        disc(g,x+14,y+3,10,7,PAPER);slab(g,x,y,39,7,3,PAPER);
      }
      g.fillStyle='#289ccf';g.fillRect(0,33,340,21);
      g.fillStyle='#3bd8dc';g.fillRect(0,44,340,10);
      for(let j=0;j<10;j++){
        disc(g,j*38,54+j%3,23,7,PAPER);
        disc(g,j*38,51+j%3,23,7,'#3bd8dc');
        slab(g,j*38+6,37+j%3*3,14,2,1,PAPER);
        for(let i=0;i<4;i++)disc(g,j*35+i*6,67+(i*19+j*37)%52,3,1.5,'#f3c886');
      }
      g.fillStyle=INK;g.fillRect(0,125,340,26);
    });
  }
  // Two loops on a miniature beach. The second one appears on the easel as it grows.
  lesson(x,y,w,h){
    const {c,ui}=this,s=Math.min(w/340,h/150),scale=s*ui.r;
    const t=ui.t%8,second=t>=3.3,done=t>=6.5,color=COLORS[ui.color];
    c.save();c.translate(x+w/2-170*s,y+h/2-75*s);c.scale(s,s);
    this.postcard(scale);
    const land=(x,y,r,d)=>{
      disc(c,x,y+4,r,d,color.dark);disc(c,x,y,r,d,color.main);
      disc(c,x-r*.44,y-d*.32,r*.15,d*.13,color.light);
    };
    land(162,86,20,15);
    if(second)land(93,86,73,32);
    if(done){land(196,86,37,25);land(286,86,20,14);paw(c,286,84,12);}
    const u=second?Math.min(1,(t-3.3)/3.2):t/3.3;
    const line=[],cx=second?196:93,rx=second?-34:69,ry=second?25:32;
    for(let i=0;i<=48;i++){
      const a=i/48*u*2*Math.PI;
      line.push(cx+rx*Math.cos(a),86-ry*Math.sin(a));
    }
    const px=line.at(-2),py=line.at(-1);
    if(!done){
      if(second)thread(c,px,py,286,86,9,color.light,ui.view.calm?0:t*3%1);
      else for(let j=0;j<20;j++){
        const a=j/20*Math.PI*2;
        disc(c,cx+rx*Math.cos(a),86-ry*Math.sin(a),2.6,2.6,PAPER);
      }
      for(const [col,dy] of [[color.dark,3],[color.main,0]]){
        c.beginPath();c.strokeStyle=col;c.lineWidth=10;
        for(let i=0;i<line.length;i+=2)c.lineTo(line[i],line[i+1]+dy);
        c.stroke();
      }
    }
    c.save();c.translate(77,89);c.scale(.88,.88);artist(c,.88*scale,ui.view.calm?0:t,second?ui.color:0,ui.view.calm?1:t-3.3);c.restore();
    if(!done){
      c.save();c.translate(286,92);easel(c,scale,second?line:[],ui.color);c.restore();
      if(!second){
        c.save();c.translate(216,68);c.scale(16,16);thing(c,COIN,t,16*scale);c.restore();
      }
    }
    c.save();c.translate(px,py+4);c.scale(16,16);
    blob(c,{t,scale:16*scale,color,dir:second?.4:1.5,hat:ui.hat,mood:done?'yum':'brave'});c.restore();
    c.restore();
    text(c,done?'TWO HOMES!':second?'2. CLOSE ANOTHER LOOP IN 8s':'1. LOOP THE MOUSE',x+w/2,y+h/2+63*s,15*s,YELLOW,'center',0,320*s);
  }
  title(){
    const {c,ui}=this,{w,h}=ui,low=h<560,s=Math.min(1,w/430,h/(low?470:760)),m=w/2;
    c.globalAlpha=.34;c.fillStyle=INK;c.fillRect(0,0,w,h);c.globalAlpha=1;
    const side=low&&w>640; // A phone on its side: two columns.
    const mx=side?w*.3:m;
    let y=side?h*.2:h/2-316*s;
    const bob=Math.sin(ui.t*2)*3*s;
    text(c,'SLOP',mx,y+34*s+bob,82*s,'#ff6f93','center',18*s);
    for(const face of [-1,1]){
      const step=ui.view.calm?0:Math.sin(ui.t*6+face);
      this.chick(mx-face*158*s,y+(42-Math.abs(step)*4)*s,54*s,{face,step,bucket:face===-1,open:step>.8});
    }
    text(c,'RAIDER',mx,y+104*s-bob,70*s,YELLOW,'center',18*s);
    // The two lessons take turns.
    const pair=ui.t%16<8;
    text(c,ui.news?'NEWS FROM THE SEA!':pair?'TIE TAILS WITH A STRANGER!':'PAINT A SECOND HOME!',mx,y+160*s,18*s,PAPER,'center',6*s,360*s);
    y+=186*s;
    // Unless the ducklings have something to tell.
    const card=ui.news?(...a)=>news(this,...a):(...a)=>this[pair?'together':'lesson'](...a);
    if(side){card(mx-170*s,y,340*s,Math.min(150*s,h-y-14));y=h/2-150*s;}
    else{card(m-170*s,y,340*s,150*s);y+=172*s;}
    const bx=side?w*.73:m,wide=300*s;
    const busy=ui.mode==='join';
    this.button('start',busy?'JOINING...':'PLAY',bx-wide/2,y,wide,76*s,{color:'#2fc45c',size:40*s,off:busy});
    y+=96*s;
    const found=Object.keys(ui.book||{}).length;
    const fourth=(wide-24*s)/4;
    this.button('hats','HATS',bx-wide/2,y,fourth,48*s,{color:'#7d58d8',size:16*s});
    this.button('book',found?'BOOK '+found:'BOOK',bx-wide/2+fourth+8*s,y,fourth,48*s,{color:'#ff9626',size:15*s});
    this.button('invite','INVITE',bx-wide/2+2*(fourth+8*s),y,fourth,48*s,{color:'#3f8cff',size:15*s});
    this.button('sound',ui.mute?'Sound on':'Sound off',bx-wide/2+3*(fourth+8*s),y,fourth,48*s,{color:'#7d58d8',icon:(x,y)=>this.speaker(x,y)});
    y+=78*s;
    this.money(bx,y,ui.wallet,20*s,'center');
    y+=20*s;
    this.dare(bx-wide/2,y,wide,s);
    y+=70*s;
    const best=ui.island.best;
    if(w>1000&&best.length){
      const x=w-262,top=h/2-110;
      this.panel(x,top,230,58+best.length*30);
      text(c,'TODAY\'S BEST',x+115,top+26,18,YELLOW,'center',0);
      best.forEach(([name,n],i)=>{text(c,i+1+'. '+name,x+18,top+58+i*30,15,PAPER,'left',0,140);text(c,pct(n),x+212,top+58+i*30,15,PAPER,'right',0);});
    }else if(!side&&best.length&&y<h-8)text(c,'TODAY\'S BEST: '+best[0][0]+' '+pct(best[0][1]),m,y+4*s,14*s,PAPER,'center',5,w-24);
  }
  dare(x,y,w,s){
    const {c,ui}=this,d=ui.dare,done=d.count>=d.goal;
    this.panel(x,y,w,54*s);
    text(c,done?'DARE DONE! NEW ONE TOMORROW':'TODAY\'S DARE: +'+PRIZE+' COINS',x+w/2,y+16*s,12*s,done?'#8bf071':YELLOW,'center',0,w-20);
    text(c,d.words+(d.goal>1?'  '+Math.floor(d.count)+'/'+d.goal:''),x+w/2,y+37*s,16*s,PAPER,'center',0,w-20);
  }
  play(){
    const {c,ui}=this,{w,h,island}=ui,small=w<700,me=island.players.get(island.you);
    // My share, and what it is good for.
    const mine=island.percent(island.you),lx=small?12:20,ly=small?12:18,bw=small?142:210;
    text(c,pct(mine),lx,ly+(small?20:28),small?36:52,COLORS[island.you]?.light||PAPER,'left',8);
    let words='LOOP THE KING FOR AN IDEA',part=0;
    if(!ui.voted){words=(ui.guest?'GOAL: ':'VOTE AT ')+VOTE+'%';part=Math.min(1,Math.max(mine,ui.peak)/VOTE);}else part=ui.loopedKing?1:0;
    if(ui.loopedKing&&ui.voted)words='KING LOOPED!';
    const by=ly+(small?44:62);
    slab(c,lx-2,by-2,bw+4,small?18:22,9,INK);
    if(part>.04)slab(c,lx,by,bw*part,small?14:18,7,ui.voted?YELLOW:'#2fc45c');
    text(c,words,lx+bw/2,by+(small?7.5:9.5),small?10:12,PAPER,'center',3,bw-10);
    this.money(lx,by+(small?32:40),island.run.c,small?16:20);
    const wearer=island.players.get(island.crown);
    let slot=0;
    const badgeY=()=>by+(small?60:77)+slot++*(small?27:39),badgeS=small?.69:1;
    const mood=nightMood(island.night,island.show+3);
    if(mood.phase!=='day'){
      const y=badgeY(),secs=Math.max(1,Math.ceil(mood.left));
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,0);c.scale(13,13);skyIcon(c,mood.phase,13*ui.r*badgeS);c.restore();
      const label=mood.phase==='sunset'?'SUNSET!':mood.phase==='night'?'NIGHT':'SUNRISE!';
      const col=mood.phase==='sunset'?'#ffb35c':mood.phase==='night'?'#9cc4ff':YELLOW;
      text(c,label,43,0,16,col,'left',0,115);
      if(mood.phase!=='dawn')text(c,secs+'s',193,0,16,secs<=5?'#ffaa55':PAPER,'right',0);
      c.restore();
    }
    const myFlies=me?me.flags>>7&31:0;
    if(myFlies>0){
      const y=badgeY();
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,0);c.scale(14,14);skyIcon(c,'fly',14*ui.r*badgeS);c.restore();
      text(c,myFlies+(myFlies===1?' FIREFLY':' FIREFLIES'),42,0,14,'#d8ff66','left',0,96);
      text(c,'LOOP!',194,0,13,YELLOW,'right',0);
      c.restore();
    }
    if(wearer){
      const seconds=Math.max(0,Math.ceil((island.kingAt-island.n)/HZ)),y=badgeY();
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,0);coronet(c,9,16,ui.r*badgeS);c.restore();
      text(c,wearer===me?'GUARD IT!':'SPLAT +'+KING.bounty,43,0,16,YELLOW,'left',0,107);
      text(c,seconds+'s',193,0,16,seconds<=5?'#ff8ba6':PAPER,'right',0);
      c.restore();
    }
    // Somebody's ghost is behind me. Home is where it hurts.
    const boo=me&&island.haunter(me.id);
    if(boo){
      const y=badgeY(),left=secondsLeft(boo,island.show+3);
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,5);c.scale(12,12);ghost(c,{color:boo.by,boo:true},12*ui.r*badgeS);c.restore();
      text(c,me.flags&1?'SAFE OUT HERE':'LEAVE HOME!',43,0,16,me.flags&1?'#8bf071':'#ff9db1','left',0,112);
      text(c,left+'s',193,0,16,PAPER,'right',0);
      c.restore();
    }
    if(me&&me.flags&4096){
      const y=badgeY();
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,1);c.rotate(.25);c.scale(12,12);bottle(c,true,12*ui.r*badgeS);c.restore();
      text(c,'BRING IT HOME!',43,0,16,'#a8f0ff','left',0,152);
      c.restore();
    }
    // Tied to somebody. Whoever gets to the land of the other one first wins it for both.
    const pal=me&&island.mate(me.id);
    if(pal){
      const y=badgeY();
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(23,1);c.scale(13,13);bow(c,me.id,pal.id,13*ui.r*badgeS);c.restore();
      text(c,'TO THEIR LAND!',44,0,16,COLORS[pal.id].light,'left',0,152);
      c.restore();
    }
    // Wearing a crab house as one-hit armor!
    const myHouse=me&&((me.flags>>4)&3);
    if(myHouse){
      const info=island.houses.get(me.id),seconds=info?Math.max(0,Math.ceil((info.until-island.n)/HZ)):0;
      const wob=!!(me.flags&64)||(seconds>0&&seconds<=5),y=badgeY();
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,9);c.scale(10,10);house(c,myHouse,10*ui.r*badgeS);c.restore();
      text(c,wob?'WOBBLING!':'HOUSE ARMOR',43,0,16,wob?'#ff9ec2':'#8bf2e8','left',0,102);
      if(info)text(c,seconds+'s',193,0,16,wob?'#ff8ba6':PAPER,'right',0);
      c.restore();
    }
    // Raccoon heist badge when you hired it or it is bolting away with your land!
    const rc=island.raccoon;
    if(me&&rc&&rc.state>=1&&(rc.by===me.id||rc.to===me.id&&rc.state===3)){
      const y=badgeY(),mineHeist=rc.by===me.id;
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,1);c.scale(14,14);raccoonIcon(c,14*ui.r*badgeS);c.restore();
      const label=mineHeist?(rc.state===3?'COMING HOME!':rc.bandit?'ROBBING #2!':'ROBBING #1!'):'CHASE IT!';
      text(c,label,43,0,16,mineHeist?YELLOW:'#ff9db1','left',0,150);
      c.restore();
    }
    // The beach ball is up. Whose is it, and for how long?
    const ball=island.ball,ballAt=island.bouncing(island.show+3);
    if(me&&ball?.to){
      const y=badgeY(),own=ball.by===me.id,seconds=Math.max(0,Math.ceil((ball.until-island.n)/HZ));
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      slab(c,0,-17,205,34,13,INK);
      c.save();c.translate(22,0);c.scale(13,13);ballIcon(c,ball.by,13*ui.r*badgeS);c.restore();
      text(c,own?'YOUR BALL!':'HEAD THE BALL!',43,0,16,own?YELLOW:COLORS[ball.by]?.light||PAPER,'left',0,122);
      text(c,seconds+'s',193,0,16,seconds<=2?'#ff8ba6':PAPER,'right',0);
      c.restore();
    }
    // A copy on the HUD lets everybody watch even when both ends are off screen.
    const art=island.artist,sig=island.signature,spot=art?.canvas||art;
    const painter=island.players.get(art?.by),paintId=art?.thief||art?.by;
    if(art||sig&&sig.until-island.n>ARTIST.signature-3*HZ){
      const y=badgeY(),seconds=art?Math.ceil((art.until-island.n)/HZ):0;
      const col=COLORS[paintId||sig?.by];
      c.save();c.translate(lx,y);c.scale(badgeS,badgeS);
      if(art&&!painter){
        slab(c,0,-17,205,34,13,INK);
        c.save();c.translate(21,0);c.scale(15,15);mouseIcon(c,15*badgeS*ui.r);c.restore();
        text(c,'LOOP THE ARTIST',42,0,15,YELLOW,'left',0,150);
      }else{
        slot++;
        slab(c,0,-17,205,69,14,INK);
        if(art){
          c.save();c.translate(37,39);c.scale(.93,.93);easel(c,ui.r*badgeS,art.line,paintId);c.restore();
          const label=art.thief?art.thief===me?.id?'STOLEN BY YOU':'STOLEN!':painter===me?'CLOSE A LOOP':'LOOP TO STEAL';
          text(c,label,75,4,14,col.light,'left',0,121);
          text(c,seconds+'s',193,29,17,seconds<=2?'#ff8ba6':PAPER,'right',0);
          slab(c,75,25,82,8,4,'#61507c');
          slab(c,75,25,82*Math.min(1,Math.max(0,(art.until-island.n)/ARTIST.paint)),8,4,col.main);
        }else{
          const {cells}=sig;
          let l=N,t=N,r=0,b=0;
          for(let i=0;i<cells.length;i+=2){
            const x=cells[i]%N,y=Math.floor(cells[i]/N);
            l=Math.min(l,x);r=Math.max(r,x+cells[i+1]);t=Math.min(t,y);b=Math.max(b,y+1);
          }
          const s=Math.min(54/(r-l),50/(b-t));
          c.fillStyle=col.main;c.beginPath();
          for(let i=0;i<cells.length;i+=2)c.rect(36+(cells[i]%N-(l+r)/2)*s,17+(Math.floor(cells[i]/N)-(t+b)/2)*s,cells[i+1]*s,s);
          c.fill();paw(c,40,20,12);
          text(c,'SECOND HOME',75,5,14,YELLOW,'left',0,121);
          text(c,sig.by===me?.id?'YOURS!':island.players.get(sig.by)?.name||'',75,28,16,col.light,'left',0,121);
        }
      }
      c.restore();
    }
    this.toastY=148+Math.max(0,slot-1)*27; // Multiple signs on the left: messages move down on a phone.
    // Who is ahead.
    const table=ui.table,rows=table.slice(0,small?4:6),at=table.indexOf(me);
    if(at>=rows.length)rows[rows.length-1]=me;
    const rh=small?19:25,rw=small?146:214,rx=w-rw-(small?8:16),ry=small?8:14;
    const places=rows.map(p=>table.indexOf(p)+1),shares=rows.map(p=>pct(island.percent(p.id)));
    this.on(this.board,rows.map((p,i)=>[p.id,p.name,p.bot,p===me,p===wearer,places[i],shares[i]].join()).join('|'),rx,ry,rw,rows.length*rh+12,()=>{
      const {c}=this;
      this.panel(rx,ry,rw,rows.length*rh+12);
      rows.forEach((p,i)=>{
        const y=ry+6+rh*(i+.5),own=p===me,fs=small?11.5:14.5;
        if(own){c.globalAlpha=.24;slab(c,rx+4,y-rh/2+1,rw-8,rh-2,7,'#ffffff');c.globalAlpha=1;}
        const place=places[i];
        if(place===1)star(c,rx+rh*.62,y,rh*.51);
        else text(c,String(place),rx+rh*.62,y,fs,PAPER,'center',0);
        if(p===wearer){c.save();c.translate(rx+rh*1.42,y);coronet(c,rh*.24,rh*.44,ui.r);c.restore();}
        else disc(c,rx+rh*1.42,y,rh*.24,rh*.24,COLORS[p.id].main);
        text(c,own?'YOU':p.name,rx+rh*1.95,y,fs,own?YELLOW:PAPER,'left',0,rw-rh*1.95-(small?50:66)-(p.bot?small?20:26:0));
        if(p.bot)text(c,'BOT',rx+rw-(small?48:62),y,small?7.5:9,'#a89bc9','right',0);
        text(c,shares[i],rx+rw-10,y,fs,PAPER,'right',0);
      });
    });
    // The whole island.
    const mr=small?42:72,x0=w-mr-(small?12:20),y0=h-mr*.86-(small?14:20),k=mr/RADIUS;
    // Land changes hands all the time. A few times a second is often enough on something this small.
    const {view}=ui,due=view.era+':'+view.seen+':'+mood.step;
    if(due!==this.charted&&(ui.t-this.chartAt>.35||!this.charted.startsWith(view.era+':')||!this.charted.endsWith(':'+mood.step))){this.charted=due;this.chartAt=ui.t;}
    this.on(this.chart,this.charted,x0-mr-6,y0-(mr+6)*.86,mr*2+12,(mr+6)*1.72,()=>{
      const {c}=this,sky=SKY[mood.step];
      c.globalAlpha=.85;disc(c,x0,y0,mr+5,(mr+5)*.86,INK);c.globalAlpha=1;disc(c,x0,y0,mr,mr*.86,sky.checker);
      c.translate(x0-MID*k,y0-MID*k*.86);c.scale(k,k*.86);
      for(const [id,{path}] of view.lands){c.fillStyle=COLORS[id].main;c.fill(path);}
    });
    const dot=(x,y,r,color)=>{const X=x0+(x-MID)*k,Y=y0+(y-MID)*k*.86;disc(c,X,Y,r+1.8,r+1.8,INK);disc(c,X,Y,r,r,color);};
    if(spot){
      const X=x0+(spot.x-MID)*k,Y=y0+(spot.y-MID)*k*.86;
      if(painter)thread(c,x0+(painter.sx-MID)*k,y0+(painter.sy-MID)*k*.86,X,Y,small?5:7,COLORS[paintId].light,ui.view.calm?0:ui.t*3%1);
      const s=small?7:10;
      disc(c,X,Y,s+1,s+1,paintId?COLORS[paintId].light:YELLOW);
      c.save();c.translate(X,Y);c.scale(s,s);
      if(painter){c.scale(.031,.031);c.translate(0,26);easel(c,s*.031*ui.r,[],paintId);}
      else mouseIcon(c,s*ui.r);
      c.restore();
    }
    for(const b of island.bottles.values()){const s=small?4:5.5;c.save();c.translate(x0+(b.x-MID)*k,y0+(b.y-MID)*k*.86);c.rotate(.5);c.scale(s,s);bottle(c,true,s*ui.r);c.restore();}
    if(sig)paw(c,x0+(sig.x-MID)*k,y0+(sig.y-MID)*k*.86,small?5:8,COLORS[sig.by].light);
    const hill=island.volcano;
    if(hill){
      const s=mr*.17,X=x0+(hill.x-MID)*k,Y=y0+(hill.y-MID)*k*.86;
      if(!ui.view.calm){const u=ui.t*.8%1;c.globalAlpha=1-u;c.strokeStyle='#ff4f29';c.lineWidth=2;c.beginPath();c.ellipse(X,Y,s*(.6+u*2),s*(.5+u*1.7),0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      c.setTransform(s*ui.r,0,0,s*ui.r,X*ui.r,(Y+s*.6)*ui.r);ventIcon(c,s*ui.r,island.n<hill.up?.6:1);this.flat();
    }
    const lost=island.duck;
    if(lost){
      const X=x0+(lost.x-MID)*k,Y=y0+(lost.y-MID)*k*.86;
      if(!ui.view.calm){const u=ui.t*.9%1;c.globalAlpha=1-u;c.strokeStyle=YELLOW;c.lineWidth=2;c.beginPath();c.ellipse(X,Y,3+u*8,(3+u*8)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      dot(lost.x,lost.y,small?3:4,YELLOW);
    }
    const cr=island.crab;
    if(cr){
      const X=x0+(cr.sx-MID)*k,Y=y0+(cr.sy-MID)*k*.86;
      if(!ui.view.calm){const u=ui.t*.9%1;c.globalAlpha=1-u;c.strokeStyle='#ff6fa3';c.lineWidth=2;c.beginPath();c.ellipse(X,Y,3+u*8,(3+u*8)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      dot(cr.sx,cr.sy,small?3.2:4.2,'#ff6fa3');
    }
    if(rc){
      const X=x0+(rc.sx-MID)*k,Y=y0+(rc.sy-MID)*k*.86,ringCol=rc.state===3&&COLORS[rc.by]?COLORS[rc.by].main:YELLOW;
      if(!ui.view.calm&&(rc.state===0||rc.state===3)){const u=ui.t*.95%1;c.globalAlpha=1-u;c.strokeStyle=ringCol;c.lineWidth=2;c.beginPath();c.ellipse(X,Y,3+u*9,(3+u*9)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      const s=small?4.5:6.2;
      c.save();c.translate(X,Y);c.scale(s,s);raccoonIcon(c,s*ui.r);c.restore();
    }
    if(ball){
      const X=x0+(ballAt.x-MID)*k,Y=y0+(ballAt.y-MID)*k*.86,s=(small?4:5.5)*(1+.35*ballAt.z);
      if(!ui.view.calm&&!ball.to){const u=ui.t*.9%1;c.globalAlpha=1-u;c.strokeStyle=YELLOW;c.lineWidth=2;c.beginPath();c.ellipse(X,Y,3+u*9,(3+u*9)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      c.save();c.translate(X,Y);c.scale(s,s);ballIcon(c,ball.by,s*ui.r);c.restore();
    }
    const gun=island.cannon,shot=gun?.shot;
    if(gun&&!(shot?.landAt&&island.n>shot.landAt)){
      const s=mr*.12,X=x0+(gun.x-MID)*k,Y=y0+(gun.y-MID)*k*.86;
      if(!ui.view.calm&&!shot){const u=ui.t*.7%1;c.globalAlpha=1-u;c.strokeStyle='#a25bff';c.lineWidth=2;c.beginPath();c.ellipse(X,Y,3+u*9,(3+u*9)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      if(shot){
        // The way there, as big as the puddle will be.
        const tx=x0+(shot.ax-MID)*k,ty=y0+(shot.ay-MID)*k*.86,by=COLORS[shot.id]||COLORS[1];
        c.strokeStyle=by.main;c.lineWidth=2;c.beginPath();c.moveTo(X,Y);c.quadraticCurveTo((X+tx)/2,Math.min(Y,ty)-mr*.3,tx,ty);c.stroke();
        c.strokeStyle=PAPER;c.beginPath();c.ellipse(tx,ty,7.3*k,7.3*k*.86,0,0,2*Math.PI);c.stroke();
      }
      c.save();c.translate(X,Y+s*.8);c.scale(s,s);cannonIcon(c,s*ui.r);c.restore();
    }
    // Ghosts to loop. My own one stands out.
    for(const g of island.ghosts.values()){
      const own=g.id===island.mine,s=(small?3:4)*(own?1.5:1),X=x0+(g.x-MID)*k,Y=y0+(g.y-MID)*k*.86;
      if(own&&!ui.view.calm){const u=ui.t*1.1%1;c.globalAlpha=1-u;c.strokeStyle=PAPER;c.lineWidth=2;c.beginPath();c.ellipse(X,Y,s+u*8,(s+u*8)*.86,0,0,2*Math.PI);c.stroke();c.globalAlpha=1;}
      c.save();c.translate(X,Y+s*.6);c.scale(s,s);ghost(c,{color:g.seat},s*ui.r);c.restore();
    }
    const mp=mumState(island.mum,island.show+3);
    if(mp){
      const m=island.mum;
      if(mp.phase==='warn'||mp.phase==='walk'){
        c.strokeStyle=YELLOW;c.lineWidth=small?1.5:2;c.globalAlpha=.8;c.beginPath();
        c.moveTo(x0+(mp.x-MID)*k,y0+(mp.y-MID)*k*.86);
        c.lineTo(x0+(m.ex-MID)*k,y0+(m.ey-MID)*k*.86);
        c.stroke();c.globalAlpha=1;
      }
      dot(mp.x,mp.y,small?4:5.2,YELLOW);
    }
    // Everybody sees where the slop is flying, and every firework burst across the island!
    for(const b of ui.view.lava){const u=Math.min(1,Math.max(0,(island.show+3-b.from)/(b.to-b.from)));dot(b.x0+(b.x-b.x0)*u,b.y0+(b.y-b.y0)*u,1.6+Math.sin(u*Math.PI)*1.6,b.color.main);}
    for(const fw of ui.view.fireworks){
      const now=island.show+3;
      if(now<fw.from)continue;
      if(!fw.burst){
        const u=Math.min(1,(now-fw.from)/Math.max(1,fw.to-fw.from));
        dot(fw.x0+(fw.tx-fw.x0)*u,fw.y0+(fw.ty-fw.y0)*u,1.7,fw.color.light);
      }else if(fw.age<.95){
        const u=fw.age/.95,X=x0+(fw.tx-MID)*k,Y=y0+(fw.ty-MID)*k*.86;
        c.globalAlpha=1-u;c.strokeStyle=fw.color.main;c.lineWidth=2;c.beginPath();c.ellipse(X,Y,2+u*8,(2+u*8)*.86,0,0,2*Math.PI);c.stroke();
        c.strokeStyle=YELLOW;c.lineWidth=1.2;c.beginPath();c.ellipse(X,Y,1+u*5,(1+u*5)*.86,0,0,2*Math.PI);c.stroke();
        c.globalAlpha=1;
      }
    }
    // Every knot is a loop in the making: worth a detour for the others.
    for(const [id,q] of island.ties)if(id===q.a){
      const s=small?6:8.5;
      c.save();c.translate(x0+(q.x-MID)*k,y0+(q.y-MID)*k*.86);c.scale(s,s);bow(c,q.a,q.b,s*ui.r);c.restore();
    }
    if(me)dot(me.sx,me.sy,small?3:4,'#ffffff');
    const target=wearer||island.king;
    if(target){
      const {x,y}=ui.view.flight?.pos??{x:target.sx,y:target.sy};
      c.save();c.translate(x0+(x-MID)*k,y0+(y-MID)*k*.86);
      coronet(c,target===me?-5:5,small?9:13,ui.r);c.restore();
    }
    // Small buttons in the corner.
    const bs=small?38:42;
    this.button('leave','Leave',12,h-bs-18,bs,bs,{color:'#7d58d8',icon:(x,y)=>{const {c}=this;c.strokeStyle=PAPER;c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x-7,y-7);c.lineTo(x+7,y+7);c.moveTo(x+7,y-7);c.lineTo(x-7,y+7);c.stroke();}});
    this.button('sound',ui.mute?'Sound on':'Sound off',12+bs+12,h-bs-18,bs,bs,{color:'#7d58d8',icon:(x,y)=>this.speaker(x,y)});
    if(!me)return;
    // The nearest message on the beach. One at a time is plenty.
    if(!(me.flags&4096)&&!ui.letter){
      const b=[...island.bottles.values()].sort((a,b)=>Math.hypot(a.x-me.sx,a.y-me.sy)-Math.hypot(b.x-me.sx,b.y-me.sy))[0];
      if(b)this.arrow(b.x,b.y,'#7fdcc0',()=>{c.save();c.rotate(.35);c.scale(.82,.82);bottle(c,true,ui.r*(small?17:21)*.62);c.restore();});
    }
    if(target&&target!==me)this.arrow(target.sx,target.sy,wearer?COLORS[wearer.id].main:YELLOW,()=>coronet(c,.53,1.05,ui.r*(small?17:21)*.75));
    if(hill)this.arrow(hill.x,hill.y,'#ff9626',()=>{c.save();c.scale(.6,.6);c.translate(0,.75);ventIcon(c,ui.r*(small?17:21)*.45);c.restore();});
    if(lost)this.arrow(lost.x,lost.y,YELLOW,()=>waddle(c,{size:1.45,face:1,open:true},ui.r*(small?17:21)*1.08));
    if(gun&&!shot)this.arrow(gun.x,gun.y,'#a25bff',()=>{c.save();c.scale(.46,.46);c.translate(-.3,1.35);cannonIcon(c,ui.r*(small?17:21)*.35);c.restore();});
    if(cr)this.arrow(cr.sx,cr.sy,'#ff6fa3',()=>{c.save();c.scale(.54,.54);c.translate(0,.85);house(c,cr.kind,ui.r*(small?17:21)*.4);c.restore();});
    if(rc&&(rc.state===0||rc.state===3))this.arrow(rc.sx,rc.sy,rc.state===3&&COLORS[rc.by]?COLORS[rc.by].main:'#a5a5bc',()=>{c.save();c.scale(.9,.9);raccoonIcon(c,ui.r*(small?17:21)*.68);c.restore();});
    if(ball)this.arrow(ballAt.x,ballAt.y,COLORS[ball.by]?.main||'#ff4f79',()=>{c.save();c.scale(.95,.95);ballIcon(c,ball.by,ui.r*(small?17:21)*.72);c.restore();});
    if(spot)this.arrow(spot.x,spot.y,paintId?COLORS[paintId].light:YELLOW,()=>{
      const s=(small?17:21)*ui.r;
      if(painter){c.scale(.035,.035);c.translate(0,26);easel(c,.035*s,art.line,paintId);}
      else mouseIcon(c,s);
    });
    const spirit=island.ghosts.get(island.mine);
    if(spirit)this.arrow(spirit.x,spirit.y,PAPER,()=>{c.save();c.scale(.75,.75);c.translate(0,.6);ghost(c,{color:spirit.seat},ui.r*(small?17:21)*.56);c.restore();});
    const foe=island.players.get(ui.nemesis);
    if(foe&&foe!==wearer&&mood.dark<=.65)this.arrow(foe.sx,foe.sy,'#ff4f79',()=>{c.save();c.scale(.62,.62);c.translate(0,.62);blob(c,{color:COLORS[foe.id],t:ui.t,hat:0});c.restore();});
    const power=me.flags&2?['HOT SAUCE: RUN!','#ff9626']:me.flags&4?['BUBBLE: YOUR TAIL IS SAFE','#a8f0ff']:null;
    if(ui.letter&&!ui.aim)letter(this);
    if(power&&!ui.hint&&!ui.aim&&!ui.letter)text(c,power[0],w/2,h-(small?112:50),small?15:19,power[1],'center',6,w-40);
    if(ui.aim&&shot&&!shot.landAt&&island.n>=shot.aimAt){
      const left=Math.max(1,Math.ceil((shot.fireAt-island.n)/HZ));
      text(c,(ui.aim.own?'AIM! ':'STEER TO AIM! ')+left,w/2,h-(small?112:70),small?24:30,YELLOW,'center',7,w-40,1+(ui.view.calm?0:.05*Math.sin(ui.t*14)));
    }
    if(ui.danger>0)text(c,pal?'HURRY!':'GO HOME!',w/2,h/2-(small?92:116),small?24:32,'#ff6f93','center',8,0,1+.06*Math.sin(ui.t*20));
    if(ui.hint&&!ui.letter){
      const y=h*(small?.76:.8),size=small?16:21;
      const across=Math.min(w-24,wide(ui.hint,size)+44);
      this.panel(w/2-across/2,y-size*1.15,across,size*2.3);
      text(c,ui.hint,w/2,y+1,size,YELLOW,'center',0,across-30);
    }
    if(ui.stick){
      const {x,y,dx,dy}=ui.stick;
      c.globalAlpha=.25;disc(c,x,y,46,46,INK);c.globalAlpha=.6;disc(c,x+dx,y+dy,21,21,PAPER);c.globalAlpha=1;
    }
  }
  // Points to something off the screen.
  arrow(x,y,color,icon){
    const {c,ui}=this,[X,Y]=ui.view.put(x,y),{w,h}=ui;
    if(X>-10&&X<w+10&&Y>-10&&Y<h+20)return;
    const a=Math.atan2(Y-h/2,X-w/2),small=w<700,rx=w/2-(small?34:46),ry=h/2-(small?170:120);
    const u=Math.min(rx/Math.abs(Math.cos(a)||1e-6),ry/Math.abs(Math.sin(a)||1e-6)),px=w/2+Math.cos(a)*u,py=h/2+Math.sin(a)*u,s=small?17:21;
    c.save();c.translate(px,py);
    c.save();c.rotate(a);poly(c,INK,s*.6,-s*1.02,s*2,0,s*.6,s*1.02);poly(c,color,s*.7,-s*.72,s*1.75,0,s*.7,s*.72);c.restore();
    disc(c,0,0,s*1.18,s*1.18,INK);disc(c,0,0,s,s,color);
    c.scale(s*.75,s*.75);icon();
    c.restore();
  }
  // Pop up over the results, check both ways, then stomp off together.
  survivors(x,y,s){
    const {ui,c}=this,age=ui.t-ui.endAt,calm=ui.view.calm;
    if(age>3)return;
    for(let i=0;i<ui.survivors;i++){
      const a=age-i*.045;
      if(a<=0)continue;
      const pop=Math.min(1,a*3.5),run=Math.max(0,a-.95),step=calm?0:Math.sin(run*28);
      const dx=calm?0:run*run*ui.w*.72;
      const xx=x+((ui.survivors-1)*.5-i)*39*s+dx;
      if(xx>ui.w+30)continue;
      const yy=y-(calm?0:Math.sin(pop*Math.PI)*13+Math.abs(step)*3)*s;
      c.globalAlpha=calm?Math.max(0,Math.min(1,2-a)):1;
      if(run>.05&&step>.3){
        disc(c,xx-25*s,yy+5*s,4*s,4*s,PAPER);disc(c,xx-32*s,yy+2*s,2*s,2*s,PAPER);
      }
      this.chick(xx,yy,31*s*pop,{step,face:a>.34&&a<.7?-1:1,bucket:i===ui.survivors-1,huff:a>.7,tilt:run?.16:0});
      c.globalAlpha=1;
    }
  }
  over(){
    const {c,ui}=this,{w,h,end}=ui,draw=ui.bestDrawing,low=h<560,side=low&&w>640,wideDesk=w>=760&&!side&&!!draw;
    const s=Math.min(1,w/(wideDesk?720:draw&&!side?390:410),h/(side?430:draw&&!wideDesk?775:700)),m=w/2;
    const in_=Math.min(1,(ui.t-ui.endAt)*3);
    c.globalAlpha=.45*in_;c.fillStyle=INK;c.fillRect(0,0,w,h);c.globalAlpha=1;
    const pw=(side&&draw?270:wideDesk?330:356)*s;
    const compact=!!draw&&!wideDesk&&!side;
    const ph=(compact?184:low?244:286)*s;
    const mx=side?(draw?w*.19:w*.29):wideDesk?m-164*s:m;
    const by=side?(draw?w*.82:w*.73):m;
    if(ui.survivors)this.survivors(by,h/2-(side?120:315)*s,s);
    let y=(side?h/2-194*s:compact?h/2-358*s:h/2-300*s)-(1-in_)*40;
    const topY=y;
    const titleSize=(compact?52:66)*s;
    text(c,end.how==='left'||end.how==='away'?'BYE!':'SPLAT!',mx,y+titleSize*.58,titleSize,'#ff6f93','center',14*s);
    text(c,ui.cause,mx,y+titleSize+18*s,(compact?16:20)*s,PAPER,'center',5*s,Math.min(w-24,side?w*(draw?.36:.52):wideDesk?pw+30:w-20));
    y+=titleSize+(compact?36:46)*s;
    this.panel(mx-pw/2,y,pw,ph);
    text(c,'MOST LAND',mx,y+(compact?18:24)*s,13*s,'#cbbcf0','center',0);
    text(c,pct(end.top),mx,y+(compact?49:64)*s,(compact?44:58)*s,COLORS[ui.color].light,'center',0);
    text(c,ui.record?'NEW RECORD!':'YOUR RECORD: '+pct(ui.best),mx,y+(compact?80:104)*s,(compact?13:16)*s,ui.record?'#8bf071':PAPER,'center',0);
    [[end.kills,'SPLATS'],[Math.floor(end.secs/60)+':'+String(end.secs%60).padStart(2,'0'),'TIME'],['+'+end.coins,'COINS']].forEach(([n,label],i)=>{
      const x=mx+(i-1)*pw*.31;
      text(c,String(n),x,y+(compact?110:142)*s,(compact?20:26)*s,i===2?YELLOW:PAPER,'center',0);
      text(c,label,x,y+(compact?130:167)*s,(compact?10:11)*s,'#cbbcf0','center',0);
    });
    // An empty bottle for whoever has something to say to a stranger.
    if(ui.cask&&!ui.pen)empty(this,mx+pw/2-62*s,y+(compact?8:14)*s,56*s,(compact?82:92)*s);
    // The next hat is always in sight.
    const next=HATS.findIndex((hat,i)=>i&&!ui.owned.includes(i));
    if(next>0){
      const {name,price}=HATS[next],got=Math.min(1,ui.wallet/price),x=mx-pw/2+68*s,bw=pw-84*s,yy=y+(compact?148:208)*s;
      this.figure(mx-pw/2+36*s,yy+18*s,(compact?13:17)*s,{color:COLORS[ui.color],hat:next});
      slab(c,x,yy+3*s,bw,(compact?17:20)*s,9*s,'#4a3a7a');if(got>.06)slab(c,x,yy+3*s,bw*got,(compact?17:20)*s,9*s,YELLOW);
      text(c,got>=1?name+' HAT: READY!':name+' HAT: '+ui.wallet+'/'+price,x+bw/2,yy+(compact?12:13.5)*s,(compact?10.5:12)*s,PAPER,'center',3,bw-8);
    }
    if(!low&&!compact)text(c,(ui.dare.count>=ui.dare.goal?'Dare done: ':'Dare: ')+ui.dare.words+' '+Math.min(ui.dare.goal,Math.floor(ui.dare.count))+'/'+ui.dare.goal,mx,y+262*s,13*s,'#cbbcf0','center',0,pw-24);

    // Best drawing of that life, signed by your ducklings!
    if(draw){
      if(wideDesk){
        drawBestDrawingCard(c,m+26*s,y-10*s,278*s,ph+14*s,draw,ui.t,ui.view.calm);
      }else if(side){
        const cw=Math.min(220*s,w*.28),ch=Math.min(248*s,h-36);
        drawBestDrawingCard(c,w*.51-cw/2,h/2-ch/2,cw,ch,draw,ui.t,ui.view.calm);
      }else{
        const cw=Math.min(pw,312*s),ch=176*s;
        y+=ph+12*s;
        drawBestDrawingCard(c,m-cw/2,y,cw,ch,draw,ui.t,ui.view.calm);
        y+=ch;
      }
    }

    const btnW=(side&&draw?220:300)*s,third=(btnW-16*s)/3;
    const btnY=side?h/2-82*s:(compact?y+14*s:y+ph+18*s);
    this.button('again',ui.waiting?'JOINING...':ui.end.id&&!ui.waiting?'REVENGE!':'PLAY AGAIN',by-btnW/2,btnY,btnW,(compact?58:70)*s,{color:'#2fc45c',size:(compact?28:34)*s,off:ui.waiting});
    const rowY=btnY+(compact?72:88)*s;
    this.button('share',ui.shared?'COPIED!':'SHARE',by-btnW/2,rowY,third,(compact?42:48)*s,{color:'#3f8cff',size:(compact?15:17)*s});
    this.button('book','BOOK',by-btnW/2+third+8*s,rowY,third,(compact?42:48)*s,{color:'#ff9626',size:(compact?15:17)*s});
    this.button('hats','HATS',by-btnW/2+2*(third+8*s),rowY,third,(compact?42:48)*s,{color:'#7d58d8',size:(compact?15:17)*s});
    if(ui.pen){
      // Everything but the way back into the game makes room.
      const px=side?10:m-Math.min(w-20,(wideDesk?620:Math.max(pw,356*s)))/2,py=side?10:Math.max(8,topY);
      pen(this,px,py,side?by-btnW/2-26-px:(m-px)*2,(side?h-20:btnY-14)-(side?0:py));
    }
    const noteY=rowY+(compact?58:72)*s;
    if(ui.earned&&noteY<h-14){text(c,ui.earned,by,noteY,16*s,YELLOW,'center',5,w-20);}
    const spirit=ui.island.ghosts.get(ui.island.mine),left=spirit?Math.ceil((spirit.until-ui.island.n)/HZ):0;
    const ghostY=noteY+(ui.earned?22*s:0);
    if(left>0&&ghostY<h-10)text(c,'LOOP YOUR GHOST FOR '+(end.id&&end.how!=='mum'?'REVENGE':'LAND')+'! '+left+'s',by,ghostY,(compact?13:15)*s,PAPER,'center',5,Math.min(w-20,side?w*.36:w));
  }
  book(){
    const {c,ui}=this,{w,h,island}=ui,book=ui.book||{},found=Object.keys(book).length;
    const perPage=8,pages=Math.ceil(SHAPES.length/perPage);
    const page=Math.max(0,Math.min(pages-1,ui.bookPage||0));
    const cols=w>h?4:2,rows=Math.ceil(perPage/cols);
    c.globalAlpha=.74;c.fillStyle=INK;c.fillRect(0,0,w,h);c.globalAlpha=1;
    const top=h<560?46:78,foot=h<560?56:82;
    const padX=w<460?12:28,gap=w<460?8:12;
    const availW=Math.min(960,w-padX*2),availH=Math.max(160,h-top-foot-8);
    // Cream notebook spread behind the cards
    const bx=w/2-availW/2,by=top;
    slab(c,bx-4,by-4,availW+8,availH+8,20,INK);
    slab(c,bx,by,availW,availH,16,'#f6ebd2');
    // Subtle spiral ring dots along top edge of notebook
    const rings=Math.max(6,Math.floor(availW/54));
    for(let i=0;i<rings;i++){
      const rx=bx+24+(availW-48)*i/(rings-1);
      disc(c,rx,by+1,5,5,INK);disc(c,rx,by-1,2.5,2.5,'#c8bedb');
    }
    const headY=top/2+2;
    if(w<540){
      text(c,'SKETCHBOOK',Math.max(12,bx+2),top*.34,20,PAPER,'left',6,w*.58);
      text(c,found+'/'+SHAPES.length,Math.min(w-12,bx+availW-2),top*.34,18,YELLOW,'right',5);
      text(c,'PAGE '+(page+1)+'/'+pages,w/2,top*.76,11.5,YELLOW,'center',3);
    }else{
      text(c,'SKETCHBOOK',Math.max(14,bx+4),headY,h<560?22:34,PAPER,'left',7);
      text(c,'PAGE '+(page+1)+'/'+pages,w/2,headY,h<560?13:16,YELLOW,'center',4);
      text(c,found+'/'+SHAPES.length,Math.min(w-14,bx+availW-4),headY,h<560?18:26,YELLOW,'right',6);
    }

    const innerPad=w<460?10:16;
    const cw=(availW-innerPad*2-gap*(cols-1))/cols;
    const ch=(availH-innerPad*2-gap*(rows-1))/rows;
    const x0=bx+innerPad,y0=by+innerPad;

    for(let slot=0;slot<perPage;slot++){
      const idx=page*perPage+slot;
      const shape=SHAPES[idx];
      if(!shape)break;
      const cx=x0+(slot%cols)*(cw+gap),cy=y0+Math.floor(slot/cols)*(ch+gap);
      const entry=book[shape.id];
      const firstToday=island?.firsts?.get(idx);
      slab(c,cx-2,cy-2,cw+4,ch+4,14,entry?INK:'#c9ba9b');
      slab(c,cx,cy,cw,ch,12,entry?PAPER:'#efe2c2');
      if(entry){
        // Discovered! Show the player's own saved loop drawing + shape name + count + island First today.
        const drawR=Math.min(cw*.26,ch*.22);
        c.save();
        c.translate(cx+cw/2,cy+ch*(firstToday?.42:.45));
        c.scale(drawR,drawR);
        drawContourShape(c,entry.c,COLORS[entry.k]||COLORS[ui.color],idx,null,entry.a||0,entry.m||0,ui.t,ui.view.calm);
        c.restore();
        text(c,shape.name.toUpperCase(),cx+cw/2,cy+ch-(firstToday?26:16),Math.min(15,cw*.115,ch*.15),INK,'center',0,cw-12);
        if(entry.n>1)text(c,'x'+entry.n,cx+cw-8,cy+13,Math.min(12,cw*.085),'#8a78a8','right',0);
        if(firstToday){
          text(c,'First today: '+firstToday,cx+cw/2,cy+ch-11,Math.min(10.5,cw*.08,ch*.11),'#c97600','center',0,cw-10);
        }
      }else{
        // Empty page: ONLY a faint '?' and a vague hint (never instructions or the name!).
        text(c,'?',cx+cw/2,cy+ch*.36,Math.min(34,ch*.34),'#d4c4a2','center',0);
        text(c,'"'+shape.hint+'"',cx+cw/2,cy+ch*.74,Math.min(13.5,cw*.1,ch*.15),'#6e5d8e','center',0,cw-14);
      }
    }

    const bh=h<560?38:50,fy=h-foot+(foot-bh)/2-2;
    const navW=Math.min(82,w*.2),backW=Math.min(160,w*.42),bgap=10;
    const totalW=navW*2+backW+bgap*2,startX=w/2-totalW/2;
    this.button('bookprev','<',startX,fy,navW,bh,{color:'#7d58d8',size:bh*.5,off:page<=0});
    this.button('back','BACK',startX+navW+bgap,fy,backW,bh,{color:'#2fc45c',size:bh*.42});
    this.button('booknext','>',startX+navW+backW+bgap*2,fy,navW,bh,{color:'#7d58d8',size:bh*.5,off:page>=pages-1});
  }
  hats(){
    const {c,ui}=this,{w,h}=ui,cols=w>h?7:w<330?3:4,rows=Math.ceil(HATS.length/cols);
    c.globalAlpha=.72;c.fillStyle=INK;c.fillRect(0,0,w,h);c.globalAlpha=1;
    const top=h<560?46:84,foot=h<560?58:92,gap=8,cell=Math.min((Math.min(w,980)-24-gap*(cols-1))/cols,(h-top-foot-gap*(rows-1))/rows*.86),ch=cell/.86;
    text(c,'HATS',Math.max(18,w/2-(cell+gap)*cols/2),top/2+4,h<560?28:40,PAPER,'left',8);
    this.money(Math.min(w-16,w/2+(cell+gap)*cols/2),top/2+4,ui.wallet,h<560?20:26,'right');
    const x0=w/2-(cell*cols+gap*(cols-1))/2,y0=top+Math.max(0,(h-top-foot-ch*rows-gap*(rows-1))/2);
    HATS.forEach((hat,i)=>{
      const x=x0+(i%cols)*(cell+gap),y=y0+Math.floor(i/cols)*(ch+gap),own=ui.owned.includes(i),on=ui.hat===i,can=ui.wallet>=hat.price;
      slab(c,x,y,cell,ch,14,on?YELLOW:INK);slab(c,x+3,y+3,cell-6,ch-6,12,on?'#7d58d8':ui.hover==='hat'+i?'#5d4794':'#46346f');
      this.figure(x+cell/2,y+ch*.62,cell*.19,{color:COLORS[ui.color],hat:i,dir:1.1,go:on?1:.35});
      text(c,hat.name,x+cell/2,y+ch*.79,Math.min(14,cell*.125),PAPER,'center',0,cell-10);
      if(own)text(c,on?'WEARING':'WEAR',x+cell/2,y+ch*.91,Math.min(12,cell*.11),on?YELLOW:'#cbbcf0','center',0);
      else{c.globalAlpha=can?1:.55;this.money(x+cell/2,y+ch*.91,hat.price,Math.min(14,cell*.13),'center');c.globalAlpha=1;}
      this.buttons.push({id:'hat'+i,label:hat.name+' hat, '+(own?on?'wearing':'wear it':hat.price+' coins'),x,y,w:cell,h:ch});
    });
    const bh=h<560?38:56;
    this.button('back','BACK',w/2-90,h-foot+(foot-bh)/2-4,180,bh,{color:'#2fc45c',size:bh*.42});
  }
}
