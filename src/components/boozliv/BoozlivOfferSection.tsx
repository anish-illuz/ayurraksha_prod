'use client';

import React, { useMemo, useState } from 'react';
import { Check, Plus, Minus, ArrowRight, Truck, ShieldCheck, BadgePercent } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/lib/cartContext';
import {
  BOOZLIV_SLUG,
  computeBoozlivPricing,
  isDayPack,
} from '@/lib/boozliv';
import type { Product, PackOption } from '@/types/product';
import type { CmsCommerceData } from '@/lib/cms';

interface BoozlivOfferSectionProps {
  product: Product;
  commerce: CmsCommerceData | null;
}

/**
 * The purchase area of the /boozliv-liver-support/ landing page.
 *
 * Client component by design: it reads the shared cart (so the pack the
 * customer picks lands in the same cart the PDP and cart drawer use), shows
 * the BoozLiv-only derived pricing figures from lib/boozliv computed off the
 * LIVE pack prices, and routes every button into the standard
 * cart -> /checkout -> /api/order/create order pipeline that creates the
 * WooCommerce order on the CMS.
 *
 * Pack data comes from the live product (WooCommerce variants); when the CMS
 * snapshot had no variants the section degrades to the simple-product path
 * (add the base product, no variant).
 */
export const BoozlivOfferSection: React.FC<BoozlivOfferSectionProps> = ({
  product,
  commerce,
}) => {
  const { addToCart, openCart, items } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const hasVariants = Boolean(product.variants && product.variants.length > 0);

  const packOptions: PackOption[] = useMemo(
    () =>
      hasVariants
        ? product.variants.map((v, idx) => ({
            id: v.slug || String(v.id || idx),
            name: v.name,
            subtitle: '',
            price: v.price ?? product.price,
            regularPrice: v.regularPrice ?? v.price ?? product.price,
            isDefault: v.default || idx === 0,
            inStock: v.inStock,
            packCount: 1,
          }))
        : [],
    [hasVariants, product],
  );

  // BoozLiv default: the 60-day pack (best value), matching the PDP.
  const [selectedPackId, setSelectedPackId] = useState<string>(() => {
    const p60 = packOptions.find((p) => isDayPack(p.name, 60) && p.inStock !== false);
    return (p60 || packOptions.find((p) => p.inStock !== false) || packOptions[0])?.id ?? '';
  });

  const selectedPack =
    (packOptions.find((p) => p.id === selectedPackId) || packOptions[0]) ||
    ({
      id: 'simple',
      name: 'Standard',
      subtitle: '',
      price: product.price,
      regularPrice: product.regularPrice || product.price,
      isDefault: true,
      packCount: 1,
    } as PackOption);

  const unitPrice = selectedPack.price ?? 0;
  const regularUnitPrice = selectedPack.regularPrice ?? unitPrice;

  // Live BoozLiv figures (cost-per-day, savings vs two 30-day packs) — the
  // same computation the PDP uses, so the numbers always reconcile with the
  // configured WooCommerce prices.
  const pricing = useMemo(() => {
    const p30 = packOptions.find((p) => isDayPack(p.name, 30))?.price;
    const p60 = packOptions.find((p) => isDayPack(p.name, 60))?.price;
    return computeBoozlivPricing(p30, p60);
  }, [packOptions]);

  const isAvailable = hasVariants ? selectedPack.inStock !== false : product.inStock;
  const total = unitPrice * quantity;
  const savings = Math.max(0, (regularUnitPrice - unitPrice) * quantity);

  // Cart line already contains this exact BoozLiv pack/quantity?
  const cartHasThisPack = items.some(
    (item) =>
      item.product?.slug === BOOZLIV_SLUG &&
      item.selectedVariant === selectedPack.name &&
      item.quantity >= quantity,
  );

  const handleAddToCart = () => {
    if (!isAvailable) return;
    const matchingVariant = hasVariants
      ? product.variants.find((v, index) => (v.slug || String(v.id || index)) === selectedPack.id)
      : undefined;

    addToCart(
      product,
      quantity,
      hasVariants ? selectedPack.name : undefined,
      unitPrice,
      matchingVariant?.id,
      1,
      false,
      false,
      regularUnitPrice
    );
    setJustAdded(true);
    openCart();
    setTimeout(() => setJustAdded(false), 2500);
  };

  const rating = commerce && commerce.rating > 0 ? commerce.rating : product.rating;
  const reviewCount = commerce?.reviewCount ?? product.reviewCount;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start">
      {/* Left: pitch */}
      <div className="space-y-5">
        <div>
          <span className="text-xs font-bold text-botanical uppercase tracking-wider bg-sage px-3.5 py-1.5 rounded-full">
            Complete BoozLiv Course
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-forest leading-tight mt-4">
            Choose Your Pack, Start Liver Support
          </h2>
          <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed mt-3 max-w-xl">
            Both packs contain the same 10 ml herbal sachets. The 60-day pack
            is the recommended best-value course and costs less per day — plus
            every BoozLiv pack ships with a free COD fee waiver.
          </p>
        </div>

        <ul className="space-y-3">
          {[
            { icon: BadgePercent, text: pricing.valid ? `Save ₹${pricing.savingsVsTwo30.toLocaleString('en-IN')} vs. two 30-day packs` : 'Best value on the 60-day pack' },
            { icon: Truck, text: 'Free shipping on all prepaid orders, pan-India' },
            { icon: ShieldCheck, text: 'GMP-certified herbal formulation, batch tested' },
            { icon: Check, text: `Rated ${rating ? rating : '4.8'}/5 by ${reviewCount} verified customers` },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-sage flex items-center justify-center shrink-0">
                <Icon size={16} className="text-botanical" />
              </span>
              <span className="text-sm text-charcoal/85">{text}</span>
            </li>
          ))}
        </ul>

        {pricing.valid && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F7F2] border border-emerald-200/70">
            <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-3">
              Cost Per Day
            </p>
            <div className="flex items-center gap-6">
              <div>
                <p className="text-2xl font-bold text-forest font-heading">
                  ₹{pricing.perDay30}
                </p>
                <p className="text-xs text-charcoal/60">30-day pack</p>
              </div>
              <div className="relative">
                <p className="text-2xl font-bold text-forest font-heading">
                  ₹{pricing.perDay60}
                </p>
                <p className="text-xs text-charcoal/60">60-day pack</p>
                <span className="absolute -top-3 right-0 text-[10px] font-bold bg-terracotta text-white px-2 py-0.5 rounded-full">
                  Best value
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: pack selector + add to cart */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-lg p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-forest">{product.name} Syrup</h3>
            {reviewCount > 0 && (
              <p className="text-xs text-charcoal/60 mt-1">
                <span className="text-amber-500 font-semibold">{'★'.repeat(5)}</span>{' '}
                <span className="font-semibold text-forest">{rating ? rating : '4.8'}</span> ({reviewCount} reviews)
              </p>
            )}
          </div>
          {isAvailable ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> In stock
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full">
              Out of stock
            </span>
          )}
        </div>

        {hasVariants ? (
          <div className="space-y-2.5" role="radiogroup" aria-label="Choose your pack">
            {packOptions.map((pack) => {
              const selected = pack.id === selectedPack.id;
              const unavailable = pack.inStock === false;
              const is60 = isDayPack(pack.name, 60);
              const perDay = pack.price && pack.name.match(/\b(\d+)\s*day/i)
                ? Math.round(pack.price / Number(pack.name.match(/\b(\d+)\s*day/i)![1]))
                : 0;
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={unavailable}
                  onClick={() => setSelectedPackId(pack.id)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all duration-200 ${
                    selected
                      ? 'border-forest bg-sage/40 ring-2 ring-forest/15'
                      : unavailable
                        ? 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'
                        : 'border-stone-200 hover:border-botanical/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected ? 'border-forest bg-forest text-white' : 'border-stone-300 bg-white'
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-forest flex items-center gap-2">
                          {pack.name}
                          {is60 && (
                            <span className="text-[10px] font-bold text-white bg-terracotta px-2 py-0.5 rounded-full uppercase tracking-wide">
                              Best Value
                            </span>
                          )}
                        </p>
                        {!unavailable && perDay > 0 && (
                          <p className="text-[11px] text-charcoal/55 mt-0.5">₹{perDay}/day</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-bold text-forest">
                        {pack.price ? `₹${pack.price.toLocaleString('en-IN')}` : '—'}
                      </p>
                      {pack.regularPrice && pack.regularPrice > (pack.price ?? 0) && (
                        <p className="text-[11px] text-charcoal/45 line-through">
                          ₹{pack.regularPrice.toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-charcoal/70">
            {product.name} 10 ml sachets — {product.specNetQuantity || 'sachet pack'}.
          </p>
        )}

        {/* Quantity + total */}
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center border border-stone-200 rounded-full overflow-hidden">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-9 h-9 flex items-center justify-center text-forest hover:bg-sage/60 transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus size={15} />
            </button>
            <span className="w-8 text-center text-sm font-bold text-forest">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-9 h-9 flex items-center justify-center text-forest hover:bg-sage/60 transition-colors"
              aria-label="Increase quantity"
            >
              <Plus size={15} />
            </button>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-forest font-heading">
              {isAvailable ? `₹${total.toLocaleString('en-IN')}` : '—'}
            </p>
            {savings > 0 && isAvailable && (
              <p className="text-[11px] font-semibold text-terracotta">You save ₹{savings.toLocaleString('en-IN')}</p>
            )}
          </div>
        </div>

        {/* Purchase actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isAvailable || justAdded}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-full font-semibold text-sm px-7 py-4 transition-all duration-200 ${
              justAdded
                ? 'bg-emerald-600 text-white cursor-default'
                : isAvailable
                  ? 'bg-forest hover:bg-forest-dark text-white shadow-md shadow-forest/20 hover:shadow-lg'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            {justAdded ? (
              <>
                <Check size={17} />
                <span>Added to Cart — Complete Your Order</span>
              </>
            ) : (
              <>
                <Plus size={17} />
                <span>{isAvailable ? 'Add to Cart' : 'Out of Stock'}</span>
              </>
            )}
          </button>
          {isAvailable && (
            <Link
              href="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-forest text-forest font-semibold text-sm px-7 py-3.5 hover:bg-sage/50 transition-colors"
            >
              <Truck size={16} />
              <span>Checkout with COD</span>
              <ArrowRight size={14} />
            </Link>
          )}
          <div className="text-center">
            <Link
              href={`/product/${product.slug}`}
              className="text-xs font-semibold text-botanical hover:text-forest transition-colors inline-flex items-center gap-1"
            >
              <span>{cartHasThisPack ? 'View or manage in product page' : 'See full product details, reviews & dosage'}</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>

        {/* Trust row */}
        <div className="pt-4 border-t border-stone-100 grid grid-cols-3 gap-2 text-center">
          {[
            { icon: Truck, label: 'Free prepaid delivery' },
            { icon: ShieldCheck, label: 'Quality tested' },
            { icon: BadgePercent, label: 'Best value on 60-day' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="space-y-1.5">
              <Icon size={16} className="text-botanical mx-auto" />
              <p className="text-[10px] text-charcoal/60 leading-tight">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
