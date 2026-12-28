import type { MetadataRoute } from 'next'

import { host } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/'
    },
    sitemap: `${host}/sitemap.xml`
  }
}
