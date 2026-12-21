import { MAP_THEMES, type MapTheme } from '@grnyte/shared/map/markers/look'
import { createSubscriber } from 'svelte/reactivity'

/** The app's theme is a class on `<html>`, set by `app.html` before anything draws. */
export const isDark = (): boolean =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

/** Calls back whenever the theme may have changed. Returns the unsubscribe. */
export function onThemeChange(callback: () => void): () => void {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

const subscribe = createSubscriber((update) => onThemeChange(update))

/** Reactive: the marker colours of the theme in force, for markers drawn as elements. */
export function mapTheme(): MapTheme {
  subscribe()
  return MAP_THEMES[isDark() ? 'dark' : 'light']
}

const FALLBACK = '#7c3aed'
const primaryByTheme: Partial<Record<'dark' | 'light', string>> = {}

/** The theme's primary, resolved: a canvas and an SVG image cannot read a CSS variable. */
export function primaryColor(): string {
  if (typeof document === 'undefined') return FALLBACK
  return (primaryByTheme[isDark() ? 'dark' : 'light'] ??= probe())
}

function probe(): string {
  const element = document.createElement('span')
  element.style.color = 'var(--color-primary-500)'
  document.body.appendChild(element)
  const color = getComputedStyle(element).color || FALLBACK
  element.remove()
  return color
}
