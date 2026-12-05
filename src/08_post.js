/* ───────────── 后期：景深、薄雾光晕、泛光、色调映射、暗角、颗粒 ───────────── */
const POST={main:null,chain:[],half:null,dof:null,comp:null,tile:null,tile2:null,af:null,W:0,H:0,bloomK:0.16,glowK:0.9,exposure:1.0,fade:0,
  /* 景深只在电脑上开：每帧要多画三遍，手机吃不消。A 是光圈（越大越虚），ap 是每个镜头自己的倍数 */
  dofOn:!SMALL&&HDR,A:0.011,ap:1,focus:8,focusT:8,afN:0,afBusy:false,afSnap:true,afOK:true,fo:0,afH:[],afGen:0,afBad:0};
const POST_CAM={value:new THREE.Vector4(0.09,400,0.125,0)},POST_MAXC={value:8};
/* 深度贴图 → 到镜头的距离 → 弥散圆半径（单位：半幅画面的像素；远处为正，近处为负） */
const GLSL_DEPTH=`uniform sampler2D tDepth; uniform vec4 uCam; uniform float uMaxC;
float viewZ(vec2 uv){ float z=texture2D(tDepth,uv).x*2.0-1.0; return 2.0*uCam.x*uCam.y/(uCam.y+uCam.x-z*(uCam.y-uCam.x)); }
/* 前景的虚化收一半：栏杆、灯柱贴着镜头时不至于糊成一片 */
float cocAt(vec2 uv){ float c=(uCam.z-1.0/viewZ(uv))*uCam.w; return clamp(c<0.0?c*0.5:c,-uMaxC,uMaxC); }`;
/* 第一遍：缩到半幅，顺手把弥散圆半径记进 alpha。越虚的像素权重越大，清楚的前景不会渗进虚掉的背景 */
const M_COC=fsMat(`uniform sampler2D tSrc; uniform vec2 uTx; varying vec2 vUv; ${GLSL_DEPTH}
void main(){ vec2 o=uTx*0.5; vec3 c=vec3(0.0); float ws=0.0, k=0.0;
  for(int i=0;i<4;i++){ vec2 uv=vUv+o*vec2(i<2?-1.0:1.0,(i==0||i==2)?-1.0:1.0); float ki=cocAt(uv), w=abs(ki)+0.35;
    c+=min(texture2D(tSrc,uv).rgb,vec3(16.0))*w; ws+=w; if(abs(ki)>abs(k)) k=ki; }
  gl_FragColor=vec4(c/ws,k); }`,{tSrc:{value:null},uTx:{value:new THREE.Vector2()},tDepth:{value:null},uCam:POST_CAM,uMaxC:POST_MAXC});
/* 第二遍：沿黄金角螺旋在弥散圆里取样。一个取样点只有在它自己够虚、虚到能盖住这里时才算数，所以灯笼会化成圆斑，清楚的东西不会被抹开 */
const M_DOF=fsMat(`uniform sampler2D tSrc; uniform sampler2D tTile; uniform vec2 uTx; uniform float uMaxC; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec4 c0=texture2D(tSrc,vUv); float cc=c0.a, cs=abs(cc);
  /* 这一块连同四邻里最虚的像素有多虚，就找多远：再远的取样点反正盖不到这里。全都清楚就直接收工 */
  float R=min(texelFetch(tTile,ivec2(gl_FragCoord.xy)/TILE,0).r,uMaxC)+0.5;
  if(R<=0.8){ gl_FragColor=vec4(c0.rgb,cs); return; }   /* 附近最虚也不到 0.3：合成时本来就整个用原画 */
  vec3 col=c0.rgb; float size=cs, tot=1.0, ang=hash(gl_FragCoord.xy)*6.2832, rad=0.5;
  for(int i=0;i<110;i++){ if(rad>=R) break;
    vec4 s=texture2D(tSrc,vUv+vec2(cos(ang),sin(ang))*uTx*rad); float ss=abs(s.a);
    if(s.a>cc) ss=min(ss,cs*2.0);
    float m=smoothstep(rad-0.5,rad+0.5,ss);
    col+=mix(col/tot,s.rgb,m); size+=mix(size/tot,ss,m); tot+=1.0;
    ang+=2.39996323; rad+=0.5/rad; }
  gl_FragColor=vec4(col/tot,size/tot); }`,{tSrc:{value:null},tTile:{value:null},uTx:{value:new THREE.Vector2()},uMaxC:POST_MAXC});
