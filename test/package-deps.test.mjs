/* eslint-disable */
// Every package the published dist files import must be in "dependencies": a consumer installs nothing else.
// (A build helper such as tslib imported but not declared breaks the consumer's build or its Node require.)
//
//   npm run build && node --test --test-force-exit test/package-deps.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
// The root entry imports its helpers by relative path ('./helpers.js', './helpers.modern.mjs'); the package's own name is allowed too.
const declared = [pkg.name, ...Object.keys(pkg.dependencies || {})];

test('the dist files import only declared dependencies', () => {
	for (const file of ['index.modern.mjs', 'index.js', 'helpers.modern.mjs', 'helpers.js']) {
		const code = readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8');
		// Statements only: import/export at the start of a line (not the `import` examples inside doc comments) and require().
		const bare = [...code.matchAll(/(?:^\s*(?:import|export)\b[^;]*?\bfrom\s*|\brequire\()['"]([@\w][\w@./-]*)['"]/gm)].map(([, id]) => id).filter((id) => !id.startsWith('.'));
		for (const id of bare) {
			const name = id.startsWith('@') ? id.split('/').slice(0, 2).join('/') : id.split('/')[0];
			assert.ok(declared.includes(name), `dist/${file} imports "${id}", which is not in package.json dependencies`);
		}
	}
});
