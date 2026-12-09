'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Heart, Scissors, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';
import { isSwapinAdminEmail, SWAPIN_ADMIN_EMAIL } from '@/lib/admin-access';
import { usePreferences } from '@/components/PreferencesProvider';

type LoginRole = 'admin' | 'partner' | 'user';

export default function LoginPage() {
  const { supabase } = useSupabase();
  const { t, language } = usePreferences();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRole, setSelectedRole] = useState<LoginRole>('user');
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const role = params.get('role');
    if (role === 'admin' || role === 'partner' || role === 'user') setSelectedRole(role);
    const redirect = params.get('redirect');
    if (redirect?.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('\\')) setNextPath(redirect);
    if (params.get('registered') === 'true') setNotice(language === 'en' ? 'Account created. Confirm your email, then sign in.' : 'Akun email berhasil dibuat. Konfirmasi email terlebih dahulu, lalu masuk.');
    if (params.get('confirmed') === 'true') setNotice(language === 'en' ? 'Email confirmed. You can sign in now.' : 'Email berhasil dikonfirmasi. Kamu bisa masuk sekarang.');

  }, [language]);

  async function handleEmailLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (selectedRole === 'admin' && !isSwapinAdminEmail(normalizedEmail)) {
      setError(language === 'en'
        ? `Admin sign-in is only available for ${SWAPIN_ADMIN_EMAIL}.`
        : `Login Kapten SWAPIN hanya untuk email ${SWAPIN_ADMIN_EMAIL}.`);
      return;
    }
    setEmailLoading(true);
    setError('');
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
      if (signInError || !data.session) {
        setError(signInError?.message || (language === 'en' ? 'Could not start a session.' : 'Sesi login belum berhasil dibuat.'));
        return;
      }
      if (selectedRole !== 'user') {
        const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
        const matches = selectedRole === 'admin' ? profile?.role === 'admin' : profile?.role === 'partner';
        if (profileError || !matches) {
          await supabase.auth.signOut();
          setError(profileError?.message || (language === 'en' ? 'This account does not have the selected role.' : 'Akun ini belum memiliki peran yang dipilih.'));
          return;
        }
      }
      window.location.replace(destination);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (language === 'en' ? 'Sign-in failed. Please try again.' : 'Login belum berhasil. Silakan coba lagi.'));
    } finally {
      setEmailLoading(false);
    }
  }

  async function sendPasswordReset() {
    if (!email.trim()) { setError(language === 'en' ? 'Enter your account email first.' : 'Masukkan email akun terlebih dahulu.'); return; }
    setEmailLoading(true);
    setError('');
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/update-password`,
      });
      if (resetError) setError(resetError.message); else setResetSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (language === 'en' ? 'Could not send the reset link.' : 'Tautan reset belum dapat dikirim.'));
    } finally {
      setEmailLoading(false);
    }
  }

  const roleDefault = selectedRole === 'admin' ? '/admin/dashboard' : selectedRole === 'partner' ? '/pickup' : '/dashboard';
  const destination = nextPath || roleDefault;

  return <div className="auth-shell">
    <div className="auth-card auth-card-roles">
      <Link href="/" className="auth-back">← {t('backHome')}</Link>
      <div className="auth-heading">
        <Image src="/logo.svg" alt="SWAPIN Logo" width={52} height={52} className="auth-logo mx-auto" />
        <div className="auth-wordmark">SWAPIN</div>
        <h1>{language === 'en' ? 'Welcome to SWAPIN' : 'Selamat datang'}</h1>
        <p>{language === 'en' ? 'Choose your role and sign in with your email and password.' : 'Pilih peran, lalu masuk dengan email dan kata sandi.'}</p>
      </div>

      {error && <div role="alert" className="auth-oauth-alert">{error}</div>}
      {notice && <div role="status" className="auth-oauth-notice">{notice}</div>}
      {!isSupabaseConfigured && <div role="status" className="mb-6 rounded-md bg-amber-50 p-4 text-sm text-amber-900">Supabase belum dikonfigurasi. Isi environment lokal lalu restart server.</div>}

      <div className="login-role-picker" role="group" aria-label={language === 'en' ? 'Choose an account role' : 'Pilih peran akun'}>
        {([
          { id: 'admin', title: 'Kapten SWAPIN', subtitle: language === 'en' ? 'Monitor and manage' : 'Pantau & kelola', icon: ShieldCheck },
          { id: 'partner', title: 'Kreator Kain', subtitle: language === 'en' ? 'Pick up fabric & share work' : 'Jemput kain & bagikan karya', icon: Scissors },
          { id: 'user', title: 'Sahabat SWAPIN', subtitle: language === 'en' ? 'Donate & explore' : 'Donasi & jelajah', icon: Heart },
        ] as const).map(({ id, title, subtitle, icon: Icon }) => <button key={id} type="button" aria-pressed={selectedRole === id} onClick={() => { setSelectedRole(id); setError(''); if (id === 'admin') setEmail(SWAPIN_ADMIN_EMAIL); }} className={`login-role-card ${selectedRole === id ? 'selected' : ''}`}>
          <Icon size={21} strokeWidth={2.2} /><strong>{title}</strong><small>{subtitle}</small>
        </button>)}
      </div>

      <section className="auth-email-fallback">
        <h2 className="mb-4 text-center text-lg font-semibold">{language === 'en' ? 'Sign in with email' : 'Masuk dengan email'}</h2>
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="auth-field"><label htmlFor="email-fallback">{t('emailAddress')}</label><input id="email-fallback" type="email" required autoComplete="email" readOnly={selectedRole === 'admin'} className="auth-input" value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@email.com" />{selectedRole === 'admin' && <small className="auth-field-hint">Email admin SWAPIN ditetapkan ke {SWAPIN_ADMIN_EMAIL}.</small>}</div>
          <div className="auth-field"><label htmlFor="password-fallback">{t('password')}</label><div className="auth-password-input"><input id="password-fallback" type={showPassword ? 'text' : 'password'} required autoComplete="current-password" className="auth-input" value={password} onChange={event => setPassword(event.target.value)} placeholder={t('enterPassword')} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? (language === 'en' ? 'Hide password' : 'Sembunyikan kata sandi') : (language === 'en' ? 'Show password' : 'Tampilkan kata sandi')} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
          <button type="submit" disabled={emailLoading} className="button button-primary auth-submit">{emailLoading ? t('processing') : t('login')}</button>
          <button type="button" disabled={emailLoading} className="auth-reset-link" onClick={sendPasswordReset}>{resetSent ? (language === 'en' ? 'Reset link sent' : 'Tautan reset terkirim') : t('forgotPassword')}</button>
        </form>
      </section>

      <div className="text-center text-sm auth-google-footer">
        <p className="mb-2">{t('noAccount')}</p>
        <Link href="/register" className="font-medium text-primary hover:text-secondary">{t('registerNow')}</Link>
      </div>
    </div>
  </div>;
}
