export type BarColors = { container: string; idle: string; indicator: string; onIndicator: string }

// shortcut: Material's tonal-spot roles for grnyte's violet (#7b45a8), written out; #1265's theme module replaces them.
export const BAR_COLORS: { dark: BarColors; light: BarColors } = {
  dark: {
    container: '#221e24',
    idle: '#cdc4ce',
    indicator: '#4e4256',
    onIndicator: '#eeddf6',
  },
  light: {
    container: '#f4ebf3',
    idle: '#4b454d',
    indicator: '#eeddf6',
    onIndicator: '#4e4256',
  },
}
