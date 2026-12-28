import {scan,kinds,relics,worn,size,canEat,kingAction,shelter,minds,plenty,hunting,ranking,heading,SPEED,SPARED,POWER,MOONFALL,FALL,HEALTH,EYE,FLIGHT,
  angleOf,slopeOf,COIN,SLIME,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,KING,MOON,RELIC,GLOB} from './world.mjs';
import {Scene,color as light} from './scene.mjs';
import {Blob,coats} from './blob.mjs';
import {Belly,depth,height} from './belly.mjs';
import {art,form,CHIMNEY,PINK,suits} from './models.mjs';
import {stamp,noise} from './voxels.mjs';
import {text,measure} from './text.mjs';
import {bubble,splash} from './marks.mjs';
import {threat,where} from './warn.mjs';
import {kingBeacon,PROMPT,CHIME_WAIT} from './crown.mjs';
import {lastCall,nth,LAST} from './lastcall.mjs';
import {gauge,Locks,waist,LOCK} from './gauge.mjs';
import {Balloon,FADE,LIE,PUFF,MOST} from './whizz.mjs';
import {Feet} from './feet.mjs';

const ink='#1c1530',cream='#fff6cf',gold='#ffcd39',pink='#ff8fd2',lime='#c8ff5a',red='#ff2a3c',rose='#ff8f9c',aqua='#9fe8ff';
const crumbs={
  [COIN]:['ffe04a','ffb52a'],[SLIME]:['8df03e','3fcf4c','35b6f2'],[CHEST]:['a85a2c','ffcd39','6b3320'],
  [KNIGHT]:['b9cde6','7f97bd','f2364a'],[TREE]:['55c94f','2f9e4b','8a5433'],[HOUSE]:['fbe6c0','e2483d','8a5136'],
  [MOUNTAIN]:['8c93a8','6b7089','ffffff'],[KING]:['d92a52','ff5f74','ffcd39'],[MOON]:['f5f1e4','b9b7cc','ffffff'],
  [GLOB]:['ff5fbd','ff9ad5'],[RELIC]:['ffffff','ffe04a','46f0ff']
};
export const kingTips={grow:'Too small. Eat more to grow.',bite:'Shoot once to bite!',done:'King bitten!'};
const GLINT=44; // Ticks that a glint takes.
const CLOSE=3; // How many rivals show more than a name. More would fill a phone.
const tags={computer:'BOT',replay:'REPLAY'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const box=(ctx,x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const hue=id=>'#'+relics[id].color;
const hex=c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join('');
export const themeOf=g=>g.seed%4;
const lit={lime:light('9cf02a'),red:light('ff2a3c'),pale:light('ffb0b8'),gold:light('ffcd39'),white:[1,1,1],ink:light('1c1530'),soap:light('9fe8ff'),slop:light('f24db4')};
const tints=new Map();
const tintOf=c=>{if(!tints.has(c))tints.set(c,light(c));return tints.get(c);};

// Path, light grass, grass, deep grass and flowers, then the haze, the sky and its clouds.
const lands=[
  ['d9b877','7cc65a','62b14f','4d9c4c','fff3a0','ff8f8f','cfeef6','58aef0','ffffff'],
  ['8d5a4c','e0a65a','d08e4c','b87544','ffe07a','ff5f45','ffdfae','e58a63','fff1d0'],
  ['8f86b8','5b6fb0','4d5f9f','414f8c','ffb0e8','8ff2ff','7a78bd','1d1a4a','a79be0'],
  ['f2dcb0','8fdcc0','76cdb2','5fb9a4','ffffff','ffa0c8','ffe6ef','86cfe8','ffffff']
].map(list=>{const c=list.map(light);return {land:c.slice(0,6),haze:c[6],zenith:c[7],cloud:c[8]};});

// The picture of a thing on the ladder, and in the list at the end.
const portrait=(k,theme)=>[()=>art.coin(0),()=>art.slime(0),()=>art.chest(false),()=>art.knight(0,false),()=>art.tree(theme,0),
  ()=>art.house(0,false),()=>art.mountain(theme,0,false),art.king,art.moon][k]();
// The same for a hunter that is wide awake.
const hunter=(t,theme)=>t.kind===SLIME?art.slime(t.royal?3:t.look%3):t.kind===CHEST?art.chest(true):t.kind===HOUSE?art.house(t.look,true,0):
  t.kind===MOUNTAIN?art.mountain(theme,t.look,true):portrait(t.kind,theme);
export const title=t=>t.kind===KING?'THE SLOP KING':kinds[t.kind].id.toUpperCase();
// Turn from one heading towards another the short way around.
const towards=([a,c],[u,v],k)=>{const x=a+(u-a)*k,y=c+(v-c)*k,n=Math.hypot(x,y);return n>1e-3?[x/n,y/n]:[u,v];};

export class View{
  blob=new Blob();
  others=Array.from({length:8},()=>({}));
  // Told whenever a blob burps, and how deep from 0 to 1.
  burped=()=>{};
  // Told now and then while a chest is running away.
  yelped=()=>{};
  // Told when a slime starts to let its air out. Gives back what makes it quiet again.
  whizzed=()=>null;
  // Told when what is left of it lands.
  plopped=()=>{};
  // Told when my feet tuck back into the slop on landing.
  squeaked=()=>{};
  // Two canvases: the world, and everything written on the glass in front of it.
  constructor(canvas,world){
    this.canvas=canvas;this.world=world;
    this.ctx=canvas.getContext('2d');
    this.scene=new Scene(world);
    this.watch({seed:0,p:{x:0,y:0,r:1,aim:0,tilt:128},blobs:[]});
  }
  // Look at a new world.
  watch(g){
    for(const b of this.balloons||[])b.quiet();
    this.balloons=[];this.aloft=new WeakSet();this.locks=new Locks();this.glints=[];this.feet=new Feet();
    Object.assign(this,{r:g.p.r,yaw:angleOf(g.p.aim),pitch:0,spring:0,bounce:0,mouth:0,look:[0,1],walked:0,kick:0,marker:0,killed:0,
      cut:new WeakMap(),fronts:new WeakMap(),lastPop:-99,bits:[],ghosts:[],pops:[],decals:[],stings:[],splashes:[],alarm:null,warned:null,kingMark:null,crownBox:null,crownChimed:-999,feed:[],shake:0,white:0,t:0,banner:null,toldWhy:-99,swing:null,
      bellies:Array.from({length:8},()=>new Belly()),burps:[],shelters:Array(8).fill(0),popped:Array(8).fill(-99)});
    this.others.forEach((o,i)=>Object.assign(o,{look:heading[1+(g.blobs[i]?.aim||0)],coat:coats[i],swell:0}));
  }
  resize(){
    const {width:w,height:h}=this.canvas,short=Math.min(w,h);
    this.dot=Math.max(1,Math.round(short/(w>h?240:205)));
    // Tall screens see more up and down, so that they don't look through a straw.
    this.zoom=w>=h?.7:.98;
  }

  // Called with each event of the simulation. `who` is the blob it happened to, and `s` the shot that did it.
  effect(type,x,g,who=g.p,s){
    const p=g.p;
    if(type==='in'){
      this.banner={head:'YOU ARE IN!',line:'YOU TOOK OVER '+x,sprite:art.glob(),age:0};
      return;
    }
    if(type==='shoot'){
      if(who===p)this.kick=1;
      else this.others[who.i].swell=.1;
      return;
    }
    if(type==='splash'||type==='block'||type==='clang'&&s){
      // Slop on the ground, or on a bubble.
      s??=x;
      this.splat(s.x,s.y,Math.max(s.z,0),s.r,type==='splash'?this.goo(s.by):['9fe8ff','ffffff'],type==='splash'?4:7);
      if(type==='splash'&&this.near(s.x,s.y,g))this.decal(s.x,s.y,s.r*2.2,this.goo(s.by)[0]);
      if(type==='block'&&x===p)this.still(who);
      return;
    }
    if(type==='hit'){
      this.splat(s.x,s.y,s.z,s.r,this.goo(s.by),4);
      if(x.mode==='run')this.splat(s.x,s.y,s.z,s.r,crumbs[COIN],5);
      // No flash either while the King is too big: that shot did nothing.
      if(who!==p||x.kind===KING&&!canEat(p,x))return;
      this.marker=8;
      this.cut.set(x,this.t+4);
      return;
    }
    if(type==='scream'||type==='trip'){
      if(!this.near(x.x,x.y,g))return;
      this.pop(type==='trip'?'OOF!':'AAAAAH!',x.x,x.y,gold,x.r*2.6);
      if(type==='trip')this.dust(x);
      this.burst({...x,kind:COIN},type==='trip'?10:6,x.r*.1);
      return;
    }
    if(type==='whizz'){this.launch(x,g,who);return;}
    if(type==='sting'){
      if(s){
        this.splat(s.x,s.y,s.z,s.r,this.goo(s.by),6);
        this.cut.set(who,this.t+4);
        if(x===p)this.marker=8;
      }
      // Only the server knows that it really hurt, and where from.
      if(who===p&&!(s&&g.guest)){
        this.stings.push({x:x.x,y:x.y,age:0});
        if(this.stings.length>4)this.stings.shift();
        this.shake=Math.max(this.shake,.14);this.bounce-=.08;
      }
      return;
    }
    if(type==='splat'){
      this.burst({x:who.x,y:who.y,r:who.r,kind:GLOB},24,who.r*.1,this.goo(who));
      this.decal(who.x,who.y,who.r*2,this.goo(who)[0]);
      this.feed.push({a:x,b:who,age:0});
      if(this.feed.length>3)this.feed.shift();
      if(x===p){this.killed=26;this.pop('SPLAT!',who.x,who.y,gold,who.z+who.r*1.8);}
      if(who===p){
        this.shake=.55;this.white=7;this.bounce-=.28;
        this.banner={head:'SPLATTED!',line:'BY '+x.name+'. SAFE UNTIL YOU SHOOT BACK',sprite:art.glob(),age:0};
      }
      return;
    }
    if(type==='lost')return this.bellies[who.i].lose(x.key);
    if(type==='eat'||type==='gulp'){
      const out=this.bellies[who.i].eat(x,who);
      if(out)this.burp(who,out);
      if(type==='gulp')return;
    }
    if(type==='bump'){
      if(x===p||who===p)this.bounce-=.14;
      return;
    }
    if(type==='feast'){
      this.burst(x,30,x.r*.12);
      this.shake=who===p?.6:.25;
      this.banner={head:who===p?'YOU BIT THE KING!':who.name+' BIT THE KING',line:p.bit||who===p?'NOW BE THE BIGGEST FOR THE MOON':'ONE BITE EACH',
        sprite:art.king(),age:0};
      return;
    }
    if(type==='over'){
      // Everybody watches the winner.
      this.shake=.65;
      if(who===p){this.mouth=1;this.bounce=.6;}
      this.bellies[x.i].eat({kind:MOON,r:kinds[MOON].r},x);
      const at=x.r*.16;
      this.burst({...x,kind:MOON},50,at);
      for(const kind of [COIN,RELIC,SLIME])this.burst({...x,kind},16,at);
      return;
    }
    if(type==='pop'||type==='eat'){
      // Shot down: seen at once, and heard of again when the server agrees.
      if(type==='eat'&&x.hidden>g.time)return;
      if(who!==p){if(x.r>p.r*.2)this.burst(x,4,x.r*.09);return;}
      const share=Math.min(1.4,x.r/p.r);
      this.bounce+=.04+.12*share;
      this.mouth=1;
      // It feeds me all the same, but it goes its own way.
      if(this.aloft.delete(x)){this.burst(x,4,p.r*.05);return;}
      this.ghosts.push({model:this.shape(x,g),x:x.x,y:x.y,r:x.r,age:0});
      this.burst(x,Math.round(3+share*9),p.r*(.045+.045*share),x.kind===RELIC?[relics[x.relic].color,'ffffff']:undefined);
      if(share>.55&&x.kind!==GLOB&&x.kind!==RELIC&&this.t-this.lastPop>24){
        this.lastPop=this.t;
        this.pop(['GULP!','CRUNCH!','YUM!','CHOMP!'][x.id%4],x.x,x.y,lime,x.r*2);
      }
      return;
    }
    if(who!==p)return;
    if(type==='hurt'){
      this.shake=.45;this.white=7;this.bounce-=.25;
      if(x.x!==undefined){this.stings.push({x:x.x,y:x.y,age:0});this.slosh(x,p,this.goo(p));}
      this.pop('OUCH!',0,0,red,null);
    }else if(type==='clang')this.shake=Math.max(this.shake,.2);
    else if(type==='leap'){this.bounce+=.25;this.feet.kick(!!p.powers.boots);}
    else if(type==='land'){
      const {boots}=this.feet;
      if(this.feet.land())this.squeaked(boots);
      this.bounce-=boots?.18:.1;
      if(boots)this.dust(p);
    }
    else if(type==='relic')this.banner={head:relics[x.relic].label,color:hue(x.relic),sprite:art.relic(x.relic),age:0};
    else if(type==='tier'){
      const last=x>=KING;
      if(last&&p.bit)return;
      this.banner={head:last?kinds[x].plural:'EAT '+kinds[x].plural,line:last?'NOW YOU ARE BIGGER!':'YOU ARE BIG ENOUGH',
        sprite:portrait(x,themeOf(g)),age:0};
    }else if(type==='king'){this.shake=.45;this.banner={head:'THE SLOP KING',line:'GET BIGGER, THEN BITE HIM',sprite:art.king(),age:0};}
    // After a bite there is news enough: who it was.
    else if(type==='moon'&&!g.bites)this.banner={head:'LAST CALL!',line:'THE BIGGEST BLOB EATS THE MOON',sprite:art.moon(),age:0};
  }
  // A slime flies off like a leaky balloon. Only a few at once, and mine come first.
  launch(t,g,who){
    const mine=who===g.p,flying=this.balloons.filter(b=>b.flying);
    if(!mine&&!this.near(t.x,t.y,g))return;
    if(flying.length>=MOST){
      const other=mine&&flying.find(b=>!b.mine);
      if(!other)return;
      other.drop();
    }
    const b=new Balloon(t,who,mine,g.things);
    this.balloons.push(b);
    if(this.balloons.length>2*MOST)this.balloons.splice(this.balloons.findIndex(b=>!b.flying),1);
    if(mine)this.aloft.add(t);
    this.pop('PFFFFT!',t.x,t.y,lime,t.r*3);
    b.hush=this.whizzed(b)||null;
  }
  // One tick of all of them, with the air that comes out at the back.
  whizz(){
    for(const b of this.balloons){
      const news=b.step(),{x,y,z,size,front:f}=b;
      if(b.flying&&b.age>PUFF&&b.age%2===0)this.bit({x:x-f[0]*size*1.2,y:y-f[1]*size*1.2,z:z-f[2]*size*1.2,vx:-f[0]*b.R*.05,vy:-f[1]*b.R*.05,vz:-f[2]*b.R*.05,
        fall:0,size:size*(.25+.25*Math.random()),color:b.age%4?'f4ffd0':'ffffff',life:14});
      else if(news==='plop'){
        this.plopped(b);
        this.burst({x,y,r:b.r*.6,kind:SLIME},5,b.r*.09);
      }
    }
    this.balloons=this.balloons.filter(b=>!b.gone);
  }
  leaky(b){
    const {scene,eye}=this,{x,y,z,r,size,front,top,squash}=b;
    // Nothing should cover the view.
    const small=Math.min(1,Math.hypot(x-eye.x,y-eye.y,z-eye.z)/(2.6*this.r)),k=size*small;
    if(b.flying){
      const puff=b.age<=PUFF,flap=puff?0:.07*Math.sin(b.age*1.9),face=puff?[...towards([0,1],[front[0],front[1]],1),0]:front,up=puff?[0,0,1]:top;
      const side=[face[1]*up[2]-face[2]*up[1],face[2]*up[0]-face[0]*up[2],face[0]*up[1]-face[1]*up[0]],m=form.balloon(b.look);
      scene.put(m,x+(puff?Math.sin(b.age*1.7)*r*.06:0),y,z,k/m.r,{axes:[side,face,up],up:15,tall:puff?1:1.08+flap-.3*squash,wide:puff?1:.97-flap+.18*squash,haze:.6});
      this.shadow(x,y,k,.22);
      return;
    }
    const m=form.pancake(b.look),left=LIE-b.down,fading=b.down&&left<FADE,flat=b.down?1-.5*squash:1+Math.abs(b.swing);
    scene.put(m,x,y,z,r*.85*small/m.r,{face:b.face||[0,1],up:2,tall:flat,wide:1+.25*(b.down?squash:0),lean:b.down?undefined:[b.face?.[1]*b.swing,-b.face?.[0]*b.swing],
      haze:.6,...fading?{layer:'soap',alpha:Math.max(.01,left/FADE)}:{}});
    this.shadow(x,y,r*.8,.2*(fading?left/FADE:1));
  }
  // Say why a shot did nothing, but not all the time.
  still(b){
    if(this.t-this.toldWhy<80)return;
    this.toldWhy=this.t;
    this.pop('STILL SAFE',b.x,b.y,aqua,b.z+b.r*1.7);
  }
  // Slop on the glass, on the side that the hit came from.
  slosh(from,p,colors){
    if(this.splashes.length>2)this.splashes.shift();
    this.splashes.push({side:where(p,{x:from.x,y:from.y},{...this.eye||{yaw:this.yaw,pitch:0},lens:this.lens()}).side,colors:colors.map(c=>'#'+c),age:0});
  }
  lens(){return [this.zoom*this.canvas.width/this.canvas.height,this.zoom];}
  // Once per tick while I play: is something coming for me that I can't see? Says 'new' for another
  // hunter than before, and 'hop' once when it is time to hop.
  guard(ui){
    const old=this.alarm,now=this.alarm=threat(ui.g,{yaw:ui.yaw,pitch:ui.pitch,lens:this.lens()},old);
    if(!now)return '';
    const same=old?.t===now.t;
    now.age=same?old.age+1:0;now.up=same&&old.side===now.side?old.up:0;
    // It grows smoothly, also when the server moves the hunter a bit.
    if(same)now.near=old.near+(now.near-old.near)*.2;
    // A glance at it and back doesn't make it a new attack.
    if(now.hop&&!(this.warned?.t===now.t&&this.t<this.warned.until)){this.warned={t:now.t,until:this.t+90};return 'hop';}
    return same?'':'new';
  }
  // Once per tick while I play: has something nearby just stopped being much too big for me?
  scout(ui){
    if(this.t%3)return null;
    const {g}=ui,look={yaw:ui.yaw,pitch:ui.pitch,lens:this.lens()},t=this.locks.step(g,this.t,t=>where(g.p,t,look).seen);
    if(t)this.glints.push({t,age:0});
    return t;
  }
  // Once per tick while I play: can I bite the Slop King? Returns true once when he becomes biteable.
  trackKing(ui){
    const old=this.kingMark,now=this.kingMark=kingBeacon(ui.g,{yaw:ui.yaw,pitch:ui.pitch,lens:this.lens()},old);
    if(!now)return false;
    now.age=old?old.age+1:0;
    if(!old&&this.t-this.crownChimed>=CHIME_WAIT){this.crownChimed=this.t;return true;}
    return false;
  }
  // How brightly a thing shines right now, from 0 to 1.
  shine(t){const s=this.glints.length&&this.glints.find(s=>s.t===t);return s?Math.sin(Math.PI*s.age/GLINT):0;}
  goo(b){return b===this.mine||!b.name&&b.i===undefined?['f24db4','ff8fd2']:this.others[b.i].coat.slice(1).map(c=>hex(c).slice(1));}
  near(x,y,g){return Math.abs(x-g.p.x)+Math.abs(y-g.p.y)<16*g.p.r;}
  // Words float where it happened, or in front of my eyes when z is null.
  pop(words,x,y,color,z=null){
    if(this.pops.length>5)this.pops.shift();
    this.pops.push({words,x,y,z,color,age:0});
  }
  bit(b){if(this.bits.length<170)this.bits.push(b);}
  burst({x,y,kind,r,z=0},count,v,colors=crumbs[kind]||crumbs[GLOB]){
    for(let i=0;i<count;i++){
      const a=Math.random()*6.283,s=v*(.3+Math.random());
      this.bit({x:x+Math.cos(a)*r*.4,y:y+Math.sin(a)*r*.4,z:z+r*(.3+Math.random()*1.4),vx:Math.cos(a)*s,vy:Math.sin(a)*s,
        vz:v*(.6+Math.random()*1.3),fall:v*.075,size:v*(.9+Math.random()*1.3),color:colors[i%colors.length],life:26+Math.random()*24});
    }
  }
  // Drops that fly off where a shot lands.
  splat(x,y,z,r,colors,count){
    for(let i=0;i<count;i++){
      const a=Math.random()*6.283,v=r*(.3+.5*Math.random());
      this.bit({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:r*(.3+.6*Math.random()),fall:r*.06,size:r*(.6+.7*Math.random()),color:colors[i%2],life:14+Math.random()*12});
    }
  }
  decal(x,y,r,color){
    if(this.decals.length>40)this.decals.shift();
    this.decals.push({x,y,r,color,end:this.t+200});
  }
  burp(b,meal){
    const mine=b===this.mine,deep=depth(meal.r),[lx,ly]=this.facing(b);
    if(mine){this.mouth=Math.max(this.mouth,.5+.5*deep);this.bounce+=.03+.09*deep;}
    this.burps.push({x:b.x+lx*b.r*1.1,y:b.y+ly*b.r*1.1,z:b.r*.6,vx:b.vx*.9+lx*b.r*.02,vy:b.vy*.9+ly*b.r*.02,up:b.r*.014,
      r:b.r*(.13+.17*deep),age:0});
    this.burped(b,deep);
  }
  facing(b){return b===this.mine?heading[1+b.aim]:this.others[b.i].look;}
  dust(p){
    for(let i=0;i<14;i++){
      const a=i*.449;
      this.bit({x:p.x+Math.cos(a)*p.r,y:p.y+Math.sin(a)*p.r,z:0,vx:Math.cos(a)*p.r*.09,vy:Math.sin(a)*p.r*.09,
        vz:p.r*.03,fall:p.r*.003,size:p.r*.16,color:'fff6cf',life:18});
    }
  }
  // One tick of everything that only matters to the eye.
  step(g){
    const p=g.p,seen=g.over?g.champ:p;
    this.t++;
    if(seen!==p&&this.t%6===0)scan(g,seen);
    this.r*=(seen.r/this.r)**.035;
    this.bounce+=-this.spring*.13;this.bounce*=.84;this.spring+=this.bounce*.55;
    this.spring=clamp(this.spring,-.45,.45);
    this.shake*=.84;this.kick*=.78;
    if(this.white)this.white--;
    if(this.marker)this.marker--;
    if(this.killed)this.killed--;
    // Whoever only looks on gets a calm head.
    const turn=angleOf(p.aim)-this.yaw;
    this.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*.1;
    this.pitch+=(clamp(slopeOf(p.tilt),-.5,.4)-this.pitch)*.08;
    if(!p.leap)this.walked+=Math.min(1.6,Math.hypot(p.vx,p.vy)/(p.r*SPEED));
    if(this.feet.step(p)==='tuck')this.squeaked(this.feet.boots);
    for(const b of g.blobs)if(b!==p){
      const o=this.others[b.i];
      o.look=towards(o.look,heading[1+b.aim],.25);
      o.swell*=.85;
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
        this.burps.push({x:b.x,y:b.y,z:b.r*.6,vx:b.vx,vy:b.vy,up:0,r:b.r*1.2,age:45});
      }
      this.shelters[b.i]=left;
    }
    for(const s of this.burps){
      s.age++;s.x+=s.vx;s.y+=s.vy;s.z+=s.up;s.vx*=.94;s.vy*=.94;
      if(s.age===46)for(let i=0;i<8;i++)this.bit({x:s.x,y:s.y,z:s.z,vx:s.vx+Math.cos(i*.785)*s.r*.13,vy:s.vy+Math.sin(i*.785)*s.r*.13,
        vz:s.r*.1*(i%3-1),fall:0,size:s.r*.2,color:'f4ffd0',life:9});
    }
    this.burps=this.burps.filter(s=>s.age<47);
    this.whizz();
    for(const t of g.things)if(t.mode==='run'&&!t.dead&&(this.t+t.id*31)%70===0&&this.near(t.x,t.y,g)){
      this.pop(['EEEK!','NOOO!','HELP!','AAAH!'][(this.t+t.id)%4],t.x,t.y,cream,t.r*2.6);
      this.yelped(t);
    }
    // Open wide when something tasty is in front.
    const [lx,ly]=heading[1+p.aim];
    let near=0;
    for(const t of g.things)if(t.r>p.r*.25&&canEat(p,t)){
      const dx=t.x-p.x,dy=t.y-p.y;
      if(Math.abs(dx)<2.4*p.r&&Math.abs(dy)<2.4*p.r&&dx*lx+dy*ly>0){near=.85;break;}
    }
    if(g.moon&&g.champ===p&&g.moon.wait<90)near=1;
    this.follow(g);
    this.mouth+=(near-this.mouth)*.16;
    for(const b of this.bits){
      b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=b.fall;
      if(b.z<0){b.z=0;b.vz*=-.45;b.vx*=.6;b.vy*=.6;}
      b.life--;
    }
    this.bits=this.bits.filter(b=>b.life>0);
    // What was shot down flies right into my mouth.
    for(const s of this.ghosts){s.age++;const k=.06+s.age*.03;s.x+=(p.x-s.x)*k;s.y+=(p.y-s.y)*k;}
    this.ghosts=this.ghosts.filter(s=>s.age<13);
    this.glints=this.glints.filter(s=>++s.age<GLINT&&!s.t.dead);
    for(const list of ['pops','stings','splashes','feed'])for(const s of this[list])s.age++;
    this.pops=this.pops.filter(s=>s.age<44);
    this.stings=this.stings.filter(s=>s.age<50);
    this.splashes=this.splashes.filter(s=>s.age<90);
    this.feed=this.feed.filter(s=>s.age<260);
    if(this.banner&&++this.banner.age>130)this.banner=null;
    this.decals=this.decals.filter(s=>s.end>this.t);
    for(const b of g.blobs)if((this.t+b.i*3)%9===0&&!b.leap&&Math.abs(b.vx)+Math.abs(b.vy)>b.r*.03&&this.near(b.x,b.y,g))
      this.decal(b.x-b.vx*4,b.y-b.vy*4,b.r*(.4+Math.random()*.3),this.goo(b)[0]);
    // Whoever has a relic gives off sparks in its colour.
    if(this.t%2===0)for(const b of g.blobs){
      const has=worn(b);
      if(has.length&&this.near(b.x,b.y,g)&&(b!==p||g.over))this.bit({x:b.x,y:b.y,z:b.r*1.2,vx:(Math.random()-.5)*b.r*.05-b.vx*.2,
      vy:(Math.random()-.5)*b.r*.05-b.vy*.2,vz:b.r*.05,fall:0,size:b.r*(.12+Math.random()*.14),color:relics[has[(this.t>>1)%has.length]].color,life:20});
    }
  }

  // --- The world ---
  shape(t,g){
    const step=Math.floor((this.t+t.id*7)/9),moving=t.vx||t.vy,sway=[-1,0,1,0][step&3];
    switch(t.kind){
      case COIN:return form.coin(0);
      case SLIME:return form.slime(t.royal?3:t.look%3);
      case CHEST:{
        const kick=[-1,0,1,0][Math.floor((this.t+t.id*7)/3)&3];
        return t.mode==='run'?form.runner(kick,this.t%10<5):t.mode==='flop'?form.flop(kick):form.chest(t.mode!=='idle');
      }
      case KNIGHT:return form.knight(moving?sway:0,false);
      case TREE:return form.tree(themeOf(g),t.look);
      case HOUSE:return form.house(t.look,t.hunts,t.hunts&&t.mode!=='idle'?sway:0);
      case MOUNTAIN:return form.mountain(themeOf(g),t.look,t.hunts);
      case KING:return form.king();
      case GLOB:return form.glob();
      default:return form.token(t.relic);
    }
  }
  shadow(x,y,r,alpha=.3,tint=lit.ink){
    this.scene.put(form.disc(),x,y,0,r/7,{layer:'shade',tint,alpha,glow:1,foot:7});
  }
  // Which way the front of a thing points.
  front(t,p){
    if(t.kind===COIN||t.kind===RELIC)return heading[1+((this.t*(t.kind===COIN?9:14)+t.id*97)&1023)];
    if(t.mode==='flop'&&this.fronts.has(t))return this.fronts.get(t);
    const still=t.key>0&&t.still&&t.mode!=='run';
    if(still)return heading[1+t.look*85];
    let want=heading[t.way||1];
    if(hunting(t)&&t.prey){const dx=t.prey.x-t.x,dy=t.prey.y-t.y,n=Math.hypot(dx,dy)||1;want=[dx/n,dy/n];}
    else if(Math.hypot(t.vx,t.vy)>p.r*.004){const n=Math.hypot(t.vx,t.vy);want=[t.vx/n,t.vy/n];}
    const now=towards(this.fronts.get(t)||want,want,.12);
    this.fronts.set(t,now);
    return now;
  }
  thing(t,g){
    const p=g.over?g.champ:g.p,food=canEat(p,t);
    if(!minds(p,t)&&!g.over||t.hidden>g.time)return;
    let grow=1,lift=0;
    if(t.key>0)grow=g.over?1:Math.min(1,(plenty(p,t.kind)-t.rare)*8);
    else grow=Math.min(1,(g.time-t.born+3)/14);
    if(t.lands>g.time){lift=(t.lands-g.time)/40*t.r*17;grow=1;}
    if(t.ends&&t.ends-g.time<90&&(t.ends-g.time)%12<5||grow<=.02)return;
    const model=this.shape(t,g),r=t.r*grow,beat=(this.t+t.id*13)*.12,active=hunting(t),moving=Math.abs(t.vx)+Math.abs(t.vy)>p.r*.01;
    const near=Math.abs(t.x-p.x)+Math.abs(t.y-p.y)<13*p.r+t.r;
    let sq=1,x=t.x;
    if(t.kind===SLIME||t.kind===KING||t.kind===CHEST&&moving){
      // Jelly travels in hops.
      const hop=moving?Math.abs(Math.sin(beat*(active?1.8:1.2))):0;
      lift+=hop*t.r*(t.kind===KING?.22:t.mode==='run'?.18:.45);
      sq=1+(moving?(hop-.4)*.22:Math.sin(beat*.7)*.05);
    }else if(food&&t.kind!==GLOB&&near)sq=1+Math.sin(beat*1.4)*.04;
    if(t.kind===RELIC)lift+=t.r*(.5+.2*Math.sin(beat));
    if(t.kind===COIN)lift+=t.r*.25;
    // Fresh out of a chest.
    if(t.kind===COIN&&t.worth){const age=g.time-t.born;if(age<54)lift+=Math.abs(Math.sin(age*.175))*t.r*4*(1-age/54);}
    const lean=t.mode==='run'||t.mode==='flop'?[.16*Math.sin(beat*2.6),.16*Math.cos(beat*2)]:undefined;
    if(t.mode==='windup'){sq=.82;x+=((this.t>>1&2)-1)*t.r*.03;}
    if(t.mode==='lunge')sq=1.14;
    if(t.mode==='alert')sq=1+.2*Math.sin((52-t.wait)*.14);
    if(t.mode==='tired')sq=.92+.04*Math.sin(beat);
    let line=0,edge;
    if(food&&near){line=this.dot*.55;edge=t.kind===RELIC?tintOf(relics[t.relic].color):t.kind===GLOB?lit.white:lit.lime;}
    else if(t.kind===KING&&!p.bit||t.hunts&&t.kind!==KING&&(active||near&&t.r<2.6*p.r)){line=this.dot*(active?1:.65);edge=active&&this.t%24<10?lit.pale:lit.red;}
    const flash=this.cut.get(t)>this.t,shine=this.shine(t);
    // Houses are a bit smaller than they claim, so that nobody walks into their corners.
    const k=r/model.r*(t.kind===HOUSE?.86:1);
    if(!this.scene.put(model,x,t.y,lift,k,{face:this.front(t,p),tall:sq,wide:2-sq,lean,line,edge,tint:flash||shine?lit.white:undefined,strength:flash?.75:.6*shine,
      haze:t.kind===KING?.6:1,glow:t.kind===RELIC?.4:.3*shine}))return;
    if(near)this.shadow(t.x+r*.1,t.y+r*.1,r*(t.kind===COIN?.8:1.05),.28);
    if(t.kind===RELIC)for(let i=0;i<6;i++){
      const a=i*1.047+this.t*.05;
      this.scene.put(form.cube(),t.x+Math.cos(a)*r*1.3,t.y+Math.sin(a)*r*1.3,r*(1+.6*Math.sin(this.t*.07+i*2)),r*.14,{tint:i%2?tintOf(relics[t.relic].color):lit.white,glow:1});
    }
    if(t.kind===RELIC&&near)this.finds.push([t,lift+r*2.3]);
    const top=lift+r*[3,1.8,2,3.2,3.2,2.8,1.9,2.3][t.kind];
    if(active&&(t.mode==='alert'||t.mode==='windup'))this.signs.push([t.x,t.y,top,'!',t.mode==='alert'?3:2]);
    else if(t.mode==='stun'&&near)for(let i=0;i<3;i++){
      const a=this.t*.12+i*2.09;
      this.scene.put(form.cube(),t.x+Math.cos(a)*r*.7,t.y+Math.sin(a)*r*.7,top+r*.2,r*.16,{tint:lit.gold,glow:1});
    }
  }
  rival(g,b){
    const {scene}=this,o=this.others[b.i],left=g.over?0:shelter(b),r=b.r,front=this.facing(b);
    const coat=b===g.p?PINK:b.i;
    const beat=this.t*.2+b.i*2,pace=Math.min(1,Math.hypot(b.vx,b.vy)/(r*.1)),swell=b===g.p?this.spring:o.swell;
    const sq=1+swell+.05*Math.sin(beat*(1+pace))*(1+pace)+(b.leap?.12:0),lean=[b.vx/r*1.6,b.vy/r*1.6];
    if(!(b.safe&&!left&&this.t%8<3))scene.put(form.body(coat),b.x,b.y,b.z,r/11.6,{face:front,tall:sq,wide:2-sq,lean,
      tint:this.cut.get(b)>this.t?lit.white:undefined,strength:.75,haze:.7});
    this.shadow(b.x+r*.1,b.y+r*.1,r*(b.leap?.8:1.1),b.leap?.2:.32);
    const top=b.z+r*1.36*sq;
    if(b.bit)scene.put(form.crown(),b.x+lean[0]*r*1.3,b.y+lean[1]*r*1.3,top-r*.12,r*.052,{face:front,haze:.6,glow:.2});
    // The last meals stick out of its back.
    for(const m of this.bellies[b.i].list){
      const up=height(m),a=[0,-.9,.9][m.slot],c=Math.cos(a),n=Math.sin(a),[u,v]=[-(front[0]*c-front[1]*n),-(front[1]*c+front[0]*n)];
      if(up<=0)continue;
      const rest=form.rest(m.kind,themeOf(g),m.royal?3:m.kind===SLIME?m.look%3:m.look,m.kind===KNIGHT?[-1,0,1,0][Math.floor(this.t/5+m.slot)&3]:0);
      const at=[b.x+u*r*.5,b.y+v*r*.5,b.z+r*.92*sq],k=m.size*1.25*r/rest.r;
      scene.put(rest,...at,k,{face:front,tall:Math.max(.05,up),lean:[lean[0]*2+.1*Math.sin(beat),lean[1]*2]});
      if(m.kind===HOUSE&&up>.6&&(this.t+m.slot)%14===0&&this.near(b.x,b.y,g))
        this.bit({x:at[0],y:at[1],z:at[2]+k*24,vx:b.vx*.3,vy:b.vy*.3,vz:r*.02,fall:0,size:r*.14,color:'efeaf6',life:30});
    }
    if(left){
      // As big as the time that is left. The last second and a half flickers.
      const size=1.12+.55*Math.min(1,left/SPARED);
      if(!(left<90&&this.t%10<4))scene.put(form.shell(),b.x,b.y,b.z+r*(.62-size),r*size/13,{layer:'soap',alpha:-.95,tint:lit.soap,haze:.5});
    }
    if(b!==g.p&&!g.over)this.labels.push([b,top+(left?r*.5:0)]);
  }
  shot(s,g){
    const p=g.p,flown=FLIGHT-s.left+1,[c,l]=this.goo(s.by),mine=s.by===p&&!g.over;
    let {x,y,z}=s;
    // Mine leave the gun, not my forehead.
    if(mine){
      const q=Math.max(0,1-flown/9)*.5*p.r,[u,v]=heading[1+p.aim];
      x-=v*q;y+=u*q;z-=q*.8;
    }
    if(!mine||flown>1)this.scene.put(form.cube(),x,y,z-s.r,s.r*1.9,{face:[s.hx,s.hy],tint:tintOf(c),glow:.55,line:this.dot*.35,edge:tintOf(l),haze:.6});
    if(this.painted!==this.t&&this.t%2===0)this.bit({x,y,z,vx:0,vy:0,vz:0,fall:s.r*.01,size:s.r*.95,color:l,life:8});
  }
  // When somebody else takes the lead, the moon swings over to them instead of jumping.
  follow({moon:m,champ}){
    const s=this.swing;
    if(!m||!champ)this.swing=null;
    else if(!s)this.swing={champ,x:0,y:0,at:[m.x,m.y]};
    else{
      if(s.champ!==champ){s.x+=s.at[0]-m.x;s.y+=s.at[1]-m.y;s.champ=champ;}
      s.x*=.93;s.y*=.93;s.at=[m.x,m.y];
    }
  }
  moon(g,ui){
    const eye=this.eye,soon=Math.min(1,g.time/MOONFALL),m=form.moon();
    if(!g.moon)this.fallen=undefined;
    if(g.over)return;
    // It hangs in the sky from the start, and comes closer all the time.
    const far=140*this.r,big=far*(.045+.075*soon),up=.5+.1*soon,a=4.1;
    let x=eye.x+Math.cos(a)*Math.cos(up)*far,y=eye.y+Math.sin(a)*Math.cos(up)*far,z=Math.sin(up)*far-big,r=big;
    if(g.moon){
      const wait=Math.max(0,g.moon.wait)/FALL,q=clamp((1-wait)*4,0,1),k=q*q*(3-2*q),{r:R}=g.moon,s=this.swing,c={x:g.moon.x+(s?.x||0),y:g.moon.y+(s?.y||0),r:R},high=wait*wait*Math.min(70*R,z);
      // It only ever sinks, from where it hung in the sky. It comes in at an angle, and right before the eyes of whoever is about to eat it.
      const from=this.fallen??=g.champ===g.p?eye.yaw:a;
      x+=(c.x+Math.cos(from)*high*1.5-x)*k;y+=(c.y+Math.sin(from)*high*1.5-y)*k;z+=(high+c.r*.3-z)*k;r+=(c.r-r)*k;
      if(g.moon.wait<LAST*60)this.shake=Math.max(this.shake,.18*(1-wait));
      this.shadow(c.x,c.y,c.r*(1.2-wait*.8),.15+.4*(1-wait));
    }
    this.scene.put(m,x,y,z,r/18.5,{face:towards([0,1],[eye.x-x,eye.y-y].map(n=>n/(Math.hypot(eye.x-x,eye.y-y)||1)),1),haze:0,glow:.35,
      line:g.moon?this.dot:0,edge:g.champ===g.p?lit.lime:lit.gold});
  }
  // Grass and pebbles of my own size, so that there is always something rushing by.
  meadow(g){
    const {r,eye}=this,theme=themeOf(g),exact=Math.log2(r*1.5),level=Math.floor(exact),part=exact-level;
    for(const [n,share] of [[level,1-part],[level+1,part]]){
      const c=2**n,reach=Math.ceil(9*r/c),i0=Math.round(eye.x/c),j0=Math.round(eye.y/c);
      if(share<.06)continue;
      for(let i=i0-reach;i<=i0+reach;i++)for(let j=j0-reach;j<=j0+reach;j++){
        const luck=noise(i,j,n+70);
        if(luck>.34)continue;
        const x=(i+noise(i,j,n+90)*.8)*c,y=(j+noise(j,i,n+110)*.8)*c,d=Math.hypot(x-eye.x,y-eye.y)/r;
        if(d>9||d<.7)continue;
        const s=c*(.022+.05*noise(i,j,n+130))*share*Math.min(1,(9-d)/2);
        this.scene.put(form.tuft(theme,luck<.02?3:luck<.05?1:luck<.08?2:0),x,y,0,s,{face:heading[1+Math.floor(luck*3000)]});
      }
    }
  }
  camera(ui){
    const {g}=ui,p=g.p,{r}=this,wobble=this.shake*.011;
    const jolt=[Math.sin(this.t*2.1)*wobble,Math.cos(this.t*2.7)*wobble];
    if(g.over){
      // Walk around whoever won.
      const c=g.champ,a=angleOf(c.aim)+.5+(this.t-(this.endT??=this.t))*.005,far=4.4*r;
      this.eye={x:c.x+Math.cos(a)*far,y:c.y+Math.sin(a)*far,z:2.2*r,r,yaw:a+Math.PI+jolt[0],pitch:-.27+jolt[1]};
    }else{
      this.endT=undefined;
      const mine=ui.mode==='play'||ui.mode==='paused',ahead=ui.mode==='play'?ui.ahead||0:0,yaw=mine?ui.yaw:this.yaw,pitch=mine?ui.pitch:this.pitch;
      const bob=Math.sin(this.walked*.34)*.018*Math.min(1,Math.hypot(p.vx,p.vy)/(p.r*SPEED));
      this.eye={x:p.x+p.vx*ahead,y:p.y+p.vy*ahead,z:p.z+r*(EYE+bob+this.spring*.06),r,yaw:yaw+jolt[0],pitch:clamp(pitch+jolt[1]+this.kick*.003,-1.5,1.5)};
    }
    this.scene.look({...this.eye,zoom:this.zoom,range:g.over?[12,40]:[8,17]});
  }
  hand(g){
    const {scene,dot}=this,p=g.p,wide=this.world.width/this.world.height,[power]=worn(p);
    const pace=Math.min(1,Math.hypot(p.vx,p.vy)/(p.r*SPEED)),a=this.walked*.17,sway=Math.sin(a)*.022*pace,dip=Math.abs(Math.cos(a))*.018*pace;
    const gun=form.gun(suits[power]??PINK),zoom=this.zoom/.7,x=-Math.min(.62,.4*wide*zoom)-sway;
    // The gun ducks when I am hit, and jumps when it fires.
    scene.hold(gun,[x,.62-this.kick*.12,-.6*zoom-dip+this.spring*.14-(p.leap?.04:0)],wide<1?.0195:.0225,{tilt:.06+this.kick*.11,turn:-.13,
      tint:this.white>4?lit.white:undefined,strength:.5});
    if(this.kick>.6)scene.hold(form.cube(),[x*.79,1.6,-.3*zoom],.11*this.kick*(.7+.4*Math.random()),{tint:tintOf(p.powers.sauce?'ffe04a':'ffc4e8'),strength:1,glow:1});
    const pose=this.feet.pose(p,wide,this.zoom,!!this.ui?.touch);
    if(pose)for(const f of pose.list){
      scene.hold(f.boots?form.boot(f.side):form.sock(f.side,f.frame),f.at,f.s,{tilt:f.tilt,turn:f.turn,roll:f.roll,
        tint:this.white>4?lit.white:undefined,strength:.5});
    }
  }
  paint(ui){
    const {g}=ui,{scene}=this;
    this.labels=[];this.signs=[];this.finds=[];
    this.camera(ui);
    for(const s of this.decals)this.shadow(s.x,s.y,s.r,Math.min(.45,(s.end-this.t)/90),tintOf(s.color));
    this.meadow(g);
    for(const t of g.things)if(!t.dead)this.thing(t,g);
    for(const b of g.blobs)if(b!==g.p||g.over)this.rival(g,b);
    if(!g.over){
      const p=g.p;
      // My own puddle, when I look down.
      this.shadow(p.x,p.y,p.r*.85,.85,lit.slop);this.shadow(p.x,p.y,p.r*.62,.9,tintOf('ff8fd2'));
      for(const s of g.shots)this.shot(s,g);
    }
    this.moon(g,ui);
    for(const b of this.balloons)this.leaky(b);
    for(const s of this.ghosts){
      const q=1-s.age/13;
      scene.put(s.model,s.x,s.y,g.p.r*.75*(1-q),s.r/s.model.r*q,{face:heading[1+(s.age*90&1023)],tint:lit.white,strength:.3*(1-q)});
    }
    for(const s of this.burps)if(s.age<46){
      const r=s.r*Math.min(1,.3+s.age/12);
      scene.put(form.shell(),s.x,s.y,s.z,r/13,{layer:'soap',alpha:-1,tint:tintOf('c8ff5a')});
    }
    for(const b of this.bits){
      // Nothing should cover the view.
      const far=Math.hypot(b.x-this.eye.x,b.y-this.eye.y,b.z-this.eye.z)/this.r;
      scene.put(form.cube(),b.x,b.y,b.z,b.size*Math.min(1,b.life/12,far*.28),{tint:tintOf(b.color),glow:.25,face:heading[1+((b.life*40|0)&1023)]});
    }
    this.painted=this.t;
    if(!g.over)this.hand(g);
    scene.draw({...lands[themeOf(g)],seed:g.seed%9973,time:this.t});
  }

  // --- On the glass ---
  // The last meals of a blob that was just drawn at (x, y).
  swallowed(g,b,blob,x,y,r){
    const {ctx,t}=this,belly=this.bellies[b.i];
    if(!belly.list.length)return;
    const [lx,ly]=this.look,lean=clamp(belly.lean*.3,-.6,.6),low=hex(blob.pal[0]);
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
  // My own face, as in the old shooters: it chews, winces and shows what I just ate.
  me(g,x,y,r){
    const {ctx}=this,p=g.p,left=shelter(p);
    const turn=clamp(this.bellies[p.i].lean,-1,1)*.4,look=[Math.sin(turn+(p.vx/(p.r*SPEED))*.2),1],n=Math.hypot(...look);
    this.look=[look[0]/n,look[1]/n];
    if(this.baked!==this.t>>1||this.white){
      this.baked=this.t>>1;
      this.blob.bake({t:this.t,look:this.look,stretch:0,squash:clamp(this.spring,-.45,.45),mouth:clamp(this.mouth,0,1),
        blink:this.t%190<6||p.hp<35&&this.t%50<16,crown:p.bit,white:this.white>5,power:worn(p)[0]});
    }
    this.blob.draw(ctx,x,y,r);
    this.swallowed(g,p,this.blob,x,y,r);
    if(left&&!(left<90&&this.t%10<4))bubble(ctx,x,y-r*.2,r*(1.12+.3*Math.min(1,left/SPARED)));
  }
  // What is right in front of the gun decides what the crosshair says.
  cross(ui){
    const {ctx,dot:d}=this,{g,sight}=ui,p=g.p,x=Math.round(this.canvas.width/2),y=Math.round(this.canvas.height/2);
    const t=sight?.hit,b=sight?.blob;
    let color=cream,name='',part=0,hard='',mark=null;
    if(b){
      const left=shelter(t);
      color=left?aqua:cream;name=t.name;part=t.hp/HEALTH;
      if(left)hard='STILL SAFE';
    }else if(t){
      const food=canEat(p,t);
      color=food?lime:t.hunts?red:cream;
      name=title(t);
      mark=gauge(g,t);
      if(t.kind===KING){
        if(p.bit)color=cream;
      }else if(t.mode==='run')hard=food?'CATCH IT!':'IT WILL TRIP';
      else if(mark?.mark==='lock')hard='TOO BIG FOR NOW';
    }
    const gap=(3+5*this.kick)*d,arm=(3+(t?1:0))*d;
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const cx=x+u*(gap+arm/2),cy=y+v*(gap+arm/2),w=u?arm:d,h=v?arm:d;
      box(ctx,cx-w/2-d/2,cy-h/2-d/2,w+d,h+d,ink);
      box(ctx,cx-w/2,cy-h/2,w,h,color);
    }
    box(ctx,x-d/2,y-d/2,d,d,color);
    // A cross for a hit, and a golden one for a splat.
    if(this.marker||this.killed)for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]])for(let i=0;i<(this.killed?4:3);i++){
      const o=(this.killed?6:5)*d+i*d;
      box(ctx,x+u*o-d/2,y+v*o-d/2,d,d,this.killed?gold:'#ffffff');
    }
    if(mark)this.mark(mark,x,y,color===red?rose:color);
    if(!name)return;
    const top=y+19*d;
    text(ctx,name,x,top,d,color);
    if(hard)text(ctx,hard,x,top+11*d,d,color===red?rose:color);
    else if(b&&part>0){
      const w=36*d;
      box(ctx,x-w/2-d,top+11*d,w+2*d,5*d,ink);
      box(ctx,x-w/2,top+12*d,Math.max(d,w*part),3*d,color);
    }
  }
  // One or two dots, a ring that empties, or a lock. The shapes say it all, whatever the colour.
  mark({mark,left,part},x,y,color){
    const {ctx,dot:d}=this;
    if(mark==='lock')return this.lock(x,y+9*d,color);
    if(mark==='dots'){
      for(let i=0;i<left;i++){
        const u=x+(i-(left-1)/2)*7*d,v=y+12*d;
        for(const [g,c] of [[d,ink],[0,color]]){box(ctx,u-2*d-g,v-d-g,4*d+2*g,2*d+2*g,c);box(ctx,u-d-g,v-2*d-g,2*d+2*g,4*d+2*g,c);}
      }
      return;
    }
    // It empties clockwise from the top. The last bead fades, so that even the smallest hit shows.
    const full=part*LOCK;
    for(let i=0;i<LOCK;i++){
      const a=-(i+.5)/LOCK*2*Math.PI,u=x+Math.sin(a)*13*d,v=y-Math.cos(a)*13*d,k=clamp(full-i,0,1);
      ctx.globalAlpha=k>.001?1:.45;
      box(ctx,u-1.5*d,v-1.5*d,3*d,3*d,ink);
      if(k>.001){ctx.globalAlpha=.35+.65*k;box(ctx,u-d,v-d,2*d,2*d,color);}
    }
    ctx.globalAlpha=1;
  }
  // A padlock, seven dots wide and eight high from `y` down. Open, its bow stands up on one leg.
  lock(x,y,color,open=false){
    const {ctx,dot:d}=this,up=open?2*d:0;
    for(const [g,c] of [[d,ink],[0,color]]){
      box(ctx,x-2.5*d-g,y-up-g,5*d+2*g,d+2*g,c);
      box(ctx,x-2.5*d-g,y-up-g,d+2*g,3*d+up+2*g,c);
      box(ctx,x+1.5*d-g,y-up-g,d+2*g,(open?2:3)*d+2*g,c);
      box(ctx,x-3.5*d-g,y+3*d-g,7*d+2*g,5*d+2*g,c);
    }
    box(ctx,x-.5*d,y+4.5*d,d,2*d,ink);
  }
  // A star on whatever has just become worth a shot, and its lock springs open.
  sparkle(){
    const {ctx,dot:d,scene}=this,{width:w,height:h}=this.canvas;
    for(const {t,age} of this.glints){
      const at=scene.project(t.x,t.y,waist(t)),q=Math.sin(Math.PI*age/GLINT);
      if(!at)continue;
      // Clear of the news at the top and of the thumbs at the bottom.
      const x=clamp(at[0],12*d,w-12*d),y=clamp(at[1],h*.36,h*.64);
      for(const [long,thick,c] of [[13,3,gold],[9,5,gold],[11,1,'#ffffff'],[5,3,'#ffffff']]){
        const a=long*d*q,b=thick*d/2;
        box(ctx,x-a,y-b,2*a,2*b,c);box(ctx,x-b,y-a,2*b,2*a,c);
      }
      ctx.globalAlpha=Math.min(1,2*q);
      this.lock(x,y-26*d-Math.min(6,age*.4)*d,cream,age>7);
      ctx.globalAlpha=1;
    }
  }
  // My own slop runs down the glass where the hit came from.
  sloshed(ui){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,wide=w>h*1.2;
    for(const {side,colors,age} of this.splashes){
      // My face is in the middle of an upright phone, so it takes more to show around it.
      const c=splash(side,colors),flat=side==='ahead'||side==='behind',k=(wide?1.6:flat?2.3:1.4)*d,grow=Math.min(1,.55+age*.09),W=c.width*k*(flat?1:grow),H=c.height*k*(flat?grow:1);
      ctx.globalAlpha=.92*Math.min(1,(90-age)/35);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(c,Math.round(side==='left'?0:side==='right'?w-W:(w-W)/2),Math.round(side==='ahead'?0:side==='behind'?h-H:this.flank(ui)-H/2+age*.08*d),Math.round(W),Math.round(H));
      ctx.globalAlpha=1;
    }
  }
  // How high the warnings on the left and on the right are: under the radar and the news, over the thumbs.
  flank(ui){
    const {dot:d}=this,{width:w,height:h}=this.canvas;
    return w>h*1.2?ui.touch?Math.min(h*.58,h-80*d):h*.58:Math.max(h*.42,145*d);
  }
  // A bold arrow with a picture of the hunter that I can't see.
  warning(ui){
    const {ctx,dot:d,alarm:a}=this;
    this.warnBox=null;
    if(!a)return;
    const {width:w,height:h}=this.canvas,{t,side,near,hop,age}=a,flat=w>h*1.2,s=(16+12*near)*d*(age<8?1.24-.03*age:1),tip=s*.55,half=s/2;
    // From the middle of the picture to where the arrow points.
    const [u,v]=side==='left'?[-1,0]:side==='right'?[1,0]:side==='behind'?[0,1]:[0,ui.pitch<0?-1:1];
    const flash=hop&&this.t%12<6,nudge=hop?Math.abs(Math.sin(this.t*.26))*2*d:0,words=16*d;
    let x=u<0?4*d+tip+half:u>0?w-4*d-tip-half:w/2,y=this.flank(ui);
    if(side==='behind'){
      // On a phone my face is in the middle, with my health and relics on top of it.
      const low=ui.touch?flat?4:58+13*Object.keys(ui.g.p.powers).length:flat?4:32;
      y=h-low*d-tip-half;
      if(ui.touch&&flat)x+=48*d;
    }else if(side==='ahead')y=(flat?52:98)*d+(v<0?tip:words)+half;
    const wide=Math.max(half+(u?tip:0),20*d),top=half+(v<0?tip:words),bottom=half+(v>0?tip:v<0?words:0);
    // Thumbs hide what is under them, so stay above.
    let up=0;
    if(ui.touch){
      const {stick:q,thumb}=ui,fingers=[q&&{x:q.x+q.dx*20*d,y:q.y+q.dy*20*d},thumb].filter(Boolean);
      for(const f of fingers)if(Math.abs(f.x-x)<wide+13*d&&f.y>y-top)up=Math.max(up,y+bottom+13*d-f.y);
      up=Math.min(up,Math.max(0,y-top-(flat?20:50)*d));
    }
    a.up+=(up-a.up)*(age?.3:1);
    y-=a.up;
    this.warnBox=[x-half-(u<0?tip:0),y-half-(v<0?tip:0),s+(u?tip:0),s+(v?tip:0)];
    x+=u*nudge;y+=v*nudge;
    const color=flash?gold:red;
    // The head is a stack of bars, the longest in the middle.
    for(const [g,c] of [[2*d,ink],[0,color]]){
      box(ctx,x-half-g,y-half-g,s+2*g,s+2*g,c);
      for(let i=0;i<7;i++){
        const far=half+tip*(i+1)/7+g,arm=s*.72*(1-i/7)+g;
        if(u)box(ctx,u<0?x-far:x,y-arm,far,2*arm,c);else box(ctx,x-arm,v<0?y-far:y,2*arm,far,c);
      }
    }
    const rim=half-1.5*d;
    box(ctx,x-rim,y-rim,2*rim,2*rim,flash?red:'#2b2147');
    const pic=hunter(t,themeOf(ui.g)),k=(2*rim-2*d)/Math.max(pic.w,pic.h);
    stamp(ctx,pic,x+(pic.ox-pic.w/2)*k,y+(pic.oy-pic.h/2)*k,k);
    if(hop){
      const X=clamp(x+u*tip/2,22*d,w-22*d);
      text(ctx,'HOP!',X,v<0?y+half+4*d:y-half-(u?s*.22:0)-16*d,2*d,flash?'#ffffff':gold);
    }
  }
  // Gold crown marker once you can bite the Slop King: near the top edge with distance when off-screen,
  // or floating above his head saying "SHOOT TO BITE!" once you see him in front of you.
  crown(ui,under,side){
    const {ctx,dot:d,scene,kingMark:m}=this;
    this.crownBox=null;
    if(!m)return;
    const {width:w,height:h}=this.canvas,flat=w>h*1.2,pic=art.crown();
    const pop=m.age<8?1.24-.03*m.age:1;
    const head=m.seen&&scene.project(m.t.x,m.t.y,m.t.r*2.55);
    if(head){
      const scale=Math.min(d,(w-8*d)/measure(PROMPT)),tw=measure(PROMPT)*scale;
      const bob=Math.sin(this.t*.14)*1.5*d,x=clamp(head[0],tw/2+4*d,w-tw/2-4*d);
      const minY=under+34*d,maxY=Math.min(h-(ui.touch?66:28)*d,h*.56);
      const ay=clamp(head[1]-4*d+bob,minY,Math.max(minY,maxY));
      const cw=14*d*pop,k=cw/Math.max(pic.w,pic.h),cy=ay-24*d;
      stamp(ctx,pic,x+(pic.ox-pic.w/2)*k,cy+(pic.oy-pic.h/2)*k,k,k,'',d,ink);
      text(ctx,PROMPT,x,ay-14*d,scale,gold);
      for(const [g,c] of [[d,ink],[0,gold]])for(let i=0;i<4;i++){
        const arm=(3.5-i)*d+g;
        box(ctx,x-arm,ay-4*d+i*d-g,2*arm,d+2*g,c);
      }
      const left=Math.min(x-tw/2-scale,x-cw/2-d),right=Math.max(x+tw/2+scale,x+cw/2+d);
      this.crownBox=[left,ay-33*d,right-left,34*d];
      return;
    }
    const s=15*d*pop,half=s/2,tip=s*.5,nudge=Math.abs(Math.sin(this.t*.14))*1.5*d;
    const [u,v]=m.dir==='left'?[-1,0]:m.dir==='right'?[1,0]:m.dir==='up'?[0,-1]:[0,1];
    const dist=m.meters+' M',tw=measure(dist)*d;
    const radarBottom=(side?22*d:under)+(flat?48:40)*d;
    let x=u<0?4*d+tip+2*d+half:u>0?w-4*d-tip-2*d-half:w/2;
    let y=radarBottom+3*d+2*d+half,textY=y+half+4*d;
    if(!u){
      const topBase=flat?under+4*d:radarBottom+3*d;
      if(v<0){y=topBase+tip+2*d+half;textY=y+half+4*d;}
      else{textY=topBase;y=topBase+11*d+2*d+half;}
    }
    const bx=x+u*nudge,by=y+v*nudge,lx=clamp(bx,tw/2+3*d,w-tw/2-3*d);
    const left=Math.min(bx-half-(u<0?tip:0)-2*d,lx-tw/2-d);
    const right=Math.max(bx+half+(u>0?tip:0)+2*d,lx+tw/2+d);
    const top=Math.min(by-half-(v<0?tip:0)-2*d,textY-d);
    const bottom=Math.max(by+half+(v>0?tip:0)+2*d,textY+8*d);
    this.crownBox=[left,top,right-left,bottom-top];
    const frame=m.age<10&&this.t%6<3?cream:gold;
    for(const [g,c] of [[2*d,ink],[0,frame]]){
      box(ctx,bx-half-g,by-half-g,s+2*g,s+2*g,c);
      for(let i=0;i<7;i++){
        const far=half+tip*(i+1)/7+g,arm=s*.7*(1-i/7)+g;
        if(u)box(ctx,u<0?bx-far:bx,by-arm,far,2*arm,c);else box(ctx,bx-arm,v<0?by-far:by,2*arm,far,c);
      }
    }
    const rim=half-1.5*d;
    box(ctx,bx-rim,by-rim,2*rim,2*rim,'#2b2147');
    const k=(2*rim-d)/Math.max(pic.w,pic.h);
    stamp(ctx,pic,bx+(pic.ox-pic.w/2)*k,by+(pic.oy-pic.h/2)*k,k);
    text(ctx,dist,lx,textY,d,gold);
  }
  // Red on the side that it came from.
  pain(ui){
    const {ctx,dot:d}=this,{g}=ui,p=g.p,{width:w,height:h}=this.canvas,x=w/2,y=h/2,edge=Math.max(this.white/10,p.hp<35?.35+.2*Math.sin(this.t*.2):0);
    if(edge>0||shelter(p)){
      const c=edge>0?red:'#7fd8f5',a=edge>0?edge:shelter(p)<90&&this.t%10<4?.1:.3;
      for(let i=0;i<4;i++){
        ctx.globalAlpha=a*(1-i/4)*.8;
        const o=i*4*d,s=4*d;
        box(ctx,o,o,w-2*o,s,c);box(ctx,o,h-o-s,w-2*o,s,c);box(ctx,o,o+s,s,h-2*o-2*s,c);box(ctx,w-o-s,o+s,s,h-2*o-2*s,c);
      }
      ctx.globalAlpha=1;
    }
    for(const s of this.stings){
      const a=Math.atan2(s.y-p.y,s.x-p.x)-ui.yaw,r=30*d;
      ctx.globalAlpha=Math.min(1,(50-s.age)/20);
      for(let i=-3;i<=3;i++){
        const b=a+i*.12,k=(4-Math.abs(i)*.6)*d;
        box(ctx,x+Math.sin(b)*r-k/2,y-Math.cos(b)*r-k/2,k,k,red);
      }
      ctx.globalAlpha=1;
    }
  }
  // Seen from above, with my own nose up: rivals, the King, relics and the moon.
  radar(ui,x,y,r){
    const {ctx,dot:d}=this,{g}=ui,p=g.p,c=Math.cos(ui.yaw),s=Math.sin(ui.yaw),reach=22*p.r;
    ctx.globalAlpha=.62;
    for(let i=-r;i<r;i+=2*d){const w=Math.sqrt(Math.max(0,r*r-(i+d)**2));box(ctx,x-w,y+i,2*w,2*d,ink);}
    ctx.globalAlpha=.5;
    for(let i=1;i<6;i++)for(const o of [-1,1])box(ctx,x+o*i*3*d*.72-d/2,y-i*3*d-d/2,d,d,'#a99bd8');
    ctx.globalAlpha=1;
    const spot=(t,draw)=>{
      const dx=(t.x-p.x)/reach,dy=(t.y-p.y)/reach,n=Math.hypot(dx,dy),k=(n>.88?.88/n:1)*r;
      draw(x+(dy*c-dx*s)*k,y-(dx*c+dy*s)*k,n>.88);
    };
    for(const t of g.things){
      if(t.dead||t.kind!==RELIC&&t.kind!==KING||t.kind===RELIC&&t.prey&&t.prey!==p&&!minds(p,t))continue;
      if(t.kind===RELIC)spot(t,(u,v)=>this.badge(t.relic,u,v,(this.t%30<20?9:7)*d));
      else if(!p.bit)spot(t,(u,v)=>{
        const color=canEat(p,t)?lime:red;
        box(ctx,u-3*d,v-d,6*d,4*d,color);for(const o of [-3,-1,1.5])box(ctx,u+o*d,v-3*d,1.5*d,2*d,gold);
      });
    }
    for(const b of g.blobs)if(b!==p)spot(b,(u,v,far)=>{
      const k=far?.75:1;
      box(ctx,u-2.5*d*k,v-2.5*d*k,5*d*k,5*d*k,ink);
      box(ctx,u-1.5*d*k,v-1.5*d*k,3*d*k,3*d*k,shelter(b)?aqua:cream);
    });
    if(g.moon&&g.champ!==p)spot(g.moon,(u,v)=>{const m=art.moon(),k=8*d/m.w;stamp(ctx,m,u,v+(m.oy-m.h/2)*k,k);});
    box(ctx,x-d,y-2*d,2*d,4*d,pink);box(ctx,x-2*d,y,4*d,2*d,pink);
  }
  // A relic on the glass, always the same picture.
  badge(id,x,y,wide){
    const s=art.relic(id),k=wide/s.w;
    stamp(this.ctx,s,x+(s.ox-s.w/2)*k,y+(s.oy-s.h/2)*k,k,k,'',this.dot*.7,ink);
  }
  // Names over the heads of the others.
  tagged(ui){
    const {ctx,dot:d,scene}=this,{g}=ui,{width:w,height:h}=this.canvas,p=g.over?g.champ:g.p,gap=b=>Math.hypot(b.x-p.x,b.y-p.y)-b.r;
    const seen=this.labels.map(([b,top])=>({b,at:scene.project(b.x,b.y,top)}))
      .filter(({b,at})=>at&&at[0]>0&&at[0]<w&&at[1]>-h*.2&&at[1]<h*.95&&gap(b)<17*p.r).sort((a,b)=>gap(a.b)-gap(b.b));
    // The nearest that can be read show their relics too, and the others only a name.
    const taken=[];
    seen.slice(0,5).forEach(({b,at:[x,y]})=>{
      const near=taken.length<CLOSE,has=near?worn(b):[],wide=(measure(b.name)/2+2)*d,u=clamp(x,wide,w-wide-11*d*has.length);
      let v=clamp(y-10*d,4*d,h*.8);
      // Whoever stands behind somebody else keeps quiet.
      if(taken.some(([a,c,e])=>Math.abs(a-u)<c+wide&&Math.abs(e-v)<26*d))return;
      taken.push([u,wide,v]);
      const hurt=b.hp<HEALTH;
      if(hurt){
        box(ctx,u-13*d,v+2*d,26*d,4*d,ink);box(ctx,u-12*d,v+3*d,24*d*b.hp/HEALTH,2*d,cream);
        v-=5*d;
      }
      if(tags[b.kind]&&near){text(ctx,tags[b.kind],u,v,d,'#a99bd8');v-=9*d;}
      text(ctx,b.name,u,v,d,cream);
      has.forEach((id,i)=>this.badge(id,u+wide+(5+11*i)*d,v+3.5*d,10*d));
    });
    for(const [t,top] of this.finds){
      const at=scene.project(t.x,t.y,top),{name}=relics[t.relic],wide=(measure(name)/2+2)*d;
      if(!at||at[0]<0||at[0]>w||at[1]<0||at[1]>h)continue;
      const u=clamp(at[0],wide,w-wide),v=clamp(at[1]-8*d,4*d,h*.8);
      // Its shape says enough when a rival stands there.
      if(!taken.some(([a,c,e])=>Math.abs(a-u)<c+wide&&Math.abs(e-v)<26*d))text(ctx,name,u,v,d,hue(t.relic));
    }
    for(const [x,y,z,words,big] of this.signs){
      const at=scene.project(x,y,z);
      if(at&&at[0]>0&&at[0]<w)text(ctx,words,at[0],clamp(at[1]-10*d*big,2*d,h*.8),d*big,red);
    }
    for(const s of this.pops){
      const at=s.z===null?[w/2,h*.36]:scene.project(s.x,s.y,s.z);
      if(at)text(ctx,s.words,clamp(at[0],measure(s.words)*d/2,w-measure(s.words)*d/2),clamp(at[1],20*d,h*.86)-s.age*d*.4,d*(s.age<5?2:1.5),s.color);
    }
  }
  // Keep the comparison in the ladder's spot while the player looks away to eat.
  kingGuide(g,y,action){
    const {ctx,dot:d}=this,w=this.canvas.width,x=w/2,k=Math.min(d,(w-4*d)/161);
    const color=action==='bite'?lime:rose;
    ctx.globalAlpha=.84;
    box(ctx,x-80.5*k,y,161*k,25*k,ink);
    ctx.globalAlpha=1;
    const s=art.king(),fit=13*k/Math.max(s.w,s.h);
    stamp(ctx,s,x+(s.ox-s.w/2)*fit,y+7*k+(s.oy-s.h/2)*fit,fit);
    text(ctx,'YOU '+size(g.p.r).toFixed(2)+' M',x-11*k,y+4*k,k,pink,1);
    text(ctx,'KING '+size(g.king.r).toFixed(2)+' M',x+11*k,y+4*k,k,gold,0);
    text(ctx,kingTips[action],x,y+15*k,k,color);
    return y+28*k;
  }
  // The last call: how long until the moon lands, where I stand and what to do about it.
  countdown(g,y,call,side){
    const {ctx,dot:d}=this,{width:w,height:h}=this.canvas,flat=w>h*1.2,{seconds,line,advice,rank}=call,last=seconds<=LAST;
    // On a wide screen the words stand next to the number, to keep the view free.
    const big=(flat&&h<220*d?3:4)*d,tall=7*big,num=flat?11*big+7*d:0,long=Math.max(measure(line),measure(advice));
    const k=Math.min(d,(w-(side?112:10)*d-num)/long),wide=long*k+num,left=(w-wide)/2,high=tall+(flat?7:29)*d;
    ctx.globalAlpha=.84;
    box(ctx,left-4*d,y,wide+8*d,high,ink);
    ctx.globalAlpha=1;
    // Every second lands with a little jump, and the last ones in red.
    const age=60*seconds-g.moon.wait,pop=big*(1+(last?.3:.12)*clamp(1-age/14,0,1)),mid=y+3.5*d+tall/2;
    text(ctx,String(seconds),flat?left+5.5*big:w/2,mid-3.5*pop,pop,last?age<8?'#ffffff':red:gold);
    const x=flat?left+num+long*k/2:w/2,top=flat?mid-9*d:y+tall+8*d;
    text(ctx,line,x,top,k,last?rose:cream);
    text(ctx,advice,x,top+11*d,k,rank===1?lime:gold);
    this.callBox=[left-4*d,y,wide+8*d,high];
    return y+high+3*d;
  }
  // The menu of the run: what is edible is lit, the rest is still a shadow.
  ladder(g,y,most){
    const {ctx,dot:d}=this,w=this.canvas.width,cell=Math.min(most*d,(w-6*d)/9),left=(w-cell*9)/2,k=g.p.tier;
    const from=k?kinds[k].r:.8,to=k<MOON?kinds[k+1].r:1e9;
    const part=k<MOON?clamp(Math.log(Math.max(g.p.r,from)/from)/Math.log(to/from),0,1):1;
    ctx.globalAlpha=.7;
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
    const {ctx,dot:d}=this,{g}=ui,{width:w,height:h}=this.canvas,p=g.p,flat=w>h*1.2;
    this.sloshed(ui);
    this.sparkle();
    this.cross(ui);
    this.pain(ui);
    text(ctx,size(p.r).toFixed(1)+' M',5*d,5*d,2*d,pink,0);
    const call=lastCall(g),left=call?call.seconds:Math.max(0,Math.ceil((MOONFALL-g.time)/60)),late=left<=15;
    const clock=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    // Leave room for a two-digit size on small phones.
    const cx=Math.max(86*d,w*(flat?.5:.47)),m=art.moon(),k=13*d/m.w;
    stamp(ctx,m,cx-10*d,10*d+(m.oy-m.h/2)*k,k);
    text(ctx,clock,cx-d,6.5*d,d*1.25,late?rose:cream,0);
    this.icons(false);
    const action=kingAction(g),guide=!call&&action&&!p.bit,top=flat?19*d:21*d;
    const side=flat&&w>=(call?320:guide?280:0)*d;
    this.callBox=null;
    const under=call?this.countdown(g,top,call,side):guide?this.kingGuide(g,top,action):this.ladder(g,top,flat?12:20);
    const y=side?23*d:under;
    const rank=1+ranking(g).indexOf(p);
    text(ctx,nth(rank)+' OF '+g.blobs.length,5*d,y,d,rank===1?gold:cream,0);
    text(ctx,'SPLATS '+p.splats,5*d,y+11*d,d,p.splats?pink:cream,0);
    // What counts is eaten after joining, so a big blob can still have some way to go.
    if(p.bit)text(ctx,'✓ '+kingTips.done,5*d,y+22*d,d,lime,0);
    else if(ui.round&&!ui.guest&&!g.moon){
      const {share}=ui.round;
      text(ctx,share<100?'VOTE '+share+'%':'IDEA: BITE THE KING',5*d,y+22*d,d,share<100?lime:gold,0);
    }
    this.joined(ui,y+35*d);
    const rr=(flat?24:20)*d,ry=(side?22*d:under)+rr;
    this.radar(ui,w-rr-4*d,ry,rr);
    this.news(g,w-4*d,ry+rr+5*d);
    // My face and my health. Thumbs need the corners.
    const touch=ui.touch,fx=touch?w/2:26*d,fy=h-(touch&&!flat?17:22)*d;
    this.me(g,fx,fy,15*d);
    const bar=44*d,bx=touch?w/2-bar/2:50*d,by=touch?fy-32*d:h-19*d;
    box(ctx,bx-d,by-d,bar+2*d,8*d,ink);
    box(ctx,bx,by,bar,6*d,'#3b2f63');
    box(ctx,bx,by,bar*p.hp/HEALTH,6*d,p.hp<35?red:p.hp<70?gold:lime);
    if(!touch)text(ctx,String(Math.ceil(p.hp)),bx,by-11*d,d,cream,0);
    let v=by-(touch?14:25)*d;
    for(const id in p.powers){
      const wide=44*d,x=bx;
      box(ctx,x+5*d,v+4*d,wide,5*d,ink);
      box(ctx,x+6*d,v+5*d,(wide-2*d)*p.powers[id]/POWER,3*d,p.powers[id]<120&&this.t%12<6?'#ffffff':hue(id));
      this.badge(id,x,v+7*d,12*d);
      v-=13*d;
    }
    const b=this.banner;
    if(b){
      const pop=b.age<8?1.08-.01*b.age:1,wide=flat?w*.62:w-30*d,big=Math.min(flat?1.75:2,wide/(measure(b.head)*d));
      // Clear of the crosshair.
      const y=flat?(call?under+2*d:(guide?50:41)*d):Math.max(h*.22,96*d);
      ctx.globalAlpha=b.age>115?(130-b.age)/15:1;
      const s=b.sprite,k=(flat?16:24)*d*pop/Math.max(s.w,s.h),at=flat?w/2-measure(b.head)*d*big/2-14*d:w/2,row=flat?y+8*d:y+11*d,top=flat?y:y+25*d;
      stamp(ctx,s,at+(s.ox-s.w/2)*k,row+(s.oy-s.h/2)*k,k,k,'',d,'#ffffff');
      text(ctx,b.head,w/2,top,d*big*pop,b.color||gold);
      if(b.line)this.fit(b.line,top+17*d,cream);
      ctx.globalAlpha=1;
    }
    if(ui.hint&&!b&&!this.alarm){
      const y=h*(flat?.7:.64);
      this.fit(touch?'LEFT THUMB WALKS. RIGHT THUMB AIMS':ui.steer==='keys'?'ARROWS TO TURN. F TO SHOOT':'WASD TO WALK. MOUSE TO AIM AND SHOOT',y,cream);
      if(!touch)text(ctx,'SPACE TO HOP',w/2,y+12*d,d,cream);
      text(ctx,'SHOOT AND EAT WHAT IS GREEN',w/2,y+(touch?12:24)*d,d,lime);
    }else if(ui.free&&!touch&&ui.t%60<44)text(ctx,'CLICK TO AIM',w/2,h*.7,d,gold);
    if(touch)this.pads(ui);
    this.crown(ui,under,side);
    this.warning(ui);
  }
  // Who splatted whom.
  news(g,x,y){
    const {ctx,dot:d}=this,name=b=>b===g.p?'YOU':b.name;
    this.feed.forEach(({a,b,age},i)=>{
      const at=y+i*10*d,mine=a===g.p||b===g.p,right=measure(name(b))*d,s=art.glob(),k=7*d/s.w;
      ctx.globalAlpha=Math.min(1,(260-age)/40);
      text(ctx,name(b),x,at,d,b===g.p?rose:mine?gold:cream,1);
      stamp(ctx,s,x-right-6*d,at+3.5*d+(s.oy-s.h/2)*k,k);
      text(ctx,name(a),x-right-12*d,at,d,a===g.p?lime:mine?gold:cream,1);
      ctx.globalAlpha=1;
    });
  }
  // Where the thumbs go. The app asks for the same circles.
  spots(){
    const {dot:d}=this,{width:w,height:h}=this.canvas;
    return {fire:[w-27*d,h-34*d,17*d],jump:[w-58*d,h-20*d,11*d]};
  }
  pads(ui){
    const {ctx,dot:d}=this,{fire,jump}=this.spots(),{width:w,height:h}=this.canvas;
    const ring=([x,y,r],color,down)=>{
      ctx.globalAlpha=down?.75:.4;
      box(ctx,x-r*.7,y-r,r*1.4,r*2,color);box(ctx,x-r,y-r*.7,r*.3,r*1.4,color);box(ctx,x+r*.7,y-r*.7,r*.3,r*1.4,color);
      ctx.globalAlpha=1;
    };
    ring(fire,'#f24db4',ui.fire);ring(jump,'#5f51a0',ui.jump);
    const [x,y]=fire;
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])box(ctx,x+u*6*d-(u?2:.5)*d,y+v*6*d-(v?2:.5)*d,(u?4:1)*d,(v?4:1)*d,'#ffffff');
    for(let i=0;i<4;i++)box(ctx,jump[0]-(1+i)*d,jump[1]-(3-i*1.5)*d,(2+2*i)*d,2*d,'#ffffff');
    const s=ui.stick,home=s?[s.x,s.y]:[30*d,h-36*d],r=20*d;
    ring([...home,r],cream);
    ctx.globalAlpha=.8;
    box(ctx,home[0]+(s?.dx||0)*r-7*d,home[1]+(s?.dy||0)*r-7*d,14*d,14*d,'#f24db4');
    ctx.globalAlpha=1;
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
    this.fit('SHOOT YOUR FRIENDS. EAT THE MOON.',y+7*d,cream);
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
    this.veil(Math.min(.7,(ui.t-ui.endedAt-100)*.03));
    const list=kinds.map((kind,k)=>[k,p.ate[kind.id]]).filter(([,n])=>n);
    const cols=flat?9:Math.min(5,Math.max(1,list.length)),rows=Math.ceil(list.length/cols),cell=Math.min(34*d,(w-12*d)/cols);
    const note=ui.reward||(ui.knock?ui.knock+' WAITS FOR YOU!':'');
    const tall=(note?149:137)*d+rows*31*d-(flat?8*d:0);
    let y=Math.max(4*d,(h-tall)/2);
    const head=won?'YOU ATE THE MOON!':g.champ.name+' ATE THE MOON';
    text(ctx,head,w/2,y,d*Math.min(2,(w-10*d)/(measure(head)*d)),won?gold:cream);
    y+=19*d;
    // My size next to the top 3 when there is room for it, or above.
    const table=ranking(g),mine=table.indexOf(p),mx=flat?w/2-68*d:w/2,tx=flat?w/2+58*d:w/2;
    const my=ui.record?'NEW RECORD!':'RECORD '+size(ui.best).toFixed(1)+' M';
    text(ctx,size(p.r).toFixed(1)+' M',mx,y,3*d,pink);
    text(ctx,nth(mine+1)+' - '+my,mx,y+25*d,d,ui.record&&this.t%40<28?lime:gold);
    if(p.splats&&flat)text(ctx,p.splats+' SPLAT'+(p.splats>1?'S':''),mx,y+36*d,d,cream);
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
    y+=flat?51*d:38*d;
    list.forEach(([k,n],i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,list.length-row*cols),x=w/2+(i%cols-(count-1)/2)*cell;
      const s=portrait(k,themeOf(g)),fit=18*d/Math.max(s.w,s.h),q=clamp((ui.t-ui.endedAt-110-i*7)/8,0,1);
      if(!q)return;
      stamp(ctx,s,x-(s.w/2-s.ox)*fit,y+row*31*d+18*d-(s.h-s.oy)*fit,fit*q,fit*(2-q),'',d*.7,cream);
      text(ctx,k===KING?'✓':String(n),x,y+row*31*d+20*d,d,k===KING?lime:cream);
    });
    y+=rows*31*d+3*d;
    if(note){text(ctx,note,w/2,y,d,lime);y+=12*d;}
    this.button('again','Play again',w/2-73*d,y,88*d,26*d,'AGAIN',true);
    this.button('invite','Invite: copy a link for a friend',w/2+20*d,y,53*d,26*d,'INVITE');
  }
  draw(ui){
    this.ui=ui;
    this.buttons=[];
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    if(this.scene.ready)this.paint(ui);
    else{
      this.labels=[];this.signs=[];this.finds=[];
      this.camera(ui);
      box(this.ctx,0,0,this.canvas.width,this.canvas.height,'#3b2f63');
      if(!this.scene.gl)this.fit('THIS BROWSER CAN NOT SHOW 3D (WEBGL 2)',this.canvas.height*.46,rose);
    }
    if(ui.mode==='play'||ui.mode==='wait'&&ui.round||ui.mode==='paused'||ui.mode==='over'&&ui.t-ui.endedAt<=100)this.tagged(ui);
    if(ui.mode==='play')this.hud(ui);
    if(ui.mode==='title')this.title(ui);
    if(ui.mode==='wait')this.wait(ui);
    if(ui.mode==='paused')this.paused(ui);
    if(ui.mode==='over'&&ui.t-ui.endedAt>100)this.result(ui);
    if(ui.toast&&ui.t<ui.expires)this.fit(ui.toast,this.canvas.height*.8,lime);
    // A hit is a soft blush.
    if(this.white>5&&ui.mode==='play'){this.ctx.globalAlpha=(this.white-5)*.04;box(this.ctx,0,0,this.canvas.width,this.canvas.height,'#ffd6dc');this.ctx.globalAlpha=1;}
  }
}
