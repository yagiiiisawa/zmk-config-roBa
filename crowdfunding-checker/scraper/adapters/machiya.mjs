// machi-ya (CAMPFIREのガジェット系チャンネル) adapter
// https://camp-fire.jp/machi-ya/projects の一覧（新着順・サーバーレンダリング）を解析
import * as cheerio from 'cheerio';
import { fetchText } from '../lib/http.mjs';
import { MACHIYA } from '../lib/categories.mjs';

const BASE = 'https://camp-fire.jp';
const LIST_PAGES = 3; // 15件 x 3ページ = 直近45件をチェック

export const site = 'machiya';
export const siteName = 'machi-ya';

function num(text) {
  const m = String(text).replace(/[,，\s]/g, '').match(/-?\d+/);
  return m ? parseInt(m[0], 10) : null;
}

export async function fetchProjects() {
  const projects = [];
  for (let page = 1; page <= LIST_PAGES; page++) {
    const html = await fetchText(`${BASE}/machi-ya/projects?page=${page}`);
    const $ = cheerio.load(html);
    $('div.box[data-project-card-id]').each((_, el) => {
      const $el = $(el);
      const siteId = $el.find('[data_project_id]').attr('data_project_id');
      const href = $el.find('.box-title a').attr('href');
      if (!siteId || !href) return;

      const title = $el.find('.box-title h4').text().trim();
      const img = $el.find('.box-thumbnail img');
      const thumbnail = img.attr('data-src') || img.attr('src') || null;
      const siteCategory = $el.find('.box-date .category a').text().trim() || null;
      const percent = num($el.find('.meter span').first().text());
      const amount = num($el.find('.overview .total').text());
      const supporters = num($el.find('.overview .rest').text());
      const daysLeft = num($el.find('.overview .per').text());

      if (daysLeft === null || daysLeft <= 0) return; // 募集中のみ
      projects.push({
        site,
        siteId,
        title,
        url: new URL(href, BASE).href.split('?')[0],
        thumbnail,
        amount,
        supporters,
        percent,
        daysLeft,
        startDate: null,
        endDate: null,
        siteCategory,
        category: (siteCategory && MACHIYA[siteCategory]) || 'ガジェット・家電',
      });
    });
  }
  return projects;
}
