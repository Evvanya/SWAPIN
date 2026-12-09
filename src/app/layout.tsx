import "./globals.css";
import AppBottomNav from "@/components/AppBottomNav";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { SupabaseProvider } from "@/lib/supabase";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-text">
        <PreferencesProvider>
          <SupabaseProvider>
            {children}
            <AppBottomNav />
          </SupabaseProvider>
        </PreferencesProvider>
      </body>
    </html>
  );
}
