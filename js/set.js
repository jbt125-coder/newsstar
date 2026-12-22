// The 3D news set. The camera looks from +z toward the anchor (at the middle, behind the desk); the big screen is up behind him.
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(42,9/16,0.1,80);
let renderer=null, SET=null;
const FONT='"Avenir Next Condensed","Roboto Condensed","Arial Narrow",Impact,"Arial Black",sans-serif';
const v3=(x,y,z)=>new THREE.Vector3(x,y,z), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=u=>{ u=clamp(u,0,1); return u*u*(3-2*u); }, back=u=>{ u=clamp(u,0,1)-1; return 1+2.4*u*u*u+1.4*u*u; };
function cvTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.generateMipmaps=false; t.minFilter=THREE.LinearFilter; return t; }
function put(par,w,h,d,m,x,y,z,ry){ const b=box(w,h,d,m); b.position.set(x,y,z); if(ry)b.rotation.y=ry; par.add(b); return b; }
const glow=c=>new THREE.MeshBasicMaterial({color:c});
function fitText(x,text,maxW,size,min,weight){ let s=size; do{ x.font=(weight||900)+' '+s+'px '+FONT; if(x.measureText(text).width<=maxW)break; s-=2; }while(s>min); return s; }
function wrapText(x,text,maxW){ const L=[]; let cur=''; for(const w of text.split(' ')){ const t=cur?cur+' '+w:w; if(cur&&x.measureText(t).width>maxW){ L.push(cur); cur=w; } else cur=t; } if(cur)L.push(cur); return L; }
function wrapFit(x,text,maxW,maxL,size,min){ let s=size,L; for(;;){ x.font='900 '+s+'px '+FONT; L=wrapText(x,text,maxW); if((L.length<=maxL&&L.every(l=>x.measureText(l).width<=maxW))||s<=min)break; s-=3; } return {L:L.slice(0,maxL),s}; }

// ---- pictures: a photo keeps its shape, with a blurred copy filling the rest
const ICONS=[[/zelda|nintendo|switch|mario/i,'🎮'],[/bond|007|spy/i,'🕵️'],[/movie|film|hollywood|series|tv/i,'🎬'],[/sale|discount|deal|price/i,'🏷️'],[/shut|ending|cancel|layoff|clos/i,'💔'],[/xbox|playstation|console|steam/i,'🕹️'],[/award|win|record/i,'🏆'],[/update|patch|dlc/i,'🛠️'],[/tournament|esports/i,'⚔️']];
function cover(x,im,w,h,z){ const k=Math.max(w/im.width,h/im.height)*(z||1), a=im.width*k, b=im.height*k; x.drawImage(im,(w-a)/2,(h-b)/2,a,b); }
function drawPhoto(x,im,w,h){ const r=im.width/im.height, R=w/h; if(r/R>0.8&&r/R<1.25){ cover(x,im,w,h); return; } // close enough: fill the frame
  const s=document.createElement('canvas'); s.width=24; s.height=Math.max(8,Math.round(24*h/w)); cover(s.getContext('2d'),im,s.width,s.height); x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(s,0,0,w,h); x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,0,w,h); // a tiny copy stretched out is a cheap blur (Safari has no canvas filter)
  const k=Math.min(w/im.width,h/im.height), a=im.width*k, b=im.height*k; x.drawImage(im,(w-a)/2,(h-b)/2,a,b); }
