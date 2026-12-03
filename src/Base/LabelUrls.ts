import { replaceSmrDomains } from './DomainRemap';

/**
 * Leaf module (no import of SmarticoAPI/WSAPI): label-key parsing and public URL builders.
 * `SmarticoAPI`'s static methods delegate here; the `helpers` entry exports these as plain functions
 * so consumers that only need them do not pull the API classes into their bundle.
 */
const PUBLIC_API_URL = 'https://papi{ENV_ID}.smartico.ai/services/public';
const C_SOCKET_PROD = 'wss://api{ENV_ID}.smartico.ai/websocket/services';
const AVATAR_DOMAIN = 'https://img{ENV_ID}.smr.vc';

export const getEnvDnsSuffix = (label_api_key: string): string => {
	let ENV_ID = label_api_key.length === 38 ? label_api_key.substring(37, 38) : '';

	if (ENV_ID === '1' || ENV_ID === '2') {
		ENV_ID = '';
	}
	return ENV_ID;
};

export const replaceSmrDomainsWithCloudfront = <T>(value: string | { [key: string]: any }): T => replaceSmrDomains(value) as T;

export const getEnvId = (label_api_key: string): number => (label_api_key.length === 38 ? parseInt(label_api_key.substring(37, 38), 10) : 2);

export const getCleanLabelApiKey = (label_api_key: string): string => label_api_key.substring(0, 36);

export const getPublicUrl = (label_api_key: string): string => PUBLIC_API_URL.replace('{ENV_ID}', getEnvDnsSuffix(label_api_key));

export const getPublicWsUrl = (label_api_key: string): string => C_SOCKET_PROD.replace('{ENV_ID}', getEnvDnsSuffix(label_api_key));

export const getAvatarOriginUrl = (label_api_key: string): string => AVATAR_DOMAIN.replace('{ENV_ID}', getEnvDnsSuffix(label_api_key));

export const getAvatarUrl = (label_api_key: string): string => replaceSmrDomainsWithCloudfront(getAvatarOriginUrl(label_api_key));
