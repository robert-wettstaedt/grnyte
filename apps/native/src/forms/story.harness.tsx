import { useRef, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { Refusal } from '../auth/api'
import { nothing } from '../auth/story.harness'
import { LocationField } from '../blocks/form/location/section/LocationField'
import { useTheme } from '../theme/useTheme'
import { ConfirmHost } from '../ui/confirm/ConfirmHost'
import { CheckContext } from './fields/check/CheckContext'
import { AscentTypeField } from './fields/choice/AscentTypeField'
import { MenuField } from './fields/choice/MenuField'
import { FONT_LADDER } from './fields/grade/fixture'
import { GradeField } from './fields/grade/GradeField'
import { FieldGroup } from './fields/group/FieldGroup'
import { NumberField } from './fields/number/NumberField'
import { PageField } from './fields/page/PageField'
import { DateField } from './fields/tapped/date/DateField'
import { RatingField } from './fields/tapped/rating/RatingField'
import { ToggleField } from './fields/tapped/ToggleField'
import { TextField } from './fields/text/TextField'
import { FormBody } from './FormBody'
import { useFormCheck } from './useFormCheck'

const FIELDS = [
  'name',
  'notes',
  'grade',
  'rating',
  'type',
  'ascent',
  'degrees',
  'middle',
  'date',
  'rough',
  'pin',
  'year',
  'last',
]
const SPOT = { estimated: false, lat: 47.9959, long: 7.8522 }

/** A long form with a field of each kind. A button per field refuses it, as a server does. */
export function RefusingForm() {
  const colors = useTheme()
  const [refusal, setRefusal] = useState<Refusal>()
  const [name, setName] = useState('Egg')
  const [located, setLocated] = useState(true)
  const field = useRef('')
  const { check, press, target } = useFormCheck(
    { label: 'Save', onPress: () => setRefusal({ code: 'refused', field: field.current }) },
    refusal,
  )
  const buttons = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {FIELDS.map((each) => (
        <Pressable
          key={each}
          onPress={() => {
            field.current = each
            press()
          }}
          testID={`refuse-${each}`}
        >
          <Text allowFontScaling={false} style={{ color: colors.tint, padding: 4 }}>
            {each}
          </Text>
        </Pressable>
      ))}
    </View>
  )
  return (
    <>
      <FormBody busy={false} pinned={buttons} target={target} title="Sample form">
        <CheckContext value={check}>
          <FieldGroup>
            <TextField label="Name" name="name" onChangeText={setName} value={name} />
            <PageField label="Notes" name="notes" onOpen={nothing} optional value="Start on the left." />
          </FieldGroup>
          <FieldGroup>
            <GradeField grades={FONT_LADDER} label="Grade" name="grade" onChange={nothing} scale="FB" value={8} />
            <RatingField label="Rating" name="rating" onChange={nothing} value={2} />
          </FieldGroup>
          <FieldGroup>
            <AscentTypeField name="ascent" onChange={nothing} value="flash" />
          </FieldGroup>
          {/* From the form's end, this card is where iOS keeps the height of a row it has scrolled away. */}
          <FieldGroup>
            <MenuField
              label="Type"
              name="type"
              onChange={nothing}
              options={[
                { label: 'Flash', value: 'flash' },
                { label: 'Redpoint', value: 'redpoint' },
              ]}
              value="flash"
            />
            <NumberField label="Degrees" max={40} min={-10} name="degrees" onChange={nothing} step={2} value={8} />
          </FieldGroup>
          {['Path', 'Middle', 'Start'].map((label) => (
            <FieldGroup key={label}>
              <TextField label={label} name={label.toLowerCase()} onChangeText={nothing} value="Your text" />
            </FieldGroup>
          ))}
          <FieldGroup>
            <DateField label="Date" max="2026-12-24" name="date" onChange={nothing} value="2026-12-23" />
            <ToggleField label="Rough guess" name="rough" onChange={nothing} value={false} />
          </FieldGroup>
          <LocationField
            imperial={false}
            locating={false}
            onChange={() => setLocated(false)}
            onLocate={() => setLocated(true)}
            onPick={nothing}
            value={located ? SPOT : null}
          />
          <FieldGroup>
            <NumberField label="Year" max={2026} min={1950} name="year" onChange={nothing} value={1998} />
            <TextField label="Last" name="last" onChangeText={nothing} value="Your text" />
          </FieldGroup>
        </CheckContext>
      </FormBody>
      <ConfirmHost />
    </>
  )
}
