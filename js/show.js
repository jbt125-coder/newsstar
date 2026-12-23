// Draws the show at a time t: the 3D set, then the graphics on top, all into one 9:16 canvas (what you see is what is recorded).
const stage=document.createElement('canvas'), sx=stage.getContext('2d',{alpha:false}); stage.id='stage';
let TL=null;
function stageSize(w,h){ if(!renderer){ renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); renderer.setPixelRatio(1); } if(stage.width!==w||stage.height!==h){ stage.width=w; stage.height=h; } renderer.setSize(w,h,false); }
const at=(L,t)=>{ let o=null; for(const x of L)if(x.t<=t)o=x; else break; return o; };
const CAM={ // u: seconds into the shot, d: how long it is, s: which side. Each gives [camera position, what it looks at, field of view]
  wide:(u,d,s)=>[v3(s*0.25-s*u*0.05,2.15,7.4-u*0.12),v3(0,2.12,0),42],
  crane:(u,d,s)=>[v3(s*1.5*(1-ease(u/2.4)),4.3-2.1*ease(u/2.4),8.6-1.5*ease(u/2.4)),v3(0,2.2,0),42],
  push:(u,d,s)=>[v3(s*0.1,2.05,7.6-3.0*ease(u/d)),v3(0,2.15-0.35*ease(u/d),0),42],
  orbit:(u,d,s)=>{ const a=s*(0.42-u*0.13); return [v3(Math.sin(a)*7.1,2.2,Math.cos(a)*7.1),v3(0,2.15,0),42]; },
  screen:(u,d,s)=>[v3(s*0.55,2.0,5.3-u*0.08),v3(s*0.1,2.22,-1.4),46],
  close:(u,d,s)=>[v3(s*0.22,1.74,3.2-u*0.05),v3(0,1.42,0),36],
  low:(u,d,s)=>[v3(s*1.3,1.05,4.0),v3(0,1.62,0),40],
  side:(u,d,s)=>[v3(s*(2.5-u*0.09),1.75,3.4),v3(s*0.12,1.45,0),38],
  title:(u,d,s)=>[v3(0.12*Math.sin(u*0.7),2.1,9.3-u*0.05),v3(0,1.98,0),42], // the picture at the top of the app
  lucy:(u,d,s)=>[v3(0.42,1.95,5.0-0.35*ease(u/d)),v3(0.3,1.62,0),40],
  gag:(u,d,s)=>[v3(0,2.05,6.1),v3(0,1.95,0),42]};
