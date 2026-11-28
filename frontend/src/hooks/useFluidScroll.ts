import { useEffect } from 'react';

/**
 * useFluidScroll: Provides luxurious, inertia-damped fluid momentum scrolling.
 * Emulates the physics of premium modern web experiences (e.g. Lenis / macOS smooth momentum)
 * without heavy external dependencies.
 */
export function useFluidScroll() {
  useEffect(() => {
    // Only apply on client side
    if (typeof window === 'undefined') return;

    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let isRunning = false;
    let animationFrameId: number | null = null;

    // Detect if the wheel event occurred inside a nested scrollable element (e.g., sidebar, modal)
    const isInsideScrollable = (element: HTMLElement | null, deltaY: number): boolean => {
      let curr = element;
      while (curr && curr !== document.body && curr !== document.documentElement) {
        const style = window.getComputedStyle(curr);
        const overflowY = style.overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
          const maxScroll = curr.scrollHeight - curr.clientHeight;
          if (maxScroll > 1) {
            // Check if it can actually scroll in the direction of the delta
            if (deltaY > 0 && curr.scrollTop < maxScroll - 1) return true;
            if (deltaY < 0 && curr.scrollTop > 1) return true;
          }
        }
        curr = curr.parentElement;
      }
      return false;
    };

    const tick = () => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY));

      const diff = targetY - currentY;

      // When difference is tiny, snap and stop animation loop
      if (Math.abs(diff) < 0.25) {
        currentY = targetY;
        window.scrollTo(0, targetY);
        isRunning = false;
        animationFrameId = null;
        return;
      }

      // Smooth inertia ease interpolation (0.09 = buttery smooth glide)
      currentY += diff * 0.09;
      window.scrollTo(0, currentY);

      animationFrameId = requestAnimationFrame(tick);
    };

    const handleWheel = (e: WheelEvent) => {
      // Respect user's motion preferences if reduce-motion is set
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      // Do not intercept if scrolling inside a nested scroll container
      if (isInsideScrollable(e.target as HTMLElement, e.deltaY)) {
        return;
      }

      // If body scroll is locked by an overlay/modal, do not scroll
      if (document.body.style.overflow === 'hidden') {
        return;
      }

      // Prevent the abrupt standard wheel jump
      e.preventDefault();

      let delta = e.deltaY;
      if (e.deltaMode === 1) {
        delta *= 32; // Line mode
      } else if (e.deltaMode === 2) {
        delta *= window.innerHeight; // Page mode
      }

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY + delta));

      if (!isRunning) {
        isRunning = true;
        currentY = window.scrollY;
        animationFrameId = requestAnimationFrame(tick);
      }
    };

    // Synchronize current position on external scroll events (e.g. scrollbar thumb drag or keyboard arrows)
    const handleScroll = () => {
      if (!isRunning) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    const handleResize = () => {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetY = Math.max(0, Math.min(maxScroll, targetY));
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, []);
}
