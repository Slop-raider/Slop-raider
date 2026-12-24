// Offline only. Run with node tools/balance.mjs [seed count] [public directory] [take|hit|leave].
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const count=Number(process.argv[2]??256);
if(!Number.isSafeInteger(count)||count<1)throw Error('Expected a positive seed count');
const dir=process.argv[3]??'public';
const rules=file=>import(pathToFileURL(resolve(dir,file)));
const {create,tick,validInput,LEFT,RIGHT,JUMP,ATTACK,DEFEND,NOVA,FIREBALL,HEAL,REVIVE,
  levels,foe,potency,strike,maxHP,intent,unavailable,CHEST,chestOf,chestForecast}=await rules('world.mjs');
const {tileIndex,buildingAt,canBuild,canUpgrade,nextStep,
  OW_SELECT_BASE,OW_DESCEND,OW_END_TURN,OW_BUILD,OW_UPGRADE}=await rules('map.mjs');
const {PICK,relics}=await rules('relics.mjs');
const chestChoice=['take','hit','leave'].indexOf(process.argv[4]??'take');
if(chestChoice<0)throw Error('Expected take, hit or leave');

const forge=[0,3,1],village=[1,1,0],shrine=[0,1,2],tower=[1,3,3];
const sword={name:'Sword',moves:[ATTACK],build:[forge,village,tower],upgrades:[1,3,0],
  picks:'fang bat drum duck mirror heart boots sauce pig tap echo star'};
// Upgrades list building types: village 0, forge 1, shrine 2, tower 3.
const plans=[
  // A first-timer: straight into level 1, then only what the tips
  // and the map say. Takes the first relic every time.
  {name:'Beginner',beginner:true,moves:[ATTACK],picks:''},
  sword,{...sword,name:'No spells',heal:false},
  {name:'Counter',counter:true,moves:[ATTACK],build:[village,forge,tower,[1,2,3]],upgrades:[3,0,1],
    picks:'mirror drum heart fang bat duck boots tap pig sauce echo star'},
  {name:'Spellblade',moves:[ATTACK,FIREBALL,NOVA],build:[forge,village,shrine,tower],upgrades:[1,0,3],
    picks:'drum fang tap echo bat sauce mirror duck star boots pig heart'},
  {name:'Magic',moves:[FIREBALL,NOVA],build:[shrine,forge,village],upgrades:[1,2,0],
    picks:'star echo sauce boots drum heart duck mirror pig fang tap bat'},
  {name:'First slot',moves:[ATTACK,FIREBALL,NOVA],build:[forge,village],upgrades:[0,1],picks:''}
];

function mapCommand(g,plan){
  const select=(x,y,key)=>g.ow.cx===x&&g.ow.cy===y?key:OW_SELECT_BASE+tileIndex(x,y);
  const lair=g.ow.lairs.find(l=>!l.sealed);
  if(plan.beginner){
    if(!g.cleared)return select(lair.x,lair.y,OW_DESCEND);
    const {x,y,build,wait}=nextStep(g);
    return select(x,y,wait?OW_END_TURN:build!==undefined?OW_BUILD[build]:buildingAt(g.ow,x,y)?OW_UPGRADE:OW_DESCEND);
  }
  for(const [x,y,type] of plan.build){
    if(canBuild(g,x,y,type))return select(x,y,OW_BUILD[type]);
  }
  for(const type of plan.upgrades){
    const b=g.ow.buildings.find(b=>b.type===type);
    if(b&&canUpgrade(g,b.x,b.y))return select(b.x,b.y,OW_UPGRADE);
  }
  return select(lair.x,lair.y,OW_DESCEND);
}

function fight(g,plan){
  const moves=plan.moves.filter(k=>!unavailable(g,k));
  const hp=foe(g).hp;
  // Finish cheaply, otherwise block heavy attacks and heal at low HP.
  for(const k of moves)if(potency(g,k)>=hp)return k;
  if(strike(g,DEFEND).total>=hp)return DEFEND;
  const incoming=intent(g);
  if(incoming.heavy)return DEFEND;
  if(plan.heal!==false&&g.hp<=maxHP(g)*.5&&!unavailable(g,HEAL))return HEAL;
  if(plan.counter&&incoming.power&&g.relics.mirror)return DEFEND;
  if(!moves.length)return DEFEND;
  return moves.reduce((a,b)=>potency(g,a)>=potency(g,b)?a:b);
}

function navigate(g){
  // Hold a jump across gaps. Drop from floating ledges to catch sentries below.
  const {p,enemies}=g;
  if(p.floor<0)return g.last&JUMP?RIGHT|JUMP:0;
  if(enemies.some(e=>e.hp&&e.floor===p.floor&&e.x<p.x))return LEFT;
  const [x,y,w,floating]=levels[g.stage][p.floor];
  const below=floating&&enemies.some(e=>e.hp&&e.y>y&&e.x>=x&&e.x<x+w);
  return !below&&p.x>x+w-24?RIGHT|JUMP:RIGHT;
}