const IDLE={k:'title',t:0,end:1e9,sd:1};
let poseT=0;
function stage3D(t,dt,idle){ const S=SET, ep=S.ep, P=S.P, g=idle?null:TL.segs.filter(Boolean).filter(x=>x.t0<=t).pop(), sh=(!idle&&at(TL.shots,t))||IDLE, W=idle?null:wordAt(t);
  const u=t-sh.t, C=CAM[sh.k](idle?Math.sin(t*0.3)*2+2:u,sh.end-sh.t,sh.sd); let fov=C[2]; { let z=0; if(!idle)for(const o of TL.words){ if(o.t0>=t)break; const q=(t-o.t0)/1.1; if(o.big&&q<1&&o.t0>=sh.t+0.3)z=Math.max(z,Math.pow(Math.sin(q*Math.PI),2)); } fov*=1-0.04*z; } // a gentle lean in on a big word, finished even when the next word starts
 
  camera.position.copy(C[0]); const j=0.012; camera.position.x+=Math.sin(t*1.3)*j; camera.position.y+=Math.sin(t*1.7+1)*j; camera.lookAt(C[1]); if(camera.fov!==fov){ camera.fov=fov; camera.updateProjectionMatrix(); }
  // the pictures
  const rv=!idle&&TL.reveals.filter(v=>v.t<=t&&t<v.end&&g&&v.s===g.i).pop()||null, prev=rv&&TL.reveals.filter(v=>v.end<=rv.t+0.01&&v.s===rv.s).pop(), ride=rv&&['cables','holo','flip'].includes(rv.m);
  let base=null, top=null, q=1; if(rv){ base=prev?prev.pic:null; if(ride)base='plain'; else { top=rv.pic; q=rv.m==='screen'?ease((t-rv.t)/0.45):(t-rv.t>rv.len-0.4?1:0); } }
  if(sh.k==='lucy')base='plain';
  setMap(S.scr[0],picTex(base)); S.scr[1].visible=!!top&&q>0.001; if(S.scr[1].visible){ setMap(S.scr[1],picTex(top)); const f=S.scr[1]; f.scale.x=q; f.position.x=-(1-q)*SW/2*rv.sd; }
  const mv=(G,on)=>{ G.visible=!!on; if(on)setMap(G.userData.p,picTex(rv.pic)); }; mv(S.cab,ride&&rv.m==='cables'); mv(S.card,ride&&rv.m==='flip'); mv(S.holo,ride&&rv.m==='holo');
  if(ride){ const a=t-rv.t, z=rv.end-t, out=z<0.35&&TL.reveals.some(v=>v.t===rv.end)?1-ease(z/0.35):0; if(rv.m==='cables'){ S.cab.position.set(0,2.86+3.2*(1-back(a/0.7))+out*3,0.25); S.cab.rotation.z=Math.sin(a*3)*0.09*Math.exp(-a*0.9)+Math.sin(a*1.1)*0.008; }
    else if(rv.m==='flip'){ const k=back(a/0.8); S.card.position.set(rv.sd*0.04,2.84,0.5); S.card.rotation.y=(1-ease(a/0.8))*Math.PI*2.5*rv.sd+Math.sin(a*0.9)*0.1; S.card.scale.setScalar(Math.max(0.01,k*(1-out))); }
    else { const k=ease(a/0.5); S.holo.position.set(0,2.84+Math.sin(a*1.6)*0.03,-0.6); S.holo.scale.set(1,Math.max(0.02,k*(1-out)),1); S.holo.userData.p.material.opacity=0.95+(a<0.6?Math.sin(a*70)*0.05:Math.sin(a*23)*0.02); S.scan.position.y=0.6-(a*0.5%1)*1.2; } }
  // light for the mood
  const m=g&&g.type==='story'?g.mood:'news', bk=g?ease((t-g.t0)/0.5):0, bad=m==='bad'?bk:0; S.amb.color.setRGB(1-0.38*bad,1-0.22*bad,1); S.amb.intensity=0.62-0.12*bad; S.key.intensity=0.62-0.22*bad;
  for(const b of S.root.userData.blink)b.material.color.setHSL((b.userData.blink*0.13+Math.floor(t*2+b.userData.blink)*0.21)%1,0.6,0.7); S.root.userData.pulse.forEach((b,i)=>b.scale.y=0.92+0.08*Math.sin(t*2+i));
  S.conf.visible=m==='good'&&t-g.t0<3.6; if(S.conf.visible){ const a=t-g.t0, M=new THREE.Matrix4(), E=new THREE.Euler(), Q=new THREE.Quaternion(), one=v3(1,1,1), pv=v3(0,0,0); S.cf.forEach((c,i)=>{ E.set(a*c[4],a*c[5],0); Q.setFromEuler(E); pv.set(c[0]+Math.sin(a*2+c[4])*0.12,5.2+c[1]-a*c[3]*2,c[2]); M.compose(pv,Q,one); S.conf.setMatrixAt(i,M); }); S.conf.instanceMatrix.needsUpdate=true; }
  gagTick(t,idle); lucyTick(t,idle); anchorTick(t,dt,idle,g,rv,W); renderer.render(scene,camera); }
