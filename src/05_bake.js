/* ───────────── 光照烘焙：把每盏灯的光和软阴影一次性画进模块自己的光照图 ───────────── */
function bakeLightmap(B,geo){
  const A=B.atlas,opt={type:FTYPE,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false};
  let rtA=new THREE.WebGLRenderTarget(A,A,opt),rtB=new THREE.WebGLRenderTarget(A,A,opt);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,0.1,100);
  const mat=new THREE.MeshLambertMaterial({color:0xffffff,blending:THREE.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false});
  mat.shadowSide=THREE.DoubleSide;
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aLm;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tgl_Position=vec4(aLm*2.0-1.0,0.0,1.0);');};
  const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);
  const S=SMALL?512:1024,K=SMALL?3:6,R=rng(5);
  const key=new THREE.PointLight(0xffffff,1,0,2);key.castShadow=true;key.shadow.mapSize.set(S,S);key.shadow.camera.near=0.02;key.shadow.camera.far=16;key.shadow.bias=-0.0025;key.shadow.normalBias=0.01;key.shadow.radius=2.2;scene.add(key);
  const prevClear=renderer.getClearColor(new THREE.Color()),prevA=renderer.getClearAlpha();
  renderer.setRenderTarget(rtA);renderer.setClearColor(0x000000,0);renderer.clear();renderer.autoClear=false;
  const lightScale=HDR?1:0.25;
  for(const l of B.lamps){
    for(let k=0;k<K;k++){let x,y,z;do{x=R()*2-1;y=R()*2-1;z=R()*2-1;}while(x*x+y*y+z*z>1);
      key.position.set(l.p[0]+x*l.radius,l.p[1]+y*l.radius,l.p[2]+z*l.radius);key.color.setRGB(l.c[0],l.c[1],l.c[2]);key.intensity=l.power*Math.PI/K*lightScale;
      renderer.setRenderTarget(rtA);renderer.render(scene,cam);}
  }
  scene.remove(key);key.dispose();
  /* 纸门透出来的柔光、灯的漫反射补光：不投影的小灯 */
  const fills=[];
  for(const r of B.rects){for(const a of [-0.6,0,0.6])for(const b of [-0.5,0.5]){const p=[r.c[0]+r.n[0]*0.22+r.u[0]*a+r.v[0]*b,r.c[1]+r.n[1]*0.22+r.u[1]*a+r.v[1]*b,r.c[2]+r.n[2]*0.22+r.u[2]*a+r.v[2]*b];
      fills.push({p,c:r.color,i:r.hu*r.hv*4/6*0.55});}}
  for(const l of B.lamps)if(!l.ext)fills.push({p:l.p,c:l.c,i:l.power*0.1});
  for(let i=0;i<fills.length;i+=12){const grp=[];for(const f of fills.slice(i,i+12)){const pl=new THREE.PointLight(0xffffff,f.i*Math.PI*lightScale,0,2);pl.color.setRGB(f.c[0],f.c[1],f.c[2]);pl.position.set(f.p[0],f.p[1],f.p[2]);scene.add(pl);grp.push(pl);}
    renderer.setRenderTarget(rtA);renderer.render(scene,cam);for(const pl of grp){scene.remove(pl);pl.dispose();}}
  renderer.autoClear=true;
  /* 把每块的边往外抹两圈，采样时不会沾到空白 */
  const dil=fsMat(`uniform sampler2D tSrc; uniform vec2 uTx; varying vec2 vUv;
    void main(){ vec4 c=texture2D(tSrc,vUv); if(c.a>0.0){ gl_FragColor=vec4(c.rgb,1.0); return; }
      vec3 s=vec3(0.0); float n=0.0;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec4 t=texture2D(tSrc,vUv+vec2(float(i),float(j))*uTx); if(t.a>0.0){ s+=t.rgb; n+=1.0; } }
      gl_FragColor=n>0.0?vec4(s/n,1.0):vec4(0.0); }`,{tSrc:{value:null},uTx:{value:new THREE.Vector2(1/A,1/A)}});
  for(let i=0;i<3;i++){dil.uniforms.tSrc.value=rtA.texture;blit(dil,rtB);const t=rtA;rtA=rtB;rtB=t;}
  rtB.dispose();dil.dispose();mat.dispose();
  renderer.setRenderTarget(null);renderer.setClearColor(prevClear,prevA);
  return {tex:rtA.texture,rt:rtA,gain:1/lightScale};
}
