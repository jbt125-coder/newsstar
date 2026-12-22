// Sound: effects and the news theme are made live (no audio files, except Lucy's bark), so there is nothing to claim copyright on.
// Everything goes through `mix`, which feeds both the speaker and the video recorder.
let AC=null, mix=null, musG=null, voxG=null, sfxG=null, noiseBuf=null, barkP=null;
function audioInit(m){ if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); mix=AC.createDynamicsCompressor(); mix.threshold.value=-10; mix.ratio.value=4; mix.connect(AC.destination);
    musG=AC.createGain(); voxG=AC.createGain(); sfxG=AC.createGain(); for(const g of [musG,voxG,sfxG])g.connect(mix); musG.gain.value=0;
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; barkP=barkLoad(); }
  audioMode(m||'playback'); return Promise.all([AC.state!=='running'?AC.resume().catch(()=>{}):0,barkP]); }
// ('auto' while the iPhone's own voice reads: 'playback' would take the phone's sound for itself and shut the voice out)
function audioMode(m){ try{ if(navigator.audioSession)navigator.audioSession.type=m; }catch(e){} } // so the iPhone's silent switch doesn't mute the show
const mf=n=>440*Math.pow(2,(n-69)/12);
let live=[]; // everything scheduled, so stopping the show stops it at once
function osc(type,f,f2,t,d,v,out,a){ const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2&&f2!==f)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+(a||0.008)); g.gain.exponentialRampToValueAtTime(0.0008,t+d); o.connect(g); g.connect(out); o.start(t); o.stop(t+d+0.03); live.push(o); o.onended=()=>{ const i=live.indexOf(o); if(i>=0)live.splice(i,1); g.disconnect(); }; }
function nz(f,f2,q,t,d,v,out,type,a){ const s=AC.createBufferSource(), b=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=noiseBuf; s.loop=true; b.type=type||'bandpass'; b.Q.value=q; b.frequency.setValueAtTime(f,t); if(f2!==f)b.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+(a||0.005)); g.gain.exponentialRampToValueAtTime(0.0008,t+d); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t+d+0.03); live.push(s); s.onended=()=>{ const i=live.indexOf(s); if(i>=0)live.splice(i,1); g.disconnect(); }; }
function hushAll(){ for(const o of live.slice())try{ o.stop(); }catch(e){} live=[]; }
// Lucy's bark is a recording (bark.js): two woofs, the second BARK_GAP seconds after the first. It starts right at the first woof
const BARK_GAP=0.35; let barkB=null, barkAt=0;
function barkLoad(){ const s=atob(BARK_MP3), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i); return new Promise(ok=>AC.decodeAudioData(u.buffer,b=>{ const d=b.getChannelData(0); let i=0; while(i<d.length&&Math.abs(d[i])<0.12)i++; barkAt=Math.max(0,i/b.sampleRate-0.03); barkB=b; ok(); },()=>ok())); }
function woof(t,v){ if(!barkB)return; const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=barkB; g.gain.value=v; s.connect(g); g.connect(sfxG); s.start(t,barkAt); live.push(s); s.onended=()=>{ const i=live.indexOf(s); if(i>=0)live.splice(i,1); g.disconnect(); }; }
const SFX={
  whoosh:t=>nz(400,3200,1.2,t,0.42,0.35,sfxG,'bandpass',0.18),
  hit:t=>{ osc('sine',130,42,t,0.5,0.6,sfxG); nz(1800,500,0.7,t,0.18,0.3,sfxG); },
  pop:t=>{ osc('sine',420,900,t,0.1,0.22,sfxG); },
  flash:t=>{ nz(5000,2500,0.8,t,0.09,0.3,sfxG,'highpass'); nz(3000,1500,0.8,t+0.07,0.06,0.18,sfxG,'highpass'); },
  cable:t=>{ nz(900,300,4,t,0.4,0.25,sfxG); osc('sine',180,90,t+0.36,0.18,0.35,sfxG); },
  holo:t=>{ osc('sine',500,1500,t,0.4,0.1,sfxG); osc('triangle',1000,2600,t+0.08,0.35,0.05,sfxG); },
  good:t=>[0,4,7,12].forEach((n,i)=>osc('triangle',mf(76+n),0,t+i*0.07,0.4,0.13,sfxG)),
  bad:t=>{ [0,3,6].forEach((n,i)=>osc('sawtooth',mf(45+n),mf(44+n),t,1.1,0.07,sfxG,0.05)); osc('sine',mf(33),mf(32),t,1.2,0.3,sfxG); },
  bark:t=>woof(t,0.9),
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
