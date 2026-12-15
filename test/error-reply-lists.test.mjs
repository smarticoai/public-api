/* eslint-disable */
// A list method gets an error reply with no list (a player in the gamification control group): it answers an empty list.
//
//   npm run build && node --test --test-force-exit test/error-reply-lists.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { SmarticoAPI } = sdk;

test('an error reply without a list gives an empty list', async () => {
	const errorReply = async (message) => ({ cid: message.cid + 1, errCode: 1, errMsg: 'User is in control group' });
	const api = new SmarticoAPI('00000000-0000-0000-0000-000000000000-4', 'brand', errorReply, { logger: { info() {}, warn() {}, error() {}, debug() {} } });
	const lists = [
		api.storeGetItemsT('u1'),
		api.storeGetCategoriesT('u1'),
		api.storeGetPurchasedItemsT('u1'),
		api.achGetCategoriesT('u1'),
		api.bonusesGetItemsT('u1'),
		api.tournamentsGetLobbyT('u1'),
		api.getInboxMessagesT('u1'),
		api.getRafflesT('u1'),
		api.getSawWinningHistoryT('u1'),
		api.getJackpotWinnersT('u1'),
	];
	for (const list of await Promise.all(lists)) assert.deepEqual(list, []);
});
