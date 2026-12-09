'use strict';

// Generated from contract/openapi.json by npm run generate.

const downloadPublicAgentInstaller = {"id":"downloadPublicAgentInstaller","method":"GET","path":"/agent-download-api/v1/installers/{filename}","auth":"none","result":"binary","success":[200]};
const listPublicAgentReleases = {"id":"listPublicAgentReleases","method":"GET","path":"/agent-download-api/v1/releases","auth":"none","result":"json","success":[200]};
const issueInstallationAccessToken = {"id":"issueInstallationAccessToken","method":"POST","path":"/developer-api/v1/app-installations/{installationId}/access-tokens","auth":"developerApplicationAssertion","encoding":"application/json","result":"json","success":[200]};
const changePartnerManagedAccountState = {"id":"changePartnerManagedAccountState","method":"POST","path":"/partner-api/v1/accounts/{relationshipId}/{action}","auth":"developerApplicationAssertion","result":"json","success":[200]};
const listPartnerManagedAccounts = {"id":"listPartnerManagedAccounts","method":"GET","path":"/partner-api/v1/accounts","auth":"developerApplicationAssertion","result":"json","success":[200]};
const createPartnerManagedAccount = {"id":"createPartnerManagedAccount","method":"POST","path":"/partner-api/v1/accounts","auth":"developerApplicationAssertion","encoding":"application/json","result":"json","bodyRequired":true,"success":[200,201],"idempotencyRequired":true};
const listPartnerAgentEnrollments = {"id":"listPartnerAgentEnrollments","method":"GET","path":"/partner-api/v1/accounts/{relationshipId}/agent-enrollments","auth":"developerApplicationAssertion","result":"json","success":[200]};
const createPartnerAgentEnrollment = {"id":"createPartnerAgentEnrollment","method":"POST","path":"/partner-api/v1/accounts/{relationshipId}/agent-enrollments","auth":"developerApplicationAssertion","encoding":"application/json","result":"json","bodyRequired":true,"success":[201],"idempotencyRequired":true};
const getPartnerManagedAccount = {"id":"getPartnerManagedAccount","method":"GET","path":"/partner-api/v1/accounts/{relationshipId}","auth":"developerApplicationAssertion","result":"json","success":[200]};
const getPartnerAgentEnrollment = {"id":"getPartnerAgentEnrollment","method":"GET","path":"/partner-api/v1/accounts/{relationshipId}/agent-enrollments/{enrollmentId}","auth":"developerApplicationAssertion","result":"json","success":[200]};
const revokePartnerAgentEnrollment = {"id":"revokePartnerAgentEnrollment","method":"DELETE","path":"/partner-api/v1/accounts/{relationshipId}/agent-enrollments/{enrollmentId}","auth":"developerApplicationAssertion","result":"empty","success":[204]};
const getPartnerUsage = {"id":"getPartnerUsage","method":"GET","path":"/partner-api/v1/usage","auth":"developerApplicationAssertion","result":"json","success":[200]};
const listPartnerManagedAgents = {"id":"listPartnerManagedAgents","method":"GET","path":"/partner-api/v1/accounts/{relationshipId}/agents","auth":"developerApplicationAssertion","result":"json","success":[200]};
const revokePartnerManagedAgent = {"id":"revokePartnerManagedAgent","method":"DELETE","path":"/partner-api/v1/accounts/{relationshipId}/agents/{agentId}","auth":"developerApplicationAssertion","result":"empty","success":[204]};
const getApiClientContext = {"id":"getApiClientContext","method":"GET","path":"/api/v1/me","auth":"BearerAuth","result":"json","success":[200]};
const listAgents = {"id":"listAgents","method":"GET","path":"/api/v1/agents","auth":"BearerAuth","result":"json","success":[200]};
const issueOAuthToken = {"id":"issueOAuthToken","method":"POST","path":"/oauth/token","auth":"none","encoding":"application/x-www-form-urlencoded","result":"json","bodyRequired":true,"success":[200]};
const uploadDocument = {"id":"uploadDocument","method":"POST","path":"/api/v1/documents","auth":"BearerAuth","encoding":"multipart/form-data","result":"json","bodyRequired":true,"success":[201]};
const listPrintJobs = {"id":"listPrintJobs","method":"GET","path":"/api/v1/print-jobs","auth":"BearerAuth","result":"json","success":[200]};
const createPrintJob = {"id":"createPrintJob","method":"POST","path":"/api/v1/print-jobs","auth":"BearerAuth","encoding":"application/json","result":"json","bodyRequired":true,"success":[201]};
const createPrintJobFromBase64 = {"id":"createPrintJobFromBase64","method":"POST","path":"/api/v1/print-jobs/from-base64","auth":"BearerAuth","encoding":"application/json","result":"json","bodyRequired":true,"success":[201]};
const createPrintJobFromUrl = {"id":"createPrintJobFromUrl","method":"POST","path":"/api/v1/print-jobs/from-url","auth":"BearerAuth","encoding":"application/json","result":"json","bodyRequired":true,"success":[201]};
const getPrintJob = {"id":"getPrintJob","method":"GET","path":"/api/v1/print-jobs/{printJobId}","auth":"BearerAuth","result":"json","success":[200]};
const listPrinters = {"id":"listPrinters","method":"GET","path":"/api/v1/printers","auth":"BearerAuth","result":"json","success":[200]};

