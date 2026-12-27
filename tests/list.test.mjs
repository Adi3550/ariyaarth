import test from 'node:test';
import assert from 'node:assert/strict';
import { add, message } from '../src/lib/list.ts';

const a = { slug: 'a', name: 'Crew T-shirt', colour: 'Navy', size: 'M', packs: 2, pack: 12 };

test('the same product, colour and size adds up', () => {
  const l = add(add([], a), { ...a, packs: 3 });
  assert.equal(l.length, 1);
  assert.equal(l[0].packs, 5);
});
test('a different size is its own line', () => assert.equal(add([a], { ...a, size: 'L' }).length, 2));
test('one organised message', () => {
  const m = message([a, { ...a, name: 'Joggers', colour: '', size: '', packs: 1, pack: null }], { shop: ' Star & Sons ', town: 'Margao' });
  assert.equal(
    m,
    'Hello AriyaArth, please send me prices for:\n\n1. Crew T-shirt\n   Navy, size M\n   2 packs (24 pieces)\n2. Joggers\n   Any colour and size\n   1 pack\n\nShop: Star & Sons\nTown: Margao',
  );
});