function wordAt(t){ if(!TL)return null; let a=0,b=TL.words.length-1,o=null; while(a<=b){ const m=(a+b)>>1; if(TL.words[m].t0<=t){ o=TL.words[m]; a=m+1; } else b=m-1; } return o; }
const gagAt=t=>TL.gags.find(q=>t>=q.t&&t<q.end)||null; // the surprise that is on right now
function gagTick(t,idle){ const K=!idle&&gagAt(t); for(const k in SET.gags)SET.gags[k].visible=false; if(!K)return; const G=gagModel(K.k); G.visible=true; const a=t-K.t, d=K.end-K.t, f=a/d;
  if(K.k==='lucy'){ G.scale.setScalar(0.72); G.position.set(-2.3+4.6*f,0.955,0.6); G.rotation.y=-Math.PI/2; G.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(a*11+(i===0||i===3?0:Math.PI))*0.55); G.userData.tail.rotation.y=Math.sin(a*14)*0.6; G.userData.head.rotation.y=f>0.35&&f<0.7?-1.1:0; } // she trots along the desk and looks at you
  else if(K.k==='slime'){ const h=Math.abs(Math.sin(a*4.4)); G.position.set(-2.6+1.9*Math.min(1,f*1.25),0.55+h*0.25,-1.05); G.scale.set(1.5+0.2*(1-h),1.5-0.25*(1-h),1.5); }
  else if(K.k==='boom'){ const y=ease(a/0.6)*(1-ease((a-d+0.5)/0.5)); G.position.set(0.34,3.1-1.2*y+Math.sin(a*9)*0.02,0.28); G.rotation.z=Math.sin(a*2.3)*0.05+(a>1.4&&a<1.7?-0.12:0); }
  else if(K.k==='ufo'){ G.position.set(-2.6+5.2*f,2.45+Math.sin(a*3)*0.18,-1.2+Math.sin(f*Math.PI)*1.9); G.rotation.set(0,a*2,Math.sin(a*3)*0.12); G.userData.l.forEach((b,i)=>b.visible=(Math.floor(a*8)+i)%3>0); }
  else { const y=ease(a/0.35)*(1-ease((a-d+0.4)/0.4)); G.scale.setScalar(1.15); G.position.set(0.78,0.35+0.6*y+Math.abs(Math.sin(a*8))*0.04,0.36); G.rotation.y=Math.sin(a*5)>0?-0.9:0.5; } }
// Lucy sleeps on her cushion through the news. At "What do you think, Lucy?" she wakes up, hops onto the desk and barks
const lucyAwake=t=>TL&&TL.bark!=null&&t>=TL.segs[TL.segs.length-1].t0+0.15;
function lucyTick(t,idle){ const S=SET, L=S.lucy; if(!L)return; const D=L.userData, up=!idle&&lucyAwake(t), K=!idle&&gagAt(t); L.visible=!(K&&K.k==='lucy');
  S.bed.visible=!idle; if(idle){ const th=0.6; L.visible=true; L.rotation.order='YXZ'; L.scale.setScalar(1.05); L.position.set(1.3,-0.08,1.45); L.rotation.set(th,Math.PI+0.12,0); D.legs.forEach((l,i)=>{ l.scale.y=1; l.rotation.x=i<2?-th:0.97; }); // sitting next to the desk, looking at you
    D.eyes.forEach(e=>e.scale.y=(t*0.27)%1>0.96?0.2:1); D.head.position.set(0,0.72,-0.42); D.head.rotation.set(-th,Math.sin(t*0.5)*0.25,Math.max(0,Math.sin(t*0.37))*0.18); D.jaw.rotation.x=-0.22; D.tongue.visible=true; D.tail.rotation.set(-0.5,Math.sin(t*9)*0.6,0); return; }
  S.bed.userData.z.forEach((z,i)=>{ const q=(t*0.4+i/3)%1; z.visible=L.visible&&!up; z.position.set(0.02-q*0.18+Math.sin(q*6+i)*0.05,1.62+q*0.75,0.25); z.scale.setScalar(0.1+q*0.17); z.material.opacity=q<0.8?1:(1-q)*5; });
  D.eyes.forEach(e=>e.scale.y=up?1:0.2); if(!up){ const b=Math.sin(t*1.7); L.position.set(1.14,0.86,-1.0); L.rotation.set(0,Math.PI/2,0); L.scale.set(0.8,0.8+b*0.018,0.8); D.legs.forEach((l,i)=>{ l.scale.y=0.45; l.rotation.x=i<2?1.2:-1.2; }); D.head.position.set(0,0.52,-0.4); D.head.rotation.set(-0.12,1.0,0.12+b*0.01); D.tail.rotation.set(0.9,0.5,0); D.jaw.rotation.x=0; D.tongue.visible=false; return; } // (curled up, facing you)
  const a=t-TL.segs[TL.segs.length-1].t0-0.15, h=ease((a-0.35)/0.55), b=t-TL.bark, w=[0,BARK_GAP].map(x=>b-x).find(x=>x>=0&&x<0.28), bk=w!=null?Math.sin(Math.pow(w/0.28,0.7)*Math.PI):0; // her mouth opens with each woof
 
  L.scale.setScalar(0.8); L.position.set(1.14-0.44*h,1.12-0.165*h+Math.sin(clamp(h,0,1)*Math.PI)*0.45+bk*0.07,-1.0+1.55*h); L.rotation.set(0,Math.PI/2+(0.5+Math.PI/2-0.15)*h-(1-h)*0,0); D.legs.forEach((l,i)=>{ l.scale.y=1; l.rotation.x=h>0.02&&h<0.98?(i<2?0.8:-0.8):0; });
  D.head.position.set(0,0.72,-0.42); const ask=b<-0.05; D.head.rotation.set(bk*0.35,ask?0.55*h:0,ask?0.25*h:0); D.jaw.rotation.x=-bk*0.75; D.tongue.visible=b>-0.05; D.tail.rotation.set(0,Math.sin(t*16)*0.6,0); }
