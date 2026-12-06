import type { RegistryEntry } from "@/lib/registry/supplier-registry";
import { isRegistryCategory } from "@/lib/registry/supplier-registry";
import { REGISTRY_SEED } from "@/lib/registry/registry-seed";
import { REGISTRY_IMPORT } from "@/lib/registry/registry-import";
import { REGISTRY_IMPORT_ADDITIONS } from "@/lib/registry/registry-additions-20261206";

/**
 * Single source of truth for the public supplier registry.
 *
 * Merges the owner-confirmed seed set with machine-evidenced imports, removes
 * duplicate domains (a supplier may appear in more than one discovery feed),
 * and drops any row whose category is not in the active taxonomy.
 *
 * This is a public company reference list only. It carries no price, stock,
 * source URL, private commercial term or binding offer. Machine checks never
 * grant verification: every row stays PENDING_VERIFICATION until a human
 * reviewer promotes it in the review queue.
 */
function domainOf(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return website.toLowerCase();
  }
}

function dedupe(entries: RegistryEntry[]): RegistryEntry[] {
  const seen = new Set<string>();
  const out: RegistryEntry[] = [];
  for (const entry of entries) {
    if (!isRegistryCategory(entry.category)) continue;
    const domain = domainOf(entry.website);
    if (seen.has(domain)) continue;
    seen.add(domain);
    out.push(entry);
  }
  return out;
}

export const REGISTRY_ENTRIES: RegistryEntry[] = dedupe([
  ...REGISTRY_SEED,
  ...REGISTRY_IMPORT,
  ...REGISTRY_IMPORT_ADDITIONS,
]);
