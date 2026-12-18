import { ClassId } from './Base/ClassId';
import type { MessageSender } from './Base/MessageSender';
import { ProtocolRequest } from './Base/ProtocolRequest';
import { ProtocolResponse } from './Base/ProtocolResponse';
import { SAWGetTemplatesResponse } from './MiniGames/SAWGetTemplatesResponse';
import { SAWGetTemplatesRequest } from './MiniGames/SAWGetTemplatesRequest';
import { IntUtils } from './IntUtils';
import { ChatClient } from './Chat/ChatClient';
import { ChatHistory } from './Chat/ChatHistory';
import { ILogger } from './ILogger';
import {
	SAWDoAknowledgeRequest,
	SAWDoAknowledgeResponse,
	SAWDoSpinRequest,
	SAWDoSpinResponse,
	SAWHistoryTransform,
	SAWPrizesHistory,
	SAWSpinErrorCode,
	SAWTemplatesTransform,
	SAWWinningHistoryRequest,
	SAWWinningHistoryResponse,
} from './MiniGames';
import { ECacheContext, OCache } from './OCache';
import {
	ActivityTypeLimited,
	CoreUtils,
	GetTranslationsRequest,
	GetTranslationsResponse,
	PublicLabelSettings,
	ResponseIdentify,
	TranslationArea,
} from './Core';
import { GetLabelInfoResponse } from './Core/GetLabelInfoResponse';
import { GetLabelInfoRequest } from './Core/GetLabelInfoRequest';
import {
	GetInboxMessagesRequest,
	GetInboxMessagesResponse,
	InboxMessageBody,
	InboxMessageBodyTransform,
	InboxMessagesTransform,
	InboxReadStatus,
	MarkInboxMessageDeletedRequest,
	MarkInboxMessageDeletedResponse,
	MarkInboxMessageReadRequest,
	MarkInboxMessageReadResponse,
	MarkInboxMessageStarredRequest,
	MarkInboxMessageStarredResponse,
} from './Inbox';
import {
	BuyStoreItemRequest,
	BuyStoreItemResponse,
	GetCategoriesStoreResponse,
	GetStoreHistoryRequest,
	GetStoreHistoryResponse,
	GetStoreItemsResponse,
	StoreCategoryTransform,
	StoreItemPurchasedTransform,
	StoreItemTransform,
} from './Store';
import {
	AchCategoryTransform,
	AchClaimPrizeRequest,
	AchClaimPrizeResponse,
	AchievementOptinRequest,
	AchievementOptinResponse,
	AchievementType,
	GetAchCategoriesResponse,
	GetAchievementMapRequest,
	GetAchievementMapResponse,
	UserAchievementTransform,
	enrichUserAchievementsWithBadgeState,
} from './Missions';
import {
	GetClanTournamentPlayersRequest,
	GetClanTournamentPlayersResponse,
	GetTournamentInfoRequest,
	GetTournamentInfoResponse,
	GetTournamentsRequest,
	GetTournamentsResponse,
	TournamentItemsTransform,
	TournamentRegisterRequest,
	TournamentRegisterResponse,
	clanTournamentPlayersTransform,
	tournamentInfoItemTransform,
} from './Tournaments';
import { GetLeaderBoardsRequest, GetLeaderBoardsResponse, LeaderBoardDetails, LeaderBoardPeriodType } from './Leaderboard';
import { GetLevelMapResponse, GetLevelMapResponseTransform } from './Level';
import { WSAPI } from './WSAPI/WSAPI';
import {
	TInboxMessage,
	TInboxMessageBody,
	TLevel,
	TMiniGameTemplate,
	TMissionOrBadge,
	TStoreCategory,
	TAchCategory,
	TStoreItem,
	TTournament,
	TTournamentDetailed,
	LeaderBoardDetailsT,
	LeaderBoardSettingsT,
	UserLevelExtraCountersT,
	TSegmentCheckResult,
	TUICustomSection,
	TBonus,
	TRaffle,
	TLevelCurrent,
	TActivityLog,
	TRaffleDraw,
	TAvatarDefinition,
	TAvatarCustomized,
	TAvatarPrompt,
	TClans,
	TClanInfo,
	TClanJoinResult,
	TClanTournamentPlayers,
} from './WSAPI/WSAPITypes';
import { getLeaderBoardTransform } from './Leaderboard/LeaderBoards';
import { GetAchievementsUserInfoResponse } from './Core/GetAchievementsUserInfoResponse';
import { CheckSegmentMatchResponse } from './Core/CheckSegmentMatchResponse';
import { CheckSegmentMatchRequest } from './Core/CheckSegmentMatchRequest';
import {
	GetJackpotsPotsRequest,
	GetJackpotsPotsResponse,
	GetJackpotsRequest,
	GetJackpotsResponse,
	JackpotsOptinRequest,
	JackpotsOptinResponse,
	JackpotsOptoutRequest,
	JackpotsOptoutResponse,
} from './Jackpots';
import { GetCustomSectionsRequest, GetCustomSectionsResponse, UICustomSectionTransform } from './CustomSections';
import { BonusItemsTransform, ClaimBonusRequest, ClaimBonusResponse, GetBonusesResponse } from './Bonuses';
import { GetBonusesRequest } from './Bonuses/GetBonusesRequest';
import { SAWDoSpinBatchResponse } from './MiniGames/SAWDoSpinBatchResponse';
import { SAWDoSpinBatchRequest } from './MiniGames/SAWDoSpinBatchRequest';
import { SAWDoAcknowledgeBatchRequest } from './MiniGames/SAWDoAcknowledgeBatchRequest';
import { SAWDoAcknowledgeBatchResponse } from './MiniGames/SAWDoAcknowledgeBatchResponse';
import { GetRelatedAchTourRequest } from './Missions/GetRelatedAchTourRequest';
import { GetRelatedAchTourResponse } from './Missions/GetRelatedAchTourResponse';
import { GetRafflesResponse, raffleTransform } from './Raffle/GetRafflesResponse';
import { GetRafflesRequest } from './Raffle/GetRafflesRequest';
import { GetActivityLogRequest, GetActivityLogResponse, ActivityLogTransform, ActivityLogActivities } from './ActivityLog';
import { GetClanListRequest, GetClanListResponse, GetClanInfoRequest, GetClanInfoResponse, JoinClanRequest, JoinClanResponse } from './Clans';
import { InboxCategories } from './Inbox/InboxCategories';
import { GetDrawRunRequest, GetDrawRunResponse, GetRaffleDrawRunsHistoryRequest, GetRaffleDrawRunsHistoryResponse, RaffleClaimPrizeRequest, RaffleClaimPrizeResponse, RaffleOptinRequest, RaffleOptinResponse, drawRunTransform, GetRaffleWonPrizesRequest, GetRaffleWonPrizesResponse } from './Raffle';
import { GetAvatarsListResponse, avatarDefinitionTransform } from './Avatars/GetAvatarsListResponse';
import { GetAvatarsCustomizedResponse, avatarCustomizedTransform } from './Avatars/GetAvatarsCustomizedResponse';
import { GetAvatarPromptsResponse, avatarPromptTransform } from './Avatars/GetAvatarPromptsResponse';
import { SetAvatarRequest, SetAvatarResponse } from './Avatars';
import { AvatarCustomizeResponse } from './Avatars/AvatarCustomizeResponse';
import {
	GetJackpotWinnersResponse,
	GetJackpotWinnersResponseTransform,
	GetJackpotWinStatsResponseTransform,
	JackpotWinnerHistory,
	TGetJackpotWinStatsResponse,
} from './Jackpots/GetJackpotWinnersResponse';
import { GetJackpotWinnersRequest } from './Jackpots/GetJackpotWinnersRequest';
import { GetJackpotEligibleGamesRequest } from './Jackpots/GetJackpotEligibleGamesRequest';
import { GetJackpotEligibleGamesResponse, GetJackpotEligibleGamesResponseTransform, JackpotEligibleGame, TGetJackpotEligibleGamesResponse } from './Jackpots/GetJackpotEligibleGamesResponse';
import { DomainRemapEntry, applyDomainRemap, getDomainRemap, replaceSmrDomains, reverseDomainRemap, setDomainRemap, validateDomainRemap } from './Base/DomainRemap';
import { getAvatarOriginUrl, getAvatarUrl, getCleanLabelApiKey, getEnvDnsSuffix, getEnvId, getPublicUrl, getPublicWsUrl, replaceSmrDomainsWithCloudfront } from './Base/LabelUrls';
import { GamePickGameInfo, GamePickRound, GamePickRoundBoard, GamePickUserInfo, GamesApiResponse } from './GamePick';

/** The Social Chat server of the env, for a tracker that gives no host of its own build: no label setting holds it. */
const CHAT_API_URL = 'https://chat-api{ENV_ID}.smartico.ai';
/**
 * Envs where Social Chat may run while it is in development (the BO's beta env, as server isBetaMode): on any other env
 * every chat method answers CHAT_DISABLED, whatever CHAT_ENABLED says. Remove with the release of the chat.
 */
const CHAT_BETA_ENV_IDS = [8];
const GAMES_API_URL = 'https://r-games-api.smr.vc';
const DEFAULT_LANG_EN = 'EN';

interface Tracker {
	label_api_key: string;
	userPublicProps: any;
	params?: { brand_key?: string };
	on: (callBackKey: ClassId, func: (data: any) => void) => void;
	getLabelSetting: (key: PublicLabelSettings) => any;
	triggerExternalCallBack: (callBackKey: string, payload: any) => void;
	getExtUserId: () => string;
	getHash?: () => string;
	/** The chat host of this tracker build (as its socket host), with the env in it; none: the env's chat-api host. */
	chat_api_url?: string;
}
interface IOptions {
	logger?: ILogger;
	logCIDs?: ClassId[];
	logHTTPTiming?: boolean;
	tracker?: Tracker;
	brand_api_key?: string;
}

