/* ───────────── 镜头：每个镜头是一条写死的路径，世界生成时会给它们让路 ───────────── */
/* fo = 焦点（true 对准瞄的点 / 米数 / 随进度变的函数，不写就自动对焦），ap = 光圈倍数（越大背景越虚） */
const PITCH=5.76,NS=81,PER=NS*SH,HZ=3*PITCH;
/* 关键帧之间用 Hermite 插值，速度连续 */
function keyPath(K){
  const n=K.length,tan=(k,i)=>{const a=Math.max(i-1,0),b=Math.min(i+1,n-1),dt=(K[b].t-K[a].t)||1;return K[b][k].map((v,j)=>(v-K[a][k][j])/dt);};
  const TE=K.map((_,i)=>tan('e',i)),TA=K.map((_,i)=>tan('a',i));
  return (t,o)=>{t=clamp(t,0,1);let i=0;while(i<n-2&&t>K[i+1].t)i++;const k0=K[i],k1=K[i+1],h=k1.t-k0.t,s=(t-k0.t)/h,s2=s*s,s3=s2*s,h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
    for(let j=0;j<3;j++){o.e[j]=h00*k0.e[j]+h10*h*TE[i][j]+h01*k1.e[j]+h11*h*TE[i+1][j];o.a[j]=h00*k0.a[j]+h10*h*TA[i][j]+h01*k1.a[j]+h11*h*TA[i+1][j];}
    o.f=lerp(k0.f,k1.f,s*s*(3-2*s));o.u[0]=0;o.u[1]=1;o.u[2]=0;};
}
const SHOTS=[
  {n:'启幕',ap:1.3,fo:t=>1/lerp(1/3.1,1/lerp(10.5,12.4,t),sstep(0.15,0.46,t)),dur:16,strumAt:0.74,roll:0,door:[0.1,0.42],path:keyPath([
    {t:0,e:[1.0,1.08,HZ+1.3],a:[-0.5,0.74,HZ-1.3],f:48},{t:0.3,e:[0.6,1.2,HZ+0.55],a:[-0.1,0.95,HZ-3.2],f:50},
    {t:0.62,e:[0,1.38,HZ-2.2],a:[0,1.25,HZ-9],f:56},{t:1,e:[0,1.62,HZ-4.9],a:[0,2.0,0],f:60}])},
  {n:'渡桥',fo:true,ap:1.3,dur:13,strumAt:0.4,roll:0,bob:1,path:keyPath([
    {t:0,e:[0.25,1.62,13.3],a:[0,1.3,3],f:54},{t:0.5,e:[0.22,1.6,8.7],a:[-0.1,0.9,0.4],f:50},{t:1,e:[0.3,1.42,3.7],a:[0.1,0.42,0.1],f:42}])},
  {n:'环台',fo:true,ap:0.9,dur:17,strumAt:0.3,roll:1,path:(t,o)=>{const a=0.45+t*4.3,R=6.7+0.8*t,h=2.9+2.0*t;o.e[0]=Math.sin(a)*R;o.e[1]=h;o.e[2]=Math.cos(a)*R;o.a[0]=0;o.a[1]=0.7+1.8*t;o.a[2]=0;o.u[0]=0;o.u[1]=1;o.u[2]=0;o.f=50;}},
  {n:'掠壁',fo:8.5,ap:1.2,dur:14,strumAt:0.36,roll:0,path:(t,o)=>{o.e[0]=lerp(-11.4,11.2,t);o.e[1]=lerp(5.0,4.3,t);o.e[2]=lerp(-10.6,-10.9,t);o.a[0]=o.e[0]+8.4;o.a[1]=o.e[1]-0.5;o.a[2]=o.e[2]-5.2;o.u[0]=0;o.u[1]=1;o.u[2]=0;o.f=46;}},
  {n:'远眺',fo:true,dur:15,strumAt:0.3,roll:-1,path:keyPath([{t:0,e:[-10.6,14.6,10.6],a:[3.5,2,-3.5],f:42},{t:0.45,e:[-10.5,12.4,10.5],a:[4.4,3.4,-4.4],f:43},{t:1,e:[-10.3,9.4,10.3],a:[6,6.2,-6],f:46}])},
  {n:'坠落',fo:30,dur:15,strumAt:0.26,roll:1,path:(t,o)=>{const y=36-98*Math.pow(t,1.15),ph=0.5+t*1.5;o.e[0]=5.76;o.e[1]=y;o.e[2]=-5.76;o.a[0]=5.76-0.19;o.a[1]=y-1;o.a[2]=-5.76+0.19;o.u[0]=Math.cos(ph);o.u[1]=0;o.u[2]=Math.sin(ph);o.f=66;}},
  {n:'仰望',ap:1.2,dur:15,strumAt:0.34,roll:-1,path:(t,o)=>{const ph=2.2-t*0.9;o.e[0]=-6.2+2.4*t;o.e[1]=-54+10*t;o.e[2]=6.0-1.8*t;o.a[0]=o.e[0]+0.2;o.a[1]=o.e[1]+1;o.a[2]=o.e[2]-0.18;o.u[0]=Math.cos(ph);o.u[1]=0;o.u[2]=Math.sin(ph);o.f=70;}},
];
/* 所有镜头经过的点：世界里会动的东西都得避开 */
function shotKeepPoints(){const pts=[],o={e:[0,0,0],a:[0,0,0],u:[0,1,0],f:50};for(const s of SHOTS)for(let i=0;i<=72;i++){s.path(i/72,o);pts.push([o.e[0],o.e[1],o.e[2]]);}return pts;}
