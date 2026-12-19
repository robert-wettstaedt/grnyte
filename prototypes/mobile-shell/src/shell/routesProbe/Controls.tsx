// iOS: everything lives in the sheet's native header.
import { Stack } from 'expo-router';

import { SORTS, type RoutesState } from './state';

export function Controls({ s }: { s: RoutesState }) {
  return (
    <>
      <Stack.SearchBar placeholder={`Search ${s.total} routes`} onChangeText={(e) => s.setQuery(e.nativeEvent.text)} hideWhenScrolling={false} placement="integratedButton" />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Menu icon="arrow.up.arrow.down">
          <Stack.Toolbar.Menu inline title="Sort by">
            {SORTS.map((o) => (
              <Stack.Toolbar.MenuAction key={o.key} isOn={s.sort === o.key} onPress={() => s.setSort(o.key)}>
                {o.label}
              </Stack.Toolbar.MenuAction>
            ))}
          </Stack.Toolbar.Menu>
          <Stack.Toolbar.Menu inline title="Order">
            <Stack.Toolbar.MenuAction isOn={s.asc} onPress={() => s.setAsc(true)}>Ascending</Stack.Toolbar.MenuAction>
            <Stack.Toolbar.MenuAction isOn={!s.asc} onPress={() => s.setAsc(false)}>Descending</Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.Button
          icon={s.filters ? 'line.3.horizontal.decrease.circle.fill' : 'line.3.horizontal.decrease.circle'}
          onPress={() => s.setFilters((n) => (n + 1) % 3)}>
          {s.filters > 0 && <Stack.Toolbar.Badge>{String(s.filters)}</Stack.Toolbar.Badge>}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.Toolbar placement="bottom">
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.SearchBarSlot />
      </Stack.Toolbar>
    </>
  );
}
export const InlineControls = (_: { s: RoutesState }) => null;
