/* ───────────── 运行时材质：烘焙光 × 实拍贴图，加上灯和纸门在漆面、地板上的反光 ───────────── */
const NR=4;
const G={uTime:{value:0},uLmGain:{value:1},uSpec:{value:1},uAmb:{value:new THREE.Vector3(0.030,0.019,0.011)},uFog:{value:new THREE.Vector4(0.0105,104,132,0.024)},uDet:{value:new THREE.Vector2(18,29)},
  uFogA:{value:new THREE.Vector3(0.050,0.022,0.008)},uFogB:{value:new THREE.Vector3(0.012,0.010,0.012)},uPane:{value:new THREE.Vector4(PANE.w,PANE.h,PANE.cx,PANE.cy)},uPulse:{value:0},uWave:{value:new THREE.Vector4(0,6,0,0)},uWaveO:{value:new THREE.Vector3()}};
const VS_MOD=`
attribute vec2 aLm; attribute vec3 aTint; attribute vec3 aSlide; attribute vec3 aGlow; attribute vec3 aMeta;
attribute float aMask; attribute vec4 aOpen; attribute vec4 aVar;
uniform vec4 uWave; uniform vec3 uWaveO; varying float vWave;
varying vec3 vL; varying vec3 vN; varying vec2 vUv; varying vec2 vLm; varying vec3 vTint; varying vec3 vGlow; varying vec3 vCamL; varying vec3 vW; varying vec4 vVar; varying float vMode;
void main(){
  float door=aMeta.z; float op=door<0.5?0.0:(door<1.5?aOpen.x:(door<2.5?aOpen.y:(door<3.5?aOpen.z:aOpen.w)));
  vec3 p=position+aSlide*op;
  #ifdef USE_INSTANCING
  mat4 im=instanceMatrix;
  #else
  mat4 im=mat4(1.0);
  #endif
  vec4 w=modelMatrix*im*vec4(p,1.0);
  vL=p; vN=normal; vUv=uv; vLm=aLm; vTint=aTint; vGlow=aGlow; vW=w.xyz; vVar=aVar; vMode=aMeta.y;
  vCamL=transpose(mat3(im))*(cameraPosition-im[3].xyz);
  float wd=(length(w.xyz-uWaveO)-uWave.x)/uWave.y; vWave=uWave.z*exp(-wd*wd);
  float tag=aMeta.x; float vis=1.0;
  if(tag>0.5) vis=mod(floor(aMask/exp2(tag-1.0)),2.0);
  gl_Position=vis<0.5?vec4(2.0,2.0,2.0,1.0):projectionMatrix*viewMatrix*w;
}`;
const FS_COMMON=`
uniform vec4 uFog; uniform vec3 uFogA; uniform vec3 uFogB;
vec3 applyFog(vec3 col,float d){ float f=max(1.0-exp(-d*uFog.x),smoothstep(uFog.y,uFog.z,d)); vec3 fc=mix(uFogA,uFogB,smoothstep(18.0,110.0,d)); return mix(col,fc,f); }
float haze(float d){ return 1.0-exp(-d*uFog.w); }
vec3 lampTint(vec4 v,float pulse,float t){ float g=v.y*(1.0+pulse*(0.5*sin(t*31.0+v.x*40.0)+0.5*sin(t*17.0+v.x*90.0))*0.4);
  return g*(v.z>=0.0?mix(vec3(1.0),vec3(1.16,0.80,0.54),v.z):mix(vec3(1.0),vec3(0.78,0.98,1.26),-v.z)); }`;
