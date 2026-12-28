import {Model,noise,mix} from './voxels.mjs';
import {relics,COIN,SLIME,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,MOON} from './world.mjs';

const ink='1c1530',cream='fff6cf',gold='ffcd39',white='ffffff';
const cache=new Map();
const once=(key,make)=>{
  if(!cache.has(key))cache.set(key,make());
  return cache.get(key);
};
const speckle=(a,b,share=.25)=>(x,y,z)=>noise(x,y,z)<share?b:a;

const slimeColors=[['3fcf4c','8df03e','1f9150'],['35b6f2','8cf0ff','2466c4'],['ff9a2e','ffd84a','d3561f'],['e23a5e','ff7d86','96204e']];

// `up` leaves out everything below that height, for what sticks out of a slop.
function coin(frame,up=0){
  const v=new Model(13,6,20),rx=[6.4,4.6,1.6,4.6][frame];
  for(let z=0;z<20;z++)for(let x=0;x<13;x++){
    const u=(x-6)/rx,w=(z-9.5)/9.6,d=u*u+w*w;
    if(d>1)continue;
    v.box(x,1,z,1,3,1,'f08c1c');
    v.set(x,4,z,d>.62?'ffc23a':'fff06a');
  }
  if(rx>4)v.box(5,4,5,1,1,10,cream).box(6,4,5,2,1,10,'f59a1f');
  return v.above(up).cast(6.5,3,!!up);
}
function slime(look,up=0){
  const [mid,lit,dark]=slimeColors[look],v=new Model(20,18,15);
  v.ball(10,9,0,9.6,8.6,4,dark).ball(10,9,2,8.8,7.8,11.5,(x,y,z)=>z>9?lit:z<3?dark:mid)
    .ball(7,6,11,2.4,2,2.6,mix(lit,white,.55));
  for(const x of [5,12]){
    v.box(x,15,4,3,3,5,white).box(x+1,17,4,2,1,3,ink)
      .box(x-(x===5?1:0),15,9,4,3,1,dark);
  }
  v.box(8,16,2,4,2,1,ink);
  if(look===3){
    v.box(6,5,12,9,8,2,gold);
    for(const x of [6,10,14])v.box(x,12,14,1,1,1,gold);
  }
  return v.above(up).cast(9,9,!!up);
}
// Full of air, with a nozzle at the back. It is drawn from every side, so nothing touches the bottom.
function balloon(look){
  const [mid,lit,dark]=slimeColors[look],v=new Model(22,27,26);
  v.box(9,2,13,4,5,4,dark).box(8,0,12,6,2,6,mid).box(9,0,13,4,1,4,ink)
    .ball(11,15,15,10.5,10.5,10.5,(x,y,z)=>z>20?lit:z<9?dark:mid).ball(7,11,23,2.6,2.4,2.2,mix(lit,white,.6));
  // Eyes wide open, and cheeks like a trumpet player.
  for(const x of [4,13])v.box(x,22,15,5,3,6,white).box(x+(x===4?2:1),25,17,2,1,2,ink);
  for(const x of [2,15])v.ball(x+2.5,22,11,2.6,3,2.4,lit);
  v.box(9,23,9,4,3,4,dark).box(10,25,10,2,1,2,ink);
  if(look===3)v.box(8,12,24,6,6,2,gold);
  return v.cast(10.5,15);
}
// And what is left of it.
function pancake(look){
  const [mid,lit,dark]=slimeColors[look],v=new Model(22,22,5);
  const layer=(z,r,c)=>v.box(0,0,z,22,22,1,(x,y)=>Math.hypot(x-10.5,y-10.5)<r?c:null);
  layer(2,10.9,dark);layer(3,10,mid);layer(4,8.4,lit);
  for(const x of [5,12])for(let i=0;i<5;i++){v.set(x+i,8+i,4,ink);v.set(x+4-i,8+i,4,ink);}
  v.box(8,15,4,6,1,1,ink).box(9,16,4,3,3,1,'ff8fd2');
  return v.cast(10.9);
}
// The wood and the gold of a chest that stands `z` high with its lid up by `lift`.
function crate(v,z,lift,inside){
  const wood='a85a2c';
  v.box(1,3,z,18,12,8,speckle(wood,'98502a')).box(1,3,z+3,18,12,1,'6b3320');
  if(inside)inside();
  v.box(1,2,z+8+lift,18,13,3,speckle(wood,'b9683a')).box(2,3,z+11+lift,16,11,1,'c27440');
  for(const x of [3,15])v.box(x,2,z,2,13,12+lift,(i,j,k)=>v.get(i,j,k)?gold:null);
}
function chest(open,up=0){
  const v=new Model(20,17,18),lift=open?4:0;
  crate(v,0,lift,open&&(()=>{
    v.box(2,4,8,16,10,4,'3a0d2c');
    for(let x=2;x<18;x+=3)v.box(x,14,8,2,1,2,white).box(x+1,14,11,1,1,1,white);
    v.box(8,14,7,5,3,2,'ff4d7a');
  }));
  if(!open)v.box(8,15,5,4,1,5,gold).box(9,15,6,2,1,2,ink);
  else for(const x of [4,12])v.box(x,13,12+lift,4,3,2,white).box(x+1,15,12+lift,2,1,2,'e0203c');
  return v.above(up).cast(9.5,8.5,!!up);
}
// The same chest, scared to death: two little legs, eyes like plates and a lid that flaps. `over`
// puts it on its back, legs in the air.
function runner(step,flap,over){
  const z=6,lift=flap?6:3,top=z+8+lift,v=new Model(20,19,top+9);
  for(const [x,s] of [[4,step],[12,-step]]){
    const y=8+3*s,up=Math.max(0,s);
    v.box(x+1,y,up,2,3,z-up,'ffb84a').box(x,y,up,4,6,2,'ff9a2e');
  }
  crate(v,z,lift,()=>{
    v.box(2,4,z+8,16,10,lift,'3a0d2c').box(3,5,z+8,14,10,1,speckle('ffe04a','ffb52a',.4)).box(7,13,z+8,6,3,2,'ff4d7a');
  });
  for(const x of [3,11])v.box(x,12,top+2,6,4,6,white).box(x+2,16,top+(over?5:3),2,1,3,ink);
  if(!over)return v.cast(9.5,8.5);
  const w=new Model(v.w,v.d,v.h);
  w.box(0,0,0,v.w,v.d,v.h,(x,y,k)=>v.get(v.w-1-x,y,v.h-1-k));
  return w.above(1).cast(9.5,8.5);
}
// Walks towards or away from the viewer. Mirrored art covers left and right.
function knight(step,back){
  const steel='b9cde6',shade='7f97bd',dark='3d4569',v=new Model(20,16,27);
  for(const [x,s] of [[6,step],[11,-step]])v.box(x,6+s,0,4,5,4,dark).box(x,8+s,0,4,3,2,shade);
  v.box(5,4,4,11,8,8,back?'b81f3d':speckle(shade,'8ea6cb')).box(5,4,4,11,8,1,'8a4a2a');
  if(!back)v.box(7,11,5,7,1,6,'d9363e').box(9,11,6,3,1,4,gold);
  v.box(2,5,6,3,6,5,steel).box(16,5,6,3,6,5,steel);
  // Helmet, visor and plume.
  v.box(4,3,12,13,10,9,steel).box(5,4,21,11,8,2,'dcebfa').box(4,3,17,13,10,1,gold);
  if(!back){
    v.box(5,12,14,11,1,3,ink);
    for(const x of [6,12])v.box(x,12,15,3,1,2,'46f0ff');
    v.box(4,12,12,13,1,1,shade);
  }
  v.box(9,2,22,3,9,3,'f2364a').box(9,1,19,3,3,5,'c41f3c');
  // Sword on one side, shield on the other.
  v.box(18,11,7,1,2,12,'8ff2ff').box(18,11,6,2,2,1,gold).box(17,11,4,2,2,2,'8a4a2a');
  v.box(0,10,4,3,3,8,'2f62d8').box(0,12,6,3,1,3,gold);
  return v.cast(8.5,8);
}
// All that is left of him: two legs in the air.
function legs(step){
  const steel='b9cde6',shade='7f97bd',dark='3d4569',v=new Model(15,12,24);
  v.box(2,3,0,11,6,3,steel).box(2,3,3,11,6,1,'8a4a2a');
  for(const [x,s] of [[2,step],[9,-step]]){
    const y=4+s,z=15+s*3;
    v.box(x,y,4,4,4,z-4,dark).box(x,y,8,4,4,3,shade).box(x,y,z,4,6,4,steel).box(x,y,z+4,4,6,1,shade);
  }
  return v.cast(7.5,6,true);
}
const leaves=[['2f9e4b','55c94f','1c7046'],['e0702b','ffab3d','a8422a'],['7a4fc0','b27cf0','4b3390'],['e76aa6','ffa9c9','ab3f83']];
function tree(theme,look,up=0){
  const [mid,lit,dark]=leaves[theme],v=new Model(22,20,30);
  v.box(9,9,0,4,4,11,speckle('8a5433','6d3f2b')).box(8,11,0,2,2,2,'6d3f2b').box(12,12,0,2,2,2,'6d3f2b');
  const leaf=(x,y,z)=>noise(x>>1,y>>1,z)<.2?lit:z<13?dark:mid;
  if(look%2){
    for(let i=0;i<4;i++)v.ball(11,10,11+i*5,9.6-i*2.3,8.8-i*2,4.4,(x,y,z)=>z>11+i*5?lit:noise(x,y,i)<.2?dark:mid);
  }else{
    v.ball(11,10,16,9.8,9,7.5,leaf).ball(7,8,21,6,6,5,leaf).ball(14,11,22,6,6,5.5,(x,y,z)=>z>24?lit:mid);
    if(!look)for(let i=0;i<7;i++)v.box(3+Math.floor(noise(i,1)*15),15+i%3,13+Math.floor(noise(i,2)*7),2,2,2,'ff4d4d');
  }
  return v.above(up).cast(9.5,10,!!up);
}
const roofs=['e2483d','3f7fe0','9b52d6','f0962e'];
// Some houses get up and walk. Those have legs and a very cross face.
function house(look,legs,step=0,cut=0){
  const up=legs?5:0,v=new Model(26,24,30+up),wall='fbe6c0',beam='8a5136',roof=roofs[look];
  if(legs)for(const [x,s] of [[6,step],[16,-step]])v.box(x+1,16+s,1,2,3,5,'ffb84a').box(x-1,16+s,0,6,6,1,'ff9a2e');
  v.box(3,3,up,20,17,12,speckle(wall,'f1d6a8',.15));
  for(const x of [3,22])for(const y of [3,19])v.box(x,y,up,1,1,12,beam);
  v.box(3,3,up+11,20,17,1,beam).box(3,3,up,20,17,1,legs?beam:'9aa0a8');
  for(let i=0;i<8;i++){
    const inset=Math.floor(i*1.5);
    v.box(1+inset,2,up+12+i,24-2*inset,20,1,(x,y)=>(x+i)%4===0||y===21?mix(roof,ink,.22):noise(x,y,i)<.15?mix(roof,white,.2):roof);
  }
  v.box(18,6,up+12,4,4,9,'a9a4b4').box(18,6,up+21,4,4,1,'77708a').box(19,7,up+21,2,2,1,ink);
  if(legs){
    for(const x of [5,15])v.box(x,20,up+5,6,1,5,'ffef7a').box(x+(x===5?3:1),20,up+5,2,1,3,ink)
      .box(x,20,up+9,x===5?3:6,1,1,beam).box(x+(x===5?0:3),20,up+8,3,1,1,beam);
    v.box(7,20,up+1,12,1,3,ink);
    for(let x=8;x<19;x+=3)v.box(x,20,up+3,2,1,1,white).box(x+1,20,up+1,1,1,1,white);
  }else{
    v.box(10,20,0,6,1,8,beam).box(11,20,0,4,1,7,'b56c3c').box(14,20,3,1,1,1,gold);
    for(const x of [5,17])v.box(x,20,4,4,1,5,beam).box(x+1,20,5,2,1,3,'8ff2ff');
  }
  return v.above(cut).cast(11,12,!!cut);
}
const rocks=[['8c93a8','6b7089','5db84c'],['a8604a','7c4340','ffab3d'],['6a62a8','4c4484','c79bff'],['c98aa8','9b628c','ffd0e2']];
function mountain(theme,look,awake,up=0){
  const [mid,dark,moss]=rocks[theme],N=34,v=new Model(N,N-2,30);
  for(let y=0;y<N-2;y++)for(let x=0;x<N;x++){
    const u=(x+.5-17)/16.6,w=(y+.5-16)/15.6;
    const ridge=.75+.25*noise((x>>2)+look*9,y>>2)+.12*noise(x>>1,(y>>1)+look*5);
    const h=Math.floor(31*(1-Math.sqrt(u*u+w*w)*(1.18-.18*ridge))*ridge);
    for(let z=0;z<Math.min(h,30);z++)v.set(x,y,z,z>18+3*noise(x>>1,y>>1)?z===h-1?white:'dbe8f7':
      z===h-1&&z<9&&noise(x>>1,y>>1,3)<.6?moss:noise(x>>1,y>>1,z>>1)<.3?dark:mid);
  }
  if(awake){
    for(const x of [8,20])v.box(x,18,9,6,10,5,ink).box(x+1,27,10,4,2,3,'ffe14a').box(x+(x===8?3:1),28,10,2,1,2,'e0203c').box(x-1,20,14,8,9,2,dark);
    v.box(10,20,3,14,10,3,ink);
    for(let x=11;x<24;x+=4)v.box(x,29,5,2,1,1,cream);
  }
  return v.above(up).cast(15.5,16,!!up);
}
function king(){
  const v=new Model(36,32,36);
  v.ball(18,16,0,17.6,15.6,6,'8f1747').ball(18,16,4,16,14,22,(x,y,z)=>z<5?'8f1747':z>19?'ff5f74':noise(x>>1,y>>1,z>>1)<.12?'f04a68':'d92a52')
    .ball(11,10,21,3.5,3,3.5,'ffb3b8');
  for(const x of [8,21])v.box(x,25,11,7,4,8,white).box(x+(x===8?3:1),28,11,3,1,5,ink).box(x+(x===8?4:1),28,14,1,1,1,white);
  for(let i=0;i<8;i++)v.box(7+i,27,20-(i>>1),1,3,2,ink).box(28-i,27,20-(i>>1),1,3,2,ink);
  v.box(9,27,5,18,3,4,ink);
  for(let x=10;x<26;x+=4)v.box(x,29,7,2,1,2,white).box(x+1,29,5,2,1,1,white);
  v.box(9,8,24,18,15,4,speckle(gold,'f0a92c')).box(11,10,27,14,11,1,'a3174b');
  for(const [x,y] of [[9,8],[24,8],[16,8],[9,20],[24,20],[16,20]])v.box(x,y,28,3,3,5,gold).box(x+1,y+1,33,1,1,2,'ff4d6a');
  v.box(16,23,25,4,1,3,'46f0ff');
  return v.cast(16.5);
}
function moon(up=0){
  const v=new Model(40,36,40);
  const craters=[[10,24,24,5],[28,28,27,4],[22,10,36,5],[31,19,29,3],[14,32,14,4],[27,33,13,5]];
  v.ball(20,18,20,19.5,17.5,19.8,(x,y,z)=>{
    for(const [a,b,c,r] of craters){
      const d=(x-a)**2+(y-b)**2+(z-c)**2;
      if(d<r*r)return d<(r-1.2)**2?'b9b7cc':'d5d3e2';
    }
    return noise(x>>1,y>>1,z>>1)<.12?'dcdae6':'f5f1e4';
  });
  // Fast asleep, for now.
  for(const x of [12,23])v.box(x,33,19,5,3,1,ink).box(x,33,20,1,3,1,ink).box(x+4,33,20,1,3,1,ink);
  v.box(18,34,14,4,2,2,ink);
  return v.above(up).cast(18.5,18,!!up);
}
function glob(){
  const v=new Model(9,8,8);
  v.ball(4.5,4,2,4.3,3.8,5,(x,y,z)=>z>4?'ff9ad5':z<1?'c22d93':'ff5fbd').box(2,2,6,2,1,1,white);
  return v.cast(4);
}

