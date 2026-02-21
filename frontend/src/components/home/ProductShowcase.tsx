'use client';

import { Badge } from '@/components/ui';
import { Container } from '@/components/layout';
import MockupFrame from '@/components/home/MockupFrame';

export default function ProductShowcase() {
  return (
    <section className="py-20 bg-gradient-to-br from-card via-card to-purple-500/5">
      <Container>
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
            See the Full Picture in Seconds
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Go beyond likes and dislikes. Understand the emotional landscape of any video&apos;s comment section.
          </p>
        </div>

        {/* 3-column feature previews */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Emotion Breakdown */}
          <div>
            <MockupFrame variant="card" className="mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-1">Emotion Breakdown</h3>
            <p className="text-sm text-muted-foreground">
              See exactly how audiences feel — joy, anger, love, and more — at a glance.
            </p>
          </div>

          {/* Audience Verdict */}
          <div>
            <div className="bg-card rounded-xl shadow-md border border-border p-5 mb-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-4xl">&#128522;</span>
                <div>
                  <p className="text-lg font-bold text-foreground">Joyful</p>
                  <p className="text-sm text-muted-foreground">34.2% dominant</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge emotion="JOY" size="sm" />
                <Badge emotion="LOVE" size="sm" />
                <Badge emotion="FUNNY" size="sm" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Audience Verdict</h3>
            <p className="text-sm text-muted-foreground">
              One look tells you the dominant reaction — no scrolling required.
            </p>
          </div>

          {/* Smart Filtering */}
          <div>
            <div className="bg-card rounded-xl shadow-md border border-border p-5 mb-4">
              <div className="space-y-2">
                <Badge emotion="JOY" size="sm" />
                <Badge emotion="ANGER" size="sm" />
                <Badge emotion="LOVE" size="sm" />
                <Badge emotion="SADNESS" size="sm" />
                <Badge emotion="FUNNY" size="sm" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Smart Filtering</h3>
            <p className="text-sm text-muted-foreground">
              Filter comments by emotion to find exactly the reactions you&apos;re looking for.
            </p>
          </div>
        </div>

        {/* Full-width browser mockup */}
        <MockupFrame variant="browser" className="max-w-4xl mx-auto" />
      </Container>
    </section>
  );
}
