import { useMaterialColors } from "@expo/ui/jetpack-compose";
import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabTriggerSlotProps,
} from "expo-router/ui";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BarInsetProvider, useShellSettings } from "./settings";
import { TabIcon } from "./TabIcon";
import { TABS, useRail, type TabDef } from "./tabs";

/** grnyte violet, oklch(0.55 0.18 313). Material 3 derives the whole palette from it. */
const SEED = "#7b45a8";

type BarColors = {
  container: string;
  indicator: string;
  onIndicator: string;
  idle: string;
  outline: string;
};

function useBarColors(): BarColors {
  const scheme = useColorScheme();
  // Plain hex values in JS, so a theme change re-renders correctly
  // (PlatformColor references kept the light palette after a runtime switch).
  const m = useMaterialColors({ seedColor: SEED, colorScheme: scheme ?? undefined });
  return {
    container: m.surfaceContainer,
    indicator: m.secondaryContainer,
    onIndicator: m.onSecondaryContainer,
    idle: m.onSurfaceVariant,
    outline: m.outlineVariant,
  };
}

const PILL_HEIGHT = 64;

/**
 * Headless expo-router/ui tabs. Compact windows: a floating pill inset from the edges.
 * Width >= 840 and height >= 480: a Material navigation rail on the leading edge.
 * Same navigator in both shapes, so a resize or fold never remounts the tab stacks.
 */
export function CustomTabs() {
  const c = useBarColors();
  const { width, height } = useWindowDimensions();
  const sheetOpen = usePathname().startsWith("/explore/place");
  const insets = useSafeAreaInsets();
  const rail = useRail(width, height);
  const { labels, profileIcon } = useShellSettings();
  const showLabels = labels === "labels";

  const barInset = rail ? 0 : insets.bottom + 12 + PILL_HEIGHT + 12;

  const triggers = TABS.map((tab) => (
    <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
      {rail ? (
        <RailItem tab={tab} c={c} avatar={profileIcon === "avatar"} />
      ) : (
        <PillItem
          tab={tab}
          c={c}
          showLabel={showLabels}
          avatar={profileIcon === "avatar"}
        />
      )}
    </TabTrigger>
  ));

  return (
    <Tabs style={{ flex: 1, flexDirection: rail ? "row" : "column" }}>
      {rail ? (
        <TabList
          style={[
            styles.rail,
            { paddingTop: insets.top + 44, backgroundColor: c.container },
          ]}
        >
          {triggers}
        </TabList>
      ) : null}
      <BarInsetProvider value={barInset}>
        <TabSlot style={{ flex: 1 }} />
      </BarInsetProvider>
      {!rail ? (
        <TabList
          style={[
            styles.pill,
            // The plan: the open sheet covers the tab bar, so the pill hides while a place is open.
            sheetOpen && { display: "none" },
            {
              bottom: insets.bottom + 12,
              left: Math.max(16, (width - 420) / 2),
              right: Math.max(16, (width - 420) / 2),
              backgroundColor: c.container,
              borderColor: c.outline,
            },
          ]}
        >
          {triggers}
        </TabList>
      ) : null}
    </Tabs>
  );
}

// expo-router types ref as RefAttributes<typeof View> (a function type), so drop it here.
type ItemProps = Omit<TabTriggerSlotProps, "ref"> & {
  tab: TabDef;
  c: BarColors;
  avatar: boolean;
  showLabel?: boolean;
};

function PillItem({ tab, c, avatar, showLabel, isFocused, ...rest }: ItemProps) {
  const color = isFocused ? c.onIndicator : c.idle;
  return (
    <Pressable
      {...rest}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      style={styles.pillItem}
    >
      <View
        style={[
          styles.pillIndicator,
          showLabel ? styles.pillIndicatorWide : null,
          { backgroundColor: isFocused ? c.indicator : "transparent" },
        ]}
      >
        <TabIcon
          tab={tab}
          color={color}
          avatar={avatar}
          focused={!!isFocused}
        />
        {showLabel ? (
          <Text
            style={[
              styles.label,
              { color, fontWeight: isFocused ? "700" : "500" },
            ]}
          >
            {tab.label}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function RailItem({ tab, c, avatar, isFocused, ...rest }: ItemProps) {
  const color = isFocused ? c.onIndicator : c.idle;
  return (
    <Pressable {...rest} accessibilityRole="tab" style={styles.railItem}>
      <View
        style={[
          styles.railIndicator,
          { backgroundColor: isFocused ? c.indicator : "transparent" },
        ]}
      >
        <TabIcon
          tab={tab}
          color={color}
          avatar={avatar}
          focused={!!isFocused}
        />
      </View>
      <Text
        style={[
          styles.label,
          { color: c.idle, fontWeight: isFocused ? "700" : "500" },
        ]}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: "absolute",
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
  },
  pillItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
  pillIndicator: {
    overflow: "hidden",
    height: 48,
    minWidth: 64,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  pillIndicatorWide: { paddingHorizontal: 14, gap: 1 },
  label: { fontSize: 11, marginTop: 2 },
  rail: {
    width: 96,
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 12,
  },
  railItem: { alignItems: "center", width: 80, gap: 4 },
  railIndicator: {
    overflow: "hidden",
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