const FS_MOD=`
uniform sampler2D tAlb; uniform sampler2D tNrm; uniform sampler2D tRgh; uniform sampler2D tLm;
uniform vec4 uMat; uniform vec4 uMat2;
uniform vec4 uLampP[NL]; uniform vec4 uLampC[NL];
#if NRC>0
uniform vec3 uRc[NRC]; uniform vec3 uRn[NRC]; uniform vec3 uRu[NRC]; uniform vec3 uRv[NRC]; uniform vec3 uRcol[NRC]; uniform vec2 uRh[NRC];
#endif
#ifdef PAINT
uniform sampler2D tAlt;
#endif
uniform vec2 uDet;
uniform vec2 uZone; uniform float uLmGain; uniform float uSpec; uniform float uTime; uniform float uPulse; uniform vec3 uAmb; uniform vec4 uPane;
varying vec3 vL; varying vec3 vN; varying vec2 vUv; varying vec2 vLm; varying vec3 vTint; varying vec3 vGlow; varying vec3 vCamL; varying vec3 vW; varying vec4 vVar; varying float vMode; varying float vWave;
${FS_COMMON}
float gridLine(vec2 uv,float hw,float soft){
  vec2 g=uv/uPane.xy*uPane.zw; vec2 f=abs(fract(g+0.5)-0.5)*uPane.xy/uPane.zw;
  vec2 aa=fwidth(uv)*0.75+soft;
  vec2 l=1.0-smoothstep(vec2(hw),vec2(hw)+aa,f);
  vec2 inside=step(vec2(0.02),g)*step(g,uPane.zw-0.02);
  return max(l.x,l.y)*inside.x*inside.y;
}
float ggx(vec3 N,vec3 V,vec3 L,float a,float aw){
  vec3 H=normalize(L+V); float ndh=max(dot(N,H),0.0), ndl=max(dot(N,L),0.0), ndv=max(dot(N,V),0.02);
  float a2=aw*aw, d=ndh*ndh*(a2-1.0)+1.0; float D=a2/(3.14159*d*d);
  float k=a*0.5+0.02; float Gv=1.0/((ndv*(1.0-k)+k)*(ndl*(1.0-k)+k)*4.0);
  return D*Gv*ndl;
}
void main(){
  float kind=uMat2.x, dist=length(vW-cameraPosition);
  /* alpha：细件输出“还剩几成”，只给多重采样按覆盖率淡出用（远处的细栏杆不再闪，也不会突然冒出来），不写进画面；其余写“隔着多少薄雾”，后期拿去做光晕 */
  #ifdef DETAIL
  #ifdef DETAIL_C
  float dd=length(vCamL-vec3(0.0,1.65,0.0));   /* 房间：按屋心到镜头的距离，整间屋的细件一起淡，和换模型用的是同一个距离 */
  #else
  float dd=dist;
  #endif
  float outA=1.0-smoothstep(uDet.x,uDet.y,dd); if(outA<=0.0) discard;
  #else
  float outA=haze(dist);
  #endif
  if(kind>2.5){ gl_FragColor=vec4(applyFog(vec3(0.0035,0.003,0.003),dist),outA); return; }
  vec3 tex=texture2D(tAlb,vUv).rgb;
  #ifdef PAINT
  if(vMode>4.5&&vVar.w>0.5) tex=texture2D(tAlt,vec2(vUv.x,vUv.y-(vVar.w>1.5?0.0:0.5))).rgb;
  #endif
  vec3 alb=tex*vTint;
  vec3 Ng=normalize(vN);
  #ifdef LITE
  vec3 N=Ng;
  #else
  vec3 nt=texture2D(tNrm,vUv).xyz*2.0-1.0; nt.xy*=uMat.z;
  vec3 dp1=dFdx(vL), dp2=dFdy(vL); vec2 du1=dFdx(vUv), du2=dFdy(vUv);
  vec3 dp2p=cross(dp2,Ng), dp1p=cross(Ng,dp1);
  vec3 T=dp2p*du1.x+dp1p*du2.x, Bt=dp2p*du1.y+dp1p*du2.y;
  float im=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-12));
  vec3 N=normalize(T*im*nt.x+Bt*im*nt.y+Ng*nt.z);
  #endif
  float rough=clamp(texture2D(tRgh,vUv).g*uMat.x+uMat.y,0.06,1.0), a=rough*rough;
  vec3 V=normalize(vCamL-vL);
  vec3 lampGain=lampTint(vVar,uPulse,uTime)*(1.0+vWave);
  vec3 lm=texture2D(tLm,vLm).rgb*uLmGain*lampGain;
  float ax=max(abs(vL.x),abs(vL.z)); float zone=ax<uZone.x?1.0:(ax>uZone.y?2.0:0.0);
  vec3 F0=mix(vec3(uMat.w),alb,uMat2.y);
  float fres=pow(1.0-max(dot(N,V),0.0),5.0);
  vec3 spec=vec3(0.0), Ld=vec3(0.0);
  for(int i=0;i<NL;i++){
    vec3 L=uLampP[i].xyz-vL; float d2=dot(L,L), d=sqrt(d2); L/=d;
    float same=1.0-min(abs(zone-uLampC[i].w),1.0);
    float e=same/max(d2,0.04);
    Ld+=L*e*dot(uLampC[i].rgb,vec3(0.33));
    float aw=clamp(a+uLampP[i].w/(2.0*d),0.0,1.0);
    spec+=uLampC[i].rgb*e*ggx(N,V,L,a,aw);
  }
  #if NRC>0
  vec3 Rv=reflect(-V,N);
  for(int i=0;i<NRC;i++){
    float side=dot(vL-uRc[i],uRn[i]); if(side<=0.02) continue;
    float dn=dot(Rv,uRn[i]); float t=dn<-1e-3?-side/dn:60.0;
    vec3 q=vL+Rv*t-uRc[i]; vec2 qc=clamp(vec2(dot(q,uRu[i]),dot(q,uRv[i])),-uRh[i],uRh[i]);
    vec3 lp=uRc[i]+uRu[i]*qc.x+uRv[i]*qc.y; vec3 L=lp-vL; float d2=dot(L,L), d=sqrt(d2); L/=d;
    float cosl=max(dot(-L,uRn[i]),0.0);
    float aw=clamp(a+0.35*min(uRh[i].x,uRh[i].y)/d,0.0,1.0);
    spec+=uRcol[i]*(uRh[i].x*uRh[i].y*4.0)*cosl/max(d2,0.05)*ggx(N,V,L,a,aw)*0.6;
    Ld+=L*cosl*0.4/max(d2,0.3);
  }
  #endif
  spec*=(F0+(1.0-F0)*fres)*uSpec*lampGain*smoothstep(0.0,0.05,dot(lm,vec3(0.4))+0.02);
  float ll=length(Ld); vec3 Ldn=ll>1e-5?Ld/ll:Ng;
  #ifdef LITE
  float bump=1.0;
  #else
  float bump=clamp(1.0+(dot(N,Ldn)-dot(Ng,Ldn))*0.9,0.45,1.6);
  #endif
  vec3 col;
  if(kind<0.5){
    col=alb*(1.0-uMat2.y)*(lm*bump+uAmb*(0.62+0.38*Ng.y)*(0.5+0.5*vVar.y))+spec;
  } else if(kind<1.5){
    vec3 fib=texture2D(tAlb,vUv*1.7).rgb;
    col=fib*(lm*0.82+uAmb)+vGlow*fib*fib*0.34*lampGain;
    float soft=vMode>1.5?1.0:0.0;
    float ln=vMode>1.5?gridLine(vUv,0.0035,0.007)*0.5:(vMode>0.5&&uMat2.w>0.5?gridLine(vUv,0.0035,0.0):0.0);
    col=mix(col,(soft>0.5?col*0.25:vec3(0.30,0.19,0.11)*(lm+uAmb)),ln);
  } else {
    col=tex*vGlow*lampGain*(0.75+0.25*bump)+tex*lm*0.2;
  }
  col=applyFog(col,dist);
  gl_FragColor=vec4(col,outA);
}`;
/* 每种材质的参数：贴图、粗糙度（缩放、偏移）、法线强度、F0、类型（0 普通 1 纸 2 灯罩 3 暗面）、金属度 */
function matParams(name){
  const T=TEX;
  switch(name){
    case 'floor':return {a:T.floor_d,n:T.floor_n,r:T.floor_r,m:[0.75,-0.02,1.0,0.05],k:0};
    case 'tatami':return {a:T.tatami_d,n:T.tatami_n,r:T.tatami_r,m:[1.0,0.1,1.2,0.035],k:0};
    case 'wood':return {a:T.wood_d,n:T.wood_n,r:T.wood_r,m:[0.85,0.0,0.8,0.04],k:0};
    case 'cedar':return {a:T.cedar_d,n:T.cedar_n,r:T.cedar_r,m:[1.0,0.1,0.8,0.04],k:0};
    case 'plaster':return {a:T.plaster_d,n:T.plaster_n,r:T.plaster_r,m:[1.0,0.0,1.0,0.03],k:0};
    case 'lacq':return {a:T.lacq_d,n:T.lacq_n,r:T.lacq_r,m:[0.5,0.0,0.5,0.06],k:0};
    case 'paper':return {a:T.paper,n:T.flatN,r:T.rHigh,m:[1,0,0,0.03],k:1};
    case 'fusuma':return {a:T.fusuma,alt:T.fusuma2,n:T.flatN,r:T.rMid,m:[0.75,0,0,0.05],k:0};
    case 'heri':return {a:T.heri,n:T.flatN,r:T.rHigh,m:[1,0,0,0.03],k:0};
    case 'cloth':return {a:T.cloth,n:T.flatN,r:T.rHigh,m:[1,0,0,0.03],k:0};
    case 'tile':return {a:T.tile,n:T.tileN,r:T.rLow,m:[1.0,0.05,1.0,0.06],k:0};
    case 'brass':return {a:T.brass,n:T.flatN,r:T.rLow,m:[1.0,0.05,0,0.04],k:0,metal:1};
    case 'lampPaper':return {a:T.lampPaper,n:T.flatN,r:T.rHigh,m:[1,0,0,0.03],k:2};
    default:return {a:T.white,n:T.flatN,r:T.rHigh,m:[1,0,0,0.02],k:3};
  }
}
/* 模块共用的那组 uniform：光照图、灯、发光矩形 */
/* 桥、筝台、屋顶这些不分远近模型的构件，细件淡出的距离单独定（房间的要赶在换成远景模型之前淡完） */
const DET_S={value:new THREE.Vector2(18,29)};
function moduleUniforms(B,lm,nl){
  const LP=[],LC=[],Rc=[],Rn=[],Ru=[],Rv=[],Rcol=[],Rh=[];
  for(let i=0;i<nl;i++){const l=B.lamps[i];LP.push(l?new THREE.Vector4(l.p[0],l.p[1],l.p[2],l.radius):new THREE.Vector4(0,-999,0,0.1));LC.push(l?new THREE.Vector4(l.c[0]*l.power,l.c[1]*l.power,l.c[2]*l.power,l.room):new THREE.Vector4(0,0,0,0));}
  for(let i=0;i<NR;i++){const r=B.rects[i];Rc.push(r?new THREE.Vector3(...r.c):new THREE.Vector3(0,-999,0));Rn.push(r?new THREE.Vector3(...r.n):new THREE.Vector3(0,1,0));
    Ru.push(r?new THREE.Vector3(...vnorm(r.u)):new THREE.Vector3(1,0,0));Rv.push(r?new THREE.Vector3(...vnorm(r.v)):new THREE.Vector3(0,0,1));Rcol.push(r?new THREE.Vector3(...r.color):new THREE.Vector3());Rh.push(r?new THREE.Vector2(r.hu,r.hv):new THREE.Vector2(0.01,0.01));}
  return {nl,nr:Math.min(B.rects.length,NR),tLm:{value:lm.tex},uLampP:{value:LP},uLampC:{value:LC},uRc:{value:Rc},uRn:{value:Rn},uRu:{value:Ru},uRv:{value:Rv},uRcol:{value:Rcol},uRh:{value:Rh},uZone:{value:new THREE.Vector2(B.zone?B.zone[0]:0,B.zone?B.zone[1]:1e9)}};
}
/* lite = 远处用的省事版：不做法线贴图和纸门反光，只算前 nl 盏灯 */
function makeMaterials(geo,MU,lite,nl,roomDet){
  const {nl:nAll,nr,uRc,uRn,uRu,uRv,uRcol,uRh,...U}=MU,n=Math.min(nl||nAll,nAll),nrc=lite?0:nr,cut=u=>({value:u.value.slice(0,nrc)});
  const RU=nrc?{uRc:cut(uRc),uRn:cut(uRn),uRu:cut(uRu),uRv:cut(uRv),uRcol:cut(uRcol),uRh:cut(uRh)}:{};
  return geo.userData.mats.map((name,gi)=>{const p=matParams(name),defines={NL:n,NRC:nrc},det=!!(geo.userData.detail&&geo.userData.detail[gi]);
    if(lite)defines.LITE=1;if(det){defines.DETAIL=1;if(roomDet)defines.DETAIL_C=1;}if(p.alt)defines.PAINT=1;
    const m=new THREE.ShaderMaterial({vertexShader:VS_MOD,fragmentShader:FS_MOD,defines,uniforms:{...G,...U,...RU,uLampP:{value:U.uLampP.value.slice(0,n)},uLampC:{value:U.uLampC.value.slice(0,n)},tAlb:{value:p.a},tNrm:{value:p.n},tRgh:{value:p.r},...(p.alt?{tAlt:{value:p.alt}}:{}),uMat:{value:new THREE.Vector4(...p.m)},uMat2:{value:new THREE.Vector4(p.k,p.metal||0,0,lite?1:0)}}});
    /* 细件的 alpha 只用来算覆盖率；混合方式设成“颜色照写、alpha 不动”，画面 alpha 里的薄雾量就不会被它盖掉 */
    if(det){m.alphaToCoverage=true;m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.ZeroFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor;}
    return m;});
}
/* 给一份几何配上实例属性，做成可以摆很多份的网格 */
function instanced(geoSrc,mats,cap){
  const g=new THREE.BufferGeometry();g.setIndex(geoSrc.index);for(const k of Object.keys(geoSrc.attributes))g.setAttribute(k,geoSrc.attributes[k]);
  for(const gr of geoSrc.groups)g.addGroup(gr.start,gr.count,gr.materialIndex);
  const mk=(n,fill)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*n).fill(fill),n);a.setUsage(THREE.DynamicDrawUsage);return a;};
  g.setAttribute('aMask',mk(1,1048575));g.setAttribute('aOpen',mk(4,0));g.setAttribute('aVar',mk(4,0));
  const m=new THREE.InstancedMesh(g,mats,cap);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.matrixAutoUpdate=false;m.cap=cap;
  for(let i=0;i<cap;i++)g.attributes.aVar.array[i*4+1]=1;
  return m;
}
/* 远景替身：整层楼拍成几张正投影照片，贴在一个盒子上 */
const VS_IMP=`
attribute float aTag; attribute float aMask; attribute vec4 aVar;
uniform vec4 uWave; uniform vec3 uWaveO; varying float vWave;
varying vec2 vUv; varying vec3 vW; varying vec4 vVar;
void main(){
  vec4 w=modelMatrix*instanceMatrix*vec4(position,1.0); vUv=uv; vW=w.xyz; vVar=aVar;
  float wd=(length(w.xyz-uWaveO)-uWave.x)/uWave.y; vWave=uWave.z*exp(-wd*wd);
  float vis=1.0; if(aTag>0.5) vis=mod(floor(aMask/exp2(aTag-1.0)),2.0);
  gl_Position=vis<0.5?vec4(2.0,2.0,2.0,1.0):projectionMatrix*viewMatrix*w;
}`;
const FS_IMP=`
uniform sampler2D tImp; uniform float uTime; uniform float uPulse;
varying vec2 vUv; varying vec3 vW; varying vec4 vVar; varying float vWave;
${FS_COMMON}
void main(){
  vec3 c=texture2D(tImp,vUv).rgb*lampTint(vVar,uPulse,uTime)*(1.0+vWave); float dist=length(vW-cameraPosition);
  gl_FragColor=vec4(applyFog(c,dist),haze(dist));
}`;