class SmarticoAPI {
	private publicUrl: string;
	private wsUrl: string;
	private inboxCdnUrl: string;
	private partnerUrl: string;
	private gamesApiUrl: string;
	private baseRgApiParams: Record<string, string>;
	private avatarBase: string;
	private avatarOriginDomain: string;
	private envId: number;

	private logger: ILogger;
	private logCIDs: ClassId[];
	private logHTTPTiming: boolean;
	public tracker?: Tracker;

	public constructor(
		private label_api_key: string,
		private brand_api_key: string,
		private messageSender: MessageSender,
		options: IOptions = {},
	) {
		const logger = options.logger || (console as any);

		// Add `always` on a wrapper instead of the logger itself: the default
		// logger is the page's console, which the host page may have frozen.
		this.logger = logger.always === undefined ? Object.assign(Object.create(logger), { always: logger.info }) : logger;

		this.logCIDs = options.logCIDs || [];
		this.logHTTPTiming = options.logHTTPTiming || false;
		this.tracker = options.tracker;

		this.publicUrl = SmarticoAPI.getPublicUrl(label_api_key);
		this.wsUrl = SmarticoAPI.getPublicWsUrl(label_api_key);

		if (this.tracker) {
			// available only for real users
			this.baseRgApiParams = {
				env_id: String(SmarticoAPI.getEnvId(label_api_key)),
				label_api_key: label_api_key,
				brand_key: options.brand_api_key || this.tracker.params.brand_key,
				hash: IntUtils.uuid(),
			}
		}

		this.avatarBase = SmarticoAPI.getAvatarUrl(label_api_key || options.tracker?.label_api_key);
		this.avatarOriginDomain = SmarticoAPI.getAvatarOriginUrl(label_api_key || options.tracker?.label_api_key);

		this.label_api_key = SmarticoAPI.getCleanLabelApiKey(label_api_key);
	}

	public get avatarDomain(): string {
		return applyDomainRemap(this.avatarBase);
	}

	public static getEnvDnsSuffix(label_api_key: string): string {
		return getEnvDnsSuffix(label_api_key);
	}

	public static replaceSmrDomainsWithCloudfront<T>(value: string | { [key: string]: any }): T {
		return replaceSmrDomainsWithCloudfront<T>(value);
	}

	public static validateDomainRemap(entries: DomainRemapEntry[]): void {
		validateDomainRemap(entries);
	}

	public static setDomainRemap(entries?: DomainRemapEntry[] | null): void {
		setDomainRemap(entries);
	}

	public static getDomainRemap(): DomainRemapEntry[] | null {
		return getDomainRemap();
	}

	public static applyDomainRemap<T>(value: T): T {
		return applyDomainRemap(value);
	}

	public static reverseDomainRemap<T>(value: T): T {
		return reverseDomainRemap(value);
	}

	public static getEnvId(label_api_key: string): number {
		return getEnvId(label_api_key);
	}

	public static getCleanLabelApiKey(label_api_key: string): string {
		return getCleanLabelApiKey(label_api_key);
	}

	public static getPublicUrl(label_api_key: string): string {
		return getPublicUrl(label_api_key);
	}

	public static getPublicWsUrl(label_api_key: string): string {
		return getPublicWsUrl(label_api_key);
	}

	public static getAvatarUrl(label_api_key: string): string {
		return getAvatarUrl(label_api_key);
	}

	public static getAvatarOriginUrl(label_api_key: string): string {
		return getAvatarOriginUrl(label_api_key);
	}

	private async send<T>(message: any, expectCID?: ClassId, force_language?: string): Promise<T> {
		if (this.logCIDs.includes(message.cid)) {
			this.logger.info('REQ', message);
		}

		if (force_language) {
			message.force_language = force_language;
		}

		let result: any;

		try {
			const timeStart = new Date().getTime();
			result = await this.messageSender(message, this.publicUrl, expectCID);

			// The sender has no connection to use, e.g. after the tracker was cleared.
			if (!result) {
				throw new Error('Tracker is not initialized');
			}

			if (result.errCode && result.errSetup) {
				throw new Error(result.errMessage);
			}

			result = SmarticoAPI.replaceSmrDomainsWithCloudfront(result);
			const timeEnd = new Date().getTime();

			if (this.logHTTPTiming) {
				this.logger.always('HTTP time, ms:' + (timeEnd - timeStart));
			}
		} catch (e) {
			this.logger.warn(`Failed to make request to smartico channel, L2. ${e.message}`, {
				url: this.publicUrl,
				request: message,
				error: e.message,
			});
			throw new Error(`Failed to make request to smartico channel, L2 L1. ${e.message}`);
		}

		if (this.logCIDs.includes(message.cid)) {
			this.logger.info('RES', result);
		}

		if (expectCID) {
			if (Array.isArray(result)) {
				for (const str of result as string[]) {
					const obj: ProtocolResponse = JSON.parse(str);
					if (this.logCIDs.includes(obj.cid)) {
						this.logger.info('RES', result);
					}
					if (obj.cid === expectCID) {
						return obj as any;
					}
				}
				this.logger.error(`Cant find proper response in array, expected CID ${expectCID}`, {
					request: message,
					response: result,
				});
			} else {
				return result;
			}
		} else {
			if (Array.isArray(result)) {
				if (result.length === 1) {
					const obj = JSON.parse(result[0]);
					if (this.logCIDs.includes(obj.cid)) {
						this.logger.info('RES', result);
					}
					return obj;
				} else {
					this.logger.error('Expected one response, but got array', { request: message, response: result });
				}
			}
			return result;
		}
	}

	private buildMessage<TRequest, TResponse>(user_ext_id: string, cid: ClassId, payload: Partial<TRequest> = {}): TResponse {
		const message: ProtocolRequest = {
			// AA: in fact we need api and brand keys and ext_user_id only in the context of HTTP
			// its not needed in WebSocket and can be deleted
			api_key: this.label_api_key,
			brand_key: this.brand_api_key,
			ext_user_id: user_ext_id,
			cid,
			uuid: IntUtils.uuid(),
			ts: new Date().getTime(),
			...payload,
		};

		if (message.ext_user_id === undefined || message.ext_user_id === null) {
			delete message.ext_user_id;
		}

		if (message.brand_key === undefined || message.brand_key === null) {
			delete message.brand_key;
		}

		return message as any;
	}

	public async coreReportCustomEvent(user_ext_id: string, eventType: string, payload: any = {}): Promise<any> {
		const eventMessage = this.buildMessage<any, any>(user_ext_id, ClassId.EVENT, {
			eventType,
			payload,
		});

		const eventResponse = await this.send<any>(eventMessage, ClassId.EVENT_RESPONSE);
		return eventResponse;
	}

	public async coreGetTranslations(
		user_ext_id: string,
		lang_code: string,
		areas: TranslationArea[],
		cacheSec: number = 60,
	): Promise<GetTranslationsResponse> {
		if (lang_code === undefined || lang_code === null || (lang_code.trim && lang_code.trim() === '')) {
			lang_code = DEFAULT_LANG_EN;
		}

		const response = await OCache.use<GetTranslationsResponse>(
			`${lang_code}-${this.label_api_key}-${this.brand_api_key}`,
			ECacheContext.Translations,
			async () => {
				const tsBaseRQ = this.buildMessage<GetTranslationsRequest, GetTranslationsResponse>(
					user_ext_id,
					ClassId.GET_TRANSLATIONS_REQUEST,
					{
						lang_code: DEFAULT_LANG_EN,
						hash_code: null,
						areas,
					},
				);

				const trBase = await this.send<GetTranslationsResponse>(tsBaseRQ, ClassId.GET_TRANSLATIONS_RESPONSE);

				if (lang_code !== DEFAULT_LANG_EN) {
					const trUserRQ = this.buildMessage<GetTranslationsRequest, GetTranslationsResponse>(
						user_ext_id,
						ClassId.GET_TRANSLATIONS_REQUEST,
						{
							lang_code,
							hash_code: null,
							areas,
						},
					);

					const trUser = await this.send<GetTranslationsResponse>(trUserRQ, ClassId.GET_TRANSLATIONS_RESPONSE);

					Object.keys(trUser?.translations ?? {}).forEach((k) => {
						trBase.translations[k] = trUser.translations[k];
					});
				}

				return trBase;
			},
			cacheSec,
		);

		return response;
	}

	public async coreIdentifyLabel(user_ext_id: string, cacheSec: number = 60): Promise<GetLabelInfoResponse> {
		return OCache.use<GetLabelInfoResponse>(
			`${this.label_api_key} - ${this.brand_api_key}`,
			ECacheContext.LabelInfo,
			async () => {
				const message = this.buildMessage<GetLabelInfoRequest, GetLabelInfoResponse>(user_ext_id, ClassId.INIT);

				return this.send<GetLabelInfoResponse>(message, ClassId.INIT_RESPONSE);
			},
			cacheSec,
		);
	}

	public async coreIdentifyUser(user_ext_id: string): Promise<ResponseIdentify> {
		const message = this.buildMessage<any, ResponseIdentify>(user_ext_id, ClassId.IDENTIFY, {
			request_id: IntUtils.uuid(), // AA: do we need request_id?
		});

		const r = await this.send<ResponseIdentify>(message, ClassId.IDENTIFY_RESPONSE);

		r.avatar_id = CoreUtils.avatarUrl(r.avatar_id, this.avatarDomain);

		return r;
	}

	public async coreChangeUsername(
		user_ext_id: string,
		public_username_custom: string,
	): Promise<{ public_username_custom: string }> {
		const message = this.buildMessage<any, any>(user_ext_id, ClassId.CLIENT_SET_CUSTOM_USERNAME_REQUEST, {
			public_username_custom,
		});

		return await this.send(message, ClassId.CLIENT_SET_CUSTOM_USERNAME_RESPONSE);
	}

