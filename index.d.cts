import type { KeyObject } from 'node:crypto';
import { CloudPrintOperations, type PrintPermission } from './lib/generated.cjs';

export type * from './lib/generated.cjs';

export const PRODUCTION_API: 'https://public-api.cloudprint.me';
export const MIRROR_API: 'https://public-api.cloudprint.by';

export type PrintAuthentication =
  | { type: 'clientCredentials'; clientId: string; clientSecret: string; scopes?: readonly PrintPermission[] }
  | { type: 'installation'; installationId: string; permissions?: readonly PrintPermission[] }
  | { type: 'accessToken'; accessToken: string };

export interface AssertionContext {
  audience: string;
  operationId: string;
  signal: AbortSignal;
}

export type DeveloperApplication =
  | { clientId: string; keyId: string; privateKey: string | Buffer | KeyObject }
  | { signAssertion(context: AssertionContext): string | Promise<string> };

export interface CloudPrintClientOptions {
  auth?: PrintAuthentication;
  application?: DeveloperApplication;
  baseUrl?: string | URL;
  assertionBaseUrl?: string | URL;
  partnerAudience?: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
}

export type CloudPrintErrorKind =
  | 'http' | 'network' | 'timeout' | 'cancelled' | 'response' | 'configuration' | 'signing';

export interface CloudPrintErrorMetadata {
  status?: number;
  error?: string;
  code?: string;
  requestId?: string;
  retryAfter?: number;
}

export class CloudPrintError extends Error implements CloudPrintErrorMetadata {
  constructor(kind: CloudPrintErrorKind, message: string, metadata?: CloudPrintErrorMetadata);
  readonly kind: CloudPrintErrorKind;
  readonly status?: number;
  readonly error?: string;
  readonly code?: string;
  readonly requestId?: string;
  readonly retryAfter?: number;
}

export class CloudPrintClient extends CloudPrintOperations {
  constructor(options?: CloudPrintClientOptions);
}
