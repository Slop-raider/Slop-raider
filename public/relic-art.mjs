import {Voxels,stamp} from './voxels.mjs';
import {blend,glint,ink,cream,gold,measure} from './pixels.mjs';
import {relics} from './relics.mjs';

const palette={
  w:'ffffed',c:'94ffff',b:'389ff5',B:'5751bd',p:'f987ff',v:'a159f2',V:'6330a6',
  y:'ffdc36',o:'ff9222',O:'bf4d1e',r:'ff3851',R:'ad2150',s:'ff8391',k:ink,
  g:'aeff52',G:'3dd273',t:'15817d',a:'fff49a'
};
const shapes={
  fang:[
    '.......wc....wc','......wcc...wcc','.....wccb..wccb','....wccb..wccb.',
    '...wccb..wccb..','..wccb..wccb...','y.wcb.y.wcb....','.ycb...ycb.....',
    '..yo..y.yo..y..','.o.oyy.o.oyy...','oy..o.oy..o....','y....oy........'
  ],
  tap:[
    '......cyc......','.....cywyc.....','......cyc......','...yyyyyyyyy...',
    '..yaayyooyyyo..','..yoooyyy.ooyy.','..oooyyyyo..yo.','.........ooooo.',
    '....c..........','...wc..........','..wccc.........','.wwccbb........',
    '.wccbbb........','..cbbb.........','...BB..........'
  ],
  bat:[
    'v.............v','vv....v.v....vv','pvv..vV.Vv..vvp','pvVvvvvvvvvvVvp',
    'vVVvwsrrrswvVVv','VVVvrrkkkrrvVVV','V.VVvrwwwrvVV.V','...V.vwrwv.V...',
    '......vVv......','.......r.......','......sr.......','......rR.......'
  ],
  echo:[
    '......yyy......','.....y...o.....','.....y...o.....','.....yaayo.....',
    '....yawyyyO....','...yawyyyyyO...','...yayyyyyyO...','p..yaayyyyoO..p',
    'v..oyyyyyooO..v','p..oyyyyyooO..p','..oyoooooooOO..','.yaaaaaaaaaayo.',
    '.ooooooooooooO.','......yyo......','......ooO......'
  ],
  star:[
    '.......c.......','......cwc......','......cwb......','.....cwwbb.....',
    '.....cwcpb.....','cccccwwcpbppppp','.bwcwwcpvvvppv.','..bcccpvVvvvb..',
    '...bccpvVvvv...','....bcpvvvV....','....bcppvvV....','...ccpp.vvvV...',
    '...cpv...vvV...','..cp......vvV..','..b.........V..'
  ],
  sauce:[
    '......rrr......','.....rsssr.....','.....rrrrR.....','.....yaaao.....',
    '.....srrrR.....','....wsrrrRR....','...wsrrrrrRR...','...srooyoorr...',
    '...royyyoyor...','...yooyowyoy...','...yoyawayoO...','...royyyyoOR...',
    '...srooooORR...','...srrrrrrRR...','....rRRRRRR....'
  ],
  mirror:[
    '......yyy......','...yyyawoyyy...','.yyawccccccoyy.','yaccbccwwwccboy',
    'ycbcccwwwcccbbo','yccbcwwwccbbbBo','ycccwwwccbbbBBo','yccwwwccbbbBBBo',
    '.ycwwccbbbBBBo.','.ywcccbbbBBBBo.','..yccbbbBBBBo..','...ycbbBBBBo...',
    '....ybbBBBo....','.....yyooo.....','.......o.......'
  ],
  drum:[
    '...ay......ay..','..yaay....yaay.','...oo.....oo...','....o....o.....',
    '.....o..o......','..yyyyyyyyyyy..','.yaawwwwwaaayo.','yaaaaaaaaaaaaao',
    'oyyyyyyyyyyyyoo','ryrrryrrryrrryR','rryryryryryryRR','rrryrrryrrryrrR',
    'rryRyryRyryRyrR','oyyyyyyyyyyyyoo','.ooooooooooooO.'
  ],
  heart:[
    '..gGG.....gGG..','.gwwwG...gwwGG.','gwwgggG.gwgggGG','gwgggggggggggGG',
    'gggggwwwwwggGGG','GggggwwwwwgGGGt','GggwwwwwwwwwGGt','.GgwwwwwwwwwGt.',
    '..GggwwwwwGGt..','...GGwwwwwGt...','....GGGGGGt....','.....GGGGt.....',
    '......GGt......','.......t.......'
  ],
  boots:[
    'gGGGGGG........','gggggGG........','.GGGGt..gGGGGGG','.GggGt..gggggGG',
    '.GggGt...GGGGt.','.GggGt...GggGt.','.GggGt...GggGt.','.ggggGww.GggGt.',
    '.gggGwkwGGggGt.','.GgggggggGgggGw','.ttttttttggggGw','.oyyyyyOGgggggg',
    '........GggGGGG','........ttttttt','........oyyyyyo'
  ],
  duck:[
    '........yyyy...','.......yawyyy..','.......yaykyy..','.......yyyyyooo',
    '.......yyyyoooo','y......oyyyyy..','yy.....oyyyy...','yayyyyyyyyyyy..',
    'yyyaaaayyyyyyy.','oyyyyyyoyyyyyy.','.oyooooyyyyyo..','..oyyyyyyyyo...',
    '...oooooooo....'
  ],
  pig:[
    '.....ayy.......','.....yyo.......','.....ooo...srr.','...sssssssssr..',
    '..swwRkkkRssrr.','.swssssssssrrr.','.wssssssssksrr.','rssssssssssssss',
    '.sssssssssssrkr','.rsssssssssrRRR','..rrssssssrrr..','...rRRrrrrRR...',
    '...rr....rr....','...RR....RR....'
  ]
};

