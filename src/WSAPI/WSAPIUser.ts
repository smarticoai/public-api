import { CoreUtils } from '../Core';
import { ECacheContext, OCache } from '../OCache';
import { ActivityLogActivities } from '../ActivityLog';
import {
	TActivityLog,
	TLevel,
	TLevelCurrent,
	TSegmentCheckResult,
	TUserProfile,
	UserLevelExtraCountersT,
} from './WSAPITypes';
import {
	CACHE_DATA_SEC,
	onUpdateContextKey,
} from './WSAPIBase';
import { WSAPIBase } from './WSAPIBase';

// Cache-key part for an id filter; callers sometimes pass a single id instead of an array.
const idsKey = (ids: unknown): string => (Array.isArray(ids) ? ids.join(',') : ids == null ? '' : String(ids));

// A segment id as the server compares it: a number. A numeric text ("123", read from an HTML attribute) is taken; anything
// else is refused, because the server answers an id it cannot read with a plain "not matching".
const segmentId = (v: unknown): number => {
	const id = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
	if (typeof id !== 'number' || !Number.isInteger(id)) throw new Error(`segment id must be a number, got ${JSON.stringify(v)}`);
	return id;
};

/** @group User */
export class WSAPIUser extends WSAPIBase {
	/**
	 * Returns the current user's public profile — the source of truth for
	 * balances (points / gems / diamonds), the current level ID, the
	 * display username + avatar, language, public tags, and the inbox
	 * unread count. **This method is synchronous** (returns `TUserProfile`,
	 * not a Promise): the SDK keeps a local snapshot of the user's public
	 * properties that is initialised at identify time and kept live by a
	 * server-driven update channel — every call returns the latest cached
	 * values without a network round-trip.
	 *
	 * Subscribe to changes by registering a callback on `_smartico.on('props_change', ...)`
	 * — the callback fires with the full snapshot at identify and with
	 * partial-key updates on every subsequent server push (typically
	 * under 1 second after the underlying state change).
	 *
	 * @remarks
	 * **Preconditions**
	 * The tracker must be initialised — calling this before the identify
	 * round-trip completes throws (`"Tracker is not initialized, cannot
	 * getUserProfile"`). Safe ways to wait for readiness:
	 * - register `_smartico.on('identify', (errCode, props) => ...)` —
	 *   fires once after a successful identify with the full props
	 * - register `_smartico.on('props_change', () => ...)` — fires first
	 *   at identify with the full snapshot, then on every push update
	 *
	 * **What's kept live (push-updated)**
	 * Balance fields (`ach_points_balance`, `ach_gems_balance`,
	 * `ach_diamonds_balance`, `ach_points_ever`), `ach_level_current_id`,
	 * `core_public_tags`, `core_inbox_unread_count`, `core_user_language`,
	 * `avatar_url`, `public_username`, and the AI-driven recommended-amount
	 * fields all flow over the SDK's user-properties update channel as
	 * partial updates — the snapshot is patched in place when any of them
	 * change server-side. Re-call `getUserProfile()` (or watch
	 * `props_change`) to observe new values.
	 *
	 * **Reading state from the returned profile**
	 * Balances (`ach_points_balance`, `ach_gems_balance`,
	 * `ach_diamonds_balance`) are the canonical source for affordability
	 * checks across the SDK — compare against `entry_fee_amount` (clans),
	 * `registration_cost_points` / `_gems` / `_diamonds` (tournaments), and
	 * `price` / `discounted_price` + `purchase_type` (store items).
	 * `ach_points_ever` is monotonic — store purchases deduct from
	 * `ach_points_balance` but NEVER from `ach_points_ever`, so it remains
	 * useful for level-progress math (`required_points` on the next
	 * {@link getLevels} entry minus `ach_points_ever`). `ach_level_current_id`
	 * is the FK into the level ladder — resolve metadata via
	 * {@link getCurrentLevel} (richer, includes progress %) or
	 * {@link getLevels} (full ladder lookup table).
	 *
	 * **Inbox unread count** — `core_inbox_unread_count` on this profile
	 * is push-updated in real time (under 1 second). For an inbox badge,
	 * prefer this field over `getInboxUnreadCount` (which is cached
	 * for 30 s) — same value, fresher signal.
	 *
	 * **Language**: `core_user_language` reflects the server's stored
	 * language. If the consumer just called `_smartico.changeLanguage(...)`,
	 * the field may briefly lag the local intent until the server push
	 * arrives. Use `_smartico.getPublicProps()` for the
	 * client-fallback-applied version if instant accuracy matters.
	 *
	 * **Idempotency / Side effects**: trivially safe — no network call,
	 * no state mutation.
	 *
	 * **UI guidance**: see [UI Guide — `getUserProfile`](../../docs/ui/user/UIGuide_getUserProfile.md).
	 *
	 * **Visitor mode**: not supported — throws. Visitor sessions do not
	 * have a public-profile snapshot.
	 *
	 * @returns The current cached `TUserProfile` snapshot. A shallow copy —
	 *          mutating it does not affect the SDK's internal state.
	 * @throws  `Error("Tracker is not initialized, cannot getUserProfile")`
	 *          if called before identify completes or from a visitor session.
	 *
	 * @example
	 * ```ts
	 * // Wait for identify before calling.
	 * window._smartico.on('identify', (errCode) => {
	 *   if (errCode !== 0) return;
	 *   const profile = window._smartico.api.getUserProfile();
	 *   console.log('[smartico] initial profile loaded — render the user widget:', profile);
	 * });
	 *
	 * // Stay in sync with live updates.
	 * window._smartico.on('props_change', (changed) => {
	 *   // `changed` is the partial keys for this push (full snapshot at identify).
	 *   const profile = window._smartico.api.getUserProfile();
	 *   console.log('[smartico] profile updated — re-render any widgets bound to:', Object.keys(changed),
	 *     '— balances now:', profile.ach_points_balance, profile.ach_gems_balance, profile.ach_diamonds_balance);
	 *
	 *   // React to specific fields.
	 *   if ('ach_level_current_id' in changed) {
	 *     console.log('[smartico] level changed — call getCurrentLevel() for richer detail, animate the level badge');
	 *   }
	 *   if ('core_inbox_unread_count' in changed) {
	 *     console.log('[smartico] inbox unread count changed — update the badge to:', profile.core_inbox_unread_count);
	 *   }
	 * });
	 *
	 * // Affordability gating example — used inside a clan / tournament / store CTA handler.
	 * const profile = window._smartico.api.getUserProfile();
	 * const item = await window._smartico.api.getStoreItems().then(items => items[0]);
	 * const price = item.discounted_price ?? item.price;
	 * const balance = {
	 *   points: profile.ach_points_balance,
	 *   gems: profile.ach_gems_balance,
	 *   diamonds: profile.ach_diamonds_balance,
	 * }[item.purchase_type];
	 * if (balance < price) {
	 *   console.log('[smartico] insufficient', item.purchase_type, '— disable Buy and show deficit', price - balance);
	 * }
	 * ```
	 */
	public getUserProfile(): TUserProfile {
		if (this.api.tracker) {
			const o: TUserProfile = Object.assign({}, this.api.tracker.userPublicProps);
			o.avatar_url = CoreUtils.avatarUrl(this.api.tracker.userPublicProps.avatar_id, this.api.avatarDomain);
			return o;
		} else {
			throw new Error('Tracker is not initialized, cannot getUserProfile');
		}
	}

