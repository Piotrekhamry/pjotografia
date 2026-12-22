function ChessCore(){
  // Plansza 0x88: indeks = rząd*16 + kolumna. Białe dodatnie, czarne ujemne: 1 pion, 2 skoczek, 3 goniec, 4 wieża, 5 hetman, 6 król.
  const b=new Int8Array(128), VAL=[0,100,320,330,500,900,20000], INF=32000, MATE=30000;
  const ND=[33,31,18,14,-33,-31,-18,-14], BD=[17,15,-17,-15], RD=[16,-16,1,-1], KD=[...BD,...RD];
  let side=1, cas=15, ep=-1, half=0, h1=0, h2=0, kings=[0,0], hist=[];
  // Zobrist
  let seed=20240607; const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed|0};
  const Z1=new Int32Array(13*128).map(rnd), Z2=new Int32Array(13*128).map(rnd), C1=new Int32Array(16).map(rnd), C2=new Int32Array(16).map(rnd), E1=new Int32Array(128).map(rnd), E2=new Int32Array(128).map(rnd), S1=rnd(), S2=rnd();
  const tog=(p,s)=>{const i=(p+6)*128+s;h1^=Z1[i];h2^=Z2[i]};
  const PST=[null,
  [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,22,22,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
  [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
  [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
  [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
  [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
  [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]];
  const KE=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
  const F=m=>m&127, T=m=>m>>7&127, PR=m=>m>>14&7, FL=m=>m>>17&7;            // skąd, dokąd, promocja, flaga (1 e.p., 2 roszada, 4 podwójny)
  const mk=(f,t,p,g)=>f|t<<7|p<<14|g<<17;
  function reset(moves){
    b.fill(0);hist=[];side=1;cas=15;ep=-1;half=0;h1=h2=0;
    [4,2,3,5,6,3,2,4].forEach((p,i)=>{b[i]=p;b[16+i]=1;b[96+i]=-1;b[112+i]=-p});
    rehash();for(const m of moves||[])make(m);
  }
  function fen(s){
    const [p,sd,c,e,hf]=s.split(' ');b.fill(0);hist=[];let r=7,f=0;
    for(const ch of p){if(ch==='/'){r--;f=0}else if(ch>='0'&&ch<='9')f+=+ch;else{const v='pnbrqk'.indexOf(ch.toLowerCase())+1;b[r*16+f++]=ch<'a'?v:-v}}
    side=sd==='w'?1:-1;cas=0;for(const ch of c)cas|=({K:1,Q:2,k:4,q:8})[ch]||0;ep=e&&e!=='-'?(e.charCodeAt(1)-49)*16+e.charCodeAt(0)-97:-1;half=+hf||0;rehash();
  }
  function rehash(){h1=h2=0;for(let s=0;s<128;s++)if(!(s&136)&&b[s]){tog(b[s],s);if(b[s]===6)kings[0]=s;if(b[s]===-6)kings[1]=s}h1^=C1[cas];h2^=C2[cas];if(side<0){h1^=S1;h2^=S2}if(ep>=0){h1^=E1[ep];h2^=E2[ep]}}
  function attacked(s,by){
    let t=s-16*by;if(!(t-1&136)&&b[t-1]===by)return true;if(!(t+1&136)&&b[t+1]===by)return true;
    for(const d of ND){t=s+d;if(!(t&136)&&b[t]===2*by)return true}
    for(let i=0;i<8;i++){const d=KD[i];t=s+d;if(!(t&136)&&b[t]===6*by)return true;while(!(t&136)){const p=b[t];if(p){const q=p*by;if(q===5||q===(i<4?3:4))return true;break}t+=d}}
    return false;
  }
  function attackers(s,by){ // lista pól figur strony "by", które atakują pole s
    const r=[];let t;for(const o of[-1,1]){t=s-16*by+o;if(!(t&136)&&b[t]===by)r.push(t)}
    for(const d of ND){t=s+d;if(!(t&136)&&b[t]===2*by)r.push(t)}
    for(let i=0;i<8;i++){const d=KD[i];t=s+d;if(!(t&136)&&b[t]===6*by)r.push(t);while(!(t&136)){const p=b[t];if(p){const q=p*by;if(q===5||q===(i<4?3:4))r.push(t);break}t+=d}}
    return r;
  }
  function see(s,by){ // ile zyska strona "by", zaczynając bicie na polu s
    const v=b[s];if(!v)return 0;let best=0,at=-1;for(const a of attackers(s,by))if(at<0||VAL[Math.abs(b[a])]<VAL[Math.abs(b[at])])at=a;
    if(at<0)return 0;const p=b[at];if(Math.abs(p)===6&&attackers(s,-by).length)return 0;
    b[s]=p;b[at]=0;best=VAL[Math.abs(v)]-see(s,-by);b[at]=p;b[s]=v;return Math.max(0,best);
  }
  function gen(capOnly){
    const L=[];
    for(let s=0;s<120;s++){if(s&136){s+=7;continue}const p=b[s]*side;if(p<=0)continue;
      if(p===1){const d=16*side,r=s>>4,last=side>0?6:1,home=side>0?1:6;let t=s+d;
        const push=(t,g)=>{if(r===last){L.push(mk(s,t,5,0));if(!capOnly)L.push(mk(s,t,2,0),mk(s,t,4,0),mk(s,t,3,0))}else L.push(mk(s,t,0,g))};
        if(!b[t]){if(!capOnly||r===last)push(t,0);if(!capOnly&&r===home&&!b[t+d])L.push(mk(s,t+d,0,4))}
        for(const o of[-1,1]){const q=t+o;if(q&136)continue;if(b[q]*side<0)push(q,0);else if(q===ep)L.push(mk(s,q,0,1))}
      }else if(p===2||p===6){for(const d of p===2?ND:KD){const t=s+d;if(t&136)continue;const c=b[t]*side;if(c<0||(!c&&!capOnly))L.push(mk(s,t,0,0))}
        if(p===6&&!capOnly){const w=side>0,k=w?1:4,q=w?2:8;
          if(cas&k&&!b[s+1]&&!b[s+2]&&!attacked(s,-side)&&!attacked(s+1,-side))L.push(mk(s,s+2,0,2));
          if(cas&q&&!b[s-1]&&!b[s-2]&&!b[s-3]&&!attacked(s,-side)&&!attacked(s-1,-side))L.push(mk(s,s-2,0,2))}
      }else for(const d of p===3?BD:p===4?RD:KD){let t=s+d;while(!(t&136)){const c=b[t]*side;if(c>0)break;if(c<0){L.push(mk(s,t,0,0));break}if(!capOnly)L.push(mk(s,t,0,0));t+=d}}
    }return L;
  }
  const CM=new Uint8Array(128).fill(15);CM[0]=13;CM[7]=14;CM[4]=12;CM[112]=7;CM[119]=11;CM[116]=3;
  function make(m){
    const f=F(m),t=T(m),g=FL(m),p=b[f];let c=b[t],cs=t;if(g===1){cs=t-16*side;c=b[cs]}
    hist.push([m,c,cs,cas,ep,half,h1,h2]);
    if(ep>=0){h1^=E1[ep];h2^=E2[ep]}h1^=C1[cas];h2^=C2[cas];
    if(c){tog(c,cs);b[cs]=0}
    tog(p,f);b[f]=0;const n=PR(m)?PR(m)*side:p;b[t]=n;tog(n,t);
    if(g===2){const a=t>f?t+1:t-2,z=t>f?t-1:t+1,r=b[a];tog(r,a);b[a]=0;b[z]=r;tog(r,z)}
    if(p===6)kings[0]=t;else if(p===-6)kings[1]=t;
    cas&=CM[f]&CM[t];ep=-1;
    if(g===4&&((!(t-1&136)&&b[t-1]===-side)||(!(t+1&136)&&b[t+1]===-side)))ep=(f+t)>>1;
    half=c||Math.abs(p)===1?0:half+1;side=-side;
    h1^=C1[cas]^S1;h2^=C2[cas]^S2;if(ep>=0){h1^=E1[ep];h2^=E2[ep]}
  }
  function unmake(){
    const [m,c,cs,ca,e,hf,a1,a2]=hist.pop();side=-side;const f=F(m),t=T(m);let p=b[t];if(PR(m))p=side;b[t]=0;b[f]=p;if(c)b[cs]=c;
    if(FL(m)===2){const a=t>f?t+1:t-2,z=t>f?t-1:t+1;b[a]=b[z];b[z]=0}
    if(p===6)kings[0]=f;else if(p===-6)kings[1]=f;cas=ca;ep=e;half=hf;h1=a1;h2=a2;
  }
  const ksq=s=>kings[s>0?0:1], inCheck=()=>attacked(ksq(side),-side);
  function legal(){return gen().filter(m=>{make(m);const ok=!attacked(ksq(-side),side);unmake();return ok})}
  function reps(){let n=1;for(let i=hist.length-2;i>=0&&i>=hist.length-half;i-=2)if(hist[i][6]===h1&&hist[i][7]===h2)n++;return n}
  function thin(){let n=0;const bs=[];for(let s=0;s<120;s++){if(s&136)continue;const p=Math.abs(b[s]);if(p===1||p>3&&p<6)return false;if(p===2)n+=2;if(p===3){n++;bs.push((s>>4)+s&1)}}return n<=1||(n===2&&!bs.length)||(n===bs.length&&bs.every(x=>x===bs[0]))}
  function status(){if(!legal().length)return inCheck()?'mat':'pat';if(half>=100)return'50';if(reps()>=3)return'powt';if(thin())return'mater';return''}
  function evaluate(){
    let s=0,ph=0,wb=0,bb=0;const wp=new Array(8).fill(9),bp=new Array(8).fill(-1),wm=new Array(8).fill(-1),bm=new Array(8).fill(9),wn=[0,0,0,0,0,0,0,0],bn=[0,0,0,0,0,0,0,0],rk=[],L=[];
    for(let q=0;q<120;q++){if(q&136){q+=7;continue}const p=b[q];if(!p)continue;const f=q&7,r=q>>4;
      if(p>0){s+=VAL[p]%20000;if(p<6)s+=PST[p][(7-r)*8+f];if(p===1){if(r<wp[f])wp[f]=r;if(r>wm[f])wm[f]=r;wn[f]++;L.push(q)}else if(p===3)wb++;else if(p===4)rk.push(q)}
      else{s-=VAL[-p]%20000;if(p>-6)s-=PST[-p][r*8+f];if(p===-1){if(r>bp[f])bp[f]=r;if(r<bm[f])bm[f]=r;bn[f]++;L.push(q)}else if(p===-3)bb++;else if(p===-4)rk.push(q)}
      const a=Math.abs(p);ph+=a===5?4:a===4?2:a===2||a===3?1:0}
    if(wb>1)s+=30;if(bb>1)s-=30;ph=Math.min(24,ph);
    for(let f=0;f<8;f++){if(wn[f]>1)s-=12*(wn[f]-1);if(bn[f]>1)s+=12*(bn[f]-1);if(wn[f]&&!wn[f-1]&&!wn[f+1])s-=12;if(bn[f]&&!bn[f-1]&&!bn[f+1])s+=12}
    for(const q of L){const f=q&7,r=q>>4;if(b[q]>0){if(bp[f]<=r&&(f<1||bp[f-1]<=r)&&(f>6||bp[f+1]<=r))s+=[0,8,12,22,40,70,120,0][r]*(ph<12?1.4:1)|0}else if(wp[f]>=r&&(f<1||wp[f-1]>=r)&&(f>6||wp[f+1]>=r))s-=[0,120,70,40,22,12,8,0][r]*(ph<12?1.4:1)|0}
    for(const q of rk){const f=q&7;if(b[q]>0){if(!wn[f])s+=bn[f]?12:22}else if(!bn[f])s-=wn[f]?12:22}
    const w=kings[0],k=kings[1],wi=(7-(w>>4))*8+(w&7),ki=(k>>4)*8+(k&7);
    s+=((PST[6][wi]-PST[6][ki])*ph+(KE[wi]-KE[ki])*(24-ph))/24|0;
    if(ph<8&&Math.abs(s)>300){const lose=s>0?k:w,c=Math.max(Math.abs((lose&7)-3.5),Math.abs((lose>>4)-3.5)),d=Math.abs((w&7)-(k&7))+Math.abs((w>>4)-(k>>4));s+=(s>0?1:-1)*(c*14-d*4)|0}
    if(ph===24||ph>10){for(const [q,p,v] of SH)if(b[q]===p)s+=v}
    return s*side+8;
  }
  const SH=[[1,2,-8],[6,2,-8],[2,3,-8],[5,3,-8],[113,-2,8],[118,-2,8],[114,-3,8],[117,-3,8]];
  // ---- przeszukiwanie
  const TS=1<<18,tk=new Int32Array(TS),tk1=new Int32Array(TS),tm=new Int32Array(TS),ts=new Int16Array(TS),td=new Int8Array(TS),tf=new Int8Array(TS);
  let stop=false,end=0,nodes=0,HH=new Int32Array(128*128),kill=[],pv=[];
  const now=()=>Date.now(), check=()=>{if(!(++nodes&1023)&&now()>end)stop=true};
  function order(L,hm,ply){const k=kill[ply]||0;const sc=L.map(m=>{if(m===hm)return 1e9;const c=Math.abs(b[T(m)])||(FL(m)===1?1:0);if(c)return 1e6+VAL[c]*10-VAL[Math.abs(b[F(m)])]/10;if(PR(m))return 9e5+PR(m);if(m===k)return 8e5;return HH[F(m)*128+T(m)]});
    const ix=L.map((_,i)=>i).sort((x,y)=>sc[y]-sc[x]);return ix.map(i=>L[i])}
  function qs(a,be,ply){
    check();if(stop)return 0;const e=evaluate();if(ply>40)return e;if(e>=be)return e;if(e>a)a=e;let best=e;
    for(const m of order(gen(true),0,ply)){const c=Math.abs(b[T(m)])||1;if(e+VAL[c]+200+(PR(m)?800:0)<a)continue;
      make(m);if(attacked(ksq(-side),side)){unmake();continue}const s=-qs(-be,-a,ply+1);unmake();if(stop)return 0;
      if(s>best){best=s;if(s>a){a=s;if(s>=be)break}}}
    return best;
  }
  function search(d,a,be,ply,nul){
    pv[ply]=[];if(ply&&(half>=100||reps()>1||thin()))return 0;
    const chk=inCheck();if(chk&&ply<24)d++;if(d<=0)return qs(a,be,ply);
    check();if(stop)return 0;const i=h1&TS-1,hit=tk[i]===h2&&tk1[i]===h1,hm=hit?tm[i]:0,wide=be-a>1;
    if(hit&&!wide&&td[i]>=d&&(tf[i]===0||tf[i]===1&&ts[i]>=be||tf[i]===2&&ts[i]<=a))return ts[i];
    if(nul&&!chk&&!wide&&d>=3&&evaluate()>=be){let big=false;for(let q=0;q<120;q++)if(!(q&136)&&b[q]*side>1&&b[q]*side<6){big=true;break}
      if(big){pass();const s=-search(d-3,-be,-be+1,ply+1,false);unpass();if(stop)return 0;if(s>=be&&s<MATE-500)return s}}
    let best=-INF,bm=0,n=0;const a0=a;
    for(const m of order(gen(),hm,ply)){const quiet=!b[T(m)]&&!PR(m);make(m);if(attacked(ksq(-side),side)){unmake();continue}n++;let s;
      if(n===1)s=-search(d-1,-be,-a,ply+1,true);
      else{const r=n>4&&d>=3&&quiet&&!chk?1:0;s=-search(d-1-r,-a-1,-a,ply+1,true);if(!stop&&s>a&&(r||s<be))s=-search(d-1,-be,-a,ply+1,true)}
      unmake();if(stop)return 0;
      if(s>best){best=s;bm=m;if(s>a){a=s;pv[ply]=[m,...(pv[ply+1]||[])];if(s>=be){if(quiet){kill[ply]=m;HH[F(m)*128+T(m)]+=d*d}break}}}}
    if(!n)return chk?-MATE+ply:0;
    if(Math.abs(best)<MATE-500){tk[i]=h2;tk1[i]=h1;tm[i]=bm;ts[i]=best;td[i]=d;tf[i]=best>=be?1:best<=a0?2:0}
    return best;
  }
  function pass(){hist.push([0,0,0,cas,ep,half,h1,h2]);if(ep>=0){h1^=E1[ep];h2^=E2[ep]}ep=-1;h1^=S1;h2^=S2;half=0;side=-side}
  function unpass(){const x=hist.pop();ep=x[4];half=x[5];h1=x[6];h2=x[7];side=-side}
  // Ocena każdego ruchu w pozycji; wynik z punktu widzenia strony na ruchu
  function analyse({time=600,depth=20,margin=400}={}){
    stop=false;nodes=0;end=now()+time;HH.fill(0);kill=[];let R=order(legal(),0,0).map(m=>({m,s:-INF,pv:[m]})),done=0;
    for(let d=1;d<=depth&&R.length;d++){let best=-INF;const N=[];
      for(const r of R){const lo=best===-INF?-INF:Math.max(-INF,best-margin);make(r.m);const s=-search(d-1,-INF,-lo,1,true);const line=[r.m,...(pv[1]||[])];unmake();if(stop&&d>1)break;N.push({m:r.m,s,pv:line});if(s>best)best=s}
      if(stop&&d>1)break;N.sort((x,y)=>y.s-x.s);R=N;done=d;if(best>MATE-500&&MATE-best<=d)break;if(now()>end)break}
    return{moves:R,depth:done,nodes};
  }
  function perft(d){if(!d)return 1;let n=0;for(const m of legal()){if(d===1){n++;continue}make(m);n+=perft(d-1);unmake()}return n}
  reset();
  return{b,F,T,PR,FL,VAL,MATE,reset,fen,make,unmake,pass,unpass,legal,attacked,attackers,see,inCheck,ksq,status,evaluate,analyse,perft,get side(){return side},get n(){return hist.length},get last(){return hist[hist.length-1]}};
}
