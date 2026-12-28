import { allTags } from '@grnyte/shared/entities/membership/region/tags'
import { useState } from 'react'
import { toggled } from './tags'

export interface TagsPageProps {
  /** Takes a state's setter: a second tap can come before the first is rendered, and must build on it. */
  onChange: (change: (chosen: readonly string[]) => string[]) => void
  /** The region's tags. */
  tags: readonly string[]
  value: readonly string[]
}

/** What the page lists on both systems. */
export function useTags({ onChange, tags, value }: TagsPageProps) {
  // A tag the region has removed stays while the page is open: a tap that took it off can be undone.
  const [opened] = useState(value)
  return {
    chosen: value,
    onToggle: (tag: string) => onChange((chosen) => toggled(chosen, tag)),
    tags: allTags([tags, opened, value]),
  }
}
