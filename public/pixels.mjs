// The artwork uses integer pixels, including the lettering and scenery.
const cache=new Map();
export function color(c){
  if(typeof c==='number') return c;
  if(!cache.has(c)) cache.set(c, (0xff000000|parseInt(c.slice(4),16)<<16|parseInt(c.slice(2,4),16)<<8|parseInt(c.slice(0,2),16))>>>0);
  return cache.get(c);
}
export function blend(a,b,t){
  a=color(a); b=color(b);
  const channel=shift=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);
  return (0xff000000|channel(16)<<16|channel(8)<<8|channel(0))>>>0;
}
export function random(seed){
  return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
}
export class Art{
  constructor(w,h){
    this.w=w; this.h=h; this.data=new Uint32Array(w*h);
  }
  rect(x,y,w,h,c){
    x=Math.round(x); y=Math.round(y);
    let r=Math.min(this.w,x+Math.round(w)), b=Math.min(this.h,y+Math.round(h));
    x=Math.max(x,0); y=Math.max(y,0);
    if(x>=r||y>=b) return;
    c=color(c);
    for(let i=y*this.w;i<b*this.w;i+=this.w) this.data.fill(c,i+x,i+r);
  }
  box(x,y,w,h,c,d=2){
    this.rect(x+d,y,w-d*2,h,c);
    this.rect(x,y+d,w,h-d*2,c);
  }
  line(x,y,x2,y2,c,t=1){
    const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
    for(let i=0;i<=n;i++) this.rect(x+(x2-x)*i/n,y+(y2-y)*i/n,t,t,c);
  }
  oval(x,y,w,h,c){
    for(let i=-h;i<=h;i++){
      const dx=Math.round(w*Math.sqrt(1-i*i/(h+.15)**2));
      this.rect(x-dx,y+i,dx*2+1,1,c);
    }
  }
  gradient(y,h,...colors){
    for(let i=0;i<h;i++){
      const t=i/h*(colors.length-1), n=Math.floor(t);
      this.rect(0,y+i,this.w,1,blend(colors[n],colors[n+1],t-n));
    }
  }
  blit(src,x=0,y=0,solid=false){
    x=Math.round(x); y=Math.round(y);
    const l=Math.max(-x,0),r=Math.min(src.w,this.w-x);
    if(l>=r)return;
    for(let j=Math.max(-y,0);j<Math.min(this.h-y,src.h);j++){
      const a=j*src.w,b=(j+y)*this.w+x;
      if(solid) this.data.set(src.data.subarray(a+l,a+r),b+l);
      else for(let i=l;i<r;i++){const c=src.data[a+i]; if(c) this.data[b+i]=c;}
    }
  }
  shade(x,y,w,h,t){
    const c=new Map();
    for(let j=Math.max(0,y);j<Math.min(this.h,y+h);j++){
      for(let i=Math.max(0,x);i<Math.min(this.w,x+w);i++){
        const a=j*this.w+i,old=this.data[a];
        if(!c.has(old)) c.set(old,blend(old,'06132a',t));
        this.data[a]=c.get(old);
      }
    }
  }
  sprite(x,y,sprite,pal,scale=1,face=1){
    sprite.forEach((s,j)=>{
      for(let i=0;i<s.length;i++){
        if(pal[s[i]]) this.rect(x+(face===1?i:s.length-1-i)*scale,y+j*scale,scale,scale,pal[s[i]]);
      }
    });
  }
  text(str,x,y,c='fff7dc',s=1,align='center',space=1){
    const w=measure(str,s,space);
    x=Math.round(x-(align==='center'?w/2:align==='right'?w:0));
    for(const l of str.toUpperCase()){
      const glyph=font[l]||font[' '];
      for(let i=0;i<glyph.length;i++){
        const column=glyph[i];
        for(let j=0;j<7;j++) if(column&(1<<j)) this.rect(x+i*s,y+j*s,s,s,c);
      }
      x+=(glyph.length+space)*s;
    }
  }
}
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
  '%':[67,35,16,8,4,98,97], ' ':[0,0,0],'.':[96,96],':':[54],'/':[96,24,6,1],'-':[8,8,8,8],'+':[8,8,62,8,8],'!':[95],"'":[3],
  '(':[28,34,65],')':[65,34,28],'*':[42,28,62,28,42],'&':[54,73,85,34,80],',':[64,96]
};
export const measure=(s,size=1,space=1)=>[...s.toUpperCase()].reduce((a,c)=>a+((font[c]||font[' ']).length+space)*size,-space*size);
export const ink='13182a', cream='fff6cf',gold='ffcd39';
export function glint(a,x,y,r=3,c='fffcc4'){
  a.rect(x,y-r,1,2*r+1,c); a.rect(x-r,y,2*r+1,1,c);
  if(r>2) a.rect(x-1,y-1,3,3,c);
  a.rect(x,y,1,1,'ffffff');
}

