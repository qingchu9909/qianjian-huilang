/* ───────────── 导演、输入、主循环 ───────────── */
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,0.09,400);
let scale=SMALL?0.75:((window.devicePixelRatio||1)>1.4?0.8:1),W=0,H=0;
function resize(force){
  const pr=Math.min(window.devicePixelRatio||1,2),cw=canvas.clientWidth||innerWidth,ch=canvas.clientHeight||innerHeight;
  const w=Math.max(2,Math.round(cw*pr*scale)),h=Math.max(2,Math.round(ch*pr*scale));if(!force&&w===W&&h===H)return;
  W=w;H=h;renderer.setSize(W,H,false);makeTargets(W,H);camera.aspect=W/H;camera.updateProjectionMatrix();
}
const D={i:0,t:0,auto:true,struck:false,cut:null,fade:0,roll:0,r0:0,r1:0,rt0:-99,yaw:0,pitch:0,lastLook:-99,shake:0,lastStrum:-99,now:0,ready:false,frozen:false};
const CS={e:[0,0,0],a:[0,0,0],u:[0,1,0],f:50},_qy=new THREE.Quaternion(),_qx=new THREE.Quaternion(),_qz=new THREE.Quaternion(),_v=new THREE.Vector3(),X1=new THREE.Vector3(1,0,0),Y1=new THREE.Vector3(0,1,0),Z1=new THREE.Vector3(0,0,1);
function setShot(i){POST.afSnap=true;POST.afGen++;POST.afH.length=0;D.i=i;D.t=0;D.struck=false;D.roll=D.r0=D.r1=0;D.rt0=-99;$('shot').textContent=SHOTS[i].n;
  if(SHOTS[i].door){const h=WORLD.hero;h.o[2]=h.oT[2]=0;}}
