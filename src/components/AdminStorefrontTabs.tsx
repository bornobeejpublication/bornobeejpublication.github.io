import { FormEvent, useState } from 'react';
import { Check, ExternalLink, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import {
  LIMITS,
  type Book,
  type BookQuestion,
  type BookRequest,
  type BookRequestStatus,
  type Combo,
  type Manuscript,
  type ManuscriptStatus,
  type Review,
} from '../types';
import {
  answerBookQuestion,
  removeBookQuestion,
  removeBookRequest,
  removeCombo,
  removeManuscript,
  removeReview,
  saveCombo,
  setReviewApproved,
  updateBookRequestStatus,
  updateManuscriptStatus,
} from '../lib/catalogService';

function parseStorefrontErr(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed.error?.toLowerCase().includes('permission')) {
        return 'এই কাজটি করার অনুমতি নেই। অনুগ্রহ করে অ্যাডমিন অ্যাকাউন্ট দিয়ে আবার লগইন করুন।';
      }
      if (parsed.error) return parsed.error;
    } catch {
      return err.message;
    }
  }
  return fallback;
}

interface AdminStorefrontTabsProps {
  tab: 'combos' | 'reviews' | 'requests' | 'manuscripts' | 'questions';
  isAdmin: boolean;
  books: Book[];
  combos: Combo[];
  reviews: Review[];
  questions?: BookQuestion[];
  requests: BookRequest[];
  manuscripts: Manuscript[];
  onRefreshAll: () => Promise<void>;
  onNotice: (n: { type: 'ok' | 'err'; text: string } | null) => void;
}

const emptyComboForm = {
  id: '',
  title: '',
  description: '',
  bookIds: [] as string[],
  price: '',
  originalPrice: '',
  isPublic: true,
};

