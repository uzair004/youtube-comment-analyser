'use client';

import { useState, useEffect, useRef, type RefObject } from 'react';

/**
 * Reusable IntersectionObserver hook that fires once when element enters viewport.
 * Returns a ref to attach to the observed element and a boolean indicating visibility.
 */
export function useInView(
  options?: IntersectionObserverInit
): { ref: RefObject<HTMLElement | null>; isInView: boolean } {
  const ref = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, ...options }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [options]);

  return { ref, isInView };
}
