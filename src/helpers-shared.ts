// Surface shared by the root entry and the `helpers` entry: the root entry minus the API classes. See helpers.ts.
export * from './Base/ClassId';
export type { ProtocolMessage } from './Base/ProtocolMessage';
export type { ProtocolResponse } from './Base/ProtocolResponse';
export * from './ILogger';
export * from './SmarticoGlobal';
export type { MessageSender } from './Base/MessageSender';
// Plain-function versions of the SmarticoAPI statics (SmarticoAPI delegates to them).
export * from './Base/DomainRemap';
export * from './Base/LabelUrls';

export type {
	TAchCategory, TActivityLog, TActivityLogEntry, TAvatarCustomized, TAvatarDefinition, TAvatarPrompt,
	TBonus, TBuyStoreItemResult, TClaimBonusResult, TClan, TClanInfo, TClanJoinResult,
	TClanTournamentPlayers, TClans, TGetTranslations, TInboxMessage, TInboxMessageBody,
	TLevel, TLevelCurrent, TMiniGamePlayBatchResult, TMiniGamePlayResult, TMiniGamePrize,
	TMiniGameTemplate, TMissionClaimRewardResult, TMissionOptInResult, TMissionOrBadge,
	TMissionOrBadgeTask, TRaffle, TRaffleDraw, TRaffleDrawRun, TRaffleOptinResponse,
	TRafflePrize, TRafflePrizeWinner, TRaffleTicket, TSawHistory, TSegmentCheckResult,
	TSetAvatarResult, TStoreCategory, TStoreItem, TTournament, TTournamentDetailed,
	TTournamentRegistrationResult, TUICustomSection, TUserProfile,
	TransformedRaffleClaimPrizeResponse, InboxMarkMessageAction, LeaderBoardDetailsT,
	LeaderBoardUserT, LeaderBoardsRewardsT, LeaderBoardSettingsT, UserLevelExtraCountersT,
} from './WSAPI/WSAPITypes';

export * from './Analytics';
export * from './Core';
export * from './UserProfile';
export * from './Inbox';
export * from './Leaderboard';
export * from './MiniGames';
export * from './Missions';
export * from './Store';
export * from './Tournaments';
export * from './Level';
export * from './GamePick';
export * from './Jackpots';
export * from './Raffle';

export * from './Bonuses';
export * from './CustomSections';
export * from './ActivityLog';
export * from './Base/AchRelatedGame';
export * from './Avatars';
export * from './Clans';
// The chat client is request-side: root only (index.ts).
export * from './Chat/ChatErrorCode';
export * from './Chat/ChatTypes';
export * from './SupportChat/SupportChatTypes';
