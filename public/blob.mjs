import {PX,TOP,FRONT,rgb,noise,makeCanvas} from './voxels.mjs';

// The slop is soft, so its voxels are rebuilt for every frame.
const W=28, D=26, TALL=17, RADIUS=10.5;
const width=W*PX, height=D*TOP+TALL*FRONT, middle=TALL*FRONT+D*TOP/2;
const [low,mid,high,shine,ink]=['b0278a','f24db4','ff8fd2','fff0fb','2a1040'].map(rgb);
// Everyone else gets a colour of their own.
export const coats=[['8f3a12','f08030','ffc070'],['1c6e78','35c0c8','a0f4f0'],['31409c','5f7cf0','b4c6ff'],['5a2a94','a066ee','dcb8ff'],
  ['8a6410','eec22e','fff08a'],['5a5670','b4b2c8','f2f0ff'],['7a2c1c','c05a44','f0a088'],['14604c','2fae86','9af0cc']].map(c=>c.map(rgb));
const hot=['c23a10','ff7a2a','ffc04a'].map(rgb),mail=['3b62c0','7fd8f5','d8fbff'].map(rgb);

export class Blob{
  constructor(){
    this.canvas=makeCanvas(width,height);
    this.ctx=this.canvas.getContext('2d');
    this.image=this.ctx.createImageData(width,height);
    this.heights=new Int8Array(W*D);
  }
  // look: where it faces. stretch: speed. squash: -1 flat to 1 tall. mouth: 0 to 1.
  bake({t,look:[lx,ly],stretch,squash,mouth,blink,crown,white,power,coat=[low,mid,high],line=ink}){
    const {heights,image:{data}}=this;
    data.fill(0);
    const pal=this.pal=power==='sauce'?hot:power==='mirror'?mail:coat;
    const H=11*(1+squash),wide=1-squash*.28;
    const long=(1+stretch*.16)*wide,thin=(1-stretch*.1)*wide;
    for(let j=0;j<D;j++)for(let i=0;i<W;i++){
      const u=(i+.5-W/2)/RADIUS,v=(j+.5-D/2)/RADIUS;
      const a=(u*lx+v*ly)/long,b=(u*ly-v*lx)/thin,angle=Math.atan2(v,u);
      const d=Math.sqrt(a*a+b*b)/(1+.045*Math.sin(angle*3+t*.11)+.035*Math.sin(angle*5-t*.083));
      heights[j*W+i]=d<1?Math.max(2,Math.min(TALL-1,Math.round(1.5+H*Math.sqrt(1-d*d)))):d<1.1+.07*Math.sin(angle*4+t*.05)?1:0;
    }
    const paint=(x,y,w,h,c,l=1)=>{
      x=Math.round(x);y=Math.round(y);
      for(let j=Math.max(0,y);j<Math.min(height,y+h);j++)for(let i=Math.max(0,x);i<Math.min(width,x+w);i++){
        const k=(j*width+i)*4;
        data[k]=c[0]*l;data[k+1]=c[1]*l;data[k+2]=c[2]*l;data[k+3]=255;
      }
    };
    const flash=[255,255,255];
    for(let j=0;j<D;j++)for(let i=0;i<W;i++){
      const h=heights[j*W+i];
      if(!h)continue;
      const front=j<D-1?heights[(j+1)*W+i]:0,back=j?heights[(j-1)*W+i]:0,west=i?heights[j*W+i-1]:0;
      const x=i*PX,y=j*TOP+(TALL-h)*FRONT;
      const u=(i-W/2)/RADIUS+.34,v=(j-D/2)/RADIUS+.42;
      let c=h<3?pal[0]:h>H*.82?pal[2]:pal[1];
      if(u*u+v*v<.03)c=shine;
      if(white)c=flash;
      const speck=noise(i,j)<.12?1.07:1;
      paint(x,y,PX,TOP,c,(back>h?.88:1)*speck);
      if(back<h)paint(x,y,PX,1,c,1.16);
      if(west<h)paint(x,y,1,TOP,c,1.12);
      for(let k=0;k<h-front;k++)paint(x,y+TOP+k*FRONT,PX,FRONT,h-k<3?white?flash:pal[0]:c,.8-.012*k);
    }
    // Where a point on its back shows up in the picture.
    this.wide=wide;
    const spot=(u,v)=>this.spot(u,v);
    if(ly>-.55){
      const [x,y]=spot(lx*.72,ly*.72),w=16+14*mouth,h=4+20*mouth;
      paint(x-w/2,y-h/2+2,w,h,ink);
      paint(x-w/2+2,y-h/2,w-4,h+4,ink);
      if(mouth>.3){
        paint(x-w/2+4,y-h/2+1,w-8,3,flash);
        paint(x-w/4,y+h/2-4,w/2,5,rgb('ff5a6e'));
      }
    }
    for(const s of [-1,1]){
      const [x,y]=spot(lx*.34-ly*.36*s,ly*.3+lx*.36*s-.06),tall=blink?4:17;
      paint(x-10,y-tall/2-1,20,tall+2,ink);
      paint(x-8,y-tall/2-3,16,tall+6,ink);
      if(!blink){
        paint(x-8,y-8,16,16,flash);
        paint(x-4+lx*4,y-4+ly*4,8,9,ink);
        paint(x-4+lx*4,y-4+ly*4,3,3,flash);
      }
    }
    this.crown=null;
    if(crown){
      const [x,y]=spot(-lx*.15,-ly*.1-.2),gold=rgb('ffcd39'),deep=rgb('e8902a');
      this.crown=[Math.round(x)-17,Math.round(y)-22,34,23];
      paint(x-17,y-12,34,13,ink);
      paint(x-15,y-10,30,9,gold);paint(x-15,y-3,30,3,deep);
      for(const o of [-15,-3,9]){paint(x+o-2,y-22,10,12,ink);paint(x+o,y-20,6,11,gold);paint(x+o+1,y-20,4,4,rgb('ff4d6a'));}
    }
    // One line around it all: dark, or a warning.
    for(let wide=line===ink?1:4;wide>0;wide--){
      const edge=[];
      for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
        const k=(y*width+x)*4+3;
        if(!data[k]&&(data[k-4]||data[k+4]||data[k-width*4]||data[k+width*4]))edge.push(k-3);
      }
      for(const k of edge){data[k]=line[0];data[k+1]=line[1];data[k+2]=line[2];data[k+3]=255;}
    }
    this.ctx.putImageData(this.image,0,0);
  }
  spot(u,v){
    const {wide,heights}=this;
    const i=Math.max(0,Math.min(W-1,Math.round(u*RADIUS*wide+W/2))),j=Math.max(0,Math.min(D-1,Math.round(v*RADIUS*wide+D/2)));
    return [u*RADIUS*wide*PX+width/2,(v*RADIUS*wide+D/2)*TOP+(TALL-Math.max(3,heights[j*W+i]))*FRONT];
  }
  // The same point on the screen, for a blob drawn at (x, y).
  at(u,v,x,y,r){
    const k=r/(RADIUS*PX),[a,b]=this.spot(u,v);
    return [x+(a-width/2)*k,y+(b-middle)*k];
  }
  // Just the crown again, so that nothing hides who had a bite of the King.
  crowned(ctx,x,y,r){
    if(!this.crown)return;
    const k=r/(RADIUS*PX),[a,b,w,h]=this.crown;
    ctx.imageSmoothingEnabled=k<1;
    ctx.drawImage(this.canvas,a,b,w,h,x+(a-width/2)*k,y+(b-middle)*k,w*k,h*k);
  }
  draw(ctx,x,y,r){
    const k=r/(RADIUS*PX);
    ctx.imageSmoothingEnabled=k<1;
    ctx.drawImage(this.canvas,x-width/2*k,y-middle*k,width*k,height*k);
  }
}
