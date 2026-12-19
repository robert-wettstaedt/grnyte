import { useMemo, useState } from 'react';

import { BLOCKS, type Route } from '@/shell/listProbe/data';

export type SortKey = 'grade' | 'name' | 'rating' | 'distance';
export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'grade', label: 'Grade' },
  { key: 'name', label: 'Name' },
  { key: 'rating', label: 'Rating' },
  { key: 'distance', label: 'Distance' },
];
const ALL: Route[] = BLOCKS.flatMap((b) => b.data);
const GRADE_ORDER = ['4', '5', '5+', '6A', '6A+', '6B', '6B+', '6C', '7A', '7A+', '7B', '7C', '8A'];

export function useRoutesState() {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('grade');
  const [asc, setAsc] = useState(true);
  const [filters, setFilters] = useState(0);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? ALL.filter((r) => r.name.toLowerCase().includes(q)) : ALL.slice();
    const cmp = (a: Route, b: Route) =>
      sort === 'grade' ? GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade)
      : sort === 'name' ? a.name.localeCompare(b.name)
      : sort === 'rating' ? a.stars - b.stars
      : a.n - b.n;
    list.sort((a, b) => (asc ? cmp(a, b) : -cmp(a, b)));
    return list;
  }, [query, sort, asc]);
  return { query, setQuery, sort, setSort, asc, setAsc, filters, setFilters, rows, total: ALL.length };
}
export type RoutesState = ReturnType<typeof useRoutesState>;
export const sortLabel = (s: RoutesState) => `${SORTS.find((x) => x.key === s.sort)!.label} ${s.asc ? '↑' : '↓'}`;
