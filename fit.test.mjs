import assert from 'node:assert/strict';
import test from 'node:test';
import { compare, defaults } from './fit.mjs';

test('default configuration fits three of four synthetic profiles', () => {
  assert.deepEqual(compare(defaults).map(row => row.fits), [true, true, true, false]);
});

test('8B profile uses exactly 1 GiB of cache at 8192 tokens', () => {
  const row = compare(defaults)[1];
  assert.equal(row.cache, 1);
  assert.equal(row.weights, 4e9 / 2 ** 30);
  assert.equal(row.total, row.weights + row.cache + row.reserve);
});

test('double the sessions or tokens doubles cache only', () => {
  for (const key of ['sessions', 'tokens']) {
    const twice = compare({...defaults, [key]: defaults[key] * 2});
    compare(defaults).forEach((row, i) => {
      assert.equal(twice[i].cache, row.cache * 2);
      assert.equal(twice[i].weights, row.weights);
    });
  }
});

test('higher weight precision leaves KV cache unchanged', () => {
  const large = compare({...defaults, bits: 16})[2];
  const base = compare(defaults)[2];
  assert.equal(large.weights, base.weights * 4);
  assert.equal(large.cache, base.cache);
  assert.equal(large.fits, false);
});

test('recompute budget before rounding', () => {
  for (const row of compare({...defaults, memory: 4})) {
    assert.equal(row.remaining, 4 - row.total);
    assert.equal(row.fits, row.remaining >= 0);
  }
});

test('reject invalid inputs and out-of-range values', () => {
  for (const value of [null, [], {}, {...defaults, tokens: 0}, {...defaults, bits: 6},
    {...defaults, memory: '12'}, {...defaults, memory: 257}, {...defaults, sessions: 1.2}]) {
    assert.throws(() => compare(value));
  }
});
