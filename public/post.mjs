// Messages in bottles, on the glass: writing one, the letter that was found, and the news on the title screen.
// All of these belong to the Hud and get it as their first argument.
import {COLORS,INK,PAPER,YELLOW,slab,disc,text,wide} from './look.mjs';
import {TILES,STAMPS,words} from './words.mjs';
import {bottle,sticker,doodle,webfoot} from './bottle.mjs';

const SOFT='#6b5b8c',HUES=['#ff4f79','#3f8cff','#ff9626'];
// Breaks a sentence into lines. Every word knows which of the tiles it came from.
export function lay(tiles,size,most){
  const lines=[[]];
  let x=0;
  tiles.forEach((tile,n)=>{for(const word of tile.split(' ')){
    const w=wide(word,size),gap=size*.3;
    if(x&&x+gap+w>most){lines.push([]);x=0;}
    if(x)x+=gap;
    lines.at(-1).push({word,n,x,w});x+=w;
  }});
  return lines;
}
// The biggest size at which it fits into so many lines.
function fit(tiles,size,most,rows){
  let lines=lay(tiles,size,most);
  while(size>10&&(lines.length>rows||lines.some(l=>l.at(-1).x+l.at(-1).w>most))){size-=.5;lines=lay(tiles,size,most);}
  return {lines,size};
}
function write(c,{lines,size},x,y,color,shown=3){
  lines.forEach((line,i)=>{for(const w of line)if(w.n<shown)text(c,w.word,x+w.x,y+i*size*1.22,size,color,'left',0);});
}
function sheet(c,x,y,w,h){slab(c,x-3,y-3,w+6,h+8,16,INK);slab(c,x,y,w,h,13,PAPER);}
function icon(hud,kind,x,y,s){const {c,ui}=hud;c.save();c.translate(x,y);c.scale(s,s);sticker(c,kind,s*ui.r);c.restore();}
function flask(hud,x,y,s,full,turn=0){const {c,ui}=hud;c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s);bottle(c,full,s*ui.r);c.restore();}

