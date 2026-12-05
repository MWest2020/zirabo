import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layout, tileCount, findPath, isValidPath, areAdjacent } from '../../public/js/hex.js';

test('tile counts match the spec (2 rings = 19, 3 rings = 37)', () => {
  assert.equal(layout(2).size, 19);
  assert.equal(layout(3).size, 37);
  assert.equal(tileCount(2), 19);
  assert.equal(tileCount(3), 37);
});

test('the centre tile has six neighbours, corners three', () => {
  const lay = layout(2);
  const centre = lay.tiles.findIndex((t) => t.q === 0 && t.r === 0);
  assert.equal(lay.neighbours[centre].length, 6);
  const corner = lay.tiles.findIndex((t) => t.q === 2 && t.r === 0);
  assert.equal(lay.neighbours[corner].length, 3);
});

test('adjacency is symmetric', () => {
  const lay = layout(3);
  for (let a = 0; a < lay.size; a++) for (const b of lay.neighbours[a]) assert.ok(areAdjacent(lay, b, a));
});

test('findPath finds a path, never reuses a tile, and isValidPath agrees', () => {
  const lay = layout(2);
  const grid = [...'abcdefghijklmnopqrs'];
  // Row 0 is a b c (q 0..2, r -2); row 1 d e f g. a(0) neighbours: b(1), d(3), e(4).
  const p = findPath(lay, grid, 'abfe');
  assert.ok(p);
  assert.ok(isValidPath(lay, grid, p, 'abfe'));
  assert.equal(new Set(p).size, p.length);
  assert.equal(findPath(lay, grid, 'aba'), null, 'a tile may not be used twice in one word');
  assert.equal(findPath(lay, grid, 'as'), null, 'tiles must be adjacent');
});

test('isValidPath rejects bad paths', () => {
  const lay = layout(2);
  const grid = [...'abcdefghijklmnopqrs'];
  assert.equal(isValidPath(lay, grid, [0, 1], 'ab'), true);
  assert.equal(isValidPath(lay, grid, [0, 2], 'ac'), false);
  assert.equal(isValidPath(lay, grid, [0, 1, 0], 'aba'), false);
  assert.equal(isValidPath(lay, grid, [0, 1], 'ax'), false);
  assert.equal(isValidPath(lay, grid, [0, 99], 'a?'), false);
});

test('findPath prefers to extend the given path', () => {
  const lay = layout(2);
  const grid = [...'aaaaaaaaaaaaaaaaaaa'];
  const prefer = [9, 10];
  const p = findPath(lay, grid, 'aaa', prefer);
  assert.deepEqual(p.slice(0, 2), prefer);
});
