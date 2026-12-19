// Android: the form sheet has no native header, so search and chips sit at the top of the content.
import {
  DockedSearchBar, DropdownMenu, FilterChip, Host, Icon, SelectableDropdownMenuItem, Text as CText,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth, padding } from '@expo/ui/jetpack-compose/modifiers';
import { useState } from 'react';
import { View } from 'react-native';

import { SORTS, sortLabel, type RoutesState } from './state';

export const Controls = (_: { s: RoutesState }) => null;

export function InlineControls({ s }: { s: RoutesState }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 4, paddingBottom: 4 }}>
      <Host matchContents={{ vertical: true }} style={{ width: '100%' }}>
        <DockedSearchBar onQueryChange={s.setQuery} modifiers={[fillMaxWidth(), padding(16, 0, 16, 0)]}>
          <DockedSearchBar.Placeholder><CText>{`Search ${s.total} routes`}</CText></DockedSearchBar.Placeholder>
          <DockedSearchBar.LeadingIcon><Icon source={require('../../../assets/icons/search.xml')} size={24} /></DockedSearchBar.LeadingIcon>
        </DockedSearchBar>
      </Host>
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
        <Host matchContents>
          <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
            <DropdownMenu.Trigger>
              <FilterChip selected={false} onClick={() => setOpen(true)}>
                <FilterChip.Label><CText>{sortLabel(s)}</CText></FilterChip.Label>
                <FilterChip.TrailingIcon><Icon source={require('../../../assets/icons/arrow_drop_down.xml')} size={18} /></FilterChip.TrailingIcon>
              </FilterChip>
            </DropdownMenu.Trigger>
            <DropdownMenu.Items>
              {SORTS.map((o) => (
                <SelectableDropdownMenuItem key={o.key} selected={s.sort === o.key} onClick={() => { s.setSort(o.key); setOpen(false); }}>
                  <SelectableDropdownMenuItem.Text><CText>{o.label}</CText></SelectableDropdownMenuItem.Text>
                </SelectableDropdownMenuItem>
              ))}
              <SelectableDropdownMenuItem selected={s.asc} onClick={() => { s.setAsc(true); setOpen(false); }}><SelectableDropdownMenuItem.Text><CText>Ascending</CText></SelectableDropdownMenuItem.Text></SelectableDropdownMenuItem>
              <SelectableDropdownMenuItem selected={!s.asc} onClick={() => { s.setAsc(false); setOpen(false); }}><SelectableDropdownMenuItem.Text><CText>Descending</CText></SelectableDropdownMenuItem.Text></SelectableDropdownMenuItem>
            </DropdownMenu.Items>
          </DropdownMenu>
        </Host>
        <Host matchContents>
          <FilterChip selected={s.filters > 0} onClick={() => s.setFilters((n) => (n + 1) % 3)}>
            <FilterChip.LeadingIcon><Icon source={require('../../../assets/icons/filter_list.xml')} size={18} /></FilterChip.LeadingIcon>
            <FilterChip.Label><CText>{s.filters > 0 ? `Filters · ${s.filters}` : 'Filters'}</CText></FilterChip.Label>
          </FilterChip>
        </Host>
      </View>
    </View>
  );
}
