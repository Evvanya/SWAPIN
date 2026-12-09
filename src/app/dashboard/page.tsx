'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bell, CalendarDays, Leaf, MapPinned, PackageCheck, Recycle, Shirt, Sparkles, Truck } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import { useSupabase } from '@/lib/supabase';
import { LinkedList } from '@/data-structures/linked-list';

type Donation = { id: string; status: string; created_at: string; weight_kg: number | null; condition_assessment: string | null };
type Pickup = { id: string; status: string; created_at: string; weight_kg: number; city: string; fabric_type: string };
type Swap = { id: string; requester_id: string; requested_id: string; status: string; created_at: string };
type ActivityEntry = { id: string; title: string; detail: string; status: string; created_at: string; href: string };

export default function UserDashboard() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [allActivities, setAllActivities] = useState<ActivityEntry[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [activitySearch, setActivitySearch] = useState('');
  const [dropPointCount, setDropPointCount] = useState(0);
  const [profileName, setProfileName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const activityList = useRef(new LinkedList<ActivityEntry>());

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let active = true;
    Promise.all([
      supabase.from('profiles').select('display_name,role').eq('id', user.id).maybeSingle(),
      supabase.from('donation_requests').select('id,status,created_at,weight_kg,condition_assessment').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('pickup_requests').select('id,status,created_at,weight_kg,city,fabric_type').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('swap_requests').select('id,requester_id,requested_id,status,created_at').or(`requester_id.eq.${user.id},requested_id.eq.${user.id}`).order('created_at', { ascending: false }),
      supabase.from('drop_points').select('id', { count: 'exact', head: true }).eq('active', true),
    ]).then(([profile, donationResult, pickupResult, swapResult, points]) => {
      if (!active) return;
      if (donationResult.error || pickupResult.error || swapResult.error) setError(donationResult.error?.message || pickupResult.error?.message || swapResult.error?.message || 'Data aktivitas belum dapat dimuat.');
      setProfileName(profile.data?.display_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Sahabat SWAPIN');
      const donationRows = (donationResult.data ?? []) as Donation[];
      const pickupRows = (pickupResult.data ?? []) as Pickup[];
      const swapRows = (swapResult.data ?? []) as Swap[];
      setDonations(donationRows);
      setPickups(pickupRows);
      setDropPointCount(points.count ?? 0);
      const entries: ActivityEntry[] = [
        ...donationRows.map(row => ({ id: `donation:${row.id}`, title: 'Donasi kain', detail: `${row.condition_assessment || 'terpilah'} · ${Number(row.weight_kg || 0).toLocaleString('id-ID')} kg`, status: row.status, created_at: row.created_at, href: '/donate#riwayat' })),
        ...pickupRows.map(row => ({ id: `pickup:${row.id}`, title: 'Permintaan penjemputan', detail: `${row.fabric_type} · ${row.city} · ${Number(row.weight_kg || 0).toLocaleString('id-ID')} kg`, status: row.status, created_at: row.created_at, href: '/pickup' })),
        ...swapRows.map(row => ({ id: `swap:${row.id}`, title: row.requester_id === user.id ? 'Permintaan tukar dikirim' : 'Permintaan tukar diterima', detail: `Permintaan tukar · ${row.status}`, status: row.status, created_at: row.created_at, href: '/swap-requests' })),
      ].sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at));
      setAllActivities(entries);
      const hiddenKey = `swapin:hidden-activities:${user.id}`;
      let hiddenIds: string[] = [];
      try { hiddenIds = JSON.parse(window.localStorage.getItem(hiddenKey) || '[]') as string[]; } catch { hiddenIds = []; }
      const list = new LinkedList<ActivityEntry>();
      entries.filter(entry => !hiddenIds.includes(entry.id)).forEach(entry => list.append(entry));
      activityList.current = list;
      const traversed: ActivityEntry[] = [];
      list.traversal(entry => traversed.push(entry));
      setActivities(traversed);
      setLoading(false);
    }).catch((cause: Error) => { if (active) { setError(cause.message); setLoading(false); } });
    return () => { active = false; };
  }, [supabase, user]);

  const totalKg = useMemo(() => donations.reduce((total, donation) => total + Number(donation.weight_kg || 0), 0), [donations]);
  const pendingPickupCount = pickups.filter(pickup => pickup.status === 'pending').length;
  const recent = donations.slice(0, 3);
  const searchTerm = activitySearch.trim().toLocaleLowerCase();
  const firstActivityMatch = searchTerm ? activityList.current.searchBy(entry => `${entry.title} ${entry.detail} ${entry.status}`.toLocaleLowerCase().includes(searchTerm)) : undefined;
  const visibleActivities = searchTerm ? activities.filter(entry => `${entry.title} ${entry.detail} ${entry.status}`.toLocaleLowerCase().includes(searchTerm)) : activities;
  const hiddenActivityCount = Math.max(0, allActivities.length - activities.length);

  function hideActivity(entry: ActivityEntry) {
    if (!user) return;
    const key = `swapin:hidden-activities:${user.id}`;
    try {
      const hiddenIds = JSON.parse(window.localStorage.getItem(key) || '[]') as string[];
      window.localStorage.setItem(key, JSON.stringify([...new Set([...hiddenIds, entry.id])]));
      if (!activityList.current.deleteValue(entry)) return;
      const traversed: ActivityEntry[] = [];
      activityList.current.traversal(item => traversed.push(item));
      setActivities(traversed);
    } catch {
      setError('Aktivitas tidak dapat disembunyikan di browser ini.');
    }
  }

  function showHiddenActivities() {
    if (!user) return;
    window.localStorage.removeItem(`swapin:hidden-activities:${user.id}`);
    const list = new LinkedList<ActivityEntry>();
    allActivities.forEach(entry => list.append(entry));
    activityList.current = list;
    const traversed: ActivityEntry[] = [];
    list.traversal(entry => traversed.push(entry));
    setActivities(traversed);
  }

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk membuka dashboard donatur</h1><Link className="btn-primary mt-4 inline-block" href="/login">Masuk</Link></main>;

  return <DonorSidebar>
    <main className="donor-dashboard">
      <header className="workspace-topbar"><div><span className="workspace-kicker">RUANG DONATUR</span><h1>Dashboard</h1></div><div className="workspace-top-actions"><Link href="/settings" className="workspace-icon-button" aria-label="Pengaturan"><Sparkles size={18} /></Link><span className="workspace-avatar">{profileName.slice(0, 1).toUpperCase()}</span><div><strong>{profileName}</strong><small>Donatur SWAPIN</small></div></div></header>
      <section className="donor-welcome"><div><span className="welcome-pill"><Leaf size={14} /> DONASI KAIN, DAMPAK NYATA</span><h2>Halo, {profileName}! <span>👋</span></h2><p>Terima kasih sudah memberi kain kesempatan kedua dan menjaga bumi tetap lestari.</p><Link href="/donate" className="button button-primary">Buat donasi baru <ArrowRight size={16} /></Link></div><div className="welcome-art" aria-hidden="true"><div className="welcome-earth">🌎</div><div className="welcome-leaf leaf-one">❧</div><div className="welcome-clothes">♻</div></div></section>

      {error && <div role="alert" className="catalog-message">{error} Jika kolom donasi belum tersedia, jalankan <code>supabase/donation-workflow-upgrade.sql</code> di Supabase SQL Editor.</div>}
      <section className="donor-stat-grid" aria-label="Ringkasan donasi">
        <article className="donor-stat-card"><span className="donor-stat-icon green"><HandHeartIcon /></span><div><small>Total donasi</small><strong>{loading ? '—' : donations.length.toLocaleString('id-ID')}</strong><em>pengiriman tercatat</em></div></article>
        <article className="donor-stat-card"><span className="donor-stat-icon sage"><Recycle size={20} /></span><div><small>Kain terselamatkan</small><strong>{loading ? '—' : `${totalKg.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg`}</strong><em>berdasarkan berat donasi</em></div></article>
        <article className="donor-stat-card"><span className="donor-stat-icon blue"><MapPinned size={20} /></span><div><small>Titik kumpul</small><strong>{loading ? '—' : dropPointCount}</strong><em>lokasi aktif</em></div></article>
        <article className="donor-stat-card"><span className="donor-stat-icon amber"><Truck size={20} /></span><div><small>Jemput menunggu</small><strong>{loading ? '—' : pendingPickupCount}</strong><em>permintaan aktifmu</em></div></article>
      </section>

      <div className="donor-content-grid">
        <section className="donor-panel">
          <div className="donor-panel-heading"><div><span className="workspace-kicker">MULAI DARI SINI</span><h2>Aksi cepat</h2></div><Sparkles size={19} /></div>
          <div className="quick-action-grid">
            <Link href="/donate" className="quick-action"><span className="quick-action-icon"><HandHeartIcon /></span><span><strong>Buat donasi kain</strong><small>Catat kain dan beratnya</small></span><ArrowRight size={16} /></Link>
            <Link href="/distribution" className="quick-action"><span className="quick-action-icon"><MapPinned size={20} /></span><span><strong>Lihat peta distribusi</strong><small>Jelajahi titik kumpul</small></span><ArrowRight size={16} /></Link>
            <Link href="/pickup" className="quick-action"><span className="quick-action-icon"><Truck size={20} /></span><span><strong>Minta kain dijemput</strong><small>Mitra mengambil dari alamat rumahmu</small></span><ArrowRight size={16} /></Link>
          </div>
        </section>

        <section className="donor-panel donor-history-preview">
          <div className="donor-panel-heading"><div><span className="workspace-kicker">PERJALANAN BAIKMU</span><h2>Riwayat donasi</h2></div><Link href="/donate#riwayat" className="panel-see-all">Lihat semua <ArrowRight size={15} /></Link></div>
          {recent.length ? <ul className="recent-donation-list">{recent.map((donation, index) => <li key={donation.id}><span className={`timeline-dot dot-${index}`}><PackageCheck size={16} /></span><span className="recent-donation-copy"><strong>Donasi kain {donation.condition_assessment || 'tercatat'}</strong><small>{new Date(donation.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · {Number(donation.weight_kg || 0).toLocaleString('id-ID')} kg</small></span><span className={`status-chip status-${donation.status}`}>{donation.status === 'completed' ? 'Berhasil' : donation.status === 'cancelled' ? 'Dibatalkan' : 'Menunggu'}</span></li>)}</ul> : <div className="dashboard-empty"><Shirt size={25} /><strong>Belum ada donasi tercatat</strong><span>Donasi pertamamu dimulai dari satu kain.</span><Link href="/donate">Catat donasi pertama <ArrowRight size={14} /></Link></div>}
        </section>
      </div>

      <section className="donor-panel" aria-labelledby="activity-history-title">
        <div className="donor-panel-heading"><div><span className="workspace-kicker">AKTIVITAS AKUN</span><h2 id="activity-history-title">Riwayat aktivitas</h2></div><Bell size={19} /></div>
        <label className="form-field"><span>Cari aktivitas</span><input className="plain-form-input" value={activitySearch} onChange={event => setActivitySearch(event.target.value)} placeholder="Cari donasi, jemput, atau tukar" /></label>
        {searchTerm && <p className="text-sm text-muted">{firstActivityMatch ? `Hasil pertama: ${firstActivityMatch.title}` : 'Tidak ada aktivitas yang cocok.'}</p>}
        {visibleActivities.length === 0 ? <div className="dashboard-empty"><strong>{activities.length ? 'Tidak ada hasil pencarian' : 'Belum ada aktivitas'}</strong><span>Aktivitas dibaca dari data akunmu di Supabase.</span></div> : <ul className="recent-donation-list">{visibleActivities.map(activity => <li key={activity.id}><span className="timeline-dot"><PackageCheck size={15} /></span><span className="recent-donation-copy"><strong><Link href={activity.href}>{activity.title}</Link></strong><small>{activity.detail} · {new Date(activity.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</small></span><span className={`status-chip status-${activity.status}`}>{activity.status}</span><button type="button" className="history-cancel" onClick={() => hideActivity(activity)} aria-label={`Sembunyikan ${activity.title}`}>Sembunyikan</button></li>)}</ul>}
        {hiddenActivityCount > 0 && <button type="button" className="panel-see-all mt-3" onClick={showHiddenActivities}>Tampilkan {hiddenActivityCount} aktivitas tersembunyi</button>}
        <small className="block pt-3 text-muted">Menyembunyikan aktivitas hanya mengubah tampilan di browser ini; data sumber di Supabase tidak dihapus.</small>
      </section>

      <section className="impact-banner"><span className="impact-banner-icon"><Leaf size={22} /></span><div><strong>Setiap kain yang kamu donasikan adalah langkah kecil untuk bumi kita.</strong><p>Gabungkan donasi, penjemputan, dan daur ulang menjadi satu dampak yang berarti.</p></div><Link href="/impact">Lihat dampak <ArrowRight size={15} /></Link></section>
    </main>
  </DonorSidebar>;
}

function HandHeartIcon() { return <span aria-hidden="true" className="hand-heart-icon">♡</span>; }
