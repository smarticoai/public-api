import { NodeCache } from './NodeCache';

export enum ECacheContext {
	Translations,
	LabelInfo,
	WSAPI,
}

const WITH_REF_CACHE = [ECacheContext.Translations];

const keyOf = (cacheContext: ECacheContext, oKey: any) => cacheContext + '_' + JSON.stringify(oKey);

export class OCache {
	private static cache: { [key: string]: NodeCache } = {};

	// requests on the way, by key: callers that miss the cache at the same time share one request
	private static pending: { [key: string]: Promise<any> } = {};

	private static dropPending(prefix: string) {
		for (const key in this.pending) {
			if (key.startsWith(prefix)) {
				delete this.pending[key];
			}
		}
	}

	private static init(cacheContext: ECacheContext) {
		if (this.cache[cacheContext] === undefined) {
			this.cache[cacheContext] = new NodeCache();
		}
	}

	public static get<T>(oKey: any, cacheContext: ECacheContext): T | undefined {
		const key = keyOf(cacheContext, oKey);

		this.init(cacheContext);

		return deepClone(this.cache[cacheContext].get(key));
	}

	public static set(oKey: any, o: any, cacheContext: ECacheContext, ttlSeconds: number = 60) {
		const key = keyOf(cacheContext, oKey);

		this.init(cacheContext);

		this.cache[cacheContext].set(key, deepClone(o), ttlSeconds);
	}

	public static async use<T>(oKey: any, cacheContext: ECacheContext, f: () => Promise<T>, ttlSeconds: number = 60) {
		if (ttlSeconds <= 0) {
			return await f();
		} else {
			const o: T = OCache.get(oKey, cacheContext);

			if (o !== undefined) {
				return o;
			}

			const key = keyOf(cacheContext, oKey);
			const shared: Promise<T> = this.pending[key];

			if (shared) {
				return deepClone(await shared) as T;
			}

			const p = (this.pending[key] = f());

			try {
				const v = await p;
				// a clear() while the request was on the way: its answer may be stale, don't cache it
				if (this.pending[key] === p) {
					OCache.set(oKey, v, cacheContext, ttlSeconds);
				}
				return v;
			} finally {
				if (this.pending[key] === p) {
					delete this.pending[key];
				}
			}
		}
	}

	public static async clear(cacheContext: ECacheContext, oKey: any) {
		const key = keyOf(cacheContext, oKey);

		delete this.pending[key];

		if (this.cache[cacheContext]) {
			this.cache[cacheContext].remove(key);
		}
	}

	/**
	 * Remove every entry whose string key starts with `oKeyBase` — the bare key
	 * AND all per-parameter composite variants (`${oKeyBase}:…` / `${oKeyBase}<id>`).
	 * Use when a cache is keyed per parameter (paginated, per-template, per-window):
	 * an exact-key `clear(oKeyBase)` would miss every variant. `oKeyBase` must be a string.
	 */
	public static async clearByPrefix(cacheContext: ECacheContext, oKeyBase: string) {
		// `set`/`get` build keys as `<context>_<JSON.stringify(oKey)>`; JSON.stringify
		// wraps a string in quotes, so dropping the trailing quote yields a prefix that
		// matches both the bare `"base"` key and every `"base…"` composite key.
		const prefix = keyOf(cacheContext, oKeyBase).slice(0, -1);

		this.dropPending(prefix);

		if (this.cache[cacheContext]) {
			this.cache[cacheContext].removeByPrefix(prefix);
		}
	}

	public static async clearContext(cacheContext: ECacheContext) {
		this.dropPending(cacheContext + '_');

		if (this.cache[cacheContext]) {
			this.cache[cacheContext].flushAll();
		}
	}

	public static async clearAll() {
		for (const cacheContext in this.cache) {
			if (this.cache.hasOwnProperty(cacheContext)) {
				this.cache[cacheContext].flushAll();
			}
		}
		this.cache = {};
		this.pending = {};
	}
}

const deepClone = (o: any) => {
	if (o) {
		return JSON.parse(JSON.stringify(o));
	}

	return o;
};
