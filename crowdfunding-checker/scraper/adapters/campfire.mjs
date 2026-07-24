// CAMPFIRE adapter
// カテゴリ別の検索ページ（新着順 sort=fresh・サーバーレンダリング）を解析
import * as cheerio from 'cheerio';
import { fetchText } from '../lib/http.mjs';
import { CAMPFIRE } from '../lib/categories.mjs';

const BASE = 'https://camp-fire.jp';
const PAGES_PER_CATEGORY = 2; // 20件 x 2ページ

export const site = 'campfire';
export const siteName = 'CAMPFIRE';

function num(text) {
  const m = String(text).replace(/[,，\s]/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : null;
}

export async function fetchProjects() {
  const projects = [];
  const seen = new Set();
  for (const [slug, cat] of Object.entries(CAMPFIRE)) {
    for (let page = 1; page <= PAGES_PER_CATEGORY; page++) {
      const url = `${BASE}/projects/search?category=${slug}&sort=fresh&page=${page}`;
      const html = await fetchText(url);
      const $ = cheerio.load(html);
      $('a[data_project_id]').each((_, el) => {
        const $el = $(el);
        const siteId = $el.attr('data_project_id');
        if (!siteId || seen.has(siteId)) return;
        seen.add(siteId);

        const title = $el.attr('title') || $el.find('h2').text().trim();
        const thumbnail = $el.find('img').first().attr('src') || null;
        const percent = num($el.find('.success-rate').first().text());
        let amount = null;
        let supporters = null;
        let daysLeft = null;
        $el.find('.footer-item').each((_, item) => {
          const $item = $(item);
          const label = $item.find('small').first().text().trim();
          const value = num($item.text());
          if (label === '現在') amount = value;
          else if (label === '支援者') supporters = value;
          else if (label === '残り') daysLeft = value;
        });

        if (daysLeft === null || daysLeft <= 0) return; // 募集中のみ
        projects.push({
          site,
          siteId,
          title,
          url: `${BASE}/projects/${siteId}/view`,
          thumbnail,
          amount,
          supporters,
          percent,
          daysLeft,
          startDate: null,
          endDate: null,
          siteCategory: cat.name,
          category: cat.common,
        });
      });
    }
  }
  return projects;
}
