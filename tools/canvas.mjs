// Enough of a canvas to look at the game without a browser: rectangles, images,
// alpha, mirroring and a PNG writer. It throws on anything a browser would
// silently draw wrong, such as NaN.
import {deflateSync,crc32} from 'node:zlib';

const colors=new Map();
function parse(c){
  if(colors.has(c))return colors.get(c);
  const hex=c.match(/^#([\da-f]{6})$/i);
  if(!hex)throw Error('Unsupported colour '+c);
  const n=parseInt(hex[1],16),v=[n>>16,n>>8&255,n&255];
  colors.set(c,v);
  return v;
}
class Context{
  globalAlpha=1;imageSmoothingEnabled=true;globalCompositeOperation='source-over';calls=0;
  constructor(canvas){this.canvas=canvas;this.setTransform(1,0,0,1,0,0);this.fillStyle='#000000';}
  setTransform(a,b,c,d,e,f){
    if(![a,b,c,d,e,f].every(Number.isFinite)||b||c&&a!==1)throw Error('Unsupported transform');
    this.m=[a,d,e,f];this.lean=c;
  }
  set fillStyle(c){this.color=parse(c);}
  put(i,r,g,b,a){
    const d=this.canvas.data,mode=this.globalCompositeOperation;
    if(mode==='source-in'){a*=d[i+3]/255;d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=a*255;return;}
    if(a<=0)return;
    if(a>=1){d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255;return;}
    const under=d[i+3]/255*(1-a),all=a+under;
    d[i]=(r*a+d[i]*under)/all;d[i+1]=(g*a+d[i+1]*under)/all;d[i+2]=(b*a+d[i+2]*under)/all;d[i+3]=all*255;
  }
  clearRect(){this.canvas.data.fill(0);}
  span(x,y,w,h){
    if(![x,y,w,h,this.globalAlpha].every(Number.isFinite))throw Error('Bad numbers '+[x,y,w,h,this.globalAlpha]);
    const [a,d,e,f]=this.m;
    let l=x*a+e,r=(x+w)*a+e;
    const t=y*d+f,b=(y+h)*d+f,flip=l>r;
    if(flip)[l,r]=[r,l];
    return {l,t,r,b,flip,x0:Math.max(0,Math.round(l)),x1:Math.min(this.canvas.width,Math.round(r)),
      y0:Math.max(0,Math.round(t)),y1:Math.min(this.canvas.height,Math.round(b))};
  }
  fillRect(x,y,w,h){
    this.calls++;
    if(this.lean)throw Error('Only images can lean');
    const {x0,x1,y0,y1}=this.span(x,y,w,h),[r,g,b]=this.color;
    for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)this.put((j*this.canvas.width+i)*4,r,g,b,this.globalAlpha);
  }
  drawImage(src,...n){
    this.calls++;
    if(!(src instanceof Canvas))throw Error('Not an image');
    if(n.length===2)n.push(src.width,src.height);
    const [sx,sy,sw,sh]=n.length===8?n.splice(0,4):[0,0,src.width,src.height];
    const {l,t,r,b,flip,x0,x1,y0,y1}=this.span(...n),kx=sw/(r-l),ky=sh/(b-t),from=src.data;
    const taps=this.imageSmoothingEnabled&&kx>1.4?[-.25,.25]:[0];
    // A leaning image moves over row by row.
    const lean=j=>this.lean&&Math.round(this.lean*(j+.5-this.m[3])/this.m[1]);
    const full=this.lean?[Math.round(l),Math.round(r)]:[x0,x1];
    for(let j=y0;j<y1;j++)for(let o=lean(j),i=full[0],end=full[1];i<end;i++){
      if(this.lean&&(i+o<0||i+o>=this.canvas.width))continue;
      const u=(flip?r-i-.5:i+.5-l)*kx+sx,v=(j+.5-t)*ky+sy;
      let R=0,G=0,B=0,A=0,count=0;
      for(const o of taps)for(const q of taps){
        const X=Math.min(src.width-1,Math.max(0,Math.floor(u+o*kx))),Y=Math.min(src.height-1,Math.max(0,Math.floor(v+q*ky)));
        const k=(Y*src.width+X)*4,a=from[k+3];
        R+=from[k]*a;G+=from[k+1]*a;B+=from[k+2]*a;A+=a;count++;
      }
      if(A)this.put((j*this.canvas.width+i+o)*4,R/A,G/A,B/A,A/count/255*this.globalAlpha);
    }
  }
  createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};}
  putImageData(img,x,y){
    const {width:W,height:H,data}=this.canvas;
    for(let j=0;j<img.height;j++)for(let i=0;i<img.width;i++){
      if(x+i<0||y+j<0||x+i>=W||y+j>=H)continue;
      const a=(j*img.width+i)*4,b=((y+j)*W+x+i)*4;
      for(let k=0;k<4;k++)data[b+k]=img.data[a+k];
    }
  }
}
// Like the real one, setting a size wipes the picture.
export class Canvas extends EventTarget{
  #w=300;#h=150;#data;#ctx;style={};
  get width(){return this.#w;}
  get height(){return this.#h;}
  set width(n){this.#w=Math.floor(n);this.#data=null;}
  set height(n){this.#h=Math.floor(n);this.#data=null;}
  get data(){return this.#data??=new Uint8ClampedArray(this.#w*this.#h*4);}
  // `gl` is for a canvas that shows the world.
  gl=null;
  getContext(kind){return kind==='webgl2'?this.gl:this.#ctx??=new Context(this);}
}
export function png({width:w,height:h,data}){
  const raw=Buffer.alloc((w*4+1)*h);
  for(let y=0;y<h;y++)Buffer.from(data.buffer,y*w*4,w*4).copy(raw,y*(w*4+1)+1);
  const chunk=(type,body)=>{
    const b=Buffer.concat([Buffer.from(type),body]),out=Buffer.alloc(b.length+8);
    out.writeUInt32BE(body.length);
    b.copy(out,4);
    out.writeUInt32BE(crc32(b),b.length+4);
    return out;
  };
  const head=Buffer.alloc(13);
  head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
