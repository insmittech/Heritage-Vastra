import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface BlurTextProps {
  text: string;
  delay?: number;
  animateBy?: 'words' | 'characters';
  direction?: 'top' | 'bottom' | 'left' | 'right';
  threshold?: number;
  rootMargin?: string;
  stepDuration?: number;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  animateImmediately?: boolean;
  onAnimationComplete?: () => void;
}

/**
 * Adapted from React Bits BlurText (MIT + Commons Clause) for Heritage Vastra.
 * Respects prefers-reduced-motion and ensures hero text never blocks LCP.
 */
export function BlurText({
  text,
  delay = 45,
  animateBy = 'words',
  direction = 'top',
  threshold = 0.1,
  rootMargin = '0px',
  stepDuration = 0.38,
  className = '',
  as: Tag = 'p',
  animateImmediately = false,
  onAnimationComplete,
}: BlurTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const [inView, setInView] = useState(animateImmediately || Boolean(prefersReducedMotion));
  const containerRef = useRef<HTMLElement | null>(null);

  const elements = useMemo(() => {
    if (animateBy === 'words') {
      return text.split(' ');
    }
    return text.split('');
  }, [text, animateBy]);

  useEffect(() => {
    if (animateImmediately || prefersReducedMotion || inView) {
      return;
    }
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [animateImmediately, prefersReducedMotion, inView, threshold, rootMargin]);

  if (prefersReducedMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  const initialOffset = {
    top: { y: -14, x: 0 },
    bottom: { y: 14, x: 0 },
    left: { x: -14, y: 0 },
    right: { x: 14, y: 0 },
  }[direction];

  return (
    <Tag ref={containerRef as React.RefObject<never>} className={className} aria-label={text}>
      {elements.map((segment, index) => {
        const isLast = index === elements.length - 1;
        return (
          <motion.span
            key={`${segment}-${index}`}
            aria-hidden="true"
            className="inline-block will-change-[transform,filter,opacity]"
            initial={{
              filter: 'blur(8px)',
              opacity: 0,
              ...initialOffset,
            }}
            animate={
              inView
                ? {
                    filter: 'blur(0px)',
                    opacity: 1,
                    x: 0,
                    y: 0,
                  }
                : undefined
            }
            transition={{
              duration: stepDuration,
              delay: (index * delay) / 1000,
              ease: [0.22, 1, 0.36, 1],
            }}
            onAnimationComplete={isLast ? onAnimationComplete : undefined}
          >
            {segment === ' ' ? '\u00A0' : segment}
            {animateBy === 'words' && !isLast ? '\u00A0' : null}
          </motion.span>
        );
      })}
    </Tag>
  );
}
