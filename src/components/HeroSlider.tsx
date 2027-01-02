import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { HeroBanner, SiteContent } from '../types';

interface HeroSliderProps {
  content: SiteContent;
  customBanners?: HeroBanner[];
  hasCombos: boolean;
  hasNewReleases: boolean;
  onExploreBooks: () => void;
  onExploreWriters: () => void;
  onExploreCombos: () => void;
  onOpenManuscript: () => void;
  onNavigateLink?: (href: string) => void;
}

interface SlideItem {
  id: string;
  imageUrl?: string;
  kicker: string;
  titleLine1: string;
  titleLine2?: string;
  subtitle: string;
  primaryLabel: string;
  primaryAction: () => void;
  secondaryLabel?: string;
  secondaryAction?: () => void;
  bgClass: string;
  card1: { label: string; color: string };
  card2: { label: string; color: string };
  card3: { label: string; color: string };
}

export function HeroSlider({
  content,
  customBanners = [],
  hasCombos,
  hasNewReleases,
  onExploreBooks,
  onExploreWriters,
  onExploreCombos,
  onOpenManuscript,
  onNavigateLink,
}: HeroSliderProps) {
  const { hero, brand, toggles } = content;

  const posterSlides: SlideItem[] = customBanners.map((b) => ({
    id: `banner-${b.id}`,
    imageUrl: b.imageUrl,
    kicker: brand.brandName,
    titleLine1: b.title,
    subtitle: b.subtitle ?? '',
    primaryLabel: b.ctaLabel?.trim() || 'বই দেখুন',
    primaryAction: () => {
      if (b.ctaLink?.trim() && onNavigateLink) {
        onNavigateLink(b.ctaLink.trim());
      } else {
        onExploreBooks();
      }
    },
    bgClass: 'bg-[var(--deep)]',
    card1: { label: hero.stack1Label, color: hero.stack1Color },
    card2: { label: hero.stack2Label, color: hero.stack2Color },
    card3: { label: hero.stack3Label, color: hero.stack3Color },
  }));

  const defaultSlides: SlideItem[] = [
    {
      id: 'brand',
      kicker: brand.brandName,
      titleLine1: hero.headlineLine1,
      titleLine2: hero.headlineLine2,
      subtitle: hero.subtitle,
      primaryLabel: hero.ctaLabel || 'বই দেখুন',
      primaryAction: onExploreBooks,
      secondaryLabel: brand.navWriters,
      secondaryAction: onExploreWriters,
      bgClass: 'bg-[var(--deep)]',
      card1: { label: hero.stack1Label, color: hero.stack1Color },
      card2: { label: hero.stack2Label, color: hero.stack2Color },
      card3: { label: hero.stack3Label, color: hero.stack3Color },
    },
    ...(hasNewReleases
      ? [
          {
            id: 'new',
            kicker: 'নতুন প্রকাশনা',
            titleLine1: 'সদ্য প্রকাশিত ও',
            titleLine2: 'নির্বাচিত বাংলা বই',
            subtitle:
              'নতুন সংস্করণ, যত্নশীল সম্পাদনা এবং চিরায়ত ও সমকালীন সাহিত্যের সেরা সংগ্রহ—এখন সরাসরি ঘরে বসে সংগ্রহ করুন।',
            primaryLabel: 'নতুন বই দেখুন',
            primaryAction: onExploreBooks,
            secondaryLabel: 'পাণ্ডুলিপি জমা দিন',
            secondaryAction: onOpenManuscript,
            bgClass: 'bg-[#123347]',
            card1: { label: 'নতুন', color: '#243f6b' },
            card2: { label: 'উপন্যাস', color: '#6e2940' },
            card3: { label: 'কবিতা', color: '#1f5a47' },
          },
        ]
      : []),
    ...(hasCombos
      ? [
          {
            id: 'combo',
            kicker: 'বিশেষ ছাড়',
            titleLine1: 'কম্বো প্যাকেজ ও',
            titleLine2: 'বইমেলা সংগ্রহ',
            subtitle:
              'প্রিয় লেখকদের একাধিক বই একসাথে কম্বো সেটে নিয়ে পান বিশেষ সাশ্রয়—উপহার কিংবা নিজের সংগ্রহের জন্য দারুণ।',
            primaryLabel: 'কম্বো প্যাকেজ দেখুন',
            primaryAction: onExploreCombos,
            secondaryLabel: 'সব বই',
            secondaryAction: onExploreBooks,
            bgClass: 'bg-[#3d211b]',
            card1: { label: 'প্যাকেজ', color: '#7a5310' },
            card2: { label: 'বিশেষ সেট', color: '#0f3b30' },
            card3: { label: 'ছাড়', color: '#6e2940' },
          },
        ]
      : []),
  ];

  const slides: SlideItem[] = posterSlides.length > 0 ? [...posterSlides, ...defaultSlides] : defaultSlides;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interactionTick, setInteractionTick] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const count = slides.length;
  const activeIndex = index % count;
  const slide = slides[activeIndex];

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      setIndex((prev) => (prev + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, count, interactionTick]);

  const goToSlide = (nextIdx: number) => {
    setIndex(((nextIdx % count) + count) % count);
    setInteractionTick((t) => t + 1);
  };

  return (
    <section
      className="w-full max-w-[78rem] mx-auto px-3 sm:px-6 pt-3 sm:pt-4 overflow-hidden"
      aria-roledescription="carousel"
      aria-label="প্রধান প্রদর্শনী"
    >
      <div
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setPaused(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setPaused(false);
        }}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          touchStartXRef.current = null;
          if (startX === null || count <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? startX;
          const delta = endX - startX;
          if (Math.abs(delta) > 45) {
            goToSlide(delta < 0 ? activeIndex + 1 : activeIndex - 1);
          }
        }}
        className={`relative rounded-xl overflow-hidden shadow-sm border border-[var(--line)] ${slide.bgClass} text-[#f1f5f2] transition-colors duration-500`}
      >
        {slide.imageUrl && (
          <>
            <img
              src={slide.imageUrl}
              alt={slide.titleLine1}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#0A2540]/95 via-[#0A2540]/75 to-[#0A2540]/35"
              aria-hidden="true"
            />
          </>
        )}

        <div
          className={`relative z-10 px-4 py-6 sm:px-8 sm:py-8 md:px-10 md:py-9 min-h-[12.5rem] sm:min-h-[15rem] md:min-h-[17.5rem] grid items-center gap-4 sm:gap-6 ${
            !slide.imageUrl && toggles.showHeroStack
              ? 'grid-cols-[1.3fr_0.9fr] sm:grid-cols-[1.25fr_1fr]'
              : 'grid-cols-1'
          }`}
        >
          <div className="max-w-[36rem]">
            <p className="text-[11px] sm:text-xs md:text-[13px] text-[var(--gold)] font-medium tracking-wide mb-1.5 sm:mb-2">
              {slide.kicker}
            </p>
            <h1 className="font-display text-lg sm:text-3xl md:text-[2.35rem] leading-tight text-[#f7f9f7] mb-2 sm:mb-3 font-bold">
              {slide.titleLine1}
              {slide.titleLine2 && (
                <>
                  <span className="hidden sm:inline"> </span>
                  <span className="block sm:inline">{slide.titleLine2}</span>
                </>
              )}
            </h1>
            {slide.subtitle && (
              <p className="text-[#dce6e1] text-[11px] sm:text-xs md:text-[15px] max-w-[30rem] mb-3.5 sm:mb-5 leading-relaxed line-clamp-2 md:line-clamp-3">
                {slide.subtitle}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={slide.primaryAction}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 sm:py-2.5 bg-[var(--gold)] text-[#111827] text-xs sm:text-sm font-semibold rounded-[3px] border border-[var(--gold)] hover:brightness-95 transition whitespace-nowrap cursor-pointer shadow-sm"
              >
                <span>{slide.primaryLabel}</span>
                <ArrowRight className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
              </button>
              {slide.secondaryLabel && slide.secondaryAction && (
                <button
                  type="button"
                  onClick={slide.secondaryAction}
                  className="hidden xs:inline-flex sm:inline-flex items-center px-3 sm:px-4 py-2 sm:py-2.5 border border-[#d6e3dc]/50 text-[#f1f5f2] text-xs sm:text-sm hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {slide.secondaryLabel}
                </button>
              )}
            </div>
          </div>

          {!slide.imageUrl && toggles.showHeroStack && (
            <div
              className="flex justify-center items-center h-[8rem] sm:h-[11rem] md:h-[14rem] select-none shrink-0"
              aria-hidden="true"
            >
              <div
                className="hero-stack-card w-[3.5rem] sm:w-[5.2rem] md:w-[7.2rem] h-[5rem] sm:h-[7.6rem] md:h-[10.5rem] -mr-3 sm:-mr-4 -rotate-[8deg] rounded-[2px] p-1 sm:p-1.5"
                style={{ backgroundColor: slide.card1.color }}
              >
                <div className="hero-stack-inner font-display text-[9px] sm:text-xs md:text-sm text-[#fdfaf2]">
                  <span className="w-3 sm:w-5 h-px bg-[#D49B00]/70 mb-1 sm:mb-2" />
                  <span className="truncate max-w-full px-0.5">{slide.card1.label}</span>
                  <span className="w-3 sm:w-5 h-px bg-[#D49B00]/70 mt-1 sm:mt-2" />
                </div>
              </div>

              <div
                className="hero-stack-card w-[4.1rem] sm:w-[6.2rem] md:w-[8.4rem] h-[6rem] sm:h-[9rem] md:h-[12.2rem] z-10 rounded-[2px] p-1 sm:p-1.5"
                style={{ backgroundColor: slide.card2.color }}
              >
                <div className="hero-stack-inner font-display text-[11px] sm:text-sm md:text-base text-[#fdfaf2]">
                  <span className="w-4 sm:w-6 h-px bg-[#D49B00]/75 mb-1.5 sm:mb-2.5" />
                  <span className="truncate max-w-full px-0.5">{slide.card2.label}</span>
                  <span className="w-4 sm:w-6 h-px bg-[#D49B00]/75 mt-1.5 sm:mt-2.5" />
                </div>
              </div>

              <div
                className="hero-stack-card w-[3.5rem] sm:w-[5.2rem] md:w-[7.2rem] h-[5rem] sm:h-[7.6rem] md:h-[10.5rem] -ml-3 sm:-ml-4 rotate-[8deg] rounded-[2px] p-1 sm:p-1.5"
                style={{ backgroundColor: slide.card3.color }}
              >
                <div className="hero-stack-inner font-display text-[9px] sm:text-xs md:text-sm text-[#fdfaf2]">
                  <span className="w-3 sm:w-5 h-px bg-[#D49B00]/70 mb-1 sm:mb-2" />
                  <span className="truncate max-w-full px-0.5">{slide.card3.label}</span>
                  <span className="w-3 sm:w-5 h-px bg-[#D49B00]/70 mt-1 sm:mt-2" />
                </div>
              </div>
            </div>
          )}
        </div>

        {count > 1 && (
          <div className="relative z-10 px-4 sm:px-6 pb-2.5 pt-1 flex items-center justify-between border-t border-white/10 bg-black/10">
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`স্লাইড ${idx + 1}`}
                  aria-pressed={idx === activeIndex}
                  onClick={() => goToSlide(idx)}
                  className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex ? 'w-5 sm:w-7 bg-[var(--gold)]' : 'w-1.5 sm:w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="আগের স্লাইড"
                onClick={() => goToSlide(activeIndex - 1)}
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-white/30 hover:border-[var(--gold)] hover:text-[var(--gold)] grid place-items-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="পরের স্লাইড"
                onClick={() => goToSlide(activeIndex + 1)}
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-white/30 hover:border-[var(--gold)] hover:text-[var(--gold)] grid place-items-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
