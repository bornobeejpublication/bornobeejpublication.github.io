import { useState } from 'react';
import { ChevronRight, Crown, Star } from 'lucide-react';
import type { Book, Writer } from '../types';
import { toBengaliDigits } from '../lib/price';
import { BookCover } from './BookCover';

interface CategoryLeaderboardProps {
  categories: { label: string; count: number }[];
  allCategoryLabel: string;
  books: Book[];
  writers: Writer[];
  ratingByBookId: Map<string, { sum: number; count: number }>;
  onOpenBook: (book: Book) => void;
  onOpenWriter: (writerId: string) => void;
  onSeeMoreCategory: (category: string) => void;
}

const COLUMN_THEMES = [
  {
    bg: 'bg-[#eef4fc] dark:bg-[#142333]',
    border: 'border-[#c8daf5] dark:border-[#29435f]',
    activeTab: 'bg-[#a9c4f2] text-[#0f2544] dark:bg-[#2b4f7a] dark:text-white',
    pillBg: 'bg-white dark:bg-[#0d1714]',
    link: 'text-[#1c4b8f] dark:text-[#93b9f5]',
  },
  {
    bg: 'bg-[#f4eefb] dark:bg-[#21182e]',
    border: 'border-[#decdf2] dark:border-[#423059]',
    activeTab: 'bg-[#d5b9f5] text-[#2b1447] dark:bg-[#5c3d85] dark:text-white',
    pillBg: 'bg-white dark:bg-[#0d1714]',
    link: 'text-[#5b2e91] dark:text-[#cfaef5]',
  },
  {
    bg: 'bg-[#eaf5f6] dark:bg-[#122628]',
    border: 'border-[#bfdfe2] dark:border-[#264b4f]',
    activeTab: 'bg-[#99cfd5] text-[#0d3338] dark:bg-[#276067] dark:text-white',
    pillBg: 'bg-white dark:bg-[#0d1714]',
    link: 'text-[#135c64] dark:text-[#8fd3da]',
  },
  {
    bg: 'bg-[#edf7ee] dark:bg-[#132617]',
    border: 'border-[#c3e2c7] dark:border-[#294e2e]',
    activeTab: 'bg-[#9fd4a6] text-[#123819] dark:bg-[#2c6634] dark:text-white',
    pillBg: 'bg-white dark:bg-[#0d1714]',
    link: 'text-[#1d6327] dark:text-[#90d89a]',
  },
];

