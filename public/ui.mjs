// The one look for panels, buttons and tips on every screen.
import {ink,cream,gold,measure} from './pixels.mjs';
import {miniature} from './island.mjs';
import {HEAL,unavailable,maxHP} from './world.mjs';

export const cyan='66f7fa',pink='ff6582',green='8ef989',muted='9ba8da',amber='ff9d3b';

export function frame(a,x,y,w,h){
  a.box(x,y+2,w,h,ink,4);
  a.box(x,y,w,h,ink,4);
  a.box(x+2,y+2,w-4,h-4,'7a86c8',2);
  a.rect(x+4,y+2,w-8,1,'e1eeff');
  a.box(x+3,y+3,w-6,h-6,'141739',2);
  a.box(x+4,y+4,w-8,h-8,'202354',2);
  a.rect(x+5,y+4,w-10,Math.floor(h*.38),'282e68');
  a.rect(x+5,y+4,w-10,2,'383d82');
  for(const u of [x+2,x+w-5])for(const v of [y+2,y+h-5]){
    a.rect(u,v,3,3,'ab7337');
    a.rect(u,v,2,2,gold);
    a.rect(u,v,1,1,cream);
  }
}
export function button(a,on,label,x,y,w,h,{primary=false,disabled=false,tag='',sub='',icon='',small=false}={}){
  const top=disabled?'1f1d38':primary?(on?'ff8e26':'d9481f'):on?'5247a8':'2c2860';
  a.box(x,y+2,w,h,ink,3);
  a.box(x,y,w,h,on?gold:ink,3);
  a.box(x+1,y+1,w-2,h-2,disabled?'141328':primary?'99261b':'18173c',2);
  a.box(x+2,y+2,w-4,h-6,top,2);
  if(!disabled)a.rect(x+4,y+2,w-8,1,primary?'ffe680':'9d95e8');
  const c=disabled?muted:on||primary?'fff6a8':cream,mid=y+Math.floor(h/2);
  if(!tag&&!sub){
    const size=!small&&h>=26&&measure(label,2)<=w-14?2:1;
    return a.text(label,x+w/2,mid-Math.floor(7*size/2),c,size);
  }
  const left=x+(icon?h>=30?33:25:8);
  if(icon)miniature(a,icon,x+3,y+Math.floor((h-22)/2)-1,22,22);
  a.text(label,left,sub?mid-9:mid-4,c,1,'left');
  if(sub)a.text(sub,left,mid+2,disabled?muted:green,1,'left');
  if(tag)a.text(tag,x+w-7,mid-4,disabled?muted:gold,1,'right');
}

// One short line for each new thing. A tip goes away for good once used.
const tips={
  move:touch=>touch?'HOLD THE ARROWS TO MOVE AND JUMP':'ARROWS TO MOVE. SPACE TO JUMP',
  fight:()=>'ATTACK TO WIN. DEFEND BEFORE A BIG HIT',
  heal:()=>'LOW HP. OPEN ABILITIES AND HEAL',
  relics:()=>'PICK ONE. IT LASTS THE WHOLE RUN',
  map:()=>'THE GOLD ARROW SHOWS YOUR NEXT STEP',
  buildings:()=>'BUILDINGS MAKE YOU STRONGER IN FIGHTS'
};
const battleTip=(g,learned)=>!learned?.has('fight')?'fight':
  g.hp<=maxHP(g)/2&&!unavailable(g,HEAL)?'heal':'';
export function tipFor({g,learned,touch}){
  const id=g.offer?'relics':g.wager?'':g.battle?battleTip(g,learned):g.view==='raid'?'move':
    learned?.has('map')?'buildings':'map';
  return id&&learned&&!learned.has(id)?tips[id](touch):'';
}
export function drawTip(a,text,cx,y){
  if(!text)return;
  const w=measure(text)+22,x=Math.round(cx-w/2);
  a.box(x,y,w,21,ink,3);
  a.box(x+1,y+1,w-2,19,gold,3);
  a.box(x+2,y+2,w-4,17,'3b2a55',2);
  a.text(text,cx,y+7,'fff6a8');
}