class CloudPrintOperations {
  #request;

  constructor(request) {
    this.#request = request;
  }

  downloadPublicAgentInstaller(options) {
    return this.#request(downloadPublicAgentInstaller, options);
  }

  listPublicAgentReleases(options) {
    return this.#request(listPublicAgentReleases, options);
  }

  issueInstallationAccessToken(options) {
    return this.#request(issueInstallationAccessToken, options);
  }

  changePartnerManagedAccountState(options) {
    return this.#request(changePartnerManagedAccountState, options);
  }

  listPartnerManagedAccounts(options) {
    return this.#request(listPartnerManagedAccounts, options);
  }

  createPartnerManagedAccount(options) {
    return this.#request(createPartnerManagedAccount, options);
  }

  listPartnerAgentEnrollments(options) {
    return this.#request(listPartnerAgentEnrollments, options);
  }

  createPartnerAgentEnrollment(options) {
    return this.#request(createPartnerAgentEnrollment, options);
  }

  getPartnerManagedAccount(options) {
    return this.#request(getPartnerManagedAccount, options);
  }

  getPartnerAgentEnrollment(options) {
    return this.#request(getPartnerAgentEnrollment, options);
  }

  revokePartnerAgentEnrollment(options) {
    return this.#request(revokePartnerAgentEnrollment, options);
  }

  getPartnerUsage(options) {
    return this.#request(getPartnerUsage, options);
  }

  listPartnerManagedAgents(options) {
    return this.#request(listPartnerManagedAgents, options);
  }

  revokePartnerManagedAgent(options) {
    return this.#request(revokePartnerManagedAgent, options);
  }

  getApiClientContext(options) {
    return this.#request(getApiClientContext, options);
  }

  listAgents(options) {
    return this.#request(listAgents, options);
  }

  issueOAuthToken(options) {
    return this.#request(issueOAuthToken, options);
  }

  uploadDocument(options) {
    return this.#request(uploadDocument, options);
  }

  listPrintJobs(options) {
    return this.#request(listPrintJobs, options);
  }

  createPrintJob(options) {
    return this.#request(createPrintJob, options);
  }

  createPrintJobFromBase64(options) {
    return this.#request(createPrintJobFromBase64, options);
  }

  createPrintJobFromUrl(options) {
    return this.#request(createPrintJobFromUrl, options);
  }

  getPrintJob(options) {
    return this.#request(getPrintJob, options);
  }

  listPrinters(options) {
    return this.#request(listPrinters, options);
  }
}

module.exports = { CloudPrintOperations };
