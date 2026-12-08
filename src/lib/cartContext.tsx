'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '@/types/product';
import { getProductById } from '@/lib/products';
import { trackAddToCart as dispatchAddToCart, trackRemoveFromCart as dispatchRemoveFromCart } from '@/lib/storefrontAnalytics';
import {
  comboSubtotalPaise as computeComboSubtotalPaise,
  comboDiscountPercent as computeComboDiscountPercent,
  comboDiscountRupees as computeComboDiscountRupees,
} from '@/lib/comboPricing';
import { isDayPack, isBoozliv30DayPack, isBoozliv60DayPack, codFeeWaived } from '@/lib/boozliv';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  comboSubtotal: number;
  comboDiscount: number;
  comboDiscountPercent: number;
  totalPayable: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addToCart: (
    product: Product,
    quantity?: number,
    selectedVariant?: string,
    variantPrice?: number,
    variantId?: number,
    packCount?: number,
    isComboItem?: boolean,
    isSecondVariantOffer?: boolean,
    originalUnitPrice?: number,
    cmsProductName?: string
  ) => void;
  updateQuantity: (productId: number, quantity: number, variant?: string) => void;
  removeFromCart: (productId: number, variant?: string) => void;
  clearCart: () => void;
  /**
   * BoozLiv-only upgrade: replaces the 30-day BoozLiv pack in the cart with
   * the 60-day pack (same quantity), updating the variant, price and total in
   * place. No-op when the cart has no 30-day BoozLiv line.
   */
  upgradeBoozlivTo60Day: () => boolean;
  /** True when a 30-day BoozLiv pack is in the cart (the upgrade-prompt case). */
  hasBoozliv30Day: boolean;
  /** True when the 60-day COD-fee waiver applies to this cart (task 4.2). */
  boozlivCodWaiver: boolean;
  checkoutUrl: string;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = 'ayurraksha_cart_v2';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load cart from localStorage after mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed.flatMap((item: CartItem) => {
          const product = item.product?.cmsProductId ? item.product : getProductById(item.product?.id);
          if (!product?.inStock || !Number.isInteger(item.quantity) || item.quantity < 1) return [];

          // 1. Check if matching WooCommerce variant exists
          const variant = product.variants && product.variants.length > 0 ? product.variants.find(
            (v) => item.variantId !== undefined ? v.id === item.variantId : v.name === item.selectedVariant
          ) : undefined;

          let selectedVariant = item.selectedVariant;
          let variantPrice = item.variantPrice ?? product.price;
          let variantId = item.variantId;
          let isSecondVariantOffer = false;

          if (variant) {
            if (variant.inStock === false) return [];
            selectedVariant = variant.name;
            variantId = variant.id;
            variantPrice = item.variantPrice ?? variant.price ?? product.price;
          } else if (product.variants && product.variants.length > 0) {
            if (item.variantId !== undefined || item.selectedVariant) return [];
            const fallback = product.variants.find((v) => v.default && v.inStock !== false) || product.variants.find((v) => v.inStock !== false) || product.variants[0];
            if (fallback.inStock === false) return [];
            selectedVariant = fallback.name;
            variantId = fallback.id;
            variantPrice = item.variantPrice ?? fallback.price ?? product.price;
          } else {
            // Simple product without backend-configured variants. Prefer the
            // persisted live (WooCommerce) price captured when the item was
            // added; fall back to the static bundled price only if absent.
            selectedVariant = undefined;
            variantId = undefined;
            variantPrice = item.variantPrice ?? product.price;
          }

          return [{
            ...item,
            product,
            selectedVariant,
            variantId,
            variantPrice,
            isSecondVariantOffer,
            originalUnitPrice: item.originalUnitPrice ?? product.price,
          }];
        }));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setMounted(true);
  }, []);

  // Save cart to localStorage on change
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  }, [items, mounted]);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = items.reduce((sum, item) => {
    const itemPrice = item.variantPrice ?? item.product.price;
    return sum + itemPrice * item.quantity;
  }, 0);

  // Combo Builder eligible cart value and discounts.
  // WooCommerce percent coupons book the discount in PAISE (e.g. 15% of
  // 799800p = 119970p), so the combo subtotal is tracked in paise and the
  // discount exposed paise-exact — this keeps the front-end display, the
  // Razorpay charge and the WooCommerce order total reconciled.
  // The tier rule lives in lib/comboPricing (shared with the order route):
  // - Combo value above ₹3,000 -> 10% off (applied as coupon COMBO3000)
  // - Combo value above ₹5,000 -> 15% off (applied as coupon COMBO5000)
  // Applies dynamically, single tier only, never stacked.
  const comboSubtotal = computeComboSubtotalPaise(
    items.map((i) => ({
      price: i.variantPrice ?? i.product.price,
      quantity: i.quantity,
      isComboItem: i.isComboItem,
    })),
  );

  // comboSubtotal is in paise.
  const comboDiscountPercent = computeComboDiscountPercent(comboSubtotal);
  const comboDiscount = computeComboDiscountRupees(comboSubtotal);
  const totalPayable = Math.max(0, subtotal - comboDiscount);

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen((prev) => !prev);

  const addToCart = (
    product: Product,
    quantity = 1,
    selectedVariant?: string,
    variantPrice?: number,
    variantId?: number,
    packCount?: number,
    isComboItem = false,
    isSecondVariantOffer = false,
    originalUnitPrice?: number,
    cmsProductName?: string
  ) => {
    const canonical = product.cmsProductId ? product : getProductById(product.id);
    if (!canonical?.inStock || !Number.isInteger(quantity) || quantity < 1) return;
    product = canonical;

    // 1. Check if matching WooCommerce variant exists
    const variant = product.variants && product.variants.length > 0 ? product.variants.find(
      (v) => variantId !== undefined ? v.id === variantId : v.name === selectedVariant
    ) : undefined;

    if (variant) {
      if (variant.inStock === false) return;
      selectedVariant = variant.name;
      variantId = variant.id;
      variantPrice = variantPrice ?? variant.price;
    } else if (product.variants && product.variants.length > 0) {
      if (variantId !== undefined || selectedVariant) return;
      // Variable product with no explicit selection: default to the first in-stock variation
      // so the correct variation id and price are always used (Woo requires a variation for variable products).
      const fallback = product.variants.find((v) => v.default && v.inStock !== false) || product.variants.find((v) => v.inStock !== false) || product.variants[0];
      if (fallback.inStock === false) return;
      selectedVariant = fallback.name;
      variantId = fallback.id;
      variantPrice = variantPrice ?? fallback.price;
    } else {
      // Simple product without backend-configured variants.
      // Prefer the live (WooCommerce) price passed by the caller — e.g. the
      // combo builder — so the cart shows exactly what the builder displayed.
      // Fall back to the static bundled price only when none was provided.
      selectedVariant = undefined;
      variantId = undefined;
      variantPrice = variantPrice ?? product.price;
    }

    packCount = 1;
    isSecondVariantOffer = false;

    originalUnitPrice = originalUnitPrice ?? product.price;

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.product.id === product.id && i.selectedVariant === selectedVariant
      );
      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex] = { ...next[existingIndex], product };
        next[existingIndex].quantity += quantity;
        if (variantPrice !== undefined) next[existingIndex].variantPrice = variantPrice;
        if (variantId !== undefined) next[existingIndex].variantId = variantId;
        if (packCount !== undefined) next[existingIndex].packCount = packCount;
        if (isComboItem) next[existingIndex].isComboItem = true;
        if (isSecondVariantOffer) next[existingIndex].isSecondVariantOffer = true;
        next[existingIndex].originalUnitPrice = originalUnitPrice;
        if (cmsProductName) next[existingIndex].cmsProductName = cmsProductName;
        return next;
      }
      return [
        ...prev,
        {
          product,
          quantity,
          selectedVariant,
          variantPrice,
          variantId,
          packCount,
          isComboItem,
          isSecondVariantOffer,
          originalUnitPrice,
          cmsProductName: cmsProductName || undefined,
        },
      ];
    });
    dispatchAddToCart(product, quantity, selectedVariant, variantPrice);
    setIsCartOpen(true);
  };

  const updateQuantity = (productId: number, quantity: number, variant?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variant);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id === productId && item.selectedVariant === variant) {
          return { ...item, quantity };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId: number, variant?: string) => {
    const itemToRemove = items.find(
      (item) => item.product.id === productId && item.selectedVariant === variant
    );
    if (itemToRemove) {
      dispatchRemoveFromCart(itemToRemove.product, itemToRemove.quantity, itemToRemove.selectedVariant);
    }
    setItems((prev) =>
      prev.filter(
        (item) => !(item.product.id === productId && item.selectedVariant === variant)
      )
    );
  };

  const clearCart = () => setItems([]);

  // BoozLiv-only upgrade (task 4.1): replace the 30-day BoozLiv pack with the
  // 60-day pack, keeping the same quantity. Only ever acts on the BoozLiv 30-day
  // line — no other product is touched. Returns whether an upgrade happened.
  const upgradeBoozlivTo60Day = (): boolean => {
    const target = items.find(isBoozliv30DayPack);
    if (!target) return false;
    const boozlivProduct = target.product;
    // Resolve the live 60-day variation (by pack name) so the cart books the
    // correct variation id and price.
    const v60 = boozlivProduct.variants?.find((v) => isDayPack(v.name, 60));
    if (!v60 || v60.inStock === false) return false;
    setItems((prev) =>
      prev.map((item) => {
        if (!isBoozliv30DayPack(item)) return item;
        const next: CartItem = {
          ...item,
          selectedVariant: v60.name,
          variantId: v60.id,
          variantPrice: v60.price ?? item.variantPrice,
        };
        return next;
      })
    );
    // Open the cart so the customer sees the 60-day pack replace the 30-day one
    // with the updated total, immediately (task 4.1: "update the cart price and
    // product details immediately after the upgrade").
    setIsCartOpen(true);
    return true;
  };

  // BoozLiv-only derived flags, recomputed from the current items.
  const hasBoozliv30Day = items.some(isBoozliv30DayPack);
  const boozlivCodWaiver = codFeeWaived(
    items.map((i) => ({ product: { slug: i.product.slug }, selectedVariant: i.selectedVariant })),
  );

  // In-site checkout URL
  const checkoutUrl = '/checkout';

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        comboSubtotal,
        comboDiscount,
        comboDiscountPercent,
        totalPayable,
        isCartOpen,
        openCart,
        closeCart,
        toggleCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        upgradeBoozlivTo60Day,
        hasBoozliv30Day,
        boozlivCodWaiver,
        checkoutUrl,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
