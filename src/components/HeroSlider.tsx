import { useEffect, useState } from 'react';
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

  const count = slides.length;
  const activeIndex = index % count;
  const slide = slides[activeIndex];

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`${slide.bgClass} text-[#f1f5f2] border-b border-[var(--gold)]/30 transition-colors duration-500 relative overflow-hidden`}
      aria-roledescription="carousel"
      aria-label="প্রধান প্রদর্শনী"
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
            className="absolute inset-0 bg-gradient-to-r from-[#09261f]/90 via-[#09261f]/65 to-[#09261f]/25"
            aria-hidden="true"
          />
        </>
      )}

      <div
        className={`relative z-10 max-w-[78rem] mx-auto px-4 sm:px-6 py-10 sm:py-14 min-h-[20rem] sm:min-h-[23rem] grid grid-cols-1 gap-10 items-center ${
          !slide.imageUrl && toggles.showHeroStack ? 'md:grid-cols-[1.2fr_1fr]' : 'md:grid-cols-1'
        }`}
      >
        <div className="max-w-[40rem]">
          <p className="text-xs sm:text-sm text-[var(--gold)] tracking-wide mb-2.5">
            {slide.kicker}
          </p>
          <h1 className="font-display text-[clamp(2.1rem,5vw,3.55rem)] leading-[1.2] text-[#f7f9f7] mb-4">
            {slide.titleLine1}
            {slide.titleLine2 && (
              <>
                <br />
                {slide.titleLine2}
              </>
            )}
          </h1>
          {slide.subtitle && (
            <p className="text-[#dce6e1] text-[1.02rem] max-w-[34rem] mb-7 leading-relaxed">
              {slide.subtitle}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={slide.primaryAction}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--gold)] text-[#14231e] font-semibold rounded-[2px] border border-[var(--gold)] hover:brightness-95 transition whitespace-nowrap cursor-pointer"
            >
              {slide.primaryLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            {slide.secondaryLabel && slide.secondaryAction && (
              <button
                type="button"
                onClick={slide.secondaryAction}
                className="inline-flex items-center px-5 py-2.5 border border-[#d6e3dc]/45 text-[#f1f5f2] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-[2px] transition-colors whitespace-nowrap cursor-pointer"
              >
                {slide.secondaryLabel}
              </button>
            )}
          </div>
        </div>

        {!slide.imageUrl && toggles.showHeroStack && (
          <div
            className="flex justify-center items-center h-[15rem] sm:h-[18rem] select-none"
            aria-hidden="true"
          >
            <div
              className="hero-stack-card w-[7.5rem] sm:w-[8.6rem] h-[11.5rem] sm:h-[13.2rem] -mr-5 -rotate-[9deg] rounded-[2px] hover:-rotate-[12deg] hover:-translate-y-1"
              style={{ backgroundColor: slide.card1.color }}
            >
              <div className="hero-stack-inner font-display text-lg sm:text-[1.3rem] text-[#fdfaf2]">
                <span className="w-6 h-px bg-[#d9a93a]/70 mb-3" />
                <span>{slide.card1.label}</span>
                <span className="w-6 h-px bg-[#d9a93a]/70 mt-3" />
              </div>
            </div>

            <div
              className="hero-stack-card w-[8.8rem] sm:w-[10.2rem] h-[13.5rem] sm:h-[15.4rem] z-10 rounded-[2px] hover:-translate-y-2"
              style={{ backgroundColor: slide.card2.color }}
            >
              <div className="hero-stack-inner font-display text-xl sm:text-[1.5rem] text-[#fdfaf2]">
                <span className="w-7 h-px bg-[#d9a93a]/75 mb-4" />
                <span>{slide.card2.label}</span>
                <span className="w-7 h-px bg-[#d9a93a]/75 mt-4" />
              </div>
            </div>

            <div
              className="hero-stack-card w-[7.5rem] sm:w-[8.6rem] h-[11.5rem] sm:h-[13.2rem] -ml-5 rotate-[9deg] rounded-[2px] hover:rotate-[12deg] hover:-translate-y-1"
              style={{ backgroundColor: slide.card3.color }}
            >
              <div className="hero-stack-inner font-display text-lg sm:text-[1.3rem] text-[#fdfaf2]">
                <span className="w-6 h-px bg-[#d9a93a]/70 mb-3" />
                <span>{slide.card3.label}</span>
                <span className="w-6 h-px bg-[#d9a93a]/70 mt-3" />
              </div>
            </div>
          </div>
        )}
      </div>

      {count > 1 && (
        <div className="relative z-10 max-w-[78rem] mx-auto px-4 sm:px-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`স্লাইড ${idx + 1}`}
                aria-pressed={idx === activeIndex}
                onClick={() => setIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-7 bg-[var(--gold)]' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="আগের স্লাইড"
              onClick={() => setIndex((prev) => (prev - 1 + count) % count)}
              className="w-8 h-8 rounded-full border border-white/30 hover:border-[var(--gold)] hover:text-[var(--gold)] grid place-items-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="পরের স্লাইড"
              onClick={() => setIndex((prev) => (prev + 1) % count)}
              className="w-8 h-8 rounded-full border border-white/30 hover:border-[var(--gold)] hover:text-[var(--gold)] grid place-items-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