	public async coreCheckSegments(user_ext_id: string, segment_id: number[]): Promise<TSegmentCheckResult[]> {
		const message = this.buildMessage<CheckSegmentMatchRequest, any>(user_ext_id, ClassId.CHECK_SEGMENT_MATCH_REQUEST, {
			segment_id,
		});

		const results = await this.send<CheckSegmentMatchResponse>(message, ClassId.CHECK_SEGMENT_MATCH_RESPONSE);

		return results.segments || [];
	}

	/**
	 * Reports an engagement impression event (when engagement content is displayed to the user).
	 */
	public reportEngagementImpression(
		user_ext_id: string,
		engagement_uid: string,
		activityType: ActivityTypeLimited | number,
	): void {
		const message = this.buildMessage<any, any>(user_ext_id, ClassId.CLIENT_ENGAGEMENT_IMPRESSION_REQUEST, {
			engagement_uid,
			activityType,
		});

		this.send(message).catch(() => { });
	}

	/**
	 * Reports an engagement action event (when user clicks/interacts with engagement content).
	 */
	public reportEngagementAction(
		user_ext_id: string,
		engagement_uid: string,
		activityType: ActivityTypeLimited | number,
		action?: string,
	): void {
		const message = this.buildMessage<any, any>(user_ext_id, ClassId.CLIENT_ENGAGEMENT_ACTION_REQUEST, {
			engagement_uid,
			activityType,
			...(action && { action }),
		});

		this.send(message).catch(() => { });
	}

	public async jackpotGet(
		user_ext_id: string,
		filter?: { related_game_id?: string; jp_template_id?: number },
		force_language?: string,
	): Promise<GetJackpotsResponse> {
		const message = this.buildMessage<GetJackpotsRequest, GetJackpotsResponse>(
			user_ext_id,
			ClassId.JP_GET_JACKPOTS_REQUEST,
			filter,
		);
		return await this.send<GetJackpotsResponse>(message, ClassId.JP_GET_JACKPOTS_RESPONSE, force_language);
	}

	public async potGet(user_ext_id: string, filter: { jp_template_ids: number[] }): Promise<GetJackpotsPotsResponse> {
		const message = this.buildMessage<GetJackpotsPotsRequest, GetJackpotsPotsResponse>(
			user_ext_id,
			ClassId.JP_GET_LATEST_POTS_REQUEST,
			filter,
		);
		return await this.send<GetJackpotsPotsResponse>(message, ClassId.JP_GET_LATEST_POTS_RESPONSE);
	}

	public async jackpotOptIn(user_ext_id: string, payload: { jp_template_id: number }): Promise<JackpotsOptinResponse> {
		const message = this.buildMessage<JackpotsOptinRequest, JackpotsOptinResponse>(
			user_ext_id,
			ClassId.JP_OPTIN_REQUEST,
			payload,
		);
		return await this.send<JackpotsOptinResponse>(message, ClassId.JP_OPTIN_RESPONSE);
	}

	public async jackpotOptOut(user_ext_id: string, payload: { jp_template_id: number }): Promise<JackpotsOptoutResponse> {
		const message = this.buildMessage<JackpotsOptoutRequest, JackpotsOptoutResponse>(
			user_ext_id,
			ClassId.JP_OPTOUT_REQUEST,
			payload,
		);
		return await this.send<JackpotsOptoutResponse>(message, ClassId.JP_OPTOUT_RESPONSE);
	}

	/**
	 * The tracker pairs a ws-api reply with its request by response class id (JP_GET_WINNERS_RESPONSE), not by uuid,
	 * and the server does not echo the request uuid in this reply. So when several winners requests are in flight
	 * (one per jackpot, or winners + win stats), every caller gets the first reply that arrives: all jackpots showed
	 * the same winners. Send them one at a time: each reply then belongs to the only request in flight.
	 * A failed request rejects for its own caller; the queue only moves on.
	 */
	private jackpotWinnersQueue: Promise<unknown> = Promise.resolve();

	public getJackpotWinners(user_ext_id: string, limit: number = 20, offset: number = 0, jp_template_id: number): Promise<GetJackpotWinnersResponse> {
		const run = async () => {
			const message = this.buildMessage<GetJackpotWinnersRequest, GetJackpotWinnersResponse>(
				user_ext_id,
				ClassId.JP_GET_WINNERS_REQUEST,
				{
					limit,
					offset,
					jp_template_id,
				},
			);
			return await this.send<GetJackpotWinnersResponse>(message, ClassId.JP_GET_WINNERS_RESPONSE);
		};
		const result = this.jackpotWinnersQueue.then(run);
		this.jackpotWinnersQueue = result.catch(() => undefined);
		return result;
	}

	public async getJackpotWinnersT(user_ext_id: string, limit: number = 20, offset: number = 0, jp_template_id: number): Promise<JackpotWinnerHistory[]> {
		return GetJackpotWinnersResponseTransform((await this.getJackpotWinners(user_ext_id, limit, offset, jp_template_id)).winners ?? []);
	}

	public async getJackpotWinStatsT(user_ext_id: string, limit: number = 20, offset: number = 0, jp_template_id: number): Promise<TGetJackpotWinStatsResponse> {
		return GetJackpotWinStatsResponseTransform(await this.getJackpotWinners(user_ext_id, limit, offset, jp_template_id));
	}

	public async getJackpotEligibleGames(user_ext_id: string, { jp_template_id }: { jp_template_id: number }): Promise<GetJackpotEligibleGamesResponse> {
		const message = this.buildMessage<GetJackpotEligibleGamesRequest, GetJackpotEligibleGamesResponse>(
			user_ext_id,
			ClassId.JP_GET_ELIGIBLE_GAMES_REQUEST,
			{ jp_template_id },
		);

		return await this.send<GetJackpotEligibleGamesResponse>(message, ClassId.JP_GET_ELIGIBLE_GAMES_RESPONSE);
	}

	public async getJackpotEligibleGamesT(user_ext_id: string, { jp_template_id }: { jp_template_id: number }): Promise<TGetJackpotEligibleGamesResponse> {
		return GetJackpotEligibleGamesResponseTransform(await this.getJackpotEligibleGames(user_ext_id, { jp_template_id }));
	}

	public async sawGetTemplates(
		user_ext_id: string,
		force_language?: string,
		is_visitor_mode: boolean = false,
		saw_template_ids?: number[],
		only_visible?: boolean,
	): Promise<SAWGetTemplatesResponse> {
		const message = this.buildMessage<SAWGetTemplatesRequest, SAWGetTemplatesResponse>(
			user_ext_id,
			ClassId.SAW_GET_SPINS_REQUEST,
			{ is_visitor_mode, ...(saw_template_ids?.length ? { saw_template_ids } : {}), ...(only_visible ? { only_visible } : {}) },
		);

		const response = await this.send<SAWGetTemplatesResponse>(message, ClassId.SAW_GET_SPINS_RESPONSE, force_language);

		if (response && response.templates) {
			response.templates.forEach((t) => {
				if (t.jackpot_current !== undefined && t.jackpot_current !== null) {
					const jackpotValue =
						t.jackpot_current +
						(t.saw_template_ui_definition?.jackpot_symbol ? ' ' + t.saw_template_ui_definition?.jackpot_symbol : '');
					t.saw_template_ui_definition.name = IntUtils.replaceAll(
						t.saw_template_ui_definition.name,
						'{{jackpot}}',
						jackpotValue,
					);
					t.saw_template_ui_definition.description = IntUtils.replaceAll(
						t.saw_template_ui_definition.description,
						'{{jackpot}}',
						jackpotValue,
					);
					t.saw_template_ui_definition.promo_text = IntUtils.replaceAll(
						t.saw_template_ui_definition.promo_text,
						'{{jackpot}}',
						jackpotValue,
					);
					t.prizes.forEach((p) => {
						p.saw_prize_ui_definition.name = IntUtils.replaceAll(
							p.saw_prize_ui_definition.name,
							'{{jackpot}}',
							jackpotValue,
						);
						p.saw_prize_ui_definition.aknowledge_message = IntUtils.replaceAll(
							p.saw_prize_ui_definition.aknowledge_message,
							'{{jackpot}}',
							jackpotValue,
						);
						p.saw_prize_ui_definition.aknowledge_message_lose = IntUtils.replaceAll(
							p.saw_prize_ui_definition.aknowledge_message_lose,
							'{{jackpot}}',
							jackpotValue,
						);
					});
				}
			});
		}

		return response;
	}

	public async sawGetTemplatesT(user_ext_id: string, saw_template_ids?: number[], only_visible?: boolean): Promise<TMiniGameTemplate[]> {
		const templates = (await this.sawGetTemplates(user_ext_id, undefined, false, saw_template_ids, only_visible)).templates ?? [];
		// a server without saw_template_ids support sends the full list
		return SAWTemplatesTransform(saw_template_ids?.length ? templates.filter((t) => saw_template_ids.includes(t.saw_template_id)) : templates);
	}

	public async doAcknowledgeRequest(user_ext_id: string, request_id: string, lose?: boolean): Promise<SAWDoAknowledgeResponse> {
		const message = this.buildMessage<SAWDoAknowledgeRequest, SAWDoAknowledgeResponse>(
			user_ext_id,
			ClassId.SAW_AKNOWLEDGE_REQUEST,
			{
				request_id,
				lose,
			},
		);

		return await this.send<SAWDoAknowledgeResponse>(message, ClassId.SAW_AKNOWLEDGE_RESPONSE);
	}

