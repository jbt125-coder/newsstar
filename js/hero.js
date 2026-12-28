// The Blockstar hero, copied from Blockstar's index.html (makeRig, dressRig, faces). The rig faces -z.
// Blockstar saves the hero's look in localStorage 'blockstar_look'. When both apps are on the same web address, NewsStar reads it from there.
const lm=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
const box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
// What the player looks like. A rig is the jointed skeleton (legs, arms and head swing on their joints); dressRig fills
// each joint with boxes for the chosen look, so a new outfit never disturbs the weapon, the space suit or the animation.
function faceTex(draw){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'); draw(x);
  const t=new THREE.CanvasTexture(c); t.magFilter=t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; return t; }
const LOOK_KEY='blockstar_look', OUTFIT_KEY='blockstar_outfits';
const LOOK0={skin:'#e0b08a',eyes:'#2a4a8a',hair:'short',hairC:'#3b2a1a',top:'tee',topC:'#1f8a8a',bottom:'pants',bottomC:'#2f3e7a',shoes:'shoes',shoeC:'#3a2a20',
  helm:'none',chest:'none',legs:'none',boots:'none',cape:'none',capeC:'#c0282e',sym:'star',symC:'#ffd84a',hat:'none',hatC:'#d8202a',hatSym:'skull',hatSymC:'#f4f2ee',hatBand:'#c8202a',glasses:'none',back:'none',backC:'#6b4a2a',beard:'none',belt:'none',neck:'none',neckC:'#c8202a',pips:'0'};
const ARMOR_OPTS=[['none','None'],['leather','Leather'],['iron','Iron'],['gold','Gold'],['diamond','Diamond']];
const LOOK_OPTS={
  hair:[['short','Short'],['long','Long'],['shoulder','Shoulder length'],['ponytail','Ponytail'],['bun','Bun'],['braids','Braids'],['spiky','Spiky'],['curly','Big curly'],['mohawk','Mohawk'],['buzz','Buzz cut'],['bald','Bald'],['egypt','🏺 Egyptian, with gold beads'],['updo','👒 1950s, pinned up']],
  top:[['tee','T-shirt'],['long','Long sleeves'],['tank','Tank top'],['hoodie','Hoodie'],['stripes','Stripes'],['jacket','Jacket'],['flannel','Flannel shirt'],['aloha','🌺 Hawaiian shirt'],['vest','🤠 Shirt & vest'],['duster','🤠 Long duster coat'],['vikingsix','🛡️ Viking 6-pack (shirt off)'],['sjuni','🚀 Starship uniform'],['santa','🎅 Santa coat'],['coat50','👒 1950s coat']],
  bottom:[['pants','Pants'],['jeans','Jeans'],['shorts','Shorts'],['skirt','Skirt'],['dress','Dress'],['gown','🏺 Egyptian gown'],['wraps','🧶 Wool trousers + leg wraps'],['lkilt','Leather kilt'],['lshorts','Leather shorts']],
  shoes:[['shoes','Shoes'],['sneakers','Sneakers'],['boots','Boots'],['cowboy','Cowboy boots'],['spurs','Boots with spurs'],['bare','Barefoot'],['sandals','🏺 Gold sandals']],
  helm:ARMOR_OPTS, chest:ARMOR_OPTS, legs:ARMOR_OPTS, boots:ARMOR_OPTS,
  cape:[['none','No cape'],['plain','Plain cape'],['symbol','Cape with a symbol']],
  sym:[['star','⭐ Star'],['heart','❤️ Heart'],['bolt','⚡ Lightning'],['diamond','💎 Diamond'],['moon','🌙 Moon'],['skull','💀 Skull'],['crown','👑 Crown'],['b','🅱️ Letter B']],
  hatSym:[['skull','☠️ Skull & crossbones'],['anchor','⚓ Anchor'],['star','⭐ Star'],['heart','❤️ Heart'],['crown','👑 Crown'],['bolt','⚡ Lightning'],['none','No symbol']],
  hat:[['none','None'],['cap','Cap'],['pirate','Pirate hat'],['beanie','Beanie'],['tophat','Top hat'],['crown','Crown'],['wizard','Wizard hat'],['cowboy','Cowboy hat'],['headband','Headband'],['santa','🎅 Santa hat'],['cobra','🏺 Golden cobra crown'],['nemes','🏺 Pharaoh headdress'],['pillbox','👒 1950s little hat']],
  glasses:[['none','None'],['round','Round'],['shades','Sunglasses'],['goggles','Goggles'],['party','Party glasses'],['kohl','🏺 Egyptian eye makeup'],['wire','👓 Thin wire glasses']],
  back:[['none','None'],['backpack','Backpack'],['wings','Angel wings'],['dragon','Dragon wings'],['jetpack','Jetpack'],['quiver','Arrow quiver']],
  beard:[['none','None'],['mustache','Mustache'],['stubble','Stubble'],['short','Short beard'],['full','Full beard'],['long','Long beard']],
  belt:[['none','None'],['belt','Belt'],['buckle','Big belt buckle'],['wide','Wide leather belt']], neck:[['none','None'],['bandana','Bandana'],['collar','🏺 Jeweled gold collar'],['pearls','👒 Pearl necklace']],
  pips:[['0','No rank pips'],['1','Ensign'],['2','Lieutenant'],['3','Commander'],['4','Captain']]};
