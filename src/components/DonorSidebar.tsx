'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BarChart3, ClipboardList, Heart, Home, LogOut, MapPin, Recycle, Scissors, Settings, Shirt, Users } from 'lucide-react';
import { useSupabase } from '@/lib/supabase';

const items = [
  { href: '/dashboard', label: 'Beranda', icon: Home },
  { href: '/donate', label: 'Donasi & riwayat', icon: Heart },
  { href: '/pickup', label: 'Minta penjemputan', icon: ClipboardList },
  { href: '/my-wardrobe', label: 'Lemari pakaian', icon: Shirt },
  { href: '/distribution', label: 'Peta distribusi', icon: MapPin },
  { href: '/impact', label: 'Rekap berat', icon: BarChart3 },
  { href: '/settings', label: 'Pengaturan', icon: Settings },
];

const adminItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: Home },
  { href: '/admin/users', label: 'Akun', icon: Users },
  { href: '/pickup', label: 'Penjemputan', icon: ClipboardList },
  { href: '/distribution', label: 'Peta distribusi', icon: MapPin },
  { href: '/settings', label: 'Pengaturan', icon: Settings },
];

const partnerItems = [
  { href: '/pickup', label: 'Tugas penjemputan', icon: Scissors },
  { href: '/my-wardrobe', label: 'Hasil olahan', icon: Shirt },
  { href: '/distribution', label: 'Peta titik kumpul', icon: MapPin },
  { href: '/settings', label: 'Pengaturan', icon: Settings },
];

export default function DonorSidebar({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, supabase } = useSupabase();
  const [role, setRole] = useState(pathname?.startsWith('/admin/') ? 'admin' : 'user');
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    if (!user) { setRole('user'); return; }
    let active = true;
    void supabase.from('profiles').select('role').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (active) setRole(data?.role || 'user');
    });
    return () => { active = false; };
  }, [supabase, user]);

  const isAdmin = role === 'admin';
  const isPartner = role === 'partner';

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError('');
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSignOutError('Belum bisa keluar. Coba lagi.');
      setSigningOut(false);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  return <div className="workspace-shell">
    <aside className="workspace-sidebar">
      <Link href={isAdmin ? '/admin/dashboard' : isPartner ? '/pickup' : '/dashboard'} className="workspace-brand"><span className="workspace-brand-mark"><Recycle size={24} /></span><span><strong>SWAPIN</strong><small>{isAdmin ? 'Ruang admin' : isPartner ? 'Ruang Kreator Kain' : 'Swap · Donate · Recycle'}</small></span></Link>
      {isAdmin ? <nav className="admin-nav-list">{adminItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return <Link key={href} href={href} className={active ? 'workspace-nav-link admin-nav-link active' : 'workspace-nav-link admin-nav-link'}><Icon size={18} /><span>{label}</span></Link>;
      })}</nav> : <>
        <p className="workspace-nav-caption">{isPartner ? 'MENU KREATOR KAIN' : 'MENU SAHABAT SWAPIN'}</p>
        <nav>{(isPartner ? partnerItems : items).map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return <Link key={href} href={href} className={active ? 'workspace-nav-link active' : 'workspace-nav-link'}><Icon size={18} /><span>{label}</span></Link>;
        })}</nav>
      </>}
      {!isAdmin && <div className="workspace-sidebar-foot"><p>{isPartner ? 'Kelola tugas kain masuk 🌱' : 'Memberi kain kesempatan kedua 🌱'}</p></div>}
      {signOutError && <p className="workspace-signout-error" role="alert">{signOutError}</p>}
      <button className="workspace-signout" type="button" onClick={handleSignOut} disabled={signingOut}>
        <LogOut size={17} />
        <span>{signingOut ? 'Sedang keluar…' : 'Keluar'}</span>
      </button>
    </aside>
    <div className="workspace-content">{children}</div>
  </div>;
}
