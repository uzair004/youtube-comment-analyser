import React from 'react';

export type SkeletonVariant = 'text' | 'circular' | 'rectangular';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  className?: string;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: 'h-4 rounded',
  circular: 'rounded-full aspect-square',
  rectangular: 'rounded-xl',
};

const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'text',
  className = '',
}) => {
  return (
    <div
      className={`
        animate-pulse
        bg-muted
        ${variantClasses[variant]}
        ${className}
      `.trim()}
      aria-hidden="true"
    />
  );
};

export default Skeleton;
