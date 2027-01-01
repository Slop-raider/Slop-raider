import {use,box,star,seed,R,disc,sin} from './art.mjs';
import {layout,layer,town,sky,sun,skyMotion,solarPoint} from './town.mjs';
import {hud,dial,controls,buttonY} from './dial.mjs';
import {activity} from './folk.mjs';
import {clamp} from './sim.mjs';
export function size(width,height) {
  const scale=Math.min(height/336,width/256);
  return layout(Math.min(1100,R(width/scale)),Math.min(640,R(height/scale)));
}
export function target(v,u,b,s,solar=s.m){
  if(u>=v.w-36&&b<40)return 'sound';
  if(u>=v.w-70&&b<40)return 'book';
  if(b>v.h-58&&b<v.h-6&&Math.abs(u-v.x)<155) return s.won&&u>v.x+Math.min(154,v.w/2-6)-88&&b<v.h-33?'skip':'help';
  if(Math.abs(u-v.x)<38&&b>buttonY(v)-2&&b<buttonY(v)+27)return 'bell';
  const sun=solarPoint(v,solar);
  if(b<v.ground-94 && Math.hypot(sun.x-u,sun.y-b)<21)return 'sun';
  if(Math.hypot(u-v.x,b-v.y)<=80)return 'drag';
  return '';
}
export function renderer(c,v,legacy) {
  const back=layer(v,()=>sky(v)),houses=layer(v,()=>town(v,legacy)),clock=layer(v,()=>dial(v));
  const {w,h}=v;
  const draw=img=>c.drawImage(img,0,0,w,h);
  return (s,t,solar,active,muted,hover)=>{
    use(c);draw(back);sun(v,solar,t);draw(houses);skyMotion(v,t,s.m);
    activity(v,s,t,solar);
    const dusk=clamp((solar-985)/150),night=clamp((solar-1090)/125);
    if(dusk)box(0,0,w,h,'rgba(195,54,51,'+dusk*.25+')');
    if(night) {
      box(0,0,w,h,'rgba(26,22,82,'+night*.53+')');
      if(night>.45){
        const x=w*.64,y=29+3*sin(t*.4);
        disc(x,y,10,'#fff3b3');disc(x+4,y-3,9,'#56517a');
      }
      const rng=seed(721);
      for(let j=0;j<32;j++)star(rng()*w,rng()*55,'rgba(255,244,198,'+night+')',j%3===0?1:0);
      for(let i of [-1,1]) for(let u of [-25,24]){
        const a=v.x+v.spacing*i+u-5;
        for(let l of [0,6])box(a+l,v.ground-57,4,9,'rgba(255,206,92,'+night+')');
      }
    }
    draw(clock); controls(v,s,t,active,hover);
    if(s.won&&s.ttl&&s.notice.includes('!')){
      const rand=seed(534);
      for(let i=0;i<80;i++){
        const a=rand()*w,b=(rand()*h+t*(rand()*30+30))%h;
        box(a+sin(t*3+i)*8,b,2,3,['#fff482','#ff6c5a','#dbfef4','#f39ce2'][i%4]);
      }
    }
    hud(v,s,t,active,muted,hover);
  };
}
