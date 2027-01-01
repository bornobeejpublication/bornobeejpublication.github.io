import { FormEvent, useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ExternalLink,
  HelpCircle,
  Heart,
  Link2,
  MessageCircle,
  Pencil,
  Share2,
  ShoppingBag,
  Star,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  LIMITS,
  type Book,
  type BookQuestion,
  type Review,
  type SiteContent,
  type Writer,
} from '../types';
import { submitBookQuestion, submitBookRequest, submitReview } from '../lib/catalogService';
import { formatBDT, getDiscountPercent, parsePriceNumber, toBengaliDigits } from '../lib/price';
import { getBookShareUrl } from '../lib/writerUrl';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  writer: Writer | null;
  allBooks?: Book[];
  content: SiteContent;
  reviews: Review[];
  questions?: BookQuestion[];
  isSaved: boolean;
  isWishlisted?: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
  bookmarkBusy: boolean;
  onClose: () => void;
  onToggleBookmark: (book: Book, writerName: string) => void;
  onToggleWishlist?: (bookId: string) => void;
  onEditBook: (book: Book) => void;
  onViewWriter: (writerId: string) => void;
  onSelectBook?: (book: Book) => void;
  onAddToCart?: (book: Book) => void;
  onOpenLookInside?: (book: Book) => void;
}

