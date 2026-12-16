import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { Breadcrumb } from '@/components/Breadcrumb';
import { ProductReviews } from '@/components/pdp/ProductReviews';
import { BoozlivOfferSection } from '@/components/boozliv/BoozlivOfferSection';
import { fetchDynamicProduct, fetchCmsCommerce } from '@/lib/cms';
import { BOOZLIV_SLUG } from '@/lib/boozliv';
import { fetchCmsProductReviews, type PdpReview } from '@/lib/productReviews';
import { SITE_CONFIG } from '@/data/siteConfig';

interface PageProps {
  params: Promise<{ [key: string]: string | undefined }>;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = await fetchDynamicProduct(BOOZLIV_SLUG);
  if (!product) return {};

  const title = 'BoozLiv Syrup | Liver Support & Appetite Restoration | AyurRaksha';
  const description = product.shortDescription
    ? product.shortDescription.slice(0, 160)
    : 'Ayurvedic liver support syrup with six classical botanicals, formulated to support liver health and bring back appetite.';

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.domain}/boozliv-liver-support/`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.domain}/boozliv-liver-support/`,
      images: [
        {
          url: product.images[0] || '/images/products/boozliv.webp',
          width: 800,
          height: 800,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function BoozLivLiverSupportPage({ params }: PageProps) {
  // The landing page mirrors the BoozLiv PDP for its live data: product content,
  // pack prices and reviews all come from the CMS (cms.ayurrakshaonline.com) on
  // every request, so a backend change shows up here immediately. The offer
  // section's commerce snapshot is fetched the same way and passed to the
  // client-side purchase area, which stays in sync through the shared cart.
  const product = await fetchDynamicProduct(BOOZLIV_SLUG);
  if (!product) notFound();

  const commerce = await fetchCmsCommerce(BOOZLIV_SLUG);

  const liveReviews: PdpReview[] = product.cmsProductId
    ? await fetchCmsProductReviews(product.cmsProductId, 4).catch(
        () => [] as PdpReview[],
      )
    : [];

  // Rank Math-style Product schema, identical semantics to the PDP.
  const productSchema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    image: product.images,
    description: product.cleanDescription || product.shortDescription,
    sku: product.sku || `AYUR-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: 'AyurRaksha',
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.rating.toString(),
            reviewCount: product.reviewCount.toString(),
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      url: `${SITE_CONFIG.domain}/boozliv-liver-support/`,
      priceCurrency: 'INR',
      price: product.price.toString(),
      priceValidUntil: '2027-12-31',
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'AyurRaksha Online',
      },
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org/',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How should I take BoozLiv Syrup?',
        acceptedAnswer: {
          '@type': 'Answer',
          text:
            'Take one 10 ml sachet approximately 30 minutes after breakfast and another 10 ml sachet after dinner, as part of the course you choose.',
        },
      },
      {
        '@type': 'Question',
        name: 'Which pack is best for liver support?',
        acceptedAnswer: {
          '@type': 'Answer',
          text:
            'The 60-day pack is the recommended best-value course. It costs less per day than two 30-day packs and covers the full restoration window; you can still start with a 30-day pack and upgrade later.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is BoozLiv safe and what does it contain?',
        acceptedAnswer: {
          '@type': 'Answer',
          text:
            'BoozLiv is an Ayurvedic proprietary formulation built around six classical botanicals, including Karicalai (Wedelia calendulacea), Keezhanelli (Phyllanthus niruri), Shombu Vilvaver (Bael root) and Nilavembu (Andrographis paniculata). If you are pregnant, breastfeeding, trying to conceive, taking medication or managing a medical condition, book a consultation with our doctor before using this product.',
        },
      },
      {
        '@type': 'Question',
        name: 'How long does delivery take?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Prepaid orders are delivered across India with free shipping. COD orders on BoozLiv packs also carry a free cash-on-delivery fee waiver.',
        },
      },
    ],
  };

  return (
    <div className="bg-[#FAF7F2] text-charcoal min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        <div className="pb-1.5 sm:pb-2 border-b border-stone-200/60">
          <Breadcrumb
            items={[
              { name: 'Home', url: '/' },
              { name: 'BoozLiv', url: `/product/${BOOZLIV_SLUG}` },
              { name: 'Liver Support', url: '/boozliv-liver-support' },
            ]}
          />
        </div>
      </div>

      <main>
        {/* 1. HERO */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#143527] via-[#0f2b20] to-[#0a1f17] text-white pt-10 sm:pt-14 pb-16 sm:pb-20">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider uppercase">
                  <Leaf size={14} className="text-emerald-300" />
                  <span className="text-emerald-100">Ayurvedic Liver Wellness</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white">
                  Support Your Liver Health &amp; Bring Back Your Appetite
                </h1>
                <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
                  BoozLiv Syrup is an Ayurvedic proprietary formulation built
                  around six classical botanicals, studied in human cohorts as
                  part of a complete 60-day liver-support protocol. Take it in
                  convenient, pre-measured 10 ml sachets.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href="#offer"
                    className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#0a1f17] font-semibold px-7 py-3.5 rounded-full text-sm transition-colors shadow-lg shadow-emerald-500/25"
                  >
                    <CheckCircle2 size={17} />
                    <span>Choose Your Pack</span>
                  </a>
                  <Link
                    href="/product/boozliv"
                    className="inline-flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white px-7 py-3.5 rounded-full text-sm font-medium transition-colors"
                  >
                    <span>View Full Product Page</span>
                  </Link>
                </div>
                <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/70">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-300" />
                    <span>Pure herbal, no added sugar</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Truck size={14} className="text-emerald-300" />
                    <span>Free shipping on prepaid orders</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-300" />
                    <span>Free COD fee on BoozLiv packs</span>
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <a
                  href="#offer"
                  className="block bg-white/5 border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4 hover:bg-white/10 transition-colors"
                >
                  <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#FAF7F2]">
                    {/* Live first product image from the CMS */}
                    <Image
                      src={product.images[0] || '/images/products/boozliv.webp'}
                      alt={product.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 400px"
                      className="object-contain p-4"
                    />
                    {commerce?.onSale && (
                      <span className="absolute top-3 right-3 bg-terracotta text-white text-[11px] font-bold px-2.5 py-1 rounded-md tracking-wide uppercase">
                        {commerce && commerce.regularPrice > commerce.price
                          ? `Save ${Math.round(
                              ((commerce.regularPrice - commerce.price) / commerce.regularPrice) * 100,
                            )}%`
                          : 'Special Price'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white">{product.name} Syrup</span>
                    <span className="text-emerald-300 font-semibold">₹{product.price.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-xs text-white/60 flex items-center gap-1.5">
                    <span className="text-amber-400">★★★★★</span>
                    <span>{product.rating ? `${product.rating} / 5` : 'Rated by customers'} ({commerce?.reviewCount ?? product.reviewCount} reviews)</span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. THE OFFER — live pack pricing, add to cart, order routing */}
        <section id="offer" className="py-14 sm:py-20 bg-white border-y border-stone-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <BoozlivOfferSection product={product} commerce={commerce} />
          </div>
        </section>

        {/* 3. LIVER WELLNESS RATIONALE */}
        <section className="py-14 sm:py-20 bg-[#FAF7F2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center space-y-3 mb-10">
              <span className="text-xs font-bold text-botanical uppercase tracking-wider bg-sage px-3.5 py-1.5 rounded-full">
                Why Liver Care Matters
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-forest leading-tight">
                Your Liver Works Every Day — Give It Restorative Support
              </h2>
              <p className="text-sm sm:text-base text-charcoal/75 leading-relaxed">
                A sluggish metabolism shows up first as poor appetite, heaviness
                and low energy. BoozLiv is designed for a complete course, not
                a quick fix.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-7 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-sage flex items-center justify-center">
                  <Leaf size={20} className="text-botanical" />
                </div>
                <h3 className="font-serif text-lg font-bold text-forest">Six Classical Botanicals</h3>
                <p className="text-sm text-charcoal/70 leading-relaxed">
                  A proprietary blend of liver-supporting herbs used in
                  traditional Ayurvedic preparations, including Karicalai,
                  Keezhanelli, Shombu Vilvaver and Nilavembu.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-7 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-sage flex items-center justify-center">
                  <CheckCircle2 size={20} className="text-botanical" />
                </div>
                <h3 className="font-serif text-lg font-bold text-forest">Complete 60-Day Course</h3>
                <p className="text-sm text-charcoal/70 leading-relaxed">
                  Liver restoration is a course, not a single week. The 60-day
                  pack is the recommended window — and the best value per day.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-7 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-sage flex items-center justify-center">
                  <HeartHandshake size={20} className="text-botanical" />
                </div>
                <h3 className="font-serif text-lg font-bold text-forest">Appetite &amp; Digestion</h3>
                <p className="text-sm text-charcoal/70 leading-relaxed">
                  Formulated to bring back appetite alongside liver support,
                  with one sachet after breakfast and one after dinner.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. HOW TO USE */}
        <section className="py-14 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-center">
              <div className="space-y-4">
                <span className="text-xs font-bold text-botanical uppercase tracking-wider bg-sage px-3.5 py-1.5 rounded-full">
                  Simple Daily Ritual
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-forest leading-tight">
                  Two Sachets a Day, One Full Course
                </h2>
                <ol className="space-y-4 mt-2">
                  {[
                    { step: '1', text: 'Take one 10 ml sachet approximately 30 minutes after breakfast.' },
                    { step: '2', text: 'Take a second 10 ml sachet 30 minutes after dinner.' },
                    { step: '3', text: 'Continue for the full course — 30 or 60 days — for consistent support.' },
                  ].map((item) => (
                    <li key={item.step} className="flex items-start gap-3.5">
                      <span className="w-7 h-7 rounded-full bg-forest text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {item.step}
                      </span>
                      <p className="text-sm sm:text-base text-charcoal/80 leading-relaxed pt-0.5">{item.text}</p>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 p-4 rounded-xl bg-[#FBF6EC] border border-amber-200/70 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    If you are pregnant, breastfeeding, trying to conceive,
                    taking medication or managing a medical condition, book a
                    consultation with our doctor before using this product.
                  </p>
                </div>
              </div>

              <div className="bg-forest text-white rounded-3xl p-7 sm:p-9 space-y-5">
                <h3 className="font-serif text-xl sm:text-2xl font-bold">What&apos;s Inside the Sachets</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: 'Karicalai', latin: 'Wedelia calendulacea' },
                    { name: 'Keezhanelli', latin: 'Phyllanthus niruri' },
                    { name: 'Milagu / Black Pepper', latin: 'Piper nigrum' },
                    { name: 'Shombu Vilvaver', latin: 'Bael Root — Aegle Marmelos' },
                    { name: 'Nilavembu', latin: 'Andrographis paniculata' },
                  ].map((ing) => (
                    <div key={ing.name} className="bg-white/10 rounded-xl p-4 border border-white/10">
                      <p className="text-sm font-semibold text-white">{ing.name}</p>
                      <p className="text-xs text-emerald-200/80 italic mt-0.5">{ing.latin}</p>
                    </div>
                  ))}
                  <div className="bg-emerald-500/20 rounded-xl p-4 border border-emerald-400/30 flex items-center justify-center">
                    <p className="text-xs font-bold text-emerald-200 tracking-wider uppercase">
                      Ayurvedic Proprietary Formulation
                    </p>
                  </div>
                </div>
                <Link
                  href="/product/boozliv"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
                >
                  <span>Full ingredient &amp; specification details</span>
                  <CheckCircle2 size={13} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. REVIEWS — live from the CMS */}
        <ProductReviews product={product} liveReviews={liveReviews} />

        {/* 6. FAQ */}
        <section id="faq" className="py-14 sm:py-20 bg-[#FAF7F2]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-3 mb-10">
              <span className="text-xs font-bold text-botanical uppercase tracking-wider bg-sage px-3.5 py-1.5 rounded-full">
                Questions &amp; Answers
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-forest">
                Frequently Asked About BoozLiv
              </h2>
            </div>
            <div className="space-y-3.5">
              {[
                {
                  q: 'How should I take BoozLiv Syrup?',
                  a: 'Take one 10 ml sachet approximately 30 minutes after breakfast and another 10 ml sachet 30 minutes after dinner.',
                },
                {
                  q: 'Which pack should I choose?',
                  a: 'The 60-day pack is the best-value course — it costs less per day than two 30-day packs and covers the full restoration window. You can start with a 30-day pack and upgrade anytime from your cart.',
                },
                {
                  q: 'Is BoozLiv safe for daily use?',
                  a: 'BoozLiv is an Ayurvedic proprietary herbal formulation. As with any supplement, if you are pregnant, breastfeeding, trying to conceive, taking medication or managing a medical condition, please book a consultation with our doctor before use.',
                },
                {
                  q: 'How is my order processed and delivered?',
                  a: 'Orders route to our WooCommerce store: pay prepaid (free shipping, pan-India) or choose cash on delivery — BoozLiv packs carry a free COD fee waiver. Every order can be tracked from the Order Tracking page after checkout.',
                },
              ].map((item) => (
                <details key={item.q} className="bg-white rounded-xl border border-stone-200/80 shadow-xs p-5 sm:p-6 group">
                  <summary className="list-none text-sm sm:text-base font-semibold text-forest flex items-center justify-between cursor-pointer">
                    <span>{item.q}</span>
                    <span className="text-botanical shrink-0 ml-4">+</span>
                  </summary>
                  <p className="text-sm text-charcoal/75 leading-relaxed mt-3">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA */}
        <section className="py-14 sm:py-20 bg-forest text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
              Give Your Liver the Course It Deserves
            </h2>
            <p className="text-sm sm:text-base text-emerald-100/85 max-w-2xl mx-auto">
              Choose your pack above — 30 days to start, 60 days for the full
              best-value course. Free shipping on prepaid orders and a free COD
              fee waiver on BoozLiv packs.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <a
                href="#offer"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#0a1f17] font-semibold px-8 py-3.5 rounded-full text-sm transition-colors shadow-lg shadow-emerald-500/25"
              >
                <CheckCircle2 size={16} />
                <span>Add to Cart</span>
              </a>
              <Link
                href="/product/boozliv"
                className="inline-flex items-center gap-2 border border-white/30 hover:bg-white/10 text-white px-8 py-3.5 rounded-full text-sm font-medium transition-colors"
              >
                <span>See the Full Product Page</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
