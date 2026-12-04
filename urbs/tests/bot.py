#!/usr/bin/env python3
"""Bot-tester gry Urbs („małpa”).

Uruchamia grę w przeglądarce bez okna i przez kilka minut gra jak niecierpliwy gracz:
losowo wybiera narzędzia, klika i przeciąga po mapie, stuka w przyciski interfejsu, wydaje
rozkazy oddziałom, cofa, przełącza epoki, projektuje budynki. Co kilka kroków sprawdza zasady
z invariants.js. Każde nowe naruszenie zapisuje ze zrzutem ekranu i listą ostatnich kroków.

Przykład:
  python3 urbs/tests/bot.py --steps 300 --seed 7
  python3 urbs/tests/bot.py --steps 150 --mobile --scenario rome
Wynik: urbs/tests/out/raport.md (+ zrzuty). Kod wyjścia 1, gdy coś znaleziono.

Wymaga: pip install playwright && playwright install chromium
Opcja --three DIR podmienia three.js z CDN na lokalną kopię (gdy nie ma internetu).
"""
import argparse, asyncio, functools, http.server, json, os, random, shutil, socketserver, sys, tempfile, threading, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAME = HERE.parent / 'index.html'
INV = (HERE / 'invariants.js').read_text(encoding='utf-8')
SCENARIOS = ['empty', 'pompeii', 'rome', 'castrum', 'vindobona', 'londinium']
ORDERS = ['testudo', 'guard', 'patrol', 'drill', 'rest', 'ave', 'form', 'home']
# przyciski, których bot nie dotyka: wyjście ze strony, instalacja, prawdziwa wysyłka raportu
SKIP_TEXT = ('Zainstaluj', 'Wyślij raport', 'Pobierz')


