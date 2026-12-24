import { useWindowDimensions } from 'react-native'

/** The margin iOS gives the rows of a form, and their content: wider from 414 points. */
export const useMargin = () => (useWindowDimensions().width < 414 ? 16 : 20)
