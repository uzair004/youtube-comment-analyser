'use client';

import Link from 'next/link';
import {
  GitCompare,
  BarChart3,
  Sparkles,
  Clock,
  Columns,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui';
import { Container } from '@/components/layout';
import FeatureCard from '@/components/home/FeatureCard';

const FEATURES = [
  {
    icon: <GitCompare className="size-5" />,
    title: 'Deep Comparison',
    description:
      'Compare audience reactions across multiple videos side by side. See which content resonates most.',
  },
  {
    icon: <BarChart3 className="size-5" />,
    title: 'Strength & Weakness Analysis',
    description:
      'Identify what audiences love and what triggers negative reactions in your content.',
  },
  {
    icon: <Sparkles className="size-5" />,
    title: 'Niche Insights',
    description:
      'Discover emotion patterns specific to your content niche and audience demographics.',
  },
  {
    icon: <Clock className="size-5" />,
    title: 'Video Timeline',
    description:
      'See how emotions evolve throughout a video\'s comment history over time.',
  },
  {
    icon: <Columns className="size-5" />,
    title: 'Compare Tool',
    description:
      'Put two or more videos head-to-head with synchronized emotion breakdowns.',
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
            Powerful tools for anyone who wants to understand what audiences actually think — not just what they click.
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
            Start Analyzing Free
          </Link>
        </div>
      </Container>
    </section>
  );
}
