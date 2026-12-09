// Generated from contract/openapi.json by npm run generate.

export interface RequestOptions {
  requestId?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type PrintPermission = "agents:read" | "printers:read" | "documents:write" | "print_jobs:write" | "print_jobs:read";

export type ApiClientContext = {
  "account_id": string;
  "account_name": string;
  "client_app_id"?: string | null;
  "client_app_name"?: string | null;
  "application_id"?: string | null;
  "application_name"?: string | null;
  "authorization_mode": "client_credentials" | "app_installation";
  "installation_id": string | null;
  "scopes"?: Array<string>;
  "permissions"?: Array<string>;
} & ({
  "authorization_mode"?: "client_credentials";
  "client_app_id": unknown;
  "client_app_name": unknown;
  "scopes": unknown;
} | {
  "authorization_mode"?: "app_installation";
  "installation_id"?: string;
  "application_id": unknown;
  "application_name": unknown;
  "permissions": unknown;
});

export type UploadedDocument = {
  "document_id": string;
  "original_filename": string;
  "mime_type": string;
  "document_format": "pdf" | "raw";
  "document_raw_language": "tspl" | "zpl" | "cpcl" | "escpos" | null;
  "size_bytes": number;
};

export type CreatePrintJobRequest = {
  "document_id": string;
  "printer_id": string;
  "copies"?: number;
  "intent"?: "document" | "shipping_label" | "product_label" | "invoice" | "packing_slip" | "a4_document" | "receipt";
  "color_mode"?: "default" | "monochrome" | "color";
  "duplex_mode"?: "default" | "simplex" | "duplex_long_edge" | "duplex_short_edge";
  "media_width_mm"?: number | null;
  "media_height_mm"?: number | null;
  "dpi"?: number | null;
  "scale_mode"?: "none" | "fit";
  "orientation"?: "default" | "portrait" | "landscape";
  "offset_x_mm"?: number;
  "offset_y_mm"?: number;
  "margin_top_mm"?: number;
  "margin_right_mm"?: number;
  "margin_bottom_mm"?: number;
  "margin_left_mm"?: number;
};

export type CreatePrintJobFromUrlRequest = {
  "document_url": string;
  "document_filename"?: string | null;
  "document_format"?: "pdf" | "raw" | null;
  "document_raw_language"?: "tspl" | "zpl" | "cpcl" | "escpos" | null;
  "printer_id": string;
  "copies"?: number;
  "intent"?: "document" | "shipping_label" | "product_label" | "invoice" | "packing_slip" | "a4_document" | "receipt";
  "color_mode"?: "default" | "monochrome" | "color";
  "duplex_mode"?: "default" | "simplex" | "duplex_long_edge" | "duplex_short_edge";
  "media_width_mm"?: number | null;
  "media_height_mm"?: number | null;
  "dpi"?: number | null;
  "scale_mode"?: "none" | "fit";
  "orientation"?: "default" | "portrait" | "landscape";
  "offset_x_mm"?: number;
  "offset_y_mm"?: number;
  "margin_top_mm"?: number;
  "margin_right_mm"?: number;
  "margin_bottom_mm"?: number;
  "margin_left_mm"?: number;
};

export type CreatePrintJobFromBase64Request = {
  "document_base64": string;
  "document_filename"?: string | null;
  "document_format"?: "pdf" | "raw" | null;
  "document_raw_language"?: "tspl" | "zpl" | "cpcl" | "escpos" | null;
  "printer_id": string;
  "copies"?: number;
  "intent"?: "document" | "shipping_label" | "product_label" | "invoice" | "packing_slip" | "a4_document" | "receipt";
  "color_mode"?: "default" | "monochrome" | "color";
  "duplex_mode"?: "default" | "simplex" | "duplex_long_edge" | "duplex_short_edge";
  "media_width_mm"?: number | null;
  "media_height_mm"?: number | null;
  "dpi"?: number | null;
  "scale_mode"?: "none" | "fit";
  "orientation"?: "default" | "portrait" | "landscape";
  "offset_x_mm"?: number;
  "offset_y_mm"?: number;
  "margin_top_mm"?: number;
  "margin_right_mm"?: number;
  "margin_bottom_mm"?: number;
  "margin_left_mm"?: number;
};

export type PrintJob = {
  "print_job_id": string;
  "document_id": string;
  "document_mime_type": string;
  "document_format": "pdf" | "raw";
  "document_raw_language": "tspl" | "zpl" | "cpcl" | "escpos" | null;
  "printer_id": string;
  "status": "pending" | "reserved" | "printing" | "printed" | "failed" | "cancelled";
  "copies": number;
  "intent": "document" | "shipping_label" | "product_label" | "invoice" | "packing_slip" | "a4_document" | "receipt";
  "color_mode": "default" | "monochrome" | "color";
  "duplex_mode": "default" | "simplex" | "duplex_long_edge" | "duplex_short_edge";
  "media_width_mm": number | null;
  "media_height_mm": number | null;
  "dpi": number | null;
  "scale_mode": "none" | "fit";
  "orientation": "default" | "portrait" | "landscape";
  "offset_x_mm": number;
  "offset_y_mm": number;
  "margin_top_mm": number;
  "margin_right_mm": number;
  "margin_bottom_mm": number;
  "margin_left_mm": number;
  "created_at": string;
  "reserved_at": string | null;
  "started_at": string | null;
  "completed_at": string | null;
  "failure_reason": string | null;
};

export type PrintJobList = {
  "print_jobs": Array<PrintJob>;
  "next_cursor": string | null;
};

export type PrinterCapabilities = {
  "backend": "cups" | "windows_native" | "simulate";
  "language_profiles": Array<{
    "language": "tspl" | "zpl" | "cpcl" | "escpos";
    "version": string | null;
    "supported_commands": Array<string>;
    "max_bitmap_width_dots": number | null;
    "max_bitmap_height_dots": number | null;
    "compression_modes": Array<string>;
    "codepage": string | null;
  }>;
  "supports_custom_media": boolean;
  "supports_orientation": boolean;
  "supports_copies": boolean;
  "supports_duplex": boolean;
  "supports_color": boolean;
  "supports_scaling": boolean;
  "supports_offsets": boolean;
  "supports_printable_area": boolean;
  "supported_dpi": Array<number>;
  "supported_media_sizes": Array<{
    "width_mm": number;
    "height_mm": number;
  }>;
  "supported_feed_types": Array<string>;
  "darkness_min": number | null;
  "darkness_max": number | null;
  "speed_min": number | null;
  "speed_max": number | null;
};

export type PrinterEndpoint = {
  "system_print_available": boolean;
  "raw_passthrough_available": boolean;
  "configuration_issue": "interactive_output_port" | null;
  "os": string | null;
  "driver_name": string | null;
  "port_name": string | null;
  "print_processor": string | null;
  "data_type": string | null;
  "connection_type": string | null;
  "default_media_profile_id": string | null;
  "default_media_profile": {
    "width_mm": number;
    "height_mm": number;
    "dpi": number;
    "orientation": "default" | "portrait" | "landscape";
    "feed_type": string | null;
    "darkness": number | null;
    "speed": number | null;
  } | null;
};

export type PrinterStatusEvidence = {
  "source": "unknown" | "configured" | "cups_ipp" | "windows_spooler";
  "reasons": Array<"configured_offline" | "door_open" | "error" | "no_toner" | "not_accepting_jobs" | "offline" | "out_of_memory" | "output_bin_full" | "page_punt" | "paper_jam" | "paper_out" | "paper_problem" | "paused" | "pending_deletion" | "server_unknown" | "stopped" | "unavailable" | "user_intervention" | "work_offline">;
  "accepting_jobs"?: boolean | null;
  "queued_jobs"?: number | null;
};

export type Printer = {
  "printer_id": string;
  "agent_id": string;
  "local_identifier": string;
  "name": string;
  "status": "online" | "offline" | "unknown";
  "last_seen_at": string | null;
  "agent_name": string | null;
  "agent_hostname": string | null;
  "agent_status": "online" | "offline" | "revoked" | null;
  "agent_last_seen_at": string | null;
  "capabilities": PrinterCapabilities;
  "endpoint": PrinterEndpoint;
  "status_evidence": PrinterStatusEvidence;
};

export type PrinterList = {
  "printers": Array<Printer>;
  "next_cursor": string | null;
};

export type AgentUpdate = {
  "status": "up_to_date" | "available" | "required" | "unknown";
  "current_version": string | null;
  "latest_version": string | null;
  "minimum_supported_version": string | null;
  "channel": string;
  "required": boolean;
};

export type Agent = {
  "agent_id": string;
  "name": string;
  "status": "online" | "offline" | "revoked";
  "agent_instance_id": string | null;
  "hostname": string | null;
  "version": string | null;
  "build_flavor": "standard" | "windows7-legacy";
  "update": AgentUpdate;
  "last_seen_at": string | null;
};

export type AgentList = {
  "agents": Array<Agent>;
  "next_cursor": string | null;
};

export type PublicAgentInstaller = {
  "filename": string;
  "platform": "macos" | "windows" | "windows7" | "linux";
  "architecture": string;
  "format": string;
  "size_bytes": number;
  "sha256": string;
  "supports_browser_launch"?: boolean;
  "download_url": string;
};

export type PublicAgentRelease = {
  "version": string;
  "channel": string;
  "published_at": string | null;
  "installers": Array<PublicAgentInstaller>;
};

export type PublicAgentReleaseCatalog = {
  "available": boolean;
  "channel": string | null;
  "releases": Array<PublicAgentRelease>;
  "unavailable_reason"?: string | null;
};

export type IssueInstallationAccessTokenRequest = {
  "permissions"?: Array<"agents:read" | "printers:read" | "documents:write" | "print_jobs:write" | "print_jobs:read">;
};

export type IssuedInstallationAccessToken = {
  "access_token": string;
  "token_type": "Bearer";
  "expires_in": number;
  "installation_id": string;
  "account_id": string;
  "permissions": Array<"agents:read" | "printers:read" | "documents:write" | "print_jobs:write" | "print_jobs:read">;
};

export type PartnerAgentOnboardingRequest = {
  "return_uri": string;
  "state": string;
};

export type CreatePartnerManagedAccountRequest = {
  "external_customer_id": string;
  "name": string;
  "permissions"?: Array<"agents:read" | "printers:read" | "documents:write" | "print_jobs:write" | "print_jobs:read">;
  "agent_onboarding": PartnerAgentOnboardingRequest;
};

export type PartnerManagedAccount = {
  "relationship_id": string;
  "developer_account_id": string;
  "cloudprint_account_id": string;
  "external_customer_id": string;
  "name": string;
  "application_id": string;
  "installation_id": string | null;
  "agent_enrollment_id": string | null;
  "agent_onboarding_expires_at": string | null;
  "agent_onboarding_url": string | null;
  "onboarding_status": "provisioning" | "waiting_for_agent" | "ready" | "failed";
  "status": "provisioning" | "active" | "suspended" | "closed";
  "created_at": string;
  "updated_at": string;
};

export type PartnerManagedAccountHealth = {
  "agent_count": number;
  "online_agent_count": number;
  "printer_count": number;
  "online_printer_count": number;
  "last_seen_at": string | null;
};

export type PartnerManagedAccountView = PartnerManagedAccount & {
  "health": PartnerManagedAccountHealth;
};

export type PartnerManagedAccountPage = {
  "data": Array<PartnerManagedAccountView>;
  "next_cursor": string | null;
};

export type CreatePartnerAgentEnrollmentRequest = {
  "name"?: string;
  "agent_onboarding": PartnerAgentOnboardingRequest;
  "replaces_enrollment_id"?: string | null;
};

export type PartnerIssuedAgentEnrollment = {
  "agent_enrollment_id": string;
  "expires_at": string;
  "agent_onboarding_url": string;
  "status": "pending";
};

export type PartnerAgentEnrollment = {
  "agent_enrollment_id": string;
  "name": string;
  "status": "pending" | "claimed" | "expired" | "revoked";
  "expires_at": string;
  "created_at": string;
  "agent_id": string | null;
  "claimed_at": string | null;
  "revoked_at": string | null;
};

export type PartnerAgentEnrollmentPage = {
  "data": Array<PartnerAgentEnrollment>;
  "next_cursor": string | null;
};

export type PartnerManagedAgent = {
  "agent_id": string;
  "name": string;
  "status": "online" | "offline" | "revoked";
  "agent_instance_id": string | null;
  "hostname": string | null;
  "version": string | null;
  "last_seen_at": string | null;
  "created_at": string | null;
  "revoked_at": string | null;
};

export type PartnerManagedAgentPage = {
  "data": Array<PartnerManagedAgent>;
  "next_cursor": string | null;
};

export type PartnerUsage = {
  "period": string;
  "starts_at": string;
  "ends_at": string;
  "managed_accounts": number;
  "active_agents": number;
  "print_jobs": number;
};

export type OAuthErrorResponse = {
  "error": string;
  "error_description"?: string | null;
  "message"?: string | null;
  "hint"?: string | null;
  "error_code"?: string | null;
};

export type ErrorResponse = {
  "error": string;
  "error_code": string;
  "message": string;
  "details"?: {
    [key: string]: unknown;
  } | null;
};

export type DownloadPublicAgentInstallerOptions = RequestOptions & {
  filename: string;
};

export type ListPublicAgentReleasesOptions = RequestOptions;

export type IssueInstallationAccessTokenOptions = RequestOptions & {
  installationId: string;
  body?: IssueInstallationAccessTokenRequest;
};

export type ChangePartnerManagedAccountStateOptions = RequestOptions & {
  relationshipId: string;
  action: "suspend" | "resume" | "close";
};

export type ListPartnerManagedAccountsOptions = RequestOptions & {
  query?: {
    "limit"?: number;
    "cursor"?: string;
    "external_customer_id"?: string;
  };
};

export type CreatePartnerManagedAccountOptions = RequestOptions & {
  body: CreatePartnerManagedAccountRequest;
  idempotencyKey: string;
};

export type ListPartnerAgentEnrollmentsOptions = RequestOptions & {
  relationshipId: string;
  query?: {
    "limit"?: number;
    "cursor"?: string;
  };
};

export type CreatePartnerAgentEnrollmentOptions = RequestOptions & {
  relationshipId: string;
  body: CreatePartnerAgentEnrollmentRequest;
  idempotencyKey: string;
};

export type GetPartnerManagedAccountOptions = RequestOptions & {
  relationshipId: string;
};

export type GetPartnerAgentEnrollmentOptions = RequestOptions & {
  relationshipId: string;
  enrollmentId: string;
};

export type RevokePartnerAgentEnrollmentOptions = RequestOptions & {
  relationshipId: string;
  enrollmentId: string;
};

export type GetPartnerUsageOptions = RequestOptions & {
  query?: {
    "period"?: string;
  };
};

export type ListPartnerManagedAgentsOptions = RequestOptions & {
  relationshipId: string;
  query?: {
    "limit"?: number;
    "cursor"?: string;
  };
};

export type RevokePartnerManagedAgentOptions = RequestOptions & {
  relationshipId: string;
  agentId: string;
};

export type GetApiClientContextOptions = RequestOptions;

export type ListAgentsOptions = RequestOptions & {
  query?: {
    "limit"?: number;
    "cursor"?: string | null;
  };
};

export type IssueOAuthTokenOptions = RequestOptions & {
  body: {
    "grant_type": "client_credentials";
    "client_id": string;
    "client_secret": string;
    "scope"?: string;
  };
};

export type UploadDocumentOptions = RequestOptions & {
  body: {
    "file": Blob | Uint8Array;
    "document_format"?: "pdf" | "raw" | null;
    "document_raw_language"?: "tspl" | "zpl" | "cpcl" | "escpos" | null;
    "filename"?: string;
  };
};

export type ListPrintJobsOptions = RequestOptions & {
  query?: {
    "limit"?: number;
    "cursor"?: string | null;
  };
};

export type CreatePrintJobOptions = RequestOptions & {
  body: CreatePrintJobRequest;
  idempotencyKey?: string;
};

export type CreatePrintJobFromBase64Options = RequestOptions & {
  body: CreatePrintJobFromBase64Request;
  idempotencyKey?: string;
};

export type CreatePrintJobFromUrlOptions = RequestOptions & {
  body: CreatePrintJobFromUrlRequest;
  idempotencyKey?: string;
};

export type GetPrintJobOptions = RequestOptions & {
  printJobId: string;
};

export type ListPrintersOptions = RequestOptions & {
  query?: {
    "limit"?: number;
    "cursor"?: string | null;
  };
};

export declare class CloudPrintOperations {
  protected constructor(request: (operation: unknown, options: unknown) => Promise<unknown>);
  /** Download a public CloudPrint Agent installer */
  downloadPublicAgentInstaller(options: DownloadPublicAgentInstallerOptions): Promise<Response>;
  /** List publicly downloadable CloudPrint Agent releases */
  listPublicAgentReleases(options?: ListPublicAgentReleasesOptions): Promise<PublicAgentReleaseCatalog>;
  /** Issue a short-lived token for an App Installation */
  issueInstallationAccessToken(options: IssueInstallationAccessTokenOptions): Promise<IssuedInstallationAccessToken>;
  /** Suspend, resume or permanently close a managed customer relationship */
  changePartnerManagedAccountState(options: ChangePartnerManagedAccountStateOptions): Promise<PartnerManagedAccount>;
  /** List customer Accounts managed by the authenticated partner application */
  listPartnerManagedAccounts(options?: ListPartnerManagedAccountsOptions): Promise<PartnerManagedAccountPage>;
  /** Provision a customer Account without customer registration */
  createPartnerManagedAccount(options: CreatePartnerManagedAccountOptions): Promise<PartnerManagedAccount>;
  /** List Agent Enrollments issued for a managed customer Account */
  listPartnerAgentEnrollments(options: ListPartnerAgentEnrollmentsOptions): Promise<PartnerAgentEnrollmentPage>;
  /** Create hosted onboarding for a managed customer Agent */
  createPartnerAgentEnrollment(options: CreatePartnerAgentEnrollmentOptions): Promise<PartnerIssuedAgentEnrollment>;
  /** Get one managed customer Account */
  getPartnerManagedAccount(options: GetPartnerManagedAccountOptions): Promise<PartnerManagedAccountView>;
  /** Get one Agent Enrollment issued for a managed customer Account */
  getPartnerAgentEnrollment(options: GetPartnerAgentEnrollmentOptions): Promise<PartnerAgentEnrollment>;
  /** Revoke one unclaimed Agent Enrollment */
  revokePartnerAgentEnrollment(options: RevokePartnerAgentEnrollmentOptions): Promise<void>;
  /** Get operational usage for the authenticated partner application */
  getPartnerUsage(options?: GetPartnerUsageOptions): Promise<PartnerUsage>;
  /** List Agents connected to a managed customer Account */
  listPartnerManagedAgents(options: ListPartnerManagedAgentsOptions): Promise<PartnerManagedAgentPage>;
  /** Revoke one Agent connected to a managed customer Account */
  revokePartnerManagedAgent(options: RevokePartnerManagedAgentOptions): Promise<void>;
  /** Get current API client context */
  getApiClientContext(options?: GetApiClientContextOptions): Promise<ApiClientContext>;
  /** List account print agents Permissions: agents:read. */
  listAgents(options?: ListAgentsOptions): Promise<AgentList>;
  /** Issue a short-lived OAuth2 access token */
  issueOAuthToken(options: IssueOAuthTokenOptions): Promise<{
  "token_type": string;
  "expires_in": number;
  "access_token": string;
  "scope": string;
}>;
  /** Upload document for printing Permissions: documents:write. */
  uploadDocument(options: UploadDocumentOptions): Promise<UploadedDocument>;
  /** List print jobs Permissions: print_jobs:read. */
  listPrintJobs(options?: ListPrintJobsOptions): Promise<PrintJobList>;
  /** Create print job Permissions: print_jobs:write. */
  createPrintJob(options: CreatePrintJobOptions): Promise<PrintJob>;
  /** Create print job from base64 document Permissions: documents:write, print_jobs:write. */
  createPrintJobFromBase64(options: CreatePrintJobFromBase64Options): Promise<PrintJob>;
  /** Create print job from document URL Permissions: documents:write, print_jobs:write. */
  createPrintJobFromUrl(options: CreatePrintJobFromUrlOptions): Promise<PrintJob>;
  /** Get print job status Permissions: print_jobs:read. */
  getPrintJob(options: GetPrintJobOptions): Promise<PrintJob>;
  /** List account printers Permissions: printers:read. */
  listPrinters(options?: ListPrintersOptions): Promise<PrinterList>;
}
