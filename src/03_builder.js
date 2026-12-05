/* ───────────── 建模器：所有零件都由矩形面、回转体和管子拼成，每个面在光照图集里有自己的一块 ───────────── */
/* 材质表：ts = 贴图一次重复对应多少米；木纹沿贴图的 V 方向 */
const MATS=['floor','tatami','wood','cedar','plaster','lacq','paper','fusuma','heri','cloth','tile','brass','lampPaper','dark'];
const MAT_TS={floor:1.5,tatami:0.9,wood:1.1,cedar:1.4,plaster:1.6,lacq:0.9,paper:0.5,fusuma:1,heri:0.12,cloth:0.4,tile:1.2,brass:0.3,lampPaper:1,dark:1};

class Builder{
  constructor(seed){
    this.B=new Map();this.patches=[];this.lamps=[];this.rects=[];
    this.m=[1,0,0,0,1,0,0,0,1];this.t=[0,0,0];this.stack=[];
    this.detail=false;this.tag=0;this.door=0;this.mode=0;this.slide=[0,0,0];this.tint=[1,1,1];this.glow=[0,0,0];this.D=32;this.R=rng(seed);this.cur=null;
  }
  /* 局部坐标系：先平移，再绕 Y 转 */
  push(x,y,z,ry=0){this.stack.push([this.m,this.t]);const c=Math.cos(ry),s=Math.sin(ry),m=this.m;this.t=this.xp([x,y,z]);
    this.m=[m[0]*c-m[2]*s,m[1],m[0]*s+m[2]*c, m[3]*c-m[5]*s,m[4],m[3]*s+m[5]*c, m[6]*c-m[8]*s,m[7],m[6]*s+m[8]*c];return this;}
  /* 任意基：ex,ey,ez 是新坐标轴在当前坐标系里的方向 */
  pushBasis(o,ex,ey,ez){this.stack.push([this.m,this.t]);const m=this.m;this.t=this.xp(o);const col=e=>this.xn(e),a=col(ex),b=col(ey),c=col(ez);
    this.m=[a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]];return this;}
  pop(){[this.m,this.t]=this.stack.pop();return this;}
  xp(p){const m=this.m,t=this.t;return[t[0]+m[0]*p[0]+m[1]*p[1]+m[2]*p[2],t[1]+m[3]*p[0]+m[4]*p[1]+m[5]*p[2],t[2]+m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];}
  xn(n){const m=this.m;return[m[0]*n[0]+m[1]*n[1]+m[2]*n[2],m[3]*n[0]+m[4]*n[1]+m[5]*n[2],m[6]*n[0]+m[7]*n[1]+m[8]*n[2]];}
  bucket(mat){const k=mat+(this.detail?'#1':'#0');let b=this.B.get(k);if(!b){b={mat,detail:this.detail,P:[],N:[],U:[],L:[],C:[],S:[],G:[],M:[],I:[],n:0};this.B.set(k,b);}return b;}
  patch(bk,w,h){this.cur={bk,w:Math.max(1,Math.round(w)),h:Math.max(1,Math.round(h)),items:[],x:0,y:0};this.patches.push(this.cur);}
  v(bk,p,n,u,v,s,t){const P=this.xp(p),N=this.xn(n),S=this.xn(this.slide),c=this.tint,g=this.glow;
    bk.P.push(P[0],P[1],P[2]);bk.N.push(N[0],N[1],N[2]);bk.U.push(u,v);bk.L.push(0,0);bk.C.push(c[0],c[1],c[2]);bk.S.push(S[0],S[1],S[2]);bk.G.push(g[0],g[1],g[2]);bk.M.push(this.tag,this.mode,this.door);
    this.cur.items.push(bk.n,s,t);return bk.n++;}
  /* 矩形面：角点 p，两条边 du、dv，法线 = du × dv。g='u' 表示木纹沿 du，否则沿 dv */
  quad(mat,p,du,dv,o={}){
    const bk=this.bucket(mat),lu=vlen(du),lv=vlen(dv),n=vnorm(vcross(du,dv)),ts=o.ts||MAT_TS[mat]||1,nu=o.nu||1,nv=o.nv||1,D=o.d||this.D;
    const uo=o.uo===undefined?this.R():o.uo,vo=o.vo===undefined?this.R():o.vo,uv=o.uv,gu=o.g==='u';
    this.patch(bk,lu*D,lv*D);const base=bk.n;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/nu,t=j/nv,q=[p[0]+du[0]*s+dv[0]*t,p[1]+du[1]*s+dv[1]*t,p[2]+du[2]*s+dv[2]*t];
      let u,v;if(uv){u=lerp(uv[0],uv[2],s);v=lerp(uv[1],uv[3],t);}else if(gu){u=uo+t*lv/ts;v=vo+s*lu/ts;}else{u=uo+s*lu/ts;v=vo+t*lv/ts;}
      this.v(bk,q,n,u,v,s,t);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i;bk.I.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1);}
    return this;
  }
  /* 长方体：skip 里写不要的面（E W U D S N = +x −x +y −y +z −z）；g = 木纹沿哪根轴，默认最长的那根 */
  box(mat,cx,cy,cz,sx,sy,sz,o={}){
    const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,z0=cz-sz/2,z1=cz+sz/2,sk=o.skip||'';
    const g=o.g||(sx>=sy&&sx>=sz?'x':sy>=sz?'y':'z'),q=(p,du,dv,au,av)=>this.quad(mat,p,du,dv,{...o,g:g===au?'u':g===av?'v':(vlen(du)>vlen(dv)?'u':'v')});
    if(!sk.includes('E'))q([x1,y0,z1],[0,0,-sz],[0,sy,0],'z','y');
    if(!sk.includes('W'))q([x0,y0,z0],[0,0,sz],[0,sy,0],'z','y');
    if(!sk.includes('S'))q([x0,y0,z1],[sx,0,0],[0,sy,0],'x','y');
    if(!sk.includes('N'))q([x1,y0,z0],[-sx,0,0],[0,sy,0],'x','y');
    if(!sk.includes('U'))q([x0,y1,z1],[sx,0,0],[0,0,-sz],'x','z');
    if(!sk.includes('D'))q([x0,y0,z0],[sx,0,0],[0,0,sz],'x','z');
    return this;
  }
  /* 回转体：profile = [[半径, 高度], …] 自下而上，绕当前坐标系的 Y 轴 */
  lathe(mat,prof,seg,o={}){
    const bk=this.bucket(mat),ts=o.ts||MAT_TS[mat]||1,D=o.d||this.D,n=prof.length;let L=0,rs=0;const cl=[0];
    for(let i=1;i<n;i++){L+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]);cl.push(L);}for(const p of prof)rs+=p[0];const ra=Math.max(rs/n,0.01),circ=TAU*ra;
    this.patch(bk,circ*D,L*D);const base=bk.n,uo=this.R(),vo=this.R();
    for(let i=0;i<n;i++){const a=prof[Math.max(i-1,0)],b=prof[Math.min(i+1,n-1)];let dr=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dr,dy)||1;dr/=l;dy/=l;
      for(let j=0;j<=seg;j++){const th=j/seg*TAU,c=Math.cos(th),s=Math.sin(th);
        this.v(bk,[prof[i][0]*c,prof[i][1],prof[i][0]*s],[c*dy,-dr,s*dy],o.uv?lerp(o.uv[0],o.uv[2],j/seg):uo+j/seg*Math.max(1,Math.round(circ/ts)),o.uv?lerp(o.uv[1],o.uv[3],cl[i]/(L||1)):vo+cl[i]/ts,j/seg,cl[i]/(L||1));}}
    for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j,b=a+seg+1;bk.I.push(a,b,b+1,a,b+1,a+1);}
    return this;
  }
  /* 管子：沿折线 pts，半径 rad（数或数组） */
  tube(mat,pts,rad,seg,o={}){
    const bk=this.bucket(mat),ts=o.ts||MAT_TS[mat]||1,D=o.d||this.D,n=pts.length,r=i=>typeof rad==='number'?rad:rad[i];let L=0;const cl=[0];
    for(let i=1;i<n;i++){L+=vlen(vsub(pts[i],pts[i-1]));cl.push(L);}
    this.patch(bk,TAU*r(0)*D,L*D);const base=bk.n;let up=[0,1,0];
    for(let i=0;i<n;i++){const tg=vnorm(vsub(pts[Math.min(i+1,n-1)],pts[Math.max(i-1,0)]));if(Math.abs(vdot(tg,up))>0.95)up=[1,0,0];
      const b1=vnorm(vcross(up,tg)),b2=vcross(tg,b1);up=b2;
      for(let j=0;j<=seg;j++){const th=j/seg*TAU,c=Math.cos(th),s=Math.sin(th),nn=[b1[0]*c+b2[0]*s,b1[1]*c+b2[1]*s,b1[2]*c+b2[2]*s];
        this.v(bk,[pts[i][0]+nn[0]*r(i),pts[i][1]+nn[1]*r(i),pts[i][2]+nn[2]*r(i)],nn,j/seg,cl[i]/ts,j/seg,cl[i]/(L||1));}}
    for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=base+i*(seg+1)+j,b=a+seg+1;bk.I.push(a,a+1,b+1,a,b+1,b);}
    return this;
  }
  disc(mat,r,y,seg,up=true,o={}){
    const bk=this.bucket(mat),D=o.d||this.D,ts=o.ts||MAT_TS[mat]||1;this.patch(bk,2*r*D,2*r*D);const base=bk.n,n=[0,up?1:-1,0];
    this.v(bk,[0,y,0],n,0.5,0.5,0.5,0.5);for(let j=0;j<=seg;j++){const th=j/seg*TAU,c=Math.cos(th),s=Math.sin(th);this.v(bk,[c*r,y,s*r],n,0.5+c*r/ts,0.5+s*r/ts,0.5+c*0.5,0.5+s*0.5);}
    for(let j=0;j<seg;j++){if(up)bk.I.push(base,base+j+2,base+j+1);else bk.I.push(base,base+j+1,base+j+2);}
    return this;
  }
  /* 灯：room = 所在的区（0 回廊/室外，1 屋里，2 檐外）；ext = 只参与烘焙和高光、不算进纸的透光 */
  lamp(p,color,power,radius,room,ext){this.lamps.push({p:this.xp(p),c:color,power,radius:radius||0.1,room:typeof room==='number'?room:(room?1:0),ext:!!ext});return this;}
  /* 任意平面多边形：pts 从正面看逆时针，贴图按平面坐标铺（第一条边是贴图的 U 方向） */
  poly(mat,pts,o={}){
    const bk=this.bucket(mat),ts=o.ts||MAT_TS[mat]||1,D=o.d||this.D,eu=vnorm(vsub(pts[1],pts[0]));let n=[0,0,0];
    for(let i=1;i<pts.length-1;i++)n=vadd(n,vcross(vsub(pts[i],pts[0]),vsub(pts[i+1],pts[0])));n=vnorm(n);const ev=vcross(n,eu);
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;const uv=pts.map(q=>{const d=vsub(q,pts[0]),u=vdot(d,eu),v=vdot(d,ev);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);return[u,v];});
    this.patch(bk,(u1-u0)*D,(v1-v0)*D);const base=bk.n,uo=o.uo===undefined?this.R():o.uo,vo=o.vo===undefined?this.R():o.vo;
    pts.forEach((q,i)=>this.v(bk,q,n,uo+uv[i][0]/ts,vo+uv[i][1]/ts,(uv[i][0]-u0)/((u1-u0)||1),(uv[i][1]-v0)/((v1-v0)||1)));
    for(let i=1;i<pts.length-1;i++)bk.I.push(base,base+i,base+i+1);
    return this;
  }
  /* 发光的矩形（纸门），给地板反光用：c 中心，n 法线，u/v 半轴 */
  glowRect(c,n,u,v,color){this.rects.push({c:this.xp(c),n:this.xn(n),u:this.xn(u),v:this.xn(v),hu:vlen(u),hv:vlen(v),color});return this;}

  /* 收尾：给所有面在图集里排位置，算纸的透光，产出几何 */
  finish(maxAtlas){
    let scale=1,A=1024,ok=false;const P=this.patches.slice().sort((a,b)=>b.h-a.h);
    for(let tries=0;tries<12&&!ok;tries++){
      let x=0,y=0,rowH=0;ok=true;
      for(const p of P){const w=Math.max(1,Math.round(p.w*scale))+2,h=Math.max(1,Math.round(p.h*scale))+2;
        if(w>A){ok=false;break;}if(x+w>A){x=0;y+=rowH;rowH=0;}if(y+h>A){ok=false;break;}p.x=x;p.y=y;p.pw=w-2;p.ph=h-2;x+=w;rowH=Math.max(rowH,h);}
      if(!ok){if(A<maxAtlas)A*=2;else scale*=0.85;}
    }
    this.atlas=A;this.lmScale=scale;
    for(const p of P){const L=p.bk.L,it=p.items;for(let i=0;i<it.length;i+=3){L[it[i]*2]=(p.x+1+it[i+1]*p.pw)/A;L[it[i]*2+1]=(p.y+1+it[i+2]*p.ph)/A;}}
    /* 纸的透光：背面的灯照过来有多亮 */
    for(const b of this.B.values())if(b.mat==='paper'){for(let i=0;i<b.n;i++){const p=[b.P[i*3],b.P[i*3+1],b.P[i*3+2]],n=[b.N[i*3],b.N[i*3+1],b.N[i*3+2]];let r=0,g=0,bl=0;
        for(const l of this.lamps){if(l.ext)continue;const d=vsub(l.p,p),d2=Math.max(vdot(d,d),0.12),c=-vdot(d,n)/Math.sqrt(d2);if(c<=0)continue;const e=l.power*(0.35+0.65*c)/d2;r+=l.c[0]*e;g+=l.c[1]*e;bl+=l.c[2]*e;}
        b.G[i*3]=r;b.G[i*3+1]=g;b.G[i*3+2]=bl;}}
    return this;
  }
  /* lod 0 = 全部细节；1 = 只留大件 */
  geometry(lod){
    const use=[];for(const mat of MATS)for(const d of [false,true]){if(d&&lod>0)continue;const b=this.B.get(mat+(d?'#1':'#0'));if(b&&b.n)use.push(b);}
    let nv=0,ni=0;for(const b of use){nv+=b.n;ni+=b.I.length;}
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),L=new Float32Array(nv*2),C=new Float32Array(nv*3),S=new Float32Array(nv*3),G=new Float32Array(nv*3),M=new Float32Array(nv*3),I=new Uint32Array(ni);
    const geo=new THREE.BufferGeometry(),mats=[];let vo=0,io=0,last=null;
    for(const b of use){P.set(b.P,vo*3);N.set(b.N,vo*3);U.set(b.U,vo*2);L.set(b.L,vo*2);C.set(b.C,vo*3);S.set(b.S,vo*3);G.set(b.G,vo*3);M.set(b.M,vo*3);
      for(let i=0;i<b.I.length;i++)I[io+i]=b.I[i]+vo;
      if(last&&last.mat===b.mat&&last.detail===b.detail)last.count+=b.I.length;else{last={mat:b.mat,detail:b.detail,start:io,count:b.I.length};mats.push(last);}
      vo+=b.n;io+=b.I.length;}
    geo.setIndex(new THREE.BufferAttribute(I,1));
    const set=(k,a,n)=>geo.setAttribute(k,new THREE.BufferAttribute(a,n));set('position',P,3);set('normal',N,3);set('uv',U,2);set('aLm',L,2);set('aTint',C,3);set('aSlide',S,3);set('aGlow',G,3);set('aMeta',M,3);
    mats.forEach((g,i)=>geo.addGroup(g.start,g.count,i));geo.userData.mats=mats.map(g=>g.mat);geo.userData.detail=mats.map(g=>g.detail);geo.userData.nv=nv;geo.userData.tris=ni/3;
    geo.computeBoundingSphere();geo.computeBoundingBox();
    return geo;
  }
}