const ARMOR={leather:['#8a5a32','#5e3a1e',0],iron:['#c8ccd2','#8a9098',0],gold:['#f2c230','#b8861a','#3a2800'],diamond:['#6fe6ea','#2aa8b8','#06363a']}; // colour, trim, glow
function cleanLook(o){ const L=Object.assign({},LOOK0); if(!o||typeof o!=='object')return L;
  for(const k in LOOK0){ const v=o[k]; if(typeof v!=='string')continue;
    if(LOOK_OPTS[k]){ if(LOOK_OPTS[k].some(p=>p[0]===v))L[k]=v; } else if(/^#[0-9a-f]{6}$/i.test(v))L[k]=v.toLowerCase(); }
  return L; }
let look=LOOK0; try{ look=cleanLook(JSON.parse(localStorage.getItem(LOOK_KEY)||'null')); }catch(e){}
function shadeHex(h,f){ const c=new THREE.Color(h); if(f<1)c.multiplyScalar(f); else c.lerp(new THREE.Color(1,1,1),Math.min(1,f-1)); return '#'+c.getHexString(); }
const lookMats={}; // shared colour materials, kept for the whole game
function cm(hex,glow){ const k=hex+(glow||''); return lookMats[k]||(lookMats[k]=new THREE.MeshLambertMaterial({color:new THREE.Color(hex),emissive:glow?new THREE.Color(glow):new THREE.Color(0)})); }
function ownMat(tex){ tex.magFilter=tex.minFilter=THREE.NearestFilter; tex.generateMipmaps=false; const m=new THREE.MeshLambertMaterial({map:tex}); m.userData.own=true; return m; }
function makeRig(root){ // joints: hips for each leg, shoulders, neck, and the torso (which never swings)
  const j=(x,y)=>{ const g=new THREE.Group(); g.position.set(x,y,0); root.add(g); const d=new THREE.Group(); g.add(d); g.userData.d=d; return g; };
  return {root,legL:j(-0.125,0.72),legR:j(0.125,0.72),armL:j(-0.37,1.42),armR:j(0.37,1.42),torso:j(0,0),head:j(0,1.44),cape:null,wings:[],jet:null,t:Math.random()*9}; }
// the head's six faces: +x side, -x side, top, bottom, back, face. The +x side runs back-to-front, the -x side front-to-back
function headMats(L){ const S=L.skin, H=L.hairC, st=L.hair, none=st==='bald', mo=st==='mohawk', buzz=st==='buzz', longH=st==='egypt'||st==='long'||st==='shoulder'||st==='curly'||st==='braids';
  const pix=fn=>{ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'); x.fillStyle=S; x.fillRect(0,0,8,8); fn(x); return ownMat(new THREE.CanvasTexture(c)); };
  const hairF=(x,a,b,w,h)=>{ x.fillStyle=H; x.fillRect(a,b,w,h); };
  const side=back=>pix(x=>{ const bc=back<0?0:5; // the back three columns
    if(!none&&!mo){ if(buzz){ hairF(x,0,0,8,2); hairF(x,back<0?0:6,2,2,2); }
      else if(longH){ hairF(x,0,0,8,3); hairF(x,back<0?0:2,3,6,5); }
      else { hairF(x,0,0,8,3); hairF(x,bc,3,3,4); hairF(x,back<0?6:1,3,1,1); } }
    if(!longH||none||mo){ x.fillStyle=shadeHex(S,0.86); x.fillRect(back<0?4:3,4,1,2); } }); // the ear
  const top=pix(x=>{ if(mo)hairF(x,3,0,2,8); else if(!none)hairF(x,0,0,8,8); });
  const back=pix(x=>{ if(mo)hairF(x,3,0,2,5); else if(buzz)hairF(x,0,0,8,5); else if(!none)hairF(x,0,0,8,8); });
  const bottom=pix(()=>{});
  const face=pix(x=>{
    if(!none&&!mo){ if(buzz)hairF(x,0,0,8,1); else if(st==='curly'){ hairF(x,0,0,8,2); hairF(x,0,2,1,3); hairF(x,7,2,1,3); hairF(x,2,2,1,1); hairF(x,5,2,1,1); }
      else if(longH){ hairF(x,0,0,8,st==='egypt'?3:2); hairF(x,0,2,1,5); hairF(x,7,2,1,5); } else { hairF(x,0,0,8,2); hairF(x,0,2,1,2); hairF(x,7,2,1,2); } }
    else if(mo)hairF(x,3,0,2,1);
    x.fillStyle='#fff'; x.fillRect(1,4,2,1); x.fillRect(5,4,2,1); x.fillStyle=L.eyes; x.fillRect(2,4,1,1); x.fillRect(5,4,1,1);
    x.fillStyle=shadeHex(S,0.62); x.fillRect(3,6,2,1); });
  return [side(-1),side(1),top,bottom,back,face]; }
function symTex(L){ const c=document.createElement('canvas'); c.width=64; c.height=96; const x=c.getContext('2d'); x.fillStyle=L.capeC; x.fillRect(0,0,64,96);
  x.fillStyle=shadeHex(L.capeC,0.75); x.fillRect(0,88,64,8);
  if(L.cape==='symbol'){ x.fillStyle=L.symC; x.strokeStyle=L.symC; x.save(); x.translate(32,36); const s=L.sym; x.beginPath();
    if(s==='star'){ for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?9:22; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.fill(); }
    else if(s==='heart'){ x.moveTo(0,18); x.bezierCurveTo(-30,-2,-12,-24,0,-8); x.bezierCurveTo(12,-24,30,-2,0,18); x.fill(); }
    else if(s==='bolt'){ for(const [a,b] of [[6,-24],[-12,3],[-1,3],[-6,24],[13,-4],[2,-4],[10,-24]])x.lineTo(a,b); x.fill(); }
    else if(s==='diamond'){ for(const [a,b] of [[-20,-6],[-10,-18],[10,-18],[20,-6],[0,20]])x.lineTo(a,b); x.fill(); x.strokeStyle=shadeHex(L.symC,0.7); x.lineWidth=2; x.beginPath(); x.moveTo(-20,-6); x.lineTo(20,-6); x.stroke(); }
    else if(s==='moon'){ x.arc(0,0,20,0,Math.PI*2); x.fill(); x.globalCompositeOperation='destination-out'; x.beginPath(); x.arc(10,-6,17,0,Math.PI*2); x.fill(); x.globalCompositeOperation='source-over';
      x.save(); x.beginPath(); x.arc(10,-6,17,0,Math.PI*2); x.clip(); x.fillStyle=L.capeC; x.fillRect(-32,-40,64,80); x.restore(); }
    else if(s==='skull'){ x.arc(0,-4,17,0,Math.PI*2); x.fill(); x.fillRect(-10,8,20,12); x.fillStyle=L.capeC; x.fillRect(-10,-8,7,7); x.fillRect(3,-8,7,7); x.fillRect(-2,3,4,4); x.fillRect(-5,14,2,6); x.fillRect(3,14,2,6); }
    else if(s==='crown'){ for(const [a,b] of [[-22,14],[-22,-14],[-11,0],[0,-20],[11,0],[22,-14],[22,14]])x.lineTo(a,b); x.fill(); }
    else { x.font='900 46px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('B',0,2); }
    x.restore(); }
  const t=new THREE.CanvasTexture(c); const m=new THREE.MeshLambertMaterial({map:t}); m.userData.own=true; return m; }
function sixMats(S){ const key='six'+S; if(sixMats[key])return sixMats[key]; const mk=fn=>{ const c=document.createElement('canvas'); c.width=16; c.height=24; const x=c.getContext('2d'); x.fillStyle=S; x.fillRect(0,0,16,24); fn(x); return ownMat(new THREE.CanvasTexture(c)); }, dk=shadeHex(S,0.66), lt=shadeHex(S,1.12);
  const front=mk(x=>{ x.fillStyle=dk; x.fillRect(1,7,6,1); x.fillRect(9,7,6,1); x.fillRect(7,2,2,6); x.fillStyle=lt; x.fillRect(2,3,5,3); x.fillRect(9,3,5,3); // the chest
    x.fillStyle=dk; x.fillRect(7,9,2,13); for(const y of [9,13,17])x.fillRect(3,y,10,1); x.fillStyle=lt; for(const y of [10,14,18]){ x.fillRect(4,y,2,2); x.fillRect(10,y,2,2); } x.fillStyle=shadeHex(S,0.6); x.fillRect(7,21,2,2); }); // six square abs and a belly button
  const back=mk(x=>{ x.fillStyle=dk; x.fillRect(7,3,2,19); x.fillRect(2,5,4,1); x.fillRect(10,5,4,1); }), sk=cm(S); return sixMats[key]=[sk,sk,sk,sk,back,front]; }
function wrapTex(hex){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'); x.fillStyle=hex; x.fillRect(0,0,8,8); x.fillStyle=shadeHex(hex,0.7); for(let i=0;i<8;i++)x.fillRect(i,(i+Math.floor(i/1))%8>3?(i*2)%8:(i*2+1)%8,1,1); for(const y of [1,4,7]){ x.fillStyle=shadeHex(hex,0.72); x.fillRect(0,y,8,1); } return ownMat(new THREE.CanvasTexture(c)); } // wool leg wraps wound round and round
function plaidTex(hex){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'), dk=shadeHex(hex,0.5), lt=shadeHex(hex,1.4); // flannel
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){ const a=i%4<2, b=j%4<2; x.fillStyle=a&&b?dk:a||b?hex:lt; x.fillRect(i,j,1,1); } return ownMat(new THREE.CanvasTexture(c)); }
function denimTex(hex){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'), r=mulberry32(5); // jeans: a little texture and a seam
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){ x.fillStyle=shadeHex(hex,0.88+r()*0.22); x.fillRect(i,j,1,1); } x.fillStyle=shadeHex(hex,1.45); x.fillRect(6,0,1,8); return ownMat(new THREE.CanvasTexture(c)); }
function alohaTex(hex){ const c=document.createElement('canvas'); c.width=c.height=16; const x=c.getContext('2d'); x.fillStyle=hex; x.fillRect(0,0,16,16); // a Hawaiian shirt: white hibiscus flowers with yellow middles
  const fl=(cx,cy)=>{ x.fillStyle='#f6f2ea'; for(const [a,b] of [[0,-1],[-1,0],[1,0],[0,1],[-1,-1],[1,1]])x.fillRect(cx+a,cy+b,1,1); x.fillStyle='#f2c230'; x.fillRect(cx,cy,1,1); }; fl(3,3); fl(11,6); fl(5,11); fl(13,13); x.fillStyle=shadeHex(hex,0.6); x.fillRect(8,1,1,1); x.fillRect(1,8,1,1); x.fillRect(10,10,1,1); return ownMat(new THREE.CanvasTexture(c)); }
function uniTex(hex){ const c=document.createElement('canvas'); c.width=16; c.height=24; const x=c.getContext('2d'); x.fillStyle=hex; x.fillRect(0,0,16,24); // a starship uniform: charcoal shoulders over the division color
  x.fillStyle='#2a2e35'; x.fillRect(0,0,16,6); for(let i=0;i<16;i++){ const d=Math.abs(i-7.5); if(d<5)x.fillRect(i,6,1,Math.max(0,Math.round(3-d*0.6))); } x.fillStyle=shadeHex(hex,1.35); x.fillRect(0,6,16,1); x.fillStyle=shadeHex(hex,0.7); x.fillRect(0,22,16,2); return ownMat(new THREE.CanvasTexture(c)); }
function stripeTex(hex){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'); for(let y=0;y<8;y++){ x.fillStyle=(y>>1)%2?shadeHex(hex,1.75):hex; x.fillRect(0,y,8,1); } return ownMat(new THREE.CanvasTexture(c)); }
function undress(g){ g.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material){ for(const m of [].concat(o.material)) if(m.userData.own){ if(m.map)m.map.dispose(); m.dispose(); } } }); g.clear(); }
// the pirate hat (a tricorn): the front is a picture (its curved outline and the symbol), the rest is blocks
function pirateFront(L){ const c=document.createElement('canvas'); c.width=192; c.height=96; const x=c.getContext('2d');
  x.beginPath(); x.moveTo(4,62); x.quadraticCurveTo(40,30,78,14); x.quadraticCurveTo(96,4,114,14); x.quadraticCurveTo(152,30,188,62); x.lineTo(176,94); x.quadraticCurveTo(96,80,16,94); x.closePath();
  x.fillStyle=L.hatC; x.fill(); x.lineWidth=5; x.strokeStyle=shadeHex(L.hatC,0.65); x.stroke(); x.save(); x.clip(); x.fillStyle=shadeHex(L.hatC,1.25); x.globalAlpha=0.35; x.fillRect(0,14,192,6); x.restore();
  const s=L.hatSym, C=L.hatSymC; x.save(); x.translate(96,44); x.fillStyle=C; x.strokeStyle=C; x.lineCap='round';
  if(s==='skull'){ x.lineWidth=7; for(const a of [-1,1]){ x.beginPath(); x.moveTo(-30*a,-20); x.lineTo(30*a,20); x.stroke(); for(const e of [-1,1]){ x.beginPath(); x.arc(-30*a*e,-20*e,5,0,7); x.fill(); } }
    x.beginPath(); x.arc(0,-6,17,0,7); x.fill(); x.fillRect(-10,4,20,12); x.fillStyle=L.hatC; x.beginPath(); x.arc(-7,-7,5,0,7); x.arc(7,-7,5,0,7); x.fill(); x.fillRect(-1.5,0,3,5); for(const k of [-6,0,6])x.fillRect(k-1,10,2,6); }
  else if(s==='anchor'){ x.lineWidth=6; x.beginPath(); x.moveTo(0,-20); x.lineTo(0,22); x.moveTo(-12,-10); x.lineTo(12,-10); x.stroke(); x.beginPath(); x.arc(0,8,16,0.15,Math.PI-0.15); x.stroke(); x.beginPath(); x.arc(0,-24,5,0,7); x.stroke(); }
  else if(s==='star'){ x.beginPath(); for(let k=0;k<10;k++){ const r=k%2?10:24, a=k*Math.PI/5-Math.PI/2; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.fill(); }
  else if(s==='heart'){ x.beginPath(); x.moveTo(0,20); x.bezierCurveTo(-30,0,-14,-26,0,-10); x.bezierCurveTo(14,-26,30,0,0,20); x.fill(); }
  else if(s==='crown'){ x.beginPath(); for(const [a,b] of [[-22,16],[-22,-10],[-11,4],[0,-18],[11,4],[22,-10],[22,16]])x.lineTo(a,b); x.fill(); }
  else if(s==='bolt'){ x.beginPath(); for(const [a,b] of [[4,-24],[-14,4],[-2,4],[-6,24],[14,-6],[2,-6]])x.lineTo(a,b); x.fill(); }
  x.restore(); const t=new THREE.CanvasTexture(c); const m=new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:0.4,side:THREE.DoubleSide}); m.userData.own=true; return m; }
