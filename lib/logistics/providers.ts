/**
 * Egypt Logistics Provider Registry — hotel-supply oriented.
 *
 * Classes (researched 2026-11-17 against hotel supply corridors):
 *  - "parcels":      small amenity and document movements (Bosta, Mylerz, …).
 *  - "dry_freight":  full/part truckloads for FF&E, consumables, equipment.
 *  - "refrigerated": cold-chain F&B — the class a resort F&B channel requires.
 *
 * Hotel corridors concentrate on Cairo → Red Sea (Hurghada, Safaga, Soma Bay,
 * Marsa Alam) and Cairo → Sinai (Sharm El Sheikh, Dahab, Taba), which several
 * providers cover. Each provider connects via an API key held only as a
 * runtime secret (HV_PROVIDER_<ID>_API_KEY); see lib/logistics/adapter.ts.
 */

export type ProviderId =
  | "bosta" | "mylerz" | "onetrolley" | "r2s" | "sprint" | "aramex"
  | "naqla" | "trukkin"
  | "ots" | "el_haramien" | "logistics_eg";

export type ProviderClass = "parcels" | "dry_freight" | "refrigerated";

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  type: ProviderClass;
  hasApiKey: boolean;
  deliveryTypes: string[];
  coverage: string[];
  /** Vehicle classes offered, where known. */
  vehicles?: string[];
  apiBaseUrl?: string;
}

const RED_SEA = "Red Sea";
const SINAI = "Sinai";

export const EGYPT_PROVIDERS: ProviderConfig[] = [
  // ── Dry freight (trucks) — the primary class for hotel supply orders ──
  {
    id: "naqla", name: "Naqla", type: "dry_freight", hasApiKey: true,
    deliveryTypes: ["full truckload", "part load", "port/container"],
    coverage: ["Cairo", "Giza", "Alexandria", "Delta", "Upper Egypt", SINAI, RED_SEA, "Nationwide ports"],
    vehicles: ["Flatbed & curtainsider trucks", "Box trucks 3–14t", "Container transport"],
    apiBaseUrl: "https://naqla.xyz",
  },
  {
    id: "trukkin", name: "Trukkin", type: "dry_freight", hasApiKey: true,
    deliveryTypes: ["full truckload", "part load"],
    coverage: ["Cairo", "Giza", "Alexandria", RED_SEA, "Nationwide"],
    vehicles: ["Dry box & trailer trucks"],
    apiBaseUrl: "https://www.trukkin.com",
  },
  // ── Refrigerated / cold chain — F&B and perishable hotel stock ──
  {
    id: "ots", name: "Orient Transport Services", type: "refrigerated", hasApiKey: true,
    deliveryTypes: ["scheduled reefer run", "dedicated reefer"],
    coverage: ["Cairo", "Alexandria", "Port Said", "Sokhna", RED_SEA, "Gulf lanes"],
    vehicles: ["Reefer trailers", "Reefer containers", "Air freight"],
    apiBaseUrl: "https://ots.eg",
  },
  {
    id: "el_haramien", name: "El-Haramien Refrigerated Transport", type: "refrigerated", hasApiKey: true,
    deliveryTypes: ["scheduled reefer run"],
    coverage: ["Cairo", "Giza", "Nationwide"],
    vehicles: ["Monitored reefer trucks -25°C to +25°C"],
    apiBaseUrl: "https://www.elharamien.com",
  },
  {
    id: "logistics_eg", name: "Logistics Egypt (Abu Rawash)", type: "refrigerated", hasApiKey: true,
    deliveryTypes: ["scheduled reefer run", "dedicated reefer"],
    coverage: ["Cairo", "Giza", "Alexandria", RED_SEA, "Remote destinations"],
    vehicles: ["Reefer trucks & containers with live temperature logging", "Tail-lift vehicles"],
    apiBaseUrl: "https://logistics.com.eg",
  },
  // ── Parcels — amenities, documents, small parts; not for bulk hotel supply ──
  { id: "bosta", name: "Bosta", type: "parcels", hasApiKey: true, deliveryTypes: ["same-day", "standard"], coverage: ["Cairo", "Giza", "Alexandria", "Nationwide"], apiBaseUrl: "https://api.bosta.co" },
  { id: "mylerz", name: "Mylerz", type: "parcels", hasApiKey: true, deliveryTypes: ["standard"], coverage: ["Cairo", "Nationwide"], apiBaseUrl: "https://api.mylerz.net" },
  { id: "onetrolley", name: "1Trolley", type: "parcels", hasApiKey: true, deliveryTypes: ["standard"], coverage: ["Nationwide"], apiBaseUrl: "https://www.1trolley.com" },
  { id: "r2s", name: "R2S", type: "parcels", hasApiKey: true, deliveryTypes: ["standard"], coverage: ["Cairo", "Delta"], apiBaseUrl: "https://api.r2s-logistics.com" },
  { id: "sprint", name: "Sprint Logistics", type: "parcels", hasApiKey: true, deliveryTypes: ["same-day", "standard"], coverage: ["Nationwide"], apiBaseUrl: "https://api.sprintlogistics.com" },
  { id: "aramex", name: "Aramex", type: "parcels", hasApiKey: true, deliveryTypes: ["express", "standard"], coverage: ["Global"], apiBaseUrl: "https://www.aramex.com" },
];

export function getProvider(id: string): ProviderConfig | undefined {
  return EGYPT_PROVIDERS.find((p) => p.id === id);
}

export function listProviders(): ProviderConfig[] {
  return EGYPT_PROVIDERS;
}

/**
 * Resolves the right provider class for an order: refrigerated when the order
 * needs cold chain, dry freight for bulk, parcels only for small movements.
 * Within a class, prefers providers whose coverage matches the destination
 * corridor.
 */
export function resolveProvider(options: {
  destinationCity: string;
  requiresColdChain?: boolean;
  parcelsOnly?: boolean;
  preferredId?: string | null;
  connectedIds: string[];
}): ProviderConfig | null {
  const { destinationCity, requiresColdChain = false, parcelsOnly = false, preferredId, connectedIds } = options;
  const matchesCoverage = (provider: ProviderConfig) =>
    provider.coverage.some((covered) =>
      covered === destinationCity || covered === "Nationwide" || covered === "Nationwide ports"
      || covered.includes(destinationCity) || destinationCity.includes(covered)
      || (covered === RED_SEA && /hurghada|safaga|soma bay|marsa alam|el gouna/i.test(destinationCity))
      || (covered === SINAI && /sharm|dahab|nuweiba|taba/i.test(destinationCity)));

  const classOrder: ProviderClass[] = parcelsOnly
    ? ["parcels"]
    : requiresColdChain
      ? ["refrigerated", "dry_freight", "parcels"]
      : ["dry_freight", "refrigerated", "parcels"];

  const eligible = EGYPT_PROVIDERS.filter((p) => connectedIds.includes(p.id) && matchesCoverage(p));
  if (preferredId) {
    const preferred = eligible.find((p) => p.id === preferredId);
    if (preferred) return preferred;
  }
  for (const providerClass of classOrder) {
    const match = eligible.find((p) => p.type === providerClass);
    if (match) return match;
  }
  return eligible[0] ?? null;
}
