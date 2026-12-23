// Plays the show (the sound's own clock keeps the picture in step) and records it to a video file.
const Show={on:false,t:0,paused:false,rec:null,end:null};
let clock0=0, srcs=[], fxI=0, mus={step:0,next:0}, ph=null, lastF=0, wake=null;
function phoneVoices(){ if(!window.speechSynthesis)return []; const f=['Daniel','Samantha','Karen'], L=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)), k=v=>{ const i=f.findIndex(n=>v.name.indexOf(n)===0); return i<0?9:i; }; return L.sort((a,b)=>k(a)-k(b)||a.name.localeCompare(b.name)); } // the Climate Quest voices first
const warm=x=>{ if(x&&x.isTexture)renderer.initTexture(x); };
let from0=0; function startAudio(from){ const T=AC.currentTime+0.1; clock0=T-from; from0=from; for(const a of TL.audio){ const s=AC.createBufferSource(), len=a.len||a.buf.duration-a.from, skip=Math.max(0,from-a.at); if(skip>=len)continue; s.buffer=a.buf; s.connect(voxG); s.start(T+Math.max(0,a.at-from),a.from+skip,len-skip); srcs.push(s); } if(songReady(Show.ep))srcs.push(songSource(musG,T,from));
  fxI=TL.fx.findIndex(f=>f.t>=from-0.01); if(fxI<0)fxI=TL.fx.length; mus={step:0,next:T}; }
function stopAudio(){ for(const s of srcs)try{ s.stop(); }catch(e){} srcs=[]; hushAll(); if(musG){ musG.gain.cancelScheduledValues(AC.currentTime); musG.gain.setValueAtTime(0,AC.currentTime); } if(window.speechSynthesis&&ph)speechSynthesis.cancel(); }
async function showPlay(ep,o){ o=o||{}; if(ep.voice==='phone')voiceWake();
  lastF=0; await audioInit(ep.voice==='phone'?'auto':''); lastF=0; Show.on=true; Show.paused=false; Show.t=0; Show.end=o.end||null; Show.ep=ep; bigClear(); TL.montage&&TL.montage.L.forEach(m=>{ const c=document.createElement('canvas').getContext('2d'); bigPic(c,m.pic,1,0); }); TL.reveals.forEach(v=>warm(picTex(v.pic))); warm(picTex(null)); warm(picTex('plain')); TL.gags.forEach(q=>gagModel(q.k)); renderer.compile(scene,camera); pace={n:0,late:0,half:pace.half}; // everything is ready before the show starts, so nothing loads in the middle of a camera move
 
  ph=ep.voice==='phone'?{i:0,busy:false,done:-1}:null; try{ wake=navigator.wakeLock&&await navigator.wakeLock.request('screen'); }catch(e){} try{ await songPrep(ep); }catch(e){ toast('⚠️ Your song couldn\'t be opened, so the news theme plays instead.'); } if(!Show.on||Show.ep!==ep)return;
  drawShow(0,0.016); if(o.rec)recStart(ep,o.rec); startAudio(0); lastF=performance.now(); }
