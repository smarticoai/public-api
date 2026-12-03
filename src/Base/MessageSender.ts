import type { ClassId } from './ClassId';

export type MessageSender = (message: any, publicApuUrl?: string, expectCID?: ClassId) => Promise<any>;
