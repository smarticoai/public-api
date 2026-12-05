/* eslint-disable */
// checkSegmentMatch / checkSegmentListMatch: the id shapes taken and refused, on the built package:
//
//   npm run build && node --test test/segment-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { WSAPI } = sdk;

// the server answers every id it was sent; 32083 is the one the player is in
const fakeApi = () => {
	const calls = [];
	return { calls, coreCheckSegments: async (_user, ids) => (calls.push(ids), ids.map((id) => ({ segment_id: id, is_matching: id === 32083 }))) };
};

test('checkSegmentMatch takes a number or a numeric string', async () => {
	const api = fakeApi();
	const ws = new WSAPI(api, 'u1');
	assert.equal(await ws.checkSegmentMatch(32083), true);
	assert.equal(await ws.checkSegmentMatch('32083'), true);
	assert.equal(await ws.checkSegmentMatch(' 31627 '), false);
	assert.deepEqual(api.calls, [[32083], [32083], [31627]]);
});

test('checkSegmentMatch refuses a list and a non-number, and sends nothing', async () => {
	// a list used to answer false for a player in one of its segments
	const api = fakeApi();
	const ws = new WSAPI(api, 'u1');
	await assert.rejects(ws.checkSegmentMatch([31627, 32083]), /pass several to checkSegmentListMatch/);
	for (const bad of ['vip', '', '12.5', null, undefined, { segment_id: 32083 }]) {
		await assert.rejects(ws.checkSegmentMatch(bad), /segment id must be a number/);
	}
	assert.deepEqual(api.calls, []);
});

test('checkSegmentListMatch takes a list, separate arguments or one id, numeric strings included', async () => {
	const api = fakeApi();
	const ws = new WSAPI(api, 'u1');
	await ws.checkSegmentListMatch([31627, '32083']);
	await ws.checkSegmentListMatch(31627, 32083, '7');
	await ws.checkSegmentListMatch(31627);
	assert.deepEqual(api.calls, [[31627, 32083], [31627, 32083, 7], [31627]]);
});

test('checkSegmentListMatch refuses the whole call when one id is not a number', async () => {
	const api = fakeApi();
	const ws = new WSAPI(api, 'u1');
	await assert.rejects(ws.checkSegmentListMatch([31627, 'vip']), /segment id must be a number, got "vip"/);
	await assert.rejects(ws.checkSegmentListMatch(31627, [32083]), /segment id must be a number/);
	assert.deepEqual(api.calls, []);
});
