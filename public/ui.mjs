import {g,local,back,ink,cream,coral,path,line,rect,dot,words,logo} from './art.mjs';
import {clamp} from './walk.mjs';
export const hits=[];
export function hit(id,x,y,w,h,act,label=id,round=false){
  hits.push({id,x,y,w,h,act,label,round});
}
export function find(x,y) {
  return hits.findLast(h=>h.round ? Math.hypot(x-h.x-h.w/2,y-h.y-h.h/2)<h.w/2 : x>=h.x && x<=h.x+h.w && y>=h.y && y<=h.y+h.h);
}
let hot,pressed;
export function begin(h,p){hits.length=0; hot=h;pressed=p;}
export function panel(x,y,w,h,r=28,fill=cream,thick=4,depth=7) {
  rect(x,y+depth+5,w,h,r,'rgba(49,44,32,.18)');
  rect(x,y+depth,w,h,r,fill===coral?'#cc3533':fill==='#ffcf36'?'#eb8b25':'#eec888',ink,thick);
  rect(x,y,w,h,r,fill,ink,thick);
  if(w>16&&h>16)rect(x+4,y+4,w-8,h-8,r-4,null,'rgba(255,255,255,.42)',2);
}
export function icon(name,x,y,s=1,c=ink) {
  local(x,y,s);
  const stroke=(p,w=3.6)=>line(p,c,w);
  switch(name){
    case 'play':path([-8,-14,14,0,-8,14,'Z'],c,c,5);break;
    case 'pause':stroke([-7,-12,-7,12],8);stroke([7,-12,7,12],8);break;
    case 'loop':stroke([-15,1,-15,-4,[-15,-10,-9,-10],10,-10]);stroke([6,-15,12,-10,6,-5]);g.rotate(Math.PI);stroke([-15,1,-15,-4,[-15,-10,-9,-10],10,-10]);stroke([6,-15,12,-10,6,-5]);break;
    case 'turn':stroke([-16,-6,16,-6,10,-13]);stroke([16,6,-16,6,-10,13]);break;
    case 'undo':stroke([-14,-6,1,-6,[15,-6,14,9],14,11],4.6);stroke([-6,-14,-15,-6,-6,2],4.6);break;
    case 'reset':stroke([-13,-6,[-6,-20,15,-14,13,2],[12,16,-7,20,-13,7]],4.2);stroke([-14,-14,-14,-5,-5,-5],4.2);break;
    case 'sound':case 'mute':
      path([-14,-4,-9,-4,-1,-11,-1,11,-9,4,-14,4,'Z'],c,c,3);
      if(name==='sound'){stroke([5,-6,[11,0,5,6]],3);stroke([10,-11,[21,0,10,11]],3);}
      else{stroke([6,-5,15,5]);stroke([15,-5,6,5]);}break;
    case 'help':stroke([-8,-6,[-8,-16,9,-16,8,-6],[8,0,0,-1,0,4]],5);dot(0,12,2.9,c);break;
    case 'cup':
      path([-8,-9,-16,-9,[-16,4,-6,3],6,3,[16,4,16,-9],8,-9],'#ffb331',ink,2.8);
      stroke([0,5,0,12],4);stroke([-7,13,7,13],4);
      path([-10,-12,10,-12,[10,7,0,7],[-10,7,-10,-12]],'#ffd342',ink,2.7);
      line([-5,-8,-4,-3],'#fffab7',2.2);break;
    case 'go':stroke([-12,-10,-3,0,-12,10],5.5);stroke([1,-10,10,0,1,10],5.5);break;
    case 'back':stroke([12,0,-12,0,-1,-11]);stroke([-12,0,-1,11]);break;
    case 'close':stroke([-9,-9,9,9],4);stroke([9,-9,-9,9],4);break;
    case 'left':stroke([4,-8,-4,0,4,8]);break;
    case 'right':stroke([-4,-8,4,0,-4,8]);break;
    case 'copy':rect(-12,-12,16,17,3,null,c,3);rect(-5,-5,16,17,3,cream,c,3);break;
    case 'bin':rect(-8,-7,16,19,3,null,c,3);stroke([-11,-7,11,-7]);stroke([-3,-12,3,-12]);stroke([0,-1,0,6],2.5);break;
    case 'clock':dot(0,0,13,null,c,3);stroke([0,-7,0,0,5,3],3);break;
    case 'calendar':rect(-12,-10,24,22,4,null,c,3);stroke([-11,-3,11,-3],3);stroke([-6,-13,-6,-7]);stroke([6,-13,6,-7]);dot(0,5,2,c);break;
  }
  back();
}
export function btn(id,x,y,w,h,act,label,draw,fill=cream,r=18,depth=4,thick=3.4) {
  hit(id,x-w/2,y-h/2,w,h,act,label,w===h);
  const down=pressed===id;
  local(x,y+(down?depth:hot===id?-2:0),hot===id?1.025:1);
  panel(-w/2,-h/2,w,h,r,fill,thick,down?0:depth);
  draw();back();
}
export function action(id,x,y,w,label,act,fill=coral,size=20) {
  btn(id,x,y,w,48,act,label,()=>words(label,0,-1,size,fill===coral?'#fff':ink),fill,17);
}
export function top(w,compact,muted,open,toggle,course){
  const k=compact?.49:Math.min(.75,w/1260);
  logo(compact?18:37,compact?22:34,k);
  const s=compact?.78:1, x=w-(compact?31:52),y=compact?33:51;
  const round=(id,x,label,fn,symbol)=>btn(id,x,y,52*s,52*s,fn,label,()=>icon(symbol,0,0,s),cream,30,4,3);
  round('help',x,'How to play',()=>open('help'),'help');
  round('sound',x-66*s,muted?'Sound on':'Sound off',toggle,muted?'mute':'sound');
  if(compact)round('race',x-132*s,'Daily race',()=>open('race'),'cup');
  else btn('race',x-203,y,165,52,()=>open('race'),'Daily race',()=>{
    icon('cup',-58,0,.94);words('Daily race',19,-1,17);
  },cream,26,4,3);
  const ax=compact?22:41, ay=compact?77:51+78*k;
  icon('calendar',ax+9,ay,.61,'#275569');
  words(course.title+'  ·  20 m',ax+26,ay,compact?13:16,'#275569','left',null,0,800);
}
export function layout(width,height){
  const aspect=width/height;
  const zoom=aspect<.85?Math.min(width/420,height/652):Math.min(width/Math.min(1030,Math.max(740,aspect*705)),height/670);
  const w=width/zoom,h=height/zoom,compact=w<730, dw=compact?w-28:Math.min(990,w-84), dh=compact?169:125;
  const y=h-dh-(compact?24:38), room=y-(compact?92:100);
  const s=Math.min((room-28)/425,(w-46)/(compact?545:860),1.32);
  const ground=Math.min(y-room*.52+135*s,y-(compact?97:111));
  return {w,h,zoom,compact,dw,dh,y,s,ground,grass:ground-s*91,x:w*.5};
}
export function deck(l,a) {
  const {w,dw,dh,y,compact}=l, left=(w-dw)/2;
  panel(left,y,dw,dh,compact?25:32);
  const k=compact?1:dw/1060;
  const cy=y+(compact?42:dh/2-2), bx=left+(compact?44:63*k);
  const rr=compact?28:38*k;
  btn('play',bx,cy,rr*2,rr*2,a.play,a.playing?'Pause loop':'Play loop',()=>icon(a.playing?'pause':'play',a.playing?0:2,0,rr/32),'#ffcf36',44,5,3.8);
  const from=bx+rr+(compact?21:30*k),end=compact?left+dw-28:left+532*k;
  const ty=cy+(compact?4:6);
  icon('loop',from+10,ty-28,.63);
  words('2s loop',from+28,ty-28,16,ink,'left');
  words((a.phase*2).toFixed(2)+' s',end,ty-28,15,'#976852','right',null,0,800);
  rect(from-3,ty-5,end-from+6,10,5,'#edd5a2','#976852',2);
  if(a.phase>.01)rect(from,ty-3.5,(end-from)*a.phase,7,4,coral);
  for(let i=0;i<=16;i++){
    const x=from+(end-from)*i/16;
    if(i%4===0){
      dot(x,ty,3,ink);
      words(['0s','0.5','1','1.5','2s'][i/4],x,ty+22,13,'#845745','center',null,0,800);
    }else line([x,ty-2,x,ty+2],'#b78d68',1.8);
  }
  dot(from+(end-from)*a.phase,ty,11,coral,ink,3.2);
  dot(from+(end-from)*a.phase-3,ty-4,2.8,'#fff6bd');
  hit('scrub',from-15,ty-20,end-from+30,52,x=>a.scrub(clamp((x-from)/(end-from),0,1)),'Scrub through loop');
  if(compact)line([left+19,y+85,left+dw-19,y+85],'#eed8aa',2);
  else line([left+573*k,y+21,left+573*k,y+dh-21],'#ebd3a2',2);
  const by=compact?y+124:cy, space=compact?(dw*.56-10)/3:89*k;
  for(let i=0;i<3;i++){
    const id=['turn','undo','reset'][i],title=['Turn','Undo','Reset'][i];
    const x=left+(compact?12:589*k)+(i+.5)*space;
    hit(id,x-space/2,by-36,space,75,a[id],title);
    local(x,by+(pressed===id?3:hot===id?-2:0),1);
    const color=id==='undo'&&!a.canUndo?'#ad9278':ink;
    icon(id,0,-12,compact?.79:1.04*k,color);
    words(title,0,16,compact?14:Math.max(14,17*k),color);
    back();
  }
  const goW=compact?dw*.39:177*k;
  btn('go',left+dw-goW/2-(compact?13:22*k),by,goW,compact?56:79,a.go,'Go!',()=>{
    const s=compact?.8:k;
    words('GO!',-17*s,-1,39*s,'#fffbe6');
    icon('go',48*s,0,1.13*s,'#fffbe6');
  },coral,compact?18:23,6,4);
}
export function editBar(l,a){
  const {w,compact,y}=l, k=compact?.87:1, b=y-(compact?35:44), x=w/2;
  panel(x-207*k,b-24,414*k,48,23,cream,3,4);
  words('Foot '+(a.selected+1),x-157*k,b,16*k);
  words('¼ s',x-48*k,b,16*k);
  for(const [id,dx,label,fn] of [['left',-93,'Shift earlier',()=>a.shift(-6)],['right',-5,'Shift later',()=>a.shift(6)],['bin',176,'Clear foot',a.clear]]){
    hit(id,x+(dx-20)*k,b-22,40*k,44,fn,label);
    icon(id,x+dx*k,b,.87,hot===id?coral:ink);
  }
  hit('copy',x+19*k,b-22,130*k,44,a.copy,'Copy step to all feet');
  rect(x+20*k,b-17,128*k,34,14,hot==='copy'?'#ffc735':'#ffe38b');
  icon('copy',x+40*k,b,.73*k);words('Copy to all',x+96*k,b,14.4*k);
}
