// The wager by the exit: a safe payout beside a fight for twice as much.
import {cream,gold,ink,coin,chest,measure} from './art.mjs';
import {frame,button,cyan,pink,green,muted} from './ui.mjs';
import {chestOf,chestForecast} from './world.mjs';

const ratingColor={Easy:green,Fair:cyan,Tough:gold,Deadly:pink};

export function chestSummary(g){
  const c=chestOf(g),f=chestForecast(g);
  return c.name+'. Take '+c.gold+' gold, or hit it and fight for '+c.gold*2+'. '+
    'It bites for up to '+f.bigBite+'. '+f.rating+' fight. If you lose, it keeps its gold and you keep the rest.';
}
export function drawWager(a,ui,menu){
  const {g,t}=ui,c=chestOf(g),f=chestForecast(g);
  const cx=Math.round(a.w/2),y=Math.round(a.h/2)-112;
  a.shade(0,0,a.w,a.h,.5);
  frame(a,cx-152,y,304,224);
  a.text(c.name,cx,y+13,gold,2);
  a.text('IT BLINKED. YOU BOTH SAW IT.',cx,y+33,muted);
  const cards=[
    ['TAKE GOLD','Take '+c.gold+' gold, no fight',c.gold,green,'NO FIGHT','SAFE'],
    ['HIT CHEST','Hit the chest and fight for '+c.gold*2+' gold. '+f.rating,c.gold*2,ratingColor[f.rating],
      'BITES FOR UP TO '+f.bigBite,f.rating+' FIGHT']
  ];
  cards.forEach(([title,label,amount,color,line,rating],i)=>{
    const x=cx-144+i*146,top=y+47,w=142,h=112;
    const on=menu('chest'+i,label,[x,top,w,h]);
    a.box(x,top,w,h,on?gold:ink,3);
    a.box(x+2,top+2,w-4,h-4,on?'4b3f91':'181b48',2);
    a.text(title,x+w/2,top+9,on?cream:muted,2);
    chest(a,x+34,top+64+(i&&on?Math.round(Math.sin(t*.35)):0),t,1,1,i?'awake':'shut');
    const size=measure(String(amount),3);
    coin(a,x+76,top+49,t+i*20);
    a.text(String(amount),x+84,top+40,gold,3,'left');
    a.text('GOLD',x+84+size/2,top+65,gold);
    a.text(line,x+w/2,top+83,cream);
    a.text(rating,x+w/2,top+97,color);
  });
  a.text('IF YOU LOSE, IT RUNS OFF. YOU KEEP THE REST.',cx,y+168,cream);
  const area=[cx-68,y+185,136,24];
  button(a,menu('chest2','Walk away for now',area),'WALK AWAY',...area);
}
