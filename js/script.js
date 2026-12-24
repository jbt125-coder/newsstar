// Reads a pasted news script and splits it into parts: an intro, one part per story, and a sign-off.
// A blank line starts a new part. **Bold** words become the on-screen headline (or else the story's first sentence does).
const CUE=/^(?:and\s+)?(?:first(?:\s+up|\s+off)?|second(?:ly)?|third(?:ly)?|fourth|fifth|sixth|seventh|eighth|ninth|tenth|next(?:\s+up)?|finally|last(?:ly|\s+up|\s+but\s+not\s+least)?|also|meanwhile|up\s+next|in\s+other\s+news|story\s+(?:number\s+)?\w+|number\s+\w+|\d{1,2}[.):])(?:\s*[,:!.\-–—]+\s*|\s+)/i;
const OUTRO=/^(?:(?:and\s+)?that['’]s\s+(?:your|all|it|the|a\s+wrap)|which\s+(?:story|one|game)|what\s+do\s+you\s+think|let\s+(?:us|me)\s+know|follow\s+(?:for|us|me)|thanks?\s+(?:for|you)|see\s+you|subscribe|like\s+and|until\s+next|comment\s+below|i['’]m\s+\w+)/i;
const BAD=/\b(bad news|shut(?:s|ting)? down|cancell?ed|cancels|layoffs?|laid off|delay(?:s|ed)?|ending its|closing|closes|died|dies|passed away|lawsuit|sued|sues|hack(?:ed)?|breach|outage|disappoint\w*|sad(?:ly)?|unfortunately|recall|losing|lost)\b/i;
const GOOD=/\b(celebrate|discounts?|sale|deals?|free|wins?|won|award|coming back|returns|good news|great news|million copies|record[- ](?:low|high|breaking)|best[- ]selling|sequel|surprise|finally here)\b/i;
const MONTH=/\b(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t|tember)?|oct(ober)?|nov(ember)?|dec(ember)?)\b\.?\s+\d{1,2}/i;
const EMOJI=/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}]/gu;

