'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || publishableKey;
export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('YOUR_PROJECT') && !anonKey.includes('YOUR_'));

// Supabase clients require valid-looking values at construction. Never make
// requests to a fake local endpoint when credentials have not been configured.
const fetchWithTimeout: typeof fetch = (input, init) => {
  // Keep Supabase requests bounded even when the SDK supplies its own signal;
  // previously that signal replaced the timeout and could leave login loading
  // forever on a stalled connection.
  const controller = new AbortController();
  const requestSignal = init?.signal;
  const timeout = window.setTimeout(() => {
    controller.abort(new DOMException('Supabase request timed out', 'TimeoutError'));
  }, 15_000);
  const forwardAbort = () => controller.abort(requestSignal?.reason);

  if (requestSignal?.aborted) forwardAbort();
  else requestSignal?.addEventListener('abort', forwardAbort, { once: true });

  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    window.clearTimeout(timeout);
    requestSignal?.removeEventListener('abort', forwardAbort);
  });
};

export const supabase = createBrowserClient(
  url || 'http://127.0.0.1:54321',
  anonKey || 'missing-anon-key',
  { cookies: {}, global: { fetch: fetchWithTimeout } },
);
export const createClient = () => supabase;

type AuthContextValue = { user: User | null; loading: boolean };
const AuthContext = createContext<AuthContextValue>({ user: null, loading: true });

export function SupabaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) { setLoading(false); return; }
    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setLoading(false);
    }).catch(() => { if (mounted) setLoading(false); });

    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  return createElement(AuthContext.Provider, { value: { user, loading } }, children);
}

export function useSupabase(): { supabase: SupabaseClient; user: User | null; loading: boolean } {
  const { user, loading } = useContext(AuthContext);
  return { supabase, user, loading };
}
