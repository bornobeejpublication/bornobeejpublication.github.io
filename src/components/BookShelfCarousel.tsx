import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Package, Star, Truck } from 'lucide-react';
import type { Book, Combo } from '../types';
import { formatBDT, parsePriceNumber, toBengaliDigits } from '../lib/price';
import { BookCover } from './BookCover';

interface BookShelfCarouselProps {
  books: Book[];
  combos: Combo[];
  writerNameById: Map<string, string>;
  ratingByBookId: Map<string, { sum: number; count: number }>;
  onOpenBook: (book: Book) => void;
  onAddBook: (book: Book) => void;
  onAddCombo: (combo: Combo) => void;
}

interface TierTab {
  id: string;
  label: string;
  kind: 'combo' | 'books';
  books: Book[];
  combos?: Combo[];
}

export function BookShelfCarousel({
  books,
  combos,
  writerNameById,
  ratingByBookId,
  onOpenBook,
  onAddBook,
  onAddCombo,
}: BookShelfCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const tabs = useMemo<TierTab[]>(() => {
    const result: TierTab[] = [];

    if (combos.length > 0) {
      result.push({
        id: 'combos',
        label: 'বিশেষ কম্বো প্যাকেজ',
        kind: 'combo',
        books: [],
        combos,
      });
    }

    const under250 = books.filter((b) => {
      const p = parsePriceNumber(b.price);
      return p !== null && p <= 250;
    });
    const mid250to400 = books.filter((b) => {
      const p = parsePriceNumber(b.price);
      return p !== null && p > 250 && p <= 400;
    });
    const over400 = books.filter((b) => {
      const p = parsePriceNumber(b.price);
      return p !== null && p > 400;
    });
    const discounted = books.filter((b) => {
      const p = parsePriceNumber(b.price);
      const o = parsePriceNumber(b.originalPrice);
      return p !== null && o !== null && o > p;
    });

    if (discounted.length > 0) {
      result.push({
        id: 'discount',
        label: 'বিশেষ ছাড়ের বই',
        kind: 'books',
        books: discounted,
      });
    }
    if (under250.length > 0) {
      result.push({
        id: 'under-250',
        label: '৳২৫০-এর নিচে বই',
        kind: 'books',
        books: under250,
      });
    }
    if (mid250to400.length > 0) {
      result.push({
        id: '250-400',
        label: '৳২৫০ – ৳৪০০ বই',
        kind: 'books',
        books: mid250to400,
      });
    }
    if (over400.length > 0) {
      result.push({
        id: 'over-400',
        label: '৳৪০০+ প্রিমিয়াম বই',
        kind: 'books',
        books: over400,
      });
    }
    if (result.length === 0 && books.length > 0) {
      result.push({
        id: 'all',
        label: 'জনপ্রিয় বইসমূহ',
        kind: 'books',
        books,
      });
    }

    return result;
  }, [books, combos]);

  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id ?? '');
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  if (!activeTab) return null;

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.72), behavior: 'smooth' });
  };

  return (
    <section
      id="offers"
      aria-labelledby="offers-heading"
      className="pt-8 sm:pt-10"
    >
      <div className="rounded-lg border border-[var(--deep)]/35 overflow-hidden bg-[var(--surface)] shadow-[0_6px_22px_-12px_rgba(15,59,48,0.18)]">
        {/* Colored Header Banner + Tier Tabs */}
        <div className="bg-[var(--deep)] text-[#f5f3ec] px-4 sm:px-6 pt-4 pb-0">
          <div className="flex items-center justify-between gap-4 mb-3.5">
            <h2
              id="offers-heading"
              className="font-display text-xl sm:text-2xl text-white flex items-center gap-2.5"
            >
              <Package className="w-5 h-5 text-[var(--gold)] shrink-0" aria-hidden="true" />
              <span>বাক্স ভর্তি বই ও বিশেষ অফার</span>
            </h2>
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-[var(--gold)] text-[#14231e] text-xs font-semibold tracking-wide shrink-0">
              বিশেষ ছাড় চলছে
            </span>
          </div>

          <div
            role="tablist"
            aria-label="অফার ও মূল্যসীমা"
            className="flex items-end gap-1.5 overflow-x-auto pb-0 -mx-1 px-1"
          >
            {tabs.map((tab) => {
              const active = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTabId(tab.id);
                    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
                  }}
                  className={`px-3.5 sm:px-4 py-2 text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 rounded-t-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--deep)] dark:text-[var(--gold)] shadow-sm'
                      : 'bg-white/12 text-[#eef3ef] hover:bg-white/20'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Cards Row */}
        <div className="relative px-3 sm:px-5 py-6">
          <button
            type="button"
            aria-label="বামে স্ক্রল করুন"
            onClick={() => scrollBy(-1)}
            className="hidden sm:grid place-items-center absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-md bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] shadow-md hover:border-[var(--gold)] cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="ডানে স্ক্রল করুন"
            onClick={() => scrollBy(1)}
            className="hidden sm:grid place-items-center absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-12 rounded-md bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] shadow-md hover:border-[var(--gold)] cursor-pointer transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div
            ref={scrollRef}
            className="flex gap-4 sm:gap-5 overflow-x-auto scroll-smooth pb-2 px-1 sm:px-6 snap-x snap-mandatory"
          >
            {activeTab.kind === 'combo' && activeTab.combos
              ? activeTab.combos.map((combo) => {
                  const included = combo.bookIds
                    .map((id) => books.find((b) => b.id === id))
                    .filter((b): b is Book => Boolean(b));
                  const priceNum = parsePriceNumber(combo.price);
                  const origNum = parsePriceNumber(combo.originalPrice);

                  return (
                    <article
                      key={combo.id}
                      className="snap-start w-[11.5rem] sm:w-[12.5rem] shrink-0 flex flex-col items-center text-center group"
                    >
                      <div className="w-full h-[9.5rem] bg-[var(--surface-subtle)] rounded-md p-3 flex items-center justify-center border border-[var(--line)]/60 group-hover:border-[var(--gold)] transition-colors">
                        {included.length > 0 ? (
                          <div className="flex items-center justify-center">
                            {included.slice(0, 3).map((b, idx) => (
                              <div
                                key={b.id}
                                className={`w-14 ${idx > 0 ? '-ml-5' : ''}`}
                                style={{ zIndex: idx + 1 }}
                              >
                                <BookCover
                                  title={b.title}
                                  color={b.color}
                                  coverUrl={b.coverUrl}
                                  size="xs"
                                />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <Package className="w-8 h-8 text-[var(--muted)]" />
                        )}
                      </div>

                      <h3 className="mt-2.5 text-[13px] font-medium text-[var(--ink)] line-clamp-2 leading-snug">
                        {combo.title}
                      </h3>

                      <div className="mt-1.5 flex flex-col items-center tabular-nums">
                        {origNum && priceNum && origNum > priceNum && (
                          <span className="text-[11px] text-[var(--muted)] line-through">
                            {formatBDT(origNum)}
                          </span>
                        )}
                        {priceNum && (
                          <span className="text-[15px] font-bold text-[#0e6b4f] dark:text-[var(--gold)]">
                            {formatBDT(priceNum)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddCombo(combo)}
                        className="mt-2 px-3 py-1 text-[11px] font-medium rounded-full border border-[var(--deep)]/40 text-[var(--deep)] dark:text-[var(--gold)] hover:bg-[var(--deep)] hover:text-white transition-colors cursor-pointer"
                      >
                        ব্যাগে যোগ করুন
                      </button>
                    </article>
                  );
                })
              : activeTab.books.map((book) => {
                  const wName = writerNameById.get(book.writerId) ?? 'অজ্ঞাত লেখক';
                  const stats = ratingByBookId.get(book.id);
                  const ratingAvg = stats ? stats.sum / stats.count : null;
                  const priceNum = parsePriceNumber(book.price);
                  const origNum = parsePriceNumber(book.originalPrice);
                  const available = book.inStock !== false;

                  return (
                    <article
                      key={book.id}
                      className="snap-start w-[9.5rem] sm:w-[10.8rem] shrink-0 flex flex-col items-center text-center group"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenBook(book)}
                        className="w-[7.8rem] sm:w-[8.6rem] block bg-transparent border-0 p-0 cursor-pointer transition-transform duration-200 group-hover:-translate-y-1"
                      >
                        <BookCover
                          title={book.title}
                          writerName={wName}
                          color={book.color}
                          coverUrl={book.coverUrl}
                          size="sm"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenBook(book)}
                        className="mt-2.5 text-[13px] font-medium text-[var(--ink)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] line-clamp-1 max-w-full cursor-pointer"
                      >
                        {book.title}
                      </button>

                      {ratingAvg !== null && stats && stats.count > 0 && (
                        <div className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] tabular-nums">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-2.5 h-2.5 ${
                                n <= Math.round(ratingAvg)
                                  ? 'fill-[#f59e0b] text-[#f59e0b]'
                                  : 'text-[var(--line)]'
                              }`}
                            />
                          ))}
                          <span className="text-[var(--muted)] ml-0.5">
                            ({toBengaliDigits(stats.count)})
                          </span>
                        </div>
                      )}

                      <div className="mt-1 flex flex-col items-center leading-tight tabular-nums">
                        {origNum && priceNum && origNum > priceNum && (
                          <span className="text-[11px] text-[var(--muted)] line-through">
                            {formatBDT(origNum)}
                          </span>
                        )}
                        {priceNum ? (
                          <span className="text-[15px] font-bold text-[#0e6b4f] dark:text-[var(--gold)]">
                            {formatBDT(priceNum)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--muted)]">মূল্য দেখুন</span>
                        )}
                      </div>

                      {available ? (
                        <button
                          type="button"
                          onClick={() => onAddBook(book)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#15803d] dark:text-[#6ee7b7] hover:underline cursor-pointer"
                        >
                          <Truck className="w-3 h-3" />
                          <span>স্টকে আছে</span>
                        </button>
                      ) : (
                        <span className="mt-1.5 text-[11px] text-[var(--muted)]">স্টক শেষ</span>
                      )}
                    </article>
                  );
                })}
          </div>
        </div>
      </div>
    </section>
  );
}
