import React, { useState, useEffect, useRef, useCallback } from 'react';
import axiosInstance from '../../api/axios';
import { formatIndianDate } from '../../utils/localization';

const PROFILE_URL = 'https://www.instagram.com/bakeurcurls/';
const IMAGE_SLIDE_INTERVAL_MS = 5000;
const VIDEO_MAX_HOLD_MS = 25000;

export default function InstagramFeedCarousel({ compact = false }) {
  const [items, setItems] = useState([]);
  const [profileUrl, setProfileUrl] = useState(PROFILE_URL);
  const [username, setUsername] = useState('bakeurcurls');
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [isInteracting, setIsInteracting] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const videoRefs = useRef([]);
  const pendingTargetRef = useRef(null);
  const lastSettledRef = useRef(0);
  const scrollRafRef = useRef(null);
  const scrollSettleTimerRef = useRef(null);
  const userInitiatedRef = useRef(false);

  // Respect OS reduced-motion setting dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e) => {
      setPrefersReducedMotion(e.matches);
      if (e.matches) {
        setIsAutoPlaying(false);
        videoRefs.current.forEach((v) => {
          if (v && !v.paused) v.pause();
        });
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Fetch Instagram media via backend Meta API proxy
  useEffect(() => {
    let mounted = true;
    const fetchFeed = async () => {
      try {
        const res = await axiosInstance.get('/instagram');
        if (!mounted) return;
        if (res.data) {
          if (res.data.profileUrl) setProfileUrl(res.data.profileUrl);
          if (res.data.username) setUsername(res.data.username);
          if (Array.isArray(res.data.items)) setItems(res.data.items);
        }
      } catch (_err) {
        // Gracefully degrade to profile showcase card
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchFeed();
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToSlide = useCallback(
    (index, announce = false) => {
      const track = trackRef.current;
      const slide = slideRefs.current[index];
      if (!track || !slide || items.length === 0) return;

      const wrapped = ((index % items.length) + items.length) % items.length;
      const targetSlide = slideRefs.current[wrapped];
      if (!targetSlide) return;

      pendingTargetRef.current = wrapped;
      userInitiatedRef.current = announce;
      setActiveIndex(wrapped);

      track.scrollTo({
        left: targetSlide.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    },
    [items.length, prefersReducedMotion]
  );

  // Compute nearest slide index from track scrollLeft
  const findNearestIndex = useCallback(() => {
    const track = trackRef.current;
    if (!track || items.length === 0) return 0;
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < items.length; i++) {
      const el = slideRefs.current[i];
      if (!el) continue;
      const slideCenter = el.offsetLeft + el.clientWidth / 2;
      const dist = Math.abs(slideCenter - trackCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }, [items.length]);

  const handleSettle = useCallback(() => {
    const settled = findNearestIndex();
    pendingTargetRef.current = null;
    if (settled !== activeIndex) {
      setActiveIndex(settled);
    }
    if (settled !== lastSettledRef.current) {
      lastSettledRef.current = settled;
      if (userInitiatedRef.current && items.length > 0) {
        setLiveStatus(`Slide ${settled + 1} of ${items.length}`);
      }
    }
    userInitiatedRef.current = false;
  }, [activeIndex, findNearestIndex, items.length]);

  // Attach throttled scroll listener + scrollend (with debounced fallback only if scrollend unsupported)
  useEffect(() => {
    const track = trackRef.current;
    if (!track || items.length === 0) return;

    const supportsScrollEnd = 'onscrollend' in window;

    const onScroll = () => {
      if (pendingTargetRef.current === null) {
        if (!scrollRafRef.current) {
          scrollRafRef.current = requestAnimationFrame(() => {
            scrollRafRef.current = null;
            const nearest = findNearestIndex();
            setActiveIndex((prev) => (prev !== nearest ? nearest : prev));
          });
        }
      }

      if (!supportsScrollEnd) {
        clearTimeout(scrollSettleTimerRef.current);
        scrollSettleTimerRef.current = setTimeout(handleSettle, 140);
      }
    };

    const onScrollEnd = () => {
      handleSettle();
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', onScrollEnd);
    }

    return () => {
      track.removeEventListener('scroll', onScroll);
      if (supportsScrollEnd) {
        track.removeEventListener('scrollend', onScrollEnd);
      }
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
      clearTimeout(scrollSettleTimerRef.current);
    };
  }, [items.length, findNearestIndex, handleSettle]);

  // Synchronize video playback on active slide & pause inactive videos
  useEffect(() => {
    if (items.length === 0) return;
    items.forEach((item, idx) => {
      const videoEl = videoRefs.current[idx];
      if (!videoEl) return;
      if (idx === activeIndex && isAutoPlaying && !prefersReducedMotion) {
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else if (!videoEl.paused) {
        videoEl.pause();
      }
    });
  }, [activeIndex, isAutoPlaying, prefersReducedMotion, items]);

  // Auto-advance timer: 5s for images, safety hold for videos (videos also advance immediately onEnded)
  useEffect(() => {
    if (!isAutoPlaying || prefersReducedMotion || isInteracting || items.length < 2) {
      return undefined;
    }

    const currentItem = items[activeIndex];
    const delay = currentItem?.type === 'video' ? VIDEO_MAX_HOLD_MS : IMAGE_SLIDE_INTERVAL_MS;

    const timer = setTimeout(() => {
      scrollToSlide(activeIndex + 1, false);
    }, delay);

    return () => clearTimeout(timer);
  }, [activeIndex, isAutoPlaying, prefersReducedMotion, isInteracting, items, scrollToSlide]);

  const handlePrevious = () => {
    const base = pendingTargetRef.current !== null ? pendingTargetRef.current : activeIndex;
    scrollToSlide(base - 1, true);
  };

  const handleNext = () => {
    const base = pendingTargetRef.current !== null ? pendingTargetRef.current : activeIndex;
    scrollToSlide(base + 1, true);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="BakeUrCurls Instagram Feed"
      style={{
        padding: compact ? '60px 24px 20px' : '90px 24px',
        background: compact ? 'transparent' : 'rgba(168,122,81,0.03)',
      }}
    >
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 36,
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 14px',
                borderRadius: 20,
                background: 'rgba(168, 122, 81, 0.16)',
                border: '1px solid rgba(241, 213, 146, 0.35)',
                color: '#F1D592',
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: 12,
              }}
            >
              📸 Live From Instagram
            </span>
            <h2
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 'clamp(28px, 4vw, 42px)',
                fontWeight: 700,
                color: '#F1D592',
                marginBottom: 8,
              }}
            >
              Curls In Motion <span style={{ color: '#E8B4A0' }}>@{username}</span>
            </h2>
            <p style={{ color: 'rgba(251,246,238,0.6)', fontSize: 15 }}>
              Transformations, curly cuts &amp; salon Reels cycling straight from our Instagram studio
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {items.length > 1 && (
              <button
                type="button"
                className="buc-ig-action-btn"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                aria-pressed={!isAutoPlaying}
                style={{
                  padding: '10px 16px',
                  borderRadius: 10,
                  background: 'rgba(251,246,238,0.06)',
                  border: '1px solid rgba(241,213,146,0.35)',
                  color: '#F1D592',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  minHeight: 42,
                }}
              >
                {isAutoPlaying ? '⏸ Pause Slideshow' : '▶ Auto-Play Feed'}
              </button>
            )}
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="buc-ig-action-btn"
              style={{
                padding: '10px 20px',
                borderRadius: 10,
                background: 'linear-gradient(135deg, #A87A51, #754B2E)',
                color: '#fff',
                fontSize: 14,
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                minHeight: 42,
                boxShadow: '0 4px 16px rgba(168,122,81,0.35)',
              }}
            >
              Follow @{username} →
            </a>
          </div>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div
            style={{
              maxWidth: 520,
              height: 460,
              margin: '0 auto',
              borderRadius: 20,
              background: 'rgba(251,246,238,0.04)',
              border: '1px solid rgba(168,122,81,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'rgba(241,213,146,0.7)',
              fontSize: 15,
            }}
          >
            Loading @{username} feed...
          </div>
        )}

        {/* Fallback showcase when INSTAGRAM_ACCESS_TOKEN is not yet connected */}
        {!loading && items.length === 0 && (
          <div
            style={{
              background: 'rgba(251,246,238,0.04)',
              border: '1px solid rgba(168,122,81,0.28)',
              borderRadius: 20,
              padding: '36px 28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 24,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: '1 1 280px' }}>
              <img
                src="/buc-logo.png"
                alt="BakeUrCurls Instagram Profile"
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid #D4AF37',
                  boxShadow: '0 0 20px rgba(212,175,55,0.35)',
                  flexShrink: 0,
                }}
              />
              <div>
                <h3 style={{ color: '#fff', fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
                  @{username} on Instagram
                </h3>
                <p style={{ color: 'rgba(251,246,238,0.68)', fontSize: 14, lineHeight: 1.6 }}>
                  See real dry-cut transformations, curl styling Reels, and daily studio highlights directly on our Instagram page.
                </p>
              </div>
            </div>
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '12px 24px',
                borderRadius: 12,
                background: 'linear-gradient(135deg, #A87A51, #754B2E)',
                color: '#fff',
                fontWeight: 700,
                fontSize: 15,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>📸</span> Watch Reels &amp; Photos →
            </a>
          </div>
        )}

        {/* Live Rotating Instagram Feed Carousel */}
        {!loading && items.length > 0 && (
          <div
            className="buc-ig-viewport"
            onMouseEnter={() => setIsInteracting(true)}
            onMouseLeave={() => setIsInteracting(false)}
            onFocus={() => setIsInteracting(true)}
            onBlur={() => setIsInteracting(false)}
          >
            {/* Previous / Next Controls placed before track in DOM order */}
            {items.length > 1 && (
              <div className="buc-ig-controls">
                <button
                  type="button"
                  className="buc-ig-nav-btn"
                  onClick={handlePrevious}
                  aria-label="Previous Instagram post"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="buc-ig-nav-btn"
                  onClick={handleNext}
                  aria-label="Next Instagram post"
                >
                  ›
                </button>
              </div>
            )}

            {/* Native scrollable snap track */}
            <div
              ref={trackRef}
              className="buc-ig-track"
              tabIndex={0}
              role="group"
              aria-label="Instagram posts"
            >
              {items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  ref={(el) => {
                    slideRefs.current[idx] = el;
                  }}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${idx + 1} of ${items.length}`}
                  className="buc-ig-slide"
                  style={{
                    background: 'rgba(251,246,238,0.04)',
                    border: '1px solid rgba(168,122,81,0.3)',
                    borderRadius: 20,
                    overflow: 'hidden',
                  }}
                >
                  {/* Media Box (4:5 portrait Instagram ratio) */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      aspectRatio: '4 / 5',
                      background: '#130C08',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {item.type === 'video' ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[idx] = el;
                        }}
                        src={item.mediaUrl}
                        poster={item.posterUrl || undefined}
                        width={420}
                        height={525}
                        loading="lazy"
                        preload="metadata"
                        controls
                        muted
                        playsInline
                        onEnded={() => {
                          if (isAutoPlaying && !prefersReducedMotion && items.length > 1) {
                            scrollToSlide(idx + 1, false);
                          }
                        }}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <img
                        src={item.mediaUrl}
                        alt={item.caption ? item.caption.slice(0, 100) : `BakeUrCurls Instagram post ${idx + 1}`}
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    )}

                    {/* Top media badge */}
                    <span
                      style={{
                        position: 'absolute',
                        top: 14,
                        left: 14,
                        background: 'rgba(26,18,13,0.8)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(241,213,146,0.35)',
                        color: '#F1D592',
                        padding: '4px 10px',
                        borderRadius: 16,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {item.type === 'video' ? '🎬 Reel / Video' : '📸 Photo'}
                    </span>

                    <span
                      style={{
                        position: 'absolute',
                        top: 14,
                        right: 14,
                        background: 'rgba(26,18,13,0.8)',
                        color: 'rgba(251,246,238,0.85)',
                        padding: '4px 10px',
                        borderRadius: 16,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {idx + 1} / {items.length}
                    </span>
                  </div>

                  {/* Caption & Permalink Footer */}
                  <div style={{ padding: '18px 20px' }}>
                    <p
                      style={{
                        color: 'rgba(251,246,238,0.82)',
                        fontSize: 14,
                        lineHeight: 1.55,
                        marginBottom: 12,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: 42,
                      }}
                    >
                      {item.caption || 'Styled with love at BakeUrCurls Salon, Trivandrum.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <span style={{ color: 'rgba(251,246,238,0.45)', fontSize: 12 }}>
                        {item.timestamp ? formatIndianDate(item.timestamp, { format: 'medium' }) : `@${username}`}
                      </span>
                      <a
                        href={item.permalink || profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: '#F1D592',
                          fontSize: 13,
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        View on Instagram ↗
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Visually hidden polite status region */}
            <p className="buc-sr-only" role="status" aria-live="polite">
              {liveStatus}
            </p>

            {/* Marker dot buttons */}
            {items.length > 1 && (
              <nav className="buc-ig-markers" aria-label="Choose an Instagram post">
                {items.map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    className="buc-ig-marker-btn"
                    aria-label={`Go to Instagram post ${idx + 1}`}
                    aria-current={activeIndex === idx ? 'true' : undefined}
                    onClick={() => scrollToSlide(idx, true)}
                  />
                ))}
              </nav>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
