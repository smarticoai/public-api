/**
 * Result code of a support chat method (`err_code`); a method never throws, it resolves with a code and `err_message`.
 * A type, not an enum: an enum would ship in every bundle that loads the SDK, and only the support chat module needs it.
 * - `0` success;
 * - `1` the service did not answer: show "No connection", the tracker tries again by itself;
 * - `2` the site has no support chat for this player (none is set up, or the player is not in its audience): hide the chat;
 * - `3` there is no identified player, or the player is unknown;
 * - `4` the player's identity signature does not match;
 * - `5` the conversation is open in too many tabs of this player: offer "Use the chat here", which opens it again;
 * - `6` the message is empty or too long;
 * - `7` the service failed: try again later.
 */
export type SupportChatErrorCode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** One message of the conversation. */
export interface SupportChatMessage {
	/** Id of the message; a later message has a greater id. */
	message_id: string;
	/** Who wrote it: the player, the assistant (`persona`), or the chat itself (`system`). */
	author: 'player' | 'persona' | 'system';
	/** Name of the assistant who answered; `null` for the other authors. */
	persona_name: string | null;
	text: string;
	/** ISO date and time. */
	created_at: string;
	/** Extra content of the message, such as buttons. */
	public_meta: Record<string, unknown>;
}

/** State of the conversation's live connection. */
export type SupportChatState = 'idle' | 'connecting' | 'online' | 'retrying' | 'stopped';

/** Result of {@link SupportChatConversation.getLauncher}. */
export interface SupportChatLauncher {
	err_code: SupportChatErrorCode;
	err_message?: string;
	/** Bundle of the launcher widget; `null` when none is set. */
	launcher_url: string | null;
	/** Bundle of the conversation window widget; `null` when none is set. */
	window_url: string | null;
	/** The site shows the launcher; when `false` it opens the chat from its own elements. */
	is_launcher_shown: boolean;
}

/** The conversation as the player sees it; answered by {@link SupportChatConversation.open} and passed to `onUpdate`. */
export interface SupportChatView {
	err_code: SupportChatErrorCode;
	err_message?: string;
	state: SupportChatState;
	/** Name of the assistant of this conversation. */
	persona_name: string;
	/** Messages loaded so far, oldest first. */
	messages: SupportChatMessage[];
	/** The assistant is writing an answer. */
	typing: boolean;
}

/** Result of a support chat action. */
export interface SupportChatResult {
	err_code: SupportChatErrorCode;
	err_message?: string;
}

/** Result of {@link SupportChatConversation.send}. */
export interface SupportChatSendResult extends SupportChatResult {
	/** The stored message, when it was sent. */
	message?: SupportChatMessage;
}

/** Result of {@link SupportChatConversation.loadOlder}. */
export interface SupportChatOlderResult extends SupportChatResult {
	/** The messages before the oldest loaded one, oldest first; empty when there are no more. */
	messages: SupportChatMessage[];
}

/**
 * The support chat of the page, as the chat's widgets get it: `await _smartico.supportChat.client()`. The tracker
 * builds it when the chat opens; it is `null` while there is no identified player with a support chat. No method throws.
 */
export interface SupportChatConversation {
	/** Whether the player has a support chat and its widgets; asked once per page and player. */
	getLauncher(): Promise<SupportChatLauncher>;
	/** Opens the conversation (a session and its live stream) and adds `onUpdate` to the subscribers of its changes. */
	open(onUpdate?: (view: SupportChatView) => void): Promise<SupportChatView>;
	send(text: string): Promise<SupportChatSendResult>;
	/** Loads the messages before the oldest loaded one. */
	loadOlder(): Promise<SupportChatOlderResult>;
	/** Calls `cb(name, data)` for every event of the stream (`hello`, `msg`, `typing`, `bye`); returns its remover. */
	onEvent(cb: (name: string, data: unknown) => void): () => void;
	unsubscribe(onUpdate: (view: SupportChatView) => void): void;
	/** Ends the stream; the conversation stays on the service and opens again with the same messages. */
	close(): void;
}

// ───────── The wire of the support chat service (`/sp-chat/v1`) ─────────
// The service (bo_server sp-chat) and the tracker's client both build on these types, so a change of the protocol is a
// compile error on the side that did not follow it. Widgets do not use them: they get the conversation above.

/** The code of a refused request, in its JSON body `{ err_code, err_message }`. */
export type SupportChatServiceErrorCode =
	| 'BAD_REQUEST'
	| 'NOT_IDENTIFIED'
	| 'BAD_HASH'
	| 'NO_CHAT'
	| 'BAD_TOKEN'
	| 'SESSION_FINISHED'
	| 'NOT_FOUND'
	| 'TOO_MANY_STREAMS'
	| 'INTERNAL';

/** The body of a refused request. */
export interface SupportChatServiceError {
	err_code: SupportChatServiceErrorCode;
	err_message: string;
}

/** What `POST /session` and `POST /launcher` are sent: the page's label and the player it identified. */
export interface SupportChatServiceIdentity {
	label_key: string;
	brand_key: string | null;
	user_ext_id: string;
	user_hash: string | null;
	/** The chat asked for, a positive whole id; none = the label's active chat. */
	chat_id?: string | number;
}

/** The answer of `POST /session`: the open session of the player in the chat, or a new one. */
export interface SupportChatServiceSession {
	token: string;
	expires_in: number;
	session_id: string;
	persona_name: string;
	messages: SupportChatMessage[];
}

/** The answer of `POST /launcher`: the chat the player may talk to and its widget bundles. */
export interface SupportChatServiceLauncher {
	chat_id: string;
	launcher_url: string | null;
	window_url: string | null;
	is_launcher_shown: boolean;
}

/** The answer of `GET /messages`. */
export interface SupportChatServiceMessages {
	messages: SupportChatMessage[];
}

/** The answer of `POST /messages`: the stored message of the player. */
export interface SupportChatServiceSent {
	message: SupportChatMessage;
}

/** The events of `GET /stream` (Server-Sent Events) and their data. */
export interface SupportChatStreamFrames {
	hello: { session_id: string; persona_name: string; messages: SupportChatMessage[] };
	msg: SupportChatMessage;
	typing: { on: boolean };
	bye: { reason: 'token_expired' | 'rotate' | 'session_finished' };
}
