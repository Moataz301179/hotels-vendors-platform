/**
 * Buyer-safe payload for the local-only catalogue slice.
 *
 * A card contains exactly: name, photo, category, unit and the RFQ text (the
 * last one is static component copy). No price, supplier, source URL, stock,
 * tenant or commercial field exists on this payload.
 */

import { buildSidebar, type CategoryTree, type SidebarDepartment } from "./category-tree";
import { groupRotations } from "./rotation";
import type { ListedProduct } from "./seed";

export type BuyerCard = {
  id: string;
  name: string;
  photo: string;
  category: string;
  unit: string;
};

export type BuyerDepartment = {
  key: string;
  label: string;
  displayOrder: number;
  cards: BuyerCard[];
};

export type BuyerCatalogue = {
  windowSeed: string;
  departments: BuyerDepartment[];
  sidebar: SidebarDepartment[];
};

export const RFQ_LABEL = "Request for quote";

export function buildBuyerCatalogue(input: {
  tree: CategoryTree;
  listed: ListedProduct[];
  /** Opaque local photo source, keyed by product id. Never a remote URL. */
  photos: Record<string, string>;
  windowSeed: string;
  perDepartment?: number;
}): BuyerCatalogue {
  const labels = new Map(input.tree.categories.map((dept) => [dept.key, dept.en]));
  const grouped = groupRotations(
    input.tree,
    input.listed,
    input.windowSeed,
    input.perDepartment ?? 3,
  );

  // Headings are numbered in rendered order (01..N), following the same tree
  // order as the sidebar. Empty departments are absent from both, so the
  // visible numbers never jump from e.g. 03 to 07.
  const departments = grouped
    .map((group, index) => ({
      key: group.key,
      label: group.label,
      displayOrder: index + 1,
      cards: group.products.flatMap((product) => {
        const photo = input.photos[product.id];
        // Never render an empty card or substitute art for a missing photo.
        if (!photo || !photo.trim()) return [];
        return [{
          id: product.id,
          name: product.name,
          photo,
          category: labels.get(product.departmentKey) ?? group.label,
          unit: product.unit,
        }];
      }),
    }))
    .filter((group) => group.cards.length > 0);

  return {
    windowSeed: input.windowSeed,
    departments,
    sidebar: buildSidebar(input.tree, input.listed),
  };
}
