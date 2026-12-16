'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingBag, Check } from 'lucide-react';
import { Product } from '@/types/product';
import { usePDP } from '@/context/PDPContext';

interface StickyMobileBarProps {
  product: Product;
}

export const StickyMobileBar: React.FC<StickyMobileBarProps> = ({ product }) => {
  const {
    hasVariants,
    selectedPack,
    quantity,
    totalPrice,
    isAvailable,
    isAdded,
    handleAddToCart,
    setStickyBarVisible,
  } = usePDP();

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show when scrolled down past 450px
      setIsVisible(window.scrollY > 450);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keep the inline mobile purchase row and this sticky bar mutually
  // exclusive so the page never shows two add-to-cart buttons at once.
  useEffect(() => {
    setStickyBarVisible(isVisible);
  }, [isVisible, setStickyBarVisible]);

  if (!isVisible) return null;

  const packLabel =
    hasVariants && selectedPack?.name
      ? quantity > 1
        ? `${selectedPack.name} × ${quantity}`
        : selectedPack.name
      : quantity > 1
        ? `${product.name} × ${quantity}`
        : product.name;

  const formattedTotal = `₹${totalPrice.toLocaleString('en-IN')}`;

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E7E5E4] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-lg flex items-center justify-between gap-3">
      <div className="flex flex-col leading-tight min-w-0 max-w-[42%]">
        <span className="text-[11px] text-[#464744] font-semibold truncate">
          {packLabel}
        </span>
        <span className="text-lg font-bold text-[#26352D] tabular-nums">
          {isAvailable ? formattedTotal : 'Out of Stock'}
        </span>
      </div>

      {isAvailable ? (
        <button
          type="button"
          onClick={handleAddToCart}
          className={`flex-1 h-11 rounded-full text-sm font-semibold flex items-center justify-center gap-2 tabular-nums transition-colors active:scale-[0.99] ${
            isAdded
              ? 'bg-emerald-600 text-white'
              : 'bg-[#17362B] hover:bg-[#2E4D41] text-white'
          }`}
        >
          {isAdded ? (
            <>
              <Check size={16} className="shrink-0" />
              <span>Added to Cart</span>
            </>
          ) : (
            <>
              <ShoppingBag size={16} className="shrink-0" />
              <span>Add to Cart • {formattedTotal}</span>
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="flex-1 h-11 rounded-full bg-stone-200 text-stone-500 text-sm font-semibold flex items-center justify-center cursor-not-allowed"
        >
          Out of Stock
        </button>
      )}
    </div>
  );
};
