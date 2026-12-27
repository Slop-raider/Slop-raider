import {scan,kinds,relics,size,canEat,face,shelter,minds,plenty,hunting,ranking,heading,SPARED,POWER,MOONFALL,FALL,LEAP,WIDE,TALL,
  COIN,SLIME,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,KING,MOON,RELIC,GLOB} from './world.mjs';
import {Blob,coats} from './blob.mjs';
import {Belly,depth,height} from './belly.mjs';
import {Ground} from './ground.mjs';
import {art,TURNS,CHIMNEY} from './models.mjs';
import {mix,rgb,stamp} from './voxels.mjs';
import {text,measure} from './text.mjs';
import {mark,bubble} from './marks.mjs';

const ink='#1c1530',cream='#fff6cf',gold='#ffcd39',pink='#ff8fd2',lime='#c8ff5a',red='#ff2a3c';
const crumbs={
  [COIN]:['ffe04a','ffb52a'],[SLIME]:['8df03e','3fcf4c','35b6f2'],[CHEST]:['a85a2c','ffcd39','6b3320'],
  [KNIGHT]:['b9cde6','7f97bd','f2364a'],[TREE]:['55c94f','2f9e4b','8a5433'],[HOUSE]:['fbe6c0','e2483d','8a5136'],
  [MOUNTAIN]:['8c93a8','6b7089','ffffff'],[KING]:['d92a52','ff5f74','ffcd39'],[MOON]:['f5f1e4','b9b7cc','ffffff'],
  [GLOB]:['ff5fbd','ff9ad5'],[RELIC]:['ffffff','ffe04a','46f0ff']
};
// Red can bite me and green is a snack, as with everything else.
const moods={teeth:red,scared:lime,flat:cream,'':cream};
const MARKS=3; // More faces would fill a phone.
const tags={computer:'BOT',replay:'REPLAY'};
const nth=n=>n+(['ST','ND','RD'][n-1]||'TH');
const edges={[lime]:rgb('9cf02a'),[red]:rgb('ff2a3c')};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const box=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const hex=c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join('');
export const themeOf=g=>g.seed%4;

// The picture of a thing on the ladder, and in the list at the end.
const portrait=(k,theme)=>[()=>art.coin(0),()=>art.slime(0),()=>art.chest(false),()=>art.knight(0,false),()=>art.tree(theme,0),
  ()=>art.house(0,false),()=>art.mountain(theme,0,false),art.king,art.moon][k]();

export class View{
  blob=new Blob();
  others=Array.from({length:8},()=>({blob:new Blob()}));
  // Told whenever a blob burps, and how deep from 0 to 1.
  burped=()=>{};
  constructor(canvas){
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.watch({seed:0,p:{x:0,y:0,r:1},blobs:[]});
  }
  // Point the camera at a new world.
  watch(g){
    Object.assign(this,{ground:new Ground(themeOf(g),g.seed),x:g.p.x,y:g.p.y,r:g.p.r,spring:0,bounce:0,mouth:0,look:[0,1],
      cut:new WeakMap(),lastPop:-99,bits:[],ghosts:[],pops:[],trail:[],shake:0,white:0,t:0,banner:null,toldWhy:-99,
      bellies:Array.from({length:8},()=>new Belly()),burps:[],shelters:Array(8).fill(0),popped:Array(8).fill(-99)});
    this.others.forEach((o,i)=>Object.assign(o,{look:[0,1],spring:0,baked:false,coat:coats[i]}));
  }
  resize(){
    const {width:w,height:h}=this.canvas,short=Math.min(w,h);
    this.dot=Math.max(1,Math.round(short/205));
    // Never show more than the simulation fills in.
    this.scale=Math.max(short*.066,w/(2*WIDE-1),h/.8/(2*TALL-1));
    this.midX=w/2;this.midY=h*.54;
  }
  screen(x,y){return [(x-this.x)*this.z+this.midX,(y-this.y)*this.z*.8+this.midY];}

