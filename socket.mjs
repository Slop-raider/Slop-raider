// The server's end of a WebSocket: just enough of RFC 6455 for short text messages.
import {createHash} from 'node:crypto';

// The bytes of one whole message, which may go to many lines.
export function frame(code,body){
  const n=body.length,head=n<126?Buffer.from([128|code,n]):n<65536?Buffer.from([128|code,126,n>>8,n&255]):Buffer.alloc(10);
  if(n>=65536){head[0]=128|code;head[1]=127;head.writeBigUInt64BE(BigInt(n),2);}
  return Buffer.concat([head,body]);
}
export class Socket{
  parts=[];size=0;closed=false;heard=Date.now();held=Buffer.alloc(0);
  // most: the biggest message anyone may send, in bytes.
  constructor(stream,{onmessage,onclose,most=8192}){
    Object.assign(this,{stream,onmessage,onclose,most});
    stream.setNoDelay?.(true);
    stream.setTimeout?.(0);
    stream.on('data',data=>{try{this.read(data);}catch(err){console.warn('Socket failed:',err.message);this.close(1002);}});
    for(const type of ['close','end','error'])stream.on(type,()=>this.end());
  }
  end(){
    if(this.closed)return;
    this.closed=true;
    this.stream.destroy();
    try{this.onclose?.();}catch(err){console.error('Close handler failed:',err);}
  }
  push(bytes){if(!this.closed&&this.stream.writable)this.stream.write(bytes);}
  frame(code,body){this.push(frame(code,body));}
  send(message){this.frame(1,Buffer.from(JSON.stringify(message)));}
  ping(){this.frame(9,Buffer.alloc(0));}
  backlog(){return this.stream.writableLength||0;}
  close(code=1000){
    this.frame(8,Buffer.from([code>>8,code&255]));
    this.end();
  }
  read(data){
    this.heard=Date.now();
    this.held=this.held.length?Buffer.concat([this.held,data]):data;
    while(!this.closed){
      const b=this.held;
      if(b.length<2)return;
      const code=b[0]&15,last=b[0]&128;
      let n=b[1]&127,at=2;
      if(b[0]&112||!(b[1]&128))return this.close(1002);
      if(n===126){if(b.length<4)return;n=b.readUInt16BE(2);at=4;}
      else if(n===127)return this.close(1009);
      if(n+this.size>this.most)return this.close(1009);
      if(b.length<at+4+n)return;
      const mask=b.subarray(at,at+4),body=Buffer.from(b.subarray(at+4,at+4+n));
      for(let i=0;i<n;i++)body[i]^=mask[i&3];
      this.held=b.subarray(at+4+n);
      if(code===8)return this.close();
      if(code===9){this.frame(10,body);continue;}
      if(code===10)continue;
      if(code!==0&&code!==1||(code===0)!==this.parts.length>0)return this.close(1003);
      this.parts.push(body);this.size+=n;
      if(!last)continue;
      const text=Buffer.concat(this.parts).toString();
      this.parts=[];this.size=0;
      let message;
      try{message=JSON.parse(text);}catch{return this.close(1007);}
      try{this.onmessage(message);}catch(err){console.error('Message failed:',err);}
    }
  }
}
// Answers an upgrade request. Returns nothing if it isn't a proper one.
export function accept(req,stream,options){
  const key=req.headers['sec-websocket-key'];
  if(req.method!=='GET'||!/websocket/i.test(req.headers.upgrade||'')||!key||req.headers['sec-websocket-version']!=='13'){
    stream.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    return;
  }
  const answer=createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  stream.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+answer+'\r\n\r\n');
  return new Socket(stream,options);
}
