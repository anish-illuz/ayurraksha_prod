'use client';

import React, { createContext, useContext, useState } from 'react';
import { Product, PackOption } from '@/types/product';
import { useCart } from '@/lib/cartContext';
import { formatPackMeasurement } from '@/lib/formatPack';
import {
  BOOZLIV_SLUG,
  isDayPack,
  computeBoozlivPricing,
  type BoozlivPricing,
} from '@/lib/boozliv';

interface PDPContextType {
  product: Product;
  hasVariants: boolean;
  packOptions: PackOption[];
  selectedPack: PackOption;
  selectedPackId: string;
  setSelectedPackId: (id: string) => void;
  quantity: number;
  setQuantity: React.Dispatch<React.SetStateAction<number>>;
  incrementQuantity: () => void;
  decrementQuantity: () => void;
  currentPrice: number;
  currentRegularPrice: number;
  currentDiscount: number;
  unitPrice: number;
  totalPrice: number;
  isSecondVariant: boolean;
  savingsAmount: number;
  isAvailable: boolean;
  isAdded: boolean;
  handleAddToCart: () => void;
  /** True when the sticky mobile add-to-cart bar is on screen, so the inline
      mobile purchase row can hide itself and the page never shows two
      add-to-cart buttons at once. */
  stickyBarVisible: boolean;
  setStickyBarVisible: (visible: boolean) => void;
  /** BoozLiv-only derived pricing figures; null for every other product. */
  boozlivPricing: BoozlivPricing | null;
  /** True only for the boozliv product. */
  isBoozliv: boolean;
}

const PDPContext = createContext<PDPContextType | undefined>(undefined);

export const PDPProvider: React.FC<{
  product: Product;
  children: React.ReactNode;
}> = ({ product, children }) => {
  const { addToCart } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  // Requirement: Display variants ONLY when available and configured in the backend (cms)
  // Backend is the single source of truth. Simple products must be displayed as simple products without artificial variants.
  const hasVariants = Boolean(product.variants && product.variants.length > 0);

  const packOptions: PackOption[] = hasVariants
    ? product.variants.map((v, idx) => ({
        id: v.slug || String(v.id || idx),
        name: v.name,
        subtitle: (v as any).attributes ? Object.values((v as any).attributes).join(', ') : (formatPackMeasurement(product.specNetQuantity) || ''),
        price: v.price ?? product.price,
        regularPrice: v.regularPrice ?? v.price ?? product.price,
        // Amount-based badge ("Save ₹200"), not a rounded percentage: a 30-day
        // pack at ₹2,400 vs ₹2,600 is a 7.7% saving, so "Save 8%" misstates it.
        discountBadge:
          v.regularPrice && v.price && v.regularPrice > v.price
            ? `Save ₹${Math.round(v.regularPrice - v.price).toLocaleString('en-IN')}`
            : undefined,
        isDefault: v.default || idx === 0,
        packCount: 1,
        inStock: v.inStock,
      }))
    : [];

  const isBoozliv = product.slug === BOOZLIV_SLUG;

  const defaultPack: PackOption = hasVariants && packOptions.length > 0
    ? (
      // BoozLiv requirement: the 60-day pack is the pre-selected default so the
      // customer lands on the best-value course. Every other product keeps the
      // backend-driven default (default-flagged in-stock pack, else first in
      // stock, else first).
      (isBoozliv ? packOptions.find((p) => isDayPack(p.name, 60) && p.inStock !== false) : undefined) ||
      packOptions.find((p) => p.isDefault && p.inStock !== false) ||
      packOptions.find((p) => p.inStock !== false) ||
      packOptions[0]
    )
    : {
        id: 'simple',
        name: 'Standard',
        subtitle: formatPackMeasurement(product.specNetQuantity) || '',
        price: product.price,
        regularPrice: product.regularPrice || product.price,
        isDefault: true,
        packCount: 1,
      };

  // BoozLiv-only display figures, derived from the LIVE 30/60-day pack prices
  // (single source of truth in lib/boozliv). Undefined for every other product,
  // so the PDP/checkout surfaces stay untouched outside BoozLiv.
  const boozlivPricing: BoozlivPricing | null = isBoozliv
    ? (() => {
        const p30 = packOptions.find((p) => isDayPack(p.name, 30))?.price;
        const p60 = packOptions.find((p) => isDayPack(p.name, 60))?.price;
        return computeBoozlivPricing(p30, p60);
      })()
    : null;

  const [selectedPackId, setSelectedPackIdState] = useState<string>(defaultPack.id);
  const [quantity, setQuantity] = useState<number>(1);
  // Shared with the sticky mobile bar: when it is on screen the inline mobile
  // purchase row hides so the page never shows two add-to-cart buttons at once.
  const [stickyBarVisible, setStickyBarVisible] = useState(false);

  const selectedPack = hasVariants && packOptions.length > 0
    ? (packOptions.find((p) => p.id === selectedPackId) || defaultPack)
    : defaultPack;

  const setSelectedPackId = (id: string) => {
    // Never allow selecting an out-of-stock variant (requirement: prevent adding it to cart).
    const target = packOptions.find((p) => p.id === id);
    if (target && target.inStock === false) return;
    setSelectedPackIdState(id);
  };

  // Pricing calculations
  // Single/Simple Product: unit price = product.price, total = product.price * quantity
  // Variable Product: unit price = variant.price, total = variant.price * quantity
  const unitPrice = selectedPack.price;
  const currentPrice = selectedPack.price;
  const currentRegularPrice = selectedPack.regularPrice || selectedPack.price;
  const currentDiscount = currentRegularPrice > currentPrice
    ? Math.round(((currentRegularPrice - currentPrice) / currentRegularPrice) * 100)
    : 0;

  const totalPrice = unitPrice * quantity;
  const savingsAmount = Math.max(0, (currentRegularPrice - currentPrice) * quantity);

  // Backward compatibility flag for components expecting boolean
  const isSecondVariant = false;

  const incrementQuantity = () => {
    setQuantity((q) => q + 1);
  };

  const decrementQuantity = () => {
    setQuantity((q) => Math.max(1, q - 1));
  };

  // Stock reflects the selected variant for variable products; the parent flag for simple ones.
  const isAvailable = hasVariants ? selectedPack.inStock !== false : product.inStock;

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
      currentRegularPrice
    );
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  return (
    <PDPContext.Provider
      value={{
        product,
        hasVariants,
        packOptions,
        selectedPack,
        selectedPackId,
        setSelectedPackId,
        quantity,
        setQuantity,
        incrementQuantity,
        decrementQuantity,
        currentPrice,
        currentRegularPrice,
        currentDiscount,
        unitPrice,
        totalPrice,
        isSecondVariant,
        savingsAmount,
        isAvailable,
        isAdded,
        handleAddToCart,
        stickyBarVisible,
        setStickyBarVisible,
        boozlivPricing,
        isBoozliv,
      }}
    >
      {children}
    </PDPContext.Provider>
  );
};

export const usePDP = (): PDPContextType => {
  const context = useContext(PDPContext);
  if (!context) {
    throw new Error('usePDP must be used within a PDPProvider');
  }
  return context;
};
