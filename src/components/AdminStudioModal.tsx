import { FormEvent, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  Book,
  COVER_COLORS,
  DEFAULT_CATEGORIES,
  LIMITS,
  SiteInfo,
  Writer,
} from '../types';
import {
  removeBook,
  removeWriter,
  saveBook,
  saveSiteInfo,
  saveWriter,
  seedStarterCatalog,
} from '../lib/catalogService';

type AdminTab = 'books' | 'writers' | 'info';

interface AdminStudioModalProps {
  open: boolean;
  initialTab?: AdminTab;
  initialEditBook?: Book | null;
  initialEditWriter?: Writer | null;
  books: Book[];
  writers: Writer[];
  siteInfo: SiteInfo;
  hasLiveData: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

const emptyBookForm = {
  id: '',
  title: '',
  writerId: '',
  type: 'উপন্যাস',
  color: COVER_COLORS[0].hex as string,
  year: '',
  pages: '',
  isbn: '',
  readUrl: '',
  about: '',
  note: '',
  isPublic: true,
};

const emptyWriterForm = {
  id: '',
  name: '',
  englishName: '',
  role: '',
  photoUrl: '',
  birthDate: '',
  birthPlace: '',
  deathDate: '',
  era: '',
  bio: '',
  longBio: '',
  awards: '',
  notableWorks: '',
  isPublic: true,
};

export function AdminStudioModal({
  open,
  initialTab = 'books',
  initialEditBook = null,
  initialEditWriter = null,
  books,
  writers,
  siteInfo,
  hasLiveData,
  onClose,
  onRefresh,
}: AdminStudioModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [writerForm, setWriterForm] = useState(emptyWriterForm);
  const [infoForm, setInfoForm] = useState({
    about: siteInfo.about,
    email: siteInfo.email,
    phone: siteInfo.phone,
    address: siteInfo.address,
    blogUrl: siteInfo.blogUrl,
  });

  const liveWriters = writers.filter((w) => !w.isPreview);
  const liveBooks = books.filter((b) => !b.isPreview);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setInfoForm({
      about: siteInfo.about,
      email: siteInfo.email,
      phone: siteInfo.phone,
      address: siteInfo.address,
      blogUrl: siteInfo.blogUrl,
    });
    if (initialEditBook && !initialEditBook.isPreview) {
      setTab('books');
      setBookForm({
        id: initialEditBook.id,
        title: initialEditBook.title,
        writerId: initialEditBook.writerId,
        type: initialEditBook.type,
        color: initialEditBook.color,
        year: initialEditBook.year ?? '',
        pages: initialEditBook.pages ?? '',
        isbn: initialEditBook.isbn ?? '',
        readUrl: initialEditBook.readUrl ?? '',
        about: initialEditBook.about,
        note: initialEditBook.note,
        isPublic: initialEditBook.isPublic,
      });
    } else if (initialEditWriter && !initialEditWriter.isPreview) {
      setTab('writers');
      setWriterForm({
        id: initialEditWriter.id,
        name: initialEditWriter.name,
        englishName: initialEditWriter.englishName ?? '',
        role: initialEditWriter.role ?? '',
        photoUrl: initialEditWriter.photoUrl ?? '',
        birthDate: initialEditWriter.birthDate ?? '',
        birthPlace: initialEditWriter.birthPlace ?? '',
        deathDate: initialEditWriter.deathDate ?? '',
        era: initialEditWriter.era ?? '',
        bio: initialEditWriter.bio,
        longBio: initialEditWriter.longBio ?? '',
        awards: initialEditWriter.awards ?? '',
        notableWorks: initialEditWriter.notableWorks ?? '',
        isPublic: initialEditWriter.isPublic,
      });
    } else {
      setTab(initialTab);
      setBookForm({
        ...emptyBookForm,
        writerId: liveWriters[0]?.id ?? '',
      });
      setWriterForm(emptyWriterForm);
    }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialEditBook, initialEditWriter, initialTab]);

  if (!open) return null;

  const extractMessage = (err: unknown): string => {
    if (err instanceof Error) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (parsed.error?.toLowerCase().includes('permission')) {
          return 'এই কাজটি করার অনুমতি নেই। অনুগ্রহ করে অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন।';
        }
        if (parsed.error) return parsed.error;
      } catch {
        return err.message;
      }
    }
    return 'সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleSeed = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await seedStarterCatalog();
      await onRefresh();
      setNotice({ type: 'ok', text: 'নমুনা বই, লেখক ও প্রকাশনীর তথ্য ডেটাবেসে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveBook({
        id: bookForm.id || undefined,
        title: bookForm.title,
        writerId: bookForm.writerId,
        type: bookForm.type,
        color: bookForm.color,
        year: bookForm.year,
        pages: bookForm.pages,
        isbn: bookForm.isbn,
        readUrl: bookForm.readUrl,
        about: bookForm.about,
        note: bookForm.note,
        isPublic: bookForm.isPublic,
      });
      await onRefresh();
      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
      setNotice({ type: 'ok', text: 'বইয়ের তথ্য সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    const confirmed = window.confirm(`"${book.title}" বইটি তালিকা থেকে মুছে ফেলবেন?`);
    if (!confirmed) return;
    setBusy(true);
    setNotice(null);
    try {
      await removeBook(book.id);
      await onRefresh();
      if (bookForm.id === book.id) {
        setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
      }
      setNotice({ type: 'ok', text: 'বইটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWriter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveWriter({
        id: writerForm.id || undefined,
        name: writerForm.name,
        englishName: writerForm.englishName,
        role: writerForm.role,
        photoUrl: writerForm.photoUrl,
        birthDate: writerForm.birthDate,
        birthPlace: writerForm.birthPlace,
        deathDate: writerForm.deathDate,
        era: writerForm.era,
        bio: writerForm.bio,
        longBio: writerForm.longBio,
        awards: writerForm.awards,
        notableWorks: writerForm.notableWorks,
        isPublic: writerForm.isPublic,
      });
      await onRefresh();
      setWriterForm(emptyWriterForm);
      setNotice({ type: 'ok', text: 'লেখকের তথ্য সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWriter = async (writer: Writer) => {
    const linked = liveBooks.some((b) => b.writerId === writer.id);
    if (linked) {
      setNotice({
        type: 'err',
        text: 'এই লেখকের নামে প্রকাশিত বই রয়েছে। আগে বইগুলো মুছুন বা অন্য লেখকের নামে স্থানান্তর করুন।',
      });
      return;
    }
    const confirmed = window.confirm(`"${writer.name}" লেখকের পরিচিতি মুছে ফেলবেন?`);
    if (!confirmed) return;
    setBusy(true);
    setNotice(null);
    try {
      await removeWriter(writer.id);
      await onRefresh();
      if (writerForm.id === writer.id) setWriterForm(emptyWriterForm);
      setNotice({ type: 'ok', text: 'লেখকের পরিচিতি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveInfo = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveSiteInfo(infoForm);
      await onRefresh();
      setNotice({ type: 'ok', text: 'প্রকাশনীর তথ্য হালনাগাদ হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs text-[var(--muted)] mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-5 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--line)]">
          <div>
            <h2 id="admin-studio-title" className="font-display text-2xl sm:text-3xl">
              প্রকাশনী ব্যবস্থাপনা
            </h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              বই, লেখক পরিচিতি এবং প্রকাশনীর তথ্য সরাসরি সংরক্ষণ ও হালনাগাদ করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!hasLiveData && (
          <div className="mt-5 p-4 border border-[var(--gold)]/60 bg-[var(--gold)]/10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[var(--ink)]">
              ডেটাবেসে এখনো কোনো বই বা লেখক নেই। বর্তমানে খসড়ার নমুনা তালিকা দেখানো হচ্ছে।
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="px-4 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              নমুনা তালিকা সংরক্ষণ করুন
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`mt-4 px-4 py-3 text-sm border ${
              notice.type === 'ok'
                ? 'border-[#b9d4c7] dark:border-[#2e5a47] bg-[#eef6f2] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                : 'border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] text-[#8a2323] dark:text-[#f2a3a3]'
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="flex items-center gap-2 border-b border-[var(--line)] mt-6 mb-6">
          {(
            [
              ['books', `বই (${liveBooks.length})`],
              ['writers', `লেখক (${liveWriters.length})`],
              ['info', 'প্রকাশনীর তথ্য'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setNotice(null);
              }}
              className={`px-4 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'border-[var(--gold)] text-[var(--ink)] font-semibold'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'books' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <form onSubmit={handleSaveBook} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl">
                  {bookForm.id ? 'বই সম্পাদনা' : 'নতুন বই যোগ করুন'}
                </h3>
                {bookForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' })
                    }
                    className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন ফর্ম
                  </button>
                )}
              </div>

              {liveWriters.length === 0 ? (
                <p className="text-sm text-[var(--muted)] p-4 border border-[var(--line)] bg-[var(--bg)]">
                  নতুন বই যোগ করার আগে অনুগ্রহ করে “লেখক” ট্যাব থেকে অন্তত একজন লেখক যুক্ত করুন অথবা ওপরের বোতাম দিয়ে নমুনা তালিকা সংরক্ষণ করুন।
                </p>
              ) : (
                <>
                  <div>
                    <label htmlFor="book-title" className={labelClass}>
                      বইয়ের নাম *
                    </label>
                    <input
                      id="book-title"
                      required
                      maxLength={LIMITS.bookTitle}
                      value={bookForm.title}
                      onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="book-writer" className={labelClass}>
                        লেখক *
                      </label>
                      <select
                        id="book-writer"
                        required
                        value={bookForm.writerId}
                        onChange={(e) => setBookForm({ ...bookForm, writerId: e.target.value })}
                        className={inputClass}
                      >
                        <option value="">নির্বাচন করুন</option>
                        {liveWriters.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="book-type" className={labelClass}>
                        ধরন / বিভাগ *
                      </label>
                      <input
                        id="book-type"
                        list="bornobeej-categories"
                        required
                        maxLength={LIMITS.bookType}
                        value={bookForm.type}
                        onChange={(e) => setBookForm({ ...bookForm, type: e.target.value })}
                        className={inputClass}
                      />
                      <datalist id="bornobeej-categories">
                        {DEFAULT_CATEGORIES.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>
                  </div>

                  <div>
                    <span className={labelClass}>প্রচ্ছদের রঙ</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {COVER_COLORS.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.label}
                          aria-label={swatch.label}
                          aria-pressed={bookForm.color === swatch.hex}
                          onClick={() => setBookForm({ ...bookForm, color: swatch.hex })}
                          className={`w-7 h-7 rounded-[2px] border cursor-pointer transition-transform ${
                            bookForm.color === swatch.hex
                              ? 'border-[var(--gold)] ring-2 ring-[var(--gold)] scale-110'
                              : 'border-black/20'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="book-year" className={labelClass}>
                        প্রকাশকাল
                      </label>
                      <input
                        id="book-year"
                        maxLength={LIMITS.bookYear}
                        placeholder="১৯৭২"
                        value={bookForm.year}
                        onChange={(e) => setBookForm({ ...bookForm, year: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="book-pages" className={labelClass}>
                        পৃষ্ঠা
                      </label>
                      <input
                        id="book-pages"
                        maxLength={LIMITS.bookPages}
                        placeholder="১৬০"
                        value={bookForm.pages}
                        onChange={(e) => setBookForm({ ...bookForm, pages: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="book-isbn" className={labelClass}>
                        ISBN
                      </label>
                      <input
                        id="book-isbn"
                        maxLength={LIMITS.bookIsbn}
                        value={bookForm.isbn}
                        onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="book-about" className={labelClass}>
                      বই সম্পর্কে *
                    </label>
                    <textarea
                      id="book-about"
                      required
                      rows={3}
                      maxLength={LIMITS.bookAbout}
                      value={bookForm.about}
                      onChange={(e) => setBookForm({ ...bookForm, about: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="book-note" className={labelClass}>
                      সম্পাদকের নোট *
                    </label>
                    <textarea
                      id="book-note"
                      required
                      rows={3}
                      maxLength={LIMITS.bookNote}
                      value={bookForm.note}
                      onChange={(e) => setBookForm({ ...bookForm, note: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="book-url" className={labelClass}>
                      ব্লগ বা পাঠাংশের লিঙ্ক (ঐচ্ছিক)
                    </label>
                    <input
                      id="book-url"
                      type="url"
                      maxLength={LIMITS.readUrl}
                      placeholder="https://..."
                      value={bookForm.readUrl}
                      onChange={(e) => setBookForm({ ...bookForm, readUrl: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bookForm.isPublic}
                      onChange={(e) => setBookForm({ ...bookForm, isPublic: e.target.checked })}
                    />
                    <span>পাঠকদের জন্য প্রকাশ করুন</span>
                  </label>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                    >
                      {bookForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'বই যুক্ত করুন'}
                    </button>
                  </div>
                </>
              )}
            </form>

            <div>
              <h3 className="font-display text-xl mb-4">সংরক্ষিত বইসমূহ</h3>
              {liveBooks.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">ডেটাবেসে এখনো কোনো বই যুক্ত হয়নি।</p>
              ) : (
                <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                  {liveBooks.map((b) => {
                    const wName = liveWriters.find((w) => w.id === b.writerId)?.name ?? 'অজ্ঞাত লেখক';
                    return (
                      <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-5 h-7 shrink-0 border border-[#d9a93a]/80"
                            style={{ backgroundColor: b.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{b.title}</p>
                            <p className="text-xs text-[var(--muted)] truncate">
                              {wName} · {b.type}
                              {!b.isPublic ? ' · খসড়া' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label="সম্পাদনা"
                            onClick={() =>
                              setBookForm({
                                id: b.id,
                                title: b.title,
                                writerId: b.writerId,
                                type: b.type,
                                color: b.color,
                                year: b.year ?? '',
                                pages: b.pages ?? '',
                                isbn: b.isbn ?? '',
                                readUrl: b.readUrl ?? '',
                                about: b.about,
                                note: b.note,
                                isPublic: b.isPublic,
                              })
                            }
                            className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="মুছুন"
                            onClick={() => handleDeleteBook(b)}
                            className="p-2 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === 'writers' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <form onSubmit={handleSaveWriter} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl">
                  {writerForm.id ? 'লেখক সম্পাদনা' : 'নতুন লেখক যোগ করুন'}
                </h3>
                {writerForm.id && (
                  <button
                    type="button"
                    onClick={() => setWriterForm(emptyWriterForm)}
                    className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    নতুন ফর্ম
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="writer-name" className={labelClass}>
                    লেখকের নাম (বাংলা) *
                  </label>
                  <input
                    id="writer-name"
                    required
                    maxLength={LIMITS.writerName}
                    value={writerForm.name}
                    onChange={(e) => setWriterForm({ ...writerForm, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="writer-en-name" className={labelClass}>
                    নাম (ইংরেজি)
                  </label>
                  <input
                    id="writer-en-name"
                    maxLength={LIMITS.writerEnglishName}
                    placeholder="Asim Saha"
                    value={writerForm.englishName}
                    onChange={(e) => setWriterForm({ ...writerForm, englishName: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="writer-role" className={labelClass}>
                    সাহিত্যিক পরিচয়
                  </label>
                  <input
                    id="writer-role"
                    maxLength={LIMITS.writerRole}
                    placeholder="কবি, কথাসাহিত্যিক"
                    value={writerForm.role}
                    onChange={(e) => setWriterForm({ ...writerForm, role: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="writer-era" className={labelClass}>
                    সময়কাল
                  </label>
                  <input
                    id="writer-era"
                    maxLength={LIMITS.writerEra}
                    placeholder="১৯৪৯–২০২৪"
                    value={writerForm.era}
                    onChange={(e) => setWriterForm({ ...writerForm, era: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="writer-birth-date" className={labelClass}>
                    জন্ম তারিখ
                  </label>
                  <input
                    id="writer-birth-date"
                    maxLength={LIMITS.writerBirthDate}
                    placeholder="২০ ফেব্রুয়ারি ১৯৪৯"
                    value={writerForm.birthDate}
                    onChange={(e) => setWriterForm({ ...writerForm, birthDate: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="writer-death-date" className={labelClass}>
                    মৃত্যু (প্রযোজ্য হলে)
                  </label>
                  <input
                    id="writer-death-date"
                    maxLength={LIMITS.writerDeathDate}
                    placeholder="১৮ জুন ২০২৪"
                    value={writerForm.deathDate}
                    onChange={(e) => setWriterForm({ ...writerForm, deathDate: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="writer-birth-place" className={labelClass}>
                    জন্মস্থান
                  </label>
                  <input
                    id="writer-birth-place"
                    maxLength={LIMITS.writerBirthPlace}
                    placeholder="নেত্রকোনা, বাংলাদেশ"
                    value={writerForm.birthPlace}
                    onChange={(e) => setWriterForm({ ...writerForm, birthPlace: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="writer-photo" className={labelClass}>
                    ছবির লিঙ্ক (URL)
                  </label>
                  <input
                    id="writer-photo"
                    type="url"
                    maxLength={LIMITS.writerPhotoUrl}
                    placeholder="https://..."
                    value={writerForm.photoUrl}
                    onChange={(e) => setWriterForm({ ...writerForm, photoUrl: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="writer-bio" className={labelClass}>
                  সংক্ষিপ্ত পরিচিতি (তালিকায় দেখাবে) *
                </label>
                <textarea
                  id="writer-bio"
                  required
                  rows={2}
                  maxLength={LIMITS.writerBio}
                  value={writerForm.bio}
                  onChange={(e) => setWriterForm({ ...writerForm, bio: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="writer-long-bio" className={labelClass}>
                  বিস্তারিত জীবন ও সাহিত্যকর্ম (প্রোফাইল পাতায় দেখাবে)
                </label>
                <textarea
                  id="writer-long-bio"
                  rows={4}
                  maxLength={LIMITS.writerLongBio}
                  placeholder="একাধিক অনুচ্ছেদ লিখতে ফাঁকা লাইন দিন..."
                  value={writerForm.longBio}
                  onChange={(e) => setWriterForm({ ...writerForm, longBio: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="writer-awards" className={labelClass}>
                    সম্মাননা ও পুরস্কার (কমা বা নতুন লাইনে)
                  </label>
                  <textarea
                    id="writer-awards"
                    rows={2}
                    maxLength={LIMITS.writerAwards}
                    value={writerForm.awards}
                    onChange={(e) => setWriterForm({ ...writerForm, awards: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="writer-notable" className={labelClass}>
                    উল্লেখযোগ্য রচনা (কমা বা নতুন লাইনে)
                  </label>
                  <textarea
                    id="writer-notable"
                    rows={2}
                    maxLength={LIMITS.writerNotableWorks}
                    value={writerForm.notableWorks}
                    onChange={(e) => setWriterForm({ ...writerForm, notableWorks: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={writerForm.isPublic}
                  onChange={(e) => setWriterForm({ ...writerForm, isPublic: e.target.checked })}
                />
                <span>পাঠকদের জন্য প্রকাশ করুন</span>
              </label>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                >
                  {writerForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'লেখক যুক্ত করুন'}
                </button>
              </div>
            </form>

            <div>
              <h3 className="font-display text-xl mb-4">সংরক্ষিত লেখকবৃন্দ</h3>
              {liveWriters.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">ডেটাবেসে এখনো কোনো লেখক যুক্ত হয়নি।</p>
              ) : (
                <ul className="divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
                  {liveWriters.map((w) => {
                    const count = liveBooks.filter((b) => b.writerId === w.id).length;
                    return (
                      <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{w.name}</p>
                          <p className="text-xs text-[var(--muted)] truncate">
                            {w.era ? `${w.era} · ` : ''}
                            {count}টি বই
                            {!w.isPublic ? ' · খসড়া' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label="সম্পাদনা"
                            onClick={() =>
                              setWriterForm({
                                id: w.id,
                                name: w.name,
                                englishName: w.englishName ?? '',
                                role: w.role ?? '',
                                photoUrl: w.photoUrl ?? '',
                                birthDate: w.birthDate ?? '',
                                birthPlace: w.birthPlace ?? '',
                                deathDate: w.deathDate ?? '',
                                era: w.era ?? '',
                                bio: w.bio,
                                longBio: w.longBio ?? '',
                                awards: w.awards ?? '',
                                notableWorks: w.notableWorks ?? '',
                                isPublic: w.isPublic,
                              })
                            }
                            className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="মুছুন"
                            onClick={() => handleDeleteWriter(w)}
                            className="p-2 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {tab === 'info' && (
          <form onSubmit={handleSaveInfo} className="space-y-4 max-w-2xl">
            <div>
              <label htmlFor="site-about" className={labelClass}>
                আমাদের কথা (প্রকাশনীর পরিচয়, শুরুর গল্প ও লক্ষ্য) *
              </label>
              <textarea
                id="site-about"
                required
                rows={5}
                maxLength={LIMITS.siteAbout}
                value={infoForm.about}
                onChange={(e) => setInfoForm({ ...infoForm, about: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="site-email" className={labelClass}>
                  ইমেইল
                </label>
                <input
                  id="site-email"
                  maxLength={LIMITS.siteEmail}
                  value={infoForm.email}
                  onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="site-phone" className={labelClass}>
                  ফোন নম্বর
                </label>
                <input
                  id="site-phone"
                  maxLength={LIMITS.sitePhone}
                  value={infoForm.phone}
                  onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="site-address" className={labelClass}>
                অফিসের ঠিকানা
              </label>
              <input
                id="site-address"
                maxLength={LIMITS.siteAddress}
                value={infoForm.address}
                onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="site-blog" className={labelClass}>
                ব্লগের লিঙ্ক
              </label>
              <input
                id="site-blog"
                type="url"
                maxLength={LIMITS.blogUrl}
                placeholder="https://bornobeejpublications.blogspot.com/"
                value={infoForm.blogUrl}
                onChange={(e) => setInfoForm({ ...infoForm, blogUrl: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
              >
                তথ্য সংরক্ষণ করুন
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
