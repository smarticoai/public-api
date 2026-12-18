/* eslint-disable */
// getLevels: the server sends the ladder in no set order; the transform returns it sorted by required_points, on the built package:
//
//   npm run build && node --test --test-force-exit test/levels-sorted.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { GetLevelMapResponseTransform } = sdk;

const level = (id, required_points) => ({ level_id: id, required_points, level_public_meta: { name: 'L' + id, description: '', image_url: '' } });

test('levels come back sorted by required_points, ordinal_position follows the order', () => {
	const out = GetLevelMapResponseTransform({ levels: [level(7, 300), level(5, 0), level(9, 1000), level(6, 200)] });
	assert.deepEqual(out.map((l) => l.id), [5, 6, 7, 9]);
	assert.deepEqual(out.map((l) => l.ordinal_position), [1, 2, 3, 4]);
});

test('no levels gives an empty list', () => {
	assert.deepEqual(GetLevelMapResponseTransform({}), []);
});
