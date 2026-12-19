import { createContext, use, useState, type ReactNode } from 'react';

export type BarVariant = 'native' | 'pill';
export type LabelMode = 'labels' | 'icons';
export type ProfileIcon = 'person' | 'avatar';

type ShellSettings = {
  variant: BarVariant;
  labels: LabelMode;
  profileIcon: ProfileIcon;
  set: (next: Partial<Omit<ShellSettings, 'set'>>) => void;
};

const Ctx = createContext<ShellSettings | null>(null);

export function ShellSettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({
    variant: 'pill' as BarVariant,
    labels: 'labels' as LabelMode,
    profileIcon: 'person' as ProfileIcon,
  });
  return (
    <Ctx value={{ ...state, set: (next) => setState((s) => ({ ...s, ...next })) }}>{children}</Ctx>
  );
}

export function useShellSettings() {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('ShellSettingsProvider missing');
  return ctx;
}

/** Bottom space a tab root must leave free for a floating bar. */
const BarInsetCtx = createContext(0);
export const BarInsetProvider = BarInsetCtx;
export function useBarInset() {
  return use(BarInsetCtx);
}
