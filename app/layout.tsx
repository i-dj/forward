import { headers } from 'next/headers'
import type { Metadata, Viewport } from 'next'
import { appOf } from '../lib/apps.ts'
import { langOf } from '../lib/words.ts'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const { name, icon } = appOf(await headers())
  return { title: name, icons: icon }
}

export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f5f6f8' }, { color: '#0a0b0f' }] }

export default async function Layout({ children }: { children: React.ReactNode }) {
  const h = await headers()
  const lang = langOf(h.get('accept-language'))
  const { name, icon } = appOf(h)
  return (
    <html lang={lang === 'zh' ? 'zh-CN' : 'en'}>
      <body>
        <header>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={icon} alt="" />
          {name}
        </header>
        {children}
      </body>
    </html>
  )
}
