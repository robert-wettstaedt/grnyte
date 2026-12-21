import { browser } from '$app/environment'
import { getLocale } from '$lib/paraglide/runtime'
import * as units from '@grnyte/shared/i18n/units'

// null follows the runtime locale (the default); an explicit user setting overrides it. Reactive
// $state so a mid-session change (or signing in as another user) re-renders already-mounted views
// that format distance/temperature. Fed by the (app) layout and the /f share page from settings.
let unitOverride = $state<'imperial' | 'metric' | null>(null)

/** Apply the signed-in user's unit preference (null clears it, back to locale inference). */
export const setUnitPreference = (system: 'imperial' | 'metric' | null): void => {
  unitOverride = system
}

/**
 * Whether to render imperial units (shared by distance and temperature): user override, else the
 * browser's region.
 *
 * Metric on the server, deliberately. The `(app)` layout sets `ssr = false`, so the only
 * server-rendered page that reaches this is `/f/<id>`, which mounts a ConditionsPill, so this runs
 * in node. Node defines `globalThis.navigator.language` as `en-US`, which maximizes to a region in
 * the list, so without the guard every share page would server-render °F and flip to °C on
 * hydration for the metric majority. `typeof navigator === 'undefined'` does not catch that, hence
 * `browser`. The signed-in user's own preference only lands in an `$effect` after hydration, so the
 * server has no better signal than the safer default.
 */
export const isImperialLocale = (): boolean => {
  if (unitOverride != null) {
    return unitOverride === 'imperial'
  }
  if (!browser) {
    return false
  }
  // The browser's region, not paraglide's locale: `en` maximizes to `en-Latn-US`, which would put
  // every English reader on Fahrenheit. Where someone is picks the unit system; which language they
  // read picks the number format (below).
  return units.isImperialRegion(new Intl.Locale(navigator.language).maximize().region)
}

// The shared formats, in the reader's language and unit system.
export const formatCelsius = (celsius: number): string => units.formatCelsius(celsius, getLocale(), isImperialLocale())

export const formatHumidity = (humidity: number): string => units.formatHumidity(humidity, getLocale())

export const formatWind = (kmh: number): string => units.formatWind(kmh, getLocale(), isImperialLocale())

export const formatRain = (mm: number): string => units.formatRain(mm, getLocale(), isImperialLocale())

export const formatConditions = (temperature: number | undefined, humidity: number | undefined): string =>
  units.formatConditions(temperature, humidity, getLocale(), isImperialLocale())

export const temperatureField = () => units.temperatureField(getLocale(), isImperialLocale())
