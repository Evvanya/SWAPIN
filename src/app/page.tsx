'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, Leaf, Newspaper, Recycle, Search, Shirt, Sparkles, Settings } from 'lucide-react';
import { usePreferences } from '@/components/PreferencesProvider';
import HomeCommunityClothes from '@/components/HomeCommunityClothes';

const newsItems = [
  {
    dateTime: '2026-11-18', date: { id: '18 November 2026', en: '18 November 2026' },
    category: { id: 'Pakaian pakai ulang', en: 'Clothing reuse' }, source: 'ANTARA News',
    title: { id: 'Pakaian bekas dilirik sebagai pilihan fesyen yang lebih bijak', en: 'Secondhand clothing gains attention as a mindful fashion choice' },
    summary: { id: 'ANTARA membahas penggunaan ulang dan donasi pakaian layak pakai. Dalam kegiatan Langkah Membumi Market 2026, terkumpul 898 potong pakaian untuk dimanfaatkan kembali.', en: 'ANTARA covers clothing reuse and donating wearable items. At Langkah Membumi Market 2026, 898 garments were collected for reuse.' },
    href: 'https://www.antaranews.com/berita/5862259/pakaian-bekas-dilirik-sebagai-pilihan-konsumsi-fesyen-yang-lebih-bijak',
    image: 'https://cdn.antaranews.com/cache/1200x800/2026/11/18/WhatsApp-Image-2026-11-18-at-14.31.11.jpeg',
    imageAlt: { id: 'Luna Maya berbicara tentang pilihan konsumsi fesyen yang lebih bijak di Langkah Membumi Market 2026', en: 'Luna Maya speaking about mindful fashion choices at Langkah Membumi Market 2026' }, tone: 'sage',
  },
  {
    dateTime: '2026-06-26', date: { id: '26 Juni 2026', en: '26 June 2026' },
    category: { id: 'Aksi penggunaan ulang', en: 'Reuse in action' }, source: 'ANTARA News',
    title: { id: 'PLN EPI mengumpulkan pakaian bekas untuk dikelola kembali', en: 'PLN EPI collects used clothing for responsible reuse' },
    summary: { id: 'Kolaborasi pengumpulan pakaian memperpanjang siklus produk tekstil. ANTARA melaporkan 182,95 kg pakaian terkumpul hingga Mei 2026.', en: 'A clothing collection partnership is extending textile product life. ANTARA reported 182.95 kg collected through May 2026.' },
    href: 'https://www.antaranews.com/berita/5623943/pln-epi-kelola-sampah-terpilah-dan-daur-ulang-tekstil',
    image: 'https://cdn.antaranews.com/cache/1200x800/2026/06/26/1000374639.jpg',
    imageAlt: { id: 'Pengelolaan sampah terpadu di lingkungan kerja PT PLN EPI', en: 'Integrated waste management at PT PLN EPI workplace' }, tone: 'clay',
  },
  {
    dateTime: '2025-12-05', date: { id: '5 Desember 2025', en: '5 December 2025' },
    category: { id: 'Desain sirkular', en: 'Circular design' }, source: 'Kementerian Ekonomi Kreatif',
    title: { id: 'Program SIKLUS mengolah seragam tak terpakai menjadi produk baru', en: 'SIKLUS turns unused uniforms into new products' },
    summary: { id: 'Inisiatif bersama Pable mengolah seragam kantor menjadi benang dan kain baru, menunjukkan salah satu cara memberi bahan tekstil kesempatan kedua.', en: 'The initiative with Pable transforms office uniforms into new yarn and fabric, showing one way to give textiles a second life.' },
    href: 'https://ekraf.go.id/news/kementerian-ekonomi-kreatif-luncurkan-siklus-dorong-fesyen-sirkular-dari-limbah-seragam-kantor',
    image: 'https://storage.googleapis.com/ekraf-web-prd-bucket-01/landing_page/post_thumbnail_seo/01KBPR1K6QYRFFWH8W4M57R0CC.webp',
    imageAlt: { id: 'Peluncuran program SIKLUS Kementerian Ekonomi Kreatif untuk fesyen sirkular', en: 'SIKLUS program launch by the Ministry of Creative Economy for circular fashion' }, tone: 'blue',
  },
];

