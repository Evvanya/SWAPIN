'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Navigation, Recycle } from 'lucide-react';
import DonorSidebar from '@/components/DonorSidebar';
import SessionLoading from '@/components/SessionLoading';
import DistributionMap from '@/components/DistributionMap';
import { useSupabase } from '@/lib/supabase';

type Point = { id: string; name: string; address: string; city: string; point_type: string; latitude: number | null; longitude: number | null };

function hasValidCoordinates(point: Point) {
  if (point.latitude == null || point.longitude == null) return false;
  const latitude = Number(point.latitude);
  const longitude = Number(point.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function isSamePhysicalLocation(a: Point, b: Point) {
  const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const sameNameAndCity = normalize(a.name) === normalize(b.name) && normalize(a.city) === normalize(b.city);
  const sameNameAndAddress = sameNameAndCity && normalize(a.address) === normalize(b.address);
  const sameCoordinates = a.latitude != null && a.longitude != null && b.latitude != null && b.longitude != null
    && Math.abs(Number(a.latitude) - Number(b.latitude)) < 0.00001
    && Math.abs(Number(a.longitude) - Number(b.longitude)) < 0.00001;
  return sameNameAndAddress || (sameNameAndCity && sameCoordinates);
}

export default function DistributionPage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const [points, setPoints] = useState<Point[]>([]);
  const [error, setError] = useState('');
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from('drop_points').select('id,name,address,city,point_type,latitude,longitude').eq('active', true).order('city');
        if (!active) return;
        if (queryError) setError(readableMapError(queryError.message));
        setPoints((data ?? []) as Point[]);
      } catch (cause) {
        if (active) setError(readableMapError(cause instanceof Error ? cause.message : 'Gagal memuat titik distribusi.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [supabase]);

  const uniquePoints = useMemo(() => points.filter((point, index, allPoints) =>
    allPoints.findIndex(candidate => isSamePhysicalLocation(point, candidate)) === index), [points]);
  const geocodedPoints = useMemo(() => uniquePoints.filter(hasValidCoordinates), [uniquePoints]);

  function focusLocation(point: Point) {
    if (!hasValidCoordinates(point)) return;
    setSelectedPointId(point.id);
    setFocusRevision(revision => revision + 1);
  }

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="container py-20"><h1 className="text-3xl font-bold">Masuk untuk melihat jaringan distribusi</h1><Link className="btn-primary mt-4 inline-flex" href="/login">Masuk</Link></main>;

  return <DonorSidebar><main className="distribution-page">
    <header className="workspace-topbar"><div><span className="workspace-kicker">JARINGAN KOMUNITAS</span><h1>Peta distribusi</h1></div><Link href="/donate" className="button button-primary">Donasi kain <ArrowRight size={15} /></Link></header>
    {error && <p role="alert" className="form-alert error">{error}</p>}
    <section className="distribution-map-card">
      <div className="map-card-heading">
        <div><span className="workspace-kicker">PETA LOKASI SWAPIN</span><h2>{uniquePoints.length} lokasi aktif</h2><p>Peta ini membantu melihat letak titik kumpul dan mitra. Klik lokasi terdaftar untuk menyorot pin-nya.</p></div>
        <div className="map-legend"><span><i className="drop-off" />Titik kumpul</span><span><i className="tailor" />Penjahit</span><span><i className="recycler" />Daur ulang</span></div>
      </div>
      {loading ? <div className="map-empty">Memuat peta distribusi…</div> : geocodedPoints.length ? <DistributionMap points={geocodedPoints} focusPointId={selectedPointId} focusRevision={focusRevision} /> : <div className="map-empty"><span className="map-empty-icon"><MapPin size={26} /></span><strong>{uniquePoints.length === 0 ? 'Belum ada titik lokasi aktif' : 'Koordinat lokasi belum valid'}</strong><p>{uniquePoints.length === 0 ? 'Admin dapat menambahkan lokasi melalui dashboard.' : 'Lokasi terdaftar, tetapi pengelola perlu mengisi latitude dan longitude yang benar agar pin muncul.'}</p></div>}
    </section>
    <section className="distribution-points"><div className="donor-panel-heading"><div><span className="workspace-kicker">LOKASI TERDAFTAR</span><h2>Pilih lokasi untuk melihat pin</h2><p>Kartu yang dipilih akan memusatkan peta ke lokasi tersebut.</p></div><Navigation size={20} /></div>{uniquePoints.length ? <div className="distribution-point-grid">{uniquePoints.map(point => <button key={point.id} type="button" className={`distribution-point-card ${selectedPointId === point.id ? 'selected' : ''}`} onClick={() => focusLocation(point)} disabled={!hasValidCoordinates(point)} aria-pressed={selectedPointId === point.id}><span className={`distribution-point-icon type-${point.point_type === 'drop_off' ? 'drop-off' : point.point_type}`}><Recycle size={19} /></span><span className="distribution-point-copy"><strong>{point.name}</strong><small className="distribution-point-type">{point.point_type === 'tailor' ? 'Penjahit mitra' : point.point_type === 'recycler' ? 'Daur ulang' : 'Titik kumpul'}</small><small>{point.address}, {point.city}</small>{hasValidCoordinates(point) ? <small>{Number(point.latitude).toFixed(4)}, {Number(point.longitude).toFixed(4)}</small> : <small>Belum ada koordinat peta</small>}</span><MapPin size={17} className="distribution-point-action" /></button>)}</div> : <p className="distribution-inline-empty">Belum ada lokasi. Admin dapat menambahkannya melalui dashboard.</p>}</section>
    <Link href="/impact" className="distribution-impact-link"><span><Recycle size={21} /></span><div><strong>Lihat rekap dampak kain</strong><small>Berat kain yang terkumpul di setiap kota</small></div><ArrowRight size={17} /></Link>
  </main></DonorSidebar>;
}

function readableMapError(message: string) {
  if (/permission denied/i.test(message)) return 'Supabase belum memberi izin membaca titik distribusi. Jalankan ulang supabase/donation-workflow-upgrade.sql di SQL Editor.';
  if (/column .* does not exist|schema cache/i.test(message)) return 'Kolom koordinat belum tersedia. Jalankan supabase/donation-workflow-upgrade.sql di SQL Editor.';
  return message;
}
