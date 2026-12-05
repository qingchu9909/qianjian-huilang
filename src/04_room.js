/* ───────────── 模块一：一层八叠和室，四面回廊 ───────────── */
const RH=1.82,EW=1.0,OH=RH+EW,SH=3.3,CEIL=2.42,KAMOI=1.80,TOPY=3.18,EAVE=0.95;
const LANT=[1.0,0.56,0.24],ANDON=[1.0,0.64,0.32];
const PANE={w:0.839,h:1.3175,cx:4,cy:9};

function bFloor(B,mat,x0,z0,x1,z1,y,g,o={}){return B.quad(mat,[x0,y,z1],[x1-x0,0,0],[0,0,z0-z1],{...o,g:g==='x'?'u':'v'});}
function bCeil(B,mat,x0,z0,x1,z1,y,g,o={}){return B.quad(mat,[x0,y,z0],[x1-x0,0,0],[0,0,z1-z0],{...o,g:g==='x'?'u':'v'});}

/* 吊灯笼：纸罩、漆盖、吊绳、流苏 */
function bChochin(B,x,y,z,top,power,room){
  B.push(x,y,z);
  B.glow=vmul(LANT,power*1.7);B.lathe('lampPaper',[[0.06,-0.19],[0.105,-0.14],[0.135,-0.05],[0.14,0.02],[0.13,0.09],[0.1,0.155],[0.06,0.19]],10,{uv:[0,0,1,1],d:24});B.glow=[0,0,0];
  B.detail=true;B.tint=[0.35,0.3,0.3];
  B.lathe('lacq',[[0.0,-0.235],[0.062,-0.23],[0.068,-0.19],[0.06,-0.185]],10,{d:24});B.lathe('lacq',[[0.06,0.185],[0.068,0.19],[0.062,0.23],[0.0,0.235]],10,{d:24});
  B.tint=[1,1,1];B.tube('brass',[[0,0.23,0],[0,top-y,0]],0.006,4,{d:16});
  B.tint=[0.9,0.25,0.2];B.tube('cloth',[[0,-0.235,0],[0,-0.3,0],[0,-0.47,0]],[0.012,0.02,0.004],5,{d:24});B.tint=[1,1,1];
  B.detail=false;B.pop();B.lamp([x,y,z],LANT,power,0.11,room);
}
/* 行灯：四条腿的漆木框，罩着纸 */
function bAndon(B,x,y,z,power,room=1){
  B.push(x,y,z,0.3);const s=0.25,h0=0.16,h1=0.62;
  B.glow=vmul(ANDON,Math.min(power*1.5,3.6));for(let k=0;k<4;k++){B.push(0,0,0,k*TAU/4);B.quad('lampPaper',[-s/2,h0,s/2],[s,0,0],[0,h1-h0,0],{uv:[0.1,0.05,0.9,0.95],d:32});B.pop();}B.glow=[0,0,0];
  B.detail=true;B.tint=[0.22,0.2,0.2];
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('lacq',sx*s/2,(h1+0.03)/2,sz*s/2,0.022,h1+0.03,0.022);
  for(const yy of [h0,h1])for(let k=0;k<4;k++){B.push(0,0,0,k*TAU/4);B.box('lacq',0,yy,s/2,s,0.022,0.022);B.pop();}
  B.box('lacq',0,h0-0.012,0,s,0.012,s);B.tube('lacq',[[-s/2,h1,0],[-s/2,h1+0.1,0],[0,h1+0.17,0],[s/2,h1+0.1,0],[s/2,h1,0]],0.008,4,{d:16});
  B.tint=[1,1,1];B.detail=false;B.pop();B.lamp([x,y+0.4,z],ANDON,power,0.1,room);
}
/* 一扇障子：木框、腰板、纸、组子 */
function bShoji(B,cx,track){
  const pw=0.895,y0=0.04,t=0.03,z=RH+track,hw=pw/2;
  B.push(cx,0,z);B.tint=[1.25,1.12,0.95];
  B.box('wood',-hw+0.014,y0+0.88,0,0.028,1.76,t,{skip:'UD'});B.box('wood',hw-0.014,y0+0.88,0,0.028,1.76,t,{skip:'UD'});
  B.box('wood',0,y0+1.76-0.0175,0,pw-0.056,0.035,t,{skip:'EW'});B.box('wood',0,y0+0.025,0,pw-0.056,0.05,t,{skip:'EW'});B.box('wood',0,y0+0.395,0,pw-0.056,0.025,t,{skip:'EW'});
  B.box('cedar',0,y0+0.216,0,pw-0.056,0.332,0.012,{skip:'EWUD',g:'y',ts:1.1});
  const px0=-PANE.w/2,py0=y0+0.4075;
  B.mode=1;B.quad('paper',[PANE.w/2,py0,-0.001],[-PANE.w,0,0],[0,PANE.h,0],{uv:[PANE.w,0,0,PANE.h],nu:2,nv:4,d:48});
  B.mode=2;B.quad('paper',[px0,py0,0.001],[PANE.w,0,0],[0,PANE.h,0],{uv:[0,0,PANE.w,PANE.h],nu:2,nv:4,d:48});B.mode=0;
  B.detail=true;
  for(let i=1;i<PANE.cx;i++)B.box('wood',px0+PANE.w*i/PANE.cx,py0+PANE.h/2,-0.008,0.007,PANE.h,0.013,{skip:'UDS',d:24});
  for(let j=1;j<PANE.cy;j++)B.box('wood',0,py0+PANE.h*j/PANE.cy,-0.008,PANE.w,0.007,0.013,{skip:'EWS',d:24});
  B.detail=false;B.tint=[1,1,1];B.pop();
}
/* 一扇袄：黑漆边框，朝屋里是金箔画，朝回廊是唐纸 */
function bFusuma(B,cx,track,i){
  const pw=0.895,y0=0.04,h=1.76,z=RH+track,hw=pw/2,f=0.02,A=ATL.paint,K=ATL.kara;
  B.push(cx,0,z);B.tint=[0.16,0.14,0.14];
  B.box('lacq',-hw+f/2,y0+h/2,0,f,h,0.026,{skip:'UD'});B.box('lacq',hw-f/2,y0+h/2,0,f,h,0.026,{skip:'UD'});B.box('lacq',0,y0+h-f/2,0,pw-2*f,f,0.026,{skip:'EW'});B.box('lacq',0,y0+f/2,0,pw-2*f,f,0.026,{skip:'EW'});
  B.tint=[1,1,1];const u0=lerp(A[0],A[2],(3-i)/4),u1=lerp(A[0],A[2],(4-i)/4);
  B.mode=5;B.quad('fusuma',[hw-f,y0+f,-0.009],[-(pw-2*f),0,0],[0,h-2*f,0],{uv:[u0,A[1],u1,A[3]],d:40});B.mode=0;   /* mode 5 = 这一面是障壁画，每间屋可以换一幅 */
  B.tint=[0.92,0.86,0.76];B.quad('fusuma',[-hw+f,y0+f,0.009],[pw-2*f,0,0],[0,h-2*f,0],{uv:[K[0]+0.02,K[1]+0.02,K[0]+0.2,K[3]-0.08],d:40});
  B.detail=true;B.tint=[0.5,0.42,0.3];const px=(i===1||i===0)?hw-0.09:-hw+0.09;
  B.box('brass',px,y0+0.86,-0.011,0.045,0.075,0.006,{skip:'S'});B.box('brass',px,y0+0.86,0.011,0.045,0.075,0.006,{skip:'N'});
  B.detail=false;B.tint=[1,1,1];B.pop();
}
/* 一段栏杆（两根柱子之间） */
function bRail(B,x0,x1,z){
  const L=x1-x0,cx=(x0+x1)/2;
  B.box('wood',cx,0.80,z,L,0.05,0.075,{skip:'EW'});B.box('wood',cx,0.52,z,L,0.035,0.04,{skip:'EW'});B.box('wood',cx,0.19,z,L,0.045,0.05,{skip:'EW'});
  B.detail=true;const n=Math.max(2,Math.round(L/0.42));for(let i=1;i<n;i++)B.box('wood',x0+L*i/n,0.355,z,0.03,0.295,0.03,{skip:'UD',d:24});
  for(let i=0;i<n;i++)B.box('wood',x0+L*(i+0.5)/n,0.66,z,0.022,0.24,0.022,{skip:'UD',d:24});B.detail=false;
}

