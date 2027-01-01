// Drawing on a low-resolution integer grid. All dimensions in town pixels.
export const ink = '#29243b', rim = '#523449', gold = '#ffbf40', light = '#fff3aa', white = '#fff6db', red = '#fa4353';
export const sin = Math.sin, cos = Math.cos, tau = Math.PI * 2, R = Math.round;
let c;
export function use(ctx) { c = ctx; }
export function box(x,y,w,h,col) {
  c.fillStyle = col; c.fillRect(R(x),R(y),R(w),R(h));
}
export function line(x,y,u,v,col,size=1) {
  const n = Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v),1));
  for (let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,size,size,col);
}
export function oval(x,y,w,h,col) {
  w=R(w); h=R(h);
  for (let i=-h;i<=h;i++) {
    const d=R(w*Math.sqrt(1-(i/(h+.16))**2));
    box(x-d,y+i,d*2+1,1,col);
  }
}
export function disc(x,y,r,col) { oval(x,y,r,r,col); }
export function tile(x,y,w,h,col,k=2) {
  for(let i=0;i<k;i++) {
    box(x+k-i,y+i,w-2*(k-i),1,col); box(x+k-i,y+h-1-i,w-2*(k-i),1,col);
  }
  box(x,y+k,w,h-k*2,col);
}
export function panel(x,y,w,h,body='#292940',trim='#fac36a') {
  tile(x,y+2,w,h,'#462d3a',4);
  tile(x,y,w,h,ink,4); tile(x+2,y+2,w-4,h-4,trim,3);
  tile(x+3,y+3,w-6,h-6,body,3);
  box(x+5,y+2,w-10,1,light);
  for(const a of [x+3,x+w-5]) for(const b of [y+3,y+h-5]) box(a,b,2,2,trim);
}
export function star(x,y,col=white,r=3) {
  box(x,y-r,1,2*r+1,col); box(x-r,y,2*r+1,1,col); if(r>2) box(x-1,y-1,3,3,col);
}
export function sprite(x,y,pic,palette,z=1,flip=false) {
  pic.forEach((s,j)=>{
    for(let i=0;i<s.length;i++) if(palette[s[i]]) {
      const a=x+(flip?s.length-i-1:i)*z,b=y+j*z;
      box(a,b,R(a+z)-R(a),R(b+z)-R(b),palette[s[i]]);
    }
  });
}
export function heart(x,y,full=true) {
  sprite(x-5,y-4,['.###...###.','#ppp#.#ppp#','#pwrr#rrrr#','#prrrrrrrd#','#rrrrrrrrd#','.#rrrrrrd#.','..#rrrrd#..','...#rrd#...','....#d#....','.....#.....'],
    {'#':'#230f25',p:full?'#ff9590':'#58546c',r:full?red:'#484359',w:full?white:'#58546c',d:full?'#b91f45':'#393448'});
}
// Each row of a letter is a bit mask.
const font={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],
 F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[7,2,2,2,2,2,7],J:[7,2,2,2,2,18,12],
 K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,7,8,8,8,7],d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,14],f:[3,4,15,4,4,4,4],
 g:[0,0,15,17,17,15,1,14],h:[16,16,30,17,17,17,17],i:[1,0,1,1,1,1,1],j:[1,0,1,1,1,1,1,6],k:[8,8,9,10,12,10,9],l:[2,2,2,2,2,2,1],
 m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,17,30,16,16],q:[0,0,15,17,17,15,1,1],r:[0,0,11,12,8,8,8],
 s:[0,0,15,16,14,1,30],t:[4,4,15,4,4,4,3],u:[0,0,17,17,17,17,15],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],
 y:[0,0,17,17,17,15,1,14],z:[0,0,31,2,4,8,31],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],
 5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
 '!':[1,1,1,1,1,0,1],'.':[0,0,0,0,0,0,1],',':[0,0,0,0,0,1,1,2],':':[0,1,1,0,1,1,0],"'":[1,1],'-':[0,0,0,7],'+':[0,4,4,31,4,4],
 '?':[14,17,1,2,4,0,4],'%':[25,25,2,4,8,19,19],'/':[1,1,2,4,8,16,16], '>':[0,4,2,1,2,4,0],'♪':[4,6,5,4,4,28,28],' ':[0]
};
const widths=Object.fromEntries(Object.entries(font).map(([k,a])=>[k,k===' '?3:Math.ceil(Math.log2(Math.max(...a)+1))]));
export function width(str,z=1,gap=1) {
  let n=0;
  for(const k of str) n+=(+widths[k]||5)*z+gap;
  return n-gap;
}
export function label(str,x,y,col=white,z=1,center=false,gap=1) {
  if(center) x-=R(width(str,z,gap)/2);
  for(const k of str) {
    let w=+widths[k]||5;
    (font[k]||font['?']).forEach((bits,j)=>{
      for(let i=0;i<w;i++) if(bits&(1<<(w-i-1))) {
        const a=x+i*z,b=y+j*z;
        box(a,b,R(a+z)-R(a),R(b+z)-R(b),col);
      }
    });
    x+=w*z+gap;
  }
}
export function seed(i) {
  return () => (i=Math.imul(i,1664525)+1013904223>>>0)/4294967296;
}
