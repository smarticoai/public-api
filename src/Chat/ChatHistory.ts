import { ChatMessage } from './ChatTypes';

type Page = { messages: ChatMessage[]; more: boolean };

const DB = 'smartico-chat';
const STORE = 'dm';
/**
 * The player whose messages are kept, set when one was kept: a page that never kept one does not open (and so create)
 * the database to clear it, and a page of another player clears them before it reads or keeps any.
 */
const USED = 'smartico-chat-dm';
/** Kept per private chat: the newest this many, none older than MAX_DAYS. */
const MAX_ROWS = 1000;
const MAX_DAYS = 90;
/** A room is trimmed at most once in this time: a trim reads every message the browser keeps of it. */
const TRIM_MS = 60000;

/** The owner in USED, `''` for none; `owner` sets it, `''` removes it. A storage that cannot be read counts as never used. */
const used = (owner?: string): string => {
	try {
		if (owner === undefined) return localStorage.getItem(USED) || '';
		owner ? localStorage.setItem(USED, owner) : localStorage.removeItem(USED);
	} catch (e) {}
	return '';
};

/**
 * The private chats of one browser. The chat service keeps no private message: it only passes one on to the
 * players who are connected, so what a player sent and received is kept here, in the IndexedDB of the page's
 * site. Another browser, or this one after its site data was cleared, starts empty. So does this browser after a
 * logout or another player's login: the messages of whoever used it before are not left for the next person.
 * Where IndexedDB cannot be used (a private window, an old WebView) the messages live as long as the page.
 * Each private chat keeps its newest 1000 messages, none older than 90 days.
 * No method throws.
 *
 * @hidden
 */
export class ChatHistory {
	private declare db: Promise<IDBDatabase | null>;
	/** `<owner>:<room>` → its messages, oldest first. Used only without IndexedDB. */
	private mem = new Map<string, ChatMessage[]>();
	/** `<owner>:<room>` → when it was last trimmed. */
	private trimmed = new Map<string, number>();
	private declare who: string;
	private declare mine: Promise<void>;

	constructor(private warn: (...args: any[]) => void = () => {}) {}

	/**
	 * The first use for a player: the messages an earlier page kept for another player (who left without a logout)
	 * go before this one's are read or kept.
	 */
	private own(owner: string): Promise<void> {
		if (owner !== this.who) {
			const was = used();
			this.who = owner;
			this.mine = owner && was && was !== owner ? this.clear() : Promise.resolve();
		}
		return this.mine;
	}

	/** `owner`: the player the messages belong to (the player's public `uid`): a browser can serve several players. */
	public async put(owner: string, list: ChatMessage[]): Promise<void> {
		// what only the sender's tab knows about a message is not part of it
		const rows = list
			.filter((m) => m.id > 0)
			.map(({ client_msg_id, pending, failed, ...m }) => ({ o: owner, r: m.room_id, i: m.id, m }));
		if (!rows.length) return;
		await this.own(owner);
		const db = await this.open();
		const old = Date.now() - MAX_DAYS * 86400000;
		if (db) {
			used(owner);
			await new Promise<void>((done) => {
				try {
					const tx = db.transaction(STORE, 'readwrite');
					const store = tx.objectStore(STORE);
					rows.forEach((row) => store.put(row));
					Array.from(new Set(rows.map((row) => row.r))).forEach((r) => {
						const key = owner + ':' + r;
						if (Date.now() - (this.trimmed.get(key) || 0) < TRIM_MS) return;
						this.trimmed.set(key, Date.now());
						// newest first: past MAX_ROWS, or older than MAX_DAYS, a message goes
						let n = 0;
						const rq = store.openCursor(IDBKeyRange.bound([owner, r, 0], [owner, r, Infinity]), 'prev');
						rq.onsuccess = () => {
							const at = rq.result;
							if (!at) return;
							if (++n > MAX_ROWS || at.value.m.ts < old) at.delete();
							at.continue();
						};
					});
					tx.oncomplete = () => done();
					tx.onerror = tx.onabort = () => {
						// a full disk aborts the save: the player should know why the history stops
						if (tx.error && tx.error.name === 'QuotaExceededError') this.warn('[smartico] chat: the browser storage is full, private messages are not kept');
						done();
					};
				} catch (e) {
					done();
				}
			});
			return;
		}
		for (const row of rows) {
			const key = owner + ':' + row.r;
			const all = this.mem.get(key) || this.mem.set(key, []).get(key)!;
			let i = all.length;
			while (i > 0 && all[i - 1].id > row.i) i--;
			if (i > 0 && all[i - 1].id === row.i) all[i - 1] = row.m;
			else all.splice(i, 0, row.m);
			// the page's own memory ends with the page: only the count is capped
			if (all.length > MAX_ROWS) all.splice(0, all.length - MAX_ROWS);
		}
	}

	/** The newest `limit` messages of the room, or the ones right before the message `before`; oldest first. */
	public async page(owner: string, roomId: number, before: number | undefined, limit: number): Promise<Page> {
		await this.own(owner);
		const db = await this.open();
		// newest first, one more than asked: it says whether older ones exist
		let found: ChatMessage[];
		if (db) {
			found = await new Promise((done) => {
				const out: ChatMessage[] = [];
				try {
					const range = IDBKeyRange.bound([owner, roomId, 0], [owner, roomId, before ? before - 1 : Infinity]);
					const rq = db.transaction(STORE).objectStore(STORE).openCursor(range, 'prev');
					rq.onsuccess = () => {
						const at = rq.result;
						if (at && out.length <= limit) {
							out.push(at.value.m);
							at.continue();
						} else {
							done(out);
						}
					};
					rq.onerror = () => done(out);
				} catch (e) {
					done(out);
				}
			});
		} else {
			const all = this.mem.get(owner + ':' + roomId) || [];
			found = (before ? all.filter((m) => m.id < before) : all).slice(-(limit + 1)).reverse();
		}
		return { messages: found.slice(0, limit).reverse(), more: found.length > limit };
	}

	/**
	 * Forgets every private message this browser keeps, of every player: the player logged out or another one logged
	 * in. Not only the leaving player's: who that was is not known when chat was never opened on this page.
	 */
	public async clear(): Promise<void> {
		this.mem.clear();
		this.trimmed.clear();
		// nothing was ever kept in this browser: no database to open, and none is made on every site at logout
		if (!this.db && !used()) return;
		used('');
		const db = await this.open();
		if (db) {
			await new Promise<void>((done) => {
				try {
					const tx = db.transaction(STORE, 'readwrite');
					tx.objectStore(STORE).clear();
					tx.oncomplete = tx.onerror = tx.onabort = () => done();
				} catch (e) {
					done();
				}
			});
		}
	}

	/** Null when this browser has no IndexedDB to use; asked once. */
	private open(): Promise<IDBDatabase | null> {
		return (
			this.db ||
			(this.db = new Promise((done) => {
				try {
					const rq = indexedDB.open(DB, 1);
					rq.onupgradeneeded = () => rq.result.createObjectStore(STORE, { keyPath: ['o', 'r', 'i'] });
					rq.onsuccess = () => done(rq.result);
					rq.onerror = rq.onblocked = () => done(null);
				} catch (e) {
					done(null);
				}
			}))
		);
	}
}
