'use client';

import React, { forwardRef, useState } from 'react';

export interface ProgressiveDisclosureProps {
  headline: React.ReactNode;
  details: React.ReactNode;
  expandLabel?: string;
  collapseLabel?: string;
  className?: string;
}

const ProgressiveDisclosure = forwardRef<HTMLDivElement, ProgressiveDisclosureProps>(
  (
    {
      headline,
      details,
      expandLabel = 'See breakdown',
      collapseLabel = 'Hide details',
      className = '',
    },
    ref
  ) => {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
      <div ref={ref} className={className}>
        {/* Headline - always visible */}
        <div className="headline-section">{headline}</div>

        {/* Toggle button */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline underline-offset-2 transition-colors"
          aria-expanded={isExpanded}
        >
          {isExpanded ? collapseLabel : expandLabel}
        </button>

        {/* Details - shown when expanded */}
        {isExpanded && (
          <div
            className="mt-3 animate-in fade-in slide-in-from-top-2 duration-200"
            role="region"
            aria-label="Additional details"
          >
            {details}
          </div>
        )}
      </div>
    );
  }
);

ProgressiveDisclosure.displayName = 'ProgressiveDisclosure';

export default ProgressiveDisclosure;
