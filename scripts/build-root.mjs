// Builds dist/index.js (cjs) and dist/index.modern.mjs (esm) of the root entry. Run after `build-helpers`
// (`npm run build` does both; `npm start` runs both in watch mode, `node scripts/build-root.mjs --watch` is the root half).
// Every module that belongs to the helpers entry is left external and rewritten to dist/helpers*, so the root bundles
// only the API layer. (microbundle cannot do this: --external matches raw specifiers only and cannot rewrite relative ones.)
//
// Guards (the build throws): every name the root reads from helpers exists there; the root's runtime export names equal
// scripts/root-exports.json ("root"; "helpersOnly" lists the helpers-only functions kept off the root). Changing the root API on purpose = update that file.
import { rollup, watch } from 'rollup';
import typescript from 'rollup-plugin-typescript2';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src') + path.sep;
const require = createRequire(import.meta.url);
const WATCH = process.argv.includes('--watch');

// Modules only the API layer uses: bundled into the root. Everything else under src/ belongs to the helpers entry and
// is imported from dist/helpers*. To add a module used only by the API layer, add its path here (relative to src/).
// (IntUtils is stateless and used by helper transforms too; helpers does not export it, so the root keeps its own copy.)
const ROOT_ONLY = [/^WSAPI\//, /^SmarticoAPI\.ts$/, /^OCache\.ts$/, /^NodeCache\.ts$/, /^CookieStore\.ts$/, /^IntUtils\.ts$/, /^ErrorCodes\.ts$/, /^GResponse\.ts$/, /^SmarticoLib\//, /^Chat\/ChatClient\.ts$/, /^Chat\/ChatHistory\.ts$/, /^index\.ts$/];

const { root: EXPECTED, helpersOnly: HELPERS_ONLY } = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/root-exports.json'), 'utf8'));
const SHARED_EXPORT = "export * from './helpers-shared';";

const resolveFile = (base) => [base + '.ts', path.join(base, 'index.ts'), base].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());

const helpersNames = () => {
	const p = path.join(ROOT, 'dist/helpers.js');
	delete require.cache[p];
	return Object.keys(require(p)).filter((n) => n !== 'default' && n !== '__esModule');
};

const config = (format, file, helpersId, names) => ({
	input: path.join(SRC, 'index.ts'),
	// tslib is not a dependency of this package: rpt2's helpers (__rest) are bundled, as microbundle did.
	external: (id) => id !== 'tslib' && !id.startsWith('.') && !path.isAbsolute(id),
	plugins: [
		{
			// The root's `export *` of the shared surface becomes an explicit list, so the helpers-only functions
			// (DomainRemap, LabelUrls) do not leak onto the root. The list is the stored root API that helpers provides.
			name: 'shared-names',
			transform(code, id) {
				if (id !== path.join(SRC, 'index.ts')) return null;
				const out = code.replace(SHARED_EXPORT, `export { ${names().join(', ')} } from './helpers';`);
				if (out === code) throw new Error(`build-root: "${SHARED_EXPORT}" not found in src/index.ts`);
				return out;
			},
		},
		{
			name: 'helpers-external',
			resolveId(source, importer) {
				if (!importer || !source.startsWith('.')) return null;
				const f = resolveFile(path.resolve(path.dirname(importer), source));
				if (!f || !f.startsWith(SRC)) return null;
				const rel = path.relative(SRC, f).split(path.sep).join('/');
				return ROOT_ONLY.some((r) => r.test(rel)) ? null : { id: helpersId, external: true };
			},
		},
		typescript({ clean: true, useTsconfigDeclarationDir: false, tsconfigOverride: { compilerOptions: { declaration: false, sourceMap: true, target: 'ES2017' } } }),
		{
			// tslib's `/*! ... */` licence header (0BSD, no notice required) survives the minifiers of our consumers and
			// adds ~0.4 KB gzip to the tracker bundle.
			name: 'drop-tslib-banner',
			transform(code, id) {
				return id.includes('tslib') ? { code: code.replace(/\/\*![\s\S]*?\*\/\s*/, ''), map: null } : null;
			},
		},
	],
	output: { file, format, sourcemap: true, exports: 'named', interop: false, esModule: false, externalLiveBindings: false },
});

const configs = () => {
	// Root re-exports everything helpers has, except the helpers-only functions: a new shared export lands on the root
	// automatically (and then fails the export-list guard until root-exports.json is updated on purpose).
	const names = () => helpersNames().filter((n) => !HELPERS_ONLY.includes(n));
	return [config('cjs', path.join(ROOT, 'dist/index.js'), './helpers.js', names), config('es', path.join(ROOT, 'dist/index.modern.mjs'), './helpers.modern.mjs', names)];
};

// Guards on the written output (dist/helpers.js must exist).
const check = (imported) => {
	const have = new Set(helpersNames());
	const missing = [...imported].filter((n) => !have.has(n));
	if (missing.length) throw new Error('build-root: root reads names that dist/helpers does not export: ' + missing.join(', '));
	const stale = HELPERS_ONLY.filter((n) => !have.has(n));
	if (stale.length) throw new Error('build-root: helpersOnly in scripts/root-exports.json lists names helpers does not export: ' + stale.join(', '));
	const p = path.join(ROOT, 'dist/index.js');
	delete require.cache[p];
	const got = Object.keys(require(p)).sort();
	const want = [...EXPECTED].sort();
	const added = got.filter((n) => !want.includes(n));
	const removed = want.filter((n) => !got.includes(n));
	if (added.length || removed.length) {
		throw new Error(`build-root: root exports differ from scripts/root-exports.json ({root, helpersOnly})\n  added: ${added.join(', ') || '-'}\n  removed: ${removed.join(', ') || '-'}\n  (update the file only if the root API change is intended)`);
	}
};

// Names the written root code reads from helpers (rollup 2 has no importedBindings, so read them from the code).
const importedFrom = (code, format) => {
	const names = [];
	if (format === 'es') {
		for (const m of code.matchAll(/(?:import|export)\s*\{([^}]*)\}\s*from\s*'\.\/helpers\.modern\.mjs'/g)) m[1].split(',').forEach((x) => x.trim() && names.push(x.trim().split(/\s+as\s+/)[0]));
	} else {
		const v = /(\w+)\s*=\s*require\('\.\/helpers\.js'\)/.exec(code);
		if (v) for (const m of code.matchAll(new RegExp('\\b' + v[1] + '\\.(\\w+)', 'g'))) names.push(m[1]);
	}
	if (!names.length) throw new Error('build-root: no reads from helpers found in the ' + format + ' output (guard cannot run)');
	return names;
};

if (!WATCH) {
	const imported = new Set();
	for (const c of configs()) {
		const bundle = await rollup(c);
		const { output } = await bundle.write(c.output);
		importedFrom(output[0].code, c.output.format).forEach((n) => imported.add(n));
	}
	check(imported);
} else {
	const waitHelpers = async () => {
		while (!fs.existsSync(path.join(ROOT, 'dist/helpers.js'))) await new Promise((r) => setTimeout(r, 500));
	};
	await waitHelpers();
	const w = watch(configs().map((c) => ({ ...c, watch: { include: SRC + '**' } })));
	w.on('event', (e) => {
		if (e.code === 'ERROR') console.error(e.error);
		if (e.code === 'END') {
			try {
				check([]); // watch: only the export-list guard (the output is not re-read here)
				console.log('build-root: ok');
			} catch (err) {
				console.error(err.message);
			}
		}
		if (e.result) e.result.close();
	});
}
