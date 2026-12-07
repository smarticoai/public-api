# UI Guide — `chatGetMember`

## Overview
- Answers one player as a room shows them: `name`, `avatar_url`, `role` in that room and `online`.
- Call it when the player opens another player's profile card: a tap on the avatar or the name of a message
  author, or on the other player in the header of a private chat. Never for the current player.
- Not cached and not followed: call it each time the card opens.

## The card

| Part | Source |
|---|---|
| Picture | `member.avatar_url`; the first letter of the name when it is `null`. |
| Name | `member.name`; while it loads, or when `member` is `null`, the name the message or the room already carries. |
| Role | A badge for `admin`. |
| Online | A dot when `online` is `true`. |

Draw the card inside the widget (no element added to the page outside it) and close it on a tap outside or on
Escape.

## The actions

| Button | Shown when | Call |
|---|---|---|
| Message privately | `features.dm` of `chatGetStatus` is `true` and the card is not in a private chat | `chatStartDirect({ uid })`, then open the room it answers. |
| Block / Unblock | `features.dm` is `true` | `chatBlockUser({ uid, blocked })`. Unblock when `uid` is in `me.blocked_uids` of `chatGetStatus`, else Block. |
| Report | The card was opened from a message of a room that is not a private chat | `chatReportMessage` for that message, with the reason picker of the message menu. |

After a block the blocked player's messages leave every room but a private chat with them; the room views and
the room list update by themselves. `chatGetStatus` `onUpdate` fires with the new `me.blocked_uids`, also in the
player's other tabs.

```ts
const s = window._smartico.api.chatGetStatus();
const r = await window._smartico.api.chatGetMember({ room_id: room.room_id, uid: message.author.uid });
const blocked = (s.me?.blocked_uids || []).indexOf(message.author.uid) !== -1;
console.log('[smartico] card:', r.member ? r.member.name : message.author.name, '— buttons:', [
  s.features.dm && room.kind !== 'dm' ? 'Message privately' : null,
  s.features.dm ? (blocked ? 'Unblock' : 'Block') : null,
  room.kind !== 'dm' ? 'Report' : null,
].filter(Boolean).join(', '));
```