M_DOF.defines={TILE:12};
/* 把半幅画面切成 12×12 的小块，记下每块里最大的弥散圆，再向四邻扩一圈（弥散圆最大 11，跨不出相邻的块） */
const M_TMAX=fsMat(`uniform sampler2D tSrc; varying vec2 vUv;
void main(){ ivec2 sz=textureSize(tSrc,0)-1, b=ivec2(gl_FragCoord.xy)*TILE; float m=0.0;
  for(int j=0;j<TILE;j++)for(int i=0;i<TILE;i++) m=max(m,abs(texelFetch(tSrc,min(b+ivec2(i,j),sz),0).a));
  gl_FragColor=vec4(m,0.0,0.0,1.0); }`,{tSrc:{value:null}});
M_TMAX.defines={TILE:12};
const M_TDIL=fsMat(`uniform sampler2D tSrc; varying vec2 vUv;
void main(){ ivec2 sz=textureSize(tSrc,0)-1, p=ivec2(gl_FragCoord.xy); float m=0.0;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++) m=max(m,texelFetch(tSrc,clamp(p+ivec2(i,j),ivec2(0),sz),0).r);
  gl_FragColor=vec4(m,0.0,0.0,1.0); }`,{tSrc:{value:null}});
/* 第三遍：合成。焦内用原画，焦外按虚化程度换成半幅的结果；alpha 原样带下去（里面是薄雾量，光晕要用） */
const M_COMP=fsMat(`uniform sampler2D tScene; uniform sampler2D tDof; uniform vec2 uTxH; varying vec2 vUv; ${GLSL_DEPTH}
void main(){ vec4 s=texture2D(tScene,vUv); vec2 o=uTxH*0.5;
  vec4 d=(texture2D(tDof,vUv+o)+texture2D(tDof,vUv-o)+texture2D(tDof,vUv+vec2(o.x,-o.y))+texture2D(tDof,vUv+vec2(-o.x,o.y)))*0.25;
  float b=max(smoothstep(0.3,1.2,abs(cocAt(vUv))),smoothstep(0.3,1.2,d.a));
  gl_FragColor=vec4(mix(s.rgb,d.rgb,b),s.a); }`,{tScene:{value:null},tDof:{value:null},uTxH:{value:new THREE.Vector2()},tDepth:{value:null},uCam:POST_CAM,uMaxC:POST_MAXC});
/* 自动对焦：量画面正中一小块里十六个点的距离 */
const M_AF=fsMat(`varying vec2 vUv; ${GLSL_DEPTH}
void main(){ float z=clamp(viewZ(0.5+(vUv-0.5)*vec2(0.15,0.2))/uCam.y,0.0,1.0)*255.0; gl_FragColor=vec4(floor(z)/255.0,fract(z),0.0,1.0); }`,{tDepth:{value:null},uCam:POST_CAM,uMaxC:POST_MAXC});
/* 泛光的第一级：过亮的部分照旧溢出；另外按“隔着多少薄雾”（画面的 alpha）让远处的灯光整片晕开 */
const M_DOWN=fsMat(`uniform sampler2D tSrc; uniform vec2 uTx; uniform float uFirst; uniform float uGlow; varying vec2 vUv;
void main(){ vec4 s=texture2D(tSrc,vUv)*4.0;
  s+=texture2D(tSrc,vUv+uTx*vec2(-1.0,-1.0))+texture2D(tSrc,vUv+uTx*vec2(1.0,-1.0))+texture2D(tSrc,vUv+uTx*vec2(-1.0,1.0))+texture2D(tSrc,vUv+uTx*vec2(1.0,1.0));
  s*=0.125; vec3 c=s.rgb;
  if(uFirst>0.5){ c=min(c,vec3(14.0)); float br=max(c.r,max(c.g,c.b)); c*=smoothstep(0.7,2.0,br)+clamp(s.a,0.0,1.0)*uGlow*smoothstep(0.1,0.85,br); }   /* 雾里只有亮的东西（灯、纸门）会晕开，暗处的木头不跟着发灰 */
  gl_FragColor=vec4(c,1.0); }`,{tSrc:{value:null},uTx:{value:new THREE.Vector2()},uFirst:{value:0},uGlow:{value:0.55}});