function drawGraphic(x,w,h,P,head,mood){ const bad=mood==='bad', g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,bad?'#1a2a4a':P.a); g.addColorStop(1,P.c); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.save(); x.globalAlpha=0.16; x.fillStyle=P.b; for(let i=-2;i<9;i++){ x.beginPath(); x.moveTo(i*w/6,h); x.lineTo(i*w/6+w/12,h); x.lineTo(i*w/6+w/12+h*0.5,0); x.lineTo(i*w/6+h*0.5,0); x.fill(); } x.restore();
  if(!head)return; const ic=(ICONS.find(k=>k[0].test(head))||[0,'📰'])[1]; x.textAlign='center'; x.textBaseline='middle'; x.font=Math.round(h*0.27)+'px sans-serif'; x.fillText(ic,w/2,h*0.25);
  const f=wrapFit(x,head.toUpperCase(),w*0.88,3,Math.round(h*0.2),24), lh=f.s*1.02; x.fillStyle='#fff'; f.L.forEach((l,i)=>x.fillText(l,w/2,h*0.66+(i-(f.L.length-1)/2)*lh)); x.fillStyle=P.b; x.fillRect(w*0.3,h*0.92,w*0.4,h*0.025); }

// ---- backdrops
function seedDots(r,n,fn){ for(let i=0;i<n;i++)fn(r(),r(),r(),i); }
const DROP={
  skyline(g,P,r){ const t=cvTex(1024,768,(x,w,h)=>{ const s=x.createLinearGradient(0,0,0,h); s.addColorStop(0,P.c); s.addColorStop(1,P.a); x.fillStyle=s; x.fillRect(0,0,w,h); x.fillStyle='#fff'; seedDots(r,70,(a,b,c)=>x.fillRect(a*w,b*h*0.5,2+c*2,2+c*2));
      for(let k=0;k<2;k++){ let X=-20; while(X<w){ const bw=50+r()*70, bh=h*(k?0.2+r()*0.36:0.35+r()*0.4); x.fillStyle=shadeHex(P.c,k?0.7:1.12); x.fillRect(X,h-bh,bw,bh); x.fillStyle=r()<0.5?'#ffe08a':P.b; for(let yy=h-bh+12;yy<h-8;yy+=18)for(let xx=X+8;xx<X+bw-10;xx+=15)if(r()<0.4)x.fillRect(xx,yy,8,9); X+=bw+4; } } });
    const p=new THREE.Mesh(new THREE.PlaneGeometry(13,9.75),new THREE.MeshBasicMaterial({map:t})); p.position.set(0,3.6,-5); g.add(p); const m=lm(shadeHex(P.c,1.15)); for(let x=-5;x<=5;x+=2)put(g,0.12,9,0.12,m,x,4,-3.4); for(const y of [0.6,5.6])put(g,13,0.14,0.14,m,0,y,-3.4); },
  arcade(g,P,r){ put(g,13,10,0.2,lm(shadeHex(P.c,1.08)),0,4,-3.6); const cols=[P.a,P.b,P.d,'#ff3ad8']; for(let i=0;i<11;i++){ const b=put(g,0.07,1+r()*3.4,0.07,glow(cols[i%4]),-5+i,1.6+r()*4.4,-3.4); if(r()<0.4)b.rotation.z=Math.PI/2; }
    for(const [x,z] of [[-2.1,-1.9],[2.1,-1.9],[-3.3,-2.2],[3.3,-2.2]]){ const m=lm(cols[Math.floor(r()*4)]); put(g,0.9,1.9,0.8,m,x,0.95,z); const s=put(g,0.7,0.55,0.05,glow('#aef'),x,1.45,z+0.41); s.userData.blink=r()*6; g.userData.blink.push(s); put(g,0.9,0.12,0.4,lm('#18181e'),x,1.02,z+0.5); put(g,0.9,0.28,0.1,glow(P.d),x,2.0,z+0.38); } },
  cubes(g,P,r){ const cols=[P.a,shadeHex(P.a,0.7),shadeHex(P.a,1.25),shadeHex(P.c,1.2),P.b], n=22*15, im=new THREE.InstancedMesh(new THREE.BoxGeometry(0.56,0.56,0.56),new THREE.MeshLambertMaterial(),n), M=new THREE.Matrix4(); let i=0;
    for(let x=0;x<22;x++)for(let y=0;y<15;y++){ M.setPosition((x-10.5)*0.6,y*0.6+0.2,-3.7+r()*0.45); im.setMatrixAt(i,M); im.setColorAt(i++,new THREE.Color(r()<0.05?cols[4]:cols[Math.floor(r()*4)])); } g.add(im); },
  panels(g,P,r){ put(g,13,10,0.2,lm(P.c),0,4,-3.7); for(let i=-5;i<=5;i++){ put(g,0.95,8.6,0.2,lm(i%2?shadeHex(P.a,0.55):shadeHex(P.a,0.8)),i*1.12,4,-3.4+(i%2?0:0.15)); const s=put(g,0.06,8.6,0.06,glow(i%3?P.b:'#ffffff'),i*1.12+0.56,4,-3.15); g.userData.pulse.push(s); } },
  retro(g,P,r){ const t=cvTex(1024,768,(x,w,h)=>{ const s=x.createLinearGradient(0,0,0,h*0.62); s.addColorStop(0,P.c); s.addColorStop(1,P.a); x.fillStyle=s; x.fillRect(0,0,w,h); seedDots(r,60,(a,b)=>{ x.fillStyle='#fff'; x.fillRect(a*w,b*h*0.4,3,3); });
      const cy=h*0.44, R=210, q=x.createLinearGradient(0,cy-R,0,cy+R); q.addColorStop(0,'#ffe66a'); q.addColorStop(1,'#ff3a8a'); x.fillStyle=q; for(let y=-R;y<h*0.62-cy;y+=1){ if(y>0&&Math.floor(y/18)%2)continue; const k=Math.sqrt(R*R-y*y); x.fillRect(w/2-k,cy+y,k*2,1.5); }
      x.fillStyle=P.c; x.fillRect(0,h*0.62,w,h*0.38); x.strokeStyle=P.b; x.lineWidth=3; for(let i=-24;i<=24;i++){ x.beginPath(); x.moveTo(w/2+i*24,h*0.62); x.lineTo(w/2+i*150,h); x.stroke(); } for(let i=0;i<9;i++){ const y=h*0.62+h*0.38*Math.pow(i/8,2); x.beginPath(); x.moveTo(0,y); x.lineTo(w,y); x.stroke(); } });
    const p=new THREE.Mesh(new THREE.PlaneGeometry(13,9.75),new THREE.MeshBasicMaterial({map:t})); p.position.set(0,3.6,-4.4); g.add(p); },
  map(g,P,r){ const B=[[4,3,9,6],[6,8,4,4],[9,12,4,7],[19,3,6,4],[19,8,7,8],[25,3,13,7],[30,9,4,3],[34,14,5,3],[14,1,3,3]], t=cvTex(1024,768,(x,w,h)=>{ x.fillStyle=P.c; x.fillRect(0,0,w,h); const s=w/44; for(let i=0;i<44;i++)for(let j=0;j<33;j++){ const on=B.some(b=>i>=b[0]&&i<b[0]+b[2]&&j-6>=b[1]&&j-6<b[1]+b[3])&&r()<0.9; x.fillStyle=on?(r()<0.1?P.b:shadeHex(P.a,1.2)):shadeHex(P.c,1.14); x.fillRect(i*s+3,j*s+3,s-6,s-6); } }); // blocky continents
    const p=new THREE.Mesh(new THREE.PlaneGeometry(13,9.75),new THREE.MeshBasicMaterial({map:t})); p.position.set(0,3.6,-3.6); g.add(p); } };
