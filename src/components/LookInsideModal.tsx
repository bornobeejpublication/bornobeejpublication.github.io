import { useEffect, useState } from 'react';
import { BookOpen, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Book } from '../types';
import { formatBDT, parsePriceNumber } from '../lib/price';

interface LookInsideModalProps {
  book: Book | null;
  writerName: string;
  onClose: () => void;
  onAddToCart?: (book: Book) => void;
}

export function LookInsideModal({
  book,
  writerName,
  onClose,
  onAddToCart,
}: LookInsideModalProps) {
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');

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

  if (!book || !book.sampleExcerpt?.trim()) return null;

  const textSizeClass =
    fontScale === 'sm'
      ? 'text-[0.98rem] leading-[1.9]'
      : fontScale === 'lg'
        ? 'text-[1.28rem] leading-[2.05]'
        : 'text-[1.12rem] leading-[1.95]';

  const priceNum = parsePriceNumber(book.price);
  const available = book.inStock !== false;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="look-inside-title"
      onClick={onClose}
    >
      <div
        className="modal-panel w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#faf7f0] dark:bg-[#131f1b] text-[#1c2622] dark:text-[#eaf1ed] border border-[var(--line)] border-t-4 border-t-[var(--gold)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--surface)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[var(--gold-ink)] shrink-0" />
            <div className="min-w-0">
              <h2 id="look-inside-title" className="font-display text-xl truncate leading-tight">
                {book.title} — একটু পড়ে দেখুন
              </h2>
              <p className="text-xs text-[var(--muted)] truncate">{writerName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center border border-[var(--line)] rounded-[2px] bg-[var(--bg)]">
              <button
                type="button"
                aria-label="লেখা ছোট করুন"
                onClick={() => setFontScale((prev) => (prev === 'lg' ? 'md' : 'sm'))}
                className="p-1.5 hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs text-[var(--muted)]">অ</span>
              <button
                type="button"
                aria-label="লেখা বড় করুন"
                onClick={() => setFontScale((prev) => (prev === 'sm' ? 'md' : 'lg'))}
                className="p-1.5 hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reading Surface */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 sm:py-10">
          <div className="max-w-[56ch] mx-auto">
            <p className="text-center font-display text-sm text-[var(--gold-ink)] mb-6">
              নমুনা পাঠাংশ
            </p>
            <div className={`font-display whitespace-pre-line ${textSizeClass}`}>
              {book.sampleExcerpt.trim()}
            </div>
            <div className="mt-10 pt-5 border-t border-[var(--line)] text-center text-xs text-[var(--muted)]">
              সম্পূর্ণ বইটি পড়তে নিচের বাটন থেকে সংগ্রহ করুন।
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-sm tabular-nums">
            {priceNum ? (
              <span className="font-semibold text-[var(--deep)] dark:text-[var(--gold)]">
                মূল্য: {formatBDT(priceNum)}
              </span>
            ) : (
              <span className="text-[var(--muted)]">{book.type}</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs border border-[var(--line)] text-[var(--ink)] rounded-[2px] cursor-pointer"
            >
              বন্ধ করুন
            </button>
            {onAddToCart && available && (
              <button
                type="button"
                onClick={() => {
                  onAddToCart(book);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[var(--gold)]" />
                ব্যাগে যোগ করুন
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