const M_UP=fsMat(`uniform sampler2D tSrc; uniform vec2 uTx; varying vec2 vUv;
void main(){ vec2 d=uTx; vec3 c=texture2D(tSrc,vUv+vec2(-d.x*2.0,0.0)).rgb+texture2D(tSrc,vUv+vec2(d.x*2.0,0.0)).rgb+texture2D(tSrc,vUv+vec2(0.0,-d.y*2.0)).rgb+texture2D(tSrc,vUv+vec2(0.0,d.y*2.0)).rgb;
  c+=(texture2D(tSrc,vUv+vec2(-d.x,d.y)).rgb+texture2D(tSrc,vUv+d).rgb+texture2D(tSrc,vUv-d).rgb+texture2D(tSrc,vUv+vec2(d.x,-d.y)).rgb)*2.0;
  gl_FragColor=vec4(c/12.0,1.0); }`,{tSrc:{value:null},uTx:{value:new THREE.Vector2()}});
M_UP.blending=THREE.AdditiveBlending;M_UP.transparent=true;
const M_FINAL=fsMat(`uniform sampler2D tScene; uniform sampler2D tBloom; uniform vec2 uRes; uniform float uTime; uniform float uFade; uniform float uBloomK; uniform float uExp; varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 q=vUv-0.5; float r2=dot(q,q);
  vec2 ca=q*r2*0.006;
  vec3 c=vec3(texture2D(tScene,vUv+ca).r,texture2D(tScene,vUv).g,texture2D(tScene,vUv-ca).b);
  vec3 b=texture2D(tBloom,vUv).rgb;
  c+=b*uBloomK; c*=uExp;
  c*=1.0-smoothstep(0.12,0.85,r2)*0.62;
  c=aces(c*1.05);
  float l=dot(c,vec3(0.299,0.587,0.114));
  c=mix(c,c*vec3(0.94,1.0,1.08),(1.0-smoothstep(0.0,0.25,l))*0.5);
  c=mix(vec3(l),c,1.06);
  c=pow(max(c,0.0),vec3(1.0/2.2));
  c+=(hash(gl_FragCoord.xy+fract(uTime)*91.7)-0.5)*0.022;
  gl_FragColor=vec4(c*uFade,1.0); }`,{tScene:{value:null},tBloom:{value:null},uRes:{value:new THREE.Vector2()},uTime:G.uTime,uFade:{value:0},uBloomK:{value:0.16},uExp:{value:1}});
