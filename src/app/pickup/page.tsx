'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, Check, ClipboardList, MapPin, PackageCheck, Truck } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import { useSupabase } from '@/lib/supabase';
import { Queue } from '@/data-structures/queue';

type PickupRequest = { id: string; user_id: string; assigned_partner_id: string | null; address: string; city: string; fabric_type: string; weight_kg: number; preferred_date: string | null; note: string; status: string; created_at: string };

export default function PickupPage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [profileRole, setProfileRole] = useState('user');
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [requests, setRequests] = useState<PickupRequest[]>([]);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [fabricType, setFabricType] = useState('Pakaian');
  const [weight, setWeight] = useState('1');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [taskError, setTaskError] = useState<{ id: string; message: string } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [saving, setSaving] = useState(false);
  const pendingQueue = useRef(new Queue<PickupRequest>());
  const [queueRevision, setQueueRevision] = useState(0);

  const isPartner = profileRole === 'partner';
  const isAdmin = profileRole === 'admin';

  const loadRequests = useCallback(async () => {
    if (!user) return;
    try {
      const [profile, queue] = await Promise.all([
        supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
        supabase.from('pickup_requests').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }),
      ]);
      if (profile.error) setError(profile.error.message);
      if (queue.error) setError(queue.error.message);
      setProfileRole(profile.data?.role || 'user');
      setProfileLoaded(true);
      const rows = (queue.data ?? []) as PickupRequest[];
      setRequests(rows);
      pendingQueue.current.clear();
      rows.filter(request => request.status === 'pending').forEach(request => pendingQueue.current.enqueue(request));
      setQueueRevision(revision => revision + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Antrean penjemputan gagal dimuat.');
    }
  }, [supabase, user]);

  useEffect(() => { void loadRequests(); }, [loadRequests]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const { error: insertError } = await supabase.from('pickup_requests').insert({
        user_id: user.id, address: address.trim(), city: city.trim(), fabric_type: fabricType,
        weight_kg: Number(weight), preferred_date: date || null, note: note.trim(),
      });
      if (insertError) setError(insertError.message);
      else { setAddress(''); setNote(''); setMessage('Permintaan masuk antrean.'); await loadRequests(); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Permintaan jemput gagal dikirim. Coba lagi.');
    } finally { setSaving(false); }
  }

  async function updateStatus(request: PickupRequest, status: string) {
    const canCancelOwnPending = status === 'cancelled' && request.status === 'pending' && request.user_id === user?.id;
    if (isPartner && status === 'completed' && request.assigned_partner_id !== user?.id) {
      setError('Hanya kreator yang mengambil tugas ini yang dapat menyelesaikannya.');
      return;
    }
    if (!isPartner && !canCancelOwnPending) {
      setError('Kamu hanya dapat membatalkan permintaanmu yang masih menunggu.');
      return;
    }
    const front = pendingQueue.current.front;
    if (isPartner && request.status === 'pending' && front?.id !== request.id) {
      setError('Antrean FIFO: ambil tugas yang paling lama menunggu terlebih dahulu.');
      return;
    }
    setBusy(request.id); setError(''); setMessage(''); setTaskError(null);
    try {
      if (isPartner) {
        const rpcName = status === 'processing' ? 'claim_pickup_request' : 'complete_pickup_request';
        const { data, error: rpcError } = await supabase.rpc(rpcName, { p_request_id: request.id });
        if (rpcError) {
          const message = /function .* does not exist|schema cache/i.test(rpcError.message)
            ? 'Aktifkan antrean dulu: buka Supabase → SQL Editor, lalu jalankan isi file supabase/creator-workflow-upgrade.sql.'
            : rpcError.message;
          setError(message);
          setTaskError({ id: request.id, message });
          return;
        }
        if (data !== true) {
          const message = status === 'processing' ? 'Tugas sudah diambil orang lain. Antrean diperbarui.' : 'Tugas ini bukan milikmu atau statusnya sudah berubah.';
          setError(message);
          setTaskError({ id: request.id, message });
          await loadRequests();
          return;
        }
        if (status === 'processing') {
          const dequeued = pendingQueue.current.dequeue();
          if (dequeued?.id !== request.id) await loadRequests();
          setQueueRevision(revision => revision + 1);
          setMessage('Tugas berhasil diambil. Jemput kain sesuai alamat, lalu tandai selesai.');
        } else {
          setMessage('Penjemputan selesai dan tercatat.');
        }
        await loadRequests();
        return;
      }

      let updateQuery = supabase.from('pickup_requests')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', request.id)
        .eq('status', request.status);
      if (canCancelOwnPending && user) updateQuery = updateQuery.eq('user_id', user.id);
      const { data, error: updateError } = await updateQuery.select('id').maybeSingle();
      if (updateError) setError(updateError.message);
      else if (!data) {
        setError('Permintaan ini sudah berubah atau diproses mitra lain. Antrean sedang dimuat ulang.');
        await loadRequests();
      } else {
        await loadRequests();
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Status antrean gagal diperbarui.';
      setError(message);
      if (isPartner) setTaskError({ id: request.id, message });
    } finally { setBusy(''); }
  }

  if (authLoading || (user && !profileLoaded)) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk meminta penjemputan</h1><Link className="btn-primary mt-4 inline-flex" href="/login">Masuk</Link></main>;
  const pendingCount = requests.filter(request => request.status === 'pending').length;
  const processingCount = requests.filter(request => request.status === 'processing').length;
  const completedCount = requests.filter(request => request.status === 'completed').length;

  return <DonorSidebar><main className="pickup-page">
    <header className="workspace-topbar"><div><h1>{isAdmin ? 'Pantau penjemputan' : isPartner ? 'Tugas Kreator Kain' : 'Minta penjemputan'}</h1>{!isPartner && !isAdmin && <p>Mitra menjemput kain dari alamat rumahmu.</p>}{isPartner && <p>Ambil antrean sesuai urutan, jemput kain, lalu tandai selesai.</p>}</div>{isPartner && <Link href="/my-wardrobe" className="button button-secondary">Catat hasil olahan <ArrowRight size={15} /></Link>}{isAdmin && <span className="pickup-queue-count" data-queue-revision={queueRevision}><Truck size={17} /> {pendingQueue.current.size} menunggu</span>}</header>
    {isPartner && <>
      <ol className="creator-workflow-steps"><li><span>1</span>Ambil tugas terlama</li><li><span>2</span>Jemput kain</li><li><span>3</span>Tandai selesai</li></ol>
      <div className="creator-status-summary"><div><strong>{pendingCount}</strong><span>Menunggu</span></div><div><strong>{processingCount}</strong><span>Tugas saya</span></div><div><strong>{completedCount}</strong><span>Selesai</span></div></div>
    </>}
    {error && <p role="alert" className="form-alert error">{error}{error.includes('pickup_requests') ? ' Jalankan supabase/donation-workflow-upgrade.sql di Supabase SQL Editor.' : ''}</p>}
    {message && <p role="status" className="form-alert success"><Check size={17} /> {message}</p>}
    <div className={isPartner ? '' : 'pickup-layout'}>
      {!isPartner && !isAdmin && <form className="pickup-form-card" onSubmit={submitRequest}>
        <div className="donor-panel-heading"><div><h2>Data penjemputan</h2></div><Truck size={22} /></div>
        <p className="pickup-handoff-note">Mitra menjemput dari rumah. Kalau ingin antar sendiri, <Link href="/donate">pilih titik kumpul</Link>.</p>
        <label className="form-field"><span>Alamat lengkap</span><span className="input-with-icon"><MapPin size={17} /><input required value={address} onChange={event => setAddress(event.target.value)} placeholder="Nama jalan, nomor rumah, RT/RW" /></span></label>
        <label className="form-field"><span>Kota / Kabupaten</span><input required className="plain-form-input" value={city} onChange={event => setCity(event.target.value)} placeholder="Contoh: Surabaya" /></label>
        <div className="pickup-form-row"><label className="form-field"><span>Jenis kain</span><select value={fabricType} onChange={event => setFabricType(event.target.value)}><option>Pakaian</option><option>Kain sisa</option><option>Sprei</option><option>Handuk</option><option>Campuran</option></select></label><label className="form-field"><span>Perkiraan berat (kg)</span><input required className="plain-form-input" type="number" min="0.1" step="0.1" value={weight} onChange={event => setWeight(event.target.value)} /></label></div>
        <label className="form-field"><span>Tanggal yang diinginkan (opsional)</span><span className="input-with-icon"><CalendarDays size={17} /><input type="date" value={date} onChange={event => setDate(event.target.value)} /></span></label>
        <label className="form-field"><span>Catatan untuk kurir</span><textarea value={note} onChange={event => setNote(event.target.value)} placeholder="Petunjuk tambahan (opsional)" /></label>
        <button className="button button-primary donation-submit" disabled={saving}>{saving ? 'Mengirim…' : 'Kirim permintaan penjemputan'} <ArrowRight size={16} /></button>
      </form>}
      <section className="pickup-queue-panel">
        <div className="donor-panel-heading"><div><h2>{isPartner ? 'Antrean kain masuk' : isAdmin ? 'Permintaan donatur' : 'Permintaan saya'}</h2>{isPartner && <p>Permintaan tertua diprioritaskan.</p>}</div><ClipboardList size={21} /></div>
        {requests.length === 0 ? <div className="dashboard-empty"><Truck size={27} /><strong>{isPartner ? 'Belum ada tugas penjemputan' : 'Belum ada permintaan'}</strong></div> : <div className="pickup-request-list">{requests.map(request => {
          const statusLabel = request.status === 'pending' ? 'Menunggu' : request.status === 'processing' ? 'Sedang ditangani' : request.status === 'completed' ? 'Sudah dijemput' : 'Dibatalkan';
          const activeStep = request.status === 'completed' ? 2 : request.status === 'processing' ? 1 : 0;
          return <article key={request.id} className={`pickup-request-card pickup-request-card-${request.status}`}>
            <header className="pickup-request-head">
              <span className={`status-chip status-${request.status}`}>{statusLabel}</span>
              <small>Diajukan {new Date(request.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</small>
            </header>
            <h3 className="pickup-request-title">{request.fabric_type}<span>{Number(request.weight_kg).toLocaleString('id-ID')} kg</span></h3>
            <div className="pickup-request-details">
              <p><MapPin size={15} /><span><small>Alamat jemput</small>{request.address}, {request.city}</span></p>
              {request.preferred_date && <p><CalendarDays size={15} /><span><small>Hari yang diminta</small>{new Date(`${request.preferred_date}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span></p>}
            </div>
            {request.status === 'cancelled' ? <p className="pickup-cancelled-note">Permintaan ini dibatalkan.</p> : <ol className="pickup-status-progress" aria-label={`Status: ${statusLabel}`}>
              {['Menunggu', 'Diproses', 'Selesai'].map((label, index) => <li key={label} className={index < activeStep ? 'done' : index === activeStep ? 'current' : ''}><span>{index < activeStep ? <Check size={12} /> : index + 1}</span><small>{label}</small></li>)}
            </ol>}
            {request.note && <p className="pickup-request-note"><strong>Catatan:</strong> {request.note}</p>}
            {taskError?.id === request.id && <p role="alert" className="form-alert error pickup-task-error">{taskError.message}</p>}
            <div className="pickup-request-actions">
              {isPartner && request.status === 'pending' && <button type="button" className="queue-action" disabled={busy === request.id || pendingQueue.current.front?.id !== request.id} onClick={() => updateStatus(request, 'processing')}>{busy === request.id ? 'Memproses…' : pendingQueue.current.front?.id === request.id ? 'Ambil tugas' : 'Menunggu giliran'} <ArrowRight size={14} /></button>}
              {isPartner && request.status === 'processing' && request.assigned_partner_id === user.id && <button type="button" className="queue-action" disabled={busy === request.id} onClick={() => updateStatus(request, 'completed')}>{busy === request.id ? 'Memproses…' : 'Tandai kain sudah dijemput'} <PackageCheck size={15} /></button>}
              {isPartner && request.status === 'processing' && !request.assigned_partner_id && <button type="button" className="queue-action" disabled={busy === request.id} onClick={() => updateStatus(request, 'processing')}>{busy === request.id ? 'Memproses…' : 'Ambil penanganan'} <ArrowRight size={14} /></button>}
              {!isPartner && !isAdmin && request.status === 'pending' && <button className="pickup-cancel" disabled={busy === request.id} onClick={() => updateStatus(request, 'cancelled')}>{busy === request.id ? 'Membatalkan…' : 'Batalkan permintaan'}</button>}
            </div>
          </article>;
        })}</div>}
      </section>
    </div>
  </main></DonorSidebar>;
}
