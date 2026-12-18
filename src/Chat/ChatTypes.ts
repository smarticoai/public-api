import { ChatErrorCode } from './ChatErrorCode';

/** What a room is: made by the operator, an operator-only news room, the room of a tournament / clan / raffle, a room opened by a key, or a private chat (reserved). */
export type ChatRoomKind = 'custom' | 'announcement' | 'tournament' | 'clan' | 'raffle' | 'keyed' | 'dm';

/** The player's role in a room. */
export type ChatRole = 'admin' | 'member' | 'read_only' | 'banned';

/** Reason of a message report. */
export type ChatReportReason = 'spam' | 'abuse' | 'scam' | 'other';

/** A player as other players see them. */
export interface ChatUser {
	/** Opaque id of the player, stable for this site. Never the operator's player id. */
	uid: string;
	/** Public name, already masked by the site's rule. */
	name: string;
	/** Avatar image, or null. */
	avatar_url: string | null;
}

/** One chat message. */
export interface ChatMessage {
	/** Grows within a room; the key for paging. */
	id: number;
	room_id: number;
	/** Null for a system or operator message. */
	author: ChatUser | null;
	/** Already filtered; empty when the message was removed. */
	text: string;
	/** Server time, milliseconds. */
	ts: number;
	kind: 'text' | 'system' | 'announcement' | 'prize_share';
	status: 'visible' | 'removed';
	/** Echo of the id the sender's tab gave the message, so it can match its pending copy. Use it as the key of a pending message: its `id` is `0`. */
	client_msg_id?: string;
	/** With `kind: 'prize_share'`: the prize the author shared. */
	extra?: ChatPrizeShare;
	/** Set by the SDK only: the message is shown but not confirmed by the service yet. */
	pending?: boolean;
	/** Set by the SDK only: sending failed with this code. */
	failed?: ChatErrorCode;
}

/** A mini-game prize shared into a room (`extra` of a `prize_share` message). Texts are in the sharer's language. */
export interface ChatPrizeShare {
	/** Id of the mini-game. */
	saw_template_id: number;
	/** Name of the mini-game. */
	game_name: string;
	/** Id of the prize. */
	prize_id: number;
	/** Name of the prize. */
	prize_name: string;
	/** Image of the prize, or null. */
	prize_image_url: string | null;
}

/** One room as the current player sees it. */
export interface ChatRoom {
	room_id: number;
	kind: ChatRoomKind;
	name: string;
	image_url: string | null;
	/** Pinned text shown on top of the room, or null. */
	pinned: string | null;
	/** Key of a keyed room. */
	room_key?: string;
	/** The tournament, clan or raffle an automatic room belongs to. */
	source?: { type: 'tournament' | 'clan' | 'raffle'; id: number };
	/** The other player of a private chat (`kind: 'dm'`). The room's `name` is that player's name. */
	peer?: ChatUser;
	/** A private chat: the current player has blocked the other one (see `chatBlockUser`). */
	peer_blocked?: boolean;
	my_role: ChatRole;
	/** The moderator's text for a read-only or banned player, or null. */
	my_note: string | null;
	/** Role, mute and the room's write mode in one flag. */
	can_write: boolean;
	/** Players can share a mini-game prize into this room. Absent when they cannot. */
	can_share_prizes?: boolean;
	/** Players who view this room now. */
	online_count: number;
	/** Capped at 99. */
	unread_count: number;
	last_read_id: number;
	last_message: ChatMessage | null;
	/** Grows on every moderation change (removal, restore, clean). */
	rev: number;
	/** When the room closes, milliseconds, or null. */
	active_till: number | null;
	/** Order of the room in the list. */
	sort: number;
}