function cutTo(i){if(D.cut)return;D.cut={to:i,ph:0};}
function strum(rollDir,manual){
  const now=D.now;if(manual&&now-D.lastStrum<0.45)return;D.lastStrum=now;
  worldStrum(now);G.uPulse.value=1;D.shake=1;audioStrum();
  if(!RM&&rollDir){D.r0=D.roll;D.r1=D.r1+rollDir*Math.PI/2;D.rt0=now+0.2;}
  const b=$('strum');b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');quiet();
}
function directorUpdate(now,dt){
  const S=SHOTS[D.i];
  if(D.cut){const c=D.cut;c.ph+=dt;if(c.to>=0){D.fade=1-clamp(c.ph/0.55,0,1);if(c.ph>=0.55){setShot(c.to);c.to=-1;c.ph=0;}}else{D.fade=clamp(c.ph/0.8,0,1);if(c.ph>=0.8)D.cut=null;}}
  else D.fade=Math.min(1,D.fade+dt/1.6);
  const S2=SHOTS[D.i];
  D.t+=dt/S2.dur*(RM?0.6:1);
  if(D.t>=1){if(D.auto)cutTo((D.i+1)%SHOTS.length);D.t=Math.min(D.t,D.auto?1.06:1);}
  if(D.auto&&!D.struck&&D.t>=S2.strumAt){D.struck=true;strum(S2.roll,false);}
  if(S2.door)WORLD.hero.oT[2]=sstep(S2.door[0],S2.door[1],D.t);else WORLD.hero.oT[2]=1;
  const tt=lerp(D.t,sstep(0,1,D.t),0.45);S2.path(tt,CS);
  let ex=CS.e[0],ey=CS.e[1],ez=CS.e[2];
  if(S2.bob&&!RM){const w=tt*S2.dur*TAU*0.82;ey+=Math.sin(w)*0.02;ex+=Math.cos(w*0.5)*0.014;}
  if(!RM){ex+=Math.sin(now*0.31)*0.02;ey+=Math.sin(now*0.23+1.3)*0.014;}
  if(D.shake>0.002&&!RM){const k=D.shake*D.shake*0.022;ex+=Math.sin(now*37.1)*k;ey+=Math.sin(now*29.3+1.7)*k;ez+=Math.sin(now*41.7+0.4)*k;}
  D.shake*=Math.exp(-dt*0.9);
  camera.position.set(ex,ey,ez);camera.up.set(CS.u[0],CS.u[1],CS.u[2]);camera.lookAt(CS.a[0],CS.a[1],CS.a[2]);
  if(D.auto&&now-D.lastLook>3.5){const k=Math.exp(-dt*0.9);D.yaw*=k;D.pitch*=k;}
  if(now>D.rt0&&D.roll!==D.r1){const u=clamp((now-D.rt0)/3.4,0,1);D.roll=lerp(D.r0,D.r1,easeIO(u));}
  _qy.setFromAxisAngle(Y1,D.yaw);_qx.setFromAxisAngle(X1,D.pitch);_qz.setFromAxisAngle(Z1,D.roll);
  camera.quaternion.multiply(_qy).multiply(_qx).multiply(_qz);
  camera.fov=CS.f*(camera.aspect<1?1.18:1);camera.updateProjectionMatrix();camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  POST.fade=D.fade;
  /* 焦点：镜头写了 fo 就用它（true=对准镜头瞄的那个点，数字=固定距离，函数=随镜头进度变），观众拖开视角后交给自动对焦 */
  {const f=S2.fo,look=Math.abs(D.yaw)+Math.abs(D.pitch)>0.04;
   POST.fo=!f||look?0:f===true?Math.hypot(CS.a[0]-CS.e[0],CS.a[1]-CS.e[1],CS.a[2]-CS.e[2]):typeof f==='function'?f(D.t):f;}
}
/* 浮尘：跟着镜头走的一小团暖色微粒 */
function makeDust(){
  const n=SMALL?300:800,P=new Float32Array(n*3),S=new Float32Array(n),R=rng(4);for(let i=0;i<n;i++){P[i*3]=R()*18;P[i*3+1]=R()*18;P[i*3+2]=R()*18;S[i]=R();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));
  /* 只往颜色上加，不碰 alpha（那里存着薄雾量） */
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uTime:G.uTime,uPx:{value:1}},
    vertexShader:`attribute float aS; uniform float uTime; uniform float uPx; varying float vA;
      void main(){ vec3 p=position+vec3(sin(uTime*0.11+aS*40.0)*0.5,uTime*(0.03+aS*0.05),cos(uTime*0.09+aS*31.0)*0.5);
        p=mod(p-cameraPosition+9.0,18.0)-9.0+cameraPosition; vec4 mv=viewMatrix*vec4(p,1.0); float d=-mv.z;
        vA=smoothstep(0.3,1.6,d)*(1.0-smoothstep(5.0,9.0,d))*(0.35+0.65*aS); gl_PointSize=uPx*(0.6+aS)*1.5/max(d,0.3); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying float vA; void main(){ vec2 q=gl_PointCoord-0.5; float a=smoothstep(0.5,0.0,length(q)); gl_FragColor=vec4(vec3(1.0,0.62,0.3)*a*vA*0.5,1.0); }`});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=9;return pts;
}
let dust=null;
function frame(now,dt){
  G.uTime.value=now;G.uPulse.value*=Math.exp(-dt*1.25);
  directorUpdate(now,dt);worldUpdate(now,dt,camera);
  {const wt=now-D.lastStrum;G.uWave.value.set(wt*33,5+wt*2.2,wt<9?1.25*Math.exp(-wt*0.5):0,0);G.uWaveO.value.set(0,PER*Math.round(camera.position.y/PER)+1,0);}
  if(dust)dust.material.uniforms.uPx.value=H/Math.tan(camera.fov*Math.PI/360)*0.012;
  {const r0=LODQ.r0*LODQ.k;G.uDet.value.set(r0*0.55,r0*0.96);DET_S.value.set(Math.max(r0*0.62,16),Math.max(r0*0.98,25));}
  POST.ap=SHOTS[D.i].ap||1;
  renderer.setRenderTarget(POST.main);renderer.setClearColor(BG,0);renderer.clear();renderer.render(scene,camera);
  renderPost(camera);autofocus(dt);
}
let BG=new THREE.Color();
const moduleOf=(B,cap,nl,lite)=>{const geo=B.geometry(0),lm=bakeLightmap(B,geo),MU=moduleUniforms(B,lm,nl);MU.uDet=DET_S;const mesh=instanced(geo,makeMaterials(geo,MU,lite,nl),cap);return {B,geo,lm,MU,mesh};};
async function init(){
  /* 下载贴图要看网速：进度条＋百分比；八秒还没下完就补一句（单独计时，进度停住时也会出现） */
  const bar=$('bar').firstElementChild;let pct=0,slowNet=false;
  const show=()=>say(`正在取木纹、裱纸、描金… ${pct}%`+(slowNet?'\n网络有点慢，第一次打开要多等一会儿':''));
  const slowT=setTimeout(()=>{slowNet=true;show();},8000);show();
  try{await loadTextures(f=>{bar.style.transform=`scaleX(${f.toFixed(3)})`;pct=Math.round(f*100);show();});}finally{clearTimeout(slowT);}
  /* 三个时间点留在浏览器的性能记录里（qj-tex 贴图可用、qj-ready 揭幕、qj-hi 高清换完），查加载快慢时看 */
  performance.mark&&performance.mark('qj-tex');
  $('bar').classList.add('done');await breathe();
  /* “几秒搭成”只算本机搭建的时间，不算下载 */
  const t0=performance.now();
  say('正在立柱、铺席、糊纸门…');const B=buildRoom();B.zone=[RH,OH+0.03];const g0=B.geometry(0),g1=B.geometry(1);await breathe();
  say('正在点灯，等光影落定…');const lm=bakeLightmap(B,g0),MU=moduleUniforms(B,lm,9);await breathe();
  const m0=instanced(g0,makeMaterials(g0,MU,false,9,true),SMALL?40:170),m1=instanced(g1,makeMaterials(g1,MU,true,5),SMALL?420:1700);
  /* 网快的话，高清贴图这时已经到了：直接换上，远处的楼也就用高清图来拍 */
  if(TEX_HI_IMGS)for(const {key} of PHOTO)texUpgrade(key);
  say('正在给远处的楼拍照存档…');let imp=buildImpostor(g1,MU);await breathe();
  const ig=new THREE.BufferGeometry();ig.setIndex(imp.geo.index);for(const k of ['position','uv','aTag'])ig.setAttribute(k,imp.geo.attributes[k]);
  const cap2=6000,mk=(n,fill)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap2*n).fill(fill),n);a.setUsage(THREE.DynamicDrawUsage);return a;};
  ig.setAttribute('aMask',mk(1,1048575));ig.setAttribute('aVar',mk(4,0));
  const m2=new THREE.InstancedMesh(ig,new THREE.ShaderMaterial({vertexShader:VS_IMP,fragmentShader:FS_IMP,uniforms:{...G,tImp:{value:imp.tex}}}),cap2);m2.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m2.frustumCulled=false;m2.count=0;m2.cap=cap2;
  say('正在盖屋顶、架桥、摆筝…');
  const roof=moduleOf(buildRoof(),520,4,false);await breathe();
  const stage=moduleOf(buildStage(),2,6,false);await breathe();
  const deck=moduleOf(buildDeck(),8,2,false),stair=moduleOf(buildStair(),80,2,false);await breathe();
  say('正在把千间屋子排进竖井…');genWorld();
  BT.m0=batchOf(m0);BT.m1=batchOf(m1);BT.m2=batchOf(m2);BT.roof=batchOf(roof.mesh);BT.stage=batchOf(stage.mesh);BT.deck=batchOf(deck.mesh);BT.stair=batchOf(stair.mesh);
  [m0,stage.mesh,deck.mesh,stair.mesh,m1,roof.mesh,m2].forEach((m,i)=>{m.renderOrder=i;scene.add(m);});
  dust=makeDust();scene.add(dust);
  BG.copy(new THREE.Color(G.uFogB.value.x,G.uFogB.value.y,G.uFogB.value.z));
  resize(true);setShot(0);
  const ms=Math.round(performance.now()-t0),tris=g0.userData.tris+roof.geo.userData.tris+stage.geo.userData.tris+deck.geo.userData.tris+stair.geo.userData.tris;
  const base=`<span>${WORLD.counts.rooms.toLocaleString('zh-CN')} 间屋</span> · <span>${WORLD.counts.stairs*5} 跑楼梯</span> · <span>${(ms/1000).toFixed(1)} 秒搭成</span>`;
  $('stats').innerHTML=base;
  window.__c={TEX,texHi:()=>TEX_HI,B,g0,g1,lm,imp,m0,m1,m2,roof,stage,deck,stair,D,G,POST,WORLD,BT,LODQ,SHOTS,renderer,scene,camera,strum,setShot,ms,tris,
    step:(dt=0)=>{D.now+=dt;frame(D.now,dt);return D.i+':'+D.t.toFixed(3);},freeze:v=>{D.frozen=v;},get scale(){return scale;},
    look:(e,a,f)=>{D.frozen=true;G.uTime.value=D.now;camera.position.set(...e);camera.up.set(0,1,0);camera.lookAt(...a);camera.fov=f||55;camera.updateProjectionMatrix();camera.updateMatrixWorld();camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      worldUpdate(D.now,0,camera);POST.fade=1;renderer.setRenderTarget(POST.main);renderer.setClearColor(BG,0);renderer.clear();renderer.render(scene,camera);POST.fo=0;renderPost(camera);autofocus(0);return 'ok';}};
  /* 搭建途中显卡把画面收回去了：不揭幕，留着提示和“重新加载” */
  if(HALTED)return;
  $('veil').classList.add('gone');D.ready=true;
  performance.mark&&performance.mark('qj-ready');
  /* 揭幕之后高清贴图才到：每帧换三张，免得一下子卡住一帧；全部换完，再用高清图给远处的楼重拍一次 */
  /* 换图和重拍那几帧的帧间隔不算进自动降档的统计：那是一次性的上传开销，不是场景跑不动 */
  let upQ=null,upShoot=false,upSkip=0;
  if(TEX_HI)TEX_HI.then(m=>{if(m&&!HALTED&&PHOTO.some(p=>m[p.key]&&TEX[p.key].image!==m[p.key]))upQ=PHOTO.map(p=>p.key);});
  const upgradeStep=()=>{
    if(upShoot){upShoot=false;upSkip=2;const n=buildImpostor(g1,MU);m2.material.uniforms.tImp.value=n.tex;imp.rt.dispose();n.geo.dispose();imp=n;window.__c.imp=n;performance.mark&&performance.mark('qj-hi');return;}
    if(!upQ)return;let k=0;while(upQ.length&&k<3){const key=upQ.shift();if(texUpgrade(key)){renderer.initTexture(TEX[key]);k++;}}
    upSkip=2;
    if(!upQ.length){upQ=null;upShoot=true;}};
  window.__c.upgradeStep=upgradeStep;
  /* 主循环：帧时间长了就降一点分辨率和细节范围，宽裕了再升回来 */
  let last=performance.now(),acc=0,nf=0,slow=0,fast=0,fpsT=0,fpsN=0,longN=0;
  /* 跑不动时依次让步：先缩细节范围，再降分辨率，最后连景深也关掉 */
  /* 跑不动时依次让步：先少画远处的细节，再关景深（省下约三成），最后才降分辨率 */
  const degrade=()=>{if(LODQ.k>0.62)LODQ.k=Math.max(0.6,LODQ.k-0.14);else if(POST.dofOn){POST.dofOn=false;resize(true);}else if(scale>0.5){scale=Math.max(0.5,scale-0.12);resize(false);}};
  const tick=tn=>{requestAnimationFrame(tick);const raw=(tn-last)/1000;last=tn;if(D.frozen||document.hidden)return;const dt=Math.min(raw,0.1);D.now+=dt;
    resize(false);upgradeStep();frame(D.now,dt);
    if(upSkip>0){upSkip--;acc=0;nf=0;longN=0;return;}
    /* 标题卡片从画面真正出现在眼前才开始计时 */
    if(!quietArmed){quietArmed=true;armQuiet(11000);}
    /* 从后台切回来、或窗口被挡住时，浏览器会把动画限到每秒一两帧：偶尔一帧很长不算卡；连着四帧都这么长，那是真跑不动，直接降一档 */
    if(raw>0.2){acc=0;nf=0;fast=0;fpsT=0;fpsN=0;if(++longN>=4){longN=0;degrade();}return;}
    longN=0;acc+=raw;nf++;fpsT+=raw;fpsN++;
    if(acc>1.5){const ft=acc/nf;acc=0;nf=0;
      if(ft>1/40){slow++;fast=0;if(slow>=2){slow=0;degrade();}}
      else if(ft<1/57){fast++;slow=0;if(fast>=6){fast=0;if(LODQ.k<1)LODQ.k=Math.min(1,LODQ.k+0.1);else if(scale<(SMALL?0.75:1)){scale=Math.min(1,scale+0.1);resize(false);}}}
      else{slow=0;fast=0;}}
    if(fpsT>1){$('stats').innerHTML=base+` · <span>${Math.round(fpsN/fpsT)} 帧/秒</span>`;fpsT=0;fpsN=0;}
  };
  requestAnimationFrame(tn=>{last=tn;requestAnimationFrame(tick);});
}
/* ───────────── 界面 ───────────── */
let quietT=0,quietArmed=false,quietLeft=11000,quietAt=0;
function quiet(){clearTimeout(quietT);$('card').classList.add('quiet');$('scrimTop').classList.add('quiet');}
/* 介绍卡片在眼前停留十一秒；切到后台就暂停，回来接着走剩下的 */
function armQuiet(ms){clearTimeout(quietT);if($('card').classList.contains('quiet'))return;quietLeft=ms;quietAt=performance.now();quietT=setTimeout(quiet,ms);}
document.addEventListener('visibilitychange',()=>{if(!quietArmed)return;
  if(document.hidden){clearTimeout(quietT);quietLeft=Math.max(0,quietLeft-(performance.now()-quietAt));}else armQuiet(quietLeft);});
