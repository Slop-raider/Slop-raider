// The words on the tiles, for messages in a bottle. A bottle only holds their numbers, and bottles outlive a new version
// of the game: a word that moves to another place in its list would change what somebody once wrote.
// The kind says what goes together. n: a thing, t: so many of something, v: something to do.
export const STARTS=[['n','Never trust'],['t','I was king for'],['v','Dear stranger,'],['n','Beware of'],['n','I was defeated by'],['n','I still dream of'],
  ['v','Before breakfast,'],['t','I will be back in'],['n','Today I hugged'],['n','I am secretly'],['v','If you are sad,'],['n','Always wave at'],
  ['t','My ducks cried for'],['n','I left you'],['v','When in doubt,'],['t','I was very brave for'],['n','Somewhere there is'],['v','Next time,'],['n','My best friend is'],['t','I hid for']];
export const MIDDLES=[['n','a quiet'],['t','eleven'],['v','please hug'],['n','a very small'],['n','a suspicious'],['n','the royal'],['n','one lonely'],['n','a slightly damp'],['n','a dancing'],['n','a sleepy'],
  ['t','almost two'],['t','three whole'],['t','a million'],['t','exactly nine'],['t','about forty'],['t','zero'],
  ['v','be nice to'],['v','say hello to'],['v','do not wake'],['v','dance with'],['v','share your hat with'],['v','sing for'],['v','wave at']];
export const ENDS=[['n','teapot.'],['t','seconds.'],['v','my ducks.'],['n','duckling.'],['n','potato.'],['n','crab.'],['n','slime.'],['n','sock.'],['n','cannon.'],['n','raccoon.'],['n','cloud.'],['n','king.'],
  ['t','naps.'],['t','puddles.'],['t','sandwiches.'],['t','heartbeats.'],['t','sunsets.'],['t','loops.'],
  ['v','the moon.'],['v','the Slop King.'],['v','everybody.'],['v','the next crab.'],['v','the volcano.'],['v','your rival.'],['v','yourself.'],['v','the sea.']];
export const TILES=[STARTS,MIDDLES,ENDS];
export const PEN=8; // Tiles to choose from at a time.
export const STAMPS=['heart','laugh','tear'];

const fits=(list,i,kind)=>Number.isInteger(i)&&!!list[i]&&(kind===undefined||list[i][0]===kind);
// Three numbers that make a sentence.
export function proper(w){
  if(!Array.isArray(w)||w.length!==3||!fits(STARTS,w[0]))return false;
  const kind=STARTS[w[0]][0];
  return fits(MIDDLES,w[1],kind)&&fits(ENDS,w[2],kind);
}
export const words=w=>w.map((i,n)=>TILES[n][i][1]);
export const sentence=w=>words(w).join(' ');
// A handful of tiles for the next word, after the ones chosen so far.
export function handful(chosen,random=Math.random){
  const list=TILES[chosen.length],kind=chosen.length?STARTS[chosen[0]][0]:undefined,all=[];
  list.forEach((tile,i)=>{if(!kind||tile[0]===kind)all.push(i);});
  for(let i=all.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
  return all.slice(0,PEN);
}
const NUMBERS=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'],spell=n=>NUMBERS[n]||String(n);
// What the ducklings have to say about everything that has happened to my bottles since last time.
export function tidings({found,stamps:[hearts,laughs,tears]},many=false){
  if(!found)return [];
  const lines=['Your bottle'+(many?'s were':' was')+' found '+(found===1?'once':found===2?'twice':found+' times')+'.'];
  let people=true;
  for(const [n,verb] of [[hearts,'loved it'],[laughs,'laughed'],[tears,'cried a bit']]){
    if(!n)continue;
    lines.push(spell(n)+(people&&n>1?' people':people?' person':'')+' '+verb+'.');
    people=false;
  }
  return lines;
}
