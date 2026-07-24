// スクレイパー本体。
// 各サイトのadapterを順に実行し、既存の data/projects.json とマージして保存する。
// 1サイトのHTML変更等で失敗しても他サイトの結果は保存される。
//
// 使い方:
//   node scraper/run.mjs            … 全サイト
//   node scraper/run.mjs makuake    … 特定サイトのみ（デバッグ用）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as makuake from './adapters/makuake.mjs';
import * as greenfunding from './adapters/greenfunding.mjs';
import * as machiya from './adapters/machiya.mjs';
import * as campfire from './adapters/campfire.mjs';

const ADAPTERS = [makuake, greenfunding, machiya, campfire];

// machi-yaはCAMPFIRE上のチャンネルなので、同じプロジェクトが両方に出たら
// machi-ya側を優先して重複を消すための正規化キー
function canonicalKey(p) {
  const m = p.url.match(/camp-fire\.jp\/projects\/(\d+)/);
  if (m) return `campfire-family:${m[1]}`;
  return `${p.site}:${p.siteId}`;
}

// 検知しなくなってからこの日数を過ぎた記録は削除（ファイル肥大防止）
const KEEP_INACTIVE_DAYS = 60;
// Makuakeの個別ページ補完は1回の実行あたりこの件数まで（礼儀的な上限）
const MAX_ENRICH_PER_RUN = 60;

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.join(rootDir, 'data', 'projects.json');

const onlySite = process.argv[2] || null;
const now = new Date();
const nowIso = now.toISOString();

// ---- 既存データ読み込み ----
let existing = { projects: [] };
let isInitialRun = true;
try {
  existing = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  isInitialRun = !(existing.projects || []).length;
} catch {
  // 初回実行
}
const byKey = new Map();
for (const p of existing.projects || []) {
  byKey.set(canonicalKey(p), p);
}

// ---- スクレイプ実行 ----
const summary = [];
const scrapedKeys = new Set();
const scrapedSites = new Set();

for (const adapter of ADAPTERS) {
  if (onlySite && adapter.site !== onlySite) continue;
  try {
    console.log(`[${adapter.site}] fetching...`);
    let projects = await adapter.fetchProjects();

    // machi-ya優先の重複排除（同一実行内）
    projects = projects.filter((p) => {
      const key = canonicalKey(p);
      if (scrapedKeys.has(key)) return false;
      return true;
    });

    let enriched = 0;
    for (const p of projects) {
      const key = canonicalKey(p);
      scrapedKeys.add(key);
      const prev = byKey.get(key);

      let record = {
        ...p,
        siteName: adapter.siteName,
        firstSeenAt: prev?.firstSeenAt || (isInitialRun && p.startDate ? p.startDate : nowIso),
        lastSeenAt: nowIso,
        active: true,
      };

      // カテゴリ等が既に取得済みなら引き継ぐ（Makuakeの再enrich防止）
      if (prev?.siteCategory && !record.siteCategory) {
        record.siteCategory = prev.siteCategory;
        record.category = prev.category;
        record.startDate = record.startDate || prev.startDate;
        record.endDate = record.endDate || prev.endDate;
      }

      // 新規のMakuakeプロジェクトのみ個別ページでカテゴリ・開始日を補完
      if (adapter.enrich && !record.siteCategory && enriched < MAX_ENRICH_PER_RUN) {
        try {
          record = { ...record, ...(await adapter.enrich(record)), firstSeenAt: record.firstSeenAt, lastSeenAt: nowIso, active: true, siteName: adapter.siteName };
          enriched++;
        } catch (e) {
          console.warn(`[${adapter.site}] enrich failed for ${record.url}: ${e.message}`);
        }
      }

      byKey.set(key, record);
    }
    scrapedSites.add(adapter.site);
    summary.push(`${adapter.site}: ${projects.length} projects (${enriched} enriched)`);
  } catch (e) {
    summary.push(`${adapter.site}: FAILED - ${e.message}`);
    console.error(`[${adapter.site}] FAILED:`, e.message);
  }
}

// ---- 非アクティブ化と掃除 ----
const keepMs = KEEP_INACTIVE_DAYS * 86400000;
const merged = [];
for (const [key, p] of byKey) {
  // 今回スクレイプに成功したサイトで見つからなかったものは募集終了とみなす
  if (!scrapedKeys.has(key) && scrapedSites.has(p.site)) {
    p.active = false;
  }
  if (!p.active && now - new Date(p.lastSeenAt) > keepMs) continue;
  merged.push(p);
}
merged.sort((a, b) => (b.startDate || b.firstSeenAt).localeCompare(a.startDate || a.firstSeenAt));

fs.mkdirSync(path.dirname(dataFile), { recursive: true });
// initializedAt: 初回スクレイプ日時。初回に取り込んだ既存プロジェクトを
// 「NEW」扱いしないためにフロントで使う
const initializedAt = existing.initializedAt || nowIso;
fs.writeFileSync(
  dataFile,
  JSON.stringify({ updatedAt: nowIso, initializedAt, projects: merged }, null, 1)
);

console.log('\n===== summary =====');
for (const line of summary) console.log(line);
console.log(`total records: ${merged.length} (active: ${merged.filter((p) => p.active).length})`);
console.log(`written: ${dataFile}`);

// 全サイト失敗時はCIを落として気付けるようにする
if (!onlySite && scrapedSites.size === 0) {
  process.exit(1);
}