$('strum').addEventListener('click',()=>{if(D.ready)strum(1,true);});
$('director').addEventListener('click',e=>{D.auto=!D.auto;e.currentTarget.setAttribute('aria-pressed',D.auto?'true':'false');if(D.auto&&D.t>=1)cutTo((D.i+1)%SHOTS.length);quiet();});
$('sound').addEventListener('click',e=>{const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';let ok=false;
  try{ok=audioSet(on);}catch(err){console.warn(err);ok=false;}
  if(!ok&&on){b.textContent='这里放不了声音';b.disabled=true;return;}
  b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'关闭声音':'开启声音';});
{let pid=null,px=0,py=0,moved=0,t0=0;
  canvas.addEventListener('pointerdown',e=>{pid=e.pointerId;px=e.clientX;py=e.clientY;moved=0;t0=performance.now();try{canvas.setPointerCapture(pid);}catch(_){}canvas.classList.add('drag');});
  canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    const k=camera.fov*Math.PI/180/(canvas.clientHeight||600)*1.25;D.yaw=clamp(D.yaw+dx*k,-2.4,2.4);D.pitch=clamp(D.pitch+dy*k,-1.15,1.15);D.lastLook=D.now;});
  const up=e=>{if(e.pointerId!==pid)return;pid=null;canvas.classList.remove('drag');if(e.type==='pointerup'&&moved<7&&performance.now()-t0<400&&D.ready)strum(1,true);if(moved>=7)quiet();};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);}
window.addEventListener('keydown',e=>{if(!D.ready||e.metaKey||e.ctrlKey||e.altKey)return;const tag=(e.target&&e.target.tagName)||'';
  if(e.code==='Space'&&tag!=='BUTTON'){e.preventDefault();strum(1,true);}
  else if(e.code==='ArrowRight'){cutTo((D.i+1)%SHOTS.length);quiet();}else if(e.code==='ArrowLeft'){cutTo((D.i+SHOTS.length-1)%SHOTS.length);quiet();}});
$('shotBtn').addEventListener('click',()=>{if(D.ready){cutTo((D.i+1)%SHOTS.length);quiet();}});
window.addEventListener('resize',()=>resize(false));
document.addEventListener('visibilitychange',()=>{if(!AUD.ctx)return;if(document.hidden)AUD.ctx.suspend();else if(AUD.on)AUD.ctx.resume();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();D.frozen=true;halt('显卡把画面收回去了，重新加载就能再搭一遍。');});
init().catch(e=>{console.error(e);halt('画面没能搭起来：'+(e&&e.message?e.message:e)+'。\n重新加载再试一次。');});
