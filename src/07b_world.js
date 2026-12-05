/* ───────────── 世界：竖井四周的塔群、横躺的楼、漂浮的小楼、楼梯；在高度方向上无限循环 ───────────── */
const WORLD={towers:[],fins:[],statics:[],keep:[],obs:[],cell:new Map(),hero:null,counts:{rooms:0,stairs:0}};
const DIRS=[[0,1],[1,0],[0,-1],[-1,0]];
const QR=[];for(let f=0;f<2;f++)for(let r=0;r<4;r++){const c=Math.round(Math.cos(r*TAU/4)),s=Math.round(Math.sin(r*TAU/4));QR.push(f?[c,0,s,0,-1,0,s,0,-c]:[c,0,-s,0,1,0,s,0,c]);}
const cellKey=(i,k)=>i+','+k,modN=j=>((j%NS)+NS)%NS;
const rollDoor=R=>{const a=R();return a<0.56?0:a<0.76?0.25+R()*0.5:1;};
const rollGain=R=>{const g=R();return g<0.13?0.05+R()*0.1:g<0.4?0.3+R()*0.3:0.72+R()*0.42;};
/* 后加的随机量（明暗结构、障壁画、门全开的屋子）单独用一个发生器，原来的楼群布局一格不动 */
const VR=rng(90210);
/* gm = 这间屋所在位置的明暗倍数；open = 三面门全开的概率；pv = 挂哪幅障壁画（0 松 1 竹 2 枫） */
function mkStorey(R,j,kind,gm=1,open=0.05){
  const g=kind?0.75+R()*0.3:rollGain(R),st={j,kind,mask:1048575,g,gT:g,pg:g,gm,dk:0,op:open,pv:0,o:[0,0,0,0],oT:[0,0,0,0],po:[0,0,0,0],pend:0,seed:R(),warm:Math.pow(R(),2.2)*0.9,fixed:false,props:0};
  if(!kind){for(let s=0;s<3;s++)st.o[s]=st.oT[s]=rollDoor(R);st.props=(R()<0.7?1:0)|(R()<0.55?2:0)|(R()<0.65?4:0);
    st.g=st.gT=st.pg=g*gm;const q=VR();st.pv=q<0.5?0:q<0.77?1:2;
    if(VR()<open){for(let s=0;s<3;s++)st.o[s]=st.oT[s]=1;st.g=st.gT=st.pg=Math.max(st.g,0.85);}}
  return st;
}
function quat9(q,out){const m=new THREE.Matrix4().makeRotationFromQuaternion(q).elements;out[0]=m[0];out[1]=m[1];out[2]=m[2];out[3]=m[4];out[4]=m[5];out[5]=m[6];out[6]=m[8];out[7]=m[9];out[8]=m[10];return out;}

