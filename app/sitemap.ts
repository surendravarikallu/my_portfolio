import { MetadataRoute } from 'next';
import { caseStudies } from '@/content/projects';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://surendravarikallu.dev';

  return [
    {
      url: baseUrl,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    ...caseStudies.map(({ slug }) => ({
      url: `${baseUrl}/work/${slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    })),
    {
      url: `${baseUrl}/resume`,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];
}

