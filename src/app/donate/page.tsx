'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock3, Heart, HeartHandshake, MapPin, PackageCheck, Recycle, RotateCcw, Scale, Scissors, Shirt, Truck } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import { useSupabase } from '@/lib/supabase';

type DropPoint = { id: string; name: string; address: string; city: string };
type Donation = { id: string; status: string; created_at: string; weight_kg: number; condition_assessment: string | null; drop_points: { name: string; city: string; address: string } | null };

const conditionOptions = [
  { id: 'layak_pakai', title: 'Layak pakai', detail: 'Masih bersih, utuh, dan nyaman digunakan.', action: 'Donasi langsung', next: 'Kain diteruskan kepada penerima.', icon: Heart, tone: 'condition-good' },
  { id: 'rusak_ringan', title: 'Rusak ringan', detail: 'Ada sobekan kecil, kancing lepas, atau perlu jahitan.', action: 'Perbaiki bersama mitra', next: 'Kain dapat diperbaiki sebelum digunakan kembali.', icon: Scissors, tone: 'condition-repair' },
  { id: 'rusak_berat', title: 'Rusak berat', detail: 'Tidak layak dipakai, tetapi bahannya masih dapat diolah.', action: 'Kirim ke daur ulang', next: 'Bahan akan diarahkan untuk dipilah dan diolah.', icon: Recycle, tone: 'condition-recycle' },
];

