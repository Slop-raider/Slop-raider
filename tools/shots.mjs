// Plays the real app in the pretend browser and keeps pictures: node tools/shots.mjs folder [width height] && python3 tools/paint.py folder/*.json
import {mkdirSync} from 'node:fs';
import {open} from './page.mjs';
import {dice} from '../public/track.mjs';
import {LINES,GRID,REACH} from '../public/legs.mjs';
const [folder='shots',width=390,height=844]=process.argv.slice(2);
mkdirSync(folder,{recursive:true});
const W=Number(width),H=Number(height),page=await open({width:W,height:H,ratio:1.5,random:dice(4)}),shot=name=>page.shot(folder+'/'+name+'.json'),flat=W>H*1.1;
await page.run(100);shot('1-empty');
const s=flat?Math.min(H-92,W*.52):Math.min(W-32,H-322),side=Math.min(230,W*.3),x=flat?(W-s-side-26)/2:(W-s)/2,y=flat?H-s-24:104+Math.max(0,H-s-322)*.4,at=(u,v)=>[x+u*s/100,y+v*s/100];
const oval=(cx,cy,rx,ry)=>Array.from({length:40},(_,i)=>at(cx+Math.cos(i/39*6.4)*rx,cy+Math.sin(i/39*6.4)*ry));
page.click('crayon6');await page.stroke(oval(50,55,34,24));
page.click('crayon3');await page.stroke([at(30,34),at(24,10),at(44,31),at(50,8),at(57,31),at(76,10),at(70,34)].flatMap((p,i,l)=>l[i+1]?[0,.25,.5,.75].map(k=>[p[0]+(l[i+1][0]-p[0])*k,p[1]+(l[i+1][1]-p[1])*k]):[p]));
page.click('crayon1');await page.stroke([[36,62],[44,69],[54,70],[64,62]].map(p=>at(...p)));
await page.run(30);shot('2-alive');
page.click('go');await page.run(32);shot('3-hop');await page.run(50);shot('4-ready');
// Somebody who can draw: looks where the race wants what.
const side2=flat&&H<500,ph=side2?Math.min(H-104,W*.36):flat?Math.max(120,Math.min(290,H*(H<500?.44:.37))):Math.min(H*.34,W*.8),pw=side2?ph:flat?Math.min(W-24,ph*1.7):W-24,cx=side2?W-12-pw/2:W/2,cy=H-12-ph/2,k=Math.min(ph-30,pw-30)/2/REACH;
const {NEED}=await import('../public/track.mjs');
let have='',seen=new Set(),wait=0;
for(let i=0;i<7000;i++){
  await page.run(1);
  const room=page.room(),me=room?.people[0];
  if(!me)break;
  if(me.done||room.phase==='rest')break;
  const sec=room.track.section(me.runner.x+2.5),here=room.track.section(me.runner.x-.8),need=here.kind==='tunnel'?'small':NEED[sec.kind]||'wheel';
  if(need!==have&&++wait>40){
    have=need;wait=0;
    const l=LINES[need](),pts=[];for(let j=0;j<l.length;j+=2)pts.push([cx+l[j]/GRID*k,cy-l[j+1]/GRID*k]);
    const line=need==='spikes'?pts.flatMap((p,q)=>pts[q+1]?[0,.2,.4,.6,.8].map(f=>[p[0]+(pts[q+1][0]-p[0])*f,p[1]+(pts[q+1][1]-p[1])*f]):[p]):pts;
    if(!seen.has('draw'+need)){seen.add('draw'+need);page.pointer('pointerdown',...line[0]);line.slice(1,Math.ceil(line.length*.7)).forEach(p=>page.pointer('pointermove',...p));await page.run(2);shot('5-draw-'+need);line.slice(Math.ceil(line.length*.7)).forEach(p=>page.pointer('pointermove',...p));page.pointer('pointerup',...line.at(-1));}
    else await page.stroke(line);
  }
  if(sec.x0+3<me.runner.x&&!seen.has(sec.kind)){seen.add(sec.kind);shot('6-'+sec.kind);}
}
console.log('place',page.room()?.people[0]?.place,'time',page.room()?.people[0]?.done);
await page.run(60);shot('7-home');await page.run(260);shot('8-watch');
const hw=side2?W*.46:Math.min(W-24,620),hx=side2?W-hw-12:(W-hw)/2,hp=[];for(let i=0;i<=40;i++)hp.push([hx+hw*.1+hw*.8*i/40,H-40-Math.abs(Math.sin(i/40*9))*50*Math.sin(i/40*3.14)-6]);
await page.stroke(hp);await page.run(3);shot('9-hill');
for(let i=0;i<4000&&page.room()?.phase!=='rest';i++)await page.run(1);
await page.run(110);shot('10-podium');
if(page.buttons.has('hill'))page.click('hill');
for(let i=0;i<1400&&page.room()?.phase!=='ready';i++)await page.run(1);
await page.run(40);shot('11-next');
{const l=LINES.spikes(1.7),pts=[];for(let j=0;j<l.length;j+=2)pts.push([cx+l[j]/GRID*k,cy-l[j+1]/GRID*k]);await page.stroke(pts.flatMap((p,q)=>pts[q+1]?[0,.2,.4,.6,.8].map(f=>[p[0]+(pts[q+1][0]-p[0])*f,p[1]+(pts[q+1][1]-p[1])*f]):[p]));}
for(let i=0;i<6000;i++){await page.run(1);const room=page.room(),me=room?.people[0],s=me&&room.track.section(me.runner.x);if(!me||room.phase==='rest')break;if(me.fly&&!seen.has('fly')&&me.fly.k>.4){seen.add('fly');shot('13-fly');}if(s.hill&&me.runner.x>s.x0+5){shot('12-my-hill');break;}}
page.close();process.exit(0);
