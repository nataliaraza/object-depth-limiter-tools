import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limitDepth, DEPTH_LIMIT_SENTINEL } from '../src/core.js';

test('returns primitives unchanged', () => {
  assert.equal(limitDepth(42, 3), 42);
  assert.equal(limitDepth('hello', 3), 'hello');
  assert.equal(limitDepth(null, 3), null);
  assert.equal(limitDepth(undefined, 3), undefined);
  assert.equal(limitDepth(true, 3), true);
});

test('maxDepth 0 replaces a traversable root with the sentinel', () => {
  assert.equal(limitDepth({ a: 1 }, 0), DEPTH_LIMIT_SENTINEL);
  assert.equal(limitDepth([1, 2], 0), DEPTH_LIMIT_SENTINEL);
});

test('maxDepth 0 leaves a primitive root alone', () => {
  assert.equal(limitDepth(7, 0), 7);
});

test('copies a flat object at maxDepth 1', () => {
  const input = { a: 1, b: 'two' };
  const output = limitDepth(input, 1);
  assert.deepEqual(output, { a: 1, b: 'two' });
  assert.notEqual(output, input);
});

test('replaces children of a flat object at maxDepth 0', () => {
  const output = limitDepth({ a: 1 }, 0);
  assert.equal(output, DEPTH_LIMIT_SENTINEL);
});

test('truncates nested objects at the configured depth', () => {
  const input = { a: { b: { c: 1 } } };
  const output = limitDepth(input, 2);
  assert.deepEqual(output, { a: { b: DEPTH_LIMIT_SENTINEL } });
});

test('preserves arrays at the configured depth', () => {
  const input = [1, [2, [3, [4]]]];
  const output = limitDepth(input, 2);
  assert.deepEqual(output, [1, [2, DEPTH_LIMIT_SENTINEL]]);
});

test('handles mixed arrays and objects', () => {
  const input = { list: [{ x: { y: 1 } }] };
  const output = limitDepth(input, 3);
  assert.deepEqual(output, { list: [{ x: DEPTH_LIMIT_SENTINEL }] });
});

test('treats non-plain objects as leaf values', () => {
  const date = new Date(0);
  const input = { when: date, nested: { d: date } };
  const output = limitDepth(input, 2);
  assert.equal(output.when, date);
  assert.equal(output.nested.d, date);
});

test('does not mutate the input', () => {
  const input = { a: { b: 1 } };
  const snapshot = JSON.stringify(input);
  limitDepth(input, 1);
  assert.equal(JSON.stringify(input), snapshot);
});

test('sentinel is frozen and shared', () => {
  assert.equal(Object.isFrozen(DEPTH_LIMIT_SENTINEL), true);
  const a = limitDepth({ x: {} }, 1);
  const b = limitDepth({ y: {} }, 1);
  assert.equal(a.x, b.y);
  assert.equal(a.x, DEPTH_LIMIT_SENTINEL);
});

test('throws TypeError for invalid maxDepth', () => {
  assert.throws(() => limitDepth({}, -1), TypeError);
  assert.throws(() => limitDepth({}, 1.5), TypeError);
  assert.throws(() => limitDepth({}, NaN), TypeError);
  assert.throws(() => limitDepth({}, '2'), TypeError);
});

test('handles empty objects and arrays', () => {
  assert.deepEqual(limitDepth({}, 1), {});
  assert.deepEqual(limitDepth([], 1), []);
});

test('handles deeply nested input without overflowing', () => {
  let deep = {};
  for (let i = 0; i < 10000; i++) {
    deep = { child: deep };
  }
  const output = limitDepth(deep, 2);
  assert.deepEqual(output, { child: { child: DEPTH_LIMIT_SENTINEL } });
});
