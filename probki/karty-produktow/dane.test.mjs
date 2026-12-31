import assert from 'node:assert';
import * as d from './dane.js';
const p = d.seed(), by = id => p.find(x => x.id === id);
// tylko jeden produkt ma błędy: brak masy i zła moc
assert.deepEqual(p.filter(x => d.check(x).length).map(x => x.id), ['NV 10-8']);
assert.deepEqual(d.check(by('NV 10-8')).map(e => e.f + e.c), ['kgbrak', 'kwmoc']);
assert(!d.check({ ...by('NV 10-8'), kw: 4, kg: 64 }).length);
assert.equal(d.check({ ...by('NP 32-125'), dn2: 80 })[0].c, 'dn');
assert.equal(d.check({ ...by('NP 32-125'), q: NaN })[0].c, 'brak');
// publikacja wymaga i danych, i zatwierdzenia
assert(d.live(by('NP 80-200'), 'pl') && !d.live(by('NP 80-200'), 'de'));
// dobór: krzywa przechodzi przez punkt pracy, wybiera najmniejszy silnik
for (const x of p) assert(Math.abs(d.curve(x, x.q) - x.h) < 1e-9);
assert.equal(d.pick(p, 25, 30).id, 'NP 40-160');
assert.equal(d.pick(p, 400, 90), null);
for (const l of d.LANGS) for (const x of p) { const s = d.seo(x, l); assert(s.title.length <= 65, s.title + s.title.length); assert(s.desc.length <= 160, s.desc.length + l); }
assert(d.describe(by('NP 32-125'), 'pl')[1].startsWith('Korpus z żeliwa'));
assert(d.describe(by('NV 5-10'), 'pl')[1].startsWith('Korpus ze stali'));
assert.equal(d.csv(p).split('\r\n').length, 9);
// automat: przypomnienie raz po 3 dniach, zamknięcie po 7
let s = d.seedLeads(); s = d.nextDay(s);
assert(s.items.find(i => i.id === 2).reminded && s.items.find(i => i.id === 1).late && s.log.length === 6);
assert(d.nudge(s, 2).items.find(i => i.id === 2).nudged);
s = d.nextDay(s); assert.equal(s.log.filter(l => l.c === 'remind').length, 2);
for (let i = 0; i < 6; i++) s = d.nextDay(s);
assert.equal(s.items.filter(i => i.st === 'silent').length, 3);
s = d.addLead(s, { co: 'X', land: 'DE', prod: 'NV 5-10', qty: 1 }); assert.equal(s.log[0].who, 'Tomek');
s = d.move(s, s.items[0].id, 'quoted', 500); assert.equal(s.items[0].price, 500); assert.equal(s.items[0].since, s.day);
assert.deepEqual([d.parse('5,120', 'en'), d.parse('7,5', 'en'), d.parse('7,5', 'pl'), d.parse('5 120', 'pl'), d.parse('abc', 'pl'), d.parse('-5', 'pl'), d.parse('', 'pl')], [5120, 7.5, 7.5, 5120, null, null, null]);
assert.equal(d.check({ ...by('NP 40-160'), kw: 2.2 })[0].c, 'moc');
// proporcje i dobór tylko z opublikowanych
const np = by('NP 50-160'), err = o => d.check({ ...np, ...o }).map(e => e.f + e.c);
assert.deepEqual(err({ dn1: 300, dn2: 300 }), ['dn1duzy', 'dn2duzy']);
assert.deepEqual([err({ H: 200 }), err({ L: 300 }), err({ L: 80 })], [['Hmin'], ['Lmin'], ['Lzakres']]);
assert.equal(d.check({ ...by('NV 20-6'), dn1: 65 })[0].v, 50); assert.equal(d.check({ ...by('NV 20-6'), L: 2000 })[0].c, 'max');
assert.equal(d.pick(p, 150, 50, 'pl').id, 'NP 80-200'); assert.equal(d.pick(p, 150, 50, 'de'), null);
{ let q = d.move(d.seedLeads(), 2, 'talk'); for (let i = 0; i < 9; i++) q = d.nextDay(q); assert.equal(q.items.find(i => i.id === 2).st, 'talk'); }
console.log('ok');
