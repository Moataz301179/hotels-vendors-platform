import matrixJson from "@/capabilities/matrix.json";

/**
 * The capability matrix is the one place that says what each role can do on
 * the web workspace and on the HOVIN phone. Account surfaces read it to show
 * "what this device can do" in English and Arabic; scripts/guard-capabilities.mjs
 * fails the build when the role policy, the mobile capability vocabulary or
 * the mobile labels drift from it.
 */

export type CapabilitySurface = "web" | "hovin";
export type CapabilityLanguage = "en" | "ar";
export type CapabilityCopy = { en: string; ar: string };
type SurfaceRole = { can: string[]; deskOnly: string[] };

type CapabilityMatrix = {
  roles: Record<CapabilitySurface, string[]>;
  surfaces: Record<CapabilitySurface, { label: CapabilityCopy; roles: Record<string, SurfaceRole> }>;
  labels: { capabilities: Record<string, CapabilityCopy> };
};

export const capabilityMatrix = matrixJson as unknown as CapabilityMatrix;

export function capabilityMatrixRoles(surface: CapabilitySurface): string[] {
  return capabilityMatrix.roles[surface] ?? [];
}

export function surfaceSupportsRole(surface: CapabilitySurface, role: string): boolean {
  return capabilityMatrixRoles(surface).includes(role);
}

export function roleCapabilities(surface: CapabilitySurface, role: string): string[] {
  return capabilityMatrix.surfaces[surface].roles[role]?.can ?? [];
}

export function deskOnlyCapabilities(surface: CapabilitySurface, role: string): string[] {
  return capabilityMatrix.surfaces[surface].roles[role]?.deskOnly ?? [];
}

export function capabilityLabel(key: string, language: CapabilityLanguage): string {
  return capabilityMatrix.labels.capabilities[key]?.[language] ?? key;
}

export function surfaceLabel(surface: CapabilitySurface, language: CapabilityLanguage): string {
  return capabilityMatrix.surfaces[surface].label[language];
}

export function otherSurface(surface: CapabilitySurface): CapabilitySurface {
  return surface === "web" ? "hovin" : "web";
}