// --- After a splat: an empty bottle in the corner of the results ---
export function empty(hud,x,y,w,h){
  const {c,ui}=hud,{calm}=ui.view,s=h*.31;
  if(ui.thrownAt){
    const u=Math.min(1,(ui.t-ui.thrownAt)/.9);
    if(u<1&&!calm)flask(hud,x+w/2+u*w*.3,y+h*.45-Math.sin(u*Math.PI)*h*.6,s*(1-u*.5),true,u*7);
    else{
      const bob=calm?0:Math.sin(ui.t*2)*1.5;
      flask(hud,x+w/2,y+h*.4+bob,s*.62,true,.5);
      c.strokeStyle='#7fe4ff';c.lineWidth=2.5;c.lineCap='round';c.beginPath();
      for(let i=0;i<3;i++){const X=x+w*(.14+i*.24);c.moveTo(X,y+h*.66);c.quadraticCurveTo(X+w*.12,y+h*.76,X+w*.24,y+h*.66);}
      c.stroke();
      text(c,'AT SEA',x+w/2,y+h*.9,h*.13,'#a8f0ff','center',0,w);
    }
    return;
  }
  const hot=ui.hover==='bottle';
  flask(hud,x+w/2,y+h*.42,s*(hot?1.1:1),false,.2+(calm?0:Math.sin(ui.t*2.4)*.09));
  text(c,'WRITE',x+w/2,y+h*.93,h*.14,hot?YELLOW:'#a8f0ff','center',0,w);
  hud.buttons.push({id:'bottle',label:'Write a message in a bottle',x,y,w,h});
}
// Three taps and a throw. It lies over the results; the play again button stays where it is.
export function pen(hud,x,y,w,h){
  const {c,ui}=hud,{w:chosen,hand}=ui.pen,step=chosen.length,pad=10,flat=w>h*1.15,low=h<300;
  sheet(c,x,y,w,h);
  const small=low?34:42,top=y+pad+small/2;
  hud.button('penback',step?'Undo':'Close',x+pad,y+pad,small,small-4,{color:'#7d58d8',icon:(X,Y)=>{
    const {c}=hud;c.strokeStyle=PAPER;c.lineWidth=4;c.lineCap=c.lineJoin='round';c.beginPath();
    if(step){c.moveTo(X+4,Y-8);c.lineTo(X-5,Y);c.lineTo(X+4,Y+8);}else{c.moveTo(X-6,Y-6);c.lineTo(X+6,Y+6);c.moveTo(X+6,Y-6);c.lineTo(X-6,Y+6);}
    c.stroke();
  }});
  text(c,step<3?'TO WHOEVER FINDS IT':'READY FOR THE SEA?',x+w/2,top-2,low?14:17,SOFT,'center',0,w-small*2-pad*4);
  if(step<3)hud.button('penmix','Other words',x+w-pad-small,y+pad,small,small-4,{color:'#7d58d8',icon:(X,Y)=>{
    const {c}=hud;c.strokeStyle=PAPER;c.lineWidth=3.4;c.lineCap=c.lineJoin='round';c.beginPath();
    c.ellipse(X,Y,8,8,0,.5,5.4);c.moveTo(X+8,Y-11);c.lineTo(X+6,Y-5);c.lineTo(X+.5,Y-6);c.stroke();
  }});
  const line=y+pad+small+4,said=words(chosen);
  if(step<3){
    // The sentence so far, and an open spot for every word that is still missing.
    const lh=low?30:44,size=low||w<300?14:17,ready=fit([...said,...Array(3-step).fill('____')],size,w-pad*4,low?1:2);
    slab(c,x+pad,line,w-pad*2,lh,9,'#f1e4c4');
    ready.lines.forEach((row,i)=>{
      const all=row.at(-1).x+row.at(-1).w,X=x+w/2-all/2,Y=line+lh/2+(i-(ready.lines.length-1)/2)*ready.size*1.2;
      for(const q of row)text(c,q.word,X+q.x,Y,ready.size,q.n<step?HUES[q.n]:q.n===step?SOFT:'#cbbb95','left',0);
    });
    const cols=flat?4:2,rows=Math.ceil(hand.length/cols),gap=8,y0=line+lh+gap+2,room=y+h-pad-4-y0;
    const tw=(w-pad*2-gap*(cols-1))/cols,th=Math.min(88,(room-gap*(rows-1))/rows-4),from=y0+Math.max(0,(room-rows*(th+gap+4)+gap)/2);
    hand.forEach((i,n)=>{hud.button('tile'+n,TILES[step][i][1],x+pad+n%cols*(tw+gap),from+Math.floor(n/cols)*(th+gap+4),tw,th,{color:HUES[step],icon:(X,Y)=>{
      // Long ones get a second line instead of small letters.
      const {lines,size}=fit([TILES[step][i][1]],Math.min(20,th*.4),tw-16,th>44?2:1);
      lines.forEach((row,k)=>text(hud.c,row.map(q=>q.word).join(' '),X,Y+1+(k-(lines.length-1)/2)*size*1.1,size,PAPER,'center',4,tw-12));
    }});});
    return;
  }
  const bh=low?46:60,by=y+h-pad-8-bh,room=by-line-10,r=Math.min(52,room*.32),side=flat||room<190;
  const X=side?x+pad+r*1.2:x+w/2,Y=side?line+room/2:line+r*1.2;
  doodle(c,{d:ui.cask.d,c:ui.cask.c},X,Y,r);
  const left=side?X+r*1.35:x+pad*2,most=x+w-pad*2-left,ready=fit(said,low?18:24,most,3);
  const ty=side?line+room/2-(ready.lines.length-1)*ready.size*.61:Y+r*1.25+ready.size;
  if(side)write(c,ready,left,ty,INK);
  else ready.lines.forEach((row,i)=>{for(const q of row)text(c,q.word,x+w/2-(row.at(-1).x+row.at(-1).w)/2+q.x,ty+i*ready.size*1.22,ready.size,INK,'left',0);});
  const wide_=Math.min(260,w-pad*2);
  hud.button('throw','THROW IT!',x+w/2-wide_/2,by,wide_,bh,{color:'#3f8cff',size:bh*.42});
}

