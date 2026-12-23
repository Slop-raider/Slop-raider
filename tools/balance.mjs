// Offline only. Run with node tools/balance.mjs [seed count] [public directory] [take|hit|leave].
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const count=Number(process.argv[2]??256);
if(!Number.isSafeInteger(count)||count<1)throw Error('Expected a positive seed count');
const dir=process.argv[3]??'public';
const rules=file=>import(pathToFileURL(resolve(dir,file)));
const {create,tick,validInput,LEFT,RIGHT,JUMP,ATTACK,DEFEND,NOVA,FIREBALL,HEAL,CONTINUE,
  OW_SELECT_BASE,OW_DESCEND,OW_BUILD,BUY,cost,canBuild,levels,foe,potency,strike,maxHP,
  intent,unavailable,CHEST,chestOf,chestForecast}=await rules('world.mjs');
const {tileIndex}=await rules('map.mjs');
const {PICK,relics}=await rules('relics.mjs');
const chestChoice=['take','hit','leave'].indexOf(process.argv[4]??'take');
if(chestChoice<0)throw Error('Expected take, hit or leave');

const forge=[0,3,1],village=[1,1,0],shrine=[0,1,2],tower=[1,3,3];
const sword={name:'Sword',moves:[ATTACK],build:[forge,village,tower],shop:[1,2,0],
  picks:'fang bat drum duck mirror heart boots sauce pig tap echo star'};
const plans=[
  sword,{...sword,name:'No spells',heal:false},
  {name:'Counter',counter:true,moves:[ATTACK],build:[village,forge,tower,[1,2,3]],shop:[2,0,1],
    picks:'mirror drum heart fang bat duck boots tap pig sauce echo star'},
  {name:'Spellblade',moves:[ATTACK,FIREBALL,NOVA],build:[forge,village,shrine,tower],shop:[1,0,2],
    picks:'drum fang tap echo bat sauce mirror duck star boots pig heart'},
  {name:'Magic',moves:[FIREBALL,NOVA],build:[shrine,[4,2,2],[5,3,2],forge],shop:[1,0,2],
    picks:'star echo sauce boots drum heart duck mirror pig fang tap bat'},
  {name:'First slot',moves:[ATTACK,FIREBALL,NOVA],build:[],shop:[0,1,2],picks:''}
];

function mapCommand(g,plan){
  const select=(x,y,key)=>g.ow.cx===x&&g.ow.cy===y?key:OW_SELECT_BASE+tileIndex(x,y);
  for(const [x,y,type] of plan.build){
    if(canBuild(g,x,y,type))return select(x,y,OW_BUILD[type]);
  }
  for(const i of plan.shop){
    if(g.stats[i]<5&&g.gold>=cost(g,i))return BUY[i];
  }
  const {x,y}=g.ow.lairs.find(l=>!l.sealed);
  return select(x,y,OW_DESCEND);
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
  if(g.offer){
    const id=plan.picks.split(' ').find(id=>g.offer.includes(id))??g.offer[0];
    return PICK[g.offer.indexOf(id)];
  }
  if(g.view==='overworld')return mapCommand(g,plan);
  if(g.wait)return 0;
  if(g.wager)return CHEST[chestChoice];
  // Vary arrival by a few frames so every kind of chest turns up.
  if(!g.battle)return g.time<(plan.delay||0)?0:navigate(g);
  if(['victory','escape'].includes(g.battle.phase))return CONTINUE;
  return g.battle.phase==='choose'?fight(g,plan):0;
}

const foeName=g=>chestOf(g).name;
function run(g,plan,inspect){
  let frames=0,dealt=0,taken=0,kingTurns=0;
  const chests=[];
  while(!g.over){
    if(++frames>30000)throw Error('Unfinished '+plan.name+' '+JSON.stringify(g));
    if(g.offer&&g.view==='overworld'&&g.cleared===2)inspect?.(g);
    const k=command(g,plan);
    if(!validInput(k))throw Error('Invalid input '+k);
    const heroHP=g.hp,e=g.battle&&foe(g),enemyHP=e?.hp;
    if(e&&g.stage===2)kingTurns=g.battle.turn;
    if(g.wager&&chestForecast)chests.push({lair:g.stage,name:foeName(g),rating:chestForecast(g).rating});
    tick(g,k);
    if(e&&g.battle?.chest&&['victory','escape'].includes(g.battle.phase))chests.at(-1).won=g.battle.phase==='victory';
    if(e)dealt+=enemyHP-e.hp;
    taken+=Math.max(0,heroHP-g.hp);
  }
  const won=g.over==='won';
  return {won,chests,gold:g.gold,frames,dealt,taken,kingTurns,death:won?null:g.battle?foe(g).name+' / '+g.battle.intent.name:'Fall'};
}

const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
const mean=(rows,key,factor=1)=>rows.length?+(sum(rows,key)*factor/rows.length).toFixed(1):null;
function summary(rows){
  const wins=rows.filter(r=>r.won),deaths={};
  for(const {death} of rows)if(death)deaths[death]=(deaths[death]||0)+1;
  return {wins:wins.length,losses:rows.length-wins.length,pct:mean(rows,'won',100),
    dealt:mean(rows,'dealt'),taken:mean(rows,'taken'),
    winSec:mean(wins,'frames',1/60),king:rows.filter(r=>r.kingTurns).length,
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
