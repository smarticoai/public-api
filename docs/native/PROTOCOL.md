# Smartico Native Protocol

Protocol documentation for native clients.

This document describes the low-level protocol for communicating with Smartico backend via WebSocket. Each method has a request ClassId and response ClassId that should be used to identify the message type.

---

## Table of Contents

- [Connection Lifecycle](#connection-lifecycle)
  - [Ping / Pong](#ping--pong)
  - [One connection](#one-connection)
  - [Compression](#compression)
  - [Init](#init)
    - [Protocol version](#protocol-version)
    - [Stored settings](#stored-settings)
  - [Identify](#identify)
  - [Login](#login)
  - [Logout](#logout)
- [Common Message Fields](#common-message-fields)

### Server Initiated Messages
- [Overview](#server-initiated-messages)
- [CLIENT_PUBLIC_PROPERTIES_CHANGED_EVENT](#client_public_properties_changed_event)
- [CLIENT_ENGAGEMENT_EVENT_NEW](#client_engagement_event_new)
- [RELOAD_ACHIEVEMENTS_EVENT](#reload_achievements_event)
- [SAW_SPINS_COUNT_PUSH](#saw_spins_count_push)
- [SAW_SHOW_SPIN_PUSH](#saw_show_spin_push)
- [JP_WIN_PUSH](#jp_win_push)
- [SAW_PRIZE_DROP_WIN_PUSH](#saw_prize_drop_win_push)
- [FORM_SHOW_PUSH](#form_show_push)
- [CUSTOM_EVENT_PUSH](#custom_event_push)
- [CLIENT_EXECUTE_DEEPLINK_EVENT](#client_execute_deeplink_event)
- [CLIENT_EXECUTE_JS_EVENT](#client_execute_js_event)

### API Methods

#### User
- [getUserGamificationInfo](#getusergamificationinfo)
- [checkSegmentListMatch](#checksegmentlistmatch)
- [setAvatar](#setavatar)
- [setCustomUsername](#setcustomusername)

#### Levels
- [getLevels](#getlevels)

#### Missions
- [getMissions](#getmissions)
- [requestMissionOptIn](#requestmissionoptin)
- [requestMissionClaimReward](#requestmissionclaimreward)
- [getAchCategories](#getachcategories)

#### Custom Sections
- [getCustomSections](#getcustomsections)

#### Bonuses
- [getBonuses](#getbonuses)
- [claimBonus](#claimbonus)

#### Store
- [getStoreItems](#getstoreitems)
- [buyStoreItem](#buystoreitem)
- [getStoreCategories](#getstorecategories)
- [getStorePurchasedItems](#getstorepurchaseditems)

#### Mini-Games
- [getMiniGames](#getminigames)
- [playMiniGame](#playminigame)
- [playMiniGameBatch](#playminigamebatch)
- [miniGameWinAcknowledge](#minigamewinacknowledge)
- [getMiniGamesHistory](#getminigameshistory)
- [acknowledgeMiniGameSpinPush](#acknowledgeminigamespinpush)
- [miniGameWinAcknowledgeBatch](#minigamewinacknowledgebatch)
- [prizeDropWinAcknowledge](#prizedropwinacknowledge)

#### Tournaments
- [getTournamentsList](#gettournamentslist)
- [getTournamentInstanceInfo](#gettournamentinstanceinfo)
- [registerInTournament](#registerintournament)
- [getClanTournamentPlayers](#getclantournamentplayers)

#### Clans
- [getClans](#getclans)
- [getClanInfo](#getclaninfo)
- [joinClan](#joinclan)

#### Avatars
- [getAvatarsList](#getavatarslist)
- [getAvatarsCustomized](#getavatarscustomized)
- [getAvatarPrompts](#getavatarprompts)

#### Leaderboard
- [getLeaderBoard](#getleaderboard)

#### Inbox
- [getInboxMessages](#getinboxmessages)
- [getInboxUnreadCount](#getinboxunreadcount)
- [getInboxMessageBody](#getinboxmessagebody)
- [markInboxMessageAsRead](#markinboxmessageasread)
- [markAllInboxMessagesAsRead](#markallinboxmessagesasread)
- [markInboxMessageAsFavorite](#markinboxmessageasfavorite)
- [deleteInboxMessage](#deleteinboxmessage)
- [deleteAllInboxMessages](#deleteallinboxmessages)

#### Jackpots
- [getJackpots](#getjackpots)
- [jackpotOptIn](#jackpotoptin)
- [jackpotOptOut](#jackpotoptout)
- [getJackpotWinners](#getjackpotwinners)
- [getJackpotEligibleGames](#getjackpoteligiblegames)
- [getJackpotLatestPots](#getjackpotlatestpots)

#### Engagement Tracking
- [reportEngagementImpression](#reportengagementimpression)
- [reportEngagementAction](#reportengagementaction)
- [reportEngagementFailed](#reportengagementfailed)
- [trackActivity](#trackactivity)

#### Push Notifications
- [registerPushNotificationsToken](#registerpushnotificationstoken)

#### Other
- [getTranslations](#gettranslations)
- [getActivityLog](#getActivityLog)
- [getActivityLogAvailableTypes](#getactivitylogavailabletypes)
- [getRelatedItemsForGame](#getrelateditemsforgame)

#### Raffles
- [getRaffles](#getraffles)
- [getRaffleDrawRun](#getraffledrawrun)
- [getRaffleDrawRunsHistory](#getraffledrawrunshistory)
- [claimRafflePrize](#claimraffleprize)
- [requestRaffleOptin](#requestraffleoptin)
- [getRaffleWonPrizes](#getrafflewonprizes)

---

# Connection Lifecycle

This section describes the mandatory sequence of messages required to establish a session with the Smartico backend. Native clients **must** implement this flow before calling any API methods.

**Connection flow:**

```
1. Connect to WebSocket
2. Send INIT (cid: 3)       → Receive INIT_RESPONSE (cid: 4)
3. Send IDENTIFY (cid: 5)   → Receive IDENTIFY_RESPONSE (cid: 6)
4. Send LOGIN (cid: 7)      → Receive LOGIN_RESPONSE (cid: 11)
5. Session is now active — API methods can be called
6. Maintain connection with PING/PONG keepalive
7. When user logs out: Send LOGOUT (cid: 8) → Receive LOGOUT_RESPONSE (cid: 12)
```

---

## Ping / Pong

WebSocket keepalive mechanism. The server sends `PING` (cid: 1), the client must respond with `PONG` (cid: 2). Additionally, the client should send a proactive `PING` if no messages are received within **29 seconds** to prevent the connection from being dropped.

**Server → Client:**

```json
{"cid": 1}
```

**Client → Server (response):**

```json
{"cid": 2}
```

> **Implementation note:** When any message is received from the server, reset the keepalive timer. If no messages arrive within 29 seconds, send `{"cid": 1}` proactively.

---

## One connection

- Open one connection per app and share it between all screens.
- When the app returns from the background, reconnect only if the connection was closed.
- After an unexpected close, reconnect with a growing delay, for example 1, 2, 4 and 8 seconds, then every 30 seconds.
- After a reconnect, ask again only for the data the open screen shows. Send the stored hash of the [settings](#stored-settings) and of the [level map](#getlevels), so the server does not send unchanged data again.
- Ask for a list when its screen opens. Server pushes carry the changes. [CLIENT_PUBLIC_PROPERTIES_CHANGED_EVENT](#client_public_properties_changed_event) carries the new points and level. [SAW_SPINS_COUNT_PUSH](#saw_spins_count_push) carries the new spin count of one mini-game. To get that mini-game's details, ask for it alone with `saw_template_ids`. See [getMiniGames](#getminigames).

---

## Compression

The server supports WebSocket compression, `permessage-deflate` from RFC 7692. Use a WebSocket library that offers it in the handshake.

To check it, look at the handshake response. It must contain the header `Sec-WebSocket-Extensions: permessage-deflate`.

---

## Init

First message after WebSocket connection is established. Identifies the label (operator) and brand.

### Request

**ClassId:** `3` (INIT)

| Field | Type | Description |
|-------|------|-------------|
| `label_key` | `string` | Public API key for the label |
| `brand_key` | `string` | Brand key (optional, `null` if not used) |
| `device_id` | `string` | Unique device identifier (persisted across sessions) |
| `session_id` | `string` | A new random id for each app session, for example a UUID. Must not be empty. The server refuses an `INIT` without it |
| `pv` | `number` | Protocol version for this connection (optional, recommended: `2`). Without it the server uses version 1 — see [Protocol version](#protocol-version) |
| `hash_code` | `string` | Optional. The `hash_code` of the settings you stored from an earlier `INIT_RESPONSE`. Leave it out when you have no stored copy. See [Stored settings](#stored-settings) |

**Example:**

```json
{
  "cid": 3,
  "label_key": "your_label_api_key",
  "brand_key": null,
  "device_id": "550e8400-e29b-41d4-a716-446655440000",
  "session_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "pv": 2,
  "hash_code": "8c2f4e1a"
}
```

### Response

**ClassId:** `4` (INIT_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `errCode` | `number` | Error code (`0` = success) |
| `errMsg` | `string` | Error message (optional) |
| `settings` | `object` | Label settings, a key-value map. `{}` when they equal the stored copy whose `hash_code` you sent. See [Stored settings](#stored-settings) |
| `hash_code` | `string \| null` | Hash of these settings. Store it with them and send it in the next `INIT`. `null` means you drop the stored copy |
| `products` | `number[]` | Enabled product types for this label |
| `label_id` | `number` | Internal label ID |
| `payload.pv` | `number` | Protocol version the server agreed to. Missing = version 1 |

**Example:**

```json
{
  "cid": 4,
  "errCode": 0,
  "settings": {
    "PUBLIC_API_URL": "https://api.smartico.ai"
  },
  "products": [1, 2],
  "label_id": 123,
  "hash_code": "8c2f4e1a",
  "payload": {
    "pv": 2
  }
}
```

> **Important:** Wait for a successful `INIT_RESPONSE` (errCode: 0) before sending `IDENTIFY`.

### Protocol version

Send `"pv": 2` in `INIT` to get smaller mini-game replies. The server answers the version it agreed to in `payload.pv`; when it is missing, the connection stays on version 1 (today's shapes, unchanged).

What version 2 changes:

| ClassId | Version 2 |
|---------|-----------|
| `701` SAW_GET_SPINS_RESPONSE | Templates have no `prizesMap` (read prizes from `prizes`) and no server-only fields |
| `717` GET_SAW_HISTORY_RESPONSE | Rows have no `template`; they carry `saw_game_type_id`, `saw_template_name`, `saw_template_thumbnail` and the won `prize` instead. Max 50 rows per page |

A single request can send its own `pv` (e.g. `"pv": 1`) to get the version 1 shape for that request only.

On version 1, the server may send a short mini-game list, with only `saw_template_id` and `spin_count` for each mini-game. An app that shows mini-games sends `"pv": 2`.

### Stored settings

Store `settings` with their `hash_code`, so the server does not send them again on the next connection:

1. On an `INIT_RESPONSE` with `settings` and a `hash_code`, store both. Keep one copy per `label_key` and `brand_key`.
2. In the next `INIT`, send the stored `hash_code`.
3. Read the response:

| `INIT_RESPONSE` | What to do |
|-----------------|------------|
| `settings: {}` and the `hash_code` you sent | The settings are unchanged. Use the stored copy whose `hash_code` you sent |
| `settings` and a `hash_code` | The settings changed. Use them and store them with the new `hash_code` |
| `hash_code: null` | Drop the stored copy and use `settings` as sent |

`hash_code` is an opaque string. Store and compare it as is.

**Example of unchanged settings:**

```json
{
  "cid": 4,
  "errCode": 0,
  "settings": {},
  "products": [1, 2],
  "label_id": 123,
  "hash_code": "8c2f4e1a",
  "payload": {
    "pv": 2
  }
}
```

---

## Identify

Identifies (authenticates) the user. Must be sent after a successful `INIT`.

### Request

**ClassId:** `5` (IDENTIFY)

| Field | Type | Description |
|-------|------|-------------|
| `ext_user_id` | `string` | External user ID (your system's user identifier) |
| `hash` | `string` | HMAC authentication hash |
| `ua` | `object` | User agent / device information (optional) |

**Example:**

```json
{
  "cid": 5,
  "ext_user_id": "user_12345",
  "hash": "a1b2c3d4e5f6..."
}
```

### Response

**ClassId:** `6` (IDENTIFY_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `errCode` | `number` | Error code (`0` = success) |
| `errMsg` | `string` | Error message (optional) |
| `user_id` | `number` | Smartico internal user ID |
| `ext_user_id` | `string` | External user ID (echoed back) |
| `public_username` | `string` | User's display name |
| `avatar_id` | `string` | User's current avatar ID |
| `props` | `object` | User's public properties (points, level, balances) |
| `pubic_username_set` | `boolean` | Whether the user has set a custom username |

**Example:**

```json
{
  "cid": 6,
  "errCode": 0,
  "user_id": 98765,
  "ext_user_id": "user_12345",
  "public_username": "Player123",
  "avatar_id": "av_001",
  "props": {
    "ach_points_balance": 1500,
    "ach_level_current": "Silver",
    "ach_points_ever": 5000
  },
  "pubic_username_set": false
}
```

> **Important:** Wait for a successful `IDENTIFY_RESPONSE` (errCode: 0) before sending `LOGIN` or any API methods.

---

## Login

Sent after a successful `IDENTIFY` to report a user login event. Contains optional user-agent metadata.

### Request

**ClassId:** `7` (LOGIN)

| Field | Type | Description |
|-------|------|-------------|
| `payload` | `object` | Optional metadata (user agent info, custom data) |

**Example:**

```json
{
  "cid": 7,
  "payload": {
    "ua_os_name": "iOS",
    "ua_device_type": "mobile",
    "ua_browser": "native"
  }
}
```

### Response

**ClassId:** `11` (LOGIN_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `errCode` | `number` | Error code (`0` = success) |
| `errMsg` | `string` | Error message (optional) |

**Example:**

```json
{
  "cid": 11,
  "errCode": 0
}
```

---

## Logout

Logs the user out. After receiving a successful response, the client should forget user data and reconnect if needed.

### Request

**ClassId:** `8` (LOGOUT)

No method-specific fields required.

**Example:**

```json
{
  "cid": 8
}
```

### Response

**ClassId:** `12` (LOGOUT_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `errCode` | `number` | Error code (`0` = success) |
| `errMsg` | `string` | Error message (optional) |

**Example:**

```json
{
  "cid": 12,
  "errCode": 0
}
```

> **Recommended action:** On successful logout, clear cached user data and reconnect the WebSocket to start a fresh session.

---

## Common Message Fields

All **request** messages must include the following base fields:

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | ClassId — message type identifier |
| `uuid` | `string` | Unique request identifier |
| `ts` | `number` | Timestamp in milliseconds |

All **response** messages include the following base fields:

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | ClassId — message type identifier |
| `uuid` | `string` | Message identifier. Usually a new value set by the server, **not** the request's `uuid` — see [Matching responses to requests](#matching-responses-to-requests) |
| `errCode` | `number` | Error code (`0` = success) |
| `errMsg` | `string` | Error message (optional, present when `errCode` != 0) |

> **Note:** These common fields are omitted from individual method descriptions below to avoid duplication. Only method-specific fields are listed.

### Matching responses to requests

- Match a response to its request by the response `cid` (each method below names its response ClassId).
- Do not rely on `uuid` for this: only a few responses copy the request's `uuid`, most carry a new one.
- Keep at most one request in flight per response ClassId. To call the same method several times (for example, winners of several jackpots), send the next request after the previous response has arrived. Otherwise you cannot tell which response belongs to which request.
- Responses to different methods can arrive in a different order than the requests were sent.

---

# Server Initiated Messages

Server initiated messages are sent by the server to the client without a prior request. The client should listen for these ClassIds and react accordingly (update UI, show notification, re-fetch data).

Unlike request/response methods, server initiated messages can arrive at any time during an active WebSocket connection.

## Summary

| ClassId | Name | Description |
|---------|------|-------------|
| `108` | CLIENT_PUBLIC_PROPERTIES_CHANGED_EVENT | User properties changed (balance, points) |
| `110` | CLIENT_ENGAGEMENT_EVENT_NEW | New inbox message received |
| `504` | RELOAD_ACHIEVEMENTS_EVENT | Achievements/missions data changed |
| `706` | SAW_SPINS_COUNT_PUSH | Spin count updated |
| `707` | SAW_SHOW_SPIN_PUSH | Trigger to show mini-game |
| `808` | JP_WIN_PUSH | Jackpot win notification |
| `708` | SAW_PRIZE_DROP_WIN_PUSH | Prize drop win notification |
| `1050` | FORM_SHOW_PUSH | Trigger to show a data-collection form |
| `1051` | CUSTOM_EVENT_PUSH | An event the operator's own server pushed to this user |
| `105` | CLIENT_EXECUTE_DEEPLINK_EVENT | Execute deep link on client |
| `107` | CLIENT_EXECUTE_JS_EVENT | Execute JavaScript on client |

---

## CLIENT_PUBLIC_PROPERTIES_CHANGED_EVENT

Sent when user's public properties change (points balance, gems, inbox count, etc.).

**ClassId:** `108`

**Example:**

```json
{
  "cid": 108,
  "props": {
    "core_inbox_unread_count": 3,
    "ach_points_balance": 1500,
    "ach_gems_balance": 25,
    "ach_diamonds_balance": 10
  }
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `props.core_inbox_unread_count` | `number` | Number of unread inbox messages |
| `props.ach_points_balance` | `number` | Current points balance |
| `props.ach_gems_balance` | `number` | Current gems balance |
| `props.ach_diamonds_balance` | `number` | Current diamonds balance |

**Recommended action:** Update UI elements showing user balance or inbox badge.

---

## CLIENT_ENGAGEMENT_EVENT_NEW

Sent when a new engagement event (inbox message) is received.

**ClassId:** `110`

**Example:**

```json
{
  "cid": 110
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |

**Recommended action:** Re-fetch inbox messages using the appropriate API method.

---

## RELOAD_ACHIEVEMENTS_EVENT

Sent when achievements or missions data has changed and needs to be refreshed.

**ClassId:** `504`

**Example:**

```json
{
  "cid": 504
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |

**Recommended action:** Re-fetch missions/achievements data using the appropriate API method.

---

## SAW_SPINS_COUNT_PUSH

Sent when the user's available spin count changes.

**ClassId:** `706`

**Example:**

```json
{
  "cid": 706,
  "saw_template_id": 123,
  "spin_count": 5
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `saw_template_id` | `number` | ID of the mini-game template |
| `spin_count` | `number` | Current number of available spins |

**Recommended action:** Update the spin count badge/counter in UI.

---

## SAW_SHOW_SPIN_PUSH

Sent as a trigger to display a mini-game to the user (Spin-A-Wheel, Scratch Card, Gift Box, etc.).

**ClassId:** `707`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `pending_message_id` | `number` | ID of the pending message that triggered this push |
| `saw_template_id` | `number` | ID of the mini-game template to display |
| `saw_game_type_id` | `number` | Game type: `1` = SpinAWheel, `2` = ScratchCard, `3` = MatchX, `4` = GiftBox, `5` = PrizeDrop, `6` = Quiz, `7` = LootboxWeekdays, `8` = LootboxCalendarDays, `9` = TreasureHunt, `10` = Voyager, `11` = Plinko, `12` = CoinFlip |

**Example:**

```json
{
  "cid": 707,
  "pending_message_id": 456,
  "saw_template_id": 123,
  "saw_game_type_id": 1
}
```

**Recommended action:** Use `saw_template_id` and `saw_game_type_id` to display the appropriate mini-game UI to the user.

---

## JP_WIN_PUSH

Sent when a jackpot is won. Delivered both to the winner and to other players taking
part in the same jackpot — `winners[].is_me` distinguishes the two, and the copy sent
to other players has its `public_username` masked.

**ClassId:** `808`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `jackpot` | [`JackpotDetails`](../api/interfaces/JackpotDetails.md) | The jackpot that exploded, including its live `pot` snapshot. `pot.explode_date_ts` is the explosion time (epoch ms). `jp_public_meta.custom_data` arrives here as a raw JSON string |
| `winners` | [`JackPotWinPushWinner[]`](../api/interfaces/JackPotWinPushWinner.md) | Winner entries — currently always a single entry |

**`winners[]` entry:**

| Field | Type | Description |
|-------|------|-------------|
| `user_id` | `number` | Smartico user ID of the winner |
| `ext_user_id` | `string` | Operator's external user ID of the winner |
| `is_me` | `boolean` | `true` when this copy was delivered to the winner themselves |
| `public_username` | `string` | Winner display name; masked unless `is_me` (masking can be disabled per brand on request) |
| `public_username_custom` | `string` | Custom display name; falls back to `public_username` when not set |
| `winning_amount_jp_currency` | `number` | Won amount in the jackpot currency (real + bonus combined) |
| `winning_amount_wallet_currency` | `number` | Won amount in the user's wallet currency (real + bonus combined) |
| `winning_position` | `number` | Winner position; currently always `1` |
| `winning_game_id` | `string \| null` | External game ID of the game whose bet triggered the win. `null` when the triggering bet context is unavailable |
| `winning_provider_id` | `string \| null` | External provider ID of that game's provider. `null` when the triggering bet context is unavailable |
| `bet_original_date` | `number \| null` | Placement time of the triggering bet as reported by the operator (epoch ms) — not the time Smartico processed it. `null` when unavailable |
| `pending_approve` | `boolean` | Present only on the `is_me: true` copy; `true` while the win awaits manual approval before payout |

**Example:**

```json
{
  "cid": 808,
  "jackpot": {
    "jp_template_id": 1183,
    "jp_type_id": 1,
    "jp_public_meta": {
      "name": "Major",
      "description": "1% on top of your bet amount will be contributed to the Jackpot",
      "image_url": "https://cdn.example/Jackpot2.jpg",
      "winner_template": { "id": "0", "content": "" },
      "not_winner_template": { "id": "0", "content": "" },
      "placeholder1": null,
      "placeholder2": null,
      "priority": "2",
      "custom_data": "{}"
    },
    "jp_currency": "EUR",
    "user_currency": "USD",
    "related_games": [],
    "contribution_type": 2,
    "contribution_value": 0.5,
    "contribution_rules": [],
    "pot": {
      "jp_template_id": 1183,
      "jp_pot_id": 306053,
      "user_id": null,
      "current_pot_amount": 0,
      "current_pot_amount_user_currency": 0,
      "explode_date_ts": 1782295329703,
      "current_pot_temperature": 0
    },
    "is_opted_in": true,
    "is_auto_opt_in": true,
    "ach_related_game_allow_all": true,
    "registration_count": 412,
    "expose_winners_over_api": true
  },
  "winners": [
    {
      "user_id": 731,
      "ext_user_id": "player-731",
      "is_me": true,
      "public_username": "LuckyPlayer",
      "public_username_custom": "LuckyPlayer",
      "winning_amount_jp_currency": 16.720332488,
      "winning_amount_wallet_currency": 98.525768722,
      "winning_position": 1,
      "winning_game_id": "book-of-ra-deluxe",
      "winning_provider_id": "novomatic",
      "bet_original_date": 1782295327112,
      "pending_approve": false
    }
  ]
}
```

**Recommended action:** Show the jackpot win notification / celebration. Use
`winners[0].is_me` to pick the winner vs. other-player presentation, and
`jackpot.jp_public_meta.winner_template` / `not_winner_template` for the HTML.
`winning_game_id` / `winning_provider_id` let you link back to the triggering game in
your lobby — treat both, and `bet_original_date`, as optional. Re-fetch jackpot data
afterwards to refresh the pot amount.

---

## SAW_PRIZE_DROP_WIN_PUSH

Sent when a prize drop is won by the user.

**ClassId:** `708`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `request_id` | `string` | Unique request ID (GUID) |
| `saw_template_id` | `number` | Mini-game template ID |
| `saw_prize` | `object` | Prize details (SAWPrize object) |
| `saw_template` | `object` | Template details (SAWTemplate object) |
| `pending_message_id` | `number` | ID of the pending message |

**Example:**

```json
{
  "cid": 708,
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "saw_template_id": 123,
  "saw_prize": { "saw_prize_id": 1, "prize_value": 100 },
  "saw_template": { "saw_template_id": 123, "saw_game_type_id": 5 },
  "pending_message_id": 456
}
```

**Recommended action:** Display prize drop win notification and call `prizeDropWinAcknowledge` to acknowledge.

---

## FORM_SHOW_PUSH

Sent as a trigger to display a data-collection form to the user, fired by a campaign's "Show Form" activity. Fire-and-forget — there is no response ClassId; the client reports the funnel back through the regular EVENT channel (`form_viewed` / `form_submitted`).

**ClassId:** `1050`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `form_id` | `number` | ID of the form to display |
| `engagement_uid` | `string` | Engagement instance uid — pass it back on the form content request and submit so the server ties the display to the campaign engagement |
| `uuid` | `string` | Message correlation id (not the engagement uid) |

**Example:**

```json
{
  "cid": 1050,
  "form_id": 11,
  "engagement_uid": "1322b558-9bd8-4514-9adb-e6c9f8210c1f",
  "uuid": "c6ed2c18-0e76-4863-a090-c17ac5959785"
}
```

**Recommended action:** Fetch and render the form for `form_id`, forwarding `engagement_uid` on the content fetch and on submit.

---

## CUSTOM_EVENT_PUSH

Sent when the operator's own server pushes an event to this user through Smartico. It arrives on every open connection of the user. Fire-and-forget — there is no response ClassId and no acknowledgement.

**ClassId:** `1051`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `data` | `object` | The payload exactly as the operator's server sent it (up to 64 KB). Smartico does not read or change it |
| `uuid` | `string` | Unique per event; the same on every connection of the user and on the resend after a short reconnect — dedupe on it when the user has several connections |
| `ts` | `number` | Server time of the push, epoch milliseconds |

**Example:**

```json
{
  "cid": 1051,
  "data": { "type": "cashback_ready", "amount": 42 },
  "uuid": "be761e1b-4278-4a19-bc96-370df4660ba3",
  "ts": 1793917753436
}
```

**Recommended action:** Hand `data` to the part of the app that owns that kind of event. Delivery is at most once per connection: an event is never sent twice to one connection, but it can be lost when a connection drops silently, so do not rely on it for anything the app cannot fetch again.

---

## CLIENT_EXECUTE_DEEPLINK_EVENT

Server-initiated event to execute a deep link on the client.

**ClassId:** `105`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `engagement_uid` | `string` | Engagement unique ID |
| `engagement_id` | `number` | Engagement ID |
| `root_audience_id` | `number` | Root audience ID |
| `payload` | `object` | Contains `dp` field with the deep link URL |

**Example:**

```json
{
  "cid": 105,
  "engagement_uid": "eng-001",
  "engagement_id": 1,
  "root_audience_id": 1,
  "payload": { "dp": "myapp://promotions/summer" }
}
```

**Recommended action:** Report impression via ClassId 103, then navigate to the deep link URL.

---

## CLIENT_EXECUTE_JS_EVENT

Server-initiated event to execute JavaScript code on the client. Native clients should handle this appropriately or ignore.

**ClassId:** `107`

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `cid` | `number` | Message type identifier |
| `engagement_uid` | `string` | Engagement unique ID |
| `engagement_id` | `number` | Engagement ID |
| `root_audience_id` | `number` | Root audience ID |
| `script` | `string` | JavaScript code to execute |

**Example:**

```json
{
  "cid": 107,
  "engagement_uid": "eng-001",
  "engagement_id": 1,
  "root_audience_id": 1,
  "script": "console.log('hello')"
}
```

**Recommended action:** Report impression via ClassId 103. For native clients, evaluate if the script can be handled natively or ignore.

---

# API Methods

## User

### getUserGamificationInfo

Get user's gamification data including points, level, balances and counters.

#### Request

**ClassId:** `527` (GET_ACHIEVEMENT_USER_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

**Example:**

```json
{
  "cid": 527,
  "uuid": "abc-123",
  "ts": 1699999999999
}
```

#### Response

**ClassId:** `528` (GET_ACHIEVEMENT_USER_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `points_balance` | `number` | Current points balance |
| `gems_balance` | `number` | Current gems balance |
| `diamonds_balance` | `number` | Current diamonds balance |
| `points_ever` | `number` | Total points ever earned |
| `current_level` | `number` | Current user level ID |
| `level_counter_1` | `number` | Level counter 1 (for advanced leveling) |
| `level_counter_2` | `number` | Level counter 2 (for advanced leveling) |
| `points_board_period_type_1` | `number` | Points for leaderboard period type 1 |
| `points_board_period_type_2` | `number` | Points for leaderboard period type 2 |
| `points_board_period_type_3` | `number` | Points for leaderboard period type 3 |

**Example:**

```json
{
  "cid": 528,
  "uuid": "abc-123",
  "errCode": 0,
  "points_balance": 1500,
  "gems_balance": 50,
  "diamonds_balance": 10,
  "points_ever": 25000,
  "current_level": 5,
  "level_counter_1": 100,
  "level_counter_2": 0,
  "points_board_period_type_1": 500,
  "points_board_period_type_2": 1200,
  "points_board_period_type_3": 3000
}
```

---

### checkSegmentListMatch

Check if the current user belongs to one or more segments. Pass a single ID or multiple IDs in the array.

#### Request

**ClassId:** `161`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `segment_id` | `number[]` | ✓ | Array of segment IDs to check |

**Example:**

```json
{
  "cid": 161,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "segment_id": [1, 2, 3]
}
```

#### Response

**ClassId:** `162`

| Field | Type | Description |
|-------|------|-------------|
| `segments` | [`TSegmentCheckResult[]`](../api/interfaces/TSegmentCheckResult.md) | Array of segment check results |

**Example:**

```json
{
  "cid": 162,
  "errCode": 0,
  "errMsg": null,
  "segments": [
    { "segment_id": 1, "is_matching": true },
    { "segment_id": 2, "is_matching": false },
    { "segment_id": 3, "is_matching": true }
  ]
}
```

---

### setAvatar

Set user's avatar.

#### Request

**ClassId:** `157`

| Field | Type | Description |
|-------|------|-------------|
| `avatar_id` | `string` | Avatar ID to set |
| `skip_change_event` | `boolean` | If true, skips the avatar changed event (optional) |

**Example:**

```json
{
  "cid": 157,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "avatar_id": "av_001"
}
```

#### Response

**ClassId:** `158`

| Field | Type | Description |
|-------|------|-------------|
| `avatar_id` | `string` | Updated avatar ID |

**Example:**

```json
{
  "cid": 158,
  "uuid": "abc-123",
  "errCode": 0,
  "avatar_id": "av_001"
}
```

---

### setCustomUsername

Set user's custom display name.

#### Request

**ClassId:** `159`

| Field | Type | Description |
|-------|------|-------------|
| `public_username_custom` | `string` | Custom username to set |

**Example:**

```json
{
  "cid": 159,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "public_username_custom": "SuperPlayer"
}
```

#### Response

**ClassId:** `160`

| Field | Type | Description |
|-------|------|-------------|
| `public_username_custom` | `string` | Updated custom username |

**Example:**

```json
{
  "cid": 160,
  "uuid": "abc-123",
  "errCode": 0,
  "public_username_custom": "SuperPlayer"
}
```

---

## Levels

### getLevels

Get list of all levels defined in the system.

#### Request

**ClassId:** `500`

**Example:**

```json
{
  "cid": 500,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `hash_code` | `string` | Optional. The `hash_code` of the level map you stored from an earlier response. Leave it out when you have no stored copy |

**Example with a stored level map:**

```json
{
  "cid": 500,
  "uuid": "550e8400-e29b-41d4-a716-446655440001",
  "ts": 1704067200000,
  "hash_code": "9f86d081884c7d659a2feaa0c55ad015"
}
```

Ask for the level map when the levels screen opens, after the language changes and after a reconnect. New points and the current level come in [CLIENT_PUBLIC_PROPERTIES_CHANGED_EVENT](#client_public_properties_changed_event).

---

#### Response

**ClassId:** `501`

**Example:**

```json
{
  "cid": 501,
  "errCode": 0,
  "errMsg": null,
  "levels": [
    {
      "level_id": 1,
      "level_public_meta": {
        "name": "Bronze",
        "description": "Starting level",
        "image_url": "https://cdn.example.com/bronze.png"
      },
      "required_points": 0,
      "is_first_level": true,
      "required_level_counter_1": 0,
      "required_level_counter_2": 0,
      "general_level_progress": 0
    },
    {
      "level_id": 2,
      "level_public_meta": {
        "name": "Silver",
        "description": "Second level",
        "image_url": "https://cdn.example.com/silver.png"
      },
      "required_points": 1000,
      "is_first_level": false,
      "required_level_counter_1": 0,
      "required_level_counter_2": 0,
      "general_level_progress": 0
    }
  ]
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `levels` | [`Level[]`](../api/interfaces/Level.md) | Array of level objects. Empty when the map equals the stored copy whose `hash_code` you sent |
| `hash_code` | `string \| null` | Hash of this level map. Store it with the map and send it in the next request. `null` means you drop the stored copy |

**Stored level map.** Read the response:

| Response | What to do |
|----------|------------|
| `levels: []` and the `hash_code` you sent | The map is unchanged. Use the stored copy |
| `levels` and a `hash_code` | The map changed. Use it and store it with the new `hash_code` |
| `hash_code: null` | Drop the stored copy and use `levels` as sent |

Keep one stored copy per user and language.

**Example of an unchanged level map:**

```json
{
  "cid": 501,
  "errCode": 0,
  "levels": [],
  "hash_code": "9f86d081884c7d659a2feaa0c55ad015"
}
```

---

## Missions

### getMissions

Get all missions and badges for the current user.

> **Note:** This API returns both Missions and Badges. Filter achievements entity by `ach_type_id`  to get only missions (`1`) or only badges (`2`).

#### Request

**ClassId:** `502` (GET_ACHIEVEMENT_MAP_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

**Example:**

```json
{
  "cid": 502,
  "uuid": "abc-123",
  "ts": 1699999999999
}
```

#### Response

**ClassId:** `503` (GET_ACHIEVEMENT_MAP_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `achievements` | [`UserAchievement[]`](../api/interfaces/UserAchievement.md) | Array of achievements (missions + badges) |

Note: a mission available only on some weekdays or days of the month carries `activity_period_next_start_ts` (epoch ms) while it is outside its active days and is configured to be shown before it opens. Show it as locked with an "opens in" countdown and request the list again when that time passes. Opt-in is refused with error `40013` until then.

**Example:**

```json
{
  "cid": 503,
  "uuid": "abc-123",
  "errCode": 0,
  "achievements": [
    {
      "ach_id": 101,
      "ach_type_id": 1,
      "ach_public_meta": {
        "name": "Daily Login",
        "description": "Login every day for 7 days",
        "image_url": "https://cdn.example.com/mission.png",
        "reward": "100 Points"
      },
      "isCompleted": false,
      "isLocked": false,
      "requiresOptin": false,
      "isOptedIn": true,
      "progress": 42,
      "achievementTasks": [
        {
          "task_id": 201,
          "task_public_meta": {
            "name": "Login Day 1"
          },
          "isCompleted": true,
          "userProgress": 100,
          "executionCount": 1,
          "userExecutedCount": 1
        }
      ]
    }
  ]
}
```

---

### requestMissionOptIn

Opt-in to a mission that requires opt-in.

#### Request

**ClassId:** `525` (MISSION_OPTIN_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `achievementId` | `number` | Mission ID |

#### Response

**ClassId:** `526` (MISSION_OPTIN_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### requestMissionClaimReward

Claim reward for a completed mission.

#### Request

**ClassId:** `539` (ACHIEVEMENT_CLAIM_PRIZE_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `ach_id` | `number` | Mission ID |
| `ach_completed_id` | `number` | Completion record ID |

#### Response

**ClassId:** `540` (ACHIEVEMENT_CLAIM_PRIZE_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getAchCategories

Get mission and badge categories.

#### Request

**ClassId:** `537` (GET_ACH_CATEGORIES_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `538` (GET_ACH_CATEGORIES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `categories` | [`AchCategory[]`](../api/interfaces/AchCategory.md) | Array of categories |

---

## Custom Sections

### getCustomSections

Get custom UI sections.

#### Request

**ClassId:** `523` (GET_CUSTOM_SECTIONS_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `524` (GET_CUSTOM_SECTIONS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `customSections` | `object` | Map of section ID to [`UICustomSection`](../api/interfaces/UICustomSection.md) |

---

## Bonuses

### getBonuses

Get all bonuses for the current user.

#### Request

**ClassId:** `600` (GET_BONUSES_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

**Example:**

```json
{
  "cid": 600,
  "uuid": "abc-123",
  "ts": 1699999999999
}
```

#### Response

**ClassId:** `601` (GET_BONUSES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `bonuses` | [`Bonus[]`](../api/interfaces/Bonus.md) | Array of bonus objects |

Each bonus may carry `activityDetails`, a JSON string. Its `bonus_amount` is the amount the bonus was given with (dynamic bonuses, jackpot wins). Replace a `{{amount}}` placeholder in `labelBonusTemplateMetaMap.description` and `acknowledge` with it, rounded to 2 decimals (empty when there is no amount); the JS SDK does this in `getBonuses()`.

**Example:**

```json
{
  "cid": 601,
  "uuid": "abc-123",
  "errCode": 0,
  "bonuses": [
    {
      "id": 12345,
      "redeemable": true,
      "createDate": "2024-01-15T10:30:00Z",
      "bonusStatusId": 1,
      "labelBonusTemplateMetaMap": {
        "description": "Welcome Bonus",
        "acknowledge": "Claim your bonus!",
        "image_url": "https://cdn.example.com/bonus.png"
      },
      "bonusMetaMap": {
        "uiAmount": "$100"
      }
    }
  ]
}
```

---

### claimBonus

Claim a bonus by its ID.

#### Request

**ClassId:** `602` (CLAIM_BONUS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `bonusId` | `number` | ID of the bonus to claim |

**Example:**

```json
{
  "cid": 602,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "bonusId": 12345
}
```

#### Response

**ClassId:** `603` (CLAIM_BONUS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `success` | `boolean` | Whether the claim was successful |

**Example:**

```json
{
  "cid": 603,
  "uuid": "abc-123",
  "errCode": 0,
  "success": true
}
```

---

## Store

### getStoreItems

Get all available store items.

#### Request

**ClassId:** `509` (GET_SHOP_ITEMS_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `510` (GET_SHOP_ITEMS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `items` | [`StoreItem[]`](../api/interfaces/StoreItem.md) | Array of store items |

---

### buyStoreItem

Purchase a store item.

#### Request

**ClassId:** `511` (BUY_SHOP_ITEM_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `itemId` | `number` | ID of the item to buy |

#### Response

**ClassId:** `512` (BUY_SHOP_ITEM_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getStoreCategories

Get store categories.

#### Request

**ClassId:** `515` (GET_SHOP_CATEGORIES_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `516` (GET_SHOP_CATEGORIES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `categories` | [`StoreCategory[]`](../api/interfaces/StoreCategory.md) | Array of categories |

---

### getStorePurchasedItems

Get user's purchase history.

#### Request

**ClassId:** `541` (ACH_SHOP_ITEM_HISTORY_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `limit` | `number` | Max items to return (default 20) |
| `offset` | `number` | Offset for pagination |

#### Response

**ClassId:** `542` (ACH_SHOP_ITEM_HISTORY_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `items` | [`StoreItem[]`](../api/interfaces/StoreItem.md) | Array of purchased items |

---

## Mini-Games

### getMiniGames

Get all available mini-games (spin wheels, scratch cards, etc.).

#### Request

**ClassId:** `700` (SAW_GET_SPINS_REQUEST)

All fields are optional. Without them the response holds every mini-game available to the user.

| Field | Type | Description |
|-------|------|-------------|
| `is_visitor_mode` | `boolean` | Request the mini-games for visitors (not logged in) |
| `saw_template_ids` | `number[]` | Return only these mini-games, after the same visitor, date, day and segment checks as the full list. Send valid integer ids only: when no id can be read, the full list is returned |
| `only_visible` | `boolean` | Leave out the mini-games a lobby hides: `flow_builder_only` ones, and `visibile_when_can_spin` ones the user can't play (no spins left, or a points / gems / diamonds cost above the balance) |
| `active_saw_template_id` | `number` | With `only_visible`: the mini-game the user has open. It is kept even when it can't be played any more (a `flow_builder_only` one is still left out) |

`saw_template_ids` and `only_visible` can be combined: both apply. An empty `templates` list means the user can't see any of the asked mini-games.

**Example** (lobby, with one mini-game open):

```json
{
  "cid": 700,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "only_visible": true,
  "active_saw_template_id": 123
}
```

**Example** (one mini-game, e.g. opened by a deep link):

```json
{
  "cid": 700,
  "uuid": "abc-124",
  "ts": 1699999999999,
  "saw_template_ids": [123]
}
```

#### Response

**ClassId:** `701` (SAW_GET_SPINS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `templates` | [`SAWTemplate[]`](../api/interfaces/SAWTemplate.md) | Array of mini-game templates. Protocol version 2: no `prizesMap`, use `prizes` |

Note: per-prize stock statistics (`pool`, `wins_count`, `weekdays`, `active_from_ts` / `active_till_ts`) are present on each template's `prizes` only when the template's `expose_game_stat_on_api` is enabled; otherwise the server strips them (`pool` is kept for MatchX / Quiz / Bingo game types).

Note: for gems / diamonds prizes and raffle-ticket prizes, `prize_value` is only a default — read the real amount from `prize_details_json`, the same way the default Smartico UI does:
- gems / diamonds prize: `prize_details_json._gems_diamonds_type` is `0` (gems only — use `gems`), `1` (diamonds only — use `diamonds`) or `2` (both — the prize gives `gems` and `diamonds`).
- raffle-ticket prize: `prize_details_json.tickets_count`.
Fall back to `prize_value` when these are missing or `0`.

---

### playMiniGame

Play a mini-game and get prize.

#### Request

**ClassId:** `702` (SAW_DO_SPIN_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `request_id` | `string` | Client-generated unique request ID (GUID) |
| `saw_template_id` | `number` | Mini-game template ID |

**Example:**

```json
{
  "cid": 702,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "saw_template_id": 123
}
```

#### Response

**ClassId:** `703` (SAW_DO_SPIN_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `saw_prize_id` | `number` | Won prize ID |
| `request_id` | `string` | Request ID for acknowledgement |

---

### playMiniGameBatch

Play a mini-game multiple times in a single request.

#### Request

**ClassId:** `712` (SAW_DO_SPIN_BATCH_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `spins` | `array` | Array of spin objects with `request_id` (string) and `saw_template_id` (number) |

#### Response

**ClassId:** `713` (SAW_DO_SPIN_BATCH_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `results` | `SAWDoSpinResponse[]` | Array of spin results |

Each item in `results`:

| Field | Type | Description |
|-------|------|-------------|
| `request_id` | `string` | Request ID matching the request |
| `saw_prize_id` | `number` | Won prize ID |
| `errCode` | `number` | Error code for this spin (`0` = success) |
| `errMsg` | `string` | Error message (if any) |
| `jackpot_amount` | `number` | Jackpot amount if won jackpot prize (optional) |
| `first_spin_in_period` | `number` | Whether this is the first spin in the period |

#### Example

**Request:**
```json
{
  "cid": 712,
  "uuid": "batch-123",
  "ts": 1699999999999,
  "spins": [
    { "request_id": "spin-1", "saw_template_id": 101 },
    { "request_id": "spin-2", "saw_template_id": 101 },
    { "request_id": "spin-3", "saw_template_id": 101 }
  ]
}
```

**Response:**
```json
{
  "cid": 713,
  "uuid": "batch-123",
  "errCode": 0,
  "results": [
    { "request_id": "spin-1", "saw_prize_id": 10, "errCode": 0, "first_spin_in_period": 1 },
    { "request_id": "spin-2", "saw_prize_id": 5, "errCode": 0, "first_spin_in_period": 0 },
    { "request_id": "spin-3", "saw_prize_id": 10, "errCode": 0, "first_spin_in_period": 0 }
  ]
}
```

---

### miniGameWinAcknowledge

Acknowledge a mini-game win. Should be called after displaying the win result to the user.

Optionally finalises the spin as **lost** instead: with `lose: true` the prize is not credited, it is returned to the game's prize pool, and the mini-game "lose" engagement event fires instead of the win one. Only possible while the spin is not yet acknowledged — once the automatic server-side acknowledge fallback has finalised it, `lose: true` is a no-op and the prize stays credited.

#### Request

**ClassId:** `704` (SAW_AKNOWLEDGE_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `request_id` | `string` | Request ID from the spin response |
| `lose` | `boolean` | Optional. `true` finalises the spin as lost: prize not credited, returned to the prize pool. Omit or `false` to deliver the win |

#### Response

**ClassId:** `705` (SAW_AKNOWLEDGE_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getMiniGamesHistory

Get mini-game play history.

#### Request

**ClassId:** `716` (GET_SAW_HISTORY_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `limit` | `number` | Max items to return |
| `offset` | `number` | Offset for pagination |
| `saw_template_id` | `number` | Filter by template ID (optional) |

#### Response

**ClassId:** `717` (GET_SAW_HISTORY_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `prizes` | [`SAWPrizesHistory[]`](../api/interfaces/SAWPrizesHistory.md) | Array of history items |
| `hasMore` | `boolean` | Whether more items are available for pagination |

Protocol version 2: rows have no `template`. Each row carries:

| Field | Type | Description |
|-------|------|-------------|
| `saw_game_type_id` | `number` | Game type |
| `saw_template_name` | `string` | Game name in the user's language |
| `saw_template_thumbnail` | `string` | Game thumbnail URL (`null` when none) |
| `prize` | `SAWPrize` | The won prize, same shape as an item of the template's `prizes`. A lost spin carries the game's "no prize" item (`prize_type_id` = 1) |

For the full prize list, use `getMiniGames` and match by `saw_template_id`. Pages are capped at 50 rows.

---

### acknowledgeMiniGameSpinPush

Acknowledge a mini-game spin push. Sent after handling `SAW_SHOW_SPIN_PUSH` (707) to confirm the spin push was processed. Fire-and-forget, no response expected.

#### Request

**ClassId:** `711`

| Field | Type | Description |
|-------|------|-------------|
| `saw_template_id` | `number` | Mini-game template ID |
| `pending_message_id` | `number` | Pending message ID from the push |

**Example:**

```json
{
  "cid": 711,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "saw_template_id": 123,
  "pending_message_id": 456
}
```

---

### miniGameWinAcknowledgeBatch

Acknowledge multiple mini-game wins at once. Used after `playMiniGameBatch`.

The batch acknowledge always finalises spins as **won** — `lose` is not supported here. To finalise a spin as lost, send a single [miniGameWinAcknowledge](#minigamewinacknowledge) (704) with `lose: true`.

#### Request

**ClassId:** `714`

| Field | Type | Description |
|-------|------|-------------|
| `request_ids` | `string[]` | Array of request IDs to acknowledge |

**Example:**

```json
{
  "cid": 714,
  "uuid": "ack-batch-123",
  "ts": 1699999999999,
  "request_ids": ["spin-1", "spin-2", "spin-3"]
}
```

#### Response

**ClassId:** `715`

| Field | Type | Description |
|-------|------|-------------|
| `results` | `array` | Array of acknowledgement results |

Each item in `results`:

| Field | Type | Description |
|-------|------|-------------|
| `request_id` | `string` | Request ID |
| `errCode` | `number` | Error code for this acknowledgement |
| `errMessage` | `string` | Error message (optional) |

**Example:**

```json
{
  "cid": 715,
  "uuid": "ack-batch-123",
  "errCode": 0,
  "results": [
    { "request_id": "spin-1", "errCode": 0 },
    { "request_id": "spin-2", "errCode": 0 },
    { "request_id": "spin-3", "errCode": 0 }
  ]
}
```

---

### prizeDropWinAcknowledge

Acknowledge a prize drop win. Should be called after receiving `SAW_PRIZE_DROP_WIN_PUSH` (708).

#### Request

**ClassId:** `709`

| Field | Type | Description |
|-------|------|-------------|
| `request_id` | `string` | Request ID from the prize drop push (GUID) |
| `pending_message_id` | `number` | Pending message ID from the push |
| `claim_required` | `boolean` | Whether claim is required |

**Example:**

```json
{
  "cid": 709,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "pending_message_id": 456,
  "claim_required": false
}
```

#### Response

**ClassId:** `710`

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

## Tournaments

### getTournamentsList

Get all active tournament instances.

#### Request

**ClassId:** `517` (GET_TOURNAMENT_LOBBY_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `518` (GET_TOURNAMENT_LOBBY_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `tournaments` | [`Tournament[]`](../api/interfaces/Tournament.md) | Array of tournaments |

---

### getTournamentInstanceInfo

Get detailed information about a tournament instance including leaderboard.

#### Request

**ClassId:** `519` (GET_TOURNAMENT_INFO_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `tournamentInstanceId` | `number` | Tournament instance ID |

#### Response

**ClassId:** `520` (GET_TOURNAMENT_INFO_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `tournamentInfo` | [`GetTournamentInfoResponse.tournamentInfo`](../api/interfaces/GetTournamentInfoResponse.md) | Tournament info with players |
| `userPosition` | [`TournamentPlayer`](../api/interfaces/TournamentPlayer.md) | Current user's position |
| `prizeStructure` | `object` | Prize structure with `prizes` array |

---

### registerInTournament

Register user in a tournament.

#### Request

**ClassId:** `521` (TOURNAMENT_REGISTER_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `tournamentInstanceId` | `number` | Tournament instance ID |

#### Response

**ClassId:** `522` (TOURNAMENT_REGISTER_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getClanTournamentPlayers

Get the players of a specific clan within a clan-based tournament instance.

#### Request

**ClassId:** `576` (GET_CLAN_TOURNAMENT_PLAYERS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `tournament_instance_id` | `number` | Tournament instance ID |
| `clan_id` | `number` | Clan ID whose players to fetch |
| `force_language` | `string` | Optional language override |

#### Response

**ClassId:** `577` (GET_CLAN_TOURNAMENT_PLAYERS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `clan_id` | `number` | The clan ID |
| `clan_public_meta` | `object` | `{ name: string, image_url: string }` |
| `players` | [`ClanTournamentPlayerRaw[]`](../api/interfaces/ClanTournamentPlayerRaw.md) | Ranked players of the clan in this tournament |

> **Note:** `players[]` fields are **camelCase** (`userId`, `cleanExtUserId`, `userAltName`, `isMe`), unlike most other responses in this protocol. `userAltName` is the display name; `scores` is the player's tournament score; `position` is the rank within the clan.

---

## Clans

### getClans

Get the list of clans available to the current user, plus the user's own clan membership state.

#### Request

**ClassId:** `570` (GET_CLAN_LIST_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `571` (GET_CLAN_LIST_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `clans` | [`Clan[]`](../api/interfaces/Clan.md) | Available clans |
| `user_clan_id` | `number \| null` | Clan ID the current user belongs to; `null` if clanless |
| `cooldown_until` | `string \| null` | Cooldown end as a date string (e.g. `"29/03/2026 10:00:00"`); `null` if no cooldown |
| `join_date` | `number \| null` | Epoch ms when the user joined their clan; `null` if clanless |

**Example:**

```json
{
  "cid": 571,
  "clans": [
    {
      "clan_id": 12,
      "public_meta": { "name": "Wolves", "description": "Top pack", "image_url": "https://.../wolves.png" },
      "member_count": 18,
      "capacity_limit": 30,
      "entry_fee_currency_type_id": 0,
      "entry_fee_amount": 100,
      "rating_position": 3,
      "rating_score": 45200
    }
  ],
  "user_clan_id": 12,
  "cooldown_until": null,
  "join_date": 1742212800000
}
```

> **Note:** `entry_fee_currency_type_id`: `0` = Points, `1` = Gems, `2` = Diamonds, `3` = Free. `rating_position` is the F1-style clan rank (ascending, `1` = best).

---

### getClanInfo

Get the full details of a single clan, including its member roster.

#### Request

**ClassId:** `572` (GET_CLAN_INFO_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `clan_id` | `number` | Clan ID to fetch |

#### Response

**ClassId:** `573` (GET_CLAN_INFO_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `clanInfo` | [`ClanInfo`](../api/interfaces/ClanInfo.md) | Clan details + `members[]` roster |

> **Note:** `ClanInfo` extends the `Clan` fields and adds `label_id`, `cooldown_until`, and `members` (an array of [`ClanMember`](../api/interfaces/ClanMember.md)). Member `avatar_id` is the raw avatar id — build the image URL from it client-side (the JS SDK adds an `avatar_url`; the raw protocol response does not).

---

### joinClan

Join (or switch to) a clan. On labels with no cooldown, switching clans re-charges the entry fee — guard against accidental re-joins of the user's current clan.

#### Request

**ClassId:** `574` (JOIN_CLAN_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `clan_id` | `number` | Clan ID to join |
| `join_source_id` | `number` | Origin of the join action (operator-defined; `0` if unspecified) |

#### Response

**ClassId:** `575` (JOIN_CLAN_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `errCode` | `number` | Result code; `0` = success (see Error Codes below) |
| `errMsg` | `string` | Optional error message on a non-zero `errCode` |

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success — join completed |
| `1000` | Invalid parameters |
| `1001` | Clan not found for this label |
| `1002` | Clan is full (`member_count >= capacity_limit`) |
| `1003` | Insufficient funds for the entry fee |
| `1004` | User does not satisfy the clan's entry conditions / segment |
| `1006` | User is within the clan-switch cooldown window |
| `1007` | Clan is archived |

---

## Avatars

Avatar selection (`setAvatar`) is documented under [User](#setavatar). The methods below read the avatar catalog and the user's AI-customized avatars.

> **Note:** Generating a new AI-customized variant (`avatarsCustomize` in the JS SDK) is a separate **HTTP POST** to the avatar server, not part of this WebSocket protocol. It returns a CDN URL that you then activate via `setAvatar`. Native clients must call that HTTP endpoint directly; it is out of scope for this spec.

### getAvatarsList

Get the avatar catalog available to the current user.

#### Request

**ClassId:** `560` (GET_AVATARS_LIST_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `561` (GET_AVATARS_LIST_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `avatars` | [`AvatarDefinition[]`](../api/interfaces/AvatarDefinition.md) | Avatar catalog with per-user unlock flags |

> **Note:** The image path is nested at `public_meta.url` (the JS SDK flattens it to `url` / `avatar_url`). `avatar_source_type_id`: `0` = free / always available, non-zero = earned or purchased. Hide entries where `hide_until_achieved === true && is_given === false`.

---

### getAvatarsCustomized

Get the user's previously generated AI-customized avatar variants.

#### Request

**ClassId:** `562` (GET_AVATARS_CUSTOMIZED_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `563` (GET_AVATARS_CUSTOMIZED_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `avatars` | [`AvatarCustomized[]`](../api/interfaces/AvatarCustomized.md) | AI-generated variants, each tied to a base avatar by `avatar_real_id` |

---

### getAvatarPrompts

Get the AI style prompts available for avatar customization.

#### Request

**ClassId:** `564` (GET_AVATAR_PROMPTS_REQUEST)

No method-specific fields. Send only the common fields (see [Common Message Fields](#common-message-fields)).

#### Response

**ClassId:** `565` (GET_AVATAR_PROMPTS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `prompts` | [`AvatarPrompt[]`](../api/interfaces/AvatarPrompt.md) | Available AI style prompts |

> **Note:** Prompt name/icon are nested at `public_meta.name` / `public_meta.icon_url`. `cost_currency_type_id`: `0` = points, `1` = gems, `2` = diamonds, `3` = free; `cost_value` is the amount (a `cost_value` of `0` is also free).

---

## Leaderboard

### getLeaderBoard

Get one period's leaderboard with its ranked players, or the list of all
configured boards without players.

#### Request

**ClassId:** `505` (GET_LEADERS_BOARD_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `period_type_id` | `number` | Period type: `1` = Daily, `2` = Weekly, `3` = Monthly. Optional — if omitted, the response `map` contains **every** configured board. |
| `snapshot_offset` | `number` | `0` = current period, `1` = previous period, `2` = period before previous, etc. |
| `include_users` | `boolean` | `true` → each board includes its `positions` (and `userPosition`). `false` (or omitted) → board metadata only, no players — the lightweight "list available boards" mode. |

> **Two modes from one request.** Send `period_type_id` + `include_users: true`
> to load a single board's standings. Omit `period_type_id` and send
> `include_users: false` to enumerate all configured boards (metadata only) —
> useful to build the board/tab selector before loading any standings.

#### Response

**ClassId:** `506` (GET_LEADERS_BOARD_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `map` | `object` | Keyed by `period_type_id` (as a string: `"1"` / `"2"` / `"3"`), one entry per board. With `period_type_id` set in the request only that key is present; omitted → every configured board. |

Each value of `map` is a leaderboard object:

| Field | Type | Description |
|-------|------|-------------|
| `board_id` | `number` | Stable board id |
| `period_type_id` | `number` | `1` = Daily, `2` = Weekly, `3` = Monthly |
| `create_date` | `number` | `0` for the current period; the snapshot timestamp for a previous period |
| `versiod_id` | `number` | Snapshot version; `0` for the current period (the field is spelled `versiod_id` on the wire) |
| `reward_points` | `number[]` | Per-place prize points; index `0` = place 1 |
| `board_public_meta` | `object` | `{ name, description, rules }` display strings (HTML allowed in `description` / `rules`) |
| `positions` | `LeaderBoardPosition[]` | Ranked entries, top 20, ordered by rank. **Absent when `include_users` is `false`.** |
| `userPosition` | `LeaderBoardPosition` | The requesting user's own entry. Absent when `include_users` is `false`, or when the user is unranked. |

Each `LeaderBoardPosition`:

| Field | Type | Description |
|-------|------|-------------|
| `position_in_board` | `number` | Rank (DENSE_RANK); `-1` on `userPosition` = unranked / outside the window |
| `points_accumulated` | `number` | Participant's points for the period |
| `public_username` | `string` | Display name (falls back to `user_alt_name`) |
| `is_me` | `boolean` | `true` for the requesting user's row inside `positions` |
| `avatar_id` | `string` | Raw avatar id — build the image URL client-side |
| `level_id` | `number` | The participant's level (factor it into avatar resolution to match the default Smartico UI) |

---

## Inbox

### getInboxMessages

Get user's inbox messages.

#### Request

**ClassId:** `513` (GET_INBOX_MESSAGES_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `limit` | `number` | Max messages to return (default 20) |
| `offset` | `number` | Offset for pagination (default 0) |
| `starred_only` | `boolean` | Filter favorites only |
| `category_id` | `number` | Filter by category |
| `read_status` | `number` | Filter by read status |

#### Response

**ClassId:** `514` (GET_INBOX_MESSAGES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `log` | [`InboxMessage[]`](../api/interfaces/InboxMessage.md) | Array of messages |
| `unread_count` | `number` | Total unread count |

---

### markInboxMessageAsRead

Mark an inbox message as read.

#### Request

**ClassId:** `529` (MARK_INBOX_READ_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Message engagement UID |

#### Response

**ClassId:** `530` (MARK_INBOX_READ_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### markInboxMessageAsFavorite

Mark/unmark an inbox message as favorite.

#### Request

**ClassId:** `531` (MARK_INBOX_STARRED_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Message engagement UID |
| `is_starred` | `boolean` | `true` to add, `false` to remove |

#### Response

**ClassId:** `532` (MARK_INBOX_STARRED_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### deleteInboxMessage

Delete an inbox message.

#### Request

**ClassId:** `535` (MARK_INBOX_DELETED_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Message engagement UID |

#### Response

**ClassId:** `536` (MARK_INBOX_DELETED_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getInboxUnreadCount

Get unread inbox message count.

> **Note:** This uses the same ClassId as `getInboxMessages`. The unread count is returned in the `unread_count` field of the response. Send a minimal request with `limit: 1` to get the count without fetching all messages.

#### Request

**ClassId:** `513` (GET_INBOX_MESSAGES_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `limit` | `number` | Set to `1` (minimal fetch) |
| `offset` | `number` | Set to `0` |

#### Response

**ClassId:** `514` (GET_INBOX_MESSAGES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `unread_count` | `number` | Number of unread messages |

---

### getInboxMessageBody

Get the full body content of an inbox message.

> **Important:** This is NOT a WebSocket call. It's an HTTP GET request to the CDN.

#### HTTP Request

```
GET {INBOX_CDN_URL}/{message_guid}.json
```

#### Response

Returns JSON with full message body content.

---

### markAllInboxMessagesAsRead

Mark all inbox messages as read.

#### Request

**ClassId:** `529` (MARK_INBOX_READ_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `all_read` | `boolean` | Set to `true` |

#### Response

**ClassId:** `530` (MARK_INBOX_READ_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### deleteAllInboxMessages

Delete all inbox messages.

#### Request

**ClassId:** `535` (MARK_INBOX_DELETED_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `all_deleted` | `boolean` | Set to `true` |

#### Response

**ClassId:** `536` (MARK_INBOX_DELETED_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

## Jackpots

### getJackpots

Get all available jackpots.

#### Request

**ClassId:** `800` (JP_GET_JACKPOTS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Filter by template ID (optional) |

#### Response

**ClassId:** `801` (JP_GET_JACKPOTS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `items` | [`JackpotDetails[]`](../api/interfaces/JackpotDetails.md) | Array of jackpots |

Note for native clients: `jp_public_meta.custom_data` arrives as a **JSON-encoded
string** and must be parsed by the client. `related_games` is reserved and is always
sent empty — use `getJackpotEligibleGames` for the eligible-games list.

**Example:**

```json
{
  "cid": 801,
  "errCode": 0,
  "items": [
    {
      "jp_template_id": 6,
      "jp_type_id": 1,
      "jp_public_meta": {
        "name": "Minor",
        "description": "1% on top of your bet amount will be contributed to the Jackpot",
        "image_url": "https://cdn.example/Jackpot1.jpg",
        "winner_template": { "id": "0", "content": "" },
        "not_winner_template": { "id": "0", "content": "" },
        "placeholder1": null,
        "placeholder2": null,
        "priority": "1",
        "custom_data": "{}"
      },
      "jp_currency": "EUR",
      "user_currency": "EUR",
      "related_games": [],
      "contribution_type": 2,
      "contribution_value": 0.2,
      "contribution_rules": [
        { "ruleId": 1, "jpTemplateId": 6, "type": 2, "extEntityIds": ["1111"], "contributionValue": 4 },
        { "ruleId": 2, "jpTemplateId": 6, "type": 1, "extEntityIds": ["666666"], "contributionValue": 3 }
      ],
      "pot": {
        "jp_template_id": 6,
        "jp_pot_id": 306140,
        "user_id": null,
        "current_pot_amount": 12.28367028,
        "current_pot_amount_user_currency": 12.28367028,
        "explode_date_ts": null,
        "current_pot_temperature": 2
      },
      "is_opted_in": false,
      "is_auto_opt_in": true,
      "ach_related_game_allow_all": true,
      "registration_count": 17262,
      "expose_winners_over_api": false
    }
  ]
}
```

`contribution_rules` override `contribution_type` / `contribution_value` for the
operator-side game or provider IDs listed in `extEntityIds`; the server applies them,
so clients only need them to explain rates in the UI. Note these entries are camelCase
while the rest of the payload is snake_case.

---

### jackpotOptIn

Opt-in to a jackpot.

#### Request

**ClassId:** `804` (JP_OPTIN_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Jackpot template ID |

#### Response

**ClassId:** `805` (JP_OPTIN_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### jackpotOptOut

Opt-out from a jackpot.

#### Request

**ClassId:** `806` (JP_OPTOUT_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Jackpot template ID |

#### Response

**ClassId:** `807` (JP_OPTOUT_RESPONSE)

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getJackpotWinners

Get jackpot winners history, together with the win statistics of the jackpot template.

#### Request

**ClassId:** `809` (JP_GET_WINNERS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Jackpot template ID |
| `limit` | `number` | Max items to return |
| `offset` | `number` | Offset for pagination |

#### Response

**ClassId:** `810` (JP_GET_WINNERS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `winners` | [`JackpotWinnerHistory[]`](../api/interfaces/JackpotWinnerHistory.md) | Array of winners, newest first |
| `has_more` | `boolean` | `true` when more winners exist after this page |
| `win_stats` | [`JackpotWinStats`](../api/interfaces/JackpotWinStats.md) | Statistics of the whole jackpot template (total wins, highest win, latest win); does not depend on `limit` / `offset` |

On an error (`errCode` != 0, e.g. a control-group user) `winners`, `has_more` and `win_stats` are `null`.

> **Note:** The response does not copy the request's `uuid`. When you load winners of several jackpots, send one request at a time (see [Matching responses to requests](#matching-responses-to-requests)).

---

### getJackpotEligibleGames

Get games eligible for a specific jackpot.

#### Request

**ClassId:** `811` (JP_GET_ELIGIBLE_GAMES_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Jackpot template ID |

#### Response

**ClassId:** `812` (JP_GET_ELIGIBLE_GAMES_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `eligible_games` | [`AchRelatedGame[]`](../api/interfaces/AchRelatedGame.md) | Array of eligible games |

---

### getJackpotLatestPots

Get latest jackpot pot values for specified templates.

#### Request

**ClassId:** `802`

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_ids` | `number[]` | Array of jackpot template IDs |

**Example:**

```json
{
  "cid": 802,
  "uuid": "pot-123",
  "ts": 1699999999999,
  "jp_template_ids": [1, 2, 3]
}
```

#### Response

**ClassId:** `803`

| Field | Type | Description |
|-------|------|-------------|
| `items` | `JackpotPot[]` | Array of jackpot pot objects |

Each `JackpotPot`:

| Field | Type | Description |
|-------|------|-------------|
| `jp_template_id` | `number` | Jackpot template ID |
| `jp_pot_id` | `number` | Jackpot pot ID |
| `current_pot_amount` | `number` | Current pot amount in base currency |
| `current_pot_amount_user_currency` | `number` | Current pot amount in user's currency |
| `explode_date_ts` | `number \| null` | Timestamp (epoch ms) when the pot exploded; `null` while the pot is still running |
| `user_id` | `number \| null` | Owning user for Personal pots; `null` for shared MultiUser pots |
| `current_pot_temperature` | `number` | Temperature: 0=Cold, 1=Warm, 2=Hot, 3=Burning |

**Example:**

```json
{
  "cid": 803,
  "uuid": "pot-123",
  "errCode": 0,
  "items": [
    {
      "jp_template_id": 1,
      "jp_pot_id": 100,
      "current_pot_amount": 50000,
      "current_pot_amount_user_currency": 50000,
      "explode_date_ts": null,
      "user_id": null,
      "current_pot_temperature": 2
    }
  ]
}
```

---

## Raffles

### getRaffles

Get list of Raffles available for user.

### Request

**ClassId:** `902`

**Example:**

```json
{
  "cid": 902,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "skip_public_meta": false
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `skip_public_meta` | `boolean` | - | If `true`, response will not include `public_meta` objects (reduces payload size) |

---

### Response

**ClassId:** `903`

**Example:**

```json
{
  "cid": 903,
  "errCode": 0,
  "errMsg": null,
  "items": [
    {
      "raffle_id": 123,
      "public_meta": {
        "name": "Summer Raffle",
        "description": "Win amazing prizes!",
        "custom_section_id": 5,
        "image_url": "https://cdn.example.com/raffle.png",
        "image_url_mobile": "https://cdn.example.com/raffle-mobile.png",
        "hint_text": "Terms and conditions apply",
        "custom_data": "{}"
      },
      "start_date_ts": 1704067200,
      "end_date_ts": 1706745600,
      "max_tickets_count": 10000,
      "current_tickets_count": 4500,
      "draws": [
        {
          "draw_id": 1,
          "run_id": 42,
          "current_state": 1,
          "execution_type": 1,
          "execution_ts": 1704153600,
          "ticket_start_ts": 1704067200,
          "total_tickets_count": 1500,
          "my_tickets_count": 5,
          "user_opted_in": true,
          "requires_optin": false,
          "allow_multi_prize_per_ticket": false,
          "public_meta": {
            "name": "Daily Draw",
            "description": "Daily prize draw",
            "image_url": "https://cdn.example.com/draw.png",
            "is_grand": false
          },
          "prizes": [
            {
              "prize_id": "prize_1",
              "prizes_per_run": 1,
              "prizes_per_run_actual": 1,
              "chances_to_win_perc": 0.33,
              "requires_claim": true,
              "min_required_tickets_for_user": 1,
              "priority": 1,
              "should_claim": false,
              "public_meta": {
                "name": "iPhone 15",
                "description": "Brand new iPhone 15",
                "image_url": "https://cdn.example.com/iphone.png",
                "hide_chance_to_win": false
              },
              "winners": []
            }
          ],
          "my_last_tickets": [
            { "id": 12345, "s": "ABC-12345" },
            { "id": 12346, "s": "ABC-12346" }
          ]
        }
      ]
    }
  ]
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `items` | [`Raffle[]`](../api/interfaces/Raffle.md) | Array of raffles |

---

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success |

---

### getRaffleDrawRun

Get detailed information about a specific draw run, including winners.

### Request

**ClassId:** `904`

**Example:**

```json
{
  "cid": 904,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "raffle_id": 123,
  "run_id": 42,
  "winners_limit": 10,
  "winners_offset": 0
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `raffle_id` | `number` | ✓ | ID of the raffle |
| `run_id` | `number` | ✓ | ID of the specific draw run |
| `winners_limit` | `number` | - | Maximum number of winners to return |
| `winners_offset` | `number` | - | Offset for pagination of winners |

---

### Response

**ClassId:** `905`

**Example:**

```json
{
  "cid": 905,
  "errCode": 0,
  "errMsg": null,
  "draw": {
    "draw_id": 1,
    "run_id": 42,
    "current_state": 3,
    "execution_type": 1,
    "execution_ts": 1704153600,
    "ticket_start_ts": 1704067200,
    "total_tickets_count": 1500,
    "my_tickets_count": 5,
    "user_opted_in": true,
    "requires_optin": false,
    "allow_multi_prize_per_ticket": false,
    "winners_total": 3,
    "public_meta": {
      "name": "Daily Draw",
      "description": "Daily prize draw",
      "image_url": "https://cdn.example.com/draw.png",
      "is_grand": false
    },
    "prizes": [
      {
        "prize_id": "prize_1",
        "prizes_per_run": 1,
        "prizes_per_run_actual": 1,
        "chances_to_win_perc": 0,
        "requires_claim": true,
        "min_required_tickets_for_user": 1,
        "priority": 1,
        "should_claim": false,
        "public_meta": {
          "name": "iPhone 15",
          "description": "Brand new iPhone 15",
          "image_url": "https://cdn.example.com/iphone.png",
          "hide_chance_to_win": false
        },
        "winners": [
          {
            "user_id": 12345,
            "public_username": "JohnDoe",
            "avatar_id": "av_001",
            "avatar_url": "https://cdn.example.com/avatars/av_001.png",
            "ticket": { "id": 98765, "s": "WIN-98765" },
            "raf_won_id": 555,
            "claimed_date": 0
          }
        ]
      }
    ],
    "my_last_tickets": [
      { "id": 12345, "s": "ABC-12345" }
    ]
  }
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `draw` | [`RaffleDraw`](../api/interfaces/RaffleDraw.md) | Draw run details with winners |

---

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success |

---

### getRaffleDrawRunsHistory

Get history of completed draw runs for a specific raffle. Useful for displaying past winners and checking for unclaimed prizes.

### Request

**ClassId:** `906`

**Example:**

```json
{
  "cid": 906,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "raffle_id": 123,
  "draw_id": 1
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `raffle_id` | `number` | ✓ | ID of the raffle |
| `draw_id` | `number` | - | ID of specific draw. If not passed, all draw runs for the raffle will be returned |

---

### Response

**ClassId:** `907`

**Example:**

```json
{
  "cid": 907,
  "errCode": 0,
  "errMsg": null,
  "draw_runs": [
    {
      "draw_id": 1,
      "run_id": 42,
      "public_meta": {
        "name": "Daily Draw",
        "description": "Daily prize draw",
        "image_url": "https://cdn.example.com/draw.png",
        "is_grand": false
      },
      "execution_ts": 1704153600,
      "actual_execution_ts": 1704153605,
      "ticket_start_ts": 1704067200,
      "is_winner": true,
      "has_unclaimed_prize": true
    },
    {
      "draw_id": 1,
      "run_id": 41,
      "public_meta": {
        "name": "Daily Draw",
        "description": "Daily prize draw",
        "image_url": "https://cdn.example.com/draw.png",
        "is_grand": false
      },
      "execution_ts": 1704067200,
      "actual_execution_ts": 1704067205,
      "ticket_start_ts": 1703980800,
      "is_winner": false,
      "has_unclaimed_prize": false
    }
  ]
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `draw_runs` | [`RaffleDrawRun[]`](../api/interfaces/RaffleDrawRun.md) | Array of historical draw runs |

---

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success |

---

### claimRafflePrize

Claim a prize won in a raffle draw.

### Request

**ClassId:** `908`

**Example:**

```json
{
  "cid": 908,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "won_id": 555
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `won_id` | `number` | ✓ | ID of the won prize (from `raf_won_id` in RafflePrizeWinner) |

---

### Response

**ClassId:** `909`

**Example:**

```json
{
  "cid": 909,
  "errCode": 0,
  "errMsg": null
}
```

**Fields:**

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success |

---

### requestRaffleOptin

Request opt-in for a specific raffle draw run. Used when a raffle requires explicit user opt-in before participation.

### Request

**ClassId:** `916`

**Example:**

```json
{
  "cid": 916,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "raffle_id": 123,
  "draw_id": 1,
  "raffle_run_id": 42
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `raffle_id` | `number` | ✓ | ID of the raffle |
| `draw_id` | `number` | ✓ | ID of the draw |
| `raffle_run_id` | `number` | ✓ | ID of the specific draw run |

---

### Response

**ClassId:** `917`

**Example:**

```json
{
  "cid": 917,
  "errCode": 0,
  "errMsg": null
}
```

**Fields:**

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

### getRaffleWonPrizes

Get every prize the current user has won within a single raffle — across all of that raffle's draws (recurring, one-shot, and grand; all historical runs) — newest-won first, paginated. Requires an authenticated user; visitor/anonymous sessions are rejected.

### Request

**ClassId:** `920`

**Example:**

```json
{
  "cid": 920,
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "ts": 1704067200000,
  "raffle_id": 123,
  "offset": 0,
  "limit": 20
}
```

**Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `raffle_id` | `number` | ✓ | ID of the raffle |
| `offset` | `number` | - | Zero-based index of the first row to return. Default `0` |
| `limit` | `number` | - | Page size. Defaults to a per-label setting when omitted; not clamped server-side, so always send an explicit value |
| `force_language` | `string` | - | Overrides the language used to localise `won_prizes[].public_meta.name`. Defaults to the user's profile language |

Rate-limited to ~30 requests per 60 s with a ~5 s minimum gap between calls.

---

### Response

**ClassId:** `921`

**Example:**

```json
{
  "cid": 921,
  "errCode": 0,
  "errMsg": "",
  "user": {
    "user_id": 149600373,
    "avatar_id": "https://cdn.example.com/avatar.webp",
    "avatar_real_id": 29,
    "public_username": "32:r*****",
    "avatar_url": null
  },
  "won_prizes": [
    {
      "raf_won_id": 9795826,
      "prize_id": 389,
      "raffle_run_id": 659016,
      "draw_id": 272,
      "public_meta": {
        "name": "1 $",
        "hide_chance_to_win": false,
        "image_url": "https://cdn.example.com/prize.png"
      },
      "requires_claim": false,
      "claimed_date": 1779978607539
    }
  ],
  "total": 103,
  "offset": 0,
  "limit": 20
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `user` | [`RaffleWonPrizeUser`](../api/interfaces/RaffleWonPrizeUser.md) \| `null` | The user the prizes belong to. `null` when `won_prizes` is empty |
| `won_prizes` | [`RaffleWonPrize[]`](../api/interfaces/RaffleWonPrize.md) | Won prizes for this page, newest-first |
| `total` | `number` | Full count of the user's won prizes for this raffle across all draws (for pagination) |
| `offset` | `number` | Echo of the resolved request offset |
| `limit` | `number` | Echo of the resolved request limit |

`user` sub-object:

| Field | Type | Description |
|-------|------|-------------|
| `user_id` | `number` | Internal user ID |
| `avatar_id` | `string` | Full URL for a system avatar, otherwise an avatar token to resolve against the avatar domain |
| `avatar_real_id` | `number` | Numeric ID of the selected avatar definition |
| `public_username` | `string` | Server-masked username (e.g. `"32:r*****"`) |
| `avatar_url` | `null` | Always `null` on the wire — use `avatar_id` |

`won_prizes[]` item:

| Field | Type | Description |
|-------|------|-------------|
| `raf_won_id` | `number` | Winning-row ID. Pass as `won_id` to [claimRafflePrize](#claimraffleprize) when `requires_claim` is `true` and `claimed_date` is `null` |
| `prize_id` | `number` | ID of the prize definition |
| `raffle_run_id` | `number` | Run-instance ID of the awarding draw |
| `draw_id` | `number` | Schedule ID of the awarding draw |
| `public_meta.name` | `string` | Prize name (localised; honours `force_language`) |
| `public_meta.hide_chance_to_win` | `boolean` | Whether to hide the chance-to-win in the UI |
| `public_meta.image_url` | `string` | CDN URL for the prize artwork |
| `requires_claim` | `boolean` | Whether the prize requires an explicit claim action |
| `claimed_date` | `number` \| `null` | Epoch ms when claimed; `null` when not yet claimed |

---

### Error Codes

| Code | Description |
|------|-------------|
| `0` | Success. Also returned with an empty `won_prizes[]` / `total: 0` and `user: null` when the user has no wins or is not eligible to see the raffle |
| `1` | System error (includes unauthenticated/visitor session, unknown raffle, or any server-side failure) |

---

## Engagement Tracking

### reportEngagementImpression

Report that an engagement message was displayed to the user (impression event). Fire-and-forget, no response expected.

#### Request

**ClassId:** `103`

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Engagement unique ID |
| `activityType` | `number` | Activity type from CJMActivityType enum: `20`=Banner, `30`=Popup, `31`=Inbox, `40`=Push |

**Example:**

```json
{
  "cid": 103,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "engagement_uid": "eng-001",
  "activityType": 30
}
```

---

### reportEngagementAction

Report that a user interacted with an engagement message (click/action event). Fire-and-forget, no response expected.

#### Request

**ClassId:** `104`

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Engagement unique ID |
| `activityType` | `number` | Activity type from CJMActivityType enum |
| `action` | `string` | Action identifier (optional) |

**Example:**

```json
{
  "cid": 104,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "engagement_uid": "eng-001",
  "activityType": 30,
  "action": "cta_click"
}
```

---

### reportEngagementFailed

Report that an engagement message failed to display. Fire-and-forget, no response expected.

#### Request

**ClassId:** `106`

| Field | Type | Description |
|-------|------|-------------|
| `engagement_uid` | `string` | Engagement unique ID |
| `activityType` | `number` | Activity type from CJMActivityType enum |
| `action` | `string` | Action that failed (optional) |
| `reason` | `string` | Failure reason (optional) |

**Example:**

```json
{
  "cid": 106,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "engagement_uid": "eng-001",
  "activityType": 30,
  "reason": "render_error"
}
```

---

### trackActivity

Track a client-side analytics activity. Fire-and-forget, no response expected.

#### Request

**ClassId:** `155`

| Field | Type | Description |
|-------|------|-------------|
| `activity_id` | `number` | Activity identifier |
| `view_time_sec` | `number` | View time in seconds (optional) |

**Example:**

```json
{
  "cid": 155,
  "uuid": "abc-123",
  "ts": 1699999999999,
  "activity_id": 1,
  "view_time_sec": 30
}
```

---

## Push Notifications

### registerPushNotificationsToken

Register a push notifications token for the current user. Required for receiving push notifications on native platforms.

#### Request

**ClassId:** `1003`

| Field | Type | Description |
|-------|------|-------------|
| `token` | `string` | Push notification token (FCM token for Android, APNs token for iOS). |
| `platform` | `number` | Platform: `6`=NATIVE_IOS, `7`=NATIVE_ANDROID |
| `pushNotificationUserStatus` | `number` | Status: `0`=ALLOWED, `1`=ASK, `2`=BLOCKED, `3`=SUSPENDED |
| `app_package_id` | `string` | Application package ID (e.g. "com.example.app") |

**Example:**

```json
{
  "cid": 1003,
  "uuid": "push-123",
  "ts": 1699999999999,
  "token": "fMI-qkT3...",
  "platform": 7,
  "pushNotificationUserStatus": 0,
  "app_package_id": "com.example.app"
}
```

#### Response

**ClassId:** `2003`

No method-specific fields. Returns only the common response fields (see [Common Message Fields](#common-message-fields)).

---

## Other

### getTranslations

Get UI translations for a specific language.

#### Request

**ClassId:** `13` (GET_TRANSLATIONS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `hash_code` | `number` | Hash code for caching (send `0` on first request) |
| `areas` | `number[]` | Translation areas to fetch (send `[]` for all) |
| `lang_code` | `string` | Language code (e.g., "en", "de", "fr") |

#### Response

**ClassId:** `14` (GET_TRANSLATIONS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `hash_code` | `number` | Hash code (use for subsequent requests to enable caching) |
| `translations` | `object` | Key-value map of translation strings |

#### Example

**Request:**
```json
{
  "cid": 13,
  "uuid": "trans-123",
  "ts": 1699999999999,
  "hash_code": 0,
  "areas": [],
  "lang_code": "en"
}
```

**Response:**
```json
{
  "cid": 14,
  "uuid": "trans-123",
  "errCode": 0,
  "hash_code": 12345,
  "translations": {
    "button.spin": "Spin Now",
    "label.points": "Points",
    "message.welcome": "Welcome!"
  }
}
```

---

### getActivityLog

Get user's activity log: points, gems and diamonds changes, level changes, missions, badges, tasks, minigames, raffles, tournaments, jackpots, leaderboards, clans and bonuses, newest first. Only the logged-in user's own entries are returned.

#### Request

**ClassId:** `545` (GET_ACTIVITY_LOG_REQUEST)

Only `cid` is mandatory; every field below is optional.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `startTimeSeconds` | `integer` | no | Start of the period, Unix epoch seconds, exclusive. Default: 30 days ago. |
| `endTimeSeconds` | `integer` | no | End of the period, Unix epoch seconds, exclusive. Default: now. |
| `limit` | `integer` | no | Maximum number of entries to return. |
| `offset` | `integer` | no | Number of entries to skip. |
| `types` | `array of integers` | no | Filter by types — see [`type`](#type). Omit or send empty array for all. |
| `src_types` | `array of integers` | no | Filter by source types — see [`source_type_id`](#source_type_id). Omit or send empty array for all. |
| `force_language` | `string` | no | ISO 639-1 language of the `name` in `ctx_meta`. Default: the user's language. |
| `new_format` | `boolean` | no | `true` to receive the entries described below ([`ActivityLog`](#activitylog)). Default: `false`, which returns the previous points history format — points, gems and diamonds only, with `types` and `src_types` ignored. |

**Period limit** - `endTimeSeconds - startTimeSeconds` may not exceed 30 days by default.

**Pagination** - Entries are sorted by `create_date`, newest first. You can query for pages by using `limit` and `offset` over the same time period.

#### Response

**ClassId:** `546` (GET_ACTIVITY_LOG_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `logHistory` | [`ActivityLog[]`](#activitylog) | The entries found, newest first. Empty when nothing matches or the request failed. |
| `availableTypes` | `array of integers` | Only with `new_format: true`. The [`type`](#type) values that exist for the user's brand. Brand-wide: the same for any period, filter or page, so any response (even one with no entries) can be used. Use it to offer only the activity-type filters the brand uses; see [Activity type filter](#activity-type-filter). Absent when the server does not report it — then show all filters. |
| `eventErrors` | `array` | Failures of the request — see [eventErrors](#eventerrors). Empty when the request succeeded. |

#### ActivityLog

| Field | Type | Description |
|-------|------|-------------|
| `user_id` | `integer` | Smartico's internal user id. |
| `user_ext_id` | `string` | The user's external id. |
| `create_date` | `object` | When the entry happened. |
| `label_id` | `integer` | Smartico label id. |
| `crm_brand_id` | `string` | Smartico brand id (`"0"` on single-brand labels). |
| `type` | `integer` | What the entry is about — [`type`](#type). |
| `source_type_id` | `integer` | What caused it — [`source_type_id`](#source_type_id). |
| `source_entity_id` | `integer` | Id of the object that caused the entry, depending on `source_type_id` — e.g. the tournament instance for a tournament win, the raffle run for a raffle prize, the task for a completed task, the minigame template for a spin. |
| `source_ref_id` | `integer` | Id one level above or beside `source_entity_id` — e.g. the tournament (or clan, for clan tournaments) of a tournament win, the won prize of a raffle, the prize of a minigame spin. Can repeat `source_entity_id`. |
| `source_root_id` | `integer` | The top-level object — e.g. the tournament, the raffle, the mission a task belongs to, the minigame template. Can repeat `source_ref_id`. |
| `amount` | `integer` | Amount of the change, where relevant. |
| `balance` | `integer` | The user's balance, where relevant. |
| `ctx_meta` | `object` | Additional data, depending on `type` — see [`ctx_meta`](#ctx_meta). |
| `ctx_1` | `integer` | Sub-type of the type entry; its meaning depends on `type` — see [`ctx_1`](#ctx_1). |
| `user_points_ever` | `number` | `type` `3` only: the user's lifetime points after the change (`-1` when unknown). Kept for compatibility; same as `ctx_meta.user_points_ever`. |
| `points_collected` | `integer` | `type` `3` only: same as `amount`. For backwards compatibility. |
| `user_points_balance` | `integer` | `type` `3` only: same as `balance`. For backwards compatibility. |

#### Activity type filter

To offer only the filters the brand uses, show a filter option when at least one of its [`type`](#type) values is in `availableTypes`; always show "All" and Points. The default Smartico UI uses this mapping:

| Filter | `type` values |
|---|---|
| Missions | `10`, `11` |
| Badges | `12` |
| Levels | `4` |
| Leaderboards | `17` |
| Tournaments | `18`, `19` |
| Clans | `20` |
| Mini-games | `7`, `15`, `16` |
| Prize Drop | `6` |
| Raffles | `8` |
| Jackpots | `14` |
| Avatars | `9` |
| Gems / Diamonds | `1` / `2` |

Don't use `13` (Tangible prize) to decide visibility — it can come from the store, mini-games, raffles or prize drops.

#### Enumerations

##### `type`

| Id | Name            | Description                                                  |
|---|-----------------|--------------------------------------------------------------|
| 0 | Unknown         | Entry type could not be determined.                          |
| 1 | Gems            | Gems balance change.                                         |
| 2 | Diamonds        | Diamonds balance change.                                     |
| 3 | Points          | Points balance change.                                       |
| 4 | Level Changed   | User level change.                                           |
| 5 | N/A             | Reserved.                                                    |
| 6 | Prize Drop      | A prize-drop was given.                                      |
| 7 | N/A             | Reserved.                                                    |
| 8 | Raffle          | Raffle registration, raffle win, or raffle tickets received. |
| 9 | Avatar          | An avatar was given to the user.                             |
| 10 | Task            | A mission task was completed.                                |
| 11 | Mission         | A mission was unlocked, opted in to, completed or claimed.   |
| 12 | Badge           | A badge was unlocked or completed.                           |
| 13 | Tangible Prize  | A manually fulfilled (physical) prize was won.               |
| 14 | Jackpot         | Jackpot opt-in or jackpot win.                               |
| 15 | Minigame Spin   | Minigame spins given to or used by the user.                 |
| 16 | No Prize        | A minigame was played without winning a prize.               |
| 17 | Leaderboard     | A leaderboard prize was won.                                 |
| 18 | Tournament      | Tournament registration, cancellation or win.                |
| 19 | Clan Tournament | Clan tournament registration, cancellation or win.           |
| 20 | Clan            | The user joined or was removed from a clan.                  |

##### `source_type_id`

| Id | Name                    | Description                                                                     |
|----|-------------------------|---------------------------------------------------------------------------------|
| -1 | Unknown                 | Source could not be determined.                                                 |
| 1  | Journey                 | On a journey (campaign) action.                                                 |
| 2  | Task Completion         | On completing a mission task.                                                   |
| 3  | Achievement Completion  | On completing a mission or badge.                                               |
| 4  | Level Changed           | By the level system itself, e.g. setting the initial level.                     |
| 5  | Store Purchase          | On a store purchase.                                                            |
| 6  | Manual                  | By a manual action in the back office.                                          |
| 7  | Leaderboard             | On winning a leaderboard.                                                       |
| 8  | N/A                     | Reserved                                                                        |
| 9  | N/A                     | Reserved                                                                        |
| 10 | N/A                     | Reserved                                                                        |
| 11 | Tournament Win          | On winning a tournament.                                                        |
| 12 | Automation Rule         | By an automation rule.                                                          |
| 13 | Tournament Registration | On registering to a tournament, including its buy-in.                           |
| 14 | Tournament Cancellation | On cancelled tournament registration, including its refund.                     |
| 15 | Refund Points Failed To Buy | On refund of a store purchase that failed.                                      |
| 16 | Minigame Spin           | Playing a minigame, including its spin cost.                                    |
| 17 | Minigame Win            | On winning a minigame.                                                          |
| 18 | API                     | An external API call.                                                           |
| 19 | Dynamic                 | A points / gems / diamonds change computed by a formula, given through the internal API. |
| 20 | Jackpot                 | On jackpot action.                                                              |
| 21 | Raffle                  | On raffle action.                                                               |
| 22 | Avatar                  | On avatar action.                                                               |
| 23 | Clan                    | On clan action.                                                                 |
| 24 | Prize Drop              | On a prize-drop.                                                                |

##### `ctx_1`

The meaning depends on `type`:

| `type` | Name            | `ctx_1`                                                                                                                                                                                  |
|--------|-----------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 0      | Unknown         | `0` — not used.                                                                                                                                                                          |
| 1      | Gems            | • `1` Add — added to the balance.<br>• `2` Deduct — deducted from the balance.<br>• `3` Set — balance set to `balance`; `amount` holds the signed difference.                            |
| 2      | Diamonds        | • `1` Add — added to the balance.<br>• `2` Deduct — deducted from the balance.<br>• `3` Set — balance set to `balance`; `amount` holds the signed difference.                            |
| 3      | Points          | • `1` Add — added to the balance.<br>• `2` Deduct — deducted from the balance.<br>• `3` Set — balance set to `balance`; `amount` holds the signed difference.                            |
| 4      | Level Changed   | • `0` Unknown — direction could not be determined.<br>• `1` Up — moved to a higher level (also the initial level).<br>• `2` Down — moved to a lower level.                               |
| 5      | N/A             | N/A                                                                                                                                                                                      |
| 6      | Prize Drop      | `0` — not used.                                                                                                                                                                          |
| 7      | N/A             | N/A                                                                                                                                                                                      |
| 8      | Raffle          | • `1` Raffle Registration — registered to a raffle draw.<br>• `3` Raffle Win — won a raffle prize.<br>• `4` Raffle Tickets — received raffle tickets; `amount` is the number of tickets. |
| 9      | Avatar          | `0` — not used.                                                                                                                                                                          |
| 10     | Task            | • `1` Complete Achievement — a task of a mission / badge to complete.<br>• `2` Unlock Achievement — a task that unlocks a mission / badge.                                               |
| 11     | Mission         | • `1` Completed — completed, opted in or claimed.<br>• `2` Unlocked — unlocked.                                                                                                          |
| 12     | Badge           | • `1` Completed — completed, opted in or claimed.<br>• `2` Unlocked — unlocked.                                                                                                          |
| 13     | Tangible Prize  | `0` — not used.                                                                                                                                                                          |
| 14     | Jackpot         | • `1` Jackpot Registration — opted in to a jackpot.<br>• `3` Jackpot Win — won a jackpot.                                                                                                |
| 15     | Minigame Spin   | • `1` Add — spins given, or a spin's result.<br>• `2` Deduct — a spin used.                                                                                                              |
| 16     | No Prize        | `0` — not used.                                                                                                                                                                          |
| 17     | Leaderboard     | `0` — not used.                                                                                                                                                                          |
| 18     | Tournament      | • `1` Tournament Join — registered.<br>• `2` Tournament Cancelled — registration cancelled.<br>• `3` Tournament Win — won a prize.                                                       |
| 19     | Clan Tournament | • `1` Tournament Join — registered.<br>• `2` Tournament Cancelled — registration cancelled.<br>• `3` Tournament Win — won a prize.                                                       |
| 20     | Clan            | • `1` Clan Join — joined the clan.<br>• `2` Clan Kicked — removed from the clan.                                                                                                         |

##### `ctx_meta`

A JSON object whose keys depend on the entry. Numbers in it are returned with a decimal part (e.g. `5400.0`). Common keys:

| Key | Present on | Description                                                                                                       |
|---|---|-------------------------------------------------------------------------------------------------------------------|
| `name` | most types | Name of the source object (tournament, mission, raffle draw, jackpot, ...), translated to the request's language. |
| `position`, `score` | tournament and leaderboard wins | The user's final place and score.                                                                                 |
| `points_requested` | `type` `3` | Points the source asked to give or take; can differ from `amount` when capped.                                    |
| `user_points_ever`, `user_points_balance_before` | `type` `3` | Lifetime points after, and balance before, the change.                                                            |
| `affects_current_balance`, `affects_leaderboard`, `affects_level` | `type` `3` | Which totals the points change counts towards.                                                                    |
| `amount_requested`, `balance_before` | `type` `1`, `2` | Amount the source asked for, and balance before the change.                                                       |
| `from_level_id`, `to_level_id`, `from_level_public_meta`, `to_level_public_meta`, `level_counter_1`, `level_counter_2`, `points_collected_on_level_change`, `user_points_ever` | `type` `4` | The levels and counters of a level change.                                                                        |
| `saw_prize_public_meta`, `is_prize_drop` | minigames | The prize won, and whether the game is a prize drop.                                                              |
| `is_recurring` | missions, badges, tasks | Whether the mission repeats upon completion.                                                                      |

#### Example

**Request:**
```json
{
  "cid": 545,
  "uuid": "hist-123",
  "ts": 1760600000000,
  "startTimeSeconds": 1760000000,
  "endTimeSeconds": 1760600000,
  "limit": 20,
  "types": [3, 18],
  "new_format": true
}
```

**Response:**
```json
{
  "cid": 546,
  "uuid": "hist-123",
  "errCode": 0,
  "logHistory": [
    {
      "user_id": 364342716,
      "user_ext_id": "user123",
      "create_date": { "seconds": 1760520104, "nanos": 512000000 },
      "label_id": 16018,
      "crm_brand_id": "1",
      "type": 18,
      "source_type_id": 11,
      "source_entity_id": 884213,
      "source_ref_id": 1204,
      "source_root_id": 1204,
      "amount": 0,
      "balance": 0,
      "ctx_meta": {
        "name": "Weekly Race",
        "position": 1.0,
        "score": 5400.0
      },
      "ctx_1": 3
    },
    {
      "user_id": 364342716,
      "user_ext_id": "user123",
      "create_date": { "seconds": 1760461330, "nanos": 87000000 },
      "label_id": 16018,
      "crm_brand_id": "1",
      "type": 3,
      "source_type_id": 2,
      "source_entity_id": 5512,
      "source_ref_id": 5512,
      "source_root_id": 731,
      "amount": 100,
      "balance": 1350,
      "ctx_meta": {
        "name": "Deposit 3 times",
        "affects_current_balance": true,
        "affects_leaderboard": true,
        "affects_level": true,
        "points_requested": 100.0,
        "user_points_ever": 4200.0,
        "user_points_balance_before": 1250.0
      },
      "ctx_1": 1,
      "user_points_ever": 4200.0,
      "points_collected": 100,
      "user_points_balance": 1350
    }
  ],
  "eventErrors": []
}
```

---

### getActivityLogAvailableTypes

Get the activity types that exist for the user's brand, to build an activity-type filter that offers only the features the brand uses (see [Activity type filter](#activity-type-filter)). There is no separate message for this: send a [getActivityLog](#getActivityLog) request with `new_format: true` and read `availableTypes` from the response. The list is brand-wide, so the smallest request is enough. The JS SDK equivalent is `_smartico.api.getActivityLogAvailableTypes()`.

#### Request

**ClassId:** `545` (GET_ACTIVITY_LOG_REQUEST)

| Field | Type | Required | Value |
|-------|------|----------|-------|
| `new_format` | `boolean` | yes | `true` — `availableTypes` is sent only in this format. |
| `startTimeSeconds` | `integer` | no | A short period, e.g. now − 60. |
| `endTimeSeconds` | `integer` | no | Now. |
| `limit` | `integer` | no | `1` — the entries are not needed. |

```json
{
  "cid": 545,
  "new_format": true,
  "startTimeSeconds": 1794301600,
  "endTimeSeconds": 1794301660,
  "limit": 1,
  "offset": 0
}
```

#### Response

**ClassId:** `546` (GET_ACTIVITY_LOG_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `availableTypes` | `array of integers` | The [`type`](#type) values that exist for the user's brand. Absent when the server does not report it — then show all filters. |
| `logHistory` | [`ActivityLog[]`](#activitylog) | At most `limit` entries; can be ignored. |

```json
{
  "cid": 546,
  "availableTypes": [1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20],
  "logHistory": [],
  "eventErrors": []
}
```

The list changes rarely; read it once when the activity screen opens.

---

### getRelatedItemsForGame

Get missions and tournaments related to a specific game.

#### Request

**ClassId:** `543` (GET_RELATED_ACH_N_TOURNAMENTS_REQUEST)

| Field | Type | Description |
|-------|------|-------------|
| `related_game_id` | `string` | Game ID to find related items for |

#### Response

**ClassId:** `544` (GET_RELATED_ACH_N_TOURNAMENTS_RESPONSE)

| Field | Type | Description |
|-------|------|-------------|
| `achievements` | `array` | Related missions/achievements |
| `tournaments` | `array` | Related tournaments |

#### Example

**Request:**
```json
{
  "cid": 543,
  "uuid": "related-123",
  "ts": 1699999999999,
  "related_game_id": "game-456"
}
```

**Response:**
```json
{
  "cid": 544,
  "uuid": "related-123",
  "errCode": 0,
  "achievements": [
    { "ach_id": 101, "ach_name": "Play 10 rounds" }
  ],
  "tournaments": [
    { "tournament_id": 201, "tournament_name": "Weekend Cup" }
  ]
}
```
