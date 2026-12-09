'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Shirt } from 'lucide-react';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';
import { usePreferences } from '@/components/PreferencesProvider';

type CommunityClothing = {
  id: string;
  name: string;
  category: string;
  condition: string | null;
  image_url: string | null;
};

export default function HomeCommunityClothes() {
  const { supabase } = useSupabase();
  const { t, language } = usePreferences();
  const [items, setItems] = useState<CommunityClothing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase
          .from('clothing_items')
          .select('id,name,category,condition,image_url')
          .eq('availability', true)
          .order('created_at', { ascending: false })
          .limit(4);
        if (active) setItems(data ?? []);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [supabase]);

  return (
    <section className="home-community-section" aria-labelledby="home-community-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{t('communityWardrobeEyebrow')}</span>
          <h2 id="home-community-title">{t('communityWardrobeTitle')}</h2>
          <p>{t('communityWardrobeDescription')}</p>
        </div>
        <Link href="/explore" className="text-link">{t('seeCommunityItems')} <ArrowRight size={16} /></Link>
      </div>

      {loading ? (
        <div className="home-community-grid" aria-label={t('loadingSharedClothes')} aria-busy="true">
          {[0, 1, 2, 3].map(index => <div className="home-community-skeleton" key={index} />)}
        </div>
      ) : items.length ? (
        <div className="home-community-grid">
          {items.map(item => (
            <Link href="/explore" className="home-community-card" key={item.id}>
              <div className="home-community-photo">
                {item.image_url ? <Image src={item.image_url} alt={item.name} fill unoptimized sizes="(max-width: 700px) 80vw, 280px" /> : <Shirt size={36} aria-hidden="true" />}
                <span>{item.category}</span>
              </div>
              <div className="home-community-copy">
                <h3>{item.name}</h3>
                <p>{item.condition === 'New' ? (language === 'en' ? 'New' : 'Baru') : item.condition === 'Like new' ? (language === 'en' ? 'Like new' : 'Seperti baru') : item.condition === 'Fair' ? (language === 'en' ? 'Fair condition' : 'Kondisi cukup') : (language === 'en' ? 'Good condition' : 'Kondisi baik')}</p>
                <span>{t('viewInExplore')} <ArrowRight size={14} /></span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="home-community-empty">
          <span className="home-community-empty-icon"><Shirt size={22} /></span>
          <div><strong>{t('noSharedClothes')}</strong><p>{t('shareWardrobeHint')}</p></div>
          <Link href="/my-wardrobe" className="button button-outline">{t('shareYourClothes')} <ArrowRight size={15} /></Link>
        </div>
      )}
    </section>
  );
}
