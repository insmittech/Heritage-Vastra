import { useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

export interface SpotlightCardProps {
  children: ReactNode;
  spotlightColor?: string;
  className?: string;
}

/**
 * Adapted from React Bits SpotlightCard for subtle pointer-fine ambient sheen.
 * Disabled gracefully for touch devices and reduced-motion preferences.
 */
export function SpotlightCard({
  children,
  spotlightColor = 'rgba(184, 149, 84, 0.14)',
  className = '',
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isActive, setIsActive] = useState(false);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse' || !containerRef.current) {
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    containerRef.current.style.setProperty('--hv-spot-x', `${x}px`);
    containerRef.current.style.setProperty('--hv-spot-y', `${y}px`);
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={(event) => {
        if (!prefersReducedMotion && event.pointerType === 'mouse') {
          setIsActive(true);
        }
      }}
      onPointerLeave={() => setIsActive(false)}
      className={`relative overflow-hidden ${className}`}
    >
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isActive ? 1 : 0,
            background: `radial-gradient(420px circle at var(--hv-spot-x, 50%) var(--hv-spot-y, 50%), ${spotlightColor}, transparent 72%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
