// Odbiera raporty błędów z gry Urbs i zakłada z nich zgłoszenia (Issues) w repozytorium na GitHubie.
// Wymaga zmiennej środowiskowej GITHUB_TOKEN w ustawieniach projektu na Vercelu
// (token z uprawnieniem Issues: Read and write tylko dla repozytorium pjotografia).
const REPO = process.env.URBS_BUG_REPO || 'Piotrekhamry/pjotografia';
const recent = new Map(); // prosty limit: maks. 5 raportów na 10 minut z jednego adresu

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const fence = s => clip(s, 20000).replace(/```/g, "'''");

async function gh(path, body) {
  const r = await fetch('https://api.github.com/repos/' + REPO + path, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'urbs-bug-report'
    },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('GitHub ' + r.status + ': ' + (j.message || ''));
  return j;
}

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'tylko POST' });
  if (!process.env.GITHUB_TOKEN) return res.status(503).json({ error: 'zgłoszenia nie są jeszcze skonfigurowane' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter(t => now - t < 600000);
  if (hits.length >= 5) return res.status(429).json({ error: 'za dużo zgłoszeń, spróbuj za kilka minut' });
  hits.push(now); recent.set(ip, hits);

  let r = req.body;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch (_) { r = null; } }
  if (!r || typeof r !== 'object' || !String(r.desc || '').trim()) return res.status(400).json({ error: 'brak opisu' });

  const desc = clip(r.desc, 4000).trim();
  const title = '🐞 ' + clip(desc.split('\n')[0], 80);
  const log = Array.isArray(r.log) ? r.log.slice(-40).map(x => clip(x, 200)).join('\n') : '';
  const errs = Array.isArray(r.errs) ? r.errs.slice(-15).map(x => clip(x, 300)).join('\n') : '';
  const code = clip(r.code, 600000);

  const body = [
    desc,
    '',
    '| | |', '|---|---|',
    '| wersja | ' + clip(r.ver, 20) + ' |',
    '| ekran | ' + clip(r.view, 40) + ' |',
    '| przeglądarka | ' + clip(r.ua, 240).replace(/\|/g, '/') + ' |',
    '| stan | ' + clip(r.stats, 120) + ' · rok ' + clip(r.era, 10) + ' · grafika ' + clip(r.gfx, 4) + ' · ~' + clip(r.fps, 5) + ' fps |',
    '',
    '<details><summary>Błędy techniczne</summary>', '', '```', fence(errs || '(brak)'), '```', '</details>',
    '',
    '<details><summary>Ostatnie akcje</summary>', '', '```', fence(log || '(brak)'), '```', '</details>',
    '',
    code ? '_Zapis miasta w komentarzu poniżej (wklej w Menu › Miasto › Przenieś miasto kodem)._' : '_Bez zapisu miasta._'
  ].join('\n');

  try {
    let issue;
    try { issue = await gh('/issues', { title, body, labels: ['urbs-bug'] }); }
    catch (_) { issue = await gh('/issues', { title, body }); }
    for (let k = 0; k < code.length && k < 60000 * 8; k += 60000) {
      await gh('/issues/' + issue.number + '/comments', { body: 'Zapis miasta' + (code.length > 60000 ? ' (część ' + (k / 60000 + 1) + ')' : '') + ':\n\n```\n' + code.slice(k, k + 60000) + '\n```' });
    }
    return res.status(200).json({ ok: true, number: issue.number });
  } catch (e) {
    return res.status(502).json({ error: clip(e.message, 200) });
  }
};