export function AdminStorefrontTabs({
  tab,
  isAdmin,
  books,
  combos,
  reviews,
  questions = [],
  requests,
  manuscripts,
  onRefreshAll,
  onNotice,
}: AdminStorefrontTabsProps) {
  const [busy, setBusy] = useState(false);
  const [comboForm, setComboForm] = useState(emptyComboForm);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const liveBooks = books.filter((b) => !b.isPreview);

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  const handleSaveCombo = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onNotice(null);
    try {
      await saveCombo({
        id: comboForm.id || undefined,
        title: comboForm.title,
        description: comboForm.description,
        bookIds: comboForm.bookIds,
        price: comboForm.price,
        originalPrice: comboForm.originalPrice,
        isPublic: comboForm.isPublic,
      });
      await onRefreshAll();
      setComboForm(emptyComboForm);
      onNotice({ type: 'ok', text: 'কম্বো প্যাকেজটি সফলভাবে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseStorefrontErr(err, 'সংরক্ষণে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const toggleComboBook = (bookId: string) => {
    setComboForm((prev) => {
      const exists = prev.bookIds.includes(bookId);
      const next = exists
        ? prev.bookIds.filter((id) => id !== bookId)
        : prev.bookIds.length < 10
          ? [...prev.bookIds, bookId]
          : prev.bookIds;
      return { ...prev, bookIds: next };
    });
  };

  if (tab === 'combos') {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
        <form
          onSubmit={handleSaveCombo}
          className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
            <h3 className="font-display text-2xl">
              {comboForm.id ? 'প্যাকেজ সম্পাদনা' : 'নতুন কম্বো প্যাকেজ'}
            </h3>
            {comboForm.id && (
              <button
                type="button"
                onClick={() => setComboForm(emptyComboForm)}
                className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                নতুন ফর্ম
              </button>
            )}
          </div>

          <div>
            <label htmlFor="combo-title" className={labelClass}>প্যাকেজের নাম *</label>
            <input
              id="combo-title"
              required
              maxLength={LIMITS.comboTitle}
              value={comboForm.title}
              onChange={(e) => setComboForm({ ...comboForm, title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="combo-desc" className={labelClass}>বিবরণ</label>
            <textarea
              id="combo-desc"
              rows={2}
              maxLength={LIMITS.comboDesc}
              value={comboForm.description}
              onChange={(e) => setComboForm({ ...comboForm, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="combo-price" className={labelClass}>প্যাকেজ মূল্য (৳) *</label>
              <input
                id="combo-price"
                required
                maxLength={LIMITS.bookPrice}
                placeholder="৫৫০"
                value={comboForm.price}
                onChange={(e) => setComboForm({ ...comboForm, price: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="combo-orig" className={labelClass}>পূর্বমূল্য (৳)</label>
              <input
                id="combo-orig"
                maxLength={LIMITS.bookOriginalPrice}
                placeholder="৭৫০"
                value={comboForm.originalPrice}
                onChange={(e) => setComboForm({ ...comboForm, originalPrice: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <span className={labelClass}>অন্তর্ভুক্ত বই নির্বাচন করুন ({comboForm.bookIds.length}) *</span>
            {liveBooks.length === 0 ? (
              <p className="text-xs text-[var(--muted)] p-3 border border-[var(--line)] bg-[var(--bg)]">
                আগে “বই” ট্যাব থেকে বই যুক্ত করুন বা নমুনা তালিকা সংরক্ষণ করুন।
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto border border-[var(--line)] bg-[var(--bg)] divide-y divide-[var(--line)]">
                {liveBooks.map((b) => (
                  <label
                    key={b.id}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs cursor-pointer hover:bg-[var(--surface-subtle)]"
                  >
                    <input
                      type="checkbox"
                      checked={comboForm.bookIds.includes(b.id)}
                      onChange={() => toggleComboBook(b.id)}
                      className="accent-[var(--deep)]"
                    />
                    <span className="truncate">{b.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={comboForm.isPublic}
              onChange={(e) => setComboForm({ ...comboForm, isPublic: e.target.checked })}
              className="accent-[var(--deep)]"
            />
            <span>ওয়েবসাইটে দেখান</span>
          </label>

          <button
            type="submit"
            disabled={busy || liveBooks.length === 0}
            className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
          >
            {comboForm.id ? 'প্যাকেজ হালনাগাদ করুন' : 'প্যাকেজ যুক্ত করুন'}
          </button>
        </form>

        <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
          <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
            সংরক্ষিত প্যাকেজ ({combos.length})
          </h3>
          {combos.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-4">কোনো কম্বো প্যাকেজ যুক্ত করা হয়নি।</p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {combos.map((c) => (
                <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{c.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {c.bookIds.length}টি বই · ৳{c.price}
                      {!c.isPublic ? ' · খসড়া' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="সম্পাদনা"
                      onClick={() =>
                        setComboForm({
                          id: c.id,
                          title: c.title,
                          description: c.description ?? '',
                          bookIds: c.bookIds,
                          price: c.price,
                          originalPrice: c.originalPrice ?? '',
                          isPublic: c.isPublic,
                        })
                      }
                      className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        aria-label="মুছুন"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await removeCombo(c.id);
                            await onRefreshAll();
                            onNotice({ type: 'ok', text: 'প্যাকেজটি মুছে ফেলা হয়েছে।' });
                          } catch (err) {
                            onNotice({ type: 'err', text: parseStorefrontErr(err, 'প্যাকেজ মুছতে সমস্যা হয়েছে।') });
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="p-2 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'reviews') {
    return (
      <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
        <h3 className="font-display text-2xl pb-3 mb-4 border-b border-[var(--line)]">
          পাঠকদের রিভিউ ব্যবস্থাপনা ({reviews.length})
        </h3>
        {reviews.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-4">এখনো কোনো রিভিউ জমা হয়নি।</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {reviews.map((rev) => (
              <li key={rev.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-sm">{rev.reviewerName}</span>
                    <span className="text-xs text-[var(--muted)]">— {rev.bookTitle}</span>
                    <span className="inline-flex items-center gap-0.5 text-xs text-[var(--gold-ink)]">
                      <Star className="w-3.5 h-3.5 fill-[var(--gold)] text-[var(--gold)]" />
                      {rev.rating}
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-[2px] ${
                        rev.approved
                          ? 'bg-[#eef6f2] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                          : 'bg-[#fdf6e7] dark:bg-[#3a2d12] text-[#8a6410] dark:text-[#e5be5c]'
                      }`}
                    >
                      {rev.approved ? 'প্রকাশিত' : 'অপেক্ষমাণ'}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--muted)] leading-relaxed">{rev.comment}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await setReviewApproved(rev.id, !rev.approved);
                        await onRefreshAll();
                        onNotice({
                          type: 'ok',
                          text: rev.approved ? 'রিভিউটি লুকানো হয়েছে।' : 'রিভিউটি প্রকাশ করা হয়েছে।',
                        });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'রিভিউ হালনাগাদ করতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[var(--gold)] text-[var(--gold-ink)] rounded-[2px] cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {rev.approved ? 'লুকান' : 'অনুমোদন'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await removeReview(rev.id);
                        await onRefreshAll();
                        onNotice({ type: 'ok', text: 'রিভিউটি মুছে ফেলা হয়েছে।' });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'রিভিউ মুছতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                    aria-label="মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (tab === 'requests') {
    return (
      <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
        <h3 className="font-display text-2xl pb-3 mb-4 border-b border-[var(--line)]">
          স্টক ও প্রি-অর্ডার অনুরোধ ({requests.length})
        </h3>
        {requests.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-4">কোনো নতুন অনুরোধ নেই।</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {requests.map((req) => (
              <li key={req.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium">
                    {req.bookTitle}{' '}
                    <span className="text-xs font-normal text-[var(--gold-ink)]">
                      ({req.requestType === 'preorder' ? 'প্রি-অর্ডার' : 'স্টক অনুরোধ'})
                    </span>
                  </p>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    {req.readerName} · {req.phone}
                  </p>
                  {req.note && <p className="text-xs text-[var(--ink)]/80">{req.note}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={req.status}
                    disabled={busy}
                    onChange={async (e) => {
                      setBusy(true);
                      try {
                        await updateBookRequestStatus(req.id, e.target.value as BookRequestStatus);
                        await onRefreshAll();
                        onNotice({ type: 'ok', text: 'অবস্থা হালনাগাদ হয়েছে।' });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'অবস্থা হালনাগাদ করতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="h-8 px-2.5 text-xs bg-[var(--bg)] border border-[var(--line)] rounded-[2px]"
                  >
                    <option value="new">নতুন</option>
                    <option value="contacted">যোগাযোগ হয়েছে</option>
                    <option value="done">সম্পন্ন</option>
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await removeBookRequest(req.id);
                        await onRefreshAll();
                        onNotice({ type: 'ok', text: 'অনুরোধটি মুছে ফেলা হয়েছে।' });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'অনুরোধ মুছতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                    aria-label="মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (tab === 'questions') {
    return (
      <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
        <h3 className="font-display text-2xl pb-3 mb-4 border-b border-[var(--line)]">
          বই নিয়ে পাঠকের প্রশ্নোত্তর ({questions.length})
        </h3>
        {questions.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-4">এখনো কোনো প্রশ্ন জমা হয়নি।</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {questions.map((qa) => {
              const draftAnswer = answerDrafts[qa.id] ?? qa.answer ?? '';
              return (
                <li key={qa.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm">{qa.askerName}</span>
                        <span className="text-xs text-[var(--muted)]">— {qa.bookTitle}</span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-[2px] ${
                            qa.published
                              ? 'bg-[#eef6f2] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                              : 'bg-[#fdf6e7] dark:bg-[#3a2d12] text-[#8a6410] dark:text-[#e5be5c]'
                          }`}
                        >
                          {qa.published ? 'প্রকাশিত' : 'উত্তরের অপেক্ষায়'}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--ink)]">{qa.question}</p>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await removeBookQuestion(qa.id);
                          await onRefreshAll();
                          onNotice({ type: 'ok', text: 'প্রশ্নটি মুছে ফেলা হয়েছে।' });
                        } catch (err) {
                          onNotice({ type: 'err', text: parseStorefrontErr(err, 'প্রশ্ন মুছতে সমস্যা হয়েছে।') });
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer shrink-0"
                      aria-label="মুছুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      maxLength={LIMITS.questionAnswer}
                      placeholder="প্রকাশনীর উত্তর লিখুন…"
                      value={draftAnswer}
                      onChange={(e) =>
                        setAnswerDrafts((prev) => ({ ...prev, [qa.id]: e.target.value }))
                      }
                      className={inputClass}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          onNotice(null);
                          try {
                            await answerBookQuestion(qa.id, draftAnswer, true);
                            await onRefreshAll();
                            onNotice({ type: 'ok', text: 'উত্তর সংরক্ষণ ও প্রকাশিত হয়েছে।' });
                          } catch (err) {
                            onNotice({
                              type: 'err',
                              text: parseStorefrontErr(err, 'সংরক্ষণে সমস্যা হয়েছে।'),
                            });
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[var(--deep)] text-white border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5 text-[var(--gold)]" />
                        উত্তর সেভ ও প্রকাশ করুন
                      </button>

                      {qa.published && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await answerBookQuestion(qa.id, draftAnswer, false);
                              await onRefreshAll();
                              onNotice({ type: 'ok', text: 'প্রশ্নোত্তরটি লুকানো হয়েছে।' });
                            } catch (err) {
                              onNotice({ type: 'err', text: parseStorefrontErr(err, 'প্রশ্নোত্তর লুকাতে সমস্যা হয়েছে।') });
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="px-3 py-1.5 text-xs border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                        >
                          লুকান
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  // Manuscripts
  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
      <h3 className="font-display text-2xl pb-3 mb-4 border-b border-[var(--line)]">
        জমা দেওয়া পাণ্ডুলিপি ({manuscripts.length})
      </h3>
      {manuscripts.length === 0 ? (
        <p className="text-sm text-[var(--muted)] py-4">এখনো কোনো পাণ্ডুলিপি জমা পড়েনি।</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {manuscripts.map((ms) => (
            <li key={ms.id} className="py-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg leading-snug">{ms.bookTitle}</p>
                  <p className="text-xs text-[var(--muted)] tabular-nums">
                    {ms.authorName} · {ms.category} · {ms.phone}
                    {ms.email ? ` · ${ms.email}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={ms.status}
                    disabled={busy}
                    onChange={async (e) => {
                      setBusy(true);
                      try {
                        await updateManuscriptStatus(ms.id, e.target.value as ManuscriptStatus);
                        await onRefreshAll();
                        onNotice({ type: 'ok', text: 'পাণ্ডুলিপির অবস্থা হালনাগাদ হয়েছে।' });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'পাণ্ডুলিপির অবস্থা হালনাগাদ করতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="h-8 px-2.5 text-xs bg-[var(--bg)] border border-[var(--line)] rounded-[2px]"
                  >
                    <option value="new">নতুন</option>
                    <option value="reviewing">পর্যালোচনাধীন</option>
                    <option value="accepted">গৃহীত</option>
                    <option value="archived">সংরক্ষিত</option>
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await removeManuscript(ms.id);
                        await onRefreshAll();
                        onNotice({ type: 'ok', text: 'পাণ্ডুলিপিটি মুছে ফেলা হয়েছে।' });
                      } catch (err) {
                        onNotice({ type: 'err', text: parseStorefrontErr(err, 'পাণ্ডুলিপি মুছতে সমস্যা হয়েছে।') });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                    aria-label="মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[var(--ink)]/90 whitespace-pre-line">{ms.synopsis}</p>
              {ms.sampleUrl && (
                <a
                  href={ms.sampleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline"
                >
                  পাণ্ডুলিপির লিঙ্ক খুলুন
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