function makeTargets(W,H){
  for(const k of ['main','half','dof','comp','tile','tile2'])if(POST[k]){POST[k].dispose();POST[k]=null;}
  POST.afGen++;   /* 目标重建了，路上的对焦读数作废 */
  for(const t of POST.chain)t.dispose();POST.chain=[];
  POST.W=W;POST.H=H;
  const opt={type:FTYPE,format:THREE.RGBAFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false},mo={...opt,samples:4,depthBuffer:true};
  if(POST.dofOn){const dt=new THREE.DepthTexture(W,H);dt.type=THREE.UnsignedIntType;dt.minFilter=dt.magFilter=THREE.NearestFilter;mo.depthTexture=dt;}
  POST.main=new THREE.WebGLRenderTarget(W,H,mo);
  if(POST.dofOn){const hw=Math.max(2,W>>1),hh=Math.max(2,H>>1);
    POST.half=new THREE.WebGLRenderTarget(hw,hh,opt);POST.dof=new THREE.WebGLRenderTarget(hw,hh,opt);POST.comp=new THREE.WebGLRenderTarget(W,H,opt);
    {const to={...opt,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter},tw=Math.ceil(hw/12),th=Math.ceil(hh/12);POST.tile=new THREE.WebGLRenderTarget(tw,th,to);POST.tile2=new THREE.WebGLRenderTarget(tw,th,to);}
    if(!POST.af)POST.af=new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});}
  let w=W,h=H;for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);POST.chain.push(new THREE.WebGLRenderTarget(w,h,opt));if(Math.min(w,h)<=8)break;}
}
function renderPost(cam){
  let src=POST.main;
  if(POST.dofOn){
    const hw=POST.half.width,hh=POST.half.height,dt=POST.main.depthTexture;
    POST_MAXC.value=clamp(hh*0.017,3,11);
    POST_CAM.value.set(cam.near,cam.far,1/POST.focus,POST.A*POST.ap*hh/Math.tan(cam.fov*Math.PI/360));
    let u=M_COC.uniforms;u.tSrc.value=POST.main.texture;u.tDepth.value=dt;u.uTx.value.set(1/POST.W,1/POST.H);blit(M_COC,POST.half);
    M_TMAX.uniforms.tSrc.value=POST.half.texture;blit(M_TMAX,POST.tile);M_TDIL.uniforms.tSrc.value=POST.tile.texture;blit(M_TDIL,POST.tile2);
    u=M_DOF.uniforms;u.tSrc.value=POST.half.texture;u.tTile.value=POST.tile2.texture;u.uTx.value.set(1/hw,1/hh);blit(M_DOF,POST.dof);
    u=M_COMP.uniforms;u.tScene.value=POST.main.texture;u.tDof.value=POST.dof.texture;u.tDepth.value=dt;u.uTxH.value.set(1/hw,1/hh);blit(M_COMP,POST.comp);
    src=POST.comp;
  }
  const scene0=src;M_DOWN.uniforms.uGlow.value=POST.glowK;
  for(let i=0;i<POST.chain.length;i++){const t=POST.chain[i];M_DOWN.uniforms.tSrc.value=src.texture;M_DOWN.uniforms.uTx.value.set(1/src.width,1/src.height);M_DOWN.uniforms.uFirst.value=i===0?1:0;blit(M_DOWN,t);src=t;}
  renderer.autoClear=false;
  for(let i=POST.chain.length-1;i>0;i--){const s=POST.chain[i],t=POST.chain[i-1];M_UP.uniforms.tSrc.value=s.texture;M_UP.uniforms.uTx.value.set(1/s.width,1/s.height);blit(M_UP,t);}
  renderer.autoClear=true;
  const u=M_FINAL.uniforms;u.tScene.value=scene0.texture;u.tBloom.value=POST.chain[0].texture;u.uRes.value.set(POST.W,POST.H);u.uFade.value=POST.fade;u.uBloomK.value=POST.bloomK;u.uExp.value=POST.exposure;
  blit(M_FINAL,null);
}
/* 自动对焦：隔几帧把正中那十六个距离读回来（异步，不卡画面），取偏近的中间值当目标，再像拧对焦环那样慢慢跟过去 */
/* 距离拆成两个字节存进普通的 8 位目标：浮点目标不是每台设备都能画、能读 */
const AFBUF=new Uint8Array(64);
function autofocus(dt){
  if(!POST.dofOn)return;
  /* 镜头自己定了焦点（POST.fo>0）就听镜头的；没定、或者观众在拖动视角时，量画面中央的深度来对焦 */
  if(POST.fo>0){POST.focusT=POST.fo;if(POST.afSnap){POST.focus=POST.fo;POST.afSnap=false;}}
  else if(!POST.afOK)POST.focusT=14;
  else if(!POST.afBusy&&++POST.afN>=3){POST.afN=0;POST.afBusy=true;const gen=POST.afGen;
    M_AF.uniforms.tDepth.value=POST.main.depthTexture;blit(M_AF,POST.af);renderer.setRenderTarget(null);
    let p;try{p=renderer.readRenderTargetPixelsAsync(POST.af,0,0,4,4,AFBUF);}catch(e){p=Promise.reject(e);}
    p.then(()=>{POST.afBusy=false;if(gen!==POST.afGen||POST.fo>0)return;   /* 换了镜头、改了窗口大小之前发出去的读数，不算 */
      const v=[];for(let i=0;i<16;i++)v.push((AFBUF[i*4]+AFBUF[i*4+1]/255)/255*POST_CAM.value.y);v.sort((a,b)=>a-b);const d=v[5];
      /* 一个有效的距离不可能是 0（近裁面就有 9 厘米）：连着读到 0 说明这台设备回读不了，改用固定焦距 */
      if(!(d>0)||!isFinite(d)){if(++POST.afBad>=3){POST.afOK=false;console.warn('自动对焦读不到距离，改用固定焦距');}return;}
      POST.afBad=0;
      /* 取最近三次读数的中位数：一根柱子从画面中央划过，不该让焦点跟着跳一下 */
      const H=POST.afH;if(POST.afSnap)H.length=0;H.push(clamp(d,0.45,220));if(H.length>3)H.shift();
      POST.focusT=H.length<3?H[H.length-1]:H.slice().sort((a,b)=>a-b)[1];if(POST.afSnap){POST.focus=POST.focusT;POST.afSnap=false;}},
      e=>{console.warn('自动对焦用不了，改用固定焦距',e);POST.afOK=false;POST.afBusy=false;});
  }
  const a=1/POST.focus,b=1/POST.focusT;POST.focus=1/(a+(b-a)*(1-Math.exp(-dt*2.6)));
}
