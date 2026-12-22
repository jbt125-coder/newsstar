// Sound: effects and the news theme are made live (no audio files), so there is nothing to claim copyright on.
// Everything goes through `mix`, which feeds both the speaker and the video recorder.
let AC=null, mix=null, musG=null, voxG=null, sfxG=null, noiseBuf=null;
function audioInit(){ if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); mix=AC.createDynamicsCompressor(); mix.threshold.value=-10; mix.ratio.value=4; mix.connect(AC.destination);
    musG=AC.createGain(); voxG=AC.createGain(); sfxG=AC.createGain(); for(const g of [musG,voxG,sfxG])g.connect(mix); musG.gain.value=0;
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; barkBuf(0); barkBuf(1); }
  audioMode('playback'); if(AC.state!=='running')return AC.resume().catch(()=>{}); return Promise.resolve(); }
function audioMode(m){ try{ if(navigator.audioSession)navigator.audioSession.type=m; }catch(e){} } // so the iPhone's silent switch doesn't mute the show
const mf=n=>440*Math.pow(2,(n-69)/12);
let live=[]; // everything scheduled, so stopping the show stops it at once
function osc(type,f,f2,t,d,v,out,a){ const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2&&f2!==f)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+(a||0.008)); g.gain.exponentialRampToValueAtTime(0.0008,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+0.03); live.push(o); o.onended=()=>{ const i=live.indexOf(o); if(i>=0)live.splice(i,1); g.disconnect(); }; }
function nz(f,f2,q,t,d,v,out,type,a){ const s=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=noiseBuf; s.loop=true; b.type=type||'bandpass'; b.Q.value=q; b.frequency.setValueAtTime(f,t); if(f2!==f)b.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+(a||0.005)); g.gain.exponentialRampToValueAtTime(0.0008,t+d); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t+d+0.03); live.push(s); s.onended=()=>{ const i=live.indexOf(s); if(i>=0)live.splice(i,1); g.disconnect(); }; }
function hushAll(){ for(const o of live.slice())try{ o.stop(); }catch(e){} live=[]; }
// Lucy's bark: a big dog's "woof", worked out sample by sample. A rough throat (pitch up, then down) goes through three mouth
// resonances that open and close: "w" (closed), "oo" (open), "f" (a puff of breath). k 0 and 1 are two different barks
function barkWave(sr,k){ const T=0.34, n=Math.floor(sr*(T+0.16)), o=new Float32Array(n), sm=(a,b,x)=>{ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); }; let sd=11+k*7, ph=0, jit=0, odd=0, hp=0, hx=0, pk=0; const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/1073741823.5-1; };
  const R=[0,1,2].map(()=>[0,0]), res=(r,x,f,bw)=>{ const q=Math.exp(-Math.PI*bw/sr), y=x*(1-q)+2*q*Math.cos(2*Math.PI*f/sr)*r[0]-q*q*r[1]; r[1]=r[0]; r[0]=y; return y; };
  for(let i=0;i<n;i++){ const t=i/sr, up=sm(0,0.07,t), dn=sm(0.09,0.27,t), open=sm(0.004,0.06,t)*(1-0.85*sm(0.13,0.26,t));
    const f0=(k?195:175)+(k?195:170)*up-(k?230:200)*dn; if((ph+=Math.max(90,f0*(1+jit))/sr)>=1){ ph-=1; jit=rnd()*0.05; odd=1-odd; }
    const throat=(ph<0.62?Math.sin(Math.PI*ph/0.62):-1.5*Math.exp(-(ph-0.62)*16))*(odd?1:0.68), air=rnd()*(0.12+0.3*(ph<0.5?1:0.3)), v=sm(0,0.014,t)*(1-sm(0.11,0.27,t)), br=sm(0,0.01,t)*(1-sm(0.12,0.33,t));
    const x=throat*v+air*(0.55*v+0.6*br), y=res(R[0],x,360+430*open,120)*5+res(R[1],x,820+620*open,190)*4.2+res(R[2],x,2300+350*open,380)*2.6;
    hp=0.985*(hp+y-hx); hx=y; o[i]=Math.tanh(hp*(k?0.2:0.22))*Math.pow(sm(-0.01,0.06,t),1.3)*(0.12+0.88*(1-sm(0.075,0.24,t))); }
  for(const [d,g] of [[0.019,0.16],[0.034,0.11],[0.057,0.07]]){ const D=Math.floor(d*sr); for(let i=n-1;i>=D;i--)o[i]+=o[i-D]*g; } // a little of the studio around her
  for(let i=0;i<n;i++)pk=Math.max(pk,Math.abs(o[i])); const f=sr*0.03; for(let i=0;i<n;i++)o[i]*=0.95/pk*Math.min(1,(n-1-i)/f); return o; }
