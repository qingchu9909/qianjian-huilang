/* ───────────── 其他部件：屋顶、筝台、朱漆桥、楼梯 ───────────── */
const VERM=[0.98,0.3,0.2],INK=[0.2,0.17,0.17],BRONZE=[0.55,0.45,0.3],DECKW=[0.62,0.66,0.9];

/* 拟宝珠：桥柱头上的铜帽 */
function bFinial(B,x,y,z,k=1){
  B.push(x,y,z);B.tint=BRONZE;
  B.lathe('brass',[[0.046,0],[0.052,0.02],[0.034,0.036],[0.03,0.05],[0.056,0.085],[0.06,0.115],[0.044,0.15],[0.012,0.195],[0,0.2]].map(p=>[p[0]*k,p[1]*k]),10,{d:24});
  B.tint=[1,1,1];B.pop();
}
/* 立灯：朱漆柱上托着一只带小屋顶的纸灯 */
function bToro(B,x,y,z,h,power,postTint=VERM){
  B.push(x,y,z);const s=0.23,h0=h+0.03,h1=h+0.36;
  B.tint=postTint;B.box('wood',0,h/2,0,0.085,h,0.085,{skip:'UD'});
  B.tint=INK;B.box('lacq',0,h+0.015,0,s+0.07,0.03,s+0.07);
  B.glow=vmul(LANT,3.2+power*0.35);B.tint=[1,1,1];
  for(let k=0;k<4;k++){B.push(0,0,0,k*TAU/4);B.quad('lampPaper',[-s/2,h0,s/2],[s,0,0],[0,h1-h0,0],{uv:[0.1,0.05,0.9,0.95],d:32});B.pop();}
  B.glow=[0,0,0];B.tint=INK;B.detail=true;
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('lacq',sx*s/2,(h0+h1)/2,sz*s/2,0.02,h1-h0,0.02,{skip:'UD',d:24});
  for(let k=0;k<4;k++){B.push(0,0,0,k*TAU/4);B.box('lacq',0,(h0+h1)/2,s/2,s,0.012,0.012,{skip:'EW',d:24});B.pop();}
  B.detail=false;
  B.push(0,h1,0,TAU/8);B.lathe('lacq',[[0.0,0.0],[0.255,0.0],[0.265,0.02],[0.06,0.12],[0.0,0.13]],4,{d:28});B.pop();
  B.pop();bFinial(B,x,y+h1+0.12,z,0.42);
  B.lamp([x,y+(h0+h1)/2,z],LANT,power,0.1,0);
}
/* 筝：桐木面板微微拱起，十三根弦，十三只斜排的柱 */
function bKoto(B){
  const L=1.82,W=0.25,yb=0.085,ht=0.07,arc=0.024,n=6,top=z=>yb+ht+arc*(1-(2*z/W)**2);
  B.tint=[1.4,1.2,0.88];
  for(let i=0;i<n;i++){const z0=-W/2+W*i/n,z1=z0+W/n;B.quad('cedar',[-L/2,top(z1),z1],[L,0,0],[0,top(z0)-top(z1),z0-z1],{g:'u',ts:1.3,uo:0.5-z1/1.3,vo:0.3,d:70});}
  B.quad('cedar',[-L/2,yb,W/2],[L,0,0],[0,ht,0],{g:'u',ts:1.3,d:60});B.quad('cedar',[L/2,yb,-W/2],[-L,0,0],[0,ht,0],{g:'u',ts:1.3,d:60});
  B.quad('dark',[-L/2,yb,-W/2],[L,0,0],[0,0,W],{d:4});
  B.tint=INK;
  for(const sx of [-1,1])B.box('lacq',sx*(L/2+0.014),yb+(ht+arc)/2+0.004,0,0.03,ht+arc+0.012,W+0.014,{d:60});
  for(const sz of [-1,1])B.box('lacq',L/2-0.13,yb/2,sz*0.085,0.035,yb,0.035,{skip:'UD',d:40});
  B.box('lacq',-L/2+0.1,yb/2+0.02,0,0.03,yb-0.04,W*0.8,{skip:'UD',d:40});
  B.box('lacq',-L/2+0.075,top(0)-0.004,0,0.012,0.024,W*0.92,{d:60});B.box('lacq',L/2-0.12,top(0)-0.004,0,0.012,0.024,W*0.92,{d:60});
  B.detail=true;
  for(let i=0;i<13;i++){const z=lerp(-0.1,0.1,i/12),xb=lerp(-0.4,0.52,i/12),y=top(z);
    B.tint=[1.7,1.5,0.95];B.tube('cloth',[[-L/2+0.075,top(0)+0.011,z],[xb,y+0.062,z],[L/2-0.12,top(0)+0.011,z]],0.0018,3,{d:6});
    B.tint=[1.5,1.45,1.3];B.poly('plaster',[[xb-0.022,y,z+0.005],[xb+0.022,y,z+0.005],[xb,y+0.06,z+0.005]],{d:60});B.poly('plaster',[[xb+0.022,y,z-0.005],[xb-0.022,y,z-0.005],[xb,y+0.06,z-0.005]],{d:60});
    B.quad('plaster',[xb+0.022,y,z+0.005],[0,0,-0.01],[-0.022,0.06,0],{d:60});B.quad('plaster',[xb-0.022,y,z-0.005],[0,0,0.01],[0.022,0.06,0],{d:60});}
  B.detail=false;B.tint=[1,1,1];
}

