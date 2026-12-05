/* ───────────── 声音：拨弦、木楼滑动的闷响、纸门的开合，全部现场合成 ───────────── */
const AUD={ctx:null,on:false,out:null,rev:null,notes:[],noise:null,timer:0,n:0};
function audioBuild(){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  const ctx=new AC(),sr=ctx.sampleRate,R=rng(99);AUD.ctx=ctx;
  const out=ctx.createGain();out.gain.value=0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;out.connect(comp);comp.connect(ctx.destination);AUD.out=out;
  /* 大厅的混响：一段四秒多、越往后越闷的噪声 */
  const len=Math.floor(sr*4.4),ir=ctx.createBuffer(2,len,sr);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const t=i/len,env=Math.pow(1-t,2.7)*Math.min(1,i/(sr*0.014));lp+=((R()*2-1)-lp)*lerp(0.6,0.07,t);d[i]=lp*env;}}
  const rev=ctx.createConvolver();rev.buffer=ir;const rg=ctx.createGain();rg.gain.value=0.6;rev.connect(rg);rg.connect(out);AUD.rev=rev;
  /* 拨弦：Karplus–Strong，都节调 */
  for(const f of [73.42,110,146.83,155.56,196,220,233.08,293.66,311.13,392,440]){
    const n=Math.floor(sr*3.8),b=ctx.createBuffer(1,n,sr),d=b.getChannelData(0),N=Math.round(sr/f),src=new Float32Array(N),line=new Float32Array(N);let prev=0;
    for(let i=0;i<N;i++){prev+=((R()*2-1)-prev)*0.62;src[i]=prev;}
    const pick=Math.max(1,Math.floor(N*0.17));for(let i=0;i<N;i++)line[i]=src[i]-0.7*src[(i+pick)%N];
    const g=0.5*Math.exp(-6.9/(f*3.4));let idx=0;
    for(let i=0;i<n;i++){const a=line[idx],nx=line[(idx+1)%N];d[i]=a;line[idx]=(a+nx)*g;idx=(idx+1)%N;}
    const at=Math.floor(sr*0.004);for(let i=0;i<at;i++)d[i]*=i/at;const fo=Math.floor(sr*0.3);for(let i=0;i<fo;i++)d[n-1-i]*=i/fo;
    for(let i=0;i<Math.floor(sr*0.012);i++)d[i]+=(R()*2-1)*0.25*(1-i/(sr*0.012));
    AUD.notes.push(b);
  }
  /* 棕噪声：环境底噪、闷响、门声都从这里取 */
  const nn=Math.floor(sr*3),nb=ctx.createBuffer(1,nn,sr),nd=nb.getChannelData(0);let br=0;for(let i=0;i<nn;i++){br=(br+0.03*(R()*2-1))/1.004;nd[i]=br*4.5;}
  const wn=ctx.createBuffer(1,Math.floor(sr*1.5),sr),wd=wn.getChannelData(0);for(let i=0;i<wd.length;i++)wd[i]=R()*2-1;
  AUD.noise=nb;AUD.white=wn;
  /* 环境：很低的风声和两根持续音 */
  const amb=ctx.createBufferSource();amb.buffer=nb;amb.loop=true;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=170;const ag=ctx.createGain();ag.gain.value=0.16;amb.connect(lp);lp.connect(ag);ag.connect(out);ag.connect(rev);amb.start();
  for(const [f,v] of [[73.42,0.03],[110.4,0.016],[36.71,0.035]]){const o=ctx.createOscillator();o.frequency.value=f;const og=ctx.createGain();og.gain.value=v;const l=ctx.createOscillator();l.frequency.value=0.05+f*0.0004;const lg=ctx.createGain();lg.gain.value=v*0.5;l.connect(lg);lg.connect(og.gain);o.connect(og);og.connect(out);og.connect(rev);o.start();l.start();}
  return true;
}
function audioPluck(i,when,gain,pan,bend){
  const c=AUD.ctx,s=c.createBufferSource();s.buffer=AUD.notes[i];const g=c.createGain();g.gain.value=gain;
  if(bend){s.playbackRate.setValueAtTime(Math.pow(2,bend/1200),when);s.playbackRate.exponentialRampToValueAtTime(1,when+0.22);}
  s.connect(g);let tail=g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);tail=p;}
  tail.connect(AUD.out);const rs=c.createGain();rs.gain.value=0.75;tail.connect(rs);rs.connect(AUD.rev);s.start(when);
}
function audioBurst(buf,when,dur,type,freq,q,gain,pan,toRev){
  const c=AUD.ctx,s=c.createBufferSource();s.buffer=buf;const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=c.createGain();g.gain.value=0;
  s.connect(f);f.connect(g);let tail=g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);tail=p;}
  tail.connect(AUD.out);if(toRev){const rs=c.createGain();rs.gain.value=toRev;tail.connect(rs);rs.connect(AUD.rev);}
  if(dur+0.1>buf.duration)s.loop=true;s.start(when,Math.random()*Math.max(0,buf.duration-dur-0.1),dur+0.05);return {g,f};
}
const PHRASES=[[0,2,7],[1,5,8],[0,4,9],[1,3,6,10],[0,2,6,9],[0,5,7]];
function audioStrum(){
  if(!AUD.on||!AUD.ctx)return;const c=AUD.ctx,t=c.currentTime+0.02,ph=PHRASES[AUD.n++%PHRASES.length];
  ph.forEach((ni,k)=>audioPluck(ni,t+k*0.085+(k===ph.length-1?0.2:0),k===0?0.95:0.6-k*0.07,(k-1)*0.22,k===0?-40:k===ph.length-1?90:0));
  /* 木楼错动的闷响 */
  const r=audioBurst(AUD.noise,t+0.25,5.2,'lowpass',60,0.7,0,0,0.35);r.g.gain.setValueAtTime(0,t+0.25);r.g.gain.linearRampToValueAtTime(0.85,t+1.0);r.g.gain.setValueAtTime(0.85,t+3.0);r.g.gain.linearRampToValueAtTime(0,t+5.4);
  r.f.frequency.setValueAtTime(55,t+0.25);r.f.frequency.linearRampToValueAtTime(150,t+2.2);r.f.frequency.linearRampToValueAtTime(70,t+5);
  const k=audioBurst(AUD.white,t+0.5,1.4,'bandpass',420,9,0,-0.3,0.5);k.g.gain.setValueAtTime(0,t+0.5);k.g.gain.linearRampToValueAtTime(0.05,t+0.9);k.g.gain.linearRampToValueAtTime(0,t+1.9);k.f.frequency.setValueAtTime(380,t+0.5);k.f.frequency.linearRampToValueAtTime(620,t+1.9);
  /* 纸门：先是一小段摩擦，再“嗒”一声到位，由近及远 */
  for(let i=0;i<16;i++){const w=t+0.3+i*0.16+Math.random()*0.25,pan=Math.random()*1.6-0.8,far=i/16,v=0.11*(1-far*0.75);
    const s=audioBurst(AUD.white,w,0.24,'highpass',2600,0.5,0,pan,0.5);s.g.gain.setValueAtTime(0,w);s.g.gain.linearRampToValueAtTime(v*0.22,w+0.14);s.g.gain.linearRampToValueAtTime(0,w+0.24);
    const d=audioBurst(AUD.white,w+0.24,0.07,'bandpass',900+Math.random()*900,2.2,0,pan,0.9);d.g.gain.setValueAtTime(v,w+0.24);d.g.gain.exponentialRampToValueAtTime(0.0008,w+0.3);}
}
function audioDistant(){
  if(!AUD.on||!AUD.ctx)return;const t=AUD.ctx.currentTime+0.05,i=4+Math.floor(Math.random()*7);
  audioPluck(i,t,0.07+Math.random()*0.05,Math.random()*1.4-0.7,Math.random()<0.4?60:0);if(Math.random()<0.45)audioPluck(Math.max(2,i-2),t+0.5+Math.random()*0.4,0.06,Math.random()*1.4-0.7,0);
}
function audioSet(on){
  if(on){if(!AUD.ctx&&!audioBuild())return false;AUD.ctx.resume();AUD.out.gain.cancelScheduledValues(AUD.ctx.currentTime);AUD.out.gain.setValueAtTime(AUD.out.gain.value,AUD.ctx.currentTime);AUD.out.gain.linearRampToValueAtTime(0.9,AUD.ctx.currentTime+0.8);AUD.on=true;
    clearInterval(AUD.timer);AUD.timer=setInterval(()=>{if(Math.random()<0.5)audioDistant();},5200);}
  else if(AUD.ctx){const t=AUD.ctx.currentTime;AUD.out.gain.cancelScheduledValues(t);AUD.out.gain.setValueAtTime(AUD.out.gain.value,t);AUD.out.gain.linearRampToValueAtTime(0,t+0.35);AUD.on=false;clearInterval(AUD.timer);setTimeout(()=>{if(!AUD.on&&AUD.ctx)AUD.ctx.suspend();},500);}
  return true;
}
