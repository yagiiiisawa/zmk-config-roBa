// ===== 表示ルールの閾値（ここを書き換えると表示対象が変わります） =====

// プロジェクト開始日からこの日数以内なら表示する
export const MAX_DAYS_SINCE_START = 30;

// 初回検知からこの日数以内なら表示する（開始日が取れないサイト用の保険）
export const MAX_DAYS_SINCE_FIRST_SEEN = 14;

// 初回検知からこの時間以内なら「NEW」バッジを付ける
export const NEW_BADGE_HOURS = 48;

// ===== 共通カテゴリ（この順番でトップページの行が並びます） =====
export const COMMON_CATEGORIES = [
  'ガジェット・家電',
  'ホーム・生活雑貨',
  'ファッション',
  'アウトドア・スポーツ',
  'フード・お酒',
  'ビューティー・ヘルスケア',
  'ホビー・その他',
];

// ===== サイト表示メタ =====
export const SITE_META = {
  makuake: { label: 'Makuake', color: '#e60012' },
  greenfunding: { label: 'GREEN FUNDING', color: '#00a95f' },
  machiya: { label: 'machi-ya', color: '#f39800' },
  campfire: { label: 'CAMPFIRE', color: '#ff4a55' },
};
