'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Save, UserRound } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import { useSupabase } from '@/lib/supabase';

type Profile = { display_name: string; phone: string | null; bio: string | null; location: string | null; role: string; statistics: { itemsOwned?: number; itemsSwapped?: number; itemsDonated?: number; totalSwapPoints?: number } | null };
const emptyProfile: Profile = { display_name: '', phone: '', bio: '', location: '', role: 'user', statistics: {} };

export default function ProfilePage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from('profiles').select('display_name,phone,bio,location,role,statistics').eq('id', user.id).maybeSingle();
        if (!active) return;
        if (queryError) setError(queryError.message);
        if (data) setProfile({ ...emptyProfile, ...data });
        else setProfile({ ...emptyProfile, display_name: String(user.user_metadata?.name || '') });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Profil gagal dimuat.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [supabase, user]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const { error: updateError } = await supabase.from('profiles').update({
        display_name: profile.display_name.trim(), phone: profile.phone?.trim() || null,
        bio: profile.bio?.trim() || null, location: profile.location?.trim() || null,
      }).eq('id', user.id);
      if (updateError) setError(updateError.message);
      else setMessage('Profil berhasil disimpan.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Profil gagal disimpan. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk melihat profil</h1><Link className="btn-primary mt-4 inline-flex" href="/login">Masuk</Link></main>;

  const stats = profile.statistics || {};
  return <DonorSidebar><main className="settings-page">
    <header className="settings-topbar"><Link href="/dashboard" className="settings-back"><ArrowLeft size={16} /> Kembali ke dashboard</Link><span className="settings-brand">SWAPIN</span></header>
    <section className="settings-content">
      <div className="settings-heading"><span className="settings-kicker">AKUN SWAPIN</span><h1>Profil saya</h1><p>Kelola informasi yang digunakan untuk donasi dan penjemputan.</p></div>
      {error && <p role="alert" className="form-alert error">{error}</p>}
      {message && <p role="status" className="form-alert success"><Check size={17} /> {message}</p>}
      {loading ? <p>Memuat profil…</p> : <>
        <section className="settings-card profile-summary"><div className="settings-section-icon"><UserRound size={22} /></div><div><strong>{profile.display_name || user.email?.split('@')[0] || 'Sahabat SWAPIN'}</strong><p>{user.email}</p><small>Peran akun: {profile.role}</small></div></section>
        <form className="settings-card profile-form" onSubmit={saveProfile}>
          <label className="form-field"><span>Nama lengkap</span><input required maxLength={100} value={profile.display_name} onChange={event => setProfile({ ...profile, display_name: event.target.value })} /></label>
          <label className="form-field"><span>Nomor telepon</span><input type="tel" maxLength={30} value={profile.phone || ''} onChange={event => setProfile({ ...profile, phone: event.target.value })} placeholder="08…" /></label>
          <label className="form-field"><span>Kota / lokasi</span><input maxLength={120} value={profile.location || ''} onChange={event => setProfile({ ...profile, location: event.target.value })} placeholder="Kota tempat tinggal" /></label>
          <label className="form-field"><span>Tentang saya</span><textarea maxLength={500} value={profile.bio || ''} onChange={event => setProfile({ ...profile, bio: event.target.value })} placeholder="Ceritakan sedikit tentang dirimu" /></label>
          <button className="button button-primary" disabled={saving}>{saving ? 'Menyimpan…' : <><Save size={16} /> Simpan profil</>}</button>
        </form>
        <section className="settings-card profile-stats"><h2>Aktivitas kain</h2><div><span>Kain di lemari <strong>{stats.itemsOwned ?? 0}</strong></span><span>Kain ditukar <strong>{stats.itemsSwapped ?? 0}</strong></span><span>Kain didonasikan <strong>{stats.itemsDonated ?? 0}</strong></span><span>Poin tukar <strong>{stats.totalSwapPoints ?? 0}</strong></span></div><Link href="/my-wardrobe">Kelola kain di lemari →</Link></section>
      </>}
    </section>
  </main></DonorSidebar>;
}
