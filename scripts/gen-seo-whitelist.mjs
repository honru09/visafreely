#!/usr/bin/env node
/* SEO trim whitelist (pivot verdict 2026-12-24): ~1,000 EN pair pages stay
 * indexable; every other pair page (EN long tail + all localized pairs) and
 * localized hubs get noindex,follow and leave the sitemap. Pages are kept.
 * No per-page GSC/PostHog export exists in the workspace, so selection uses
 * the signals on hand: E/T status inside the wave-A pool (706), every
 * eVisas sid deep-link route (101, monetizable), then fill by destination
 * heat (easyAccess + site by_destination views) to 1,000.
 * Output: src/data/seo-whitelist.json — sorted ["PC:DC", ...]. Rerunnable. */
import { readFileSync, writeFileSync } from 'node:fs';

const sd = JSON.parse(readFileSync('src/data/site-data.json', 'utf8'));
const byP = sd.byPassport;
const pool = JSON.parse(readFileSync('src/i18n/pair-routes.json', 'utf8'));
const sid = JSON.parse(readFileSync('src/data/evisas-campaigns.json', 'utf8'));
const status = {};
for (const [p, rows] of Object.entries(byP)) for (const r of rows) status[`${p}:${r.d}`] = r.s;
const easy = {};
for (const c of sd.countries) easy[c.code] = (byP[c.code] || []).filter((r) => ['F', 'A', 'T'].includes(r.s)).length;
const VIEWS = { JP: 41, US: 29, FR: 21, AE: 19, BA: 18, AT: 17, BN: 17, BB: 15, AR: 15, TH: 14, AU: 14, KR: 11 };

const sel = new Set();
for (const k of pool) if (status[k] === 'E' || status[k] === 'T') sel.add(k);
const afterET = sel.size;
for (const k of Object.keys(sid)) if (status[k]) sel.add(k);
const afterSid = sel.size;

const PRIO = { E: 0, T: 1, R: 2, A: 3, F: 4, N: 5 };
const rest = pool.filter((k) => !sel.has(k)).map((k) => {
  const [p, d] = k.split(':');
  return { k, score: easy[p] + easy[d] + 3 * (VIEWS[d] || 0), s: status[k] };
});
rest.sort((a, b) => b.score - a.score || PRIO[a.s] - PRIO[b.s] || (a.k < b.k ? -1 : 1));
for (const r of rest) { if (sel.size >= 1000) break; sel.add(r.k); }

const out = [...sel].sort();
writeFileSync('src/data/seo-whitelist.json', JSON.stringify(out, null, 1) + '\n');
const dist = {};
for (const k of out) dist[status[k]] = (dist[status[k]] || 0) + 1;
console.log(`seo-whitelist: total=${out.length} afterET=${afterET} afterSid=${afterSid} status=${JSON.stringify(dist)}`);
