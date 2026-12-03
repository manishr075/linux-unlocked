import React from 'react';
import { m, useScroll, useSpring } from 'motion/react';

export const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ScrollProgressRail: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX }}
      className="no-print fixed top-0 left-0 right-0 h-px origin-left z-50 bg-[#FAFAFA]/70 pointer-events-none"
    />
  );
};

export const RevealBlock: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}> = ({ children, className = '', delay = 0, y = 12 }) => {
  return (
    <m.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay, ease: EASE_EDITORIAL }}
      className={className}
    >
      {children}
    </m.div>
  );
};

/**
 * Restrained hairline container for cards without flashy cursor glow/tilt gimmicks.
 * Preserves component contract cleanly across routes.
 */
export const SpotlightCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
}> = ({ children, className = '' }) => {
  return (
    <div className={`transition-colors duration-150 ${className}`}>
      {children}
    </div>
  );
};

export const MagneticWrapper: React.FC<{
  children: React.ReactNode;
  className?: string;
  strength?: number;
}> = ({ children, className = '' }) => {
  return <div className={`inline-flex ${className}`}>{children}</div>;
};
