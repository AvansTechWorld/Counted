/* Unit tests for the pure helpers in assets/core.js.
   Run with: npm test  (node --test, no dependencies) */
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../assets/core.js');

test('num reads numbers and falls back to 0', () => {
  assert.equal(core.num('12'), 12);
  assert.equal(core.num('3.5'), 3.5);
  assert.equal(core.num(7), 7);
  assert.equal(core.num(''), 0);
  assert.equal(core.num('many'), 0);
  assert.equal(core.num(undefined), 0);
});

test('fmt rounds to 2 decimals and groups thousands', () => {
  assert.equal(core.fmt(2), '2');
  assert.equal(core.fmt(1234.567), '1,234.57');
  assert.equal(core.fmt(0), '0');
});

test('esc neutralises markup from item names', () => {
  assert.equal(core.esc('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(core.esc(`5" pipe & 'x'`), '5&quot; pipe &amp; &#39;x&#39;');
  assert.equal(core.esc(null), '');
});

test('parse splits a clear count from the name', () => {
  assert.deepEqual(core.parse('Chairs 12'), { name: 'Chairs', qty: 12 });
  assert.deepEqual(core.parse('Chairs x12'), { name: 'Chairs', qty: 12 });
  assert.deepEqual(core.parse('Chairs, 12'), { name: 'Chairs', qty: 12 });
  assert.deepEqual(core.parse('12x Chairs'), { name: 'Chairs', qty: 12 });
  assert.deepEqual(core.parse('  Whiteboard   12 '), { name: 'Whiteboard', qty: 12 });
  assert.deepEqual(core.parse('Bolts: 250'), { name: 'Bolts', qty: 250 });
});

test('parse keeps numbers that belong to the name', () => {
  assert.deepEqual(core.parse('9V battery'), { name: '9V battery', qty: 1 });
  assert.deepEqual(core.parse('5 gallon bucket'), { name: '5 gallon bucket', qty: 1 });
  assert.deepEqual(core.parse('Shelf 3'), { name: 'Shelf 3', qty: 1 });
  assert.deepEqual(core.parse('Room 2 mop'), { name: 'Room 2 mop', qty: 1 });
});

test('parse leaves a bare name at a quantity of one', () => {
  assert.deepEqual(core.parse('Laptop'), { name: 'Laptop', qty: 1 });
  assert.deepEqual(core.parse('   '), { name: '', qty: 1 });
});

test('parseCSV handles quotes, commas and line endings', () => {
  assert.deepEqual(core.parseCSV('name,qty\nChairs,12\n'), [['name', 'qty'], ['Chairs', '12']]);
  assert.deepEqual(core.parseCSV('name,note\r\n"Chairs, red",4\r\n'), [['name', 'note'], ['Chairs, red', '4']]);
  assert.deepEqual(core.parseCSV('name,note\n"say ""hi""",1'), [['name', 'note'], ['say "hi"', '1']]);
  assert.deepEqual(core.parseCSV(''), []);
});

test('csvQty reads qty or quantity and ignores blank cells', () => {
  assert.equal(core.csvQty({ qty: '3' }), '3');
  assert.equal(core.csvQty({ quantity: '8' }), '8');
  assert.equal(core.csvQty({ qty: '', quantity: '7' }), '7');
  assert.equal(core.csvQty({}), 0);
});

test('cc quotes a field only when a CSV reader needs it', () => {
  assert.equal(core.cc('Chairs'), 'Chairs');
  assert.equal(core.cc('Chairs, red'), '"Chairs, red"');
  assert.equal(core.cc('say "hi"'), '"say ""hi"""');
  assert.equal(core.cc(null), '');
});
