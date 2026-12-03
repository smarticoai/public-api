import { CoreUtils } from '../Core/CoreUtils';
import { PublicLabelSettings } from '../Core/PublicLabelSettings';
import type { LeaderBoardSettingsT, TUserProfile } from '../WSAPI/WSAPITypes';

/**
 * What a page needs to stand in for `_smartico.api` before the WSAPI class is loaded (the tracker loads it lazily).
 *
 * Every public WSAPI method is in exactly one list. test/wsapi-sync.test.mjs checks both lists against the WSAPI type,
 * so a new public method fails the test until it is added here, and a stand-in that reads these lists covers it.
 * A method in WSAPI_SYNC_METHODS answers at once, without a Promise: customers call some of them synchronously
 * (for example `getUserProfile()` inside `_smartico.on('identify')`), so a stand-in must answer them before the load.
 */
export const WSAPI_SYNC_METHODS = [
	'chatClose',
	'chatCloseRoom',
	'chatGetStatus',
	'chatMarkRead',
	'chatOnEvent',
	'chatUnsubscribe',
	'clearCaches',
	'getLeaderBoardSettings',
	'getUserProfile',
	'reportClickEvent',
	'reportImpressionEvent',
] as const;

/** The public WSAPI methods that return a Promise. A stand-in can load WSAPI on the first call and then forward it. */
export const WSAPI_ASYNC_METHODS = [
	'avatarsCustomize',
	'buyStoreItem',
	'chatBlockUser',
	'chatEnsureRoom',
	'chatGetMembers',
	'chatGetRooms',
	'chatLoadOlder',
	'chatOpenRoom',
	'chatReportMessage',
	'chatSendMessage',
	'chatSetDirectIncoming',
	'chatSharePrize',
	'chatStartDirect',
	'checkSegmentListMatch',
	'checkSegmentMatch',
	'claimBonus',
	'claimRafflePrize',
	'deleteAllInboxMessages',
	'deleteInboxMessage',
	'gamePickGetActiveRound',
	'gamePickGetActiveRounds',
	'gamePickGetBoard',
	'gamePickGetGameInfo',
	'gamePickGetHistory',
	'gamePickGetRoundInfoForUser',
	'gamePickGetUserInfo',
	'gamePickSubmitSelection',
	'gamePickSubmitSelectionQuiz',
	'getAchCategories',
	'getActivityLog',
	'getActivityLogAvailableTypes',
	'getAvatarPrompts',
	'getAvatarsCustomized',
	'getAvatarsList',
	'getBadges',
	'getBonuses',
	'getClanInfo',
	'getClanTournamentPlayers',
	'getClans',
	'getCurrentLevel',
	'getCustomSections',
	'getInboxMessageBody',
	'getInboxMessages',
	'getInboxUnreadCount',
	'getJackpotEligibleGames',
	'getJackpotWinStats',
	'getJackpotWinners',
	'getLeaderBoard',
	'getLeaderBoards',
	'getLevels',
	'getMiniGames',
	'getMiniGamesHistory',
	'getMissions',
	'getRaffleDrawRun',
	'getRaffleDrawRunsHistory',
	'getRaffleWonPrizes',
	'getRaffles',
	'getRelatedItemsForGame',
	'getStoreCategories',
	'getStoreItems',
	'getStorePurchasedItems',
	'getTournamentInstanceInfo',
	'getTournamentsList',
	'getTranslations',
	'getUserLevelExtraCounters',
	'jackpotGet',
	'jackpotOptIn',
	'jackpotOptOut',
	'joinClan',
	'markAllInboxMessagesAsRead',
	'markInboxMessageAsRead',
	'markUnmarkInboxMessageAsFavorite',
	'miniGameWinAcknowledgeRequest',
	'playMiniGame',
	'playMiniGameBatch',
	'registerInTournament',
	'requestMissionClaimReward',
	'requestMissionOptIn',
	'requestRaffleOptin',
	'setAvatar',
] as const;

/** The answer of `getUserProfile()`: a copy of the player's public properties with the avatar URL filled in. */
export const userProfileOf = (userPublicProps: any, avatarDomain: string): TUserProfile => {
	const o: TUserProfile = Object.assign({}, userPublicProps);
	o.avatar_url = CoreUtils.avatarUrl(userPublicProps.avatar_id, avatarDomain);
	return o;
};

const parseUISettings = (raw: any): Record<string, any> => {
	if (typeof raw !== 'string' || raw.length === 0) {
		return null;
	}
	try {
		const parsed = JSON.parse(raw);
		return parsed && Object.keys(parsed).length ? parsed : null;
	} catch (e) {
		return null;
	}
};

/**
 * The answer of `getLeaderBoardSettings()`, from the label settings the tracker holds. Without a tracker (no settings)
 * it gives the defaults of the default Smartico UI: avatars and levels shown, other players' points hidden.
 */
export const leaderBoardSettingsOf = (userPublicProps: any, getLabelSetting: (key: PublicLabelSettings) => any): LeaderBoardSettingsT => {
	// Test accounts read the operator's test variant when one is configured; everyone else reads the live settings.
	const testSettings = userPublicProps?.core_is_test_account === true ? parseUISettings(getLabelSetting(PublicLabelSettings.GAMIFICATION_UI_SETTINGS_TEST_V2)) : null;
	const settings = testSettings || parseUISettings(getLabelSetting(PublicLabelSettings.GAMIFICATION_UI_SETTINGS_V2));

	return {
		hide_avatars: settings?.hide_avatars_leaderboards === true,
		hide_levels: settings?.leaderboard_hide_levels === true,
		// Deliberately asymmetric: points stay hidden unless the operator explicitly opted in by setting the flag to false.
		// This mirrors the default Smartico UI, so a consumer rendering both surfaces agrees with it on an unconfigured label.
		hide_other_points: settings?.leaderboard_hide_other_points !== false,
	};
};
