import { FormEvent, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  LIMITS,
  type HeroBanner,
  type NewsCategory,
  type NewsEvent,
  type Order,
  type OrderStatus,
  type StorefrontConfig,
} from '../types';
import {
  removeHeroBanner,
  removeNewsEvent,
  removeOrder,
  saveHeroBanner,
  saveNewsEvent,
  saveStorefrontConfig,
  updateOrderStatus,
} from '../lib/catalogService';
import { formatBDT, toBengaliDigits } from '../lib/price';
import { ImagePickerField } from './ImagePickerField';

interface AdminExtrasTabsProps {
  tab: 'orders' | 'news' | 'banners';
  isAdmin: boolean;
  orders: Order[];
  newsEvents: NewsEvent[];
  banners: HeroBanner[];
  storefront: StorefrontConfig;
  onRefreshAll: () => Promise<void>;
  onNotice: (n: { type: 'ok' | 'err'; text: string } | null) => void;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'নতুন', cls: 'bg-[var(--gold)]/20 text-[var(--gold-ink)]' },
  confirmed: { label: 'কনফার্মড', cls: 'bg-[#123347]/15 text-[#123347] dark:text-[#98c8e6]' },
  shipped: { label: 'পাঠানো হয়েছে', cls: 'bg-[#6e2940]/15 text-[#6e2940] dark:text-[#e6a4ba]' },
  done: { label: 'সম্পন্ন', cls: 'bg-[#1f5a47]/15 text-[#1f5a47] dark:text-[#8fd1b5]' },
  cancelled: { label: 'বাতিল', cls: 'bg-[#8a2323]/15 text-[#8a2323] dark:text-[#f2a3a3]' },
};

const NEWS_CATEGORIES: Array<{ value: NewsCategory; label: string }> = [
  { value: 'bookfair', label: 'বইমেলা' },
  { value: 'launch', label: 'মোড়ক উন্মোচন' },
  { value: 'event', label: 'অনুষ্ঠান' },
  { value: 'news', label: 'ঘোষণা' },
];

const emptyNewsForm = {
  id: '',
  title: '',
  category: 'bookfair' as NewsCategory,
  dateText: '',
  location: '',
  summary: '',
  imageUrl: '',
  isPublic: true,
};

const emptyBannerForm = {
  id: '',
  title: '',
  subtitle: '',
  ctaLabel: 'বই দেখুন',
  ctaLink: '#books',
  imageUrl: '',
  sortOrder: 0,
  isPublic: true,
};

