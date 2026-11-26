import { useEffect, useRef, forwardRef } from 'react';

const FadeUp = forwardRef(({ children, className = '', ...props }, externalRef) => {
  const domRef = useRef();

  // Use externalRef if provided, otherwise use internal domRef
  const ref = externalRef || domRef;

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    });

    const current = typeof ref === 'function' ? null : ref?.current;
    if (current) {
      observer.observe(current);
    }

    return () => {
      if (current) {
        observer.unobserve(current);
      }
    };
  }, [ref]);

  return (
    <div className={`fade-up ${className}`} ref={ref} {...props}>
      {children}
    </div>
  );
});

FadeUp.displayName = 'FadeUp';

export default FadeUp;
