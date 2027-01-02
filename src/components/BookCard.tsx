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
  size?: 'compact' | 'normal';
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
  size = 'normal',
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

      {/* Crisp Left-Aligned Book Metadata */}
      <div className={`flex-1 flex flex-col text-left ${size === 'compact' ? 'pt-2 px-0.5' : 'pt-3.5 px-1'}`}>
        <button
          type="button"
          onClick={() => onOpenDetail(book)}
          className={`font-display text-[var(--ink)] leading-snug hover:text-[var(--deep)] dark:hover:text-[var(--gold)] transition-colors duration-200 cursor-pointer line-clamp-1 text-left ${
            size === 'compact' ? 'text-xs sm:text-[13px] font-bold' : 'text-[1.1rem] sm:text-[1.18rem] line-clamp-2'
          }`}
        >
          {book.title}
        </button>

        {onOpenWriter ? (
          <button
            type="button"
            onClick={() => onOpenWriter(book.writerId)}
            className={`text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] hover:underline mt-0.5 truncate cursor-pointer transition-colors text-left ${
              size === 'compact' ? 'text-[10px] sm:text-[11px]' : 'text-[12.5px]'
            }`}
          >
            {writerName}
          </button>
        ) : (
          <p className={`text-[var(--muted)] mt-0.5 truncate ${size === 'compact' ? 'text-[10px] sm:text-[11px]' : 'text-[12.5px]'}`}>
            {writerName}
          </p>
        )}

        {/* Rating */}
        <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] sm:text-[11px] text-amber-500 tabular-nums">
          <Star className="w-2.5 sm:w-3 h-2.5 sm:h-3 fill-amber-500 text-amber-500 shrink-0" />
          <span>{ratingAvg !== null && ratingCount > 0 ? toBengaliDigits(ratingAvg.toFixed(1)) : '৫.০'}</span>
        </p>

        {available && size !== 'compact' && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#15803d] dark:text-[#6ee7b7]">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            <span>{book.isPreOrder ? 'প্রি-অর্ডার চলছে' : 'স্টকে আছে'}</span>
          </p>
        )}

        {/* Inline Price + Strikethrough + Discount Badge */}
        <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums ${size === 'compact' ? 'mt-1 mb-1.5' : 'mt-2 mb-3 gap-x-2 gap-y-1'}`}>
          {priceNum ? (
            <>
              <span className={`font-bold text-[var(--ink)] ${size === 'compact' ? 'text-xs sm:text-sm' : 'text-[1.08rem]'}`}>
                {formatBDT(priceNum)}
              </span>
              {origNum && origNum > priceNum && (
                <span className={`text-[var(--muted)] line-through ${size === 'compact' ? 'text-[9.5px]' : 'text-xs'}`}>
                  {formatBDT(origNum)}
                </span>
              )}
              {discount !== null && (
                <span className={`font-medium whitespace-nowrap ${size === 'compact' ? 'text-[9.5px] text-red-500 font-semibold' : 'inline-flex items-center px-1.5 py-0.5 rounded-[3px] bg-[#c9382b] text-white text-[10px] leading-none'}`}>
                  ({toBengaliDigits(discount)}% ছাড়)
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-[var(--muted)]">মূল্য জানতে ক্লিক করুন</span>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-auto pt-0.5">
          {available ? (
            <button
              type="button"
              onClick={() => onAddToCart(book)}
              className={`w-full inline-flex items-center justify-center font-medium transition-colors cursor-pointer whitespace-nowrap ${
                size === 'compact'
                  ? 'py-1 sm:py-1.5 px-1 text-[10px] sm:text-xs text-[var(--deep)] dark:text-[var(--gold)] border border-[var(--deep)]/35 dark:border-[var(--gold)]/45 hover:bg-[var(--deep)] hover:text-white dark:hover:bg-[var(--gold)] dark:hover:text-[#111827] rounded-[3px]'
                  : 'gap-1.5 py-2 px-3 text-xs bg-transparent text-[var(--deep)] dark:text-[var(--gold)] border border-[var(--deep)]/45 dark:border-[var(--gold)]/55 hover:bg-[var(--deep)] hover:text-[#f1f5f2] dark:hover:bg-[var(--gold)] dark:hover:text-[#14231e] rounded-[3px]'
              }`}
            >
              {size !== 'compact' && <ShoppingBag className="w-3.5 h-3.5" />}
              <span>{book.isPreOrder ? 'প্রি-অর্ডার' : 'ব্যাগে যোগ করুন'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenDetail(book)}
              className="w-full py-1.5 px-2 text-[10.5px] font-medium bg-transparent text-[var(--muted)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[3px] transition-colors cursor-pointer whitespace-nowrap"
            >
              স্টকে এলে জানান
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
