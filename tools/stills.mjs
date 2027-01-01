import {writeFileSync,mkdirSync} from 'node:fs';
import {openPage} from './fakedom.mjs';
import {renderer,size} from '../public/scene.mjs';
import {game,act} from '../public/sim.mjs';
const dir=process.argv[2]||'shots';
mkdirSync(dir,{recursive:true});
for(const [name,W,H,min,day] of [['success',390,800,635,1],['later',1280,720,785,8],['mayor',980,720,600,1],['morning',1366,768,539,1],['phone',390,800,539,1],['chime',1366,768,600,1],['wait',390,800,600,1],['walk',390,800,570,1],['chill',390,800,870,3],['noon',960,720,735,2],['evening',960,720,1245,3]]){
  const page=openPage({width:W,height:H,keep:true}),canvas=page.el('c'),v=size(W,H),s=game(day);
  canvas.width=v.w;canvas.height=v.h;
  if(name==='success'||name==='mayor') {
    act(s,488);
    act(s,'bell');
    act(s,(min-600)*8);
  } else act(s,(min-539)*8);
  if(name==='later') {
    Object.assign(s.legacy,{wigs:true,couple:true,ice:true,thief:true});
    s.trust=0; s.climb=375;
  }
  renderer(canvas.getContext('2d'),v,s.legacy)(s,1,min,min!==539,false,'');
  writeFileSync(dir+'/'+name+'.json',JSON.stringify(page.snapshot()));
}