function pirateHat(Hd,L,y){ const d=Hd.userData.d, hk=cm(L.hatC), hkD=cm(shadeHex(L.hatC,0.75)), band=cm(L.hatBand||'#c8202a'), add=(w,h,dd,m,x,yy,z,rx,ry,rz)=>{ const b=box(w,h,dd,m); b.position.set(x,yy,z); b.rotation.set(rx||0,ry||0,rz||0); d.add(b); return b; };
  add(0.46,0.2,0.46,hk,0,y+0.1,0.02); add(0.8,0.03,0.62,hkD,0,y+0.005,0.03); // the crown and the brim under it
  const fr=new THREE.Mesh(new THREE.PlaneGeometry(0.98,0.49),pirateFront(L)); fr.position.set(0,y+0.2,-0.3); fr.rotation.x=0.12; d.add(fr); // the front, with its symbol
  for(const sx of [-1,1]){ add(0.04,0.2,0.42,hk,sx*0.36,y+0.13,0.06,0,-sx*0.38,sx*0.1); } add(0.5,0.18,0.05,hk,0,y+0.11,0.3,-0.12); // the sides sweep back and in, to a lower back
  add(0.62,0.08,0.03,band,0,y+0.05,-0.325,0.12); add(0.5,0.07,0.04,band,0,y+0.03,0.25); for(const sx of [-1,1])add(0.04,0.07,0.5,band,sx*0.245,y+0.03,0); // the band, round the front...
  add(0.1,0.1,0.1,band,0.3,y+0.04,-0.31); add(0.06,0.26,0.05,band,0.3,y-0.1,-0.33,0.1,0,0.1); add(0.06,0.21,0.05,band,0.36,y-0.08,-0.31,-0.08,0,0.32); } // ...knotted at the side, with two tails