// Each in its own colour, as in `relics`.
const relicArt={
  sauce:[
    '......rrr......','.....rsssr.....','.....rrrrR.....','.....yaaao.....',
    '.....srrrR.....','....wsrrrRR....','...wsrrrrrRR...','...srooyoorr...',
    '...royyyoyor...','...yooyowyoy...','...yoyawayoO...','...royyyyoOR...',
    '...srooooORR...','...srrrrrrRR...','....rRRRRRRR....'
  ],
  mirror:[
    '......yyy......','...yyyawoyyy...','.yyawccccccoyy.','yaccbccwwwccboy',
    'ycbcccwwwcccbbo','yccbcwwwccbbbBo','ycccwwwccbbbBBo','yccwwwccbbbBBBo',
    '.ycwwccbbbBBBo.','.ywcccbbbBBBBo.','..yccbbbBBBBo..','...ycbbBBBBo...',
    '....ybbBBBo....','.....yyooo.....','.......o.......'
  ],
  boots:[
    'gGGGGGG........','gggggGG........','.GGGGt..gGGGGGG','.GggGt..gggggGG',
    '.GggGt...GGGGt.','.GggGt...GggGt.','.GggGt...GggGt.','.ggggGww.GggGt.',
    '.gggGwkwGGggGt.','.GgggggggGgggGw','.ttttttttggggGw','.oyyyyyOGgggggg',
    '........GggGGGG','........ttttttt','........oyyyyyo'
  ]
};
const {sauce,boots,mirror}=relics;
const paints={w:'ffffed',c:'c4ebff',b:mirror.color,B:'2b5fc0',y:'ffdc36',o:'ff9222',O:'bf4d1e',r:sauce.color,R:'c23a10',s:'ffb877',
  g:'7ff09a',G:boots.color,t:'15743f',a:'fff49a'};
