import { useEffect } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Pencil, X } from 'lucide-react';
import type { Book, Writer } from '../types';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  writer: Writer | null;
  isSaved: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
  bookmarkBusy: boolean;
  onClose: () => void;
  onToggleBookmark: (book: Book, writerName: string) => void;
  onEditBook: (book: Book) => void;
  onViewWriter: (writerId: string) => void;
  onRequestLogin: () => void;
}

export function BookDetailModal({
  book,
  writer,
  isSaved,
  isAdmin,
  isSignedIn,
  bookmarkBusy,
  onClose,
  onToggleBookmark,
  onEditBook,
  onViewWriter,
  onRequestLogin,
}: BookDetailModalProps) {
  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [book, onClose]);

  if (!book) return null;

  const writerName = writer?.name ?? 'অজ্ঞাত লেখক';
  const metaItems = [
    writerName,
    book.type,
    book.year?.trim(),
    book.pages?.trim() ? `${book.pages.trim()} পৃষ্ঠা` : '',
  ].filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-6 sm:gap-8 items-start">
          <div className="max-w-[11rem] mx-auto sm:mx-0 w-full">
            <BookCover title={book.title} writerName={writerName} color={book.color} size="md" />
          </div>

          <div className="min-w-0 pr-6 sm:pr-4">
            <h2 id="book-modal-title" className="font-display text-3xl text-[var(--ink)] mb-2">
              {book.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--muted)] mb-5">
              {writer ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewWriter(writer.id);
                  }}
                  className="text-[var(--gold-ink)] hover:underline underline-offset-4 cursor-pointer"
                >
                  {writerName}
                </button>
              ) : (
                <span>{writerName}</span>
              )}
              {metaItems.slice(1).map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-2">
                  <span aria-hidden="true">·</span>
                  <span>{item}</span>
                </span>
              ))}
            </div>

            {book.isbn && (
              <p className="text-xs text-[var(--muted)] tabular-nums mb-4">
                ISBN: {book.isbn}
              </p>
            )}

            <p className="text-[var(--ink)] leading-relaxed mb-6">{book.about}</p>

            <div className="border-t border-[var(--line)] pt-5 mb-6">
              <h3 className="font-display text-lg text-[var(--gold-ink)] mb-2">সম্পাদকের নোট</h3>
              <p className="text-[var(--muted)] leading-relaxed">{book.note}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!book.isPreview && (
                isSignedIn ? (
                  <button
                    type="button"
                    disabled={bookmarkBusy}
                    onClick={() => onToggleBookmark(book, writerName)}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-sm border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                      isSaved
                        ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                        : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="w-4 h-4" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                    {isSaved ? 'সংরক্ষিত আছে' : 'সংরক্ষণ করুন'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onRequestLogin}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" />
                    সংরক্ষণে লগইন করুন
                  </button>
                )
              )}

              {book.readUrl && (
                <a
                  href={book.readUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[var(--gold)] text-[#14231e] font-medium rounded-[2px] hover:brightness-95 transition whitespace-nowrap shrink-0"
                >
                  বিস্তারিত পড়ুন
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditBook(book);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] rounded-[2px] hover:bg-[var(--gold)]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  সম্পাদনা করুন
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center px-4 py-2 text-sm border border-[var(--line)] text-[var(--ink)] rounded-[2px] hover:bg-[var(--surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
