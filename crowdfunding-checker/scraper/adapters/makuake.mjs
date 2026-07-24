// Makuake adapter
// 一覧: 公開API https://api.makuake.com/v2/projects （開始日の新しい順）
// カテゴリ/正確な開始日: 新規検知したプロジェクトのみ、プロジェクトページの
// <meta property="note:*"> から取得（enrich）
import { fetchJson, fetchText } from '../lib/http.mjs';
import { MAKUAKE, FALLBACK } from '../lib/categories.mjs';

const LIST_PAGES = 4; // 50件 x 4ページ = 直近200件をチェック
const PER_PAGE = 50;

export const site = 'makuake';
export const siteName = 'Makuake';

export async function fetchProjects() {
  const projects = [];
  for (let page = 1; page <= LIST_PAGES; page++) {
    const data = await fetchJson(
      `https://api.makuake.com/v2/projects?page=${page}&per_page=${PER_PAGE}`
    );
    for (const p of data.projects || []) {
      if (p.is_coming_soon) continue; // まだ募集開始前
      if (!p.is_accepting_support) continue; // 募集終了
      const daysLeft = p.expiration_date
        ? Math.max(0, Math.ceil((p.expiration_date * 1000 - Date.now()) / 86400000))
        : null;
      if (daysLeft !== null && daysLeft <= 0) continue;
      projects.push({
        site,
        siteId: String(p.id),
        title: p.title,
        url: p.url,
        thumbnail: p.image_url,
        amount: p.hide_collected_money ? null : p.collected_money,
        supporters: p.collected_supporter,
        percent: p.percent,
        daysLeft,
        startDate: p.start_date ? new Date(p.start_date * 1000).toISOString() : null,
        endDate: p.expiration_date ? new Date(p.expiration_date * 1000).toISOString() : null,
        siteCategory: null, // enrich で取得
        category: null,
      });
    }
  }
  return projects;
}

// 新規プロジェクトのみ個別ページを1回だけ見てカテゴリ等を補完する
export async function enrich(project) {
  const html = await fetchText(project.url);
  const meta = {};
  for (const m of html.matchAll(/<meta property="note:([a-z_]+)" content="([^"]*)"/g)) {
    meta[m[1]] = m[2];
  }
  const siteCategory = meta.category || null;
  return {
    ...project,
    siteCategory,
    category: (siteCategory && MAKUAKE[siteCategory]) || FALLBACK,
    startDate: meta.start_at || project.startDate,
    endDate: meta.end_at || project.endDate,
  };
}
