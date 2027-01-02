import type { Book } from '../types';
import { BookCover } from './BookCover';

interface BestsellerBannerProps {
  books: Book[];
  onOpenBook: (book: Book) => void;
}

export function BestsellerBanner({ books, onOpenBook }: BestsellerBannerProps) {
  const displayBooks = books.filter((b) => b.isBestseller).slice(0, 8);
  const finalBooks = displayBooks.length >= 3 ? displayBooks : books.slice(0, 6);

  if (finalBooks.length === 0) return null;

  return (
    <section aria-label="সেরা বিক্রিত বই" className="my-6 sm:my-8">
      <div className="bg-gradient-to-r from-[var(--deep)] via-[#094799] to-[#0E56B5] rounded-xl p-4 sm:p-6 text-white flex flex-col sm:flex-row items-center gap-4 sm:gap-6 shadow-sm overflow-hidden border border-[var(--deep)]/20">
        {/* Left: Heading */}
        <div className="w-full sm:w-40 shrink-0 text-left">
          <h3 className="font-display font-bold text-lg sm:text-2xl leading-tight text-white">
            সেরা বিক্রিত বই
          </h3>
          <p className="text-xs text-[#dce6e1] mt-1 hidden sm:block">
            পাঠকদের সর্বাধিক পছন্দের সেরা সাহিত্যকর্ম
          </p>
        </div>

        {/* Right: Horizontal Scrolling / Flex row of white card book covers */}
        <div className="w-full min-w-0 flex-1 flex items-center gap-3 overflow-x-auto py-1 no-scrollbar">
          {finalBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => onOpenBook(book)}
              className="bg-white rounded-lg p-1.5 sm:p-2 shrink-0 w-[5.5rem] sm:w-24 md:w-28 shadow-sm hover:-translate-y-0.5 transition-transform cursor-pointer border border-white/25 text-left group"
            >
              <div className="aspect-[2/3] w-full rounded-[2px] overflow-hidden">
                <BookCover
                  title={book.title}
                  color={book.color}
                  coverUrl={book.coverUrl}
                  size="sm"
                />
              </div>
              <p className="text-[10.5px] sm:text-xs font-semibold text-[#111827] mt-1.5 truncate group-hover:text-[var(--deep)] transition-colors">
                {book.title}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
