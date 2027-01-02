import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { FormBar } from '../forms/actions/FormBar'
import { EditNotice } from '../forms/row/EditNotice'
import { useEditable } from '../forms/row/useEditable'
import { useKeyboardOverlap } from '../forms/useKeyboard'
import { useLeaveGuard } from '../forms/useLeaveGuard'
import { LoadingScreen } from '../loading/screen/LoadingScreen'
import { m } from '../paraglide/messages'
import { PlacePicker } from '../picker/PlacePicker'
import { useGroupColors } from '../ui/group'
import { ContentNotice } from '../ui/notice/ContentNotice'
import { readNotice } from '../ui/notice/readNotice'
import { Destination } from './Destination'
import { READ_MOVING } from './device/moving'
import type { Moving } from './rules'
import { useDestinations } from './useDestinations'
import { useMove } from './useMove'

const MISSING = { area: m.areas_notFound, block: m.blocks_notFound, route: m.routes_notFound }

/** Below this a window has no room for the list between the search and a bar above the keyboard: a phone on its side. */
const LOW = 480

/** Picks a new parent for an area, a sector, a block or a route: places are opened, and one button moves it there. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules and save have tests, checked on devices
export function MoveScreen({ kind }: { kind: Moving['kind'] }) {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { page } = useGroupColors()
  const [bar, setBar] = useState(0)
  const { onLayout, overlap: keyboard } = useKeyboardOverlap()
  const lift = useWindowDimensions().height < LOW ? 0 : keyboard
  const { row, state } = useEditable(READ_MOVING[kind], id, (access, { regionFk }) =>
    canEditArea(access, { regionFk, type: null }),
  )
  const moving = state === 'ready' ? (row ?? undefined) : undefined
  const { broken, items, open, path, query, retry, search, target, whole } = useDestinations(moving)
  // Of this page's own route: what lies over it by then stays.
  const { cancel: close } = useLeaveGuard(false)
  const { busy, move } = useMove(moving, MISSING[kind](), close)

  const title = moving ? m.moves_titleNamed({ name: moving.name }) : m.moves_moveTo()
  if (state === 'denied' || state === 'missing')
    return <EditNotice missing={MISSING[kind]()} onCancel={close} state={state} title={title} />
  return (
    <LoadingScreen>
      <FormBar onCancel={close} title={title} />
      <View onLayout={onLayout} style={{ backgroundColor: page, flex: 1 }}>
        {broken ? (
          <ContentNotice announce {...readNotice('failed', retry)} />
        ) : (
          <PlacePicker
            covered={Math.max(bar + lift, keyboard)}
            emptyLabel={m.moves_emptyHere()}
            items={items}
            onJump={open}
            onOpen={open}
            onSearch={search}
            path={path}
            placeholder={kind === 'route' ? m.moves_searchBlocks() : m.moves_searchAreas()}
            query={query}
            settled={whole}
          />
        )}
        <Destination
          busy={busy}
          lift={lift}
          onHeight={setBar}
          onMove={() => {
            if (target && 'name' in target) void move(target)
          }}
          // The empty level is read out already, and a second announcement would cut it off.
          quiet={whole && items.length === 0}
          target={target}
        />
      </View>
    </LoadingScreen>
  )
}
