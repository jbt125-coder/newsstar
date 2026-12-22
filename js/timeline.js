// Turns an episode (script, photos, voice, look) into a timed plan: when each word is said, which picture shows how, and which camera.
const segText=s=>s.text;
function photosOf(ep,i){ return ep.photos.filter(p=>p.seg===i); }
function addTake(TL,w,tk,t){ const sh=voiceShape(tk.audio); alignWords(w,sh); const off=t-sh.start; w.forEach(o=>{ o.t0+=off; o.t1+=off; }); const lead=Math.min(0.08,sh.start); TL.audio.push({buf:tk.audio,at:t-lead,from:sh.start-lead,len:sh.end-sh.start+lead+0.14}); return w[w.length-1].t1; }
function buildTimeline(ep){ const S=ep.segs, st=ep.style, r=mulberry32(st.seed^0x5bd1), TL={segs:[],words:[],audio:[],fx:[],reveals:[],shots:[],chunks:[],sents:[],montage:null,gag:null,dur:0,rough:false};
  const mk=S.map(s=>segWords(segText(s)));
  if(ep.voice==='file'&&ep.file&&ep.file.audio){ const all=[]; mk.forEach((w,i)=>{ if(S[i].type==='lucy'&&!S[i].typed)return; if(w.length)w[w.length-1].seg=1; all.push(...w); }); alignWords(all,voiceShape(ep.file.audio)); // one recording of the whole script
    const off=0.12-(all[0]?all[0].t0:0); all.forEach(o=>{ o.t0+=off; o.t1+=off; }); TL.audio.push({buf:ep.file.audio,at:Math.max(0,off),from:Math.max(0,-off)});
    const li=S.length-1; if(S[li]&&S[li].type==='lucy'&&!S[li].typed&&all.length){ const w=mk[li], t=Math.max(all[all.length-1].t1+0.35,TL.audio[0].at-TL.audio[0].from+voiceShape(ep.file.audio).end+0.35), tk=ep.takes[li]; if(tk&&tk.audio)addTake(TL,w,tk,t); else estWords(w,t,ep.rate); } // the question to Lucy comes after the file, with its own recording
    for(let i=1;i<mk.length;i++){ const n=(ep.nudge||{})[i]; if(!n||(S[i].type==='lucy'&&!S[i].typed))continue; const A=mk[i-1], B=mk[i]; if(!A.length||!B.length)continue; // the player's own fix for a story that starts early or late
      const a0=A[0].t0,a1=A[A.length-1].t1,b0=B[0].t0,b1=B[B.length-1].t1, nb=clamp(b0+n,a0+0.5,b1-0.5), na=Math.min(nb,a1+n), sq=(L,p,q,p2,q2)=>L.forEach(o=>{ const f=v=>p2+(v-p)/(q-p)*(q2-p2); o.t0=f(o.t0); o.t1=f(o.t1); }); sq(A,a0,a1,a0,Math.max(a0+0.4,na)); sq(B,b0,b1,nb,b1); } }
  else { let t=0.15; mk.forEach((w,i)=>{ if(!w.length)return; const tk=ep.voice==='mic'&&ep.takes[i];
      if(tk&&tk.audio)t=addTake(TL,w,tk,t);
      else { t=estWords(w,t,ep.rate); if(ep.voice==='mic')TL.rough=true; } t+=0.34; }); if(ep.voice==='none'||ep.voice==='phone'||ep.voice==='file')TL.rough=true; if(ep.voice==='file'&&!ep.file)TL.rough=true; }
  mk.forEach((w,i)=>{ if(!w.length){ TL.segs.push(null); return; } w.forEach((o,k)=>{ o.s=i; o.k=k; o.i=TL.words.length; o.big=/\d/.test(o.w)||/^(million|billion|free|record-low|record-high)\b/i.test(o.w)||/^[“"(]?(TODAY|NOW|NEW|HUGE|FREE|BIG|FIRST)\b/.test(o.w); TL.words.push(o); }); TL.segs.push({i,type:S[i].type,mood:S[i].mood,head:S[i].head,t0:w[0].t0,t1:w[w.length-1].t1,words:w}); });
  const G=TL.segs.filter(Boolean); if(!G.length)return TL; G[0].t0=0; const lastW=TL.words[TL.words.length-1]; TL.dur=lastW.t1+1.1; if(ep.voice==='file'&&ep.file&&ep.file.audio)TL.dur=Math.max(TL.dur,Math.min(TL.audio[0].at-TL.audio[0].from+ep.file.audio.duration,lastW.t1+2)); if(G[G.length-1].type==='lucy'&&ep.lucy){ TL.bark=lastW.t1+0.35; TL.dur=Math.max(TL.dur,TL.bark+2.5); TL.fx.push({t:TL.bark,k:'bark'},{t:TL.bark+0.95,k:'bark'}); } G.forEach((g,k)=>g.end=k<G.length-1?G[k+1].t0:TL.dur);
  const stories=G.filter(g=>g.type==='story'); stories.forEach((g,k)=>g.n=k+1); TL.count=stories.length;
  // captions: a few words at a time, never across the end of a sentence
  let c=null; TL.words.forEach(o=>{ const len=c?c.txt.length+1+o.w.length:0; if(!c||c.s!==o.s||c.done||c.n>=4||len>19){ c={s:o.s,a:o.i,n:0,txt:'',t0:o.t0}; TL.chunks.push(c); } c.txt+=(c.txt?' ':'')+o.w; c.n++; c.b=o.i; c.t1=o.t1; if(o.pa)c.done=true; });
  TL.chunks.forEach((k,i)=>{ const n=TL.chunks[i+1]; k.out=n&&n.t0-k.t1<0.7?n.t0:k.t1+0.35; });
  let q=null; TL.words.forEach(o=>{ if(!q||q.s!==o.s||q.done){ q={s:o.s,a:o.i,t0:o.t0}; TL.sents.push(q); } q.b=o.i; q.t1=o.t1; if(o.pa>0.3)q.done=true; }); TL.sents.forEach(x=>x.g=['rest','open','left','right','rest','both'][Math.floor(r()*6)]);
  const snap=(t,a,b)=>{ let best=t,d=0.9; for(const o of TL.words)if(o.t0>=a&&o.t0<=b&&Math.abs(o.t0-t)<d){ d=Math.abs(o.t0-t); best=o.t0; } return best; };
  // the opening: every story's picture flashes by in the first seconds
  const I=G[0]; if(I.type==='intro'&&stories.length){ const n=Math.min(6,stories.length), d=clamp((I.end-0.3)*0.6/n,0.32,0.62), L=stories.slice(0,n).map((g,k)=>({t:k*d,pic:photosOf(ep,g.i)[0]?{photo:photosOf(ep,g.i)[0].id}:{seg:g.i},head:g.head})); TL.montage={L,d,end:Math.min(n*d,I.end)}; L.forEach(m=>TL.fx.push({t:m.t,k:'flash'})); }
  // pictures
  const show=rBag(SHOWS,r); stories.forEach(g=>{ const ph=photosOf(ep,g.i), n=Math.max(1,ph.length), a=g.t0+0.45, L=(g.end-a)/n; for(let k=0;k<n;k++){ const t=k?snap(a+k*L,a+(k-0.4)*L,a+(k+0.4)*L):a, m=ph[k]?show():'screen'; TL.reveals.push({t,end:g.end,s:g.i,pic:ph[k]?{photo:ph[k].id}:{seg:g.i},m,sd:r()<0.5?-1:1,len:m==='full'?Math.min(2.6,L*0.45):m==='toss'?Math.min(3.2,L*0.55):L}); TL.fx.push({t,k:{screen:'whoosh',cables:'cable',holo:'holo',flip:'pop',full:'whoosh',toss:'flash'}[m]}); } }); TL.reveals.forEach((v,i)=>{ const n=TL.reveals[i+1]; if(n&&n.s===v.s)v.end=n.t; });
  // one surprise, in the middle of a story that isn't sad
  if(ep.gagOn){ const L=stories.filter(g=>g.mood!=='bad'&&g.end-g.t0>6.5), g=L.length>2?L[1+Math.floor(r()*(L.length-1))]:L[L.length-1]; if(g){ const t=snap(g.t0+(g.end-g.t0)*0.5,g.t0+3,g.end-3.2); TL.gag={t,end:Math.min(g.end,t+4),k:st.gag}; TL.fx.push({t:t+0.25,k:{lucy:'bark',slime:'squish',boom:'bonk',ufo:'ufo',chicken:'cluck'}[st.gag]}); } }
  // cameras: a new shot about every three seconds, changing on a word
  const cam=rBag(CAMS,r); let after=TL.montage?TL.montage.end:0;
  for(const g of G){ if(g.type==='lucy'&&TL.bark){ TL.shots.push({t:g.t0,end:g.end,k:'lucy',sd:1,s:g.i}); continue; } let t=Math.max(g.t0,g===G[0]?after:0), first=true; while(t<g.end-0.05){ let e=t+2.7+r()*1.5; if(g.end-e<1.7)e=g.end; else e=snap(e,t+1.8,g.end-1.5); const rv=TL.reveals.filter(v=>v.t<t+1&&v.end>t+0.4&&v.s===g.i).pop(), item=rv&&['cables','holo','flip','screen'].includes(rv.m)&&rv.t+2.6>t;
      const early=g.type==='story'&&t<g.t0+3.5, k=cam(c=>c==='screen'&&(early||(item&&rv.m!=='screen'))?false:first||item||early||g.type==='outro'?['wide','crane','push','orbit','screen'].includes(c):true); // (the headline and the Follow button need room above and below his face)
      TL.shots.push({t,end:e,k,sd:r()<0.5?-1:1,s:g.i}); t=e; first=false; } }
  if(TL.gag){ const a=TL.gag, L=[]; for(const s of TL.shots){ if(s.end<=a.t||s.t>=a.end){ L.push(s); continue; } if(a.t-s.t>0.3)L.push(Object.assign({},s,{end:a.t})); if(!L.some(x=>x.k==='gag'))L.push({t:a.t-s.t>0.3?a.t:s.t,end:a.end,k:'gag',sd:1,s:s.s}); if(s.end-a.end>0.3)L.push(Object.assign({},s,{t:a.end})); } TL.shots=L; }
  // sounds at the start of each part
  G.forEach((g,k)=>{ if(k&&g.type!=='lucy'){ TL.fx.push({t:g.t0-0.2,k:'whoosh'}); TL.fx.push({t:g.t0+0.02,k:'hit'}); } if(g.type==='story'&&g.mood!=='news')TL.fx.push({t:g.t0+0.1,k:g.mood}); });
  const O=G.filter(g=>g.type==='outro').pop(); if(O){ const f=O.words.find(o=>/^(follow|subscribe)/i.test(o.w)), m=O.words.find(o=>/^comment/i.test(o.w)); TL.follow=f?f.t0:null; TL.comment=m?m.t0:null; for(const t of [TL.follow,TL.comment])if(t!=null)TL.fx.push({t,k:'pop'}); }
  TL.fx.sort((a,b)=>a.t-b.t); return TL; }