function genWorld(){
  const R=rng(20261205),W=WORLD,KR=1.8;
  W.keep=shotKeepPoints();
  W.obs=[{x0:-8.6,x1:8.6,z0:-8.6,z1:8.6,y0:-5,y1:7.5},{x0:-2.4,x1:2.4,z0:2.8,z1:14.4,y0:-2.6,y1:5.2},{x0:-14.4,x1:-2.8,z0:-2.4,z1:2.4,y0:-2.6,y1:5.2}];
  const overlap=(a,b,pad)=>{if(a.x1+pad<b.x0||b.x1+pad<a.x0||a.z1+pad<b.z0||b.z1+pad<a.z0)return false;for(const sh of [-PER,0,PER])if(!(a.y1+sh+pad<b.y0||b.y1+pad<a.y0+sh))return true;return false;};
  const free=(bb,pad=0.7)=>{for(const o of W.obs)if(overlap(bb,o,pad))return false;const cy=(bb.y0+bb.y1)/2,hy=(bb.y1-bb.y0)/2+KR;
    for(const p of W.keep){if(p[0]>bb.x0-KR&&p[0]<bb.x1+KR&&p[2]>bb.z0-KR&&p[2]<bb.z1+KR){let dy=p[1]-cy;dy-=PER*Math.round(dy/PER);if(Math.abs(dy)<hy)return false;}}return true;};
  /* —— 塔的位置和朝向 —— */
  for(let i=-6;i<=6;i++)for(let k=-6;k<=6;k++){const ring=Math.max(Math.abs(i),Math.abs(k));if(ring<3)continue;
    const hero=i===0&&k===3,west=i===-3&&k===0,p=ring===3?0.88:ring===4?0.62:ring===5?0.42:0.26;if(!hero&&!west&&R()>p)continue;
    let r=Math.floor(R()*4);
    if(ring===3){const w=Math.abs(k)>=Math.abs(i)?(k>0?2:0):(i>0?3:1),a=R(),sL=a<0.4?0:a<0.8?2:a<0.93?1:3;r=(w-sL+4)%4;}
    if(hero)r=0;if(west)r=1;
    const T={i,k,x:i*PITCH,z:k*PITCH,r,flip:!hero&&!west&&R()<0.14,a0:0,a1:0,t0:-99,dur:1,still:hero,anchor:hero||west,ev:[1,1,2,2,3,0][Math.floor(R()*6)],ph:Math.floor(R()*3),st:[],cuts:[],dist:Math.hypot(i,k)*PITCH,seed:R()};
    /* 每座塔的脾气：2 灯火通明、门开得多；1 冷清，大半熄着；0 寻常。贴着竖井的那一圈是近景，冷清的少放。tw 是整座塔的色温偏移（少数偏冷白），bk 是沿高度明暗起伏的两个周期 */
    {const m=VR();T.mood=T.anchor?2:ring===3?(m<0.3?2:m<0.38?1:0):m<0.22?2:m<0.5?1:0;T.tw=VR()<0.12?-0.55:(VR()-0.4)*0.5;T.bk=[5+Math.floor(VR()*5),VR()*TAU,2+Math.floor(VR()*3),VR()*TAU];}
    W.cell.set(cellKey(i,k),T);W.towers.push(T);}
  const cut=(i,k,slot,w)=>{const T=W.cell.get(cellKey(i,k));if(!T)return;T.flip=false;T.cuts.push({s:modN(slot),sb:modN(slot-1),sL:(w-T.r+4)%4});};
  /* —— 筝台和两座桥 —— */
  const I9=QR[0];
  W.statics.push({kind:'stage',Q:I9,p:[0,0,0]},{kind:'deck',Q:QR[0],p:[0,0,PITCH]},{kind:'deck',Q:QR[0],p:[0,0,2*PITCH]},{kind:'deck',Q:QR[1],p:[-PITCH,0,0]},{kind:'deck',Q:QR[1],p:[-2*PITCH,0,0]});
  cut(0,3,0,2);cut(-3,0,0,1);
  /* —— 横跨竖井的楼梯 —— */
  let made=0;
  const nearY=()=>R()<0.62?lerp(-64,46,R()):(R()-0.5)*PER;
  for(let tries=0;tries<1400&&made<14;tries++){
    const ax=R()<0.5?'z':'x',line=Math.floor(R()*5)-2,dir=R()<0.5?1:-1,j0=Math.round(nearY()/SH),boxes=[];
    for(let f=0;f<5;f++){const al=(-2+f)*PITCH*dir,y=(j0+f)*SH,x=ax==='z'?line*PITCH:al,z=ax==='z'?al:line*PITCH,hx=ax==='z'?1.05:2.88,hz=ax==='z'?2.88:1.05;boxes.push({x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz,y0:y-0.5,y1:y+SH+2.3,p:[x,y,z]});}
    if(!boxes.every(b=>free(b,0.5)))continue;
    const r=ax==='z'?(dir>0?0:2):(dir>0?1:3);
    for(const b of boxes){W.obs.push(b);W.statics.push({kind:'stair',Q:QR[r],p:b.p});}
    if(ax==='z'){cut(line,-3*dir,j0,dir>0?0:2);cut(line,3*dir,j0+5,dir>0?2:0);}else{cut(-3*dir,line,j0,dir>0?1:3);cut(3*dir,line,j0+5,dir>0?3:1);}
    made++;
  }
  W.counts.stairs=made;
  /* —— 横躺在竖井里的楼：沿自己的轴线滑动 —— */
  const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),eu=new THREE.Euler();
  made=0;
  for(let tries=0;tries<1400&&made<14;tries++){
    const ax=R()<0.5?'x':'z',line=(Math.floor(R()*5)-2)*PITCH,yc=nearY(),n=3+Math.floor(R()*3),sg=R()<0.5?1:-1,L=n*SH+1.75,om=Math.floor((13.3-L/2)/SH);
    const bb=ax==='x'?{x0:-13.4,x1:13.4,z0:line-3.83,z1:line+3.83,y0:yc-3.83,y1:yc+3.83}:{x0:line-3.83,x1:line+3.83,z0:-13.4,z1:13.4,y0:yc-3.83,y1:yc+3.83};
    if(!free(bb))continue;W.obs.push(bb);
    eu.set(ax==='z'?sg*Math.PI/2:0,0,ax==='x'?-sg*Math.PI/2:0);qA.setFromEuler(eu);eu.set(0,Math.floor(R()*4)*TAU/4,0);qB.setFromEuler(eu);qA.multiply(qB);
    const F={cluster:false,Q:quat9(qA,new Float32Array(9)),c:ax==='x'?[0,yc,line]:[line,yc,0],ax:ax==='x'?[1,0,0]:[0,0,1],d0:-L/2,om,a0:0,a1:0,t0:-99,dur:1,st:[]};
    F.a0=F.a1=om?Math.floor(R()*(2*om+1))-om:0;const e=R()<0.35?1:2;
    for(let m=0;m<n;m++){const st=mkStorey(R,m,0);st.mask=4095+((m%e===0?15:0)<<12)+(st.props<<16);F.st.push(st);}
    F.st.push(mkStorey(R,n,1));W.fins.push(F);made++;
  }
  /* —— 歪着漂浮的小楼：拨弦时翻一个身 —— */
  made=0;
  for(let tries=0;tries<1400&&made<10;tries++){
    const c=[(R()-0.5)*12.4,nearY(),(R()-0.5)*12.4],bb={x0:c[0]-7,x1:c[0]+7,z0:c[2]-7,z1:c[2]+7,y0:c[1]-7,y1:c[1]+7};
    if(!free(bb,0.3))continue;W.obs.push(bb);
    eu.set((R()-0.5)*2.2,R()*TAU,(R()-0.5)*2.2);const q=new THREE.Quaternion().setFromEuler(eu),n=1+Math.floor(R()*2);
    const F={cluster:true,Q:new Float32Array(9),qa:q.clone(),qb:q.clone(),spin:(R()<0.5?-1:1)*(0.025+R()*0.03),c,ax:null,d0:-(n*SH+1.75)/2,om:0,a0:0,a1:0,t0:-99,dur:1,st:[]};
    for(let m=0;m<n;m++){const st=mkStorey(R,m,0);st.mask=4095+(15<<12)+(st.props<<16);st.g=st.gT=st.pg=0.8+R()*0.35;F.st.push(st);}
    F.st.push(mkStorey(R,n,1));W.fins.push(F);made++;
  }
  /* —— 塔身：一段一段的楼层，段与段之间留缺口，段顶盖屋顶 —— */
  for(const T of W.towers){
    const present=new Uint8Array(NS),hero=T.anchor;let pos=hero?NS-10:Math.floor(R()*12),left=NS;const tops=[];
    while(left>0){let len=Math.min(left,7+Math.floor(R()*22));if(hero&&pos===NS-10)len=Math.max(len,26);len=Math.min(len,left);
      const gap=left-len<5?0:2+Math.floor(R()*3);for(let q=0;q<len;q++)present[modN(pos+q)]=1;
      tops.push(T.flip?modN(pos-1):modN(pos+len));
      pos+=len+gap;left-=len+gap;}
    const band=j=>clamp(0.5+0.32*Math.sin(TAU*T.bk[0]*j/NS+T.bk[1])+0.18*Math.sin(TAU*T.bk[2]*j/NS+T.bk[3]),0,1);
    /* 筝台上下那几层、贴着竖井的一圈，是镜头凑得最近的地方：不让它成片熄灯 */
    const inner=Math.max(Math.abs(T.i),Math.abs(T.k))===3&&T.mood!==1;
    for(let j=0;j<NS;j++)if(present[j]){const b=band(j),near=inner&&(j<=3||j>=NS-2);let gm=T.mood===2?1.0+0.3*b:T.mood===1?0.08+0.6*b*b:0.4+0.85*sstep(0.15,0.7,b);if(near)gm=Math.max(gm,0.85);
        const st=mkStorey(R,j,0,gm,T.mood===2||near?0.16:0.05);let ev=0;
        st.dk=near?0:T.mood===1?0.28:b<0.22?0.75:0;if(VR()<st.dk)st.g=st.gT=st.pg=0.012;   /* 整间熄灯 */
        st.warm=clamp(st.warm+T.tw,-0.6,1);
        if(T.ev>0&&(j+T.ph)%T.ev===0)for(let sL=0;sL<4;sL++){let w=(sL+T.r)%4;if(T.flip&&w%2===0)w=2-w;const d=DIRS[w];if(!W.cell.has(cellKey(T.i+d[0],T.k+d[1])))ev|=1<<sL;}
        st.mask=4095+(ev<<12)+(st.props<<16);T.st.push(st);W.counts.rooms++;}
    for(const j of tops)if(!present[j])T.st.push(mkStorey(R,j,1));
  }
  for(const F of W.fins)W.counts.rooms+=F.st.length-1;
  /* 开场那间屋：陈设齐全，灯全亮，门由镜头来开 */
  const H=W.cell.get(cellKey(0,3)),hs=H.st.find(s=>s.j===0&&!s.kind);hs.fixed=true;hs.g=hs.gT=hs.pg=1;hs.warm=0;hs.props=5;hs.mask=(hs.mask&65535)+(5<<16);hs.o=[0,0,0,0];hs.oT=[0,0,0,0];W.hero=hs;
  for(const dj of [1,NS-1]){const s=H.st.find(q=>q.j===dj&&!q.kind);if(s){s.fixed=true;s.g=s.gT=s.pg=0.95;}}
}

