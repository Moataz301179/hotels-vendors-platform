export type FunderConnector = {
  funderId: string;
  name: string;
  enabled: boolean;
  apiKeyEnv: string;
  webhookSecretEnv: string;
};

const registry: FunderConnector[] = [
  { funderId: "sandbox-funder", name: "Sandbox Funder", enabled: process.env.FUNDER_SANDBOX_ENABLED === "true", apiKeyEnv: "FUNDER_SANDBOX_API_KEY", webhookSecretEnv: "FUNDER_SANDBOX_WEBHOOK_SECRET" },
];

export function funderFeatureEnabled() { return process.env.EMBEDDED_FUNDER_FEATURE === "true"; }
export function listFunderConnectors() { return registry.map(r => ({ ...r, configured: Boolean(process.env[r.apiKeyEnv]) })); }
export function getFunderConnector(funderId: string) { return registry.find(r => r.funderId === funderId) || null; }
