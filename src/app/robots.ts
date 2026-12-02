import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://verigate.io';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/privacy', '/terms', '/security', '/contact'],
        disallow: ['/api/', '/wallet', '/vendor'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
