import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Feather, X } from 'lucide-react';
import { DEFAULT_CATEGORIES, LIMITS } from '../types';
import { submitManuscript } from '../lib/catalogService';

interface ManuscriptModalProps {
  open: boolean;
  onClose: () => void;
}

export function ManuscriptModal({ open, onClose }: ManuscriptModalProps) {
  const [authorName, setAuthorName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[1]);
  const [synopsis, setSynopsis] = useState('');
  const [sampleUrl, setSampleUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitted(false);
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
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await submitManuscript({
        authorName,
        phone,
        email,
        bookTitle,
        category,
        synopsis,
        sampleUrl,
      });
      setSubmitted(true);
      setAuthorName('');
      setPhone('');
      setEmail('');
      setBookTitle('');
      setSynopsis('');
      setSampleUrl('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'পাণ্ডুলিপি পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      );
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manuscript-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-2 pr-8">
          <Feather className="w-5 h-5 text-[var(--gold-ink)]" />
          <h2 id="manuscript-title" className="font-display text-2xl">
            পাণ্ডুলিপি জমা দিন
          </h2>
        </div>
        <p className="text-sm text-[var(--muted)] mb-5">
          আপনার মৌলিক বইয়ের পাণ্ডুলিপি বা প্রস্তাবনা বর্ণবীজ প্রকাশনীর সম্পাদনা প্যানেলে পাঠান।
        </p>

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-[#1f5a47] dark:text-[#8fd1b5] mx-auto" />
            <p className="font-display text-xl">ধন্যবাদ!</p>
            <p className="text-sm text-[var(--muted)]">
              আপনার পাণ্ডুলিপির তথ্য সফলভাবে জমা হয়েছে। আমাদের সম্পাদনা বিভাগ শীঘ্রই যোগাযোগ করবে।
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-5 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <p className="px-3 py-2 text-xs border border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] text-[#8a2323] dark:text-[#f2a3a3]">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ms-author" className={labelClass}>লেখকের নাম *</label>
                <input
                  id="ms-author"
                  required
                  maxLength={LIMITS.manuscriptAuthor}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ms-phone" className={labelClass}>মোবাইল নম্বর *</label>
                <input
                  id="ms-phone"
                  type="tel"
                  required
                  maxLength={LIMITS.requestPhone}
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ms-email" className={labelClass}>ইমেইল (ঐচ্ছিক)</label>
                <input
                  id="ms-email"
                  type="email"
                  maxLength={LIMITS.siteEmail}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="ms-cat" className={labelClass}>বিভাগ *</label>
                <select
                  id="ms-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {DEFAULT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ms-title" className={labelClass}>পাণ্ডুলিপির নাম *</label>
              <input
                id="ms-title"
                required
                maxLength={LIMITS.manuscriptTitle}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="ms-synopsis" className={labelClass}>সারসংক্ষেপ *</label>
              <textarea
                id="ms-synopsis"
                required
                rows={4}
                maxLength={LIMITS.manuscriptSynopsis}
                placeholder="বইটির বিষয়বস্তু ও সংক্ষিপ্ত পরিচয় লিখুন..."
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="ms-url" className={labelClass}>
                Google Drive / পাণ্ডুলিপির লিঙ্ক (ঐচ্ছিক)
              </label>
              <input
                id="ms-url"
                type="url"
                maxLength={LIMITS.readUrl}
                placeholder="https://..."
                value={sampleUrl}
                onChange={(e) => setSampleUrl(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="pt-1 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm border border-[var(--line)] rounded-[2px] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
              >
                {busy ? 'পাঠানো হচ্ছে...' : 'জমা দিন'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
