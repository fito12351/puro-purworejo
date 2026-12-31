'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  type HTMLMotionProps,
} from 'framer-motion';

export const SOFTY_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 24,
  mass: 0.75,
};

export const SOFTY_BOUNCE = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 20,
  mass: 0.7,
};

export function SoftyMotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function SoftyReveal({
  children,
  delay = 0,
  y = 22,
  className,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ ...SOFTY_SPRING, delay }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function SoftyStagger({
  children,
  className,
  style,
  staggerDelay = 0.06,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  staggerDelay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: staggerDelay } },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function SoftyStaggerItem({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20, scale: 0.97 },
        show: { opacity: 1, y: 0, scale: 1, transition: SOFTY_SPRING },
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function SoftyPopCard({
  children,
  className,
  style,
  ...rest
}: HTMLMotionProps<'div'>) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ y: 2, scale: 0.985 }}
      transition={SOFTY_BOUNCE}
      className={className}
      style={style}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function SoftyFloat({
  children,
  distance = 8,
  duration = 4.2,
  delay = 0,
  className,
  style,
}: {
  children: React.ReactNode;
  distance?: number;
  duration?: number;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      animate={{ y: [0, -distance, 0] }}
      transition={{ duration, delay, repeat: Infinity, ease: 'easeInOut' }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function SoftyPulseDot({
  color = '#249F5D',
  size = 10,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        flexShrink: 0,
      }}
    >
      <motion.span
        animate={{ scale: [1, 2.2], opacity: [0.7, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 999,
          backgroundColor: color,
        }}
      />
      <span
        style={{
          width: size,
          height: size,
          borderRadius: 999,
          backgroundColor: color,
          border: '1.5px solid #172620',
          position: 'relative',
        }}
      />
    </span>
  );
}

export function SoftyAnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  formatLocale = true,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  formatLocale?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(0);

  useEffect(() => {
    if (!inView) return;
    const from = prevRef.current;
    const to = value;
    const duration = 550;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (elapsed < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, inView]);

  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}
      {formatLocale ? display.toLocaleString('id-ID') : display}
      {suffix}
    </span>
  );
}

export function SoftyTabPanel({
  panelKey,
  children,
}: {
  panelKey: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={panelKey}
        initial={{ opacity: 0, y: 12, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.995 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function SoftyShimmer({
  height = 84,
  borderRadius = 16,
}: {
  height?: number;
  borderRadius?: number;
}) {
  return (
    <div
      className="softy-shimmer"
      style={{
        height,
        borderRadius,
        border: '2px solid #172620',
        width: '100%',
      }}
    />
  );
}
