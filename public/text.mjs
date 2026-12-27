import {makeCanvas} from './voxels.mjs';

// Each number is a column of seven dots.
const font={
  A:[126,9,9,9,126],B:[127,73,73,73,54],C:[62,65,65,65,34],D:[127,65,65,65,62],
  E:[127,73,73,73,65],F:[127,9,9,9,1],G:[62,65,73,73,122],H:[127,8,8,8,127],
  I:[65,127,65],J:[32,64,65,63,1],K:[127,8,20,34,65],L:[127,64,64,64,64],
  M:[127,2,12,2,127],N:[127,4,8,16,127],O:[62,65,65,65,62],P:[127,9,9,9,6],
  Q:[62,65,81,33,94],R:[127,9,25,41,70],S:[38,73,73,73,50],T:[1,1,127,1,1],
  U:[63,64,64,64,63],V:[31,32,64,32,31],W:[63,64,48,64,63],X:[99,20,8,20,99],
  Y:[7,8,112,8,7],Z:[97,81,73,69,67],
  0:[62,65,73,65,62],1:[66,127,64],2:[98,81,73,73,70],3:[34,65,73,73,54],
  4:[24,20,18,127,16],5:[47,73,73,73,49],6:[62,73,73,73,50],7:[1,113,9,5,3],
  8:[54,73,73,73,54],9:[38,73,73,73,62],
  ' ':[0,0,0],'.':[96,96],':':[54],'-':[8,8,8,8],'+':[8,8,62,8,8],'!':[95],"'":[3],',':[64,96],
  '?':[2,1,81,9,6],'_':[64,64,64,64],'%':[99,19,8,100,99],'✓':[8,24,48,96,48,24,12,6,3]
};
const letters=s=>[...s.toUpperCase()].map(l=>font[l]||font[' ']);
export const measure=s=>letters(s).reduce((n,l)=>n+l.length+1,-1);
const lines=new Map();
function line(s,color){
  const key=color+s;
  let c=lines.get(key);
  if(!c){
    c=makeCanvas(measure(s)+2,10);
    const ctx=c.getContext('2d');
    for(const [grow,col] of [[1,'#1c1530'],[0,color]]){
      let x=1;
      ctx.fillStyle=col;
      for(const glyph of letters(s)){
        glyph.forEach((bits,i)=>{
          for(let j=0;j<7;j++)if(bits&1<<j)ctx.fillRect(x+i-grow,1+j-grow,1+2*grow,1+3*grow);
        });
        x+=glyph.length+1;
      }
    }
    if(lines.size>180)lines.delete(lines.keys().next().value);
  }else lines.delete(key);
  lines.set(key,c);
  return c;
}
// `dot` is the size of one dot. `anchor` 0 starts at x, .5 centres and 1 ends there.
export function text(ctx,s,x,y,dot,color='#fff6cf',anchor=.5){
  const c=line(s,color);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(c,Math.round(x-(c.width-2)*dot*anchor-dot),Math.round(y-dot),c.width*dot,c.height*dot);
}
