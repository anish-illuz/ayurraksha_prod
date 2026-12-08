/**
 * BoozLiv-specific pricing/behaviour rules — single source of truth, shared by
 * the client (PDP, cart, checkout, homepage) and the server (order route).
 *
 * The whole task's BoozLiv-only requirements (default 60-day pack, "Best Value"
 * badge, cost-per-day, "save vs two 30-day" message, cart upgrade prompt, and
 * the 60-day COD-fee waiver) are computed from the LIVE pack prices here so the
 * on-screen numbers always reconcile with the configured WooCommerce prices
 * (30-day var 28305, 60-day var 28306) instead of being hard-coded.
 *
 * Nothing in this module is BoozLiv-agnostic: it only fires for the boozliv
 * product, so no other product's pricing, cart or COD behaviour changes.
 */

export const BOOZLIV_SLUG = 'boozliv';

/** Days parsed from a pack name like "30 Days Pack" / "60 Days Pack". */
export function packDaysFromName(name?: string | null): number | null {
  if (!name) return null;
  const m = name.match(/\b(\d+)\s*day/i);
  return m ? Number(m[1]) : null;
}

/** True when a pack option / cart variant is the 30-day BoozLiv pack. */
export function isDayPack(name: string | undefined | null, days: number): boolean {
  const d = packDaysFromName(name);
  return d === days;
}

export interface PackRef {
  name: string;
  price?: number;
}

export interface BoozlivPricing {
  price30: number;
  price60: number;
  /** Cost per day (whole rupees), consistent with the pack price & duration. */
  perDay30: number;
  perDay60: number;
  /** Savings vs. buying two 30-day packs (whole rupees). */
  savingsVsTwo30: number;
  /** Extra cost to upgrade from one 30-day to the 60-day course. */
  upgradeDelta: number;
  /** False if the inputs are not usable (missing/non-positive prices). */
  valid: boolean;
}

/**
 * Derive every BoozLiv display figure from the two live pack prices.
 * Returns `valid:false` when either price is missing or non-positive so a UI
 * can hide the figure rather than show a wrong number.
 */
export function computeBoozlivPricing(price30?: number, price60?: number): BoozlivPricing {
  const p30 = Math.round(Number(price30) || 0);
  const p60 = Math.round(Number(price60) || 0);
  const valid = p30 > 0 && p60 > 0;
  const perDay30 = p30 > 0 ? Math.round(p30 / 30) : 0;
  const perDay60 = p60 > 0 ? Math.round(p60 / 60) : 0;
  const savingsVsTwo30 = p30 > 0 && p60 > 0 ? Math.max(0, 2 * p30 - p60) : 0;
  const upgradeDelta = p30 > 0 && p60 > 0 ? Math.max(0, p60 - p30) : 0;
  return { price30: p30, price60: p60, perDay30, perDay60, savingsVsTwo30, upgradeDelta, valid };
}

/** True when this cart line is a BoozLiv pack. */
function isBoozlivLine(item: { product?: { slug?: string }; slug?: string }): boolean {
  return item.product?.slug === BOOZLIV_SLUG || item.slug === BOOZLIV_SLUG;
}

/**
 * The variant-name for a line, whether it arrived as a client cart item
 * (`selectedVariant`) or a server order item (`variantName`). Accepts either
 * shape so the detection works identically on the client and the order route.
 */
function variantNameOf(item: {
  selectedVariant?: string | null;
  variantName?: string | null;
}): string | undefined {
  return item.selectedVariant ?? item.variantName ?? undefined;
}

/**
 * Is this cart line a 60-day BoozLiv pack? Detection is name-based ("60 Days
 * Pack"), not by hard-coded variation id, so it survives WooCommerce re-saves
 * that change the numeric ids.
 */
export function isBoozliv60DayPack(item: {
  product?: { slug?: string };
  selectedVariant?: string | null;
  variantName?: string | null;
  slug?: string;
}): boolean {
  if (!isBoozlivLine(item)) return false;
  return isDayPack(variantNameOf(item), 60);
}

/** Is this cart line a 30-day BoozLiv pack? (the upgradable one). */
export function isBoozliv30DayPack(item: {
  product?: { slug?: string };
  selectedVariant?: string | null;
  variantName?: string | null;
  slug?: string;
}): boolean {
  if (!isBoozlivLine(item)) return false;
  return isDayPack(variantNameOf(item), 30);
}

/**
 * COD-fee waiver rule (task 4.2): the flat COD delivery charge is waived for the
 * whole order when a 60-day BoozLiv pack is present (even in a mixed cart); a
 * 30-day-only BoozLiv cart, or any non-BoozLiv cart, keeps the charge. Other
 * products are unaffected.
 */
export function codFeeWaived(items: Array<{
  product?: { slug?: string };
  selectedVariant?: string | null;
  variantName?: string | null;
  slug?: string;
}>): boolean {
  return items.some(isBoozliv60DayPack);
}