	public async sawSpinRequest(user_ext_id: string, saw_template_id: number, round_id?: number): Promise<SAWDoSpinResponse> {
		if (!saw_template_id) {
			throw new Error('Missing template id');
		}

		const request_id = IntUtils.uuid();

		const message = this.buildMessage<SAWDoSpinRequest, SAWDoSpinResponse>(user_ext_id, ClassId.SAW_DO_SPIN_REQUEST, {
			saw_template_id,
			request_id,
		});

		const spinAttemptResponse = await this.send<SAWDoSpinResponse>(message, ClassId.SAW_DO_SPIN_RESPONSE);

		// to simulate fail
		// response.errCode = SAWSpinErrorCode.SAW_NO_SPINS;

		const status: string =
			{
				[SAWSpinErrorCode.SAW_OK]: 'OK',
				[SAWSpinErrorCode.SAW_NO_SPINS]: 'NO SPINS AVAILABLE',
				[SAWSpinErrorCode.SAW_PRIZE_POOL_EMPTY]: 'PRIZE POOL IS EMPTY',
				[SAWSpinErrorCode.SAW_NOT_ENOUGH_POINTS]: 'NOT ENOUGH POINTS',
				[SAWSpinErrorCode.SAW_FAILED_MAX_SPINS_REACHED]: 'MAX SPIN ATTEMPTS REACHED',
				[SAWSpinErrorCode.SAW_TEMPLATE_NOT_ACTIVE]: "MINIGAME IS NOT IN ACTIVE PERIOD",
				[SAWSpinErrorCode.SAW_NOT_IN_SEGMENT]: "USER IS NOT IN SEGMENT",
				[SAWSpinErrorCode.USER_NOT_IN_SEGMENT]: "USER IS NOT IN SEGMENT",
				[SAWSpinErrorCode.SAW_NO_BALANCE_GEMS]: "NOT ENOUGH GEMS",
				[SAWSpinErrorCode.SAW_NO_BALANCE_DIAMONDS]: "NOT ENOUGH DIAMONDS",
			}[spinAttemptResponse.errCode] || 'OTHER';

		await this.coreReportCustomEvent(user_ext_id, 'minigame_attempt', {
			saw_template_id,
			status,
			round_id,
		});

		return { ...spinAttemptResponse, request_id };
	}


	public async doAcknowledgeBatchRequest(user_ext_id: string, request_ids: string[]): Promise<SAWDoAcknowledgeBatchResponse> {
		const message = this.buildMessage<SAWDoAcknowledgeBatchRequest, SAWDoAcknowledgeBatchResponse>(
			user_ext_id,
			ClassId.SAW_AKNOWLEDGE_BATCH_REQUEST,
			{
				request_ids,
			},
		);

		return await this.send<SAWDoAcknowledgeBatchResponse>(message, ClassId.SAW_AKNOWLEDGE_BATCH_RESPONSE);
	}

	public async sawSpinBatchRequest(user_ext_id: string, saw_template_id: number, spins_count: number): Promise<SAWDoSpinBatchResponse> {

		const spins = [];
		for (let i = 0; i < spins_count; i++) {
			const request_id = IntUtils.uuid();
			spins.push({ request_id, saw_template_id })
		}

		const message = this.buildMessage<SAWDoSpinBatchRequest, SAWDoSpinBatchResponse>(user_ext_id, ClassId.SAW_DO_SPIN_BATCH_REQUEST, { spins });
		const spinAttemptResponse = await this.send<SAWDoSpinBatchResponse>(message, ClassId.SAW_DO_SPIN_BATCH_RESPONSE);

		// If one response is 'OK' we consider that whole result is 'OK'
		const result = spinAttemptResponse.results.find((res) => res.errCode === 0);

		let status = 'OK';
		if (!result) {
			status = 'BATCH FAIL';
		}

		await this.coreReportCustomEvent(user_ext_id, 'minigame_attempt', {
			saw_template_id,
			status,
			spins_count,
		});

		return { ...spinAttemptResponse };
	}

	public async getSawWinningHistory(user_ext_id: string, limit: number = 20, offset: number = 0, saw_template_id: number): Promise<SAWWinningHistoryResponse> {
		const message = this.buildMessage<SAWWinningHistoryRequest, SAWWinningHistoryResponse>(user_ext_id, ClassId.GET_SAW_HISTORY_REQUEST, {
			limit, offset, saw_template_id
		})

		return await this.send<SAWWinningHistoryResponse>(message, ClassId.GET_SAW_HISTORY_RESPONSE);
	}

	public async getSawWinningHistoryT(user_ext_id: string, limit?: number, offset?: number, saw_template_id?: number): Promise<SAWPrizesHistory[]> {
		if (IntUtils.isNotNull(limit) && IntUtils.isNotNull(offset) && limit > 50) {
			limit = 50;
		}
		return SAWHistoryTransform((await this.getSawWinningHistory(user_ext_id, limit, offset, saw_template_id)).prizes ?? []);
	}

	public async missionOptIn(user_ext_id: string, mission_id: number) {
		if (!mission_id) {
			throw new Error('Missing mission id');
		}
		const message = this.buildMessage<AchievementOptinRequest, AchievementOptinResponse>(
			user_ext_id,
			ClassId.MISSION_OPTIN_REQUEST,
			{
				achievementId: mission_id,
			},
		);

		const res = await this.send<AchievementOptinResponse>(message, ClassId.MISSION_OPTIN_RESPONSE);

		return res;
	}

	public async missionClaimPrize(user_ext_id: string, mission_id: number, ach_completed_id: number) {
		if (!mission_id) {
			throw new Error('Missing mission id');
		}

		const message = this.buildMessage<AchClaimPrizeRequest, AchClaimPrizeResponse>(
			user_ext_id,
			ClassId.ACHIEVEMENT_CLAIM_PRIZE_REQUEST,
			{
				ach_id: mission_id,
				ach_completed_id: ach_completed_id,
			},
		);

		const res = await this.send<AchClaimPrizeResponse>(message, ClassId.ACHIEVEMENT_CLAIM_PRIZE_RESPONSE);

		return res;
	}

	public async registerInTournament(user_ext_id: string, tournamentInstanceId: number) {
		if (!tournamentInstanceId) {
			throw new Error('Missing tournament instance id');
		}
		const message = this.buildMessage<TournamentRegisterRequest, TournamentRegisterResponse>(
			user_ext_id,
			ClassId.TOURNAMENT_REGISTER_REQUEST,
			{
				tournamentInstanceId,
			},
		);

		const res = await this.send<TournamentRegisterResponse>(message, ClassId.TOURNAMENT_REGISTER_RESPONSE);

		return res;
	}

	public async buyStoreItem(user_ext_id: string, itemId: number) {
		if (!itemId) {
			throw new Error('Missing store item id');
		}
		const message = this.buildMessage<BuyStoreItemRequest, BuyStoreItemResponse>(user_ext_id, ClassId.BUY_SHOP_ITEM_REQUEST, {
			itemId,
		});

		const res = await this.send<BuyStoreItemResponse>(message, ClassId.BUY_SHOP_ITEM_RESPONSE);

		return res;
	}

	public async inboxGetMessages(
		user_ext_id: string,
		limit: number = 10,
		offset: number = 0,
	): Promise<GetInboxMessagesResponse> {
		const message = this.buildMessage<GetInboxMessagesRequest, GetInboxMessagesResponse>(
			user_ext_id,
			ClassId.GET_INBOX_MESSAGES_REQUEST,
			{
				limit,
				offset,
			},
		);

		return await this.send<GetInboxMessagesResponse>(message, ClassId.GET_INBOX_MESSAGES_RESPONSE);
	}

	public async storeGetItems(user_ext_id: string, force_language?: string): Promise<GetStoreItemsResponse> {
		const message = this.buildMessage<any, GetStoreItemsResponse>(user_ext_id, ClassId.GET_SHOP_ITEMS_REQUEST);
		return await this.send<GetStoreItemsResponse>(message, ClassId.GET_SHOP_ITEMS_RESPONSE, force_language);
	}

	public async storeGetItemsT(user_ext_id: string): Promise<TStoreItem[]> {
		return StoreItemTransform((await this.storeGetItems(user_ext_id)).items ?? []);
	}

	public async storeGetCategories(user_ext_id: string, force_language?: string): Promise<GetCategoriesStoreResponse> {
		const message = this.buildMessage<any, GetCategoriesStoreResponse>(user_ext_id, ClassId.GET_SHOP_CATEGORIES_REQUEST);
		return await this.send<GetCategoriesStoreResponse>(message, ClassId.GET_SHOP_CATEGORIES_RESPONSE, force_language);
	}

	public async storeGetCategoriesT(user_ext_id: string): Promise<TStoreCategory[]> {
		return StoreCategoryTransform((await this.storeGetCategories(user_ext_id)).categories ?? []);
	}

	public async storeGetPurchasedItems(
		user_ext_id: string,
		limit: number = 20,
		offset: number = 0,
	): Promise<GetStoreHistoryResponse> {
		const message = this.buildMessage<GetStoreHistoryRequest, GetStoreHistoryResponse>(
			user_ext_id,
			ClassId.ACH_SHOP_ITEM_HISTORY_REQUEST,
			{
				limit,
				offset,
			},
		);

		return await this.send<GetStoreHistoryResponse>(message, ClassId.ACH_SHOP_ITEM_HISTORY_RESPONSE);
	}

	public async storeGetPurchasedItemsT(user_ext_id: string, limit?: number, offset?: number): Promise<TStoreItem[]> {
		if (IntUtils.isNotNull(limit) && IntUtils.isNotNull(offset) && limit > 50) {
			limit = 50;
		}
		return StoreItemPurchasedTransform((await this.storeGetPurchasedItems(user_ext_id, limit, offset)).items ?? []);
	}

	public async missionsGetItems(user_ext_id: string, force_language?: string): Promise<GetAchievementMapResponse> {
		const message = this.buildMessage<GetAchievementMapRequest, GetAchievementMapResponse>(
			user_ext_id,
			ClassId.GET_ACHIEVEMENT_MAP_REQUEST,
		);
		const response = await this.send<GetAchievementMapResponse>(
			message,
			ClassId.GET_ACHIEVEMENT_MAP_RESPONSE,
			force_language,
		);
		// we need to clone response to avoid changing original object,for cases when its called together with badgesGetItems (e.g. in Promise.all)
		const responseClone = { ...response };

		if (responseClone.achievements) {
			responseClone.achievements = responseClone.achievements.filter((a) => a.ach_type_id === AchievementType.Mission);
		}
		return responseClone;
	}

