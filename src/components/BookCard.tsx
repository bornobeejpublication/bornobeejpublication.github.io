import { Heart, ShoppingBag, Star, Truck } from 'lucide-react';
import type { Book } from '../types';
import { formatBDT, getDiscountPercent, parsePriceNumber, toBengaliDigits } from '../lib/price';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  writerName: string;
  ratingAvg?: number | null;
  ratingCount?: number;
  isWishlisted?: boolean;
  onToggleWishlist?: (bookId: string) => void;
  onOpenDetail: (book: Book) => void;
  onOpenWriter?: (writerId: string) => void;
  onAddToCart: (book: Book) => void;
}

export function BookCard({
  book,
  writerName,
  ratingAvg = null,
  ratingCount = 0,
  isWishlisted = false,
  onToggleWishlist,
  onOpenDetail,
  onOpenWriter,
  onAddToCart,
}: BookCardProps) {
  const priceNum = parsePriceNumber(book.price);
  const origNum = parsePriceNumber(book.originalPrice);
  const discount = getDiscountPercent(book.price, book.originalPrice);
  const available = book.inStock !== false;

  const topTag = book.isPreOrder
    ? { label: 'প্রি-অর্ডার', cls: 'bg-[#1d3b4d] text-[#f4f1ea] border-[#c8a24b]/50' }
    : book.isBestseller
      ? { label: 'বেস্টসেলার', cls: 'bg-[#b3892a] text-[#fdfaf2] border-[#f4e2b0]/50' }
      : book.isNewRelease
        ? { label: 'নতুন প্রকাশ', cls: 'bg-[#174236] text-[#f4f1ea] border-[#d9a93a]/50' }
        : book.isPublisherPick
          ? { label: 'বর্ণবীজ সংগ্রহ', cls: 'bg-[#22463a] text-[#f5efe0] border-[#d9a93a]/50' }
          : null;

  return (
    <article className="group h-full flex flex-col">
      {/* Open Borderless Cover Stage */}
      <div className="relative w-full pb-2 pt-3 flex items-end justify-center">
        {onToggleWishlist && (
          <button
            type="button"
            aria-label={isWishlisted ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}
            aria-pressed={isWishlisted}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(book.id);
            }}
            className={`absolute bottom-4 right-1.5 z-20 w-8 h-8 rounded-full border grid place-items-center transition-all duration-200 cursor-pointer ${
              isWishlisted
                ? 'bg-[#7a2c24] border-[#7a2c24] text-[#faf4e8] shadow-sm opacity-100'
                : 'bg-[var(--surface)]/85 border-[var(--line)] text-[var(--muted)] hover:text-[#7a2c24] hover:border-[#7a2c24] opacity-80 group-hover:opacity-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenDetail(book)}
          className="relative w-[82%] max-w-[11rem] mx-auto block cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-offset-4"
        >
          {topTag && (
            <span
              className={`absolute -right-2 top-3 z-20 px-2.5 py-0.5 text-[10px] font-medium tracking-wide border shadow-sm ${topTag.cls}`}
            >
              {topTag.label}
            </span>
          )}
          <BookCover
            title={book.title}
            writerName={writerName}
            color={book.color}
            coverUrl={book.coverUrl}
            size="md"
          />
        </button>

        {/* Quiet grounding shelf shadow beneath the book */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[72%] h-2.5 rounded-[100%] bg-[#091914]/12 dark:bg-black/45 blur-[4px] transition-all duration-300 group-hover:w-[66%] group-hover:opacity-70"
        />
      </div>

      {/* Crisp Left-Aligned Rokomari-Style Book Metadata */}
      <div className="pt-3.5 flex-1 flex flex-col text-left px-1">
        <button
          type="button"
          onClick={() => onOpenDetail(book)}
          className="font-display text-[1.1rem] sm:text-[1.18rem] text-[var(--ink)] leading-snug hover:text-[var(--deep)] dark:hover:text-[var(--gold)] transition-colors duration-200 cursor-pointer line-clamp-2 text-left"
        >
          {book.title}
        </button>

        {onOpenWriter ? (
          <button
            type="button"
            onClick={() => onOpenWriter(book.writerId)}
            className="text-[12.5px] text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] hover:underline mt-0.5 truncate cursor-pointer transition-colors text-left"
          >
            {writerName}
          </button>
        ) : (
          <p className="text-[12.5px] text-[var(--muted)] mt-0.5 truncate">{writerName}</p>
        )}

        {ratingAvg !== null && ratingCount > 0 && (
          <p className="mt-1 inline-flex items-center gap-0.5 text-[11px] text-[var(--muted)] tabular-nums">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`w-3 h-3 ${
                  n <= Math.round(ratingAvg)
                    ? 'fill-[#f59e0b] text-[#f59e0b]'
                    : 'text-[var(--line)]'
                }`}
              />
            ))}
            <span className="ml-1">({toBengaliDigits(ratingCount)})</span>
          </p>
        )}

        {available && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#15803d] dark:text-[#6ee7b7]">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span>{book.isPreOrder ? 'প্রি-অর্ডার চলছে' : 'স্টকে আছে'}</span>
          </p>
        )}

        {/* Inline Price + Strikethrough + Discount Badge */}
        <div className="mt-2 mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
          {priceNum ? (
            <>
              <span className="text-[1.08rem] font-bold text-[var(--ink)]">
                {formatBDT(priceNum)}
              </span>
              {origNum && origNum > priceNum && (
                <span className="text-xs text-[var(--muted)] line-through">
                  {formatBDT(origNum)}
                </span>
              )}
              {discount !== null && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-[3px] bg-[#c9382b] text-white text-[10px] font-semibold leading-none whitespace-nowrap">
                  {toBengaliDigits(discount)}% ছাড়
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-[var(--muted)]">মূল্য জানতে ক্লিক করুন</span>
          )}
        </div>

        {/* Refined Outlined Editorial Action */}
        <div className="mt-auto pt-0.5">
          {available ? (
            <button
              type="button"
              onClick={() => onAddToCart(book)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-transparent text-[var(--deep)] dark:text-[var(--gold)] border border-[var(--deep)]/45 dark:border-[var(--gold)]/55 hover:bg-[var(--deep)] hover:text-[#f1f5f2] hover:border-[var(--deep)] dark:hover:bg-[var(--gold)] dark:hover:text-[#14231e] rounded-[3px] transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              {book.isPreOrder ? 'প্রি-অর্ডার করুন' : 'ব্যাগে যোগ করুন'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDetail(book)}
              className="w-full py-2 px-3 text-xs font-medium bg-transparent text-[var(--muted)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
            >
              স্টকে এলে জানান
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