function dressRig(R,L){ dressRig0(R,L); rigBake(R); }
function dressRig0(R,L){
  for(const k of ['legL','legR','armL','armR','torso','head'])undress(R[k].userData.d);
  R.cape=null; R.wings=[]; R.jet=null;
  const put=(par,w,h,d,m,x,y,z)=>{ const b=box(w,h,d,m); b.position.set(x||0,y||0,z||0); par.userData&&par.userData.d?par.userData.d.add(b):par.add(b); return b; };
  const sk=cm(L.skin), gown=L.bottom==='gown', dress=L.bottom==='dress'||gown, topM=dress?cm(L.bottomC):L.top==='vikingsix'?sixMats(L.skin):L.top==='stripes'?stripeTex(L.topC):L.top==='flannel'?plaidTex(L.topC):L.top==='aloha'?alohaTex(L.topC):L.top==='sjuni'?uniTex(L.topC):cm(L.topC), topD=cm(shadeHex(dress?L.bottomC:L.topC,0.72));
  const T=R.torso, Hd=R.head;
  // head and hair
  const hm=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.46,0.46),headMats(L)); hm.position.y=0.23; Hd.userData.d.add(hm);
  const mo=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.11,0.012),cm('#3a0d10')); mo.position.set(0,0.12,-0.234); mo.visible=false; Hd.userData.d.add(mo); R.mouth=mo; // opens when singing
  { const fp=new THREE.Mesh(new THREE.PlaneGeometry(0.462,0.462),new THREE.MeshLambertMaterial({transparent:true,alphaTest:0.5})); fp.position.set(0,0.23,-0.2312); fp.rotation.y=Math.PI; fp.visible=false; Hd.userData.d.add(fp); R.faceP=fp; R.faceL=L; R.faceK=''; } // an expression, when there is one (setFace)
  const hc=cm(L.hairC), hs=st=>L.hair===st;
  if(hs('long'))put(Hd,0.48,0.62,0.08,hc,0,0.12,0.25);
  if(hs('shoulder')){ put(Hd,0.52,0.06,0.5,hc,0,0.465,0.01); put(Hd,0.52,0.56,0.09,hc,0,0.2,0.25); for(const sx of [-1,1]){ put(Hd,0.06,0.52,0.3,hc,sx*0.252,0.22,0.1); put(Hd,0.07,0.1,0.32,cm(shadeHex(L.hairC,0.85)),sx*0.256,-0.03,0.1); } }
  if(hs('ponytail')){ put(Hd,0.16,0.14,0.1,cm(shadeHex(L.hairC,0.7)),0,0.33,0.27); const p=put(Hd,0.13,0.44,0.11,hc,0,0.1,0.32); p.rotation.x=0.22; }
  if(hs('bun'))put(Hd,0.22,0.2,0.22,hc,0,0.5,0.12);
  if(hs('braids'))for(const sx of [-1,1]){ put(Hd,0.1,0.52,0.1,hc,sx*0.17,0.0,0.2); put(Hd,0.12,0.06,0.12,cm(shadeHex(L.hairC,0.6)),sx*0.17,-0.24,0.2); }
  if(hs('spiky'))for(const [x,z,h] of [[-0.12,-0.12,0.18],[0.1,-0.1,0.22],[0,0.06,0.26],[-0.13,0.13,0.2],[0.13,0.12,0.18]]){ const c=new THREE.Mesh(new THREE.ConeGeometry(0.08,h,4),hc); c.position.set(x,0.46+h/2,z); c.rotation.y=Math.PI/4; Hd.userData.d.add(c); }
  if(hs('curly')){ put(Hd,0.54,0.14,0.54,hc,0,0.49,0.02); put(Hd,0.54,0.46,0.1,hc,0,0.22,0.25); for(const sx of [-1,1])put(Hd,0.07,0.3,0.44,hc,sx*0.26,0.33,0.04); }
  if(hs('egypt')){ const g=cm('#ffc92e','#3a2800'); put(Hd,0.54,0.6,0.1,hc,0,0.17,0.24); put(Hd,0.5,0.05,0.48,hc,0,0.475,0.01); for(const sx of [-1,1]){ put(Hd,0.08,0.6,0.36,hc,sx*0.262,0.17,0.06); for(let i=0;i<3;i++)put(Hd,0.086,0.045,0.07,g,sx*0.262,-0.1,-0.07+i*0.12); put(Hd,0.09,0.02,0.37,g,sx*0.262,0.06,0.06); } for(let i=0;i<4;i++)put(Hd,0.07,0.045,0.106,g,-0.18+i*0.12,-0.1,0.24); } // a straight bob with bangs, and gold beads at the ends
  if(hs('updo')){ const h2=cm(shadeHex(L.hairC,1.12)); put(Hd,0.5,0.06,0.49,hc,0,0.47,0.01); put(Hd,0.42,0.09,0.12,h2,0,0.485,-0.19); for(const sx of [-1,1]){ put(Hd,0.07,0.13,0.4,h2,sx*0.235,0.42,0.0); put(Hd,0.05,0.2,0.2,hc,sx*0.235,0.28,0.12); } put(Hd,0.42,0.34,0.08,hc,0,0.26,0.25); put(Hd,0.28,0.16,0.12,h2,0,0.2,0.31); } // rolled back off the face, with a low bun
  if(hs('mohawk'))put(Hd,0.1,0.16,0.44,hc,0,0.54,0.02);
  const hatY=0.46+(hs('curly')?0.08:hs('updo')?0.05:hs('bun')||hs('mohawk')?0.03:0);
  const gd0=cm('#ffc92e','#3a2800');
  // top
  const sleeve=!dress&&(L.top==='long'||L.top==='hoodie'||L.top==='jacket'||L.top==='flannel'||L.top==='sjuni'||L.top==='duster'||L.top==='santa'||L.top==='coat50'), tee=!dress&&(L.top==='tee'||L.top==='stripes'||L.top==='aloha');
  put(T,0.5,0.72,0.26,topM,0,1.08,0);
  for(const A of [R.armL,R.armR]){
    if(sleeve){ put(A,0.22,0.56,0.22,topM,0,-0.28); put(A,0.22,0.14,0.22,L.top==='santa'?cm('#1c1c22'):sk,0,-0.63); } // (Santa wears gloves)
    else if(!dress&&L.top==='vest'){ put(A,0.22,0.56,0.22,cm('#efe8d8'),0,-0.28); put(A,0.22,0.14,0.22,sk,0,-0.63); } // a white shirt under the vest
    else if(tee){ put(A,0.24,0.26,0.24,topM,0,-0.13); put(A,0.22,0.44,0.22,sk,0,-0.48); }
    else if(gown){ put(A,0.22,0.7,0.22,sk,0,-0.35); put(A,0.25,0.09,0.25,gd0,0,-0.2); put(A,0.254,0.03,0.254,cm('#1fb8b0'),0,-0.2); put(A,0.25,0.13,0.25,gd0,0,-0.56); put(A,0.254,0.03,0.254,cm('#2458c8'),0,-0.56); } // bare arms with gold cuffs
    else if(dress){ put(A,0.26,0.18,0.26,topM,0,-0.09); put(A,0.22,0.52,0.22,sk,0,-0.44); }
    else put(A,0.22,0.7,0.22,sk,0,-0.35); }
  if(!dress&&L.top==='tank')put(T,0.2,0.08,0.02,sk,0,1.4,-0.131);
  if(!dress&&L.top==='hoodie'){ put(T,0.42,0.2,0.12,topD,0,1.47,0.17); put(T,0.3,0.14,0.02,topD,0,0.86,-0.135); for(const sx of [-1,1])put(T,0.03,0.14,0.02,cm('#f4f0e6'),sx*0.07,1.3,-0.135); }
  if(!dress&&L.top==='aloha'){ put(T,0.46,0.06,0.28,topD,0,1.41,0); for(const sx of [-1,1]){ const c=put(T,0.12,0.14,0.02,topD,sx*0.08,1.33,-0.142); c.rotation.z=sx*0.5; } } // an open collar
  if(!dress&&L.top==='flannel'){ put(T,0.46,0.06,0.28,topD,0,1.41,0); for(const y of [1.28,1.12,0.96])put(T,0.04,0.04,0.02,cm('#e8e0d0'),0,y,-0.132); } // collar and buttons
  if(!dress&&L.top==='sjuni'){ const ch=cm('#2a2e35'), sv=cm('#d8dee6','#1a1c20'), gd=cm('#f2c230','#3a2800'); put(T,0.46,0.06,0.28,ch,0,1.42,0); // a high collar, the Wayfinder's silver compass-star badge, and gold rank pips
    const b=put(T,0.1,0.1,0.02,sv,0.12,1.2,-0.138); b.rotation.z=Math.PI/4; put(T,0.03,0.17,0.025,sv,0.12,1.2,-0.142); put(T,0.04,0.04,0.03,gd,0.12,1.2,-0.15);
    for(let k=0;k<(+L.pips||0);k++)put(T,0.04,0.04,0.02,gd,-0.08-k*0.055,1.33,-0.138); for(const A of [R.armL,R.armR])put(A,0.23,0.05,0.23,ch,0,-0.53); }
  if(!dress&&L.top==='vest'){ const wh=cm('#efe8d8'); put(T,0.16,0.7,0.02,wh,0,1.08,-0.131); put(T,0.5,0.1,0.27,wh,0,1.4,0); for(const y of [1.24,1.06,0.9])put(T,0.04,0.04,0.02,cm('#d8a830'),0.1,y,-0.136); } // vest over a white shirt
  if(!dress&&L.top==='duster'){ put(T,0.14,0.7,0.02,cm('#efe8d8'),0,1.08,-0.131); for(const sx of [-1,1]){ const l=put(T,0.07,0.36,0.03,topD,sx*0.1,1.24,-0.138); l.rotation.z=sx*0.25; put(T,0.03,0.5,0.28,topM,sx*0.265,0.48,0.02); }
    put(T,0.52,0.62,0.03,topM,0,0.44,0.145); put(T,0.54,0.06,0.3,topD,0,1.42,0); } // a long coat: lapels, side panels and the tails behind
  if(!dress&&L.top==='santa'){ const fur=cm('#f8f8f4'), blk=cm('#1c1c22'), gd=cm('#f2c230','#3a2800'); put(T,0.54,0.5,0.34,topM,0,0.96,-0.02); put(T,0.44,0.34,0.08,topM,0,0.95,-0.21); // a round belly, white fur down the front, a big belt, a short coat tail, cuffs and gloves
    put(T,0.1,0.24,0.02,fur,0,1.31,-0.137); put(T,0.1,0.34,0.02,fur,0,0.97,-0.257); put(T,0.5,0.09,0.32,fur,0,1.42,0); put(T,0.56,0.09,0.36,blk,0,0.86,-0.02); put(T,0.46,0.09,0.03,blk,0,0.86,-0.25); put(T,0.17,0.15,0.03,gd,0,0.86,-0.27); put(T,0.09,0.07,0.02,blk,0,0.86,-0.282); put(T,0.57,0.08,0.37,fur,0,0.7,-0.02);
    for(const A of [R.armL,R.armR])put(A,0.24,0.08,0.24,fur,0,-0.51); }
  if(!dress&&L.top==='coat50'){ const gd=cm('#f2c230','#3a2800'), bt=cm(shadeHex(L.topC,0.5)); put(T,0.52,0.3,0.3,topM,0,0.66,0); put(T,0.12,0.09,0.02,cm('#f4f0e6'),0,1.39,-0.134); for(const sx of [-1,1]){ const c=put(T,0.12,0.24,0.03,topD,sx*0.1,1.3,-0.14); c.rotation.z=sx*0.42; put(T,0.14,0.04,0.02,topD,sx*0.15,0.86,-0.138); } put(T,0.47,0.06,0.29,topD,0,1.42,0.005); for(const y of [1.12,0.98,0.84])put(T,0.05,0.05,0.025,bt,0,y,-0.14); put(T,0.05,0.05,0.02,gd,0.17,1.2,-0.142); for(const A of [R.armL,R.armR])put(A,0.235,0.09,0.235,topD,0,-0.52); } // a neat wool coat: a wide collar, big buttons, pockets, cuffs and a brooch
  if(!dress&&L.top==='jacket'){ put(T,0.16,0.68,0.02,cm('#f4f0e6'),0,1.08,-0.131); for(const sx of [-1,1])put(T,0.08,0.1,0.03,topD,sx*0.1,1.4,-0.135); }
  // legs and shoes
  const bm2=L.bottom==='jeans'?denimTex(L.bottomC):cm(L.bottomC), bare=L.bottom==='skirt'||dress;
  for(const G of [R.legL,R.legR]){
    if(gown){ put(G,0.248,0.6,0.25,bm2,0,-0.3); put(G,0.254,0.05,0.256,gd0,0,-0.56); for(const x of [-0.06,0.06])put(G,0.012,0.5,0.256,cm(shadeHex(L.bottomC,0.82)),x,-0.28); } // (long, so it covers the knees on the couch)
    else if(L.bottom==='pants'||L.bottom==='jeans')put(G,0.24,0.58,0.24,bm2,0,-0.29);
    else if(L.bottom==='shorts'){ put(G,0.25,0.26,0.25,bm2,0,-0.13); put(G,0.24,0.32,0.24,sk,0,-0.42); }
    else if(L.bottom==='wraps'){ put(G,0.25,0.32,0.25,bm2,0,-0.16); put(G,0.26,0.27,0.26,wrapTex('#a8906a'),0,-0.44); } // baggy wool trousers, wrapped from the knee down
    else if(L.bottom==='lshorts'){ put(G,0.26,0.22,0.26,bm2,0,-0.11); put(G,0.27,0.04,0.27,cm(shadeHex(L.bottomC,0.6)),0,-0.21); put(G,0.24,0.36,0.24,sk,0,-0.4); }
    else put(G,0.24,0.58,0.24,sk,0,-0.29);
    const sh=cm(L.shoeC);
    if(L.shoes==='shoes')put(G,0.25,0.14,0.27,sh,0,-0.65,-0.01);
    else if(L.shoes==='sneakers'){ put(G,0.25,0.1,0.28,sh,0,-0.63,-0.01); put(G,0.26,0.05,0.29,cm('#f4f4f0'),0,-0.695,-0.01); }
    else if(L.shoes==='boots'){ put(G,0.26,0.3,0.27,sh,0,-0.57,-0.01); put(G,0.27,0.05,0.28,cm(shadeHex(L.shoeC,0.7)),0,-0.43,-0.01); }
    else if(L.shoes==='cowboy'||L.shoes==='spurs'){ const dk=cm(shadeHex(L.shoeC,0.65)); if(L.shoes==='spurs'){ const sv=cm('#c8ccd4'); put(G,0.03,0.04,0.16,sv,0,-0.64,0.2); put(G,0.03,0.12,0.12,sv,0,-0.64,0.29); } /* silver spurs on the heel */ put(G,0.27,0.36,0.27,sh,0,-0.53,-0.01); put(G,0.28,0.05,0.28,cm(shadeHex(L.shoeC,1.35)),0,-0.37,-0.01); // tall boots with a pointy toe and a heel
      put(G,0.18,0.09,0.12,sh,0,-0.66,-0.18); put(G,0.2,0.09,0.08,dk,0,-0.68,0.1); }
    else { put(G,0.24,0.14,0.25,sk,0,-0.65,-0.01); if(L.shoes==='sandals'){ put(G,0.27,0.04,0.31,gd0,0,-0.72,-0.02); put(G,0.25,0.04,0.05,gd0,0,-0.6,-0.12); put(G,0.05,0.06,0.02,cm('#1fb8b0'),0,-0.6,-0.146); put(G,0.254,0.04,0.264,gd0,0,-0.59,-0.005); } } }
  if(L.belt==='wide'){ put(T,0.54,0.15,0.3,cm('#4a2a14'),0,0.77,0); put(T,0.16,0.13,0.03,cm('#c88a3a','#2a1600'),0,0.77,-0.16); put(T,0.06,0.07,0.02,cm('#5a3a1a'),0,0.77,-0.18); } // a wide leather belt with a bronze buckle
  else if(L.belt!=='none'){ put(T,0.52,0.08,0.28,cm('#3a2414'),0,0.76,0); if(L.belt==='buckle'){ put(T,0.18,0.14,0.03,cm('#f2c230','#3a2800'),0,0.76,-0.15); put(T,0.1,0.06,0.02,cm('#c0c8d0'),0,0.76,-0.165); } else put(T,0.07,0.07,0.02,cm('#c0c8d0'),0,0.76,-0.145); }
  if(L.neck==='bandana'){ const nk=cm(L.neckC); put(T,0.46,0.08,0.3,nk,0,1.41,0); put(T,0.24,0.1,0.03,nk,0,1.32,-0.145); put(T,0.12,0.08,0.03,nk,0,1.24,-0.145); }
  if(L.neck==='collar'){ [['#ffc92e',0.5,1.415,0.3],['#d8302a',0.44,1.365,0.284],['#1fb8b0',0.47,1.325,0.29],['#2458c8',0.44,1.285,0.284],['#ffc92e',0.4,1.245,0.292]].forEach(([k,w,y,d])=>put(T,w,0.045,d,cm(k,k==='#ffc92e'?'#3a2800':''),0,y,0)); for(let i=0;i<5;i++)put(T,0.035,0.05,0.02,cm(['#d8302a','#1fb8b0'][i%2]),(i-2)*0.08,1.2,-0.138); } // wide rows of gold, carnelian, turquoise and lapis
  if(L.neck==='pearls'){ const pl=cm('#fbf6ea','#2a2620'); for(let i=0;i<7;i++){ const q=(i-3)/3; put(T,0.036,0.036,0.03,pl,q*0.13,1.335+q*q*0.07,-0.165); } }
  if(L.beard==='mustache'){ const bd=cm(L.hairC), D=-0.238; put(Hd,0.26,0.07,0.03,bd,0,0.14,D); for(const sx of [-1,1])put(Hd,0.06,0.1,0.03,bd,sx*0.12,0.1,D); }
  else if(L.beard!=='none'){ const bd=cm(L.hair==='shoulder'?'#'+new THREE.Color(L.hairC).lerp(new THREE.Color('#8a4a1c'),0.6).getHexString():L.hairC), D=-0.238; for(const sx of [-1,1])put(Hd,0.02,0.18,0.12,bd,sx*0.235,0.13,-0.15); // sideburns, then the rest of the beard
    if(L.beard==='stubble')put(Hd,0.46,0.07,0.02,cm(shadeHex(L.hairC,1.15)),0,0.03,D);
    else { put(Hd,0.12,0.04,0.02,bd,0,0.19,D); put(Hd,0.47,0.09,0.03,bd,0,0.03,D); for(const sx of [-1,1])put(Hd,0.08,0.12,0.03,bd,sx*0.19,0.1,D);
      if(L.beard!=='short'){ put(Hd,0.4,0.12,0.06,bd,0,-0.04,D-0.01); } if(L.beard==='long')put(Hd,0.28,0.26,0.06,bd,0,-0.2,D-0.01); } }
  if(L.bottom==='skirt'){ put(T,0.56,0.08,0.3,cm(shadeHex(L.bottomC,0.75)),0,0.74,0); put(T,0.6,0.3,0.34,bm2,0,0.57,0); }
  if(L.bottom==='lkilt'){ put(T,0.56,0.08,0.3,cm(shadeHex(L.bottomC,0.7)),0,0.74,0); put(T,0.6,0.34,0.34,bm2,0,0.55,0); for(let i=0;i<5;i++){ put(T,0.04,0.32,0.36,cm(shadeHex(L.bottomC,0.6)),-0.24+i*0.12,0.55,0); put(T,0.05,0.05,0.02,cm('#c0c8d0'),-0.24+i*0.12,0.66,-0.176); } } // a studded leather kilt
  if(gown){ const lt=cm(shadeHex(L.bottomC,0.82)); put(T,0.54,0.1,0.3,gd0,0,0.8,0); put(T,0.545,0.03,0.305,cm('#1fb8b0'),0,0.8,0); put(T,0.56,0.42,0.34,bm2,0,0.54,0); for(let i=0;i<5;i++)if(i!==2)put(T,0.014,0.4,0.35,lt,-0.2+i*0.1,0.54,0); put(T,0.13,0.46,0.02,cm('#2458c8'),0,0.55,-0.182); for(let i=0;i<4;i++)put(T,0.134,0.03,0.024,gd0,0,0.7-i*0.11,-0.183); put(T,0.1,0.1,0.03,gd0,0,0.8,-0.158); put(T,0.05,0.05,0.02,cm('#d8302a'),0,0.8,-0.178); } // white linen in fine pleats, a gold belt and a lapis sash
  else if(dress){ put(T,0.54,0.12,0.3,bm2,0,0.74,0); put(T,0.64,0.4,0.38,bm2,0,0.5,0); put(T,0.66,0.05,0.4,cm(shadeHex(L.bottomC,1.5)),0,0.31,0); }
  // armour: looks only
  const arm=k=>{ const a=ARMOR[L[k]]; return a?[cm(a[0],a[2]),cm(a[1],a[2])]:null; };
  let a=arm('helm'); if(a){ put(Hd,0.53,0.08,0.53,a[0],0,0.5,0); put(Hd,0.53,0.36,0.05,a[0],0,0.31,0.256); for(const sx of [-1,1])put(Hd,0.05,0.36,0.53,a[0],sx*0.256,0.31,0); put(Hd,0.53,0.06,0.05,a[1],0,0.44,-0.256); }
  a=arm('chest'); if(a){ put(T,0.56,0.62,0.32,a[0],0,1.12,0); put(T,0.58,0.06,0.34,a[1],0,0.8,0); put(T,0.2,0.2,0.02,a[1],0,1.16,-0.165); for(const A of [R.armL,R.armR])put(A,0.28,0.16,0.28,a[0],0,-0.05); }
  a=arm('legs'); if(a)for(const G of [R.legL,R.legR]){ put(G,0.28,0.4,0.28,a[0],0,-0.2); put(G,0.29,0.06,0.29,a[1],0,-0.38); }
  a=arm('boots'); if(a)for(const G of [R.legL,R.legR]){ put(G,0.29,0.24,0.31,a[0],0,-0.61,-0.01); put(G,0.3,0.05,0.32,a[1],0,-0.5,-0.01); }
  // cape: hangs from the shoulders and flaps out behind when you run
  if(L.cape!=='none'){ const cz=L.back==='jetpack'?0.45:L.back==='backpack'?0.34:L.chest!=='none'?0.18:0.155, pv=new THREE.Group(); pv.position.set(0,1.44,cz); T.userData.d.add(pv); const inner=cm(shadeHex(L.capeC,0.7)); // it hangs outside armour and packs
    const cp=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.98,0.03),[inner,inner,inner,inner,symTex(L),inner]); cp.position.y=-0.49; pv.add(cp); R.cape=pv;
    put(T,0.54,0.06,0.06,inner,0,1.44,cz); }
  // hats
  const hk=cm(L.hatC), hkD=cm(shadeHex(L.hatC,0.7)), hkL=cm(shadeHex(L.hatC,1.6)), gold=cm('#f2c230','#3a2800');
  if(L.hat==='cap'){ put(Hd,0.5,0.14,0.5,hk,0,hatY+0.06,0); put(Hd,0.46,0.03,0.22,hkD,0,hatY,-0.34); }
  else if(L.hat==='pirate')pirateHat(Hd,L,hatY); // a tricorn: a tall front with a symbol, sides sweeping back, and a band knotted at the side
  else if(L.hat==='beanie'){ put(Hd,0.5,0.2,0.5,hk,0,hatY+0.07,0); put(Hd,0.52,0.06,0.52,hkD,0,hatY-0.02,0); put(Hd,0.12,0.12,0.12,hkL,0,hatY+0.23,0); }
  else if(L.hat==='tophat'){ put(Hd,0.64,0.03,0.64,hk,0,hatY+0.01,0); put(Hd,0.4,0.42,0.4,hk,0,hatY+0.23,0); put(Hd,0.41,0.06,0.41,hkL,0,hatY+0.06,0); }
  else if(L.hat==='crown'){ const y=hatY+0.06; put(Hd,0.5,0.12,0.04,gold,0,y,-0.23); put(Hd,0.5,0.12,0.04,gold,0,y,0.23); for(const sx of [-1,1])put(Hd,0.04,0.12,0.5,gold,sx*0.23,y,0);
    for(const [x,z] of [[-0.21,-0.23],[0,-0.23],[0.21,-0.23],[-0.21,0.23],[0.21,0.23],[-0.23,0],[0.23,0]])put(Hd,0.06,0.08,0.06,gold,x,y+0.1,z); put(Hd,0.08,0.06,0.02,hk,0,y,-0.252); }
  else if(L.hat==='wizard'){ put(Hd,0.66,0.03,0.66,hk,0,hatY+0.01,0); const c=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.72,4),hk); c.position.set(0,hatY+0.38,0.03); c.rotation.set(-0.12,Math.PI/4,0); Hd.userData.d.add(c); put(Hd,0.08,0.08,0.02,gold,0.08,hatY+0.2,-0.2); }
  else if(L.hat==='cowboy'){ put(Hd,0.8,0.03,0.8,hk,0,hatY+0.01,0); put(Hd,0.44,0.22,0.44,hk,0,hatY+0.12,0); put(Hd,0.45,0.05,0.45,hkD,0,hatY+0.05,0); for(const sx of [-1,1])put(Hd,0.08,0.05,0.8,hk,sx*0.37,hatY+0.05,0); }
  else if(L.hat==='santa'){ const fur=cm('#f8f8f4'), q=Math.sign(R.armR.position.x)||1; put(Hd,0.54,0.12,0.54,fur,0,hatY+0.01,0); put(Hd,0.46,0.12,0.46,hk,0,hatY+0.12,0); put(Hd,0.38,0.11,0.38,hk,q*0.03,hatY+0.23,0.01); put(Hd,0.3,0.1,0.3,hk,q*0.08,hatY+0.33,0.02); put(Hd,0.26,0.1,0.2,hk,q*0.17,hatY+0.39,0.03); put(Hd,0.13,0.26,0.15,hk,q*0.31,hatY+0.29,0.03); put(Hd,0.15,0.15,0.15,fur,q*0.33,hatY+0.1,0.03); } // the tip flops over to the right hand's side, away from Lucy
  else if(L.hat==='cobra'){ const tq=cm('#1fb8b0'); put(Hd,0.57,0.075,0.57,gold,0,hatY-0.02,0.01); for(let i=0;i<5;i++)put(Hd,0.04,0.04,0.02,i%2?tq:hk,(i-2)*0.115,hatY-0.02,-0.282); for(const sx of [-1,1]){ put(Hd,0.03,0.12,0.4,gold,sx*0.292,hatY-0.1,0.04); put(Hd,0.032,0.1,0.26,tq,sx*0.293,hatY-0.17,0.07); put(Hd,0.034,0.09,0.14,gold,sx*0.293,hatY-0.25,0.1); put(Hd,0.03,0.16,0.03,gold,sx*0.31,hatY-0.2,-0.17); put(Hd,0.036,0.045,0.036,hk,sx*0.31,hatY-0.29,-0.17); } // gold wings down the sides, and hanging beads
    put(Hd,0.42,0.09,0.42,gold,0,hatY+0.05,0.02); put(Hd,0.07,0.16,0.05,gold,0,hatY+0.09,-0.3); put(Hd,0.15,0.13,0.035,gold,0,hatY+0.19,-0.3); put(Hd,0.07,0.09,0.02,hk,0,hatY+0.18,-0.322); put(Hd,0.075,0.07,0.12,gold,0,hatY+0.275,-0.325); for(const sx of [-1,1])put(Hd,0.02,0.02,0.02,cm('#ff3a3a','#a01010'),sx*0.03,hatY+0.285,-0.382); } // the cobra rears up in front
  else if(L.hat==='nemes'){ const bl=hk; put(Hd,0.52,0.1,0.52,gold,0,hatY+0.02,0.01); put(Hd,0.46,0.07,0.44,bl,0,hatY+0.09,0.03); for(const sx of [-1,1])for(let i=0;i<7;i++){ const w=0.07+i*0.022; put(Hd,w,0.085,0.3,i%2?bl:gold,sx*(0.23+w/2),hatY-0.06-i*0.085,0.1); } for(let i=0;i<8;i++)put(Hd,0.5,0.085,0.08,i%2?bl:gold,0,hatY-0.06-i*0.085,0.27); for(const sx of [-1,1])for(let i=0;i<3;i++)put(Hd,0.13,0.07,0.05,i%2?gold:bl,sx*0.22,-0.05-i*0.07,-0.17); put(Hd,0.06,0.14,0.05,gold,0,hatY+0.09,-0.27); put(Hd,0.11,0.08,0.05,cm('#1fb8b0'),0,hatY+0.18,-0.285); }
  else if(L.hat==='pillbox'){ put(Hd,0.34,0.1,0.32,hk,0,hatY+0.085,0.0); put(Hd,0.355,0.03,0.335,hkD,0,hatY+0.05,0.0); put(Hd,0.12,0.07,0.03,hkL,0.09,hatY+0.09,-0.172); put(Hd,0.035,0.05,0.036,hkD,0.09,hatY+0.09,-0.174); }
  else if(L.hat==='headband'){ put(Hd,0.48,0.06,0.48,hk,0,0.37,0); put(Hd,0.06,0.16,0.04,hk,0.06,0.3,0.26); }
  // glasses sit just in front of the eyes
  const gz=-0.238, ey=0.2, blk=cm('#18181c');
  if(L.glasses==='round')for(const sx of [-1,1]){ const cx=sx*0.115; put(Hd,0.15,0.02,0.02,blk,cx,ey+0.06,gz); put(Hd,0.15,0.02,0.02,blk,cx,ey-0.06,gz); put(Hd,0.02,0.12,0.02,blk,cx-0.065,ey,gz); put(Hd,0.02,0.12,0.02,blk,cx+0.065,ey,gz); if(sx>0)put(Hd,0.1,0.02,0.02,blk,0,ey+0.03,gz); }
  else if(L.glasses==='shades'){ for(const sx of [-1,1])put(Hd,0.16,0.09,0.02,blk,sx*0.115,ey,gz); put(Hd,0.46,0.025,0.02,blk,0,ey+0.04,gz); }
  else if(L.glasses==='goggles'){ put(Hd,0.48,0.07,0.48,cm('#5e3a1e'),0,ey,0); for(const sx of [-1,1]){ put(Hd,0.15,0.14,0.05,cm('#9aa0a8'),sx*0.115,ey,gz-0.01); put(Hd,0.11,0.1,0.02,cm('#7fe3ff','#0a3a4a'),sx*0.115,ey,gz-0.035); } }
  else if(L.glasses==='wire'){ const wr=cm('#8a7a5a'); for(const sx of [-1,1]){ const cx=sx*0.115; put(Hd,0.15,0.012,0.014,wr,cx,ey+0.058,gz); put(Hd,0.15,0.012,0.014,wr,cx,ey-0.058,gz); put(Hd,0.012,0.116,0.014,wr,cx-0.069,ey,gz); put(Hd,0.012,0.116,0.014,wr,cx+0.069,ey,gz); } put(Hd,0.092,0.012,0.014,wr,0,ey+0.02,gz); }
  else if(L.glasses==='kohl')for(const sx of [-1,1]){ put(Hd,0.15,0.022,0.012,cm('#1fb8b0'),sx*0.118,ey+0.062,gz); put(Hd,0.17,0.024,0.014,blk,sx*0.125,ey+0.039,gz); put(Hd,0.13,0.016,0.012,blk,sx*0.115,ey-0.037,gz); const w=put(Hd,0.055,0.02,0.012,blk,sx*0.21,ey+0.012,gz); w.rotation.z=sx*0.35; }
  else if(L.glasses==='party'){ for(const sx of [-1,1]){ const s=put(Hd,0.13,0.13,0.02,cm('#ff4fb0','#3a0020'),sx*0.115,ey,gz); s.rotation.z=Math.PI/4; } put(Hd,0.06,0.02,0.02,gold,0,ey,gz); }
  // on the back
  const bk=cm(L.backC), bkD=cm(shadeHex(L.backC,0.7));
  if(L.back==='backpack'){ put(T,0.42,0.46,0.18,bk,0,1.1,0.22); put(T,0.3,0.16,0.04,bkD,0,0.98,0.32); for(const sx of [-1,1])put(T,0.06,0.5,0.02,bkD,sx*0.15,1.12,-0.135); }
  else if(L.back==='wings'||L.back==='dragon'){ const angel=L.back==='wings', wm=angel?cm('#fbfbf6'):bk, wd=angel?cm('#e4e2da'):bkD;
    for(const sx of [-1,1]){ const w=new THREE.Group(); w.position.set(sx*0.12,1.3,0.16); T.userData.d.add(w); w.userData.sx=sx;
      if(angel){ for(const [x,y,l] of [[0.22,0,0.5],[0.36,-0.12,0.42],[0.46,-0.26,0.32]]){ const f=box(l,0.12,0.04,x>0.3?wd:wm); f.position.set(sx*x,y,0.06); f.rotation.z=sx*-0.5; w.add(f); } }
      else { const bone=box(0.62,0.05,0.05,wd); bone.position.set(sx*0.3,0.12,0.06); bone.rotation.z=sx*0.35; w.add(bone);
        const mem=box(0.56,0.42,0.02,wm); mem.position.set(sx*0.3,-0.12,0.06); mem.rotation.z=sx*0.35; w.add(mem); }
      R.wings.push(w); } }
  else if(L.back==='jetpack'){ put(T,0.46,0.5,0.2,cm('#9aa0a8'),0,1.1,0.23); for(const sx of [-1,1]){ put(T,0.14,0.5,0.14,cm('#5a5f68'),sx*0.14,1.08,0.36); put(T,0.16,0.06,0.16,bk,sx*0.14,1.36,0.36); } }
  else if(L.back==='quiver'){ const q=put(T,0.15,0.52,0.15,bk,0.08,1.15,0.2); q.rotation.z=0.45; for(const dx of [-0.03,0.04]){ const f=put(T,0.04,0.12,0.04,cm('#f4f4f0'),0.2+dx,1.46,0.2); f.rotation.z=0.45; } }
  return R; }
