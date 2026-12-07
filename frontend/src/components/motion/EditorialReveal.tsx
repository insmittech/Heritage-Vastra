import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

export interface EditorialRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Restrained entrance inspired by MotionSites luxury editorial pacing.
 * Never keeps core shopping content hidden under reduced motion.
 */
export function EditorialReveal({ children, delay = 0, className = '' }: EditorialRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.48,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
