import { getLocales } from 'expo-localization';
import { createContext, use, useState, type ReactNode } from 'react';

import {
  defineCustomClientStrategy,
  isLocale,
  setLocale as paraglideSetLocale,
  type Locale,
} from '@/paraglide/runtime';

// The app's language comes from the system (per-app language on Android 13+ and iOS), read once
// at launch. Paraglide's getLocale must be synchronous, so it reads this module-level value.
const device = getLocales()[0]?.languageCode ?? 'en';
let current: Locale = isLocale(device) ? device : 'en';

defineCustomClientStrategy('custom-device', {
  getLocale: () => current,
  setLocale: (locale) => {
    if (isLocale(locale)) current = locale;
  },
});

const Ctx = createContext<{ locale: Locale; setLocale: (l: Locale) => void; error?: string } | null>(null);

/** Re-renders the tree on a language change; React Native has no page reload. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setState] = useState<Locale>(current);
  const [error, setError] = useState<string>();
  const setLocale = (l: Locale) => {
    try {
      paraglideSetLocale(l, { reload: false });
    } catch (e) {
      setError(String(e));
    }
    setState(l);
  };
  return (
    <Ctx value={{ locale, setLocale, error }}>
      <Keyed key={locale}>{children}</Keyed>
    </Ctx>
  );
}

function Keyed({ children }: { children: ReactNode }) {
  return children;
}

export function useI18n() {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('I18nProvider missing');
  return ctx;
}