	/**
	 * Checks whether the current user matches a single segment, returning
	 * `true` / `false` directly. Use this as a decision primitive to gate
	 * UI surfaces (e.g. show a "VIP lounge" tab only when the user is in
	 * the VIP segment), or to drive segment-specific CTA copy.
	 *
	 * Every call is a server round-trip — there is no SDK-side cache. For
	 * checking multiple segments in one round-trip, use
	 * {@link checkSegmentListMatch} instead.
	 *
	 * @remarks
	 * **Refresh model**
	 * - **No client cache.** Every call sends a request; the SDK does not
	 *   memoize results.
	 * - **No push event** notifies the consumer when segment membership
	 *   flips (the user crosses a qualification threshold, or the
	 *   operator changes the segment definition). Membership changes
	 *   become visible only on the next `checkSegmentMatch` call.
	 * - **Behavioral segments (configured against BigQuery) have batch
	 *   lag** — even if the user's activity has changed (deposit, wager,
	 *   etc.), the segment-membership result may not reflect that change
	 *   until the next batch evaluation run (typically up to several
	 *   hours).
	 *
	 * **Rate limit** (important)
	 * The server caps `checkSegment*` calls at **10 requests per
	 * 60-second window**, with a minimum gap of **~5 seconds between
	 * consecutive calls**. Avoid calling on every render — cache the
	 * result client-side for the session, or until you have a reason to
	 * believe the user's state changed (e.g. after a deposit completes,
	 * a level changes via {@link getUserProfile}'s `props_change`, or a
	 * specific custom event fires).
	 *
	 * **`is_matching: false` is ambiguous on the server** — both "the
	 * segment doesn't exist for this label" and "the user doesn't
	 * qualify" return `false` with no distinguishing signal. Pass IDs
	 * you've verified are valid for your label.
	 *
	 * **Idempotency**: safe. Read-only. No side effects (no analytics
	 * events, no DB writes).
	 *
	 * **Visitor mode**: not supported.
	 *
	 * @param segment_id  The segment ID. Segment IDs are label-scoped;
	 *                    the same numeric ID can refer to different
	 *                    segments under different labels. Use the IDs
	 *                    configured for your label. A numeric string
	 *                    (`"123"`, e.g. read from an HTML attribute) is
	 *                    accepted as the number.
	 * @returns           `true` if the user currently matches the
	 *                    segment, `false` otherwise. `false` also covers
	 *                    the "segment doesn't exist for this label"
	 *                    case — these are not distinguishable.
	 * @throws            (the promise rejects) when `segment_id` is not a
	 *                    number or a numeric string — for example an
	 *                    array: pass several IDs to
	 *                    {@link checkSegmentListMatch} instead.
	 *
	 * @example
	 * ```ts
	 * const isVip = await window._smartico.api.checkSegmentMatch(vipSegmentId);
	 * if (isVip) {
	 *   console.log('[smartico] user is in VIP segment — render the VIP-only widget surface');
	 * } else {
	 *   console.log('[smartico] user not in VIP segment (or segment id misconfigured) — hide the VIP surface');
	 * }
	 *
	 * // Cache the result for the session; re-check after material user-state changes.
	 * window._smartico.on('props_change', async (changed) => {
	 *   if ('ach_points_ever' in changed || 'ach_level_current_id' in changed) {
	 *     const fresh = await window._smartico.api.checkSegmentMatch(vipSegmentId);
	 *     console.log('[smartico] user state changed — VIP membership now:', fresh);
	 *   }
	 * });
	 * ```
	 */
	public async checkSegmentMatch(segment_id: number | string): Promise<boolean> {
		if (Array.isArray(segment_id)) throw new Error('checkSegmentMatch takes one segment id; pass several to checkSegmentListMatch');
		const id = segmentId(segment_id);
		const r = await this.api.coreCheckSegments(this.userExtId, [id]);
		if (r && r.find((s) => s.segment_id === id && s.is_matching)) {
			return true;
		} else {
			return false;
		}
	}

