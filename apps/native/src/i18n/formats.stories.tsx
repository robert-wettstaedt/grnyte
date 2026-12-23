import { nameCollator } from '@grnyte/shared/i18n/collator'
import { formatCompactCount } from '@grnyte/shared/i18n/count'
import { formatList } from '@grnyte/shared/i18n/list'
import { formatDateTime, formatDay, formatLocalDate, formatUploadedAt } from '@grnyte/shared/i18n/relativeTime'
import { formatConditions, formatMetres } from '@grnyte/shared/i18n/units'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { m } from '../paraglide/messages'
import { getLocale, locales } from '../paraglide/runtime'

const NOW = new Date(2026, 4, 21, 14, 32).getTime()
const HOUR = 3_600_000

const FORMATS: Record<string, (locale: string) => string> = {
  compactCount: () => formatCompactCount(1_100),
  conditions: (locale) => formatConditions(18, 45, locale, false),
  date: (locale) => formatLocalDate(NOW, locale),
  dateTime: (locale) => formatDateTime(NOW, locale),
  distance: (locale) => `${formatMetres(1_500, locale, false)}, ${formatMetres(1_500, locale, true)}`,
  list: (locale) => formatList(['Ann', 'Bo', 'Cy'], locale),
  nameOrder: (locale) => ['Zecke', 'ärger', 'Block 10', 'Block 9'].sort(nameCollator(locale).compare).join(', '),
  relativeTime: (locale) =>
    [3 / 60, 2, 26].map((hours) => formatUploadedAt(NOW - hours * HOUR, NOW, locale, '')).join(', '),
  today: (locale) => formatDay(Date.UTC(2026, 4, 21), NOW, locale),
}

/** The exception in place of the text, so one gap does not hide the others. */
function attempt(format: (locale: string) => string, locale: string) {
  try {
    return format(locale)
  } catch (error) {
    return `FAILED ${String(error)}`
  }
}

/** Every shared format on the engine at hand: Node tests cannot show an `Intl` gap of Hermes. */
function Formats() {
  return (
    <View style={{ backgroundColor: 'white', gap: 16, padding: 24, paddingTop: 64 }}>
      <Text>{`${getLocale()}: ${m.common_retry()}, ${m.settings_signOutQueued({ count: 1 })}`}</Text>
      {locales.map((locale) => (
        <View key={locale}>
          {Object.entries(FORMATS).map(([name, format]) => (
            <Text key={name} testID={`${locale}-${name}`}>{`${locale} ${name}: ${attempt(format, locale)}`}</Text>
          ))}
        </View>
      ))}
    </View>
  )
}

const meta = { component: Formats } satisfies Meta<typeof Formats>
export default meta

export const AllFormats: StoryObj<typeof meta> = {}