function showStop(done){ if(!Show.on)return; Show.on=false; stopAudio(); ph=null; try{ wake&&wake.release(); }catch(e){} wake=null; bigClear(); const e=Show.end; if(Show.rec&&!done){ Show.rec.dead=true; try{ Show.rec.mr.stop(); }catch(x){} Show.rec=null; } if(e)e(!!done); }
function showPause(p){ if(!Show.on||Show.rec||Show.paused===p)return; if(p){ Show.paused=true; stopAudio(); } else { if(ph){ voiceWake(); ph.busy=false; ph.quiet=false; ph.tries=0; ph.i=TL.sents.findIndex(s=>s.t1>Show.t); if(ph.i<0)ph.i=TL.sents.length; else Show.t=Math.min(Show.t,TL.sents[ph.i].t0); } audioInit(ph?'auto':'').then(()=>{ if(!Show.on)return; startAudio(Show.t); lastF=performance.now(); Show.paused=false; }); } }
function showSeek(t){ if(!Show.on||Show.rec)return; stopAudio(); Show.t=clamp(t,0,TL.dur-0.1); if(ph){ ph.busy=false; ph.tries=0; ph.i=TL.sents.findIndex(s=>s.t1>Show.t); if(ph.i<0)ph.i=TL.sents.length; else Show.t=TL.sents[ph.i].t0; } if(!Show.paused)startAudio(Show.t); }
// ---- the iPhone's own voice. It can't be put on the sound clock, so the show waits for it at the end of each sentence
// An iPhone lets a page speak only after a tap has made it say something: a silent word (a blank one can jam the voice)
function voiceWake(){ if(!window.speechSynthesis)return; const u=new SpeechSynthesisUtterance('a'); u.volume=0; speechSynthesis.cancel(); try{ speechSynthesis.resume(); }catch(e){} speechSynthesis.speak(u); voiceWake.u=u; }
const phoneRate=sp=>IPHONE&&sp>1?0.98*(1+(sp-1)*0.45):0.98*sp; // (an iPhone speeds up far more than the number says)
function phoneSay(s){ const me=ph, id=me.i, W=TL.words.slice(s.a,s.b+1), u=new SpeechSynthesisUtterance(W.map(o=>o.w).join(' ')), v=phoneVoices().find(q=>q.name===Show.ep.phoneVoice)||phoneVoices()[0], mine=()=>ph===me&&me.i===id&&me.u===u; if(v){ u.voice=v; u.lang=v.lang; } u.rate=phoneRate(TL.sp); me.u=u; me.at=performance.now(); me.live=false;
  me.fin=()=>{ if(ph!==me||me.i!==id||!me.busy)return; me.busy=false; me.tries=0; me.i++; Show.t=Math.max(Show.t,s.t1); }; u.onstart=()=>{ if(mine()){ me.live=me.ok=true; me.at=performance.now(); } }; u.onend=()=>{ if(mine()){ me.ok=true; me.fin(); } }; u.onerror=()=>{ if(mine())me.bad=true; };
  u.onboundary=e=>{ if(!mine())return; me.live=me.ok=true; let n=0,i=0; for(;i<W.length;i++){ n+=W[i].w.length+1; if(n>e.charIndex)break; } if(W[i]&&Math.abs(Show.t-W[i].t0)>0.12)Show.t+=(W[i].t0-Show.t)*0.6; }; speechSynthesis.speak(u); }
const VOICE_WAIT=1.3; // seconds the voice gets to start before it's asked again
function phoneTick(dt){ const L=TL.sents, s=L[ph.i], now=performance.now(); let t=Show.t+dt; if(AC.state!=='running'&&now-(ph.res||0)>700){ ph.res=now; AC.resume().catch(()=>{}); }
  if(s){ if(!ph.busy&&t>=s.t0){ ph.busy=true; ph.tries=ph.tries||0; ph.bad=ph.live=false; ph.at=now; const b=speechSynthesis.speaking||speechSynthesis.pending; ph.u=null; if(b)speechSynthesis.cancel(); ph.say=now+(b?150:0); }
    if(ph.busy&&ph.say&&now>=ph.say){ ph.say=0; phoneSay(s); }
    if(ph.busy){ const w=(now-ph.at)/1000, est=s.t1-s.t0; if(!ph.live&&!ph.say&&(w>VOICE_WAIT||ph.bad)&&!ph.quiet){ // it didn't start: clear it and ask again, and after three tries ask for a tap
        ph.bad=false; ph.u=null; speechSynthesis.cancel(); if(++ph.tries<3)ph.say=now+250; else if(phoneVoices().length&&!ph.asked&&!film){ ph.asked=true; ph.tries=0; ph.busy=false; Show.t=s.t0; showPause(true); $('cPause').textContent='▶'; poke(); toast('🗣️ The iPhone\'s voice didn\'t start. Tap the screen to try it again.'); return; } else { ph.quiet=true; ph.at=now; } }
      if(!ph.live&&!ph.quiet)t=Math.min(t,s.t0+0.05); else if(ph.quiet&&w>est)ph.fin(); if(ph.live&&w>est*2.5+5)ph.fin(); t=Math.max(Show.t,Math.min(t,s.t1-0.02)); } }
  Show.t=t; }
