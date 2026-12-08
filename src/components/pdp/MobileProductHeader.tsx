'use client';

import React from 'react';
import { ShoppingBag, Check, Plus, Minus } from 'lucide-react';
import { Product } from '@/types/product';
import { RatingStars } from '@/components/RatingStars';
import { usePDP } from '@/context/PDPContext';
import { formatPackMeasurement } from '@/lib/formatPack';
import { isDayPack, packDaysFromName } from '@/lib/boozliv';

interface MobileProductHeaderProps {
  product: Product;
}

export const MobileProductHeader: React.FC<MobileProductHeaderProps> = ({ product }) => {
  const {
    hasVariants,
    packOptions,
    selectedPack,
    selectedPackId,
    setSelectedPackId,
    quantity,
    incrementQuantity,
    decrementQuantity,
    currentPrice,
    currentRegularPrice,
    totalPrice,
    isSecondVariant,
    savingsAmount,
    isAvailable,
    isAdded,
    handleAddToCart,
    stickyBarVisible,
    boozlivPricing,
    isBoozliv,
  } = usePDP();

  const categoryName = product.categories[0] || '';

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-2xs">
      {/* Category Eyebrow (SKU now lives inside Product Specifications) */}
      <div className="mb-2">
        {categoryName && (
          <span className="text-xs font-bold text-botanical uppercase tracking-wider">
            {categoryName}
          </span>
        )}
      </div>

      {/* Product Title */}
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-deepgreen sm:text-forest leading-tight mb-1.5">
        {product.name}
      </h1>

      {/* Rating & Review Count - live WooCommerce review total from the CMS;
          no hardcoded default. Review-less products show 0 (0 reviews). */}
      <div className="flex items-center gap-2 mb-2.5">
        <RatingStars rating={product.rating} reviewCount={product.reviewCount} size={15} showText={false} />
        <span className="text-xs sm:text-sm text-charcoal font-semibold">
          {product.rating} ({product.reviewCount} reviews)
        </span>
      </div>

      {/* Key Benefit Summary - live CMS excerpt (16px, solid black) */}
      {product.shortDescription && (
        <p className="text-base text-black leading-relaxed font-sans mb-3.5">
          {product.shortDescription}
        </p>
      )}

      {/* Synchronized Variant Selector Cards - Only when backend-configured variants exist */}
      {hasVariants && packOptions.length > 1 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3.5">
            {packOptions.map((pack) => {
              const isSelected = selectedPackId === pack.id;
              const isOutOfStock = pack.inStock === false;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setSelectedPackId(pack.id)}
                  disabled={isOutOfStock}
                  className={`relative py-2.5 px-3 rounded-xl text-left border transition-all text-xs sm:text-sm flex items-center justify-between ${
                    isOutOfStock
                      ? 'border-stone-200 bg-stone-50 opacity-50 cursor-not-allowed'
                      : isSelected
                        ? 'border-botanical bg-emerald-50/70 font-bold text-forest shadow-2xs'
                        : 'border-stone-200 bg-stone-50/60 text-charcoal/80 hover:bg-stone-100/70'
                  }`}
                >
                  {isOutOfStock && (
                    <span className="absolute -top-1.5 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-stone-200 text-stone-600 whitespace-nowrap">
                      Out of stock
                    </span>
                  )}
                  {isBoozliv && isDayPack(pack.name, 60) && !isOutOfStock && (
                    <span className="absolute -top-1.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-600 text-white whitespace-nowrap">
                      Best Value – Most Chosen
                    </span>
                  )}
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[14px] sm:text-sm font-bold ${isOutOfStock ? 'text-stone-400 line-through' : 'text-black'}`}>
                        {formatPackMeasurement(pack.name)}
                      </span>
                      {!isOutOfStock && pack.discountBadge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 shrink-0 whitespace-nowrap">
                          {pack.discountBadge}
                        </span>
                      )}
                    </div>
                    {isBoozliv && !isOutOfStock && (() => {
                      const days = packDaysFromName(pack.name);
                      const perDay = days && pack.price ? Math.round(pack.price / days) : null;
                      return perDay ? (
                        <span className="block text-[10px] font-semibold text-emerald-800">₹{perDay}/day</span>
                      ) : null;
                    })()}
                  </div>
                  <span className={`font-bold shrink-0 whitespace-nowrap ${isOutOfStock ? 'text-stone-400' : 'text-forest'}`}>
                    ₹{pack.price.toLocaleString('en-IN')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* BoozLiv-only: the two-30-day-pack savings callout. */}
          {isBoozliv && boozlivPricing?.valid && boozlivPricing.savingsVsTwo30 > 0 && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] sm:text-[12px] font-semibold text-emerald-900 mb-3.5">
              <span>Save ₹{boozlivPricing.savingsVsTwo30.toLocaleString('en-IN')} vs. two 30-day packs.</span>
            </div>
          )}
        </>
      )}

      {/* Price Box + Quantity Stepper + Add to Cart Action Row. Hidden on
          mobile while the sticky bottom bar is on screen, so the page never
          shows two add-to-cart buttons at once (task: duplicate mobile CTA). */}
      <div className={stickyBarVisible ? 'hidden' : 'space-y-3 pt-3 border-t border-stone-100'}>
        {/* Compact Price Row: Price + Original Price + Savings + Stock */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1.5">
          <div className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-serif font-bold text-forest">
              ₹{totalPrice.toLocaleString('en-IN')}
            </span>
            {currentRegularPrice * quantity > totalPrice && (
              <span className="text-sm text-stone-400 line-through">
                ₹{(currentRegularPrice * quantity).toLocaleString('en-IN')}
              </span>
            )}
            {savingsAmount > 0 && (
              <span className="text-xs font-bold text-emerald-800">
                Save ₹{savingsAmount.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <span className="text-[14px] sm:text-xs text-emerald-800 font-semibold">
            {isAvailable ? 'In Stock • Free shipping on prepaid orders' : 'Out of Stock'}
          </span>
        </div>

        {/* Trust line next to the price (BoozLiv only - COD is free on both
            packs here; other products still carry the COD delivery charge). */}
        {isBoozliv && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold text-forest">
            <span>Free COD</span>
            <span aria-hidden className="text-stone-300">•</span>
            <span>7-day return</span>
            <span aria-hidden className="text-stone-300">•</span>
            <span>ships in 24 hrs</span>
          </div>
        )}

        {/* Quantity Stepper & Add to Cart Controls. Stacked on the smallest
            screens so the Add to Cart button keeps full width; side-by-side
            from xs (320px+) once there is room. */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Quantity Stepper */}
          {isAvailable && (
            <div className="flex items-center justify-center sm:justify-start border border-stone-200 rounded-xl bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={decrementQuantity}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="p-2.5 text-stone-600 hover:bg-stone-100 disabled:opacity-40 transition-colors"
              >
                <Minus size={15} />
              </button>
              <span className="w-8 text-center text-sm font-bold text-charcoal">
                {quantity}
              </span>
              <button
                type="button"
                onClick={incrementQuantity}
                aria-label="Increase quantity"
                className="p-2.5 text-stone-600 hover:bg-stone-100 transition-colors"
              >
                <Plus size={15} />
              </button>
            </div>
          )}

          {/* Prominent Add to Cart Button */}
          {isAvailable ? (
            <button
              type="button"
              onClick={handleAddToCart}
              className={`flex-grow inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-bold transition-all shadow-xs active:scale-98 ${
                isAdded
                  ? 'bg-forest text-white'
                  : 'bg-[#16382C] hover:bg-[#0E251D] text-white'
              }`}
            >
              {isAdded ? (
                <>
                  <Check size={16} />
                  <span>Added!</span>
                </>
              ) : (
                <>
                  <ShoppingBag size={16} />
                  <span>Add to Cart • ₹{totalPrice.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          ) : (
            <button
              disabled
              className="flex-grow py-3 px-5 rounded-xl text-xs sm:text-sm font-semibold bg-stone-200 text-stone-500 cursor-not-allowed"
            >
              Out of Stock
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