/** The current player. */
export interface ChatMe extends ChatUser {
	/** End of a mute in every room, milliseconds, or null. */
	muted_till: number | null;
	/** The moderator's text for the mute, or null. */
	mute_note: string | null;
	/**
	 * Other players may start a private chat with this player. Absent on a site without private chats.
	 * Private chats the player already has go on either way.
	 */
	dm_incoming?: boolean;
	/**
	 * Players this player blocked. Absent on a site without private chats. Their messages are left out of the rooms
	 * this SDK shows (not of a private chat with them); an unblock shows them again.
	 */
	blocked_uids?: string[];
}

/** A player in a room's member list. */
export interface ChatMember extends ChatUser {
	role: ChatRole;
	online: boolean;
}

/** Limits the UI should apply before sending. */
export interface ChatLimits {
	/** Longest allowed message, characters. */
	max_len: number;
	/** Shortest time between two messages of one player, milliseconds. */
	min_interval_ms: number;
}

/** Features switched on for this site. */
export interface ChatFeatures {
	/** Private chats. */
	dm: boolean;
	/** Rooms created from the page by a key. */
	frontend_rooms: boolean;
}

/** The room a caller wants: by id, by key (created on first use), or the room of a tournament / clan / raffle. */
export type ChatTarget =
	| { room_id: number }
	| { room_key: string; name: string; image_url?: string; segment_id?: number; pinned?: string; active_till?: number; sig?: string }
	| { source_type: 'tournament' | 'clan' | 'raffle'; source_id: number }
	/** Reserved for private chats. */
	| { dm: string };

/** Base of every chat answer. */
export interface ChatResult {
	err_code: ChatErrorCode;
	err_message?: string;
	/** With `RATE_LIMITED`: how long to wait, milliseconds. */
	retry_after_ms?: number;
}

/** Events of the chat stream: event name → data. */
export interface ChatStreamEvents {
	/** First event of every stream; the full state. */
	hello: { stream_id: string; server_time: number; me: ChatMe; rooms: ChatRoom[]; limits: ChatLimits; features: ChatFeatures };
	/** A room appeared or its summary changed. */
	room: ChatRoom;
	/** A room closed, or the player lost access to it. */
	room_gone: { room_id: number; reason: string };
	/** A new message in the room this tab shows. */
	msg: ChatMessage;
	/** A message in the shown room was removed or restored. */
	msg_update: { room_id: number; id: number; status: 'visible' | 'removed'; text: string };
	/** The player's mute changed. */
	me: ChatMe;
	/** Who is online in the shown room. */
	presence: { room_id: number; online_count: number; online: string[] };
	/** The service closes the stream. */
	bye: { reason: 'rotate' | 'too_many' | 'token_expired' | 'chat_disabled' };
}

export type ChatStreamEventName = keyof ChatStreamEvents;

/** Request of the session call. */
export interface ChatSessionRequest {
	label_key: string;
	brand_key?: string | null;
	user_ext_id: string;
	user_hash?: string | null;
	lang?: string;
}

/** Answer of the session call. */
export interface ChatSessionResponse {
	token: string;
	/** Lifetime of the token, seconds. */
	expires_in: number;
	me: ChatMe;
	features: ChatFeatures;
	limits: ChatLimits;
}

/** Answer of `GET /rooms`. `me` is not in the hello-only design: a client that polls has no stream to hear its mute on. */
export interface ChatRoomsResponse {
	rooms: ChatRoom[];
	me: ChatMe;
}

/** Connection state of the chat in this tab. */
export type ChatConnectionState = 'idle' | 'connecting' | 'online' | 'retrying' | 'polling' | 'stopped';

/** Answer of `chatGetStatus`. */
export interface ChatStatus {
	state: ChatConnectionState;
	/** Why the chat is `stopped`; `0` otherwise. */
	err_code: ChatErrorCode;
	/** Set when the service itself closed the chat: `too_many` (the chat is open in too many tabs) or `chat_disabled`. */
	bye?: string;
	me: ChatMe | null;
	features: ChatFeatures | null;
	limits: ChatLimits | null;
}

