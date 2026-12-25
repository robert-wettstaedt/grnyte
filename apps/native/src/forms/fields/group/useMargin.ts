import { useWindowDimensions } from 'react-native'

/** The margin iOS gives the cards of a form: wider from 414 points. */
export const useMargin = () => (useWindowDimensions().width < 414 ? 16 : 20)

/** What iOS keeps free at both ends of a form's row, for a row that draws its own to take a tap there. */
export const ROW_INSET = 20