	/**
	 * Checks the current user's membership in multiple segments in a
	 * single server round-trip — returns a `TSegmentCheckResult[]` with
	 * one entry per *unique* segment ID. Use this instead of looping
	 * {@link checkSegmentMatch} when you need to evaluate several
	 * segments at once (e.g. multi-segment composite gating, A/B-style
	 * cohort detection).
	 *
	 * @remarks
	 * **Response order is NOT guaranteed**
	 * The server returns results in an unspecified order — different
	 * from the input array. Always correlate by the `segment_id` field on
	 * each `TSegmentCheckResult` rather than by array position. The
	 * returned array length may also be smaller than the input array
	 * (duplicate IDs are silently de-duplicated server-side).
	 *
	 * **Single round-trip**
	 * The entire `segment_ids` array is sent in one request. Two segments
	 * cost the same as one in terms of network latency and rate-limit
	 * consumption (one call = one rate-limit slot, regardless of how many
	 * segments).
	 *
	 * **Shared semantics with `checkSegmentMatch`**
	 * Both methods wrap the same underlying server endpoint and share
	 * the same caching, refresh, rate-limit, and ambiguity behavior. See
	 * {@link checkSegmentMatch} for: no client cache · no push event for
	 * membership changes · behavioral segments have batch lag · rate
	 * limit (10 requests / 60 s, ~5 s minimum gap between calls) ·
	 * `is_matching: false` doesn't distinguish "not in segment" from
	 * "segment doesn't exist for this label".
	 *
	 * **Idempotency**: safe. Read-only. No side effects.
	 *
	 * **Visitor mode**: not supported.
	 *
	 * @param segment_ids  Array of segment IDs to check. Duplicates are
	 *                     silently de-duplicated server-side. Segment IDs
	 *                     are label-scoped — use the IDs configured for
	 *                     your label. The IDs may also be passed as
	 *                     separate arguments (`checkSegmentListMatch(1, 2)`),
	 *                     and a numeric string (`"123"`) is accepted as the
	 *                     number.
	 * @returns            Array of `{ segment_id, is_matching }` results.
	 *                     Order is NOT guaranteed; correlate by
	 *                     `segment_id`. Length may be less than the input
	 *                     when duplicate IDs were sent.
	 * @throws             (the promise rejects) when any ID is not a number
	 *                     or a numeric string; nothing is sent.
	 *
	 * @example
	 * ```ts
	 * const segmentIds = [vipSegmentId, newPlayerSegmentId, freeRollSegmentId];
	 * const results = await window._smartico.api.checkSegmentListMatch(segmentIds);
	 *
	 * // Always correlate by segment_id — the response order is unspecified.
	 * const byId = new Map(results.map(r => [r.segment_id, r.is_matching]));
	 *
	 * if (byId.get(vipSegmentId)) {
	 *   console.log('[smartico] user is in VIP segment — render VIP surface');
	 * }
	 * if (byId.get(newPlayerSegmentId) && byId.get(freeRollSegmentId)) {
	 *   console.log('[smartico] new player AND eligible for free roll — show the welcome promo');
	 * }
	 *
	 * // Cache the result map for the session; refresh on material state changes.
	 * ```
	 */
	public async checkSegmentListMatch(segment_ids: (number | string)[] | number | string, ...more: (number | string)[]): Promise<TSegmentCheckResult[]> {
		const ids = (Array.isArray(segment_ids) ? segment_ids : [segment_ids]).concat(more).map(segmentId);
		return await this.api.coreCheckSegments(this.userExtId, ids);
	}

