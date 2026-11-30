/* eslint-disable */
// getMiniGames only_visible: the request flag, the cache per mode and the onUpdate reloads, on the built package:
//
//   npm run build && node --test --test-force-exit test/minigames-only-visible.test.mjs (the cache timer keeps node running)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { WSAPI, OCache } = sdk;

const fakeApi = () => {
	const calls = [];
	return { calls, sawGetTemplatesT: async (_user, ids, onlyVisible) => (calls.push([ids, onlyVisible]), [{ id: calls.length }]) };
};

test('only_visible goes to the request, a mode change skips the cached list, reloads keep the mode', async () => {
	await OCache.clearAll();
	const api = fakeApi();
	const ws = new WSAPI(api, 'u1');

	await ws.getMiniGames();
	await ws.getMiniGames();
	assert.deepEqual(api.calls, [[undefined, false]]); // second call from the cache

	const updates = [];
	await ws.getMiniGames({ only_visible: true, onUpdate: (d) => updates.push(d) });
	assert.deepEqual(api.calls.at(-1), [undefined, true]);

	await ws.reloadMiniGameTemplate();
	assert.deepEqual(api.calls.at(-1), [undefined, true]);
	assert.equal(updates.length, 1);

	await ws.getMiniGames({ saw_template_ids: [5], only_visible: true });
	assert.deepEqual(api.calls.at(-1), [[5], true]);
});
