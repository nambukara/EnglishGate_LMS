'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { welcomePopupApi, WelcomePopupSlide } from '@/services/welcome-popup';
import { sanitizeUrl } from '@/lib/utils';

export function WelcomePopupModal() {
  const router = useRouter();
  const [slides, setSlides] = useState<WelcomePopupSlide[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  // Mobile swipe touch tracking
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const autoSlideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const delayTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function initWelcomePopup() {
      let alreadyDismissed = false;
      try {
        const dismissedUntil = localStorage.getItem('englishgate_popup_dismissed_until');
        if (dismissedUntil && new Date(dismissedUntil).getTime() > Date.now()) {
          alreadyDismissed = true;
        }
        const sessionDismissed = sessionStorage.getItem('englishgate_popup_dismissed_session');
        if (sessionDismissed === 'true') {
          alreadyDismissed = true;
        }
      } catch {
        // Ignore localStorage restrictions in private/incognito mode
      }

      // Fetch active slides from API (strictly database-backed)
      try {
        const res = await welcomePopupApi.getActiveSlides();
        const activeSlides = (res.data || []).filter((s) => s.isActive);
        if (isMounted && activeSlides.length > 0) {
          setSlides(activeSlides);
          if (alreadyDismissed) {
            setHasInteracted(true);
          } else {
            // 1.5s comfortable delay so visitor sees initial page load naturally
            delayTimerRef.current = setTimeout(() => {
              if (isMounted) setIsOpen(true);
            }, 1500);
          }
        }
      } catch (err) {
        console.warn('Welcome popup check skipped:', err);
      }
    }

    initWelcomePopup();

    return () => {
      isMounted = false;
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      if (autoSlideTimerRef.current) clearInterval(autoSlideTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setHasInteracted(true);
    try {
      if (dontShowAgain) {
        // Suppress for 30 days
        const until = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        localStorage.setItem('englishgate_popup_dismissed_until', until);
      } else {
        // By default, friendly 24-hour suppression so user is not repeatedly annoyed on refresh
        const until24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        localStorage.setItem('englishgate_popup_dismissed_until', until24h);
        sessionStorage.setItem('englishgate_popup_dismissed_session', 'true');
      }
    } catch {
      // Ignore storage errors
    }
  }, [dontShowAgain]);

  // Keyboard 'Escape' listener for easy dismissal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Auto-slide carousel effect (paused on hover / touch)
  useEffect(() => {
    if (!isOpen || slides.length <= 1 || isPaused) return;

    autoSlideTimerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);

    return () => {
      if (autoSlideTimerRef.current) clearInterval(autoSlideTimerRef.current);
    };
  }, [isOpen, slides.length, isPaused]);

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
    if (!touchStartX || !touchEndX) return;
    const distance = touchStartX - touchEndX;
    if (distance > 45) {
      // Swiped left -> next slide
      handleNext();
    } else if (distance < -45) {
      // Swiped right -> prev slide
      handlePrev();
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  const handleSlideClick = (targetUrl: string) => {
    const safeUrl = sanitizeUrl(targetUrl, { allowRelative: true });
    if (!safeUrl) return;
    handleClose();
    if (safeUrl.startsWith('http://') || safeUrl.startsWith('https://')) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } else {
      router.push(safeUrl);
    }
  };

  if (slides.length === 0) return null;

  const currentSlide = slides[currentIndex];

  return (
    <>
      {/* Floating Re-open Badge at Bottom Corner (Visible when popup is dismissed/closed) */}
      {!isOpen && hasInteracted && slides.length > 0 && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-40 group flex items-center gap-2.5 rounded-full bg-white/95 border border-blue-200/80 px-4 py-2.5 shadow-xl shadow-blue-600/15 hover:shadow-blue-600/25 hover:scale-105 active:scale-95 transition-all text-xs font-bold text-slate-700 hover:text-[#2563eb] cursor-pointer backdrop-blur-md"
          title="View Special Announcements & Offers"
          aria-label="View Special Announcements"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white text-[10px] shadow-xs">
            <Sparkles className="h-3 w-3" />
          </span>
          <span>Special Offers</span>
          {slides.length > 1 && (
            <span className="rounded-full bg-blue-100 text-[#2563eb] px-1.5 py-0.2 text-[10px] font-extrabold">
              {slides.length}
            </span>
          )}
        </button>
      )}

      {/* Main Modal Backdrop & Dialog */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl rounded-[2rem] bg-white shadow-2xl border border-slate-100 overflow-hidden transform animate-in zoom-in-95 duration-200 max-h-[92dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* Top Navigation & Status Header */}
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40 shrink-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-100/90 text-[#2563eb] text-[11px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="h-3 w-3" />
                  Special Announcement
                </span>
                {slides.length > 1 && (
                  <span className="text-[11px] font-bold text-slate-500 font-mono">
                    {currentIndex + 1} of {slides.length}
                  </span>
                )}
              </div>

              {/* Large, Easy-to-click Close Button */}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Announcement"
                className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer hover:rotate-90 duration-200"
                title="Close (Esc)"
              >
                <X className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Modal Body: Pure Clickable Promotional Image Banner */}
            <div className="overflow-y-auto flex-1 p-3 sm:p-4">
              <div
                className="relative w-full rounded-2xl overflow-hidden bg-slate-900 group cursor-pointer shadow-sm select-none border border-slate-200/80 min-h-[240px] max-h-[460px] sm:max-h-[500px] flex items-center justify-center"
                onClick={() => handleSlideClick(currentSlide.targetUrl)}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                title={`Click to open offer: ${currentSlide.targetUrl}`}
              >
                {/* Subtle blurred backdrop behind image (safe img element, no raw CSS url injection) */}
                {sanitizeUrl(currentSlide.imageUrl, { allowRelative: true, allowDataImage: true }) && (
                  <img
                    src={sanitizeUrl(currentSlide.imageUrl, { allowRelative: true, allowDataImage: true })!}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover filter blur-lg opacity-35 scale-110 pointer-events-none transition-all duration-500"
                  />
                )}

                {/* Main Graphic Banner - object-contain preserves all visual details & text on promotional images */}
                <img
                  key={`slide-img-${currentIndex}`}
                  src={sanitizeUrl(currentSlide.imageUrl, { allowRelative: true, allowDataImage: true }) || ''}
                  alt={currentSlide.title || 'Special Offer'}
                  className="relative z-10 max-h-[440px] sm:max-h-[480px] w-auto max-w-full object-contain mx-auto group-hover:scale-[1.01] transition-transform duration-300"
                />

                {/* Floating "Click to open" pill badge visible on hover */}
                <div className="absolute bottom-3 right-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/85 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md pointer-events-none">
                  <span>Click to view offer</span>
                  <ArrowRight className="h-3 w-3" />
                </div>

                {/* Previous & Next Slide Arrow Buttons */}
                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous Slide"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md border border-slate-200/70 flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next Slide"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md border border-slate-200/70 flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Controls & Action Bar */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
              {/* Pagination Dots (if multi-slide) or Subtle helper text */}
              {slides.length > 1 ? (
                <div className="flex items-center gap-1.5">
                  {slides.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      className={`h-2 transition-all rounded-full cursor-pointer ${
                        currentIndex === idx
                          ? 'w-6 bg-[#2563eb]'
                          : 'w-2 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-slate-400 font-medium">
                  Click banner to explore offer
                </span>
              )}

              {/* Right Side: "Don't show again" + Dismiss Button */}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(e) => setDontShowAgain(e.target.checked)}
                    className="h-3.5 w-3.5 rounded text-[#2563eb] border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Don&apos;t show again</span>
                </label>

                <button
                  type="button"
                  onClick={handleClose}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer border border-slate-200/60"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
