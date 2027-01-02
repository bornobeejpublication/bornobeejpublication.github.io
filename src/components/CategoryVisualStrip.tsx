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

  // Key categories to showcase matching Image 2
  const featuredCatLabels = ['কবিতা', 'উপন্যাস', 'গল্প', 'গল্প ও ছোটগল্প', 'প্রবন্ধ', 'প্রবন্ধ ও গবেষণা', 'শিশুতোষ'];
  const displayCats = [
    ...realCats.filter((c) => featuredCatLabels.some((f) => c.label.includes(f) || f.includes(c.label))),
    ...realCats.filter((c) => !featuredCatLabels.some((f) => c.label.includes(f) || f.includes(c.label))),
  ].slice(0, 4);

  return (
    <section aria-labelledby="shop-category-heading" className="pt-6 sm:pt-8">
      <h2
        id="shop-category-heading"
        className="font-display text-lg sm:text-xl font-bold text-[var(--ink)] mb-3.5"
      >
        বিভাগ অনুযায়ী খুঁজুন
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
        {displayCats.map((cat) => {
          const sample =
            books.find((b) => b.type === cat.label) ||
            books.find((b) => b.type.includes(cat.label)) ||
            books[0];
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => onSelectCategory(cat.label)}
              className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-3 sm:p-3.5 flex items-center justify-between gap-2.5 shadow-[0_1px_4px_rgba(10,37,64,0.05)] hover:shadow-md hover:border-[var(--deep)] dark:hover:border-[var(--gold)] transition-all cursor-pointer text-left group"
            >
              <div className="min-w-0 flex-1">
                <span className="font-semibold text-xs sm:text-sm text-[var(--ink)] group-hover:text-[var(--deep)] dark:group-hover:text-[var(--gold)] transition-colors block truncate">
                  {cat.label}
                </span>
                <span className="text-[10.5px] sm:text-[11px] text-[var(--muted)] mt-0.5 block tabular-nums">
                  {toBengaliDigits(cat.count)}টি বই
                </span>
              </div>
              {sample && (
                <div className="w-9 sm:w-11 shrink-0 rounded-[2px] overflow-hidden shadow-xs border border-[var(--line)] bg-[var(--surface-subtle)]">
                  <BookCover
                    title={sample.title}
                    color={sample.color}
                    coverUrl={sample.coverUrl}
                    size="xs"
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
