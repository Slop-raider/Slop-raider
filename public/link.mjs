// The line to the server. Without one the same race runs right here, with computer racers only.
import {Room} from './room.mjs';
export class Link{
  constructor(hear,auth){this.hear=hear;this.auth=auth;this.doodle=null;this.room=null;this.wait=0;this.tries=0;this.joined=false;this.connect();}
  get open(){return this.ws?.readyState===1;}
  connect(){
    this.retry=Infinity;
    let ws;
    try{ws=this.ws=new WebSocket(new URL('/ws',location.href).href.replace(/^http/,'ws'));}catch{this.retry=performance.now()+4000;return;}
    ws.onopen=()=>{
      this.tries=0;
      ws.send(JSON.stringify({t:'hello',auth:this.auth()}));
      if(this.doodle&&!this.room)this.go(this.doodle);
    };
    ws.onmessage=e=>{
      if(ws!==this.ws)return;
      let m;
      try{m=JSON.parse(e.data);}catch{return;}
      // News of a race that we have just left.
      if(this.room&&(Array.isArray(m)||!['auth','reward','guest'].includes(m.t)))return;
      if(m.t==='race')this.joined=true;
      if(m.t==='idle'||m.t==='full'){this.doodle=null;this.joined=false;}
      this.hear(m);
    };
    ws.onclose=e=>{
      if(ws!==this.ws)return;
      this.ws=null;this.joined=false;
      if(e.code===4001){this.doodle=null;this.taken=true;return this.hear({t:'taken'});}
      this.retry=performance.now()+Math.min(20000,800*2**this.tries++);
      if(this.doodle&&!this.room)this.wait=performance.now()+2500;
    };
  }
  go(doodle){
    this.doodle=doodle;
    if(this.taken){this.taken=false;this.connect();}
    if(this.open){this.joined=true;this.ws.send(JSON.stringify({t:'go',d:doodle}));}
    else this.wait=performance.now()+2500;
  }
  leave(){
    if(this.room)this.alone();
    else if(this.open&&this.joined)this.ws.send(JSON.stringify({t:'leave'}));
    this.doodle=null;this.joined=false;
  }
  alone(){this.room.leave(this.guest);this.room=null;}
  send(m){
    if(this.room)this.room.hear(this.guest,m);
    else if(this.open)this.ws.send(JSON.stringify(m));
  }
  tick(now){
    if(!this.ws&&now>this.retry&&!this.taken)this.connect();
    if(this.doodle&&!this.room&&!this.joined&&now>this.wait){
      const hear=m=>{
        if(m.t==='idle'){this.doodle=null;this.room=null;}
        // The line is back: the next race is with everybody.
        if(m.t==='race'&&this.room instanceof Room&&this.open){this.alone();this.go(this.doodle);return;}
        this.hear(m);
      };
      this.guest={name:'YOU',send:hear,all:hear};
      const room=new Room({});
      this.room={}; // Whoever hears the first news knows that it comes from here.
      this.room=room.join(this.guest,this.doodle)?room:null;
    }
    this.room?.run(now);
  }
}
