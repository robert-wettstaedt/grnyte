<script module lang="ts">
  import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import type { Forecast } from '../model/dto'
  import type { ForecastHour } from '../provider/schema'
  import ForecastDetail from './ForecastDetail.svelte'

  const HOUR = DAY_MS / 24
  const now = Date.now()
  const today = new Date(now).toISOString().slice(0, 10)
  const midnight = Date.parse(today)
  const iso = (at: number) => new Date(at).toISOString()

  const hours: ForecastHour[] = Array.from({ length: 24 }, (_, hour) => ({
    at: iso(midnight + hour * HOUR),
    humidity: 88 - hour,
    rain: hour > 18 ? 0.4 : 0,
    score: Math.min(5, hour / 4),
    temperature: Math.round(12 - Math.abs(14 - hour) / 1.5),
    wind: 6 + (hour % 5),
  }))
  const day = (ahead: number, score: null | number) => ({
    date: iso(midnight + ahead * DAY_MS).slice(0, 10),
    explanation: ahead === 0 ? 'Dry since yesterday, cool air and a light breeze through the afternoon.' : null,
    high: 12 - ahead,
    low: -1,
    score,
    sunrise: iso(midnight + 7.2 * HOUR),
    sunset: iso(midnight + 16.5 * HOUR),
  })

  const forecast: Forecast = {
    crag: 'Testing Slab',
    current: hours.findLast(({ at }) => Date.parse(at) <= now),
    days: [day(0, 3.4), day(1, 4.4), day(2, 1.2)],
    daysFetchedAt: now - 3 * HOUR,
    due: { detail: false, summary: false },
    hours,
    hoursFetchedAt: now - HOUR / 4,
    timezone: 'UTC',
    today,
  }

  const { Story } = defineMeta({
    args: { forecast, pending: false },
    component: ForecastDetail,
    // The mobile sheet's content box: 375px less its px-4.
    parameters: { width: 343 },
    tags: ['autodocs'],
    title: 'Entities/Forecast/ForecastDetail',
  })
</script>

<Story name="Full" />

<Story
  name="Day cards on their way"
  args={{ forecast: { ...forecast, days: [], daysFetchedAt: undefined }, pending: true }}
/>

<!-- What a device that only ever showed the pill holds offline. -->
<Story name="Hours only" args={{ forecast: { ...forecast, days: [], daysFetchedAt: undefined } }} />

<Story
  name="Values missing, long name"
  args={{
    forecast: {
      ...forecast,
      crag: 'Oberer Mittelwaldschneeberger Klettergartenblock (Sektor Nordwest)',
      current: { ...hours[0], score: null },
      days: [{ ...day(0, null), high: null, low: null, sunrise: null }, day(1, 4.4)],
      hours: hours.map((hour, i) => (i % 3 === 0 ? { ...hour, humidity: null, rain: null, score: null } : hour)),
    },
  }}
/>
