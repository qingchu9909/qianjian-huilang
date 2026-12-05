/* ───────────── 贴图：实拍木纹（Poly Haven, CC0）＋ 现场画的纸、金箔画、布、瓦 ───────────── */
/* Firefox 112、Safari 16 之前的画布没有 roundRect：补一个，金箔画上的云纹要用 */
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect)
  CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.max(0,Math.min(+r||0,w/2,h/2));this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();return this;};
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function texOpts(t,srgb,repeat=true){t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=repeat?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.anisotropy=ANISO;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
const texFrom=(c,srgb=true,repeat=true)=>texOpts(new THREE.CanvasTexture(c),srgb,repeat);
function px(r,g,b,srgb){const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;}
function tileNoise(R,base,oct){
  const grids=[];for(let o=0;o<oct;o++){const n=base<<o,g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=R();grids.push([n,g]);}
  return(u,v)=>{let s=0,a=0.5,norm=0;for(const [n,g] of grids){const x=u*n,y=v*n,xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    const x0=((xi%n)+n)%n,y0=((yi%n)+n)%n,x1=(x0+1)%n,y1=(y0+1)%n;s+=a*lerp(lerp(g[y0*n+x0],g[y0*n+x1],fx),lerp(g[y1*n+x0],g[y1*n+x1],fx),fy);norm+=a;a*=0.5;}return s/norm;};
}
function normalFromHeight(H,w,h,k){
  const c=cnv(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const l=H[y*w+((x-1+w)%w)],r=H[y*w+((x+1)%w)],u=H[((y-1+h)%h)*w+x],dn=H[((y+1)%h)*w+x];
    let nx=(l-r)*k,ny=(dn-u)*k*-1,nz=1;const il=1/Math.hypot(nx,ny,nz);const i=(y*w+x)*4;d[i]=(nx*il*0.5+0.5)*255;d[i+1]=(ny*il*0.5+0.5)*255;d[i+2]=(nz*il*0.5+0.5)*255;d[i+3]=255;}
  g.putImageData(im,0,0);return c;
}

function paintPaper(R,warm){
  const S=512,c=cnv(S,S),g=c.getContext('2d'),n=tileNoise(R,4,6),im=g.createImageData(S,S),d=im.data;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const v=n(x/S,y/S),f=0.9+0.16*v,i=(y*S+x)*4;d[i]=(warm?246:238)*f;d[i+1]=(warm?222:227)*f;d[i+2]=(warm?176:203)*f;d[i+3]=255;}
  g.putImageData(im,0,0);
  for(let i=0;i<900;i++){const x=R()*S,y=R()*S,a=R()*TAU,l=6+R()*26,b=R()<0.5;g.strokeStyle=b?`rgba(255,250,236,${0.05+R()*0.1})`:`rgba(150,128,96,${0.04+R()*0.07})`;g.lineWidth=0.5+R()*0.8;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*0.5+(R()-0.5)*8,y+Math.sin(a)*l*0.5+(R()-0.5)*8,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
  return c;
}
function paintLampPaper(R){
  const c=paintPaper(R,true),g=c.getContext('2d'),S=512;
  const gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'rgba(120,50,10,0.5)');gr.addColorStop(0.3,'rgba(255,220,150,0)');gr.addColorStop(0.7,'rgba(255,220,150,0)');gr.addColorStop(1,'rgba(120,50,10,0.55)');g.fillStyle=gr;g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(70,34,12,0.45)';g.lineWidth=2;for(let i=0;i<=16;i++){const y=i/16*S;g.beginPath();g.moveTo(0,y);g.lineTo(S,y);g.stroke();}
  return c;
}
function paintHeri(R){
  const S=128,c=cnv(S,S),g=c.getContext('2d');g.fillStyle='#10131f';g.fillRect(0,0,S,S);
  for(let y=0;y<S;y+=2){g.fillStyle=`rgba(255,255,255,${0.02+R()*0.03})`;g.fillRect(0,y,S,1);}
  g.fillStyle='#a8873c';for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*32+16+(j%2?16:0),y=j*32+16;g.beginPath();g.moveTo(x,y-7);g.lineTo(x+7,y);g.lineTo(x,y+7);g.lineTo(x-7,y);g.closePath();g.fill();}
  g.fillStyle='#10131f';for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*32+16+(j%2?16:0),y=j*32+16;g.fillRect(x-1.5,y-1.5,3,3);}
  return c;
}
function paintCloth(R){
  const S=256,c=cnv(S,S),g=c.getContext('2d');g.fillStyle='#5c1418';g.fillRect(0,0,S,S);
  g.strokeStyle='rgba(214,160,74,0.55)';g.lineWidth=1.3;const s=32;
  for(let j=-1;j<=S/s;j++)for(let i=-1;i<=S/s;i++){const x=i*s+(j%2?s/2:0),y=j*s*0.866;for(let k=0;k<6;k++){const a=k*TAU/6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*s/2,y+Math.sin(a)*s/2);g.stroke();
      g.beginPath();g.moveTo(x+Math.cos(a)*s/2,y+Math.sin(a)*s/2);g.lineTo(x+Math.cos(a+TAU/6)*s/2,y+Math.sin(a+TAU/6)*s/2);g.stroke();}}
  const im=g.getImageData(0,0,S,S),d=im.data;for(let i=0;i<d.length;i+=4){const f=0.86+0.2*R()*((i>>2)%2?1:0.8);d[i]*=f;d[i+1]*=f;d[i+2]*=f;}g.putImageData(im,0,0);
  return c;
}
function paintTile(R){
  const S=512,H=new Float32Array(S*S),c=cnv(S,S),g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data,n=tileNoise(R,8,5);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S*4,v=y/S*4,fu=u-Math.floor(u),fv=v-Math.floor(v),col=Math.floor(u),row=Math.floor(v);
    const pan=0.5-0.5*Math.cos(fu*TAU),lap=fv,edge=sstep(0,0.06,fv);
    const h=pan*0.35+lap*0.5+0.1*n(x/S,y/S);H[y*S+x]=h*edge+(1-edge)*0.0;
    const tone=0.78+0.3*((Math.sin(col*12.9898+row*78.233)*43758.5453)%1+1)%1*0.5+0.12*n(x/S*2,y/S*2),i=(y*S+x)*4,sh=0.55+0.45*edge;
    d[i]=46*tone*sh;d[i+1]=52*tone*sh;d[i+2]=62*tone*sh;d[i+3]=255;}
  g.putImageData(im,0,0);return {color:c,normal:normalFromHeight(H,S,S,5)};
}
function paintBrass(R){
  const S=64,c=cnv(S,S),g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data;for(let i=0;i<S*S;i++){const f=0.82+0.3*R();d[i*4]=200*f;d[i*4+1]=150*f;d[i*4+2]=66*f;d[i*4+3]=255;}g.putImageData(im,0,0);return c;
}