const barkB=[]; function barkBuf(k){ if(!barkB[k]||barkB[k].sampleRate!==AC.sampleRate){ const w=barkWave(AC.sampleRate,k), b=AC.createBuffer(1,w.length,AC.sampleRate); b.getChannelData(0).set(w); barkB[k]=b; } return barkB[k]; }
function woof(t,k,v){ const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=barkBuf(k); g.gain.value=v; s.connect(g); g.connect(sfxG); s.start(t); live.push(s); s.onended=()=>{ const i=live.indexOf(s); if(i>=0)live.splice(i,1); g.disconnect(); }; }
const SFX={
  whoosh:t=>nz(400,3200,1.2,t,0.42,0.35,sfxG,'bandpass',0.18),
  hit:t=>{ osc('sine',130,42,t,0.5,0.6,sfxG); nz(1800,500,0.7,t,0.18,0.3,sfxG); },
  pop:t=>{ osc('sine',420,900,t,0.1,0.22,sfxG); },
  flash:t=>{ nz(5000,2500,0.8,t,0.09,0.3,sfxG,'highpass'); nz(3000,1500,0.8,t+0.07,0.06,0.18,sfxG,'highpass'); },
  cable:t=>{ nz(900,300,4,t,0.4,0.25,sfxG); osc('sine',180,90,t+0.36,0.18,0.35,sfxG); },
  holo:t=>{ osc('sine',500,1500,t,0.4,0.1,sfxG); osc('triangle',1000,2600,t+0.08,0.35,0.05,sfxG); },
  good:t=>[0,4,7,12].forEach((n,i)=>osc('triangle',mf(76+n),0,t+i*0.07,0.4,0.13,sfxG)),
  bad:t=>{ [0,3,6].forEach((n,i)=>osc('sawtooth',mf(45+n),mf(44+n),t,1.1,0.07,sfxG,0.05)); osc('sine',mf(33),mf(32),t,1.2,0.3,sfxG); },
  woof:t=>woof(t,0,0.75), woof2:t=>woof(t,1,0.8), bark:t=>{ woof(t,0,0.55); woof(t+0.42,1,0.6); }, // one, the other, or both
  squish:t=>{ for(let i=0;i<4;i++)osc('sine',160,360,t+i*0.7,0.16,0.18,sfxG); },
  bonk:t=>{ osc('square',220,120,t,0.12,0.1,sfxG); },
  ufo:t=>{ for(let i=0;i<8;i++)osc('sine',i%2?620:780,i%2?780:620,t+i*0.32,0.33,0.06,sfxG,0.05); },
  cluck:t=>{ for(const d of [0,0.18,0.36]){ osc('square',700,1000,t+d,0.07,0.07,sfxG); } osc('square',800,1500,t+0.55,0.2,0.08,sfxG); } };

// ---- the news theme: a ticking pulse, bass, drums and brass stabs. The key, tempo and patterns come from the look (st.music)
const PROGS=[[0,5,3,4],[0,3,5,4],[0,-2,3,5],[0,5,-2,3]];
function musicBeat(M,step,t,sp,full){ const bar=Math.floor(step/16), s=step%16, root=M.key+PROGS[M.prog][Math.floor(bar)%4], out=musG;
  if(M.tick[s])osc('square',mf(root+36+M.tick[s]),0,t,0.06,0.035,out); // the "telegraph"
  if(s%4===0)osc('sine',120,45,t,0.16,0.4,out); if(s%8===4)nz(1800,900,0.8,t,0.12,0.16,out); if(s%2===1)nz(8000,8000,1,t,0.03,0.05,out,'highpass');
  if(M.bass[s])osc('sawtooth',mf(root+12),0,t,sp*1.7,0.09,out);
  if(s===0)for(const n of [0,7,12])osc('triangle',mf(root+24+n),0,t,sp*14,0.03,out,0.2);
  if(full&&M.brass[s])for(const n of [0,4,7,12])osc('sawtooth',mf(root+24+n),0,t,sp*(s===0?5:2),0.045,out,0.02); }
