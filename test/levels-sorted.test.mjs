/* eslint-disable */
// getLevels / getCurrentLevel: the ladder in the widget's order (the first level, points, counter 1, counter 2), and the
// widget's progress on a points-only label and on a counter label (GAMIFICATION_LEVELS_LOGIC2), on the built package:
//
//   npm run build && node --test --test-force-exit test/levels-sorted.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { GetLevelMapResponseTransform, SmarticoAPI, ClassId, PublicLabelSettings } = sdk;

const level = (id, required_points, c1, c2, first) => ({
	level_id: id,
	required_points,
	required_level_counter_1: c1,
	required_level_counter_2: c2,
	is_first_level: !!first,
	level_public_meta: { name: 'L' + id, description: '', image_url: '' },
});

test('levels come back sorted by required_points, ordinal_position follows the order', () => {
	const out = GetLevelMapResponseTransform({ levels: [level(7, 300), level(5, 0), level(9, 1000), level(6, 200)] });
	assert.deepEqual(out.map((l) => l.id), [5, 6, 7, 9]);
	assert.deepEqual(out.map((l) => l.ordinal_position), [1, 2, 3, 4]);
});

test('the first level leads; equal points go by counter 1, then counter 2, an empty counter last, then the id', () => {
	const out = GetLevelMapResponseTransform({
		levels: [level(4, 100, 5, null), level(3, 100, 5, 2), level(2, 100, null, null), level(1, 50, 1, 1), level(8, 100, 2, 9), level(9, 999, null, null, true)],
	});
	assert.deepEqual(out.map((l) => l.id), [9, 1, 8, 3, 4, 2]);
});

test('no levels gives an empty list', () => {
	assert.deepEqual(GetLevelMapResponseTransform({}), []);
});

const LADDER = [level(2, 1000, 10, 0), level(1, 0, 0, 0, true), level(3, 3000, 50, 0)];
const apiFor = (user, settings) => {
	const send = async (m) =>
		m.cid === ClassId.GET_LEVEL_MAP_REQUEST
			? { cid: ClassId.GET_LEVEL_MAP_RESPONSE, errCode: 0, levels: LADDER }
			: { cid: ClassId.GET_ACHIEVEMENT_USER_RESPONSE, errCode: 0, ...user };
	const tracker = { params: { brand_key: 'brand' }, getLabelSetting: (key) => settings[key] };
	return new SmarticoAPI('00000000-0000-0000-0000-000000000000-4', 'brand', send, { tracker, logger: { info() {}, warn() {}, error() {}, debug() {} } });
};

test('points-only label: progress from the points, floored', async () => {
	const cur = await apiFor({ current_level: 2, points_ever: 2400, level_counter_1: 0 }, {}).getLevelCurrent('u1');
	assert.equal(cur.id, 2);
	assert.equal(cur.progress, 70);
});

test('counter label: points and counter 1 share the bar, as in the widget', async () => {
	// points 1400 of the 2000 step = 70% of its half (35), counter 1 at 20 of the 40 step = 50% of its half (25)
	const settings = { [PublicLabelSettings.GAMIFICATION_LEVELS_LOGIC2]: 'true' };
	const cur = await apiFor({ current_level: 2, points_ever: 2400, level_counter_1: 30, level_counter_2: 0 }, settings).getLevelCurrent('u1');
	assert.equal(cur.progress, 60);
});

test('the top level is 100%', async () => {
	assert.equal((await apiFor({ current_level: 3, points_ever: 5000 }, {}).getLevelCurrent('u1')).progress, 100);
});
