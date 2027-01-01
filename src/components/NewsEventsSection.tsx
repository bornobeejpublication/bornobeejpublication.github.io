import { Calendar, MapPin, Megaphone } from 'lucide-react';
import type { NewsCategory, NewsEvent } from '../types';

interface NewsEventsSectionProps {
  items: NewsEvent[];
}

const CATEGORY_META: Record<NewsCategory, { label: string; cls: string }> = {
  bookfair: { label: 'বইমেলা', cls: 'bg-[var(--gold)] text-[#14231e]' },
  launch: { label: 'মোড়ক উন্মোচন', cls: 'bg-[#6e2940] text-white' },
  event: { label: 'অনুষ্ঠান', cls: 'bg-[#123347] text-white' },
  news: { label: 'ঘোষণা', cls: 'bg-[var(--deep)] text-white' },
};

export function NewsEventsSection({ items }: NewsEventsSectionProps) {
  if (items.length === 0) return null;

  return (
    <section
      id="news"
      aria-labelledby="news-heading"
      className="max-w-[78rem] mx-auto px-4 sm:px-6 py-10 sm:py-14"
    >
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <span className="inline-flex items-center gap-2 shrink-0">
          <Megaphone className="w-5 h-5 text-[var(--gold-ink)]" aria-hidden="true" />
          <h2 id="news-heading" className="font-display text-[clamp(1.6rem,3vw,2.2rem)]">
            খবর ও ইভেন্ট
          </h2>
        </span>
        <span className="flex-1 h-px bg-[var(--gold)]/65 min-w-[2rem]" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => {
          const meta = CATEGORY_META[item.category] ?? CATEGORY_META.news;
          return (
            <article
              key={item.id}
              className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] overflow-hidden flex flex-col transition-colors"
            >
              {item.imageUrl && (
                <div className="aspect-[16/10] bg-[var(--surface-subtle)] overflow-hidden border-b border-[var(--line)]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-[2px] ${meta.cls}`}>
                    {meta.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.dateText}
                  </span>
                </div>

                <h3 className="font-display text-xl text-[var(--ink)] leading-snug mb-2">
                  {item.title}
                </h3>

                <p className="text-sm text-[var(--muted)] leading-relaxed flex-1">
                  {item.summary}
                </p>

                {item.location && (
                  <p className="mt-3 pt-2.5 border-t border-[var(--line)] inline-flex items-center gap-1.5 text-xs text-[var(--gold-ink)]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.location}</span>
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