// ---- desks (the top is at 0.95)
function deskFront(P,name){ return cvTex(1024,300,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,shadeHex(P.a,0.6)); g.addColorStop(0.5,P.a); g.addColorStop(1,shadeHex(P.a,0.6)); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle=P.b; x.fillRect(0,h-26,w,12); x.textAlign='center'; x.textBaseline='middle'; const s=fitText(x,name.toUpperCase(),w*0.86,150,40); x.lineJoin='round'; x.lineWidth=s*0.14; x.strokeStyle='rgba(0,0,0,.45)'; x.strokeText(name.toUpperCase(),w/2,h*0.45); x.fillStyle='#fff'; x.fillText(name.toUpperCase(),w/2,h*0.45); }); }
const DESK={
  curve(g,P,fr){ const m=lm(shadeHex(P.a,0.75)), top=lm('#e8ecf2'); for(const s of [-1,1]){ put(g,0.9,0.85,0.5,m,s*1.38,0.43,0.52,s*0.5); put(g,1.0,0.07,0.68,top,s*1.36,0.915,0.5,s*0.5); put(g,0.92,0.05,0.02,glow(P.b),s*1.5,0.16,0.75,s*0.5); } fr(2.0,0.6,0.84); put(g,2.1,0.85,0.5,m,0,0.43,0.58); put(g,2.2,0.07,0.72,top,0,0.92,0.6); },
  slab(g,P,fr){ put(g,2.9,0.85,0.55,lm('#20242c'),0,0.43,0.58); put(g,3.1,0.08,0.75,lm(shadeHex(P.a,1.1)),0,0.92,0.6); fr(2.2,0.64,0.865); for(const s of [-1,1])put(g,0.08,0.85,0.58,glow(P.b),s*1.3,0.43,0.59); },
  crate(g,P,fr,r){ const c=['#9a6a3a','#8a5a2e','#a87844','#7a7a80']; for(let i=0;i<7;i++)for(let j=0;j<2;j++)put(g,0.43,0.42,0.5,lm(c[Math.floor(r()*4)]),(i-3)*0.44,0.22+j*0.43,0.56); put(g,3.2,0.09,0.72,lm('#6b4a2a'),0,0.92,0.58); fr(2.0,0.58,0.83); },
  glass(g,P,fr){ const m=new THREE.MeshLambertMaterial({color:P.b,transparent:true,opacity:0.35}); put(g,2.8,0.06,0.75,m,0,0.93,0.6); for(const s of [-1,1])put(g,0.1,0.9,0.6,lm('#d8dce4'),s*1.2,0.45,0.55); fr(2.1,0.62,0.8); put(g,2.2,0.7,0.06,lm('#181c24'),0,0.45,0.74); } };

