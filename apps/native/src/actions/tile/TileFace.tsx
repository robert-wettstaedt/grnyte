import { Column, Row, Text, type RowProps } from '@expo/ui'
import { animation, Animation, contentTransition, frame } from '@expo/ui/swift-ui/modifiers'
import { useReducedMotion } from '../../loading/reducedMotion'
import { shownCount, useIconScale, useTextSize, type TileProps } from './look/look'
import { TileIcon } from './TileIcon'

type Props = Pick<TileProps, 'count' | 'icon' | 'label' | 'selected'> & {
  ink: string
  modifiers?: RowProps['modifiers']
}

/** What a tile shows: its icon with the count, over its label. Android has its own file. */
export function TileFace({ count = 0, icon, ink, label, modifiers = [], selected }: Props) {
  const still = useReducedMotion()
  const size = useTextSize()
  const icons = 22 * useIconScale()
  const savers = shownCount(count)
  return (
    <Column
      alignment="center"
      // Last, so that the ground in `modifiers` blends too.
      modifiers={[...modifiers, animation(Animation.default, !!selected), animation(Animation.default, count)]}
      spacing={2}
    >
      {/* As high as any icon: More's is flat, and its label would stand above the others. */}
      <Row alignment="center" modifiers={[frame({ height: icons + 2 })]} spacing={4}>
        <TileIcon
          color={ink}
          icon={icon}
          modifiers={[still ? contentTransition('opacity') : REPLACED]}
          selected={selected}
          size={icons}
        />
        {savers && (
          <Text
            modifiers={[contentTransition(still ? 'opacity' : 'numericText')]}
            textStyle={{ color: ink, fontSize: size(14), fontWeight: '600' }}
          >
            {savers}
          </Text>
        )}
      </Row>
      <Text numberOfLines={1} textStyle={{ color: ink, fontSize: size(12), fontWeight: '600' }}>
        {label}
      </Text>
    </Column>
  )
}

/** The system's own change between the outlined and the filled icon. */
const REPLACED = contentTransition('symbolEffect', { symbolEffect: { effect: 'replace' } })
