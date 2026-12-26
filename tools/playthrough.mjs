// Whole rounds through the real client and real rooms, from the title to the top 3.
import assert from 'node:assert/strict';
import {open} from './browser.mjs';
import {dice} from './crowd.mjs';
import {pilot} from '../public/pilot.mjs';
import {heading,RELIC} from '../public/world.mjs';

const inside=page=>{
  const {width,height}=page.canvas;
  for(const {id,area:[x,y,w,h]} of page.view.buttons){
    assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,id+' is off a '+width+'x'+height+' screen');
  }
};
export async function playthrough(t,[width,height],seed){
  const random=dice(seed),page=await open({touch:true,width,height,random});
  t.after(page.close);
  const {ui,view}=page;
  inside(page);
  page.click('start');await page.settle();page.draw(10);inside(page);
  for(let i=0;i<400&&ui.mode==='wait';i++)await page.pass(1);
  assert.equal(ui.mode,'play');
  const steer=pilot({pace:9,random}),seen=new Set();
  await page.pass(14000,n=>{
    if(ui.mode!=='play')return false;
    const [x,y]=heading[steer(ui.g)],[a,b]=view.screen(ui.g.p.x,ui.g.p.y),k=innerWidth/page.canvas.width;
    page.pointer('pointermove',(a+x*view.scale*3)*k,(b+y*view.scale*2.4)*k,'mouse');
    // Look closely now and then, and whenever something new shows up.
    const news=[...Object.keys(ui.g.p.powers),ui.g.king&&'king',ui.g.moon&&'moon',ui.g.p.bit&&'bit',ui.g.p.hits&&'hit',
      ui.g.things.some(t=>t.kind===RELIC)&&'relic'].filter(Boolean).find(x=>!seen.has(x));
    if(news)seen.add(news);
    if(news||n%1500===0){page.draw();inside(page);}
  });
  assert.equal(ui.mode,'over');
  page.draw(5);
  page.skip(170);page.draw();inside(page);
  assert.ok(page.buttons.has('again')&&page.buttons.has('invite'));
  assert.match(page.status.textContent,/ate the moon.*metres.*Top 3.*coins/);
  assert.ok(seen.has('relic')&&seen.has('moon')&&seen.has('king'));
  assert.ok(Number(page.store.get('slopraider_size_v1'))>9);
  assert.match(ui.reward,/VOTE/);
  // And straight into the next one.
  await page.join('again');
  assert.equal(ui.mode,'play');
  assert.ok(ui.round&&ui.g.time<60);
}
