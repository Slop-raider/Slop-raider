// The wager by the exit: a safe payout beside a fight for twice as much.
import {cream,gold,ink,coin,chest,measure} from './art.mjs';
import {frame} from './battle.mjs';
import {CHEST,chestOf,chestForecast,maxHP,maxMP} from './world.mjs';

const cyan='66f7fa',pink='ff6582',green='8ef989',muted='9ba8da';
const ratingColor={Easy:green,Fair:cyan,Tough:gold,Deadly:pink};

export function chestSummary(g){
  const c=chestOf(g),f=chestForecast(g);
  return c.name+'. Take '+c.gold+' gold, or hit it and fight for '+c.gold*2+'. '+
    c.max+' HP, bites for '+f.bite+' or '+f.bigBite+'. '+f.rating+' fight. If you lose, it keeps its gold and you keep the rest.';
}
export function drawWager(a,ui,add){
  const {g,t}=ui,c=chestOf(g),f=chestForecast(g);
  const cx=Math.round(a.w/2),y=Math.round(a.h/2)-134;
  a.shade(0,0,a.w,a.h,.5);
  frame(a,cx-152,y,304,268);
  a.text(c.name,cx,y+13,gold,2);
  a.text('IT BLINKED. YOU BOTH SAW IT.',cx,y+34,muted);
  const cards=[
    ['TAKE GOLD','Take '+c.gold+' gold, no fight',c.gold,green,['NO FIGHT','','IT STAYS ASLEEP','','SAFE']],
    ['HIT CHEST','Hit the chest and fight for '+c.gold*2+' gold. '+f.rating,c.gold*2,ratingColor[f.rating],
      ['HP '+c.max,'BITE '+f.bite,'BIG BITE '+f.bigBite,
        f.rating==='Deadly'?'SWORD ALONE LOSES':'ABOUT '+f.turns+(f.turns===1?' TURN':' TURNS'),f.rating+' FIGHT']]
  ];
  cards.forEach(([title,label,amount,color,lines],i)=>{
    const x=cx-144+i*146,top=y+49,w=142,h=148,on=(ui.slot||0)===i;
    a.box(x,top,w,h,on?gold:ink,3);
    a.box(x+2,top+2,w-4,h-4,on?'4b3f91':'181b48',2);
    a.text(title,x+w/2,top+9,on?cream:muted,2);
    chest(a,x+34,top+62+(i&&on?Math.round(Math.sin(t*.35)):0),t,1,1,i?'awake':'shut');
    const size=measure(String(amount),3);
    coin(a,x+76,top+47,t+i*20);
    a.text(String(amount),x+84,top+38,gold,3,'left');
    a.text('GOLD',x+84+size/2,top+63,gold);
    lines.forEach((line,j)=>{
      const last=j===lines.length-1;
      a.text(line,x+w/2,top+79+j*12+(last?4:0),last?color:cream);
    });
    if(!ui.touch){
      a.box(x+5,top+5,11,11,ink);
      a.text(String(i+1),x+11,top+7,on?gold:muted);
    }
    add('chest'+i,label,[x,top,w,h]);
  });
  a.text('YOU  HP '+g.hp+'/'+maxHP(g)+'   MP '+g.mp+'/'+maxMP(g),cx,y+204,cyan);
  a.text('IF YOU LOSE, IT RUNS OFF WITH ITS GOLD.',cx,y+217,pink);
  a.text('YOU KEEP THE REST AND GET BACK UP.',cx,y+228,cream);
  const small=(id,label,text,x)=>{
    const on=ui.hover===id;
    a.box(x-68,y+239,136,20,ink,3);
    a.box(x-67,y+240,134,18,on?'5247a8':'2b3068',2);
    a.text(text,x,y+246,on?gold:cream);
    add(id,label,[x-68,y+238,136,22]);
  };
  small('shop','Gold shop (B)',ui.touch?'GOLD SHOP':'GOLD SHOP  B',cx-73);
  small('chest'+(CHEST.length-1),'Walk away for now',ui.touch?'WALK AWAY':'WALK AWAY  3',cx+73);
}