/* ───────────── 每帧：给看得见的每一层挑一档精度，写进实例缓冲 ───────────── */
const LODQ={r0:SMALL?12:30,r1:SMALL?30:80,k:1};
const BT={};
function batchOf(mesh){const g=mesh.geometry;return {mesh,M:mesh.instanceMatrix.array,K:g.attributes.aMask.array,O:g.attributes.aOpen?g.attributes.aOpen.array:null,V:g.attributes.aVar.array,n:0,cap:mesh.cap};}
function put(b,Q,x,y,z,mask,o,g,seed,warm,pv){
  const i=b.n++,M=b.M,a=i*16,c=i*4;
  M[a]=Q[0];M[a+1]=Q[1];M[a+2]=Q[2];M[a+3]=0;M[a+4]=Q[3];M[a+5]=Q[4];M[a+6]=Q[5];M[a+7]=0;M[a+8]=Q[6];M[a+9]=Q[7];M[a+10]=Q[8];M[a+11]=0;M[a+12]=x;M[a+13]=y;M[a+14]=z;M[a+15]=1;
  b.K[i]=mask;if(b.O){b.O[c]=o[0];b.O[c+1]=o[1];b.O[c+2]=o[2];b.O[c+3]=o[3];}b.V[c]=seed;b.V[c+1]=g;b.V[c+2]=warm;b.V[c+3]=pv||0;
}
function flush(b){const m=b.mesh,g=m.geometry;m.count=b.n;if(!b.n)return;
  for(const at of [m.instanceMatrix,g.attributes.aMask,g.attributes.aOpen,g.attributes.aVar]){if(!at)continue;at.clearUpdateRanges();at.addUpdateRange(0,b.n*at.itemSize);at.needsUpdate=true;}}
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_PL=[],_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_ax=new THREE.Vector3(),ZERO4=[0,0,0,0];
function worldUpdate(now,dt,camera){
  const W=WORLD,cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,B0=BT.m0,B1=BT.m1,B2=BT.m2,BR=BT.roof;
  for(const k in BT)BT[k].n=0;
  _pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
  for(let i=0;i<6;i++){const p=_fr.planes[i];_PL[i]=[p.normal.x,p.normal.y,p.normal.z,p.constant];}
  const RMAX=G.uFog.value.z+5,RMAX2=RMAX*RMAX,r0=LODQ.r0*LODQ.k,r1=LODQ.r1*LODQ.k,R0=r0*r0,R1=r1*r1,KD=1-Math.exp(-dt*2.1),KG=1-Math.exp(-dt*1.5),RAD=5.7;
  const emit=(Q,ox,oy,oz,mx,my,mz,st,mask)=>{
    const dx=mx-cx,dy=my-cy,dz=mz-cz,d2=dx*dx+dy*dy+dz*dz;if(d2>RMAX2)return;
    for(let p=0;p<6;p++){const pl=_PL[p];if(pl[0]*mx+pl[1]*my+pl[2]*mz+pl[3]<-RAD)return;}
    if(st.pend&&now>=st.pend){st.oT[0]=st.po[0];st.oT[1]=st.po[1];st.oT[2]=st.po[2];st.gT=st.pg;st.pend=0;}
    const o=st.o,oT=st.oT;o[0]+=(oT[0]-o[0])*KD;o[1]+=(oT[1]-o[1])*KD;o[2]+=(oT[2]-o[2])*KD;st.g+=(st.gT-st.g)*KG;
    if(st.kind){if(BR.n<BR.cap)put(BR,Q,ox,oy,oz,1048575,ZERO4,st.g,st.seed,st.warm*0.5);return;}
    let b=d2<R0?B0:d2<R1?B1:B2;if(b.n>=b.cap){b=b===B0?B1:B2;if(b.n>=b.cap){b=B2;if(b.n>=b.cap)return;}}
    put(b,Q,ox,oy,oz,mask,o,st.g,st.seed,st.warm,st.pv);
  };
  for(const T of W.towers){
    const hx=T.x-cx,hz=T.z-cz;if(hx*hx+hz*hz>RMAX2)continue;
    let off=T.a1;if(now<T.t0+T.dur){const u=(now-T.t0)/T.dur;off=u<=0?T.a0:lerp(T.a0,T.a1,easeIO(u));}T.off=off;
    const Q=QR[T.r+(T.flip?4:0)],fo=T.flip?1:0,nc=T.cuts.length;
    for(const st of T.st){
      let s=st.j+off;s-=NS*Math.round((s*SH+1.65-cy)/PER);let mask=st.mask;
      if(nc&&!st.kind){const si=modN(Math.round(s));for(let q=0;q<nc;q++){const c=T.cuts[q];if(si===c.s)mask&=~((1<<(c.sL*3+1))|(1<<(12+c.sL)));else if(si===c.sb)mask&=~(1<<(12+c.sL));}}
      emit(Q,T.x,(s+fo)*SH,T.z,T.x,s*SH+1.65,T.z,st,mask);
    }
  }
  for(const F of W.fins){
    const wy=PER*Math.round((cy-F.c[1])/PER),Q=F.Q;let off=F.a1;const run=now<F.t0+F.dur,u=run?clamp((now-F.t0)/F.dur,0,1):1;
    if(F.cluster){_q.copy(F.qa).slerp(F.qb,easeIO(u));_ax.set(0,1,0);_q2.setFromAxisAngle(_ax,now*F.spin);_q.multiply(_q2);quat9(_q,Q);off=0;}
    else if(run)off=lerp(F.a0,F.a1,easeIO(u));
    const yx=Q[3],yy=Q[4],yz=Q[5],sx=F.ax?F.ax[0]*off*SH:0,sz=F.ax?F.ax[2]*off*SH:0;
    for(const st of F.st){const d=st.j*SH+F.d0,ox=F.c[0]+yx*d+sx,oy=F.c[1]+wy+yy*d,oz=F.c[2]+yz*d+sz;emit(Q,ox,oy,oz,ox+yx*1.65,oy+yy*1.65,oz+yz*1.65,st,st.mask);}
  }
  for(const S of W.statics){const b=BT[S.kind],y=S.p[1]+PER*Math.round((cy-S.p[1])/PER),dx=S.p[0]-cx,dy=y-cy,dz=S.p[2]-cz;if(dx*dx+dy*dy+dz*dz>RMAX2||b.n>=b.cap)continue;put(b,S.Q,S.p[0],y,S.p[2],1048575,ZERO4,1,0.37,0);}
  for(const k in BT)flush(BT[k]);
}
/* ───────────── 拨弦：门一扇扇开合，塔上下错动，横楼滑行，小楼翻身 ───────────── */
let strumSeed=7;
function worldStrum(now){
  const R=rng(strumSeed++*7919+13),W=WORLD;
  for(const T of W.towers){
    if(!T.still&&R()<0.74){const d=(1+Math.floor(R()*3))*(R()<0.5?-1:1);T.a0=T.off===undefined?T.a1:T.off;T.a1=T.a1+d;T.t0=now+0.3+T.dist*0.03+R()*0.5;T.dur=2.5+Math.abs(d)*0.6+R()*0.9;}
    for(const st of T.st){if(st.kind||st.fixed||R()>0.62)continue;st.pend=now+0.15+T.dist*0.032+R()*1.1;st.po[0]=rollDoor(R);st.po[1]=rollDoor(R);st.po[2]=rollDoor(R);st.pg=R()<0.3?(R()<st.dk?0.012:rollGain(R)*st.gm):st.gT;
      if(R()<st.op){st.po[0]=st.po[1]=st.po[2]=1;st.pg=Math.max(st.pg,0.85);}}
  }
  for(const F of W.fins){
    if(F.cluster){const u=clamp((now-F.t0)/F.dur,0,1);_q.copy(F.qa).slerp(F.qb,easeIO(u));F.qa.copy(_q);_ax.set(R()<0.5?1:0,0,0);if(!_ax.x)_ax.z=1;_q2.setFromAxisAngle(_ax,(R()<0.5?-1:1)*Math.PI/2);F.qb.multiply(_q2);F.t0=now+0.4+R()*0.8;F.dur=3.2+R()*1.2;}
    else if(F.om){let t;do{t=Math.floor(R()*(2*F.om+1))-F.om;}while(t===F.a1);const u=clamp((now-F.t0)/F.dur,0,1);F.a0=lerp(F.a0,F.a1,easeIO(u));F.a1=t;F.t0=now+0.3+R()*0.6;F.dur=2.8+Math.abs(F.a1-F.a0)*0.7;}
    for(const st of F.st){if(st.kind||R()>0.6)continue;st.pend=now+0.3+R()*1.2;st.po[0]=rollDoor(R);st.po[1]=rollDoor(R);st.po[2]=rollDoor(R);st.pg=st.gT;}
  }
}

