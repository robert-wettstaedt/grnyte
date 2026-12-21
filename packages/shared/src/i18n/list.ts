import { perLocale } from '#i18n/perLocale'

const conjunction = perLocale((locale) => new Intl.ListFormat(locale, { type: 'conjunction' }))

/** Names as a sentence reads them: "Ann, Bo, and Cy" in English, "Ann, Bo und Cy" in German. */
export const formatList = (items: readonly string[], locale: string): string => conjunction(locale).format(items)
