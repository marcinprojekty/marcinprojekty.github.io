import assert from 'node:assert/strict';
import { layout, price, clean, addCorner, removeCorner, setLength, hitsHouse, sideLength, PRESETS } from './calc.js';
const base = { gates: [], style: 'privacy', height: 6, colour: 'white', removeOld: false };

let s = { ...base, pts: [[0, 0], [64, 0]] }, l = layout(s);
assert.equal(l.sections, 8); assert.deepEqual(l.posts, { end: 2, corner: 0, gate: 0, line: 7 });
assert.deepEqual([price(s, l).subtotal, price(s, l).tax, price(s, l).total], [3712, 483, 4195]);
assert.equal(layout({ ...s, pts: [[0, 0], [65, 0]] }).sections, 9);                       // a foot over means one more section

s = { ...base, ...PRESETS.yard }; l = layout(s);                                             // 10 + 53 + 50 + 53 + 10, one 4 ft gate
assert.equal(l.total, 176); assert.equal(l.fence, 172); assert.equal(l.posts.corner, 4); assert.equal(l.posts.gate, 2);
assert.equal(l.postCount, l.sections + 1 /* gate */ + 1);                                    // an open chain has one more post than bays

l = layout({ ...base, pts: [[0, 0], [20, 0]], gates: [{ type: 'walk', side: 0, at: 0 }, { type: 'walk', side: 0, at: 0.05 }, { type: 'drive', side: 0, at: 1 }] });
const g = l.sides[0].gates; assert.equal(l.misfits.length, 0); assert.ok(g[0].b <= g[1].a && g[1].b <= g[2].a && g[2].b <= 20);
assert.deepEqual(layout({ ...base, pts: [[0, 0], [6, 0]], gates: [{ type: 'drive', side: 0, at: 0.5 }] }).misfits, [0]); // too wide: reported, not drawn

s = { ...base, pts: [[0, 0], [40, 0]], gates: [{ type: 'walk', side: 0, at: 0.75 }] };
const cut = addCorner(s, 0, [20, 0]); assert.deepEqual(cut.gates[0], { type: 'walk', side: 1, at: 0.5 });
assert.deepEqual(removeCorner(cut, 1), s); assert.equal(removeCorner(s, 0), s);
const lens = (x) => x.pts.slice(1).map((_, i) => Math.round(sideLength(x.pts, i)));
assert.deepEqual(lens(setLength(cut, 0, 33)), [33, 7]);
const yard = { ...base, ...PRESETS.yard }, ends = (x) => [x.pts[0], x.pts.at(-1)];
for (const [side, feet, want] of [[0, 7, [7, 53, 47, 53, 10]], [1, 60, [10, 60, 50, 60, 10]], [2, 40, [5, 53, 40, 53, 5]], [2, 70, [20, 53, 70, 53, 20]], [3, 40, [10, 40, 50, 40, 10]], [4, 20, [10, 53, 60, 53, 20]]]) {
  const x = setLength(yard, side, feet); assert.deepEqual(lens(x), want); assert.deepEqual(ends(x), ends(yard)); assert.ok(!hitsHouse(x.pts)); // both ends stay on the house
}
assert.equal(setLength(yard, 2, 30), null); // narrower than the house
assert.ok(!hitsHouse(yard.pts)); assert.ok(hitsHouse([[-25, -8], [25, -8]])); assert.ok(hitsHouse([[-25, -30], [25, 0]])); assert.ok(!hitsHouse([[0, -8], [0, 45]]));
assert.deepEqual([price({ ...yard, height: 4, colour: 'clay' }, layout(yard)).lines[1].amount, price(yard, layout(yard)).lines[1].amount], [441, 540]);
assert.deepEqual(lens(setLength({ ...base, ...PRESETS.corner }, 0, 30)), [30, 50]);

assert.equal(clean(null), null); assert.equal(clean({ pts: [[0, 0], ['x', 1]] }), null); assert.equal(clean({ pts: [[0, 0], [0, 0]] }), null);
const c = clean({ pts: [[0, 0], [30, 0]], style: 'constructor', height: 99, gates: [{ type: '<b>', side: 7, at: 5 }] });
assert.deepEqual([c.style, c.height, c.gates[0]], ['privacy', 6, { type: 'walk', side: 0, at: 1 }]);
console.log('calc ok');