	/**
	 * Returns the full level ladder configured for the current label —
	 * one `TLevel` per active level, in the order the player climbs it
	 * (lowest first; `ordinal_position` is a 1-based index into the
	 * returned array). Use this to render a level map / progression
	 * screen, or as a lookup table to resolve `ach_level_current_id` from
	 * {@link getUserProfile} into a richer level object.
	 *
	 * @remarks
	 * **Server-side filtering**
	 * The server returns ALL active levels for the label. There is NO
	 * per-user filtering on visibility, level-status, or anything else —
	 * the response is identical across users of the same label. Apply
	 * `visibility_points` filtering client-side if you want to hide
	 * not-yet-reached levels (compare against
	 * `getUserProfile().ach_points_ever` and exclude levels where
	 * `visibility_points > ach_points_ever`).
	 *
	 * **Sort order**
	 * The returned array is already sorted the way the default Smartico
	 * widget shows the ladder: the first level, then `required_points`,
	 * then `required_level_counter_1`, then `required_level_counter_2`
	 * (an empty counter last), then the level id. On a points-only label
	 * the counters are empty, so this is the `required_points` order.
	 * `ordinal_position` is a 1-based index into that order — no
	 * client-side sort is needed, also on labels with sliding-window
	 * counters (see {@link getUserLevelExtraCounters}).
	 *
	 * **Cache TTL**: the SDK caches the response for 30 seconds. Cache
	 * is fully cleared on login / logout. Operator-driven level edits
	 * surface on the next cache miss.
	 *
	 * **Idempotency / Side effects**: safe. Read-only metadata. Calls
	 * within the cache window de-duplicate to the same cached array.
	 *
	 * **UI guidance**: see [UI Guide — `getLevels`](../../docs/ui/user/UIGuide_getLevels.md).
	 *
	 * **Visitor mode**: supported. Use `_smartico.vapi(lang).getLevels()`
	 * to fetch the ladder for anonymous viewers; the level configuration
	 * is label-scoped static data so the response is meaningful even
	 * without an authenticated user. Per-user fields (the implicit
	 * "current level" via {@link getCurrentLevel}, or the user's progress)
	 * are not available in visitor mode.
	 *
	 * @returns Promise resolving to the ordered `TLevel[]` ladder. Empty
	 *          if no levels are configured for the label.
	 *
	 * @example
	 * ```ts
	 * const [levels, profile] = await Promise.all([
	 *   window._smartico.api.getLevels(),
	 *   Promise.resolve(window._smartico.api.getUserProfile()),
	 * ]);
	 *
	 * // Resolve the user's current level by ID.
	 * const current = levels.find(l => l.id === profile.ach_level_current_id);
	 * console.log('[smartico] render header badge — current level:', current?.name,
	 *   '(position', current?.ordinal_position, 'of', levels.length, ')');
	 *
	 * // Filter to levels the user has unlocked enough to see.
	 * const visible = levels.filter(l =>
	 *   l.visibility_points == null || l.visibility_points <= profile.ach_points_ever
	 * );
	 * console.log('[smartico] render the level map with', visible.length, 'visible tiles');
	 *
	 * // Visitor-mode equivalent: returns the same ladder; no per-user state.
	 * // const visitorLevels = await window._smartico.vapi('EN').getLevels();
	 * ```
	 */
	public async getLevels(): Promise<TLevel[]> {
		return OCache.use(onUpdateContextKey.Levels, ECacheContext.WSAPI, () => this.api.levelsGetT(this.userExtId), CACHE_DATA_SEC);
	}

