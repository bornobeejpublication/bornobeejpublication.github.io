import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Link2, MessageCircle, Pencil, Search, Share2 } from 'lucide-react';
import type { Book, SiteContent, Writer } from '../types';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';
import { WriterPortrait } from './WriterPortrait';
import { getWriterShareUrl } from '../lib/writerUrl';

interface WriterProfilePageProps {
  writer: Writer;
  allWriters: Writer[];
  books: Book[];
  content: SiteContent;
  isAdmin: boolean;
  onBack: () => void;
  onSelectWriter: (writerId: string) => void;
  onSelectBook: (book: Book) => void;
  onEditWriter: (writer: Writer) => void;
  onAddToCart?: (book: Book) => void;
}

function splitList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function WriterProfilePage({
  writer,
  allWriters,
  books,
  content,
  isAdmin,
  onBack,
  onSelectWriter,
  onSelectBook,
  onEditWriter,
  onAddToCart,
}: WriterProfilePageProps) {
  const labels = content.writers;
  const showAwardsAndNotable = content.toggles.showAwardsAndNotable;
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const [sideQuery, setSideQuery] = useState('');

  const writerBooks = useMemo(
    () => books.filter((b) => b.writerId === writer.id),
    [books, writer.id],
  );

  const fullBio = (writer.longBio?.trim() || writer.bio).trim();
  const paragraphs = useMemo(
    () => fullBio.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    [fullBio],
  );
  const isLong = fullBio.length > 360 || paragraphs.length > 1;

  const awardList = useMemo(() => splitList(writer.awards), [writer.awards]);
  const notableList = useMemo(() => splitList(writer.notableWorks), [writer.notableWorks]);

  const factRows = useMemo(() => {
    const rows: Array<{ label: string; value: string; tabular?: boolean }> = [];
    if (writer.birthDate?.trim()) {
      rows.push({ label: labels.birthDateLabel, value: writer.birthDate.trim(), tabular: true });
    }
    if (writer.birthPlace?.trim()) {
      rows.push({ label: labels.birthPlaceLabel, value: writer.birthPlace.trim() });
    }
    if (writer.deathDate?.trim()) {
      rows.push({ label: labels.deathDateLabel, value: writer.deathDate.trim(), tabular: true });
    } else if (writer.era?.trim() && !writer.birthDate?.trim()) {
      rows.push({ label: labels.eraLabel, value: writer.era.trim(), tabular: true });
    }
    if (writer.role?.trim()) {
      rows.push({ label: labels.roleLabel, value: writer.role.trim() });
    }
    rows.push({
      label: labels.publishedCountLabel,
      value: `${writerBooks.length}টি`,
      tabular: true,
    });
    return rows;
  }, [writer, writerBooks.length, labels]);

  const filteredWriters = useMemo(() => {
    const q = sideQuery.trim().toLowerCase();
    return allWriters.filter((w) => {
      if (!q) return true;
      return `${w.name} ${w.englishName ?? ''} ${w.birthPlace ?? ''} ${w.role ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [allWriters, sideQuery]);

  const handleCopyLink = async () => {
    const shareUrl = getWriterShareUrl(writer.id);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        // Fallback ignored gracefully
      }
    }
  };

  return (
    <div className="bg-[var(--bg)] text-[var(--ink)]">
      {/* Archival Deep-Green Header Band */}
      <div className="bg-[var(--deep)] text-[#f1f5f2] border-b border-[var(--gold)]/35">
        <div className="max-w-[68rem] mx-auto px-5 sm:px-6 py-8 sm:py-11">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm text-[#d6e3dc] hover:text-[var(--gold)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              {labels.backLabel}
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#d6e3dc]/35 text-[#e8f0eb] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                {copied ? labels.copiedLinkLabel : labels.copyLinkLabel}
              </button>

              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getWriterShareUrl(writer.id))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#d6e3dc]/35 text-[#e8f0eb] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                Facebook
              </a>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${writer.name} | ${getWriterShareUrl(writer.id)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#d6e3dc]/35 text-[#e8f0eb] hover:border-[var(--gold)] hover:text-[var(--gold)] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEditWriter(writer)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {labels.editProfileLabel}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
            <div>
              {writer.role && (
                <p className="text-sm text-[#c5d6ce] mb-2">{writer.role}</p>
              )}
              <h1 className="font-display text-[clamp(2.25rem,5vw,3.6rem)] leading-[1.18] text-[#f7f9f7]">
                {writer.name}
              </h1>
            </div>

            {(writer.englishName || writer.era) && (
              <div className="text-left md:text-right text-[#c5d6ce] pb-1">
                {writer.englishName && (
                  <p className="text-base tracking-wide text-[#e2ebe6]">{writer.englishName}</p>
                )}
                {writer.era && (
                  <p className="text-sm tabular-nums text-[#c5d6ce]/90">{writer.era}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Asymmetric Archival Content Canvas */}
      <div className="max-w-[68rem] mx-auto px-5 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-[1fr_18.5rem] gap-12 items-start">
        {/* Main Reading Column */}
        <article className="min-w-0">
          {/* Portrait + Biographical Fact Ledger */}
          <div className="flex flex-col sm:flex-row gap-7 sm:gap-9 items-start pb-10 border-b border-[var(--line)]">
            <WriterPortrait name={writer.name} photoUrl={writer.photoUrl} size="lg" />

            <div className="flex-1 w-full min-w-0">
              <h2 className="font-display text-xl text-[var(--gold-ink)] mb-4">
                {labels.summaryHeading}
              </h2>
              <dl className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)] bg-[var(--surface)]">
                {factRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[7.2rem_1fr] sm:grid-cols-[8.5rem_1fr] gap-4 px-4 py-3 text-[0.96rem] items-baseline"
                  >
                    <dt className="text-[var(--muted)] font-medium">{row.label}</dt>
                    <dd
                      className={`text-[var(--ink)] ${row.tabular ? 'tabular-nums' : ''} break-words`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Extended Biography Section */}
          <section aria-labelledby="bio-heading" className="pt-10 pb-10 border-b border-[var(--line)]">
            <div className="flex items-center gap-4 mb-6">
              <h2 id="bio-heading" className="font-display text-2xl sm:text-[1.75rem] shrink-0">
                {labels.bioHeading}
              </h2>
              <span className="flex-1 h-px bg-[var(--gold)]/65" aria-hidden="true" />
            </div>

            <div className="max-w-[66ch] space-y-5 text-[1.06rem] leading-[1.9] text-[var(--ink)]">
              {(expanded ? paragraphs : [paragraphs[0]]).map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>

            {isLong && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="text-sm text-[var(--gold-ink)] hover:underline underline-offset-4 cursor-pointer"
                >
                  {expanded ? labels.collapseBioLabel : labels.expandBioLabel}
                </button>
              </div>
            )}
          </section>

          {/* Awards & Notable Works */}
          {showAwardsAndNotable && (awardList.length > 0 || notableList.length > 0) && (
            <section className="pt-10 pb-10 border-b border-[var(--line)] grid grid-cols-1 md:grid-cols-2 gap-10">
              {awardList.length > 0 && (
                <div>
                  <h2 className="font-display text-2xl mb-4">{labels.awardsHeading}</h2>
                  <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                    {awardList.map((award) => (
                      <li key={award} className="py-2.5 text-[0.98rem] text-[var(--ink)]">
                        {award}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {notableList.length > 0 && (
                <div>
                  <h2 className="font-display text-2xl mb-4">{labels.notableWorksHeading}</h2>
                  <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                    {notableList.map((work) => (
                      <li key={work} className="py-2.5 text-[0.98rem] text-[var(--ink)]">
                        {work}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Published Books at Bornobeej */}
          <section aria-labelledby="writer-books-heading" className="pt-10">
            <div className="flex items-center gap-4 mb-7">
              <h2
                id="writer-books-heading"
                className="font-display text-2xl sm:text-[1.75rem] shrink-0"
              >
                {labels.writerBooksHeading} ({writerBooks.length})
              </h2>
              <span className="flex-1 h-px bg-[var(--gold)]/65" aria-hidden="true" />
            </div>

            {writerBooks.length === 0 ? (
              <p className="text-[var(--muted)] py-6 px-5 border border-[var(--line)] bg-[var(--surface)]">
                {labels.emptyWriterBooksMessage}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-9 sm:gap-x-7 sm:gap-y-11">
                {writerBooks.map((book) =>
                  onAddToCart ? (
                    <BookCard
                      key={book.id}
                      book={book}
                      writerName={writer.name}
                      onOpenDetail={onSelectBook}
                      onAddToCart={onAddToCart}
                    />
                  ) : (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="group text-left bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <BookCover
                        title={book.title}
                        writerName={writer.name}
                        color={book.color}
                        size="md"
                      />
                      <div className="pt-3">
                        <h3 className="font-display text-[1.18rem] text-[var(--ink)] leading-snug group-hover:text-[var(--gold-ink)] transition-colors">
                          {book.title}
                        </h3>
                        <p className="text-sm text-[var(--muted)] mt-0.5">
                          {book.type}
                          {book.year ? ` · ${book.year}` : ''}
                        </p>
                      </div>
                    </button>
                  ),
                )}
              </div>
            )}
          </section>
        </article>

        {/* Quiet Editorial Side Rail (Sticky on Desktop) */}
        <aside className="lg:sticky lg:top-8 space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--line)] border-t-2 border-t-[var(--gold)] p-5">
            <h2 className="font-display text-xl text-[var(--ink)] mb-3">{labels.searchHeading}</h2>

            <div className="relative mb-4">
              <Search
                className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={sideQuery}
                onChange={(e) => setSideQuery(e.target.value)}
                placeholder={labels.searchPlaceholder}
                aria-label={labels.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
              />
            </div>

            {filteredWriters.length === 0 ? (
              <p className="text-sm text-[var(--muted)] py-2">{labels.emptySearchMessage}</p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {filteredWriters.map((item) => {
                  const isCurrent = item.id === writer.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectWriter(item.id)}
                        className={`w-full flex items-center gap-3 py-3 text-left transition-colors cursor-pointer ${
                          isCurrent
                            ? 'text-[var(--gold-ink)]'
                            : 'text-[var(--ink)] hover:text-[var(--gold-ink)]'
                        }`}
                      >
                        <WriterPortrait name={item.name} photoUrl={item.photoUrl} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-[1.06rem] leading-snug truncate">
                            {item.name}
                          </span>
                          <span className="block text-xs text-[var(--muted)] truncate">
                            {item.era || item.birthPlace || item.role || 'লেখক'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="bg-[var(--surface)] border border-[var(--line)] p-5 text-sm leading-relaxed text-[var(--muted)]">
            <p className="mb-3">{labels.sideNoteText}</p>
            <button
              type="button"
              onClick={onBack}
              className="text-[var(--gold-ink)] hover:underline underline-offset-4 cursor-pointer"
            >
              {labels.sideNoteLinkLabel}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
