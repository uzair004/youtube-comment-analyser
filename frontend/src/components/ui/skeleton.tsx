import React from 'react';
import { cn } from "@/lib/utils"

export type SkeletonVariant = 'text' | 'circular' | 'rectangular';

export interface SkeletonProps extends React.ComponentProps<"div"> {
  variant?: SkeletonVariant;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: 'h-4 rounded',
  circular: 'rounded-full aspect-square',
  rectangular: 'rounded-xl',
};

function Skeleton({
  variant = 'text',
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse bg-muted",
        variantClasses[variant],
        className
      )}
      aria-hidden="true"
      {...props}
    />
  );
}

export { Skeleton }
export default Skeleton
