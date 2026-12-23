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

// ---- the sounds of the other surprises (gags.js)
Object.assign(SFX,{
  ding:t=>{ osc('sine',1320,0,t,0.5,0.2,sfxG); osc('sine',1046,0,t+0.28,0.7,0.2,sfxG); nz(500,200,1,t+1.45,0.15,0.4,sfxG); },
  achoo:t=>{ osc('triangle',300,520,t,0.35,0.1,sfxG,0.1); osc('triangle',340,640,t+0.45,0.45,0.13,sfxG,0.1); nz(2600,900,0.7,t+1.0,0.4,0.8,sfxG,'bandpass',0.01); osc('sawtooth',420,150,t+1.0,0.3,0.12,sfxG); },
  cannon:t=>{ osc('sine',150,40,t,0.5,0.8,sfxG); nz(2500,300,0.5,t,0.45,0.6,sfxG); [72,76,79,84].forEach((n,i)=>osc('triangle',mf(n),0,t+0.15+i*0.06,0.35,0.1,sfxG)); },
  power:t=>{ osc('sawtooth',320,40,t,0.7,0.14,sfxG); nz(900,100,1,t,0.2,0.3,sfxG); osc('sine',620,560,t+1.0,0.09,0.12,sfxG); osc('sine',620,560,t+1.35,0.09,0.12,sfxG); osc('square',900,900,t+2.9,0.05,0.05,sfxG); },
  typing:t=>{ for(let i=0;i<14;i++)nz(2600+(i*777)%1800,2000,3,t+i*0.105,0.035,0.35,sfxG); osc('sawtooth',520,880,t+1.55,0.22,0.06,sfxG,0.05); osc('sawtooth',880,430,t+1.77,0.35,0.06,sfxG,0.02); },
  chitter:t=>{ for(let i=0;i<9;i++)osc('square',1500+(i%3)*300,2300,t+i*0.075+(i>4?0.9:0),0.05,0.05,sfxG); nz(3500,5000,1,t+1.25,0.25,0.25,sfxG); },
  honk:t=>{ for(const [d,f] of [[0,330],[0.45,290],[0.8,370],[1.5,300],[1.85,340]]){ osc('sawtooth',f,f*0.8,t+d,0.2,0.07,sfxG,0.02); osc('square',f*1.5,f*1.2,t+d,0.18,0.03,sfxG,0.02); } },
  roar:t=>{ nz(500,140,0.8,t,1.25,0.7,sfxG,'lowpass',0.12); osc('sawtooth',150,55,t,1.2,0.35,sfxG,0.1); osc('sawtooth',97,48,t,1.25,0.3,sfxG,0.1); },
  sneak:t=>{ [48,0,51,0,54,0,53].forEach((n,i)=>{ if(n)osc('triangle',mf(n+12),0,t+i*0.2,0.13,0.2,sfxG); }); osc('sine',500,900,t+1.75,0.15,0.14,sfxG); },
  boo:t=>{ osc('sine',300,620,t,0.5,0.16,sfxG,0.15); osc('sine',620,280,t+0.5,0.9,0.16,sfxG,0.02); osc('sine',626,286,t+0.5,0.9,0.1,sfxG,0.02); },
  robo:t=>{ for(let i=0;i<11;i++){ osc('square',mf([72,79,76,84,72,81,79][i%7]),0,t+0.5+i*0.25,0.1,0.05,sfxG); osc('sine',120,50,t+0.5+i*0.25,0.12,0.3,sfxG); } osc('sawtooth',90,160,t,0.5,0.06,sfxG); },
  squeak:t=>{ for(let i=0;i<10;i++){ const f=900+(i*383)%700; osc('sine',f,f*1.5,t+0.3+i*0.17,0.07,0.13,sfxG); osc('sine',f*1.5,f*0.9,t+0.37+i*0.17,0.08,0.11,sfxG); } },
  sink:t=>{ osc('sine',900,180,t,1.7,0.16,sfxG,0.05); nz(3000,1200,2,t,1.5,0.07,sfxG,'bandpass',0.1); osc('sine',250,1300,t+2.6,0.25,0.18,sfxG); },
  spill:t=>{ osc('square',900,500,t-0.0,0.06,0.09,sfxG); for(let i=0;i<7;i++)osc('sine',240+(i*97)%160,480,t+0.12+i*0.13,0.11,0.14,sfxG); nz(1200,500,1,t+0.1,1.0,0.12,sfxG); },
  toot:t=>{ for(let i=0;i<14;i++)osc('sawtooth',105+Math.sin(i*1.3)*22,80,t+i*0.042,0.05,0.24,sfxG); osc('sawtooth',90,150,t+0.6,0.16,0.18,sfxG); },
  rocket:t=>{ nz(300,1400,0.6,t,1.9,0.6,sfxG,'lowpass',0.3); osc('sawtooth',60,150,t,1.6,0.16,sfxG,0.3); osc('sine',900,300,t+2.7,0.5,0.1,sfxG); },
  wind:t=>{ nz(500,1100,3,t,1.6,0.45,sfxG,'bandpass',0.6); nz(1000,420,3,t+1.3,1.8,0.45,sfxG,'bandpass',0.5); },
  disco:t=>{ for(let i=0;i<12;i++){ osc('sine',130,45,t+i*0.25,0.14,0.45,sfxG); nz(8000,8000,1,t+0.125+i*0.25,0.05,0.14,sfxG,'highpass'); osc('sawtooth',mf([45,57,48,60,43,55,45,57][i%8]),0,t+0.125*(i%2)+i*0.25,0.11,0.1,sfxG); if(i%4===2)for(const n of [69,72,76])osc('sawtooth',mf(n),0,t+i*0.25,0.2,0.035,sfxG); } },
  crash:t=>{ nz(4000,700,0.5,t,0.5,0.7,sfxG); osc('sine',160,45,t,0.35,0.6,sfxG); [2100,2750,3300].forEach((f,i)=>osc('triangle',f,f*0.95,t+0.03*i,0.5,0.05,sfxG)); for(let i=0;i<5;i++)nz(5000,3000,2,t+0.5+i*0.27,0.06,0.16,sfxG); },
  splat:t=>{ nz(500,2600,1.2,t,1.4,0.3,sfxG,'bandpass',0.7); [67,72,76].forEach((n,i)=>osc('sawtooth',mf(n),0,t+0.2+i*0.12,0.3,0.05,sfxG)); osc('sine',200,50,t+1.65,0.35,0.7,sfxG); nz(1200,300,0.7,t+1.65,0.2,0.5,sfxG); osc('sine',900,350,t+2.15,0.8,0.08,sfxG); } });