function buildRoom(){
  const B=new Builder(11);B.D=32;
  const sideType=['shoji','fusuma','shoji','wall'];
  /* —— 屋内：榻榻米（祝仪敷）—— */
  bFloor(B,'dark',-RH,-RH,RH,RH,0.036,'x',{d:4});
  const mats=[[0,0,2,1],[2,0,4,1],[0,1,1,3],[1,1,3,2],[1,2,3,3],[3,1,4,3],[0,3,2,4],[2,3,4,4]],u=RH/2,hw=0.032;
  for(const [a,b,c,d] of mats){const x0=-RH+a*u+0.002,z0=-RH+b*u+0.002,x1=-RH+c*u-0.002,z1=-RH+d*u-0.002,lx=(c-a)>(d-b);
    B.tint=[0.94+B.R()*0.1,0.96+B.R()*0.06,0.9+B.R()*0.1];
    if(lx){bFloor(B,'tatami',x0,z0+hw,x1,z1-hw,0.04,'z',{d:88});B.tint=[1,1,1];bFloor(B,'heri',x0,z0,x1,z0+hw,0.0405,'x',{d:88});bFloor(B,'heri',x0,z1-hw,x1,z1,0.0405,'x',{d:88});}
    else{bFloor(B,'tatami',x0+hw,z0,x1-hw,z1,0.04,'x',{d:88});B.tint=[1,1,1];bFloor(B,'heri',x0,z0,x0+hw,z1,0.0405,'z',{d:88});bFloor(B,'heri',x1-hw,z0,x1,z1,0.0405,'z',{d:88});}}
  B.tint=[1,1,1];
  /* —— 天花：杉板＋竿缘 —— */
  bCeil(B,'cedar',-RH,-RH,RH,RH,CEIL,'z',{ts:2.6,d:20});
  B.detail=true;for(let i=1;i<8;i++)B.box('wood',-RH+i*0.455,CEIL-0.017,0,0.03,0.034,2*RH,{skip:'UNS',d:16});B.detail=false;
  /* —— 屋角四根柱 —— */
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('wood',sx*RH,TOPY/2,sz*RH,0.13,TOPY,0.13,{skip:'UD'});
  /* —— 四面 —— */
  for(let s=0;s<4;s++){
    B.push(0,0,0,s*TAU/4);const X=(s%2===0)?OH:RH,type=sideType[s];
    /* 敷居、鸭居、长押、栏间、小壁 */
    B.box('wood',0,0.02,RH,2*RH-0.13,0.04,0.11,{skip:'EWD'});
    B.box('wood',0,KAMOI+0.07,RH,2*RH-0.13,0.06,0.11,{skip:'EW'});B.box('wood',0,KAMOI+0.15,RH,2*RH-0.13,0.1,0.135,{skip:'EW'});
    B.box('wood',0,2.39,RH,2*RH-0.13,0.07,0.11,{skip:'EW'});
    B.box('wood',0,2.175,RH,2*RH-0.13,0.022,0.03,{skip:'EW',d:24});
    B.detail=true;for(let i=1;i<52;i++)B.box('wood',-RH+0.065+i*(2*RH-0.13)/52,2.1775,RH,0.014,0.355,0.02,{skip:'UD',d:20});B.detail=false;
    B.quad('plaster',[-RH,2.42,RH+0.035],[2*RH,0,0],[0,TOPY-2.42,0],{d:20});
    /* 门扇 */
    const xs=[-1.3275,-0.4425,0.4425,1.3275];
    if(type==='shoji'||type==='fusuma'){
      for(let i=0;i<4;i++){const inner=i===1||i===2;if(inner){B.door=s+1;B.slide=[i===1?-0.87:0.87,0,0];}
        if(type==='shoji')bShoji(B,xs[i],inner?-0.018:0.018);else bFusuma(B,xs[i],inner?-0.018:0.018,i);
        B.door=0;B.slide=[0,0,0];}
      if(type==='shoji'){B.glowRect([0,1.11,RH+0.03],[0,0,1],[1.72,0,0],[0,0.66,0],vmul(ANDON,0.9));B.glowRect([0,1.11,RH-0.03],[0,0,-1],[1.72,0,0],[0,0.66,0],vmul(LANT,0.3));}
    }else{
      B.box('plaster',0,0.04+0.88,RH,2*RH-0.13,1.76,0.07,{skip:'EWUD',d:28});
      B.box('wood',0,0.04+0.88,RH,0.1,1.76,0.1,{skip:'UD'});
      /* 挂轴 */
      const S=ATL.scroll;B.quad('fusuma',[-0.62,0.52,RH-0.05],[-0.46,0,0],[0,1.2,0],{uv:[S[0],S[1],S[2],S[3]],d:40});
      B.detail=true;B.tint=[0.3,0.24,0.2];B.tube('lacq',[[-0.6,0.515,RH-0.05],[-1.1,0.515,RH-0.05]],0.014,6,{d:16});B.tube('lacq',[[-0.6,1.725,RH-0.05],[-1.1,1.725,RH-0.05]],0.009,5,{d:16});B.tint=[1,1,1];B.detail=false;
    }
    /* 回廊：地板、天花、搁栅 */
    bFloor(B,'floor',-X,RH+0.055,X,OH,0,'x',{d:88});
    bCeil(B,'cedar',-X,RH,X,OH+0.06,TOPY,'x',{ts:2.2,d:14});
    B.detail=true;const nj=Math.round(2*X/0.36);for(let i=0;i<=nj;i++)B.box('wood',-X+0.03+i*(2*X-0.06)/nj,TOPY-0.035,RH+EW/2+0.03,0.05,0.07,EW+0.06,{skip:'UNS',d:14});B.detail=false;
    /* 外柱、桁、地板边 */
    for(const px of [-0.91,0.91])B.box('wood',px,TOPY/2,OH,0.115,TOPY,0.115,{skip:'UD'});
    B.box('wood',0,TOPY-0.09,OH,2*OH-0.115,0.18,0.12,{skip:'EWU'});
    B.box('wood',0,-0.06,OH+0.03,2*OH+0.12,0.12,0.06,{skip:'N',d:20});
    /* 栏杆三段，可按实例隐藏 */
    const bays=[[-OH+0.0575,-0.91-0.0575],[-0.91+0.0575,0.91-0.0575],[0.91+0.0575,OH-0.0575]];
    for(let b=0;b<3;b++){B.tag=1+s*3+b;bRail(B,bays[b][0],bays[b][1],OH);}B.tag=0;
    /* 庇：瓦坡、椽子，可按实例隐藏 */
    B.tag=13+s;
    {const y0=3.24,z0=OH+0.06,dz=EAVE-0.06,dy=-0.48,Ls=Math.hypot(dz,dy),ez=[0,dy/Ls,dz/Ls],ey=[0,ez[2],-ez[1]],Xi=OH+0.06,Xo=OH+EAVE;
      B.pushBasis([0,y0,z0],[1,0,0],ey,ez);
      B.tint=[1.7,1.8,2.0];bFloor(B,'tile',-Xi,0,Xi,Ls,0,'z',{d:16,uo:0,vo:0,ts:1.2});B.tint=[1,1,1];bCeil(B,'cedar',-Xi,0,Xi,Ls,-0.06,'z',{d:10,ts:2.2});
      B.quad('wood',[-Xo,-0.07,Ls],[2*Xo,0,0],[0,0.09,0],{d:12});
      B.tint=[1.7,1.8,2.0];for(const sg of [-1,1]){const bk=B.bucket('tile');B.patch(bk,(Xo-Xi)*16,Ls*16);const n=[0,1,0],a=B.v(bk,[sg*Xi,0,0],n,sg*Xi/1.2,0,0,0),b=B.v(bk,[sg*Xi,0,Ls],n,sg*Xi/1.2,Ls/1.2,0,1),c=B.v(bk,[sg*Xo,0,Ls],n,sg*Xo/1.2,Ls/1.2,1,1);
        if(sg>0)bk.I.push(a,b,c);else bk.I.push(a,c,b);
        const bk2=B.bucket('cedar');B.patch(bk2,(Xo-Xi)*8,Ls*8);const n2=[0,-1,0],a2=B.v(bk2,[sg*Xi,-0.06,0],n2,0,0,0,0),b2=B.v(bk2,[sg*Xi,-0.06,Ls],n2,0,Ls/2,0,1),c2=B.v(bk2,[sg*Xo,-0.06,Ls],n2,0.4,Ls/2,1,1);
        if(sg>0)bk2.I.push(a2,c2,b2);else bk2.I.push(a2,b2,c2);}B.tint=[1,1,1];
      B.detail=true;B.tint=[1.5,1.6,1.8];
      const nt=Math.round(2*Xi/0.3);for(let i=0;i<=nt;i++){const x=-Xi+i*2*Xi/nt;B.tube('tile',[[x,0.012,0.0],[x,0.012,Ls-0.02],[x,0.012,Ls+0.03]],[0.05,0.05,0.045],6,{d:10});}
      for(const sg of [-1,1])B.tube('tile',[[sg*Xi,0.03,0],[sg*(Xo+0.02),0.03,Ls+0.03]],0.062,6,{d:10});
      B.tint=[1,1,1];for(let i=0;i<=nt;i++){const x=-Xi+0.02+i*(2*Xi-0.04)/nt;B.box('wood',x,-0.095,Ls/2,0.045,0.06,Ls,{skip:'UN',d:10});}
      B.detail=false;B.pop();}
    B.tag=0;
    B.pop();
  }
  /* —— 外角四根柱 —— */
  for(const sx of [-1,1])for(const sz of [-1,1])B.box('wood',sx*OH,TOPY/2,sz*OH,0.12,TOPY,0.12,{skip:'UD'});
  /* —— 上下封口（叠起来时藏在里面） —— */
  bCeil(B,'dark',-OH-0.05,-OH-0.05,OH+0.05,OH+0.05,-0.115,'x',{d:2});bFloor(B,'dark',-OH-0.05,-OH-0.05,OH+0.05,OH+0.05,SH-0.012,'x',{d:2});
  for(let s=0;s<4;s++){B.push(0,0,0,s*TAU/4);B.quad('dark',[-OH,TOPY,OH+0.02],[2*OH,0,0],[0,SH-0.012-TOPY,0],{d:2});B.pop();}
  /* —— 灯 —— */
  bAndon(B,-1.2,0.04,-1.15,2.3);
  bChochin(B,OH-0.5,2.52,OH-0.5,TOPY,2.6,false);bChochin(B,-(OH-0.5),2.52,-(OH-0.5),TOPY,2.6,false);
  bChochin(B,OH-0.5,2.52,-(OH-0.5),TOPY,1.7,false);bChochin(B,-(OH-0.5),2.52,OH-0.5,TOPY,1.7,false);
  /* —— 屋里的陈设 —— */
  B.detail=true;B.tag=17;
  B.push(0.3,0.04,0.15);B.tint=[0.55,0.4,0.36];
  B.lathe('lacq',[[0,0.285],[0.43,0.285],[0.445,0.3],[0.43,0.318],[0,0.318]],28,{d:48});
  for(let k=0;k<4;k++){const a=k*TAU/4+0.78;B.box('lacq',Math.cos(a)*0.3,0.143,Math.sin(a)*0.3,0.05,0.285,0.05,{skip:'UD'});}
  B.tint=[0.3,0.42,0.5];B.push(-0.1,0.318,0.05);
  B.lathe('plaster',[[0.0,0.0],[0.055,0.0],[0.085,0.03],[0.09,0.065],[0.07,0.1],[0.035,0.112],[0.0,0.112]],14,{d:40,ts:0.4});
  B.tube('plaster',[[0.08,0.05,0],[0.13,0.075,0],[0.15,0.105,0]],[0.016,0.012,0.009],6,{d:40});B.tube('brass',[[-0.05,0.1,0],[-0.07,0.17,0],[0,0.2,0],[0.07,0.17,0],[0.05,0.1,0]],0.005,4,{d:20});B.pop();
  for(const [cx,cz] of [[0.14,-0.12],[0.2,0.16]]){B.push(cx,0.318,cz);B.lathe('plaster',[[0.0,0.004],[0.022,0.0],[0.03,0.012],[0.036,0.05],[0.032,0.05],[0.026,0.014],[0,0.01]],10,{d:40,ts:0.4});B.pop();}
  B.pop();
  B.tag=19;B.tint=[0.62,0.3,0.3];B.box('cloth',0.3,0.075,0.95,0.52,0.07,0.52,{skip:'D',d:40});B.box('cloth',1.02,0.075,0.1,0.52,0.07,0.52,{skip:'D',d:40});
  /* 屏风 */
  B.tag=18;
  {const pw=0.44,ph=1.25,Y=ATL.byobu,K=ATL.kara;let x=0.25,z=-1.38;
    for(let i=0;i<4;i++){const a=(i%2?0.42:-0.42),dx=Math.cos(a)*pw,dz=Math.sin(a)*pw;
      B.tint=[1,1,1];B.quad('fusuma',[x,0.045,z],[dx,0,dz],[0,ph,0],{uv:[lerp(Y[0],Y[2],i/4),Y[1],lerp(Y[0],Y[2],(i+1)/4),Y[3]],d:40});
      B.tint=[0.5,0.45,0.4];B.quad('fusuma',[x+dx,0.045,z+dz],[-dx,0,-dz],[0,ph,0],{uv:[K[0]+0.3,K[1]+0.05,K[0]+0.45,K[3]-0.05],d:24});
      x+=dx;z+=dz;}}
  B.tint=[1,1,1];B.detail=false;B.tag=0;
  /* 楼上那一层的灯笼：只用来照亮庇上的瓦 */
  for(const sx of [-1,1])for(const sz of [-1,1])B.lamp([sx*(OH-0.5),2.52+SH,sz*(OH-0.5)],LANT,5.5,0.11,2,true);
  B.finish(SMALL?2048:4096);
  return B;
}
