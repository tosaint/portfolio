// Fetches orbital elements for Work 019 (Classroom CubeSat) from CelesTrak
// and writes projects/cubesat/data/tle.json. Run daily by .github/workflows/tle.yml.
// CelesTrak updates each group about every two hours; please do not run this more often.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const OUT = 'projects/cubesat/data/tle.json';
const QUERIES = [
  ['station', 'GROUP=stations', n => /^(ISS \(ZARYA\)|CSS \(TIANHE\))/.test(n)],
  ['taiwan', 'NAME=FORMOSAT', () => true],
  ['taiwan', 'NAME=COSMIC-2', () => true],
  ['cubesat', 'GROUP=cubesat', () => true],
];

let old = { sats: [] };
try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch {}

const seen = new Set(), sats = [];
let ok = 0;
for (const [group, q, keep] of QUERIES) {
  let rows = null;
  try {
    const res = await fetch(`https://celestrak.org/NORAD/elements/gp.php?${q}&FORMAT=tle`, { headers: { 'User-Agent': 'tosaint.com classroom CubeSat page' } });
    if (res.ok) {
      const lines = (await res.text()).split(/\r?\n/).map(l => l.trimEnd()).filter(Boolean);
      rows = [];
      for (let i = 0; i + 2 < lines.length + 1; i += 3) {
        const [n, l1, l2] = [lines[i], lines[i + 1], lines[i + 2]];
        if (!l1 || !l2 || l1[0] !== '1' || l2[0] !== '2') continue;
        rows.push({ n: n.trim(), g: group, l1, l2 });
      }
      ok++;
    } else console.warn(q, res.status);
  } catch (e) { console.warn(q, e.message); }
  if (!rows) rows = old.sats.filter(s => s.g === group);   // keep yesterday's data for this group
  for (const s of rows) {
    const id = s.l1.slice(2, 7);
    if (!keep(s.n) || seen.has(id)) continue;
    seen.add(id); sats.push(s);
  }
}
if (!ok || !sats.length) { console.error('Nothing fetched; leaving the file as it is.'); process.exit(0); }
await mkdir('projects/cubesat/data', { recursive: true });
await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), source: 'CelesTrak', sats }, null, 0).replace(/\},\{/g, '},\n{') + '\n');
console.log(`Wrote ${sats.length} objects.`);