function relic(id){
  const rows=relicArt[id],v=new Model(15,rows.length,4);
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(paints[c])v.box(x,y,0,1,1,3,paints[c]);}));
  return v.cast(7);
}
// The same thing standing up, for the world.
function token(id){
  const rows=relicArt[id],v=new Model(15,3,rows.length);
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(paints[c])v.box(x,0,rows.length-1-y,1,3,1,paints[c]);}));
  return v.cast(7);
}
const letters={
  S:['.######.','########','###..###','###.....','.######.','.....###','###..###','########','.######.'],
  L:['###....','###....','###....','###....','###....','###....','###....','#######','#######'],
  O:['.######.','########','###..###','###..###','###..###','###..###','###..###','########','.######.'],
  P:['#######.','########','###..###','###..###','########','#######.','###.....','###.....','###.....'],
  R:['#######.','########','###..###','###..###','#######.','######..','###.###.','###..###','###..###'],
  A:['..####..','.######.','###..###','###..###','###..###','########','########','###..###','###..###'],
  I:['#####','#####','.###.','.###.','.###.','.###.','.###.','#####','#####'],
  D:['######..','#######.','###..###','###..###','###..###','###..###','###..###','#######.','######..'],
  E:['#######','#######','###....','###....','######.','###....','###....','#######','#######']
};
function logo(){
  const W=51,D=27,v=new Model(W,D,6);
  const word=(str,y,h,pal)=>{
    let x=Math.floor((W-[...str].reduce((n,l)=>n+letters[l][0].length+1,-1))/2);
    for(const l of str){
      letters[l].forEach((row,j)=>[...row].forEach((c,i)=>{
        if(c==='#')v.box(x+i,y+j,1,1,1,h,(a,b,z)=>z===h?pal[Math.floor(j/3)]:pal[3]);
      }));
      x+=letters[l][0].length+1;
    }
  };
  word('SLOP',1,4,['ff9ad5','ff6fc4','f04fae','a3237f']);
  word('RAIDER',14,4,['ffe575','ffc93a','ffa51f','c24a14']);
  // Drips under the slop.
  for(const [x,n] of [[11,2],[13,1],[22,2],[30,3],[37,2],[39,1]])v.box(x,10,1,1,n,3,'f04fae');
  // A dark slab around the letters holds them together.
  const solid=(x,y)=>x>=0&&y>=0&&x<W&&y<D&&v.get(x,y,1);
  for(let y=0;y<D;y++)for(let x=0;x<W;x++){
    if([-1,0,1].some(i=>[-1,0,1].some(j=>solid(x+i,y+j))))v.set(x,y,0,'2a1540');
  }
  return v.cast(25);
}