// --- The letter I have just brought home ---
export const STAY=16,BYE=2.2; // Seconds.
export function letter(hud){
  const {c,ui}=hud,{w,h}=ui,note=ui.letter,small=w<700,own=!note.c,age=ui.t-note.at,sent=note.sent?ui.t-note.sent:0,{calm}=ui.view;
  const W=Math.min(340,w-20),H=122,x=w/2-W/2,rise=calm?1:Math.min(1,age*4),leave=note.sent?Math.max(0,(sent-1.3)/(BYE-1.3)):Math.max(0,1-(STAY-age)*2);
  const y=h-H-(small?118:h<560?14:34)+(1-rise)*40+leave*leave*150;
  // Whoever has to run needs to see where.
  const see=Math.min(1,rise,1-leave)*(note.dim??1);
  if(see<=.02)return;
  c.globalAlpha=see;
  sheet(c,x,y,W,H);
  slab(c,x+8,y+8,72,H-16,9,'#f1e4c4');
  doodle(c,note,x+42,y+H/2-3,27,see);
  hud.chick(x+22,y-13,34,{face:1,step:0,open:note.word<3&&!note.sent&&(calm||Math.sin(ui.t*15)>-.2)});
  const left=x+90,room=W-100;
  text(c,own?'WRITTEN BY YOUR DUCKLINGS':note.last?'FROM A STRANGER, FOR THE LAST TIME':'FROM A STRANGER',left,y+15,10,own?'#b86314':SOFT,'left',0,room);
  write(c,fit(words(note.w),16,room,2),left,y+34,INK,note.word);
  if(note.sent){
    const pop=calm?1:1+Math.max(0,1-sent*5)*1.4,X=left+22,Y=y+92;
    icon(hud,note.stamp,X,Y,17*pop);
    text(c,own?'THEY ARE BLUSHING!':note.last?'WORN OUT. IT SINKS HAPPILY':'BACK INTO THE SEA IT GOES',left+46,y+92,11.5,'#2a5cb4','left',0,room-48);
  }else if(note.word>=3){
    const gap=7,bw=(room-gap*2)/3;
    STAMPS.forEach((name,i)=>{
      const n=note.s[i],X=left+i*(bw+gap);
      hud.button('stamp'+i,'Stamp a '+name+(own?'':', '+n+' so far'),X,y+70,bw,40,{color:'#7d58d8',icon:(X,Y)=>{
        icon(hud,i,X-(own?0:12),Y,13);
        if(!own)text(hud.c,String(n),X+13,Y+1,16,PAPER,'center',3);
      }});
      if(!ui.touch)text(c,String(i+1),X+7,y+73,10,PAPER,'center',3);
    });
  }
  c.globalAlpha=1;
}

// --- Next time: the ducklings have been waiting with this ---
export function news(hud,x,y,w,h){
  const {c,ui}=hud,s=Math.min(w/340,h/150),{lines,sunk}=ui.news,{calm}=ui.view;
  c.save();c.translate(x+w/2-170*s,y+h/2-75*s);c.scale(s,s);
  hud.postcard(s*ui.r);
  const bob=calm?0:Math.sin(ui.t*1.8);
  c.save();c.translate(36,88+bob);c.rotate(-.3+bob*.05);c.scale(17,17);bottle(c,true,17*s*ui.r);c.restore();
  for(let i=0;i<3;i++)webfoot(c,70+i*13,117-i%2*4,4,.9+i*.1);
  slab(c,107,7,224,113,12,INK);slab(c,110,10,218,107,10,PAPER);
  lines.forEach((words,i)=>text(c,words,219,64+(i-(lines.length-1)/2)*(lines.length>3?22:25),i?14.5:15,i?SOFT:INK,'center',0,212));
  for(const [i,X,Y] of [[0,92,90],[1,64,62],[2,20,58]]){
    const hop=calm?0:Math.max(0,Math.sin(ui.t*4+i*2.1))*4;
    hud.chickOn(X,Y-hop,i?25:32,{face:1,step:0,open:!i&&(calm||Math.sin(ui.t*9)>0),cheer:i===1},(i?25:32)*s*ui.r);
  }
  c.restore();
  text(c,sunk?'IT SANK HAPPILY, ALL READ OUT':'AND ON IT DRIFTS...',x+w/2,y+h/2+63*s,15*s,YELLOW,'center',0,320*s);
}
