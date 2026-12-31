// Render canvas states via node tools/shots.mjs, then python3 tools/paint.py .check/*.json
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';
const dir=process.argv[2]||'.check';
await mkdir(dir,{recursive:true});
globalThis.WebSocket=class{};
const page=openPage({width:1280,height:760,keep:true});
const {probe}=await import('../public/app.mjs');
let time=1000;
const state=()=>probe.state;
function frames(n=1,dt=100){
  while(n--){
    page.el('c').getContext().ops.length=0;
    for(const f of page.frames.splice(0))f(time+=dt);
  }
}
async function snap(name) {
  frames(1,1);
  await writeFile(join(dir,name+'.json'),JSON.stringify(page.snapshot()));
}
function size(width,height) {
  Object.assign(window,{innerWidth:width,innerHeight:height});
  for(const f of page.listeners.resize)f();
  frames();
}
function point(id){
  const {hits,l}=state(),a=hits.find(v=>v.id===id);
  if(!a)throw Error('Missing button '+id);
  return [(a.x+a.w/2)*l.zoom,(a.y+a.h/2)*l.zoom];
}
function tap(id){page.tap(...point(id));frames();}
for(const [w,h] of [[1280,760],[390,844],[800,600],[1366,600],[375,667],[700,860]]){
  size(w,h); await snap('pad'+w);
}
size(390,844);tap('help');await snap('help');tap('close');
size(1280,760);
const [x,y]=point('foot'+(state().paths.length-1));
page.drag([[x,y],[x-85,y],[x-140,y-5]]);frames(5);await snap('step');
tap('copy');frames(28);await snap('many');
size(390,844);await snap('small');size(1280,760);tap('go');
frames(11);await snap('go');
frames(28);await snap('run');
frames(70);await snap('finish');
tap('again');await snap('raceentry');
tap('raceGo');frames(30);await snap('race');size(390,844);await snap('mobileRace');
