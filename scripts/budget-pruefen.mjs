// Prüft die Größe des fertigen Builds gegen das Leistungsbudget.
// Aufruf: npm run budget (nach npm run build). Bricht mit Fehler ab, wenn eine Grenze überschritten ist.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = new URL('..', import.meta.url).pathname;
const dist = join(root, 'dist');
const budget = JSON.parse(readFileSync(join(root, 'scripts/leistungsbudget.json'), 'utf8'));

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const files = [...walk(dist)].map((p) => {
  const path = relative(dist, p).split('\\').join('/');
  return { path, kb: gzipSync(readFileSync(p), { level: 9 }).length / 1024 };
});
const excluded = budget.ausserhalbDesStarts.map((m) => new RegExp(m));
const start = files.filter((f) => !excluded.some((r) => r.test(f.path)));

let failed = false;
const row = (name, kb, max) => {
  const ok = kb <= max;
  if (!ok) failed = true;
  const bar = '█'.repeat(Math.min(20, Math.round((kb / max) * 20))).padEnd(20, '·');
  console.log(
    `${ok ? '✓' : '✗'} ${name.padEnd(22)} ${kb.toFixed(1).padStart(7)} / ${max} KB  ${bar}`,
  );
};

console.log('Leistungsbudget (gzip):\n');
for (const g of budget.gruppen) {
  const r = new RegExp(g.muster);
  row(
    g.name,
    start.filter((f) => r.test(f.path)).reduce((s, f) => s + f.kb, 0),
    g.maxKB,
  );
}
const single = new RegExp(budget.einzeldatei.muster);
for (const f of start.filter((x) => single.test(x.path)))
  if (f.kb > budget.einzeldatei.maxKB) row(f.path, f.kb, budget.einzeldatei.maxKB);
console.log('');
row(
  'Gesamt beim Start',
  start.reduce((s, f) => s + f.kb, 0),
  budget.gesamtStartKB,
);

if (failed) {
  console.error('\nLeistungsbudget überschritten. Siehe docs/technik/leistungsbudget.md');
  process.exit(1);
}