// What sticks out of a slop that has eaten one of these, in the order of the menu.
const rests=[
  ()=>coin(0,7),(theme,look)=>slime(look,4),()=>chest(true,7),(theme,look,step)=>legs(step),(theme,look)=>tree(theme,look,11),
  (theme,look)=>house(look,false,0,9),(theme,look)=>mountain(theme,look,false,9),null,()=>moon(17)
];
// Where the smoke leaves a house that was eaten, in pixels from its foot.
export const CHIMNEY=[35,-63];

// --- Made for the view through the eyes of a slop ---
export const coatColors=[['8f3a12','f08030','ffc070'],['1c6e78','35c0c8','a0f4f0'],['31409c','5f7cf0','b4c6ff'],['5a2a94','a066ee','dcb8ff'],
  ['8a6410','eec22e','fff08a'],['5a5670','b4b2c8','f2f0ff'],['7a2c1c','c05a44','f0a088'],['14604c','2fae86','9af0cc'],
  ['b0278a','f24db4','ff8fd2'],['c23a10',relics.sauce.color,'ffc04a'],['15743f',relics.boots.color,'a4f5b4'],['2b5fc0',relics.mirror.color,'c4ebff']];
// My own slop is pink, or takes the colour of my newest relic. Rivals keep theirs and show the relic itself.
export const PINK=8, suits={sauce:9,boots:10,mirror:11};
// A rival, gun in hand.
function body(coat){
  const [low,mid,high]=coatColors[coat],v=new Model(28,34,19);
  v.ball(14,13,0,13.4,12.4,3,low).ball(14,13,1,11.6,10.6,15.5,(x,y,z)=>z<3?low:z>13?high:noise(x>>1,y>>1,z>>1)<.1?high:mid)
    .ball(9,8,14,2.6,2.2,2.2,'fff0fb');
  for(const x of [7,15]){
    v.box(x,20,6,6,4,8,ink).box(x+1,23,7,4,2,6,white).box(x+2,24,8,2,2,3,ink).box(x+2,25,10,1,1,1,white);
  }
  v.box(10,21,3,8,3,1,ink);
  // Its right hand is on the left when it looks at you.
  return v.box(1,14,5,4,14,4,'3d4569').box(0,17,8,5,6,4,'ff5fbd').box(1,28,5,4,3,4,gold).box(2,30,6,2,2,2,ink).ball(4,15,6,3.4,3.4,3.4,mid).cast(11.6,13);
}
function crown(){
  const v=new Model(16,14,10);
  v.box(1,1,0,14,12,4,gold).box(3,3,0,10,8,4,null).box(1,1,0,14,12,1,'e8902a');
  for(const [x,y] of [[0,0],[12,0],[6,0],[0,10],[12,10],[6,10]])v.box(x,y,3,4,4,4,gold).box(x+1,y+1,7,2,2,2,'ff4d6a');
  return v.cast(8);
}
// What I hold in my own hand. The muzzle points along y.
function gun(goo){
  const v=new Model(20,40,20),steel='7f97bd',dark='3d4569',lit='b9cde6',[low,mid,high]=coatColors[goo];
  v.box(6,4,6,8,18,6,speckle(dark,'47507a')).box(6,4,11,8,18,1,steel).box(7,2,7,6,2,4,steel);
  v.box(7,20,6,6,17,6,speckle(steel,'8ea6cb')).box(7,20,11,6,17,1,lit).box(6,24,5,8,2,8,dark).box(6,34,5,8,4,8,gold)
    .box(8,36,7,4,3,4,ink);
  // The tank. You can see what is in there.
  v.box(5,6,12,10,2,6,dark).box(5,18,12,10,2,6,dark).box(6,8,12,8,10,6,(x,y,z)=>z>15?noise(x,y,z)<.3?white:high:noise(x,y,z)<.2?high:mid)
    .box(9,10,18,2,6,1,steel);
  return v.box(8,6,1,4,5,5,'8a4a2a').ball(10,7,4,5.4,5,4.6,(x,y,z)=>z<3?low==='b0278a'?low:'b0278a':z>6?'ff8fd2':'f24db4').cast(20,0);
}
// Tiny feet in mismatched socks, built above z = 0 so the soles show when they kick up.
// side: 0 is left, 1 is right. wiggle: 0 is still, 1..4 ripple the four toes.
const toeWave=[[0,0,0,0],[2,1,-1,0],[1,2,1,-1],[-1,0,2,1],[0,-1,1,2]];
function sock(side,wiggle=0){
  const W=14,D=24,H=12,v=new Model(W,D,H);
  const put=(x,y,z,w,d,h,c)=>v.box(side?W-x-w:x,y,z,w,d,h,typeof c==='function'?(i,j,k)=>c(side?W-1-i:i,j,k):c);
  // Left: bold red-and-cream stripes with gold cuff and blue toes.
  // Right: bright teal with yellow polka dots, coral cuff and sunny gold toes.
  const body=side
    ?(x,y,z)=>z===1?'147488':((x===4||x===9)&&(y===7||y===13)||(x===6||x===7)&&(y===10||y===15))&&z>=4?'fff08a':z<3?'188fa3':'22b8cf'
    :(x,y,z)=>z===1?'2466c4':((y>>1)&1)?'fff4d2':'f2465a';
  const cuff=side?(x,y,z)=>y===3?cream:'ff7a2a':(x,y,z)=>y===3?'e23a5e':'ffd84a';
  const [tip,lit,dark]=side?[gold,'fff08a','e8902a']:['3a86ff','70b5ff','2466c4'];
  // Pink slop ankle entering from the back, encircled by a ribbed sock cuff.
  put(4,0,4,6,3,4,(x,y,z)=>z>6?'ff8fd2':'f24db4');
  put(3,2,2,8,4,6,cuff);
  put(2,3,3,10,2,5,cuff);
  // Rounded heel and striped/dotted foot stretching cleanly forward.
  put(3,4,1,8,4,5,(x,y,z)=>y<6&&z<4?(z===1?dark:tip):body(x,y,z));
  put(2,6,1,10,10,5,body);
  put(3,6,6,8,9,1,body);
  put(1,13,1,12,4,5,body);
  // Four chunky toes, big toe on the inside, clearly visible and wiggling in a wave.
  const wave=toeWave[wiggle]||toeWave[0];
  [[1,3,7,4],[5,2,7,3],[8,2,6,3],[11,2,5,3]].forEach(([x,w,len,h],i)=>{
    const z=2+wave[i];
    put(x,17,z,w,len,h,(a,b,k)=>k===z+h-1?lit:k===z?dark:tip);
    // Keep the knuckle joined cleanly to the forefoot as each toe lifts or dips.
    put(x,16,Math.min(2,z),w,2,Math.max(4,z+h-2),tip);
  });
  return v.cast(7,0);
}
// Big green rubber Frog Boots, matching `relicArt.boots`, with yellow soles and googly frog eyes.
function boot(side){
  const W=16,D=26,H=16,v=new Model(W,D,H),G=boots.color,g='7ff09a',t='15743f',y='ffdc36',o='ff9222',w='ffffed';
  const put=(x,y0,z,bw,d,h,c)=>v.box(side?W-x-bw:x,y0,z,bw,d,h,typeof c==='function'?(i,j,k)=>c(side?W-1-i:i,j,k):c);
  // Orange tread and chunky yellow sole that peeks around the boot rim.
  put(2,3,1,12,21,1,(x,y0)=>y0%3===0&&(x<3||x>12)?null:o);
  put(2,2,2,12,23,2,y);
  put(1,4,2,14,19,2,y);
  // Rolled bright-green boot cuff angled back toward the viewer, with pink slop inside.
  put(5,0,6,6,4,4,(x,y0,z)=>z>8?'ff8fd2':'f24db4');
  put(2,2,5,12,5,6,(x,y0,z)=>y0===2||y0===3?g:z===10&&x>3&&x<12&&y0>3?t:G);
  put(2,2,10,12,4,2,(x,y0,z)=>z===11&&(x===2||x===13||y0===2||y0===5)?g:z===11?t:G);
  // Dark green welt and big bulbous green frog-boot foot.
  put(2,3,4,12,21,1,t);
  put(2,5,5,12,19,4,(x,y0,z)=>z===8&&x>3&&x<12?g:G);
  put(3,7,9,10,15,1,g);
  // Rounded snout tip, frog grin and nostrils at the front of the boot.
  put(3,23,4,10,2,5,(x,y0,z)=>z===4?t:z===8?g:G);
  put(4,24,5,8,2,1,t);
  for(const nx of [5,10])put(nx,24,7,1,2,1,t);
  // Two big bulging frog eyes rising proudly on top of the toe box.
  for(const ex of [2,10]){
    put(ex,14,9,4,5,5,(x,y0,z)=>z===13?g:G);
    put(ex+1,15,10,2,5,5,w);
    put(ex+(ex===2?2:1),17,12,1,3,3,ink);
  }
  return v.cast(8,0);
}
function tuft(theme,look){
  const [mid,lit]=leaves[theme],v=new Model(9,9,9);
  if(look===3)return v.box(2,3,0,5,4,2,'8c93a8').box(3,3,2,3,3,1,'b4b8c8').cast(4.5);
  for(let i=0;i<6;i++){
    const x=1+Math.floor(noise(i,look)*7),y=1+Math.floor(noise(i,look,3)*7),h=2+Math.floor(noise(i,look,5)*4);
    v.box(x,y,0,1,1,h,i%2?mid:lit);
  }
  if(look>0)v.box(4,4,0,1,1,6,mid).box(3,3,6,3,3,2,look===1?'ffef7a':'ff8f8f').box(4,4,7,1,1,1,white);
  return v.cast(4.5);
}
const cube=()=>new Model(1,1,1).box(0,0,0,1,1,1,white).cast(.5);
const disc=()=>new Model(14,14,1).box(0,0,0,14,14,1,(x,y)=>Math.hypot(x-6.5,y-6.5)<7.2?white:null).cast(7);
const shell=()=>new Model(26,26,26).ball(13,13,13,12.9,12.9,12.9,white).cast(13);