function command(g,plan){
  if(g.over)return REVIVE;
  if(g.offer){
    const id=plan.picks.split(' ').find(id=>g.offer.includes(id))??g.offer[0];
    return PICK[g.offer.indexOf(id)];
  }
  if(g.view==='overworld')return mapCommand(g,plan);
  if(g.wait)return 0;
  if(g.wager)return CHEST[chestChoice];
  // Vary arrival by a few frames so every kind of chest turns up.
  if(!g.battle)return g.time<(plan.delay||0)?0:navigate(g);
  return g.battle.phase==='choose'?fight(g,plan):0;
}

const foeName=g=>chestOf(g).name;
function run(g,plan,inspect){
  let frames=0,dealt=0,taken=0,kingTurns=0,fights=0,turns=0,quick=0;
  const chests=[];
  // Only the beginner gets back up, up to 10 times. The rest stop at their first death.
  while(!g.over||(plan.beginner&&g.over==='lost'&&g.deaths<10)){
    if(++frames>30000)throw Error('Unfinished '+plan.name+' '+JSON.stringify(g));
    if(g.offer&&g.view==='overworld'&&g.cleared===2)inspect?.(g);
    const k=command(g,plan);
    if(!validInput(k))throw Error('Invalid input '+k);
    const heroHP=g.hp,e=g.battle&&foe(g),enemyHP=e?.hp;
    if(e&&g.stage===2)kingTurns=g.battle.turn;
    if(g.wager&&chestForecast)chests.push({lair:g.stage,name:foeName(g),rating:chestForecast(g).rating});
    const chest=g.battle?.chest,turn=g.battle?.turn;
    tick(g,k);
    if(e&&!g.battle){
      if(chest)chests.at(-1).won=e.state==='open';
      else if(g.stage!==2){fights++;turns+=turn;quick+=turn<=2;}
    }
    if(e)dealt+=enemyHP-e.hp;
    taken+=Math.max(0,heroHP-g.hp);
  }
  const won=g.over==='won';
  return {won,firstTry:won&&!g.deaths,revives:g.deaths,chests,gold:g.gold,frames,dealt,taken,kingTurns,turns:turns/fights,quick:quick/fights,death:won?null:g.battle?foe(g).name+' / '+g.battle.intent.name:'Fall'};
}

const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
const mean=(rows,key,factor=1)=>rows.length?+(sum(rows,key)*factor/rows.length).toFixed(1):null;
function summary(rows){
  const wins=rows.filter(r=>r.won),deaths={};
  for(const {death} of rows)if(death)deaths[death]=(deaths[death]||0)+1;
  return {wins:wins.length,losses:rows.length-wins.length,pct:mean(rows,'won',100),firstTry:mean(rows,'firstTry',100),revives:mean(rows,'revives'),
    dealt:mean(rows,'dealt'),taken:mean(rows,'taken'),
    winSec:mean(wins,'frames',1/60),turns:mean(rows,'turns'),upTo2:mean(rows,'quick',100),kingTurns:mean(wins,'kingTurns'),
    oneTurn:wins.filter(r=>r.kingTurns===1).length,deaths:JSON.stringify(deaths)};
}

// Try every card from the same final offer. These branches never enter run totals.
const cards=Object.fromEntries(Object.keys(relics).map(id=>[id,[]]));
function compare(g,plan){
  const outcomes=PICK.map(k=>{
    const copy=structuredClone(g);
    tick(copy,k);
    return run(copy,plan);
  });
  outcomes.forEach((r,i)=>{
    const others=outcomes.filter(o=>o!==r);
    cards[g.offer[i]].push({winDelta:r.won-sum(others,'won')/2,
      fastest:r.won&&others.every(o=>!o.won||o.frames>r.frames),
      saves:r.won&&others.every(o=>!o.won)});
  });
}

const results={},all=[];
for(const plan of plans){
  const rows=[];
  for(let i=1;i<=count;i++){
    const seed=Math.imul(i,0x9e3779b9)>>>0;
    try{
      rows.push(run(create(seed),{...plan,delay:i%3},g=>compare(g,plan)));
    }catch(error){
      throw Error(plan.name+' failed on seed '+seed,{cause:error});
    }
  }
  all.push(...rows);
  results[plan.name]=summary(rows);
}
results.Total=summary(all);
console.log(count,'seeds per strategy');
console.table(results);
console.log('Final pick vs the two alternatives, win rate difference in percentage points');
console.table(Object.fromEntries(Object.entries(cards).map(([id,rows])=>[id,{
  offers:rows.length,delta:mean(rows,'winDelta',100),soleWin:sum(rows,'saves'),fastestWin:sum(rows,'fastest')
}])));

const fights=all.flatMap(r=>r.chests).filter(c=>c.won!==undefined);
if(fights.length){
  const table={};
  for(const {lair,name,rating,won} of fights)for(const key of ['Lair '+(lair+1)+' '+name,'Rated '+rating]){
    const row=table[key]??={fights:0,won:0};
    row.fights++;row.won+=won;
  }
  for(const row of Object.values(table))row.pct=+(100*row.won/row.fights).toFixed(1);
  console.log('Chest fights');
  console.table(table);
}
