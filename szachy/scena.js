// Scena, kamera, efekty i choreografia walk
const Scena=(()=>{
  const V=THREE.Vector3,PI=Math.PI,cv=document.getElementById('cv'),wrap=document.getElementById('stage');
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const opt={cine:true,sound:true,badge:false,top:false,speed:1,flip:false};
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.12;
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,120);
  const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  // niebo o zmierzchu
  const sky=tex(1024,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);[[0,'#2b1a33'],[.28,'#5b2c47'],[.44,'#b0525a'],[.5,'#e88f6b'],[.54,'#7c3f4a'],[1,'#2a1822']].forEach(s=>q.addColorStop(...s));g.fillStyle=q;g.fillRect(0,0,w,h);
    for(let i=0;i<150;i++){g.fillStyle=`rgba(255,235,220,${Math.random()*.7})`;g.fillRect(Math.random()*w,Math.random()*h*.3,1.4,1.4)}
    for(const[c,b,a]of[['#8a4450',262,34],['#5c2d3e',272,26]]){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8){const u=x/w*PI*2;g.lineTo(x,b-a*(.5+.5*Math.sin(u*5+b))*(.6+.4*Math.sin(u*11))-6*Math.sin(u*23))}g.lineTo(w,h);g.fill()}
    g.fillStyle='#3d1e2e';for(const x of[120,390,640,900]){g.fillRect(x,226,70,60);g.fillRect(x-8,206,18,80);g.fillRect(x+60,212,18,74);g.fillRect(x+26,190,20,60);for(const[a,b,k]of[[x-8,206,18],[x+60,212,18],[x+26,190,20]]){g.beginPath();g.moveTo(a-3,b);g.lineTo(a+k/2,b-22);g.lineTo(a+k+3,b);g.fill()}}});
  sky.mapping=THREE.EquirectangularReflectionMapping;S.background=sky;S.fog=new THREE.Fog('#5c3646',20,50);
  {const p=new THREE.PMREMGenerator(R);const e=new THREE.Scene();e.background=new THREE.Color('#8b7480');const L=(x,y,z,s,c)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(5)}));m.position.set(x,y,z);e.add(m)};L(5,7,5,2,'#fff0dc');L(-7,3,-4,1.6,'#ff9a70');L(4,5,-7,1.4,'#a8c8ff');S.environment=p.fromScene(e,.04).texture}
  const sun=new THREE.DirectionalLight('#ffe8cc',2.5);sun.position.set(6,11,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:2,far:26});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;S.add(sun);
  const rim=new THREE.DirectionalLight('#ff9c86',1.1);rim.position.set(-7,5,-8);S.add(rim);S.add(new THREE.HemisphereLight('#c7b8d8','#5a3535',.75));
  const sm=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const M=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;S.add(o);return o};
  // plansza
  {const g=new THREE.BoxGeometry(.975,.2,.975),d=new THREE.Object3D();for(const dark of[0,1]){const I=new THREE.InstancedMesh(g,sm('#fff',.62,.05),32);let i=0;for(let r=0;r<8;r++)for(let f=0;f<8;f++)if(((r+f)&1)===(dark?0:1)){d.position.set(f-3.5,-.1,3.5-r);d.updateMatrix();I.setMatrixAt(i,d.matrix);const c=new THREE.Color(dark?'#7b4a40':'#e2d2b4');c.offsetHSL(0,0,(Math.random()-.5)*.05);I.setColorAt(i++,c)}I.receiveShadow=true;S.add(I)}
   M(new THREE.BoxGeometry(8.05,.1,8.05),sm('#2a171b'),0,-.16);
   const fr=sm('#57302f',.6,.1),tr=sm('#c98f45',.35,.8);for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const h=a?[.72,.34,9.44]:[8.0,.34,.72];M(new THREE.BoxGeometry(...h),fr,a*4.36,-.16,b*4.36).castShadow=true;const k=a?[.045,.03,8.09]:[8.0,.03,.045];M(new THREE.BoxGeometry(...k),tr,a*4.025,.02,b*4.025)}
   for(const x of[-4.36,4.36])for(const z of[-4.36,4.36]){M(new THREE.CylinderGeometry(.2,.26,.12,8),tr,x,.06,z).castShadow=true;M(new THREE.OctahedronGeometry(.15),new THREE.MeshStandardMaterial({color:'#ffb27a',emissive:'#ff7a3c',emissiveIntensity:1.3}),x,.27,z)}
   const tx=(s)=>{const t=tex(64,64,g=>{g.fillStyle='#f0d9ae';g.font='600 46px "Alegreya Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,32,35)});return new THREE.MeshBasicMaterial({map:t,transparent:true})},pg=new THREE.PlaneGeometry(.44,.44).rotateX(-PI/2);
   for(let i=0;i<8;i++){const a=tx('abcdefgh'[i]),n=tx(i+1);for(const s of[1,-1]){const o=M(pg,a,i-3.5,.018,s*4.36),q=M(pg,n,-s*4.36,.018,3.5-i);if(s<0)o.rotation.y=q.rotation.y=PI}}
   M(new THREE.BoxGeometry(10.4,.5,10.4),sm('#5b444c'),0,-.56).castShadow=true;M(new THREE.BoxGeometry(11.6,.5,11.6),sm('#4b3843'),0,-1.0).castShadow=true;
   M(new THREE.CircleGeometry(46,40).rotateX(-PI/2),sm('#4a3540',.95),0,-1.24)}
  // ruiny dziedzińca
  const flames=[];const glowT=tex(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.3,'rgba(255,255,255,.5)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
  {const st=sm('#8a6560',.9),dk=sm('#50333a',.9);for(let i=0;i<12;i++){const a=(i+.5)/12*PI*2,r=11.5,x=Math.sin(a)*r,z=Math.cos(a)*r,h=[1.2,3.4,2.1,.7,2.9,1.6][i%6];M(new THREE.BoxGeometry(1.5,.4,1.5),dk,x,-1.05,z);M(new THREE.CylinderGeometry(.46,.54,h,10),st,x,h/2-.85,z).castShadow=true;const c=M(new THREE.BoxGeometry(1.2,.3,1.2),dk,x,h-.75,z);c.rotation.y=a;c.rotation.z=i%4===3?.2:0;
     if(i%3===1){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:'#ff9a4a',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.set(x,h-.25,z);s.scale.setScalar(2.2);S.add(s);flames.push(s)}}}
  // cząstki
  const PN=420,pp=new Float32Array(PN*3).fill(-99),pc=new Float32Array(PN*3),pv=[],pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:.2,map:glowT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;S.add(pts);let pi=0;for(let i=0;i<PN;i++)pv.push({l:0});
  function burst(p,n,col,sp=1.6,up=1.4,g=3,life=.8){const c=new THREE.Color(col);for(let k=0;k<n;k++){const i=pi=(pi+1)%PN,a=Math.random()*PI*2,s=Math.random()*sp;pp.set([p.x+Math.cos(a)*.08,p.y,p.z+Math.sin(a)*.08],i*3);pv[i]={x:Math.cos(a)*s,y:Math.random()*up,z:Math.sin(a)*s,g,l:life*(.5+Math.random()*.6),m:life,c}}}
  // tweeny
  let tw=[],now=0;const ease={io:u=>u<.5?2*u*u:1-2*(1-u)*(1-u),in:u=>u*u,out:u=>1-(1-u)*(1-u),lin:u=>u,back:u=>{const c=1.7;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)}};
  const run=(d,f,e='io')=>new Promise(r=>{tw.push({t:0,d:Math.max(.001,d/opt.speed),f,e:ease[e],r})}),wait=d=>run(d,()=>{});
  const pose=(f,P,d,e='io')=>{const L=[];for(const n in P){const o=f.j[n];if(!o)continue;L.push([o.rotation,o.rotation.toArray().slice(0,3),P[n]||f.S[n].r])}return run(d,u=>{for(const[o,a,b]of L)o.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u)},e)};
  const rest=(f,d=.25)=>{const P={};for(const n in f.S)P[n]=f.S[n].r;const y=f.j.rig.position.clone();run(d,u=>f.j.rig.position.copy(y).multiplyScalar(1-u));return pose(f,P,d)};
  const turn=(f,a,d=.2)=>{const s=f.root.rotation.y;let k=(a-s)%(PI*2);if(k>PI)k-=PI*2;if(k<-PI)k+=PI*2;if(Math.abs(k)<.02)return Promise.resolve();return run(d,u=>f.root.rotation.y=s+k*u)};
  const pos=s=>new V((s&7)-3.5,0,3.5-(s>>4)),ang=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  // dźwięk
  let ac,nb;const audio=()=>{if(!opt.sound||calm&&0)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}}catch(e){}};
  const noise=(f,d,v,q=1,ty='bandpass',to)=>{if(!ac||!nb||!opt.sound)return;const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random()*.5);s.stop(t+d)};
  const tone=(f,d,v,ty='sine',to,dl=0)=>{if(!ac||!opt.sound)return;const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)};
  const sfx={step:h=>noise(h?110:260,h?.22:.09,h?.6:.13,1,'lowpass'),clang:()=>{tone(1250,.35,.07,'triangle');tone(1890,.28,.05,'triangle');tone(2710,.2,.03,'square');noise(3000,.1,.2)},swish:()=>noise(700,.2,.22,1.5,'bandpass',2600),crash:()=>{noise(900,.7,.5,.6,'lowpass',90);noise(2200,.3,.18);tone(80,.4,.4,'sine',35)},magic:()=>{tone(420,.6,.12,'sine',1500);tone(630,.6,.07,'triangle',2100)},boom:()=>{tone(120,.5,.5,'sine',30);noise(500,.5,.4,.7,'lowpass',60)},horn:()=>{for(const f of[196,294])tone(f,.7,.1,'sawtooth')},win:()=>[262,330,392,523].forEach((f,i)=>tone(f,.5,.12,'triangle',0,i*.16)),lose:()=>[330,294,247,196].forEach((f,i)=>tone(f,.6,.12,'triangle',0,i*.22)),tick:()=>tone(560,.07,.05,'triangle')};
  // odłamki
  let bits=[];
  function debris(f,dir,o={}){const sp=o.sp??1.6,L=Figury.shatter(f);f.root.removeFromParent();for(const m of L){S.add(m);const y=m.position.y;bits.push({m,v:new V(dir.x*sp*(.4+Math.random())+(Math.random()-.5)*(o.sd??1.6),(o.up??1.6)*(.3+Math.random())*(.5+y*.6),dir.z*sp*(.4+Math.random())+(Math.random()-.5)*(o.sd??1.6)),w:new V((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9),l:1.5+Math.random()*.6,g:o.g??7,s:m.scale.x})}
    const c=f.root.position.clone();c.y=.4;burst(c,36,'#8a6a58',1.8,1.6,2,.9)}
  let shake=0;const army=new THREE.Group();S.add(army);
  // światła efektów
  const fx=new THREE.PointLight('#fff',0,5);fx.position.y=1;S.add(fx);
  const orb=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));orb.visible=false;S.add(orb);
  const ringG=new THREE.RingGeometry(.82,1,40).rotateX(-PI/2);
  function wave(p,c,r=2,d=.5){const m=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(p.x,.04,p.z);army.add(m);run(d,u=>{m.scale.setScalar(.1+u*r);m.material.opacity=1-u},'out').then(()=>army.remove(m))}
  const flash=(p,c,i=14)=>{fx.position.set(p.x,.9,p.z);fx.color.set(c);run(.45,u=>fx.intensity=i*(1-u),'out')};

  // chód
  async function walk(f,to,fast=1){
    const r=f.root,a=r.position.clone(),d=a.distanceTo(to);if(d<.01)return;await turn(f,ang(a,to),.18);
    const sp=({1:1.9,2:3,3:2.6,4:1.7,5:3,6:1.6})[f.t]*fast*(d>3?1.5:1),T=d/sp,j=f.j,steps=Math.max(1,Math.round(d*(f.t===4?1.1:f.t===6?1.5:2)));let last=0;
    await run(T,u=>{r.position.lerpVectors(a,to,u);const ph=u*steps*PI,s=Math.sin(ph),env=Math.min(1,u*8,(1-u)*8);
      if(j.legL){j.legL.rotation.x=s*.6*env;j.legR.rotation.x=-s*.6*env;j.rig.position.y=Math.abs(Math.cos(ph))*.03*env;j.rig.rotation.z=s*(f.t===4?.09:.035)*env;const k=Math.floor(u*steps+.5);if(k!==last){last=k;sfx.step(f.t===4);if(f.t===4){shake=Math.max(shake,.05);burst(r.position.clone().setY(.05),6,'#7a5c4c',.8,.5,1,.6)}}if(f.t===4){j.armL.rotation.x=-.15-s*.35*env;j.armR.rotation.x=-.15+s*.35*env}else j.armL.rotation.x=f.S.armL.r[0]+s*.18*env}
      else{j.rig.position.y=env*(f.t===5?.12:.07)+Math.sin(ph)*.02*env;j.rig.rotation.x=.12*env;if(Math.random()<.5)burst(r.position.clone().setY(.08),1,Figury.PAL[f.s].glow,.3,.4,0,.6)}},'lin');
    j.rig.rotation.z=j.rig.rotation.x=0;j.rig.position.y=0;
  }
  async function leap(f,to,h=1.35){ // koń przeskakuje nad innymi
    const r=f.root,a=r.position.clone(),d=a.distanceTo(to),j=f.j;await turn(f,ang(a,to),.2);
    if(f.t===2){await pose(f,{rig:[-.25,0,0],l1:[-.9,0,0],l2:[-.7,0,0],l3:[.15,0,0],l4:[.15,0,0],head:[-.2,0,0]},.2)}
    sfx.swish();burst(a.clone().setY(.05),10,'#8a6a58',1,.6,1,.6);
    if(f.t===2)pose(f,{l1:[-1.2,0,0],l2:[-1.1,0,0],l3:[1,0,0],l4:[.9,0,0]},.18);
    await run(.34+d*.1,u=>{r.position.lerpVectors(a,to,u);r.position.y=Math.sin(u*PI)*h;if(f.t===2)j.rig.rotation.x=-.3+u*.6},'lin');r.position.y=0;
    sfx.step(1);shake=Math.max(shake,.07);burst(to.clone().setY(.05),16,'#8a6a58',1.3,.7,1,.7);await rest(f,.2);
  }
  // śmierć — każda figura ginie inaczej
  async function die(f,dir,by){
    f.busy=1;const j=f.j,p=f.root.position.clone();
    if(by===4){await run(.1,u=>f.root.scale.y*=1-u*.3,'in');sfx.crash();debris(f,dir,{sp:.3,sd:4,up:.7});return}
    if(f.t===1){pose(f,{head:[-.5,0,.3],armL:[.5,0,-1],armR:[.4,0,1]},.16);await run(.18,u=>{j.rig.rotation.x=-u*.45;f.root.position.copy(p).addScaledVector(dir,u*.15)},'out');sfx.crash();debris(f,dir)}
    else if(f.t===2){await pose(f,{rig:[-.75,0,0],l1:[-1.3,0,0],l2:[-1.1,0,0],head:[-.4,0,0],rider:[-.4,0,0],armR:[-1.6,0,.8],armL:[-1.6,0,-.8]},.3,'out');await run(.26,u=>{j.rig.rotation.z=u*1.1;j.rig.position.y=-u*.05},'in');sfx.crash();debris(f,dir,{sp:1,up:1.2})}
    else if(f.t===3){sfx.magic();const g=Figury.PAL[f.s].glow;pose(f,{armR:[-2.6,0,.6],armL:[-2.6,0,-.6],head:[-.5,0,0]},.4);await run(.55,u=>{j.rig.position.y=u*.55;j.rig.rotation.y=u*u*5;if(Math.random()<.6)burst(f.root.position.clone().setY(.4+u*.5),2,g,.5,1,-1,.8)},'io');flash(p,g);wave(p,g,1.6);debris(f,dir,{sp:.2,up:.8,g:-1.1,sd:1})}
    else if(f.t===4){for(let i=0;i<3;i++){sfx.step(1);burst(p.clone().setY(.7),8,'#8a6a58',1,.8,2,.6);await run(.12,u=>j.rig.rotation.z=(i%2?-1:1)*.08*Math.sin(u*PI))}sfx.crash();shake=.16;debris(f,dir,{sp:.35,up:.35,sd:1.1})}
    else if(f.t===5){pose(f,{head:[.5,0,0],armR:[-.3,0,.7],armL:[-1.3,0,.3]},.35);await run(.4,u=>{j.rig.position.y=-u*.16;j.rig.rotation.x=u*.25});const g=Figury.PAL[f.s].glow;flash(p,g,20);wave(p,g,2.4,.6);sfx.boom();sfx.crash();debris(f,dir,{sp:.6,up:2.4,sd:2.2})}
    else{sfx.crash();debris(f,dir)}
  }
  async function strike(f,v,dir){
    const j=f.j,P=f.root.position,q=v.root.position,g=Figury.PAL[f.s].glow,mid=()=>P.clone().lerp(q,.7).setY(.55);
    const hit=()=>{sfx.clang();burst(mid(),16,'#ffd9a0',2,1.6,4,.45);flash(q,'#ffcf90',7);shake=Math.max(shake,.08)};
    if(f.t===1){sfx.swish();const a=P.clone();pose(f,{armL:[-1.5,.3,.2]},.12);await run(.13,u=>P.copy(a).addScaledVector(dir,u*.16),'in');hit();await run(.12,u=>P.copy(a).addScaledVector(dir,(1-u)*.16));
      await pose(f,{armR:[-2.9,0,.2],rig:[-.12,.25,0],armL:[-.4,0,-.4]},.24,'out');sfx.swish();await pose(f,{armR:[-.35,0,-.25],rig:[.2,-.25,0]},.12,'in');hit()}
    else if(f.t===2){await pose(f,{rig:[-.5,0,0],l1:[-1.4,0,0],l2:[-1,0,0],armR:[-.2,0,.1]},.32,'out');sfx.swish();pose(f,{rig:[.05,0,0],l1:[-.5,0,0],l2:[.5,0,0],l3:[.6,0,0],l4:[-.5,0,0],armR:[.42,0,0],rider:[.2,0,0]},.12);const a=P.clone(),b=q.clone().addScaledVector(dir,-.62);await run(.2,u=>P.lerpVectors(a,b,u),'in');hit()}
    else if(f.t===3){sfx.magic();orb.material.color.set(g);orb.visible=true;const o=P.clone().setY(1.55);pose(f,{armR:[-1.9,0,.1],armL:[-1.5,0,-.3],head:[-.1,0,0]},.38);await run(.42,u=>{orb.position.copy(o);orb.scale.setScalar(.2+u*.8);j.rig.position.y=u*.12;burst(o,1,g,.8,.3,0,.4)});pose(f,{armR:[-.75,0,0],rig:[.15,0,0]},.1);sfx.swish();const e=q.clone().setY(.6);await run(.16,u=>orb.position.lerpVectors(o,e,u),'in');orb.visible=false;flash(q,g,24);sfx.boom();burst(e,40,g,2.4,2,2,.7);shake=.1}
    else if(f.t===4){await pose(f,{armL:[-2.9,0,.1],armR:[-2.9,0,-.1],rig:[-.18,0,0]},.38,'out');await wait(.08);await pose(f,{armL:[-1.0,0,.25],armR:[-1.0,0,-.25],rig:[.32,0,0]},.13,'in');sfx.boom();shake=.22;wave(q,'#ffb080',2.6,.6);burst(q.clone().setY(.1),34,'#9a7360',2.6,1.4,3,.9)}
    else if(f.t===5){sfx.magic();const a=P.clone();pose(f,{armR:[-2.4,0,.6],armL:[-2.2,0,-.7]},.35);await run(.38,u=>{P.y=u*.55;burst(P.clone().setY(.3),1,g,.7,.6,0,.5)},'out');const y=j.rig.rotation.y;wave(a,g,2,.5);sfx.swish();pose(f,{armR:[-1.45,0,.2]},.3);const b=q.clone().addScaledVector(dir,-.6);b.y=.1;const c=P.clone();await run(.34,u=>{j.rig.rotation.y=y+u*PI*4;P.lerpVectors(c,b,u);burst(P.clone().setY(.8),2,g,1.5,.6,1,.4)},'in');j.rig.rotation.y=y;hit();flash(q,g,18)}
    else{await pose(f,{armR:[-1.6,0,1.35],armL:[-1.2,0,.5],rig:[0,-.75,0]},.4,'out');sfx.swish();await pose(f,{armR:[-1.45,0,-.9],armL:[-.9,0,-.6],rig:[.1,.75,0]},.16,'in');hit();sfx.boom()}
  }
  // ruch figury: droga, walka, zajęcie pola
  async function move(f,from,to,victim){
    f.busy=1;const B=pos(to),A=f.root.position.clone();
    if(calm){if(victim)victim.root.removeFromParent();f.root.position.copy(B);f.busy=0;return}
    if(!victim){f.t===2?await leap(f,B):await walk(f,B)}
    else{const Vp=victim.root.position.clone(),dir=Vp.clone().sub(A).setY(0).normalize(),gap=({1:.68,2:1.15,3:1.45,4:.72,5:1.3,6:.8})[f.t],stop=Vp.clone().addScaledVector(dir,-gap),far=A.distanceTo(Vp)>gap+.05;victim.busy=1;victim.badge.visible=false;
      if(opt.cine)cine(Vp,dir);turn(victim,ang(Vp,A),.35);
      if(victim.j.armL&&victim.t!==4)pose(victim,{armL:[-1.35,.2,.15]},.3);
      if(far)f.t===2?await leap(f,stop,1.2):await walk(f,stop,1.15);else await turn(f,ang(A,Vp));
      if(opt.cine)await wait(.15);
      await strike(f,victim,dir);const d=die(victim,dir,f.t);await wait(.2);rest(f,.3);const y=f.root.position.y;if(y)run(.2,u=>f.root.position.y=y*(1-u));await d;await wait(.25);uncine();await walk(f,B)}
    await turn(f,f.home,.22);rest(f,.15);f.busy=0;
  }
  async function salute(f,king){ // szach: atakujący grozi, król chwieje się
    if(calm)return;sfx.horn();const p=king.root.position;wave(p,'#ff4a3a',1.6,.8);
    await Promise.all([(async()=>{if(!f)return;f.busy=1;await turn(f,ang(f.root.position,p),.2);const n=f.t===2?{rig:[-.5,0,0],l1:[-1.3,0,0],l2:[-1.1,0,0]}:{armR:[-1.7,0,0],rig:[.1,0,0]};await pose(f,n,.22,'out');await wait(.3);rest(f,.25);await turn(f,f.home,.25);f.busy=0})(),
      (async()=>{king.busy=1;await pose(king,{armL:[-1.9,0,.4],head:[-.2,0,0],rig:[-.15,0,0]},.2,'out');for(let i=0;i<3;i++)await run(.12,u=>king.j.rig.position.x=Math.sin(u*PI*2)*.03);await rest(king,.25);king.busy=0})()]);
  }
  async function fall(king,win){ // mat: król upuszcza miecz, klęka, korona spada
    king.busy=1;const j=king.j;sfx.lose();if(opt.cine&&!calm)cine(king.root.position,new V(0,0,king.s==='w'?-1:1));
    await pose(king,{armR:[0,0,.35],head:[.45,0,0]},.5);await run(.45,u=>j.rig.position.y=-.2*u,'in');pose(king,{legL:[-1.35,0,0],legR:[.9,0,0],rig:[.28,0,0]},.3);sfx.step(1);await wait(.35);
    j.crown.updateMatrixWorld(true);const c=j.crown,w=c.getWorldPosition(new V()),q=c.getWorldQuaternion(new THREE.Quaternion()),k=king.root.scale.x;S.add(c);c.position.copy(w);c.quaternion.copy(q);c.scale.setScalar(k);extra.push(c);
    const e=w.clone().add(new V(.5,0,king.s==='w'?-.45:.45));await run(.4,u=>{c.position.lerpVectors(w,e,u);c.position.y=w.y*(1-u*u)+.12*u*u;c.rotation.x+=.15},'lin');sfx.clang();const cy=c.position.clone(),e2=cy.clone().add(new V(.35,0,.2));run(.8,u=>{c.position.lerpVectors(cy,e2,u);c.rotation.z+=.12*(1-u)},'out');await wait(.9);
    win?.();uncine();
  }
  const cheer=async L=>{if(calm)return;L.forEach(async f=>{f.busy=1;await wait(Math.random()*.5);for(let i=0;i<4;i++){const P=f.t===2?{rig:[-.45,0,0],l1:[-1.2,0,0],l2:[-1,0,0]}:{armR:[-2.8,0,.1]};pose(f,P,.2,'out');await run(.36,u=>f.root.position.y=Math.sin(u*PI)*(f.t===4?.08:.18));await rest(f,.2)}f.busy=0})};
  const bow=L=>{if(!calm)L.forEach(f=>{f.busy=1;pose(f,f.t===2?{head:[.6,0,0]}:{head:[.55,0,0],rig:[.12,0,0]},.9)})};
  let extra=[];
  // kamera
  const C={th:0,ph:.66,z:1,cw:0,cp:new V(),ct:new V(0,.3,0),cwT:0},pc0=new V(),pl=new V(),tm=new V();
  function cine(p,dir){const s=new V(-dir.z,0,dir.x),me=cam.position.clone().sub(p).setY(0).normalize();if(s.dot(me)<0)s.negate();s.addScaledVector(me,.55).normalize();const n=cam.aspect<1?4.6:3.9;C.cp.copy(p).addScaledVector(dir,-.35).addScaledVector(s,n*.8);C.cp.y=n*.56;C.ct.copy(p).addScaledVector(dir,-.35);C.ct.y=.45;C.cwT=1}
  const uncine=()=>C.cwT=0;
  let fitR=14;
  function fit(){const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio||1,w<700?2:1.75));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();refit()}
  function refit(){const ph=opt.top?.02:C.ph;let r=7;const v=new V();for(;r<40;r+=.4){place(r,ph,cam.position);cam.lookAt(0,opt.top?0:.25,0);cam.updateMatrixWorld();let ok=true;for(const x of[-4.6,4.6])for(const z of[-4.6,4.6])for(const y of[0,Math.abs(z)<9&&!opt.top?.9:0]){v.set(x,y,z).project(cam);if(Math.abs(v.x)>.99||Math.abs(v.y)>.97)ok=false}if(ok)break}fitR=r}
  const place=(r,ph,o)=>{const th=(opt.flip?PI:0)+(opt.top?0:C.th);o.set(Math.sin(th)*Math.sin(ph)*r,Math.cos(ph)*r,Math.cos(th)*Math.sin(ph)*r)};
  new ResizeObserver(fit).observe(wrap);
  // znaczniki
  const marks=new THREE.Group(),arrows=new THREE.Group();S.add(marks,arrows);const disc=new THREE.CircleGeometry(.17,28).rotateX(-PI/2),halo=new THREE.RingGeometry(.4,.47,40).rotateX(-PI/2),quad=new THREE.PlaneGeometry(.96,.96).rotateX(-PI/2),mm={};
  const bm=(c,o)=>mm[c+o]||(mm[c+o]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,fog:false,toneMapped:false}));
  function setMarks(L){marks.clear();L.forEach(([s,k],i)=>{const [g,m,y]=({sel:[quad,bm('#ffd24a',.55),.012],dot:[disc,bm('#2f9e57',.95),.03],hit:[halo,bm('#2f9e57',1),.03],last:[quad,bm('#f2c14e',.28),.008],danger:[halo,bm('#ff3b2f',1),.026],loot:[halo,bm('#ffc93c',1),.026],check:[quad,bm('#ff2a1f',.6),.014],cur:[halo,bm('#ffffff',.9),.034],hint:[quad,bm('#46c06e',.5),.016]})[k];const o=new THREE.Mesh(g,m);o.position.copy(pos(s));o.position.y=y;o.userData.k=k;marks.add(o)})}
  function setArrows(L){arrows.clear();for(const[a,b,c,n]of L){const A=pos(a),B=pos(b),d=A.distanceTo(B),s=new THREE.Shape(),w=.075,e=d-.16;s.moveTo(-w,.28);s.lineTo(-w,e-.3);s.lineTo(-.22,e-.3);s.lineTo(0,e);s.lineTo(.22,e-.3);s.lineTo(w,e-.3);s.lineTo(w,.28);const m=new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.88,side:2,depthTest:false,fog:false,toneMapped:false}));m.position.set(A.x,.05,A.z);m.rotation.y=ang(A,B);m.renderOrder=5;arrows.add(m);
      if(n){const t=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(64,64,g=>{g.fillStyle=c;g.beginPath();g.arc(32,32,30,0,7);g.fill();g.fillStyle='#1c1014';g.font='700 42px "Alegreya Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,32,35)}),depthTest:false,fog:false,toneMapped:false}));t.position.copy(A).lerp(B,.5).setY(.12);t.scale.setScalar(.5);t.renderOrder=6;arrows.add(t)}}}
  // symbole nad figurami
  const GL=['','\u265F','\u265E','\u265D','\u265C','\u265B','\u265A'],bt={};
  function badge(f){const k=f.s+f.t;bt[k]=bt[k]||new THREE.SpriteMaterial({map:tex(96,96,g=>{g.fillStyle=f.s==='w'?'#fbf3e0':'#1d1a20';g.beginPath();g.arc(48,48,44,0,7);g.fill();g.lineWidth=5;g.strokeStyle=f.s==='w'?'#2b67b0':'#e0404a';g.stroke();g.fillStyle=f.s==='w'?'#1b2f4d':'#ffe3d6';g.font='62px "Segoe UI Symbol","Apple Symbols","Noto Sans Symbols2","DejaVu Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(GL[f.t]+'\uFE0E',48,52)}),depthTest:false,fog:false,toneMapped:false});const s=new THREE.Sprite(bt[k]);s.renderOrder=4;f.badge=s;f.root.add(s)}
  // figury na planszy
  let figs=new Map();
  function setup(board){army.clear();bits.forEach(b=>S.remove(b.m));extra.forEach(o=>S.remove(o));bits=[];extra=[];tw=[];figs=new Map();orb.visible=false;fx.intensity=0;C.cwT=0;for(let s=0;s<120;s++)if(!(s&136)&&board[s])put(s,board[s])}
  function put(s,p){const f=Figury.make(Math.abs(p),p>0?'w':'b');f.root.position.copy(pos(s));f.root.rotation.y=f.home;const h=new THREE.Mesh(hitG,hitM);h.scale.set(1,f.h,1);h.position.y=f.h/2;h.visible=false;f.hit=h;f.root.add(h);badge(f);f.badge.visible=false;army.add(f.root);figs.set(s,f);return f}
  const hitG=new THREE.CylinderGeometry(.3,.34,1,8),hitM=new THREE.MeshBasicMaterial();
  async function promote(s,p){const o=figs.get(s),P=pos(s),g=Figury.PAL[o.s].glow;if(!calm){sfx.magic();wave(P,g,1.8,.7);await run(.5,u=>{o.root.rotation.y=o.home+u*u*9;o.root.scale.setScalar(1-u*.6);burst(P.clone().setY(.5),2,g,1,1.4,0,.6)})}o.root.removeFromParent();const f=put(s,p),k=f.root.scale.x;if(!calm){flash(P,g,22);await run(.4,u=>f.root.scale.setScalar(k*Math.max(.05,u)),'back')}}
  // wskazywanie
  const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),pln=new THREE.Plane(new V(0,1,0),0);
  function pick(x,y){const b=cv.getBoundingClientRect();pt.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);ray.setFromCamera(pt,cam);const out=[];const L=[...figs].map(([s,f])=>{f.hit.userData.s=s;return f.hit}),h=opt.top?[]:ray.intersectObjects(L,false);if(h[0])out.push(h[0].object.userData.s);if(ray.ray.intersectPlane(pln,tm)){const f=Math.round(tm.x+3.5),r=Math.round(3.5-tm.z);if(f>=0&&f<8&&r>=0&&r<8)out.push(r*16+f)}return out}
  let onTap=()=>{};const ptr=new Map();let moved=0,pd=0;
  cv.addEventListener('pointerdown',e=>{audio();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;else{moved=99;const[a,b]=[...ptr.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}});
  cv.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];if(ptr.size===2){ptr.set(e.pointerId,[e.clientX,e.clientY]);const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);C.z=Math.min(1.35,Math.max(.4,C.z*pd/d));pd=d;return}moved+=Math.abs(dx)+Math.abs(dy);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(moved>10&&!opt.top){C.th-=dx*.007;C.ph=Math.min(1.25,Math.max(.2,C.ph-dy*.005))}});
  const up=e=>{if(!ptr.delete(e.pointerId))return;if(e.type==='pointerup'&&moved<=10&&!ptr.size)onTap(pick(e.clientX,e.clientY));else if(!ptr.size&&!opt.top)refit()};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();C.z=Math.min(1.35,Math.max(.4,C.z*(1+e.deltaY*.001)))},{passive:false});
  let lt=0,rr=14;
  function step(dt){
    now+=dt;const L=tw;tw=[];for(const x of L){x.t+=dt;const u=Math.min(1,x.t/x.d);x.f(x.e(u));if(u<1)tw.push(x);else x.r()}
    if(!calm)for(const f of figs.values()){if(f.busy)continue;const t=now+f.ph;f.j.head&&(f.j.head.rotation.y=Math.sin(t*.55)*.16);f.j.rig.position.y=f.t===3||f.t===5?.02+Math.sin(t*1.5)*.02:0;f.j.rig.scale.y=1+Math.sin(t*1.8)*.008;if(f.sel)f.j.rig.position.y+=.06+Math.sin(now*5)*.03}
    const bs=opt.top||opt.badge;for(const f of figs.values())if(f.badge.visible=bs){if(opt.top){f.badge.position.set(0,.05,0);f.badge.scale.setScalar(.86/f.root.scale.x)}else{f.badge.position.set(0,f.h+.32,0);f.badge.scale.setScalar(.36)}}
    bits=bits.filter(b=>{b.l-=dt;if(b.l<=0){S.remove(b.m);return false}b.v.y-=b.g*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=b.w.x*dt;b.m.rotation.y+=b.w.y*dt;b.m.rotation.z+=b.w.z*dt;if(b.m.position.y<.05&&b.g>0){b.m.position.y=.05;b.v.y*=-.32;b.v.x*=.6;b.v.z*=.6;b.w.multiplyScalar(.5)}if(b.l<.5)b.m.scale.setScalar(b.s*b.l*2);return true});
    for(let i=0;i<PN;i++){const p=pv[i];if(p.l<=0)continue;p.l-=dt;p.y-=p.g*dt;pp[i*3]+=p.x*dt;pp[i*3+1]=Math.max(.02,pp[i*3+1]+p.y*dt);pp[i*3+2]+=p.z*dt;const k=Math.max(0,p.l/p.m);pc[i*3]=p.c.r*k;pc[i*3+1]=p.c.g*k;pc[i*3+2]=p.c.b*k;if(p.l<=0)pp[i*3+1]=-99}pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
    flames.forEach((s,i)=>s.scale.setScalar(2+Math.sin(now*9+i*2)*.15+Math.sin(now*23+i)*.1));
    marks.children.forEach(o=>{if(/danger|check|cur|loot/.test(o.userData.k)&&!calm)o.scale.setScalar(1+Math.sin(now*4)*.04)});
    rr+=(fitR*C.z-rr)*Math.min(1,dt*5);place(rr,opt.top?.02:C.ph,pc0);C.cw+=(C.cwT-C.cw)*Math.min(1,dt*4.5);const w=C.cw*C.cw*(3-2*C.cw);cam.position.lerpVectors(pc0,C.cp,w);pl.set(0,opt.top?0:.25,0).lerp(C.ct,w);
    if(shake>.002&&!calm){cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;shake*=Math.pow(.02,dt)}cam.lookAt(pl);
  }
  function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-lt)/1000||0);lt=t;if(!Scena.hold){step(dt);R.render(S,cam)}}
  const start=()=>{fit();rr=fitR;requestAnimationFrame(loop)};
  return{opt,start,setup,move,leap,salute,fall,cheer,bow,promote,setMarks,setArrows,sfx,audio,pos,refit:()=>{C.th=0;C.z=1;refit()},resetCam:()=>{C.th=0;C.z=1;C.ph=.66;refit()},get figs(){return figs},set tap(f){onTap=f},step,draw:()=>R.render(S,cam),hold:false,cam,C,calm};
})();