def serve(three):
    tmp = Path(tempfile.mkdtemp(prefix='urbs-bot-'))
    s = GAME.read_text(encoding='utf-8')
    s = s.replace('  window.__urbsReady=true;', '  window.__T=(c)=>eval(c); window.__urbsReady=true;', 1)
    if three:
        s = s.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/', '/three/')
        os.symlink(Path(three).resolve(), tmp / 'three')
    (tmp / 'index.html').write_text(s, encoding='utf-8')
    for extra in ('manifest.webmanifest', 'sw.js', 'icon.png', 'icon-192.png', 'icon-512.png'):
        if (GAME.parent / extra).exists(): shutil.copy(GAME.parent / extra, tmp / extra)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    H = functools.partial(Quiet, directory=str(tmp))
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def run(a):
    from playwright.async_api import async_playwright
    rnd = random.Random(a.seed)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('*.png'): f.unlink()
    srv, url = serve(a.three)
    steps, findings, seen, errors = [], [], set(), []
    W, H = (390, 780) if a.mobile else (1100, 760)

    async with async_playwright() as p:
        args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
        br = await p.chromium.launch(executable_path=a.chrome or None, args=args)
        ctx = await br.new_context(viewport={'width': W, 'height': H}, is_mobile=a.mobile, has_touch=a.mobile)
        pg = await ctx.new_page()
        await pg.route('**/api/urbs-bug', lambda r: r.abort())
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        pg.on('pageerror', lambda e: errors.append('wyjątek: ' + str(e).split('\n')[0]))
        pg.on('console', lambda m: errors.append('console.error: ' + m.text[:300]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        await pg.goto(url); await pg.wait_for_function('window.__urbsReady', timeout=90000); await pg.wait_for_timeout(1200)

        async def T(code):
            return await pg.evaluate('c=>{ try{ return String(window.__T(c)); }catch(e){ return "EXC "+(e&&e.message); } }', code)

        async def report(kind, msg, x=None, z=None):
            key = kind + '|' + ''.join(ch for ch in msg if not ch.isdigit())[:80]
            if key in seen: return
            seen.add(key)
            if x is not None:  # pokaż miejsce
                await T(f"(()=>{{ const X={x}+0.5-N/2, Z={z}+0.5-N/2, y=hgt[I({x},{z})]*LH; controls.target.set(X,y,Z); camera.position.set(X+4,y+5,Z+5); controls.update(); }})()")
                await pg.wait_for_timeout(700)
            shot = f'{len(findings)+1:02d}-{kind}.png'
            await pg.screenshot(path=str(out / shot))
            findings.append({'kind': kind, 'msg': msg, 'shot': shot, 'step': len(steps), 'last': steps[-12:]})
            print(f'  ⚠ {kind}: {msg}')

        async def canvas_pt():
            return rnd.uniform(W * 0.15, W * 0.85), rnd.uniform(H * 0.2, H * (0.62 if a.mobile else 0.78))

        tools = json.loads(await T("JSON.stringify(TOOLS.filter(t=>t.id&&t.kind!=='camera').map(t=>t.id))"))
        scen = a.scenario or rnd.choice(SCENARIOS)
        await T(f"newGame('{scen}'); hideInfo(); window.__bot={{units:{{}},preset:new Set([...buildings.values()].map(b=>b.type+'@'+b.x+','+b.z))}}; 1")
        steps.append(f'nowa gra: {scen}')
        res = await T("(()=>{ if([...buildings.values()].some(b=>RECRUIT[b.type])) return 'koszary są'; for(let k=0;k<800;k++){ const R=k<300?14:N/2-8, x=Math.floor(N/2-R+Math.random()*2*R), z=Math.floor(N/2-R+Math.random()*2*R); if(canPlace('castra',x,z,0)){ addBuilding('castra',x,z,0,1,false); return 'bot stawia obóz legionowy'; } } return 'brak miejsca na obóz'; })()")
        steps.append(res)
        await pg.wait_for_timeout(1500)
        t_start = time.time()

        for n in range(a.steps):
            r = rnd.random()
            try:
                if r < 0.42:  # narzędzie + klik albo przeciągnięcie po mapie
                    t = rnd.choice(tools); await T(f"selectTool('{t}'); 1")
                    x1, y1 = await canvas_pt()
                    if rnd.random() < 0.5:
                        await pg.mouse.click(x1, y1); steps.append(f'{t}: klik {int(x1)},{int(y1)}')
                    else:
                        x2, y2 = await canvas_pt()
                        await pg.mouse.move(x1, y1); await pg.mouse.down()
                        for k in range(1, 7): await pg.mouse.move(x1 + (x2 - x1) * k / 6, y1 + (y2 - y1) * k / 6)
                        await pg.mouse.up(); steps.append(f'{t}: przeciągnięcie {int(x1)},{int(y1)} → {int(x2)},{int(y2)}')
                    await T("if(typeof confirmPending!=='undefined'&&confirmPending) try{ confirmPending(); }catch(_){}; 1")
                elif r < 0.62:  # losowy przycisk interfejsu
                    btns = json.loads(await pg.evaluate('''()=>JSON.stringify([...document.querySelectorAll('button,[role=button],.ri,.it,.mtab,select,input[type=checkbox],input[type=range]')].filter(e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e); return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight&&s.visibility!=='hidden'&&s.pointerEvents!=='none'&&+s.opacity>0.2&&!e.disabled&&!e.closest('a[href]'); }).map(e=>{ const r=e.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2,(e.innerText||e.title||e.id||e.tagName).trim().slice(0,40)]; }))'''))
                    btns = [b for b in btns if not any(s in b[2] for s in SKIP_TEXT)]
                    if btns:
                        bx, by, lab = rnd.choice(btns)
                        await pg.mouse.click(bx, by); steps.append(f'przycisk: „{lab}”')
                elif r < 0.72:  # oddziały
                    res = await T("""(()=>{ const bs=[...buildings.values()].filter(b=>RECRUIT[b.type]); if(!units.length||Math.random()<0.3){ if(!bs.length) return 'brak koszar'; const b=bs[Math.floor(Math.random()*bs.length)], ty=RECRUIT[b.type][Math.floor(Math.random()*RECRUIT[b.type].length)]; recruit(ty,b); return 'wystaw '+ty; }
                      const pick=units.filter(()=>Math.random()<0.6); setSelection(pick.length?pick:[units[0]]); return 'zaznacz '+selUnits.map(u=>unitName(u)).join(', '); })()""")
                    steps.append('oddziały: ' + res)
                    if units_ok(res):
                        if rnd.random() < 0.5:
                            o = rnd.choice(ORDERS); await T(f"setOrderAll('{o}'); 1"); steps.append(f'rozkaz: {o}')
                        else:
                            x1, y1 = await canvas_pt(); await T("selectTool('camera'); 1"); await pg.mouse.click(x1, y1); steps.append(f'oddziały idą do {int(x1)},{int(y1)}')
                elif r < 0.78:
                    await T("undo(); 1"); steps.append('cofnij ↶')
                elif r < 0.84:  # kamera
                    x1, y1 = await canvas_pt(); await pg.mouse.move(x1, y1); await pg.mouse.wheel(0, rnd.choice([-400, -200, 200, 400])); steps.append('zoom')
                elif r < 0.89:  # epoka (w Rzymie)
                    res = await T("(()=>{ const b=[...document.querySelectorAll('#timeline:not(.hide) button')]; if(!b.length) return 'brak osi czasu'; const e=b[Math.floor(Math.random()*b.length)]; e.click(); return 'epoka '+(e.innerText||'').split('\\n')[0]; })()")
                    steps.append(res)
                    await pg.wait_for_timeout(2500)  # przebudowa miasta na nową epokę – to „gotowa mapa”, nie ruch gracza
                    await T("window.__bot.preset=new Set([...buildings.values()].map(b=>b.type+'@'+b.x+','+b.z)); 1")
                elif r < 0.94:  # projektowanie budynku
                    res = await T("(()=>{ const L=[...buildings.values()].filter(b=>canDesign(b)); if(!L.length) return 'brak budynków'; const b=L[Math.floor(Math.random()*L.length)]; openDesigner(b); const bt=[...document.querySelectorAll('#designer button')].filter(x=>!x.classList.contains('x')); for(let k=0;k<3&&bt.length;k++) bt[Math.floor(Math.random()*bt.length)].click(); closeDesigner(); return 'projektuj '+b.type; })()")
                    steps.append(res)
                else:  # zapis → wczytanie
                    res = await T("(()=>{ const n=buildings.size, s=serialize(); deserialize(s); return 'zapis/wczytanie '+n+'→'+buildings.size; })()")
                    steps.append(res)
                    a1, b1 = res.split(' ')[-1].split('→') if '→' in res else ('0', '0')
                    if a1 != b1: await report('zapis', f'po zapisie i wczytaniu liczba budynków zmieniła się: {a1} → {b1}')
            except Exception as e:
                steps.append(f'(krok nieudany: {str(e)[:80]})')
            await pg.wait_for_timeout(rnd.randint(150, 600))

            while errors:
                await report('blad-js', errors.pop(0))
            if n % 5 == 4:
                res = await T(INV)
                if res.startswith('EXC'):
                    await report('sprawdzanie', 'invariants.js: ' + res)
                else:
                    for f in json.loads(res): await report(f['kind'], f['msg'], f['x'], f['z'])
            if n % 25 == 0: print(f'krok {n}/{a.steps} · {scen} · znalezisk: {len(findings)}')

        fps = await pg.evaluate('()=>new Promise(r=>{ let n=0; const t0=performance.now(); const f=()=>{ n++; if(performance.now()-t0<2000) requestAnimationFrame(f); else r(n/2); }; requestAnimationFrame(f); })')
        stats = await T("'budynki '+buildings.size+', oddziały '+units.length+', przechodnie '+agents.length")
        await br.close()
    srv.shutdown()

    md = [f'# Raport bota Urbs', '', f'- scenariusz: **{scen}**, ziarno {a.seed}, kroków {a.steps}, {"telefon" if a.mobile else "komputer"}',
          f'- czas: {time.time()-t_start:.0f} s, na końcu: {stats}, ~{fps:.0f} klatek/s (bez karty graficznej – tylko orientacyjnie)',
          f'- znalezisk: **{len(findings)}**', '']
    for i, f in enumerate(findings, 1):
        md += [f'## {i}. {f["kind"]}', '', f['msg'], '', f'![zrzut]({f["shot"]})', '', f'<details><summary>ostatnie kroki przed znaleziskiem (krok {f["step"]})</summary>', '']
        md += ['- ' + s for s in f['last']] + ['', '</details>', '']
    (out / 'raport.md').write_text('\n'.join(md), encoding='utf-8')
    (out / 'raport.json').write_text(json.dumps({'scenario': scen, 'seed': a.seed, 'findings': findings}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'\nGotowe: {len(findings)} znalezisk → {out / "raport.md"}')
    return 1 if findings else 0


def units_ok(res):
    return res.startswith('zaznacz')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--steps', type=int, default=300)
    ap.add_argument('--seed', type=int, default=int(time.time()) % 10000)
    ap.add_argument('--scenario', choices=SCENARIOS)
    ap.add_argument('--mobile', action='store_true')
    ap.add_argument('--three', help='folder z lokalną kopią three.js (zamiast CDN)')
    ap.add_argument('--chrome', help='ścieżka do Chrome (domyślnie Chromium z Playwright)')
    ap.add_argument('--out', default=str(HERE / 'out'))
    sys.exit(asyncio.run(run(ap.parse_args())))
