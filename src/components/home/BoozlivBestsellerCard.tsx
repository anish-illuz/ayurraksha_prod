'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, ShoppingBag, Check, Award } from 'lucide-react';
import { Product, ProductVariant } from '@/types/product';
import { useCart } from '@/lib/cartContext';
import { trackSelectItem } from '@/lib/storefrontAnalytics';
import {
  isDayPack,
  packDaysFromName,
  computeBoozlivPricing,
} from '@/lib/boozliv';

interface BoozlivBestsellerCardProps {
  product: Product;
  priority?: boolean;
  /** GA4 `select_item` item_list_name; defaults to 'Shop'. */
  itemList?: string;
  /** 1-based position of the product within its list (GA4 index param). */
  selectItemIndex?: number;
}

/**
 * BoozLiv-only homepage bestseller card (task 3.5).
 *
 * Shows BOTH pack options so the customer can choose directly, with the
 * 60-day "Best Value – Most Chosen" pack featured as the default selection.
 * All figures come from the live WooCommerce variant prices on the product
 * (hydrated by fetchLiveCatalogProducts, the same source the PDP reads), so
 * the card always reconciles with the product page and the cart.
 */
export const BoozlivBestsellerCard: React.FC<BoozlivBestsellerCardProps> = ({
  product,
  priority = false,
  itemList = 'Shop',
  selectItemIndex,
}) => {
  const { addToCart } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  // Only the two day-based packs participate; 60-day is the featured/default
  // option (task 3.1 & 3.5). If neither is present (offline fallback with no
  // variant data) the selector simply hides and the base price is offered.
  const p30 = product.variants?.find((v: ProductVariant) => isDayPack(v.name, 30));
  const p60 = product.variants?.find((v: ProductVariant) => isDayPack(v.name, 60));
  const [selected, setSelected] = useState<ProductVariant | null>(p60 ?? p30 ?? null);

  const pricing = computeBoozlivPricing(p30?.price, p60?.price);
  const perDay = selected
    ? packDaysFromName(selected.name)
      ? Math.round(selected.price! / packDaysFromName(selected.name)!)
      : null
    : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    // Book the exact chosen variation (name + live price + id) so the cart and
    // the WooCommerce order use the correct pack.
    addToCart(product, 1, selected?.name, selected?.price, selected?.id);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleCardSelect = (e: React.MouseEvent) => {
    trackSelectItem(product, itemList, selectItemIndex ?? 1);
  };

  const primaryImage =
    product.images[0] || 'https://cms.ayurrakshaonline.com/wp-content/uploads/2024/02/1-1024x1024.jpg';

  const is60Selected = selected?.id === p60?.id;

  return (
    <div className="group relative flex flex-col bg-white rounded-2xl border border-stone-200 overflow-hidden transition-all duration-300 hover:shadow-card-hover hover:border-botanical/50">
      {/* Product Image Area */}
      <div className="relative block w-full aspect-square bg-[#FAF8F5] overflow-hidden p-1.5 sm:p-2">
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between pointer-events-none">
          {product.isBestseller ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase bg-forest text-white shadow-xs">
              BESTSELLER
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase bg-stone-800 text-white shadow-xs">
              AYURVEDIC
            </span>
          )}
          {pricing.valid && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase bg-emerald-600 text-white shadow-xs">
              <Award size={11} />
              <span>60-day Best Value</span>
            </span>
          )}
        </div>

        <Link
          href={`/product/${product.slug}`}
          prefetch={false}
          onClick={handleCardSelect}
          className="relative block w-full h-full"
        >
          <div className="relative w-full h-full transition-transform duration-500 ease-out group-hover:scale-105">
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              priority={priority}
              className="object-contain w-full h-full"
            />
          </div>
        </Link>
      </div>

      {/* Body */}
      <div className="flex flex-col flex-grow p-2 sm:p-4 bg-white space-y-2 sm:space-y-3">
        <h3 className="font-heading font-bold text-[15px] sm:text-base md:text-lg text-forest group-hover:text-botanical transition-colors line-clamp-2 min-h-[2.85rem] leading-snug">
          <Link href={`/product/${product.slug}`} onClick={handleCardSelect}>
            {product.name}
          </Link>
        </h3>

        {/* Rating row (live review count) - hidden when the live CMS
            reports no reviews, so the card never shows "0.0 (0)". */}
        {product.reviewCount > 0 && (
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-charcoal">
            <div className="flex items-center text-botanical font-bold gap-1">
              <Star size={12} className="fill-botanical text-botanical flex-shrink-0" />
              <span>{(product.rating || 0).toFixed(1)}</span>
            </div>
            <span className="text-stone-600 font-semibold text-[11px] sm:text-xs">
              ({product.reviewCount})
            </span>
          </div>
        )}

        {/* Pack selector: both options, 60-day featured/default */}
        {p30 || p60 ? (
          <div className="grid grid-cols-1 gap-1.5 pt-1">
            {[p60, p30].filter(Boolean).map((pack) => {
              if (!pack) return null;
              const isThis = selected?.id === pack.id;
              const isSixty = isDayPack(pack.name, 60);
              const days = packDaysFromName(pack.name);
              const cpd = days && pack.price ? Math.round(pack.price / days) : null;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelected(pack);
                  }}
                  className={`relative flex items-center justify-between gap-2 w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] sm:text-xs transition-all ${
                    isThis
                      ? 'border-emerald-600 bg-emerald-50/70 font-bold text-forest'
                      : 'border-stone-200 bg-stone-50 text-charcoal/80 hover:border-stone-300'
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {isSixty ? '60-Day Course' : '30-Day Pack'}
                    {isSixty && pricing.valid && (
                      <span className="ml-1.5 px-1 py-0.5 rounded text-[8px] font-bold bg-emerald-600 text-white uppercase tracking-wide align-middle">
                        Best Value
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {cpd && <span className="text-emerald-800 font-semibold">₹{cpd}/day</span>}
                    <span className="font-bold text-forest">
                      ₹{Math.round(pack.price ?? 0).toLocaleString('en-IN')}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Savings message (live-computed) */}
        {pricing.valid && pricing.savingsVsTwo30 > 0 && (
          <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] sm:text-xs font-semibold text-emerald-900">
            <Award size={12} className="shrink-0 text-emerald-700" />
            <span>
              Save ₹{pricing.savingsVsTwo30.toLocaleString('en-IN')} vs. two 30-day packs.
            </span>
          </div>
        )}

        {/* Price Row (selected pack) */}
        <div className="pt-0.5 flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
          <span className="font-heading font-bold text-lg md:text-xl text-forest">
            ₹{Math.round(selected?.price ?? product.price).toLocaleString('en-IN')}
          </span>
          {is60Selected && pricing.valid && pricing.price60 > 0 && (
            <span className="text-[11px] sm:text-sm text-stone-500 font-normal">
              {perDay ? <span className="text-emerald-700 font-semibold">₹{perDay}/day</span> : null}
            </span>
          )}
        </div>

        {/* Add to Cart (books the chosen pack) */}
        <div className="pt-1.5">
          <button
            onClick={handleQuickAdd}
            disabled={!product.inStock}
            aria-label={`Add ${product.name} to cart`}
            className={`w-full h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold uppercase tracking-tight whitespace-nowrap transition-all duration-200 shadow-xs active:scale-[0.98] ${
              !product.inStock
                ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                : isAdded
                  ? 'bg-forest text-white'
                  : 'bg-botanical hover:bg-forest text-white'
            }`}
          >
            {!product.inStock ? (
              <span className="whitespace-nowrap">Out of Stock</span>
            ) : isAdded ? (
              <>
                <Check size={14} className="flex-shrink-0" />
                <span className="whitespace-nowrap">Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag size={14} className="flex-shrink-0" />
                <span className="whitespace-nowrap">Add {is60Selected ? '60-Day' : '30-Day'} to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