function cleanText(s){ return String(s).replace(EMOJI,'').replace(/^\s*(?:#{1,6}|[-*•]|>)\s+/,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\*+|__|`/g,'').replace(/\s+/g,' ').trim(); }
function cap1(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function headOf(raw,text){ raw=noCa(raw); text=noCa(text); const b=raw.match(/\*\*(.+?)\*\*/)||raw.match(/__(.+?)__/); let h=b?cleanText(b[1]):(text.match(/^.*?[.!?](?=\s|$)/)||[text])[0];
  const cut=h.replace(CUE,''); if(cut.length>2)h=cut; h=h.replace(/[.!:,;\s]+$/,'').trim();
  const w=h.split(' '); if(w.length>11)h=w.slice(0,10).join(' ')+'…'; return cap1(h); }
function moodOf(t){ return BAD.test(t)?'bad':GOOD.test(t)?'good':'news'; }

const LUCYQ=/(?:^|[.!?]>?\s+)([^.!?]*\bLucy\b[^.!?]*\?(?:\s*<[^<>]*>)*)$/i; // the last question, to Lucy (a catch phrase can follow it)
function parseScript(src){
  let paras=String(src||'').replace(/\r/g,'').split(/\n\s*\n/).map(p=>p.trim()).filter(p=>cleanText(p));
  if(paras.length===1&&/\n/.test(paras[0]))paras=paras[0].split('\n').map(p=>p.trim()).filter(p=>cleanText(p)); // no blank lines: every line is a part
  const out={title:'',date:'',segs:[]};
  // a short first line that isn't a sentence is the title (it is shown, not read)
  if(paras.length>1){ const lines=paras[0].split('\n'), t=cleanText(lines[0]); if(t.split(' ').length<=12&&!/[.!?]$/.test(t)&&!CUE.test(t)&&noCa(lines[0])===lines[0].replace(/\s+/g,' ').trim()){ if(lines.length>1)paras[0]=lines.slice(1).join('\n'); else paras.shift();
      const m=t.match(MONTH); if(m){ out.date=t.slice(m.index).trim(); out.title=t.slice(0,m.index).replace(/[\s\-–—:|,]+$/,''); } else out.title=t; } }
  const P=paras.map(raw=>{ const text=cleanText(raw), q=noCa(text); return {raw,text,cue:CUE.test(q),bold:/^\W*(\*\*|__)/.test(noCa(raw)),out:OUTRO.test(q)}; });
  const marked=P.some(p=>p.cue||p.bold), S=out.segs; let phase='intro';
  P.forEach((p,i)=>{ let type;
    if(p.out&&(phase==='story'||phase==='outro'))type='outro';
    else if(phase==='outro')type='outro';
    else if(marked)type=p.cue||p.bold?'story':phase==='intro'?'intro':'more';
    else type=i===0&&P.length>2&&/(\?|welcome|hello|hey|here (are|is|'s)|what's|what’s|stories)/i.test(p.text)?'intro':'story';
    const last=S[S.length-1];
    if(type==='more'||(type!=='story'&&last&&last.type===type)){ last.text+=' '+p.text; last.raw+=' '+p.raw; } else S.push({type,text:p.text,raw:p.raw});
    if(type!=='more')phase=type; });
  // a last question to Lucy is its own part: she wakes up and answers it. "(Lucy barks)" is a direction, not something to read
  const L=S[S.length-1]; if(L){ L.text=L.text.replace(/\s*[([]?\s*(?:lucy|she)\s+barks?[^.!?)\]]*[.!)\]]*\s*$/i,'').trim(); const m=L.text.match(LUCYQ); if(m){ const rest=L.text.slice(0,L.text.length-m[1].length).trim(); if(rest)L.text=rest; else S.pop(); S.push({type:'lucy',text:m[1],raw:m[1],typed:1}); } else if(!L.text)S.pop(); }
  S.forEach(s=>{ s.head=s.type==='story'?headOf(s.raw,s.text):''; s.mood=s.type==='story'?moodOf(s.text):'news'; delete s.raw; });
  return out; }

// ---- words and how long they take to say
function wordWeight(w){ const n=w.replace(/[^0-9]/g,'').length, l=w.replace(/[^A-Za-zÀ-ÿ]/g,'').length; if(!n&&!l)return 0; // a lone dash takes no time
  if(n)return 0.6+n*0.62+l*0.12; if(l>1&&l<=4&&w.replace(/[^A-Za-z]/g,'')===w.replace(/[^A-Z]/g,'')&&!/^(TODAY|NEW|FREE|NOW|THE|BIG|ALL|YOU|NOT|TWO|HUGE)$/.test(w.replace(/[^A-Z]/g,'')))return l*0.75; // letters read one by one (MGM, IO)
  return 0.42+l*0.155; }
function pauseAfter(w){ return /[.!?…]["”’)]*$/.test(w)?0.42:/[,;:–—]["”’)]*$/.test(w)?0.18:0; }
const PER_W=0.285; // seconds for a word of weight 1 at news pace
function segWords(text){ const L=[]; let at=0; const add=s=>{ if(L.length)s=s.replace(/^\s*[.,!?;:…]+(?=\s|$)/,''); for(const w of s.split(/\s+/))if(w)L.push({w,wt:wordWeight(w),pa:pauseAfter(w)}); }; for(const m of text.matchAll(CA)){ add(text.slice(at,m.index)); if(caKey(m[1]))L.push(caWord(m[1])); at=m.index+m[0].length; } add(text.slice(at)); return L; } // (a <catch phrase> is one word, see catch.js)
function estWords(words,t0,rate){ let t=t0; const k=1/(rate||1); words.forEach(o=>{ if(o.ca){ t+=0.08; o.t0=t; t+=o.rec?o.len:o.len*k; o.t1=t; t+=0.12; return; } o.t0=t; t+=o.wt*PER_W*k; o.t1=t; t+=o.pa*k; }); const l=words[words.length-1]; return l?l.t1:t0; }

// ---- matching the words to a recording: the pauses in the voice are matched to the ends of sentences and commas
function voiceShape(buf){ const d=buf.getChannelData(0), sr=buf.sampleRate, hop=Math.round(sr*0.01), n=Math.floor(d.length/hop), e=new Float32Array(n); let mx=0;
  for(let i=0;i<n;i++){ let s=0; for(let k=i*hop;k<(i+1)*hop;k+=2)s+=d[k]*d[k]; e[i]=Math.sqrt(s/(hop/2)); }
  const so=Array.from(e).sort((a,b)=>a-b); mx=so[Math.floor(n*0.95)]||0; const floor=so[Math.floor(n*0.1)]||0, th=Math.max(0.002,floor+(mx-floor)*0.1);
  let a=0,b=n-1; const on=i=>e[i]>th&&(e[i+1]>th||e[i-1]>th); while(a<n&&!on(a))a++; while(b>a&&!on(b))b--;
  if(a>=b)return {start:0,end:buf.duration,gaps:[],silent:true};
  const gaps=[]; let q=-1; for(let i=a;i<=b;i++){ if(!on(i)){ if(q<0)q=i; } else if(q>=0){ if(i-q>=10)gaps.push({a:q/100,b:i/100,len:(i-q)/100}); q=-1; } }
  return {start:a/100,end:(b+1)/100,gaps,silent:false}; }
function alignWords(words,shape){ // words: all the words in the recording, in order; sets t0 and t1
  const N=words.length; if(!N)return; const br=[]; let W=0; words.forEach((o,i)=>{ W+=o.wt; if(o.pa&&i<N-1)br.push({i,w:W,pa:o.seg?0.7:o.pa}); });
  const g=shape.gaps, quiet=g.reduce((s,x)=>s+x.len,0), talk=Math.max(0.3,shape.end-shape.start-quiet), per=talk/Math.max(0.1,W);
  const tk=[]; { let q=0; g.forEach(x=>{ tk.push(x.a-shape.start-q); q+=x.len; }); } // how much talking comes before each pause
  // best path through (break, pause) pairs: talking time between two matches should fit the words between them
  const B=br.length, G=g.length, cost=[], from=[]; let best=1e9,end=null;
  const step=(dw,dt)=>{ const want=dw*per; return Math.abs(dt-want)/(0.25+want*0.35); };
  for(let i=0;i<B;i++){ cost.push(new Float64Array(G).fill(1e9)); from.push(new Array(G).fill(null));
    for(let j=0;j<G;j++){ const own=Math.abs(Math.min(0.8,g[j].len)-br[i].pa)*0.9-0.75; let c=step(br[i].w,tk[j])+i*0.55+j*0.12, f=null;
      for(let p=Math.max(0,i-6);p<i;p++)for(let q=Math.max(0,j-10);q<j;q++){ const v=cost[p][q]+step(br[i].w-br[p].w,tk[j]-tk[q])+(i-p-1)*0.55+(j-q-1)*0.12; if(v<c){ c=v; f=[p,q]; } }
      cost[i][j]=c+own; from[i][j]=f; const fin=cost[i][j]+step(W-br[i].w,talk-tk[j])+(B-1-i)*0.55+(G-1-j)*0.12; if(fin<best){ best=fin; end=[i,j]; } } }
  const none=B*0.55+G*0.12, match=[]; if(end&&best<none){ let c=end; while(c){ match.unshift(c); c=from[c[0]][c[1]]; } }
  let i0=0,t0=shape.start; const fill=(i1,t1)=>{ let w=0; for(let i=i0;i<=i1;i++)w+=words[i].wt; let t=t0; const k=(t1-t0)/Math.max(0.01,w); for(let i=i0;i<=i1;i++){ words[i].t0=t; t+=words[i].wt*k; words[i].t1=t; } };
  for(const [i,j] of match){ fill(br[i].i,g[j].a); i0=br[i].i+1; t0=g[j].b; } fill(N-1,shape.end); return match.length; }
