import { ArrowRight, Feather } from 'lucide-react';
import type { SiteInfo } from '../types';
import { toBengaliDigits } from '../lib/price';

interface PublicationHeritageStripProps {
  brandName: string;
  siteInfo: SiteInfo;
  bookCount: number;
  writerCount: number;
  categoryCount: number;
  onOpenManuscript: () => void;
  onExploreWriters: () => void;
}

export function PublicationHeritageStrip({
  brandName,
  siteInfo,
  bookCount,
  writerCount,
  categoryCount,
  onOpenManuscript,
  onExploreWriters,
}: PublicationHeritageStripProps) {
  const stats = [
    { label: 'প্রকাশিত বই', value: bookCount },
    { label: 'লেখকবৃন্দ', value: writerCount },
    { label: 'সাহিত্য বিভাগ', value: categoryCount },
  ];

  const firstParagraph =
    siteInfo.about
      ?.split(/\n+/)
      .map((line) => line.trim())
      .find(Boolean) ||
    'সাহিত্যের বিশুদ্ধ চর্চা, যত্নশীল সম্পাদনা ও মানসম্মত মুদ্রণের মাধ্যমে বাংলা বইকে পাঠকের কাছে পৌঁছে দেওয়াই আমাদের মূল লক্ষ্য।';

  return (
    <section
      aria-labelledby="heritage-heading"
      className="pt-16 sm:pt-20"
    >
      <div className="border-y border-[var(--line)] py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-10 lg:gap-14 items-center">
          {/* Publisher Editorial Note & Signature */}
          <div className="space-y-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--gold-ink)] font-medium">
              এক নজরে প্রকাশনী
            </p>
            <h2
              id="heritage-heading"
              className="font-display text-[1.65rem] sm:text-[2.05rem] text-[var(--ink)] leading-snug"
            >
              শব্দের প্রতি দায়বদ্ধতা, পাঠকের প্রতি বিশ্বস্ততা
            </h2>
            <p className="text-[0.96rem] text-[var(--muted)] leading-[1.85] max-w-[42rem] line-clamp-3">
              {firstParagraph}
            </p>

            <div className="pt-2 flex flex-wrap items-end justify-between gap-5">
              {siteInfo.founder?.trim() && (
                <div className="pl-3.5 border-l-2 border-[var(--gold)]">
                  <p className="font-display text-lg text-[var(--ink)] leading-tight">
                    {siteInfo.founder}
                  </p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    প্রতিষ্ঠাতা-পরিচালক ও প্রকাশক · {brandName}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={onOpenManuscript}
                  className="inline-flex items-center gap-1.5 text-[var(--deep)] dark:text-[var(--gold)] font-medium hover:underline cursor-pointer"
                >
                  <Feather className="w-3.5 h-3.5" />
                  পাণ্ডুলিপি জমা দিন
                </button>
                <button
                  type="button"
                  onClick={onExploreWriters}
                  className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--gold-ink)] transition-colors cursor-pointer"
                >
                  লেখক তালিকা
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Typographic Ledger Figures */}
          <div className="grid grid-cols-3 divide-x divide-[var(--line)] border border-[var(--line)] bg-[var(--surface)]/70">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="px-3 sm:px-6 py-6 sm:py-8 text-center flex flex-col items-center justify-center"
              >
                <span className="font-display text-[2rem] sm:text-[2.6rem] leading-none text-[var(--deep)] dark:text-[var(--gold)] tabular-nums">
                  {toBengaliDigits(stat.value)}
                </span>
                <span className="mt-2.5 text-[11px] sm:text-xs text-[var(--muted)] tracking-wide">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