/* 一张 2048 图集：金箔松云图（袄绘）、唐纸、挂轴、屏风 */
const ATL={paint:[0,0.5,1,1],kara:[0,0,0.5,0.5],scroll:[0.5,0,0.75,0.5],byobu:[0.75,0,1,0.5]};
function paintFusumaAtlas(R){
  const c=cnv(2048,2048),g=c.getContext('2d');
  const goldGround=(x0,y0,w,h,sq)=>{g.fillStyle='#b48d38';g.fillRect(x0,y0,w,h);
    for(let y=y0;y<y0+h;y+=sq)for(let x=x0;x<x0+w;x+=sq){const t=R();g.fillStyle=t<0.5?`rgba(232,196,104,${0.10+R()*0.22})`:`rgba(120,84,26,${0.05+R()*0.16})`;g.fillRect(x,y,sq,sq);}
    g.strokeStyle='rgba(88,60,18,0.35)';g.lineWidth=1;for(let y=y0;y<=y0+h;y+=sq){g.beginPath();g.moveTo(x0,y+0.5);g.lineTo(x0+w,y+0.5);g.stroke();}for(let x=x0;x<=x0+w;x+=sq){g.beginPath();g.moveTo(x+0.5,y0);g.lineTo(x+0.5,y0+h);g.stroke();}
    for(let i=0;i<w*h/900;i++){g.fillStyle=`rgba(${R()<0.5?'255,236,170':'70,48,14'},${0.04+R()*0.08})`;g.fillRect(x0+R()*w,y0+R()*h,1+R()*3,1+R()*2);}};
  const mist=(x0,y0,w,h,count)=>{for(let i=0;i<count;i++){const y=y0+R()*h,x=x0+R()*w-w*0.2,len=w*(0.25+R()*0.45),th=h*(0.03+R()*0.05);
      for(let k=0;k<3;k++){const yy=y+k*th*0.9,xx=x+(k%2?len*0.18:0),ll=len*(1-k*0.22);g.fillStyle='rgba(236,204,120,0.9)';g.beginPath();g.roundRect(xx,yy,ll,th,th/2);g.fill();
        g.strokeStyle='rgba(120,84,30,0.45)';g.lineWidth=1.5;g.stroke();}}};
  /* 金地松云 */
  g.save();g.beginPath();g.rect(0,0,2048,1024);g.clip();
  goldGround(0,0,2048,1024,64);
  g.fillStyle='rgba(250,244,226,0.95)';g.beginPath();g.arc(1640,250,120,0,TAU);g.fill();g.strokeStyle='rgba(120,90,40,0.4)';g.lineWidth=2;g.stroke();
  mist(0,60,2048,330,7);
  const pads=[];
  const limb=(x,y,a,len,w,depth)=>{const steps=14;let px=x,py=y,ang=a;
    for(let i=0;i<steps;i++){const t=i/steps,ww=w*(1-t*0.72),nx=px+Math.cos(ang)*len/steps,ny=py+Math.sin(ang)*len/steps;
      g.strokeStyle='#241509';g.lineWidth=ww;g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();
      g.strokeStyle='rgba(120,78,40,0.55)';g.lineWidth=ww*0.3;g.beginPath();g.moveTo(px-ww*0.2,py-ww*0.2);g.lineTo(nx-ww*0.2,ny-ww*0.2);g.stroke();
      px=nx;py=ny;ang+=(R()-0.5)*0.55+(depth===0?-0.02:0);
      if(depth<2&&i>3&&R()<(depth===0?0.42:0.3))limb(px,py,ang+(R()<0.5?-1:1)*(0.5+R()*0.7),len*(0.34+R()*0.3),ww*0.6,depth+1);
      if(depth>0&&i>steps*0.45&&R()<0.5)pads.push([px,py,40+R()*46]);}
    pads.push([px,py,48+R()*50]);};
  limb(170,1040,-1.15,900,78,0);limb(260,1040,-0.5,520,40,1);
  pads.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,r] of pads){const gr=g.createRadialGradient(x,y,r*0.1,x,y-r*0.2,r);gr.addColorStop(0,'#3d6a38');gr.addColorStop(1,'#16301c');g.fillStyle=gr;
    g.beginPath();g.ellipse(x,y,r*1.25,r*0.62,0,Math.PI,TAU);g.lineTo(x+r*1.25,y+r*0.12);g.quadraticCurveTo(x,y+r*0.3,x-r*1.25,y+r*0.12);g.closePath();g.fill();
    g.strokeStyle='rgba(130,176,104,0.5)';g.lineWidth=1.2;for(let k=0;k<26;k++){const a=Math.PI+k/25*Math.PI,rr=r*(0.55+R()*0.45);g.beginPath();g.moveTo(x,y+r*0.1);g.lineTo(x+Math.cos(a)*rr*1.25,y+Math.sin(a)*rr*0.62);g.stroke();}}
  mist(0,640,2048,330,5);
  g.restore();
  /* 唐纸：青海波暗纹 */
  g.save();g.beginPath();g.rect(0,1024,1024,1024);g.clip();g.fillStyle='#c9bd9f';g.fillRect(0,1024,1024,1024);
  g.strokeStyle='rgba(255,250,232,0.30)';g.lineWidth=1.4;const s=64;
  for(let j=0;j<=33;j++)for(let i=-1;i<=16;i++){const x=i*s+(j%2?s/2:0),y=1024+j*s/2;for(let k=1;k<=3;k++){g.beginPath();g.arc(x+s/2,y+s/2,s/2*k/3,Math.PI,TAU);g.stroke();}}
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(${R()<0.5?'255,255,245':'110,96,70'},${0.03+R()*0.05})`;g.fillRect(R()*1024,1024+R()*1024,1+R()*2,1);}
  g.restore();
  /* 挂轴：水墨远山 */
  g.save();g.beginPath();g.rect(1024,1024,512,1024);g.clip();g.fillStyle='#2c3a2e';g.fillRect(1024,1024,512,1024);
  g.fillStyle='#8d6f2c';g.fillRect(1024,1024,512,90);g.fillRect(1024,1958,512,90);g.fillStyle='#e9dfc6';g.fillRect(1070,1130,420,810);
  const n=tileNoise(R,4,5);
  for(let L=0;L<4;L++){const base=1380+L*120,amp=150-L*22;g.fillStyle=`rgba(40,44,46,${0.16+L*0.15})`;g.beginPath();g.moveTo(1070,1940);
    for(let x=0;x<=420;x+=4){const h=n(x/420*0.9+L*0.37,L*0.21)*amp+Math.max(0,1-Math.abs(x-(140+L*60))/120)*amp*0.9;g.lineTo(1070+x,base-h);}g.lineTo(1490,1940);g.closePath();g.fill();}
  const fog=g.createLinearGradient(0,1500,0,1940);fog.addColorStop(0,'rgba(233,223,198,0)');fog.addColorStop(1,'rgba(233,223,198,0.9)');g.fillStyle=fog;g.fillRect(1070,1500,420,440);
  g.strokeStyle='rgba(30,28,26,0.8)';g.lineCap='round';for(let k=0;k<5;k++){g.lineWidth=5+R()*5;const x=1440-(k>2?34:0),y=1170+(k%3)*56;g.beginPath();g.moveTo(x-10+R()*8,y);g.quadraticCurveTo(x+R()*14,y+18,x-6+R()*10,y+38);g.stroke();}
  g.fillStyle='#b3261a';g.fillRect(1424,1350,26,26);
  g.restore();
  /* 屏风：金地流水 */
  g.save();g.beginPath();g.rect(1536,1024,512,1024);g.clip();goldGround(1536,1024,512,1024,64);
  for(let k=0;k<9;k++){const y0=1500+k*62;g.strokeStyle=k%2?'rgba(24,52,92,0.9)':'rgba(240,244,240,0.9)';g.lineWidth=k%2?16:5;g.beginPath();g.moveTo(1536,y0);
    for(let x=0;x<=512;x+=8)g.lineTo(1536+x,y0+Math.sin(x/512*TAU*2+k*0.7)*26+Math.sin(x/512*TAU*5+k)*8);g.stroke();}
  for(let i=0;i<26;i++){const x=1560+R()*460,y=1090+R()*380,r=14+R()*18,red=R()<0.6;g.fillStyle=red?'#a8321c':'#c9731c';g.beginPath();for(let k=0;k<10;k++){const a=k/10*TAU+0.3,rr=k%2?r*0.42:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();}
  g.restore();
  return c;
}

/* 另外两幅障壁画，不是每间屋都画松：上半张金地红枫流水，下半张银地墨竹月。手机上用半幅尺寸 */
function paintFusumaAlt(R){
  const K=SMALL?0.5:1,c=cnv(2048*K,2048*K),g=c.getContext('2d');g.scale(K,K);
  const leaf=(y0,base,hi,lo,seam)=>{g.fillStyle=base;g.fillRect(0,y0,2048,1024);
    for(let y=y0;y<y0+1024;y+=64)for(let x=0;x<2048;x+=64){g.fillStyle=R()<0.5?`rgba(${hi},${0.10+R()*0.22})`:`rgba(${lo},${0.05+R()*0.16})`;g.fillRect(x,y,64,64);}
    g.strokeStyle=seam;g.lineWidth=1;for(let y=y0;y<=y0+1024;y+=64){g.beginPath();g.moveTo(0,y+0.5);g.lineTo(2048,y+0.5);g.stroke();}for(let x=0;x<=2048;x+=64){g.beginPath();g.moveTo(x+0.5,y0);g.lineTo(x+0.5,y0+1024);g.stroke();}};
  const bands=(y0,h,count,fill,edge)=>{for(let i=0;i<count;i++){const y=y0+R()*h,x=R()*2048-400,len=520+R()*900,th=30+R()*46;
      for(let k=0;k<3;k++){g.fillStyle=fill;g.beginPath();g.roundRect(x+(k%2?len*0.18:0),y+k*th*0.9,len*(1-k*0.22),th,th/2);g.fill();g.strokeStyle=edge;g.lineWidth=1.5;g.stroke();}}};
  /* —— 金地红枫流水 —— */
  g.save();g.beginPath();g.rect(0,0,2048,1024);g.clip();
  leaf(0,'#b48d38','232,196,104','120,84,26','rgba(88,60,18,0.35)');
  bands(40,240,4,'rgba(236,204,120,0.9)','rgba(120,84,30,0.45)');
  for(let k=0;k<8;k++){const yy=772+k*34;g.strokeStyle=k%2?'rgba(24,52,92,0.92)':'rgba(240,244,240,0.9)';g.lineWidth=k%2?20:5;g.lineCap='butt';g.beginPath();g.moveTo(0,yy);
    for(let x=0;x<=2048;x+=16)g.lineTo(x,yy+Math.sin(x/2048*TAU*3+k*0.7)*30+Math.sin(x/2048*TAU*7+k)*9);g.stroke();}
  const tips=[];
  const twig=(x,y,a,len,w,depth)=>{const n=10;
    for(let i=0;i<n;i++){const nx=x+Math.cos(a)*len/n,ny=y+Math.sin(a)*len/n,ww=w*(1-i/n*0.7);g.strokeStyle='#2a170c';g.lineWidth=ww;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();
      g.strokeStyle='rgba(120,78,40,0.5)';g.lineWidth=ww*0.28;g.beginPath();g.moveTo(x-ww*0.2,y-ww*0.2);g.lineTo(nx-ww*0.2,ny-ww*0.2);g.stroke();
      x=nx;y=ny;a+=(R()-0.5)*0.5;
      if(depth<2&&i>2&&R()<0.42)twig(x,y,a+(R()<0.5?-1:1)*(0.5+R()*0.6),len*(0.4+R()*0.25),ww*0.6,depth+1);
      if(depth>0&&i>3)tips.push([x,y]);}
    tips.push([x,y]);};
  twig(2090,40,2.62,1180,58,0);twig(2090,330,2.95,640,30,1);
  const maple=(x,y,r,rot,col)=>{g.fillStyle=col;g.beginPath();for(let k=0;k<14;k++){const a=rot+k/14*TAU,rr=k%2?r*0.36:r*(0.72+0.28*Math.cos(k/14*TAU));g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}g.closePath();g.fill();};
  const red=()=>{const q=R();return q<0.5?'#a8281a':q<0.8?'#c4521a':'#7c1712';};
  for(const [x,y] of tips)for(let k=0;k<5;k++)maple(x+(R()-0.5)*120,y+(R()-0.5)*96,16+R()*20,R()*TAU,red());
  for(let i=0;i<20;i++)maple(R()*2048,730+R()*270,11+R()*11,R()*TAU,red());
  g.restore();
  /* —— 银地墨竹月 —— */
  g.save();g.beginPath();g.rect(0,1024,2048,1024);g.clip();
  leaf(1024,'#a39f92','226,224,212','92,90,84','rgba(60,58,52,0.32)');
  g.fillStyle='rgba(246,244,232,0.96)';g.beginPath();g.arc(430,1024+300,150,0,TAU);g.fill();g.strokeStyle='rgba(70,68,60,0.35)';g.lineWidth=2;g.stroke();
  bands(1024+110,280,5,'rgba(216,214,202,0.85)','rgba(80,78,70,0.4)');
  for(let b=0;b<9;b++){let x=880+b*124+(R()-0.5)*80,y=2048+20;const lean=(R()-0.5)*0.2,w=14+R()*16,ink=0.5+R()*0.45,seg=92+R()*50,top=1024+50+R()*380;
    while(y>top){const ny=y-seg,nx=x+lean*seg;g.lineCap='butt';g.strokeStyle=`rgba(26,30,28,${ink})`;g.lineWidth=w;g.beginPath();g.moveTo(x,y-3);g.lineTo(nx,ny+3);g.stroke();
      g.strokeStyle=`rgba(206,206,194,${ink*0.35})`;g.lineWidth=w*0.22;g.beginPath();g.moveTo(x-w*0.22,y-3);g.lineTo(nx-w*0.22,ny+3);g.stroke();
      if(R()<0.55){const dir=R()<0.5?-1:1;
        for(let l=0;l<5;l++){const a=dir>0?-0.2+R()*1.0:Math.PI+0.2-R()*1.0,ll=80+R()*90,tx=nx+Math.cos(a)*ll,ty=ny+Math.abs(Math.sin(a))*ll*0.9+ll*0.25,mx=(nx+tx)/2,my=(ny+ty)/2,px=-(ty-ny)/ll*13,py=(tx-nx)/ll*13;
          g.fillStyle=`rgba(22,28,24,${0.5+R()*0.42})`;g.beginPath();g.moveTo(nx,ny);g.quadraticCurveTo(mx+px,my+py,tx,ty);g.quadraticCurveTo(mx-px,my-py,nx,ny);g.fill();}}
      x=nx;y=ny;}}
  bands(1024+720,240,4,'rgba(216,214,202,0.8)','rgba(80,78,70,0.4)');
  g.restore();
  return c;
}

const TEX={};
/* 实拍贴图一共三四兆：边下边报进度，断了或卡住都自动重试两次；地址带构建号，换过图的老访客不会拿到旧缓存 */
const STALL_MS=20000;
function withTimeout(p,ms,onTimeout){let t;return Promise.race([p,new Promise((_,rej)=>{t=setTimeout(()=>{if(onTimeout)onTimeout();rej(new Error('超时'));},ms);})]).finally(()=>clearTimeout(t));}
async function fetchImage(url,onBytes){
  /* fetch 用不了（老浏览器、内嵌页面的安全策略）就退回普通的 <img> 加载：没有进度，但能出图 */
  let err,plain=typeof fetch!=='function'||typeof AbortController!=='function';
  for(let attempt=0;attempt<3;attempt++){
    if(attempt)await new Promise(r=>setTimeout(r,700*attempt*attempt));
    let got=0;
    try{
      if(plain){const img=new Image();img.src=url;await withTimeout(img.decode(),45000,()=>{img.src='';});onBytes(1,1);return img;}
      /* 连着二十秒一个字节都没来就当卡死：中止这一次，进重试 */
      const ac=new AbortController();let wd=0;const kick=()=>{clearTimeout(wd);wd=setTimeout(()=>ac.abort(),STALL_MS);};
      let blob;
      try{
        kick();
        const res=await fetch(url,{signal:ac.signal}).catch(e=>{if(!ac.signal.aborted)plain=true;throw e;});
        if(!res.ok)throw new Error('HTTP '+res.status);
        kick();const total=+res.headers.get('content-length')||0;onBytes(0,total);
        if(res.body&&res.body.getReader){const rd=res.body.getReader(),chunks=[];for(;;){const {done,value}=await rd.read();if(done)break;kick();chunks.push(value);got+=value.length;onBytes(got,total);}blob=new Blob(chunks,{type:'image/jpeg'});}
        else{blob=await res.blob();got=blob.size;onBytes(got,total||got);}
      }finally{clearTimeout(wd);}
      if(/\.webp\b/.test(url))blob=new Blob([blob],{type:'image/webp'});
      const img=new Image(),src=URL.createObjectURL(blob);img.src=src;
      try{await img.decode();}finally{URL.revokeObjectURL(src);}
      return img;
    }catch(e){err=e;onBytes(0,0);}
  }
  throw err;
}
const H2=(()=>{try{const n=performance.getEntriesByType('navigation')[0];return !!n&&/^(h2|h3)/.test(n.nextHopProtocol||'');}catch(e){return false;}})();
const PHOTO=[];for(const s of ['wood','floor','cedar','tatami','plaster','lacq'])for(const [part,srgb] of [['d',true],['n',false],['r',false]])PHOTO.push({key:s+'_'+part,srgb});
/* 一整套实拍贴图：ext 是文件后缀；每张图的进度还没收到响应头的按 est 字节估，免得进度条一开始就冲到头；有一张失败就不再报，免得进度文字盖掉出错提示。
   partial：缺几张也算数，没取到的就不在结果里（后台下的高清图用它，到了几张换几张） */
async function fetchPhotoSet(ext,est,onProgress,partial=false){
  const prog=[];let shown=0,failed=false;
  const report=()=>{if(failed||!onProgress)return;let a=0,b=0;for(const p of prog){a+=p[0];b+=p[1]||Math.max(p[0],est);}const f=b?Math.min(a/b,0.99):0;if(f>shown){shown=f;onProgress(f);}};
  /* HTTP/1.1 下最多同时下六张：浏览器本来也只开六条连接，多出来的在浏览器里排队，卡死计时会在请求还没发出时就开始走；拿到名额再发请求、再计时。
     HTTP/2、3 一条连接能同时走所有请求，就一次全发出去，省掉几轮来回的等待 */
  const POOL=H2?PHOTO.length:6,waiters=[];let active=0;
  const acquire=()=>active<POOL?(active++,Promise.resolve()):new Promise(r=>waiters.push(r));
  const release=()=>{const w=waiters.shift();if(w)w();else active--;};
  const out={};
  await Promise.all(PHOTO.map(({key})=>{const slot=[0,0];prog.push(slot);
    return acquire().then(()=>fetchImage(`tex/${key}${ext}?v=${BUILD}`,(got,total)=>{slot[0]=got;slot[1]=total;report();}).finally(release))
      .then(img=>{out[key]=img;},()=>{if(partial)return;failed=true;throw new Error(`贴图 ${key} 没取到，可能是网络断了一下`);});}));
  onProgress&&onProgress(1);return out;
}
/* 能解 WebP 就先下一套 512 像素的小图（一共九十来 KB）把楼搭起来，1024 像素的高清图在后台接着下，到了整套换上；
   解不了 WebP 的老浏览器照旧整套下 JPG。TEX_HI 是高清图那一套：没取到的那几张留着小图，一张都没取到就是 null */
const WEBP_OK=new Promise(r=>{const i=new Image();i.onload=()=>r(i.width===1&&i.height===1);i.onerror=()=>r(false);
  i.src='data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';});
let TEX_HI=null,TEX_HI_IMGS=null;
function texUpgrade(key){const t=TEX[key],img=TEX_HI_IMGS&&TEX_HI_IMGS[key];if(!t||!img||t.image===img)return false;
  /* 小图换大图：显卡上为小图分的空间放不下大图，先放掉旧的，下一帧按新尺寸重新分配 */
  t.dispose();t.image=img;t.needsUpdate=true;return true;}
async function loadTextures(onProgress){
  const R=rng(7);let imgs=null;
  if(await WEBP_OK){
    try{imgs=await fetchPhotoSet('.s.webp',6000,onProgress);}catch(e){imgs=null;}
    if(imgs)TEX_HI=fetchPhotoSet('.webp',90000,null,true).then(m=>Object.keys(m).length?(TEX_HI_IMGS=m):null,()=>null);
  }
  if(!imgs)imgs=await fetchPhotoSet('.jpg',200000,onProgress);
  for(const {key,srgb} of PHOTO)TEX[key]=texOpts(new THREE.Texture(imgs[key]),srgb);
  TEX.flatN=px(128,128,255,false);TEX.white=px(255,255,255,true);TEX.rMid=px(150,150,150,false);TEX.rLow=px(70,70,70,false);TEX.rHigh=px(225,225,225,false);
  TEX.paper=texFrom(paintPaper(R,false));TEX.lampPaper=texFrom(paintLampPaper(R));TEX.heri=texFrom(paintHeri(R));TEX.cloth=texFrom(paintCloth(R));
  const tile=paintTile(R);TEX.tile=texFrom(tile.color);TEX.tileN=texFrom(tile.normal,false);TEX.brass=texFrom(paintBrass(R));
  TEX.fusuma=texFrom(paintFusumaAtlas(R),true,false);
  TEX.fusuma2=texFrom(paintFusumaAlt(rng(11)),true,false);
}