	/**
	 * Returns the user's current level — every `TLevel` field plus a
	 * computed `progress` percentage toward the next level. Use this to
	 * power a level badge with a progress bar.
	 *
	 * @remarks
	 * **How `progress` is computed**
	 * The SDK derives `progress` as the *delta-from-current-level-floor*:
	 * `(ach_points_ever − current.required_points) / (next.required_points
	 * − current.required_points) × 100`, clamped to `[0, 100]`. At the
	 * highest level (no next level), `progress` is `100`. Reading the
	 * source values directly from {@link getUserProfile}'s
	 * `ach_points_ever` and {@link getLevels} would also work, but
	 * `progress` saves the math.
	 *
	 * **Cache TTL & freshness**
	 * The response is cached for 30 seconds, but the SDK automatically
	 * drops that cache whenever a user-properties update arrives — the
	 * same live channel that backs {@link getUserProfile}. The practical
	 * effect depends on the label's leveling logic:
	 * - **Points-based or operator-manual leveling**: a points or level
	 *   change flows through the user-properties channel, so the cache is
	 *   busted at that moment and the next `getCurrentLevel()` call
	 *   returns up-to-date data without waiting out the TTL.
	 * - **Counter-based leveling** (level driven by sliding-window
	 *   counters such as deposit or wagering totals over a recent window —
	 *   see {@link getUserLevelExtraCounters}): ordinary progress changes
	 *   are recomputed by a periodic server job and do NOT emit a
	 *   user-properties update, so they become visible on this method only
	 *   after the 30 s TTL expires (or after `_smartico.api.clearCaches()`).
	 *
	 * Avoid calling `clearCaches()` on the points/manual path — it's
	 * unnecessary there (the cache is already refreshed on the property
	 * update) and forces a slower extra round-trip.
	 *
	 * **Leveling logic**
	 * The semantics of how a user advances depends on the label's
	 * leveling logic (configured per brand): points-only (the default),
	 * sliding-window with extra counters (uses
	 * {@link getUserLevelExtraCounters}), or fully-manual operator
	 * assignment. `progress` is computed as the default Smartico widget
	 * does: on a points-only label from `ach_points_ever`; on a label with
	 * counters, points and each counter the next level raises share the
	 * bar equally. It's not meaningful for manual-only labels where level
	 * changes are operator-driven rather than points-driven.
	 *
	 * **Idempotency**: safe. Read-only. Repeated calls within the cache
	 * window return a deep-cloned cached value without a network
	 * round-trip.
	 *
	 * **Side effects**: none — pure read.
	 *
	 * **Visitor mode**: not supported.
	 *
	 * @returns Promise resolving to `TLevelCurrent` — the current level
	 *          plus `progress: number` (0–100).
	 *
	 * @example
	 * ```ts
	 * const level = await window._smartico.api.getCurrentLevel();
	 * console.log('[smartico] render level badge — name:', level.name,
	 *   'progress:', Math.round(level.progress), '%');
	 *
	 * // Detect level-up via getUserProfile's push channel. No clearCaches()
	 * // needed — the SDK already drops the level cache on this update.
	 * window._smartico.on('props_change', async (changed) => {
	 *   if ('ach_level_current_id' in changed) {
	 *     const fresh = await window._smartico.api.getCurrentLevel();
	 *     console.log('[smartico] user levelled up — animate badge to new level:', fresh.name);
	 *   }
	 * });
	 * ```
	 */
	public async getCurrentLevel(): Promise<TLevelCurrent> {
		return OCache.use(onUpdateContextKey.CurrentLevel, ECacheContext.WSAPI, () => this.api.getLevelCurrent(this.userExtId), CACHE_DATA_SEC);
	}

