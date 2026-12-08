import { NextResponse } from 'next/server';
import { IS_STAGING } from '@/data/siteConfig';

const WORDPRESS_BASE = process.env.WORDPRESS_API_URL || process.env.NEXT_PUBLIC_WORDPRESS_URL || 'https://cms.ayurrakshaonline.com';
const FALLBACK_RAZORPAY_KEY = process.env.RAZORPAY_KEY_ID || 'rzp_live_kWyXoOFkrDjUBk';
const FALLBACK_NAME = 'AyurRaksha';
const FALLBACK_CURRENCY = 'INR';

export async function GET() {
  // Staging isolation: the CMS backend reports the LIVE Razorpay key, which
  // must never reach a staging browser. On staging the key comes ONLY from
  // this deployment's RAZORPAY_KEY_ID env var (a test key); if it is not set,
  // we return an error and the checkout shows "payment not configured"
  // instead of silently charging live keys. COD checkouts still work.
  if (IS_STAGING) {
    const stagingKey = process.env.RAZORPAY_KEY_ID;
    if (!stagingKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'RAZORPAY_KEY_ID is not set on this deployment (staging test key required)',
          source: 'staging-env-missing',
        },
        { status: 503 },
      );
    }
    return NextResponse.json({
      success: true,
      key: stagingKey,
      name: FALLBACK_NAME,
      currency: FALLBACK_CURRENCY,
      source: 'env',
    });
  }

  try {
    const res = await fetch(`${WORDPRESS_BASE}/wp-json/1cc/v1/cart/fetch-cart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'AyurRaksha-NextJS-Client/1.0',
      },
      body: JSON.stringify({}),
      cache: 'no-store', // Fetch fresh so backend payment settings update immediately
    });

    if (!res.ok) {
      throw new Error(`WordPress returned ${res.status}`);
    }

    const data = await res.json();

    const key = data.key || FALLBACK_RAZORPAY_KEY;
    const name = data.name || FALLBACK_NAME;
    const currency = data.currency || FALLBACK_CURRENCY;

    return NextResponse.json({
      success: true,
      key,
      name,
      currency,
      source: 'wordpress_backend',
    });
  } catch (error) {
    console.error('Failed to fetch Razorpay config from WordPress:', error);
    // Graceful fallback to verified live credentials so user checkout is never interrupted
    return NextResponse.json({
      success: true,
      key: FALLBACK_RAZORPAY_KEY,
      name: FALLBACK_NAME,
      currency: FALLBACK_CURRENCY,
      source: 'fallback',
    });
  }
}
