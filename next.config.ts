import type { NextConfig } from 'next'

const headers = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // 链接里有特征码，不带给别的网站
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex' },
]

export default { poweredByHeader: false, agentRules: false, headers: async () => [{ source: '/:path*', headers }] } satisfies NextConfig
