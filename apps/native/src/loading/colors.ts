import { useColorScheme } from 'react-native'

// shortcut: written-out tones for grnyte's violet; #1265's theme module replaces them.
const LOADING_COLORS = {
  dark: { dim: '#cdc4ce', fill: '#36313a', ink: '#e8e0e8' },
  light: { dim: '#4b454d', fill: '#ddd5df', ink: '#1e1a20' },
}

/** The placeholder fill and a row's two text colours, by the device's scheme. */
export function useLoadingColors() {
  return LOADING_COLORS[useColorScheme() === 'dark' ? 'dark' : 'light']
}
