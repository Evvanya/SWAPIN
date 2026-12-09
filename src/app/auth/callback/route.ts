import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { isSwapinAdminEmail } from '@/lib/admin-access';

type LoginRole = 'admin' | 'partner' | 'user';

function safePath(value: string | null, fallback: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  try {
    const parsed = new URL(value, 'http://swapin.local');
    if (parsed.origin !== 'http://swapin.local') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const flow = url.searchParams.get('flow') === 'register' ? 'register' : 'login';
  const roleParam = url.searchParams.get('role');
  const loginRole: LoginRole = roleParam === 'admin' || roleParam === 'partner' ? roleParam : 'user';
  const signupRole = roleParam === 'partner' ? 'partner' : 'donor';
  const defaultPath = flow === 'register' ? (signupRole === 'partner' ? '/pickup' : '/dashboard')
    : loginRole === 'admin' ? '/admin/dashboard' : loginRole === 'partner' ? '/pickup' : '/dashboard';
  const destination = safePath(url.searchParams.get('next'), defaultPath);
  let response = NextResponse.redirect(new URL(destination, request.url));
  const redirectWithError = (reason: string) => {
    const errorPage = flow === 'register' ? '/register' : '/login';
    response.headers.set('Location', new URL(`${errorPage}?oauth_error=${encodeURIComponent(reason)}`, request.url).toString());
    return response;
  };

  const code = url.searchParams.get('code');
  if (!code) return redirectWithError(url.searchParams.has('error') ? 'cancelled' : 'missing_code');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
    || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseKey) return redirectWithError('not_configured');

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      get: (name: string) => request.cookies.get(name)?.value,
      set: (name: string, value: string, options: Parameters<typeof response.cookies.set>[2]) => {
        response.cookies.set(name, value, options);
      },
      remove: (name: string, options: Parameters<typeof response.cookies.set>[2]) => {
        response.cookies.set(name, '', { ...options, maxAge: 0 });
      },
    },
  });

  const { data: authData, error: authError } = await supabase.auth.exchangeCodeForSession(code);
  if (authError || !authData.user) return redirectWithError('exchange_failed');

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return redirectWithError('profile_unavailable');
  }

  if (flow === 'register') {
    const displayName = String(authData.user.user_metadata?.full_name || authData.user.user_metadata?.name || '').trim();
    const update = await supabase.from('profiles')
      .update({ role: signupRole, ...(displayName ? { display_name: displayName } : {}) })
      .eq('id', authData.user.id)
      .select('id')
      .maybeSingle();
    if (update.error || !update.data) {
      await supabase.auth.signOut();
      return redirectWithError('profile_update_failed');
    }
    return response;
  }

  const actualRole = profile.role || 'user';
  const roleMatches = loginRole === 'admin'
    ? actualRole === 'admin' && isSwapinAdminEmail(authData.user.email)
    : loginRole === 'partner'
      ? actualRole === 'partner'
      : actualRole === 'user' || actualRole === 'donor';

  if (!roleMatches) {
    await supabase.auth.signOut();
    return redirectWithError('role_mismatch');
  }

  if (loginRole !== 'admin' && destination.startsWith('/admin/')) {
    response.headers.set('Location', new URL(defaultPath, request.url).toString());
  }
  return response;
}