	public async missionsGetItemsT(user_ext_id: string): Promise<TMissionOrBadge[]> {
		return UserAchievementTransform((await this.missionsGetItems(user_ext_id)).achievements ?? []);
	}

	public async getUserGamificationInfo(user_ext_id: string): Promise<GetAchievementsUserInfoResponse> {
		const message = this.buildMessage<GetAchievementMapRequest, GetAchievementsUserInfoResponse>(
			user_ext_id,
			ClassId.GET_ACHIEVEMENT_USER_REQUEST,
		);

		return await this.send<GetAchievementsUserInfoResponse>(message, ClassId.GET_ACHIEVEMENT_USER_RESPONSE);
	}

	public async getUserGamificationInfoT(user_ext_id: string): Promise<UserLevelExtraCountersT> {
		const response = await this.getUserGamificationInfo(user_ext_id);

		return {
			level_counter_1: response.level_counter_1,
			level_counter_2: response.level_counter_2,
		};
	}

	public async achGetCategories(user_ext_id: string, force_language?: string): Promise<GetAchCategoriesResponse> {
		const message = this.buildMessage<any, GetAchCategoriesResponse>(user_ext_id, ClassId.GET_ACH_CATEGORIES_REQUEST);
		return await this.send<GetAchCategoriesResponse>(message, ClassId.GET_ACH_CATEGORIES_RESPONSE, force_language);
	}

	public async achGetCategoriesT(user_ext_id: string): Promise<TAchCategory[]> {
		return AchCategoryTransform((await this.achGetCategories(user_ext_id)).categories ?? []);
	}

	public async badgetsGetItems(user_ext_id: string, force_language?: string): Promise<GetAchievementMapResponse> {
		const message = this.buildMessage<GetAchievementMapRequest, GetAchievementMapResponse>(
			user_ext_id,
			ClassId.GET_ACHIEVEMENT_MAP_REQUEST,
		);
		const response = await this.send<GetAchievementMapResponse>(
			message,
			ClassId.GET_ACHIEVEMENT_MAP_RESPONSE,
			force_language,
		);
		// we need to clone response to avoid changing original object,for cases when its called together with missionsGetItems (e.g. in Promise.all)
		const responseClone = { ...response };

		if (responseClone.achievements) {
			responseClone.achievements = responseClone.achievements.filter((a) => a.ach_type_id === AchievementType.Badge);
			responseClone.achievements = enrichUserAchievementsWithBadgeState(responseClone.achievements);
		}
		return responseClone;
	}

	public async bonusesGetItems(user_ext_id: string, force_language?: string): Promise<GetBonusesResponse> {
		const message = this.buildMessage<GetBonusesRequest, GetBonusesResponse>(
			user_ext_id,
			ClassId.GET_BONUSES_REQUEST,
		);
		const response = await this.send<GetBonusesResponse>(
			message,
			ClassId.GET_BONUSES_RESPONSE,
			force_language,
		);

		const responseClone = { ...response };

		return responseClone;
	}
	public async bonusClaimItem(user_ext_id: string, bonus_id: number): Promise<ClaimBonusResponse> {
		const message = this.buildMessage<ClaimBonusRequest, ClaimBonusResponse>(
			user_ext_id,
			ClassId.CLAIM_BONUS_REQUEST,
			{ bonusId: bonus_id }

		);
		const response = await this.send<ClaimBonusResponse>(
			message,
			ClassId.CLAIM_BONUS_RESPONSE,

		);

		const responseClone = { ...response };

		return responseClone;
	}

	public async bonusesGetItemsT(user_ext_id: string): Promise<TBonus[]> {
		return BonusItemsTransform((await this.bonusesGetItems(user_ext_id)).bonuses ?? []);
	}

	public async badgetsGetItemsT(user_ext_id: string): Promise<TMissionOrBadge[]> {
		return UserAchievementTransform((await this.badgetsGetItems(user_ext_id)).achievements ?? []);
	}

	public async tournamentsGetLobby(user_ext_id: string, force_language?: string): Promise<GetTournamentsResponse> {
		const message = this.buildMessage<GetTournamentsRequest, GetTournamentsResponse>(
			user_ext_id,
			ClassId.GET_TOURNAMENT_LOBBY_REQUEST,
		);
		return await this.send<GetTournamentsResponse>(message, ClassId.GET_TOURNAMENT_LOBBY_RESPONSE, force_language);
	}

	public async tournamentsGetLobbyT(user_ext_id: string): Promise<TTournament[]> {
		return TournamentItemsTransform((await this.tournamentsGetLobby(user_ext_id)).tournaments ?? []);
	}

	public async clansGetList(user_ext_id: string, force_language?: string): Promise<GetClanListResponse> {
		const message = this.buildMessage<GetClanListRequest, GetClanListResponse>(
			user_ext_id,
			ClassId.GET_CLAN_LIST_REQUEST,
		);
		return await this.send<GetClanListResponse>(message, ClassId.GET_CLAN_LIST_RESPONSE, force_language);
	}

	public async clansGetListT(user_ext_id: string): Promise<TClans> {
		const response = await this.clansGetList(user_ext_id);
		return {
			clans: response.clans,
			user_clan_id: response.user_clan_id,
			cooldown_until: response.cooldown_until,
			join_date: response.join_date ?? null,
		};
	}

	public async clansGetInfo(user_ext_id: string, clanId: number, force_language?: string): Promise<GetClanInfoResponse> {
		const message = this.buildMessage<GetClanInfoRequest, GetClanInfoResponse>(
			user_ext_id,
			ClassId.GET_CLAN_INFO_REQUEST,
			{ clan_id: clanId },
		);
		return await this.send<GetClanInfoResponse>(message, ClassId.GET_CLAN_INFO_RESPONSE, force_language);
	}

	public async clansGetInfoT(user_ext_id: string, clanId: number, force_language?: string): Promise<TClanInfo> {
		const response = await this.clansGetInfo(user_ext_id, clanId, force_language);
		const c = response.clanInfo;
		return {
			clan_id: c.clan_id,
			public_meta: c.public_meta,
			member_count: c.member_count,
			capacity_limit: c.capacity_limit,
			entry_fee_currency_type_id: c.entry_fee_currency_type_id,
			entry_fee_amount: c.entry_fee_amount,
			rating_position: c.rating_position,
			rating_score: c.rating_score,
			cooldown_until: c.cooldown_until ?? null,
			members: (c.members || []).map((m) => ({
				user_id: m.user_id,
				public_username: m.public_username,
				avatar_id: m.avatar_id,
				avatar_real_id: m.avatar_real_id,
				avatar_url: CoreUtils.avatarUrl(m.avatar_id, this.avatarDomain),
				position: m.position,
				contribution_score: m.contribution_score,
				is_me: m.is_me,
				clean_ext_user_id: m.clean_ext_user_id,
			})),
		};
	}

	public async clanJoin(user_ext_id: string, clanId: number, joinSourceId: number = 0): Promise<TClanJoinResult> {
		const message = this.buildMessage<JoinClanRequest, JoinClanResponse>(
			user_ext_id,
			ClassId.JOIN_CLAN_REQUEST,
			{ clan_id: clanId, join_source_id: joinSourceId },
		);
		const response = await this.send<JoinClanResponse>(message, ClassId.JOIN_CLAN_RESPONSE);
		return { errCode: response.errCode ?? 0, errMsg: response.errMsg ?? '' };
	}

	public async tournamentsGetInfo(
		user_ext_id: string,
		tournamentInstanceId: number,
		force_language?: string,
	): Promise<GetTournamentInfoResponse> {
		const message = this.buildMessage<GetTournamentInfoRequest, GetTournamentInfoResponse>(
			user_ext_id,
			ClassId.GET_TOURNAMENT_INFO_REQUEST,
			{
				tournamentInstanceId,
			},
		);
		const response = await this.send<GetTournamentInfoResponse>(
			message,
			ClassId.GET_TOURNAMENT_INFO_RESPONSE,
			force_language,
		);

		if (response.userPosition?.avatar_id) {
			response.userPosition.avatar_url = CoreUtils.avatarUrl(response.userPosition.avatar_id, this.avatarDomain);
		}

		if (response.tournamentInfo?.players?.length) {
			response.tournamentInfo.players.forEach((p) => {
				p.avatar_url = CoreUtils.avatarUrl(p.avatar_id, this.avatarDomain);
			});
		}

		return response;
	}

	public async tournamentsGetInfoT(user_ext_id: string, tournamentInstanceId: number): Promise<TTournamentDetailed> {
		if (!tournamentInstanceId) {
			throw new Error('Missing tournament instance id');
		}
		const response = await this.tournamentsGetInfo(user_ext_id, tournamentInstanceId);
		return tournamentInfoItemTransform(response);
	}

	public async clanTournamentGetPlayers(
		user_ext_id: string,
		tournament_instance_id: number,
		clan_id: number,
		force_language?: string,
	): Promise<TClanTournamentPlayers> {
		const message = this.buildMessage<GetClanTournamentPlayersRequest, GetClanTournamentPlayersResponse>(
			user_ext_id,
			ClassId.GET_CLAN_TOURNAMENT_PLAYERS_REQUEST,
			{ tournament_instance_id, clan_id, force_language },
		);
		const response = await this.send<GetClanTournamentPlayersResponse>(
			message,
			ClassId.GET_CLAN_TOURNAMENT_PLAYERS_RESPONSE,
			force_language,
		);
		if (response.players?.length) {
			response.players.forEach((p) => {
				p.avatar_url = CoreUtils.avatarUrl(p.avatar_id, this.avatarDomain);
			});
		}
		return clanTournamentPlayersTransform(response);
	}