export default function LandingPage() {
  const { t, language } = usePreferences();
  const heroTitle = t('heroTitle').split('|');
  const howTitle = t('goodCircle').split('|');
  return (
    <main className="site-shell">
      <nav className="site-nav">
        <div className="site-nav-inner">
          <Link href="/" className="brand-lockup" aria-label="SWAPIN home">
            <span className="brand-symbol"><Recycle size={24} strokeWidth={2.8} /></span>
            <span>SWAPIN</span>
          </Link>
          <div className="desktop-nav-links">
            <a href="#jelajah">{t('explore')}</a><a href="#cara-kerja">{t('navHow')}</a><a href="#berita">{t('news')}</a>
          </div>
          <div className="nav-actions"><Link href="/settings" className="nav-login" aria-label={t('settings')} title={t('settings')}><Settings size={18} /></Link><Link href="/login" className="nav-login">{t('login')}</Link><Link href="/register" className="button button-primary nav-join">{t('join')} <ArrowRight size={16} /></Link></div>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><Leaf size={15} /> {t('heroEyebrow')}</div>
          <h1>{heroTitle[0]}<br /><span>{heroTitle[1]}</span></h1>
          <p className="hero-description">{t('heroDescription')}</p>
          <div className="hero-actions"><Link href="/explore" className="button button-primary">{t('startExploring')} <ArrowRight size={17} /></Link><Link href="/register" className="button button-outline">{t('startSharing')}</Link></div>
          <div className="community-proof"><div className="avatar-stack"><span>R</span><span>A</span><span>S</span><span>+</span></div><p><strong>{t('smallAction')}</strong><br />{t('communityText')}</p></div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-art-card"><Image src="/fabric-hero.svg" alt="Tumpukan kain hijau dan terracotta dengan tanaman" fill priority className="hero-art" /></div>
          <div className="floating-note note-top"><span className="note-icon"><Recycle size={17} /></span><span><strong>{t('usedAgain')}</strong><small>{t('lessWaste')}</small></span></div>
          <div className="floating-note note-bottom"><span className="note-spark">✳</span><span><strong>{t('everyFabric')}</strong><small>{t('fromWardrobe')}</small></span></div>
          <div className="art-sticker">SECOND<br />LIFE<br /><span>✿</span></div>
        </div>
        <div className="hero-scroll" aria-hidden="true"><span /> {t('scrollExplore')}</div>
      </section>

      <HomeCommunityClothes />

      <section className="news-section" id="berita">
        <div className="section-heading news-section-heading"><div><span className="eyebrow">{t('newsEyebrow')}</span><h2>{t('newsTitle')}</h2><p>{t('newsDescription')}</p></div></div>
        <div className="news-grid">{newsItems.map(({ dateTime, date, category, source, title, summary, href, image, imageAlt, tone }) => <article className="news-card" key={href}>
          <div className={`news-card-art news-tone-${tone}`}><Image src={image} alt={imageAlt[language]} fill unoptimized sizes="(max-width: 800px) 36vw, 33vw" className="news-card-photo" /><span className="news-card-category">{category[language]}</span></div>
          <div className="news-card-body"><div className="news-card-meta"><time dateTime={dateTime}>{date[language]}</time><span>{source}</span></div><h3>{title[language]}</h3><p>{summary[language]}</p><a href={href} target="_blank" rel="noreferrer">{t('readNews')} <ArrowRight size={15} /></a></div>
        </article>)}</div>
      </section>

      <section className="steps-section" id="cara-kerja"><div className="steps-intro"><span className="eyebrow">{t('easyStart')}</span><h2>{howTitle[0]}<br />{howTitle[1]}</h2><p>{t('stepsIntro')}</p></div><div className="steps-list"><article><span className="step-number">01</span><div><Shirt size={22} /><h3>{t('chooseFabric')}</h3><p>{t('chooseFabricText')}</p></div></article><article><span className="step-number">02</span><div><Search size={22} /><h3>{t('newStory')}</h3><p>{t('newStoryText')}</p></div></article><article><span className="step-number">03</span><div><Sparkles size={22} /><h3>{t('swapOrDonate')}</h3><p>{t('swapOrDonateText')}</p></div></article></div></section>

      <section className="closing-cta"><div className="cta-flower">✿</div><span className="eyebrow">{t('startAtHome')}</span><h2>{t('oneFabric')}</h2><p>{t('closingText')}</p><div className="hero-actions"><Link href="/explore" className="button button-primary">{t('startExploring')} <ArrowRight size={16} /></Link><Link href="/register" className="button button-outline">{t('createAccount')}</Link></div><span className="cta-check"><Check size={14} /> {t('freeToJoin')}</span></section>

      <footer className="site-footer"><Link href="/" className="brand-lockup"><span className="brand-symbol"><Recycle size={20} /></span><span>SWAPIN</span></Link><p>{t('newOpportunities')} <span>© 2026 SWAPIN</span></p><div><Link href="/explore">{t('explore')}</Link><Link href="/login">{t('login')}</Link><Link href="/settings">{t('settings')}</Link></div></footer>
      <div className="mobile-bottom-bar"><Link href="/" className="selected"><span>⌂</span>{t('home')}</Link><Link href="/explore"><span>⌕</span>{t('explore')}</Link><Link href="/swap-requests"><span>◷</span>{t('activity')}</Link><Link href="/profile"><span>♙</span>{t('profile')}</Link><Link href="/settings"><span><Settings size={17} /></span>{t('settings')}</Link></div>
    </main>
  );
}
