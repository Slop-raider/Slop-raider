// Pictures of the game without a browser. Collect some with snap(page,folder,name), let
// tools/photo.py paint the worlds, and then: node tools/photo.mjs folder
import {readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {Canvas,png} from './canvas.mjs';

export function snap(page,folder,name){
  page.draw();
  const {world,canvas}=page,base=folder+'/'+name,{log,frame}=world.gl;
  writeFileSync(base+'.json',JSON.stringify({width:world.width,height:world.height,calls:[...log,...frame]}));
  writeFileSync(base+'.glass',Buffer.concat([Buffer.from(new Uint32Array([canvas.width,canvas.height]).buffer),Buffer.from(canvas.data)]));
}
if(process.argv[1]===import.meta.filename){
  const folder=process.argv[2];
  for(const file of readdirSync(folder).filter(f=>f.endsWith('.glass'))){
    const base=folder+'/'+file.slice(0,-6),glass=readFileSync(base+'.glass'),[w,h]=[0,4].map(i=>glass.readUInt32LE(i)),out=new Canvas(),{data}=(out.width=w,out.height=h,out);
    if(!existsSync(base+'.rgba'))throw Error('Run tools/photo.py first');
    const {width:W,height:H}=JSON.parse(readFileSync(base+'.json')),under=readFileSync(base+'.rgba');
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      // OpenGL starts at the bottom.
      const i=(y*w+x)*4,j=((H-1-Math.floor(y*H/h))*W+Math.floor(x*W/w))*4,a=glass[8+i+3]/255;
      for(let k=0;k<3;k++)data[i+k]=glass[8+i+k]*a+under[j+k]*(1-a);
      data[i+3]=255;
    }
    writeFileSync(base+'.png',png(out));
  }
}
