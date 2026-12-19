import { useSyncExternalStore } from 'react';

/** Scratch state shared by the sheet probes (#1264): which option, map taps, detent events. */
type Probe = { option: 'A' | 'A2' | 'B'; mapTaps: number; detent: string; bPlace: string | null; listPressedAt: number; results: string[]; accessory: string | null };
let state: Probe = { option: 'A', mapTaps: 0, detent: '-', bPlace: null, listPressedAt: 0, results: [], accessory: null };
const listeners = new Set<() => void>();

export function setProbe(patch: Partial<Probe>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function useProbe(): Probe {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}
export function probe() {
  return state;
}
