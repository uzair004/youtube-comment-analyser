import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import './globals.css'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { TopBar } from '@/components/layout/TopBar'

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false"

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="antialiased min-h-screen bg-background text-foreground">
        <SidebarProvider defaultOpen={defaultOpen}>
          <AppSidebar />
          <SidebarInset>
            <TopBar />
            <main className="flex-1 p-4 md:p-6">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </body>
    </html>
  )
}
