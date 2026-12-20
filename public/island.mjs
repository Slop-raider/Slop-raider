// The board is a cutaway island. Each square has a 32 x 32 footprint.
// Look straight down the rows of the board and turn the pieces three-quarters.
import {ink,cream,gold,random} from './pixels.mjs';
import {Voxels} from './voxels.mjs';

function land(kind,seed){
  const v=new Voxels(),r=random(13+seed*97);
  const water=kind==='water',dark=seed%2;
  if(water){
    v.box(0,29,0,32,3,32,'1664a8').box(0,28,0,32,1,32,'009fcd')
      .box(0,28,0,3,1,32,'0062a4').box(29,28,0,3,1,32,'34dfe3');
    for(let i=0;i<15;i++)v.box(3+r(20),28,r(28),3+r(4),1,3,'008abd');
  }else{
    v.box(0,26,0,32,6,32,'693746').box(1,26,0,30,4,32,'bb683b')
      .box(0,25,0,32,2,32,'197045').box(0,24,0,32,1,32,'40b842')
      .box(0,24,1,32,1,31,'197941').box(1,24,1,30,1,30,dark?'21a336':'45bb34');
    for(let i=1;i<30;i+=3){
      v.box(i,27,0,2,1+r(3),1,r(2)?'eb974b':'99503b');
      if(!r(3))v.box(i,25,0,3,2+r(2),1,'229448');
    }
    for(let i=0;i<12;i++){
      const x=2+r(25),z=2+r(25);
      v.box(x,24,z,2+r(3),1,2+r(2),r(2)?'83d530':'32a335');
      if(i<3)v.box(x,23,z,1,2,1,r(2)?'aff444':'4ac036');
    }
    if(seed===4||seed===1)v.box(7,22,10,2,2,2,seed===4?'ff7785':'ffd53c');
  }
  return v.project(1,{dx:0,dy:.75});
}

