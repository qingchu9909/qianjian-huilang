/* ───────────── 后期：泛光、色调映射、暗角、颗粒 ───────────── */
const POST={main:null,chain:[],W:0,H:0,bloomK:0.16,exposure:1.0,fade:0};
const M_DOWN=fsMat(`uniform sampler2D tSrc; uniform vec2 uTx; uniform float uFirst; varying vec2 vUv;
void main(){ vec3 c=texture2D(tSrc,vUv).rgb*4.0;
  c+=texture2D(tSrc,vUv+uTx*vec2(-1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(-1.0,1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,1.0)).rgb;
  c*=0.125;
  if(uFirst>0.5){ c=min(c,vec3(14.0)); float br=max(c.r,max(c.g,c.b)); c*=smoothstep(0.7,2.0,br); }
  gl_FragColor=vec4(c,1.0); }`,{tSrc:{value:null},uTx:{value:new THREE.Vector2()},uFirst:{value:0}});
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
  if(POST.main)POST.main.dispose();for(const t of POST.chain)t.dispose();POST.chain=[];
  POST.W=W;POST.H=H;
  POST.main=new THREE.WebGLRenderTarget(W,H,{type:FTYPE,format:THREE.RGBAFormat,samples:4,depthBuffer:true,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
  let w=W,h=H;for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);POST.chain.push(new THREE.WebGLRenderTarget(w,h,{type:FTYPE,format:THREE.RGBAFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}));if(Math.min(w,h)<=8)break;}
}
function renderPost(){
  let src=POST.main;
  for(let i=0;i<POST.chain.length;i++){const t=POST.chain[i];M_DOWN.uniforms.tSrc.value=src.texture;M_DOWN.uniforms.uTx.value.set(1/src.width,1/src.height);M_DOWN.uniforms.uFirst.value=i===0?1:0;blit(M_DOWN,t);src=t;}
  renderer.autoClear=false;
  for(let i=POST.chain.length-1;i>0;i--){const s=POST.chain[i],t=POST.chain[i-1];M_UP.uniforms.tSrc.value=s.texture;M_UP.uniforms.uTx.value.set(1/s.width,1/s.height);blit(M_UP,t);}
  renderer.autoClear=true;
  const u=M_FINAL.uniforms;u.tScene.value=POST.main.texture;u.tBloom.value=POST.chain[0].texture;u.uRes.value.set(POST.W,POST.H);u.uFade.value=POST.fade;u.uBloomK.value=POST.bloomK;u.uExp.value=POST.exposure;
  blit(M_FINAL,null);
}