// ---- the anchor
function anchorLook(ep){ const L=cleanLook(ep.look||look); if(ep.outfit==='mine')return L; const s=SUITS[ep.style.suit]; return Object.assign(L,{top:'jacket',topC:s[0],bottom:'pants',bottomC:shadeHex(s[0],0.8),helm:'none',chest:'none',legs:'none',boots:'none',cape:'none',hat:'none',back:'none',neck:'none',belt:'none',shoes:'shoes',shoeC:'#1a1a1e'}); }
function buildAnchor(ep){ const g=new THREE.Group(); g.scale.setScalar(0.94); g.rotation.y=Math.PI; const R=makeRig(g), L=anchorLook(ep); dressRig(R,L); const T=R.torso.userData.d;
  if(ep.outfit!=='mine'){ const t=cm(SUITS[ep.style.suit][1]); put(T,0.09,0.09,0.03,t,0,1.36,-0.15); put(T,0.075,0.5,0.02,t,0,1.08,-0.15); put(T,0.11,0.05,0.02,cm('#ffffff'),-0.17,1.24,-0.137); }
  R.lids=[-1,1].map(s=>{ const b=put(R.head.userData.d,0.12,0.06,0.008,cm(shadeHex(L.skin,0.9)),s*0.115,0.2,-0.2345); b.visible=false; return b; }); return {g,R}; }

