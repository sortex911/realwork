import React, { useRef, useState, useEffect } from 'react';

/**
 * LazyVideo Component
 *
 * Features:
 * - Intersection Observer for lazy loading (skipped when priority=true)
 * - Mobile/Desktop source switching without forced synchronous reflow
 * - Low-bandwidth preload strategy
 * - Smooth transition from poster/skeleton
 */
const LazyVideo = ({
  src,
  mobileSrc,
  poster,
  mobilePoster,
  className = '',
  autoPlay = true,
  muted = true,
  loop = true,
  playsInline = true,
  threshold = 0.1,
  priority = false
}) => {
  const videoRef = useRef(null);
  const [isInView, setIsInView] = useState(priority);
  const [isPortraitMobile, setIsPortraitMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth && window.innerWidth <= 1024;
  });

  useEffect(() => {
    let rafId = null;
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const next = window.innerHeight > window.innerWidth && window.innerWidth <= 1024;
        setIsPortraitMobile((prev) => (prev !== next ? next : prev));
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });

    let observer;
    if (!priority && videoRef.current) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        },
        { threshold }
      );
      observer.observe(videoRef.current);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (observer) observer.disconnect();
    };
  }, [threshold, priority]);

  const useMobileAsset = isPortraitMobile && mobileSrc;
  const source = useMobileAsset ? mobileSrc : src;
  const activePoster = (useMobileAsset && mobilePoster) ? mobilePoster : poster;
  const isImage = source && /\.(jpg|jpeg|png|webp|avif|gif)$/i.test(source);

  // Safari requires explicit .load() when dynamically adding <source> elements
  useEffect(() => {
    if (isInView && videoRef.current && !isImage) {
      const video = videoRef.current;

      video.load();
      if (autoPlay) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay was prevented — poster shown instead
          });
        }
      }
    }
  }, [isInView, source, isImage, autoPlay]);

  if (isImage) {
    return (
      <img
        ref={videoRef}
        src={source}
        className={className}
        alt=""
        loading="eager"
        style={{ objectFit: 'cover', width: '100%', height: '100%' }}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      className={className}
      poster={activePoster}
      autoPlay={autoPlay && isInView}
      muted={muted}
      loop={loop}
      playsInline={playsInline}
      webkit-playsinline="true"
      preload={priority ? 'metadata' : (isInView ? 'auto' : 'none')}
      onClick={() => {
        // Fallback for Safari if autoPlay was blocked
        if (videoRef.current && videoRef.current.paused) {
          videoRef.current.play();
        }
      }}
    >
      {isInView && <source src={source} type={source.endsWith('.webm') ? 'video/webm' : 'video/mp4'} />}
    </video>
  );
};

export default LazyVideo;
