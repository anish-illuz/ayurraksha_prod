'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, ShoppingBag, Check, Award, Plus, Minus } from 'lucide-react';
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
  const [quantity, setQuantity] = useState(1);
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
    // the WooCommerce order use the correct pack and quantity.
    addToCart(product, quantity, selected?.name, selected?.price, selected?.id);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setQuantity((prev) => prev + 1);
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
            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-bold tracking-wide uppercase bg-emerald-600 text-white shadow-xs whitespace-nowrap">
              <Award size={11} className="hidden sm:inline-block flex-shrink-0" />
              <span className="hidden sm:inline">60-Day Best Value</span>
              <span className="sm:hidden">Best Value</span>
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

      {/* Body — matches ProductCard vertical rhythm so all cards align horizontally */}
      <div className="flex flex-col flex-grow p-2 sm:p-4 bg-white gap-2 sm:gap-2.5">
        <h3 className="font-heading font-bold text-[15px] sm:text-base md:text-lg text-forest group-hover:text-botanical transition-colors line-clamp-2 min-h-[2.75rem] md:min-h-[3.15rem] leading-snug">
          <Link href={`/product/${product.slug}`} onClick={handleCardSelect}>
            {product.name}
          </Link>
        </h3>

        {/* Rating & Concern row (matches ProductCard) */}
        <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-charcoal">
          <div className="flex items-center text-botanical font-bold gap-1">
            <Star size={12} className="fill-botanical text-botanical flex-shrink-0" />
            <span>{(product.rating || 0).toFixed(1)}</span>
          </div>
          <span className="text-stone-600 font-semibold text-[11px] sm:text-xs">
            ({product.reviewCount})
          </span>
          {product.healthConcerns[0] && (
            <>
              <span className="text-stone-300">|</span>
              <span className="truncate max-w-[130px] font-medium text-stone-700 text-[11px] sm:text-xs">
                {product.healthConcerns[0]}
              </span>
            </>
          )}
        </div>

        {/* Compact single-row segmented variant selector — occupies the exact same
            vertical slot as the spec badge on sibling cards so row alignment holds */}
        {p30 || p60 ? (
          <div
            role="radiogroup"
            aria-label="Select pack size"
            className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-stone-100 border border-stone-200/90"
          >
            {[p60, p30].filter(Boolean).map((pack) => {
              if (!pack) return null;
              const isThis = selected?.id === pack.id;
              const isSixty = isDayPack(pack.name, 60);
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="radio"
                  aria-checked={isThis}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelected(pack);
                  }}
                  className={`flex items-center justify-center gap-1 h-7 px-1.5 sm:px-2 rounded-md text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                    isThis
                      ? 'bg-forest text-white shadow-xs'
                      : 'text-stone-700 hover:text-forest hover:bg-white/70'
                  }`}
                >
                  <span>{isSixty ? '60-Day' : '30-Day'}</span>
                  {isSixty && pricing.valid && (
                    <span
                      className={`hidden sm:inline-flex items-center px-1 py-0.5 rounded text-[9px] font-bold uppercase leading-none tracking-wide ${
                        isThis
                          ? 'bg-emerald-400/25 text-emerald-100'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      Best
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Bottom Price + Quantity Stepper + Add to Cart (anchored identically to ProductCard) */}
        <div className="mt-auto pt-1 space-y-2 sm:space-y-2.5">
          {/* Price Row (selected pack) */}
          <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
            <span className="font-heading font-bold text-lg md:text-xl text-forest">
              ₹{Math.round(selected?.price ?? product.price).toLocaleString('en-IN')}
            </span>
            {perDay && (
              <span className="text-[11px] sm:text-xs text-stone-500 font-medium">
                ₹{perDay}/day
              </span>
            )}
            {is60Selected && pricing.valid && pricing.savingsVsTwo30 > 0 && (
              <span
                title={`Save ₹${pricing.savingsVsTwo30.toLocaleString('en-IN')} vs. two 30-day packs`}
                className="text-[11px] sm:text-xs font-bold text-botanical"
              >
                Save ₹{pricing.savingsVsTwo30.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {/* Quantity Stepper + Primary Add to Cart Action Row (same as ProductCard) */}
          <div className="pt-0.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2">
            {/* Quantity + / - Stepper */}
            <div className="flex items-center justify-between border border-stone-300 rounded-lg sm:rounded-xl bg-stone-50 overflow-hidden flex-shrink-0 h-8 sm:h-10 w-full sm:w-[84px]">
              <button
                onClick={handleDecrement}
                aria-label="Decrease quantity"
                className="w-8 sm:w-7 h-full flex items-center justify-center text-stone-700 hover:bg-stone-200 active:scale-90 transition-all disabled:opacity-40"
                disabled={quantity <= 1 || !product.inStock}
              >
                <Minus size={11} />
              </button>
              <span className="flex-1 text-center text-xs sm:text-sm font-bold text-forest select-none">
                {quantity}
              </span>
              <button
                disabled={!product.inStock}
                onClick={handleIncrement}
                aria-label="Increase quantity"
                className="w-8 sm:w-7 h-full flex items-center justify-center text-stone-700 hover:bg-stone-200 active:scale-90 transition-all"
              >
                <Plus size={11} />
              </button>
            </div>

            {/* Primary Add to Cart CTA Button */}
            <button
              onClick={handleQuickAdd}
              disabled={!product.inStock}
              aria-label={`Add ${product.name} to cart`}
              className={`w-full sm:flex-1 min-w-0 h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold uppercase tracking-tight whitespace-nowrap transition-all duration-200 shadow-xs active:scale-[0.98] ${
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
                  <span className="whitespace-nowrap">Add to Cart</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
