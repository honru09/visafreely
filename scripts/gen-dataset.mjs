#!/usr/bin/env node
/* Open dataset publication (lagged quarterly snapshot, 2026-12-24 pivot).
 *
 * The free CSV is a pinned quarterly snapshot
 * (data/open-dataset-snapshot.csv + .json), basic columns only
 * (status + max stay) — no official sources, verification dates,
 * entry conditions or change alerts. It is NOT regenerated from the
 * live data layer on each build: refreshing it means replacing the
 * snapshot files in a deliberate quarterly release (next refresh not
 * before the date in the snapshot meta). Current verified data is
 * the paid API / data-licence product. Live pair pages stay free
 * and complete for travellers; only the bulk file lags.
 *
 * Licence: CC BY-NC 4.0 — free to reuse for non-commercial purposes,
 * with attribution.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const meta = JSON.parse(readFileSync('data/open-dataset-snapshot.json', 'utf8'));
const csv = readFileSync('data/open-dataset-snapshot.csv', 'utf8');
const rows = csv.trimEnd().split('\n').length - 1;

mkdirSync('dist/data', { recursive: true });
writeFileSync('dist/data/visa-requirements.csv', csv);
const manifest = {
  name: 'visafreely visa requirements dataset (lagged quarterly snapshot)',
  snapshot_date: meta.snapshot_date,
  next_refresh_not_before: meta.next_refresh_not_before,
  pairs_total: rows,
  licence: meta.licence,
  licence_url: 'https://creativecommons.org/licenses/by-nc/4.0/',
  note: meta.note,
  files: [
    { path: 'visa-requirements.csv', rows, bytes: Buffer.byteLength(csv) },
  ],
};
writeFileSync('dist/data/dataset.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`dataset: lagged snapshot=${meta.snapshot_date} pairs=${rows} next_refresh>=${meta.next_refresh_not_before}`);
