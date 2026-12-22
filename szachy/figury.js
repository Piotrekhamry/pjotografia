// Figury 3D: każda składa się ze stawów (tułów, głowa, ręce, nogi…), a staw z wielu części.
// Części są scalane w jedną siatkę na staw (szybkość), a przy rozbiciu fruwają osobno.
const Figury=(()=>{
  const T3=THREE, PI=Math.PI;
  const PAL={ // jasny wapień z łupkiem kontra bazalt z porfirem
    w:{main:'#b3ac9e',plate:'#98938a',dark:'#6e6a63',trim:'#7d7059',cloth:'#5a6773',cloth2:'#bdb6a8',leather:'#625b52',glow:'#9fd4ea'},
    b:{main:'#434347',plate:'#36363a',dark:'#262629',trim:'#5c483e',cloth:'#54302d',cloth2:'#302f32',leather:'#38332f',glow:'#ff6a2c'}};
  // Kamień liczony w shaderze: plamy, pory, pęknięcia i nierówna powierzchnia
  const NOISE=`varying vec3 vO;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  function stone(m,o={}){const k=(o.k||7).toFixed(2),v=!!o.v,bump=(o.bump||.012).toFixed(4),cr=(o.crack??.55).toFixed(2);
    m.onBeforeCompile=s=>{
      s.vertexShader=(v?'attribute vec2 aS;varying vec2 vS;\n':'')+'varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(v?'vS=aS;vO=position+aS.x*3.;':'vec4 wO=vec4(position,1.);\n#ifdef USE_INSTANCING\nwO=instanceMatrix*wO;wO.xyz+=instanceMatrix[3].xyz*3.7;\n#endif\nvO=(modelMatrix*wO).xyz;'));
      s.fragmentShader=(v?'varying vec2 vS;\n':'')+NOISE+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
vec3 q=vO*${k};float a1=n3(q),a2=n3(q*2.7+5.),fw=clamp(1.4-length(fwidth(q*15.))*1.1,0.,1.),a3=mix(.5,n3(q*15.),fw);
float vein=abs(n3(q*.8+a2*.7+11.)-.5),ck=(1.-smoothstep(.0,.013,vein))*${cr}*smoothstep(.45,.6,a1);
diffuseColor.rgb*=(.56+.4*a1+.34*a2+.24*a3)*(1.-ck);diffuseColor.rgb*=1.-.3*smoothstep(.74,.9,a3);float hS=a1*.5+a2*.35+a3*.3-ck*.8;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(hS)*r1+dFdy(hS)*r2);normal=normalize(abs(dt)*normal-gr*${bump});}`);
      if(v)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.62,vS.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vS.x*.22;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vS.y;');
    };m.customProgramCacheKey=()=>'kamien'+k+v+bump+cr;return m}
  const mat=stone(new T3.MeshStandardMaterial({vertexColors:true,side:T3.DoubleSide}),{v:1,k:7,bump:.014});
  const box=(w,h,d)=>new T3.BoxGeometry(w,h,d), cyl=(a,b,h,s=8)=>new T3.CylinderGeometry(a,b,h,Math.min(s,9)), sph=(r,a=9,b=7)=>new T3.SphereGeometry(r,Math.min(a,9),Math.min(b,7)),
    cone=(r,h,s=7)=>new T3.ConeGeometry(r,h,s), tor=(r,t,a=PI*2)=>new T3.TorusGeometry(r,t*1.2,5,12,a),
    lathe=(p,a=0,l=PI*2)=>new T3.LatheGeometry(p.map(q=>new T3.Vector2(q[0],q[1])),a?7:11,a,l),
    dome=(r)=>new T3.SphereGeometry(r,9,5,0,PI*2,0,PI/2), sc=(g,x,y,z)=>g.scale(x,y,z);
  const blade=(l,w)=>{const s=new T3.Shape();s.moveTo(-w,0);s.lineTo(-w,l*.82);s.lineTo(0,l);s.lineTo(w,l*.82);s.lineTo(w,0);const g=new T3.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.008,bevelSegments:1});return g.translate(0,0,-.006)};
  const shield=(w,h)=>{const s=new T3.Shape();s.moveTo(-w,h*.45);s.quadraticCurveTo(0,h*.56,w,h*.45);s.lineTo(w,0);s.quadraticCurveTo(w*.9,-h*.35,0,-h*.55);s.quadraticCurveTo(-w*.9,-h*.35,-w,0);return new T3.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2})};

  function spec(t,side){
    const C={...PAL[side],steel:side==='w'?'#7f8486':'#606368'},J={};let cur;
    const joint=(n,par,p,r=[0,0,0])=>{cur=J[n]={par,p,r,parts:[]}};
    const add=(g,c,m=0,p=[0,0,0],r=[0,0,0],gl=0)=>{
      if(g.index)g=g.toNonIndexed();{const P=g.attributes.position,h=(x,y,z,k)=>{const v=Math.sin(Math.round(x*500)*12.99+Math.round(y*500)*78.23+Math.round(z*500)*37.7+k)*43758.5;return(v-Math.floor(v)-.5)*.013};if(!gl)for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);P.setXYZ(i,x+h(x,y,z,1),y+h(x,y,z,2),z+h(x,y,z,3))}g.deleteAttribute('normal');g.computeVertexNormals()}g.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(...p),new T3.Quaternion().setFromEuler(new T3.Euler(...r)),new T3.Vector3(1,1,1)));
      const n=g.attributes.position.count,k=new T3.Color(c),a=new Float32Array(n*3),s=new Float32Array(n*2);
      for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b;s[i*2]=m;s[i*2+1]=gl}
      g.setAttribute('color',new T3.BufferAttribute(a,3));g.setAttribute('aS',new T3.BufferAttribute(s,2));g.deleteAttribute('uv');cur.parts.push(g)};
    const leg=(n,x,y,w=1)=>{w*=1.28;joint(n,'rig',[x,y,0]);const k=y/.36;
      add(cyl(.062*w,.05*w,.17*k),C.dark,.2,[0,-.09*k,0]);add(sph(.056*w,10,8),C.trim,.8,[0,-.18*k,.018]);add(cyl(.054*w,.044*w,.16*k),C.plate,.85,[0,-.25*k,0]);add(box(.085*w,.05*k,.15*w),C.plate,.7,[0,-.335*k,.028])};
    const arm=(n,x,y,r,w=1,c=C.plate)=>{w*=1.22;joint(n,'rig',[x,y,0],r);add(sc(sph(.082*w,14,10),1,.85,1),C.trim,.85,[0,.01,0]);add(cyl(.04*w,.036*w,.15),C.dark,.2,[0,-.09,0]);add(cyl(.036*w,.045*w,.13),c,.8,[0,-.2,0]);add(sph(.045*w,10,8),C.plate,.8,[0,-.28,0])};
    const sword=(l,w,p=[0,-.29,0])=>{add(blade(l,w),C.steel,.9,[p[0],p[1],p[2]+.09],[PI/2,0,0]);add(box(l*.36,.028,.028),C.trim,.9,[p[0],p[1],p[2]+.08]);add(cyl(.014,.014,.12,8),C.leather,0,[p[0],p[1],p[2]+.02],[PI/2,0,0]);add(sph(.024,8,6),C.trim,.9,[p[0],p[1],p[2]-.05])};
    joint('rig',null,[0,0,0]);
    if(t===1){ // pion: piechur z mieczem i tarczą
      add(sc(cyl(.15,.12,.2),1,1,.78),C.plate,.75,[0,.52,0]);add(sc(cyl(.12,.17,.15),1,1,.8),C.cloth,0,[0,.38,0]);add(box(.12,.24,.02),C.cloth,0,[0,.44,.118]);add(sc(tor(.128,.018),1,.8,1),C.leather,.1,[0,.425,0],[PI/2,0,0]);add(box(.05,.045,.03),C.trim,.9,[0,.425,.115]);add(cyl(.06,.075,.05),C.trim,.8,[0,.63,0]);
      leg('legL',-.075,.34);leg('legR',.075,.34);
      joint('head','rig',[0,.65,0]);add(cyl(.088,.092,.13,18),C.plate,.85,[0,.065,0]);add(sc(dome(.09),1,.9,1),C.plate,.85,[0,.13,0]);add(box(.13,.017,.03),'#0c0a0c',0,[0,.085,.079]);add(box(.02,.13,.02),C.trim,.9,[0,.07,.088]);add(tor(.091,.01),C.trim,.9,[0,.13,0],[PI/2,0,0]);add(cone(.018,.06,8),C.trim,.9,[0,.235,0]);
      arm('armR',.19,.58,[-.75,0,.12]);sword(.42,.024);
      arm('armL',-.19,.58,[-.55,0,-.25]);add(shield(.12,.32),C.cloth,.25,[-.03,-.2,.05],[.55,-.15,0]);add(shield(.02,.3),C.trim,.8,[-.034,-.193,.064],[.55,-.15,0]);add(box(.2,.028,.02),C.trim,.8,[-.034,-.17,.09],[.55,-.15,0]);
    }
    if(t===2){ // skoczek: konny rycerz z kopią
      add(sc(cyl(.16,.17,.5,18),.95,1,1.05),C.main,.05,[0,.5,-.02],[PI/2,0,0]);add(sc(sph(.17),1,1,.9),C.main,.05,[0,.51,.22]);add(sc(sph(.175),1,1.02,.95),C.main,.05,[0,.51,-.25]);
      add(sc(cyl(.18,.235,.26,20),.98,1,1.7),C.cloth,0,[0,.42,-.04]);add(sc(tor(.232,.016),.98,1.68,1),C.trim,.8,[0,.3,-.04],[PI/2,0,0]);add(sc(cyl(.13,.16,.06),1,1,1.2),C.leather,.1,[0,.66,-.05]);add(cone(.05,.34,8),C.dark,0,[0,.4,-.46],[2.8,0,0]);
      for(const [n,x,z] of[['l1',-.1,.2],['l2',.1,.2],['l3',-.1,-.26],['l4',.1,-.26]]){joint(n,'rig',[x,.38,z]);add(cyl(.055,.038,.2,10),C.main,.05,[0,-.08,0]);add(cyl(.032,.036,.16,10),C.main,.05,[0,-.24,0]);add(cyl(.04,.052,.06,10),C.dark,.3,[0,-.345,0])}
      joint('head','rig',[0,.58,.28]);add(sc(cyl(.075,.13,.36,12),.8,1,1.15),C.main,.05,[0,.13,.07],[.5,0,0]);add(sc(cyl(.05,.08,.26,10),.85,1,1),C.main,.05,[0,.29,.24],[1.95,0,0]);add(sc(sph(.085,12,10),.85,1,1),C.main,.05,[0,.32,.15]);add(box(.075,.018,.2),C.plate,.85,[0,.375,.235],[.38,0,0]);add(cone(.02,.09,8),C.trim,.95,[0,.43,.2],[.4,0,0]);
      for(const x of[-.045,.045]){add(cone(.022,.075,8),C.main,0,[x,.415,.11],[-.15,0,0]);add(sph(.014,8,6),C.glow,0,[x*1.5,.33,.21],[0,0,0],.9)}
      for(let i=0;i<6;i++)add(box(.03,.1,.07),C.dark,0,[0,.37-i*.062,.055-i*.034],[.5,0,0]);
      add(tor(.062,.009),C.trim,.8,[0,.262,.3],[.38,0,0]);
      joint('rider','rig',[0,.68,-.06]);add(sc(cyl(.13,.1,.22),1,1,.78),C.plate,.8,[0,.14,0]);add(box(.1,.19,.02),C.cloth,0,[0,.12,.1]);for(const x of[-1,1]){add(cyl(.055,.04,.26,10),C.plate,.7,[x*.17,-.06,.06],[-.35,0,x*.28]);add(box(.07,.05,.13),C.plate,.7,[x*.22,-.2,.13])}
      add(cyl(.082,.086,.13,16),C.plate,.85,[0,.33,0]);add(cone(.086,.11,16),C.plate,.85,[0,.45,0]);add(box(.12,.016,.03),'#0c0a0c',0,[0,.345,.073]);add(sc(sph(.05,10,8),.55,1.5,1.5),C.cloth,0,[0,.53,-.05],[-.6,0,0]);
      arm('armR',.17,.86,[-.35,0,.1]);J.armR.p=[.17,.86,-.06];const k=PI/2-.1,L=q=>[0,-.27+q*.1,q];add(cyl(.01,.026,1.2,10),C.cloth2,.1,L(.35),[k,0,0]);add(cone(.03,.13,8),C.steel,.9,L(1.0),[k,0,0]);add(cone(.065,.1,14),C.trim,.85,L(.12),[k,0,0]);add(box(.012,.13,.2),C.cloth,0,[0,-.27,.78],[-.1,0,0]);
      arm('armL',-.17,.86,[-.7,0,-.2]);J.armL.p=[-.17,.86,-.06];add(shield(.1,.27),C.cloth,.25,[-.05,-.2,.04],[.7,-.5,0]);add(shield(.018,.25),C.trim,.8,[-.056,-.19,.053],[.7,-.5,0]);
    }
    if(t===3){ // goniec: mag-biskup z kosturem
      add(lathe([[.24,0],[.245,.03],[.2,.12],[.155,.34],[.13,.52],[.15,.66],[.12,.74],[.05,.78]]),C.main,0);add(lathe([[.248,.02],[.254,.045],[.24,.075]]),C.trim,.8);add(box(.1,.56,.02),C.cloth,0,[0,.37,.165],[-.13,0,0]);add(box(.022,.4,.02),C.trim,.8,[0,.42,.17],[-.13,0,0]);
      add(lathe([[.26,.12],[.22,.4],[.175,.66],[.1,.77]],PI*.62,PI*.76),C.cloth,0);add(tor(.13,.024),C.trim,.85,[0,.72,0],[PI/2,0,0]);
      joint('head','rig',[0,.78,0]);add(sc(sph(.095),1,1.1,1),C.main,0,[0,.08,0]);add(cone(.07,.2,10),C.cloth2,0,[0,-.04,.055],[PI-.25,0,0]);add(box(.032,.016,.02),C.glow,0,[-.035,.1,.086],[0,0,0],1.4);add(box(.032,.016,.02),C.glow,0,[.035,.1,.086],[0,0,0],1.4);
      const m=new T3.Shape();m.moveTo(-.09,0);m.quadraticCurveTo(-.15,.13,0,.32);m.quadraticCurveTo(.15,.13,.09,0);const mg=()=>new T3.ExtrudeGeometry(m,{depth:.03,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:1});
      add(mg(),C.cloth,0,[0,.13,.02],[-.1,0,0]);add(mg(),C.cloth,0,[0,.13,-.06],[.1,0,0]);add(box(.022,.22,.012),C.trim,.9,[0,.24,.055],[-.1,0,0]);add(box(.1,.022,.012),C.trim,.9,[0,.26,.057],[-.1,0,0]);add(tor(.095,.014),C.trim,.9,[0,.145,0],[PI/2,0,0]);
      joint('armR','rig',[.16,.68,0],[-1.0,0,.15]);add(lathe([[.075,-.28],[.05,-.05],[.06,.03],[0,.06]]),C.main,0);add(tor(.074,.012),C.trim,.8,[0,-.27,0],[PI/2,0,0]);add(sph(.04,10,8),C.leather,0,[0,-.31,0]);
      add(cyl(.015,.018,1.25,8),C.leather,0,[0,-.35,.03],[1.0,0,0]);add(tor(.075,.016,PI*1.5),C.trim,.9,[0,.03,.6],[1.0,0,-.8]);add(sph(.045,14,10),C.glow,0,[0,.03,.6],[0,0,0],1.6);
      joint('armL','rig',[-.16,.68,0],[-.7,0,-.3]);add(lathe([[.075,-.28],[.05,-.05],[.06,.03],[0,.06]]),C.main,0);add(tor(.074,.012),C.trim,.8,[0,-.27,0],[PI/2,0,0]);add(sph(.04,10,8),C.leather,0,[0,-.31,0]);add(box(.15,.04,.12),C.cloth,0,[0,-.35,.03]);add(box(.13,.045,.1),C.cloth2,0,[0,-.35,.035]);
    }
    if(t===4){ // wieża: kamienny golem z basztą na barkach
      const st=(w,h,d,p,r,c=C.main)=>add(box(w,h,d),c,.05,p,r);
      add(cyl(.2,.25,.42,8),C.main,.05,[0,.6,0],[0,PI/8,0]);for(let k=0;k<3;k++)for(let i=0;i<5;i++){const a=(i+(k%2)/2)/5*PI*2;st(.13,.075,.05,[Math.sin(a)*(.225-k*.012),.48+k*.12,Math.cos(a)*(.225-k*.012)],[0,a,0],k%2?C.dark:C.main)}
      add(tor(.235,.022),C.trim,.8,[0,.42,0],[PI/2,0,0]);add(box(.07,.1,.02),C.glow,0,[0,.62,.226],[0,0,0],1.1);add(sph(.035,10,8),C.glow,0,[0,.67,.215],[0,0,0],1.1);
      joint('head','rig',[0,.82,0]);add(cyl(.2,.18,.24,12),C.main,.05,[0,.12,0]);add(cyl(.24,.2,.07,12),C.dark,.1,[0,.26,0]);for(let i=0;i<7;i++){const a=i/7*PI*2;st(.09,.1,.055,[Math.sin(a)*.205,.34,Math.cos(a)*.205],[0,a,0])}
      for(const x of[-.07,.07])add(box(.055,.034,.03),C.glow,0,[x,.14,.178],[0,0,-x*3],1.6);st(.22,.03,.05,[0,.185,.18],[0,0,0],C.dark);st(.12,.025,.03,[0,.055,.18],[0,0,0],'#0d0b0d');add(cyl(.01,.01,.3,6),C.leather,0,[0,.42,0]);add(box(.16,.1,.012),C.cloth,0,[.085,.51,0]);
      for(const[n,x]of[['legL',-.12],['legR',.12]]){joint(n,'rig',[x,.4,0]);st(.15,.18,.17,[0,-.1,0]);st(.18,.17,.22,[0,-.31,.02],[0,0,0],C.dark);st(.19,.04,.23,[0,-.2,.02],[0,0,0],C.trim)}
      for(const[n,x]of[['armL',-1],['armR',1]]){joint(n,'rig',[x*.3,.76,0],[-.15,0,x*.16]);add(new T3.DodecahedronGeometry(.13),C.main,.05,[0,0,0]);st(.12,.2,.13,[0,-.16,0],[0,0,0],C.dark);st(.17,.2,.18,[0,-.33,.01]);st(.18,.035,.19,[0,-.25,.01],[0,0,0],C.trim);st(.16,.1,.17,[0,-.47,.02],[0,0,0],C.dark)}
    }
    if(t===5){ // hetman: królowa-wojowniczka z włócznią i skrzydlatą zbroją
      add(lathe([[.29,0],[.295,.03],[.23,.14],[.15,.36],[.095,.52]]),C.cloth,0);add(lathe([[.298,.02],[.302,.05],[.28,.085]]),C.trim,.9);for(let i=0;i<8;i++){const a=i/8*PI*2;add(box(.02,.36,.015),C.trim,.7,[Math.sin(a)*.2,.25,Math.cos(a)*.2],[-.42*Math.cos(a),0,.42*Math.sin(a)])}
      add(sc(cyl(.135,.09,.22),1,1,.8),C.plate,.9,[0,.63,0]);for(const x of[-.055,.055])add(sph(.06,12,10),C.plate,.9,[x,.68,.06]);add(tor(.096,.02),C.trim,.9,[0,.53,0],[PI/2,0,0]);add(cyl(.04,.055,.08),C.main,0,[0,.78,0]);add(sph(.024,10,8),C.glow,0,[0,.73,.105],[0,0,0],1.6);
      add(lathe([[.27,.1],[.21,.42],[.16,.72]],PI*.66,PI*.68),C.cloth2,0);
      for(const x of[-1,1])for(let i=0;i<4;i++)add(blade(.42-i*.06,.03),i%2?C.trim:C.plate,.9,[x*.07,.62,-.13],[-.35,x*.35,-x*(.55+i*.33)]);
      joint('head','rig',[0,.82,0]);add(sc(sph(.09),.95,1.12,1),C.main,0,[0,.07,0]);add(sc(sph(.1),1,1.15,.9),C.dark,.1,[0,.085,-.028]);add(sc(sph(.07),.9,1.9,.7),C.dark,.1,[0,-.03,-.075]);add(tor(.092,.014),C.trim,.95,[0,.13,0],[PI/2,0,0]);for(let i=0;i<9;i++){const a=i/9*PI*2;add(cone(.02,i%3?.09:.15,6),C.trim,.95,[Math.sin(a)*.092,.18+(i%3?0:.025),Math.cos(a)*.092])}add(sph(.02,8,6),C.glow,0,[0,.15,.105],[0,0,0],1.6);for(const x of[-.034,.034])add(box(.03,.013,.02),C.glow,0,[x,.08,.082],[0,0,0],1.2);
      arm('armR',.18,.74,[-1.05,0,.2],.85);add(cyl(.013,.013,1.3,8),C.trim,.8,[0,-.28,.05],[1.05,0,0]);add(blade(.26,.05),C.steel,.9,[0,.02,.6],[1.05,0,0]);add(sph(.03,10,8),C.glow,0,[0,.01,.585],[0,0,0],1.4);
      arm('armL',-.18,.74,[-.3,0,-.4],.85);
    }
    if(t===6){ // król: olbrzym w płaszczu z mieczem oburęcznym
      add(sc(cyl(.2,.15,.28),1,1,.8),C.plate,.85,[0,.68,0]);add(sc(cyl(.15,.235,.3),1,1,.82),C.cloth,0,[0,.43,0]);add(box(.15,.42,.02),C.cloth2,0,[0,.5,.168],[-.1,0,0]);add(box(.05,.05,.02),C.trim,.9,[0,.66,.17]);add(sc(tor(.16,.024),1,.82,1),C.trim,.9,[0,.55,0],[PI/2,0,0]);
      add(lathe([[.33,.06],[.27,.4],[.21,.78],[.13,.86]],PI*.6,PI*.8),C.cloth,0);add(lathe([[.34,.04],[.345,.075],[.325,.12]],PI*.6,PI*.8),C.cloth2,0);add(sc(tor(.155,.06),1.12,.95,1),C.cloth2,0,[0,.85,0],[PI/2,0,0]);
      leg('legL',-.095,.36,1.2);leg('legR',.095,.36,1.2);
      joint('head','rig',[0,.88,0]);add(sc(sph(.105),1,1.1,1),C.main,0,[0,.1,0]);add(cone(.095,.24,12),C.cloth2,0,[0,-.01,.055],[PI-.22,0,0]);for(const x of[-.04,.04]){add(box(.036,.015,.02),C.glow,0,[x,.125,.096],[0,0,0],1.4);add(box(.05,.016,.025),C.cloth2,0,[x,.15,.098],[0,0,-x*5])}add(box(.02,.04,.03),C.main,0,[0,.095,.107]);
      joint('crown','head',[0,.16,0]);add(cyl(.115,.108,.07,20),C.trim,.95,[0,.03,0]);for(let i=0;i<8;i++){const a=i/8*PI*2;add(box(.045,.085,.014),C.trim,.95,[Math.sin(a)*.113,.09,Math.cos(a)*.113],[0,a,0]);add(sph(.017,8,6),i%2?C.glow:C.trim,.5,[Math.sin(a)*.115,.145,Math.cos(a)*.115],[0,0,0],i%2?1:0)}add(box(.028,.13,.028),C.trim,.95,[0,.17,0]);add(box(.09,.028,.028),C.trim,.95,[0,.185,0]);add(sc(dome(.095),1,.75,1),C.cloth,0,[0,.05,0]);
      arm('armR',.25,.8,[-.85,0,.1],1.2);sword(.66,.036);
      arm('armL',-.25,.8,[-.35,0,-.3],1.2);
    }
    // scalanie części
    for(const n in J){const P=J[n].parts;const N=P.reduce((a,g)=>a+g.attributes.position.count,0);if(!N)continue;const g=new T3.BufferGeometry();
      for(const[a,k]of[['position',3],['normal',3],['color',3],['aS',2]]){const o=new Float32Array(N*k);let i=0;for(const p of P){o.set(p.attributes[a].array,i);i+=p.attributes[a].array.length}g.setAttribute(a,new T3.BufferAttribute(o,k))}
      J[n].geo=g;
      J[n].bits=P.map(p=>{p.computeBoundingBox();const c=p.boundingBox.getCenter(new T3.Vector3());p.translate(-c.x,-c.y,-c.z);return{g:p,c}})}
    return J;
  }
  const cache={},SCALE=[0,.98,.98,1.0,.98,1.08,1.1],HGT=[0,.95,1.25,1.3,1.25,1.3,1.45];
  function get(t,s){return cache[s+t]||(cache[s+t]=spec(t,s))}
  function make(t,s){
    const S=get(t,s),root=new T3.Group(),j={};
    for(const n in S){const o=S[n].geo?new T3.Mesh(S[n].geo,mat):new T3.Group();o.castShadow=true;o.receiveShadow=t!==1;o.position.set(...S[n].p);o.rotation.set(...S[n].r);j[n]=o;(S[n].par?j[S[n].par]:root).add(o)}
    root.scale.setScalar(SCALE[t]);j.rig.scale.x=j.rig.scale.z=t===2?1.04:1.12;
    return{t,s,root,j,S,home:s==='w'?PI:0,h:HGT[t],ph:Math.random()*9,busy:0};
  }
  // rozpad na części: siatki w położeniu światowym
  function shatter(f){
    f.root.updateMatrixWorld(true);const out=[],p=new T3.Vector3();
    for(const n in f.S){if(!f.S[n].bits||!f.j[n].visible)continue;const o=f.j[n];for(const b of f.S[n].bits){const m=new T3.Mesh(b.g,mat);m.castShadow=true;p.copy(b.c).applyMatrix4(o.matrixWorld);m.position.copy(p);o.getWorldQuaternion(m.quaternion);m.scale.setScalar(SCALE[f.t]);out.push(m)}}
    return out;
  }
  // luźne odłamki skały
  const rocks={};
  function rock(s){if(!rocks[s])rocks[s]=['main','plate','dark'].map((k,i)=>{const g=new T3.DodecahedronGeometry(.055+i*.012),n=g.attributes.position.count,c=new T3.Color(PAL[s][k]),a=new Float32Array(n*3);for(let j=0;j<n;j++)a.set([c.r,c.g,c.b],j*3);g.scale(1,.75,1.2);g.setAttribute('color',new T3.BufferAttribute(a,3));g.setAttribute('aS',new T3.BufferAttribute(new Float32Array(n*2),2));return g});
    const m=new T3.Mesh(rocks[s][Math.random()*3|0],mat);m.castShadow=true;m.scale.setScalar(.6+Math.random()*1.1);return m}
  return{make,shatter,rock,stone,PAL,mat};
})();