const POSE={rest:[[0.75,0,0.1],[0.75,0,-0.1]],open:[[1.0,0,0.45],[1.0,0,-0.45]],left:[[1.35,0,0.35],[0.7,0,-0.1]],right:[[0.7,0,0.1],[1.35,0,-0.35]],both:[[1.6,0,0.3],[1.6,0,-0.3]],point:[[0.7,0,0.1],[2.65,0,-0.35]],pointL:[[2.65,0,0.35],[0.7,0,-0.1]],cheer:[[2.8,0,0.3],[2.8,0,-0.3]]};
function anchorTick(t,dt,idle,g,rv,W){ const {R}=SET.who, talking=!idle&&W&&t<W.t1+0.02, k=Math.min(1,dt*9||1);
  let p='rest', face='', yaw=clamp(Math.atan2(camera.position.x,camera.position.z),-0.6,0.6)*0.9, pit=0, rol=0; const s=!idle&&TL.sents.filter(x=>x.t0<=t).pop();
  if(s&&t<s.t1)p=s.g; if(rv&&t-rv.t<1.3&&rv.m!=='full'){ p=rv.sd>0?'point':'pointL'; if(t-rv.t<0.8){ pit=0.32; } } if(g&&g.mood==='good'&&g.type==='story'&&t-g.t0<1.1)p='cheer';
  if(g&&g.mood==='bad'&&g.type==='story'){ yaw+=Math.sin(t*2.2)*0.1; pit-=0.06; if(p==='both'||p==='cheer')p='open'; } else if(talking)pit+=Math.sin(t*6.3)*0.035;
  if(g&&g.type==='outro'&&t>g.t1){ face='grin'; p='open'; } if(idle&&Math.sin(t*0.5)>0.6)face='grin';
  if(g&&g.type==='lucy'&&TL.bark!=null){ const b=t-TL.bark; p=b<0?'open':'rest'; if(b<1.3){ yaw=0.85; pit=-0.12; } face=b>0.25?'grin':''; if(b>1.3)p='both'; } // he asks her, then turns back to you, smiling
  const K=!idle&&gagAt(t); if(K&&t>K.t+0.5){ const q=gagModel(K.k).position; if(t<K.t+2.3){ yaw=clamp(Math.atan2(q.x,q.z<0?0.8:q.z+0.3),-1.2,1.2); pit=K.k==='boom'||K.k==='ufo'?0.3:0; face='shock'; } p='open'; }
  if(talking)rol=Math.sin(t*2.1)*0.04; const H=R.head.rotation; H.y+=(yaw-H.y)*k; H.x+=(pit-H.x)*k; H.z+=(rol-H.z)*k; SET.who.g.position.x=Math.sin(t*0.7)*0.02;
  const wob=talking?Math.sin(t*5.1)*0.08:0; [[R.armL,0],[R.armR,1]].forEach(([A,i])=>{ const q=POSE[p][i]; A.rotation.x+=(q[0]+wob*(i?1:-1)-A.rotation.x)*k; A.rotation.z+=(q[2]*-1-A.rotation.z)*k; });
  setFace(R,face); let o=0; if(talking){ const syl=Math.max(1,Math.round(W.w.replace(/[^a-z0-9]/gi,'').length/3)), f=(t-W.t0)/Math.max(0.06,W.t1-W.t0); o=0.25+0.75*Math.abs(Math.sin(f*Math.PI*syl)); } setMouth(R,o*0.9);
  const b=(t*0.31)%1; R.lids.forEach(l=>l.visible=!face&&b>0.965); animRig(R,dt,0); }