export function AdminExtrasTabs({
  tab,
  isAdmin,
  orders,
  newsEvents,
  banners,
  storefront,
  onRefreshAll,
  onNotice,
}: AdminExtrasTabsProps) {
  const [busy, setBusy] = useState(false);
  const [newsForm, setNewsForm] = useState(emptyNewsForm);
  const [bannerForm, setBannerForm] = useState(emptyBannerForm);
  const [announceEnabled, setAnnounceEnabled] = useState(storefront.announcementEnabled);
  const [announceText, setAnnounceText] = useState(storefront.announcementText);
  const [announceLink, setAnnounceLink] = useState(storefront.announcementLink ?? '#books');

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setBusy(true);
    onNotice(null);
    try {
      await updateOrderStatus(orderId, status);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'অর্ডারের স্ট্যাটাস আপডেট হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'স্ট্যাটাস আপডেটে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusy(true);
    onNotice(null);
    try {
      await removeOrder(orderId);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'অর্ডারটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'মুছতে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNews = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onNotice(null);
    try {
      await saveNewsEvent({
        id: newsForm.id || undefined,
        title: newsForm.title,
        category: newsForm.category,
        dateText: newsForm.dateText,
        location: newsForm.location,
        summary: newsForm.summary,
        imageUrl: newsForm.imageUrl,
        isPublic: newsForm.isPublic,
      });
      await onRefreshAll();
      setNewsForm(emptyNewsForm);
      onNotice({ type: 'ok', text: 'খবর/ইভেন্টটি সংরক্ষিত হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'সংরক্ষণে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNews = async (eventId: string) => {
    setBusy(true);
    onNotice(null);
    try {
      await removeNewsEvent(eventId);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'খবর/ইভেন্টটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'মুছতে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onNotice(null);
    try {
      await saveStorefrontConfig({
        announcementEnabled: announceEnabled,
        announcementText: announceText,
        announcementLink: announceLink,
      });
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'উপরের ঘোষণা বারটি আপডেট হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'আপডেটে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onNotice(null);
    try {
      await saveHeroBanner({
        id: bannerForm.id || undefined,
        title: bannerForm.title,
        subtitle: bannerForm.subtitle,
        ctaLabel: bannerForm.ctaLabel,
        ctaLink: bannerForm.ctaLink,
        imageUrl: bannerForm.imageUrl,
        sortOrder: Number(bannerForm.sortOrder) || 0,
        isPublic: bannerForm.isPublic,
      });
      await onRefreshAll();
      setBannerForm(emptyBannerForm);
      onNotice({ type: 'ok', text: 'হিরো ব্যানার পোস্টার সংরক্ষিত হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'সংরক্ষণে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBanner = async (bannerId: string) => {
    setBusy(true);
    onNotice(null);
    try {
      await removeHeroBanner(bannerId);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'ব্যানারটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'মুছতে সমস্যা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  if (tab === 'orders') {
    if (orders.length === 0) {
      return (
        <div className="p-8 text-center bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--muted)]">
          এখনো ওয়েবসাইটে কোনো সরাসরি অর্ডার আসেনি। পাঠক কার্ট থেকে অর্ডার কনফার্ম করলে এখানে দেখা যাবে।
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {orders.map((order) => {
          const badge = ORDER_STATUS_LABELS[order.status] ?? ORDER_STATUS_LABELS.new;
          return (
            <article
              key={order.id}
              className="bg-[var(--surface)] border border-[var(--line)] p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--line)]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                    {order.orderCode}
                  </span>
                  <span className={`px-2 py-0.5 text-[11px] font-medium rounded-[2px] ${badge.cls}`}>
                    {badge.label}
                  </span>
                  <span className="text-xs text-[var(--muted)]">
                    {order.paymentMethod === 'bkash'
                      ? `বিকাশ${order.bkashTrxId ? ` (${order.bkashTrxId})` : ''}`
                      : 'ক্যাশ অন ডেলিভারি'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="অর্ডার স্ট্যাটাস"
                    disabled={busy}
                    value={order.status}
                    onChange={(e) => handleOrderStatus(order.id, e.target.value as OrderStatus)}
                    className="px-2.5 py-1 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] cursor-pointer"
                  >
                    <option value="new">নতুন</option>
                    <option value="confirmed">কনফার্মড</option>
                    <option value="shipped">পাঠানো হয়েছে</option>
                    <option value="done">সম্পন্ন</option>
                    <option value="cancelled">বাতিল</option>
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label="অর্ডার মুছুন"
                    onClick={() => handleDeleteOrder(order.id)}
                    className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <p className="font-medium text-[var(--ink)]">{order.customerName}</p>
                  <p className="text-xs text-[var(--muted)] tabular-nums">ফোন: {order.phone}</p>
                  <p className="text-xs text-[var(--muted)]">ঠিকানা: {order.address}</p>
                  {order.note && (
                    <p className="text-xs text-[var(--gold-ink)]">মন্তব্য: {order.note}</p>
                  )}
                </div>

                <div className="space-y-1 text-xs">
                  <ul className="space-y-0.5 text-[var(--ink)]">
                    {order.items.map((item, idx) => (
                      <li key={`${item.id}-${idx}`} className="flex justify-between gap-2">
                        <span className="truncate">
                          {item.title} × {toBengaliDigits(item.qty)}
                        </span>
                        <span className="tabular-nums shrink-0">
                          {item.unitPrice > 0 ? formatBDT(item.unitPrice * item.qty) : '—'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1.5 border-t border-[var(--line)] flex justify-between font-semibold text-sm">
                    <span>মোট (ডেলিভারি {formatBDT(order.deliveryCharge)} সহ)</span>
                    <span className="tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                      {formatBDT(order.total)}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  if (tab === 'news') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-[22rem_1fr] gap-6 items-start">
        <form
          onSubmit={handleSaveNews}
          className="bg-[var(--surface)] border border-[var(--line)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg">
              {newsForm.id ? 'খবর সম্পাদনা' : 'নতুন খবর / ইভেন্ট'}
            </h3>
            {newsForm.id && (
              <button
                type="button"
                onClick={() => setNewsForm(emptyNewsForm)}
                className="text-xs text-[var(--muted)] hover:underline cursor-pointer"
              >
                বাতিল
              </button>
            )}
          </div>

          <div>
            <label htmlFor="ev-title" className={labelClass}>শিরোনাম *</label>
            <input
              id="ev-title"
              required
              maxLength={LIMITS.newsTitle}
              value={newsForm.title}
              onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="ev-cat" className={labelClass}>ধরন</label>
              <select
                id="ev-cat"
                value={newsForm.category}
                onChange={(e) =>
                  setNewsForm({ ...newsForm, category: e.target.value as NewsCategory })
                }
                className={inputClass}
              >
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ev-date" className={labelClass}>তারিখ / সময় *</label>
              <input
                id="ev-date"
                required
                placeholder="১৫ ফেব্রুয়ারি ২০২৭"
                maxLength={LIMITS.newsDateText}
                value={newsForm.dateText}
                onChange={(e) => setNewsForm({ ...newsForm, dateText: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-loc" className={labelClass}>স্থান / স্টল নং (ঐচ্ছিক)</label>
            <input
              id="ev-loc"
              placeholder="স্টল নং ১২৪, সোহরাওয়ার্দী উদ্যান"
              maxLength={LIMITS.newsLocation}
              value={newsForm.location}
              onChange={(e) => setNewsForm({ ...newsForm, location: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="ev-summary" className={labelClass}>বিস্তারিত *</label>
            <textarea
              id="ev-summary"
              required
              rows={3}
              maxLength={LIMITS.newsSummary}
              value={newsForm.summary}
              onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
              className={inputClass}
            />
          </div>

          <ImagePickerField
            id="ev-image"
            label="ছবি (ঐচ্ছিক)"
            value={newsForm.imageUrl}
            onChange={(next) => setNewsForm({ ...newsForm, imageUrl: next })}
            preset="news"
            maxLength={LIMITS.bookCoverUrl}
          />

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={newsForm.isPublic}
              onChange={(e) => setNewsForm({ ...newsForm, isPublic: e.target.checked })}
              className="accent-[var(--deep)]"
            />
            <span>ওয়েবসাইটে দেখান</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
          >
            {busy ? 'সংরক্ষণ হচ্ছে…' : newsForm.id ? 'আপডেট করুন' : 'যুক্ত করুন'}
          </button>
        </form>

        <div className="bg-[var(--surface)] border border-[var(--line)]">
          <div className="px-4 py-3 border-b border-[var(--line)] text-sm font-medium">
            প্রকাশিত খবর ও ইভেন্ট ({toBengaliDigits(newsEvents.length)})
          </div>
          {newsEvents.length === 0 ? (
            <p className="p-6 text-sm text-[var(--muted)]">
              এখনো কোনো লাইভ খবর যুক্ত হয়নি। বাম পাশের ফর্ম দিয়ে প্রথমটি যোগ করুন।
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {newsEvents.map((ev) => (
                <li key={ev.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm">{ev.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {ev.dateText}
                      {ev.location ? ` · ${ev.location}` : ''}
                      {!ev.isPublic ? ' · খসড়া' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="সম্পাদনা"
                      onClick={() =>
                        setNewsForm({
                          id: ev.id,
                          title: ev.title,
                          category: ev.category,
                          dateText: ev.dateText,
                          location: ev.location ?? '',
                          summary: ev.summary,
                          imageUrl: ev.imageUrl ?? '',
                          isPublic: ev.isPublic,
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
                        onClick={() => handleDeleteNews(ev.id)}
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

  // tab === 'banners'
  return (
    <div className="space-y-6">
      {isAdmin && (
        <form
          onSubmit={handleSaveAnnouncement}
          className="bg-[var(--surface)] border border-[var(--line)] border-t-2 border-t-[var(--gold)] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg">একদম উপরের ঘোষণা বার</h3>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={announceEnabled}
                onChange={(e) => setAnnounceEnabled(e.target.checked)}
                className="accent-[var(--deep)]"
              />
              <span>বারটি চালু রাখুন</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[1fr_14rem_auto] gap-2.5 items-end">
            <div>
              <label htmlFor="ann-text" className={labelClass}>ঘোষণার লেখা</label>
              <input
                id="ann-text"
                maxLength={LIMITS.announcementText}
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="ann-link" className={labelClass}>ক্লিক লিঙ্ক (ঐচ্ছিক)</label>
              <input
                id="ann-link"
                maxLength={LIMITS.readUrl}
                placeholder="#books"
                value={announceLink}
                onChange={(e) => setAnnounceLink(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              সেভ করুন
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[22rem_1fr] gap-6 items-start">
        <form
          onSubmit={handleSaveBanner}
          className="bg-[var(--surface)] border border-[var(--line)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg">
              {bannerForm.id ? 'ব্যানার সম্পাদনা' : 'নতুন হিরো ব্যানার পোস্টার'}
            </h3>
            {bannerForm.id && (
              <button
                type="button"
                onClick={() => setBannerForm(emptyBannerForm)}
                className="text-xs text-[var(--muted)] hover:underline cursor-pointer"
              >
                বাতিল
              </button>
            )}
          </div>

          <ImagePickerField
            id="bn-image"
            label="ব্যানারের ছবি (গ্যালারি থেকে নিন) *"
            value={bannerForm.imageUrl}
            onChange={(next) => setBannerForm({ ...bannerForm, imageUrl: next })}
            preset="banner"
            maxLength={LIMITS.bookCoverUrl}
            helperText="আড়াআড়ি (landscape) পোস্টার ছবি সবচেয়ে সুন্দর দেখাবে।"
          />

          <div>
            <label htmlFor="bn-title" className={labelClass}>শিরোনাম *</label>
            <input
              id="bn-title"
              required
              maxLength={LIMITS.bannerTitle}
              value={bannerForm.title}
              onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="bn-sub" className={labelClass}>ছোট বিবরণ (ঐচ্ছিক)</label>
            <input
              id="bn-sub"
              maxLength={LIMITS.bannerSubtitle}
              value={bannerForm.subtitle}
              onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="bn-cta" className={labelClass}>বাটনের লেখা</label>
              <input
                id="bn-cta"
                maxLength={LIMITS.bannerCtaLabel}
                value={bannerForm.ctaLabel}
                onChange={(e) => setBannerForm({ ...bannerForm, ctaLabel: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="bn-order" className={labelClass}>ক্রম (0, 1, 2...)</label>
              <input
                id="bn-order"
                type="number"
                min={0}
                max={100}
                value={bannerForm.sortOrder}
                onChange={(e) =>
                  setBannerForm({ ...bannerForm, sortOrder: Number(e.target.value) || 0 })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="bn-link" className={labelClass}>বাটনের লিঙ্ক (যেমন #books)</label>
            <input
              id="bn-link"
              maxLength={LIMITS.readUrl}
              value={bannerForm.ctaLink}
              onChange={(e) => setBannerForm({ ...bannerForm, ctaLink: e.target.value })}
              className={inputClass}
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={bannerForm.isPublic}
              onChange={(e) => setBannerForm({ ...bannerForm, isPublic: e.target.checked })}
              className="accent-[var(--deep)]"
            />
            <span>ওয়েবসাইটে দেখান</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
          >
            {busy ? 'সংরক্ষণ হচ্ছে…' : bannerForm.id ? 'আপডেট করুন' : 'ব্যানার যুক্ত করুন'}
          </button>
        </form>

        <div className="bg-[var(--surface)] border border-[var(--line)]">
          <div className="px-4 py-3 border-b border-[var(--line)] text-sm font-medium">
            হিরো ব্যানার তালিকা ({toBengaliDigits(banners.length)})
          </div>
          {banners.length === 0 ? (
            <p className="p-6 text-sm text-[var(--muted)]">
              এখনো কোনো কাস্টম ব্যানার পোস্টার আপলোড করা হয়নি। যুক্ত করলে হোমপেজের স্লাইডারে দেখা যাবে।
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {banners.map((bn) => (
                <li key={bn.id} className="p-3.5 flex items-center gap-3">
                  <img
                    src={bn.imageUrl}
                    alt={bn.title}
                    className="w-24 aspect-[12/5] object-cover border border-[var(--line)] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">{bn.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      ক্রম: {toBengaliDigits(bn.sortOrder)}
                      {!bn.isPublic ? ' · খসড়া' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="সম্পাদনা"
                      onClick={() =>
                        setBannerForm({
                          id: bn.id,
                          title: bn.title,
                          subtitle: bn.subtitle ?? '',
                          ctaLabel: bn.ctaLabel ?? 'বই দেখুন',
                          ctaLink: bn.ctaLink ?? '#books',
                          imageUrl: bn.imageUrl,
                          sortOrder: bn.sortOrder,
                          isPublic: bn.isPublic,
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
                        onClick={() => handleDeleteBanner(bn.id)}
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
    </div>
  );
}
