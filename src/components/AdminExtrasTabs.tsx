import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Printer,
  Search,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  LIMITS,
  type Coupon,
  type CouponDiscountType,
  type DeliveryZone,
  type HeroBanner,
  type NewsCategory,
  type NewsEvent,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type SiteContent,
  type SiteInfo,
  type StorefrontConfig,
} from '../types';
import {
  normalizePhoneForLookup,
  removeCoupon,
  removeHeroBanner,
  removeNewsEvent,
  removeOrder,
  saveCoupon,
  saveHeroBanner,
  saveNewsEvent,
  saveStorefrontConfig,
  updateOrderCourier,
  updateOrderStatus,
} from '../lib/catalogService';
import { exportOrdersToCsv, exportSteadfastBulkCsv } from '../lib/exportOrdersCsv';
import { formatBDT, toBengaliDigits } from '../lib/price';
import { ImagePickerField } from './ImagePickerField';
import { type InvoiceData, InvoiceModal } from './InvoiceModal';

interface AdminExtrasTabsProps {
  tab: 'orders' | 'news' | 'banners' | 'coupons';
  isAdmin: boolean;
  orders: Order[];
  newsEvents: NewsEvent[];
  banners: HeroBanner[];
  coupons: Coupon[];
  storefront: StorefrontConfig;
  siteContent?: SiteContent;
  siteInfo?: SiteInfo;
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

const DELIVERY_ZONE_LABELS: Record<DeliveryZone, string> = {
  dhaka: 'ঢাকার ভেতরে',
  outside: 'ঢাকার বাইরে / সারা দেশ',
  pickup: 'সরাসরি সংগ্রহ',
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

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  card: 'কার্ড / ব্যাংক',
};

const emptyCouponForm = {
  code: '',
  isEditing: false,
  discountType: 'percent' as CouponDiscountType,
  discountValue: '10',
  minSubtotal: '0',
  description: '',
  active: true,
};

function toWhatsAppInternational(rawPhone: string): string {
  const digits = normalizePhoneForLookup(rawPhone);
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return `880${digits}`;
}

export function AdminExtrasTabs({
  tab,
  isAdmin,
  orders,
  newsEvents,
  banners,
  coupons,
  storefront,
  siteContent,
  siteInfo,
  onRefreshAll,
  onNotice,
}: AdminExtrasTabsProps) {
  const [busy, setBusy] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [courierDrafts, setCourierDrafts] = useState<
    Record<string, { name: string; code: string }>
  >({});

  const [couponForm, setCouponForm] = useState(emptyCouponForm);
  const [newsForm, setNewsForm] = useState(emptyNewsForm);
  const [bannerForm, setBannerForm] = useState(emptyBannerForm);
  const [announceEnabled, setAnnounceEnabled] = useState(storefront.announcementEnabled);
  const [announceText, setAnnounceText] = useState(storefront.announcementText);
  const [announceLink, setAnnounceLink] = useState(storefront.announcementLink ?? '#books');

  useEffect(() => {
    setAnnounceEnabled(storefront.announcementEnabled);
    setAnnounceText(storefront.announcementText);
    setAnnounceLink(storefront.announcementLink ?? '#books');
  }, [storefront.announcementEnabled, storefront.announcementText, storefront.announcementLink]);

  const parseErr = (err: unknown, fallback: string): string => {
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
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      new: 0,
      confirmed: 0,
      shipped: 0,
      done: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      return `${order.orderCode} ${order.customerName} ${order.phone} ${order.address}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, orderStatusFilter, orderQuery]);

  const handleOrderStatus = async (order: Order, status: OrderStatus) => {
    setBusy(true);
    onNotice(null);
    try {
      await updateOrderStatus(order, status);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'অর্ডারের স্ট্যাটাস আপডেট হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'স্ট্যাটাস আপডেটে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCourier = async (order: Order) => {
    const draft = courierDrafts[order.id] ?? {
      name: order.courierName || 'Steadfast Courier',
      code: order.courierTrackingCode || '',
    };
    setBusy(true);
    onNotice(null);
    try {
      await updateOrderCourier(
        order,
        draft.name.trim() || 'Steadfast Courier',
        draft.code.trim(),
      );
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'কুরিয়ার ট্র্যাকিং কোড সংরক্ষিত হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'কুরিয়ার তথ্য সংরক্ষণে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    setBusy(true);
    onNotice(null);
    try {
      await removeOrder(order.id, order.orderCode, order.phone, order.userId);
      await onRefreshAll();
      onNotice({ type: 'ok', text: 'অর্ডারটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'মুছতে সমস্যা হয়েছে।') });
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
      onNotice({ type: 'err', text: parseErr(err, 'সংরক্ষণে সমস্যা হয়েছে।') });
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
      onNotice({ type: 'err', text: parseErr(err, 'মুছতে সমস্যা হয়েছে।') });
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
      onNotice({ type: 'err', text: parseErr(err, 'আপডেটে সমস্যা হয়েছে।') });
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
      onNotice({ type: 'err', text: parseErr(err, 'সংরক্ষণে সমস্যা হয়েছে।') });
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
      onNotice({ type: 'err', text: parseErr(err, 'মুছতে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    onNotice(null);
    try {
      await saveCoupon({
        code: couponForm.code,
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        minSubtotal: Number(couponForm.minSubtotal) || 0,
        description: couponForm.description,
        active: couponForm.active,
        isUpdate: couponForm.isEditing,
      });
      await onRefreshAll();
      setCouponForm(emptyCouponForm);
      onNotice({ type: 'ok', text: 'প্রোমো কোডটি সংরক্ষিত হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'কুপন সংরক্ষণে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    setBusy(true);
    onNotice(null);
    try {
      await saveCoupon({
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minSubtotal: coupon.minSubtotal,
        description: coupon.description,
        active: !coupon.active,
        isUpdate: true,
      });
      await onRefreshAll();
      onNotice({
        type: 'ok',
        text: `${coupon.code} এখন ${!coupon.active ? 'সক্রিয়' : 'বন্ধ'} করা হয়েছে।`,
      });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'স্ট্যাটাস পরিবর্তনে সমস্যা হয়েছে।') });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    setBusy(true);
    onNotice(null);
    try {
      await removeCoupon(code);
      await onRefreshAll();
      if (couponForm.code === code) setCouponForm(emptyCouponForm);
      onNotice({ type: 'ok', text: 'প্রোমো কোডটি মুছে ফেলা হয়েছে।' });
    } catch (err) {
      onNotice({ type: 'err', text: parseErr(err, 'মুছতে সমস্যা হয়েছে।') });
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

    const filterTabs: Array<{ key: 'all' | OrderStatus; label: string }> = [
      { key: 'all', label: 'সব' },
      { key: 'new', label: 'নতুন' },
      { key: 'confirmed', label: 'কনফার্মড' },
      { key: 'shipped', label: 'পাঠানো হয়েছে' },
      { key: 'done', label: 'সম্পন্ন' },
      { key: 'cancelled', label: 'বাতিল' },
    ];

    return (
      <div className="space-y-4">
        {/* Status Filter Pills, Search & CSV Export */}
        <div className="bg-[var(--surface)] border border-[var(--line)] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterTabs.map((ft) => {
                const active = orderStatusFilter === ft.key;
                return (
                  <button
                    key={ft.key}
                    type="button"
                    onClick={() => setOrderStatusFilter(ft.key)}
                    className={`px-3 py-1.5 text-xs rounded-[2px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--deep)] text-white border-[var(--deep)] font-medium'
                        : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    {ft.label} ({toBengaliDigits(statusCounts[ft.key] ?? 0)})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportSteadfastBulkCsv(filteredOrders)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--deep)] text-white border border-[var(--gold)] hover:bg-[var(--deep-hover)] rounded-[2px] cursor-pointer whitespace-nowrap"
              >
                <Truck className="w-3.5 h-3.5 text-[var(--gold)]" />
                Steadfast CSV
              </button>
              <button
                type="button"
                onClick={() => exportOrdersToCsv(filteredOrders)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Excel / CSV ডাউনলোড
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="অর্ডার কোড, নাম বা মোবাইল নম্বর দিয়ে খুঁজুন…"
              value={orderQuery}
              onChange={(e) => setOrderQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="p-8 text-center bg-[var(--surface)] border border-[var(--line)] text-sm text-[var(--muted)]">
            এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।
          </div>
        ) : (
          filteredOrders.map((order) => {
            const badge = ORDER_STATUS_LABELS[order.status] ?? ORDER_STATUS_LABELS.new;
            const waPhone = toWhatsAppInternational(order.phone);
            const cleanPhoneDigits = normalizePhoneForLookup(order.phone);
            const statusText = badge.label;
            const cleanTracking = order.courierTrackingCode?.trim() || '';
            const isSteadfastOrder =
              Boolean(cleanTracking) &&
              (!order.courierName || order.courierName.toLowerCase().includes('steadfast'));
            const courierLine = cleanTracking
              ? ` কুরিয়ার (${order.courierName || 'Steadfast'}): ${cleanTracking}${
                  isSteadfastOrder
                    ? ` (ট্র্যাক: https://steadfast.com.bd/t/${encodeURIComponent(cleanTracking)})`
                    : ''
                }`
              : '';
            const notifyMsg = `আসসালামু আলাইকুম ${order.customerName}, বর্ণবীজ প্রকাশনী থেকে আপনার অর্ডার (${order.orderCode}, মোট ${formatBDT(order.total)}) সম্পর্কে জানাচ্ছি: বর্তমান অবস্থা — ${statusText}।${courierLine}`;
            const emailSubject = `বর্ণবীজ প্রকাশনী — অর্ডার ${order.orderCode} (${statusText})`;
            const payLabel = PAYMENT_LABELS[order.paymentMethod] ?? 'ক্যাশ অন ডেলিভারি';
            const draftCourier = courierDrafts[order.id] ?? {
              name: order.courierName || 'Steadfast Courier',
              code: order.courierTrackingCode || '',
            };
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
                      {payLabel}
                      {order.paymentMethod !== 'cod' && order.bkashTrxId
                        ? ` (${order.bkashTrxId})`
                        : ''}
                    </span>
                    {order.couponCode && (
                      <span className="px-2 py-0.5 text-[11px] bg-[#1f5a47]/10 text-[#1f5a47] dark:text-[#8fd1b5] rounded-[2px]">
                        কুপন: {order.couponCode}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {cleanPhoneDigits && (
                      <a
                        href={`tel:${cleanPhoneDigits}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px]"
                        title="গ্রাহককে কল করুন"
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--deep)] dark:text-[var(--gold)]" />
                        কল
                      </a>
                    )}
                    {cleanPhoneDigits && (
                      <a
                        href={`sms:${cleanPhoneDigits}?body=${encodeURIComponent(notifyMsg)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px]"
                        title="SMS নোটিফিকেশন পাঠান"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--gold-ink)]" />
                        SMS
                      </a>
                    )}
                    {order.customerEmail && order.customerEmail.includes('@') && (
                      <a
                        href={`mailto:${order.customerEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(notifyMsg)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px]"
                        title="ইমেইল পাঠান"
                      >
                        <Mail className="w-3.5 h-3.5 text-[var(--deep)] dark:text-[var(--gold)]" />
                        Email
                      </a>
                    )}
                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(notifyMsg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px]"
                        title="হোয়াটসঅ্যাপ মেসেজ পাঠান"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#1f5a47] dark:text-[#8fd1b5]" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-[var(--bg)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                      title="অর্ডার চালান/রশিদ প্রিন্ট করুন"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      চালান
                    </button>

                    <select
                      aria-label="অর্ডার স্ট্যাটাস"
                      disabled={busy}
                      value={order.status}
                      onChange={(e) => handleOrderStatus(order, e.target.value as OrderStatus)}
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
                      onClick={() => handleDeleteOrder(order)}
                      className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="space-y-1">
                    <p className="font-medium text-[var(--ink)]">{order.customerName}</p>
                    <p className="text-xs text-[var(--muted)] tabular-nums">
                      ফোন: {order.phone}
                      {order.customerEmail ? ` · ${order.customerEmail}` : ''}
                    </p>
                    <p className="text-xs text-[var(--muted)]">ঠিকানা: {order.address}</p>
                    <p className="text-xs text-[var(--muted)]">
                      এলাকা: {DELIVERY_ZONE_LABELS[order.deliveryZone]}
                    </p>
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
                    <div className="pt-1.5 border-t border-[var(--line)] space-y-0.5">
                      {(order.discountAmount ?? 0) > 0 && (
                        <div className="flex justify-between text-[#1f5a47] dark:text-[#8fd1b5]">
                          <span>কুপন ছাড় ({order.couponCode || 'কুপন'})</span>
                          <span className="tabular-nums">-{formatBDT(order.discountAmount ?? 0)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-semibold text-sm">
                        <span>
                          মোট (ডেলিভারি {order.deliveryCharge === 0 ? 'ফ্রি' : formatBDT(order.deliveryCharge)} সহ)
                        </span>
                        <span className="tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                          {formatBDT(order.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Courier Consignment Tracking Bar */}
                <div className="pt-2.5 border-t border-[var(--line)]/70 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--muted)] shrink-0">
                    <Truck className="w-3.5 h-3.5 text-[var(--gold-ink)]" />
                    কুরিয়ার ট্র্যাকিং:
                  </span>
                  <input
                    type="text"
                    maxLength={LIMITS.orderCourierName}
                    placeholder="Steadfast Courier"
                    value={draftCourier.name}
                    onChange={(e) =>
                      setCourierDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draftCourier, name: e.target.value },
                      }))
                    }
                    className="w-36 px-2.5 py-1 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={LIMITS.orderCourierCode}
                    placeholder="Steadfast Consignment / Tracking Code"
                    value={draftCourier.code}
                    onChange={(e) =>
                      setCourierDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draftCourier, code: e.target.value },
                      }))
                    }
                    className="flex-1 min-w-[12rem] px-2.5 py-1 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveCourier(order)}
                    className="px-3 py-1 text-xs font-medium bg-[var(--deep)] text-white border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                  >
                    কুরিয়ার সেভ
                  </button>
                </div>
              </article>
            );
          })
        )}

        <InvoiceModal
          invoice={
            invoiceOrder
              ? ({
                  orderCode: invoiceOrder.orderCode,
                  customerName: invoiceOrder.customerName,
                  phone: invoiceOrder.phone,
                  customerEmail: invoiceOrder.customerEmail,
                  address: invoiceOrder.address,
                  deliveryZone: invoiceOrder.deliveryZone,
                  paymentMethod: invoiceOrder.paymentMethod,
                  bkashTrxId: invoiceOrder.bkashTrxId,
                  couponCode: invoiceOrder.couponCode,
                  discountAmount: invoiceOrder.discountAmount,
                  courierName: invoiceOrder.courierName,
                  courierTrackingCode: invoiceOrder.courierTrackingCode,
                  items: invoiceOrder.items,
                  subtotal: invoiceOrder.subtotal,
                  deliveryCharge: invoiceOrder.deliveryCharge,
                  total: invoiceOrder.total,
                  status: invoiceOrder.status,
                  note: invoiceOrder.note,
                } satisfies InvoiceData)
              : null
          }
          siteContent={siteContent}
          siteInfo={siteInfo}
          onClose={() => setInvoiceOrder(null)}
        />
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

  if (tab === 'coupons') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-[22rem_1fr] gap-6 items-start">
        {isAdmin ? (
          <form
            onSubmit={handleSaveCoupon}
            className="bg-[var(--surface)] border border-[var(--line)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg inline-flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[var(--gold-ink)]" />
                {couponForm.isEditing ? 'কুপন সম্পাদনা' : 'নতুন প্রোমো কোড'}
              </h3>
              {couponForm.isEditing && (
                <button
                  type="button"
                  onClick={() => setCouponForm(emptyCouponForm)}
                  className="text-xs text-[var(--muted)] hover:underline cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>

            <div>
              <label htmlFor="cp-code" className={labelClass}>কুপন কোড (ইংরেজি বড় অক্ষরে) *</label>
              <input
                id="cp-code"
                required
                disabled={couponForm.isEditing}
                maxLength={LIMITS.couponCode}
                placeholder="BORNO15"
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    code: e.target.value.toUpperCase().replace(/\s+/g, ''),
                  })
                }
                className={`${inputClass} uppercase disabled:opacity-65`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="cp-type" className={labelClass}>ছাড়ের ধরন</label>
                <select
                  id="cp-type"
                  value={couponForm.discountType}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      discountType: e.target.value as CouponDiscountType,
                    })
                  }
                  className={inputClass}
                >
                  <option value="percent">শতাংশ (%)</option>
                  <option value="fixed">নির্দিষ্ট টাকা (৳)</option>
                </select>
              </div>
              <div>
                <label htmlFor="cp-val" className={labelClass}>
                  {couponForm.discountType === 'percent' ? 'ছাড়ের হার (%)' : 'ছাড়ের পরিমাণ (৳)'} *
                </label>
                <input
                  id="cp-val"
                  type="number"
                  required
                  min={1}
                  max={couponForm.discountType === 'percent' ? 90 : 50000}
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="cp-min" className={labelClass}>সর্বনিম্ন অর্ডার মূল্য (৳)</label>
              <input
                id="cp-min"
                type="number"
                min={0}
                max={100000}
                value={couponForm.minSubtotal}
                onChange={(e) => setCouponForm({ ...couponForm, minSubtotal: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cp-desc" className={labelClass}>নোট / বিবরণ (ঐচ্ছিক)</label>
              <input
                id="cp-desc"
                maxLength={LIMITS.couponDesc}
                placeholder="বইমেলা উপলক্ষে ১৫% বিশেষ ছাড়"
                value={couponForm.description}
                onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                className={inputClass}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={couponForm.active}
                onChange={(e) => setCouponForm({ ...couponForm, active: e.target.checked })}
                className="accent-[var(--deep)]"
              />
              <span>কুপনটি সক্রিয় রাখুন</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
            >
              {busy ? 'সংরক্ষণ হচ্ছে…' : couponForm.isEditing ? 'আপডেট করুন' : 'কুপন তৈরি করুন'}
            </button>
          </form>
        ) : (
          <div className="bg-[var(--surface)] border border-[var(--line)] p-4 text-sm text-[var(--muted)]">
            প্রোমো কোড তৈরি বা পরিবর্তন করার অনুমতি কেবল প্রধান অ্যাডমিনের রয়েছে।
          </div>
        )}

        <div className="bg-[var(--surface)] border border-[var(--line)]">
          <div className="px-4 py-3 border-b border-[var(--line)] text-sm font-medium">
            প্রোমো কোডসমূহ ({toBengaliDigits(coupons.length)})
          </div>
          {coupons.length === 0 ? (
            <p className="p-6 text-sm text-[var(--muted)]">
              এখনো কোনো প্রোমো কোড তৈরি করা হয়নি। বাম পাশের ফর্ম দিয়ে যেমন <strong>BORNO10</strong> তৈরি করতে পারেন।
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {coupons.map((cp) => (
                <li key={cp.code} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm tracking-wide text-[var(--deep)] dark:text-[var(--gold)]">
                        {cp.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] rounded-[2px] ${
                          cp.active
                            ? 'bg-[#1f5a47]/15 text-[#1f5a47] dark:text-[#8fd1b5]'
                            : 'bg-[#8a2323]/15 text-[#8a2323] dark:text-[#f2a3a3]'
                        }`}
                      >
                        {cp.active ? 'সক্রিয়' : 'বন্ধ'}
                      </span>
                      <span className="text-xs font-medium text-[var(--ink)]">
                        {cp.discountType === 'percent'
                          ? `${toBengaliDigits(cp.discountValue)}% ছাড়`
                          : `${formatBDT(cp.discountValue)} ছাড়`}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      সর্বনিম্ন অর্ডার: {formatBDT(cp.minSubtotal)}
                      {cp.description ? ` · ${cp.description}` : ''}
                    </p>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleCoupon(cp)}
                        className="px-2.5 py-1 text-xs border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                      >
                        {cp.active ? 'বন্ধ করুন' : 'চালু করুন'}
                      </button>
                      <button
                        type="button"
                        aria-label="সম্পাদনা"
                        onClick={() =>
                          setCouponForm({
                            code: cp.code,
                            isEditing: true,
                            discountType: cp.discountType,
                            discountValue: String(cp.discountValue),
                            minSubtotal: String(cp.minSubtotal),
                            description: cp.description ?? '',
                            active: cp.active,
                          })
                        }
                        className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label="মুছুন"
                        onClick={() => handleDeleteCoupon(cp.code)}
                        className="p-2 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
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
