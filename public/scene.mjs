// Draws voxel models in 3D with WebGL 2. It knows nothing about the game: put() things in
// for one frame, then draw(). Everything is counted in the size of whoever looks, so that a
// coin-sized blob and a giant see equally well.
import {rgb} from './voxels.mjs';

// --- From blocks to triangles ---
// Per face: its normal, and its four corners in order.
const faces=[
  [[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,1,0],[0,0,0],[0,0,1],[0,1,1]]],
  [[0,1,0],[[1,1,0],[0,1,0],[0,1,1],[1,1,1]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
  [[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,1,0],[1,1,0],[1,0,0],[0,0,0]]]
];
const QUADS=16383; // As many as 16 bits can point at.
export function mesh(v){
  const bytes=[];
  let quads=0;
  // Which way is out at a corner of the grid? Outlines grow that way.
  const out=(x,y,z)=>{
    const sum=[0,0,0];
    for(let i=0;i<8;i++){
      const a=i&1,b=i>>1&1,c=i>>2;
      if(v.get(x-a,y-b,z-c)){sum[0]+=a?1:-1;sum[1]+=b?1:-1;sum[2]+=c?1:-1;}
    }
    return sum.reduce((n,s,i)=>n+(Math.sign(s)+1)*3**i,0);
  };
  for(let z=0;z<v.h;z++)for(let y=0;y<v.d;y++)for(let x=0;x<v.w;x++){
    const c=v.get(x,y,z);
    if(!c)continue;
    const col=rgb(c);
    faces.forEach(([[nx,ny,nz],corners],f)=>{
      // Nobody ever sees the bottom.
      if(v.get(x+nx,y+ny,z+nz)||f===5&&!z&&v.h>1||quads>=QUADS)return;
      quads++;
      for(const [a,b,k] of corners){
        // Corners between other blocks are darker.
        const u=nx?[0,2*b-1,0]:[2*a-1,0,0],w=nz?[0,2*b-1,0]:[0,0,2*k-1],at=(p,q,r)=>v.get(x+nx+p,y+ny+q,z+nz+r)?1:0;
        const s=at(...u),t=at(...w),both=at(u[0]+w[0],u[1]+w[1],u[2]+w[2]);
        bytes.push(x+a,y+b,z+k,f|(s&&t?3:s+t+both)<<3,...col,out(x+a,y+b,z+k));
      }
    });
  }
  return {data:new Uint8Array(bytes),count:quads*6};
}

