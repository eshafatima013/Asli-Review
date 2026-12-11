import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyseRules, detectLanguage, claimsRules } from '../src/ai/rules.js';

const neg = (a, k) => a.aspects.some((x) => x.aspect === k && x.polarity === 'neg');
const pos = (a, k) => a.aspects.some((x) => x.aspect === k && x.polarity === 'pos');

test('Roman Urdu: praise and complaint in one sentence are split', () => {
  const a = analyseRules('Quality achi hai lekin size bohat tight hai', 3);
  assert.equal(a.fit, 'tight');
  assert.ok(neg(a, 'fit'));
  assert.ok(pos(a, 'fabric'));
  assert.equal(a.language, 'roman_urdu');
});
test('Urdu script complaint', () => {
  const a = analyseRules('کرتا اچھا ہے لیکن سائز تنگ ہے', 3);
  assert.equal(a.fit, 'tight');
  assert.equal(a.language, 'urdu');
});
test('colour mismatch vs photo', () => {
  assert.ok(neg(analyseRules('Photo mein mint tha, asal mein rang zyada green hai', 3), 'colour'));
  assert.ok(pos(analyseRules('Colour wesa hi jaisa photo mein tha', 5), 'colour'));
});
test('loose threads are stitching, not fit', () => {
  const a = analyseRules('Stitching is poor, loose threads everywhere', 2);
  assert.equal(a.fit, null);
  assert.ok(neg(a, 'stitching'));
});
test('late delivery', () => assert.ok(neg(analyseRules('Delivery bohat late thi', 3), 'delivery')));
test('english detection', () => assert.equal(detectLanguage('Great kurta, fits well'), 'english'));
test('listing claims', () => {
  const c = claimsRules('Relaxed fit, true to size. Premium cotton-silk blend fabric. Colour: jet black.');
  assert.ok(c.find((x) => x.aspect === 'fit'));
  assert.ok(c.find((x) => x.aspect === 'colour'));
  assert.ok(c.find((x) => x.aspect === 'fabric'));
});
