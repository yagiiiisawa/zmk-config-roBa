import { NextResponse } from 'next/server';

// Basic認証（非公開化）。IDとパスワードはVercelの環境変数で上書き可能。
const USER = process.env.BASIC_AUTH_USER || 'yagi';
const PASS = process.env.BASIC_AUTH_PASS || 'a007acccfdb1';

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};

export function middleware(req) {
  const auth = req.headers.get('authorization');
  if (auth) {
    const [scheme, encoded] = auth.split(' ');
    if (scheme === 'Basic' && encoded) {
      try {
        const [u, p] = atob(encoded).split(':');
        if (u === USER && p === PASS) return NextResponse.next();
      } catch {
        // 不正なヘッダは401へ
      }
    }
  }
  return new NextResponse('認証が必要です', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="crowdfunding-checker"' },
  });
}