// The sound's clock moves in little jumps on phones, which made the camera stutter. So the picture runs on the screen's own steady
// clock and leans gently toward the sound (a big gap, after a stall, is caught up at once)
function smoothT(dt){ const a=AC.currentTime-clock0; if(a<from0)return Show.t; const e=a-Show.t-dt; return Math.abs(e)>0.12?a:Show.t+dt+e*Math.min(1,dt*2.5); }
let pace={n:0,late:0,half:false}; // a phone that can't keep up with 60 pictures a second gets a steady 30 instead of an uneven mix
function showTick(now){ const raw=now-lastF; if(pace.half&&raw<26)return; const dt=clamp(raw/1000,0,0.1); lastF=now; if(!pace.half&&!Show.paused){ if(raw>24)pace.late++; if(++pace.n>=60){ if(pace.late>9)pace.half=true; pace.n=pace.late=0; } }
  if(!Show.paused){ if(ph)phoneTick(dt); else Show.t=smoothT(dt); }
  const t=Show.t, ep=Show.ep; if(!Show.paused){ while(fxI<TL.fx.length&&TL.fx[fxI].t<=t){ const f=TL.fx[fxI++]; if(t-f.t<0.4)try{ SFX[f.k](AC.currentTime+0.01); }catch(e){} }
    const w=wordAt(t), nw=w&&TL.words[w.i+1], talk=w&&(t<w.t1+0.25||(nw&&nw.t0-t<0.25)), g=TL.segs.filter(Boolean).filter(s=>s.t0<=t).pop(), v=ep.music?(ep.mvol/100):0, song=songReady(ep), want=t>TL.dur-(song?1.1:0.7)?0:v*(song?(talk?(ph?0.2:0.3):1.1):(talk?(ph?0.22:0.4):0.95)*(g&&g.mood==='bad'&&g.type==='story'?0.6:1)); musG.gain.setTargetAtTime(want,AC.currentTime,song?(talk?0.1:0.3):talk?0.06:0.2);
    if(ep.music&&!song){ const M=ep.style.music, sp=60/M.bpm/4; if(mus.next<AC.currentTime-0.5)mus.next=AC.currentTime; while(mus.next<AC.currentTime+0.25){ musicBeat(M,mus.step++,mus.next,sp,!talk||(g&&t-g.t0<1.5)); mus.next+=sp; } } }
  drawShow(Math.min(t,TL.dur),dt); if(Show.rec&&Show.rec.vt)Show.rec.vt.requestFrame(); if(t>=TL.dur&&!Show.paused){ if(Show.rec)recStop(); showStop(true); } }

function canRecord(){ return !!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream); }
function recStart(ep,done){ let st=stage.captureStream(0), vt=st.getVideoTracks()[0]; const R=Show.rec={chunks:[],done}; if(vt&&typeof vt.requestFrame==='function')R.vt=vt; else { st=stage.captureStream(30); vt=st.getVideoTracks()[0]; }
  R.dest=AC.createMediaStreamDestination(); mix.connect(R.dest); const types=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'], type=types.find(t=>MediaRecorder.isTypeSupported(t));
  const S=new MediaStream([vt,...R.dest.stream.getAudioTracks()]), big=stage.width>=1080; try{ R.mr=new MediaRecorder(S,{mimeType:type,videoBitsPerSecond:big?12e6:7e6,audioBitsPerSecond:192000}); }catch(e){ R.mr=new MediaRecorder(S); }
  R.mr.ondataavailable=e=>{ if(e.data&&e.data.size)R.chunks.push(e.data); }; R.mr.onstop=()=>{ try{ mix.disconnect(R.dest); }catch(e){} vt.stop(); if(R.dead)return; const t=(R.mr.mimeType||type||'video/webm').split(';')[0]; R.done(new Blob(R.chunks,{type:t}),t.includes('mp4')?'mp4':'webm'); }; R.mr.start(1000); }
function recStop(){ const R=Show.rec; Show.rec=null; setTimeout(()=>{ try{ R.mr.stop(); }catch(e){} },150); }
