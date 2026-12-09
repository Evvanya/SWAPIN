'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSupabase } from '@/lib/supabase';
import { usePreferences } from '@/components/PreferencesProvider';
import SessionLoading from '@/components/SessionLoading';

type Request = { id: string; requester_id: string; requested_id: string; clothing_item_id: string | null; message: string; status: string; created_at: string };

export default function SwapRequestsPage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const { t } = usePreferences();
  const [requests, setRequests] = useState<Request[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  async function load() {
    if (!user) return;
    const { data, error: queryError } = await supabase.from('swap_requests').select('*').or(`requester_id.eq.${user.id},requested_id.eq.${user.id}`).order('created_at', { ascending: false });
    if (queryError) setError(queryError.message); else setRequests(data ?? []);
  }
  useEffect(() => { void load(); }, [user]);

  async function setStatus(request: Request, status: 'accepted' | 'declined') {
    setBusy(request.id); setError('');
    try {
      const { error: updateError } = await supabase.rpc('respond_to_swap', { p_request_id: request.id, p_status: status });
      if (updateError) setError(updateError.message);
      else await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal memperbarui permintaan tukar. Coba lagi.');
    } finally {
      setBusy('');
    }
  }

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">{t('signInRequired')}</h1><Link className="btn-primary mt-4 inline-block" href="/login">{t('login')}</Link></main>;
  const sent = requests.filter(r => r.requester_id === user.id);
  const received = requests.filter(r => r.requested_id === user.id);
  const list = (rows: Request[], incoming: boolean) => rows.length ? <ul className="mt-4 space-y-3">{rows.map(r => <li key={r.id} className="rounded border border-border bg-white p-4"><p className="font-medium">{incoming ? t('received') : t('sent')} · {r.status === 'pending' ? t('pending') : r.status}</p>{r.message && <p className="text-sm text-muted">{r.message}</p>}<p className="mt-1 text-xs text-muted">{new Date(r.created_at).toLocaleString()}</p>{incoming && r.status === 'pending' && <div className="mt-3 flex gap-2"><button disabled={!!busy} className="btn-primary" onClick={() => setStatus(r, 'accepted')}>{busy === r.id ? t('saving') : t('accept')}</button><button disabled={!!busy} className="rounded border border-border px-4 py-2" onClick={() => setStatus(r, 'declined')}>{t('decline')}</button></div>}</li>)}</ul> : <p className="mt-3 text-muted">{t('noRequests')}</p>;
  return <main className="container min-h-screen py-10"><header className="mb-8"><Link href="/dashboard" className="text-sm text-primary hover:underline">← Dashboard</Link><h1 className="mt-2 text-3xl font-bold">{t('swapRequests')}</h1></header>{error && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}<div className="grid gap-8 md:grid-cols-2"><section><h2 className="text-xl font-semibold">{t('received')}</h2>{list(received, true)}</section><section><h2 className="text-xl font-semibold">{t('sent')}</h2>{list(sent, false)}</section></div></main>;
}
