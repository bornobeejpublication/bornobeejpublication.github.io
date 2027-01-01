import { Package, ShoppingBag } from 'lucide-react';
import type { Book, Combo } from '../types';
import { formatBDT, getDiscountPercent, parsePriceNumber, toBengaliDigits } from '../lib/price';
import { BookCover } from './BookCover';

interface ComboCardProps {
  combo: Combo;
  books: Book[];
  onAddCombo: (combo: Combo) => void;
}

export function ComboCard({ combo, books, onAddCombo }: ComboCardProps) {
  const includedBooks = combo.bookIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is Book => Boolean(b));

  const priceNum = parsePriceNumber(combo.price);
  const origNum = parsePriceNumber(combo.originalPrice);
  const discount = getDiscountPercent(combo.price, combo.originalPrice);

  return (
    <article className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-stretch transition-all hover:shadow-[0_12px_28px_-12px_rgba(15,59,48,0.22)] relative">
      {discount !== null && (
        <span className="bookmark-ribbon absolute top-0 right-5 px-2.5 pt-1.5 pb-3 text-[10.5px] font-medium bg-[#7a2c24] text-[#faf4e8] border-t border-[#d9a93a]/70 tabular-nums">
          {toBengaliDigits(discount)}% ছাড়
        </span>
      )}

      {/* Mini stacked covers */}
      <div className="w-36 sm:w-40 shrink-0 bg-[var(--surface-subtle)] p-4 rounded-[2px] flex items-center justify-center">
        {includedBooks.length > 0 ? (
          <div className="flex items-center justify-center">
            {includedBooks.slice(0, 3).map((book, idx) => (
              <div
                key={book.id}
                className={`w-16 sm:w-[4.5rem] shrink-0 transition-transform ${
                  idx > 0 ? '-ml-7' : ''
                } ${idx === 1 ? 'z-10 -translate-y-1.5' : ''}`}
              >
                <BookCover
                  title={book.title}
                  color={book.color}
                  coverUrl={book.coverUrl}
                  size="xs"
                />
              </div>
            ))}
          </div>
        ) : (
          <Package className="w-10 h-10 text-[var(--muted)]/50" />
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0 flex flex-col text-center sm:text-left">
        <p className="text-[11px] font-medium text-[var(--gold-ink)] inline-flex items-center justify-center sm:justify-start gap-1 mb-1">
          <Package className="w-3.5 h-3.5" />
          কম্বো প্যাকেজ ({toBengaliDigits(combo.bookIds.length)}টি বই)
        </p>

        <h3 className="font-display text-xl text-[var(--ink)] leading-snug pr-0 sm:pr-14">
          {combo.title}
        </h3>

        {combo.description && (
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1.5 leading-relaxed line-clamp-2">
            {combo.description}
          </p>
        )}

        {includedBooks.length > 0 && (
          <p className="text-xs text-[var(--ink)]/80 mt-2 line-clamp-1">
            অন্তর্ভুক্ত: {includedBooks.map((b) => b.title).join(', ')}
          </p>
        )}

        <div className="mt-auto pt-4 flex flex-wrap items-center justify-center sm:justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            {priceNum && (
              <span className="text-xl font-semibold text-[var(--deep)] dark:text-[var(--gold)]">
                {formatBDT(priceNum)}
              </span>
            )}
            {origNum && priceNum && origNum > priceNum && (
              <span className="text-xs text-[var(--muted)] line-through">
                {formatBDT(origNum)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAddCombo(combo)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--gold)] hover:text-[#14231e] border border-[var(--deep)] hover:border-[var(--gold)] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            প্যাকেজ ব্যাগে যোগ করুন
          </button>
        </div>
      </div>
    </article>
  );
}
