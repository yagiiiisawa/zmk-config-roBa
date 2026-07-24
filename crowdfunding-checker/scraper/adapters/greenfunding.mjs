// GREEN FUNDING adapter
// カテゴリ別の検索ページ（新着順・サーバーレンダリング）を cheerio で解析
import * as cheerio from 'cheerio';
import { fetchText } from '../lib/http.mjs';
import { GREENFUNDING } from '../lib/categories.mjs';

const BASE = 'https://greenfunding.jp';

export const site = 'greenfunding';
export const siteName = 'GREEN FUNDING';

function num(text) {
  const m = String(text).replace(/[,¥￥\s]/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : null;
}

export async function fetchProjects() {
  const projects = [];
  const seen = new Set();
  for (const [categoryId, cat] of Object.entries(GREENFUNDING)) {
    // sort=new はカテゴリ絞り込みと併用できる（condition=new は併用不可なので注意）
    const url = `${BASE}/portals/search?category_id=${categoryId}&sort=new`;
    const html = await fetchText(url);
    const $ = cheerio.load(html);
    $('.m-projects__card').each((_, el) => {
      const $el = $(el);
      const href = $el.find('a[href*="/projects/"]').attr('href');
      if (!href) return;
      const idMatch = href.match(/\/projects\/(\d+)/);
      if (!idMatch) return;
      const siteId = idMatch[1];
      if (seen.has(siteId)) return;
      seen.add(siteId);

      const title = $el.find('.m-projects__card__about-title').text().trim().replace(/\s+/g, ' ');
      const thumbnail = $el.find('.m-projects__card__image img').attr('src') || null;
      const amount = num($el.find('.m-projects__card__information-amount').text());
      const percent = num($el.find('.progress_background').first().text());

      // 支援者数と残り日数はアイコンのaltで区別する
      let supporters = null;
      let daysLeft = null;
      $el.find('.m-projects__card__information-status').each((_, st) => {
        const $st = $(st);
        const alt = $st.find('img').attr('alt') || '';
        const value = num($st.find('.is-number').text());
        if (alt.includes('support')) supporters = value;
        else if (alt.includes('time')) daysLeft = value;
      });

      if (daysLeft === null || daysLeft <= 0) return; // 募集中のみ
      projects.push({
        site,
        siteId,
        title,
        url: new URL(href, BASE).href,
        thumbnail,
        amount,
        supporters,
        percent,
        daysLeft,
        startDate: null, // 一覧からは取得不可（初回検知日で代替）
        endDate: null,
        siteCategory: cat.name,
        category: cat.common,
      });
    });
  }
  return projects;
}
