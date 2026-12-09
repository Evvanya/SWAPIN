'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Activity, ArrowRight, Check, MapPin, PackageCheck, Plus, Recycle, Scale, Users } from 'lucide-react';
import { useSupabase } from '@/lib/supabase';
import DonorSidebar from '@/components/DonorSidebar';

type PointForm = { name: string; address: string; city: string; latitude: string; longitude: string; point_type: string };
type DonationRow = { id: string; user_id: string; status: string; created_at: string; weight_kg: number; condition_assessment: string | null };
const blankPoint: PointForm = { name: '', address: '', city: '', latitude: '', longitude: '', point_type: 'drop_off' };

export default function AdminDashboard() {
  const { user, supabase } = useSupabase();
  const [stats, setStats] = useState({ users: 0, donations: 0, pickups: 0, weight: 0 });
  const [conditions, setConditions] = useState({ wearable: 0, repair: 0, recycle: 0 });
  const [donationQueue, setDonationQueue] = useState<DonationRow[]>([]);
  const [busyDonation, setBusyDonation] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(blankPoint);
  const [saving, setSaving] = useState(false);

  const loadStats = useCallback(async () => {
    if (!user) return;
    const [users, donations, pickups, weight] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('donation_requests').select('id', { count: 'exact', head: true }),
      supabase.from('pickup_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('donation_requests').select('id,user_id,created_at,weight_kg,condition_assessment,status').order('created_at', { ascending: false }),
    ]);
    setError(users.error?.message || donations.error?.message || pickups.error?.message || weight.error?.message || '');
    setDonationQueue((weight.data ?? []) as DonationRow[]);
    setStats({ users: users.count ?? 0, donations: donations.count ?? 0, pickups: pickups.count ?? 0, weight: (weight.data ?? []).reduce((sum, row) => sum + (row.status === 'cancelled' ? 0 : Number(row.weight_kg || 0)), 0) });
    setConditions((weight.data ?? []).reduce((sum, row) => {
      if (row.status === 'cancelled') return sum;
      if (row.condition_assessment === 'layak_pakai') sum.wearable += 1;
      else if (row.condition_assessment === 'rusak_ringan') sum.repair += 1;
      else if (row.condition_assessment === 'rusak_berat') sum.recycle += 1;
      return sum;
    }, { wearable: 0, repair: 0, recycle: 0 }));
  }, [supabase, user]);

  useEffect(() => { void loadStats(); }, [loadStats]);

  async function updateDonationStatus(donation: DonationRow, status: 'received' | 'completed') {
    setBusyDonation(donation.id); setError('');
    try {
      const { data, error: updateError } = await supabase.from('donation_requests').update({ status }).eq('id', donation.id).eq('status', donation.status).select('id').maybeSingle();
      if (updateError) setError(updateError.message);
      else if (!data) { setError('Status donasi sudah berubah. Daftar terbaru sedang dimuat ulang.'); await loadStats(); }
      else await loadStats();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Status donasi gagal diperbarui.');
    } finally { setBusyDonation(''); }
  }

  async function addPoint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hasLatitude = form.latitude.trim() !== '';
    const hasLongitude = form.longitude.trim() !== '';
    if (!hasLatitude || !hasLongitude) {
      setError('Latitude dan longitude wajib diisi agar lokasi dapat tampil di peta.');
      return;
    }
    const latitude = Number(form.latitude);
    const longitude = Number(form.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setError('Koordinat tidak valid. Latitude harus antara -90 dan 90, longitude antara -180 dan 180.');
      return;
    }
    setSaving(true); setError(''); setMessage('');
    try {
      const { error: insertError } = await supabase.from('drop_points').insert({
        name: form.name.trim(), address: form.address.trim(), city: form.city.trim(),
        latitude, longitude,
        point_type: form.point_type, active: true,
      });
      if (insertError) {
        setError(/permission denied/i.test(insertError.message)
          ? 'Supabase menolak penambahan lokasi. Jalankan supabase/donation-workflow-upgrade.sql dan pastikan akun ini berperan admin.'
          : /column .* does not exist|schema cache/i.test(insertError.message)
            ? 'Kolom lokasi belum tersedia. Jalankan supabase/donation-workflow-upgrade.sql di SQL Editor.'
            : insertError.message);
      } else {
        setForm(blankPoint);
        setMessage('Titik kumpul berhasil ditambahkan.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Lokasi gagal disimpan. Periksa koneksi lalu coba lagi.');
    } finally {
      setSaving(false);
    }
  }

  const cards = [
    { label: 'Akun terdaftar', value: stats.users, icon: Users, color: 'sage' },
    { label: 'Donasi tercatat', value: stats.donations, icon: PackageCheck, color: 'sand' },
    { label: 'Menunggu penjemputan', value: stats.pickups, icon: Activity, color: 'peach' },
    { label: 'Berat donasi tercatat', value: `${stats.weight.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg`, icon: Scale, color: 'blue' },
  ];
  const totalAssessed = conditions.wearable + conditions.repair + conditions.recycle;
  const wearablePct = totalAssessed ? conditions.wearable / totalAssessed * 100 : 0;
  const repairPct = totalAssessed ? conditions.repair / totalAssessed * 100 : 0;

  return <DonorSidebar><main className="admin-workspace">
    <header className="admin-topbar"><Link href="/dashboard" className="workspace-brand"><span className="workspace-brand-mark"><Recycle size={23} /></span><span><strong>SWAPIN</strong><small>Ruang admin</small></span></Link><span className="admin-user-pill"><span className="admin-online-dot" /> {user?.email || 'Admin'}</span></header>
    <section className="admin-content">
      <header className="workspace-topbar"><div><span className="workspace-kicker">PUSAT KENDALI SWAPIN</span><h1>Dashboard admin</h1><p>Pantau donasi, akun, permintaan jemput, dan lokasi jaringan.</p></div><Link href="/admin/users" className="button button-outline">Kelola akun <ArrowRight size={15} /></Link></header>
      {error && <p role="alert" className="form-alert error">{error}{error.includes('pickup_requests') ? ' Jalankan migration donation-workflow-upgrade.sql di Supabase.' : ''}</p>}
      <section className="admin-stat-grid">{cards.map(({ label, value, icon: Icon, color }) => <article className="admin-stat-card" key={label}><span className={`admin-stat-icon ${color}`}><Icon size={20} /></span><div><small>{label}</small><strong>{value}</strong></div></article>)}</section>
      <div className="admin-columns">
        <section className="donor-panel admin-actions-panel"><div className="donor-panel-heading"><div><span className="workspace-kicker">PANTAU LAYANAN</span><h2>Antrean dan peta</h2><p>Admin memantau permintaan. Mitra yang mengambil dan menyelesaikan jemputan.</p></div><Activity size={21} /></div><div className="admin-action-list"><Link href="/pickup"><span className="admin-action-icon"><PackageCheck size={18} /></span><span><strong>Pantau permintaan jemput</strong><small>Lihat status permintaan yang sedang menunggu atau diproses.</small></span><ArrowRight size={16} /></Link><Link href="/distribution"><span className="admin-action-icon"><MapPin size={18} /></span><span><strong>Pantau lokasi distribusi</strong><small>Lihat titik kumpul, penjahit, dan lokasi daur ulang di peta.</small></span><ArrowRight size={16} /></Link></div></section>
      <section className="donor-panel admin-point-panel"><div className="donor-panel-heading"><div><span className="workspace-kicker">ATUR JARINGAN</span><h2>Tambah lokasi distribusi</h2><p>Daftarkan titik kumpul, penjahit, atau daur ulang agar tampil di peta.</p></div><MapPin size={21} /></div>{message && <p role="status" className="form-alert success"><Check size={16} /> {message}</p>}<form className="admin-point-form" onSubmit={addPoint}><label>Nama lokasi<input className="auth-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Bank Sampah Surabaya" /></label><label>Alamat<input className="auth-input" required value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Jl. Raya ..." /></label><div className="admin-form-row"><label>Kota<input className="auth-input" required value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Surabaya" /></label><label>Jenis<select className="auth-input" value={form.point_type} onChange={e => setForm({ ...form, point_type: e.target.value })}><option value="drop_off">Titik kumpul</option><option value="tailor">Penjahit mitra</option><option value="recycler">Daur ulang</option></select></label></div><div className="admin-form-row"><label>Latitude<input className="auth-input" type="number" min="-90" max="90" step="any" required value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} placeholder="-7.2575" /></label><label>Longitude<input className="auth-input" type="number" min="-180" max="180" step="any" required value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} placeholder="112.7521" /></label></div><small>Koordinat wajib diisi agar pin lokasi bisa muncul di peta.</small><button className="button button-primary admin-submit" disabled={saving}><Plus size={16} /> {saving ? 'Menyimpan…' : 'Tambahkan lokasi'}</button></form></section>
      </div>
      <section className="donor-panel admin-donation-queue"><div className="donor-panel-heading"><div><span className="workspace-kicker">TINDAK LANJUT DONASI</span><h2>Periksa status donasi</h2><p>Tandai diterima setelah kain diterima, lalu selesaikan setelah penyaluran selesai.</p></div><PackageCheck size={21} /></div>{donationQueue.length === 0 ? <p className="distribution-inline-empty">Belum ada permintaan donasi.</p> : <div className="admin-donation-list">{donationQueue.map(donation => <article key={donation.id} className="admin-donation-row"><div><strong>{donation.condition_assessment?.split('_').join(' ') || 'Kain donasi'} · {Number(donation.weight_kg || 0).toLocaleString('id-ID')} kg</strong><small>{new Date(donation.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · Pemilik {donation.user_id.slice(0, 8)}</small></div><span className={`status-chip status-${donation.status}`}>{donation.status === 'pending' ? 'Menunggu' : donation.status === 'received' ? 'Diterima' : donation.status === 'completed' ? 'Selesai' : 'Dibatalkan'}</span>{donation.status === 'pending' && <button type="button" className="queue-action" disabled={busyDonation === donation.id} onClick={() => updateDonationStatus(donation, 'received')}>{busyDonation === donation.id ? 'Menyimpan…' : 'Tandai diterima'} <Check size={14} /></button>}{donation.status === 'received' && <button type="button" className="queue-action" disabled={busyDonation === donation.id} onClick={() => updateDonationStatus(donation, 'completed')}>{busyDonation === donation.id ? 'Menyimpan…' : 'Selesaikan'} <ArrowRight size={14} /></button>}</article>)}</div>}</section>
      <section className="admin-report-grid">
        <article className="donor-panel admin-chart-panel"><div className="donor-panel-heading"><div><span className="workspace-kicker">LAPORAN UNTUK ADMIN</span><h2>Ringkasan kondisi kain</h2><p>Jumlah donasi berdasarkan kondisi yang dipilih saat pengajuan.</p></div><Recycle size={21} /></div><div className="admin-condition-report"><div className="admin-donut" style={{ background: `conic-gradient(#54844c 0 ${wearablePct}%, #d3ab5f ${wearablePct}% ${wearablePct + repairPct}%, #65949a ${wearablePct + repairPct}% 100%)` }}><span><strong>{totalAssessed}</strong><small>dinilai</small></span></div><div className="admin-condition-legend"><p><i className="wearable" /><span>Layak pakai</span><b>{conditions.wearable}</b></p><p><i className="repair" /><span>Perlu perbaikan</span><b>{conditions.repair}</b></p><p><i className="recycle" /><span>Daur ulang</span><b>{conditions.recycle}</b></p></div></div></article>
        <article className="donor-panel admin-chart-panel"><div className="donor-panel-heading"><div><span className="workspace-kicker">PANTAU OPERASIONAL</span><h2>Status antrean</h2></div><Activity size={21} /></div><div className="admin-queue-report"><div><span>Menunggu penjemputan</span><strong>{stats.pickups}</strong><small>permintaan aktif</small></div><div><span>Total donasi</span><strong>{stats.donations}</strong><small>catatan masuk</small></div><div><span>Berat terkumpul</span><strong>{stats.weight.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg</strong><small>semua status kecuali dibatalkan</small></div></div></article>
      </section>
      <footer className="admin-footer-note"><Recycle size={17} /> Data dashboard bersumber langsung dari Supabase SWAPIN.</footer>
    </section>
  </main></DonorSidebar>;
}
