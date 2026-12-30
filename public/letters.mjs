// Handwriting that looks the same on every phone: letters are pencil lines on a grid of 8 high.
// Two digits are a point (x, y). A line that starts with ~ is round.
const GLYPHS={
A:[6,'08 30 68','15 55'],B:[6,'00 08','~00 50 54 04','~04 64 68 08'],C:[6,'~61 50 00 08 58 67'],D:[6,'00 08','~00 60 68 08'],E:[5,'50 00 08 58','04 44'],
F:[5,'50 00 08','04 44'],G:[6,'~61 50 00 08 68 64','64 34'],H:[6,'00 08','60 68','04 64'],I:[1,'00 08'],J:[5,'~50 55 58 08 06'],K:[5,'00 08','50 04 58'],L:[5,'00 08 58'],
M:[7,'08 10 35 60 78'],N:[6,'08 00 68 60'],O:[6,'~30 00 08 68 60 30'],P:[6,'00 08','~00 60 65 05'],Q:[6,'~30 00 08 68 60 30','46 69'],R:[6,'00 08','~00 60 65 05','24 68'],
S:[6,'~61 50 00 04 64 68 08 07'],T:[6,'00 60','30 38'],U:[6,'~00 05 08 68 65 60'],V:[6,'00 38 60'],W:[8,'00 28 42 68 80'],X:[6,'00 68','60 08'],Y:[6,'00 34 60','34 38'],Z:[6,'00 60 08 68'],
0:[5,'~30 00 08 58 50 20'],1:[2,'02 20 28'],2:[5,'~02 00 50 54 08','08 58'],3:[5,'~01 00 50 54 24','~24 54 58 08 07'],4:[6,'48 40 06 66'],5:[5,'50 10 03','~03 53 58 08 07'],
6:[5,'~51 40 00 08 58 53 03 05'],7:[5,'00 50 18'],8:[5,'~24 04 00 50 54 24','~24 04 08 58 54 24'],9:[5,'~53 55 05 00 50 58 18 07'],
'.':[1,'08 08'],',':[1,'17 09'],'!':[1,'00 05','08 08'],'?':[5,'~01 00 50 54 24 26','28 28'],':':[1,'03 03','07 07'],"'":[1,'00 02'],'-':[3,'04 34'],'+':[4,'04 44','22 26'],_:[5,'08 58'],'/':[4,'08 40'],' ':[2]
};
const paths=new Map();
function shape(words){
  let known=paths.get(words);
  if(known)return known;
  const path=new Path2D();
  let x=0;
  for(const c of words){
    const [wide,...lines]=GLYPHS[c]||GLYPHS['?'];
    for(const line of lines){
      const round=line[0]==='~',p=line.replace('~','').split(' ').map(d=>[x+Number(d[0]),Number(d[1])]);
      path.moveTo(...p[0]);
      if(round)for(let i=1;i<p.length-1;i++){const last=i===p.length-2,q=p[i],n=p[i+1];path.quadraticCurveTo(...q,last?n[0]:(q[0]+n[0])/2,last?n[1]:(q[1]+n[1])/2);}
      else for(let i=1;i<p.length;i++)path.lineTo(p[i][0]+(p.length===2&&p[0][0]===p[1][0]&&p[0][1]===p[1][1]?.01:0),p[i][1]);
    }
    x+=wide+2.2;
  }
  known={path,wide:Math.max(0,x-2.2)};
  if(paths.size>400)paths.delete(paths.keys().next().value);
  paths.set(words,known);
  return known;
}
export const wide=(words,size)=>shape(String(words).toUpperCase()).wide*size/8;
// Size is the height of a letter. Fits itself into `most` when that is given. y is the middle.
export function write(ctx,words,x,y,size,{color='#2b2d42',edge,align='center',most,bold=.17,tilt=0}={}){
  const s=shape(String(words).toUpperCase());
  if(most&&s.wide*size/8>most)size=most*8/s.wide;
  const k=size/8;
  ctx.save();
  ctx.translate(x,y);
  if(tilt)ctx.rotate(tilt);
  ctx.scale(k,k);
  ctx.translate(align==='center'?-s.wide/2:align==='right'?-s.wide:0,-4);
  ctx.lineCap='round';ctx.lineJoin='round';
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=bold*8+3;ctx.stroke(s.path);}
  ctx.strokeStyle=color;ctx.lineWidth=bold*8;ctx.stroke(s.path);
  ctx.restore();
  return s.wide*k;
}