const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in uvec4 a;
layout(location=1) in uvec4 b;
layout(location=2) in vec3 mx;
layout(location=3) in vec3 my;
layout(location=4) in vec3 mz;
layout(location=5) in vec3 at;
layout(location=6) in vec4 tint;
layout(location=7) in vec4 more; // outline in pixels, most haze, opacity (below 0: a soap bubble), glow
uniform mat4 view;
uniform vec3 forward;
uniform vec3 sun;
uniform vec3 haze;
uniform vec2 range;
uniform float pixel;
out vec4 color;
const vec3 normals[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){
  mat3 m=mat3(mx,my,mz);
  vec3 p=m*vec3(a.xyz)+at;
  uint c=b.w;
  vec3 corner=vec3(float(c%3u),float(c/3u%3u),float(c/9u))-1.0;
  vec3 away=m*corner;
  away/=max(length(away),1e-6);
  if(more.x>0.0)p+=away*more.x*pixel*max(dot(p,forward),0.05);
  vec3 n=normalize(m*normals[a.w&7u]);
  float light=0.73+0.36*max(dot(n,sun),0.0)+0.08*n.z;
  light*=1.0-0.13*float(a.w>>3u);
  vec3 col=mix(vec3(b.xyz)/255.0,tint.rgb,tint.a)*mix(light,1.0,more.w);
  float far=clamp((length(p.xy)-range.x)/(range.y-range.x),0.0,1.0);
  col=mix(col,haze,min(far*far*(3.0-2.0*far),more.y));
  float solid=more.z;
  if(solid<0.0){
    float rim=1.0-abs(dot(away,normalize(p)));
    solid=-solid*(0.12+0.88*rim*rim);
    col=mix(tint.rgb,vec3(1.0),rim*0.4);
  }
  color=vec4(col,solid);
  gl_Position=view*vec4(p,1.0);
}`;
const paint=`#version 300 es
precision mediump float;
in vec4 color;
out vec4 result;
void main(){result=color;}`;
const full=`#version 300 es
precision highp float;
out vec2 spot;
void main(){
  spot=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);
  gl_Position=vec4(spot,0.0,1.0);
}`;
// The land and the sky, both without any triangles of their own.
const world=`#version 300 es
precision highp float;
precision highp int;
in vec2 spot;
out vec4 result;
uniform vec3 forward,right,up;
uniform vec2 lens;
uniform vec3 eye;    // x and y in the world, height in slop radii
uniform vec4 scale;  // slop radius, block size, how far into the next size, time
uniform vec2 range;
uniform float seed;
uniform float pixel;
uniform vec3 land[6];
uniform vec3 haze,zenith,cloud;
float hash(ivec2 p,int s){
  uint h=uint(p.x+371)*0x9e3779b1u^uint(p.y+91)*0xc2b2ae35u^uint(s+17)*0x27d4eb2fu;
  h=(h^h>>15u)*0x85ebca6bu;
  h=(h^h>>13u)*0xc2b2ae35u;
  return float((h^h>>16u)>>8u)/16777216.0;
}
float field(vec2 p,int s){
  vec2 f=floor(p),u=p-f;
  ivec2 i=ivec2(f);
  u=u*u*(3.0-2.0*u);
  return mix(mix(hash(i,s),hash(i+ivec2(1,0),s),u.x),mix(hash(i+ivec2(0,1),s),hash(i+ivec2(1,1),s),u.x),u.y);
}
// Land has detail at every scale, but never finer than a few blocks.
vec3 ground(vec2 w,float cell,float blur){
  vec2 q=floor(w/cell),mid=(q+0.5)*cell;
  float sum=0.0,weight=0.0;
  float waves[5]=float[5](9.0,34.0,120.0,420.0,1500.0);
  for(int i=0;i<5;i++){
    float k=clamp((waves[i]/cell-4.0)/6.0,0.0,1.0)*clamp(60.0*cell/waves[i],0.0,1.0);
    if(k>0.0){sum+=k*(field(mid/waves[i],int(seed)+i)-0.5);weight+=k*k;}
  }
  float h=sum/sqrt(max(weight,1e-4));
  int kind=h<-0.21?0:h<-0.03?1:h<0.17?2:3;
  vec3 c=land[kind];
  float luck=hash(ivec2(q),int(log2(cell)*2.0)+40),near=clamp(1.5-blur/cell*2.5,0.0,1.0);
  c*=1.0+(luck-0.5)*0.15*near;
  vec2 f=w/cell-q;
  // Every block has a lit edge and a dark one.
  float dark=step(0.94,max(f.x,f.y)),lit=step(max(1.0-f.x,1.0-f.y),1.0)*step(0.94,max(1.0-f.x,1.0-f.y));
  return c*(1.0+near*(0.045*lit-0.05*dark));
}
void main(){
  vec3 d=normalize(forward+right*spot.x*lens.x+up*spot.y*lens.y);
  vec3 c;
  if(d.z<-0.0005){
    float t=eye.z/-d.z;
    vec2 rel=d.xy*t;
    vec2 w=eye.xy+rel*scale.x;
    float blur=t*pixel*scale.x/sqrt(max(-d.z,0.02));
    float cell=scale.y;
    c=ground(w,cell,blur);
    if(scale.z>0.0)c=mix(c,ground(w,cell*2.0,blur),scale.z);
    float far=clamp((length(rel)-range.x)/(range.y-range.x),0.0,1.0);
    c=mix(c,haze,far*far*(3.0-2.0*far));
  }else{
    c=mix(haze,zenith,pow(clamp(d.z*1.25,0.0,1.0),0.7));
    vec2 p=d.xy/(d.z+0.14)*5.0+vec2(scale.w*0.02,scale.w*0.008);
    vec2 q=floor(p*4.0)/4.0;
    float puff=field(q*0.55,7)*0.65+field(q*1.4,8)*0.35;
    c=mix(c,cloud,step(0.56,puff)*0.75*clamp(d.z*5.0-0.25,0.0,1.0));
    // Hills that nobody ever reaches.
    float turn=atan(d.y,d.x)/6.2831853;
    for(int i=0;i<2;i++){
      float n=i==0?90.0:140.0,s=floor(turn*n);
      float high=(i==0?0.045:0.015)+0.11*field(vec2(mod(s,n)/n*(i==0?18.0:28.0),0.5),20+i);
      high=floor(high*140.0)/140.0*min(1.0,8.0*min(fract(turn),1.0-fract(turn))+0.4);
      if(d.z<high)c=mix(haze,land[3],i==0?0.22:0.36);
    }
  }
  result=vec4(c,1.0);
}`;

const FLOATS=20,NEAR=.06,FAR=900;
const color=c=>rgb(c).map(n=>n/255);
export class Scene{
  coarse=1; // Above 1, models lose their detail sooner, for slow machines.
  constructor(canvas){
    this.canvas=canvas;
    this.meshes=new Map();
    this.groups={shade:new Map(),solid:new Map(),line:new Map(),soap:new Map(),hand:new Map()};
    try{this.gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});}catch{}
    if(!this.gl)return;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false;});
    canvas.addEventListener('webglcontextrestored',()=>this.boot());
    // Better no picture than no game.
    try{this.boot();}catch(err){console.error('No 3D',err);this.gl=null;}
  }
  boot(){
    const {gl}=this;
    this.meshes.clear();
    for(const group of Object.values(this.groups))group.clear();
    const program=(vs,fs,names)=>{
      const p=gl.createProgram();
      for(const [type,text] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const s=gl.createShader(type);
        gl.shaderSource(s,text);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('Shader: '+gl.getShaderInfoLog(s));
        gl.attachShader(p,s);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('Program: '+gl.getProgramInfoLog(p));
      return {p,...Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]))};
    };
    this.blocks=program(vertex,paint,['view','forward','sun','haze','range','pixel']);
    this.far=program(full,world,['forward','right','up','lens','eye','scale','range','seed','pixel','land','haze','zenith','cloud']);
    this.empty=gl.createVertexArray();
    // Every mesh is made of quads, so they all share one list of corners.
    const index=new Uint16Array(QUADS*6);
    for(let i=0;i<QUADS;i++)index.set([0,1,2,0,2,3].map(n=>n+i*4),i*6);
    this.index=gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    this.stream=gl.createBuffer();
    this.ready=true;
  }
  // The triangles of a model, each time a step coarser.
  meshOf(model,level){
    let m=this.meshes.get(model);
    if(!m)this.meshes.set(model,m=[]);
    if(!m[level]){
      const {gl}=this;
      let v=model;
      for(let i=0;i<level;i++)v=(v.smaller??=v.half());
      const {data,count}=mesh(v),vao=gl.createVertexArray(),buffer=gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribIPointer(i,4,gl.UNSIGNED_BYTE,8,i*4);}
      for(let i=2;i<8;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.index);
      gl.bindVertexArray(null);
      m[level]={vao,count,level};
    }
    return m[level];
  }
  prepare(model){if(this.ready&&model)for(const level of [0,1,2])this.meshOf(model,level);}

  // x, y: where in the world. z: how high, r: the size of the viewer, both in world units.
  look({x,y,z,r,yaw,pitch,zoom,range=[8,17],roll=0}){
    const {width,height}=this.canvas,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const forward=[cy*cp,sy*cp,sp];
    let right=[-sy,cy,0],up=[-cy*sp,-sy*sp,cp];
    if(roll){
      const c=Math.cos(roll),s=Math.sin(roll);
      [right,up]=[right.map((n,i)=>n*c+up[i]*s),up.map((n,i)=>n*c-right[i]*s)];
    }
    const lens=[zoom*width/height,zoom];
    Object.assign(this,{x,y,z:z/r,r,forward,right,up,lens,range,pixel:2*zoom/height,view:this.matrix(forward,right,up,lens)});
    for(const group of Object.values(this.groups))for(const g of group.values())g.n=0;
  }
  matrix(f,r,u,[lx,ly]){
    const a=(FAR+NEAR)/(FAR-NEAR),b=-2*FAR*NEAR/(FAR-NEAR);
    return new Float32Array([0,1,2].flatMap(i=>[r[i]/lx,u[i]/ly,f[i]*a,f[i]]).concat([0,0,b,0]));
  }
  // Where a point of the world is on the screen: x, y, and how deep in slop radii.
  project(x,y,z){
    const {forward:f,right:r,up:u,lens}=this,{width,height}=this.canvas;
    const a=(x-this.x)/this.r,b=(y-this.y)/this.r,c=z/this.r-this.z,deep=a*f[0]+b*f[1]+c*f[2];
    if(deep<.05)return null;
    return [width/2*(1+(a*r[0]+b*r[1])/deep/lens[0]),height/2*(1-(a*u[0]+b*u[1]+c*u[2])/deep/lens[1]),deep];
  }
  slot(name,m){
    const group=this.groups[name];
    let g=group.get(m);
    if(!g)group.set(m,g={n:0,data:new Float32Array(FLOATS*8)});
    const at=g.n++*FLOATS;
    if(at+FLOATS>g.data.length){const more=new Float32Array(g.data.length*2);more.set(g.data);g.data=more;}
    return [g.data,at];
  }
  // One model for this frame. `k`: world units per block. `face`: the heading of its front.
  // tall stretches it, `lean` tilts it, `axes` turns it any way at all: its right, its front and its top.
  put(model,x,y,z,k,{face=[0,1],tall=1,wide=1,lean,axes,tint,strength=1,haze=1,line=0,edge,alpha=1,glow=0,layer='solid',foot=model.foot,up=0}={}){
    if(!this.ready)return false;
    const {r,forward:f,lens}=this,a=(x-this.x)/r,b=(y-this.y)/r,c=z/r-this.z,s=k/r,size=Math.max(model.w,model.d,model.h)*s*Math.max(tall,wide);
    // Out of sight?
    const deep=a*f[0]+b*f[1]+(c+size/2)*f[2];
    if(deep<-size||Math.abs(a*this.right[0]+b*this.right[1])>(deep+size)*lens[0]*1.1+size*1.5)return false;
    const cell=s/Math.max(.1,deep-size*.5)/this.pixel,level=layer!=='solid'||model.w<8?0:cell<1.1*this.coarse?2:cell<2.6*this.coarse?1:0;
    const w=s*wide,h=s*tall,[dx,dy]=face;
    const [X,Y,Z]=axes?axes.map((v,i)=>v.map(n=>n*(i===1?h:w))):[[dy*w,-dx*w,0],[dx*w,dy*w,0],[(lean?.[0]||0)*h,(lean?.[1]||0)*h,h]];
    const at=[0,1,2].map(i=>[a,b,c][i]-X[i]*model.w/2-Y[i]*foot-Z[i]*up);
    this.raw(layer,this.meshOf(model,level),X,Y,Z,at,tint,strength,0,haze,alpha,glow);
    if(line&&level<2)this.raw('line',this.meshOf(model,level),X,Y,Z,at,edge,1,line,haze,1,1);
    return true;
  }
  raw(layer,m,X,Y,Z,at,tint,strength,line,haze,alpha,glow){
    const [d,i]=this.slot(layer,m),n=2**m.level;
    for(let j=0;j<3;j++){d[i+j]=X[j]*n;d[i+3+j]=Y[j]*n;d[i+6+j]=Z[j]*n;d[i+9+j]=at[j];}
    d[i+12]=tint?tint[0]:0;d[i+13]=tint?tint[1]:0;d[i+14]=tint?tint[2]:0;d[i+15]=tint?strength:0;
    d[i+16]=line;d[i+17]=haze;d[i+18]=alpha;d[i+19]=glow;
  }
  // Something in my own hands: x to the left, y ahead and z up, in slop radii from the eye.
  hold(model,[x,y,z],s,{tilt=0,turn=0,roll=0,tint,strength=0,glow=0}={}){
    if(!this.ready)return;
    const c=Math.cos(tilt),n=Math.sin(tilt),e=Math.cos(turn),t=Math.sin(turn);
    let X=[e*s,t*s,0],Y=[-t*c*s,e*c*s,n*s],Z=[t*n*s,-e*n*s,c*s];
    if(roll){
      const r=Math.cos(roll),o=Math.sin(roll);
      [X,Z]=[[0,1,2].map(i=>X[i]*r+Z[i]*o),[0,1,2].map(i=>Z[i]*r-X[i]*o)];
    }
    this.raw('hand',this.meshOf(model,0),X,Y,Z,[0,1,2].map(i=>[x,y,z][i]-X[i]*model.w/2),tint,strength,0,0,1,glow);
  }
  flush(name){
    const {gl}=this;
    for(const [m,{n,data}] of this.groups[name]){
      if(!n)continue;
      gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.stream);
      gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,n*FLOATS),gl.DYNAMIC_DRAW);
      for(let i=0;i<6;i++)gl.vertexAttribPointer(2+i,i<4?3:4,gl.FLOAT,false,FLOATS*4,[0,12,24,36,48,64][i]);
      gl.drawElementsInstanced(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,n);
    }
    gl.bindVertexArray(null);
  }
  draw({land,haze,zenith,cloud,seed,time}){
    if(!this.ready)return;
    const {gl,far:f,blocks:b}=this,{width,height}=this.canvas;
    gl.viewport(0,0,width,height);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(f.p);
    for(const n of ['forward','right','up'])gl.uniform3fv(f[n],this[n]);
    gl.uniform2f(f.lens,...this.lens);
    gl.uniform3f(f.eye,this.x,this.y,this.z);
    // Blocks double in size as the slop grows, one size melting into the next.
    const exact=Math.log2(this.r*.36),level=Math.floor(exact);
    gl.uniform4f(f.scale,this.r,2**level,Math.max(0,(exact-level-.6)/.4),time/60);
    gl.uniform2f(f.range,...this.range);
    gl.uniform1f(f.seed,seed);gl.uniform1f(f.pixel,this.pixel);
    gl.uniform3fv(f.land,land.flat());
    gl.uniform3fv(f.haze,haze);gl.uniform3fv(f.zenith,zenith);gl.uniform3fv(f.cloud,cloud);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES,0,3);

    gl.useProgram(b.p);
    gl.uniformMatrix4fv(b.view,false,this.view);
    gl.uniform3fv(b.forward,this.forward);
    gl.uniform3f(b.sun,-.48,-.36,.8);
    gl.uniform3fv(b.haze,haze);
    gl.uniform2f(b.range,...this.range);
    gl.uniform1f(b.pixel,this.pixel);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    // Shadows lie flat on the land, under everything.
    gl.enable(gl.BLEND);
    this.flush('shade');
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    this.flush('solid');
    // An outline is the same model, a bit fatter and inside out.
    gl.cullFace(gl.BACK);
    this.flush('line');
    gl.cullFace(gl.FRONT);
    gl.enable(gl.BLEND);gl.depthMask(false);
    this.flush('soap');
    gl.disable(gl.BLEND);gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(b.view,false,this.matrix([0,1,0],[-1,0,0],[0,0,1],this.lens));
    gl.uniform3f(b.sun,.5,-.35,.79);
    this.flush('hand');
  }
}
export {color};