  // Called with each event of the simulation. `who` is the blob it happened to.
  effect(type,x,g,who=g.p){
    const p=g.p;
    if(type==='in'){
      this.banner={head:'YOU ARE IN!',line:'YOU TOOK OVER '+x,sprite:art.glob(),age:0};
      return;
    }
    if(type==='lost')return this.bellies[who.i].lose(x.key);
    if(type==='eat'||type==='gulp'){
      const out=this.bellies[who.i].eat(x,who);
      if(out)this.burp(who,out);
      if(type==='gulp')return;
    }
    if(type==='bite'){
      this.burst({x:who.x,y:who.y,r:who.r,kind:GLOB},16,who.r*.09);
      if(x===p){
        this.bounce+=.25;this.mouth=1;
        this.pop('GULP!',who.x,who.y,lime);
      }else if(who===p){
        this.shake=1;this.white=10;this.bounce-=.5;
        this.pop('OUCH, '+x.name+'!',p.x,p.y-p.r,red);
      }
      return;
    }
    if(type==='close'||type==='spared'){
      if(x!==p&&who!==p)return;
      this.bounce-=.22;
      // Say why there was no bite, but not all the time. Returns the words.
      if(this.t-this.toldWhy<80)return;
      this.toldWhy=this.t;
      const words=type==='close'?'TOO CLOSE IN SIZE':'STILL SAFE';
      // Under the slop, clear of the names and faces.
      this.pop(words,p.x,p.y,type==='close'?cream:'#9fe8ff',true);
      return words;
    }
    if(type==='feast'){
      this.burst(x,40,x.r*.13);
      this.shake=who===p?1.4:.5;
      this.banner={head:who===p?'YOU BIT THE KING!':who.name+' BIT THE KING',line:p.bit||who===p?'NOW BE THE BIGGEST FOR THE MOON':'HE SHRINKS. GET YOUR BITE!',
        sprite:art.king(),age:0};
      return;
    }
    if(type==='over'){
      // Everybody watches the winner.
      this.shake=1.6;
      if(who===p){this.mouth=1;this.bounce=1;}
      this.bellies[x.i].eat({kind:MOON,r:kinds[MOON].r},x);
      const at=x.r*.16;
      this.burst({...x,kind:MOON},70,at);
      for(const kind of [COIN,RELIC,SLIME])this.burst({...x,kind},22,at);
      return;
    }
    // What the others eat just falls apart.
    if(who!==p){if(type==='eat'&&x.r>p.r*.2)this.burst(x,4,x.r*.1);return;}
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
      if(last&&p.bit)return;
      this.banner={head:last?kinds[x].plural:'EAT '+kinds[x].plural,line:last?'NOW YOU ARE BIGGER!':'YOU ARE BIG ENOUGH',
        sprite:portrait(x,themeOf(g)),age:0};
    }else if(type==='king'){this.shake=1;this.banner={head:'THE SLOP KING',line:'OUTGROW HIM. ONE BITE EACH',sprite:art.king(),age:0};}
    else if(type==='moon')this.banner={head:'THE MOON FALLS',line:'THE BIGGEST BLOB EATS IT',sprite:art.moon(),age:0};
  }
  pop(words,x,y,color,below=false){
    if(this.pops.length>5)this.pops.shift();
    this.pops.push({words,x,y,color,below,age:0});
  }
  burst({x,y,kind,r},count,v){
    const colors=crumbs[kind]||crumbs[GLOB];
    for(let i=0;i<count&&this.bits.length<170;i++){
      const a=Math.random()*6.283,s=v*(.3+Math.random());
      this.bits.push({x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,z:r*(.3+Math.random()),vx:Math.cos(a)*s,vy:Math.sin(a)*s,
        vz:v*(.8+Math.random()*1.4),fall:v*.075,size:v*(.9+Math.random()*1.3),color:colors[i%colors.length],life:26+Math.random()*24});
    }
  }
  burp(b,meal){
    const mine=b===this.mine,deep=depth(meal.r),[lx,ly]=this.facing(b);
    if(mine){this.mouth=Math.max(this.mouth,.5+.5*deep);this.bounce+=.03+.09*deep;}
    this.burps.push({x:b.x+lx*b.r*.8,y:b.y+ly*b.r*.8,z:b.r*.5,vx:b.vx*.5+lx*b.r*.012,vy:b.vy*.5+ly*b.r*.012,up:b.r*.022,
      r:b.r*(.13+.17*deep),age:0});
    this.burped(b,deep);
  }
  facing(b){return b===this.mine?this.look:this.others[b.i].look;}
  dust(p){
    for(let i=0;i<14;i++){
      const a=i*.449;
      this.bits.push({x:p.x+Math.cos(a)*p.r,y:p.y+Math.sin(a)*p.r,z:0,vx:Math.cos(a)*p.r*.09,vy:Math.sin(a)*p.r*.09,
        vz:p.r*.03,fall:p.r*.003,size:p.r*.16,color:'fff6cf',life:18});
    }
  }
  // One tick of everything that only matters to the eye.
  step(g){
    const p=g.p,seen=g.over?g.champ:p;
    this.t++;
    if(seen!==p&&this.t%6===0)scan(g,seen);
    this.x+=(seen.x-this.x)*.2;this.y+=(seen.y-this.y)*.2;
    this.r*=(seen.r/this.r)**.045;
    this.bounce+=-this.spring*.13;this.bounce*=.84;this.spring+=this.bounce*.55;
    this.spring=clamp(this.spring,-.45,.45);
    this.shake*=.88;
    if(this.white)this.white--;
    const [lx,ly]=heading[p.way],[ax,ay]=this.look,n=Math.hypot(ax+(lx-ax)*.2,ay+(ly-ay)*.2)||1;
    this.look=[(ax+(lx-ax)*.2)/n,(ay+(ly-ay)*.2)/n];
    for(const b of g.blobs)if(b!==p){
      const o=this.others[b.i],[u,v]=heading[b.way],[a,c]=o.look,n=Math.hypot(a+(u-a)*.2,c+(v-c)*.2)||1;
      o.look=[(a+(u-a)*.2)/n,(c+(v-c)*.2)/n];
    }
    this.mine=p;
    for(const b of g.blobs){
      const meal=this.bellies[b.i].step(b);
      if(meal)this.burp(b,meal);
    }
    // A bubble that has run out pops like a burp.
    if(!g.over)for(const b of g.blobs){
      const left=shelter(b);
      if(!left&&this.shelters[b.i]&&this.t-this.popped[b.i]>60){
        this.popped[b.i]=this.t;
        this.burps.push({x:b.x,y:b.y,z:b.r*.3,vx:b.vx,vy:b.vy,up:0,r:b.r*1.2,age:45});
      }
      this.shelters[b.i]=left;
    }
    for(const s of this.burps){s.age++;s.x+=s.vx;s.y+=s.vy;s.z+=s.up;s.vx*=.94;s.vy*=.94;}
    this.burps=this.burps.filter(s=>s.age<52);
    // Open wide when something tasty is in front.
    let near=0;
    for(const t of g.things)if(t.r>p.r*.25&&canEat(p,t)){
      const dx=t.x-p.x,dy=t.y-p.y;
      if(Math.abs(dx)<2.4*p.r&&Math.abs(dy)<2.4*p.r&&dx*lx+dy*ly>0)near=.85;
    }
    if(g.moon&&g.champ===p&&g.moon.wait<90)near=1;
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
        end:this.t+90,color:p.powers.sauce?'#ff8a2a':'#f24db4'});
    }
    this.trail=this.trail.filter(s=>s.end>this.t);
    if(p.powers.sauce&&this.t%2===0)this.bits.push({x:p.x,y:p.y,z:p.r*.4,vx:(Math.random()-.5)*p.r*.05-p.vx*.2,vy:(Math.random()-.5)*p.r*.05-p.vy*.2,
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
    const {ctx,z,dot}=this,p=g.p,food=canEat(p,t),[sx,sy]=this.screen(t.x,t.y);
    if(!minds(p,t)&&!g.over)return;
    let grow=1,lift=0;
    if(t.key>0)grow=g.over?1:Math.min(1,(plenty(p,t.kind)-t.rare)*8);
    else grow=Math.min(1,(g.time-t.born+3)/14);
    if(t.lands>g.time){lift=(t.lands-g.time)/40*t.r*17;grow=1;}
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
    else if(t.kind===KING&&!p.bit||t.hunts&&t.kind!==KING&&(active||t.r<2.6*p.r)){edge=dot*(active?1.5:1);color=active&&this.t%10<4?'#ffd0d0':red;}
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
  // The last meals of a blob that was just drawn at (x, y).
  swallowed(g,b,blob,x,y,r){
    const {ctx,t}=this,belly=this.bellies[b.i];
    if(!belly.list.length)return;
    const [lx,ly]=this.facing(b),lean=clamp(belly.lean*.3,-.6,.6),low=hex(blob.pal[0]);
    // Behind the face, side by side.
    const all=belly.list.map(m=>{
      const a=[0,-.9,.9][m.slot],cos=Math.cos(a),sin=Math.sin(a);
      return {m,at:blob.at(-(lx*cos-ly*sin)*.72,-(ly*cos+lx*sin)*.72,x,y,r)};
    }).sort((a,b)=>a.at[1]-b.at[1]);
    for(const {m,at:[u,v]} of all){
      const up=height(m),beat=t*.17+m.slot*2+b.i;
      if(up<=0)continue;
      const s=art.rest(m.kind,themeOf(g),m.royal?3:m.kind===SLIME?m.look%3:m.look,m.kind===KNIGHT?[-1,0,1,0][Math.floor(t/5+m.slot)&3]:0);
      const k=m.size*r/s.r,sy=k*up*(1+.07*Math.sin(beat)),c=lean+.09*Math.sin(beat*.8),w=(s.w-4)*k*.5;
      // It leans over from the foot up.
      ctx.setTransform(1,0,c,1,u,v);
      stamp(ctx,s,0,0,k,sy);
      ctx.setTransform(1,0,0,1,0,0);
      // The slop closes around it.
      const rim=r*.055,foot=v+(s.h-s.oy)*sy;
      box(ctx,u-w*.8,foot-rim*1.2,w*1.6,rim,low);
      if(m.kind===HOUSE&&up>.6){
        const [cx,cy]=CHIMNEY,alpha=ctx.globalAlpha;
        for(let i=0;i<3;i++){
          const q=(t*.016+i/3)%1,z=r*(.09+.13*q),h=cy*sy-q*r*.75;
          ctx.globalAlpha=alpha*.8*(1-q);
          box(ctx,u+cx*k+c*cy*sy-belly.lean*q*r*.4+Math.sin(q*6+i)*r*.05-z/2,v+h-z/2,z,z,'#efeaf6');
        }
        ctx.globalAlpha=alpha;
      }
    }
    blob.crowned(ctx,x,y,r);
  }
  // The bubble of a blob that nobody can bite, for as long as it lasts. Returns how far it
  // reaches above the blob, in the blob's own radii.
  soap(g,b,x,y,r){
    const left=shelter(b);
    if(!left||g.over)return 0;
    const size=1.12+.55*Math.min(1,left/SPARED);
    // The last second and a half flickers.
    this.ctx.globalAlpha=left<90&&this.t%10<4?.45:.95;
    bubble(this.ctx,x,y-r*.2,r*size);
    this.ctx.globalAlpha=1;
    return size+.2;
  }
  bubble(s){
    const {ctx}=this,[x,y0]=this.screen(s.x,s.y),y=y0-s.z*this.z*.6,r=s.r*this.z*Math.min(1,.3+s.age/12),w=this.canvas.width,h=this.canvas.height;
    if(r<1||x<-r*2||y<-r*2||x>w+r*2||y>h+r*2)return;
    const e=Math.max(1,r*.18);
    if(s.age>45){
      // Pop!
      const o=r*(1+(s.age-45)*.12);
      for(let i=0;i<8;i++)box(ctx,x+Math.cos(i*.785)*o-e/2,y+Math.sin(i*.785)*o-e/2,e,e,'#f4ffd0');
      return;
    }
    ctx.globalAlpha=.35;
    box(ctx,x-r*.7,y-r,r*1.4,r*2,lime);box(ctx,x-r,y-r*.7,r*.3,r*1.4,lime);box(ctx,x+r*.7,y-r*.7,r*.3,r*1.4,lime);
    ctx.globalAlpha=.95;
    for(const o of [-1,1]){
      box(ctx,x-r*.7,y+o*r-e/2,r*1.4,e,'#f4ffd0');box(ctx,x+o*r-e/2,y-r*.7,e,r*1.4,'#f4ffd0');
    }
    box(ctx,x-r*.5,y-r*.55,r*.4,r*.3,'#ffffff');
    ctx.globalAlpha=1;
  }
  slop(g){
    const {ctx,z}=this,p=g.p,[x,y]=this.screen(p.x,p.y),r=p.r*z,{powers}=p;
    this.shadow(x+r*.1,y+r*.1,r*(p.leap?.75:1.04),p.leap?.2:.3);
    const speed=Math.hypot(p.vx,p.vy)/(p.r*.112);
    this.blob.bake({t:this.t,look:this.look,stretch:clamp(speed,0,1.6),squash:clamp(this.spring+(p.leap?.18*Math.sin(p.leap/LEAP*6.28):0),-.45,.45),
      mouth:clamp(this.mouth,0,1),blink:this.t%190<6,crown:p.bit,white:this.white>5,power:powers.sauce?'sauce':powers.mirror?'mirror':''});
    if(powers.tap)for(let i=0;i<3;i++){
      const q=1-(this.t*.02+i/3)%1;
      for(let j=0;j<14;j++){
        const a=j*.449+i,s=r*.12;
        ctx.globalAlpha=.7*(1-q);
        box(ctx,x+Math.cos(a)*r*(1+6*q)-s/2,y+Math.sin(a)*r*(1+6*q)*.8-s/2,s,s,'#94ffff');
      }
      ctx.globalAlpha=1;
    }
    const swing=back=>powers.fang&&this.blades(g,x,y,r,back);
    swing(true);
    // Blink while nothing can hurt it.
    if(p.safe&&!this.white&&this.t%8<3)ctx.globalAlpha=.55;
    const puffed=r*(1+Math.abs(this.spring)*.1);
    this.blob.draw(ctx,x,y-p.z*z*.6,puffed);
    this.swallowed(g,p,this.blob,x,y-p.z*z*.6,puffed);
    ctx.globalAlpha=1;
    swing(false);
  }
  blades(g,x,y,r,back){
    for(const s of [0,32]){
      const way=1+(g.time+s)%64,[u,v]=heading[way];
      if(v<0===back)stamp(this.ctx,art.fang(Math.round((way-1)/2)%TURNS),x+u*r*1.85,y+v*r*1.85*.8-r*.35,r*.95/100,r*.95/100,'',this.dot,'#ffffff');
    }
  }
  // The others are baked in turns, one per frame, because it is a lot of work.
  rival(g,b){
    const {ctx,z,dot:d}=this,[x,y]=this.screen(b.x,b.y),r=Math.max(b.r*z,3*d),{width:w,height:h}=this.canvas,o=this.others[b.i],{powers}=b;
    if(x<-r*2-40*d||x>w+r*2+40*d||y<-r*2||y>h+r*2+20*d)return;
    const look=face(g.p,b),mood=moods[look],state=mood+b.bit+!!powers.sauce+!!powers.mirror;
    if(!o.baked||this.t%8===b.i&&this.last!==this.t||o.state!==state){
      o.baked=true;o.state=state;
      o.blob.bake({t:this.t+b.i*40,look:o.look,stretch:b.input?1:0,squash:.08*Math.sin(this.t*.1+b.i),mouth:mood===red?.7:.1,blink:(this.t+b.i*50)%190<8,
        crown:b.bit,white:false,power:powers.sauce?'sauce':powers.mirror?'mirror':'',coat:o.coat,line:edges[mood]});
    }
    this.shadow(x+r*.1,y+r*.1,r*(b.leap?.75:1.04),b.leap?.2:.3);
    if(powers.fang)this.blades(g,x,y,r,true);
    if(b.safe&&this.t%8<3)ctx.globalAlpha=.55;
    const hop=b.z*z*.6;
    // See through a giant that hides the slop.
    const [px,py]=this.screen(g.p.x,g.p.y);
    if(b.y>g.p.y&&Math.abs(x-px)<r&&y-r<py&&r>g.p.r*z*1.5)ctx.globalAlpha=.6;
    const puffed=r*(1+.03*Math.sin(this.t*.13+b.i));
    o.blob.draw(ctx,x,y-hop,puffed);
    this.swallowed(g,b,o.blob,x,y-hop,puffed);
    ctx.globalAlpha=1;
    if(powers.fang)this.blades(g,x,y,r,false);
    const top=Math.max(1.35,this.soap(g,b,x,y-hop,r));
    if(!this.names||x<0||x>w||y<50*d||y>h+r*.5)return;
    this.labels.push([b,x,Math.max(y-hop-r*top-(tags[b.kind]?20:11)*d,58*d),mood,look]);
  }
  moon(g){
    const {ctx,z}=this,m=g.moon;
    if(g.over)return;
    const [x,y]=this.screen(m.x,m.y),left=Math.max(0,m.wait)/FALL,r=m.r*z;
    this.shadow(x,y,r*(1-left*.75),.15+.4*(1-left));
    const high=left*left*(this.canvas.height*1.5+r*2);
    // Something this big has to come down slowly enough to see it.
    if(left<.35)this.shake=Math.max(this.shake,.35*(1-left));
    stamp(ctx,art.moon(),x,y-high-r*.1,r/art.moon().r,r/art.moon().r,'',this.dot*1.5,g.champ===g.p?lime:gold);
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
    this.names=ui.mode==='play'||ui.mode==='wait'&&!!ui.round&&!g.over||ui.mode==='paused'||ui.mode==='over'&&ui.t-ui.endedAt<=60;
    this.labels=[];
    for(const t of [...g.things.filter(t=>!t.dead),...g.blobs].sort((a,b)=>a.y-b.y)){
      if(t===g.p)this.slop(g);
      else if(t.powers)this.rival(g,t);
      else this.thing(t,g);
    }
    // My own bubble shows even under a giant.
    const [mx,my]=this.screen(g.p.x,g.p.y);
    this.soap(g,g.p,mx,my-g.p.z*this.z*.6,g.p.r*this.z);
    this.last=this.t;
    // Only the closest rivals wear a face, counted from skin to skin.
    const gap=b=>Math.hypot(b.x-g.p.x,b.y-g.p.y)-b.r;
    const marked=g.over?[]:this.labels.filter(l=>l[4]).sort((a,b)=>gap(a[0])-gap(b[0])).slice(0,MARKS);
    for(const [b,x,y,mood] of this.labels){
      const edge=(measure(b.name)/2+2)*this.dot,at=clamp(x,edge,w-edge);
      text(ctx,b.name,at,y,this.dot,mood);
      if(tags[b.kind])text(ctx,tags[b.kind],at,y+10*this.dot,this.dot,'#a99bd8');
    }
    for(const [b,x,y,mood,look] of marked){
      const c=mark(look,mood),d=this.dot,at=clamp(x,9*d,w-9*d);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(c,Math.round(at-7.5*d),Math.round(y-15*d+Math.sin(this.t*.12+b.i)*d),c.width*d,c.height*d);
    }
    for(const s of this.ghosts){
      const [x,y]=this.screen(s.x,s.y),q=1-s.age/9,k=s.r*this.z/s.sprite.r*q;
      stamp(ctx,s.sprite,x,y-this.r*this.z*.5*(1-q),(s.flip?-k:k)*(2-q),k*q);
    }
    for(const s of this.burps)this.bubble(s);
    if(g.moon)this.moon(g);
    for(const b of this.bits){
      const [x,y]=this.screen(b.x,b.y),s=Math.max(1,b.size*this.z*Math.min(1,b.life/12)),top=y-b.z*this.z*.6;
      if(x<-s||top<-s||x>w||top>h)continue;
      box(ctx,x-s/2,top-s*.8,s,s*.8,'#'+b.color);
      box(ctx,x-s/2,top,s,s*.6,this.dark(b.color));
    }
    for(const s of this.pops){
      const [x,y]=this.screen(s.x,s.y);
      text(ctx,s.words,x,s.below?y+this.r*this.z*1.3:y-this.r*this.z*1.2-s.age*this.dot*.4,this.dot*(s.age<5?1.5:1),s.color);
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
    const {ctx,dot:d}=this,w=this.canvas.width,cell=Math.min(20*d,(w-6*d)/9),left=(w-cell*9)/2,k=g.p.tier;
    const from=k?kinds[k].r:.8,to=k<MOON?kinds[k+1].r:1e9;
    const part=k<MOON?clamp(Math.log(Math.max(g.p.r,from)/from)/Math.log(to/from),0,1):1;
    ctx.globalAlpha=.82;
    box(ctx,left-2*d,y,cell*9+4*d,cell+5*d,ink);
    ctx.globalAlpha=1;
    for(let i=0;i<9;i++){
      const s=portrait(i,themeOf(g)),fit=Math.min(cell*.82/s.w,cell*.82/s.h),x=left+cell*(i+.5);
      const eaten=i===KING?g.p.bit:i===MOON?false:g.p.r>kinds[i].r||i<k;
      const hop=i===k&&this.banner?Math.abs(Math.sin(this.t*.2))*2*d:0;
      const bottom=y+d+cell*.94-hop;
      stamp(ctx,s,x-(s.w/2-s.ox)*fit,bottom-(s.h-s.oy)*fit,fit,fit,eaten?'':'#5d5288',eaten&&i===Math.min(k,MOUNTAIN)?d*.7:0,lime);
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
    const rank=1+ranking(g).indexOf(p);
    text(ctx,nth(rank)+' OF '+g.blobs.length,5*d,y,d,rank===1?gold:cream,0);
    // What counts is eaten after joining, so a big blob can still have some way to go.
    if(ui.round&&!ui.guest&&!p.bit){
      const {share}=ui.round;
      text(ctx,share<100?'VOTE '+share+'%':'IDEA: BITE THE KING',5*d,y+11*d,d,share<100?lime:gold,0);
    }
    this.joined(ui,y+24*d);
    for(const id in p.powers){
      const s=art.relic(id),k=12*d/s.w,wide=44*d,x=w/2-wide/2;
      box(ctx,x+5*d,y+4*d,wide,5*d,ink);
      box(ctx,x+6*d,y+5*d,(wide-2*d)*p.powers[id]/POWER,3*d,p.powers[id]<120&&this.t%12<6?'#ffffff':gold);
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
      this.fit(b.line,y+49*d,cream);
      ctx.globalAlpha=1;
    }
    if(ui.hint&&!b){
      const y=this.canvas.height*.76;
      text(ctx,ui.touch?'DRAG TO STEER':'MOUSE OR ARROWS TO STEER',w/2,y,d,cream);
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
  // Point to a relic, the King, the moon and the nearest rival when they are out of sight.
  point(g){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,p=g.p,top=48*d,pad=14*d;
    const point=(t,color,paint,name)=>{
      const [x,y]=this.screen(t.x,t.y),r=t.r*this.z;
      if(x>-r*.5&&x<w+r*.5&&y>top-r*.4&&y<h+r*.6)return;
      const u=clamp(x,pad,w-pad),v=clamp(y,top+pad,h-pad-(name?8*d:0)),n=Math.hypot(x-u,y-v)||1;
      // Three dots lead the way.
      for(let i=1;i<4;i++){
        const s=(5-i)*d,o=(9+i*3)*d;
        box(ctx,u+(x-u)/n*o-s/2,v+(y-v)/n*o-s/2,s,s,color);
      }
      box(ctx,u-11*d,v-11*d,22*d,22*d,color);
      box(ctx,u-10*d,v-10*d,20*d,20*d,ink);
      paint(u,v);
      if(name)text(ctx,name,clamp(u,(measure(name)/2+2)*d,w-(measure(name)/2+2)*d),v+13*d,d,color);
    };
    let near;
    for(const b of g.blobs)if(b!==p&&(!near||Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(near.x-p.x,near.y-p.y)))near=b;
    const look=near&&face(p,near);
    if(near)point(near,moods[look],(u,v)=>{
      const [low,mid,high]=this.others[near.i].coat.map(hex);
      box(ctx,u-7*d,v-3*d,14*d,9*d,low);box(ctx,u-5*d,v-6*d,10*d,10*d,mid);box(ctx,u-7*d,v-3*d,14*d,6*d,mid);box(ctx,u-4*d,v-5*d,5*d,2*d,high);
      for(const o of [-4,1]){box(ctx,u+o*d,v-2*d,3*d,4*d,'#ffffff');box(ctx,u+(o+1)*d,v-d,d,2*d,ink);}
      // The same mouths as on the marks.
      if(look==='teeth'){box(ctx,u-5*d,v+3*d,10*d,2*d,ink);for(const o of [-4,-1,2])box(ctx,u+o*d,v+3*d,2*d,2*d,'#ffffff');}
      else if(look==='scared')box(ctx,u-d,v+3*d,2*d,2*d,ink);
      else if(look==='flat')box(ctx,u-3*d,v+3*d,6*d,d,ink);
    },near.name);
    for(const t of g.things){
      if(t.dead||t.kind!==KING&&(t.kind!==RELIC||t.prey&&t.prey!==p&&!minds(p,t)))continue;
      if(t.kind===KING&&p.bit)continue;
      const s=this.picture(t,g)[0],k=(16+2*Math.sin(this.t*.2))*d/Math.max(s.w,s.h);
      point(t,t.kind===KING&&!canEat(p,t)?red:gold,(u,v)=>stamp(ctx,s,u+(s.ox-s.w/2)*k,v+(s.oy-s.h/2)*k,k));
    }
    if(g.moon&&g.champ!==p){
      const s=art.moon(),k=16*d/Math.max(s.w,s.h);
      point(g.moon,gold,(u,v)=>stamp(ctx,s,u+(s.ox-s.w/2)*k,v+(s.oy-s.h/2)*k,k));
    }
  }
  veil(alpha){
    this.ctx.globalAlpha=alpha;
    box(this.ctx,0,0,this.canvas.width,this.canvas.height,ink);
    this.ctx.globalAlpha=1;
  }
  // One line in the middle, a bit smaller if the screen is narrow.
  fit(words,y,color){
    const {ctx,dot:d}=this,{width:w}=this.canvas;
    text(ctx,words,w/2,y,Math.min(d,(w-6*d)/measure(words)),color);
  }
  logo(flat){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,s=art.logo();
    const k=Math.min(w*.9/s.w,h*(flat?.4:.34)/s.h),y=h*(flat?.06:.13)+Math.sin(this.t*.04)*d*1.5;
    this.veil(.42);
    stamp(ctx,s,w/2,y+s.oy*k,k);
    return y+s.h*k;
  }
  title(ui){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,flat=w>h*1.2,y=this.logo(flat);
    this.fit('EAT YOUR FRIENDS. THEN THE MOON.',y+7*d,cream);
    const bw=92*d,by=h*(flat?.58:.62);
    this.button('start','Play',w/2-bw/2,by,bw,26*d,'PLAY',true);
    this.button('invite','Invite: copy a link for a friend',w/2-bw/2,by+33*d,bw,17*d,'INVITE');
    const note=ui.knock?ui.knock+' WAITS FOR YOU!':ui.invited?'PLAY TO JOIN YOUR FRIEND':'';
    if(note)this.fit(note,by-12*d,lime);
    if(ui.best)text(ctx,'RECORD '+size(ui.best).toFixed(1)+' M',w/2,by+57*d,d,gold);
    this.sound(w-18*d,3*d,15*d);
  }
  // Who has just come in, for a few seconds.
  joined(ui,y){
    ui.joined.filter(j=>j.until>ui.t).forEach(({blob:b},i)=>{
      const {dot:d}=this,color=hex(this.others[b.i].coat[2]);
      text(this.ctx,b.name+' JOINED',5*d,y+i*11*d,d,color,0);
    });
  }
  // No spot yet: watch a round, and see how long it takes.
  wait(ui){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,flat=w>h*1.2,{queue,round}=ui,dots='.'.repeat(1+Math.floor(this.t/20)%3);
    if(!round){
      const y=Math.max(this.logo(flat)+8*d,h*(flat?.46:.5));
      if(!queue)return text(ctx,'JOINING'+dots,w/2,y,d,cream);
      this.queue(ui,y,dots);
      return this.exits(queue,y+30*d);
    }
    ctx.globalAlpha=.7;
    box(ctx,0,0,w,45*d,ink);
    ctx.globalAlpha=1;
    if(!queue)return;
    this.queue(ui,6*d,dots);
    this.fit(ui.g.over?ui.g.champ.name+' ATE THE MOON!':'WATCHING '+ui.g.p.name,34*d,pink);
    this.joined(ui,50*d);
    this.exits(queue,h-(queue.name&&!flat?70:44)*d,flat);
  }
  queue(ui,y,dots){
    const {ctx,dot:d}=this,{width:w}=this.canvas,{name,ahead,left,at}=ui.queue,s=Math.ceil(left-(ui.t-at)/60);
    const head=name?'A SPOT NEXT TO '+name:'EVERY ROUND IS FULL';
    text(ctx,head,w/2,y,Math.min(2*d,(w-10*d)/measure(head)),gold);
    this.fit(s>0?(name?'NEXT ROUND WITHIN ':'YOU ARE IN WITHIN ')+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+(ahead?'. '+ahead+' BEFORE YOU':'')
      :left?'ANY MOMENT NOW'+dots:'WAITING FOR '+(name||'A SPOT')+dots,y+17*d,cream);
  }
  // Next to each other on a wide screen, to keep the view free.
  exits(queue,y,flat){
    const {dot:d}=this,x=this.canvas.width/2-46*d,side=flat&&queue.name?48*d:0;
    if(queue.name)this.button('now','Play now without waiting',x-side,y,92*d,26*d,'PLAY NOW',true);
    this.button('back','Back',x+side,y+(queue.name&&!side?33*d:0),92*d,(side?26:17)*d,'BACK');
  }
  paused(ui){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,x=w/2-46*d;
    this.veil(.6);
    this.icons(true);
    text(ctx,ui.round?'TAKE A BREAK':'PAUSED',w/2,h/2-52*d,Math.min(3*d,(w-10*d)/measure('TAKE A BREAK')),cream);
    if(ui.round)text(ctx,'THE OTHERS PLAY ON',w/2,h/2-28*d,d,'#ff8f9c');
    this.button('resume','Resume',x,h/2-14*d,92*d,26*d,'RESUME',true);
    this.button('leave','Leave this round',x,h/2+24*d,92*d,17*d,'LEAVE');
  }
  result(ui){
    const {ctx,dot:d}=this,{g}=ui,{width:w,height:h}=this.canvas,p=g.p,won=g.champ===p,flat=w>h*1.2;
    this.veil(Math.min(.78,(ui.t-ui.endedAt-60)*.03));
    const list=kinds.map((kind,k)=>[k,p.ate[kind.id]]).filter(([,n])=>n);
    const cols=flat?9:Math.min(5,Math.max(1,list.length)),rows=Math.ceil(list.length/cols),cell=Math.min(34*d,(w-12*d)/cols);
    const note=ui.reward||(ui.knock?ui.knock+' WAITS FOR YOU!':'');
    const tall=(note?149:137)*d+rows*31*d-(flat?14*d:0);
    let y=Math.max(4*d,(h-tall)/2);
    const head=won?'YOU ATE THE MOON!':g.champ.name+' ATE THE MOON';
    text(ctx,head,w/2,y,d*Math.min(2,(w-10*d)/(measure(head)*d)),won?gold:cream);
    y+=19*d;
    // My size next to the top 3 when there is room for it, or above.
    const table=ranking(g),mine=table.indexOf(p),mx=flat?w/2-68*d:w/2,tx=flat?w/2+58*d:w/2;
    const my=ui.record?'NEW RECORD!':'RECORD '+size(ui.best).toFixed(1)+' M';
    text(ctx,size(p.r).toFixed(1)+' M',mx,y,3*d,pink);
    text(ctx,nth(mine+1)+' - '+my,mx,y+25*d,d,ui.record&&this.t%40<28?lime:gold);
    if(!flat)y+=37*d;
    table.slice(0,3).forEach((b,i)=>{
      const wide=66*d,row=y+i*11*d,color=b===p?pink:cream;
      box(ctx,tx-wide-2*d,row-2*d,2*wide+4*d,10*d,b===p?'#4a2560':'#2b2147');
      text(ctx,String(i+1),tx-wide+d,row,d,gold,0);
      text(ctx,b===p?'YOU':b.name,tx-wide+10*d,row,d,color,0);
      // Labels, so nobody mistakes the computer for a friend.
      if(tags[b.kind])text(ctx,tags[b.kind],tx+32*d,row,d,'#a99bd8',1);
      text(ctx,size(b.r).toFixed(1)+' M',tx+wide-d,row,d,color,1);
    });
    y+=flat?45*d:38*d;
    list.forEach(([k,n],i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,list.length-row*cols),x=w/2+(i%cols-(count-1)/2)*cell;
      const s=portrait(k,themeOf(g)),fit=18*d/Math.max(s.w,s.h),q=clamp((ui.t-ui.endedAt-70-i*7)/8,0,1);
      if(!q)return;
      stamp(ctx,s,x-(s.w/2-s.ox)*fit,y+row*31*d+18*d-(s.h-s.oy)*fit,fit*q,fit*(2-q),'',d*.7,cream);
      text(ctx,String(n),x,y+row*31*d+20*d,d,cream);
    });
    y+=rows*31*d+3*d;
    if(note){text(ctx,note,w/2,y,d,lime);y+=12*d;}
    this.button('again','Play again',w/2-73*d,y,88*d,26*d,'AGAIN',true);
    this.button('invite','Invite: copy a link for a friend',w/2+20*d,y,53*d,26*d,'INVITE');
  }
  draw(ui){
    this.ui=ui;
    this.buttons=[];
    this.scene(ui);
    if(ui.mode==='play')this.hud(ui);
    if(ui.mode==='title')this.title(ui);
    if(ui.mode==='wait')this.wait(ui);
    if(ui.mode==='paused')this.paused(ui);
    if(ui.mode==='over'&&ui.t-ui.endedAt>60)this.result(ui);
    if(ui.toast&&ui.t<ui.expires)this.fit(ui.toast,this.canvas.height-14*this.dot,lime);
  }
}
