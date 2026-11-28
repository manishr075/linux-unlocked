import React, { useRef } from 'react';
import { m, useScroll, useSpring } from 'motion/react';
import { prefersReducedMotion } from '../utils/motionPrefs';

export const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const ScrollProgressRail: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX }}
      className="no-print fixed top-0 left-0 right-0 h-[2px] origin-left z-50 bg-gradient-to-r from-[#3B82F6] via-[#60A5FA] to-[#8B5CF6] pointer-events-none"
    />
  );
};

export const RevealBlock: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}> = ({ children, className = '', delay = 0, y = 20 }) => {
  return (
    <m.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay, ease: EASE_EDITORIAL }}
      className={className}
    >
      {children}
    </m.div>
  );
};

export const SpotlightCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  tilt?: boolean;
}> = ({
  children,
  className = '',
  spotlightColor = 'rgba(59, 130, 246, 0.14)',
  tilt = false,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    if (tilt && !prefersReducedMotion()) {
      const rx = ((y / rect.height) - 0.5) * -4.5;
      const ry = ((x / rect.width) - 0.5) * 4.5;
      el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    }
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (tilt) {
      el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          '--spotlight-color': spotlightColor,
        } as React.CSSProperties
      }
      className={`spotlight-card group relative transition-[border-color,transform] duration-300 ease-out will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), var(--spotlight-color), transparent 65%)',
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

export const MagneticWrapper: React.FC<{
  children: React.ReactNode;
  className?: string;
  strength?: number;
}> = ({ children, className = '', strength = 0.22 }) => {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-flex transition-transform duration-200 ease-out ${className}`}
    >
      {children}
    </div>
  );
};

