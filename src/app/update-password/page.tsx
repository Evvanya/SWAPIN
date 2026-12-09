'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useSupabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

export default function UpdatePasswordPage() {
  const { supabase } = useSupabase();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [ready, setReady] = useState(false);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [requestingLink, setRequestingLink] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [error, setError] = useState('');
  const [expiredLink, setExpiredLink] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    let active = true;
    // Supabase redirects expired/used recovery links with error details in the
    // query string. Handle that before checking local storage, which may contain
    // an unrelated session from an earlier visit.
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const authErrorCode = params.get('error_code') || hashParams.get('error_code');
    const authError = params.get('error_description') || hashParams.get('error_description');
    if (authErrorCode || authError) {
      setExpiredLink(authErrorCode === 'otp_expired' || /expired|invalid/i.test(authError || ''));
      setError(authErrorCode === 'otp_expired' || /expired|invalid/i.test(authError || '')
        ? 'Tautan pemulihan ini sudah kedaluwarsa atau sudah pernah digunakan. Minta tautan baru dari halaman masuk, lalu buka email yang paling baru.'
        : authError?.replace(/\+/g, ' ') || 'Tautan pemulihan tidak valid. Minta tautan baru dari halaman masuk.');
      setHasRecoverySession(false);
      setReady(true);
      return () => { active = false; };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) {
        setHasRecoverySession(true);
        setReady(true);
      }
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setHasRecoverySession(Boolean(session));
      setReady(true);
    }).catch(() => {
      if (!active) return;
      setHasRecoverySession(false);
      setError('Tidak dapat memeriksa tautan pemulihan. Minta tautan baru dan coba lagi.');
      setReady(true);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [supabase]);

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) { setError('Kata sandi harus terdiri dari minimal 8 karakter.'); return; }
    if (password !== confirmation) { setError('Konfirmasi kata sandi belum cocok.'); return; }
    setSaving(true);
    setError('');
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) setError(updateError.message);
      else setUpdated(true);
    } catch (updateError: any) {
      setError(updateError?.message || 'Kata sandi belum berhasil diperbarui.');
    } finally {
      setSaving(false);
    }
  }

  async function requestNewRecoveryLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestingLink(true);
    setRequestError('');
    setLinkSent(false);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(recoveryEmail.trim(), {
        redirectTo: `${window.location.origin}/update-password`,
      });
      if (resetError) setRequestError(resetError.message);
      else setLinkSent(true);
    } catch (resetError: any) {
      setRequestError(resetError?.message || 'Gagal meminta tautan baru. Periksa koneksi lalu coba lagi.');
    } finally {
      setRequestingLink(false);
    }
  }

  return <main className="auth-shell">
    <section className="auth-card">
      <Link href="/login" className="auth-back">← Kembali ke masuk</Link>
      <div className="auth-heading">
        <Image src="/logo.svg" alt="SWAPIN" width={52} height={52} className="auth-logo mx-auto" />
        <div className="auth-wordmark">SWAPIN</div>
        <h1>Buat kata sandi baru</h1>
        <p>Gunakan kata sandi baru untuk masuk ke akunmu.</p>
      </div>
      {!ready && <p role="status" className="text-center text-sm text-muted">Memeriksa tautan pemulihan…</p>}
      {error && <p role="alert" className={`mb-5 rounded-md p-4 text-sm ${expiredLink ? 'bg-amber-50 text-amber-900' : 'bg-red-100 text-red-700'}`}>{error}</p>}
      {ready && updated && <div role="status" className="rounded-md bg-green-50 p-4 text-sm text-green-800">Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.<Link href="/login" className="mt-3 block font-semibold underline">Masuk</Link></div>}
      {ready && !updated && hasRecoverySession && <form onSubmit={updatePassword} className="space-y-4">
        <div className="auth-field"><label htmlFor="new-password">Kata sandi baru</label><input id="new-password" type="password" minLength={8} required autoComplete="new-password" className="auth-input" value={password} onChange={event => setPassword(event.target.value)} /></div>
        <div className="auth-field"><label htmlFor="confirm-password">Ulangi kata sandi</label><input id="confirm-password" type="password" minLength={8} required autoComplete="new-password" className="auth-input" value={confirmation} onChange={event => setConfirmation(event.target.value)} /></div>
        <Button type="submit" disabled={saving} className="button button-primary auth-submit">{saving ? 'Menyimpan…' : 'Simpan kata sandi baru'}</Button>
      </form>}
      {ready && !hasRecoverySession && !updated && !error && <div className="rounded-md bg-amber-50 p-4 text-sm text-amber-900">Tautan pemulihan tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.<Link href="/login" className="mt-3 block font-semibold underline">Kembali ke masuk</Link></div>}
      {ready && expiredLink && !updated && <form onSubmit={requestNewRecoveryLink} className="space-y-3">
        <div className="auth-field"><label htmlFor="recovery-email">Email akun</label><input id="recovery-email" type="email" required autoComplete="email" className="auth-input" value={recoveryEmail} onChange={event => setRecoveryEmail(event.target.value)} placeholder="nama@email.com" /></div>
        {requestError && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-700">{requestError}</p>}
        {linkSent && <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">Jika email terdaftar, tautan baru sudah dikirim. Buka email terbaru secepatnya dan gunakan tautannya satu kali.</p>}
        <Button type="submit" disabled={requestingLink} className="button button-primary auth-submit">{requestingLink ? 'Mengirim…' : 'Kirim tautan reset baru'}</Button>
      </form>}
      {ready && !hasRecoverySession && !updated && error && !expiredLink && <Link href="/login" className="block text-center font-semibold text-primary underline">Kembali ke masuk</Link>}
    </section>
  </main>;
}
