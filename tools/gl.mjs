// Enough of WebGL 2 to run the scene without a browser. It draws nothing, but it is stricter than
// the real one: unknown calls, NaN, and triangles beyond the end of a mesh throw. What a frame
// did can be written down and played back by tools/photo.py on a real OpenGL.
const constants={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,COMPILE_STATUS:35713,LINK_STATUS:35714,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
  STATIC_DRAW:35044,DYNAMIC_DRAW:35048,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123,FLOAT:5126,TRIANGLES:4,DEPTH_TEST:2929,BLEND:3042,CULL_FACE:2884,
  FRONT:1028,BACK:1029,DEPTH_BUFFER_BIT:256,SRC_ALPHA:770,ONE_MINUS_SRC_ALPHA:771};
const plain=['shaderSource','compileShader','attachShader','linkProgram','bindVertexArray','bindBuffer','enableVertexAttribArray','vertexAttribIPointer',
  'vertexAttribDivisor','vertexAttribPointer','viewport','enable','disable','depthMask','clear','useProgram','uniform1f','uniform2f','uniform3f','uniform4f',
  'uniform3fv','uniformMatrix4fv','drawArrays','drawElementsInstanced','blendFunc','cullFace','addEventListener'];
export class GL{
  // log: everything that lasts, such as meshes. frame: what the latest frame did.
  static recording=false; // Set this before open() to take pictures.
  log=[];frame=[];ids=0;draws=0;triangles=0;recording=GL.recording;sizes=new Map();
  constructor(canvas){
    this.canvas=canvas;
    Object.assign(this,constants);
    for(const name of ['Shader','Program','Buffer','VertexArray'])this['create'+name]=()=>{const o={id:++this.ids};this.note('create'+name,[o]);return o;};
    for(const name of plain)this[name]=(...args)=>{
      if(args.some(a=>a===undefined||Number.isNaN(a)||ArrayBuffer.isView(a)&&a.some(n=>!Number.isFinite(n))||Array.isArray(a)&&!a.every(Number.isFinite)))
        throw Error('Bad numbers for '+name+' '+args.map(String).join().slice(0,200));
      this['on_'+name]?.(...args);
      this.note(name,args);
    };
    return new Proxy(this,{get(o,k){if(!(k in o)&&typeof k==='string'&&k!=='then')throw Error('No '+k+' in this WebGL');return o[k];}});
  }
  isContextLost(){return false;}
  getShaderParameter(){return true;}
  getProgramParameter(){return true;}
  getUniformLocation(program,name){const o={id:++this.ids};this.note('getUniformLocation',[program,name,o]);return o;}
  bufferData(target,data,usage){
    if(data instanceof Float32Array&&data.some(n=>!Number.isFinite(n)))throw Error('NaN in a buffer');
    if(target===constants.ARRAY_BUFFER&&usage===constants.STATIC_DRAW)this.sizes.set(this.vao,data.length/8);
    this.note('bufferData',[target,data,usage]);
  }
  on_bindVertexArray(v){this.vao=v;}
  on_viewport(){this.draws=this.triangles=0;this.frame=[];this.inFrame=true;}
  on_drawElementsInstanced(mode,count,type,at,n){
    if(count/6*4!==this.sizes.get(this.vao))throw Error('Mesh and count do not match');
    this.draws++;this.triangles+=count/3*n;
  }
  note(name,args){
    if(name.startsWith('create'))this.inFrame=false;
    if(!this.recording)return;
    (this.inFrame?this.frame:this.log).push([name,...args.map(a=>ArrayBuffer.isView(a)?
      {type:a.constructor.name,data:Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')}:a&&typeof a==='object'&&'id' in a?{id:a.id}:a)]);
  }
}
