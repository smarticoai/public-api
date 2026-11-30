import { BonusStatus } from './BonusStatus';
import { BonusTemplateMetaMap } from './BonusTemplateMetaMap';
import { BonusMetaMap } from './BonusMetaMap';
import { TBonus } from '../WSAPI/WSAPITypes';
import { IntUtils } from '../IntUtils';

export interface Bonus {
	id: number;
	redeemable?: boolean;
	createDate?: string;
	updateDate?: string;
	redeemDate?: string;
	engagementUid?: string;
	labelBonusTemplateId?: number;
	sourceProductRefId?: number;
	sourceProductId?: number;
	userId?: number;
	bonusStatusId?: BonusStatus;
	labelBonusTemplateMetaMap?: BonusTemplateMetaMap;
	bonusMetaMap?: BonusMetaMap;
	/** JSON text; `bonus_amount` is the amount this bonus was given with (dynamic bonuses, jackpot wins). */
	activityDetails?: string;
}

// {{amount}} in the template texts shows the amount this bonus was given with
const withAmount = (meta: BonusTemplateMetaMap, activityDetails: string): BonusTemplateMetaMap => {
	if (!meta) {
		return meta;
	}
	const raw = IntUtils.JsonOrText(activityDetails)?.bonus_amount;
	const value = IntUtils.isNotNull(raw) && !isNaN(Number(raw)) ? String(Math.round((Number(raw) + Number.EPSILON) * 100) / 100) : '';
	return {
		...meta,
		description: IntUtils.replaceAll(meta.description, '{{amount}}', value),
		acknowledge: IntUtils.replaceAll(meta.acknowledge, '{{amount}}', value),
	};
};

export const BonusItemsTransform = (items: Bonus[]): TBonus[] => {
	return items
		.filter((r) => r.id >= 1)
		.map((r) => {
			const x: TBonus = {

              bonus_id: r.id,
              is_redeemable: r.redeemable,
              create_date: r.createDate,
              redeem_date: r.redeemDate,
              label_bonus_template_id: r.labelBonusTemplateId,
              bonus_status_id: r.bonusStatusId,
              label_bonus_template_meta_map: withAmount(r.labelBonusTemplateMetaMap, r.activityDetails),
              bonus_meta_map: r.bonusMetaMap
			};

			return x;
		});
};