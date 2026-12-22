// Rozgrywka, przeciwnik i trener
{
const $=i=>document.getElementById(i),G=ChessCore(),{F,T,PR,FL,MATE,VAL}=G,b=G.b;
const NOM=['','Pion','Skoczek','Goniec','Wieża','Hetman','Król'],ACC=['','piona','skoczka','gońca','wieżę','hetmana','króla'],DAT=['','pionowi','skoczkowi','gońcowi','wieży','hetmanowi','królowi'],LET=['','','S','G','W','H','K'];
const LV=[['Giermek','dopiero się uczy',1,300,460],['Łucznik','często się myli',2,150,260],['Rycerz','czasem coś przeoczy',3,75,140],['Kasztelan','gra solidnie',5,25,50],['Arcymag','nie wybacza błędów',30,0,0]];
const OP=[['warn','Ostrzegaj, zanim popełnię błąd',1],['mark','Zaznaczaj moje zagrożone figury',1],['guess','Pozwól mi zgadywać ruch przeciwnika',0],['cine','Zbliżenia kamery przy walce',1],['fast','Szybsze animacje',0],['badge','Symbole nad figurami',0],['sound','Dźwięk',1]];
let st={moves:[],me:1,lvl:1,log:[],set:Object.fromEntries(OP.map(o=>[o[0],!!o[2]]))};
try{const s=JSON.parse(localStorage.getItem('zywe-szachy'));if(s&&Array.isArray(s.moves))st={...st,...s,set:{...st.set,...s.set}}}catch(e){}
const save=()=>{try{localStorage.setItem('zywe-szachy',JSON.stringify(st))}catch(e){}};
let run=0,mode='idle',sel=-1,an=null,anP=null,thrP=null,hs=0,cur=-1,mk=[],askR=null;
const sq=s=>'abcdefgh'[s&7]+((s>>4)+1), mv=(m,p)=>FL(m)===2?(T(m)>F(m)?'krótka roszada':'długa roszada'):`${NOM[p]} ${sq(F(m))}–${sq(T(m))}`, pc=m=>Math.abs(b[F(m)]);
const pts=n=>n===1?'1 punkt':n<5?n+' punkty':n+' punktów';

// ---- komputer liczy w tle
let W=null,wid=0;const wq={};
const job=(C,d)=>{C.reset(d.moves);if(d.threat){if(C.inCheck())return null;C.pass()}return C.analyse(d.o)};
try{W=new Worker(URL.createObjectURL(new Blob([`const C=(${ChessCore})(),job=${job};onmessage=e=>postMessage({id:e.data.id,r:job(C,e.data)})`],{type:'text/javascript'})));W.onmessage=e=>{wq[e.data.id]?.[0](e.data.r);delete wq[e.data.id]};W.onerror=()=>{W=null;for(const k in wq){wq[k][0](job(ChessCore(),wq[k][1]));delete wq[k]}}}catch(e){W=null}
const think=(o,threat)=>new Promise(r=>{const d={id:++wid,moves:[...st.moves],o,threat};wq[d.id]=[r,d];if(W)W.postMessage(d);else setTimeout(()=>{r(job(ChessCore(),d));delete wq[d.id]},30)});

// ---- trener: rozumienie pozycji
const squares=f=>{const L=[];for(let s=0;s<120;s++)if(!(s&136)&&b[s]&&f(b[s],s))L.push(s);return L};
const hanging=side=>squares((p,s)=>p*side>0&&Math.abs(p)<6&&G.see(s,-side)>=90);
const list=(L,W=ACC)=>L.map(s=>`${W[Math.abs(b[s])]} na ${sq(s)}`).join(' i ');
function why(m,score,pv){ // powody ruchu: [klucz, opis]
  const me=G.side,p=pc(m),f=F(m),t=T(m),cap=FL(m)===1?1:Math.abs(b[t]),out=[],h0=hanging(me),free=cap&&!G.attacked(t,-me),n=G.n,lm=G.last,rec=cap&&lm&&lm[1]&&T(lm[0])===t;
  const files=q=>squares((x,s)=>x===q&&(s&7)===(t&7)).length,own=files(me),prom=PR(m),pre=new Set(G.attackers?squares((x,s)=>x*me<0&&G.attackers(s,me).includes(f)):[]);
  if(score>MATE-500){const k=Math.ceil((MATE-score)/2);out.push(['mat',k<=1?'daje mata':`prowadzi do mata w ${k} ruchach`])}
  const seeGain=cap&&(free||VAL[cap]>VAL[p]+60);
  G.make(m);const chk=G.inCheck(),mat=chk&&!G.legal().length;
  if(cap)out.push(rec?['wym',`odbija ${ACC[cap]}`]:seeGain?['zysk',free?`zdobywa ${ACC[cap]} za darmo`:`bije ${ACC[cap]}, wartościowszą figurę`]:['wym',`bije ${ACC[cap]}`]);
  if(prom)out.push(['prom',`zamienia piona w ${ACC[prom]}`]);
  const tg=squares((x,s)=>x*me<0&&G.attackers(s,me).includes(t)&&(Math.abs(x)===6||VAL[Math.abs(x)]>VAL[p]+60||G.see(s,me)>=90)),safe=G.see(t,-me)<90;
  if(safe&&tg.length>1)out.push(['wid',`atakuje naraz ${list(tg)} (widełki)`]);
  else{if(chk&&!mat)out.push(['szach','szachuje króla']);const x=tg.filter(s=>Math.abs(b[s])<6&&!pre.has(s));if(safe&&x.length)out.push(['atak',`atakuje ${list(x)}`])}
  const h1=hanging(me);if(h0.includes(f)&&safe)out.push(['uciecz','ucieka spod bicia']);const pr=h0.filter(s=>s!==f&&!h1.includes(s)&&b[s]);if(pr.length)out.push(['bron',`broni ${list(pr)}`]);
  G.unmake();
  if(FL(m)===2)out.push(['rosz','chowa króla w bezpieczne miejsce i włącza wieżę do gry']);
  const home=me>0?0:7;if((p===2||p===3)&&f>>4===home&&n<24)out.push(['rozw','wprowadza figurę do gry']);
  if(p===1&&n<12&&/^(d4|e4|d5|e5)$/.test(sq(t)))out.push(['cent','zajmuje centrum i otwiera drogę figurom']);
  if(p===4&&!own)out.push(['lin',`ustawia wieżę na linii ${sq(t)[0]} bez własnych pionów`]);
  if(p===1&&!out.length&&(me>0?t>>4:7-(t>>4))>=4)out.push(['pas','posuwa piona ku promocji']);
  if(p===6&&!out.length&&squares(x=>Math.abs(x)>1&&Math.abs(x)<6).length<=4)out.push(['krol','aktywizuje króla, w końcówce to ważna figura']);
  return out;
}
const say1=(m,s)=>{const w=why(m,s).slice(0,2).map(x=>x[1]);return w.length?w.join(w.length>1&&/ i /.test(w.join())?', a przy tym ':' i '):'poprawia ustawienie figur'};
const IDEA={mat:'Da się wymusić mata. Szukaj ruchów, po których król ma coraz mniej pól.',zysk:'Coś można zdobyć. Sprawdź, które figury przeciwnika są bez obrony.',wym:'Rozważ wymianę. Policz, kto bije ostatni.',prom:'Pion jest o krok od awansu.',wid:'Szukaj ruchu, który zaatakuje dwie rzeczy naraz.',szach:'Poszukaj szacha, przeciwnik będzie musiał na niego odpowiedzieć.',atak:'Możesz zyskać tempo, atakując cenniejszą figurę.',uciecz:'Jedna z twoich figur jest pod biciem.',bron:'Coś twojego wymaga obrony.',rosz:'Pomyśl o bezpieczeństwie króla.',rozw:'Ta figura jeszcze śpi. Wprowadź ją do gry.',cent:'Walcz o środek planszy.',lin:'Wieże lubią linie bez pionów.',pas:'Ten pion może kiedyś zostać hetmanem.',krol:'Zostało mało figur, więc król może wyjść do walki.'};
function plan(){
  const me=st.me;if(G.inCheck())return'Jesteś w szachu. Możesz uciec królem, zasłonić go albo zbić atakującego.';
  const n=G.n,home=me>0?0:7,sl=squares((p,s)=>(p===2*me||p===3*me)&&s>>4===home),k=G.ksq(me),mat=balance()*me,heavy=squares(p=>Math.abs(p)>1&&Math.abs(p)<6).length;
  if(n<2)return'Zacznij od piona w centrum: zajmiesz środek i otworzysz drogę gońcowi oraz hetmanowi.';
  if(heavy<=4){return mat>=3?'Masz przewagę w końcówce. Prowadź piona do promocji i wspieraj go królem.':'To końcówka: wyprowadź króla do centrum i pilnuj pionów, które mogą dojść do końca.'}
  if(n<24&&sl.length>=2)return`Rozwijaj się: na starcie stoją jeszcze ${sl.map(s=>sq(s)).join(', ')}. Każdą figurą rusz raz, zanim ruszysz drugi raz tą samą.`;
  if(n<34&&k===(home*16+4))return'Schowaj króla: zrób miejsce między nim a wieżą i wykonaj roszadę.';
  if(mat>=3)return'Masz więcej figur, więc wymiany ci służą. Każda upraszcza drogę do wygranej.';
  if(mat<=-3)return'Masz mniej figur: unikaj wymian i szukaj widełek albo ataku na króla.';
  let w=-1,c=99;const L=G.legal();for(const s of squares(p=>p*me>1&&p*me<6)){const x=L.filter(m=>F(m)===s&&(b[T(m)]||!G.attacked(T(m),-me))).length;if(x<c){c=x;w=s}}
  return w>=0?`Popraw najgorzej stojącą figurę. Teraz najmniej może ${NOM[Math.abs(b[w])].toLowerCase()} na ${sq(w)}.`:'Zanim ruszysz, sprawdź szachy, bicia i groźby po obu stronach.';
}
const PV=[0,1,3,3,5,9,0],balance=()=>{let s=0;for(let i=0;i<120;i++)if(!(i&136))s+=Math.sign(b[i])*PV[Math.abs(b[i])];return s};

// ---- wyświetlanie
function say(L){const E=$('say');E.replaceChildren(...L.filter(Boolean).map(([h,t,c])=>{const p=document.createElement('p');if(c)p.className=c;if(h){const x=document.createElement('b');x.textContent=h+' ';p.append(x)}p.append(t);return p}));E.scrollTop=0}
function who(){const d=balance()*st.me;$('who').textContent=`${LV[st.lvl][0]}${d?` · ${d>0?'+':'−'}${Math.abs(d)} dla ${d>0?'ciebie':'niego'}`:''}`}
const bar=s=>{$('bar').firstElementChild.style.width=50+50*Math.tanh(s/450)+'%';$('bar').setAttribute('aria-label',`Szanse: ${s>150?'przewaga twoja':s<-150?'przewaga przeciwnika':'równo'}`)};
let bt;function banner(t,d=1300){const e=$('ban');e.textContent=t;e.classList.add('on');clearTimeout(bt);bt=setTimeout(()=>e.classList.remove('on'),d)}
function marks(x=[]){mk=x;const L=[],l=st.moves[st.moves.length-1];if(l)L.push([F(l),'last'],[T(l),'last']);if(G.inCheck())L.push([G.ksq(G.side),'check']);
  if(st.set.mark&&mode==='me'&&sel<0)hanging(st.me).forEach(s=>L.push([s,'danger']));
  if(sel>=0){L.push([sel,'sel']);const done=new Set();for(const m of G.legal())if(F(m)===sel&&!done.has(T(m))){done.add(T(m));L.push([T(m),b[T(m)]||FL(m)===1?'hit':'dot'])}}
  if(cur>=0)L.push([cur,'cur']);Scena.setMarks([...L,...x]);for(const[s,f]of Scena.figs)f.sel=s===sel}
function btns(){const my=mode==='me';$('hint').disabled=!my&&mode!=='end';$('thr').disabled=!my;$('undo').disabled=!(my||mode==='end')||!canUndo();$('hint').textContent=mode==='end'?'Nowa gra':['Podpowiedź','Pokaż ruch','Co będzie dalej?','Podpowiedź'][hs]}
const canUndo=()=>st.moves.length>=(st.me>0?1:2);
function ask(L){return new Promise(r=>{askR=r;const A=$('ask');A.replaceChildren(...L.map(([t,v,p])=>{const x=document.createElement('button');x.textContent=t;if(p)x.className='p';x.onclick=()=>closeAsk(v);return x}));A.hidden=false;$('act').hidden=true})}
function closeAsk(v){$('ask').hidden=true;$('act').hidden=false;const r=askR;askR=null;r?.(v)}

// ---- przebieg partii
async function animate(m){
  const f=F(m),t=T(m),figs=Scena.figs,A=figs.get(f),c=FL(m)===1?t-16*G.side:t,v=figs.get(c),pr=PR(m)*G.side;
  Scena.setArrows([]);Scena.setMarks([[f,'last'],[t,'last']]);figs.delete(f);if(v)figs.delete(c);figs.set(t,A);A.sel=false;
  // zbita figura musi być nadal animowana, dlatego przekazujemy ją do sceny
  await Scena.move(A,f,t,v);
  if(FL(m)===2){const a=t>f?t+1:t-2,z=t>f?t-1:t+1,R=figs.get(a);figs.delete(a);figs.set(z,R);if(Scena.calm)await Scena.move(R,a,z);else{R.busy=1;await Scena.leap(R,Scena.pos(z),1.5);R.root.rotation.y=R.home;R.busy=0}}
  if(pr)await Scena.promote(t,pr);
}
async function play(m,id){
  mode='anim';sel=-1;btns();const s=G.side;await animate(m);if(id!==run)return false;
  G.make(m);st.moves.push(m);save();who();marks();
  if(G.status()){end();return false}
  if(G.inCheck()){banner('Szach!');Scena.setMarks([[G.ksq(-s),'check']]);await Scena.salute(Scena.figs.get(T(m)),Scena.figs.get(G.ksq(-s)));if(id!==run)return false;marks()}
  return true;
}
async function myTurn(lead){
  const id=run;mode='me';sel=-1;hs=0;an=null;marks();btns();Scena.setArrows([]);
  const base=[...(lead||[]),['Plan:',plan()]];say(base);
  anP=think({time:750,margin:450});thrP=think({time:260,depth:5,margin:60},true);
  const a=await anP;if(id!==run)return;an=a;bar(a.moves[0].s);
  const t=await thrP;if(id!==run||mode!=='me'||hs||sel>=0&&0)return;const x=threat(t);
  if(x&&!askR)say([...(lead||[]),['Groźba:',x.txt,'bad'],['Plan:',plan()]]);
}
function threat(t){
  if(!t||!t.moves.length||!an)return null;const r=t.moves[0],m=r.m;if(r.s+an.moves[0].s<150&&r.s<MATE-500)return null;
  const p=pc(m);G.pass();const K=why(m,r.s).map(x=>x[0]),w=say1(m,r.s);G.unpass();if(!K.some(k=>/^(mat|zysk|wid|prom)$/.test(k))&&!(b[T(m)]&&G.see(T(m),-st.me)>=90))return null;return{m,txt:`${mv(m,p)}, bo ${w}.`};
}
const qual=l=>l<=15?['Najlepszy ruch','ok']:l<=55?['Dobry ruch','ok']:l<=130?['Niedokładność','']:l<=280?['Błąd','bad']:['Poważny błąd','bad'];
async function tryMove(L){
  const id=run;let m=L[0];
  if(L.length>1){mode='ask';btns();say([['Awans!','Pion doszedł do końca. W co ma się zmienić?']]);const p=await ask([['Hetman',5,1],['Wieża',4],['Goniec',3],['Skoczek',2]]);if(id!==run)return;m=L.find(x=>PR(x)===p)}
  mode='wait';sel=-1;marks();btns();
  const a=an||await anP;if(id!==run)return;an=a;const best=a.moves[0],e=a.moves.find(x=>x.m===m)||best;
  const cl=x=>Math.max(-1200,Math.min(1200,x)),loss=best.s>MATE-500&&e.s<=MATE-500?Math.max(200,cl(best.s)-cl(e.s)):cl(best.s)-cl(e.s);
  if(st.set.warn&&loss>=140&&!(e.s>700&&best.s<MATE-500)){
    const p=pc(m),r=e.pv[1],A=[[F(m),T(m),'#f2e6cf','1']];let txt;
    if(best.s>MATE-500)txt='Masz tu wymuszonego mata, a ten ruch go wypuszcza.';
    else if(r){G.make(m);const rp=pc(r),q=e.s<-MATE+500?`dostajesz mata, zaczyna ${mv(r,rp)}`:`${mv(r,rp)}, bo ${say1(r,0)}`;G.unmake();A.push([F(r),T(r),'#ff5a48','2']);txt=`Po ruchu ${mv(m,p)} przeciwnik ma odpowiedź: ${q}.`}
    else txt='Ten ruch wyraźnie pogarsza twoją pozycję.';
    mode='ask';Scena.setArrows(A);Scena.sfx.tick();say([['Zaczekaj.',txt,'bad'],Math.abs(e.s)<MATE-500&&best.s<MATE-500&&['',loss>=280?'Stracisz na tym co najmniej figurę.':'Stracisz na tym około piona lub dwóch.']]);
    const go=await ask([['Wybiorę inny ruch',0,1],['Gram mimo to',1]]);if(id!==run)return;Scena.setArrows([]);
    if(!go){mode='me';hs=0;btns();marks();say([['Dobrze.','Szukaj dalej. Przy każdym ruchu zapytaj: co przeciwnik zrobi zaraz potem?']]);return}
  }
  const p=pc(m),[q,c]=qual(loss),bp=pc(best.m);
  const better=loss>55?` Lepszy był ruch ${mv(best.m,bp)}, bo ${say1(best.m,best.s)}.`:'';const note=loss>15&&loss<=55?'':better;
  st.log.push({n:st.moves.length,loss:Math.round(loss),t:mv(m,p),b:loss>55?mv(best.m,bp):''});
  const line=[q+':',`${mv(m,p)} ${say1(m,e.s)}.${note}`,c];say([line]);bar(e.s);
  if(await play(m,id))opp(line);
}
async function opp(line){
  const id=run,[,,depth,noise,cap]=LV[st.lvl];mode='opp';btns();
  const p=think({time:st.lvl===4?1300:500,depth:Math.max(depth,1),margin:Math.max(cap,60)});if(line)say([line,['','Przeciwnik myśli…']]);
  const t0=performance.now(),a=await p;if(id!==run)return;const top=a.moves[0].s;
  let pick=a.moves[0],bs=-1e9;for(const r of a.moves){if(r.s<top-cap)break;const s=r.s+Math.random()*noise;if(s>bs){bs=s;pick=r}}
  let g=null;
  if(st.set.guess&&G.legal().length>1){
    mode='guess';say([line,['Zgadnij:','Co odpowie przeciwnik? Kliknij jego figurę, a potem pole. Szukaj szachów, bić i gróźb.']]);marks();const r=await ask([['Pomiń',0]]);if(id!==run)return;sel=-1;
    if(r){const e=a.moves.find(x=>x.m===r),ok=r===pick.m;g=ok?['Trafione!','Przewidziałeś ten ruch.','ok']:e&&e.s>=top-40?['Dobra myśl.',`${mv(r,pc(r))} też było mocne.`,'ok']:['Nie tym razem.',`${mv(r,pc(r))} było słabsze.`,'']}
  }else await new Promise(r=>setTimeout(r,Math.max(0,450-(performance.now()-t0))));
  if(id!==run)return;const pcx=pc(pick.m),txt=`${mv(pick.m,pcx)}: ${say1(pick.m,pick.s)}.`;if(g)say([g]);
  if(await play(pick.m,id))myTurn([g||(line&&line[2]!=='ok'?line:null),['Przeciwnik:',txt]].filter(Boolean));
}
async function end(){
  const id=run,s=G.status(),L=G.side;mode='end';btns();const won=s==='mat'&&L!==st.me;
  if(s==='mat'){banner('Szach mat!',2600);marks();const W=[...Scena.figs.values()].filter(f=>(f.s==='w')===(L<0)),Z=[...Scena.figs.values()].filter(f=>(f.s==='w')===(L>0)&&f.t!==6);
    await Scena.fall(Scena.figs.get(G.ksq(L)),()=>{if(won)Scena.sfx.win();Scena.cheer(W);Scena.bow(Z)})}
  else{banner('Remis',2200);Scena.bow([...Scena.figs.values()])}
  if(id!==run)return;const D={pat:'Pat: strona na ruchu nie ma ruchu, ale nie jest w szachu.',50:'50 ruchów bez bicia i ruchu pionem.',powt:'Ta sama pozycja trzy razy.',mater:'Za mało figur, by dać mata.'};
  bar(s==='mat'?won?3000:-3000:0);const w=[...st.log].sort((a,b)=>b.loss-a.loss).filter(x=>x.loss>130).slice(0,2),ok=st.log.filter(x=>x.loss<=55).length;
  say([[won?'Zwycięstwo!':s==='mat'?'Przegrana.':'Remis.',s==='mat'?won?'Król przeciwnika oddał miecz.':'Twój król padł. Cofnij i spróbuj innej obrony albo zagraj od nowa.':D[s],won?'ok':''],st.log.length&&['Dobre ruchy:',`${ok} z ${st.log.length}.`],...w.map(x=>[`Ruch ${(x.n>>1)+1}:`,`zagrałeś ${x.t}, lepszy był ruch ${x.b}.`,'bad'])]);
}
function load(){run++;if(askR)closeAsk();G.reset(st.moves);Scena.opt.flip=st.me<0;Scena.setup(b);Scena.setArrows([]);sel=-1;who();save()}
function fresh(){st.moves=[];st.log=[];load();bar(0);Scena.resetCam();if(st.me>0)myTurn();else opp(['Początek.','Białe zaczynają.',''])}
function resume(){load();Scena.refit();if(G.status())end();else if(G.side===st.me)myTurn();else opp()}
function undo(){if(!canUndo())return;do{st.moves.pop();G.unmake()}while(G.side!==st.me);st.log=st.log.filter(x=>x.n<st.moves.length);load();myTurn([['Cofnięto.','Spróbuj inaczej.']])}

// ---- wskazywanie pól
function tap(L){
  if(!L.length)return;const own=mode==='me'?st.me:mode==='guess'?-st.me:0;if(!own)return;Scena.setArrows([]);
  const leg=G.legal();if(sel>=0)for(const s of L){const M=leg.filter(m=>F(m)===sel&&T(m)===s);if(M.length){if(mode==='guess')closeAsk(M[0]);else tryMove(M);return}}
  const p=L.find(s=>b[s]*own>0);
  if(p===undefined||p===sel){sel=-1;marks();return}
  sel=p;Scena.sfx.tick();marks();
  if(!leg.some(m=>F(m)===p)&&mode==='me')say([[`${NOM[Math.abs(b[p])]} na ${sq(p)}`,G.inCheck()?'nie pomoże teraz królowi.':'nie ma teraz dozwolonego ruchu.']]);
}
Scena.tap=tap;
$('cv').addEventListener('keydown',e=>{const d={ArrowUp:16,ArrowDown:-16,ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();const n=cur<0?(st.me>0?20:100):cur+d*st.me;if(!(n&136))cur=n;marks(mk)}else if((e.key==='Enter'||e.key===' ')&&cur>=0){e.preventDefault();tap([cur])}});

$('hint').onclick=async()=>{
  Scena.audio();if(mode==='end'){menu(true);return}if(mode!=='me')return;const id=run;if(!an){say([['Chwila,','analizuję pozycję…']]);const a=await anP;if(id!==run||mode!=='me')return;an=a}
  sel=-1;const r=an.moves[0],m=r.m,p=pc(m),w=why(m,r.s);if(hs>=3)hs=0;
  if(hs===0){say([['Pomysł:',(w[0]&&IDEA[w[0][0]])||'Nie ma tu nic nagłego. Popraw ustawienie jednej figury.'],['',`Przyjrzyj się ${DAT[p]} na ${sq(F(m))}.`]]);marks([[F(m),'hint']]);hs=1}
  else if(hs===1){say([['Zagraj:',`${mv(m,p)}. Ten ruch ${say1(m,r.s)}.`],['','Stuknij „Co będzie dalej?”, a zobaczysz przewidywany ciąg ruchów.']]);marks([[F(m),'hint'],[T(m),'hint']]);Scena.setArrows([[F(m),T(m),'#ffc93c','1']]);hs=2}
  else{const L=r.pv.slice(0,3),A=[],X=[];let n=0;for(const x of L){const me=G.side===st.me;A.push([F(x),T(x),me?'#ffc93c':'#ff5a48',String(n+1)]);X.push([`${n+1}. ${me?'Ty:':'Przeciwnik:'}`,`${mv(x,pc(x))}, ${say1(x,0)}.`,me?'':'bad']);G.make(x);n++}while(n--)G.unmake();marks();Scena.setArrows(A);say(X);hs=3}
  btns();
};
$('thr').onclick=async()=>{
  Scena.audio();if(mode!=='me')return;const id=run,a=an||await anP,t=await thrP;if(id!==run||mode!=='me')return;an=a;sel=-1;const x=threat(t),h=hanging(st.me),o=hanging(-st.me);
  marks([...h.map(s=>[s,'danger']),...o.map(s=>[s,'loot'])]);Scena.setArrows(x?[[F(x.m),T(x.m),'#ff5a48']]:[]);
  say([x?['Groźba:',x.txt,'bad']:h.length||G.inCheck()?null:['Spokojnie.','Przeciwnik nie ma teraz bezpośredniej groźby.','ok'],G.inCheck()&&['Szach:','to teraz najważniejsze, najpierw ratuj króla.','bad'],h.length&&['Do zbicia masz:',list(h)+'.','bad'],o.length&&['Ty możesz polować na:',list(o)+'.','ok']]);
};
$('undo').onclick=()=>{if(mode==='me'||mode==='end')undo()};
$('flat').onclick=()=>{Scena.opt.top=!Scena.opt.top;$('flat').textContent=Scena.opt.top?'Widok 3D':'Z góry';Scena.refit()};
$('cam').onclick=()=>Scena.resetCam();
// ---- menu
$('lv').innerHTML=LV.map((l,i)=>`<label><input type="radio" name="lv" id="lv${i}" value="${i}"><b>${l[0]}</b><small>${l[1]}</small></label>`).join('');
$('op').innerHTML=OP.map(o=>`<label><input type="checkbox" id="o-${o[0]}">${o[1]}</label>`).join('');
const apply=()=>{Object.assign(Scena.opt,{cine:st.set.cine,badge:st.set.badge,sound:st.set.sound,speed:st.set.fast?1.8:1});OP.forEach(o=>$('o-'+o[0]).checked=st.set[o[0]])};
$('op').onchange=e=>{st.set[e.target.id.slice(2)]=e.target.checked;apply();save();if(mode==='me')marks()};
function menu(first){$('dt').textContent=first?'Wyzwij króla':'Menu';$('back').hidden=!!first&&mode==='idle';$('lv'+st.lvl).checked=true;$(st.me>0?'cw':'cb').checked=true;
  const C=ChessCore(),H=[];st.moves.forEach((m,i)=>{const p=Math.abs(C.b[F(m)]),x=C.b[T(m)]||FL(m)===1;C.make(m);if(!(i%2))H.push(`<span>${i/2+1}.</span>`);H.push(`<span>${FL(m)===2?(T(m)>F(m)?'O-O':'O-O-O'):LET[p]+(p===1&&x?sq(F(m))[0]:'')+(x?'x':'')+sq(T(m))+(PR(m)?'='+LET[PR(m)]:'')}${C.inCheck()?C.legal().length?'+':'#':''}</span>`)});
  $('mw').hidden=!H.length;$('mv').innerHTML=H.join('');$('dlg').showModal();$('lv'+st.lvl).focus({focusVisible:false});$('dlg').scrollTop=0}
$('menu').onclick=()=>menu();$('back').onclick=()=>$('dlg').close();
$('go').onclick=()=>{Scena.audio();st.lvl=+document.querySelector('[name=lv]:checked').value;st.me=+document.querySelector('[name=co]:checked').value;$('dlg').close();fresh()};
$('dlg').addEventListener('close',()=>{if(mode==='idle')fresh()});
window.__gra={G,st,load,resume,tap,Scena,get mode(){return mode},think};
apply();Scena.start();$('load').hidden=true;
if(st.moves.length)resume();else{G.reset();Scena.setup(b);who();say([['Trener:','Wybierz siłę przeciwnika i swoją armię.']]);btns();menu(true)}
}
