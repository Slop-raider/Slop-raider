// How often things turn up, and how long they are there, on islands of bots: node tools/events.mjs [islands] [minutes]
import {World,HZ} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
const [islands=4,minutes=12]=process.argv.slice(2).map(Number),starts={smoke:[],duck:[],crab:[],cannon:[],raccoon:[],artist:[],ball:[]},counts={};
for(let n=0;n<islands;n++){
  let seed=n*7919+3;
  const random=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  const last={},w=new World({random,emit:type=>{
    counts[type]=(counts[type]||0)+1;
    if(!starts[type])return;
    if(last[type])starts[type].push((w.time-last[type])/HZ);
    last[type]=w.time;
  }}),bot=()=>w.enter(newBot(w.alive.map(p=>p.name),random));
  for(let i=0;i<12;i++)bot();
  for(let t=0;t<minutes*60*HZ;t++){
    for(const p of w.alive)if(w.players.get(p.id)===p)w.walk(p,steer(w,p));
    w.tick();
    if(t%50===0&&w.players.size<12)bot();
  }
}
for(const [type,list] of Object.entries(starts)){
  list.sort((a,b)=>a-b);
  const at=q=>Math.round(list[Math.floor((list.length-1)*q)]||0);
  console.log(type.padEnd(7),'every',at(.5)+' s','(10% within '+at(.1)+', 90% within '+at(.9)+', at most '+at(1)+')',list.length+1);
}
console.log(Object.fromEntries(['erupt','mum','crabpop','gulp','cannonbye','raccoongo','raccoonbite','raccoondump','raccooncatch','artist','paint','stealart','signed','ball','ballhit','ballpop','ballbye','boing','knot','unite','untie','splat','kingdizzy'].map(k=>[k,counts[k]||0])));
