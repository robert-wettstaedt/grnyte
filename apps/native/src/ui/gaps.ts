/**
 * Entries whose screen comes with a later change, which deletes its names here.
 * No imports: `scripts/ci/native-gaps.mjs` reads this file in plain Node.
 */
export const GAPS = [
  // Editors (#1319)
  'add-area',
  'add-block',
  'add-route',
  'add-parking',
  'edit',
  'edit-topos',
  'edit-line',
  'reorder-blocks',
  'move',
  'move-on-map',
  'merge',
  'delete',
  'select-move',
  'pin-fix',
  'draw-route',
  'add-topos',
  'add-media',
  // Logbook (#1315)
  'log-ascent',
  'ascent-edit',
  'ascent-delete',
  // Profile pages
  'user-page',
  // Route page (#1333)
  'route-page',
  // Moderation (#1318)
  'report',
  'audit-log',
] as const
