import { IntUtils } from '../IntUtils';
import { ProtocolResponse } from '../Base/ProtocolResponse';
import { TLevel } from '../WSAPI/WSAPITypes';
import { Level } from './Level';

export interface GetLevelMapResponse extends ProtocolResponse {
	levels: Level[];
}

// An empty counter sorts last. Two empty counters give NaN, which is falsy: the comparison goes on to the next key.
const counter = (v: number) => v ?? Infinity;

export const GetLevelMapResponseTransform = (levels: GetLevelMapResponse): TLevel[] => {
	if (!levels?.levels) return [];

	// The widget's order (ach LevelsSorter): the first level, then points, then counter 1, then counter 2, then the id.
	// On a points-only label the counters are empty, so this is the points order. A copy: the widget passes a frozen array.
	const sorted = [...levels.levels].sort(
		(a, b) =>
			+!!b.is_first_level - +!!a.is_first_level ||
			a.required_points - b.required_points ||
			counter(a.required_level_counter_1) - counter(b.required_level_counter_1) ||
			counter(a.required_level_counter_2) - counter(b.required_level_counter_2) ||
			a.level_id - b.level_id,
	);
	return sorted.map((l, index) => ({
		id: l.level_id,
		name: l.level_public_meta.name,
		description: l.level_public_meta.description,
		image: l.level_public_meta.image_url,
		required_points: l.required_points,
		visibility_points: l.level_public_meta.visibility_points ? parseInt(l.level_public_meta.visibility_points as any) : null,
		required_level_counter_1: l.required_level_counter_1,
		required_level_counter_2: l.required_level_counter_2,
		custom_data: IntUtils.JsonOrText(l.level_public_meta?.custom_data),
		ordinal_position: index + 1,
	}));
};
