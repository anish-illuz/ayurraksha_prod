import { MetadataRoute } from 'next';
import { SITE_CONFIG, IS_STAGING } from '@/data/siteConfig';

export default function robots(): MetadataRoute.Robots {
  if (IS_STAGING) {
    // Staging must stay completely out of the index. Disallow everything and
    // omit the sitemap reference so no crawler is pointed at this host.
    return {
      rules: [
        {
          userAgent: '*',
          disallow: ['/'],
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/catalog/meta-feed.xml', '/api/catalog/meta-feed'],
        disallow: ['/cart', '/checkout', '/api/'],
      },
      {
        userAgent: 'facebookexternalhit',
        allow: ['/', '/catalog/meta-feed.xml', '/api/catalog/meta-feed', '/product/'],
      },
      {
        userAgent: 'Facebot',
        allow: ['/', '/catalog/meta-feed.xml', '/api/catalog/meta-feed', '/product/'],
      },
    ],
    sitemap: `${SITE_CONFIG.domain}/sitemap.xml`,
  };
}
