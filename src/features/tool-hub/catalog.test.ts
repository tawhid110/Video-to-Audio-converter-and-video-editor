import test from 'node:test';
import assert from 'node:assert/strict';
import {TOOL_NAV_ITEMS} from '../../app/navigation';
import {HERO_PRIMARY_TILE, HERO_SIDE_TILES, HUB_SECTIONS} from './catalog';

test('every hub tile maps to a valid registered tool ID and has unique IDs', () => {
  const validToolIds = new Set(TOOL_NAV_ITEMS.map((item) => item.id));
  const allTiles = [
    HERO_PRIMARY_TILE,
    ...HERO_SIDE_TILES,
    ...HUB_SECTIONS.flatMap((section) => section.items),
  ];

  const seenIds = new Set<string>();
  for (const tile of allTiles) {
    assert.ok(validToolIds.has(tile.toolId), `Unknown toolId: ${tile.toolId}`);
    assert.ok(!seenIds.has(tile.id), `Duplicate tile id: ${tile.id}`);
    seenIds.add(tile.id);
  }
});

test('each hub category section contains 4 tiles for balanced 4-column grid alignment', () => {
  for (const section of HUB_SECTIONS) {
    assert.equal(section.items.length, 4, `Section ${section.title} should have 4 tiles`);
  }
});
