import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }

    const pointerQuery = window.matchMedia('(pointer: fine) and (hover: hover)');
    const check = () => {
      setEnabled(pointerQuery.matches && window.innerWidth >= 768);
    };

    check();
    pointerQuery.addEventListener('change', check);
    window.addEventListener('resize', check, { passive: true });
    return () => {
      pointerQuery.removeEventListener('change', check);
      window.removeEventListener('resize', check);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!enabled) return;

    const el = glowRef.current;
    if (!el) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = 0;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.16;
      currentY += dy * 0.16;
      el.style.transform = `translate3d(${(currentX - 240).toFixed(1)}px, ${(currentY - 240).toFixed(1)}px, 0)`;

      if (Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    el.style.transform = `translate3d(${(currentX - 240).toFixed(1)}px, ${(currentY - 240).toFixed(1)}px, 0)`;
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-10 h-[480px] w-[480px] rounded-full opacity-55 will-change-transform"
      style={{
        background:
          'radial-gradient(circle, rgba(139, 92, 246, 0.14) 0%, rgba(139, 92, 246, 0.04) 40%, transparent 72%)',
      }}
    />
  );
}