	public async leaderboardGet(
		user_ext_id: string,
		period_type_id?: LeaderBoardPeriodType,
		prevPeriod: boolean | number = false,
		force_language?: string,
	): Promise<LeaderBoardDetails> {
		// boolean keeps back-compat (false → current, true → previous);
		// a number selects an arbitrary snapshot offset (1 = previous, 2 = the one before, …).
		const snapshot_offset = typeof prevPeriod === 'number' ? prevPeriod : prevPeriod ? 1 : 0;
		const message = this.buildMessage<GetLeaderBoardsRequest, GetLeaderBoardsResponse>(
			user_ext_id,
			ClassId.GET_LEADERS_BOARD_REQUEST,
			{
				period_type_id,
				snapshot_offset,
				include_users: true,
			},
		);

		const response = await this.send<GetLeaderBoardsResponse>(message, ClassId.GET_LEADERS_BOARD_RESPONSE, force_language);

		const boardKey = Object.keys(response.map || {}).find((k) => period_type_id === undefined || k === period_type_id?.toString());

		if (boardKey === undefined) {
			return undefined;
		}

		if (response.map[boardKey]?.userPosition?.avatar_id) {
			response.map[boardKey].userPosition.avatar_url = CoreUtils.avatarUrl(
				response.map[boardKey].userPosition.avatar_id,
				this.avatarDomain,
			);
		}

		if (response.map[boardKey]?.positions?.length) {
			response.map[boardKey].positions.forEach((p) => {
				p.avatar_url = CoreUtils.avatarUrl(p.avatar_id, this.avatarDomain);
			});
		}

		return response.map[boardKey];
	}

	public async leaderboardsGetT(
		user_ext_id: string,
		period_type_id: LeaderBoardPeriodType = LeaderBoardPeriodType.DAILY,
		prevPeriod: boolean | number = false,
	): Promise<LeaderBoardDetailsT> {
		return getLeaderBoardTransform(await this.leaderboardGet(user_ext_id, period_type_id, prevPeriod));
	}

	public async leaderboardsGetList(
		user_ext_id: string,
		force_language?: string,
	): Promise<LeaderBoardDetails[]> {
		const message = this.buildMessage<GetLeaderBoardsRequest, GetLeaderBoardsResponse>(
			user_ext_id,
			ClassId.GET_LEADERS_BOARD_REQUEST,
			{
				// No period_type_id → the server returns every configured board.
				// include_users: false → board metadata only (no positions / userPosition).
				snapshot_offset: 0,
				include_users: false,
			},
		);

		const response = await this.send<GetLeaderBoardsResponse>(message, ClassId.GET_LEADERS_BOARD_RESPONSE, force_language);

		// map is keyed by period_type_id; integer-like keys iterate in ascending order.
		return Object.values(response.map || {});
	}

	public async leaderboardsGetListT(user_ext_id: string): Promise<LeaderBoardDetailsT[]> {
		return (await this.leaderboardsGetList(user_ext_id)).map(getLeaderBoardTransform);
	}

	public leaderboardsGetSettings(): LeaderBoardSettingsT {
		// Defaults match the default Smartico UI when the operator has not
		// configured the gamification UI settings: avatars and levels are
		// shown, other players' points are not.
		const settings = this.getGamificationUISettings();

		return {
			hide_avatars: settings?.hide_avatars_leaderboards === true,
			hide_levels: settings?.leaderboard_hide_levels === true,
			// Deliberately asymmetric: points stay hidden unless the operator
			// explicitly opted in by setting the flag to false. This mirrors the
			// default Smartico UI, so a consumer rendering both surfaces agrees
			// with it on an unconfigured label.
			hide_other_points: settings?.leaderboard_hide_other_points !== false,
		};
	}

	private getGamificationUISettings(): Record<string, any> {
		if (!this.tracker) {
			return null;
		}

		const parse = (raw: any): Record<string, any> => {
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

		// Test accounts read the operator's test variant when one is configured;
		// everyone else reads the live settings.
		const isTestAccount = this.tracker.userPublicProps?.core_is_test_account === true;
		const testSettings = isTestAccount ? parse(this.tracker.getLabelSetting(PublicLabelSettings.GAMIFICATION_UI_SETTINGS_TEST_V2)) : null;

		return testSettings || parse(this.tracker.getLabelSetting(PublicLabelSettings.GAMIFICATION_UI_SETTINGS_V2));
	}

	public async levelsGet(user_ext_id: string, force_language?: string): Promise<GetLevelMapResponse> {
		const message = this.buildMessage<any, GetLevelMapResponse>(user_ext_id, ClassId.GET_LEVEL_MAP_REQUEST);
		return await this.send<GetLevelMapResponse>(message, ClassId.GET_LEVEL_MAP_RESPONSE, force_language);
	}

	public async levelsGetT(user_ext_id: string): Promise<TLevel[]> {
		return GetLevelMapResponseTransform(await this.levelsGet(user_ext_id));
	}

	public async getLevelCurrent(user_ext_id: string): Promise<TLevelCurrent> {
		const levels = await this.levelsGetT(user_ext_id);
		const userInfo = await this.getUserGamificationInfo(user_ext_id);
		if (!levels || levels.length === 0) return null;

		// levelsGetT gives the ladder in the order the player climbs it
		let currentLevelIndex = levels.findIndex((level) => level.id === userInfo.current_level);

		if (currentLevelIndex === -1) {
			const userPointsEver = userInfo.points_ever ?? 0;
			currentLevelIndex = levels.findIndex((level, index) => {
				const nextLevel = levels[index + 1];
				return userPointsEver >= level.required_points && (!nextLevel || userPointsEver < nextLevel.required_points);
			});
			if (currentLevelIndex === -1) {
				currentLevelIndex = levels.length - 1;
			}
		}

		const currentLevel = levels[currentLevelIndex];
		const nextLevel = levels[currentLevelIndex + 1];
		return { ...currentLevel, progress: nextLevel ? this.levelProgress(currentLevel, nextLevel, userInfo) : 100 };
	}

	// The widget's progress (ach Calculations.calculateLevelProgress). On a counter label (GAMIFICATION_LEVELS_LOGIC2)
	// points and the two counters share the bar equally, each part counted only when the next level raises it.
	private levelProgress(from: TLevel, to: TLevel, user: GetAchievementsUserInfoResponse): number {
		const counters = String(this.tracker?.getLabelSetting(PublicLabelSettings.GAMIFICATION_LEVELS_LOGIC2)) === 'true';
		const need = (l: TLevel) => [l.required_points, l.required_level_counter_1, l.required_level_counter_2];
		const have = [user.points_ever, user.level_counter_1, user.level_counter_2];
		const a = need(from);
		const b = need(to);
		const parts = (counters ? [0, 1, 2] : [0]).filter((i) => (b[i] || 0) - (a[i] || 0) > 0);
		const share = 100 / parts.length;
		let sum = 0;
		for (const i of parts) {
			const part = (((have[i] || 0) - (a[i] || 0)) * share) / (b[i] - (a[i] || 0));
			sum += Math.min(Math.max(counters ? Math.round(part) : part, 0), share);
		}
		return Math.floor(sum);
	}

	public async customSectionsGet(user_ext_id: string, force_language?: string): Promise<GetCustomSectionsResponse> {
		const message = this.buildMessage<GetCustomSectionsRequest, GetCustomSectionsResponse>(
			user_ext_id,
			ClassId.GET_CUSTOM_SECTIONS_REQUEST,
		);
		return await this.send<GetCustomSectionsResponse>(message, ClassId.GET_CUSTOM_SECTIONS_RESPONSE, force_language);
	}

	public async customSectionsGetT(user_ext_id: string): Promise<TUICustomSection[]> {
		return UICustomSectionTransform(await this.customSectionsGet(user_ext_id));
	}

	public async getTranslationsT(
		user_ext_id: string,
		lang_code: string,
		areas: TranslationArea[],
		cacheSec: number = 60,
	): Promise<GetTranslationsResponse> {
		return await this.coreGetTranslations(user_ext_id, lang_code, areas, 30);
	}

	public async getInboxMessages(
		user_ext_id: string,
		limit: number = 20,
		offset: number = 0,
		starred_only: boolean,
		category_id?: InboxCategories,
		read_status?: InboxReadStatus,
	): Promise<GetInboxMessagesResponse> {
		const message = this.buildMessage<GetInboxMessagesRequest, GetInboxMessagesResponse>(
			user_ext_id,
			ClassId.GET_INBOX_MESSAGES_REQUEST,
			{
				limit,
				offset,
				starred_only,
				category_id,
				read_status,
			},
		);
		return await this.send<GetInboxMessagesResponse>(message, ClassId.GET_INBOX_MESSAGES_RESPONSE);
	}

	public async getInboxMessagesT(
		user_ext_id: string,
		from: number = 0,
		to: number = 20,
		favoriteOnly: boolean = false,
		categoryId?: InboxCategories,
		read_status?: InboxReadStatus,
	): Promise<TInboxMessage[]> {
		const limit = to - from > 20 ? 20 : to - from;
		const offset = from;

		return InboxMessagesTransform((await this.getInboxMessages(user_ext_id, limit, offset, favoriteOnly, categoryId, read_status)).log ?? []);
	}

	public async getInboxUnreadCountT(
		user_ext_id: string,
	): Promise<number> {
		const limit = 1;
		const offset = 0;

		return (await this.getInboxMessages(user_ext_id, limit, offset, false, null)).unread_count;
	}

	public async getInboxMessageBody(messageGuid: string): Promise<InboxMessageBody> {
		const getMessageBody = async (messageGuid: string): Promise<InboxMessageBody> => {
			const inboxCdnUrl = this.tracker.getLabelSetting(PublicLabelSettings.INBOX_PUBLIC_CDN);

			try {
				const url = applyDomainRemap(`${inboxCdnUrl}${messageGuid}.json`);

				const response = await fetch(url, {
					method: 'GET',
					headers: {
						'Accept': 'application/json',
						'Content-Type': 'application/json',
						'Access-Control-Allow-Origin': '*',
					},
				});
				const data = await response.json();
				return applyDomainRemap(data || {});
			} catch (error) {
				this.logger.error('Error fetching inbox message body:', error);
				return null;
			}
		};

		return await getMessageBody(messageGuid);
	}

	public async getInboxMessageBodyT(messageGuid: string): Promise<TInboxMessageBody> {
		const message = await this.getInboxMessageBody(messageGuid);
		return InboxMessageBodyTransform(message);
	}

	public async markInboxMessageRead(user_ext_id: string, messageGuid: string): Promise<MarkInboxMessageReadResponse> {
		const message = this.buildMessage<MarkInboxMessageReadRequest, MarkInboxMessageReadResponse>(
			user_ext_id,
			ClassId.MARK_INBOX_READ_REQUEST,
			{
				engagement_uid: messageGuid,
			},
		);

		return await this.send<MarkInboxMessageReadResponse>(message, ClassId.MARK_INBOX_READ_RESPONSE);
	}

	public async markAllInboxMessageRead(user_ext_id: string): Promise<MarkInboxMessageReadResponse> {
		const message = this.buildMessage<MarkInboxMessageReadRequest, MarkInboxMessageReadResponse>(
			user_ext_id,
			ClassId.MARK_INBOX_READ_REQUEST,
			{
				all_read: true,
			},
		);

		return await this.send<MarkInboxMessageReadResponse>(message, ClassId.MARK_INBOX_READ_RESPONSE);
	}

	public async markUnmarkInboxMessageAsFavorite(
		user_ext_id: string,
		messageGuid: string,
		mark: boolean,
	): Promise<MarkInboxMessageStarredResponse> {
		const message = this.buildMessage<MarkInboxMessageStarredRequest, MarkInboxMessageStarredResponse>(
			user_ext_id,
			ClassId.MARK_INBOX_STARRED_REQUEST,
			{
				engagement_uid: messageGuid,
				is_starred: mark,
			},
		);

		return await this.send<MarkInboxMessageStarredResponse>(message, ClassId.MARK_INBOX_STARRED_RESPONSE);
	}

	public async deleteInboxMessage(user_ext_id: string, messageGuid: string): Promise<MarkInboxMessageDeletedResponse> {
		const message = this.buildMessage<MarkInboxMessageDeletedRequest, MarkInboxMessageDeletedResponse>(
			user_ext_id,
			ClassId.MARK_INBOX_DELETED_REQUEST,
			{
				engagement_uid: messageGuid,
			},
		);

		return await this.send<MarkInboxMessageDeletedResponse>(message, ClassId.MARK_INBOX_DELETED_RESPONSE);
	}

	public async deleteAllInboxMessages(user_ext_id: string): Promise<MarkInboxMessageDeletedResponse> {
		const message = this.buildMessage<MarkInboxMessageDeletedRequest, MarkInboxMessageDeletedResponse>(
			user_ext_id,
			ClassId.MARK_INBOX_DELETED_REQUEST,
			{
				all_deleted: true,
			},
		);

		return await this.send<MarkInboxMessageDeletedResponse>(message, ClassId.MARK_INBOX_DELETED_RESPONSE);
	}

	private buildGamesApiParams(): Record<string, string> {
		const params: Record<string, string> = Object.assign({}, this.baseRgApiParams, {
			ext_user_id: this.tracker.userPublicProps?.user_id,
			smartico_ext_user_id: this.tracker.getExtUserId(),
			lang: this.tracker.userPublicProps?.core_user_language,
		});

		const user_hash = this.tracker.getHash?.();
		if (user_hash) {
			params.user_hash = user_hash;
		}

		return params;
	}

	private async sendGamesApi<T>({ method, params, usePost = false }: { method: string, params: Record<string, any>, usePost?: boolean }): Promise<GamesApiResponse<T>> {

		if (!this.tracker) {
			throw new Error(`MatchX and Quiz APIs are not available in the visitor mode`);
		}

		const baseParams = this.buildGamesApiParams();
		const queryString = Object.entries(baseParams).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
		let url = `${applyDomainRemap(GAMES_API_URL)}/${method}?${queryString}`;

		let fetchOptions: RequestInit = {
			method: 'GET',
			headers: { 'Accept': 'application/json' },
		};

		if (usePost && params) {
			fetchOptions = {
				method: 'POST',
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(params),
			};
		} else if (params) {
			const extraQuery = Object.entries(params)
				.filter(([, v]) => v !== null && v !== undefined)
				.map(([k, v]) => `${k}=${encodeURIComponent(typeof v === 'object' ? JSON.stringify(v) : v)}`)
				.join('&');
			url += `&${extraQuery}`;
		}

		try {
			const response = await fetch(url, fetchOptions);

			const data = await response.json();
			return SmarticoAPI.replaceSmrDomainsWithCloudfront<GamesApiResponse<T>>(data);
		} catch (e) {
			this.logger.error(`Failed to call games API: ${method}`, { url, error: e.message });
			throw new Error(`Failed to call games API: ${method}. ${e.message}`);
		}
	}

	private async sendAvatarApi<T>({ method, body }: { method: string, body: Record<string, any> }): Promise<T> {
		if (!this.tracker) {
			throw new Error(`Avatar APIs are not available in the visitor mode`);
		}

		const url = `${applyDomainRemap(this.avatarOriginDomain)}/${method}`;

		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(body),
			});