export function BookDetailModal({
  book,
  writer,
  allBooks = [],
  content,
  reviews,
  questions = [],
  isSaved,
  isWishlisted = false,
  isAdmin,
  isSignedIn,
  bookmarkBusy,
  onClose,
  onToggleBookmark,
  onToggleWishlist,
  onEditBook,
  onViewWriter,
  onSelectBook,
  onAddToCart,
  onOpenLookInside,
}: BookDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const [askerName, setAskerName] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [qaBusy, setQaBusy] = useState(false);
  const [qaNotice, setQaNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [reqOpen, setReqOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqNotice, setReqNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [coverZoomOpen, setCoverZoomOpen] = useState(false);

  useEffect(() => {
    if (!book) return;
    setReviewNotice(null);
    setQaNotice(null);
    setReqNotice(null);
    setReqOpen(false);
    setCoverZoomOpen(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (coverZoomOpen) {
          setCoverZoomOpen(false);
        } else {
          onClose();
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [book, coverZoomOpen, onClose]);

  if (!book) return null;

  const labels = content.books;
  const writerName = writer?.name ?? 'অজ্ঞাত লেখক';
  const priceNum = parsePriceNumber(book.price);
  const origNum = parsePriceNumber(book.originalPrice);
  const discount = getDiscountPercent(book.price, book.originalPrice);
  const available = book.inStock !== false;
  const metaItems = [
    writerName,
    book.type,
    book.year?.trim(),
    book.pages?.trim() ? `${book.pages.trim()} ${labels.pagesSuffix}` : '',
  ].filter(Boolean);

  const bookReviews = reviews.filter((r) => r.bookId === book.id && r.approved);
  const bookQuestions = questions.filter((q) => q.bookId === book.id && q.published);
  const avgRating =
    bookReviews.length > 0
      ? bookReviews.reduce((sum, r) => sum + r.rating, 0) / bookReviews.length
      : null;
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: bookReviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  const sameAuthorBooks = allBooks
    .filter((b) => b.isPublic && b.writerId === book.writerId && b.id !== book.id)
    .slice(0, 4);

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'বইয়ের নাম', value: book.title },
    { label: 'লেখক', value: writerName },
    ...(book.editorName?.trim() ? [{ label: 'সম্পাদক', value: book.editorName.trim() }] : []),
    { label: 'বিভাগ', value: book.type },
    ...(book.binding?.trim() ? [{ label: 'বাঁধাই', value: book.binding.trim() }] : []),
    ...(book.edition?.trim() ? [{ label: 'সংস্করণ', value: book.edition.trim() }] : []),
    ...(book.paperQuality?.trim() ? [{ label: 'কাগজের মান', value: book.paperQuality.trim() }] : []),
    ...(book.year?.trim() ? [{ label: 'প্রকাশকাল', value: book.year.trim() }] : []),
    ...(book.pages?.trim() ? [{ label: 'পৃষ্ঠা সংখ্যা', value: `${book.pages.trim()} ${labels.pagesSuffix}` }] : []),
    ...(book.isbn?.trim() ? [{ label: labels.isbnLabel, value: book.isbn.trim() }] : []),
  ];

  const shareUrl = getBookShareUrl(book.id);
  const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(`${book.title} — ${writerName} | ${shareUrl}`)}`;
  const hasSamplePdf = Boolean(
    book.samplePdfUrl?.trim() && /^https?:\/\/\S+$/i.test(book.samplePdfUrl.trim()),
  );
  const hasSampleContent =
    Boolean(book.sampleExcerpt?.trim()) ||
    Boolean(book.samplePages && book.samplePages.some((p) => Boolean(p?.trim()))) ||
    hasSamplePdf;

  const handleCopyBookLink = async () => {
    const shareUrl = getBookShareUrl(book.id);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2000);
      } catch {
        // Ignored
      }
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (book.isPreview) {
      setReviewNotice({
        type: 'err',
        text: 'নমুনা বইয়ে রিভিউ সংরক্ষণ করা যায় না। অ্যাডমিন প্যানেল থেকে লাইভ ক্যাটালগ সেভ করুন।',
      });
      return;
    }
    setReviewBusy(true);
    setReviewNotice(null);
    try {
      await submitReview({
        bookId: book.id,
        bookTitle: book.title,
        reviewerName,
        rating,
        comment,
      });
      setReviewerName('');
      setComment('');
      setRating(5);
      setReviewNotice({
        type: 'ok',
        text: 'ধন্যবাদ! আপনার রিভিউ জমা হয়েছে। অ্যাডমিন অনুমোদনের পর এটি প্রকাশিত হবে।',
      });
    } catch {
      setReviewNotice({
        type: 'err',
        text: 'রিভিউ পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const handleQuestionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (book.isPreview) {
      setQaNotice({
        type: 'err',
        text: 'নমুনা বইয়ে প্রশ্ন সংরক্ষণ করা যায় না। অ্যাডমিন প্যানেল থেকে লাইভ ক্যাটালগ সেভ করুন।',
      });
      return;
    }
    setQaBusy(true);
    setQaNotice(null);
    try {
      await submitBookQuestion({
        bookId: book.id,
        bookTitle: book.title,
        askerName,
        question: questionText,
      });
      setAskerName('');
      setQuestionText('');
      setQaNotice({
        type: 'ok',
        text: 'আপনার প্রশ্নটি পাঠানো হয়েছে। প্রকাশনী থেকে উত্তর দেওয়ার পর এখানে প্রকাশিত হবে।',
      });
    } catch (err) {
      setQaNotice({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'প্রশ্ন পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setQaBusy(false);
    }
  };

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReqBusy(true);
    setReqNotice(null);
    try {
      await submitBookRequest({
        bookId: book.id,
        bookTitle: book.title,
        requestType: book.isPreOrder ? 'preorder' : 'restock',
        readerName: reqName,
        phone: reqPhone,
        note: reqNote,
      });
      setReqName('');
      setReqPhone('');
      setReqNote('');
      setReqNotice({
        type: 'ok',
        text: 'আপনার অনুরোধটি জমা হয়েছে। বইটি উপলব্ধ হলে আমরা শীঘ্রই ফোনে জানাব।',
      });
    } catch {
      setReqNotice({
        type: 'err',
        text: 'অনুরোধ পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setReqBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-xs sm:text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.closeLabel}
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-[11.5rem_1fr] gap-6 sm:gap-8 items-start">
          <div className="max-w-[11.5rem] mx-auto sm:mx-0 w-full space-y-3">
            <button
              type="button"
              onClick={() => setCoverZoomOpen(true)}
              aria-label="প্রচ্ছদ বড় করে দেখুন"
              className="group relative block w-full text-left cursor-zoom-in focus-visible:outline-none"
            >
              <BookCover
                title={book.title}
                writerName={writerName}
                color={book.color}
                coverUrl={book.coverUrl}
                size="md"
              />
              <span className="mt-1.5 inline-flex items-center justify-center gap-1 w-full text-[11px] text-[var(--muted)] group-hover:text-[var(--gold-ink)] transition-colors">
                <ZoomIn className="w-3.5 h-3.5" />
                বড় করে দেখুন
              </span>
            </button>
            {hasSampleContent && onOpenLookInside && (
              <button
                type="button"
                onClick={() => onOpenLookInside(book)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                একটু পড়ে দেখুন
              </button>
            )}
          </div>

          <div className="min-w-0 pr-6 sm:pr-4">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              {book.isBestseller && (
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-[var(--gold)] text-[#14231e] rounded-[2px]">
                  বেস্টসেলার
                </span>
              )}
              {book.isNewRelease && (
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-[var(--deep)] text-white rounded-[2px]">
                  নতুন প্রকাশনা
                </span>
              )}
              {book.isPreOrder && (
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#123347] text-white rounded-[2px]">
                  প্রি-অর্ডার
                </span>
              )}
            </div>

            <h2 id="book-modal-title" className="font-display text-3xl text-[var(--ink)] mb-2">
              {book.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--muted)] mb-3">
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

            {avgRating !== null && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[var(--gold-ink)] mb-4 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[var(--gold)] text-[var(--gold)]" />
                <span className="font-semibold">{toBengaliDigits(avgRating.toFixed(1))}</span>
                <span className="text-[var(--muted)]">
                  ({toBengaliDigits(bookReviews.length)}টি রিভিউ)
                </span>
              </p>
            )}

            {book.isbn && (
              <p className="text-xs text-[var(--muted)] tabular-nums mb-4">
                {labels.isbnLabel}: {book.isbn}
              </p>
            )}

            {/* Pricing & Availability Row */}
            <div className="mb-5 py-3 px-4 bg-[var(--surface-subtle)] border border-[var(--line)] rounded-[2px] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
                {priceNum ? (
                  <>
                    <span className="text-2xl font-semibold text-[var(--deep)] dark:text-[var(--gold)]">
                      {formatBDT(priceNum)}
                    </span>
                    {origNum && origNum > priceNum && (
                      <span className="text-sm text-[var(--muted)] line-through">
                        {formatBDT(origNum)}
                      </span>
                    )}
                    {discount !== null && (
                      <span className="text-xs font-medium px-2 py-0.5 bg-[#7a2c24]/10 text-[#7a2c24] dark:bg-[#7a2c24]/30 dark:text-[#f0c0b8] border border-[#7a2c24]/25 rounded-[2px]">
                        {toBengaliDigits(discount)}% ছাড়
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-sm text-[var(--muted)]">মূল্য জানতে যোগাযোগ করুন</span>
                )}
              </div>

              <span
                className={`text-xs font-medium ${
                  available
                    ? 'text-[#1f5a47] dark:text-[#8fd1b5]'
                    : 'text-[#8a2323] dark:text-[#f2a3a3]'
                }`}
              >
                {available ? (book.isPreOrder ? 'প্রি-অর্ডার চলছে' : 'স্টকে আছে') : 'বর্তমানে স্টকে নেই'}
              </span>
            </div>

            <p className="text-[var(--ink)] leading-relaxed mb-5">{book.about}</p>

            <div className="border-t border-[var(--line)] pt-4 mb-5">
              <h3 className="font-display text-lg text-[var(--gold-ink)] mb-1.5">
                {labels.editorNoteHeading}
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{book.note}</p>
              {book.editorName?.trim() && (
                <p className="text-xs font-medium text-[var(--gold-ink)] mt-2">
                  — {book.editorName.trim()}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onAddToCart && available && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(book);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[var(--gold)]" />
                  {book.isPreOrder ? 'প্রি-অর্ডার ব্যাগে নিন' : 'ব্যাগে যোগ করুন'}
                </button>
              )}

              {(!available || book.isPreOrder) && (
                <button
                  type="button"
                  onClick={() => setReqOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {book.isPreOrder ? 'প্রি-অর্ডার অনুরোধ' : 'স্টকে এলে জানান'}
                </button>
              )}

              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(book.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm border rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isWishlisted
                      ? 'bg-[#b83227] border-[#b83227] text-white'
                      : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[#b83227] hover:text-[#b83227]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  {isWishlisted ? 'পছন্দে আছে' : 'পছন্দ'}
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyBookLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm border border-[var(--line)] text-[var(--ink)] hover:border-[var(--gold)] rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                {copiedLink ? 'লিঙ্ক কপি হয়েছে' : 'লিঙ্ক কপি'}
              </button>

              <a
                href={fbShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook-এ শেয়ার করুন"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm border border-[var(--line)] text-[#1877f2] dark:text-[#7db3ff] hover:border-[#1877f2] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                Facebook
              </a>

              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp-এ শেয়ার করুন"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm border border-[var(--line)] text-[#1f5a47] dark:text-[#8fd1b5] hover:border-[#1f5a47] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>

              {!book.isPreview && isSignedIn && (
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
                  {isSaved ? labels.savedBookmarkLabel : labels.saveBookmarkLabel}
                </button>
              )}

              {book.readUrl && (
                <a
                  href={book.readUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[var(--gold)] text-[#14231e] font-medium rounded-[2px] hover:brightness-95 transition whitespace-nowrap shrink-0"
                >
                  {labels.readMoreLabel}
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
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm border border-[var(--line)] text-[var(--ink)] hover:border-[var(--gold)] rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                  {labels.editBookLabel}
                </button>
              )}
            </div>

            {/* Restock / Pre-Order Request Inline Form */}
            {reqOpen && (
              <form
                onSubmit={handleRequestSubmit}
                className="mt-5 p-4 bg-[var(--surface-subtle)] border border-[var(--line)] space-y-3"
              >
                <p className="text-xs font-medium text-[var(--ink)]">
                  {book.isPreOrder
                    ? 'প্রি-অর্ডার বুকিংয়ের জন্য আপনার তথ্য দিন'
                    : 'বইটি পুনরায় স্টকে এলে আমরা আপনাকে জানাব'}
                </p>
                {reqNotice && (
                  <p
                    className={`text-xs ${
                      reqNotice.type === 'ok'
                        ? 'text-[#144734] dark:text-[#8fd1b5]'
                        : 'text-[#8a2323] dark:text-[#f2a3a3]'
                    }`}
                  >
                    {reqNotice.text}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    placeholder="আপনার নাম"
                    maxLength={LIMITS.requestName}
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    required
                    type="tel"
                    placeholder="মোবাইল নম্বর"
                    maxLength={LIMITS.requestPhone}
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <input
                  placeholder="মন্তব্য (ঐচ্ছিক)"
                  maxLength={LIMITS.requestNote}
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="submit"
                  disabled={reqBusy}
                  className="px-4 py-1.5 text-xs bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                >
                  {reqBusy ? 'পাঠানো হচ্ছে...' : 'অনুরোধ পাঠান'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Book Specification Table */}
        <section className="mt-7 pt-5 border-t border-[var(--line)]">
          <h3 className="font-display text-xl text-[var(--ink)] mb-3">বইয়ের বিবরণ ও তথ্য</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[var(--line)]">
            {specRows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm border-r border-b border-[var(--line)] bg-[var(--bg)]"
              >
                <dt className="text-[var(--muted)] shrink-0">{row.label}</dt>
                <dd className="text-[var(--ink)] font-medium text-right truncate">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Same Author More Books */}
        {sameAuthorBooks.length > 0 && onSelectBook && (
          <section className="mt-7 pt-5 border-t border-[var(--line)]">
            <h3 className="font-display text-xl text-[var(--ink)] mb-3.5">
              এই লেখকের আরও বই
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {sameAuthorBooks.map((other) => (
                <button
                  key={other.id}
                  type="button"
                  onClick={() => onSelectBook(other)}
                  className="group text-left bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] p-2.5 rounded-[2px] cursor-pointer transition-colors"
                >
                  <div className="w-[82%] mx-auto mb-2">
                    <BookCover
                      title={other.title}
                      writerName={writerName}
                      color={other.color}
                      coverUrl={other.coverUrl}
                      size="sm"
                    />
                  </div>
                  <p className="font-display text-sm leading-snug line-clamp-2 text-center group-hover:text-[var(--gold-ink)]">
                    {other.title}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Reader Reviews Section */}
        <section className="mt-8 pt-6 border-t border-[var(--line)] space-y-5">
          <h3 className="font-display text-2xl text-[var(--ink)]">
            পাঠকের মতামত ({toBengaliDigits(bookReviews.length)})
          </h3>

          {bookReviews.length > 0 ? (
            <>
              {/* 5-to-1 Star Rating Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-4 items-center bg-[var(--bg)] border border-[var(--line)] p-4">
                <div className="text-center sm:border-r sm:border-[var(--line)] sm:pr-4">
                  <p className="font-display text-3xl text-[var(--deep)] dark:text-[var(--gold)] tabular-nums">
                    {avgRating !== null ? toBengaliDigits(avgRating.toFixed(1)) : '০'}
                  </p>
                  <div className="flex items-center justify-center gap-0.5 my-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          avgRating !== null && n <= Math.round(avgRating)
                            ? 'fill-[var(--gold)] text-[var(--gold)]'
                            : 'text-[var(--line)]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    মোট {toBengaliDigits(bookReviews.length)}টি রিভিউ
                  </p>
                </div>

                <div className="space-y-1.5">
                  {ratingCounts.map((row) => {
                    const pct =
                      bookReviews.length > 0
                        ? Math.round((row.count / bookReviews.length) * 100)
                        : 0;
                    return (
                      <div key={row.star} className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="w-10 text-right text-[var(--muted)] shrink-0">
                          {toBengaliDigits(row.star)} ★
                        </span>
                        <div className="flex-1 h-2 bg-[var(--surface-subtle)] border border-[var(--line)]/60 overflow-hidden rounded-[2px]">
                          <div
                            className="h-full bg-[var(--gold)] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 text-right text-[var(--muted)] shrink-0">
                          {toBengaliDigits(row.count)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                {bookReviews.map((rev) => (
                  <li key={rev.id} className="py-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[var(--ink)]">{rev.reviewerName}</p>
                      <div className="flex items-center gap-0.5" aria-label={`${rev.rating} স্টার`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= rev.rating
                                ? 'fill-[var(--gold)] text-[var(--gold)]'
                                : 'text-[var(--line)]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-[var(--muted)] leading-relaxed">{rev.comment}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              এই বইটি সম্পর্কে এখনো কোনো প্রকাশিত রিভিউ নেই। আপনার মতামত লিখে শুরু করুন!
            </p>
          )}

          <form
            onSubmit={handleReviewSubmit}
            className="bg-[var(--bg)] border border-[var(--line)] p-4 space-y-3"
          >
            <p className="text-xs font-medium text-[var(--ink)]">আপনার রিভিউ লিখুন</p>

            {reviewNotice && (
              <p
                className={`text-xs ${
                  reviewNotice.type === 'ok'
                    ? 'text-[#144734] dark:text-[#8fd1b5]'
                    : 'text-[#8a2323] dark:text-[#f2a3a3]'
                }`}
              >
                {reviewNotice.text}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <input
                required
                placeholder="আপনার নাম"
                maxLength={LIMITS.reviewName}
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className={`${inputClass} sm:max-w-[14rem]`}
              />
              <div className="inline-flex items-center gap-1" role="group" aria-label="রেটিং">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} স্টার`}
                    onClick={() => setRating(n)}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= rating
                          ? 'fill-[var(--gold)] text-[var(--gold)]'
                          : 'text-[var(--line)]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              required
              rows={2}
              placeholder="বইটি কেমন লেগেছে লিখুন..."
              maxLength={LIMITS.reviewComment}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={inputClass}
            />

            <button
              type="submit"
              disabled={reviewBusy}
              className="px-4 py-1.5 text-xs bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
            >
              {reviewBusy ? 'পাঠানো হচ্ছে...' : 'রিভিউ জমা দিন'}
            </button>
          </form>
        </section>

        {/* Reader Q&A Section */}
        <section className="mt-8 pt-6 border-t border-[var(--line)] space-y-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[var(--gold-ink)]" />
            <h3 className="font-display text-2xl text-[var(--ink)]">
              বই নিয়ে পাঠকের প্রশ্নোত্তর ({toBengaliDigits(bookQuestions.length)})
            </h3>
          </div>

          {bookQuestions.length > 0 ? (
            <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {bookQuestions.map((qa) => (
                <li key={qa.id} className="py-3.5 space-y-2">
                  <div>
                    <p className="text-sm font-medium text-[var(--ink)]">
                      প্রশ্ন: {qa.question}
                    </p>
                    <p className="text-[11px] text-[var(--muted)] mt-0.5">— {qa.askerName}</p>
                  </div>
                  {qa.answer?.trim() && (
                    <div className="pl-3.5 border-l-2 border-[var(--gold)] bg-[var(--surface-subtle)] py-2 pr-3 text-sm text-[var(--ink)]/90">
                      <span className="font-semibold text-[var(--gold-ink)]">প্রকাশনীর উত্তর: </span>
                      <span>{qa.answer}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              এই বই সম্পর্কে এখনো কোনো প্রশ্নোত্তর প্রকাশিত হয়নি। বাঁধাই, সংস্করণ বা বিষয়বস্তু নিয়ে প্রশ্ন থাকলে নিচে জিজ্ঞাসা করুন।
            </p>
          )}

          <form
            onSubmit={handleQuestionSubmit}
            className="bg-[var(--bg)] border border-[var(--line)] p-4 space-y-3"
          >
            <p className="text-xs font-medium text-[var(--ink)]">বই নিয়ে আপনার প্রশ্ন জিজ্ঞাসা করুন</p>

            {qaNotice && (
              <p
                className={`text-xs ${
                  qaNotice.type === 'ok'
                    ? 'text-[#144734] dark:text-[#8fd1b5]'
                    : 'text-[#8a2323] dark:text-[#f2a3a3]'
                }`}
              >
                {qaNotice.text}
              </p>
            )}

            <input
              required
              placeholder="আপনার নাম"
              maxLength={LIMITS.questionName}
              value={askerName}
              onChange={(e) => setAskerName(e.target.value)}
              className={`${inputClass} sm:max-w-[16rem]`}
            />

            <textarea
              required
              rows={2}
              placeholder="বইয়ের বিষয়বস্তু, কাগজের মান বা ডেলিভারি নিয়ে প্রশ্ন লিখুন…"
              maxLength={LIMITS.questionText}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className={inputClass}
            />

            <button
              type="submit"
              disabled={qaBusy}
              className="px-4 py-1.5 text-xs bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
            >
              {qaBusy ? 'পাঠানো হচ্ছে...' : 'প্রশ্ন পাঠান'}
            </button>
          </form>
        </section>
      </div>

      {/* Clickable Cover Zoom Lightbox */}
      {coverZoomOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/85"
          role="dialog"
          aria-modal="true"
          aria-label="বইয়ের প্রচ্ছদ বড় দৃশ্য"
          onClick={(e) => {
            e.stopPropagation();
            setCoverZoomOpen(false);
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCoverZoomOpen(false);
            }}
            aria-label="প্রচ্ছদ দৃশ্য বন্ধ করুন"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <div
            className="w-full max-w-sm modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <BookCover
              title={book.title}
              writerName={writerName}
              color={book.color}
              coverUrl={book.coverUrl}
              size="lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
