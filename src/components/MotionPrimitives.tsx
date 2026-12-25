import React from 'react';

export const ScrollProgressRail: React.FC = () => (
  <div className="no-print scroll-progress" aria-hidden="true" />
);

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
