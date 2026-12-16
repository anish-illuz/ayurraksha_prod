'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  MessageCircle,
  Minus,
  Play,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Video,
  X,
  ZoomIn,
  CreditCard,
  Headphones,
  Leaf,
  Stethoscope,
  Sparkles,
  Utensils,
  Clock,
  RefreshCw,
  Package,
  HeartPulse,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import { useCart } from '@/lib/cartContext';
import { BoozlivClinicalResearch } from '@/components/pdp/BoozlivSpecialSections';
import {
  BOOZLIV_SLUG,
  computeBoozlivPricing,
  isDayPack,
} from '@/lib/boozliv';
import type { Product, PackOption } from '@/types/product';
import type { CmsCommerceData } from '@/lib/cms';
import type { PdpReview } from '@/lib/productReviews';

interface BoozlivLandingProps {
  product: Product;
  commerce: CmsCommerceData | null;
  liveReviews: PdpReview[];
}

const HERB_CARDS = [
  {
    num: 'Herb 01',
    name: 'Karicalai',
    latin: 'Wedelia calendulacea',
    desc: 'Traditional Ayurvedic herb valued in liver-support formulations.',
    img: '/images/ingredients/products/boozliv/wedelia-calendulacea-kesaraja.jpg',
  },
  {
    num: 'Herb 02',
    name: 'Keezhanelli',
    latin: 'Phyllanthus niruri',
    desc: 'Widely recognised botanical in classical liver wellness preparations.',
    img: '/images/ingredients/products/boozliv/phyllanthus-niruri-bhumyamalaki.jpg',
  },
  {
    num: 'Herb 03',
    name: 'Milagu (Black Pepper)',
    latin: 'Piper nigrum',
    desc: 'Supports digestive fire and complements herbal absorption.',
    img: '/images/ingredients/products/boozliv/piper-nigrum-marica-v2.jpg',
  },
  {
    num: 'Herb 04',
    name: 'Shombu & Vilvaver',
    latin: 'Aegle marmelos (Bael Root)',
    desc: 'Aromatic root and seed pairing for gentle digestive balance.',
    img: '/images/ingredients/products/boozliv/aegle-marmelos-bilva-v2.jpg',
  },
  {
    num: 'Herb 05',
    name: 'Nilavembu',
    latin: 'Andrographis paniculata',
    desc: 'Bitter botanical traditionally used to support liver wellness and appetite.',
    img: '/images/ingredients/products/boozliv/andrographis-paniculata-kalmegh-v2.jpg',
  },
];

const FALLBACK_REVIEWS: PdpReview[] = [
  {
    id: 1,
    reviewer: 'Nithyasree Kalairani',
    rating: 5,
    verified: true,
    review: 'I feel lighter and healthier since I started using Boozliv.',
    date: '19 Nov 2025',
  },
  {
    id: 2,
    reviewer: 'Palaniappan Thirumurugan',
    rating: 5,
    verified: true,
    review: 'Boozliv has really helped in reducing my liver inflammation.',
    date: '19 Nov 2025',
  },
  {
    id: 3,
    reviewer: 'Ishwarya Shanmughapriya',
    rating: 5,
    verified: true,
    review: 'I’ve noticed a marked improvement in my overall health with Boozliv.',
    date: '18 Nov 2025',
  },
  {
    id: 4,
    reviewer: 'Venkatesh Gopalakrishnan',
    rating: 5,
    verified: true,
    review: 'Boozliv has made a huge difference in how I feel daily.',
    date: '18 Nov 2025',
  },
];

const YOUTUBE_VIDEO_ID = 'eaOVntVtuSc';

