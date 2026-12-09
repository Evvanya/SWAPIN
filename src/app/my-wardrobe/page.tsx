'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSupabase } from '@/lib/supabase';
import SessionLoading from '@/components/SessionLoading';
import { usePreferences } from '@/components/PreferencesProvider';
import { Stack } from '@/data-structures/stack';

type Item = { id: string; user_id: string; name: string; description: string; category: string; size: string | null; color: string | null; condition: string | null; image_url: string | null; availability: boolean; created_at: string };
type UndoAction =
  | { type: 'add'; item: Item; storagePath: string }
  | { type: 'edit'; item: Item; previousItem: Item }
  | { type: 'availability'; item: Item; previousAvailability: boolean }
  | { type: 'delete'; item: Item; storagePath: string | null; imageBackup: Blob | null };

export default function MyWardrobePage() {
  const { user, supabase, loading: authLoading } = useSupabase();
  const { t, language } = usePreferences();
  const [profileRole, setProfileRole] = useState('user');
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [size, setSize] = useState('');
  const [condition, setCondition] = useState('Good');
  const [image, setImage] = useState<File | null>(null);
  const [showInExplore, setShowInExplore] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const undoStack = useRef(new Stack<UndoAction>(50));
  const [undoVersion, setUndoVersion] = useState(0);
  const [undoBusy, setUndoBusy] = useState(false);

  useEffect(() => {
    undoStack.current.clear();
    setUndoVersion(version => version + 1);
  }, [user?.id]);

  useEffect(() => {
    if (!image) { setImagePreview(''); return; }
    const previewUrl = URL.createObjectURL(image);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [image]);

  async function loadItems() {
    if (!user) return;
    const [profile, wardrobe] = await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
      supabase.from('clothing_items').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    if (profile.data?.role) setProfileRole(profile.data.role);
    const { data, error: queryError } = wardrobe;
    if (queryError) setError(queryError.message); else setItems(data ?? []);
  }
  useEffect(() => { void loadItems(); }, [user]);

  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || (!image && !editingItem)) { setError(language === 'en' ? 'Sign in and choose a photo first.' : 'Masuk dan pilih foto terlebih dahulu.'); return; }
    if (image && (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024)) {
      setError(language === 'en' ? 'Choose a JPG, PNG, or WebP photo up to 5 MB.' : 'Pilih foto JPG, PNG, atau WebP maksimal 5 MB.');
      return;
    }
    setSaving(true); setError('');
    if (editingItem) {
      try {
        const { data, error: updateError } = await supabase.from('clothing_items').update({
          name: name.trim(), description: description.trim(), category: category.trim(),
          size: size.trim() || null, condition, availability: showInExplore,
        }).eq('id', editingItem.id).eq('user_id', user.id).select('*').maybeSingle();
        if (updateError || !data) throw new Error(updateError?.message || 'Kain tidak ditemukan atau tidak dapat diperbarui.');
        undoStack.current.push({ type: 'edit', item: data as Item, previousItem: editingItem });
        setUndoVersion(version => version + 1);
        resetForm();
        setNotice(showInExplore ? 'Perubahan tersimpan. Kain tampil di Jelajah.' : 'Perubahan tersimpan. Kain tetap tersimpan pribadi.');
        await loadItems();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Perubahan kain gagal disimpan.');
      } finally { setSaving(false); }
      return;
    }
    if (!image) { setSaving(false); return; }
    const path = `clothes/${user.id}/${crypto.randomUUID()}-${image.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
    try {
      const { error: uploadError } = await supabase.storage.from('clothing-images').upload(path, image, { upsert: false });
      if (uploadError) { setError(uploadError.message); return; }
      const { data: { publicUrl } } = supabase.storage.from('clothing-images').getPublicUrl(path);
      const { data: inserted, error: insertError } = await supabase.from('clothing_items').insert({ user_id: user.id, name: name.trim(), description: description.trim(), category: category.trim(), size: size.trim() || null, condition, image_url: publicUrl, availability: showInExplore }).select('*').single();
      if (insertError || !inserted) { setError(insertError?.message || 'Kain belum berhasil dicatat.'); await supabase.storage.from('clothing-images').remove([path]); }
      else {
        undoStack.current.push({ type: 'add', item: inserted as Item, storagePath: path });
        setUndoVersion(version => version + 1);
        resetForm();
        setNotice(isPartner
          ? (showInExplore ? 'Hasil olahan dibagikan ke komunitas.' : 'Hasil olahan tersimpan pribadi.')
          : (showInExplore ? 'Pakaian dibagikan ke komunitas.' : 'Pakaian tersimpan pribadi di Lemari saya.'));
        await loadItems();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kain gagal disimpan. Periksa koneksi lalu coba lagi.');
      await supabase.storage.from('clothing-images').remove([path]);
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setEditingItem(null); setName(''); setCategory(''); setDescription(''); setSize(''); setImage(null); setCondition('Good'); setShowInExplore(false);
  }

  function beginEdit(item: Item) {
    setEditingItem(item); setName(item.name); setCategory(item.category); setDescription(item.description || '');
    setSize(item.size || ''); setCondition(item.condition || 'Good'); setImage(null); setShowInExplore(item.availability); setError(''); setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function changeAvailability(item: Item) {
    setBusyId(item.id); setError('');
    try {
      const { data, error: updateError } = await supabase.from('clothing_items').update({ availability: !item.availability }).eq('id', item.id).eq('user_id', user?.id).select('id').maybeSingle();
      if (updateError) setError(updateError.message); else if (!data) setError('Kain tidak ditemukan atau perubahan tidak diizinkan.'); else {
        undoStack.current.push({ type: 'availability', item, previousAvailability: item.availability });
        setUndoVersion(version => version + 1);
        setNotice(item.availability ? 'Kain disembunyikan dari Jelajah.' : 'Kain sekarang tampil di Jelajah.');
        await loadItems();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Status kain gagal diperbarui.');
    } finally { setBusyId(''); }
  }

  async function deleteItem(item: Item) {
    if (!user || !window.confirm(language === 'en' ? `Delete “${item.name}” from your wardrobe?` : `Hapus “${item.name}” dari lemarimu?`)) return;
    setBusyId(item.id); setError('');
    try {
      const marker = '/storage/v1/object/public/clothing-images/';
      const imageIndex = item.image_url?.indexOf(marker) ?? -1;
      const storagePath = imageIndex >= 0 ? decodeURIComponent(item.image_url!.slice(imageIndex + marker.length).split('?')[0]) : null;
      let imageBackup: Blob | null = null;
      if (storagePath) {
        const { data: imageFile, error: downloadError } = await supabase.storage.from('clothing-images').download(storagePath);
        if (downloadError || !imageFile) { setError(downloadError?.message || 'Foto tidak dapat disimpan untuk Undo; kain belum dihapus.'); return; }
        imageBackup = imageFile;
      }
      const { data, error: deleteError } = await supabase.from('clothing_items').delete().eq('id', item.id).eq('user_id', user.id).select('id').maybeSingle();
      if (deleteError || !data) { setError(deleteError?.message || 'Kain tidak ditemukan atau tidak dapat dihapus.'); return; }
      undoStack.current.push({ type: 'delete', item, storagePath, imageBackup });
      setUndoVersion(version => version + 1);
      if (storagePath) {
        const { error: storageError } = await supabase.storage.from('clothing-images').remove([storagePath]);
        if (storageError) setError(`Kain terhapus, tetapi foto lama belum dibersihkan: ${storageError.message}`);
      }
      setItems(current => current.filter(row => row.id !== item.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Kain gagal dihapus. Coba lagi.');
    } finally { setBusyId(''); }
  }

  async function undoLastChange() {
    const action = undoStack.current.peek();
    if (!user || !action || undoBusy) return;
    setUndoBusy(true); setError('');
    try {
      if (action.type === 'availability') {
        const { data, error: updateError } = await supabase.from('clothing_items').update({ availability: action.previousAvailability }).eq('id', action.item.id).eq('user_id', user.id).select('id').maybeSingle();
        if (updateError || !data) throw new Error(updateError?.message || 'Kain tidak ditemukan; perubahan belum dapat dipulihkan.');
      } else if (action.type === 'add') {
        const { error: deleteError } = await supabase.from('clothing_items').delete().eq('id', action.item.id).eq('user_id', user.id);
        if (deleteError) throw deleteError;
        const { error: imageError } = await supabase.storage.from('clothing-images').remove([action.storagePath]);
        if (imageError) throw imageError;
      } else if (action.type === 'edit') {
        const { data, error: updateError } = await supabase.from('clothing_items').update({
          name: action.previousItem.name, description: action.previousItem.description,
          category: action.previousItem.category, size: action.previousItem.size,
          condition: action.previousItem.condition, availability: action.previousItem.availability,
        }).eq('id', action.item.id).eq('user_id', user.id).select('id').maybeSingle();
        if (updateError || !data) throw new Error(updateError?.message || 'Kain tidak dapat dikembalikan ke data sebelumnya.');
      } else {
        if (action.storagePath && action.imageBackup) {
          const { error: uploadError } = await supabase.storage.from('clothing-images').upload(action.storagePath, action.imageBackup, { upsert: true, contentType: action.imageBackup.type || 'image/jpeg' });
          if (uploadError) throw uploadError;
        }
        const { error: insertError } = await supabase.from('clothing_items').insert(action.item);
        if (insertError) {
          if (action.storagePath) await supabase.storage.from('clothing-images').remove([action.storagePath]);
          throw insertError;
        }
      }
      undoStack.current.pop();
      setUndoVersion(version => version + 1);
      await loadItems();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Perubahan terakhir belum dapat dibatalkan.');
    } finally { setUndoBusy(false); }
  }

  const lastAction = undoStack.current.peek();
  const isPartner = profileRole === 'partner';

  if (authLoading) return <SessionLoading />;
  if (!user) return <main className="wardrobe-page"><h1>{t('signInRequired')}</h1><Link className="button button-primary" href="/login">{t('login')}</Link></main>;
  const visibleCount = items.filter(item => item.availability).length;
  return <main className="wardrobe-page">
    <Link href="/dashboard" className="workspace-back">← Kembali ke dashboard</Link>
    <header className="wardrobe-header"><div><span className="workspace-kicker">{isPartner ? 'KARYA KREATOR' : 'PAKAIAN MILIKMU'}</span><h1>{isPartner ? 'Hasil olahan saya' : 'Lemari saya'}</h1><p>{isPartner ? 'Catat hasil jahit atau olahan kain, lalu bagikan ke komunitas.' : 'Simpan pakaian dan bagikan yang ingin ditukar.'}</p></div><Link href="/explore" className="button button-secondary">Lihat Jelajah <span aria-hidden="true">↗</span></Link></header>

    <div className="wardrobe-summary"><div><strong>{items.length}</strong><span>{isPartner ? 'hasil olahan' : 'di lemari'}</span></div><div><strong>{visibleCount}</strong><span>dibagikan</span></div><p>Yang dibagikan tampil di beranda dan Jelajah.</p></div>
    {notice && <p role="status" className="form-alert success">{notice}</p>}
    {error && <p role="alert" className="form-alert error">{error}</p>}

    {lastAction && <div data-undo-version={undoVersion} className="wardrobe-undo"><span>Perubahan terakhir: <strong>{lastAction.type === 'add' ? `tambah ${lastAction.item.name}` : lastAction.type === 'delete' ? `hapus ${lastAction.item.name}` : lastAction.type === 'edit' ? `ubah ${lastAction.item.name}` : `ubah ketersediaan ${lastAction.item.name}`}</strong></span><button type="button" disabled={undoBusy} onClick={undoLastChange}>{undoBusy ? 'Memulihkan…' : 'Urungkan'}</button></div>}

    <section className="wardrobe-form-panel" aria-labelledby="wardrobe-form-title">
      <div className="wardrobe-section-heading"><div><span className="workspace-kicker">{editingItem ? 'PERBARUI DATA' : 'MULAI DARI SINI'}</span><h2 id="wardrobe-form-title">{editingItem ? (isPartner ? 'Edit hasil olahan' : 'Edit pakaian') : (isPartner ? 'Tambah hasil olahan' : 'Tambah pakaian')}</h2></div></div>
      <form onSubmit={addItem} className="wardrobe-form">
        <div className="wardrobe-form-grid">
          <label className="wardrobe-field"><span>Nama pakaian</span><input required value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Kemeja biru" /></label>
          <label className="wardrobe-field"><span>Kategori</span><input required value={category} onChange={e => setCategory(e.target.value)} placeholder="Contoh: Atasan" /></label>
          <label className="wardrobe-field"><span>Ukuran <small>(opsional)</small></span><input value={size} onChange={e => setSize(e.target.value)} placeholder="Contoh: M" /></label>
          <label className="wardrobe-field"><span>Kondisi</span><select value={condition} onChange={e => setCondition(e.target.value)}><option value="New">Baru</option><option value="Like new">Seperti baru</option><option value="Good">Baik</option><option value="Fair">Cukup</option></select></label>
          <label className="wardrobe-field wardrobe-field-full"><span>Deskripsi <small>(opsional)</small></span><textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Ceritakan bahan, warna, atau detail penting" /></label>
        </div>
        <label className="wardrobe-share-option"><input type="checkbox" checked={showInExplore} onChange={e => setShowInExplore(e.target.checked)} /><span><strong>Tampilkan di beranda dan Jelajah</strong><small>Foto dan detail {isPartner ? 'karya' : 'pakaian'} dapat dilihat pengguna lain.</small></span></label>
        <div className="wardrobe-photo-row">
          <label className="wardrobe-field wardrobe-photo-field"><span>Foto pakaian {editingItem ? <small>(opsional, kosongkan untuk memakai foto lama)</small> : <small>(wajib)</small>}</span><input required={!editingItem} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImage(e.target.files?.[0] ?? null)} /><small>JPG, PNG, atau WebP · maksimal 5 MB</small></label>
          {(imagePreview || (!image && editingItem?.image_url)) && <div className="wardrobe-photo-preview"><Image src={imagePreview || editingItem!.image_url!} alt="Pratinjau pakaian" width={160} height={120} unoptimized /></div>}
        </div>
        <div className="wardrobe-form-actions"><button disabled={saving}>{saving ? 'Menyimpan…' : editingItem ? 'Simpan perubahan' : isPartner ? 'Simpan hasil olahan' : 'Tambah ke lemari'}</button>{editingItem && <button type="button" disabled={saving} onClick={resetForm}>Batal edit</button>}</div>
      </form>
    </section>

    <section className="wardrobe-items-section" aria-labelledby="wardrobe-items-title">
      <div className="wardrobe-section-heading"><div><span className="workspace-kicker">{isPartner ? 'KARYA YANG TERCATAT' : 'KOLEKSI PRIBADIMU'}</span><h2 id="wardrobe-items-title">{isPartner ? 'Hasil olahan' : 'Pakaian di lemari'}</h2></div><span className="wardrobe-item-count">{items.length} item</span></div>
      {items.length === 0 ? <div className="wardrobe-empty"><span aria-hidden="true">♻</span><strong>{isPartner ? 'Belum ada hasil olahan' : 'Lemari masih kosong'}</strong><p>{isPartner ? 'Catat pakaian yang sudah kamu jahit atau olah.' : 'Tambahkan pakaian. Kamu bisa menyimpannya pribadi atau membagikannya.'}</p></div> : <div className="wardrobe-grid">{items.map(item => <article key={item.id} className="wardrobe-item-card">
        <div className="wardrobe-item-image">{item.image_url ? <Image src={item.image_url} alt={item.name} fill unoptimized sizes="(max-width: 700px) 90vw, 320px" /> : <span>Belum ada foto</span>}<span className={item.availability ? 'wardrobe-visibility public' : 'wardrobe-visibility private'}>{item.availability ? 'Tampil di Jelajah' : 'Pribadi'}</span></div>
        <div className="wardrobe-item-copy"><div className="wardrobe-item-meta"><span>{item.category}</span>{item.size && <span>Ukuran {item.size}</span>}</div><h3>{item.name}</h3><p>{item.description || 'Tidak ada deskripsi.'}</p><small>Kondisi: {item.condition === 'New' ? 'Baru' : item.condition === 'Like new' ? 'Seperti baru' : item.condition === 'Fair' ? 'Cukup' : 'Baik'}</small>
          <div className="wardrobe-item-actions"><button type="button" disabled={busyId === item.id} onClick={() => beginEdit(item)}>Edit</button><button type="button" disabled={busyId === item.id} onClick={() => changeAvailability(item)}>{busyId === item.id ? 'Menyimpan…' : item.availability ? 'Sembunyikan' : 'Bagikan ke Jelajah'}</button><button type="button" disabled={busyId === item.id} onClick={() => deleteItem(item)}>Hapus</button></div>
        </div>
      </article>)}</div>}
    </section>
  </main>;
}
