'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppTheme = 'light' | 'dark';
export type AppLanguage = 'id' | 'en';

const messages = {
  home: { id: 'Beranda', en: 'Home' },
  explore: { id: 'Jelajah', en: 'Explore' },
  activity: { id: 'Aktivitas', en: 'Activity' },
  profile: { id: 'Profil', en: 'Profile' },
  settings: { id: 'Pengaturan', en: 'Settings' },
  settingsTitle: { id: 'Pengaturan tampilan', en: 'Display settings' },
  settingsSubtitle: { id: 'Sesuaikan SWAPIN dengan kenyamananmu.', en: 'Make SWAPIN feel comfortable for you.' },
  appearance: { id: 'Tampilan', en: 'Appearance' },
  appearanceHint: { id: 'Pilih tema yang nyaman untuk digunakan.', en: 'Choose a theme that feels comfortable to use.' },
  light: { id: 'Terang', en: 'Light' },
  dark: { id: 'Gelap', en: 'Dark' },
  language: { id: 'Bahasa', en: 'Language' },
  languageHint: { id: 'Pilih bahasa untuk antarmuka SWAPIN.', en: 'Choose the language for the SWAPIN interface.' },
  indonesian: { id: 'Bahasa Indonesia', en: 'Indonesian' },
  english: { id: 'Bahasa Inggris', en: 'English' },
  savedLocally: { id: 'Pilihanmu tersimpan di perangkat ini.', en: 'Your preferences are saved on this device.' },
  backHome: { id: 'Kembali ke halaman sebelumnya', en: 'Back to previous page' },
  navLabel: { id: 'Navigasi utama', en: 'Main navigation' },
  login: { id: 'Masuk', en: 'Sign in' },
  join: { id: 'Gabung komunitas', en: 'Join the community' },
  navHow: { id: 'Cara Kerja', en: 'How it works' },
  news: { id: 'Berita', en: 'News' },
  heroEyebrow: { id: 'FASHION SIRKULAR, DIMULAI DARI KAMU', en: 'CIRCULAR FASHION STARTS WITH YOU' },
  heroTitle: { id: 'Kain lama,|peluang baru.', en: 'Old fabrics,|new possibilities.' },
  heroDescription: { id: 'Tukar, donasikan, atau temukan kain yang punya cerita baru. Bikin lemari lebih ringan, bumi lebih baik.', en: 'Swap, donate, or discover fabrics ready for a new story. Lighten your wardrobe and be kinder to the planet.' },
  startExploring: { id: 'Mulai jelajah', en: 'Start exploring' },
  startSharing: { id: 'Mulai berbagi', en: 'Start sharing' },
  smallAction: { id: 'Gerakan kecil, dampak besar.', en: 'Small actions, lasting impact.' },
  communityText: { id: 'Bergabung dengan komunitas pakai ulang.', en: 'Join a community that gives things a second life.' },
  usedAgain: { id: 'Dipakai lagi', en: 'Worn again' },
  lessWaste: { id: 'Lebih sedikit yang terbuang', en: 'Less goes to waste' },
  everyFabric: { id: 'Setiap kain berarti', en: 'Every fabric matters' },
  fromWardrobe: { id: 'Mulai dari lemari kamu', en: 'Start with your wardrobe' },
  scrollExplore: { id: 'GULIR UNTUK MENJELAJAH', en: 'SCROLL TO EXPLORE' },
  findFavorite: { id: 'TEMUKAN BAHAN FAVORITMU', en: 'FIND YOUR FAVORITE FABRICS' },
  browseByFabric: { id: 'Jelajah berdasarkan kain', en: 'Explore by fabric' },
  seeAll: { id: 'Lihat semua', en: 'See all' },
  impactEyebrow: { id: 'PAKAI LEBIH LAMA, BUANG LEBIH SEDIKIT', en: 'WEAR LONGER, WASTE LESS' },
  newsEyebrow: { id: 'KABAR SEPUTAR KAIN', en: 'TEXTILE & FASHION UPDATES' },
  newsTitle: { id: 'Cerita baru untuk dunia tekstil.', en: 'New stories for the textile world.' },
  newsDescription: { id: 'Pilihan berita tentang penggunaan ulang, daur ulang, dan langkah menuju fesyen yang lebih sirkular.', en: 'Selected stories on reuse, recycling, and the move toward more circular fashion.' },
  communityWardrobeEyebrow: { id: 'KOMUNITAS SWAPIN', en: 'SWAPIN COMMUNITY' },
  communityWardrobeTitle: { id: 'Pakaian untuk ditukar', en: 'Clothes to swap' },
  communityWardrobeDescription: { id: 'Pilih pakaian untuk melihat detailnya.', en: 'Choose an item to see its details.' },
  seeCommunityItems: { id: 'Lihat semua', en: 'See all' },
  loadingSharedClothes: { id: 'Memuat pakaian', en: 'Loading clothes' },
  noSharedClothes: { id: 'Belum ada pakaian dibagikan.', en: 'No clothes shared yet.' },
  shareWardrobeHint: { id: 'Bagikan pakaian dari Lemari saya agar tampil di sini.', en: 'Share clothes from My Wardrobe to show them here.' },
  shareYourClothes: { id: 'Bagikan pakaian', en: 'Share clothes' },
  viewInExplore: { id: 'Lihat detail', en: 'View details' },
  readNews: { id: 'Baca beritanya', en: 'Read the story' },
  dontWaste: { id: 'Jangan biarkan kain terbuang.', en: 'Give fabric another chance.' },
  impactDescription: { id: 'Temukan pemilik baru untuk kain yang masih layak. Setiap pertukaran adalah satu langkah menuju kebiasaan yang lebih bijak.', en: 'Find a new owner for fabric that is still in good shape. Every swap is a step toward more thoughtful habits.' },
  findFabric: { id: 'Temukan kain', en: 'Find fabric' },
  consciousChoice: { id: 'Pilihan sadar untuk masa depan', en: 'A mindful choice for the future' },
  easyStart: { id: 'MUDAH DIMULAI', en: 'EASY TO GET STARTED' },
  goodCircle: { id: 'Lingkaran baik|dimulai dari sini.', en: 'A better cycle|starts here.' },
  stepsIntro: { id: 'Berikan kain kesempatan kedua lewat langkah yang sederhana.', en: 'Give fabric a second life with a few simple steps.' },
  chooseFabric: { id: 'Pilih kainmu', en: 'Choose your fabric' },
  chooseFabricText: { id: 'Temukan kain yang masih bagus atau unggah milikmu.', en: 'Find fabric in good condition or list your own.' },
  newStory: { id: 'Temukan cerita baru', en: 'Find a new story' },
  newStoryText: { id: 'Jelajahi kain unik dari komunitas di sekitarmu.', en: 'Discover unique fabrics from your local community.' },
  swapOrDonate: { id: 'Tukar atau donasikan', en: 'Swap or donate' },
  swapOrDonateText: { id: 'Beri kain kehidupan baru dan rasakan dampaknya.', en: 'Give fabric a new life and see the difference.' },
  startAtHome: { id: 'MULAI DARI LEMARIMU', en: 'START WITH YOUR WARDROBE' },
  oneFabric: { id: 'Satu kain bisa mengubah banyak cerita.', en: 'One piece can start a whole new story.' },
  closingText: { id: 'Jelajahi komunitas SWAPIN dan temukan langkah pertamamu.', en: 'Explore the SWAPIN community and find your first step.' },
  createAccount: { id: 'Buat akun', en: 'Create account' },
  freeToJoin: { id: 'Gratis untuk bergabung', en: 'Free to join' },
  newOpportunities: { id: 'Kain lama, peluang baru.', en: 'Old fabrics, new possibilities.' },
  catalogue: { id: 'KATALOG KOMUNITAS', en: 'COMMUNITY CATALOG' },
  findFabricStory: { id: 'Temukan kain|untuk cerita baru.', en: 'Find fabric|for a new story.' },
  goodPieces: { id: 'Potongan baik, siap dipakai kembali.', en: 'Good pieces, ready to be loved again.' },
  availableFabric: { id: 'kain tersedia|di komunitas', en: 'fabrics available|in the community' },
  searchFabric: { id: 'Cari kain, motif, atau bahan...', en: 'Search fabrics, patterns, or materials...' },
  allFabric: { id: 'Semua kain', en: 'All fabrics' },
  searchFabricLabel: { id: 'Cari kain', en: 'Search fabrics' },
  fabricCategory: { id: 'Kategori kain', en: 'Fabric categories' },
  reuseMatters: { id: 'Pakai ulang itu berarti', en: 'Reuse makes a difference' },
  noFabric: { id: 'Belum ada kain tersedia', en: 'No fabrics available yet' },
  trySearch: { id: 'Coba kata pencarian lain.', en: 'Try another search term.' },
  emptyCatalog: { id: 'Kain komunitas yang siap ditukar atau didonasikan akan muncul di sini.', en: 'Community fabrics ready to swap or donate will appear here.' },
  shareFirst: { id: 'Bagikan kain pertama', en: 'List the first fabric' },
  requestMessage: { id: 'Pesan untuk pemilik (opsional)', en: 'Message to the owner (optional)' },
  messagePlaceholder: { id: 'Tulis pesan singkat...', en: 'Write a short message...' },
  swap: { id: 'Tukar', en: 'Swap' },
  goodCondition: { id: 'Kondisi baik', en: 'Good condition' },
  chosenFabric: { id: 'Kain pilihan', en: 'Selected fabric' },
  community: { id: 'komunitas', en: 'community' },
  requestSwap: { id: 'Ajukan tukar', en: 'Request a swap' },
  showingItems: { id: 'Menampilkan {shown} dari {total} kain', en: 'Showing {shown} of {total} fabrics' },
  textileImpact: { id: 'Setiap kain yang digunakan kembali membantu mengurangi limbah tekstil.', en: 'Every reused fabric helps reduce textile waste.' },
  aboutImpact: { id: 'Tentang dampak', en: 'About our impact' },
  welcomeBack: { id: 'Selamat datang kembali', en: 'Welcome back' },
  loginContinue: { id: 'Masuk untuk melanjutkan langkah baikmu.', en: 'Sign in to continue your journey.' },
  emailAddress: { id: 'Alamat email', en: 'Email address' },
  password: { id: 'Kata sandi', en: 'Password' },
  enterPassword: { id: 'Masukkan kata sandi', en: 'Enter your password' },
  processing: { id: 'Memproses…', en: 'Signing in…' },
  noAccount: { id: 'Belum punya akun?', en: 'Don’t have an account?' },
  registerNow: { id: 'Daftar sekarang', en: 'Create an account' },
  forgotPassword: { id: 'Lupa kata sandi?', en: 'Forgot password?' },
  registerTitle: { id: 'Daftar akun', en: 'Create your account' },
  registerSubtitle: { id: 'Mulai langkah kecil untuk bumi yang lebih baik 🌱', en: 'Take a small step toward a better planet 🌱' },
  fullName: { id: 'Nama lengkap', en: 'Full name' },
  namePlaceholder: { id: 'Nama lengkap', en: 'Your full name' },
  createAccountButton: { id: 'Buat akun', en: 'Create account' },
  alreadyHaveAccount: { id: 'Sudah punya akun?', en: 'Already have an account?' },
  signInHere: { id: 'Masuk di sini', en: 'Sign in here' },
  catalogError: { id: 'Katalog belum tersedia. Periksa konfigurasi Supabase, lalu muat ulang halaman.', en: 'The catalog is unavailable. Check Supabase settings and reload the page.' },
  catalogLoadError: { id: 'Katalog belum bisa dimuat. Coba lagi nanti.', en: 'The catalog could not be loaded. Please try again later.' },
  ownFabricError: { id: 'Kamu tidak bisa meminta kain milikmu sendiri.', en: 'You cannot request your own fabric.' },
  swapSent: { id: 'Permintaan tukar berhasil dikirim.', en: 'Swap request sent.' },
  conditionGood: { id: 'Kondisi baik', en: 'Good condition' },
  fabricAvailable: { id: 'kain tersedia', en: 'fabrics available' },
  itemsOwned: { id: 'Kain dimiliki', en: 'Items owned' },
  itemsSwapped: { id: 'Kain ditukar', en: 'Items swapped' },
  itemsDonated: { id: 'Kain didonasikan', en: 'Items donated' },
  swapPoints: { id: 'Poin tukar', en: 'Swap points' },
  latestActivity: { id: 'Aktivitas terbaru', en: 'Latest activity' },
  noActivity: { id: 'Belum ada aktivitas. Tambahkan kain ke lemarimu untuk memulai.', en: 'No activity yet. Add fabric to your wardrobe to get started.' },
  signInRequired: { id: 'Silakan masuk untuk melanjutkan.', en: 'Please sign in to continue.' },
  myWardrobe: { id: 'Lemari saya', en: 'My wardrobe' },
  swapRequests: { id: 'Permintaan tukar', en: 'Swap requests' },
  donations: { id: 'Donasi', en: 'Donations' },
  addFabric: { id: 'Tambah kain ke lemari', en: 'Add fabric to wardrobe' },
  itemName: { id: 'Nama kain', en: 'Item name' },
  category: { id: 'Kategori', en: 'Category' },
  sizeOptional: { id: 'Ukuran (opsional)', en: 'Size (optional)' },
  description: { id: 'Deskripsi', en: 'Description' },
  addItem: { id: 'Tambahkan kain', en: 'Add item' },
  saving: { id: 'Menyimpan…', en: 'Saving…' },
  emptyWardrobe: { id: 'Lemari masih kosong. Tambahkan kain pertamamu di atas.', en: 'Your wardrobe is empty. Add your first piece above.' },
  received: { id: 'Diterima', en: 'Received' },
  sent: { id: 'Dikirim', en: 'Sent' },
  pending: { id: 'Menunggu', en: 'Pending' },
  accept: { id: 'Setujui', en: 'Accept' },
  decline: { id: 'Tolak', en: 'Decline' },
  noRequests: { id: 'Belum ada permintaan.', en: 'No requests yet.' },
  chooseDropoff: { id: 'Pilih lokasi pengantaran', en: 'Choose a drop-off location' },
  submitDonation: { id: 'Kirim permintaan donasi', en: 'Submit donation request' },
  chooseItemAndPoint: { id: 'Pilih setidaknya satu kain dan lokasi pengantaran.', en: 'Select at least one item and a drop-off point.' },
  noDropPoints: { id: 'Belum ada lokasi pengantaran aktif. Admin perlu menambahkannya di Supabase.', en: 'No active drop-off points yet. An admin must add one in Supabase.' },
  donationSuccess: { id: 'Permintaan donasi berhasil dikirim.', en: 'Donation request submitted.' },
  dropoffDescription: { id: 'Pilih kain layak pakai dan lokasi pengantaran.', en: 'Choose wearable items and a drop-off location.' },
  noAvailableClothes: { id: 'Tidak ada kain yang tersedia di lemarimu.', en: 'No available clothes in your wardrobe.' },
  chooseLocation: { id: 'Pilih lokasi', en: 'Choose a location' },
} as const;

type MessageKey = keyof typeof messages;
type Preferences = { theme: AppTheme; language: AppLanguage };
type PreferencesContextValue = Preferences & {
  setTheme: (theme: AppTheme) => void;
  setLanguage: (language: AppLanguage) => void;
  t: (key: MessageKey, values?: Record<string, string | number>) => string;
};

const STORAGE_KEY = 'swapin-preferences';
const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>('light');
  const [language, setLanguage] = useState<AppLanguage>('id');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<Preferences>;
      if (saved.theme === 'light' || saved.theme === 'dark') setTheme(saved.theme);
      if (saved.language === 'id' || saved.language === 'en') setLanguage(saved.language);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, language }));
  }, [theme, language, ready]);

  const value = useMemo<PreferencesContextValue>(() => ({
    theme,
    language,
    setTheme,
    setLanguage,
    t: (key, values) => {
      let result: string = messages[key][language];
      Object.entries(values || {}).forEach(([name, replacement]) => {
        result = result.split(`{${name}}`).join(String(replacement));
      });
      return result;
    },
  }), [theme, language]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used within PreferencesProvider');
  return context;
}
