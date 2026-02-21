import { Skeleton } from '@/components/ui/skeleton';
import Container from '@/components/layout/Container';

export default function VideoDetailLoading() {
  return (
    <main className="min-h-screen bg-background pb-12">
      <Container>
        {/* Hero skeleton */}
        <div className="rounded-2xl bg-muted/30 p-8 mt-6">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            {/* Thumbnail placeholder */}
            <Skeleton variant="rectangular" className="aspect-video w-full" />

            {/* Right side: emotion + metadata */}
            <div className="space-y-4">
              <div className="text-center space-y-3">
                <Skeleton variant="rectangular" className="w-20 h-20 mx-auto rounded-xl" />
                <Skeleton className="w-48 h-8 mx-auto" />
                <Skeleton className="w-32 h-4 mx-auto" />
              </div>
              <Skeleton className="w-full h-6" />
              <div className="flex items-center gap-2">
                <Skeleton variant="circular" className="w-8 h-8" />
                <Skeleton className="w-32 h-4" />
              </div>
              <div className="flex gap-4">
                <Skeleton className="w-20 h-4" />
                <Skeleton className="w-20 h-4" />
                <Skeleton className="w-20 h-4" />
              </div>
              <Skeleton className="w-40 h-4" />
            </div>
          </div>
        </div>

        {/* Sidebar + Main grid skeleton */}
        <div className="grid lg:grid-cols-3 gap-6 mt-8">
          {/* Left sidebar: 3 card placeholders */}
          <div className="lg:col-span-1 space-y-6">
            {/* Audience Verdict skeleton */}
            <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
              <Skeleton className="w-40 h-6 mx-auto" />
              <Skeleton className="w-56 h-4 mx-auto" />
              <Skeleton variant="rectangular" className="w-full h-32 rounded-xl" />
              <div className="flex justify-center gap-3">
                <Skeleton className="w-24 h-8 rounded-full" />
                <Skeleton className="w-24 h-8 rounded-full" />
                <Skeleton className="w-24 h-8 rounded-full" />
              </div>
            </div>

            {/* Emotion chart skeleton */}
            <div className="bg-card rounded-xl shadow-md p-6 space-y-3">
              <Skeleton className="w-44 h-6" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between">
                    <Skeleton className="w-20 h-4" />
                    <Skeleton className="w-10 h-4" />
                  </div>
                  <Skeleton variant="rectangular" className="w-full h-6 rounded-full" />
                </div>
              ))}
            </div>

            {/* Transcript skeleton */}
            <div className="bg-card rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton variant="rectangular" className="w-10 h-10 rounded-lg" />
                  <div className="space-y-1">
                    <Skeleton className="w-32 h-4" />
                    <Skeleton className="w-48 h-3" />
                  </div>
                </div>
                <Skeleton variant="rectangular" className="w-24 h-9 rounded-lg" />
              </div>
            </div>
          </div>

          {/* Right: Comment area skeleton */}
          <div className="lg:col-span-2">
            <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
              <Skeleton className="w-48 h-6" />

              {/* Pill row skeleton */}
              <div className="flex flex-wrap gap-2 pb-4 border-b border-border">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="w-24 h-8 rounded-full" />
                ))}
              </div>

              {/* Comment card outlines */}
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="p-4 rounded-lg border-l-4 border-muted space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton variant="circular" className="w-6 h-6" />
                    <Skeleton className="w-24 h-4" />
                    <Skeleton className="w-16 h-3" />
                  </div>
                  <Skeleton className="w-full h-4" />
                  <Skeleton className="w-3/4 h-4" />
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <Skeleton className="w-20 h-5 rounded-full" />
                    <Skeleton className="w-12 h-4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </main>
  );
}
