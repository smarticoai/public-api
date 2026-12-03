/* eslint-disable */
// WSAPI_SYNC_METHODS / WSAPI_ASYNC_METHODS (helpers entry) must list every public WSAPI method, each in the right list,
// and the shared synchronous answers must equal what WSAPI returns. A page stand-in for `_smartico.api` (the tracker's
// lazy facade) builds itself from these, so a method missing here would be missing for customers.
//
//   npm run build && node --test --test-force-exit test/wsapi-sync.test.mjs        (SDK_BUILD=cjs for the cjs build)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const cjs = process.env.SDK_BUILD === 'cjs';
const req = createRequire(import.meta.url);
const root = cjs ? req('../dist/index.js') : await import('../dist/index.modern.mjs');
const helpers = cjs ? req('../dist/helpers.js') : await import('../dist/helpers.modern.mjs');

// The public methods of the WSAPI type as consumers see it (dist d.ts): async when the return type is a Promise.
const publicMethods = () => {
	const ts = req('typescript');
	const file = fileURLToPath(new URL('../dist/WSAPI/WSAPI.d.ts', import.meta.url));
	const program = ts.createProgram([file], { noEmit: true, skipLibCheck: true });
	const checker = program.getTypeChecker();
	const cls = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file))).find((s) => s.name === 'WSAPI');
	const out = { async: [], sync: [] };
	for (const prop of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(cls))) {
		const decl = prop.valueDeclaration;
		if (!decl || !ts.isMethodDeclaration(decl) || ts.getCombinedModifierFlags(decl) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) continue;
		const signature = checker.getSignaturesOfType(checker.getTypeOfSymbolAtLocation(prop, decl), ts.SignatureKind.Call)[0];
		(checker.typeToString(checker.getReturnTypeOfSignature(signature)).startsWith('Promise<') ? out.async : out.sync).push(prop.name);
	}
	return { async: out.async.sort(), sync: out.sync.sort() };
};

test('the lists hold every public WSAPI method, sync and async apart', () => {
	const { async, sync } = publicMethods();
	assert.ok(async.length > 50 && sync.length > 0, 'the WSAPI type was read');
	assert.deepEqual([...helpers.WSAPI_SYNC_METHODS].sort(), sync, 'WSAPI_SYNC_METHODS (src/Base/WSAPISync.ts) differs from the WSAPI methods that do not return a Promise');
	assert.deepEqual([...helpers.WSAPI_ASYNC_METHODS].sort(), async, 'WSAPI_ASYNC_METHODS (src/Base/WSAPISync.ts) differs from the WSAPI methods that return a Promise');
	for (const name of [...helpers.WSAPI_SYNC_METHODS, ...helpers.WSAPI_ASYNC_METHODS]) {
		assert.equal(typeof root.WSAPI.prototype[name], 'function', name);
	}
});

test('the lists stay off the root entry', () => {
	for (const name of ['WSAPI_SYNC_METHODS', 'WSAPI_ASYNC_METHODS', 'userProfileOf', 'leaderBoardSettingsOf']) {
		assert.equal(root[name], undefined, name);
	}
});

const tracker = (props, settings = {}) => ({
	label_api_key: 'a'.repeat(36) + '-3',
	userPublicProps: props,
	params: { brand_key: 'b1' },
	on: () => {},
	getLabelSetting: (key) => settings[key],
	triggerExternalCallBack: () => {},
	getExtUserId: () => 'u1',
});

test('getUserProfile: the shared answer equals WSAPI', () => {
	const t = tracker({ avatar_id: 'av/1.png', ach_points_balance: 5, core_is_test_account: false });
	const api = new root.SmarticoAPI(t.label_api_key, null, async () => ({}), { tracker: t });
	const fromApi = api.getWSCalls().getUserProfile();
	assert.deepEqual(helpers.userProfileOf(t.userPublicProps, api.avatarDomain), fromApi);
	assert.match(fromApi.avatar_url, /^https:\/\/[^/]+\/avatar\/av\/1\.png$/);
	assert.equal(t.userPublicProps.avatar_url, undefined, 'the properties are copied, not changed');
});

test('getLeaderBoardSettings: the shared answer equals WSAPI, live and test variant', () => {
	const { GAMIFICATION_UI_SETTINGS_V2: LIVE, GAMIFICATION_UI_SETTINGS_TEST_V2: TEST } = root.PublicLabelSettings;
	const cases = [
		[{}, {}, { hide_avatars: false, hide_levels: false, hide_other_points: true }],
		[{}, { [LIVE]: '{"hide_avatars_leaderboards":true,"leaderboard_hide_other_points":false}' }, { hide_avatars: true, hide_levels: false, hide_other_points: false }],
		[{}, { [LIVE]: 'not json' }, { hide_avatars: false, hide_levels: false, hide_other_points: true }],
		[{ core_is_test_account: true }, { [LIVE]: '{"leaderboard_hide_levels":false}', [TEST]: '{"leaderboard_hide_levels":true}' }, { hide_avatars: false, hide_levels: true, hide_other_points: true }],
		[{ core_is_test_account: false }, { [LIVE]: '{"leaderboard_hide_levels":false}', [TEST]: '{"leaderboard_hide_levels":true}' }, { hide_avatars: false, hide_levels: false, hide_other_points: true }],
	];
	for (const [props, settings, want] of cases) {
		const t = tracker(props, settings);
		const fromApi = new root.SmarticoAPI(t.label_api_key, null, async () => ({}), { tracker: t }).getWSCalls().getLeaderBoardSettings();
		assert.deepEqual(fromApi, want, JSON.stringify(settings));
		assert.deepEqual(helpers.leaderBoardSettingsOf(t.userPublicProps, t.getLabelSetting), want, JSON.stringify(settings));
	}
	// no tracker: the defaults
	assert.deepEqual(new root.SmarticoAPI('a'.repeat(36) + '-3', null, async () => ({}), {}).leaderboardsGetSettings(), cases[0][2]);
});
