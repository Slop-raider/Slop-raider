// Test transport for environments that don't allow binding a port.
// Drive the server's request/upgrade listeners and exchange actual WebSocket frames.
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { frame } from '../socket.mjs';
import { randomBytes } from 'node:crypto';

export function loopback(platform) {
  let server, revision = 0;
  let shutdown;
  const streams = new Set();
  const base = 'http://127.0.0.1:8092';
  async function start() {
    const listen = http.Server.prototype.listen;
    http.Server.prototype.listen = function(port,host,ready) {
      this.address = () => ({port,address:host});
      server = this;
      ready();
    };
    try {
      await import('../server.mjs?test=' + revision++);
      shutdown = process.listeners('SIGTERM').at(-1);
    } finally { http.Server.prototype.listen = listen; }
  }
  function stop() {
    for (const stream of streams) stream.destroy();
    const exit = process.exit;
    process.exit = () => {};
    try { shutdown(); } finally { process.exit = exit; }
    server = null;
  }
  globalThis.fetch = async (url, opts={}) => {
    if (!url.startsWith(base)) return platform(url,opts);
    return new Promise(resolve => {
      const req = { url: url.slice(base.length), method: opts.method || 'GET',
        headers: Object.fromEntries(new Headers(opts.headers)), setEncoding(){},
        async *[Symbol.asyncIterator]() { if(opts.body) yield opts.body; } };
      const headers = {};
      const res = {
        setHeader(k,v){headers[k]=v;},
        writeHead(status,h){this.status=status;Object.assign(headers,h);},
        end(body){resolve(new Response(body, { status:this.status,headers }));}
      };
      server.emit('request',req,res);
    });
  };
  globalThis.WebSocket = class {
    readyState = 0;
    constructor(url) {
      const ws=this,stream=this.stream=new EventEmitter();
      stream.writable = true;
      stream.writableLength = 0;
      streams.add(stream);
      let code = 1000;
      stream.destroy = () => {
        if(!stream.writable)return;
        stream.writable=false;
        streams.delete(stream);
        ws.readyState=3;
        stream.emit('close');
        queueMicrotask(()=>ws.onclose?.({code}));
      };
      stream.write = bytes => {
        if(typeof bytes==='string'){
          if(!bytes.startsWith('HTTP/1.1 101')) throw Error(bytes);
          ws.readyState=1;
          queueMicrotask(()=>ws.onopen?.());
        } else {
          const data=bytes.subarray(bytes[1]<126?2:bytes[1]===126?4:10);
          if(bytes[0]===136)code=data.readUInt16BE();
          else if(bytes[0]===129)queueMicrotask(()=>ws.onmessage?.({data:data.toString()}));
        }
      };
      queueMicrotask(()=>server.emit('upgrade',{method:'GET',url:new URL(url).pathname,headers:{
        upgrade:'websocket','sec-websocket-key':randomBytes(16).toString('base64'),'sec-websocket-version':'13'
      }},stream));
    }
    send(text){
      const body=Buffer.from(text), mask=randomBytes(4), head=frame(1,body).subarray(0,body.length<126?2:4);
      head[1]|=128;
      for(let i=0;i<body.length;i++)body[i]^=mask[i%4];
      queueMicrotask(()=>this.stream.emit('data',Buffer.concat([head,mask,body])));
    }
    close(){this.stream.destroy();}
  };
  return {start,stop,base};
}
