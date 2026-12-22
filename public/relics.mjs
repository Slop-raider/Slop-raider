// Only the slot is an input. Both simulations draw from the same run seed.
export const PICK=[8300,8301,8302];
export const relics={
  fang:{name:'Twin Fang',kind:'Blade',lines:n=>['Attack lands +'+n,'full sword '+(n===1?'hit':'hits')+'.']},
  tap:{name:'Mana Tap',kind:'Blade',lines:n=>['Sword hits deal','+'+n+' per 4 MP held,','then give '+5*n+' MP.']},
  bat:{name:'Blood Bat',kind:'Blade',lines:n=>['Each sword hit','heals '+8*n+' HP.']},
  echo:{name:'Echo Bell',kind:'Magic',lines:n=>['Damage spells hit',n+' extra '+(n===1?'time':'times'),'at 50% base power.']},
  star:{name:'Glass Star',kind:'Curse',lines:n=>['+'+80*n+'% base spell DMG.','Take +'+25*n+'% damage','from enemy hits.']},
  sauce:{name:'Hot Sauce',kind:'Curse',lines:n=>['+'+50*n+'% all damage.','Enemy hits deal','+'+10*n+' damage too.']},
  mirror:{name:'Mirror Mail',kind:'Guard',lines:n=>['Defend strikes first',n+(n===1?' time':' times')+' for the','incoming damage.']},
  drum:{name:'War Drum',kind:'Guard',lines:n=>['Each Defend adds','+'+100*n+'% to your next','Attack or spell hit.']},
  heart:{name:'Slop Heart',kind:'Guard',lines:n=>['+'+40*n+' max HP.','Gain 40 HP per pick.']},
  boots:{name:'Frog Boots',kind:'Wild',lines:n=>['+'+n+' midair '+(n===1?'jump.':'jumps.'),'+'+35*n+'% damage','on turn one.']},
  duck:{name:'Rubber Duck',kind:'Wild',lines:n=>['Each hit launches',n+(n===1?' duck':' ducks')+' for','+'+12*n+' total damage.']},
  pig:{name:'Piggy Bank',kind:'Wild',lines:n=>['+'+8*n+' damage per hit,','+'+n+' per 10 gold held.','Max +'+25*n+' per hit.']}
};
export function rollRelics(g){
  // If the player clears a fight before auth finishes, hold the choice
  // until the server seed (or the offline fallback) is available.
  g.offer=[];
  if(g.seed===null)return;
  const draw=n=>{
    g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;
    return Math.floor(g.seed*n/4294967296);
  };
  const pool=Object.keys(relics);
  while(g.offer.length<3){
    g.offer.push(pool.splice(draw(pool.length),1)[0]);
  }
}