/** Answer of `chatOpenRoom`, and the data its `onUpdate` receives. */
export interface ChatRoomView extends ChatResult {
	room: ChatRoom | null;
	/** Oldest first. */
	messages: ChatMessage[];
	/** There are older messages to load with `chatLoadOlder`. */
	more_before: boolean;
	online: { count: number; uids: string[] };
}

/** Answer of `chatSendMessage`. */
export interface ChatSendResult extends ChatResult {
	/** The stored message; null when sending failed. */
	message: ChatMessage | null;
}

/** Answer of `chatEnsureRoom`. */
export interface ChatEnsureResult extends ChatResult {
	room: ChatRoom | null;
}

/** Answer of `chatLoadOlder`. */
export interface ChatOlderResult extends ChatResult {
	/** There are still older messages to load. */
	more_before: boolean;
}

/** Answer of `chatGetMember`: the player as that room shows them, or null when the service does not know them. */
export interface ChatMemberResult extends ChatResult {
	member: ChatMember | null;
}

/**
 * Where a player was shown in the gamification widget, by the ids that place already has: a tournament run, a clan, a
 * clan's players of a tournament run, a raffle run's winners, a jackpot pot's winner.
 */
export type ChatPlayerSource =
	| { type: 'tournament' | 'clan' | 'raffle' | 'jackpot_pot'; id: number }
	| { type: 'clan_tournament'; id: number; clan_id: number };

/** Another player, as the card of `chatGetPlayer` shows them. */
export interface ChatPlayerCard {
	/** The chat id of the player: for `chatBlockUser` and a private chat. */
	uid: string;
	online: boolean;
	/** This player blocked them. */
	blocked: boolean;
	/** `chatReportPlayer` is accepted: the place has a chat room this player can read. */
	can_report: boolean;
	/** This player has private chats: Message and Block work. */
	can_dm: boolean;
}

/** Answer of `chatGetPlayer`. */
export interface ChatPlayerResult extends ChatResult {
	/** Null when the player is not in that place. */
	player: ChatPlayerCard | null;
}

/** Answer of `chatGetMembers`. */
export interface ChatMembersResult extends ChatResult {
	/** Online players first. */
	members: ChatMember[];
	/** There are more members after this page. */
	more: boolean;
}

/**
 * How the chat sits on the page (label setting CHAT_LAYOUT `mode`): `bubble` a bubble with a panel above it, `heads`
 * the bubble with the busiest rooms as heads above it, `drawer` a tab on the side edge with a full-height drawer and a
 * rail of rooms, `dock` a bar at the bottom that opens upwards, `quick` the bubble with new messages as cards above it
 * that take a reaction or a reply without opening the chat.
 */
export type ChatUiMode = 'bubble' | 'heads' | 'drawer' | 'dock' | 'quick';

/** State of the chat window, kept by the page script. */
export interface ChatUiState {
	open: boolean;
	target: ChatTarget | null;
	/** Grows on every open. */
	seq: number;
	/** The bubble and the window widget draw this mode. Missing from a page script older than the modes. */
	mode?: ChatUiMode;
	/** The corner the bubble is placed by: `b`/`t` bottom or top, `r`/`l` right or left. */
	corner?: 'br' | 'bl' | 'tr' | 'tl';
	/** The bubble is in the operator's own `#smartico-chat-bubble` element: no drawer tab or dock bar, the round look. */
	inline?: boolean;
	/**
	 * The bubble's offsets from `corner`, px, and whether the label hides it on this device (the chat then opens only
	 * from links). A widget that draws the whole chat (the page script's holder is the whole page) places itself by them.
	 */
	place?: { x: number; y: number; hidden: boolean };
	/** The page script takes the device for a phone: the chat window takes the whole screen. */
	mobile?: boolean;
}

/** `window._smartico.chat`: opens and closes the chat window. The chat data methods are on `_smartico.api`. */
export interface SmarticoChatUi {
	open(target?: ChatTarget): void;
	close(): void;
	getState(): ChatUiState;
	/** Returns a function that removes the callback. */
	onStateChange(cb: (state: ChatUiState) => void): () => void;
}
