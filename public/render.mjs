import {kinds,relics,size,canEat,plenty,hunting,heading,POWER,MOONFALL,FALL,LEAP,WIDE,TALL,
  COIN,SLIME,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,KING,MOON,RELIC,GLOB} from './world.mjs';
import {Blob} from './blob.mjs';
import {Ground} from './ground.mjs';
import {art,TURNS} from './models.mjs';
import {mix,stamp} from './voxels.mjs';
import {text,measure} from './text.mjs';

const ink='#1c1530',cream='#fff6cf',gold='#ffcd39',pink='#ff8fd2',lime='#c8ff5a',red='#ff2a3c';
const crumbs={
  [COIN]:['ffe04a','ffb52a'],[SLIME]:['8df03e','3fcf4c','35b6f2'],[CHEST]:['a85a2c','ffcd39','6b3320'],
  [KNIGHT]:['b9cde6','7f97bd','f2364a'],[TREE]:['55c94f','2f9e4b','8a5433'],[HOUSE]:['fbe6c0','e2483d','8a5136'],
  [MOUNTAIN]:['8c93a8','6b7089','ffffff'],[KING]:['d92a52','ff5f74','ffcd39'],[MOON]:['f5f1e4','b9b7cc','ffffff'],
  [GLOB]:['ff5fbd','ff9ad5'],[RELIC]:['ffffff','ffe04a','46f0ff']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const box=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
export const themeOf=g=>g.seed%4;

// The picture of a thing on the ladder, and in the list at the end.
const portrait=(k,theme)=>[()=>art.coin(0),()=>art.slime(0),()=>art.chest(false),()=>art.knight(0,false),()=>art.tree(theme,0),
  ()=>art.house(0,false),()=>art.mountain(theme,0,false),art.king,art.moon][k]();

export class View{
  blob=new Blob();
  constructor(canvas){
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.watch({seed:0,p:{x:0,y:0,r:1}});
  }
  // Point the camera at a new world.
  watch(g){
    Object.assign(this,{ground:new Ground(themeOf(g),g.seed),x:g.p.x,y:g.p.y,r:g.p.r,spring:0,bounce:0,mouth:0,look:[0,1],
      cut:new WeakMap(),lastPop:-99,bits:[],ghosts:[],pops:[],trail:[],shake:0,white:0,t:0,crown:false,banner:null});
  }
  resize(){
    const {width:w,height:h}=this.canvas,short=Math.min(w,h);
    this.dot=Math.max(1,Math.round(short/205));
    // Never show more than the simulation fills in.
    this.scale=Math.max(short*.066,w/(2*WIDE-1),h/.8/(2*TALL-1));
    this.midX=w/2;this.midY=h*.54;
  }
  screen(x,y){return [(x-this.x)*this.z+this.midX,(y-this.y)*this.z*.8+this.midY];}

  // Called with each event of the simulation.
  effect(type,x,g){
    const p=g.p;
    if(type==='eat'){
      const share=Math.min(1.4,x.r/p.r);
      this.bounce+=.06+.17*share;
      this.mouth=1;
      const [sprite,flip]=this.picture(x,g);
      this.ghosts.push({sprite,flip,x:x.x,y:x.y,r:x.r,age:0});
      this.burst(x,Math.round(3+share*13),p.r*(.05+.05*share));
      if(share>.55&&x.kind!==GLOB&&x.kind!==RELIC&&this.t-this.lastPop>24){
        this.lastPop=this.t;
        this.pop(['GULP!','CRUNCH!','YUM!','CHOMP!'][x.id%4],x.x,x.y,lime);
      }
    }else if(type==='hurt'){
      this.shake=1;this.white=10;this.bounce-=.5;
      this.pop('OUCH!',p.x,p.y-p.r,red);
    }else if(type==='cut'){this.burst(x,6,p.r*.09);this.cut.set(x,this.t+5);}
    else if(type==='clang')this.shake=Math.max(this.shake,.4);
    else if(type==='leap')this.bounce+=.35;
    else if(type==='land'){this.bounce-=.55;this.shake=Math.max(this.shake,.35);this.dust(p);}
    else if(type==='relic')this.banner={head:relics[x.relic].name,line:relics[x.relic].line,sprite:art.relic(x.relic),age:0};
    else if(type==='tier'){
      const last=x>=KING;
      this.banner={head:last?kinds[x].plural:'EAT '+kinds[x].plural,line:last?'NOW YOU ARE BIGGER!':'YOU ARE BIG ENOUGH',
        sprite:portrait(x,themeOf(g)),age:0};
    }else if(type==='king'){this.shake=1;this.banner={head:'THE SLOP KING',line:'OUTGROW HIM. EAT HIS SNACKS',sprite:art.king(),age:0};}
    else if(type==='feast'){this.shake=1.4;this.crown=true;this.burst(x,60,p.r*.13);}
    else if(type==='moon')this.banner={head:'THE MOON FALLS',line:g.p.r>x.r?'OPEN WIDE!':'YOU ARE STILL TOO SMALL',sprite:art.moon(),age:0};
    else if(type==='over'){
      this.shake=1.6;
      if(x==='moon'){
        this.mouth=1;this.bounce=1;
        this.burst({...p,kind:MOON},70,p.r*.16);
        for(const kind of [COIN,RELIC,SLIME])this.burst({...p,kind},22,p.r*.18);
      }else{this.white=12;this.burst({...p,kind:GLOB},60,p.r*.16);}
    }
  }
  pop(words,x,y,color){
    if(this.pops.length>5)this.pops.shift();
    this.pops.push({words,x,y,color,age:0});
  }
  burst({x,y,kind,r},count,v){
    const colors=crumbs[kind];
    for(let i=0;i<count&&this.bits.length<170;i++){
      const a=Math.random()*6.283,s=v*(.3+Math.random());
      this.bits.push({x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,z:r*(.3+Math.random()),vx:Math.cos(a)*s,vy:Math.sin(a)*s,
        vz:v*(.8+Math.random()*1.4),fall:v*.075,size:v*(.9+Math.random()*1.3),color:colors[i%colors.length],life:26+Math.random()*24});
    }
  }
  dust(p){
    for(let i=0;i<14;i++){
      const a=i*.449;
      this.bits.push({x:p.x+Math.cos(a)*p.r,y:p.y+Math.sin(a)*p.r,z:0,vx:Math.cos(a)*p.r*.09,vy:Math.sin(a)*p.r*.09,
        vz:p.r*.03,fall:p.r*.003,size:p.r*.16,color:'fff6cf',life:18});
    }
  }
  // One tick of everything that only matters to the eye.
  step(g){
    const p=g.p;
    this.t++;
    this.x+=(p.x-this.x)*.2;this.y+=(p.y-this.y)*.2;
    this.r*=(p.r/this.r)**.045;
    this.bounce+=-this.spring*.13;this.bounce*=.84;this.spring+=this.bounce*.55;
    this.spring=clamp(this.spring,-.45,.45);
    this.shake*=.88;
    if(this.white)this.white--;
    const [lx,ly]=heading[p.way],[ax,ay]=this.look,n=Math.hypot(ax+(lx-ax)*.2,ay+(ly-ay)*.2)||1;
    this.look=[(ax+(lx-ax)*.2)/n,(ay+(ly-ay)*.2)/n];
    // Open wide when something tasty is in front.
    let near=0;
    for(const t of g.things)if(t.r>p.r*.25&&canEat(g,t)){
      const dx=t.x-p.x,dy=t.y-p.y;
      if(Math.abs(dx)<2.4*p.r&&Math.abs(dy)<2.4*p.r&&dx*lx+dy*ly>0)near=.85;
    }
    if(g.moon&&g.moon.r<p.r&&g.moon.wait<90)near=1;
    this.mouth+=(near-this.mouth)*.16;
    for(const b of this.bits){
      b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=b.fall;
      if(b.z<0){b.z=0;b.vz*=-.45;b.vx*=.6;b.vy*=.6;}
      b.life--;
    }
    this.bits=this.bits.filter(b=>b.life>0);
    for(const s of this.ghosts){s.age++;s.x+=(p.x-s.x)*.3;s.y+=(p.y-s.y)*.3;}
    this.ghosts=this.ghosts.filter(s=>s.age<9);
    for(const s of this.pops)s.age++;
    this.pops=this.pops.filter(s=>s.age<44);
    if(this.banner&&++this.banner.age>130)this.banner=null;
    if(this.t%4===0&&!p.leap&&(Math.abs(p.vx)+Math.abs(p.vy)>p.r*.02)){
      this.trail.push({x:p.x-lx*p.r*.5+(Math.random()-.5)*p.r*.5,y:p.y-ly*p.r*.5+(Math.random()-.5)*p.r*.5,r:p.r*(.35+Math.random()*.3),
        end:this.t+90,color:g.powers.sauce?'#ff8a2a':'#f24db4'});
    }
    this.trail=this.trail.filter(s=>s.end>this.t);
    if(g.powers.sauce&&this.t%2===0)this.bits.push({x:p.x,y:p.y,z:p.r*.4,vx:(Math.random()-.5)*p.r*.05-p.vx*.2,vy:(Math.random()-.5)*p.r*.05-p.vy*.2,
      vz:p.r*.05,fall:0,size:p.r*(.12+Math.random()*.14),color:['ffe04a','ff8a2a','ff3a2a'][this.t%3],life:20});
  }

  picture(t,g){
    const step=Math.floor((this.t+t.id*7)/9),moving=t.vx||t.vy,sway=[-1,0,1,0][step&3],left=t.vx<-.001;
    switch(t.kind){
      case COIN:return [art.coin(step),false];
      case SLIME:return [art.slime(t.royal?3:t.look%3),left];
      case CHEST:return [art.chest(t.mode!=='idle'),false];
      case KNIGHT:return [art.knight(moving?sway:0,t.vy<-Math.abs(t.vx)*.6),left];
      case TREE:return [art.tree(themeOf(g),t.look),t.look>5];
      case HOUSE:return [art.house(t.look,t.hunts,t.hunts&&t.mode!=='idle'?sway:0),false];
      case MOUNTAIN:return [art.mountain(themeOf(g),t.look,t.hunts),false];
      case KING:return [art.king(),left];
      case MOON:return [art.moon(),false];
      case GLOB:return [art.glob(),false];
      default:return [art.relic(t.relic),false];
    }
  }
  shadow(x,y,rx,alpha=.26){
    const {ctx}=this,ry=rx*.62;
    ctx.globalAlpha=alpha;
    box(ctx,x-rx*.7,y-ry,rx*1.4,ry*2,ink);
    box(ctx,x-rx,y-ry*.6,rx*.3,ry*1.2,ink);
    box(ctx,x+rx*.7,y-ry*.6,rx*.3,ry*1.2,ink);
    ctx.globalAlpha=1;
  }
  thing(t,g){
    const {ctx,z,dot}=this,p=g.p,food=canEat(g,t),[sx,sy]=this.screen(t.x,t.y);
    let grow=1,lift=0;
    if(t.key!==undefined)grow=Math.min(1,(plenty(g,t.kind)-t.rare)*8);
    else grow=Math.min(1,(g.time-t.born+3)/14);
    if(t.lands>g.time){lift=(t.lands-g.time)/40*p.r*7;grow=1;}
    if(t.ends&&t.ends-g.time<90&&(t.ends-g.time)%12<5)return;
    const pr=t.r*z*Math.max(0,grow);
    if(pr<1)return;
    const reach=pr*2.6;
    if(sx<-reach||sy<-pr||sx>this.canvas.width+reach||sy-reach*1.2>this.canvas.height)return;
    const [sprite,flip]=this.picture(t,g),k=pr/sprite.r,beat=(this.t+t.id*13)*.12;
    const active=hunting(t),moving=Math.abs(t.vx)+Math.abs(t.vy)>p.r*.01;
    let sq=1,x=sx;
    if(t.kind===SLIME||t.kind===KING||t.kind===CHEST&&moving){
      // Jelly travels in hops.
      const hop=moving?Math.abs(Math.sin(beat*(active?1.8:1.2))):0;
      lift+=hop*t.r*(t.kind===KING?.22:.45);
      sq=1+(moving?(hop-.4)*.22:Math.sin(beat*.7)*.05);
    }else if(food&&t.kind!==GLOB)sq=1+Math.sin(beat*1.4)*.05;
    if(t.kind===RELIC)lift+=t.r*(.5+.2*Math.sin(beat));
    if(t.kind===COIN)lift+=t.r*.25;
    if(t.mode==='windup'){sq=.78;x+=((this.t&2)-1)*dot;}
    if(t.mode==='lunge')sq=1.14;
    if(t.mode==='alert')sq=1+.25*Math.sin((34-t.wait)*.18);
    if(t.mode==='tired')sq=.92+.04*Math.sin(beat);
    if(pr>3)this.shadow(sx+pr*.12,sy+pr*.06,pr*(t.kind===COIN?.8:1.02));
    let edge=0,color='';
    if(food){edge=pr>5?dot*.9:0;color=t.kind===RELIC?gold:t.kind===GLOB?'#ffffff':lime;}
    else if(t.kind===KING||t.hunts&&(active||t.r<2.6*p.r)){edge=dot*(active?1.5:1);color=active&&this.t%10<4?'#ffd0d0':red;}
    const top=sy-sprite.oy*sq*k-lift*z*.6;
    // See through anything that hides the slop.
    const [px,py]=this.screen(p.x,p.y);
    const hides=t.y>p.y&&!food&&Math.abs(sx-px)<pr+p.r*z*.4&&top<py-p.r*z*.2;
    if(hides)ctx.globalAlpha=.5;
    if(t.kind===RELIC)this.glow(sx,sy,pr*(1.7+.2*Math.sin(beat)));
    const wide=k*(2-sq);
    stamp(ctx,sprite,x,sy-lift*z*.6,flip?-wide:wide,k*sq,this.cut.get(t)>this.t?'#ffffff':'',edge,color);
    ctx.globalAlpha=1;
    const above=clamp(top-dot*10,dot*2,this.canvas.height);
    if(active&&(t.mode==='alert'||t.mode==='windup'))text(ctx,'!',x,above-dot*8,dot*(t.mode==='alert'?3:2),red);
    else if(t.mode==='stun')this.stars(x,above+dot*8,pr);
  }
  glow(x,y,r){
    const {ctx}=this;
    ctx.globalAlpha*=.4;
    for(let i=0;i<8;i++){
      const a=i*.785+this.t*.03,s=r*.24;
      box(ctx,x+Math.cos(a)*r-s/2,y+Math.sin(a)*r*.8-s/2,s,s,i%2?gold:'#ffffff');
    }
    ctx.globalAlpha=1;
  }
  stars(x,y,r){
    for(let i=0;i<3;i++){
      const a=this.t*.12+i*2.09,s=this.dot*2;
      box(this.ctx,x+Math.cos(a)*r*.6-s/2,y+Math.sin(a)*r*.16-s/2,s,s,gold);
    }
  }
  slop(g){
    const {ctx,z}=this,p=g.p,[x,y]=this.screen(p.x,p.y),r=p.r*z,{powers}=g;
    if(g.over==='flat')return;
    this.shadow(x+r*.1,y+r*.1,r*(p.leap?.75:1.04),p.leap?.2:.3);
    const speed=Math.hypot(p.vx,p.vy)/(p.r*.112);
    this.blob.bake({t:this.t,look:this.look,stretch:clamp(speed,0,1.6),squash:clamp(this.spring+(p.leap?.18*Math.sin(p.leap/LEAP*6.28):0),-.45,.45),
      mouth:clamp(this.mouth,0,1),blink:this.t%190<6,crown:this.crown,white:this.white>5,power:powers.sauce?'sauce':powers.mirror?'mirror':''});
    if(powers.tap)for(let i=0;i<3;i++){
      const q=1-(this.t*.02+i/3)%1;
      for(let j=0;j<14;j++){
        const a=j*.449+i,s=r*.12;
        ctx.globalAlpha=.7*(1-q);
        box(ctx,x+Math.cos(a)*r*(1+6*q)-s/2,y+Math.sin(a)*r*(1+6*q)*.8-s/2,s,s,'#94ffff');
      }
      ctx.globalAlpha=1;
    }
    const blades=powers.fang&&[0,32].map(s=>1+(g.time+s)%64).map(way=>({way,at:heading[way]}));
    const swing=back=>blades&&blades.forEach(({way,at:[u,v]})=>{
      if(v<0!==back)return;
      stamp(ctx,art.fang(Math.round((way-1)/2)%TURNS),x+u*r*1.85,y+v*r*1.85*.8-r*.35,r*.95/100,r*.95/100,'',this.dot,'#ffffff');
    });
    swing(true);
    // Blink while nothing can hurt it.
    if(p.safe&&!this.white&&this.t%8<3)ctx.globalAlpha=.55;
    this.blob.draw(ctx,x,y-p.z*z*.6,r*(1+Math.abs(this.spring)*.1));
    ctx.globalAlpha=1;
    swing(false);
  }
  moon(g){
    const {ctx,z}=this,m=g.moon;
    if(g.over==='moon')return;
    const [x,y]=this.screen(g.p.x,g.p.y),left=Math.max(0,m.wait)/FALL,r=m.r*z;
    this.shadow(x,y,r*(1-left*.75),.15+.4*(1-left));
    const high=left*left*(this.canvas.height*1.5+r*2);
    // Something this big has to come down slowly enough to see it.
    if(!g.over&&left<.35)this.shake=Math.max(this.shake,.35*(1-left));
    stamp(ctx,art.moon(),x,y-high-(g.over?0:r*.1),r/art.moon().r,r/art.moon().r,'',this.dot*1.5,m.r<g.p.r?lime:red);
  }
  scene(ui){
    const {ctx}=this,{g}=ui,{width:w,height:h}=this.canvas;
    this.z=this.scale/this.r;
    const midX=this.midX,midY=this.midY,kick=this.shake*this.dot*4;
    if(kick>.5){
      this.midX+=Math.round(Math.sin(this.t*2.1)*kick);
      this.midY+=Math.round(Math.cos(this.t*2.7)*kick);
    }
    this.ground.draw(ctx,this.x,this.y,this.z,this.midX,this.midY);
    for(const s of this.trail){
      const [x,y]=this.screen(s.x,s.y),r=s.r*this.z;
      ctx.globalAlpha=Math.min(.3,(s.end-this.t)/150);
      box(ctx,x-r,y-r*.45,r*2,r*.9,s.color);
      box(ctx,x-r*.6,y-r*.8,r*1.2,r*1.6,s.color);
    }
    ctx.globalAlpha=1;
    const list=g.things.filter(t=>!t.dead).sort((a,b)=>a.y-b.y);
    let drawn=false;
    for(const t of list){
      if(!drawn&&(t.y>g.p.y)){this.slop(g);drawn=true;}
      this.thing(t,g);
    }
    if(!drawn)this.slop(g);
    for(const s of this.ghosts){
      const [x,y]=this.screen(s.x,s.y),q=1-s.age/9,k=s.r*this.z/s.sprite.r*q;
      stamp(ctx,s.sprite,x,y-this.r*this.z*.5*(1-q),(s.flip?-k:k)*(2-q),k*q);
    }
    if(g.moon)this.moon(g);
    for(const b of this.bits){
      const [x,y]=this.screen(b.x,b.y),s=Math.max(1,b.size*this.z*Math.min(1,b.life/12)),top=y-b.z*this.z*.6;
      if(x<-s||top<-s||x>w||top>h)continue;
      box(ctx,x-s/2,top-s*.8,s,s*.8,'#'+b.color);
      box(ctx,x-s/2,top,s,s*.6,this.dark(b.color));
    }
    for(const s of this.pops){
      const [x,y]=this.screen(s.x,s.y);
      text(ctx,s.words,x,y-this.r*this.z*1.2-s.age*this.dot*.4,this.dot*(s.age<5?1.5:1),s.color);
    }
    this.midX=midX;this.midY=midY;
    if(this.white>8){ctx.globalAlpha=(this.white-8)*.12;box(ctx,0,0,w,h,'#ffffff');ctx.globalAlpha=1;}
  }
  shades=new Map();
  dark(c){
    if(!this.shades.has(c))this.shades.set(c,'#'+mix(c,'1c1530',.32));
    return this.shades.get(c);
  }

  // Buttons are drawn here and laid over with real, focusable ones by the app.
  button(id,label,x,y,w,h,words,main){
    const {ctx,dot:d}=this,down=this.ui.down===id,hot=this.ui.hover===id,o=down?d:0;
    box(ctx,x-d,y-d,w+2*d,h+4*d,ink);
    box(ctx,x,y+h-d,w,3*d,main?'#a3237f':'#3b2f63');
    box(ctx,x,y+o,w,h,main?hot?'#ff8fd2':'#f24db4':hot?'#7d6cc0':'#5f51a0');
    box(ctx,x,y+o,w,d,main?'#ffc4e8':'#9f92dc');
    if(words)text(ctx,words,x+w/2,y+o+(h-7*(main?2:1)*d)/2,d*(main?2:1),'#ffffff');
    this.buttons.push({id,label,area:[x,y,w,h]});
  }
  icons(paused){
    const {ctx,dot:d}=this,w=this.canvas.width,s=15*d;
    this.button('pause',paused?'Resume':'Pause',w-s-3*d,3*d,s,s);
    const x=w-s-3*d,y=3*d;
    if(paused)for(let i=0;i<4;i++)box(ctx,x+(5+i)*d+d,y+(4+i)*d,d,(7-2*i)*d,'#ffffff');
    else for(const i of [4.5,8.5])box(ctx,x+i*d,y+4*d,2*d,7*d,'#ffffff');
    this.sound(x-s-3*d,y,s);
  }
  sound(x,y,s){
    const {ctx,dot:d,ui}=this;
    this.button('sound',ui.mute?'Turn sound on':'Turn sound off',x,y,s,s);
    box(ctx,x+3*d,y+6*d,2*d,3*d,'#ffffff');box(ctx,x+5*d,y+5*d,d,5*d,'#ffffff');box(ctx,x+6*d,y+4*d,d,7*d,'#ffffff');
    if(ui.mute)for(let i=0;i<4;i++){box(ctx,x+(8+i)*d,y+(5.5+i)*d,d,d,'#ff8f9c');box(ctx,x+(11-i)*d,y+(5.5+i)*d,d,d,'#ff8f9c');}
    else{box(ctx,x+8*d,y+6*d,d,3*d,'#ffffff');box(ctx,x+10*d,y+5*d,d,5*d,'#ffffff');}
  }
  // The menu of the run: what is edible is lit, the rest is still a shadow.
  ladder(g,y){
    const {ctx,dot:d}=this,w=this.canvas.width,cell=Math.min(20*d,(w-6*d)/9),left=(w-cell*9)/2,k=g.tier;
    const from=k?kinds[k].r:.8,to=k<MOON?kinds[k+1].r:1e9;
    const part=k<MOON?clamp(Math.log(Math.max(g.p.r,from)/from)/Math.log(to/from),0,1):1;
    ctx.globalAlpha=.82;
    box(ctx,left-2*d,y,cell*9+4*d,cell+5*d,ink);
    ctx.globalAlpha=1;
    for(let i=0;i<9;i++){
      const s=portrait(i,themeOf(g)),fit=Math.min(cell*.82/s.w,cell*.82/s.h),x=left+cell*(i+.5);
      const eaten=i===KING?g.kingEaten:g.p.r>kinds[i].r||i<k;
      const hop=i===k&&this.banner?Math.abs(Math.sin(this.t*.2))*2*d:0;
      const bottom=y+d+cell*.94-hop;
      stamp(ctx,s,x-(s.w/2-s.ox)*fit,bottom-(s.h-s.oy)*fit,fit,fit,eaten?'':'#5d5288',eaten&&i===k?d*.7:0,lime);
    }
    box(ctx,left,y+cell+2*d,cell*9,2*d,'#3b2f63');
    box(ctx,left,y+cell+2*d,cell*Math.min(9,k+.5+part),2*d,lime);
    return y+cell+7*d;
  }
  hud(ui){
    const {ctx,dot:d}=this,{g}=ui,w=this.canvas.width,p=g.p;
    text(ctx,size(p.r).toFixed(1)+' M',5*d,5*d,2*d,pink,0);
    const left=Math.max(0,Math.ceil((MOONFALL-g.time)/60)),late=left<=30;
    const clock=g.moon?'NOW!':Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    const cx=w*.47,m=art.moon(),k=13*d/m.w;
    stamp(ctx,m,cx-10*d,10*d+(m.oy-m.h/2)*k,k);
    text(ctx,clock,cx-d,6.5*d,d*(late&&this.t%30<15?1.5:1.25),late?'#ff8f9c':cream,0);
    this.icons(false);
    let y=this.ladder(g,21*d);
    for(const id in g.powers){
      const s=art.relic(id),k=12*d/s.w,wide=44*d,x=w/2-wide/2;
      box(ctx,x+5*d,y+4*d,wide,5*d,ink);
      box(ctx,x+6*d,y+5*d,(wide-2*d)*g.powers[id]/POWER,3*d,g.powers[id]<120&&this.t%12<6?'#ffffff':gold);
      stamp(ctx,s,x,y+7*d+(s.oy-s.h/2)*k,k,k,'',d*.7,ink);
      y+=13*d;
    }
    this.point(g);
    const b=this.banner;
    if(b){
      const pop=b.age<8?1.25-.03*b.age:1,size=Math.min(2,(w-30*d)/(measure(b.head)*d)),{height:h}=this.canvas;
      // Above the slop on tall screens, below it on wide ones.
      const y=w>h?h-74*d:Math.max(h*.2,66*d);
      ctx.globalAlpha=b.age>115?(130-b.age)/15:1;
      const s=b.sprite,k=26*d*pop/Math.max(s.w,s.h);
      stamp(ctx,s,w/2+(s.ox-s.w/2)*k,y+13*d+(s.oy-s.h/2)*k,k,k,'',d,'#ffffff');
      text(ctx,b.head,w/2,y+31*d,d*size*pop,gold);
      text(ctx,b.line,w/2,y+49*d,d,cream);
      ctx.globalAlpha=1;
    }
    if(ui.hint&&!b){
      const y=this.canvas.height*.76;
      text(ctx,ui.touch?'DRAG TO STEER':'MOVE THE MOUSE OR USE THE ARROWS',w/2,y,d,cream);
      text(ctx,'EAT WHAT GLOWS GREEN',w/2,y+13*d,d,lime);
      text(ctx,'RUN FROM RED',w/2,y+26*d,d,'#ff8f9c');
    }
    if(ui.stick){
      const {x,y,dx,dy}=ui.stick,r=20*d;
      ctx.globalAlpha=.35;
      box(ctx,x-r*.7,y-r,r*1.4,r*2,cream);box(ctx,x-r,y-r*.7,r*.3,r*1.4,cream);box(ctx,x+r*.7,y-r*.7,r*.3,r*1.4,cream);
      ctx.globalAlpha=.8;
      box(ctx,x+dx*r-8*d,y+dy*r-8*d,16*d,16*d,'#f24db4');
      ctx.globalAlpha=1;
    }
  }
  // Point to a relic or the King when they are out of sight.
  point(g){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,top=48*d,pad=14*d;
    for(const t of g.things){
      if(t.kind!==RELIC&&t.kind!==KING)continue;
      const [x,y]=this.screen(t.x,t.y);
      if(x>0&&x<w&&y>top&&y<h+t.r*this.z*.8)continue;
      const u=clamp(x,pad,w-pad),v=clamp(y,top+pad,h-pad),s=this.picture(t,g)[0],k=(16+2*Math.sin(this.t*.2))*d/Math.max(s.w,s.h);
      box(ctx,u-11*d,v-11*d,22*d,22*d,t.kind===KING&&!canEat(g,t)?red:gold);
      box(ctx,u-10*d,v-10*d,20*d,20*d,ink);
      stamp(ctx,s,u+(s.ox-s.w/2)*k,v+(s.oy-s.h/2)*k,k);
    }
  }
  veil(alpha){
    this.ctx.globalAlpha=alpha;
    box(this.ctx,0,0,this.canvas.width,this.canvas.height,ink);
    this.ctx.globalAlpha=1;
  }
  title(ui){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,s=art.logo(),flat=w>h*1.2;
    const k=Math.min(w*.9/s.w,h*(flat?.4:.34)/s.h),y=h*(flat?.08:.13)+Math.sin(this.t*.04)*d*1.5;
    this.veil(.42);
    stamp(ctx,s,w/2,y+s.oy*k,k);
    text(ctx,'EAT THE OLD GAME. ALL OF IT.',w/2,y+s.h*k+7*d,d,cream);
    const bw=92*d,bh=26*d,by=h*(flat?.62:.64);
    this.button('start','Play',w/2-bw/2,by,bw,bh,ui.mode==='wait'?'...':'PLAY',true);
    if(ui.best)text(ctx,'RECORD '+size(ui.best).toFixed(1)+' M',w/2,by+bh+11*d,d,gold);
    this.sound(w-18*d,3*d,15*d);
  }
  paused(){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,x=w/2-46*d;
    this.veil(.6);
    this.icons(true);
    text(ctx,'PAUSED',w/2,h/2-52*d,3*d,cream);
    this.button('resume','Resume',x,h/2-18*d,92*d,26*d,'RESUME',true);
    this.button('leave','End this run',x,h/2+20*d,92*d,17*d,'END RUN');
  }
  result(ui){
    const {ctx,dot:d}=this,{g}=ui,{width:w,height:h}=this.canvas,won=g.over==='moon';
    this.veil(Math.min(.72,(ui.t-ui.endedAt-60)*.03));
    const list=kinds.map((kind,k)=>[k,g.ate[kind.id]]).filter(([,n])=>n);
    const cols=w>h*1.2?9:Math.min(5,Math.max(1,list.length)),rows=Math.ceil(list.length/cols),cell=Math.min(34*d,(w-12*d)/cols);
    const tall=(ui.reward?122:110)*d+rows*35*d;
    let y=Math.max(4*d,(h-tall)/2);
    const head=won?'YOU ATE THE MOON!':'THE MOON GOT YOU';
    text(ctx,head,w/2,y,d*Math.min(2,(w-10*d)/(measure(head)*d)),won?gold:'#ff8f9c');
    text(ctx,size(g.top).toFixed(1)+' M',w/2,y+21*d,4*d,pink);
    const fresh=ui.record&&this.t%40<28;
    text(ctx,ui.record?'NEW RECORD!':'RECORD '+size(ui.best).toFixed(1)+' M',w/2,y+55*d,d,fresh?lime:gold);
    y+=70*d;
    list.forEach(([k,n],i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,list.length-row*cols),x=w/2+(i%cols-(count-1)/2)*cell;
      const s=portrait(k,themeOf(g)),fit=21*d/Math.max(s.w,s.h),q=clamp((ui.t-ui.endedAt-70-i*7)/8,0,1);
      if(!q)return;
      stamp(ctx,s,x-(s.w/2-s.ox)*fit,y+row*35*d+21*d-(s.h-s.oy)*fit,fit*q,fit*(2-q),'',d*.7,cream);
      text(ctx,String(n),x,y+row*35*d+24*d,d,cream);
    });
    y+=rows*35*d+3*d;
    if(ui.reward){text(ctx,ui.reward,w/2,y,d,lime);y+=12*d;}
    this.button('again','Play again',w/2-46*d,y,92*d,26*d,'AGAIN',true);
  }
  draw(ui){
    this.ui=ui;
    this.buttons=[];
    this.scene(ui);
    if(ui.mode==='play')this.hud(ui);
    if(ui.mode==='title'||ui.mode==='wait')this.title(ui);
    if(ui.mode==='paused')this.paused();
    if(ui.mode==='over'&&ui.t-ui.endedAt>60)this.result(ui);
    if(ui.toast&&ui.t<ui.expires)text(this.ctx,ui.toast,this.canvas.width/2,this.canvas.height-14*this.dot,this.dot,lime);
  }
}
