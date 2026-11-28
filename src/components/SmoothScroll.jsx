import { useEffect } from 'react';

const SmoothScroll = ({ children }) => {
  useEffect(() => {
    // Disable smooth scroll on touch devices (mobile/tablets)
    // Mobile devices use native momentum scrolling and avoid loading lenis/gsap.
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) return;

    let lenis;
    let rafId;
    let cancelled = false;

    Promise.all([import('lenis'), import('gsap/ScrollTrigger')]).then(
      ([{ default: Lenis }, { ScrollTrigger }]) => {
        if (cancelled) return;

        lenis = new Lenis({
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          direction: 'vertical',
          gestureDirection: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 1,
          smoothTouch: false,
          touchMultiplier: 2,
          infinite: false,
        });

        function raf(time) {
          lenis.raf(time);
          ScrollTrigger.update();
          rafId = requestAnimationFrame(raf);
        }

        rafId = requestAnimationFrame(raf);
      }
    );

    return () => {
      cancelled = true;
      if (lenis) lenis.destroy();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return <>{children}</>;
};

export default SmoothScroll;
