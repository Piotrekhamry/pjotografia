// Scena, kamera, efekty i choreografia walk
const Scena=(()=>{
  const V=THREE.Vector3,PI=Math.PI,cv=document.getElementById('cv'),wrap=document.getElementById('stage');
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const opt={cine:true,sound:true,badge:false,top:false,speed:1,flip:false};
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,120);
  const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  // niebo o zmierzchu
  const sky=tex(1024,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);[[0,'#23272d'],[.28,'#454b53'],[.43,'#7d8288'],[.5,'#b9b4a8'],[.54,'#5b5c5f'],[1,'#2a2b2e']].forEach(s=>q.addColorStop(...s));g.fillStyle=q;g.fillRect(0,0,w,h);
    for(let i=0;i<150;i++){g.fillStyle=`rgba(255,235,220,${Math.random()*.7})`;g.fillRect(Math.random()*w,Math.random()*h*.3,1.4,1.4)}
    for(const[c,b,a]of[['#777b80',262,40],['#54585e',272,28]]){g.fillStyle=c;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8){const u=x/w*PI*2;g.lineTo(x,b-a*(.5+.5*Math.sin(u*5+b))*(.6+.4*Math.sin(u*11))-6*Math.sin(u*23))}g.lineTo(w,h);g.fill()}
    g.fillStyle='#3a3d42';for(const x of[120,390,640,900]){g.fillRect(x,226,70,60);g.fillRect(x-8,206,18,80);g.fillRect(x+60,212,18,74);g.fillRect(x+26,190,20,60);for(const[a,b,k]of[[x-8,206,18],[x+60,212,18],[x+26,190,20]]){g.beginPath();g.moveTo(a-3,b);g.lineTo(a+k/2,b-22);g.lineTo(a+k+3,b);g.fill()}}});
  sky.mapping=THREE.EquirectangularReflectionMapping;S.background=sky;S.fog=new THREE.Fog('#53565a',18,48);
  {const p=new THREE.PMREMGenerator(R);const e=new THREE.Scene();e.background=new THREE.Color('#7d8084');const L=(x,y,z,s,c)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(5)}));m.position.set(x,y,z);e.add(m)};L(5,7,5,2,'#fff0dc');L(-7,3,-4,1.6,'#ff9a70');L(4,5,-7,1.4,'#a8c8ff');S.environment=p.fromScene(e,.04).texture}
  const sun=new THREE.DirectionalLight('#fff3e2',2.7);sun.position.set(6,11,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6.5,right:6.5,top:6.5,bottom:-6.5,near:2,far:26});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;S.add(sun);
  const rim=new THREE.DirectionalLight('#b9cbe0',1.5);rim.position.set(-7,5,-8);S.add(rim);S.add(new THREE.HemisphereLight('#c4ccd6','#46423e',.8));
  const sm=(c,r=.9,m=0,k=2.4)=>Figury.stone(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),{k,bump:.02,crack:.45});
  const M=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;S.add(o);return o};
  // plansza
  {const g=new THREE.BoxGeometry(.975,.2,.975),d=new THREE.Object3D();for(const dark of[0,1]){const I=new THREE.InstancedMesh(g,sm('#fff',.85,0,2.2),32);let i=0;for(let r=0;r<8;r++)for(let f=0;f<8;f++)if(((r+f)&1)===(dark?0:1)){d.position.set(f-3.5,-.1,3.5-r);d.updateMatrix();I.setMatrixAt(i,d.matrix);const c=new THREE.Color(dark?'#4d4a46':'#989184');c.offsetHSL(0,0,(Math.random()-.5)*.05);I.setColorAt(i++,c)}I.receiveShadow=true;S.add(I)}
   M(new THREE.BoxGeometry(8.05,.1,8.05),sm('#1b1b1c'),0,-.16);
   const fr=sm('#4a4744'),tr=sm('#7f6c4b',.6,.35);for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const h=a?[.72,.34,9.44]:[8.0,.34,.72];M(new THREE.BoxGeometry(...h),fr,a*4.36,-.16,b*4.36).castShadow=true;const k=a?[.045,.03,8.09]:[8.0,.03,.045];M(new THREE.BoxGeometry(...k),tr,a*4.025,.02,b*4.025)}
   for(const x of[-4.36,4.36])for(const z of[-4.36,4.36]){M(new THREE.CylinderGeometry(.2,.26,.12,8),tr,x,.06,z).castShadow=true;M(new THREE.OctahedronGeometry(.15),new THREE.MeshStandardMaterial({color:'#ffb27a',emissive:'#ff7a3c',emissiveIntensity:1.3}),x,.27,z)}
   const tx=(s)=>{const t=tex(64,64,g=>{g.fillStyle='#e6dfd0';g.font='600 46px "Alegreya Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,32,35)});return new THREE.MeshBasicMaterial({map:t,transparent:true})},pg=new THREE.PlaneGeometry(.44,.44).rotateX(-PI/2);
   for(let i=0;i<8;i++){const a=tx('abcdefgh'[i]),n=tx(i+1);for(const s of[1,-1]){const o=M(pg,a,i-3.5,.018,s*4.36),q=M(pg,n,-s*4.36,.018,3.5-i);if(s<0)o.rotation.y=q.rotation.y=PI}}
   M(new THREE.BoxGeometry(10.4,.5,10.4),sm('#5d5a56',.95,0,1.2),0,-.56).castShadow=true;M(new THREE.BoxGeometry(11.6,.5,11.6),sm('#4b4947',.95,0,1.1),0,-1.0).castShadow=true;
   M(new THREE.CircleGeometry(46,40).rotateX(-PI/2),sm('#4c4b4a',.95,0,.8),0,-1.24)}
  // ruiny dziedzińca
  const flames=[];const glowT=tex(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.3,'rgba(255,255,255,.5)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
  {const st=sm('#7f7a73',.95,0,1.6),dk=sm('#55524e',.95,0,1.6);for(let i=0;i<12;i++){const a=(i+.5)/12*PI*2,r=11.5,x=Math.sin(a)*r,z=Math.cos(a)*r,h=[1.2,3.4,2.1,.7,2.9,1.6][i%6];M(new THREE.BoxGeometry(1.5,.4,1.5),dk,x,-1.05,z);M(new THREE.CylinderGeometry(.5,.6,h,8),st,x,h/2-.85,z).castShadow=true;const c=M(new THREE.BoxGeometry(1.2,.3,1.2),dk,x,h-.75,z);c.rotation.y=a;c.rotation.z=i%4===3?.2:0;
     if(i%3===1){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:'#ff9a4a',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.set(x,h-.25,z);s.scale.setScalar(2.2);S.add(s);flames.push(s)}}}
  // cząstki
  const PN=420,pp=new Float32Array(PN*3).fill(-99),pc=new Float32Array(PN*3),pv=[],pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:.2,map:glowT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pts.frustumCulled=false;S.add(pts);let pi=0;for(let i=0;i<PN;i++)pv.push({l:0});
  function burst(p,n,col,sp=1.6,up=1.4,g=3,life=.8){const c=new THREE.Color(col);for(let k=0;k<n;k++){const i=pi=(pi+1)%PN,a=Math.random()*PI*2,s=Math.random()*sp;pp.set([p.x+Math.cos(a)*.08,p.y,p.z+Math.sin(a)*.08],i*3);pv[i]={x:Math.cos(a)*s,y:Math.random()*up,z:Math.sin(a)*s,g,l:life*(.5+Math.random()*.6),m:life,c}}}
  // kurz: osobne, matowe obłoki
  const DN=260,dp=new Float32Array(DN*3).fill(-99),dc=new Float32Array(DN*4),dv=[],dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('color',new THREE.BufferAttribute(dc,4));for(let i=0;i<DN;i++)dv.push({l:0});let di=0;
  const dpts=new THREE.Points(dg,new THREE.PointsMaterial({size:.75,map:glowT,vertexColors:true,transparent:true,depthWrite:false}));dpts.frustumCulled=false;S.add(dpts);
  function dust(p,n,sp=1,up=.5,life=1.1){for(let k=0;k<n;k++){const i=di=(di+1)%DN,a=Math.random()*PI*2,s=sp*(.3+Math.random()*.7);dp.set([p.x+Math.cos(a)*.15,p.y+.05,p.z+Math.sin(a)*.15],i*3);dv[i]={x:Math.cos(a)*s,y:Math.random()*up,z:Math.sin(a)*s,l:life*(.6+Math.random()*.6),m:life};const c=.5+Math.random()*.2;dc.set([c,c*.97,c*.92,0],i*4)}}
  // tweeny
  let tw=[],now=0;const ease={io:u=>u<.5?2*u*u:1-2*(1-u)*(1-u),in:u=>u*u,out:u=>1-(1-u)*(1-u),lin:u=>u,back:u=>{const c=1.7;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)}};
  const run=(d,f,e='io')=>new Promise(r=>{tw.push({t:0,d:Math.max(.001,d/opt.speed),f,e:ease[e],r})}),wait=d=>run(d,()=>{});
  const pose=(f,P,d,e='io')=>{const L=[];for(const n in P){const o=f.j[n];if(!o)continue;L.push([o.rotation,o.rotation.toArray().slice(0,3),P[n]||f.S[n].r])}return run(d,u=>{for(const[o,a,b]of L)o.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u)},e)};
  const rest=(f,d=.25)=>{const P={};for(const n in f.S)P[n]=f.S[n].r;const y=f.j.rig.position.clone();run(d,u=>f.j.rig.position.copy(y).multiplyScalar(1-u));return pose(f,P,d)};
  const turn=(f,a,d=.2)=>{const s=f.root.rotation.y;let k=(a-s)%(PI*2);if(k>PI)k-=PI*2;if(k<-PI)k+=PI*2;if(Math.abs(k)<.02)return Promise.resolve();return run(d,u=>f.root.rotation.y=s+k*u)};
  const pos=s=>new V((s&7)-3.5,0,3.5-(s>>4)),ang=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  // dźwięk
  let ac,nb;const audio=()=>{if(!opt.sound||calm&&0)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}}catch(e){}};
  const noise=(f,d,v,q=1,ty='bandpass',to,dl=0)=>{if(!ac||!nb||!opt.sound)return;const t=ac.currentTime+dl,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random()*.5);s.stop(t+d)};
  const tone=(f,d,v,ty='sine',to,dl=0)=>{if(!ac||!opt.sound)return;const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)};
  const sfx={step:h=>{noise(h?95:170,h?.3:.2,h?.9:.5,1,'lowpass',45);tone(h?58:78,.2,h?.4:.2,'sine',32);if(h)noise(1400,.09,.05)},grind:()=>noise(320,.42,.2,.8,'bandpass',150),clang:()=>{noise(1700,.14,.5,.7);noise(260,.35,.7,.8,'lowpass',60);tone(95,.3,.45,'sine',38);tone(640,.12,.05,'triangle')},swish:()=>noise(240,.3,.3,1.2,'bandpass',700),crash:()=>{noise(700,1,.75,.6,'lowpass',60);tone(62,.6,.6,'sine',26);for(let i=0;i<7;i++)noise(500+Math.random()*1500,.09,.22,1,'bandpass',200,.08+i*.09+Math.random()*.06)},magic:()=>{tone(420,.6,.12,'sine',1500);tone(630,.6,.07,'triangle',2100)},boom:()=>{tone(120,.5,.5,'sine',30);noise(500,.5,.4,.7,'lowpass',60)},horn:()=>{for(const f of[196,294])tone(f,.7,.1,'sawtooth')},win:()=>[262,330,392,523].forEach((f,i)=>tone(f,.5,.12,'triangle',0,i*.16)),lose:()=>[330,294,247,196].forEach((f,i)=>tone(f,.6,.12,'triangle',0,i*.22)),tick:()=>tone(560,.07,.05,'triangle')};
  // odłamki
  let bits=[];
  function debris(f,dir,o={}){const sp=o.sp??1.6,L=Figury.shatter(f);f.root.removeFromParent();for(const m of L){S.add(m);const y=m.position.y;bits.push({m,v:new V(dir.x*sp*(.4+Math.random())+(Math.random()-.5)*(o.sd??1.6),(o.up??1.6)*(.3+Math.random())*(.5+y*.6),dir.z*sp*(.4+Math.random())+(Math.random()-.5)*(o.sd??1.6)),w:new V((Math.random()-.5)*9,(Math.random()-.5)*9,(Math.random()-.5)*9),l:2.3+Math.random()*.9,g:o.g??11,s:m.scale.x})}
    const c=f.root.position.clone();for(let i=0;i<14;i++){const m=Figury.rock(f.s),a=Math.random()*PI*2;m.position.set(c.x+Math.cos(a)*.15,.15+Math.random()*f.h*.8,c.z+Math.sin(a)*.15);S.add(m);bits.push({m,v:new V(Math.cos(a)*1.3+dir.x*sp*.6,Math.random()*1.8,Math.sin(a)*1.3+dir.z*sp*.6),w:new V(Math.random()*8-4,Math.random()*8-4,Math.random()*8-4),l:2+Math.random(),g:11,s:m.scale.x})}
    dust(c,34,1.7,.9,1.5);c.y=.5;dust(c,14,.8,.8,1.3);shake=Math.max(shake,.17);wave(f.root.position,'#cfc8ba',1.7,.45)}
  let shake=0;const army=new THREE.Group();S.add(army);
  // światła efektów
  const fx=new THREE.PointLight('#fff',0,5);fx.position.y=1;S.add(fx);
  const orb=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));orb.visible=false;S.add(orb);
  const ringG=new THREE.RingGeometry(.82,1,40).rotateX(-PI/2);
  function wave(p,c,r=2,d=.5){const o=c==='#cfc8ba'?.16:.6;const m=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(p.x,.04,p.z);army.add(m);run(d,u=>{m.scale.setScalar(.1+u*r);m.material.opacity=o*(1-u)},'out').then(()=>army.remove(m))}
  const flash=(p,c,i=14)=>{fx.position.set(p.x,.9,p.z);fx.color.set(c);run(.45,u=>fx.intensity=i*(1-u),'out')};

  // piesi: płynny chód z pracą kolan, bioder, rąk i peleryny
  async function walk(f,to,fast=1){
    const r=f.root,a=r.position.clone(),d=a.distanceTo(to);if(d<.01)return;if(f.t===4)return roll(f,[a,to],fast);if(f.t===3)return fly(f,to);if(f.t===2)return trot(f,to);await turn(f,ang(a,to),.28);
    const j=f.j,big=f.t===6,L=f.S.legL.p[1]*r.scale.x,A=big?.52:f.t===5?.5:.55,sp=({1:1.25,5:1.55,6:1.15})[f.t]*fast,T=Math.min(d/sp,f.t===5?3.6:3)+.15,steps=Math.max(1,Math.min(Math.round(T*3),Math.round(d/(2*L*Math.sin(A))))),aL=f.S.armL.r,aR=f.S.armR.r;let last=-1;
    await run(T,u=>{const g=u*steps*PI,env=Math.min(1,u*steps*2,(1-u)*steps*2),s=Math.sin(g),c=Math.cos(g);r.position.lerpVectors(a,to,u);
      j.legL.rotation.x=-A*s*env;j.legR.rotation.x=A*s*env;j.shinL.rotation.x=(Math.max(0,c)*1.05+.08)*env;j.shinR.rotation.x=(Math.max(0,-c)*1.05+.08)*env;
      j.rig.position.y=-L*(1-Math.cos(A*s))*.8*env;j.rig.rotation.set(.05*env,s*(f.t===5?.13:.1)*env,c*(big?.045:f.t===5?.035:.04)*env);j.head.rotation.y=-s*.1*env;j.head.rotation.x=-.03*env;
      j.armL.rotation.x=aL[0]+s*(f.t===1?.2:.55)*env;j.armR.rotation.x=aR[0]-s*.16*env;
      if(j.cape)j.cape.rotation.x=f.S.cape.r[0]+(.26+Math.abs(c)*.1)*env;if(j.cape)j.cape.rotation.z=s*.07*env;if(j.skirt)j.skirt.rotation.set(.1*env,-s*.1*env,-s*.05*env);
      const k=Math.floor(u*steps-.5);if(k!==last&&k>=0&&k<steps){last=k;sfx.step(big);dust(r.position,big?7:4,big?1:.6,.25,.8);shake=Math.max(shake,big?.06:.02)}},'lin');
    await rest(f,.22);
  }
  // koń: stęp po przekątnej, nogi zginają się w nadgarstkach
  async function trot(f,to){
    const r=f.root,j=f.j,a=r.position.clone(),d=a.distanceTo(to),n=Math.max(1,Math.round(d*1.4));await turn(f,ang(a,to),.25);let last=-1;
    await run(d/1.5+.2,u=>{const g=u*n*PI*2,e=Math.min(1,u*5,(1-u)*5);r.position.lerpVectors(a,to,u);[[1,0],[4,.35],[2,PI],[3,PI+.35]].forEach(([i,o])=>{j['l'+i].rotation.x=-.45*Math.sin(g+o)*e;j['k'+i].rotation.x=Math.max(0,Math.cos(g+o))*.9*e});
      j.rig.position.y=Math.abs(Math.sin(g))*.025*e;j.rig.rotation.x=Math.sin(g*2)*.025*e;j.head.rotation.x=Math.sin(g*2+1)*.07*e;j.rider.rotation.x=-Math.sin(g*2)*.04*e;const k=Math.floor(u*n*2);if(k!==last){last=k;sfx.step(0);dust(r.position,3,.6,.2,.7)}},'lin');
    await rest(f,.2);
  }
  // wieża oblężnicza: toczy się bezwładnie, kołysze na łączeniach płyt
  async function roll(f,P,fast=1){
    const r=f.root,j=f.j,W=[j.w1,j.w2,j.w3,j.w4],C3=P.length>2?new THREE.CatmullRomCurve3(P):new THREE.LineCurve3(P[0],P[1]),len=C3.getLength(),p=new V(),q=new V();
    const spin=(x)=>W.forEach(w=>w.rotation.x+=x);
    C3.getTangentAt(0,q);const h=Math.atan2(q.x,q.z),k0=r.rotation.y;sfx.grind();run(.5,()=>{j.w1.rotation.x+=.03;j.w3.rotation.x+=.03;j.w2.rotation.x-=.03;j.w4.rotation.x-=.03});await turn(f,h,Math.abs(h-k0)<.05?.01:.5);
    let was=0,seam=0;await run(Math.min(len/(1.35*fast),3.3)+.45,u=>{C3.getPointAt(u,p);r.position.copy(p);if(P.length>2&&u<1){C3.getTangentAt(u,q);r.rotation.y=Math.atan2(q.x,q.z)}const s=u*len;spin((s-was)/.127);const v=(s-was)*60;was=s;
      j.rig.rotation.x=.045*Math.sin(u*PI*2)+Math.sin(s*9)*.012;j.rig.rotation.z=Math.sin(s*6.3)*.018;j.rig.position.y=Math.abs(Math.sin(s*PI))*.01;j.head.rotation.y=Math.sin(s*2)*.12;if(j.bridge)j.bridge.rotation.x=-.06+Math.abs(Math.sin(s*7))*.05;
      if(Math.floor(s*2)!==seam){seam=Math.floor(s*2);sfx.grind();if(seam%2){sfx.step(1);shake=Math.max(shake,.05)}}if(v>.3&&Math.random()<.5)dust(r.position,1,.5,.2,.9)},'io');
    sfx.step(1);dust(r.position,8,.9,.25,.9);await run(.3,u=>{j.rig.rotation.x=.05*Math.sin(u*PI)*(1-u)});await rest(f,.15);
  }
  const castle=(f,to)=>{const a=f.root.position.clone(),m=a.clone().lerp(to,.5),z=(f.s==='w'?1:-1)*.85;const e=a.clone().lerp(to,.22),g=a.clone().lerp(to,.78);e.z+=z*.8;m.z+=z;g.z+=z*.8;return roll(f,[a,e,m,g,to.clone()])};
  // goniec: wzbija się, szybuje pochylony z rozpostartą peleryną i opada
  async function fly(f,to){
    const r=f.root,a=r.position.clone(),d=a.distanceTo(to),j=f.j,g=Figury.PAL[f.s].glow,H=Math.min(1.15,.45+d*.22),lean=Math.min(1.05,.45+d*.2);await turn(f,ang(a,to),.28);
    await run(.24,u=>j.rig.position.y=.05-.08*Math.sin(u*PI/2));sfx.swish();dust(a,14,1.3,.3,1);wave(a,g,1.1,.5);
    pose(f,{wingL:[.35,0,-1.2],wingR:[.35,0,1.2],armL:[.35,0,-.75],armR:[-1.5,0,.1],head:[-.35,0,0]},.35,'out');let n=0;
    await run(.75+d*.2,u=>{const m=u<.5?2*u*u:1-2*(1-u)*(1-u);r.position.lerpVectors(a,to,m);r.position.y=H*Math.pow(Math.sin(u*PI),.75);const e=Math.sin(Math.min(1,u*1.15)*PI);j.rig.rotation.x=lean*e-(u>.85?.16*Math.sin((u-.85)/.15*PI):0);j.rig.rotation.z=Math.sin(u*PI*2)*.12;
      const w=Math.sin(u*(5+d*1.6))*.28;j.wingL.rotation.z=-1.2-w;j.wingR.rotation.z=1.2+w;if(++n%2)burst(r.position.clone().setY(r.position.y+.15),1,g,.35,.2,.4,.8)},'lin');
    r.position.y=0;sfx.step(0);dust(to,16,1.4,.25,1);shake=Math.max(shake,.04);j.rig.position.y=0;await pose(f,{wingL:[.5,0,-.5],wingR:[.5,0,.5],rig:[-.06,0,0]},.12);await rest(f,.3);
  }
  async function leap(f,to,h=1.35){ // ciężki przeskok: przysiad, wybicie, uderzenie o ziemię
    const r=f.root,a=r.position.clone(),d=a.distanceTo(to),j=f.j;await turn(f,ang(a,to),.32);
    if(f.t===2)await pose(f,{rig:[.12,0,0],l1:[-.3,0,0],k1:[.7,0,0],l2:[-.3,0,0],k2:[.7,0,0],l3:[-.55,0,0],k3:[.8,0,0],l4:[-.55,0,0],k4:[.8,0,0],head:[.25,0,0]},.26);
    run(.2,u=>j.rig.position.y=-.09*Math.sin(u*PI));await wait(.2);sfx.step(1);dust(a,14,1.2,.4,1);
    if(f.t===2)pose(f,{l1:[-1.35,0,0],k1:[1.5,0,0],l2:[-1.15,0,0],k2:[1.25,0,0],l3:[.95,0,0],k3:[.25,0,0],l4:[.8,0,0],k4:[.35,0,0],head:[-.1,0,0]},.2);
    await run(.46+d*.11,u=>{r.position.lerpVectors(a,to,u);r.position.y=4*h*u*(1-u);j.rig.rotation.x=-.34+u*.6;if(j.k1&&u>.55){const q=(u-.55)/.45;j.l1.rotation.x=-1.35+q*.8;j.k1.rotation.x=1.5*(1-q);j.l2.rotation.x=-1.15+q*.75;j.k2.rotation.x=1.25*(1-q);j.l3.rotation.x=.95-q*1.3;j.l4.rotation.x=.8-q*1.1}},'lin');r.position.y=0;
    sfx.boom();sfx.step(1);shake=Math.max(shake,.2);halt=.05;dust(to,30,2,.5,1.3);wave(to,'#cfc8ba',1.8,.45);
    if(f.t===2)pose(f,{rig:[.14,0,0],l1:[-.35,0,0],k1:[.7,0,0],l2:[-.3,0,0],k2:[.6,0,0],l3:[-.55,0,0],k3:[.75,0,0],l4:[-.5,0,0],k4:[.7,0,0],head:[.3,0,0]},.07);await run(.13,u=>j.rig.position.y=-.1*Math.sin(u*PI/2),'out');await wait(.1);await rest(f,.35);
  }
  // śmierć: najpierw pęknięcia, potem kamień ustępuje, każda figura inaczej
  async function crackle(f,n){const p=f.root.position;for(let i=0;i<n;i++){sfx.step(i%2);const c=p.clone().setY(.3+Math.random()*f.h*.7);dust(c,4,.6,.2,.7);for(let k=0;k<2;k++){const m=Figury.rock(f.s);m.scale.multiplyScalar(.6);m.position.copy(c);S.add(m);bits.push({m,v:new V((Math.random()-.5)*2,.6,(Math.random()-.5)*2),w:new V(5,3,4),l:1.5,g:11,s:m.scale.x})}const z=f.j.rig.rotation.z;await run(.13,u=>f.j.rig.rotation.z=z+(i%2?-1:1)*.05*Math.sin(u*PI))}}
  async function die(f,dir,by){
    f.busy=1;const j=f.j,p=f.root.position.clone(),g=Figury.PAL[f.s].glow;
    if(by===4){await run(.1,u=>{j.rig.rotation.x=-u*.5;f.root.position.copy(p).addScaledVector(dir,u*.14)},'out');sfx.crash();shake=.24;debris(f,dir,{sp:2.1,sd:1.8,up:1.2});return}
    if(f.t===1){pose(f,{head:[-.4,0,.25],armL:[.4,0,-.8],armR:[.3,0,.8]},.25);await run(.3,u=>{j.rig.rotation.x=-u*.4},'out');sfx.crash();debris(f,dir,{sp:1.2,up:1})}
    else if(f.t===2){await pose(f,{rig:[-.6,0,0],l1:[-1.2,0,0],k1:[1.2,0,0],l2:[-1,0,0],k2:[1.5,0,0],head:[-.35,0,0],rider:[-.3,0,0],armR:[-1.5,0,.7],armL:[-1.4,0,-.7]},.42,'out');await wait(.1);await run(.42,u=>{j.rig.rotation.x=-.6*(1-u);j.rig.rotation.z=u*1.45;j.rig.position.y=u*.08},'in');sfx.crash();debris(f,dir,{sp:.7,up:.6,sd:1.8})}
    else if(f.t===3){await crackle(f,2);await run(.7,u=>{j.rig.rotation.x=-u*1.5;j.rig.position.y=u*.12},'in');shake=.26;sfx.crash();debris(f,dir,{sp:.5,up:.5,sd:1.8})}
    else if(f.t===4){await crackle(f,3);pose(f,{bridge:[1.7,0,0]},.25);await run(.6,u=>{j.rig.rotation.z=u*.42;j.rig.rotation.x=-u*.12;j.w2.rotation.z=j.w4.rotation.z=-u*.6;j.rig.position.y=-u*.05},'in');sfx.crash();shake=.34;debris(f,dir,{sp:.3,up:.25,sd:1.2})}
    else if(f.t===5){pose(f,{head:[.5,0,0],armR:[-.3,0,.7],armL:[-1.3,0,.3]},.5);run(.5,u=>{j.rig.position.y=-u*.14;j.rig.rotation.x=u*.22});await crackle(f,4);flash(p,g,16);wave(p,g,2.4,.6);sfx.boom();sfx.crash();shake=.3;debris(f,dir,{sp:.5,up:1.7,sd:2.4})}
    else{sfx.crash();debris(f,dir)}
  }
  async function strike(f,v,dir){
    const j=f.j,P=f.root.position,q=v.root.position,g=Figury.PAL[f.s].glow,mid=()=>P.clone().lerp(q,.7).setY(.55);
    const hit=(k=1)=>{sfx.clang();const m=mid();burst(m,9,'#ffd9a0',2,1.6,5,.35);dust(m,9*k,1.2,.5,.8);for(let i=0;i<4*k;i++){const r=Figury.rock(v.s);r.position.copy(m);r.scale.multiplyScalar(.7);S.add(r);bits.push({m:r,v:new V((Math.random()-.5)*2.4+dir.x,1+Math.random()*2,(Math.random()-.5)*2.4+dir.z),w:new V(6,5,4),l:1.6,g:11,s:r.scale.x})}shake=Math.max(shake,.13*k);halt=.09;v.j.rig.rotation.x=-.16;run(.35,u=>v.j.rig.rotation.x=-.16*(1-u))};
    if(f.t===1){sfx.swish();const a=P.clone();pose(f,{armL:[-1.5,.3,.2]},.12);await run(.13,u=>P.copy(a).addScaledVector(dir,u*.16),'in');hit();await run(.12,u=>P.copy(a).addScaledVector(dir,(1-u)*.16));
      await pose(f,{armR:[-2.9,0,.2],rig:[-.12,.25,0],armL:[-.4,0,-.4]},.46,'out');await wait(.08);sfx.swish();await pose(f,{armR:[-.35,0,-.25],rig:[.2,-.25,0]},.12,'in');hit(2)}
    else if(f.t===2){await pose(f,{rig:[-.5,0,0],l1:[-1.4,0,0],k1:[1.3,0,0],l2:[-1,0,0],k2:[1.5,0,0],armR:[-.2,0,.1]},.52,'out');await wait(.08);sfx.swish();pose(f,{rig:[.05,0,0],l1:[-.5,0,0],k1:[.2,0,0],l2:[.5,0,0],k2:[.4,0,0],l3:[.6,0,0],l4:[-.5,0,0],armR:[.42,0,0],rider:[.2,0,0]},.12);const a=P.clone(),b=q.clone().addScaledVector(dir,-.62);await run(.2,u=>P.lerpVectors(a,b,u),'in');hit(2)}
    else if(f.t===3){sfx.magic();orb.material.color.set(g);orb.visible=true;const o=P.clone().setY(1.55);pose(f,{armR:[-1.9,0,.1],armL:[-1.5,0,-.3],head:[-.1,0,0]},.55);await run(.62,u=>{orb.position.copy(o);orb.scale.setScalar(.2+u*.8);j.rig.position.y=u*.12;burst(o,1,g,.8,.3,0,.4)});pose(f,{armR:[-.75,0,0],rig:[.15,0,0]},.1);sfx.swish();const e=q.clone().setY(.6);await run(.16,u=>orb.position.lerpVectors(o,e,u),'in');orb.visible=false;flash(q,g,24);sfx.boom();burst(e,40,g,2.4,2,2,.7);shake=.1}
    else if(f.t===4){const a=P.clone(),R=j.ram.position;sfx.grind();await run(.45,u=>{R.z=-.17*u;P.copy(a).addScaledVector(dir,-.07*u);j.rig.rotation.x=-.04*u},'out');await wait(.06);await run(.12,u=>{R.z=-.17+.33*u;P.copy(a).addScaledVector(dir,-.07+.12*u);j.rig.rotation.x=-.04+.1*u},'in');hit();sfx.boom();
      await run(.55,u=>{R.z=.16-.4*u;P.copy(a).addScaledVector(dir,.05-.2*u);j.rig.rotation.x=.06-.13*u;j.bridge.rotation.x=-.06+u*.5},'io');await wait(.1);await run(.13,u=>{R.z=-.24+.46*u;P.copy(a).addScaledVector(dir,-.15+.25*u);j.rig.rotation.x=-.07+.2*u},'in');hit(2);sfx.boom();shake=.32;dust(q,30,2.2,.6,1.3);halt=.12;run(.6,u=>{R.z=.22*(1-u);j.bridge.rotation.x=.44-.5*u})}
    else if(f.t===5){sfx.magic();const a=P.clone();pose(f,{armR:[-2.4,0,.6],armL:[-2.2,0,-.7]},.5);await run(.55,u=>{P.y=u*.4;if(Math.random()<.5)dust(P.clone().setY(0),1,.8,.3,.8);burst(P.clone().setY(.3),1,g,.7,.6,0,.5)},'out');const y=j.rig.rotation.y;wave(a,g,2,.5);sfx.swish();pose(f,{armR:[-1.45,0,.2]},.3);const b=q.clone().addScaledVector(dir,-.6);b.y=.1;const c=P.clone();await run(.42,u=>{j.rig.rotation.y=y+u*PI*2;P.lerpVectors(c,b,u);burst(P.clone().setY(.8),2,g,1.5,.6,1,.4)},'in');j.rig.rotation.y=y;hit();flash(q,g,18)}
    else{await pose(f,{armR:[-1.6,0,1.35],armL:[-1.2,0,.5],rig:[0,-.75,0]},.68,'out');await wait(.12);sfx.swish();await pose(f,{armR:[-1.45,0,-.9],armL:[-.9,0,-.6],rig:[.1,.75,0]},.16,'in');hit(2);sfx.boom()}
  }
  // ruch figury: droga, walka, zajęcie pola
  async function move(f,from,to,victim){
    f.busy=1;const B=pos(to),A=f.root.position.clone();
    if(calm){if(victim)victim.root.removeFromParent();f.root.position.copy(B);f.busy=0;return}
    if(!victim){f.t===2?await leap(f,B):await walk(f,B)}
    else{const Vp=victim.root.position.clone(),dir=Vp.clone().sub(A).setY(0).normalize(),gap=({1:.68,2:1.15,3:1.45,4:.88,5:1.3,6:.8})[f.t],stop=Vp.clone().addScaledVector(dir,-gap),far=A.distanceTo(Vp)>gap+.05;victim.busy=1;victim.badge.visible=false;
      if(opt.cine)cine(Vp,dir);turn(victim,ang(Vp,A),.35);
      if(victim.j.armL&&victim.t!==4)pose(victim,{armL:[-1.35,.2,.15]},.3);
      if(far)f.t===2?await leap(f,stop,1.2):await walk(f,stop,1.15);else await turn(f,ang(A,Vp));
      if(opt.cine)await wait(.15);
      await strike(f,victim,dir);const d=die(victim,dir,f.t);await wait(.2);rest(f,.3);const y=f.root.position.y;if(y)run(.2,u=>f.root.position.y=y*(1-u));await d;await wait(.35);uncine();await walk(f,B)}
    await turn(f,f.home,.22);rest(f,.15);f.busy=0;
  }
  async function salute(f,king){ // szach: atakujący grozi, król chwieje się
    if(calm)return;sfx.horn();const p=king.root.position;wave(p,'#ff4a3a',1.6,.8);
    await Promise.all([(async()=>{if(!f)return;f.busy=1;await turn(f,ang(f.root.position,p),.2);const n=f.t===2?{rig:[-.5,0,0],l1:[-1.3,0,0],k1:[1.3,0,0],l2:[-1.1,0,0],k2:[1.6,0,0]}:{armR:[-1.7,0,0],rig:[.1,0,0],bridge:[1.45,0,0]};await pose(f,n,.22,'out');await wait(.3);rest(f,.25);await turn(f,f.home,.25);f.busy=0})(),
      (async()=>{king.busy=1;await pose(king,{armL:[-1.9,0,.4],head:[-.2,0,0],rig:[-.15,0,0]},.2,'out');for(let i=0;i<3;i++)await run(.12,u=>king.j.rig.position.x=Math.sin(u*PI*2)*.03);await rest(king,.25);king.busy=0})()]);
  }
  async function fall(king,win){ // mat: król upuszcza miecz, klęka, korona spada
    king.busy=1;const j=king.j;sfx.lose();if(opt.cine&&!calm)cine(king.root.position,new V(0,0,king.s==='w'?-1:1));
    await pose(king,{armR:[0,0,.35],head:[.45,0,0]},.5);await run(.45,u=>j.rig.position.y=-.2*u,'in');pose(king,{legL:[-1.35,0,0],shinL:[1.35,0,0],legR:[.25,0,0],shinR:[1.35,0,0],cape:[.35,0,0],skirt:[-.2,0,0],rig:[.28,0,0]},.3);sfx.step(1);sfx.boom();dust(king.root.position,26,1.6,.5,1.2);shake=.16;await wait(.45);
    j.crown.updateMatrixWorld(true);const c=j.crown,w=c.getWorldPosition(new V()),q=c.getWorldQuaternion(new THREE.Quaternion()),k=king.root.scale.x;S.add(c);c.position.copy(w);c.quaternion.copy(q);c.scale.setScalar(k);extra.push(c);
    const e=w.clone().add(new V(.5,0,king.s==='w'?-.45:.45));await run(.4,u=>{c.position.lerpVectors(w,e,u);c.position.y=w.y*(1-u*u)+.12*u*u;c.rotation.x+=.15},'lin');sfx.clang();const cy=c.position.clone(),e2=cy.clone().add(new V(.35,0,.2));run(.8,u=>{c.position.lerpVectors(cy,e2,u);c.rotation.z+=.12*(1-u)},'out');await wait(.9);
    win?.();uncine();
  }
  const cheer=async L=>{if(calm)return;L.forEach(async f=>{f.busy=1;await wait(Math.random()*.5);for(let i=0;i<4;i++){const P=f.t===2?{rig:[-.45,0,0],l1:[-1.2,0,0],k1:[1.2,0,0],l2:[-1,0,0],k2:[1.5,0,0]}:{armR:[-2.8,0,.1],bridge:[1.45,0,0]};pose(f,P,.2,'out');await run(.36,u=>f.root.position.y=Math.sin(u*PI)*(f.t===4?0:.09));sfx.step(1);dust(f.root.position,4,.7,.3,.8);await rest(f,.28)}f.busy=0})};
  const bow=L=>{if(!calm)L.forEach(f=>{f.busy=1;pose(f,f.t===2?{head:[.6,0,0]}:{head:[.55,0,0],rig:[.12,0,0]},.9)})};
  let extra=[];
  // kamera
  const C={th:0,ph:.66,z:1,cw:0,cp:new V(),ct:new V(0,.3,0),cwT:0},pc0=new V(),pl=new V(),tm=new V();
  function cine(p,dir){const s=new V(-dir.z,0,dir.x),me=cam.position.clone().sub(p).setY(0).normalize();if(s.dot(me)<0)s.negate();s.addScaledVector(me,.55).normalize();const n=cam.aspect<1?4.6:3.9;C.cp.copy(p).addScaledVector(dir,-.35).addScaledVector(s,n*.8);C.cp.y=n*.56;C.ct.copy(p).addScaledVector(dir,-.35);C.ct.y=.45;C.cwT=1}
  const uncine=()=>C.cwT=0;
  let fitR=14;const base=()=>Math.min(devicePixelRatio||1,wrap.clientWidth<700?2:1.75);
  function fit(){const w=wrap.clientWidth,h=wrap.clientHeight;if(!w||!h)return;R.setPixelRatio(base()*q);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();refit()}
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
  let halt=0;function step(rd){let dt=rd;if(halt>0){halt-=rd;dt=rd*.06}
    now+=dt;const L=tw;tw=[];for(const x of L){x.t+=dt;const u=Math.min(1,x.t/x.d);x.f(x.e(u));if(u<1)tw.push(x);else x.r()}
    if(!calm)for(const f of figs.values()){if(f.busy)continue;const t=now+f.ph;f.j.head&&(f.j.head.rotation.y=Math.max(-1,Math.min(1,Math.sin(t*.35)*2.5))*.16);f.j.rig.position.y=(f.sel?.07:0)+(f.t===3?.055+Math.sin(t*1.3)*.022:0);if(f.j.cape)f.j.cape.rotation.x=f.S.cape.r[0]+Math.sin(t*1.1)*.03;if(f.j.wingL){f.j.wingL.rotation.z=-.1-Math.sin(t*1.3)*.05;f.j.wingR.rotation.z=.1+Math.sin(t*1.3)*.05}}
    const bs=opt.top||opt.badge;for(const f of figs.values())if(f.badge.visible=bs){if(opt.top){f.badge.position.set(0,.05,0);f.badge.scale.setScalar(.86/f.root.scale.x)}else{f.badge.position.set(0,f.h+.32,0);f.badge.scale.setScalar(.36)}}
    bits=bits.filter(b=>{b.l-=dt;if(b.l<=0){S.remove(b.m);return false}b.v.y-=b.g*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=b.w.x*dt;b.m.rotation.y+=b.w.y*dt;b.m.rotation.z+=b.w.z*dt;if(b.m.position.y<.05&&b.g>0){b.m.position.y=.05;if(b.v.y<-2.2&&Math.random()<.25)dust(b.m.position,1,.4,.3,.7);b.v.y*=-.16;b.v.x*=.45;b.v.z*=.45;b.w.multiplyScalar(.3)}if(b.l<.5)b.m.scale.setScalar(b.s*b.l*2);return true});
    for(let i=0;i<PN;i++){const p=pv[i];if(p.l<=0)continue;p.l-=dt;p.y-=p.g*dt;pp[i*3]+=p.x*dt;pp[i*3+1]=Math.max(.02,pp[i*3+1]+p.y*dt);pp[i*3+2]+=p.z*dt;const k=Math.max(0,p.l/p.m);pc[i*3]=p.c.r*k;pc[i*3+1]=p.c.g*k;pc[i*3+2]=p.c.b*k;if(p.l<=0)pp[i*3+1]=-99}pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
    for(let i=0;i<DN;i++){const p=dv[i];if(p.l<=0)continue;p.l-=dt;const f=Math.pow(.12,dt);p.x*=f;p.z*=f;p.y*=Math.pow(.35,dt);dp[i*3]+=p.x*dt;dp[i*3+1]+=p.y*dt;dp[i*3+2]+=p.z*dt;dc[i*4+3]=Math.max(0,Math.min(1,p.l/p.m))*.6;if(p.l<=0)dp[i*3+1]=-99}dg.attributes.position.needsUpdate=dg.attributes.color.needsUpdate=true;
    flames.forEach((s,i)=>s.scale.setScalar(2+Math.sin(now*9+i*2)*.15+Math.sin(now*23+i)*.1));
    marks.children.forEach(o=>{if(/danger|check|cur|loot/.test(o.userData.k)&&!calm)o.scale.setScalar(1+Math.sin(now*4)*.04)});
    rr+=(fitR*C.z-rr)*Math.min(1,dt*5);place(rr,opt.top?.02:C.ph,pc0);C.cw+=(C.cwT-C.cw)*Math.min(1,dt*4.5);const w=C.cw*C.cw*(3-2*C.cw);cam.position.lerpVectors(pc0,C.cp,w);pl.set(0,opt.top?0:.25,0).lerp(C.ct,w);
    if(shake>.002&&!calm){cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;shake*=Math.pow(.02,dt)}cam.lookAt(pl);
  }
  // jakość dopasowuje się do telefonu: rozdzielczość schodzi, gdy klatki trwają za długo
  R.shadowMap.autoUpdate=false;let fr=0,acc=0,cnt=0,q=1;
  function tune(ms){if(ms>250||document.hidden)return;acc+=ms;if(++cnt<45)return;const avg=acc/cnt;acc=cnt=0;const old=q;if(avg>27&&q>.5)q=Math.max(.5,q-.15);if(q!==old){R.setPixelRatio(base()*q);R.setSize(wrap.clientWidth,wrap.clientHeight,false)}}
  function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-lt)/1000||0);tune(t-lt);lt=t;if(!Scena.hold){step(dt);R.shadowMap.needsUpdate=q>.8||fr++%2===0;R.render(S,cam)}}
  const start=()=>{fit();rr=fitR;requestAnimationFrame(loop)};
  return{opt,start,setup,move,leap,castle,salute,fall,cheer,bow,promote,setMarks,setArrows,sfx,audio,pos,refit:()=>{C.th=0;C.z=1;refit()},resetCam:()=>{C.th=0;C.z=1;C.ph=.66;refit()},get figs(){return figs},set tap(f){onTap=f},step,draw:()=>{R.shadowMap.needsUpdate=true;R.render(S,cam)},hold:false,cam,C,calm};
})();
