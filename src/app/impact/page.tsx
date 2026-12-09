'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, Leaf, Recycle, Scale, Sparkles } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import { useSupabase } from '@/lib/supabase';
import { recursiveSum } from '@/data-structures/recursive';

type CityWeight = { city: string; weight: number; donations: number };
type WeightRow = { city: string; weight_kg: number; donation_count: number };

export default function ImpactPage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [rows, setRows] = useState<WeightRow[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.rpc('donation_weight_by_city');
        if (!active) return;
        if (queryError) setError(queryError.message);
        setRows((data ?? []).map((row: { city: string; total_weight_kg: number; donation_count: number }) => ({
          city: row.city, weight_kg: Number(row.total_weight_kg), donation_count: Number(row.donation_count),
        })) as WeightRow[]);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Rekap dampak belum dapat dimuat. Periksa koneksi lalu coba lagi.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [supabase]);

  const cities = useMemo(() => {
    return rows.map(row => ({ city: row.city, weight: Number(row.weight_kg || 0), donations: Number(row.donation_count || 0) }))
      .sort((a, b) => b.weight - a.weight);
  }, [rows]);

  const totalWeight = useMemo(() => recursiveSum(rows.map(row => Number(row.weight_kg || 0))), [rows]);
  const maxWeight = Math.max(1, ...cities.map(city => city.weight));

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk melihat rekap dampak</h1><Link className="btn-primary mt-4 inline-flex" href="/login">Masuk</Link></main>;

  return <DonorSidebar><main className="impact-page">
    <header className="workspace-topbar"><div><span className="workspace-kicker">DAMPAK BERSAMA</span><h1>Rekap berat kain</h1></div><Link className="button button-outline" href="/distribution">Peta distribusi <ArrowRight size={15} /></Link></header>
    {error && <p role="alert" className="form-alert error">{error}</p>}
    <section className="impact-total-card"><span className="impact-total-icon"><Leaf size={25} /></span><div><span className="workspace-kicker">TOTAL KAIN DI JARINGAN DONASI</span><strong>{loading ? '—' : `${totalWeight.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg`}</strong><p>Terhitung dari donasi yang menunggu, diterima, diproses, atau selesai.</p></div><Sparkles className="impact-total-sparkle" size={24} /></section>
    <section className="donor-panel impact-city-panel"><div className="donor-panel-heading"><div><span className="workspace-kicker">REKAP PER KOTA</span><h2>Distribusi berat kain</h2></div><BarChart3 size={21} /></div>
      {cities.length ? <div className="city-weight-list">{cities.map((city, index) => <article key={city.city} className="city-weight-row"><div className="city-weight-label"><span className={`city-rank rank-${index}`}>{String(index + 1).padStart(2, '0')}</span><span><strong>{city.city}</strong><small>{city.donations} donasi</small></span><b>{city.weight.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg</b></div><div className="city-weight-track"><span style={{ width: `${Math.max(4, city.weight / maxWeight * 100)}%` }} /></div></article>)}</div> : <div className="dashboard-empty"><Scale size={26} /><strong>Belum ada data berat kain</strong><span>Data kota dan berat muncul setelah donasi tercatat.</span><Link href="/donate">Catat donasi <ArrowRight size={14} /></Link></div>}
    </section>
    <p className="impact-algorithm-note"><Recycle size={17} /> Ringkasan dihitung dari catatan donasi per titik kumpul, lalu dijumlahkan per kota.</p>
  </main></DonorSidebar>;
}