/* 悬在竖井正中的筝台 */
function buildStage(){
  const B=new Builder(23);B.D=28;const H=OH,e=0.16;
  B.tint=DECKW;bFloor(B,'cedar',-H+e,-H+e,H-e,H-e,0,'x',{d:46,ts:1.5});B.tint=[1,1,1];
  for(let s=0;s<4;s++){B.push(0,0,0,s*TAU/4);B.tint=VERM;B.box('wood',0,-0.13,H-e/2,s%2?2*H-2*e:2*H,0.3,e,{skip:s%2?'EW':''});B.tint=[1,1,1];B.pop();}
  bCeil(B,'cedar',-H+e,-H+e,H-e,H-e,-0.26,'x',{d:8,ts:2.2});
  B.box('wood',0,-0.45,0,2*H-0.5,0.36,0.3,{skip:'U'});B.box('wood',0,-0.47,0,0.3,0.36,2*H-0.5,{skip:'U'});
  for(const sx of [-1,1])for(const sz of [-1,1]){B.tint=VERM;B.box('wood',sx*(H-0.34),-0.95,sz*(H-0.34),0.2,1.4,0.2,{skip:'U'});B.tint=BRONZE;B.box('brass',sx*(H-0.34),-1.69,sz*(H-0.34),0.23,0.08,0.23);B.tint=[1,1,1];}
  B.push(0,-0.62,0);B.tint=BRONZE;B.lathe('brass',[[0,-0.62],[0.03,-0.6],[0.075,-0.46],[0.05,-0.36],[0.11,-0.24],[0.19,-0.1],[0.2,0.0]],14,{d:20});B.tint=[1,1,1];B.pop();
  /* 三叠席的台子 */
  const dy=0.1,u=0.91,hw=0.032;
  B.box('wood',0,dy/2,0,3*u+0.1,dy,2*u+0.1,{skip:'D'});
  for(let i=0;i<3;i++){const x0=-1.5*u+i*u+0.002,x1=x0+u-0.004,z0=-u+0.002,z1=u-0.002;
    B.tint=[0.94+B.R()*0.1,0.96+B.R()*0.06,0.9+B.R()*0.1];bFloor(B,'tatami',x0+hw,z0,x1-hw,z1,dy+0.003,'x',{d:90});
    B.tint=[1,1,1];bFloor(B,'heri',x0,z0,x0+hw,z1,dy+0.0035,'z',{d:90});bFloor(B,'heri',x1-hw,z0,x1,z1,dy+0.0035,'z',{d:90});}
  B.push(0.08,dy+0.003,0.2,0.1);bKoto(B);B.pop();
  B.tint=[1.25,0.4,0.5];B.box('cloth',-0.2,dy+0.04,-0.52,0.56,0.075,0.56,{skip:'D',d:44});B.tint=[1,1,1];
  bAndon(B,1.02,dy+0.003,-0.55,2.6,0);
  for(const sx of [-1,1])for(const sz of [-1,1])bToro(B,sx*(H-0.5),0,sz*(H-0.5),1.18,4.6);
  B.finish(2048);return B;
}

/* 一段朱漆桥（沿 z，长一格） */
function buildDeck(){
  const B=new Builder(37);B.D=28;const L=2.91,Wd=0.82,rx=Wd+0.03;
  B.tint=DECKW;bFloor(B,'cedar',-Wd,-L,Wd,L,0,'x',{d:46,ts:1.5});B.tint=[1,1,1];bCeil(B,'cedar',-Wd,-L,Wd,L,-0.2,'z',{d:8,ts:2});
  for(const sx of [-1,1]){
    B.tint=VERM;B.box('wood',sx*rx,-0.1,0,0.1,0.24,2*L,{skip:'NS'});
    for(const [yy,hh,ww] of [[0.88,0.07,0.09],[0.56,0.045,0.05],[0.2,0.05,0.05]])B.box('wood',sx*rx,yy,0,ww,hh,2*L,{skip:'NS'});
    B.detail=true;for(let i=0;i<16;i++){const zz=-L+(i+0.5)*2*L/16;if(Math.abs(Math.abs(zz)-1.44)<0.12)continue;B.box('wood',sx*rx,0.38,zz,0.03,0.32,0.03,{skip:'UD',d:16});}B.detail=false;
    for(const zz of [-1.44,1.44]){if((sx>0)===(zz<0))bToro(B,sx*rx,0,zz,1.4,2.6);else{B.tint=VERM;B.box('wood',sx*rx,0.52,zz,0.1,1.04,0.1,{skip:'UD'});bFinial(B,sx*rx,1.04,zz);}}
  }
  B.tint=[1,1,1];for(const zz of [-1.44,1.44])B.box('wood',0,-0.31,zz,2*Wd+0.34,0.2,0.18);
  B.finish(1024);return B;
}

