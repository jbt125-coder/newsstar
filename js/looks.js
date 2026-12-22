// The random look of an episode. `freshStyle()` picks one of everything, never the same choice twice in a row,
// and the result is saved with the episode, so it looks the same until you shuffle again.
const PALS=[ // a: main, b: accent, c: dark background, d: caption highlight
  {n:'Classic',a:'#1656d6',b:'#ff2d3d',c:'#071434',d:'#ffd92e'},{n:'Arcade',a:'#7a1fe0',b:'#00e5ff',c:'#14062e',d:'#39ffb0'},{n:'Sunrise',a:'#ff6a1f',b:'#ffd23a',c:'#2a0f1e',d:'#ffd23a'},
  {n:'Emerald',a:'#0a9a5a',b:'#c8ff3a',c:'#04211c',d:'#c8ff3a'},{n:'Hot pink',a:'#e0207a',b:'#3ad8ff',c:'#220824',d:'#3ad8ff'},{n:'Steel',a:'#2f4a6a',b:'#ffb020',c:'#0c141f',d:'#ffb020'},
  {n:'Lava',a:'#c81e1e',b:'#ff9a1f',c:'#1c0708',d:'#ffc24a'},{n:'Ocean',a:'#0a86b8',b:'#5affd8',c:'#041c2c',d:'#5affd8'}];
const DROPS=['skyline','arcade','cubes','panels','retro','map'], DESKS=['curve','slab','crate','glass'];
const SUITS=[['#1c2a4a','#c8202a'],['#2a2a30','#ffb020'],['#5a1a2a','#e8e0c8'],['#1f4a3a','#ffd23a'],['#4a2a6a','#5affd8'],['#8a2020','#1c1c22'],['#c8b088','#2a4a8a']];
const GAGS=['lucy','slime','boom','ufo','chicken'], SHOWS=['screen','cables','holo','flip','full','toss'], CAMS=['wide','close','low','side','crane','push','screen','orbit'];
function rPick(a,r,not){ const l=a.length>1?a.filter(x=>x!==not):a; return l[Math.floor(r()*l.length)]; }
function rBag(list,r){ let b=[],last=null; return ok=>{ for(let n=0;n<60;n++){ if(!b.length){ b=list.slice(); for(let i=b.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [b[i],b[j]]=[b[j],b[i]]; } }
    let i=b.findIndex(x=>x!==last&&(!ok||ok(x))); if(i>=0){ last=b.splice(i,1)[0]; return last; } b=[]; if(n>2)last=null; } return list[0]; }; }
function freshStyle(old){ const seed=Math.floor(Math.random()*1e9), r=mulberry32(seed), o=old||{}; const idx=(n,k)=>rPick([...Array(n).keys()],r,k);
  const sixteen=(p,v)=>Array.from({length:16},(_,i)=>r()<p(i)?v():0), base=r()<0.5?12:7;
  const tick=sixteen(i=>i%4===0?0.95:i%2?0.55:0.75,()=>[0,7,12,14][Math.floor(r()*4)]||12), brass=sixteen(i=>i===0?1:i%4===2?0.3:i%8===7?0.35:0.06,()=>1);
  return {seed,pal:idx(PALS.length,o.pal),drop:rPick(DROPS,r,o.drop),desk:rPick(DESKS,r,o.desk),suit:idx(SUITS.length,o.suit),gag:rPick(GAGS,r,o.gag),
    music:{key:33+Math.floor(r()*8),bpm:104+Math.floor(r()*7)*4,prog:Math.floor(r()*PROGS.length),tick,brass,bass:sixteen(i=>i%4===0?1:i%2===0?0.55:0.12,()=>base)}}; }
