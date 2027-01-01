import type { Book } from '../types';
import { toBengaliDigits } from '../lib/price';
import { BookCover } from './BookCover';

interface CategoryVisualStripProps {
  categories: { label: string; count: number }[];
  allCategoryLabel: string;
  books: Book[];
  onSelectCategory: (category: string) => void;
}

export function CategoryVisualStrip({
  categories,
  allCategoryLabel,
  books,
  onSelectCategory,
}: CategoryVisualStripProps) {
  const realCats = categories.filter((c) => c.label !== allCategoryLabel && c.count > 0);
  if (realCats.length === 0) return null;

  return (
    <section
      aria-labelledby="shop-category-heading"
      className="pt-8 sm:pt-10"
    >
      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-4 sm:p-5">
        <h2
          id="shop-category-heading"
          className="font-display text-lg sm:text-xl text-[var(--ink)] mb-4"
        >
          বিভাগ অনুযায়ী খুঁজুন
        </h2>

        <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-1">
          {realCats.map((cat) => {
            const sample = books.find((b) => b.type === cat.label);
            return (
              <button
                key={cat.label}
                type="button"
                onClick={() => onSelectCategory(cat.label)}
                className="group w-[6.6rem] sm:w-[7.5rem] shrink-0 flex flex-col items-center text-center cursor-pointer"
              >
                <div className="w-full h-[6.4rem] sm:h-[7rem] rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)]/70 group-hover:border-[var(--deep)] dark:group-hover:border-[var(--gold)] flex items-center justify-center p-2.5 transition-all group-hover:shadow-sm">
                  {sample ? (
                    <div className="w-[3.2rem] sm:w-[3.6rem]">
                      <BookCover
                        title={sample.title}
                        color={sample.color}
                        coverUrl={sample.coverUrl}
                        size="xs"
                      />
                    </div>
                  ) : null}
                </div>
                <span className="mt-2 text-xs sm:text-[13px] font-medium text-[var(--ink)] group-hover:text-[var(--deep)] dark:group-hover:text-[var(--gold)] line-clamp-1">
                  {cat.label}
                </span>
                <span className="text-[10.5px] text-[var(--muted)] tabular-nums">
                  {toBengaliDigits(cat.count)}টি বই
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
