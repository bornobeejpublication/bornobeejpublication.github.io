import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import type { DeliveryZone, OrderStatus, OrderTracking } from '../types';
import { trackOrderStatus } from '../lib/catalogService';
import { formatBDT, toBengaliDigits } from '../lib/price';

export const CUSTOMER_INFO_STORAGE_KEY = 'bornobeej-customer-info';
export const RECENT_ORDERS_STORAGE_KEY = 'bornobeej-recent-orders';

export interface RecentLocalOrder {
  orderCode: string;
  createdAt: string;
}

const DELIVERY_ZONE_LABELS: Record<DeliveryZone, string> = {
  dhaka: 'ঢাকার ভেতরে',
  outside: 'ঢাকার বাইরে / সারা দেশ',
  pickup: 'সরাসরি সংগ্রহ',
};

const STEPS: Array<{ key: OrderStatus; label: string; icon: typeof Clock }> = [
  { key: 'new', label: 'নতুন অর্ডার', icon: Clock },
  { key: 'confirmed', label: 'কনফার্মড', icon: Package },
  { key: 'shipped', label: 'পাঠানো হয়েছে', icon: Truck },
  { key: 'done', label: 'সম্পন্ন', icon: PackageCheck },
];

const STATUS_STEP_INDEX: Record<OrderStatus, number> = {
  new: 0,
  confirmed: 1,
  shipped: 2,
  done: 3,
  cancelled: -1,
};

function loadRecentOrders(): RecentLocalOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentLocalOrder =>
          Boolean(item && typeof item.orderCode === 'string' && typeof item.createdAt === 'string'),
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

function loadSavedPhone(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(CUSTOMER_INFO_STORAGE_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return typeof parsed?.phone === 'string' ? parsed.phone : '';
  } catch {
    return '';
  }
}

interface OrderTrackingModalProps {
  open: boolean;
  initialOrderCode?: string;
  onClose: () => void;
}

