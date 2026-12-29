import { useWindowDimensions } from 'react-native'

/** The factor of the largest text `StepValue` takes on iOS. Android's own largest is below it. */
const MAX_SCALE = 2.143

/**
 * How wide minus (48), the value and plus (48) are together: close to the value, and the same for each, so that no
 * press moves a button.
 */
export const useStepRoom = () => 96 + 148 * Math.min(MAX_SCALE, Math.max(1, useWindowDimensions().fontScale))
