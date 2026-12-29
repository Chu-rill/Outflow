import { next, rewrite } from '@vercel/functions';

// Vercel forwards /api to the server named by API_URL, so the browser stays on one domain.
export const config = { matcher: '/api/:path*' };

export default function middleware(request: Request) {
  const target = process.env.API_URL;
  if (!target) return next();
  const { pathname, search } = new URL(request.url);
  return rewrite(new URL(pathname + search, target));
}
