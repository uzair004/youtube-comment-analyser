import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'YouTube Comment Analyzer - See What Viewers Really Think',
  description: 'Instant emotion analysis for any YouTube video. Discover drama, find gems, understand your audience with AI-powered comment sentiment analysis.',
  keywords: ['YouTube', 'comments', 'analysis', 'sentiment', 'emotion', 'drama', 'trending'],
  openGraph: {
    title: 'YouTube Comment Analyzer',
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
    <html lang="en">
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  )
}
