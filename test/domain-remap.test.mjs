/* eslint-disable */
// The host rewrite of every channel answer (src/Base/DomainRemap.ts rewriteValue), on the built package:
//
//   npm run build && node --test --test-force-exit test/domain-remap.test.mjs
//
// It walks the answer instead of JSON.stringify + replace + JSON.parse (a second parse of every answer on a Node
// server); these cases pin what callers rely on: every string rewritten, the input never changed, unchanged parts
// returned by reference.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const sdk = process.env.SDK_BUILD === 'cjs' ? createRequire(import.meta.url)('../dist/index.js') : await import('../dist/index.modern.mjs');
const { SmarticoAPI } = sdk;
const CF4 = 'dvm0p9vsezqr2.cloudfront.net';

test('smr.vc hosts become CloudFront hosts at any depth, other values stay', () => {
	const answer = { a: 'https://img4.smr.vc/x.png', list: [1, null, true, { html: '<img src="https://img4.smr.vc/y.png">' }], n: 0, s: '' };
	assert.deepEqual(SmarticoAPI.replaceSmrDomainsWithCloudfront(answer), {
		a: `https://${CF4}/x.png`,
		list: [1, null, true, { html: `<img src="https://${CF4}/y.png">` }],
		n: 0,
		s: '',
	});
	assert.equal(SmarticoAPI.replaceSmrDomainsWithCloudfront('https://img4.smr.vc/z'), `https://${CF4}/z`);
	for (const v of [null, undefined, 0, '', true]) assert.equal(SmarticoAPI.replaceSmrDomainsWithCloudfront(v), v);
});

test('the input is never changed; an unchanged part comes back by reference', () => {
	const answer = { keep: { name: 'Mission' }, change: { url: 'https://img4.smr.vc/a.png' }, arr: ['https://img4.smr.vc/b'] };
	const before = JSON.stringify(answer);
	const out = SmarticoAPI.replaceSmrDomainsWithCloudfront(answer);
	assert.equal(JSON.stringify(answer), before);
	assert.equal(out.keep, answer.keep);
	assert.notEqual(out.change, answer.change);
	assert.ok(Array.isArray(out.arr));
	const plain = { a: { b: ['x'] } };
	assert.equal(SmarticoAPI.replaceSmrDomainsWithCloudfront(plain), plain);
});

test('a label domain remap applies inside nested answers', () => {
	SmarticoAPI.setDomainRemap([{ purpose: 'static', from: 'static8.smr.vc', to: 'cdn.brand.com' }]);
	try {
		assert.deepEqual(SmarticoAPI.applyDomainRemap({ x: [{ u: 'https://static8.smr.vc/f.js' }] }), { x: [{ u: 'https://cdn.brand.com/f.js' }] });
	} finally {
		SmarticoAPI.setDomainRemap(null);
	}
});