// a little life for capes and wings; spd is how fast the character is moving
// Everything on a joint that never moves by itself becomes one mesh (one more for each glow color), so a jeweled outfit costs a phone no more than a T-shirt
const rigMats={}; function rigBake(R){ for(const k of ['legL','legR','armL','armR','torso','head']){ const d=R[k].userData.d, by=new Map(); for(const o of d.children){ const m=o.material; if(!o.isMesh||o===R.mouth||o===R.faceP||Array.isArray(m)||!m.isMeshLambertMaterial||m.map||m.transparent||m.side!==THREE.FrontSide||o.children.length||!o.geometry.index)continue; const e=m.emissive.getHexString(); if(!by.has(e))by.set(e,[]); by.get(e).push(o); }
  for(const [e,L] of by){ if(L.length<2)continue; const p=[],n=[],c=[],ix=[]; for(const o of L){ o.updateMatrix(); const g=o.geometry.applyMatrix4(o.matrix), P=g.attributes.position, N=g.attributes.normal, K=o.material.color, at=p.length/3; for(let i=0;i<P.count;i++){ p.push(P.getX(i),P.getY(i),P.getZ(i)); n.push(N.getX(i),N.getY(i),N.getZ(i)); c.push(K.r,K.g,K.b); } for(let i=0;i<g.index.count;i++)ix.push(at+g.index.getX(i)); g.dispose(); d.remove(o); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); d.add(new THREE.Mesh(g,rigMats[e]||(rigMats[e]=new THREE.MeshLambertMaterial({vertexColors:true,emissive:new THREE.Color('#'+e)})))); } } }