/* ───────────── 远景替身：把一层楼的四个立面、顶和底各拍一张，拼进一张图 ───────────── */
function buildImpostor(g1,MU){
  const AW=2048,AH=1024,G8=8,rt=new THREE.WebGLRenderTarget(AW,AH,{type:FTYPE,format:THREE.RGBAFormat,samples:SMALL?0:4,depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
  rt.texture.anisotropy=ANISO;
  const mats=makeMaterials(g1,MU,true,5),mesh=instanced(g1,mats,1);mesh.count=1;mesh.setMatrixAt(0,new THREE.Matrix4());
  const sc=new THREE.Scene();sc.add(mesh);
  const hx=OH+0.06,E=OH+EAVE+0.06,Eo=OH+EAVE,yA=-0.12,yB=TOPY,cells=[];
  for(let s=0;s<4;s++)cells.push({x:s*512,y:0,w:512,h:304});cells.push({x:0,y:304,w:512,h:512},{x:512,y:304,w:512,h:512});
  /* 拍替身时关掉雾、高光和拨弦的闪光与光波：拨弦灯效是实时叠加的，拍进贴图就会一直亮着 */
  const fog=G.uFog.value.clone(),spec=G.uSpec.value,pulse=G.uPulse.value,wave=G.uWave.value.clone(),pc=renderer.getClearColor(new THREE.Color()),pa=renderer.getClearAlpha();
  G.uFog.value.set(0,1e6,2e6,0);G.uSpec.value=0;G.uPulse.value=0;G.uWave.value.z=0;
  rt.scissorTest=false;rt.viewport.set(0,0,AW,AH);renderer.setRenderTarget(rt);renderer.setClearColor(0x080503,1);renderer.clear();
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0.1,60),am=mesh.geometry.attributes.aMask;
  const shoot=(c,cell,n,up,w,h,mask)=>{am.array[0]=mask;am.needsUpdate=true;
    rt.viewport.set(cell.x+G8,cell.y+G8,cell.w-2*G8,cell.h-2*G8);rt.scissor.set(cell.x+G8,cell.y+G8,cell.w-2*G8,cell.h-2*G8);rt.scissorTest=true;
    cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix();
    cam.position.set(c[0]+n[0]*25,c[1]+n[1]*25,c[2]+n[2]*25);cam.up.set(up[0],up[1],up[2]);cam.lookAt(c[0],c[1],c[2]);cam.updateMatrixWorld();
    renderer.setRenderTarget(rt);renderer.render(sc,cam);};
  const rot=(s,p)=>{const c=Math.round(Math.cos(s*TAU/4)),sn=Math.round(Math.sin(s*TAU/4));return[c*p[0]+sn*p[2],p[1],-sn*p[0]+c*p[2]];};
  for(let s=0;s<4;s++){const n=rot(s,[0,0,1]);shoot([n[0]*hx,(yA+yB)/2,n[2]*hx],cells[s],n,[0,1,0],2*hx,yB-yA,4095+(7<<16));}
  shoot([0,2,0],cells[4],[0,1,0],[0,0,-1],2*E,2*E,1048575);
  shoot([0,1,0],cells[5],[0,-1,0],[0,0,1],2*E,2*E,1048575);
  rt.scissorTest=false;rt.viewport.set(0,0,AW,AH);G.uFog.value.copy(fog);G.uSpec.value=spec;G.uPulse.value=pulse;G.uWave.value.copy(wave);renderer.setRenderTarget(null);renderer.setClearColor(pc,pa);
  for(const m of mats)m.dispose();
  /* 盒子：四个立面、顶、底，再加四面可隐藏的庇 */
  const P=[],U=[],T=[],I=[];
  const uvr=c=>[(c.x+G8+0.5)/AW,(c.y+G8+0.5)/AH,(c.x+c.w-G8-0.5)/AW,(c.y+c.h-G8-0.5)/AH];
  const quad=(a,b,c,d,ua,ub,uc,ud,tag)=>{const i=P.length/3;P.push(...a,...b,...c,...d);U.push(...ua,...ub,...uc,...ud);T.push(tag,tag,tag,tag);I.push(i,i+1,i+2,i,i+2,i+3);};
  const rT=uvr(cells[4]),rB=uvr(cells[5]),tp=p=>[lerp(rT[0],rT[2],(p[0]+E)/(2*E)),lerp(rT[1],rT[3],(-p[2]+E)/(2*E))],bp=p=>[lerp(rB[0],rB[2],(p[0]+E)/(2*E)),lerp(rB[1],rB[3],(p[2]+E)/(2*E))];
  for(let s=0;s<4;s++){const r=uvr(cells[s]);
    quad(rot(s,[-hx,yA,hx]),rot(s,[hx,yA,hx]),rot(s,[hx,yB,hx]),rot(s,[-hx,yB,hx]),[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]],0);
    const a=rot(s,[-Eo,2.76,Eo]),b=rot(s,[Eo,2.76,Eo]),c=rot(s,[hx,3.24,hx]),d=rot(s,[-hx,3.24,hx]);quad(a,b,c,d,tp(a),tp(b),tp(c),tp(d),13+s);
    const lo=p=>[p[0],p[1]-0.07,p[2]],a2=lo(a),b2=lo(b),c2=lo(c),d2=lo(d);quad(b2,a2,d2,c2,bp(b2),bp(a2),bp(d2),bp(c2),13+s);}
  {const y=SH-0.012,a=[-hx,y,hx],b=[hx,y,hx],c=[hx,y,-hx],d=[-hx,y,-hx];quad(a,b,c,d,tp(a),tp(b),tp(c),tp(d),0);}
  {const y=-0.115,a=[-hx,y,-hx],b=[hx,y,-hx],c=[hx,y,hx],d=[-hx,y,hx];quad(a,b,c,d,bp(a),bp(b),bp(c),bp(d),0);}
  const geo=new THREE.BufferGeometry();geo.setIndex(I);geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('aTag',new THREE.Float32BufferAttribute(T,1));
  return {rt,tex:rt.texture,geo};
}
