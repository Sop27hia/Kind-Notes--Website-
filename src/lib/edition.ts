import editionJson from "../../assets/template/edition.json";

/**
 * The edition model: a fixed 20-page base magazine plus optional 4-page
 * blocks. Saddle-stitch binding needs the total page count to be divisible
 * by four, which is why add-ons are blocks and never single pages.
 */

export type EditionBlock = {
  id: string;
  kind: "core" | "addon";
  label: string;
  requires?: string;
  pages: number[];
};

export type Edition = {
  binding: { method: string; page_count_must_be_multiple_of: number };
  base_edition: { pages: number; price_eur: number; composition: string };
  addon: { unit_pages: number; price_eur_per_unit: number; max_units: number };
  blocks: EditionBlock[];
};

export const EDITION = editionJson as unknown as Edition;

export const CORE_BLOCK = EDITION.blocks.find((b) => b.kind === "core")!;
export const ADDON_BLOCKS = EDITION.blocks.filter((b) => b.kind === "addon");

/** Page indices in the printed order — the master's own sequence. */
export function pagesFor(addonIds: readonly string[]): number[] {
  const chosen = new Set(addonIds);
  const pages = EDITION.blocks
    .filter((b) => b.kind === "core" || chosen.has(b.id))
    .flatMap((b) => b.pages);
  return [...new Set(pages)].sort((a, b) => a - b);
}

export function priceFor(addonIds: readonly string[]): number {
  const units = ADDON_BLOCKS.filter((b) => addonIds.includes(b.id)).length;
  return EDITION.base_edition.price_eur + units * EDITION.addon.price_eur_per_unit;
}

export function formatEuro(amount: number): string {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}
