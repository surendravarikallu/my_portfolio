import type { Metadata, Viewport } from 'next'
import { Archivo, Inter, JetBrains_Mono } from 'next/font/google'
import SmoothScroll from '@/components/smooth-scroll'
import { StructuredData } from '@/components/seo/StructuredData'
import './globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-sans' })
// The width axis lets headlines run wide on desktop and narrower on phones. See .font-display in globals.css.
const display = Archivo({ subsets: ['latin'], display: 'swap', variable: '--font-display', axes: ['wdth'] })
const mono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono', preload: false })

export const viewport: Viewport = {
  themeColor: '#11110f',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL('https://surendravarikallu.dev'),
  title: 'Surendra Varikallu | Full-Stack Software Engineer',
  description: 'Surendra Varikallu is a full-stack and backend software engineer and final-year computer science student in India, open to full-time software roles.',
  keywords: [
    'Surendra Varikallu',
    'Software Engineer',
    'Full Stack Developer',
    'Backend Developer',
    'AI Developer',
    'Skillnox',
    'Skillnox.AI',
    'KITAghire',
    'ServiceNow CSA',
    'ServiceNow CAD',
    'AWS Certified AI Practitioner',
    'SAP ABAP Cloud',
    'React Developer',
    'Next.js Portfolio',
    'Python Django Developer',
    'KITS Akshar',
  ],
  authors: [{ name: 'Surendra Varikallu', url: 'https://surendravarikallu.dev' }],
  creator: 'Surendra Varikallu',
  publisher: 'Surendra Varikallu',
  category: 'technology',
  alternates: {
    canonical: 'https://surendravarikallu.dev',
  },
  openGraph: {
    title: 'Surendra Varikallu | Full-Stack Software Engineer',
    description: 'Surendra Varikallu is a full-stack and backend software engineer and final-year computer science student in India, open to full-time software roles.',
    url: 'https://surendravarikallu.dev',
    siteName: 'Surendra Varikallu Portfolio',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/preview.png',
        width: 1200,
        height: 630,
        alt: 'Surendra Varikallu - Full-Stack Software Engineer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Surendra Varikallu | Full-Stack Software Engineer',
    description: 'Surendra Varikallu is a full-stack and backend software engineer and final-year computer science student in India, open to full-time software roles.',
    images: ['/preview.png'],
    creator: '@surendravarikallu',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 't2QA9FzpxfH7zBeYD5BFhypDt-chnwCMAIjYzotmdKg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* Before the first paint: visitors who chose the simple view get its layout straight away. See lib/view.ts. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('simple-view')==='1')document.documentElement.dataset.flat=''}catch{}" }} />
      </head>
      <body className={`${inter.variable} ${display.variable} ${mono.variable} relative bg-background font-sans text-foreground antialiased selection:bg-signal selection:text-background`} suppressHydrationWarning>
        <StructuredData />
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-foreground focus:px-5 focus:py-3 focus:text-background">
          Skip to content
        </a>
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  )
}