export function OrderTrackingModal({
  open,
  initialOrderCode = '',
  onClose,
}: OrderTrackingModalProps) {
  const [recentOrders, setRecentOrders] = useState<RecentLocalOrder[]>([]);
  const [orderCode, setOrderCode] = useState(initialOrderCode);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<OrderTracking | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  useEffect(() => {
    if (!open) return;
    const savedOrders = loadRecentOrders();
    setRecentOrders(savedOrders);
    setPhone((prev) => prev || loadSavedPhone());
    if (initialOrderCode) {
      setOrderCode(initialOrderCode);
    } else if (!orderCode && savedOrders.length > 0) {
      setOrderCode(savedOrders[0].orderCode);
    }
    setErrorMsg('');
    setSearchedOnce(false);
    setResult(null);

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
  }, [open, initialOrderCode, onClose]);

  if (!open) return null;

  const lookupOrder = async (codeToSearch: string, phoneToSearch: string) => {
    setErrorMsg('');
    setLoading(true);
    setSearchedOnce(true);
    try {
      const found = await trackOrderStatus(codeToSearch, phoneToSearch);
      setResult(found);
      if (!found) {
        setErrorMsg('এই অর্ডার কোড ও মোবাইল নম্বরের কোনো অর্ডার পাওয়া যায়নি।');
      }
    } catch (err) {
      setResult(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'অর্ডার তথ্য খুঁজতে সমস্যা হয়েছে।',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void lookupOrder(orderCode, phone);
  };

  const activeIdx = result ? STATUS_STEP_INDEX[result.status] : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-track-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <p className="text-xs font-semibold text-[var(--gold-ink)] mb-1">
            সরাসরি অর্ডার স্ট্যাটাস
          </p>
          <h2 id="order-track-title" className="font-display text-2xl sm:text-3xl text-[var(--ink)]">
            অর্ডার ট্র্যাক করুন
          </h2>
          <p className="text-sm text-[var(--muted)] mt-1">
            অর্ডার কোড এবং অর্ডার করার সময় দেওয়া মোবাইল নম্বর দিয়ে আপনার অর্ডারের বর্তমান অবস্থা দেখুন।
          </p>
        </div>

        {recentOrders.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--muted)]">আপনার সাম্প্রতিক অর্ডারসমূহ:</p>
            <div className="flex flex-wrap gap-2">
              {recentOrders.map((entry) => (
                <button
                  key={entry.orderCode}
                  type="button"
                  onClick={() => {
                    setOrderCode(entry.orderCode);
                    if (phone.trim().length >= 6) {
                      void lookupOrder(entry.orderCode, phone);
                    }
                  }}
                  className={`px-2.5 py-1 text-xs tabular-nums border rounded-[2px] cursor-pointer transition-colors ${
                    orderCode.trim().toUpperCase() === entry.orderCode
                      ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--ink)] font-semibold'
                      : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--gold)]'
                  }`}
                >
                  {entry.orderCode}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="track-code" className="block text-xs font-medium text-[var(--muted)] mb-1">
                অর্ডার কোড *
              </label>
              <input
                id="track-code"
                required
                placeholder="যেমন: BB-2701-1234"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none uppercase tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="track-phone" className="block text-xs font-medium text-[var(--muted)] mb-1">
                মোবাইল নম্বর *
              </label>
              <input
                id="track-phone"
                type="tel"
                required
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Search className="w-4 h-4 text-[var(--gold)]" />
            {loading ? 'খোঁজা হচ্ছে…' : 'অবস্থা দেখুন'}
          </button>
        </form>

        {errorMsg && searchedOnce && (
          <p className="text-xs sm:text-sm px-3.5 py-2.5 bg-[#8a2323]/10 text-[#8a2323] dark:text-[#f2a3a3] border border-[#8a2323]/25 rounded-[2px]">
            {errorMsg}
          </p>
        )}

        {result && (
          <div className="border border-[var(--line)] bg-[var(--bg)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
              <div>
                <p className="text-xs text-[var(--muted)]">অর্ডার কোড</p>
                <p className="font-semibold text-base tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                  {result.orderCode}
                </p>
              </div>
              {result.status === 'cancelled' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#8a2323]/15 text-[#8a2323] dark:text-[#f2a3a3] rounded-[2px]">
                  <XCircle className="w-3.5 h-3.5" />
                  অর্ডার বাতিল হয়েছে
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#1f5a47]/15 text-[#1f5a47] dark:text-[#8fd1b5] rounded-[2px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {STEPS[Math.max(0, activeIdx)]?.label}
                </span>
              )}
            </div>

            {result.status !== 'cancelled' && (
              <ol className="grid grid-cols-4 gap-1.5 pt-1">
                {STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const reached = idx <= activeIdx;
                  const current = idx === activeIdx;
                  return (
                    <li
                      key={step.key}
                      className={`p-2 text-center border rounded-[2px] transition-colors ${
                        current
                          ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--ink)]'
                          : reached
                            ? 'border-[#1f5a47]/40 bg-[#1f5a47]/10 text-[#1f5a47] dark:text-[#8fd1b5]'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] opacity-70'
                      }`}
                    >
                      <Icon className="w-4 h-4 mx-auto mb-1" />
                      <span className="block text-[10.5px] font-medium leading-tight">
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <dl className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-[var(--line)]">
              <div>
                <dt className="text-[var(--muted)]">মোট বই / আইটেম</dt>
                <dd className="font-medium text-[var(--ink)] tabular-nums">
                  {toBengaliDigits(result.itemCount)}টি
                </dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">মোট প্রদেয়</dt>
                <dd className="font-semibold text-[var(--ink)] tabular-nums">
                  {formatBDT(result.total)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">পেমেন্ট ধরন</dt>
                <dd className="font-medium text-[var(--ink)]">
                  {result.paymentMethod === 'bkash'
                    ? 'বিকাশ'
                    : result.paymentMethod === 'nagad'
                      ? 'নগদ'
                      : 'ক্যাশ অন ডেলিভারি'}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">ডেলিভারি এলাকা</dt>
                <dd className="font-medium text-[var(--ink)]">
                  {DELIVERY_ZONE_LABELS[result.deliveryZone]}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
