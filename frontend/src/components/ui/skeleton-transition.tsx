interface SkeletonTransitionProps {
  isLoading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SkeletonTransition({
  isLoading,
  skeleton,
  children,
  className,
}: SkeletonTransitionProps) {
  if (isLoading) {
    return <>{skeleton}</>;
  }

  return (
    <div className={`animate-in fade-in duration-300 ${className || ''}`}>
      {children}
    </div>
  );
}