const views=new Map();
export function relicIcon(a,id,x,y,scale=1){
  const key=id+scale,rows=shapes[id];
  if(!views.has(key)){
    const model=new Voxels();
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        const c=palette[row[i]];
        if(c)model.box(i,j,0,1,1,2,c);
      }
    });
    views.set(key,model.project(scale,{outline:scale>=2?2:1}));
  }
  stamp(a,views.get(key),x-7*scale,y-(rows.length-1)*scale/2);
}

const colors={Blade:'5aeaff',Magic:'d39aff',Guard:'69f5ad',Wild:'ffcd52',Curse:'ff7788'};
function card(a,ui,id,index,x,y,w,h,vertical,review,add){
  const r=relics[id],accent=colors[r.kind],cx=x+w/2,cy=y+h/2;
  const slot='pick'+index,on=!review&&(ui.slot??0)===index;
  const count=(ui.g.relics[id]||0)+(review?0:1);
  const title=r.name,lines=r.lines(count);
  const tag=review?'x'+count:count>1?'STACK x'+count:'NEW';
  const rim=on?gold:blend(accent,ink,.35);
  const body=blend('171837',accent,on?.15:.04);
  const top=blend(body,accent,.13);
  a.box(x-1,y+2,w+2,h+2,'070c20',5);
  a.box(x-1,y-1,w+2,h+2,ink,5);
  a.box(x,y,w,h,rim,4);
  a.box(x+2,y+2,w-4,h-4,body,3);
  a.box(x+3,y+3,w-6,vertical?86:h-6,top,2);
  if(on){
    a.rect(x+5,y,w-10,1,cream);
    for(const u of [x+3,x+w-5])for(const v of [y+3,y+h-5])a.rect(u,v,2,2,gold);
  }
  const bob=review?0:Math.round(Math.sin(ui.t*.08+index*2)*2);
  if(vertical){
    for(let i=3;i>0;i--)a.oval(cx,y+50,i*14,i*12,blend(top,accent,.26-.055*i));
    a.oval(cx,y+79,19,3,body);
    relicIcon(a,id,cx,y+50+bob,3);
    for(const d of [-1,1]){
      glint(a,cx+d*34,y+48+d*14-bob,2+bob*d,accent);
      glint(a,cx+d*46,y+48-d*12,1,cream);
    }
    a.text(r.kind,x+10,y+10,accent,1,'left',2);
    a.text(tag,x+w-10,y+10,count>1?gold:cream,1,'right');
    a.rect(x+6,y+88,w-12,1,rim);
    a.text(title,cx,y+98,cream,2);
    lines.forEach((s,i)=>a.text(s,cx,y+124+i*11,r.kind==='Curse'&&i?accent:cream));
    a.box(cx-40,y+h-25,80,18,on?gold:top,3);
    a.text((index+1)+'  PICK',cx,y+h-19,on?ink:accent,1,'center',2);
  }else{
    const tall=h>=80,ix=x+(tall?43:27);
    a.oval(ix,cy,tall?34:18,tall?34:18,blend(body,accent,.2));
    relicIcon(a,id,ix,cy+bob,tall?3:2);
    const tx=x+(tall?83:51);
    const rows=[];
    for(const line of lines){
      const merged=rows.at(-1)+' '+line;
      if(rows.length&&measure(merged)<=x+w-tx-10&&r.kind!=='Curse')rows[rows.length-1]=merged;
      else rows.push(line);
    }
    const spacing=tall?13:9;
    const ty=cy-Math.floor(((tall?24:11)+(rows.length-1)*spacing+7)/2);
    a.text((review?'':(index+1)+'  ')+title,tx,ty,accent,tall?2:1,'left',tall?1:2);
    a.text(tag,x+w-10,ty+(tall?4:0),count>1?gold:cream,1,'right');
    rows.forEach((s,i)=>a.text(s,tx,ty+(tall?24:11)+i*spacing,r.kind==='Curse'&&i?accent:cream,1,'left'));
  }
  if(!review)add(slot,(index+1)+'. '+title+', '+tag+'. '+lines.join(' '),[x,y,w,h]);
}
export function drawRelics(a,ui,add,smallButton,ornament){
  const {w,h}=a,cx=w/2,cy=h/2,{g}=ui;
  const review=ui.mode==='relics',page=ui.page||0;
  const owned=Object.keys(g.relics),pages=Math.ceil(owned.length/4);
  const ids=review?owned.slice(page*4,page*4+4):g.offer;
  const vertical=!review&&w>=454;
  const cw=vertical?Math.min(174,Math.floor((w-34)/3)):Math.min(w-20,360);
  const ch=vertical?186:Math.min(110,Math.floor((h-(h>=430?120:105))/(review?4:3)));
  const gap=vertical?9:h>=430?10:5;
  const groupH=vertical?ch:Math.max(1,ids.length)*(ch+gap)-gap;
  const top=Math.round(cy-groupH/2)+4;
  a.shade(0,0,w,h,.84);
  const label=review?'MY RELICS':g.view==='raid'?'LEVEL '+g.level:g.stage===3?'SKIRMISH WON':
    ui.toast?.endsWith('EARNED')?'LAIR SEALED  '+ui.toast:'LAIR SEALED';
  ornament(a,cx,top-39,label);
  const heading=review?'THIS RUN':ids.length?'CHOOSE A RELIC':'ROLLING RELICS';
  a.text(heading,cx,top-25,ink,2,'center',2);
  a.text(heading,cx,top-27,cream,2,'center',2);
  if(review&&!ids.length){
    a.text('NO RELICS YET',cx,cy-5,gold);
    a.text('LEVEL UP OR CLEAR A RAID TO CHOOSE ONE',cx,cy+10,cream);
  }
  ids.forEach((id,i)=>{
    const x=Math.floor(cx-cw/2)+(vertical?(i-1)*(cw+gap):0);
    card(a,ui,id,i,x,top+(vertical?0:i*(ch+gap)),cw,ch,vertical,review,add);
  });
  const y=top+groupH+11;
  if(review){
    if(pages>1){
      smallButton(a,ui,add,'prev','PREV',cx-99,y,82);
      smallButton(a,ui,add,'next','NEXT',cx+99,y,82);
    }
    smallButton(a,ui,add,'back',pages>1?'BACK '+(page+1)+'/'+pages:'BACK',cx,y,92);
  }else{
    a.text(ui.touch?'TAP ONE TO EQUIP':'1-3 PICK   ARROWS + ENTER',cx-57,y+8,cream);
    smallButton(a,ui,add,'relics',ui.touch?'MY RELICS':'RELICS I',cx+84,y,104);
  }
}