function piece(kind,phase){
  const v=new Voxels();
  const rock='585584',silver='b0cbed';
  function pine(x,y,z){
    v.box(x-1,y-7,z+3,3,7,3,'7b402a');
    for(let i=0;i<3;i++){
      const n=5-i;
      v.box(x-n,y-8-i*4,z+i,n*2,5,n*2,['075948','008849','5acb2e'][i]);
    }
    v.box(x-1,y-18,z+4,3,3,3,'a6e731');
  }
  function tower(x,y,z,c){
    v.box(x,y,z,6,24-y,6,c).box(x-1,y,z,8,2,7,c)
      .box(x-1,y-2,z,2,3,2,c).box(x+5,y-2,z,2,3,2,c)
      .box(x+2,y+3,z,2,4,1,ink).box(x+2,y+3,z,1,3,1,gold);
  }
  switch(kind){
    case 'plinth':
      v.box(8,26,0,22,5,14,'5a3f63').box(6,24,0,26,3,14,'b87636')
        .box(6,24,0,26,1,14,gold);
      break;
    case 'F':
      pine(13,25,10);pine(26,25,8);pine(17,26,0);
      break;
    case 'M':
      for(let i=0;i<5;i++){
        v.box(7+i*2,21-i*4,i*2,24-i*5,5,14-i*2,
          ['3b3659','575580','7885aa','b9d1ee','f0fcff'][i]);
      }
      v.box(21,11,4,4,4,3,'b9d1ee').box(17,9,6,3,3,3,'ffffff')
        .box(12,21,0,3,2,2,gold).box(15,19,1,2,2,2,cream);
      break;
    case 'B':
      for(let i=0;i<8;i++)v.box(i*4,20,0,4,5,18,i%2?'a7562b':'cd7b33');
      for(const x of [1,28])for(const z of [0,14])v.box(x,16,z,3,10,3,'734027');
      v.box(0,18,0,32,2,2,'ffd26b').box(0,18,15,32,2,2,'ffd26b');
      break;
    case 'S':
    case '2': {
      const keep=kind==='S',wall=keep?'e1eef9':'492575',roof=keep?gold:'be44ff';
      v.box(10,12,2,18,13,9,wall).box(14,7,4,10,8,8,wall);
      tower(8,12,1,wall);tower(24,12,1,wall);
      v.box(13,8,3,12,2,10,roof).box(15,6,5,8,2,6,roof)
        .box(16,17,1,6,8,2,ink).box(17,18,0,4,7,2,keep?'00c9ff':'fe325e')
        .box(18,3,6,1,4,1,ink).box(19,3,6,6,3,1,'ff3859');
      break;
    }
    case '0':
    case '1': {
      const sun=kind==='0',wall=sun?'485857':'7a2c46';
      v.box(8,15,2,22,10,10,wall).box(10,12,3,18,4,9,wall)
        .box(13,9,4,12,4,8,wall).box(16,6,6,6,4,4,wall)
        .box(12,15,1,14,10,2,ink).box(14,13,1,10,3,2,ink)
        .box(14,17,0,10,8,1,sun?'33c850':'ff3c23')
        .box(16,15,0,6,10,1,sun?'89f832':'ff9824')
        .box(17,20,0,4,5,1,sun?'effd6d':'ffeb65');
      for(const x of [8,26]){
        v.box(x,13,0,4,12,3,wall).box(x,14,0,4,2,1,sun?gold:'ff7431');
      }
      break;
    }
    case 'sealed':
      v.box(10,22,0,18,4,9,'cd8623').box(14,11,2,10,11,6,cream)
        .box(13,10,1,12,3,8,gold).box(17,5,3,4,5,4,'18d9fc');
      break;
    case 'village':
      v.box(10,15,1,17,10,11,'ffe1a3').box(16,18,0,5,7,1,'914835');
      for(const x of [11,23])v.box(x,18,0,3,4,1,'227495').box(x,18,0,2,3,1,'70ebff');
      for(let i=0;i<4;i++)v.box(8+i*2,13-i*2,0,21-4*i,3,13,i?'ff572e':'ae2342');
      v.box(24,6,5,3,7,3,rock);
      break;
    case 'forge':
      v.box(9,14,2,20,11,10,rock).box(8,12,1,22,3,12,'8792ad')
        .box(23,6,5,5,7,5,'494362').box(22,5,4,7,2,7,rock)
        .box(13,16,1,12,9,2,ink).box(15,19,0,8,6,1,'ff6425')
        .box(17,21,0,4,4,1,gold);
      break;
    case 'shrine':
      v.box(8,22,0,21,4,11,silver).box(10,14,2,4,9,4,cream).box(23,14,2,4,9,4,cream)
        .box(9,12,1,19,3,9,'8872c6').box(11,10,2,15,2,7,cream)
        .box(16,5,3,5,5,5,'08baff').box(17,4,4,3,2,3,'76f4ff');
      break;
    case 'tower':
      v.box(12,11,1,13,14,10,'7e89ad').box(10,8,0,17,5,12,rock)
        .box(17,15,0,3,6,1,ink).box(18,16,0,1,4,1,gold);
      for(const x of [10,17,24])v.box(x,5,0,3,4,4,silver);
      break;
  }
  // Construction fills in the model one group of slices at a time.
  if(phase<4)v.layers.fill(undefined,0,Math.floor(v.layers.length*(4-phase)/4));
  return v.project(1,{outline:1,dx:kind==='B'?0:.5});
}

// Cache the few fixed models independently of the responsive board dimensions.
const models=new Map();
export function miniature(a,kind,x,y,w,h,seed=0,phase=4){
  const base=kind==='water'||kind==='grass',key=kind+'/'+seed+'/'+phase;
  if(!models.has(key))models.set(key,base?land(kind,seed):piece(kind,phase));
  const view=models.get(key);
  const img=view.a;
  x=Math.round(x);y=Math.round(y);
  const end=Math.min(w,a.w-x);
  for(let j=Math.max(0,-y);j<Math.min(h,a.h-y);j++){
    const row=(Math.floor((j+.5)*32/h)+view.top)*img.w;
    for(let i=Math.max(0,-x);i<end;i++){
      const c=img.data[row+view.left+Math.floor((i+.5)*32/w)];
      if(c)a.data[(y+j)*a.w+x+i]=c;
    }
  }
}
