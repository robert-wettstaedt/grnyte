import { router, type Href } from 'expo-router'
import { Linking } from 'react-native'
import { linkTarget, ORIGIN } from './links'

export function openLink(url: string): void {
  const target = linkTarget(url, ORIGIN)
  if (target == null) return
  if ('path' in target) router.push(target.path as Href)
  // Rejects when no app takes the link, such as a phone number on a tablet.
  else void Linking.openURL(target.url).catch(() => undefined)
}