// Everything there is, by name. The numbers of a look repeat after a while.
const list={
  coin:frame=>['coin'+(frame&3),()=>coin(frame&3)],
  slime:look=>['slime'+look%4,()=>slime(look%4)],
  balloon:look=>['balloon'+look%4,()=>balloon(look%4)],
  pancake:look=>['pancake'+look%4,()=>pancake(look%4)],
  chest:open=>['chest'+!!open,()=>chest(open)],
  runner:(step,flap)=>['runner'+step+!!flap,()=>runner(step,flap,false)],
  flop:step=>['flop'+step,()=>runner(step,false,true)],
  knight:(step,back)=>['knight'+step+!!back,()=>knight(step,back)],
  tree:(theme,look)=>['tree'+theme+look%4,()=>tree(theme,look%4)],
  house:(look,legs,step=0)=>['house'+look%4+!!legs+step,()=>house(look%4,legs,step)],
  mountain:(theme,look,awake)=>['mountain'+theme+look%3+!!awake,()=>mountain(theme,look%3,awake)],
  king:()=>['king',king],
  moon:()=>['moon',()=>moon()],
  rest:(kind,theme,look,step=0)=>{
    look%=kind===MOUNTAIN?3:4;
    return ['rest'+[kind,theme,look,step],()=>rests[kind](theme,look,step)];
  },
  glob:()=>['glob',glob],
  relic:id=>['relic'+id,()=>relic(id)],
  token:id=>['token'+id,()=>token(id)],
  logo:()=>['logo',logo],
  body:coat=>['body'+coat,()=>body(coat)],
  crown:()=>['crown',crown],
  gun:goo=>['gun'+goo,()=>gun(goo)],
  sock:(side,wiggle=0)=>['sock'+side+wiggle,()=>sock(side,wiggle)],
  boot:side=>['boot'+side,()=>boot(side)],
  tuft:(theme,look)=>['tuft'+theme+look,()=>tuft(theme,look)],
  cube:()=>['cube',cube],disc:()=>['disc',disc],shell:()=>['shell',shell]
};
const all=use=>Object.fromEntries(Object.entries(list).map(([name,what])=>[name,(...args)=>use(...what(...args))]));
// `form` gives the blocks themselves, and `art` a flat picture of them. Both are made on first use.
export const form=all((key,make)=>once(key,make));
export const art=all((key,make)=>once('picture '+key,()=>once(key,make).picture()));
// A little at a time while the title is up, so nothing hitches mid-run.
export function* warmUp(theme){
  for(let i=0;i<4;i++){yield form.coin(i);yield form.slime(i);yield form.balloon(i);yield form.pancake(i);yield form.tree(theme,i);yield form.house(i,false);yield form.tuft(theme,i);}
  for(const goo of [PINK,...Object.values(suits)])yield form.gun(goo);
  for(const side of [0,1]){yield form.boot(side);for(let w=0;w<=4;w++)yield form.sock(side,w);}
  for(const open of [false,true])yield form.chest(open);
  for(const step of [-1,0,1]){yield form.knight(step,false);yield form.runner(step,false);yield form.runner(step,true);yield form.flop(step);}
  for(let i=0;i<8;i++)yield form.body(i);
  for(let i=0;i<4;i++)for(const step of [-1,0,1])yield form.house(i,true,step);
  for(let i=0;i<3;i++)for(const awake of [false,true])yield form.mountain(theme,i,awake);
  for(const id in relicArt)yield form.token(id);
  yield form.king();yield form.moon();yield form.glob();yield form.crown();yield form.shell();
}
