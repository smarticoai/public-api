import { ProtocolResponse } from '.././Base/ProtocolResponse';

export interface SAWDoAknowledgeResponse extends ProtocolResponse {
	request_id: string; // guid
}
