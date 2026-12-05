/* ───────────── 启动 ───────────── */
window.__qjBoot=1;   /* 外壳里的看门脚本靠它判断：浏览器是不是太旧、连这段脚本都没跑起来 */
const BUILD='__BUILD__';
const $=id=>document.getElementById(id);
/* 遇到没法继续的状况就定格：提示留在遮罩上、亮出“重新加载”，之后的进度和成功路径都不许再盖掉它 */
let HALTED=false;
const say=m=>{if(!HALTED)$('veilMsg').textContent=m;};
function halt(m,canRetry=true){if(HALTED)return;HALTED=true;$('veilMsg').textContent=m;$('bar').classList.add('done');$('veil').classList.remove('gone');$('retry').hidden=!canRetry;}
$('retry').addEventListener('click',()=>location.reload());
/* three.js 用动态 import 取：不依赖 importmap（iOS 16.3 及更早的 Safari 不认），取不到能报错、能重试 */
let THREE=null;
for(let i=0;i<2&&!THREE;i++){
  try{THREE=await import(`./vendor/three.module.min.js?v=${BUILD}`+(i?`&r=${Date.now()}`:''));}
  catch(e){console.warn(e);if(i)halt('画面要用的 three.js 没下载下来，可能是网络断了一下。\n重新加载再试一次。');}
}
if(!THREE)throw new Error('three.js 没取到');

/* ───────────── 基础 ───────────── */
const TAU=Math.PI*2;
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const easeIO=t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const easeOut=t=>1-Math.pow(1-t,3);
const rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};};
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], vmul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vlen=a=>Math.hypot(a[0],a[1],a[2]), vnorm=a=>{const l=vlen(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const vmix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE=window.matchMedia&&matchMedia('(pointer: coarse)').matches;
const SMALL=COARSE||Math.min(screen.width,screen.height)<700;

const canvas=$('gl');
const breathe=()=>new Promise(r=>setTimeout(r,16));
let renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,premultipliedAlpha:false,powerPreference:'high-performance'})   /* premultipliedAlpha 关掉：主画面的 alpha 通道存的是薄雾量，清屏时雾色不能被它乘黑 */;}catch(e){renderer=null;}
if(!renderer||!renderer.capabilities.isWebGL2){halt('这个浏览器不支持 WebGL2，画面无法生成。\n请换用新版 Chrome、Edge、Safari 或 Firefox 打开。',false);throw new Error('no webgl2');}
renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;
renderer.autoClear=true;renderer.info.autoReset=false;
const gl=renderer.getContext();
const HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
const FTYPE=HDR?THREE.HalfFloatType:THREE.UnsignedByteType;
const ANISO=Math.min(8,renderer.capabilities.getMaxAnisotropy());

/* 全屏三角形 */
const FSQ={scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),mesh:null};
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  FSQ.mesh=new THREE.Mesh(g,null);FSQ.mesh.frustumCulled=false;FSQ.scene.add(FSQ.mesh);}
const VS_FSQ=`varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }`;
function fsMat(frag,uniforms){return new THREE.ShaderMaterial({vertexShader:VS_FSQ,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false});}
function blit(mat,target){FSQ.mesh.material=mat;renderer.setRenderTarget(target||null);renderer.render(FSQ.scene,FSQ.cam);}