// ---- the little surprises
function mkLucy(){ const g=new THREE.Group(), W=cm('#f2f0ea'), G=cm('#9a9aa2'), K=cm('#2e2e34'); put(g,0.34,0.32,0.72,W,0,0.5,0); put(g,0.2,0.05,0.3,G,0.05,0.67,0.08); const h=new THREE.Group(); h.position.set(0,0.72,-0.42); g.add(h); put(h,0.32,0.3,0.28,W,0,0.05,0); put(h,0.16,0.13,0.14,W,0,-0.02,-0.2); put(h,0.08,0.06,0.03,K,0,0.03,-0.28); for(const s of [-1,1]){ put(h,0.06,0.2,0.16,G,s*0.19,0.04,0.02); put(h,0.045,0.05,0.01,K,s*0.08,0.1,-0.145); } put(h,0.07,0.09,0.02,cm('#ff8a9a'),0,-0.11,-0.24);
  g.userData.legs=[[-0.11,-0.26],[0.11,-0.26],[-0.11,0.26],[0.11,0.26]].map(([x,z])=>{ const p=new THREE.Group(); p.position.set(x,0.36,z); g.add(p); put(p,0.11,0.36,0.11,W,0,-0.18,0); return p; }); const t=new THREE.Group(); t.position.set(0,0.6,0.36); g.add(t); const tb=put(t,0.1,0.1,0.38,W,0,0.1,0.14); tb.rotation.x=-0.6; g.userData.tail=t; g.userData.head=h; return g; }
function mkSlime(){ const g=new THREE.Group(), m=new THREE.MeshLambertMaterial({color:'#8a4af0',transparent:true,opacity:0.85}); put(g,0.8,0.7,0.8,m,0,0.35,0); put(g,0.4,0.35,0.4,cm('#5a1ac0'),0,0.32,0); for(const s of [-1,1]){ put(g,0.16,0.2,0.03,cm('#ffffff','#555555'),s*0.18,0.45,0.41); put(g,0.08,0.1,0.03,cm('#101018'),s*0.16,0.44,0.43); } put(g,0.3,0.05,0.03,cm('#2a0a4a'),0,0.22,0.41); return g; }
function mkBoom(){ const g=new THREE.Group(); put(g,3.4,0.05,0.05,lm('#2a2a30'),1.7,0.12,0); const m=put(g,0.62,0.2,0.2,lm('#7a7a82'),-0.2,0,0); g.userData.m=m; for(let i=0;i<9;i++)put(g,0.05,0.05,0.24,lm('#9a9aa2'),-0.45+i*0.065,(i%3-1)*0.07,0); return g; }
function mkUfo(P){ const g=new THREE.Group(); put(g,1.0,0.12,1.0,lm('#b8c0cc'),0,0,0); put(g,0.7,0.12,0.7,lm('#8a92a0'),0,-0.1,0); put(g,0.42,0.26,0.42,new THREE.MeshLambertMaterial({color:'#8affea',transparent:true,opacity:0.6}),0,0.18,0); put(g,0.16,0.2,0.16,cm('#5ad84a'),0,0.16,0); for(const s of [-1,1])put(g,0.05,0.06,0.02,cm('#101010'),s*0.045,0.2,0.085); g.userData.l=[]; for(let i=0;i<8;i++){ const a=i*Math.PI/4; g.userData.l.push(put(g,0.1,0.06,0.1,glow(i%2?P.b:P.d),Math.cos(a)*0.5,-0.02,Math.sin(a)*0.5)); } return g; }
function mkChicken(){ const g=new THREE.Group(), W=cm('#fafaf4'); put(g,0.3,0.28,0.36,W,0,0.2,0); put(g,0.2,0.3,0.2,W,0,0.46,0.1); put(g,0.1,0.07,0.12,cm('#ffb020'),0,0.46,0.25); put(g,0.05,0.1,0.14,cm('#e02020'),0,0.65,0.1); put(g,0.06,0.09,0.04,cm('#e02020'),0,0.37,0.22); for(const s of [-1,1]){ put(g,0.02,0.05,0.05,cm('#101010'),s*0.105,0.52,0.14); put(g,0.04,0.18,0.26,cm('#e8e8e0'),s*0.17,0.22,-0.02); } return g; }