export default function NewDonationPage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Pakaian');
  const [condition, setCondition] = useState('layak_pakai');
  const [weight, setWeight] = useState('1');
  const [dropPoint, setDropPoint] = useState('');
  const [points, setPoints] = useState<DropPoint[]>([]);
  const [pointsLoading, setPointsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  const [donationSaved, setDonationSaved] = useState(false);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [busyDonation, setBusyDonation] = useState('');
  const selectedCondition = conditionOptions.find(option => option.id === condition) ?? conditionOptions[0];
  const RecommendationIcon = selectedCondition.icon;

  const loadDonations = useCallback(async () => {
    if (!user) { setHistoryLoading(false); return; }
    setHistoryLoading(true);
    try {
      const { data, error: queryError } = await supabase.from('donation_requests')
        .select('id,status,created_at,weight_kg,condition_assessment,drop_points(name,city,address)')
        .eq('user_id', user.id).order('created_at', { ascending: false });
      if (queryError) setHistoryError(queryError.message);
      else { setHistoryError(''); setDonations((data ?? []) as unknown as Donation[]); }
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : 'Riwayat donasi gagal dimuat.');
    } finally { setHistoryLoading(false); }
  }, [supabase, user]);

  useEffect(() => { void loadDonations(); }, [loadDonations]);

  async function cancelDonation(id: string) {
    setBusyDonation(id); setHistoryError('');
    try {
      const { error: updateError } = await supabase.from('donation_requests').update({ status: 'cancelled' })
        .eq('id', id).eq('user_id', user?.id).eq('status', 'pending');
      if (updateError) setHistoryError(updateError.message);
      else await loadDonations();
    } catch (cause) {
      setHistoryError(cause instanceof Error ? cause.message : 'Pembatalan donasi gagal. Coba lagi.');
    } finally { setBusyDonation(''); }
  }

  useEffect(() => {
    const conditionFromGuide = new URLSearchParams(window.location.search).get('condition');
    if (conditionFromGuide && ['layak_pakai', 'rusak_ringan', 'rusak_berat'].includes(conditionFromGuide)) setCondition(conditionFromGuide);
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from('drop_points').select('id,name,address,city').eq('active', true).order('city');
        if (!active) return;
        if (queryError) setError(readableError(queryError.message));
        setPoints(data ?? []);
      } catch (cause) {
        if (active) setError(readableError(cause instanceof Error ? cause.message : 'Gagal memuat titik kumpul.'));
      } finally {
        if (active) setPointsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [supabase]);

  async function submitDonation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) { setError('Silakan masuk terlebih dahulu.'); return; }
    if (!dropPoint) { setError('Pilih titik kumpul untuk donasimu.'); return; }
    const weightKg = Number(weight);
    if (!Number.isFinite(weightKg) || weightKg <= 0) { setError('Berat harus lebih besar dari 0 kg.'); return; }

    setSaving(true); setError(''); setMessage('');
    try {
      const { data: item, error: itemError } = await supabase.from('clothing_items').insert({
        user_id: user.id,
        name: name.trim(),
        category,
        description: `Donasi SWAPIN · ${condition.split('_').join(' ')}`,
        condition,
        availability: false,
      }).select('id').single();

      if (itemError || !item) {
        setError(readableError(itemError?.message || 'Kain belum berhasil dicatat.'));
        return;
      }

      const { error: donationError } = await supabase.from('donation_requests').insert({
        user_id: user.id,
        clothing_ids: [item.id],
        drop_point_id: dropPoint,
        weight_kg: weightKg,
        condition_assessment: condition,
        status: 'pending',
      });

      if (donationError) {
        const { error: rollbackError } = await supabase.from('clothing_items').delete().eq('id', item.id).eq('user_id', user.id);
        setError(readableError(rollbackError
          ? `${donationError.message}. Kain tersimpan, tetapi penghapusan otomatis gagal: ${rollbackError.message}`
          : donationError.message));
      } else {
      setMessage('Donasi berhasil dicatat.');
      setDonationSaved(true);
        setName(''); setWeight('1');
      }
    } catch (cause) {
      setError(readableError(cause instanceof Error ? cause.message : 'Donasi gagal tersimpan. Coba lagi.'));
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk mencatat donasi</h1><Link className="btn-primary mt-4 inline-flex" href="/login">Masuk</Link></main>;

  return <DonorSidebar><main className="donation-entry-page">
    <Link className="workspace-back" href="/dashboard"><ArrowLeft size={16} /> Kembali ke dashboard</Link>
    <header className="entry-heading"><span className="workspace-kicker">BERBAGI KAIN, MEMPERPANJANG MANFAAT</span><h1>Catat donasi kain</h1><p>Pilih cara menyerahkan kain: antar sendiri ke titik kumpul, atau minta dijemput dari rumah.</p></header>
    <section className="handoff-choice-grid" aria-label="Pilih cara menyerahkan kain">
      <article className="handoff-choice selected"><MapPin size={20} /><div><strong>Antar sendiri</strong><p>Kamu memilih titik kumpul dan membawa kain ke sana.</p></div><span className="handoff-choice-badge">Kamu di sini</span></article>
      <article className="handoff-choice"><Truck size={20} /><div><strong>Minta dijemput</strong><p>Mitra mengambil kain dari alamat rumahmu.</p><Link href="/pickup">Buat permintaan jemput <ArrowRight size={14} /></Link></div></article>
    </section>
    {error && <p role="alert" className="form-alert error">{error}</p>}
    {donationSaved ? <section className="donation-complete" role="status">
      <span className="donation-complete-icon"><CheckCircle2 size={28} /></span>
      <span className="workspace-kicker">LANGKAH BERIKUTNYA</span>
      <h2>{message || 'Donasi berhasil dicatat.'}</h2>
      <p>Kamu memilih antar sendiri. Bawa kainmu ke <strong>{points.find(point => point.id === dropPoint)?.name || 'titik kumpul pilihanmu'}</strong>. Status donasi bisa kamu pantau di Riwayat donasi.</p>
      <div className="donation-complete-actions"><a className="button button-primary" href="#riwayat">Lihat status donasi <ArrowRight size={16} /></a><button className="button button-secondary" type="button" onClick={() => { setDonationSaved(false); setStep(1); }}>Catat donasi lain</button></div>
    </section> : <div className="entry-layout donation-entry-layout">
      <form className="donation-form-card" onSubmit={submitDonation}>
        <ol className="donation-stepper" aria-label={`Langkah ${step} dari 3`}>
          {[['1', 'Data kain'], ['2', 'Kondisi'], ['3', 'Titik kumpul']].map(([number, label], index) => <li key={number} className={step === index + 1 ? 'active' : step > index + 1 ? 'done' : ''}><span>{step > index + 1 ? <Check size={14} /> : number}</span><strong>{label}</strong></li>)}
        </ol>
        {step === 1 && <section className="donation-step-panel" aria-labelledby="donation-step-one"><div className="donor-panel-heading"><div><span className="workspace-kicker">LANGKAH 1 DARI 3</span><h2 id="donation-step-one">Ceritakan kainmu</h2></div><HeartHandshake size={22} /></div>
          <label className="form-field"><span>Nama atau jenis kain</span><span className="input-with-icon"><Shirt size={17} /><input required value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Kain katun motif bunga" /></span></label>
          <label className="form-field"><span>Kategori</span><select value={category} onChange={e => setCategory(e.target.value)}><option>Pakaian</option><option>Kain meteran</option><option>Sprei</option><option>Handuk</option><option>Linen</option><option>Lainnya</option></select></label>
          <button type="button" className="button button-primary donation-submit" disabled={!name.trim()} onClick={() => { setError(''); setStep(2); }}>Lanjut <ArrowRight size={16} /></button>
        </section>}
        {step === 2 && <section className="donation-step-panel" aria-labelledby="donation-step-two"><div className="donor-panel-heading"><div><span className="workspace-kicker">LANGKAH 2 DARI 3</span><h2 id="donation-step-two">Pilih kondisi kain</h2></div><HeartHandshake size={22} /></div>
          <fieldset className="donation-condition-field">
            <legend>Kondisi kain</legend>
            <p className="donation-condition-hint">Pilih kondisi yang paling mendekati.</p>
            <div className="donation-condition-options">
              {conditionOptions.map(({ id, title, detail, icon: Icon, tone }) => <button key={id} type="button" aria-pressed={condition === id} onClick={() => setCondition(id)} className={`condition-branch ${tone} ${condition === id ? 'selected' : ''}`}>
                <span className="condition-branch-icon"><Icon size={21} /></span><strong>{title}</strong><small>{detail}</small>{condition === id && <CheckCircle2 className="condition-selected-check" size={18} />}
              </button>)}
            </div>
            <div className="condition-result donation-condition-result" aria-live="polite">
              <span className={`condition-result-icon ${selectedCondition.tone}`}><RecommendationIcon size={22} /></span>
              <div><span className="workspace-kicker">ARAH DONASI</span><h2>{selectedCondition.action}</h2><p>{selectedCondition.next}</p></div>
            </div>
          </fieldset>
          <label className="form-field"><span>Perkiraan berat (kg)</span><span className="input-with-icon"><Scale size={17} /><input required type="number" min="0.1" max="500" step="0.1" value={weight} onChange={e => setWeight(e.target.value)} /></span></label>
          <div className="donation-step-actions"><button type="button" className="button button-secondary" onClick={() => setStep(1)}><ArrowLeft size={16} /> Kembali</button><button type="button" className="button button-primary" onClick={() => { const kg = Number(weight); if (!Number.isFinite(kg) || kg <= 0) { setError('Masukkan berat lebih dari 0 kg.'); return; } setError(''); setStep(3); }}>Lanjut <ArrowRight size={16} /></button></div>
        </section>}
        {step === 3 && <section className="donation-step-panel" aria-labelledby="donation-step-three"><div className="donor-panel-heading"><div><span className="workspace-kicker">LANGKAH 3 DARI 3</span><h2 id="donation-step-three">Pilih tempat penyerahan</h2></div><MapPin size={22} /></div>
          <p className="donation-step-help">Titik kumpul adalah lokasi yang kamu datangi sendiri untuk menyerahkan kain. Ini bukan jadwal jemput.</p>
          <label className="form-field"><span>Titik kumpul</span><span className="input-with-icon"><MapPin size={17} /><select required value={dropPoint} onChange={e => setDropPoint(e.target.value)} disabled={pointsLoading}><option value="">{pointsLoading ? 'Memuat lokasi…' : 'Pilih titik kumpul'}</option>{points.map(point => <option key={point.id} value={point.id}>{point.name} — {point.city}</option>)}</select></span></label>
          {!pointsLoading && points.length === 0 && <p className="form-hint">Belum ada titik kumpul aktif. Admin perlu menambahkannya terlebih dahulu.</p>}
          <div className="donation-review"><strong>Ringkasan donasi</strong><span>{name} · {category}</span><span>{selectedCondition.title} · {weight} kg</span></div>
          <div className="donation-step-actions"><button type="button" className="button button-secondary" onClick={() => setStep(2)}><ArrowLeft size={16} /> Kembali</button><button className="button button-primary" disabled={saving || pointsLoading || points.length === 0}>{saving ? 'Menyimpan…' : 'Kirim donasi'} <ArrowRight size={16} /></button></div>
        </section>}
      </form>
    </div>}
    <section className="donation-history-section" id="riwayat" aria-labelledby="donation-history-title">
      <header className="workspace-topbar"><div><span className="workspace-kicker">PERJALANAN KAINMU</span><h2 id="donation-history-title">Riwayat donasi</h2></div><span className="history-count">{historyLoading ? 'Memuat…' : `${donations.length} donasi`}</span></header>
      <div className="history-summary"><span className="history-summary-icon"><PackageCheck size={21} /></span><div><strong>{historyLoading ? 'Memuat riwayat…' : `${donations.length} donasi tercatat`}</strong><p>Status dan titik kumpul semua donasimu ada di sini.</p></div></div>
      {historyError && <p role="alert" className="form-alert error">{historyError}</p>}
      {historyLoading ? <p className="history-empty">Memuat riwayat donasi…</p> : donations.length === 0 ? <div className="history-empty"><PackageCheck size={30} /><strong>Belum ada riwayat donasi</strong><span>Donasi yang kamu kirim akan muncul di sini.</span></div> :
        <ol className="donation-timeline">{donations.map((donation, index) => <li key={donation.id} className="donation-timeline-item"><span className={`history-timeline-marker ${donation.status === 'completed' ? 'complete' : ''}`}>{donation.status === 'completed' ? <CheckCircle2 size={17} /> : <PackageCheck size={17} />}</span><article className="history-card"><header><div><span className="workspace-kicker">DONASI #{String(donations.length - index).padStart(3, '0')}</span><h2>Kain {donation.condition_assessment?.split('_').join(' ') || 'terpilah'}</h2></div><span className={`status-chip status-${donation.status}`}>{donation.status === 'completed' ? 'Berhasil' : donation.status === 'cancelled' ? 'Dibatalkan' : donation.status === 'processing' ? 'Diproses' : 'Menunggu'}</span></header><div className="history-card-meta"><span><CalendarDays size={15} />{new Date(donation.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span><span><PackageCheck size={15} />{Number(donation.weight_kg || 0).toLocaleString('id-ID')} kg</span>{donation.drop_points && <span><MapPin size={15} />{donation.drop_points.name}, {donation.drop_points.city}</span>}</div>{donation.status === 'pending' && <button type="button" className="history-cancel" disabled={busyDonation === donation.id} onClick={() => cancelDonation(donation.id)}>{busyDonation === donation.id ? <Clock3 size={14} /> : <RotateCcw size={14} />} {busyDonation === donation.id ? 'Membatalkan…' : 'Batalkan donasi'}</button>}</article></li>)}</ol>}
    </section>
  </main></DonorSidebar>;
}

function readableError(message: string) {
  if (/permission denied/i.test(message)) return 'Izin Supabase untuk menyimpan donasi belum aktif. Jalankan ulang supabase/donation-workflow-upgrade.sql di SQL Editor.';
  if (/column .* does not exist|schema cache/i.test(message)) return 'Struktur database belum diperbarui. Jalankan supabase/donation-workflow-upgrade.sql di SQL Editor.';
  return message;
}
