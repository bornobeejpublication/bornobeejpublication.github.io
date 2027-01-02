import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { Book } from '../types';
import { formatBDT, parsePriceNumber, toBengaliDigits } from '../lib/price';

interface LookInsideModalProps {
  book: Book | null;
  writerName: string;
  onClose: () => void;
  onAddToCart?: (book: Book) => void;
}

function getSafePdfPreviewInfo(rawUrl?: string): { safeUrl: string; embedUrl: string } | null {
  const trimmed = rawUrl?.trim() ?? '';
  if (!trimmed || !/^https?:\/\/\S+$/i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname.includes('drive.google.com')) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId = fileMatch?.[1] || (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam) ? idParam : '');
      if (fileId) {
        return {
          safeUrl: trimmed,
          embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        };
      }
    }
    return { safeUrl: trimmed, embedUrl: trimmed };
  } catch {
    return null;
  }
}

export function LookInsideModal({
  book,
  writerName,
  onClose,
  onAddToCart,
}: LookInsideModalProps) {
  const [fontScale, setFontScale] = useState<'sm' | 'md' | 'lg'>('md');
  const [viewMode, setViewMode] = useState<'pages' | 'pdf' | 'text'>('pages');
  const [pageIndex, setPageIndex] = useState(0);

  const pages = (book?.samplePages ?? []).filter((url) => Boolean(url?.trim()));
  const pdfInfo = getSafePdfPreviewInfo(book?.samplePdfUrl);
  const excerpt = book?.sampleExcerpt?.trim() ?? '';
  const hasPages = pages.length > 0;
  const hasPdf = Boolean(pdfInfo);
  const hasText = excerpt.length > 0;

  useEffect(() => {
    if (!book) return;
    setPageIndex(0);
    setViewMode(hasPages ? 'pages' : hasPdf ? 'pdf' : 'text');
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
  }, [book, hasPages, hasPdf, onClose]);

  if (!book) return null;

  const activeMode: 'pages' | 'pdf' | 'text' =
    viewMode === 'pages' && hasPages
      ? 'pages'
      : viewMode === 'pdf' && hasPdf
        ? 'pdf'
        : viewMode === 'text' && hasText
          ? 'text'
          : hasPages
            ? 'pages'
            : hasPdf
              ? 'pdf'
              : 'text';

  const modeCount = Number(hasPages) + Number(hasPdf) + Number(hasText);

  const textSizeClass =
    fontScale === 'sm'
      ? 'text-[0.98rem] leading-[1.9]'
      : fontScale === 'lg'
        ? 'text-[1.28rem] leading-[2.05]'
        : 'text-[1.12rem] leading-[1.95]';

  const priceNum = parsePriceNumber(book.price);
  const available = book.inStock !== false;
  const safeIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));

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
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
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
            {modeCount > 1 && (
              <div className="inline-flex border border-[var(--line)] rounded-[2px] overflow-hidden bg-[var(--bg)]">
                {hasPages && (
                  <button
                    type="button"
                    onClick={() => setViewMode('pages')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      activeMode === 'pages'
                        ? 'bg-[var(--deep)] text-white'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    পাতা ({toBengaliDigits(pages.length)})
                  </button>
                )}
                {hasPdf && (
                  <button
                    type="button"
                    onClick={() => setViewMode('pdf')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      activeMode === 'pdf'
                        ? 'bg-[var(--deep)] text-white'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF প্রিভিউ
                  </button>
                )}
                {hasText && (
                  <button
                    type="button"
                    onClick={() => setViewMode('text')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      activeMode === 'text'
                        ? 'bg-[var(--deep)] text-white'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    পাঠাংশ
                  </button>
                )}
              </div>
            )}

            {activeMode === 'text' && (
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
            )}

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
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeMode === 'pages' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span>ভেতরের নমুনা পাতা</span>
                <span className="tabular-nums font-medium">
                  পাতা {toBengaliDigits(safeIndex + 1)} / {toBengaliDigits(pages.length)}
                </span>
              </div>

              <div className="relative bg-white dark:bg-[#0d1613] border border-[var(--line)] p-2 sm:p-3 flex items-center justify-center min-h-[20rem]">
                <img
                  src={pages[safeIndex]}
                  alt={`${book.title} — নমুনা পাতা ${safeIndex + 1}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[58vh] w-auto object-contain mx-auto select-none"
                />

                {pages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="আগের পাতা"
                      disabled={safeIndex === 0}
                      onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[var(--deep)]/85 text-white border border-[var(--gold)]/60 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="পরের পাতা"
                      disabled={safeIndex >= pages.length - 1}
                      onClick={() => setPageIndex((i) => Math.min(pages.length - 1, i + 1))}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[var(--deep)]/85 text-white border border-[var(--gold)]/60 disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {pages.length > 1 && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  {pages.map((url, idx) => (
                    <button
                      key={`${url.slice(0, 32)}-${idx}`}
                      type="button"
                      onClick={() => setPageIndex(idx)}
                      aria-label={`পাতা ${idx + 1}`}
                      className={`w-12 h-16 border overflow-hidden rounded-[2px] cursor-pointer transition-all ${
                        idx === safeIndex
                          ? 'border-[var(--gold)] ring-2 ring-[var(--gold)]'
                          : 'border-[var(--line)] opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : activeMode === 'pdf' && pdfInfo ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                <span>প্রথম কয়েক পাতার PDF প্রিভিউ</span>
                <a
                  href={pdfInfo.safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--gold-ink)] hover:underline font-medium"
                >
                  নতুন ট্যাবে PDF খুলুন
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={pdfInfo.embedUrl}
                title={`${book.title} — PDF প্রিভিউ`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-[58vh] bg-white border border-[var(--line)]"
              />
              <p className="text-[11px] text-[var(--muted)] text-center">
                ব্রাউজারে প্রিভিউ না দেখালে উপরের “নতুন ট্যাবে PDF খুলুন” লিঙ্কে ক্লিক করুন।
              </p>
            </div>
          ) : (
            <div className="max-w-[58ch] mx-auto space-y-4">
              <p className="text-center font-display text-sm text-[var(--gold-ink)] mb-2">
                বই পরিচিতি ও নমুনা পাঠাংশ
              </p>
              <div className={`font-display whitespace-pre-line text-[var(--ink)] ${textSizeClass}`}>
                {excerpt || book.about || 'এই বইয়ের কোনো নমুনা পাঠাংশ বা বিবরণ যুক্ত করা হয়নি।'}
              </div>
              {book.note && (
                <div className="mt-6 pt-4 border-t border-[var(--line)] text-sm text-[var(--muted)]">
                  <p className="font-medium text-[var(--gold-ink)] mb-1">সম্পাদকের নোট:</p>
                  <p className="whitespace-pre-line">{book.note}</p>
                </div>
              )}
              <div className="mt-8 pt-5 border-t border-[var(--line)] text-center text-xs text-[var(--muted)]">
                সম্পূর্ণ বইটি পড়তে নিচের বাটন থেকে সংগ্রহ করুন।
              </div>
            </div>
          )}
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
