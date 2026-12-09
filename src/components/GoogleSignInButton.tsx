'use client';

import { useState } from 'react';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';
import { usePreferences } from '@/components/PreferencesProvider';

type GoogleRole = 'admin' | 'partner' | 'user' | 'donor';

export default function GoogleSignInButton({ role, flow, nextPath }: {
  role: GoogleRole;
  flow: 'login' | 'register';
  nextPath: string;
}) {
  const { supabase } = useSupabase();
  const { language } = usePreferences();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function continueWithGoogle() {
    if (!isSupabaseConfigured) {
      setError(language === 'en' ? 'Supabase is not configured yet.' : 'Supabase belum dikonfigurasi.');
      return;
    }

    setLoading(true);
    setError('');
    const callback = new URL('/auth/callback', window.location.origin);
    callback.searchParams.set('flow', flow);
    callback.searchParams.set('role', role);
    callback.searchParams.set('next', nextPath);

    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callback.toString(),
          queryParams: { prompt: 'select_account' },
          // Navigate explicitly after Supabase has prepared the PKCE verifier.
          // This avoids relying on the SDK's implicit redirect in embedded browsers.
          skipBrowserRedirect: true,
        },
      });
      if (oauthError) throw oauthError;
      if (!data.url) throw new Error(language === 'en' ? 'Supabase did not return a Google sign-in URL.' : 'Supabase tidak mengembalikan tautan login Google.');
      window.location.assign(data.url);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      setError(/provider is not enabled|unsupported provider/i.test(message)
        ? (language === 'en' ? 'Google sign-in is not enabled in Supabase yet.' : 'Login Google belum diaktifkan di Supabase.')
        : message || (language === 'en' ? 'Could not continue with Google. Please try again.' : 'Tidak dapat melanjutkan dengan Google. Coba lagi.'));
      setLoading(false);
    }
  }

  return <div className="google-signin-wrap">
    <button type="button" className="google-signin-button" disabled={loading} onClick={continueWithGoogle}>
      {loading ? <span className="google-signin-spinner" aria-hidden="true" /> : <GoogleMark />}
      <span>{loading ? (language === 'en' ? 'Connecting to Google…' : 'Menghubungkan ke Google…') : (language === 'en' ? 'Continue with Google' : 'Lanjutkan dengan Google')}</span>
    </button>
    {error && <p role="alert" className="google-signin-error">{error}</p>}
  </div>;
}

function GoogleMark() {
  return <svg aria-hidden="true" className="google-mark" viewBox="0 0 48 48">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.9-3.6-11.5-8.4H5.7v5.2A20 20 0 0 0 24 44Z" />
    <path fill="#FBBC05" d="M12.5 27.7a12 12 0 0 1 0-7.4v-5.2H5.7a20 20 0 0 0 0 17.8l6.8-5.2Z" />
    <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.7 15.1l6.8 5.2c1.6-4.8 6.2-8.4 11.5-8.4Z" />
  </svg>;
}