// ---- the graphics on top, laid out on 1080 x 1920. The apps' own buttons cover the top 130, the bottom 300 and the right edge by the bottom, so words stay out of there
function overlay(t){ const x=sx, k=stage.width/1080, S=SET, P=S.P, ep=S.ep; x.setTransform(k,0,0,k,0,0); x.textBaseline='middle'; x.lineJoin='round';
  const g=TL.segs.filter(Boolean).filter(v=>v.t0<=t).pop(); if(!g)return; const M=TL.montage, inM=M&&t<M.end;
  if(inM){ const i=Math.min(M.L.length-1,Math.floor(t/M.d)), m=M.L[i], f=(t-m.t)/M.d; bigPic(x,m.pic,1.12-0.1*f,(i%2?1:-1)*f*18); x.fillStyle='rgba(255,255,255,'+(0.55*Math.max(0,1-f*4))+')'; x.fillRect(0,0,1080,1920); if(m.pic.photo)headPlate(x,m.head,1090,1,P,'news'); }
  const rv=TL.reveals.filter(v=>v.t<=t&&t<v.end&&v.s===g.i).pop(), a=rv?t-rv.t:0;
  if(rv&&rv.m==='full'&&a<rv.len){ const o=a<0.25?ease(a/0.25):a>rv.len-0.25?ease((rv.len-a)/0.25):1; x.save(); x.beginPath(); const h=1920*o; x.rect(0,(1920-h)/2,1080,h); x.clip(); bigPic(x,rv.pic,1.02+a*0.035,rv.sd*a*8); x.restore(); }
  if(rv&&rv.m==='toss'&&a<rv.len){ const q=back(a/0.4), z=a>rv.len-0.3?ease((a-rv.len+0.3)/0.3):0, im=picImg(rv.pic); if(im){ const r=clamp(im.width/im.height,0.72,1.7), w=r>1?820:640, h=w/r; x.save(); x.translate(540+(1-q)*900*rv.sd-z*1200*rv.sd,690); x.rotate(rv.sd*(0.05+0.5*(1-q))+a*0.008); x.fillStyle='rgba(0,0,0,.4)'; x.fillRect(-w/2-14,-h/2-6,w+56,h+110); x.fillStyle='#fdfdf8'; x.fillRect(-w/2-26,-h/2-26,w+52,h+104); x.beginPath(); x.rect(-w/2,-h/2,w,h); x.clip(); x.translate(-w/2,-h/2); cover(x,im,w,h,1.02+a*0.02); x.restore(); } }
  // name of the show, and which story this is
  { const nm=onScreen(ep,'tCorner').toUpperCase(); x.textAlign='left'; const s=fitText(x,nm,560,46,24), w=x.measureText(nm).width; x.fillStyle=P.b; x.fillRect(56,150,14,70); x.fillStyle='rgba(8,10,18,.82)'; x.fillRect(70,150,w+44,70); x.fillStyle='#fff'; x.fillText(nm,92,187);
    if(g.type==='story'){ const n=TL.count, W2=Math.min(620,w+58), pw=(W2-(n-1)*10)/n; for(let i=0;i<n;i++){ x.fillStyle='rgba(255,255,255,.3)'; x.fillRect(56+i*(pw+10),232,pw,10); if(i<g.n){ x.fillStyle=P.d; x.fillRect(56+i*(pw+10),232,i<g.n-1?pw:pw*clamp((t-g.t0)/(g.end-g.t0),0,1),10); } } x.textAlign='right'; x.font='900 64px '+FONT; x.lineWidth=12; x.strokeStyle='rgba(0,0,0,.75)'; const tx=g.n+'/'+n; x.strokeText(tx,1016,188); x.fillStyle=P.d; x.fillText(tx,1016,188); }
    else if(ep.date){ x.font='800 34px '+FONT; const d=ep.date.toUpperCase(), dw=x.measureText(d).width; x.fillStyle=P.a; x.fillRect(56,228,dw+40,50); x.fillStyle='#fff'; x.fillText(d,76,255); } }
  // the ticker
  { const y=1590; x.fillStyle='rgba(8,10,18,.85)'; x.fillRect(0,y-30,1080,60); x.font='800 34px '+FONT; x.textAlign='left'; const T=TL.tick; if(T.length){ if(!T.w){ T.w=0; for(const o of T){ o.x=T.w; o.a=o.tag?x.measureText(o.tag+' ').width:0; T.w+=o.a+x.measureText(o.tx).width+80; } } // a long line goes a little faster, so it gets around in one video
      let X=-((t*clamp(T.w/Math.max(8,TL.dur-1),130,215))%T.w); while(X<1080){ T.forEach((o,i)=>{ const p=X+o.x, e=X+(i<T.length-1?T[i+1].x:T.w); if(p>1080||e<0)return; if(o.tag){ x.fillStyle=P.d; x.fillText(o.tag,p,y+2); } x.fillStyle='#fff'; x.fillText(o.tx,p+o.a,y+2); x.fillStyle=P.b; x.fillText('◆',e-56,y+2); }); X+=T.w; } } x.fillStyle=P.b; x.fillRect(0,y-34,1080,5); }
  if(g.type==='story'){ const d=t-g.t0, D=clamp(3.6/TL.sp,1.8,4); if(d<D)headPlate(x,g.head,1258,d<0.4?back(d/0.4):d>D-0.35?1-ease((d-D+0.35)/0.35):1,P,g.mood); }
  captions(x,t,P);
  if(g.type==='outro'){ const pill=(tx,y,t0,c,fc)=>{ if(t0==null||t<t0)return; const q=back((t-t0)/0.35)*(1+Math.sin((t-t0)*7)*0.025); x.save(); x.translate(500,y); x.scale(q,q); x.textAlign='center'; x.font='900 66px '+FONT; const w=x.measureText(tx).width+110; x.fillStyle='rgba(0,0,0,.4)'; x.fillRect(-w/2+8,-52,w,120); x.fillStyle=c; x.fillRect(-w/2,-60,w,120); x.fillStyle=fc; x.fillText(tx,0,4); x.restore(); }; pill('💬 COMMENT',740,TL.comment,'#ffffff','#101420'); pill('➕ FOLLOW',890,TL.follow,'#ff2d4d','#ffffff'); }
  if(TL.bark!=null&&t>=TL.bark&&S.lucy){ const b=t-TL.bark, i=b>=BARK_GAP?1:0, q=b-i*BARK_GAP, T=i?1.1:BARK_GAP; if(q<T){ const v=v3(0,1.05,-0.3).applyMatrix4(S.lucy.matrixWorld).project(camera), z=back(q/0.13)*(q>T-0.06?1-ease((q-T+0.06)/0.06):1), X=clamp((v.x+1)*540,300,790), Y=(1-v.y)*960-90; if(z>0.02){ x.save(); x.translate(X,Y); x.rotate(i?0.07:-0.07); x.scale(z,z); x.font='900 104px '+FONT; x.textAlign='center'; const w=x.measureText('WOOF!').width/2+44; x.fillStyle='#fff'; x.strokeStyle='#101420'; x.lineWidth=10; x.beginPath(); x.moveTo(-w,-74); x.lineTo(w,-74); x.lineTo(w,70); x.lineTo(46,70); x.lineTo(8,122); x.lineTo(-14,70); x.lineTo(-w,70); x.closePath(); x.stroke(); x.fill(); x.fillStyle='#e8203a'; x.fillText('WOOF!',0,2); x.restore(); } } }
  // a wipe between the parts
  for(const v of TL.segs){ if(!v||v.t0<=0||v.type==='lucy')continue; const f=(t-v.t0+0.22)/0.46; if(f<=0||f>=1)continue; [[P.b,0],[P.a,0.09],['#ffffff',0.18]].forEach(([c,o])=>{ const X=-900+(f*1.2-o)*2500; x.fillStyle=c; x.beginPath(); x.moveTo(X,0); x.lineTo(X+520,0); x.lineTo(X+220,1920); x.lineTo(X-300,1920); x.fill(); }); }
  if(t>TL.dur-0.35){ x.fillStyle='rgba(0,0,0,'+ease((t-TL.dur+0.35)/0.35)*0.9+')'; x.fillRect(0,0,1080,1920); } x.setTransform(1,0,0,1,0,0); }
