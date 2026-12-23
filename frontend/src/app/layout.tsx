import type { Metadata } from 'next'
import './globals.css'
import { SITE_URL } from '@/lib/site'
import { AuthProvider } from '@/hooks/useAuth'
import { TopNavbar } from '@/components/layout/TopNavbar'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Crowdtone - see how people really reacted',
  description: 'Instant emotion analysis for any YouTube video. Discover drama, find gems, understand your audience with AI-powered comment sentiment analysis.',
  keywords: ['YouTube', 'comments', 'analysis', 'sentiment', 'emotion', 'drama', 'trending'],
  openGraph: {
    title: 'Crowdtone',
    description: 'See what YouTube comments really think. Instant emotion analysis for any video.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <AuthProvider>
          <TopNavbar />
          <main className="flex-1">
            {children}
          </main>
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </body>
    </html>
  )
}
