import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { usePowerSync } from '@powersync/react'
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { Platform } from 'react-native'
import type { SearchFieldRef } from '../../../ui/search/SearchFieldRef'
import type { Place } from '../../markers/places/places'
import { RESULTS } from '../../place/history/history'
import { usePlacesOpen } from '../../place/places'
import type { Matches } from '../match/useMatches'
import { placeKey } from '../results/find'
import { remember } from '../results/recent/recents'
import { useExplore } from '../state'
import type { SearchRowProps } from './SearchRow'

interface MapSearch {
  /** Leaves the search: its results go, the field is emptied. */
  end: () => void
  /** The field has the focus. */
  focused: boolean
  /** Runs a recent search again. */
  pick: (text: string) => void
  /** For the search row. */
  row: Row
  /** For the map: the search that was sent, and where its matches are once both answers are for its text. */
  searched?: { at?: readonly LonLat[]; request: number }
}

type Row = Pick<SearchRowProps, 'onEnd' | 'onFocus' | 'onSearch' | 'onSubmit' | 'typing'>

/** How long after a recent search was picked the field's own way out is taken for the tap that picked it. */
const PICK_MS = 1000

/** A search of the map from the field's focus to its end: what the row reports, and what the map is to frame. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are history's and searchFocus's tests
export function useMapSearch(
  row: RefObject<null | SearchFieldRef>,
  matches: Matches | undefined,
  places: Place[] | undefined,
): MapSearch {
  const { found, search, setSearch } = useExplore()
  const { endSearch, history, search: showResults, startTyping, typing } = usePlacesOpen()
  const db = usePowerSync()
  const [focused, setFocused] = useState(false)

  // A drag on the list takes the focus, and the search goes on. Once it is over, the keyboard goes too.
  const typed = useRef(false)
  useEffect(() => {
    // Not at the start: Android's field refuses what it is told before it is there.
    if (typed.current && !typing) row.current?.blur()
    typed.current = typing
  }, [row, typing])
  // The field follows the results out: closed, they leave no text that narrows the map.
  const listed = history.visits[0]?.key === RESULTS
  const had = useRef(false)
  useEffect(() => {
    if (had.current && !listed && !typing) row.current?.end()
    had.current = listed
  }, [listed, row, typing])

  const sent = search.trim()
  // Nothing typed, nothing to list: a place opened beside the empty field stands alone.
  const leave = useEffectEvent(endSearch)
  useEffect(() => {
    if (listed && !typing && sent === '') leave()
  }, [listed, typing, sent])

  // An iPad's field leaves its search when anything beside it is touched, a recent search included.
  const picked = useRef({ at: 0, text: '' })
  const picking = () => Date.now() - picked.current.at < PICK_MS
  const submit = (text: string) => {
    if (text.trim() === '') return end()
    setSearch(text)
    void remember(db, text)
    showResults()
  }

  const end = () => {
    // Or the effect above ends the field a second time.
    had.current = false
    endSearch()
    row.current?.end()
  }
  // Back at the results, the move is to the view they were left with, not a search.
  const asked = history.visits.at(-1)?.key === RESULTS && history.move?.view == null
  const request = asked ? history.move?.request : undefined
  // Answers to an older text would frame the wrong places, and the map decides once.
  const answered = places != null && found.search === sent && matches?.search === sent
  return {
    end,
    focused,
    pick: (text) => {
      picked.current = { at: Date.now(), text }
      row.current?.setText(text)
      submit(text)
    },
    row: {
      // iOS has left its search by itself: only the rest is to do.
      onEnd:
        Platform.OS === 'ios'
          ? () => {
              if (picking()) return row.current?.setText(picked.current.text)
              endSearch()
              setSearch('')
            }
          : end,
      onFocus: (now) => {
        setFocused(now)
        if (now) startTyping()
      },
      onSearch: (text) => {
        if (text !== '' || !picking()) setSearch(text)
      },
      onSubmit: submit,
      typing,
    },
    searched: request == null ? undefined : { at: answered ? matchesAt(found.results, places) : undefined, request },
  }
}

/** Where the map draws the results, best first: a route by its block. */
function matchesAt(results: ReturnType<typeof useExplore>['found']['results'], places: Place[]): LonLat[] {
  const at = new Map(places.map((place) => [place.key, place.at]))
  return results.flatMap((result) => {
    const point = at.get(placeKey(result) ?? '')
    return point == null ? [] : [point]
  })
}
