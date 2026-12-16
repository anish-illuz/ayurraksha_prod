import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb';
import { BoozlivOfferSection } from '@/components/boozliv/BoozlivOfferSection';
import { fetchDynamicProduct, fetchCmsCommerce } from '@/lib/cms';
import { BOOZLIV_SLUG } from '@/lib/boozliv';
import { fetchCmsProductReviews, type PdpReview } from '@/lib/productReviews';
import { SITE_CONFIG } from '@/data/siteConfig';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const product = await fetchDynamicProduct(BOOZLIV_SLUG);
  if (!product) return {};

  const title = 'BoozLiv — Ayurvedic Proprietary Medicine for Liver Health | AyurRaksha';
  const description = product.shortDescription
    ? product.shortDescription.slice(0, 160)
    : 'Our best-selling Ayurvedic Proprietary Medicine in pre-measured 10 ml syrup sachets, crafted with traditional botanicals for daily liver wellness.';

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

export default async function BoozLivLiverSupportPage() {
  const product = await fetchDynamicProduct(BOOZLIV_SLUG);
  if (!product) notFound();

  const [commerce, liveReviews] = await Promise.all([
    fetchCmsCommerce(BOOZLIV_SLUG),
    product.cmsProductId
      ? fetchCmsProductReviews(product.cmsProductId, 4).catch(() => [] as PdpReview[])
      : Promise.resolve([] as PdpReview[]),
  ]);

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

  return (
    <div className="bg-[#FAF9F5] min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 sm:pt-4">
        <div className="pb-1.5 sm:pb-2">
          <Breadcrumb
            items={[
              { name: 'Home', url: '/' },
              { name: 'Shop', url: '/shop' },
              { name: 'Liver Health & Wellness', url: '/concern/liver-wellness' },
              { name: 'BoozLiv', url: '/boozliv-liver-support' },
            ]}
          />
        </div>
      </div>

      <main>
        <BoozlivOfferSection
          product={product}
          commerce={commerce}
          liveReviews={liveReviews}
        />
      </main>
    </div>
  );
}