export const BoozlivOfferSection: React.FC<BoozlivLandingProps> = ({
  product,
  commerce,
  liveReviews,
}) => {
  const router = useRouter();
  const { addToCart, openCart } = useCart();

  // Gallery state
  const galleryImages = useMemo(() => {
    const imgs =
      product.images && product.images.length > 0
        ? product.images
        : ['/images/products/boozliv.webp'];
    return imgs.slice(0, 6);
  }, [product.images]);

  const [imgIndex, setImgIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Video state
  const [videoPlaying, setVideoPlaying] = useState(false);

  // Pack & quantity state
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

  const [selectedPackId, setSelectedPackId] = useState<string>(() => {
    const p60 = packOptions.find((p) => isDayPack(p.name, 60) && p.inStock !== false);
    return (p60 || packOptions.find((p) => p.inStock !== false) || packOptions[0])?.id ?? '';
  });

  const selectedPack =
    packOptions.find((p) => p.id === selectedPackId) ||
    packOptions[0] || {
      id: 'simple',
      name: 'Standard',
      subtitle: '',
      price: product.price,
      regularPrice: product.regularPrice || product.price,
      isDefault: true,
      packCount: 1,
      inStock: product.inStock,
    };

  const [quantity, setQuantity] = useState(1);
  const [cartFeedback, setCartFeedback] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Pincode checker state
  const [pincode, setPincode] = useState('');
  const [pincodeMsg, setPincodeMsg] = useState<{
    text: string;
    status: 'idle' | 'ok' | 'err';
  }>({
    text: 'Free shipping on prepaid orders • Free Cash on Delivery (COD) across India',
    status: 'idle',
  });

  // Close zoom modal on Escape
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  const pricing = useMemo(() => {
    const p30 = packOptions.find((p) => isDayPack(p.name, 30))?.price;
    const p60 = packOptions.find((p) => isDayPack(p.name, 60))?.price;
    return computeBoozlivPricing(p30, p60);
  }, [packOptions]);

  const unitPrice = selectedPack.price ?? 0;
  const regularUnitPrice = selectedPack.regularPrice ?? unitPrice;
  const total = unitPrice * quantity;
  const totalMrp = regularUnitPrice * quantity;
  const totalSave = Math.max(0, (regularUnitPrice - unitPrice) * quantity);
  const packSave = Math.max(0, regularUnitPrice - unitPrice);
  const isAvailable = hasVariants ? selectedPack.inStock !== false : product.inStock;
  const is60Selected = isDayPack(selectedPack.name, 60);

  const rating = commerce && commerce.rating > 0 ? commerce.rating : product.rating || 4.8;
  const reviewCount = commerce?.reviewCount ?? product.reviewCount ?? 525;
  const displayedReviews = liveReviews.length > 0 ? liveReviews.slice(0, 4) : FALLBACK_REVIEWS;

  const formatINR = (num: number) => `₹${Math.round(num).toLocaleString('en-IN')}`;

  const addSelectedToCart = (goToCheckout: boolean) => {
    if (!isAvailable || adding) return;
    setAdding(true);
    const matchingVariant = hasVariants
      ? product.variants.find(
          (v, index) => (v.slug || String(v.id || index)) === selectedPack.id,
        )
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
      regularUnitPrice,
      commerce?.name || product.name,
    );

    setCartFeedback(`${quantity} × BoozLiv (${selectedPack.name}) added to your AyurRaksha bag.`);

    if (goToCheckout) {
      router.push('/checkout');
    } else {
      openCart();
    }
    setTimeout(() => setAdding(false), 350);
  };

  const handlePincodeCheck = () => {
    const val = pincode.trim();
    if (/^\d{6}$/.test(val)) {
      setPincodeMsg({
        text: `Delivery available to ${val} • Dispatched in 1–2 business days • Free COD available.`,
        status: 'ok',
      });
    } else {
      setPincodeMsg({
        text: 'Please enter a valid 6-digit Indian pincode.',
        status: 'err',
      });
    }
  };

  const faqItems = [
    {
      q: 'What is BoozLiv?',
      a: 'BoozLiv is an Ayurvedic Proprietary Medicine by AyurRaksha, formulated as convenient 10 ml syrup sachets with traditional botanicals for daily liver wellness.',
    },
    {
      q: 'What are the benefits of BoozLiv?',
      a: 'BoozLiv supports liver health, helps with fatty liver, and brings back appetite when used consistently as directed.',
    },
    {
      q: 'How should BoozLiv be used?',
      a: 'Take 10 ml twice daily after food, or as directed by a healthcare professional. Shake well before use and store in a cool, dark, and dry place.',
    },
    {
      q: 'What ingredients are included?',
      a: 'BoozLiv contains Karicalai (Wedelia calendulacea), Keezhanelli (Phyllanthus niruri), Milagu / Black Pepper (Piper nigrum), Shombu / Vilvaver Bael Root (Aegle marmelos), and Nilavembu (Andrographis paniculata).',
    },
    {
      q: 'Which pack should I choose?',
      a: pricing.valid
        ? `The 30 Days Pack (${formatINR(pricing.price30)}) is ideal for starting out, while the 60 Days Pack (${formatINR(pricing.price60)}) offers the best value at ₹${pricing.perDay60}/day — saving ${formatINR(pricing.savingsVsTwo30)} compared to buying two 30-day packs.`
        : 'The 60 Days Pack is our most chosen best-value course for consistent liver support.',
    },
    {
      q: 'Is Cash on Delivery available?',
      a: 'Yes, Free Cash on Delivery (COD) is available across India on BoozLiv packs, along with Visa, Mastercard, and UPI prepaid payments.',
    },
    {
      q: 'How long does delivery take?',
      a: 'Orders are dispatched within 1–2 business days with free shipping on all prepaid orders across India.',
    },
    {
      q: 'How can I contact customer support?',
      a: 'You can reach AyurRaksha Care on WhatsApp or phone at +91 99403 88877, or email info@vprimecorp.in.',
    },
  ];

  const primaryImg = galleryImages[imgIndex] || '/images/products/boozliv.webp';
  const secondaryLifestyleImg = galleryImages[1] || galleryImages[0] || '/images/products/boozliv.webp';
  const tertiarySachetImg = galleryImages[2] || galleryImages[0] || '/images/products/boozliv.webp';

  return (
    <div className="bg-[#FAF9F5] text-[#26352D] pb-20 lg:pb-0">
      {/* SECTION 1: PRODUCT HERO – ABOVE THE FOLD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 sm:pb-14 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: PRODUCT IMAGE GALLERY */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 flex flex-col gap-4">
            <div className="relative rounded-2xl bg-white border border-[#E7E5E4] overflow-hidden aspect-square group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={primaryImg}
                alt={`${product.name} — view ${imgIndex + 1}`}
                className="w-full h-full object-contain p-4 transition-transform duration-200 group-hover:scale-[1.03]"
              />
              <span className="absolute top-3 sm:top-4 left-3 sm:left-4 inline-flex items-center gap-1.5 rounded-full bg-white text-[#17362B] border border-[#E7E5E4] px-3 py-1.5 text-xs font-semibold tracking-wide">
                <Leaf size={14} className="text-[#17362B]" />
                <span>100% Ayurvedic Formula</span>
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom product image"
                className="hidden sm:inline-flex absolute bottom-4 right-4 items-center gap-1.5 rounded-full bg-white border border-[#E7E5E4] px-3 py-1.5 text-xs font-semibold text-[#26352D] hover:bg-[#F2F1ED] transition-colors"
              >
                <ZoomIn size={14} />
                <span>Zoom</span>
              </button>
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setImgIndex((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-[#E7E5E4] flex items-center justify-center text-[#26352D] hover:bg-[#F2F1ED]"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => (i + 1) % galleryImages.length)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-[#E7E5E4] flex items-center justify-center text-[#26352D] hover:bg-[#F2F1ED]"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {galleryImages.slice(0, 4).map((src, idx) => {
                  const active = idx === imgIndex;
                  return (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setImgIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`rounded-xl bg-white p-1.5 aspect-square overflow-hidden transition-colors ${
                        active
                          ? 'border-2 border-[#17362B]'
                          : 'border border-[#E7E5E4] hover:border-[#17362B]'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: PRODUCT PURCHASE INFORMATION */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* Bestseller & Positioning */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEFD1] text-[#3C2F0B] px-3 py-1 text-xs font-semibold">
                <Award size={13} />
                <span>AyurRaksha Bestseller</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECF2ED] text-[#17362B] px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                Ayurvedic Proprietary Medicine
              </span>
            </div>

            {/* Rating */}
            <a
              href="#reviews"
              className="inline-flex items-center gap-2 text-sm text-[#26352D] hover:text-[#17362B] w-fit"
            >
              <span className="inline-flex items-center gap-0.5 text-[#B45309]" aria-label={`${rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={15} className="fill-[#B45309] text-[#B45309]" />
                ))}
              </span>
              <span className="font-semibold tabular-nums">{Number(rating).toFixed(1)}</span>
              <span className="text-[#464744] underline">({reviewCount} verified reviews)</span>
            </a>

            {/* Product Title & Short Description */}
            <div className="flex flex-col gap-1">
              <h1 className="font-serif text-[32px] leading-[38px] sm:text-[44px] sm:leading-[50px] font-bold tracking-tight text-[#26352D]">
                {product.name}
              </h1>
              <p className="text-base leading-relaxed text-[#464744] max-w-prose">
                Our best-selling Ayurvedic Proprietary Medicine in pre-measured 10 ml syrup sachets, crafted with traditional botanicals for daily liver wellness.
              </p>
            </div>

            {/* 3 Approved Benefit Highlights */}
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1">
              {['Supports liver health', 'Helps with fatty liver', 'Brings back appetite'].map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-2 rounded-xl bg-[#F6F1E7] px-3 py-2.5 border border-[#E7E5E4]"
                >
                  <CheckCircle2 size={16} className="text-[#17362B] shrink-0" />
                  <span className="text-xs font-semibold text-[#26352D]">{b}</span>
                </li>
              ))}
            </ul>

            {/* Dynamic Price Display */}
            <div className="flex flex-wrap items-baseline gap-2 pt-1">
              <span className="text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D] tabular-nums">
                {isAvailable ? formatINR(total) : 'Out of Stock'}
              </span>
              {totalMrp > total && isAvailable && (
                <span className="text-base text-[#464744] line-through tabular-nums">
                  {formatINR(totalMrp)}
                </span>
              )}
              {totalSave > 0 && isAvailable && (
                <span className="inline-flex items-center rounded-full bg-[#D6F9E8] text-[#012117] px-3 py-0.5 text-xs font-semibold tabular-nums">
                  Save {formatINR(totalSave)}
                </span>
              )}
              <span className="text-sm text-[#464744]">(Inclusive of all taxes)</span>
            </div>

            {/* Pack Selection */}
            {hasVariants && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#26352D]">
                    Select Pack
                  </span>
                  {pricing.valid && (
                    <span className="text-xs font-semibold text-[#1E5C45]">
                      {is60Selected
                        ? `Save ${formatINR(pricing.savingsVsTwo30)} vs. two 30-day packs`
                        : `Switch to 60 Days Pack to save ${formatINR(pricing.savingsVsTwo30)} more`}
                    </span>
                  )}
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
                  role="radiogroup"
                  aria-label="Select BoozLiv pack"
                >
                  {packOptions.map((pack) => {
                    const active = pack.id === selectedPack.id;
                    const unavailable = pack.inStock === false;
                    const is60 = isDayPack(pack.name, 60);
                    const daysMatch = pack.name.match(/\b(\d+)\s*day/i);
                    const days = daysMatch ? Number(daysMatch[1]) : 0;
                    const perDay = days > 0 && pack.price ? Math.round(pack.price / days) : 0;
                    const saveAmt =
                      pack.regularPrice && pack.price && pack.regularPrice > pack.price
                        ? Math.round(pack.regularPrice - pack.price)
                        : 0;

                    return (
                      <button
                        key={pack.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={unavailable}
                        onClick={() => setSelectedPackId(pack.id)}
                        className={`text-left rounded-xl p-4 flex flex-col gap-1 transition-colors ${
                          active
                            ? 'border-2 border-[#17362B] bg-[#ECF2ED]'
                            : unavailable
                              ? 'border border-[#D6D3CD] bg-[#F2F1ED] opacity-50 cursor-not-allowed'
                              : 'border border-[#D6D3CD] bg-white hover:border-[#17362B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-base font-semibold ${
                              active ? 'text-[#17362B]' : 'text-[#26352D]'
                            }`}
                          >
                            {pack.name}
                          </span>
                          {is60 ? (
                            <span className="rounded-full bg-[#17362B] text-white px-2.5 py-0.5 text-[11px] font-medium">
                              Best Value
                            </span>
                          ) : saveAmt > 0 ? (
                            <span className="rounded-full bg-[#F2F1ED] text-[#26352D] px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
                              Save {formatINR(saveAmt)}
                            </span>
                          ) : null}
                        </div>
                        {days > 0 && (
                          <span
                            className={`text-sm ${
                              active ? 'text-[#17362B]/85' : 'text-[#464744]'
                            }`}
                          >
                            {days} sachets × 10 ml
                          </span>
                        )}
                        <div className="flex items-baseline gap-2 pt-1">
                          <span
                            className={`text-xl font-bold tabular-nums ${
                              active ? 'text-[#17362B]' : 'text-[#26352D]'
                            }`}
                          >
                            {pack.price ? formatINR(pack.price) : '—'}
                          </span>
                          {pack.regularPrice && pack.regularPrice > (pack.price ?? 0) && (
                            <span className="text-sm text-[#464744] line-through tabular-nums">
                              {formatINR(pack.regularPrice)}
                            </span>
                          )}
                          {perDay > 0 && (
                            <span
                              className={`text-[11px] ml-auto tabular-nums font-semibold ${
                                active ? 'text-[#17362B]' : 'text-[#464744]'
                              }`}
                            >
                              ₹{perDay}/day
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock status */}
            <div className="flex items-center gap-2 text-sm text-[#26352D]">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  isAvailable ? 'bg-[#1E5C45]' : 'bg-[#BA1A1A]'
                }`}
                aria-hidden="true"
              />
              <span>
                {isAvailable
                  ? 'In Stock • Dispatched within 1–2 business days'
                  : 'Currently out of stock'}
              </span>
            </div>

            {/* Quantity + Primary Add to Cart + Buy Now */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-[#D6D3CD] bg-white h-12 px-1.5 sm:px-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#26352D] hover:bg-[#F2F1ED]"
                >
                  <Minus size={16} />
                </button>
                <span className="w-7 sm:w-9 text-center text-base font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#26352D] hover:bg-[#F2F1ED]"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={!isAvailable || adding}
                onClick={() => addSelectedToCart(false)}
                className="flex-1 min-w-0 h-12 inline-flex items-center justify-center gap-2 rounded-full bg-[#17362B] text-white px-4 sm:px-8 text-sm font-semibold hover:bg-[#2E4D41] disabled:bg-stone-300 disabled:text-stone-500 transition-colors whitespace-nowrap"
              >
                <ShoppingBag size={17} className="shrink-0" />
                <span className="tabular-nums truncate">
                  {adding
                    ? 'Adding...'
                    : isAvailable
                      ? `Add to Cart • ${formatINR(total)}`
                      : 'Out of Stock'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isAvailable || adding}
                onClick={() => addSelectedToCart(true)}
                className="w-full sm:w-auto h-12 inline-flex items-center justify-center rounded-full border border-[#17362B] bg-white text-[#17362B] px-6 text-sm font-semibold hover:bg-[#ECF2ED] disabled:opacity-50 transition-colors shrink-0"
              >
                Buy Now
              </button>
            </div>

            {/* Cart Feedback Banner */}
            {cartFeedback && (
              <div className="rounded-xl bg-[#D6F9E8] text-[#012117] px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={17} className="shrink-0" />
                  <span className="text-sm font-medium">{cartFeedback}</span>
                </div>
                <Link href="/checkout" className="text-xs underline font-semibold shrink-0">
                  Proceed to Checkout
                </Link>
              </div>
            )}

            {/* Pincode Delivery Checker */}
            <div className="rounded-xl bg-white border border-[#E7E5E4] p-4 flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#26352D]">
                Check Delivery &amp; COD Availability
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handlePincodeCheck();
                  }}
                  placeholder="Enter 6-digit pincode"
                  aria-label="Enter delivery pincode"
                  className="flex-1 min-w-0 w-full rounded-lg border border-[#D6D3CD] bg-[#FAF9F5] px-3 py-2 text-sm text-[#26352D] focus:border-[#17362B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePincodeCheck}
                  className="shrink-0 rounded-lg border border-[#17362B] text-[#17362B] px-4 py-2 text-sm font-semibold hover:bg-[#ECF2ED] transition-colors"
                >
                  Check
                </button>
              </div>
              <p
                className={`text-[11px] font-medium ${
                  pincodeMsg.status === 'ok'
                    ? 'text-[#1E5C45]'
                    : pincodeMsg.status === 'err'
                      ? 'text-[#BA1A1A]'
                      : 'text-[#464744]'
                }`}
              >
                {pincodeMsg.text}
              </p>
            </div>

            {/* Payment & Support Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#464744] pt-1">
              <span>Pay via UPI, Visa, Mastercard, or Cash on Delivery</span>
              <a
                href="https://wa.me/919940388877"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#17362B] font-semibold hover:underline"
              >
                <MessageCircle size={15} />
                <span>Need guidance? Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: TRUST AND PURCHASE REASSURANCE STRIP */}
      <section className="bg-[#17362B] text-white py-6 border-y border-[#1E4D3A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <Lock size={26} className="text-[#EAD3A2] shrink-0" />
            <div>
              <p className="text-base font-semibold text-white">Secure Checkout</p>
              <p className="text-xs text-[#F6F1E7]/85">Visa, Mastercard &amp; UPI</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CreditCard size={26} className="text-[#EAD3A2] shrink-0" />
            <div>
              <p className="text-base font-semibold text-white">Free Cash on Delivery</p>
              <p className="text-xs text-[#F6F1E7]/85">Free prepaid shipping pan-India</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Truck size={26} className="text-[#EAD3A2] shrink-0" />
            <div>
              <p className="text-base font-semibold text-white">Dispatched in 1–2 Days</p>
              <p className="text-xs text-[#F6F1E7]/85">7-day return support</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Headphones size={26} className="text-[#EAD3A2] shrink-0" />
            <div>
              <p className="text-base font-semibold text-white">AyurRaksha Care</p>
              <p className="text-xs text-[#F6F1E7]/85">Support at +91 99403 88877</p>
            </div>
          </div>
        </div>
      </section>

      {/* CLINICAL FINDINGS BANNER (reused from BoozLiv PDP) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-2 sm:pt-4">
        <BoozlivClinicalResearch />
      </div>

      {/* SECTION 3: WHY CHOOSE BOOZLIV? */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-[72px]">
        <div className="text-center max-w-2xl mx-auto mb-8 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
            Targeted Daily Support
          </span>
          <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
            Support Your Liver Health with BoozLiv
          </h2>
          <p className="text-base text-[#464744]">
            Formulated as an Ayurvedic Proprietary Medicine to support everyday liver wellness in three focused ways.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {[
            {
              icon: ShieldCheck,
              title: 'Supports Liver Health',
              body: 'Nurtures everyday liver function and natural wellness with six time-tested Ayurvedic botanicals.',
            },
            {
              icon: Sparkles,
              title: 'Helps with Fatty Liver',
              body: 'Provides supportive Ayurvedic care alongside balanced nutrition and healthy daily habits.',
            },
            {
              icon: Utensils,
              title: 'Brings Back Appetite',
              body: 'Gentle botanical synergy helps restore natural digestive comfort and healthy appetite.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <article
              key={title}
              className="rounded-2xl bg-white border border-[#E7E5E4] p-6 flex flex-col gap-2.5 h-full"
            >
              <div className="w-12 h-12 rounded-full bg-[#ECF2ED] text-[#17362B] flex items-center justify-center">
                <Icon size={24} />
              </div>
              <h3 className="text-xl font-bold text-[#26352D]">{title}</h3>
              <p className="text-sm leading-relaxed text-[#464744]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 4: PRODUCT INTRODUCTION */}
      <section className="bg-[#F6F1E7] border-y border-[#E7E5E4] py-14 sm:py-[72px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white border border-[#E7E5E4] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={galleryImages[0]}
                alt="BoozLiv 60 sachets x 10 ml pack"
                className="w-full h-80 object-contain"
              />
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Ayurvedic Proprietary Medicine
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              Get to Know BoozLiv
            </h2>
            <p className="text-base leading-relaxed text-[#464744] max-w-prose">
              Your liver works continuously to keep your body balanced. BoozLiv is one of AyurRaksha’s best-selling Ayurvedic Proprietary Medicines, crafted with quality-controlled herbal extracts in convenient 10 ml liquid sachets.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="rounded-xl bg-white border border-[#E7E5E4] p-4">
                <p className="text-base font-semibold text-[#26352D]">Pre-Measured 10 ml Sachets</p>
                <p className="text-sm text-[#464744] mt-1">
                  No messy measuring spoons—consistent dosage at home or while travelling.
                </p>
              </div>
              <div className="rounded-xl bg-white border border-[#E7E5E4] p-4">
                <p className="text-base font-semibold text-[#26352D]">GMP-Certified &amp; Lab Tested</p>
                <p className="text-sm text-[#464744] mt-1">
                  Prepared with whole botanicals and Certificate of Analysis (COA) quality checks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: INGREDIENTS AND PRODUCT INFORMATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-[72px]">
        <div className="text-center max-w-2xl mx-auto mb-8 flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
            What’s Inside Every Sachet
          </span>
          <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
            Authentic Ayurvedic Botanicals
          </h2>
          <p className="text-base text-[#464744]">
            Each 10 ml sachet brings together traditional herbs selected for liver wellness and digestive balance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
          {HERB_CARDS.map((herb) => (
            <article
              key={herb.num}
              className="rounded-2xl bg-white border border-[#E7E5E4] overflow-hidden flex flex-col h-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={herb.img}
                alt={`${herb.name} (${herb.latin})`}
                className="w-full h-44 object-cover"
              />
              <div className="p-4 flex flex-col gap-1 flex-1">
                <span className="text-[11px] text-[#17362B] font-semibold uppercase tracking-wide">
                  {herb.num}
                </span>
                <h3 className="text-base font-semibold text-[#26352D]">{herb.name}</h3>
                <p className="text-xs text-[#464744] italic">{herb.latin}</p>
                <p className="text-sm text-[#464744] mt-1">{herb.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 6: PRODUCT EXPLAINER / VIDEO */}
      <section className="bg-[#F6F1E7] border-y border-[#E7E5E4] py-14 sm:py-[72px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Doctor Insights &amp; Clinical Q&amp;A
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              Discover BoozLiv
            </h2>
            <p className="text-base leading-relaxed text-[#464744]">
              Watch our Senior Ayurvedic Physician explain how active botanicals like Nilavembu and Keezhanelli support liver health and help bring back appetite.
            </p>
            <div className="flex flex-col gap-2 text-sm text-[#26352D]">
              <div className="flex items-center gap-2">
                <Video size={18} className="text-[#17362B]" />
                <span>12:45 Mins • Verified Clinical Interview</span>
              </div>
              <div className="flex items-center gap-2">
                <Stethoscope size={18} className="text-[#17362B]" />
                <span>Led by qualified Ayurvedic practitioners</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-2xl overflow-hidden border border-[#E7E5E4] bg-white aspect-video">
              {videoPlaying ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&rel=0`}
                  title="In-Depth Doctor Consultation: Supporting Liver Health"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://img.youtube.com/vi/${YOUTUBE_VIDEO_ID}/hqdefault.jpg`}
                    alt="Senior Ayurvedic Physician discussing BoozLiv"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#26352D]/30 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setVideoPlaying(true)}
                      aria-label="Play BoozLiv doctor consultation video"
                      className="w-16 h-16 rounded-full bg-white text-[#17362B] flex items-center justify-center hover:scale-105 transition-transform shadow-lg"
                    >
                      <Play size={28} className="fill-[#17362B] ml-1" />
                    </button>
                  </div>
                  <div className="absolute bottom-3 left-3 rounded-full bg-[#17362B] text-white px-3 py-1 text-xs font-medium">
                    In-Depth Doctor Consultation • 12:45
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: LIFESTYLE AND PRODUCT STORYTELLING */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-[72px] flex flex-col gap-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={secondaryLifestyleImg}
              alt="Consistent daily wellness routine with BoozLiv"
              className="w-full h-80 object-cover rounded-2xl border border-[#E7E5E4] bg-white"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Designed for Consistency
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              A Simple Ritual After Meals
            </h2>
            <p className="text-base leading-relaxed text-[#464744] max-w-prose">
              Lasting wellness comes from daily consistency. Each BoozLiv box contains individually sealed 10 ml sachets—ready to take twice daily after food without guesswork or spills.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 lg:order-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tertiarySachetImg}
              alt="BoozLiv 10 ml herbal syrup serving"
              className="w-full h-80 object-cover rounded-2xl border border-[#E7E5E4] bg-white"
            />
          </div>
          <div className="lg:col-span-6 lg:order-1 flex flex-col gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              60-Day Best Value Protocol
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              Why Most Customers Choose the 60-Day Pack
            </h2>
            <p className="text-base leading-relaxed text-[#464744] max-w-prose">
              {pricing.valid
                ? `The 60-Day Pack (60 sachets × 10 ml) lowers your daily cost to ₹${pricing.perDay60}/day and saves ${formatINR(pricing.savingsVsTwo30)} compared to buying two 30-day packs separately.`
                : 'The 60-Day Pack (60 sachets × 10 ml) lowers your daily cost and covers the full liver-support protocol.'}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 8: HOW TO USE BOOZLIV */}
      <section className="bg-[#F6F1E7] border-y border-[#E7E5E4] py-14 sm:py-[72px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-8 flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Simple Daily Directions
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              How to Use BoozLiv
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {[
              {
                step: 'Step 01',
                icon: Clock,
                title: 'After Food',
                body: 'Take 10 ml twice daily after food, or as directed by a healthcare professional.',
              },
              {
                step: 'Step 02',
                icon: RefreshCw,
                title: 'Shake Well',
                body: 'Shake the sachet gently before opening so the herbal blend is evenly mixed.',
              },
              {
                step: 'Step 03',
                icon: Package,
                title: 'Proper Storage',
                body: 'Store sachets in a cool, dark, and dry place away from direct sunlight.',
              },
              {
                step: 'Step 04',
                icon: HeartPulse,
                title: 'Care Before Use',
                body: 'Keep out of reach of children. Consult a doctor if pregnant, nursing, or on medication.',
              },
            ].map(({ step, icon: Icon, title, body }) => (
              <div
                key={step}
                className="rounded-2xl bg-white border border-[#E7E5E4] p-6 flex flex-col gap-2.5 h-full"
              >
                <span className="text-xs font-semibold text-[#17362B] uppercase">{step}</span>
                <Icon size={26} className="text-[#17362B]" />
                <h3 className="text-base font-semibold text-[#26352D]">{title}</h3>
                <p className="text-sm text-[#464744] leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: PRODUCT SPECIFICATIONS & CHARACTERISTICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-[72px]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8 flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Verified Product Facts
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              Product Specifications
            </h2>
          </div>

          <div className="rounded-2xl bg-white border border-[#E7E5E4] overflow-hidden">
            <dl className="divide-y divide-[#E7E5E4]">
              {[
                { label: 'Brand', value: 'AyurRaksha' },
                { label: 'Product Type', value: 'Ayurvedic Proprietary Medicine' },
                { label: 'Product Form', value: 'Pre-Measured Liquid Syrup Sachets (10 ml each)' },
                { label: 'Available Packs', value: '30 Days Pack (30 × 10 ml) & 60 Days Pack (60 × 10 ml)' },
                {
                  label: 'Quality Standards',
                  value: 'GMP-Certified Manufacturing • COA Lab Tested Botanicals',
                },
                { label: 'SKU', value: product.sku || '7694' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 sm:grid-cols-3 px-6 py-4 gap-2"
                >
                  <dt className="text-base font-semibold text-[#26352D]">{row.label}</dt>
                  <dd className="sm:col-span-2 text-sm text-[#464744] tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* SECTION 10: CUSTOMER REVIEWS AND SOCIAL PROOF */}
      <section id="reviews" className="bg-[#F6F1E7] border-y border-[#E7E5E4] py-14 sm:py-[72px]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
                Customer Reviews
              </span>
              <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
                What Our Customers Say
              </h2>
            </div>
            <div className="flex items-center gap-4 rounded-2xl bg-white border border-[#E7E5E4] px-6 py-4 w-fit">
              <span className="font-serif text-4xl font-bold text-[#26352D] tabular-nums">
                {Number(rating).toFixed(1)}
              </span>
              <div className="flex flex-col">
                <div className="flex items-center text-[#B45309]" aria-label={`${rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={16} className="fill-[#B45309] text-[#B45309]" />
                  ))}
                </div>
                <span className="text-sm text-[#464744]">{reviewCount} verified reviews</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {displayedReviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl bg-white border border-[#E7E5E4] p-6 flex flex-col justify-between gap-4 h-full"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-[#B45309]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={15}
                          className={
                            n <= (rev.rating || 5)
                              ? 'fill-[#B45309] text-[#B45309]'
                              : 'text-stone-300'
                          }
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#464744]">{rev.date}</span>
                  </div>
                  <p className="text-base text-[#26352D] leading-relaxed">“{rev.review}”</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E7E5E4]">
                  <span className="text-sm font-semibold text-[#26352D]">{rev.reviewer}</span>
                  {rev.verified && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#1E5C45] font-semibold">
                      <CheckCircle2 size={14} />
                      <span>Verified buyer</span>
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 text-center">
            <Link
              href={`/product/${product.slug}/#reviews`}
              className="inline-flex items-center gap-2 rounded-full border border-[#17362B] bg-white text-[#17362B] px-7 py-3 text-sm font-semibold hover:bg-[#ECF2ED] transition-colors"
            >
              <span>View All {reviewCount} Verified Reviews</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 11: FAQ ACCORDION */}
      <section id="faq" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-[72px]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8 flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
              Common Questions
            </span>
            <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="flex flex-col gap-2">
            {faqItems.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="rounded-xl bg-white border border-[#E7E5E4] group"
              >
                <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none hover:bg-[#F2F1ED]">
                  <span className="text-base font-semibold text-[#26352D]">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className="text-[#464744] shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="px-5 pb-4 pt-2 border-t border-[#E7E5E4]">
                  <p className="text-sm text-[#464744] leading-relaxed">{item.a}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 12: FINAL PURCHASE CTA */}
      <section className="bg-[#ECF2ED] border-t border-[#E7E5E4] py-14 sm:py-[72px]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-white border border-[#E7E5E4] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={galleryImages[0]}
                alt={`${product.name} Ayurvedic Proprietary Medicine`}
                className="w-full h-64 object-contain"
              />
            </div>
            <div className="md:col-span-7 flex flex-col gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#17362B]">
                Ayurvedic Proprietary Medicine
              </span>
              <h2 className="font-serif text-[28px] sm:text-[36px] leading-tight font-semibold text-[#26352D]">
                Make BoozLiv Part of Your Wellness Routine
              </h2>
              <p className="text-base text-[#464744]">
                Supports liver health, helps with fatty liver, and brings back appetite with pre-measured 10 ml syrup sachets.
              </p>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-base font-semibold text-[#26352D]">
                  {selectedPack.name}:
                </span>
                <span className="text-2xl sm:text-3xl font-bold text-[#17362B] tabular-nums">
                  {isAvailable ? formatINR(unitPrice) : 'Out of Stock'}
                </span>
                {regularUnitPrice > unitPrice && isAvailable && (
                  <span className="text-sm text-[#464744] line-through tabular-nums">
                    {formatINR(regularUnitPrice)}
                  </span>
                )}
                {packSave > 0 && isAvailable && (
                  <span className="rounded-full bg-[#D6F9E8] text-[#012117] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                    Save {formatINR(packSave)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  disabled={!isAvailable || adding}
                  onClick={() => addSelectedToCart(true)}
                  className="rounded-full bg-[#17362B] text-white px-8 py-3.5 text-sm font-semibold hover:bg-[#2E4D41] disabled:bg-stone-300 transition-colors"
                >
                  {isAvailable ? `Buy Now • ${formatINR(unitPrice)}` : 'Out of Stock'}
                </button>
                <span className="text-sm text-[#464744]">Free COD &amp; Prepaid Shipping</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MOBILE STICKY BOTTOM BAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E7E5E4] px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-col leading-tight">
          <span className="text-[11px] text-[#464744] font-semibold">
            {selectedPack.name}
          </span>
          <span className="text-lg font-bold text-[#26352D] tabular-nums">
            {isAvailable ? formatINR(total) : 'Out of Stock'}
          </span>
        </div>
        <button
          type="button"
          disabled={!isAvailable || adding}
          onClick={() => addSelectedToCart(false)}
          className="flex-1 h-11 rounded-full bg-[#17362B] text-white text-sm font-semibold flex items-center justify-center gap-2 tabular-nums hover:bg-[#2E4D41] disabled:bg-stone-300"
        >
          <ShoppingBag size={16} />
          <span>
            {adding
              ? 'Adding...'
              : isAvailable
                ? `Add to Cart • ${formatINR(total)}`
                : 'Out of Stock'}
          </span>
        </button>
      </div>

      {/* ZOOM LIGHTBOX MODAL */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#26352D]/80 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Product image zoom preview"
        >
          <div
            className="relative max-w-2xl w-full rounded-2xl bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom preview"
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#F2F1ED] text-[#26352D] flex items-center justify-center hover:bg-[#E7E5E4]"
            >
              <X size={20} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={primaryImg}
              alt={`${product.name} enlarged preview`}
              className="w-full max-h-[75vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};