	/**
	 * Returns the user's current values for the two label-defined "extra
	 * counters" used by sliding-window leveling logic. Operators
	 * configure what each counter means per label (e.g. `level_counter_1`
	 * = total deposits in the last 30 days, `level_counter_2` = total
	 * wagering in the last 30 days). Compare against
	 * `required_level_counter_1` / `_2` on the next level from
	 * {@link getLevels} to know how close the user is to advancing.
	 *
	 * @remarks
	 * **When this matters**
	 * Only labels configured for sliding-window leveling populate the
	 * counter fields. On the default points-only leveling model, both
	 * `level_counter_1` and `level_counter_2` are `undefined`. Detect
	 * a points-only label by either counter being `undefined`.
	 *
	 * **Counter semantics — operator-defined**
	 * The SDK exposes raw numeric values; the meaning of each counter
	 * (deposit amount, wager amount, lifetime spend, etc.) is fully
	 * operator-defined per label. Resolve labels for display via
	 * `getTranslations` — the operator's display strings are
	 * stored under the translation keys `levelsCounter1Name` and
	 * `levelsCounter2Name`.
	 *
	 * **Refresh cadence**
	 * Sliding-window counters are recomputed by a periodic server-side
	 * job. Its rebuild cadence is operator-configured per brand —
	 * commonly daily, though it can be set more frequent — so level
	 * transitions driven by counter changes surface with a latency tied
	 * to that rebuild schedule after the underlying activity (e.g. a
	 * deposit), not in real time.
	 *
	 * **Idempotency**: safe. Read-only. Repeated calls within the cache
	 * window return a deep-cloned cached value without a network
	 * round-trip.
	 *
	 * **Side effects**: none — pure read.
	 *
	 * **Visitor mode**: not supported.
	 *
	 * @returns Promise resolving to `UserLevelExtraCountersT`. Both
	 *          fields are `undefined` on labels not using sliding-window
	 *          leveling.
	 *
	 * @example
	 * ```ts
	 * const [counters, levels, profile] = await Promise.all([
	 *   window._smartico.api.getUserLevelExtraCounters(),
	 *   window._smartico.api.getLevels(),
	 *   Promise.resolve(window._smartico.api.getUserProfile()),
	 * ]);
	 *
	 * // Quick detection: undefined means this label doesn't use sliding-window leveling.
	 * if (counters.level_counter_1 === undefined) {
	 *   console.log('[smartico] points-only label — skip counter UI; show points progress only');
	 *   return;
	 * }
	 *
	 * // Find the next level and render a 3-bar progress block.
	 * const currentIdx = levels.findIndex(l => l.id === profile.ach_level_current_id);
	 * const next = levels[currentIdx + 1];
	 * if (next) {
	 *   console.log('[smartico] render points bar:', profile.ach_points_ever, '/', next.required_points);
	 *   if (next.required_level_counter_1) {
	 *     console.log('[smartico] render counter 1 bar:', counters.level_counter_1, '/', next.required_level_counter_1);
	 *   }
	 *   if (next.required_level_counter_2) {
	 *     console.log('[smartico] render counter 2 bar:', counters.level_counter_2, '/', next.required_level_counter_2);
	 *   }
	 * }
	 * ```
	 */
	public async getUserLevelExtraCounters(): Promise<UserLevelExtraCountersT> {
		return OCache.use(
			onUpdateContextKey.LevelExtraCounters,
			ECacheContext.WSAPI,
			() => this.api.getUserGamificationInfoT(this.userExtId),
			CACHE_DATA_SEC,
		);
	}

