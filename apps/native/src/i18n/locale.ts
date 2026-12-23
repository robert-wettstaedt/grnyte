import { getLocales, type Locale as SystemLocale } from 'expo-localization'
import { baseLocale, defineCustomClientStrategy, isLocale, setLocale, type Locale } from '../paraglide/runtime'

/** The first of the phone's languages grnyte ships, as the web app picks it, else English. */
const pick = (system: Pick<SystemLocale, 'languageCode'>[]): Locale =>
  system.map(({ languageCode }) => languageCode).find(isLocale) ?? baseLocale

// Read at the first message, so a background run and Storybook speak it with no layout mounted.
defineCustomClientStrategy('custom-system', { getLocale: () => pick(getLocales()), setLocale: () => {} })

/**
 * Switches the messages to the system's language for the app and answers it. The React Compiler keeps a message for as
 * long as its component is mounted, so the caller keys what it renders by the answer.
 */
export function followSystem(system = getLocales()): Locale {
  const locale = pick(system)
  void setLocale(locale, { reload: false })
  return locale
}
