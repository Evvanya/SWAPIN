'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isSupabaseConfigured, useSupabase } from '@/lib/supabase';
import DonorSidebar from '@/components/DonorSidebar';

type Profile = { id: string; email: string; display_name: string; role: string; created_at: string; statistics: { itemsOwned?: number } | null };
const roleNames: Record<string, string> = { user: 'Pengguna', donor: 'Sahabat SWAPIN', partner: 'Kreator Kain', admin: 'Kapten SWAPIN' };

export default function AdminUsersPage() {
  const { supabase, user: currentUser } = useSupabase();
  const [users, setUsers] = useState<Profile[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');

  async function loadUsers() {
    if (!isSupabaseConfigured) { setError('Configure Supabase in .env.local to load user accounts.'); setLoading(false); return; }
    setError('');
    try {
      const { data, error: queryError } = await supabase.from('profiles').select('id,email,display_name,role,created_at,statistics').order('created_at', { ascending: false });
      if (queryError) throw queryError;
      setUsers((data ?? []) as Profile[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Daftar pengguna gagal dimuat.');
    } finally { setLoading(false); }
  }

  useEffect(() => {
    void loadUsers();
  }, [supabase]);

  async function changeRole(profile: Profile, role: string) {
    if (profile.id === currentUser?.id) { setError('Peran akun admin yang sedang digunakan tidak dapat diubah dari halaman ini.'); return; }
    if (!['user', 'donor', 'partner', 'admin'].includes(role)) return;
    if (profile.role === role) return;
    setSavingId(profile.id); setError(''); setMessage('');
    try {
      const { data, error: updateError } = await supabase.from('profiles').update({ role }).eq('id', profile.id).select('id').maybeSingle();
      if (updateError) throw updateError;
      if (!data) throw new Error('Perubahan ditolak database. Pastikan sesi ini memiliki hak admin.');
      setUsers(rows => rows.map(row => row.id === profile.id ? { ...row, role } : row));
      setMessage(`Peran ${profile.display_name || profile.email} diperbarui menjadi ${roleNames[role]}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Peran pengguna gagal diperbarui.');
    } finally { setSavingId(''); }
  }

  return <DonorSidebar><main className="container min-h-screen py-10">
    <header className="mb-6 flex items-center justify-between"><div><Link className="text-sm text-primary hover:underline" href="/admin/dashboard">← Kembali ke dashboard admin</Link><h1 className="mt-2 text-3xl font-bold">Kelola akun pengguna</h1><p className="mt-2 text-sm text-muted">Atur peran akun: Sahabat SWAPIN untuk donatur, Kreator Kain untuk mitra, dan Kapten SWAPIN untuk admin.</p></div></header>
    {error && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}
    {message && <p role="status" className="mb-4 rounded bg-green-50 p-3 text-green-800">{message}</p>}
    {loading ? <p>Memuat daftar pengguna…</p> : users.length === 0 ? <p className="rounded-lg bg-white p-6">Belum ada akun pengguna.</p> :
      <div className="overflow-x-auto rounded-lg border border-border bg-white"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted"><th className="p-3">Nama / email</th><th className="p-3">Role</th><th className="p-3">Tanggal bergabung</th><th className="p-3">Jumlah pakaian</th></tr></thead><tbody>
        {users.map(profile => <tr key={profile.id} className="border-b border-border last:border-0"><td className="p-3"><span className="block font-medium">{profile.display_name || 'User'}</span><span className="text-muted">{profile.email}</span></td><td className="p-3"><select aria-label={`Role for ${profile.email}`} className="rounded border border-border bg-white p-2" value={profile.role} disabled={savingId === profile.id || profile.id === currentUser?.id} onChange={event => void changeRole(profile, event.target.value)}><option value="user">Pengguna lama</option><option value="donor">Sahabat SWAPIN</option><option value="partner">Kreator Kain</option><option value="admin">Kapten SWAPIN</option></select>{savingId === profile.id && <span className="ml-2 text-muted">Menyimpan…</span>}</td><td className="p-3">{new Date(profile.created_at).toLocaleDateString()}</td><td className="p-3">{profile.statistics?.itemsOwned ?? 0}</td></tr>)}
      </tbody></table></div>}
    <p className="mt-4 text-sm text-muted">Hak akses tetap divalidasi oleh kebijakan Supabase. Admin tidak dapat mengubah perannya sendiri di halaman ini.</p>
  </main></DonorSidebar>;
}
