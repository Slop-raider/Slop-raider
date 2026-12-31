// Motor, rail joints, brakes and the arrival bell.
export class Sound {
  constructor(){
    try{this.muted=localStorage.getItem('ink_mute')==='yes'}catch{}
  }
  enable(){
    if(this.muted)return;
    try{
      this.ctx??=new AudioContext();
      this.ctx.resume().catch(()=>{});
      if(!this.motor){
        const c=this.ctx;
        this.vol=c.createGain();this.vol.gain.value=0;this.vol.connect(c.destination);
        this.motor=c.createOscillator();this.motor.type='sawtooth';this.motor.frequency.value=109;
        this.motor.connect(this.vol);this.motor.start();
      }
    }catch{this.muted=true}
  }
  toggle(){
    this.muted=!this.muted;
    try{localStorage.setItem('ink_mute',this.muted?'yes':'no')}catch{}
    if(this.muted)this.ctx?.suspend().catch(()=>{});
    else{this.enable();this.bell()}
  }
  buzz(down){
    if(this.vol)this.vol.gain.setTargetAtTime(down?.047:0,this.ctx.currentTime,.009)
  }
  hit(hz,end,duration,volume,type='sine',delay=0){
    const c=this.ctx;
    if(this.muted||!c)return;
    const o=c.createOscillator(),v=c.createGain(),at=c.currentTime+delay;
    o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+duration);
    v.gain.setValueAtTime(volume,at);v.gain.exponentialRampToValueAtTime(.0001,at+duration);
    o.connect(v);v.connect(c.destination);o.start(at);o.stop(at+duration+.01);
  }
  bell(){for(const f of [884,1310,2053])this.hit(f,f*.99,.88,.065)}
  warn(){for(let i=0;i<5;i++)this.hit(310+i*65,58,.135,.14,'square',i*.11)}
  bump(type){
    if(type==='brake'||type==='curve')this.hit(1190,725,1.1,.08,'sawtooth');
    if(type==='tunnel')this.hit(112,38,2.9,.18,'triangle');
    this.hit(156,31,.49,.32,'triangle');
  }
  rail(){this.hit(120,40,.23,.09,'triangle');this.hit(92,30,.2,.08,'triangle',.13)}
}
