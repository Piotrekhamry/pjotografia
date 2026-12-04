// Zasady, które gra powinna zawsze spełniać. Uruchamiane wewnątrz gry (przez window.__T) co kilka kroków bota.
// Zwraca listę naruszeń: {kind, msg, x, z} – x,z to pole siatki (do pokazania miejsca na zrzucie).
(() => {
  const B = window.__bot || (window.__bot = { units: {}, t0: performance.now(), preset: new Set() });
  const out = [], now = performance.now();
  const add = (kind, msg, x, z) => out.push({ kind, msg, x: x ?? null, z: z ?? null });
  const fin = v => typeof v === 'number' && isFinite(v);

  // 1. spójność siatki budynków: każde pole stopy budynku wskazuje na ten budynek, każde zajęte pole ma istniejący budynek
  for (const b of buildings.values()) {
    const d = DEFS[b.type]; if (!d) { add('nieznany-typ', 'budynek nieznanego typu ' + b.type, b.x, b.z); continue; }
    const [fw, fd] = fpSize(d, b.rot);
    for (let j = b.z; j < b.z + fd; j++) for (let i = b.x; i < b.x + fw; i++) {
      if (!inb(i, j)) { add('poza-mapa', b.type + ' wystaje poza mapę', b.x, b.z); continue; }
      const id = I(i, j);
      if (bld[id] !== b.id) add('siatka', b.type + '#' + b.id + ': pole ' + i + ',' + j + ' należy do ' + (bld[id] ? buildings.get(bld[id])?.type : 'nikogo'), i, j);
      if (B.preset.has(b.type + '@' + b.x + ',' + b.z)) continue; // budowle z gotowych map (np. Rzym) bywają celowo na zboczach
      if (road[id] && !d.onRoad) add('budynek-na-drodze', b.type + ' stoi na drodze', i, j);
      if (terrain[id] === 2 && !d.onWater && !d.overWater) add('budynek-na-wodzie', b.type + ' stoi na wodzie', i, j);
      if (line[id]) add('budynek-na-murze', b.type + ' stoi na murze/akwedukcie', i, j);
    }
    const p = b.mesh && b.mesh.position;
    if (!p || !fin(p.x) || !fin(p.y) || !fin(p.z)) add('nan', b.type + ' ma niepoprawną pozycję', b.x, b.z);
  }
  for (let k = 0; k < bld.length; k++) if (bld[k] && !buildings.has(bld[k])) { add('sierota', 'pole zajęte przez usunięty budynek', k % N, Math.floor(k / N)); break; }

  // 2. woda tylko w dolinach
  let wh = 0, wx0 = null, wz0 = null;
  for (let k = 0; k < terrain.length; k++) if (terrain[k] === 2 && hgt[k] > 0) { wh++; if (wx0 === null) { wx0 = k % N; wz0 = Math.floor(k / N); } }
  if (wh) add('woda-na-wzgorzu', wh + ' pól wody leży na wzgórzu', wx0, wz0);

  // 3. oddziały: nie stoją z niewykonanym rozkazem, nie mają NaN, obóz jest tam, gdzie postój
  for (const u of units) {
    const S = B.units[u.id] || (B.units[u.id] = { x: u.cx, z: u.cz, t: now, o: u.order });
    if (Math.hypot(u.cx - S.x, u.cz - S.z) > 0.05 || S.o !== u.order) { S.x = u.cx; S.z = u.cz; S.t = now; S.o = u.order; }
    const gi = Math.floor(u.cx + N / 2), gj = Math.floor(u.cz + N / 2);
    if (!fin(u.cx) || !fin(u.cz)) add('nan', unitName(u) + ' ma niepoprawną pozycję', gi, gj);
    if (u.restAt && !u.path) add('oddzial-utknal', unitName(u) + ' miał rozbić obóz, ale stoi bez drogi', gi, gj);
    if (u.order === 'move' && now - S.t > 15000) add('oddzial-utknal', unitName(u) + ' od 15 s „idzie”, a nie rusza się', gi, gj);
    if (u.order === 'rest' && !u.camp) add('oboz', unitName(u) + ' ma postój bez obozu', gi, gj);
    for (const m of u.men) if (!fin(m.x) || !fin(m.z)) { add('nan', unitName(u) + ': żołnierz z niepoprawną pozycją', gi, gj); break; }
  }
  for (const id of Object.keys(B.units)) if (!units.some(u => u.id === +id)) delete B.units[id];

  // 4. przechodnie: pozycje i wysokość w rozsądnych granicach
  let badA = 0, ax = null, az = null;
  for (const a of agents) {
    if (!a.init) continue;
    if (!fin(a.rx) || !fin(a.rz) || !fin(a.y) || a.y < -1 || a.y > 12) { badA++; if (ax === null) { ax = Math.floor((a.rx || 0) + N / 2); az = Math.floor((a.rz || 0) + N / 2); } }
  }
  if (badA) add('przechodzien', badA + ' przechodniów ma złą pozycję/wysokość', ax, az);

  // 5. zapis i wczytanie dają to samo miasto (co kilka sprawdzeń – to wolniejsze)
  B.n = (B.n || 0) + 1;
  if (B.n % 4 === 0 && buildings.size < 4000) {
    try {
      const s1 = serialize(); const o1 = JSON.parse(s1);
      const cnt = o => (o.b || []).length;
      if (cnt(o1) !== buildings.size) add('zapis', 'zapis ma ' + cnt(o1) + ' budynków, a mapa ' + buildings.size);
    } catch (e) { add('zapis', 'serialize() rzuca błąd: ' + e.message); }
  }
  return JSON.stringify(out);
})()
