import fs from 'node:fs';
import path from 'node:path';
import {
  COMMON_CATEGORIES,
  MAX_DAYS_SINCE_START,
  MAX_DAYS_SINCE_FIRST_SEEN,
  NEW_BADGE_HOURS,
  SITE_META,
} from '../lib/constants.js';

export const dynamic = 'force-static';

function loadData() {
  const file = path.join(process.cwd(), 'data', 'projects.json');
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch {
    return { updatedAt: null, projects: [] };
  }
}

function isVisible(p, now) {
  if (!p.active) return false;
  if (p.daysLeft !== null && p.daysLeft <= 0) return false;
  const startedRecently =
    p.startDate && now - new Date(p.startDate) <= MAX_DAYS_SINCE_START * 86400000;
  const seenRecently =
    p.firstSeenAt && now - new Date(p.firstSeenAt) <= MAX_DAYS_SINCE_FIRST_SEEN * 86400000;
  // 未来開始（開始直前に検知したもの）は startedRecently 扱いにする
  const startsSoon = p.startDate && new Date(p.startDate) > now;
  return startedRecently || seenRecently || startsSoon;
}

function fmtAmount(n) {
  if (n === null || n === undefined) return '—';
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}億円`;
  if (n >= 10000) return `${Math.round(n / 10000).toLocaleString()}万円`;
  return `${n.toLocaleString()}円`;
}

function Card({ p, isNew }) {
  const site = SITE_META[p.site] || { label: p.siteName, color: '#888' };
  return (
    <a className="card" href={p.url} target="_blank" rel="noopener noreferrer">
      <div className="thumb-wrap">
        {/* サムネイルは元サイト画像への参照のみ（保存しない） */}
        <img className="thumb" src={p.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        {isNew && <span className="badge-new">NEW</span>}
        <span className="badge-site" style={{ background: site.color }}>
          {site.label}
        </span>
      </div>
      <div className="card-body">
        <p className="title">{p.title}</p>
        <div className="stats">
          <span className="percent">{p.percent !== null ? `${p.percent.toLocaleString()}%` : '—'}</span>
          <span className="days">
            {p.daysLeft !== null ? `残り${p.daysLeft}日` : ''}
          </span>
        </div>
        <div className="substats">
          <span>{fmtAmount(p.amount)}</span>
          {p.supporters !== null && <span>{p.supporters.toLocaleString()}人</span>}
        </div>
      </div>
    </a>
  );
}

export default function Home() {
  const data = loadData();
  const now = new Date();
  const visible = data.projects.filter((p) => isVisible(p, now));

  const rows = COMMON_CATEGORIES.map((cat) => {
    const items = visible
      .filter((p) => (p.category || 'ホビー・その他') === cat)
      .sort((a, b) =>
        (b.startDate || b.firstSeenAt || '').localeCompare(a.startDate || a.firstSeenAt || '')
      );
    return { cat, items };
  }).filter((r) => r.items.length > 0);

  const updated = data.updatedAt
    ? new Date(data.updatedAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })
    : '—';

  return (
    <main>
      <header className="site-header">
        <h1>クラファン新着チェッカー</h1>
        <p className="updated">更新: {updated}（{visible.length}件）</p>
      </header>
      {rows.length === 0 && <p className="empty">表示できるプロジェクトがありません</p>}
      {rows.map(({ cat, items }) => (
        <section key={cat} className="row">
          <h2>
            {cat} <span className="count">{items.length}</span>
          </h2>
          <div className="carousel">
            {items.map((p) => (
              <Card
                key={`${p.site}:${p.siteId}`}
                p={p}
                isNew={
                  p.firstSeenAt &&
                  now - new Date(p.firstSeenAt) <= NEW_BADGE_HOURS * 3600000 &&
                  // 初回スクレイプで一括取込した分はNEW扱いしない
                  (!data.initializedAt || p.firstSeenAt !== data.initializedAt)
                }
              />
            ))}
          </div>
        </section>
      ))}
      <footer className="site-footer">
        <p>個人用。各カードは元サイトのプロジェクトページを開きます。</p>
      </footer>
    </main>
  );
}