function picImg(pic){ if(pic.photo){ const p=SET.ep.photos.find(q=>q.id===pic.photo); return p&&p.img; } return null; }
const bigs=new Map(); // full-screen pictures, made once
function bigClear(){ for(const c of bigs.values())c.width=c.height=0; bigs.clear(); } // (gives the memory back on iPhones)
function bigPic(x,pic,z,dx){ const key=pic.photo||'s'+pic.seg; let c=bigs.get(key); if(!c){ c=document.createElement('canvas'); c.width=720; c.height=1280; const im=picImg(pic), s=SET.ep.segs[pic.seg]||{head:'',mood:'news'}; if(im)drawPhoto(c.getContext('2d'),im,720,1280); else drawGraphic(c.getContext('2d'),720,1280,SET.P,s.head,s.mood); bigs.set(key,c); } const w=1080*z, h=1920*z; x.drawImage(c,(1080-w)/2+dx,(1920-h)/2,w,h); }
function headPlate(x,text,y,q,P,mood){ if(!text||q<=0.01)return; const f=wrapFit(x,text.toUpperCase(),820,2,86,44), lh=f.s*1.04, h=f.L.length*lh+34; x.save(); x.translate((q-1)*1000,0); x.fillStyle='rgba(8,10,18,.9)'; x.fillRect(56,y-h/2,888,h); x.fillStyle=mood==='bad'?'#5a7ab0':P.b; x.fillRect(56,y-h/2,18,h); x.fillStyle='#fff'; x.textAlign='left'; x.font='900 '+f.s+'px '+FONT; f.L.forEach((l,i)=>x.fillText(l,96,y+4+(i-(f.L.length-1)/2)*lh)); x.restore(); }
function captions(x,t,P){ const c=TL.chunks.filter(k=>k.t0<=t).pop(); if(!c||t>c.out)return; const y=1458, pop=0.86+0.14*back((t-c.t0)/0.16), s=fitText(x,c.txt.toUpperCase().replace(/ /g,'  '),860,104,46), sp=x.measureText('  ').width, L=[]; let w=0; for(let i=c.a;i<=c.b;i++){ const o=TL.words[i], tx=o.w.toUpperCase(), m=x.measureText(tx).width; L.push([o,tx,w,m]); w+=m+sp; } w-=sp;
  x.save(); x.translate(500,y); x.scale(pop,pop); x.textAlign='left'; for(const pass of [0,1])for(const [o,tx,X,m] of L){ const on=t>=o.t0&&t<o.t1+0.05, z=on?1.06:1; x.save(); x.translate(-w/2+X+m/2,0); x.scale(z,z); if(!pass){ x.lineWidth=s*0.24; x.strokeStyle='#000'; x.strokeText(tx,-m/2,0); } else { x.fillStyle=on||(o.big&&t>=o.t0)?P.d:'#fff'; x.fillText(tx,-m/2,0); } x.restore(); } x.restore(); }

function drawShow(t,dt,idle){ stage3D(t,dt,idle); sx.setTransform(1,0,0,1,0,0); sx.drawImage(renderer.domElement,0,0,stage.width,stage.height); if(!idle)overlay(t); }
