'use client';

import { useRouter } from 'next/navigation';
import { Check, Languages, Moon, Sun } from 'lucide-react';
import { usePreferences, type AppLanguage, type AppTheme } from '@/components/PreferencesProvider';

export default function SettingsPage() {
  const router = useRouter();
  const { theme, language, setTheme, setLanguage, t } = usePreferences();

  function goBack() {
    const historyIndex = window.history.state?.idx;
    if (typeof historyIndex === 'number' && historyIndex > 0) {
      router.back();
      return;
    }
    router.push('/dashboard');
  }

  const themeOption = (value: AppTheme, label: string, Icon: typeof Sun) => (
    <button
      key={value}
      type="button"
      aria-pressed={theme === value}
      onClick={() => setTheme(value)}
      className={`preference-choice ${theme === value ? 'selected' : ''}`}
    >
      <Icon size={21} />
      <span>{label}</span>
      {theme === value && <Check size={18} className="preference-check" />}
    </button>
  );

  const languageOption = (value: AppLanguage, label: string) => (
    <button
      key={value}
      type="button"
      aria-pressed={language === value}
      onClick={() => setLanguage(value)}
      className={`preference-choice ${language === value ? 'selected' : ''}`}
    >
      <Languages size={20} />
      <span>{label}</span>
      {language === value && <Check size={18} className="preference-check" />}
    </button>
  );

  return (
    <main className="settings-page">
      <header className="settings-topbar">
        <button type="button" onClick={goBack} className="settings-back settings-back-button">← {t('backHome')}</button>
        <span className="settings-brand">SWAPIN</span>
      </header>

      <section className="settings-content">
        <div className="settings-heading">
          <span className="settings-kicker">SWAPIN</span>
          <h1>{t('settingsTitle')}</h1>
          <p>{t('settingsSubtitle')}</p>
        </div>

        <section className="settings-card" aria-labelledby="appearance-heading">
          <div className="settings-section-heading">
            <div className="settings-section-icon"><Sun size={20} /></div>
            <div>
              <h2 id="appearance-heading">{t('appearance')}</h2>
              <p>{t('appearanceHint')}</p>
            </div>
          </div>
          <div className="preference-options">
            {themeOption('light', t('light'), Sun)}
            {themeOption('dark', t('dark'), Moon)}
          </div>
        </section>

        <section className="settings-card" aria-labelledby="language-heading">
          <div className="settings-section-heading">
            <div className="settings-section-icon"><Languages size={20} /></div>
            <div>
              <h2 id="language-heading">{t('language')}</h2>
              <p>{t('languageHint')}</p>
            </div>
          </div>
          <div className="preference-options">
            {languageOption('id', t('indonesian'))}
            {languageOption('en', t('english'))}
          </div>
        </section>

        <p className="settings-saved"><Check size={15} /> {t('savedLocally')}</p>
      </section>
    </main>
  );
}