/* 一跑楼梯：沿 z 走一格，升一层 */
function buildStair(){
  const B=new Builder(41);B.D=24;const n=18,run=5.76/n,rise=SH/n,Wd=0.75,th=Math.atan2(SH,5.76),c=Math.cos(th),s=Math.sin(th),Ls=Math.hypot(SH,5.76);
  for(let i=0;i<n;i++){B.tint=DECKW;B.box('cedar',0,(i+1)*rise-0.02,-2.88+(i+0.5)*run,2*Wd,0.04,run+0.035,{g:'x',d:30,ts:1.5});}
  B.tint=[1,1,1];
  B.pushBasis([0,0,-2.88],[1,0,0],[0,c,-s],[0,s,c]);
  for(const sx of [-1,1]){B.tint=VERM;B.box('wood',sx*(Wd+0.03),0.03,Ls/2,0.08,0.3,Ls+0.12);B.box('wood',sx*(Wd+0.03),0.98,Ls/2,0.075,0.06,Ls+0.1);B.box('wood',sx*(Wd+0.03),0.6,Ls/2,0.045,0.04,Ls,{skip:'NS'});}
  B.pop();
  for(let k=0;k<4;k++){const z=-2.88+(k+0.5)*1.44,yb=(z+2.88)*SH/5.76;
    for(const sx of [-1,1]){if((k===1&&sx<0)||(k===2&&sx>0))bToro(B,sx*(Wd+0.03),yb-0.1,z,1.62,2.6);
      else{B.tint=VERM;B.box('wood',sx*(Wd+0.03),yb+0.52,z,0.085,1.24,0.085,{skip:'UD'});bFinial(B,sx*(Wd+0.03),yb+1.14,z,0.9);}}}
  B.tint=[1,1,1];B.finish(1024);return B;
}

/* 塔顶：四坡瓦屋面 */
function buildRoof(){
  const B=new Builder(31);B.D=10;const E=OH+EAVE,rl=1.15,hr=1.72,y0=0.1;
  bCeil(B,'cedar',-E,-E,E,E,0,'x',{ts:2.2,d:5});
  for(let s=0;s<4;s++){
    B.push(0,0,0,s*TAU/4);const even=s%2===0;
    B.quad('wood',[-E,0,E],[2*E,0,0],[0,y0,0],{d:8});
    const apex=even?[[rl,hr,0],[-rl,hr,0]]:[[0,hr,rl]];
    B.tint=[1.7,1.8,2.0];B.poly('tile',[[-E,y0,E],[E,y0,E],...apex],{ts:1.2,d:10,uo:0,vo:0});
    B.tint=[1.5,1.6,1.8];B.detail=true;
    for(let u=-E+0.16;u<E-0.1;u+=0.31){const au=Math.abs(u);let p;
      if(even){const t=Math.min(1,(E-au)/(E-rl));p=[u,y0+(hr-y0)*t,E*(1-t)];}else{const t=(E-au)/E;p=[u,y0+(hr-y0)*t,E-(E-rl)*t];}
      if(p[1]-y0<0.12)continue;B.tube('tile',[[u,y0+0.02,E+0.03],[p[0],p[1]+0.02,p[2]]],0.05,5,{d:6});}
    B.detail=false;
    B.tube('tile',[[E+0.04,y0+0.03,E+0.04],even?[rl,hr+0.03,0]:[0,hr+0.03,rl]],[0.085,0.075],6,{d:8});
    B.tint=[1,1,1];B.pop();
  }
  B.tint=[1.5,1.6,1.8];B.tube('tile',[[-rl-0.22,hr+0.07,0],[rl+0.22,hr+0.07,0]],0.11,7,{d:10});
  for(const sx of [-1,1])B.box('tile',sx*(rl+0.24),hr+0.1,0,0.1,0.34,0.3,{d:10});
  B.tint=[1,1,1];
  for(const sx of [-1,1])for(const sz of [-1,1])B.lamp([sx*7.2,3.6,sz*7.2],LANT,26,1.3,0);
  B.finish(1024);return B;
}