	/**
	 * Returns the user's activity history within the requested time window,
	 * ordered newest-first. By default it returns wallet changes only (points /
	 * gems / diamonds). Pass `new_format: true` to get the full activity feed,
	 * which also includes missions, badges, levels, tournaments and other
	 * activity rows — no separate call.
	 *
	 * Existing wallet fields (`type`, `amount`, `balance`, `source_type_id`, …)
	 * stay stable. Clients that only read those keep working without
	 * `new_format`; clients that opt in should use `is_wallet_entry` to tell
	 * wallet rows from other activity, and can read `activity_type_id`, `meta`
	 * and `source_entity_*` to render them. The full feed must be enabled on the
	 * Smartico side; where it is not, `new_format: true` still returns wallet
	 * rows only (and `types` / `src_types` are ignored).
	 *
	 * @remarks
	 * **Preconditions**
	 * - User must be authenticated. Visitor mode is not guarded at the SDK level
	 *   but is not meaningful — activity is per-user.
	 *
	 * **Pagination — `from` / `to` are offset + ceiling, not timestamps**
	 * The SDK derives `offset = from`, `limit = min(to - from, 50)` — the server
	 * hard-caps a single response at 50 entries. For infinite scroll, advance
	 * `from` by 50 between calls. Both `startTimeSeconds` and `endTimeSeconds`
	 * are epoch seconds bounding the window the server scans.
	 *
	 * **Filtering** — optional server-side filters:
	 * - `types` — {@link ActivityLogActivities} / `type_id` values (e.g. Points=3, Gems=1)
	 * - `src_types` — {@link PointChangeSourceType} / `source_type_id` values
	 * Omit both for an unfiltered window. Both filters apply only together with
	 * `new_format: true`.
	 *
	 * **Subscription model (`onUpdate`)**
	 * The callback fires when the user's `ach_points_balance`,
	 * `ach_gems_balance`, or `ach_diamonds_balance` changes (i.e. whenever a
	 * wallet event lands). The pushed payload is a re-fetch of the SAME window
	 * the subscribing call used (`startTimeSeconds` / `endTimeSeconds` / `from` /
	 * `to` / filters / `new_format`). Because `endTimeSeconds` is fixed, rows
	 * created after it are not in the payload — when your window ends at "now",
	 * treat `onUpdate` as a "new activity arrived" signal and re-call
	 * `getActivityLog` with a fresh `endTimeSeconds`. Only the most recent call
	 * that passed an `onUpdate` stays subscribed.
	 *
	 * **Refresh**
	 * - The SDK caches results for 30 seconds.
	 * - Push triggers fire only on balance changes; transactions that don't
	 *   alter a balance (theoretical zero-amount entries) won't refresh.
	 *
	 * **Visitor mode**: not meaningful (no per-user history available).
	 *
	 * **UI guidance**: see [UI Guide — `getActivityLog`](../../docs/ui/user/UIGuide_getActivityLog.md).
	 *
	 * @returns Array of {@link TActivityLog} ordered newest-first.
	 *
	 * @example
	 * ```ts
	 * const now = Math.floor(Date.now() / 1000);
	 * const start = now - 86400 * 30; // 30 days
	 *
	 * const log = await window._smartico.api.getActivityLog({
	 *     startTimeSeconds: start,
	 *     endTimeSeconds:   now,
	 *     from: 0,
	 *     to:   50,
	 *     new_format: true, // the filters below apply only with new_format
	 *     types: [1], // Gems only (ActivityLogActivities.Gems)
	 *     src_types: [11], // Tournament wins only (PointChangeSourceType.Tournament)
	 *     onUpdate: (refreshed) => {
	 *         console.log('[smartico] wallet changed — payload re-fetched for the same window:', refreshed.length, 'rows');
	 *         // The window ends at the original `now` — re-call getActivityLog with a fresh endTimeSeconds to include the new row.
	 *     },
	 * });
	 *
	 * for (const row of log) {
	 *     const sign = row.amount >= 0 ? '+' : '';
	 *     console.log('[smartico] activity row — render with', row.type === 0 ? 'points' : row.type === 1 ? 'gems' : 'diamonds', 'icon, color by sign:', sign + row.amount, 'balance after:', row.balance, 'source:', row.source_type_id);
	 * }
	 * ```
	 */
	public async getActivityLog({
		startTimeSeconds,
		endTimeSeconds,
		from,
		to,
		types,
		src_types,
		new_format,
		onUpdate,
	}: {
		/** Window start in epoch seconds. */
		startTimeSeconds: number;
		/** Window end in epoch seconds. */
		endTimeSeconds: number;
		/** Pagination offset (0-based). */
		from: number;
		/** Pagination ceiling (exclusive); server caps `to - from` at 50. */
		to: number;
		/** Optional — filter by {@link ActivityLogActivities} / `type_id`. */
		types?: number[];
		/** Optional — filter by {@link PointChangeSourceType} / `source_type_id`. */
		src_types?: number[];
		/** Optional — `true` returns the full activity feed (all activity kinds) where it is enabled; omitted returns wallet changes only. */
		new_format?: boolean;
		/** Optional push callback; on every wallet change it receives a re-fetch of this same window (see Subscription model). */
		onUpdate?: (data: TActivityLog[]) => void;
	}): Promise<TActivityLog[]> {

		const cacheKey = `${onUpdateContextKey.ActivityLog}:${startTimeSeconds}:${endTimeSeconds}:${from}:${to}:${idsKey(types)}:${idsKey(src_types)}:${new_format ? 1 : 0}`;

		if (typeof onUpdate === 'function') {
			this.onUpdateCallback.set(onUpdateContextKey.ActivityLog, onUpdate);
			// Remember the requested window so a push refresh re-fetches THIS window
			// and writes the matching composite cache key (see notifyActivityLogUpdate).
			this.activityLogOnUpdateParams = { startTimeSeconds, endTimeSeconds, from, to, types, src_types, new_format };
		}

		return await OCache.use(
			cacheKey,
			ECacheContext.WSAPI,
			() => this.api.getActivityLogT(this.userExtId, startTimeSeconds, endTimeSeconds, from, to, types, src_types, new_format),
			CACHE_DATA_SEC,
		);
	}