function animRig(R,dt,spd){ R.t+=dt; if(R.cape){ const want=0.06+Math.min(1.0,spd*0.16)+Math.sin(R.t*(3+spd))*0.04*(1+spd*0.3); R.cape.rotation.x+=(-want-R.cape.rotation.x)*Math.min(1,dt*6); }
  for(const w of R.wings)w.rotation.y=w.userData.sx*(0.35+Math.sin(R.t*(spd>3?7:2))*(spd>3?0.35:0.12)); }
const FACE_C=new Map(); // expressions: 'shock','grin','angry','scared','happy','smile','determined'
function faceExpr(k,L){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'), S=L.skin, dk='#2a1210', px=(a,b,w,h,col)=>{ x.fillStyle=col; x.fillRect(a,b,w||1,h||1); };
  px(1,3,6,5,S); const eye=(a,b,wide)=>{ if(wide){ px(a,b,2,2,'#fff'); px(a===1?2:5,b+1,1,1,L.eyes); } else { px(a,b,2,1,'#fff'); px(a===1?2:5,b,1,1,L.eyes); } };
  if(k==='shock'){ eye(1,3,1); eye(5,3,1); px(3,5,2,2,dk); }
  else if(k==='grin'){ eye(1,4); eye(5,4); px(2,6,4,1,dk); px(1,5,1,1,dk); px(6,5,1,1,dk); px(3,6,2,1,'#fff'); }
  else if(k==='angry'){ eye(1,4); eye(5,4); px(1,3,1,1,dk); px(2,3,1,1,shadeHex(L.hairC||'#3b2a1a',0.7)); px(6,3,1,1,dk); px(5,3,1,1,shadeHex(L.hairC||'#3b2a1a',0.7)); px(2,6,4,1,dk); px(1,7,1,1,dk); px(6,7,1,1,dk); }
  else if(k==='scared'){ eye(1,3,1); eye(5,3,1); px(2,6,1,1,dk); px(3,7,1,1,dk); px(4,6,1,1,dk); px(5,7,1,1,dk); }
  else if(k==='smile'){ px(1,4,2,1,'#fff'); px(5,4,2,1,'#fff'); px(2,4,1,1,L.eyes); px(5,4,1,1,L.eyes); px(3,6,2,1,'#8a3a34'); px(2,5,1,1,shadeHex(L.skin,0.66)); px(5,5,1,1,shadeHex(L.skin,0.66)); }
  else if(k==='happy'){ px(1,4,2,1,dk); px(5,4,2,1,dk); px(2,6,4,1,dk); px(1,5,1,1,dk); px(6,5,1,1,dk); }
  else if(k==='roll'){ px(1,3,2,2,'#fff'); px(5,3,2,2,'#fff'); px(2,3,1,1,L.eyes); px(6,3,1,1,L.eyes); px(3,6,3,1,dk); }
  else if(k==='sad'){ eye(1,4); eye(5,4); px(2,3,1,1,dk); px(5,3,1,1,dk); px(3,6,2,1,dk); px(2,7,1,1,dk); px(5,7,1,1,dk); px(1,5,1,2,'#6ac8ff'); }
  else if(k==='determined'){ px(1,3,2,1,dk); px(5,3,2,1,dk); eye(1,4); eye(5,4); px(3,6,2,1,shadeHex(S,0.55)); }
  const t=new THREE.CanvasTexture(c); t.magFilter=t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; return t; }
function setFace(R,k){ if(!R||!R.faceP||R.faceK===(k||''))return; R.faceK=k||''; if(!k){ R.faceP.visible=false; return; }
  const L=R.faceL, key=k+L.skin+L.eyes+L.hairC; let t=FACE_C.get(key); if(!t){ t=faceExpr(k,L); FACE_C.set(key,t); } R.faceP.material.map=t; R.faceP.material.needsUpdate=true; R.faceP.visible=true; }
function setMouth(R,o){ if(!R||!R.mouth)return; R.mouth.visible=o>0.06; R.mouth.scale.y=Math.max(0.05,o); R.mouth.position.y=0.125-0.055*o; }
