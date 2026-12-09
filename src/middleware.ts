import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSwapinAdminEmail } from '@/lib/admin-access';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const responseCookies = new Map<string, { value: string; options?: Parameters<typeof response.cookies.set>[2] }>();
  const writeCookie = (name: string, value: string, options?: Parameters<typeof response.cookies.set>[2]) => {
    request.cookies.set(name, value);
    responseCookies.set(name, { value, options });
    response = NextResponse.next({ request });
    responseCookies.forEach((cookie, cookieName) => {
      response.cookies.set(cookieName, cookie.value, cookie.options);
    });
  };
  const path = request.nextUrl.pathname;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Allow the public pages to render before local Supabase credentials are configured.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      // @supabase/ssr 0.1.0 uses the get/set/remove cookie interface.
      // Keep the request cookie current so auth.getUser() can read the session
      // immediately, and preserve every cookie chunk on the outgoing response.
      get: (name: string) => request.cookies.get(name)?.value,
      set: (name: string, value: string, options: Parameters<typeof response.cookies.set>[2]) => {
        writeCookie(name, value, options);
      },
      remove: (name: string, options: Parameters<typeof response.cookies.set>[2]) => {
        request.cookies.delete(name);
        writeCookie(name, '', { ...options, maxAge: 0 });
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const adminRoute = (path === '/admin' || path.startsWith('/admin/')) && path !== '/admin/login';
  const protectedRoute = adminRoute || [
    '/dashboard', '/my-wardrobe', '/swap-requests', '/donations', '/profile',
    '/donate', '/condition', '/pickup', '/distribution', '/impact', '/roles',
  ].some((route) => path === route || path.startsWith(`${route}/`));

  if (!user && protectedRoute) {
    const login = new URL('/login', request.url);
    login.searchParams.set('redirect', path);
    return NextResponse.redirect(login);
  }
  if (adminRoute && user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (profile?.role !== 'admin' || !isSwapinAdminEmail(user.email)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|gif|mp4|mov|pdf|doc|docx|xlsx|pptx)$).*)'],
};