function LeaderboardColumn({
  category,
  theme,
  books,
  writers,
  ratingByBookId,
  onOpenBook,
  onOpenWriter,
  onSeeMore,
}: {
  category: string;
  theme: (typeof COLUMN_THEMES)[number];
  books: Book[];
  writers: Writer[];
  ratingByBookId: Map<string, { sum: number; count: number }>;
  onOpenBook: (book: Book) => void;
  onOpenWriter: (writerId: string) => void;
  onSeeMore: () => void;
}) {
  const [mode, setMode] = useState<'books' | 'writers'>('books');

  const writerById = new Map(writers.map((w) => [w.id, w]));

  const rankedBooks = [...books]
    .sort((a, b) => {
      const aScore = (a.isBestseller ? 100 : 0) + (ratingByBookId.get(a.id)?.sum ?? 0);
      const bScore = (b.isBestseller ? 100 : 0) + (ratingByBookId.get(b.id)?.sum ?? 0);
      return bScore - aScore;
    })
    .slice(0, 4);

  const writerCountMap = new Map<string, number>();
  for (const b of books) {
    writerCountMap.set(b.writerId, (writerCountMap.get(b.writerId) ?? 0) + 1);
  }
  const rankedWriters = Array.from(writerCountMap.entries())
    .map(([id, count]) => ({ writer: writerById.get(id), count }))
    .filter((entry): entry is { writer: Writer; count: number } => Boolean(entry.writer))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return (
    <div className={`rounded-lg border ${theme.border} ${theme.bg} p-4 flex flex-col`}>
      <h3 className="font-display text-xl text-center text-[var(--ink)] mb-3 truncate">
        {category}
      </h3>

      {/* Segmented বই / লেখক Toggle */}
      <div className={`grid grid-cols-2 rounded-full p-0.5 mb-3 ${theme.pillBg}`}>
        <button
          type="button"
          onClick={() => setMode('books')}
          className={`py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
            mode === 'books' ? theme.activeTab : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          বই
        </button>
        <button
          type="button"
          onClick={() => setMode('writers')}
          className={`py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
            mode === 'writers' ? theme.activeTab : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          লেখক
        </button>
      </div>

      {/* Ranked Cards */}
      <div className="space-y-3 mt-1 flex-1">
        {mode === 'books'
          ? rankedBooks.map((book, idx) => {
              const wName = writerById.get(book.writerId)?.name ?? 'অজ্ঞাত লেখক';
              const stats = ratingByBookId.get(book.id);
              const avg = stats && stats.count > 0 ? stats.sum / stats.count : null;

              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => onOpenBook(book)}
                  className="w-full text-left bg-[var(--surface)] border border-black/5 dark:border-white/10 hover:border-[var(--gold)] rounded-md p-3 flex items-center gap-3 transition-colors cursor-pointer shadow-xs"
                >
                  <span className="w-5 text-xs sm:text-[13px] font-bold tabular-nums text-[var(--ink)] shrink-0 text-center">
                    {toBengaliDigits(idx + 1)}.
                  </span>
                  <div className="relative w-[4.5rem] sm:w-[4.75rem] shrink-0">
                    {idx === 0 && (
                      <Crown
                        aria-hidden="true"
                        className="w-4 h-4 fill-[#f59e0b] text-[#d97706] absolute -top-3 left-1/2 -translate-x-1/2 z-10"
                      />
                    )}
                    <BookCover
                      title={book.title}
                      color={book.color}
                      coverUrl={book.coverUrl}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm sm:text-[14px] font-semibold text-[var(--ink)] leading-snug line-clamp-2">
                      {book.title}
                    </p>
                    <p className="text-xs text-[var(--muted)] line-clamp-1">{wName}</p>
                    {avg !== null && (
                      <div className="pt-0.5 inline-flex items-center gap-0.5 text-[11px] text-[var(--muted)] tabular-nums">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3 h-3 ${
                              n <= Math.round(avg)
                                ? 'fill-[#f59e0b] text-[#f59e0b]'
                                : 'text-[var(--line)]'
                            }`}
                          />
                        ))}
                        <span className="ml-0.5">({toBengaliDigits(avg.toFixed(1))})</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          : rankedWriters.map(({ writer, count }, idx) => (
              <button
                key={writer.id}
                type="button"
                onClick={() => onOpenWriter(writer.id)}
                className="w-full text-left bg-[var(--surface)] border border-black/5 dark:border-white/10 hover:border-[var(--gold)] rounded-md p-3 flex items-center gap-3 transition-colors cursor-pointer shadow-xs"
              >
                <span className="w-5 text-xs sm:text-[13px] font-bold tabular-nums text-[var(--ink)] shrink-0 text-center">
                  {toBengaliDigits(idx + 1)}.
                </span>
                <div className="relative w-12 h-12 shrink-0">
                  {idx === 0 && (
                    <Crown
                      aria-hidden="true"
                      className="w-4 h-4 fill-[#f59e0b] text-[#d97706] absolute -top-3 left-1/2 -translate-x-1/2 z-10"
                    />
                  )}
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--deep)] text-[var(--gold)] grid place-items-center border border-[var(--line)]">
                    {writer.photoUrl?.trim() ? (
                      <img
                        src={writer.photoUrl}
                        alt={writer.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-display text-lg">{writer.name.trim()[0] || 'ল'}</span>
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--ink)] truncate">
                    {writer.name}
                  </p>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    {toBengaliDigits(count)}টি বই প্রকাশিত
                  </p>
                </div>
              </button>
            ))}
      </div>

      <button
        type="button"
        onClick={onSeeMore}
        className={`mt-3 pt-1 inline-flex items-center justify-center gap-0.5 text-xs font-semibold hover:underline cursor-pointer ${theme.link}`}
      >
        <span>আরও দেখুন</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function CategoryLeaderboard({
  categories,
  allCategoryLabel,
  books,
  writers,
  ratingByBookId,
  onOpenBook,
  onOpenWriter,
  onSeeMoreCategory,
}: CategoryLeaderboardProps) {
  const realCats = categories
    .filter((c) => c.label !== allCategoryLabel && c.count > 0)
    .slice(0, 4);

  if (realCats.length === 0) return null;

  return (
    <section aria-labelledby="leaderboard-heading" className="pt-12 sm:pt-14">
      <div className="flex items-center gap-4 mb-5">
        <h2
          id="leaderboard-heading"
          className="font-display text-2xl sm:text-[1.95rem] text-[var(--ink)] shrink-0"
        >
          বিভাগ অনুযায়ী সেরা তালিকা
        </h2>
        <span className="flex-1 h-px bg-[var(--gold)]/70" aria-hidden="true" />
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          realCats.length >= 4
            ? 'lg:grid-cols-4'
            : realCats.length === 3
              ? 'lg:grid-cols-3'
              : 'lg:grid-cols-2'
        } gap-4`}
      >
        {realCats.map((cat, idx) => (
          <LeaderboardColumn
            key={cat.label}
            category={cat.label}
            theme={COLUMN_THEMES[idx % COLUMN_THEMES.length]}
            books={books.filter((b) => b.type === cat.label)}
            writers={writers}
            ratingByBookId={ratingByBookId}
            onOpenBook={onOpenBook}
            onOpenWriter={onOpenWriter}
            onSeeMore={() => onSeeMoreCategory(cat.label)}
          />
        ))}
      </div>
    </section>
  );
}
