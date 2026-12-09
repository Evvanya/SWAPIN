'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Bell, ChevronDown, Leaf, Search, SlidersHorizontal, Settings } from 'lucide-react';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';
import { usePreferences } from '@/components/PreferencesProvider';
import { buildClothingCategoryTree, categoryLeafValues, CLOTHING_CATEGORY_ROOT } from '@/data-structures/clothing-categories';

type Item = { id: string; user_id: string; name: string; description: string; category: string; size: string | null; image_url: string | null };

const materialGuides = [
  { id: 'katun', keywords: ['katun', 'cotton'], name: { id: 'Katun', en: 'Cotton' }, description: { id: 'Ringan dan nyaman dipakai', en: 'Light and comfortable to wear' }, image: 'https://images.unsplash.com/photo-1624516268152-1e48624026ed?auto=format&fit=crop&w=900&q=80', alt: { id: 'Sampel tekstil warna-warni untuk referensi memilih bahan', en: 'Colorful textile swatches for fabric selection' }, photo: 'https://unsplash.com/s/photos/cotton-fabric' },
  { id: 'denim', keywords: ['denim', 'jeans'], name: { id: 'Denim', en: 'Denim' }, description: { id: 'Kuat dan tahan lama', en: 'Strong and long-lasting' }, image: 'https://images.unsplash.com/photo-1673173044936-859ca230c88f?auto=format&fit=crop&w=900&q=80', alt: { id: 'Tekstur tenun kain denim biru', en: 'Blue denim fabric weave' }, photo: 'https://unsplash.com/photos/a-close-up-view-of-a-blue-jeans-fabric-dRglkP3Vu1E' },
  { id: 'batik', keywords: ['batik'], name: { id: 'Batik', en: 'Batik' }, description: { id: 'Motif khas dengan banyak cerita', en: 'Distinctive patterns with stories' }, image: 'https://images.unsplash.com/photo-1762111067847-4d5bb602354e?auto=format&fit=crop&w=900&q=80', alt: { id: 'Kain batik tradisional bermotif geometris', en: 'Traditional Indonesian batik with geometric pattern' }, photo: 'https://unsplash.com/id/foto/kain-batik-tradisional-dengan-pola-geometris-berulang-m7wmQD3FbO4' },
  { id: 'linen', keywords: ['linen'], name: { id: 'Linen', en: 'Linen' }, description: { id: 'Tekstur serat alami', en: 'Natural fiber texture' }, image: 'https://images.unsplash.com/photo-1634665810235-011d663754e7?auto=format&fit=crop&w=900&q=80', alt: { id: 'Tekstur dan lipatan kain linen berwarna netral', en: 'Neutral linen texture and folds' }, photo: 'https://unsplash.com/photos/a-close-up-of-a-bed-with-a-white-sheet-2NDtPNiLcD0' },
];

function referenceImageFor(item: Item) {
  const searchable = `${item.name} ${item.category} ${item.description}`.toLowerCase();
  return materialGuides.find(guide => guide.keywords.some(keyword => searchable.includes(keyword)))?.image ?? materialGuides[0].image;
}

