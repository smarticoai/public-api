/* eslint-disable */
// The root entry is layered on the `helpers` entry: dist/index* import the helpers modules from dist/helpers*,
// so the domain remap state exists once and a remap set through either entry is seen by the other.
//
//   npm run build && node --test --test-force-exit test/domain-remap-shared.test.mjs        (SDK_BUILD=cjs for the cjs build)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const cjs = process.env.SDK_BUILD === 'cjs';
const req = createRequire(import.meta.url);
const root = cjs ? req('../dist/index.js') : await import('../dist/index.modern.mjs');
const helpers = cjs ? req('../dist/helpers.js') : await import('../dist/helpers.modern.mjs');

const entries = [{ purpose: 'avatar', from: 'img.smr.vc', to: 'cdn.example.com' }];
const url = 'https://img.smr.vc/avatar/1.png';

test('helpers entry has no API classes, root keeps them', () => {
	assert.equal(helpers.SmarticoAPI, undefined);
	assert.equal(helpers.WSAPI, undefined);
	// request-side classes stay root-only: in helpers they would add connection code and a second cache to every bundle
	assert.equal(helpers.ChatClient, undefined);
	assert.equal(helpers.OCache, undefined);
	assert.equal(helpers.CookieStore, undefined);
	assert.equal(typeof root.SmarticoAPI.applyDomainRemap, 'function');
	assert.equal(typeof helpers.getEnvId, 'function');
});

test('the root build imports the helpers build instead of bundling its own copy', () => {
	const src = readFileSync(new URL(cjs ? '../dist/index.js' : '../dist/index.modern.mjs', import.meta.url), 'utf8');
	assert.match(src, cjs ? /require\('\.\/helpers\.js'\)/ : /from '\.\/helpers\.modern\.mjs'/);
	assert.doesNotMatch(src, /ClassId\[["']PING["']\]/);
	assert.strictEqual(root.ClassId, helpers.ClassId);
	assert.strictEqual(root.CoreUtils, helpers.CoreUtils);
});

test('the helpers proxy folder resolves', () => {
	const viaProxy = req('../helpers');
	assert.equal(typeof viaProxy.getEnvId, 'function');
	assert.equal(viaProxy.SmarticoAPI, undefined);
});

test('root exposes the helper functions, the same objects as helpers', () => {
	for (const n of ['setDomainRemap', 'applyDomainRemap', 'getEnvId', 'getPublicUrl', 'getAvatarUrl']) {
		assert.equal(typeof root[n], 'function', n);
		assert.strictEqual(root[n], helpers[n], n);
	}
});

test('static helpers agree between entries', () => {
	// a label key is a uuid plus '-<env id>' (38 characters); env 2 has no host suffix; a bare uuid means env 2
	const uuid = 'a'.repeat(8) + '-' + 'a'.repeat(4) + '-' + 'a'.repeat(4) + '-' + 'a'.repeat(4) + '-' + 'a'.repeat(12);
	for (const key of [uuid + '-3', uuid + '-8', uuid + '-2', uuid]) {
		for (const n of ['getEnvId', 'getEnvDnsSuffix', 'getCleanLabelApiKey', 'getPublicUrl', 'getPublicWsUrl', 'getAvatarUrl', 'getAvatarOriginUrl']) {
			assert.deepEqual(helpers[n](key), root.SmarticoAPI[n](key), n + ' ' + key);
		}
	}
	assert.equal(helpers.getEnvId(uuid + '-3'), 3);
	assert.equal(helpers.getPublicWsUrl(uuid + '-3'), 'wss://api3.smartico.ai/websocket/services');
	assert.equal(helpers.getPublicWsUrl(uuid + '-2'), 'wss://api.smartico.ai/websocket/services');
});

test('set via helpers is seen by SmarticoAPI (root entry)', () => {
	helpers.setDomainRemap(entries);
	assert.equal(root.SmarticoAPI.applyDomainRemap(url), 'https://cdn.example.com/avatar/1.png');
	assert.equal(root.SmarticoAPI.reverseDomainRemap('https://cdn.example.com/x'), 'https://img.smr.vc/x');
	assert.deepEqual(root.SmarticoAPI.getDomainRemap(), entries);
	helpers.setDomainRemap(null);
	assert.equal(root.SmarticoAPI.applyDomainRemap(url), url);
	assert.equal(root.SmarticoAPI.getDomainRemap(), null);
});

test('set via SmarticoAPI (root entry) is seen by helpers', () => {
	root.SmarticoAPI.setDomainRemap(entries);
	assert.equal(helpers.applyDomainRemap(url), 'https://cdn.example.com/avatar/1.png');
	assert.deepEqual(helpers.getDomainRemap(), entries);
	root.SmarticoAPI.setDomainRemap([]);
	assert.equal(helpers.applyDomainRemap(url), url);
});

test('invalid remap is rejected and does not change the shared state', () => {
	helpers.setDomainRemap(entries);
	assert.throws(() => root.SmarticoAPI.setDomainRemap([{ purpose: 'nope', from: 'a.b', to: 'c.d' }]));
	assert.deepEqual(helpers.getDomainRemap(), entries);
	helpers.setDomainRemap(null);
});
