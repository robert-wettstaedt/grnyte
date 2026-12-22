import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { useWindowDimensions } from 'react-native'

type Props = { color: string; symbol: SymbolViewProps['name'] }

/** A 24 dp icon of the Android bar. The symbol is text in a box that does not grow with it, so the text size is divided out. */
export function BarSymbol({ color, symbol }: Props) {
  const { fontScale } = useWindowDimensions()
  return <SymbolView name={symbol} size={24 / fontScale} style={{ height: 24, width: 24 }} tintColor={color} />
}