export default function ExplorePage() {
  const { user, supabase } = useSupabase();
  const { t, language } = usePreferences();
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [requestingId, setRequestingId] = useState('');
  const [category, setCategory] = useState(CLOTHING_CATEGORY_ROOT);
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [traversalOrder, setTraversalOrder] = useState<'bfs' | 'dfs'>('bfs');

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setError(t('catalogError'));
      setLoading(false);
      return;
    }
    let active = true;
    void (async () => {
      try {
        const { data, error: queryError } = await supabase.from('clothing_items').select('id,user_id,name,description,category,size,image_url').eq('availability', true).order('created_at', { ascending: false });
        if (!active) return;
        if (queryError) setError(t('catalogLoadError'));
        setItems(data ?? []);
      } catch {
        if (active) setError(t('catalogLoadError'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [supabase]);

  async function requestSwap(item: Item) {
    if (!user) {
      window.location.href = '/login?redirect=%2Fexplore';
      return;
    }
    if (user.id === item.user_id) { setError(t('ownFabricError')); return; }
    setRequestingId(item.id); setError(''); setNotice('');
    try {
      const { error: insertError } = await supabase.from('swap_requests').insert({ requester_id: user.id, requested_id: item.user_id, clothing_item_id: item.id, message });
      if (insertError) setError(insertError.message); else { setNotice(t('swapSent')); setMessage(''); }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Permintaan tukar gagal dikirim. Coba lagi.');
    } finally {
      setRequestingId('');
    }
  }

  const categoryTree = useMemo(() => buildClothingCategoryTree(items.map(item => item.category)), [items]);
  const filters = useMemo(() => {
    const values = traversalOrder === 'bfs' ? categoryTree.bfsTraversal() : categoryTree.dfsTraversal();
    return values.filter(value => value !== CLOTHING_CATEGORY_ROOT);
  }, [categoryTree, traversalOrder]);
  const selectedCategories = useMemo(() => new Set(categoryLeafValues(categoryTree, category)), [categoryTree, category]);
  const selectedGuide = materialGuides.find(guide => guide.id === selectedMaterial);
  const visible = useMemo(() => items.filter(item => {
    const searchable = `${item.name} ${item.description} ${item.category}`.toLowerCase();
    const matchesCategory = category === CLOTHING_CATEGORY_ROOT || selectedCategories.has(item.category.trim());
    const matchesSearch = !search.trim() || searchable.includes(search.trim().toLowerCase());
    const matchesMaterial = !selectedGuide || selectedGuide.keywords.some(keyword => searchable.includes(keyword));
    return matchesCategory && matchesSearch && matchesMaterial;
  }), [items, category, selectedCategories, search, selectedGuide]);

  return <main className="explore-page">
    <header className="explore-topbar"><Link href="/" className="brand-lockup"><span className="brand-symbol">✿</span><span>SWAPIN</span></Link><span className="explore-top-actions"><span className="eco-chip"><Leaf size={13} /> {t('reuseMatters')}</span><Link href="/settings" aria-label={t('settings')} title={t('settings')} className="icon-button"><Settings size={18} /></Link><Link href={user ? '/swap-requests' : '/login'} aria-label={t('activity')} className="icon-button"><Bell size={19} /></Link></span></header>
    <section className="explore-intro"><div><span className="eyebrow">{t('catalogue')}</span><h1>{t('findFabricStory').split('|')[0]}<br /><em>{t('findFabricStory').split('|')[1]}</em></h1><p>{t('goodPieces')}</p></div><div className="explore-count"><strong>{items.length.toString().padStart(2, '0')}</strong><span>{t('fabricAvailable')}<br />{t('community')}</span></div></section>
    <label className="catalog-search"><Search size={18} /><input aria-label={t('searchFabricLabel')} value={search} onChange={e => { setSearch(e.target.value); setSelectedMaterial(''); }} placeholder={t('searchFabric')} /><SlidersHorizontal size={17} aria-hidden="true" /></label>
    <div className="catalog-filters" role="tablist" aria-label={t('fabricCategory')}><button type="button" role="tab" aria-selected={category === CLOTHING_CATEGORY_ROOT} className={category === CLOTHING_CATEGORY_ROOT ? 'active' : ''} onClick={() => { setCategory(CLOTHING_CATEGORY_ROOT); setSelectedMaterial(''); }}><SlidersHorizontal size={13} /> {t('allFabric')}<ChevronDown size={12} /></button>{filters.map(filter => <button key={filter} type="button" role="tab" aria-selected={category === filter} className={category === filter ? 'active' : ''} onClick={() => setCategory(filter)}>{filter}<ChevronDown size={12} /></button>)}<button type="button" className="catalog-traversal-toggle" onClick={() => setTraversalOrder(value => value === 'bfs' ? 'dfs' : 'bfs')} aria-label="Ganti urutan traversal kategori">Urutan {traversalOrder.toUpperCase()}</button></div>
    <section className="fabric-guide-section" aria-labelledby="fabric-guide-title">
      <div className="fabric-guide-heading"><h2 id="fabric-guide-title">{language === 'id' ? 'Kenali jenis kain' : 'Explore fabric types'}</h2><p>{language === 'id' ? 'Pilih bahan untuk mencari unggahan komunitas. Foto ini hanya referensi bahan, bukan barang yang tersedia.' : 'Choose a material to find community listings. These are reference photos, not available items.'}</p></div>
      <div className="fabric-guide-grid">{materialGuides.map(guide => <div className="fabric-guide-card" key={guide.id}>
        <button type="button" className={`fabric-guide-select${selectedMaterial === guide.id ? ' selected' : ''}`} aria-pressed={selectedMaterial === guide.id} onClick={() => { setCategory(CLOTHING_CATEGORY_ROOT); setSearch(''); setSelectedMaterial(current => current === guide.id ? '' : guide.id); }}>
          <span className="fabric-guide-image"><Image src={guide.image} alt={guide.alt[language]} fill unoptimized sizes="(max-width: 700px) 45vw, 260px" /></span>
          <span className="fabric-guide-copy"><strong>{guide.name[language]}</strong><small>{guide.description[language]}</small></span>
        </button>
        <a className="fabric-guide-credit" href={guide.photo} target="_blank" rel="noreferrer">{language === 'id' ? 'Foto referensi · Unsplash' : 'Reference photo · Unsplash'}</a>
      </div>)}</div>
    </section>
    {error && <p role="alert" className="catalog-message">{error}</p>}
    {notice && <p role="status" className="catalog-message">{notice}</p>}
    <label className="catalog-request-note">{t('requestMessage')}<input value={message} onChange={event => setMessage(event.target.value)} placeholder={t('messagePlaceholder')} /></label>
    <section className="catalog-grid" aria-label="Katalog kain">
      {loading ? <div className="catalog-empty"><Leaf size={22} /><h2>Memuat katalog…</h2></div> : visible.length === 0 ? <div className="catalog-empty"><Leaf size={22} /><h2>{t('noFabric')}</h2><p>{search ? t('trySearch') : t('emptyCatalog')}</p><Link href="/register" className="text-link">{t('shareFirst')} <span>→</span></Link></div> : visible.map((item, index) => <article key={item.id} className="fabric-card">
        <div className={`fabric-image fabric-image-${index % 4}`}>
          {item.image_url ? <Image src={item.image_url} alt={item.name} fill unoptimized sizes="(max-width: 700px) 46vw, 300px" /> : <Image src={referenceImageFor(item)} alt={language === 'id' ? `Foto referensi bahan untuk ${item.name}` : `Reference material photo for ${item.name}`} fill unoptimized sizes="(max-width: 700px) 46vw, 300px" />}
          {!item.image_url && <span className="fabric-reference-badge">{language === 'id' ? 'Foto referensi' : 'Reference photo'}</span>}
          <span className="fabric-badge">{t('swap')}</span>
        </div>
        <div className="fabric-card-body"><div className="fabric-meta"><span>{item.category}</span><span className="dot-separator">·</span><span>{t('conditionGood')}</span></div><h2>{item.name}</h2><div className="fabric-card-bottom"><span>{item.size || t('chosenFabric')} <span className="dot-separator">·</span> {t('community')}</span><button type="button" disabled={requestingId !== ''} onClick={() => requestSwap(item)}>{requestingId === item.id ? 'Mengirim…' : t('requestSwap')} <span>↗</span></button></div></div>
      </article>)}
    </section>
    {visible.length > 0 && <div className="catalog-load-more">{t('showingItems', { shown: visible.length, total: items.length })}</div>}
    <div className="catalog-note"><Leaf size={16} /><p>{t('textileImpact')}</p><Link href="/#dampak">{t('aboutImpact')} <span>→</span></Link></div>
  </main>;
}
