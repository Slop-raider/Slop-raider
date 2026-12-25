// Whole runs through the real client, from the title to the record.
import assert from 'node:assert/strict';
import {open} from './browser.mjs';
import {pilot} from '../public/pilot.mjs';
import {heading,RELIC} from '../public/world.mjs';

const inside=page=>{
  const {width,height}=page.canvas;
  for(const {id,area:[x,y,w,h]} of page.view.buttons){
    assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,id+' is off a '+width+'x'+height+' screen');
  }
};
export async function playthrough(t,shapes,seed){
  const page=await open({touch:true,respond:path=>path==='./api/start'?
    Response.json({auth:{player_id:'1',name:'P',token:'n'},progress:{},key:'k',seed:seed++}):undefined});
  t.after(page.close);
  const {ui,view,sent}=page;
  let wins=0;
  for(let i=0;i<shapes.length;i++){
    [globalThis.innerWidth,globalThis.innerHeight]=shapes[i];
    page.win.dispatchEvent(new Event('resize'));
    page.draw();inside(page);
    page.click(i?'again':'start');await page.settle();page.draw();
    assert.equal(ui.mode,'play');
    const steer=pilot({pace:9}),from=sent.length,seen=new Set();
    for(let n=0;n<14000&&ui.mode==='play';n++){
      const [x,y]=heading[steer(ui.g)],[a,b]=view.screen(ui.g.p.x,ui.g.p.y),k=innerWidth/page.canvas.width;
      page.pointer('pointermove',(a+x*view.scale*3)*k,(b+y*view.scale*2.4)*k,'mouse');
      page.skip(1);
      // Look closely now and then, and whenever something new shows up.
      const news=[...Object.keys(ui.g.powers),ui.g.king&&'king',ui.g.moon&&'moon',ui.g.things.some(t=>t.kind===RELIC)&&'relic'].filter(Boolean).find(x=>!seen.has(x));
      if(news)seen.add(news);
      if(news||n%1500===0){page.draw();inside(page);}
      if(n%240===0)await page.settle();
    }
    assert.equal(ui.mode,'over');
    await page.settle();
    assert.equal(sent.slice(from).filter(s=>s.path==='./api/input').reduce((n,s)=>n+s.data.inputs.length,0),ui.g.time);
    page.skip(170);page.draw();inside(page);
    assert.ok(page.buttons.has('again'));
    assert.match(page.status.textContent,/moon.*metres.*coins/);
    if(ui.g.over==='moon')wins++;
    assert.ok(seen.has('relic')&&seen.has('moon'));
  }
  assert.ok(wins>0);
  assert.ok(Number(page.store.get('slopraider_size_v1'))>9);
}
