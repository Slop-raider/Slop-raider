// Computer blobs. They see the island like anybody else, and only steer.
import {N,MID,RADIUS,SPEED,HZ,CHEST,COIN,CANNON,BALL,NIGHT,KNOT,turnTo,fireflyAt,at,isle,percent} from './world.mjs';

const NAMES='GLOOP,MR DRIP,BLORB,SQUISH,OOZY,PUDDLE,SLIMON,GOOBER,SPLOTCH,JELLY JAN,MUCK,BLOBERT,DRIZZLE,GUNK,SOUPY,STICKY RIK,WOBBLES,SLURP,PLOP,GRAVY,CUSTARD,FONDUE,SIR OOZE,GLOBBY'.split(',');
export function newBot(taken,random=Math.random){
  const free=NAMES.filter(n=>!taken.includes(n)),level=random();
  return {bot:true,name:free[Math.floor(random()*free.length)]||'BLOB',hat:random()<.6?Math.floor(random()*14):0,
    // level: how careful, how greedy and how nasty it is.
    mind:{wary:.4+level*.7,greed:7+random()*8,nasty:.05+level*.22,shake:.25-.18*level,plan:null,next:0,chase:null}};
}
function nearestHome(w,p){
  const cx=Math.floor(p.x),cy=Math.floor(p.y);
  for(let r=0;r<90;r++){
    let best,most=Infinity;
    const look=(x,y)=>{
      if(x<0||y<0||x>=N||y>=N||w.owner[y*N+x]!==p.id)return;
      const d=Math.hypot(x+.5-p.x,y+.5-p.y);
      if(d<most){most=d;best=[x+.5,y+.5,d];}
    };
    for(let i=-r;i<=r;i++){look(cx+i,cy-r);look(cx+i,cy+r);look(cx-r,cy+i);look(cx+r,cy+i);}
    if(best)return best;
  }
  return [MID,MID,99];
}
const far=(p,[x,y])=>Math.hypot(x-p.x,y-p.y);
// How close somebody can get to my tail, in units.
function threat(w,p){
  let most=99;
  const see=(q,pace)=>{
    if(Math.hypot(q.x-p.x,q.y-p.y)>45)return;
    for(let i=0;i<p.points.length;i+=3)most=Math.min(most,(Math.hypot(q.x-p.points[i][0],q.y-p.points[i][1])-1)*pace);
  };
  for(const q of w.players.values())if(q!==p&&!q.shot&&!w.friends(p,q))see(q,1);
  // Somebody is about to come down on it.
  const n=w.cannon;
  if(n?.landAt>w.time&&n.p!==p)for(let i=0;i<p.points.length;i+=3)if(Math.hypot(p.points[i][0]-n.tx,p.points[i][1]-n.ty)<CANNON.r+1)most=Math.min(most,2);
  if(w.king&&!(w.king.dizzy>w.time))see({x:w.king.x,y:w.king.y},1.6);
  // Dodge giant mum's path when her dotted line warns or she is stomping across.
  const m=w.mum;
  if(m&&w.time<m.atBeach&&m.p!==p){
    const ux=Math.cos(m.dir),uy=Math.sin(m.dir),ahead=Math.hypot(m.ex-m.x,m.ey-m.y);
    for(let i=0;i<p.points.length;i+=3){
      const px=p.points[i][0]-m.x,py=p.points[i][1]-m.y,proj=px*ux+py*uy;
      if(proj>-4&&proj<ahead+2&&Math.abs(px*-uy+py*ux)<5.5)most=Math.min(most,Math.max(0,proj*.35));
    }
  }
  // Or a beach ball is about to roll over it.
  const b=w.ball;
  if(b?.to&&b.p&&b.p!==p){
    const ux=Math.cos(b.dir),uy=Math.sin(b.dir);
    for(let i=0;i<p.points.length;i+=3){
      const px=p.points[i][0]-b.x,py=p.points[i][1]-b.y,ahead=px*ux+py*uy;
      if(ahead>-1&&ahead<BALL.hop*1.5&&Math.abs(px*-uy+py*ux)<BALL.cut+1)most=Math.min(most,Math.max(0,ahead*.4));
    }
  }
  return most;
}
const inside=c=>{const d=Math.hypot(c[0]-MID,c[1]-MID);return d>RADIUS-1?[MID+(c[0]-MID)/d*(RADIUS-1),MID+(c[1]-MID)/d*(RADIUS-1)]:c;};
// Give people a head start. When the painting starts, race for the canvas.
function raceTarget(w,p){
  if(w.volcano)return w.volcano.up<=w.time?w.volcano:null;
  if(w.artist?.p)return w.artist.thief||w.artist.p===p?null:w.artist.canvas;
  const v=w.duck||w.crab||w.cannon||w.raccoon||w.artist||w.ball;
  if(!v||w.time-v.born<=3*HZ||w.cannon?.p||w.ball?.to||w.raccoon&&w.raccoon.state!=='sneak')return null;
  return v;
}
function rush(w,p,m,v){
  if(!v)return null;
  // With seven events sharing the island, don't let an overlooked one stall the queue.
  const eager=v===w.artist?.canvas||w.time-(v.born??v.up)>8*HZ;
  if(w.random()>(eager?.85:.5)||far(p,[v.x,v.y])>m.greed*(eager?3.5:2.5))return null;
  const a=Math.atan2(v.y-p.y,v.x-p.x),side=w.random()<.5?1:-1,r=v===w.crab||v===w.raccoon?5:4.5;
  return [side,0,-side].map(s=>a+s*Math.PI/2).map(b=>inside([v.x+Math.cos(b)*r,v.y+Math.sin(b)*r]));
}
// A loop to walk: out, across, and back.
function plan(w,p,m){
  const {random}=w,size=Math.min(m.greed*(1+percent(p.land)*.04),24);
  let best=null,most=-Infinity;
  for(let i=0;i<14;i++){
    const a=random()*2*Math.PI,deep=size*(.6+random()*.7),wide=size*(.5+random()*.6)*(random()<.5?1:-1);
    // Walk to the border first.
    let x=p.x,y=p.y,n=0;
    while(n<70&&w.owner[at(x,y)]===p.id){x+=Math.cos(a);y+=Math.sin(a);n++;}
    const c1=[x+Math.cos(a)*deep,y+Math.sin(a)*deep],c2=[c1[0]-Math.sin(a)*wide,c1[1]+Math.cos(a)*wide];
    const way=[inside(c1),inside(c2)];
    let score=-n*.5;
    // What is in there?
    for(let u=.15;u<1;u+=.2)for(let v=.1;v<1;v+=.2){
      const sx=x+Math.cos(a)*deep*u-Math.sin(a)*wide*v,sy=y+Math.sin(a)*deep*u+Math.cos(a)*wide*v;
      if(Math.hypot(sx-MID,sy-MID)>=RADIUS){score-=1.5;continue;}
      const o=w.owner[at(sx,sy)];
      score+=o===p.id?-1:o?1.4:1;
    }
    const mx=x+Math.cos(a)*deep*.5-Math.sin(a)*wide*.5,my=y+Math.sin(a)*deep*.5+Math.cos(a)*wide*.5;
    for(const it of w.items.values())if(Math.abs(it.x-mx)<deep*.5&&Math.abs(it.y-my)<deep*.5)score+=it.kind===CHEST?5:it.kind===COIN?.7:1.5;
    for(const g of w.ghosts)if(Math.abs(g.x-mx)<deep*.5&&Math.abs(g.y-my)<deep*.5)score+=3;
    for(const q of w.players.values())if(q!==p){const d=Math.hypot(q.x-mx,q.y-my);if(d<18)score-=(18-d)*m.wary*.6;}
    // A bubble or a dizzy King gives a bot time to risk a loop around him.
    if(w.king&&Math.hypot(w.king.x-mx,w.king.y-my)<9)score+=p.bubble>w.time+4*HZ||w.king.dizzy>w.time?14:-8*m.wary;
    if(score>most){most=score;best=way;}
  }
  return best;
}
// Somebody is coming straight at me while we are both out: a chance to tie the tails together.
// People get a yes more often than other bots do. One decision for every trip of theirs.
function stranger(w,p,m){
  if(!w.ready(p))return null;
  for(const q of w.players.values()){
    if(q===p||!w.ready(q)||w.friends(p,q)||far(p,[q.x,q.y])>18)continue;
    const a=Math.atan2(q.y-p.y,q.x-p.x);
    if(Math.abs(turnTo(p.dir,a))>2||Math.abs(turnTo(q.dir,a+Math.PI))>.7)continue;
    const trip=q.id+':'+q.trip;
    if(m.met!==trip){m.met=trip;m.nice=w.random()<(q.bot?.25:.8);}
    if(m.nice)return [q.x,q.y];
  }
  return null;
}
// Tied to somebody: to their land with a nice wide bend, or straight there (or home) when somebody comes for one of the tails.
function together(w,p,m){
  const q=w.mate(p),home=nearestHome(w,p),there=w.nearestLand(q,p.x,p.y);
  if(!there)return home;
  const left=far(p,there),danger=Math.min(...[p,q].map(v=>w.safe(v)?99:threat(w,v)));
  if(m.knot!==p.knot){
    Object.assign(m,{knot:p.knot,plan:null,rush:null,chase:null,bend:null});
    let most=0;
    for(const side of [1,-1]){
      const wide=Math.min(left*.6,m.greed*1.2)*side,ux=(there[0]-p.x)/(left||1),uy=(there[1]-p.y)/(left||1);
      const bend=inside([(p.x+there[0])/2-uy*wide,(p.y+there[1])/2+ux*wide]);
      let score=.1+w.random();
      for(let u=.2;u<1;u+=.2){const o=w.owner[at(p.x+ux*left*.5+(bend[0]-p.x-ux*left*.5)*u,p.y+uy*left*.5+(bend[1]-p.y-uy*left*.5)*u)];score+=o===p.id||o===q.id?-1:1;}
      if(score>most){most=score;m.bend=bend;}
    }
  }
  if(danger<3+m.wary*4){m.bend=null;return home[2]<left*.6?home:there;}
  if(m.bend&&far(p,m.bend)<2)m.bend=null;
  return m.bend||there;
}
export function steer(w,p,m=p.mind){
  if(p.shot)return null; // The cannon knows a good spot.
  if(m.next>w.time)return m.want??p.dir;
  m.next=w.time+4+Math.floor(w.random()*3);
  let goal=p.knot?together(w,p,m):null;
  if(!goal&&!m.rush&&!m.chase&&(goal=stranger(w,p,m)))m.plan=null;
  // Somebody else was faster.
  const target=raceTarget(w,p);
  if(m.rush&&m.rush!==target){m.rush=null;m.plan=null;}
  if(!goal&&p.out){
    const home=nearestHome(w,p),danger=threat(w,p);
    // Home before anybody gets to the tail, if it pays attention. Bots with 3 fireflies head home to launch them.
    const hurry=w.artist?.p===p&&home[2]+4>=(w.artist.until-w.time)/HZ*SPEED||!m.rush&&p.flies>=NIGHT.botMax;
    if(hurry||p.points.length*2/HZ*SPEED>m.greed*(m.rush?9:5)||!w.safe(p)&&danger<home[2]*(.45+m.wary*.8)+m.wary*4){m.plan=null;m.chase=null;goal=home;}
  }
  // At night, bots also gather nearby fireflies (up to three at a time), without dropping an active visitor rush.
  if(!goal&&!m.rush&&w.isDark()&&p.flies<NIGHT.botMax&&w.flies.size&&(!p.out||p.points.length<24)){
    let bestFly=null,nearD=14;
    for(const f of w.flies.values()){
      if(f.fx!==undefined&&w.time<f.at+NIGHT.scatterWait)continue;
      const pos=fireflyAt(f,w.time),d=far(p,pos);
      if(d<nearD){nearD=d;bestFly=pos;}
    }
    if(bestFly){m.plan=null;goal=bestFly;}
  }
  // Chase down a bolting raccoon carrying stolen land!
  const rc=w.raccoon;
  if(!goal&&rc&&rc.state==='bolt'&&rc.p!==p){
    const d=far(p,[rc.x,rc.y]);
    if(d<(rc.v===p?30:18)){m.plan=null;goal=[rc.x,rc.y];}
  }
  // Some of them can't resist a header. They make up their minds at every bounce.
  const ball=w.ball;
  if(!goal&&ball?.to&&ball.p!==p){
    if(m.hop!==ball.from){m.hop=ball.from;m.header=w.random()<.4+m.nasty;}
    if(m.header&&far(p,[ball.x1,ball.y1])<15){m.plan=null;goal=far(p,[ball.x,ball.y])<9?[ball.x,ball.y]:[ball.x1,ball.y1];}
  }
  if(!goal&&m.chase){
    const {v,until}=m.chase;
    if(w.players.get(v.id)!==v||!v.out||w.time>until||w.safe(v)||w.friends(v,p))m.chase=null;
  }
  if(!goal&&!m.chase){
    // Four times as eager to chase the crown, with the same grace for beginners.
    const roll=w.random(),near=v=>v!==p&&v.out&&!w.safe(v)&&!w.friends(v,p)&&
      (v.bot||w.time-v.born>=25*HZ)&&Math.hypot(v.x-p.x,v.y-p.y)<=26;
    const v=w.crown&&roll<m.nasty&&near(w.crown)?w.crown:roll<m.nasty*.25?w.alive.find(near):null;
    if(v)m.chase={v,until:w.time+3*HZ};
  }
  if(!goal&&m.chase){
    let most=22;
    for(const q of m.chase.v.points){const d=far(p,q);if(d<most){most=d;goal=q;}}
    if(!goal)m.chase=null;
  }
  if(!goal){
    if(!p.out&&!m.plan){
      m.plan=rush(w,p,m,target);
      m.rush=m.plan&&target;
      m.plan||=plan(w,p,m);
    }
    if(m.plan?.length&&far(p,m.plan[0])<1.6)m.plan.shift();
    goal=m.plan?.[0];
    if(!goal){m.plan=null;goal=p.out?nearestHome(w,p):[MID,MID];}
  }
  return m.want=Math.atan2(goal[1]-p.y,goal[0]-p.x)+(w.random()-.5)*m.shake;
}
// The way back to one's own land, for a player who has stopped answering.
export function homeward(w,p){const [x,y]=nearestHome(w,p);return Math.atan2(y-p.y,x-p.x);}
