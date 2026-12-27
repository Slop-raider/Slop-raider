// Plays the real client with real keys and a real mouse: whatever a pilot wants to do in a
// tick, done by hand. Thumbs on a phone, W A S D and the mouse elsewhere.
import {angleOf,slopeOf,walkOf,firing,WALKS,DIRS} from '../public/world.mjs';

const short=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function play(page,k){
  const {ui,view}=page,walk=walkOf(k),keys=(k-walk)/WALKS,aim=keys>>2&DIRS-1,yaw=short(angleOf(aim)-ui.yaw),up=slopeOf(keys>>12)-ui.pitch;
  const way=walk?angleOf(walk-1)-ui.yaw:0,held=page.held??=new Set();
  if(page.phone){
    const w=innerWidth/page.canvas.width,d=view.dot;
    if(!page.walking){page.pointer('pointerdown',innerWidth*.2,innerHeight*.8,'touch',1);page.pointer('pointerdown',innerWidth*.6,innerHeight*.4,'touch',2);page.walking=true;page.at=innerWidth*.6;}
    const s=ui.stick;
    if(s)page.pointer('pointermove',(s.x+Math.sin(way)*(walk?18:0)*d)*w,(s.y-Math.cos(way)*(walk?18:0)*d)*w,'touch',1);
    page.at+=yaw/.0085*d*w;
    page.pointer('pointermove',page.at,innerHeight*.4,'touch',2);
    return;
  }
  page.mouse(yaw/.0023,-up/.0023);
  const want=new Set();
  if(walk){
    if(Math.cos(way)>.38)want.add('KeyW');
    if(Math.cos(way)<-.38)want.add('KeyS');
    if(Math.sin(way)>.38)want.add('KeyD');
    if(Math.sin(way)<-.38)want.add('KeyA');
  }
  if(keys&2)want.add('Space');
  for(const c of held)if(!want.has(c)){held.delete(c);page.key(c,'keyup');}
  for(const c of want)if(!held.has(c)){held.add(c);page.key(c);}
  if(firing(k)!==!!page.pulled){
    page.pulled=firing(k);
    page.pointer(page.pulled?'pointerdown':'pointerup',innerWidth/2,innerHeight/2,'mouse');
  }
}
