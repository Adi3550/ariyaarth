import test from 'node:test';
import assert from 'node:assert/strict';
import { matches } from '../src/lib/search.ts';

const tee = 'Crew-neck T-shirt T-shirts Men Navy';
const track = 'Side-stripe trackpants Trackpants Men Navy';
const vest = 'Ribbed vest Innerwear Women';
const hanky = 'Plain handkerchiefs Handkerchiefs Men';

test('common spellings of T-shirt', () => {
  for (const q of ['tshirt', 't shirt', 'T-Shirts', 'tee', 'tee shirt', 'tshrit', 'tsh']) assert.ok(matches(q, tee), q);
});
test('common spellings of trackpants', () => {
  for (const q of ['track pant', 'trackpant', 'track-pants', 'lower', 'trackpnat', 'navy track pant']) assert.ok(matches(q, track), q);
});
test('innerwear and handkerchief words', () => {
  for (const q of ['inner wear', 'baniyan', 'undergarments', 'innerware']) assert.ok(matches(q, vest), q);
  for (const q of ['hanky', 'rumal', 'hankerchief', 'handkercheif']) assert.ok(matches(q, hanky), q);
});
test('does not match the wrong product', () => {
  assert.ok(!matches('track pant', tee));
  assert.ok(!matches('tshirt', track));
  assert.ok(!matches('red tshirt', tee));
  assert.ok(!matches('socks', hanky));
});
test('an empty search matches everything', () => assert.ok(matches('  ', tee)));
