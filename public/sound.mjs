// All sounds are made on the spot. Nothing happens before the first touch.
export class Sound{
  constructor(on){this.on=on;this.last={};}
  wake(){
    if(!this.on)return;
    try{
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!this.ctx&&Audio){
        this.ctx=new Audio();this.out=this.ctx.createGain();this.out.gain.value=.32;this.out.connect(this.ctx.destination);
        const n=this.ctx.sampleRate,b=this.noise=this.ctx.createBuffer(1,n,n),d=b.getChannelData(0);
        for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      }
      if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{this.ctx=null;}
  }
  set(on){this.on=on;if(on)this.wake();else if(this.ctx)this.ctx.suspend().catch(()=>{});}
  tone(from,to,long,{type='triangle',loud=.5,wait=0}={}){
    const c=this.ctx;
    if(!c||!this.on||c.state!=='running')return;
    const t=c.currentTime+wait,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+long);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(loud,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+long);
    o.connect(g);g.connect(this.out);o.start(t);o.stop(t+long+.02);
  }
  hiss(pitch,long,{loud=.4,wait=0,q=1}={}){
    const c=this.ctx;
    if(!c||!this.on||c.state!=='running')return;
    const t=c.currentTime+wait,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    s.buffer=this.noise;f.type='bandpass';f.frequency.value=pitch;f.Q.value=q;
    g.gain.setValueAtTime(loud,t);g.gain.exponentialRampToValueAtTime(.001,t+long);
    s.connect(f);f.connect(g);g.connect(this.out);s.start(t,Math.random()*.5);s.stop(t+long+.02);
  }
  // The same sound not too often.
  play(what,k=0){
    const now=performance.now(),gap={scratch:55,step:90,splash:160,thud:120}[what]||0;
    if(now-(this.last[what]||-1e9)<gap)return;
    this.last[what]=now;
    ({
      scratch:()=>this.hiss(2600+k*1500,.07,{loud:.16,q:2}),
      eyes:()=>{this.tone(300,900,.12);this.tone(500,1300,.14,{wait:.11});},
      pop:()=>{this.tone(260,760,.1,{loud:.6});this.hiss(1800,.06,{loud:.2});},
      step:()=>this.tone(120+k*50,70,.06,{loud:.16}),
      thud:()=>{this.tone(130,45,.16,{loud:.3+k*.4});this.hiss(300,.1,{loud:.2*k+.05});},
      boing:()=>{this.tone(180,720,.28,{type:'sawtooth',loud:.25});this.tone(200,900,.3,{loud:.4});},
      splash:()=>this.hiss(900,.3,{loud:.3,q:.6}),
      tick:()=>this.tone(520,500,.12,{type:'square',loud:.2}),
      go:()=>{this.tone(1040,1040,.4,{type:'square',loud:.22});this.tone(1560,1560,.4,{loud:.3});},
      click:()=>this.tone(700,420,.06,{loud:.35}),
      plane:()=>this.hiss(700,1.2,{loud:.25,q:.8}),
      home:()=>[523,659,784,1047].forEach((f,i)=>this.tone(f,f,.22,{type:'square',loud:.16,wait:i*.1})),
      win:()=>[523,523,523,698,880,1047,1397].forEach((f,i)=>this.tone(f,f,i>5?.6:.18,{type:'square',loud:.18,wait:i*.12})),
      hill:()=>[392,523,659].forEach((f,i)=>this.tone(f,f*1.05,.16,{wait:i*.07})),
      reward:()=>[880,1109,1319,1760].forEach((f,i)=>this.tone(f,f,.3,{wait:.5+i*.09,loud:.35}))
    })[what]?.();
  }
}