function killTree(g){ g.traverse(o=>{ if(o.geometry)o.geometry.dispose(); }); }
const SW=3.3, SH=2.3, SY=3.36; // the big screen
function buildSet(ep){ if(SET){ scene.remove(SET.root); killTree(SET.root); SET.tex.forEach(t=>t.dispose()); }
  const st=ep.style, P=PALS[st.pal], r=mulberry32(st.seed), root=new THREE.Group(); scene.add(root); scene.background=new THREE.Color(P.c); root.userData={blink:[],pulse:[]};
  const S=SET={root,P,tex:[],ep};
  S.amb=new THREE.AmbientLight('#ffffff',0.62); S.key=new THREE.DirectionalLight('#fff4e4',0.62); S.key.position.set(2.5,5,6); S.rimA=new THREE.PointLight(P.a,0.8,9); S.rimA.position.set(-2.6,3,1); S.rimB=new THREE.PointLight(P.b,0.55,9); S.rimB.position.set(2.8,2.4,1.4); root.add(S.amb,S.key,S.rimA,S.rimB);
  const drop=new THREE.Group(); drop.userData=root.userData; root.add(drop); DROP[st.drop](drop,P,r);
  const fl=cvTex(256,256,(x)=>{ for(let i=0;i<8;i++)for(let j=0;j<8;j++){ x.fillStyle=shadeHex(P.c,(i+j)%2?1.1:1.2); x.fillRect(i*32,j*32,32,32); } }); S.tex.push(fl); const fm=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshLambertMaterial({map:fl})); fm.rotation.x=-Math.PI/2; fm.position.z=2; root.add(fm);
  put(root,3.6,0.12,2.4,lm(shadeHex(P.a,0.5)),0,-0.05,0); put(root,3.66,0.05,2.46,glow(P.b),0,-0.04,0).scale.y=0.6;
  const ft=deskFront(P,ep.show||'News'); S.tex.push(ft); const desk=new THREE.Group(); root.add(desk); DESK[st.desk](desk,P,(w,h,z)=>{ const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:ft})); p.position.set(0,0.47,z); desk.add(p); },r);
  put(desk,0.1,0.13,0.1,cm(P.b),0.72,1.02,0.62); put(desk,0.03,0.07,0.05,cm(P.b),0.79,1.02,0.62); put(desk,0.34,0.02,0.24,cm('#ffffff'),0,0.965,0.52); put(desk,0.46,0.03,0.3,cm('#2a2e36'),-0.72,0.965,0.55); const lid=put(desk,0.46,0.28,0.02,cm('#3a3e48'),-0.72,1.09,0.69); lid.rotation.x=0.25;
  // the big screen: two sheets, so a new picture can wipe over the last one
  put(root,SW+0.24,SH+0.24,0.14,lm('#14161c'),0,SY,-2.3); S.frame=put(root,SW+0.34,SH+0.34,0.05,glow(P.b),0,SY,-2.36); const pl=z=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),new THREE.MeshBasicMaterial({color:'#ffffff'})); m.position.set(0,SY,z); root.add(m); return m; }; S.scr=[pl(-2.22),pl(-2.21)];
  // pictures that come into the set: on cables, as a hologram, or as a flipping card
  const im=()=>new THREE.MeshBasicMaterial({color:'#ffffff'}), IW=1.72, IH=1.2;
  S.cab=new THREE.Group(); put(S.cab,IW+0.14,IH+0.14,0.07,lm('#d8b060'),0,0,-0.05); S.cab.userData.p=new THREE.Mesh(new THREE.PlaneGeometry(IW,IH),im()); S.cab.add(S.cab.userData.p); for(const s of [-1,1])put(S.cab,0.025,5,0.025,lm('#aab0ba'),s*0.7,3.1,-0.05); root.add(S.cab);
  S.card=new THREE.Group(); put(S.card,IW+0.14,IH+0.14,0.05,glow(P.b),0,0,0); S.card.userData.p=new THREE.Mesh(new THREE.PlaneGeometry(IW,IH),im()); S.card.userData.p.position.z=0.03; S.card.add(S.card.userData.p); const bk=new THREE.Mesh(new THREE.PlaneGeometry(IW,IH),glow(P.a)); bk.rotation.y=Math.PI; bk.position.z=-0.03; S.card.add(bk); root.add(S.card);
  S.holo=new THREE.Group(); { const m=im(); m.transparent=true; m.opacity=0.92; m.side=THREE.DoubleSide; S.holo.userData.p=new THREE.Mesh(new THREE.PlaneGeometry(IW,IH),m); S.holo.add(S.holo.userData.p); const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(IW+0.08,IH+0.08)),new THREE.LineBasicMaterial({color:P.b})); S.holo.add(e); const b=new THREE.Mesh(new THREE.CylinderGeometry(0.8,0.1,1.0,4,1,true),new THREE.MeshBasicMaterial({color:P.b,transparent:true,opacity:0.16,side:THREE.DoubleSide,depthWrite:false})); b.rotation.y=Math.PI/4; b.position.y=-1.1; b.scale.z=0.2; S.holo.add(b); S.scan=put(S.holo,IW,0.02,0.01,glow('#ffffff'),0,0,0.01); } root.add(S.holo);
  // graphics for parts with no photo, and for the logo
  const add=t=>{ S.tex.push(t); return t; }; S.logo=add(cvTex(1024,714,(x,w,h)=>{ const g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,P.a); g.addColorStop(1,P.c); x.fillStyle=g; x.fillRect(0,0,w,h); const words=(ep.show||'News').toUpperCase(), f=wrapFit(x,words,w*0.9,3,230,40); x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; f.L.forEach((l,i)=>{ const y=h*0.47+(i-(f.L.length-1)/2)*f.s*0.98; x.lineWidth=16; x.strokeStyle=P.c; x.strokeText(l,w/2,y); x.fillStyle=i===1?P.d:'#fff'; x.fillText(l,w/2,y); }); x.fillStyle=P.b; x.fillRect(w*0.1,h*0.9,w*0.8,14); }));
  S.plain=add(cvTex(1024,714,(x,w,h)=>drawGraphic(x,w,h,P,'','news')));
  S.gfx=ep.segs.map(s=>s.type==='story'?{c:null,t:null,s}:null); S.pt=new Map();
  S.who=buildAnchor(ep); root.add(S.who.g); S.who.g.position.set(0,0.02,-0.08);
  S.gag=({lucy:mkLucy,slime:mkSlime,boom:mkBoom,ufo:()=>mkUfo(P),chicken:mkChicken})[st.gag](); S.gag.visible=false; root.add(S.gag);
  { const n=130, m=new THREE.InstancedMesh(new THREE.BoxGeometry(0.07,0.07,0.012),new THREE.MeshBasicMaterial(),n), c=[P.a,P.b,P.d,'#ffffff','#ff4fb0']; S.cf=[]; for(let i=0;i<n;i++){ m.setColorAt(i,new THREE.Color(c[i%5])); S.cf.push([(r()-0.5)*4,r()*2.4,(r()-0.3)*2.6,0.9+r()*0.8,r()*6,r()*6]); } m.frustumCulled=false; m.visible=false; root.add(m); S.conf=m; }
  return S; }
// a texture for a picture: {photo:id} or {seg:index} (its headline graphic) or null (the logo)
function picTex(k){ const S=SET; if(!k)return S.logo; if(k==='plain')return S.plain; if(k.photo){ const ph=S.ep.photos.find(p=>p.id===k.photo); if(ph&&ph.img){ let t=S.pt.get(ph.id); if(!t){ t=cvTex(1024,714,(x,w,h)=>drawPhoto(x,ph.img,w,h)); S.pt.set(ph.id,t); S.tex.push(t); } return t; } }
  const g=S.gfx[k.seg]; if(!g)return S.logo; if(!g.t){ g.t=cvTex(1024,714,(x,w,h)=>drawGraphic(x,w,h,S.P,g.s.head,g.s.mood)); S.tex.push(g.t); } return g.t; }
function setMap(m,t){ if(m.material.map!==t){ m.material.map=t; m.material.needsUpdate=true; } }
