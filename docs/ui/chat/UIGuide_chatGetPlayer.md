# UI Guide — `chatGetPlayer`

## Overview
- Answers another player shown in the gamification widget, by the ids of the place the row is in: the chat id
  (`uid`), `online`, whether this player blocked them, and which actions the card may offer.
- Call it when the player taps another player's name or picture in a place that lists players: a tournament's
  players, a clan's members, a clan's players of a tournament, a raffle run's winners, a jackpot pot's winner.
  Never for the player's own row.
- Not cached and not followed: call it each time the card opens.

| Place | `source` | `user_id` |
|---|---|---|
| Tournament players | `{ type: 'tournament', id: <tournament instance id> }` | the row's `userId` |
| Clan members | `{ type: 'clan', id: <clan id> }` | the row's `user_id` |
| A clan's players of a tournament | `{ type: 'clan_tournament', id: <tournament instance id>, clan_id: <clan id> }` | the row's `userId` |
| Raffle winners | `{ type: 'raffle', id: <raffle run id> }` | the winner's `user_id` |
| Jackpot winners | `{ type: 'jackpot_pot', id: <jp_pot_id of the history item> }` | none: the pot has one winner; skip a row whose `winning_position` is not 1 |

`user_id` is sent as a string, and left out for a jackpot pot.

## The card

Open the card only when `err_code` is `0` and `player` is not `null`; on anything else, open nothing.

| Part | Source |
|---|---|
| Picture | The row's avatar; the first letter of the name when it has none. |
| Name | The row's name, as the row shows it. |
| Clan | The clan of the place, when the place is a clan or a clan's players of a tournament. |
| Online | `player.online`: the player has the chat open on a page now. |

Draw the card inside the widget, over the list it was opened from, and close it on a tap outside or on Escape.

## The actions

| Button | Shown when | Call |
|---|---|---|
| Message | `player.can_dm` | Open the chat window on a private chat with `player.uid` (the widget's own way to open the chat). |
| Block / Unblock | `player.can_dm` | `chatBlockUser({ uid: player.uid, blocked })`. Unblock when `player.blocked` is `true`, else Block; switch it after a `0` answer. |
| Report | `player.can_report` | `chatReportPlayer({ source, user_id, reason, comment })` with a reason picker: spam, abuse, scam, other. Then "Thank you". |

```ts
const r = await window._smartico.api.chatGetPlayer({ source: { type: 'clan', id: clan.id }, user_id: String(member.user_id) });
if (r.err_code === 0 && r.player) {
  console.log('[smartico] card buttons:', [
    r.player.can_dm ? 'Message' : null,
    r.player.can_dm ? (r.player.blocked ? 'Unblock' : 'Block') : null,
    r.player.can_report ? 'Report' : null,
  ].filter(Boolean).join(', '));
}
```