			const data = await response.json();
			return SmarticoAPI.replaceSmrDomainsWithCloudfront<T>(data);
		} catch (e) {
			this.logger.error(`Failed to call avatar API: ${method}`, { url, error: e.message });
			throw new Error(`Failed to call avatar API: ${method}. ${e.message}`);
		}
	}

	public async gpGetActiveRounds(saw_template_id: number): Promise<GamesApiResponse<GamePickRound[]>> {
		const params = {
			ext_game_id: saw_template_id,
		};

		return this.sendGamesApi<GamePickRound[]>({ method: 'active-rounds', params });
	}

	public async gpGetActiveRound(saw_template_id: number, round_id?: number): Promise<GamesApiResponse<GamePickRound>> {
		const params = {
			ext_game_id: saw_template_id,
			round_id: round_id,
		};	
		
		return this.sendGamesApi<GamePickRound>({ method: 'active-round', params });
	}

	public async gpGetGamesHistory(saw_template_id: number): Promise<GamesApiResponse<GamePickRound[]>> {
		const params = {
			ext_game_id: saw_template_id,
		};

		return this.sendGamesApi<GamePickRound[]>({ method: 'games-history', params });
	}

	public async gpGetGameBoard(saw_template_id: number, round_id: number): Promise<GamesApiResponse<GamePickRoundBoard>> {
		const params = {
			ext_game_id: saw_template_id,
			round_id: round_id,
		};

		return this.sendGamesApi<GamePickRoundBoard>({ method: 'game-board', params });
	}

	public async gpSubmitSelection(saw_template_id: number, round: any, isQuiz: boolean): Promise<GamesApiResponse<GamePickRound>> {
		const method = isQuiz ? 'submit-selection-quiz' : 'submit-selection';
		const params = {
			ext_game_id: saw_template_id,
			round: round,
		};

		return this.sendGamesApi<GamePickRound>({ method, params, usePost: true });
	}

	public async gpGetUserInfo(saw_template_id: number): Promise<GamesApiResponse<GamePickUserInfo>> {
		const params = {
			ext_game_id: saw_template_id,
		};

		return this.sendGamesApi<GamePickUserInfo>({ method: 'user-info', params });
	}

	public async gpGetGameInfo(saw_template_id: number): Promise<GamesApiResponse<GamePickGameInfo>> {
		const params = {
			ext_game_id: saw_template_id,
		};

		return this.sendGamesApi<GamePickGameInfo>({ method: 'game-info', params });
	}

	public async gpGetTranslations(saw_template_id: number): Promise<GamesApiResponse<any>> {
		const params = {
			ext_game_id: saw_template_id,
		};

		return this.sendGamesApi<any>({ method: 'translations', params });
	}

	public async gpGetRoundInfoForUser(saw_template_id: number, round_id: number, int_user_id: number): Promise<GamesApiResponse<GamePickRound>> {
		const params = {
			ext_game_id: saw_template_id,
			round_id: round_id,
			int_user_id: int_user_id,
		};

		return this.sendGamesApi<GamePickRound>({ method: 'game-round-info-for-user', params });
	}

	public async avatarsGetList(user_ext_id: string): Promise<GetAvatarsListResponse> {
		const message = this.buildMessage<any, GetAvatarsListResponse>(user_ext_id, ClassId.GET_AVATARS_LIST_REQUEST);
		return await this.send<GetAvatarsListResponse>(message, ClassId.GET_AVATARS_LIST_RESPONSE);
	}

	public async avatarsGetCustomized(user_ext_id: string): Promise<GetAvatarsCustomizedResponse> {
		const message = this.buildMessage<any, GetAvatarsCustomizedResponse>(user_ext_id, ClassId.GET_AVATARS_CUSTOMIZED_REQUEST);
		return await this.send<GetAvatarsCustomizedResponse>(message, ClassId.GET_AVATARS_CUSTOMIZED_RESPONSE);
	}

	public async avatarsGetPrompts(user_ext_id: string): Promise<GetAvatarPromptsResponse> {
		const message = this.buildMessage<any, GetAvatarPromptsResponse>(user_ext_id, ClassId.GET_AVATAR_PROMPTS_REQUEST);
		return await this.send<GetAvatarPromptsResponse>(message, ClassId.GET_AVATAR_PROMPTS_RESPONSE);
	}

	public async avatarSetAvatar(user_ext_id: string, avatar_id: string, avatar_real_id: number): Promise<SetAvatarResponse> {
		const message = this.buildMessage<SetAvatarRequest, SetAvatarResponse>(user_ext_id, ClassId.CLIENT_SET_AVATAR_REQUEST, {
			avatar_id,
			avatar_real_id,
		});
		return await this.send<SetAvatarResponse>(message, ClassId.CLIENT_SET_AVATAR_RESPONSE);
	}

	public async avatarsCustomize(params: {
		user_id: number;
		prompt_id: number;
		avatar_url: string;
		avatar_real_id: number;
	}): Promise<AvatarCustomizeResponse> {
		return this.sendAvatarApi<AvatarCustomizeResponse>({
			method: 'avatar-customize',
			body: {
				// The server resolves label_id from label_api_key.
				label_api_key: this.label_api_key,
				user_id: params.user_id,
				user_ext_id: this.tracker?.getExtUserId(),
				brand_key: this.brand_api_key || this.tracker?.params?.brand_key,
				prompt_id: params.prompt_id,
				avatar_url: reverseDomainRemap(params.avatar_url),
				avatar_real_id: params.avatar_real_id,
			},
		});
	}

	public async avatarsGetListT(user_ext_id: string): Promise<TAvatarDefinition[]> {
		return avatarDefinitionTransform((await this.avatarsGetList(user_ext_id)).avatars ?? [], this.avatarDomain);
	}

	public async avatarsGetCustomizedT(user_ext_id: string): Promise<TAvatarCustomized[]> {
		return avatarCustomizedTransform((await this.avatarsGetCustomized(user_ext_id)).avatars ?? [], this.avatarDomain);
	}

	public async avatarsGetPromptsT(user_ext_id: string): Promise<TAvatarPrompt[]> {
		return avatarPromptTransform((await this.avatarsGetPrompts(user_ext_id)).prompts ?? [], this.avatarDomain);
	}

	public getWSCalls(): WSAPI {
		return new WSAPI(this);
	}

	private chatClient: ChatClient;

	/**
	 * The chat of this page (see WSAPIChat). Visitor mode has no tracker, so it has no chat: every chat method
	 * then answers CHAT_DISABLED.
	 */
	public chat(): ChatClient {
		if (!this.chatClient) {
			const t = this.tracker;
			this.chatClient = new ChatClient(
				() =>
					t
						? {
								// the chat host of the tracker's build (a domain ad blockers do not block, as its socket), then
								// the env's; domains_remap 'chat_api' moves it to the operator's domain. The setting has a value
								// only where a local dev build of the tracker stands in for it (window._smartico_chat_dev).
								// The env from the tracker's full key: this.label_api_key is cut to 36 characters, without the env
								api_url: applyDomainRemap(
									t.getLabelSetting(PublicLabelSettings.CHAT_API_URL) ||
										t.chat_api_url ||
										CHAT_API_URL.replace('{ENV_ID}', SmarticoAPI.getEnvDnsSuffix(t.label_api_key)),
								),
								enabled:
									CHAT_BETA_ENV_IDS.indexOf(SmarticoAPI.getEnvId(t.label_api_key)) !== -1 &&
									String(t.getLabelSetting(PublicLabelSettings.CHAT_ENABLED)) === 'true',
								label_key: this.label_api_key,
								brand_key: this.brand_api_key || t.params?.brand_key,
								user_ext_id: t.getExtUserId(),
								user_hash: t.getHash?.(),
								lang: t.userPublicProps?.core_user_language,
							}
						: null,
				this.logger,
			);
		}
		return this.chatClient;
	}

	/**
	 * Ends the chat of this instance at once (the stream, its timers, its subscriptions). The tracker calls it before
	 * it drops the API in `_smartico.clear()`, or a new `init()` would open a second stream in the same tab.
	 *
	 * @hidden
	 */
	public chatDispose(): void {
		if (this.chatClient) this.chatClient.dispose();
		this.chatClient = undefined;
	}

	/**
	 * The player was identified again or logged out. A page that never used chat builds no client for it (every label
	 * would get one on every identify); a logout still clears the private messages an earlier page kept.
	 *
	 * @hidden
	 */
	public chatReset(loggedOut: boolean): void {
		if (this.chatClient) this.chatClient.reset(loggedOut);
		else if (loggedOut) new ChatHistory().clear();
	}

	public async getRelatedItemsForGame(user_ext_id: string, related_game_id: string,): Promise<GetRelatedAchTourResponse> {
		const message = this.buildMessage<GetRelatedAchTourRequest, GetRelatedAchTourResponse>(
			user_ext_id,
			ClassId.GET_RELATED_ACH_N_TOURNAMENTS_REQUEST,
			{
				related_game_id: related_game_id
			}
		);

		return await this.send<GetRelatedAchTourResponse>(message, ClassId.GET_RELATED_ACH_N_TOURNAMENTS_RESPONSE);
	}

	public async getRafflesT(user_ext_id: string): Promise<TRaffle[]> {
		return raffleTransform((await this.getRaffles(user_ext_id)).items ?? []);
	}

	public async getRaffles(user_ext_id: string): Promise<GetRafflesResponse> {
		const message = this.buildMessage<GetRafflesRequest, GetRafflesResponse>(user_ext_id, ClassId.RAF_GET_RAFFLES_REQUEST);

		return await this.send<GetRafflesResponse>(message, ClassId.RAF_GET_RAFFLES_RESPONSE);
	}

	public async getRaffleDrawRun(user_ext_id: string, payload: { raffle_id: number; run_id: number; winners_limit?: number; winners_offset?: number }): Promise<GetDrawRunResponse> {
		const message = this.buildMessage<GetDrawRunRequest, GetDrawRunResponse>(
			user_ext_id,
			ClassId.RAF_GET_DRAW_RUN_REQUEST,
			payload,
		);

		return await this.send<GetDrawRunResponse>(message, ClassId.RAF_GET_DRAW_RUN_RESPONSE);
	}

	public async getRaffleDrawRunT(
		user_ext_id: string,
		raffle_id: number,
		run_id: number,
		winners_from: number = 0,
		winners_to: number = 20,
	): Promise<TRaffleDraw> {
		const winners_limit = winners_to - winners_from > 50 ? 50 : winners_to - winners_from;
		const winners_offset = winners_from;

		return drawRunTransform(await this.getRaffleDrawRun(user_ext_id, { raffle_id, run_id, winners_limit, winners_offset }),);
	}

	public async getRaffleDrawRunsHistory(
		user_ext_id: string,
		props: { raffle_id: number; draw_id?: number },
	): Promise<GetRaffleDrawRunsHistoryResponse> {
		const message = this.buildMessage<GetRaffleDrawRunsHistoryRequest, GetRaffleDrawRunsHistoryResponse>(
			user_ext_id,
			ClassId.RAF_GET_DRAW_HISTORY_REQUEST,
			props,
		);

		return await this.send<GetRaffleDrawRunsHistoryResponse>(message, ClassId.RAF_GET_DRAW_HISTORY_RESPONSE);
	}

	public async claimRafflePrize(user_ext_id: string, props: { won_id: number }): Promise<RaffleClaimPrizeResponse> {
		const message = this.buildMessage<RaffleClaimPrizeRequest, RaffleClaimPrizeResponse>(
			user_ext_id,
			ClassId.RAF_CLAIM_PRIZE_REQUEST,
			props,
		);

		return await this.send<RaffleClaimPrizeResponse>(message, ClassId.RAF_CLAIM_PRIZE_RESPONSE);

	}

	public async raffleOptin(user_ext_id: string, props: { raffle_id: number; draw_id: number; raffle_run_id: number }): Promise<RaffleOptinResponse> {
		const message = this.buildMessage<RaffleOptinRequest, RaffleOptinResponse>(
			user_ext_id,
			ClassId.RAF_OPTIN_REQUEST,
			props,
		);

		return await this.send<RaffleOptinResponse>(message, ClassId.RAF_OPTIN_RESPONSE);

	}

	public async getRaffleWonPrizes(
		user_ext_id: string,
		props: { raffle_id: number; offset: number; limit: number },
	): Promise<GetRaffleWonPrizesResponse> {
		const message = this.buildMessage<GetRaffleWonPrizesRequest, GetRaffleWonPrizesResponse>(
			user_ext_id,
			ClassId.RAF_GET_WON_PRIZES_REQUEST,
			props,
		);

		return await this.send<GetRaffleWonPrizesResponse>(message, ClassId.RAF_GET_WON_PRIZES_RESPONSE);
	}

	public async getActivityLog(
		user_ext_id: string,
		startTimeSeconds: number,
		endTimeSeconds: number,
		limit: number,
		offset: number,
		types?: number[],
		src_types?: number[],
		new_format?: boolean,
	): Promise<GetActivityLogResponse> {
		const message = this.buildMessage<GetActivityLogRequest, GetActivityLogResponse>(
			user_ext_id,
			ClassId.GET_POINT_HISTORY_REQUEST,
			{
				startTimeSeconds: Math.floor(startTimeSeconds),
				endTimeSeconds: Math.floor(endTimeSeconds),
				limit,
				offset,
				...(types ? { types } : {}),
				...(src_types ? { src_types } : {}),
				...(new_format ? { new_format } : {}),
			},
		);

		return await this.send<GetActivityLogResponse>(message, ClassId.GET_POINT_HISTORY_RESPONSE);
	}

	public async getActivityLogAvailableTypes(user_ext_id: string): Promise<ActivityLogActivities[]> {
		const now = Math.floor(Date.now() / 1000);
		return (await this.getActivityLog(user_ext_id, now - 60, now, 1, 0, undefined, undefined, true)).availableTypes || [];
	}

	public async getActivityLogT(
		user_ext_id: string,
		startTimeSeconds: number,
		endTimeSeconds: number,
		from: number = 0,
		to: number = 50,
		types?: number[],
		src_types?: number[],
		new_format?: boolean,
	): Promise<TActivityLog[]> {
		const limit = to - from > 50 ? 50 : to - from;
		const offset = from;

		return ActivityLogTransform(
			(await this.getActivityLog(user_ext_id, startTimeSeconds, endTimeSeconds, limit, offset, types, src_types, new_format)).logHistory,
		);
	}
}

export { SmarticoAPI };
export type { MessageSender };
export type { DomainRemapEntry, DomainRemapPurpose } from './Base/DomainRemap';
