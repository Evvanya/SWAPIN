'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Home, HeartHandshake, Truck, MapPinned, Settings, Users } from 'lucide-react';
import { usePreferences } from '@/components/PreferencesProvider';
import { useSupabase } from '@/lib/supabase';

export default function AppBottomNav() {
  const pathname = usePathname();
  const { t } = usePreferences();
  const { user, supabase } = useSupabase();
  const [role, setRole] = useState('user');

  useEffect(() => {
    if (!user) { setRole('user'); return; }
    let active = true;
    void supabase.from('profiles').select('role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (active) setRole(data?.role || 'user');
    });
    return () => { active = false; };
  }, [supabase, user]);

  if (!pathname || pathname === '/' || ['/login', '/register', '/admin/login'].some(path => pathname === path || pathname.startsWith(`${path}/`))) return null;

  const donorLinks = [
    { href: '/dashboard', label: t('home'), icon: Home },
    { href: '/donate', label: 'Donasi', icon: HeartHandshake },
    { href: '/pickup', label: 'Minta jemput', icon: Truck },
    { href: '/distribution', label: 'Peta', icon: MapPinned },
    { href: '/settings', label: t('settings'), icon: Settings },
  ];
  const adminLinks = [
    { href: '/admin/dashboard', label: 'Ringkasan', icon: Home },
    { href: '/admin/users', label: 'Akun', icon: Users },
    { href: '/pickup', label: 'Jemput', icon: Truck },
    { href: '/distribution', label: 'Peta', icon: MapPinned },
    { href: '/settings', label: t('settings'), icon: Settings },
  ];
  const links = role === 'admin' ? adminLinks : donorLinks;

  return <nav className="app-bottom-nav" aria-label={t('navLabel')}>
    {links.map(({ href, label, icon: Icon }) => {
      const active = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
      return <Link key={href} href={href} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>
        <Icon size={19} strokeWidth={active ? 2.5 : 1.8} /><span>{label}</span>
      </Link>;
    })}
  </nav>;
}
