'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { usePreferences } from '@/components/PreferencesProvider';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';

type SignupRole = 'donor' | 'partner';

export default function RegisterPage() {
  const { supabase } = useSupabase();
  const { t, language } = usePreferences();
  const [role, setRole] = useState<SignupRole>('donor');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailAlreadyRegistered, setEmailAlreadyRegistered] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);

  async function handleEmailRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailLoading(true);
    setError('');
    setEmailAlreadyRegistered(false);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: name.trim(), role },
          emailRedirectTo: `${window.location.origin}/login?confirmed=true`,
        },
      });
      if (signUpError) throw signUpError;
      if (data.user?.identities?.length === 0) {
        setEmailAlreadyRegistered(true);
        setError(language === 'en' ? 'This email already has an account.' : 'Email ini sudah memiliki akun.');
        return;
      }
      if (data.session) window.location.replace(role === 'partner' ? '/pickup' : '/dashboard');
      else window.location.replace('/login?registered=true');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : '';
      if (/already registered|already exists|user_already_exists/i.test(message)) {
        setEmailAlreadyRegistered(true);
        setError(language === 'en' ? 'This email already has an account.' : 'Email ini sudah memiliki akun.');
      } else {
        setError(message || (language === 'en' ? 'Registration failed.' : 'Pendaftaran belum berhasil.'));
      }
    } finally {
      setEmailLoading(false);
    }
  }

  return <div className="auth-shell">
    <div className="auth-card">
      <Link href="/" className="auth-back">← {t('backHome')}</Link>
      <div className="auth-heading">
        <Image src="/logo.svg" alt="SWAPIN Logo" width={52} height={52} className="auth-logo mx-auto" />
        <div className="auth-wordmark">SWAPIN</div>
        <h1>{t('registerTitle')}</h1>
        <p>{language === 'en' ? 'Create your SWAPIN account with email and password.' : 'Buat akun SWAPIN dengan email dan kata sandi.'}</p>
      </div>

      {error && <div role="alert" className="auth-oauth-alert">{error}{emailAlreadyRegistered && <> <Link href="/login" className="font-semibold underline">{language === 'en' ? 'Sign in' : 'Masuk'}</Link></>}</div>}
      {!isSupabaseConfigured && <div role="status" className="mb-6 rounded-md bg-amber-50 p-4 text-sm text-amber-900">Supabase belum dikonfigurasi. Isi environment lokal lalu restart server.</div>}

      <div className="auth-field auth-role-field">
        <label htmlFor="account-role">{language === 'en' ? 'Account type' : 'Jenis akun'}</label>
        <select id="account-role" className="auth-input" value={role} onChange={event => setRole(event.target.value as SignupRole)}>
          <option value="donor">Sahabat SWAPIN</option>
          <option value="partner">Kreator Kain</option>
        </select>
      </div>

      <section className="auth-email-fallback register-email-fallback">
        <h2 className="mb-4 text-center text-lg font-semibold">{language === 'en' ? 'Account details' : 'Data akun'}</h2>
        <form onSubmit={handleEmailRegister} className="space-y-4">
          <div className="auth-field"><label htmlFor="register-name-fallback">{t('fullName')}</label><input id="register-name-fallback" type="text" required autoComplete="name" className="auth-input" value={name} onChange={event => setName(event.target.value)} placeholder={t('namePlaceholder')} /></div>
          <div className="auth-field"><label htmlFor="register-email-fallback">{t('emailAddress')}</label><input id="register-email-fallback" type="email" required autoComplete="email" className="auth-input" value={email} onChange={event => { setEmail(event.target.value); setEmailAlreadyRegistered(false); setError(''); }} placeholder="nama@email.com" /></div>
          <div className="auth-field"><label htmlFor="register-password-fallback">{t('password')}</label><div className="auth-password-input"><input id="register-password-fallback" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete="new-password" className="auth-input" value={password} onChange={event => setPassword(event.target.value)} placeholder={language === 'en' ? 'At least 8 characters' : 'Minimal 8 karakter'} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? (language === 'en' ? 'Hide password' : 'Sembunyikan kata sandi') : (language === 'en' ? 'Show password' : 'Tampilkan kata sandi')} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
          <button type="submit" disabled={emailLoading} className="button button-primary auth-submit">{emailLoading ? '…' : t('createAccountButton')}</button>
        </form>
      </section>

      <div className="text-center text-sm auth-google-footer">
        <p className="mb-2">{t('alreadyHaveAccount')}</p>
        <Link href="/login" className="font-medium text-primary hover:text-secondary">{t('signInHere')}</Link>
      </div>
    </div>
  </div>;
}
