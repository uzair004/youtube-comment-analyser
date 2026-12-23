'use client';

import Link from 'next/link';
import { GitCompare, BarChart3, FileText, Download } from 'lucide-react';
import { buttonVariants } from '@/components/ui';
import { Container } from '@/components/layout';
import FeatureCard from '@/components/home/FeatureCard';

const FEATURES = [
  {
    icon: <GitCompare className="size-5" />,
    title: 'Compare two videos',
    description: 'Put two comment sections side by side and see where the reactions split.',
  },
  {
    icon: <BarChart3 className="size-5" />,
    title: 'Leaderboards by emotion',
    description: 'Rank everything you have analysed: funniest, angriest, most loved, most confused.',
  },
  {
    icon: <FileText className="size-5" />,
    title: 'Transcript insights',
    description: 'Key points, tone shifts and topics from the video, next to how people reacted.',
  },
  {
    icon: <Download className="size-5" />,
    title: 'Take it with you',
    description: 'Export a share card, PDF or CSV, or call the REST API with your own key.',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-20 bg-gradient-to-b from-purple-500/5 via-card to-card border-t-2 border-purple-500/20">
      <Container>
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-foreground">
            Go Deeper Than Surface Metrics
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            What you can do once the comments are sorted.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-10">
          {FEATURES.map((feature) => (
            <FeatureCard
              key={feature.title}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
              gradient
            />
          ))}
        </div>

        <div className="text-center">
          <Link
            href="#hero"
            className={`${buttonVariants({ size: 'lg' })} bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700`}
          >
            Analyse a video
          </Link>
        </div>
      </Container>
    </section>
  );
}