	/**
	 * Returns the activity types that exist for the current user's brand —
	 * the {@link ActivityLogActivities} values that can appear in the full
	 * activity feed of {@link getActivityLog} (`new_format: true`). Use it to
	 * build an activity-type filter that offers only the features the brand
	 * actually uses, the way the default Smartico UI does.
	 *
	 * @remarks
	 * **Preconditions**
	 * - User must be authenticated.
	 * - The full activity feed must be enabled on the Smartico side. Where it is
	 *   not, or the server does not report types yet, the result is an empty
	 *   array — show every filter option in that case.
	 *
	 * **Scope** — the list is brand-wide, not per user and not per time window:
	 * a type is listed when the brand has that kind of activity at all, even if
	 * the current user has no rows of it yet.
	 *
	 * **Mapping to filter options** — show an option when at least one of its
	 * types is in the list; always show "All" and Points. Don't use
	 * `TangiblePrize` (13) to decide visibility: it can come from the store,
	 * mini-games, raffles or prize drops. See the
	 * [UI Guide](../../docs/ui/user/UIGuide_getActivityLog.md#activity-type-filter)
	 * for the mapping the default Smartico UI uses.
	 *
	 * **Refresh** — the SDK caches the result for 30 seconds. The list changes
	 * rarely; reading it once when the activity screen opens is enough.
	 *
	 * **Visitor mode**: not supported (activity is per-user).
	 *
	 * @returns Array of {@link ActivityLogActivities} values; empty when unknown.
	 *
	 * @example
	 * ```ts
	 * const types = await window._smartico.api.getActivityLogAvailableTypes();
	 * const showTournaments = types.length === 0 || types.includes(18) || types.includes(19);
	 * console.log('[smartico] show the Tournaments filter option:', showTournaments);
	 * ```
	 */
	public async getActivityLogAvailableTypes(): Promise<ActivityLogActivities[]> {
		return await OCache.use(
			`${onUpdateContextKey.ActivityLog}:availableTypes`,
			ECacheContext.WSAPI,
			() => this.api.getActivityLogAvailableTypes(this.userExtId),
			CACHE_DATA_SEC,
		);
	}

	/** @hidden Last window passed to `getActivityLog` with an `onUpdate`, so a push
	 * refresh re-fetches the same window and updates its matching composite cache key. */
	private activityLogOnUpdateParams: {
		startTimeSeconds: number;
		endTimeSeconds: number;
		from: number;
		to: number;
		types?: number[];
		src_types?: number[];
		new_format?: boolean;
	} | undefined;

	protected async notifyActivityLogUpdate() {
		const params = this.activityLogOnUpdateParams;
		// No consumer has subscribed to a specific window yet — nothing to refresh.
		if (!params) {
			return;
		}

		const payload = await this.api.getActivityLogT(
			this.userExtId,
			params.startTimeSeconds,
			params.endTimeSeconds,
			params.from,
			params.to,
			params.types,
			params.src_types,
			params.new_format,
		);
		const cacheKey = `${onUpdateContextKey.ActivityLog}:${params.startTimeSeconds}:${params.endTimeSeconds}:${params.from}:${params.to}:${idsKey(params.types)}:${idsKey(params.src_types)}:${params.new_format ? 1 : 0}`;

		OCache.set(cacheKey, payload, ECacheContext.WSAPI);

		const onUpdate = this.onUpdateCallback.get(onUpdateContextKey.ActivityLog);
		if (typeof onUpdate === 'function') {
			onUpdate(payload);
		}
	}
}
