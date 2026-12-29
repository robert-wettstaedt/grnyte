import { SheetField } from '../sheet/SheetField'
import { longestNote, ratingHint, starNames, type RatingFieldProps } from './rating'
import { RatingPicker } from './RatingPicker'
import { RatingStars } from './RatingStars'

/** One to three stars, set in a sheet. */
export function RatingField(props: RatingFieldProps) {
  const { optional, value } = props
  return (
    <SheetField
      {...props}
      hint={ratingHint(value)}
      picker={(onPick) => <RatingPicker {...props} onChange={onPick} />}
      room={longestNote(optional)}
      spoken={starNames().find(({ stars }) => stars === value)?.name ?? ''}
    >
      <RatingStars value={value} />
    </SheetField>
  )
}
