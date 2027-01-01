import { useLocalSearchParams } from 'expo-router'
import { useReader } from '../../account/useReader'
import { useEdit } from '../../forms/edit/EditContext'
import { EditScreen } from '../../forms/edit/EditScreen'
import { m } from '../../paraglide/messages'
import { confirm } from '../../ui/confirm/confirm'
import { toaster } from '../../ui/toast/toaster'
import { LocationField } from './location/section/LocationField'
import { useCurrentSpot } from './location/section/useCurrentSpot'

export function BlockScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { conflicts, onChange, seed, values } = useEdit()
  const { find, locating, pending, stop } = useCurrentSpot((pin) => onChange({ pin }))
  const { imperial } = useReader()
  const pin = values?.pin
  const conflict = conflicts.pin
  return (
    <EditScreen
      // fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
      confirmSave={async () => {
        if (pending()) {
          // It would arrive in a form that has closed.
          toaster.create({ title: m.blocks_add_locating(), type: 'info' })
          return false
        }
        if (pin !== null || seed?.pin == null) return true
        const answer = await confirm({
          action: m.blocks_edit_saveWithoutLocation(),
          message: m.blocks_add_confirmBody(),
          title: m.blocks_edit_confirmTitle(),
        })
        return answer === 'action'
      }}
      location={
        // Not known: nothing to show, and nothing to change by mistake.
        pin === undefined
          ? undefined
          : ({ moves, open }) => (
              <LocationField
                conflict={
                  conflict && {
                    ...conflict,
                    choice: {
                      ...conflict.choice,
                      onPick: (side) => {
                        // The position on its way would replace what is picked here.
                        stop()
                        conflict.choice.onPick(side)
                      },
                    },
                  }
                }
                imperial={imperial}
                locating={locating}
                moves={moves}
                onChange={(at) => onChange({ pin: at })}
                onLocate={() => void find()}
                onPick={() => {
                  stop()
                  open(`/blocks/${id}/edit/location`)
                }}
                value={pin}
              />
            )
      }
      missing={m.blocks_notFound()}
      name={{ hint: m.blocks_add_nameHint(), label: m.blocks_add_nameLabel(), optional: true }}
      path="blocks"
      title={m.blocks_editBlock()}
    />
  )
}
