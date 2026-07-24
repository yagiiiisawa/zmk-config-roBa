// 丁寧なHTTPクライアント:
// - User-Agent明示
// - 全リクエスト間隔 2秒以上
// - robots.txt (User-agent: *) の Disallow を尊重
import { setTimeout as sleep } from 'node:timers/promises';

export const USER_AGENT =
  'Mozilla/5.0 (compatible; CrowdfundCheckerPersonal/1.0; personal noncommercial aggregator)';

const MIN_INTERVAL_MS = 2100;
let lastRequestAt = 0;

// ローカル開発環境がプロキシ経由の場合だけ undici の ProxyAgent を使う
let dispatcher;
const proxyUrl = process.env.HTTPS_PROXY || process.env.https_proxy;
if (proxyUrl) {
  const { ProxyAgent } = await import('undici');
  dispatcher = new ProxyAgent(proxyUrl);
}

const robotsCache = new Map(); // origin -> [disallow patterns]

async function rawFetch(url, opts = {}) {
  const now = Date.now();
  const wait = lastRequestAt + MIN_INTERVAL_MS - now;
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();
  const res = await fetch(url, {
    ...opts,
    dispatcher,
    headers: {
      'user-agent': USER_AGENT,
      'accept-language': 'ja,en;q=0.8',
      ...(opts.headers || {}),
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(45000),
  });
  return res;
}

async function getDisallows(origin) {
  if (robotsCache.has(origin)) return robotsCache.get(origin);
  let disallows = [];
  try {
    const res = await rawFetch(`${origin}/robots.txt`);
    if (res.ok) {
      const text = await res.text();
      let applies = false;
      for (const line of text.split(/\r?\n/)) {
        const m = line.replace(/#.*$/, '').trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
        if (!m) continue;
        const key = m[1].toLowerCase();
        const value = m[2].trim();
        if (key === 'user-agent') applies = value === '*';
        else if (key === 'disallow' && applies && value) disallows.push(value);
      }
    }
  } catch {
    // robots.txt が取れない場合は保守的にそのまま進む（対象パスは事前調査で許可済み）
  }
  robotsCache.set(origin, disallows);
  return disallows;
}

function matchesRule(path, rule) {
  // robots.txt の * ワイルドカードと $ 終端に対応した簡易マッチ
  const escaped = rule
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const re = rule.endsWith('$')
    ? new RegExp('^' + escaped.slice(0, -2) + '$')
    : new RegExp('^' + escaped);
  return re.test(path);
}

export async function isAllowed(url) {
  const u = new URL(url);
  const disallows = await getDisallows(u.origin);
  const path = u.pathname + u.search;
  return !disallows.some((rule) => matchesRule(path, rule));
}

export async function fetchText(url) {
  if (!(await isAllowed(url))) {
    throw new Error(`robots.txt disallows: ${url}`);
  }
  const res = await rawFetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

export async function fetchJson(url) {
  if (!(await isAllowed(url))) {
    throw new Error(`robots.txt disallows: ${url}`);
  }
  const res = await rawFetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}
