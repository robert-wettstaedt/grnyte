import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';

import { CustomTabs } from '@/shell/CustomTabs';
import { I18nProvider } from '@/shell/i18n';
import { ShellSettingsProvider, useShellSettings } from '@/shell/settings';
import { StockTabs } from '@/shell/StockTabs';

function Shell() {
  const { variant } = useShellSettings();
  // The custom bar is Android-only (its Material colours come from Jetpack Compose).
  return variant === 'native' || Platform.OS === 'ios' ? <StockTabs /> : <CustomTabs />;
}

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <I18nProvider>
        <ShellSettingsProvider>
          <Shell />
        </ShellSettingsProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
