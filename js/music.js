// Your own songs, and the faster voice. A song always plays at its own speed: only the voice is squeezed (stretchVoice), and the plan is made to fit it.
// Songs live in IndexedDB on the phone: "songs" is the list [{id,name,dur,start,peaks}], and "song:<id>" holds each file.
let SONGS=[], songC={key:'',buf:null,gain:1,wait:null};
const songOf=ep=>ep.music&&ep.song?SONGS.find(s=>s.id===ep.song)||null:null;
const songReady=ep=>{ const s=songOf(ep); return !!(s&&songC.buf&&songC.id===s.id&&songC.start===s.start); };
async function songsLoad(){ try{ SONGS=await dbDo('readonly',s=>s.get('songs'))||[]; }catch(e){ SONGS=[]; } }
const songsSave=()=>dbDo('readwrite',s=>s.put(SONGS,'songs')).catch(()=>{});
async function songAdd(f){ const buf=await f.arrayBuffer(), a=await decode(buf); if(a.duration<3)throw new Error('too short'); const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6), n=100, peaks=[], d=a.getChannelData(0), w=Math.floor(d.length/n);
  for(let i=0;i<n;i++){ let q=0,c=0; for(let k=i*w;k<(i+1)*w;k+=16){ q+=d[k]*d[k]; c++; } peaks.push(Math.sqrt(q/Math.max(1,c))); } const mx=Math.max(...peaks)||1;
  const s={id,name:f.name.replace(/\.\w{2,4}$/,'').slice(0,60)||'My song',dur:a.duration,start:0,peaks:peaks.map(v=>+(v/mx).toFixed(2))}; await dbDo('readwrite',o=>{ o.put({buf},'song:'+id); return o.put([...SONGS,s],'songs'); }); SONGS.push(s); return s; }
async function songDel(id){ SONGS=SONGS.filter(s=>s.id!==id); if(songC.id===id)songC={key:'',buf:null,gain:1,wait:null}; await dbDo('readwrite',o=>{ o.delete('song:'+id); return o.put(SONGS,'songs'); }).catch(()=>{}); }
// opens the chosen song and keeps only the piece the video needs (a whole decoded song is too much memory for a phone)
function songPrep(ep){ const s=songOf(ep); if(!s)return Promise.resolve(); const need=Math.max(90,Math.ceil(((TL&&TL.dur)||60)/30)*30+30), key=s.id+'|'+s.start+'|'+need; if(songC.key===key)return songC.wait;
  const C=songC={key,id:s.id,start:s.start,buf:null,gain:1,wait:null}; C.wait=(async()=>{ const r=await dbDo('readonly',o=>o.get('song:'+s.id)); if(!r)throw new Error('missing'); const a=await decode(r.buf); if(songC!==C)return; const sr=a.sampleRate, i0=Math.floor(Math.min(C.start,Math.max(0,a.duration-3))*sr), n=Math.min(a.length-i0,Math.floor(need*sr)), nc=Math.min(2,a.numberOfChannels), b=newBuf(nc,n,sr); let q=0,m=0;
    for(let c=0;c<nc;c++){ const o=b.getChannelData(c); o.set(a.getChannelData(c).subarray(i0,i0+n)); const f=Math.min(n/2,sr*0.03); for(let i=0;i<f;i++){ o[i]*=i/f; o[n-1-i]*=i/f; } for(let i=0;i<n;i+=23){ q+=o[i]*o[i]; m++; } }
    C.gain=Math.min(4,0.17/Math.max(0.01,Math.sqrt(q/m))); C.buf=b; })(); C.wait.catch(()=>{ if(songC===C)songC.key=''; }); return C.wait; } // (gain: quiet and loud songs end up equally loud)
function songSource(out,t,from){ const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=songC.buf; s.loop=true; g.gain.value=songC.gain; s.connect(g); g.connect(out); s.start(t,from%songC.buf.duration); return s; } // a song that ends too soon starts again from your spot

// ---- a faster voice at the same pitch: short overlapping slices, each one moved a little so its waves line up with the slice before (WSOLA)
function newBuf(c,n,sr){ const C=window.OfflineAudioContext||window.webkitOfflineAudioContext; return new C(1,1,44100).createBuffer(c,Math.max(1,n),sr); }
const FAST=new WeakMap(); function stretchVoice(buf,sp){ if(sp===1)return buf; let M=FAST.get(buf); if(M&&M.sp===sp)return M.out; const sr=buf.sampleRate, N=buf.length, nc=Math.min(2,buf.numberOfChannels), H=Math.round(sr*0.015), R=Math.round(sr*0.008), n=Math.floor(N/sp), out=newBuf(nc,n,sr), win=new Float32Array(2*H), x=buf.getChannelData(0), at=[]; for(let i=0;i<2*H;i++)win[i]=0.5-0.5*Math.cos(Math.PI*i/H);
  const fit=(a,b,st)=>{ let q=0,e=1e-6; for(let i=0;i<H;i+=st){ const v=x[a+i]; q+=v*x[b+i]; e+=v*v; } return q/Math.sqrt(e); };
  let prev=0; for(let k=0;k*H<n;k++){ let p=Math.round((k-1)*H*sp+(sp-1)*H); if(k===0)p=-H; else { const want=prev+H; if(want>=0&&want+H<N){ let best=-1e9,d0=0; for(let d=-R;d<=R;d+=4){ const a=p+d; if(a<0||a+H>=N)continue; const v=fit(a,want,4); if(v>best){ best=v; d0=d; } } best=-1e9; let d1=d0; for(let d=d0-3;d<=d0+3;d++){ const a=p+d; if(a<0||a+H>=N)continue; const v=fit(a,want,2); if(v>best){ best=v; d1=d; } } p+=d1; } } at.push(p); prev=p; }
  for(let c=0;c<nc;c++){ const s=buf.getChannelData(c), o=out.getChannelData(c); at.forEach((p,k)=>{ const z=(k-1)*H; for(let i=0;i<2*H;i++){ const w=z+i, r=p+i; if(w>=0&&w<n&&r>=0&&r<N)o[w]+=s[r]*win[i]; } }); }
  FAST.set(buf,{sp,out}); return out; }

// a deeper or higher voice (pitch 1 is as recorded) at speed sp: squeeze or stretch it first, then play it faster or slower, which moves the pitch
const FXV=new WeakMap(); function voiceFx(buf,sp,p){ if(!p||Math.abs(p-1)<0.02)return stretchVoice(buf,sp); let M=FXV.get(buf); if(M&&M.sp===sp&&M.p===p)return M.out; const s=stretchVoice(buf,sp/p), n=Math.floor(s.length/p), o=newBuf(s.numberOfChannels,n,s.sampleRate); for(let c=0;c<s.numberOfChannels;c++){ const a=s.getChannelData(c), b=o.getChannelData(c); for(let i=0;i<n;i++){ const x=i*p, k=Math.floor(x), f=x-k; b[i]=a[k]*(1-f)+(k+1<a.length?a[k+1]:0)*f; } } FXV.set(buf,{sp,p,out:o}); return o; }
