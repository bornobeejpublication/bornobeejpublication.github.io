import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  Book,
  Combo,
  Coupon,
  DeliveryZone,
  PaymentMethod,
  SiteContent,
  SiteInfo,
} from '../types';
import { computeCouponDiscount, submitOrder, validateCouponCode } from '../lib/catalogService';
import { formatBDT, parsePriceNumber, toBengaliDigits } from '../lib/price';
import { type InvoiceData, InvoiceModal } from './InvoiceModal';
import { type PolicyTab } from './PolicyModal';
import {
  CUSTOMER_INFO_STORAGE_KEY,
  saveRecentLocalOrder,
} from './OrderTrackingModal';

export interface CartItem {
  kind: 'book' | 'combo';
  id: string;
  quantity: number;
}

export const FREE_DELIVERY_THRESHOLD = 1000;

const DELIVERY_ZONES: Record<DeliveryZone, { label: string; fee: number }> = {
  dhaka: { label: 'ঢাকার ভেতরে', fee: 60 },
  outside: { label: 'ঢাকার বাইরে / সারা দেশ', fee: 120 },
  pickup: { label: 'সরাসরি সংগ্রহ', fee: 0 },
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  card: 'কার্ড / ব্যাংক',
};

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  books: Book[];
  combos: Combo[];
  writerNameById: Map<string, string>;
  siteInfo: SiteInfo;
  siteContent?: SiteContent;
  onClose: () => void;
  onUpdateQty: (kind: 'book' | 'combo', id: string, delta: number) => void;
  onRemoveItem: (kind: 'book' | 'combo', id: string) => void;
  onClearCart: () => void;
  userId?: string;
  userEmail?: string;
  onOrderPlaced?: () => void;
  onOpenTracking?: (orderCode: string) => void;
  onOpenPolicy?: (tab: PolicyTab) => void;
}

interface PlacedOrderInfo {
  orderCode: string;
  total: number;
  paymentMethod: PaymentMethod;
  whatsappUrl: string;
  summaryText: string;
  invoice: InvoiceData;
}

function loadSavedCustomerInfo(): { name: string; phone: string; email: string; address: string } {
  if (typeof window === 'undefined') return { name: '', phone: '', email: '', address: '' };
  try {
    const raw = window.localStorage.getItem(CUSTOMER_INFO_STORAGE_KEY);
    if (!raw) return { name: '', phone: '', email: '', address: '' };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === 'string' ? parsed.name : '',
      phone: typeof parsed?.phone === 'string' ? parsed.phone : '',
      email: typeof parsed?.email === 'string' ? parsed.email : '',
      address: typeof parsed?.address === 'string' ? parsed.address : '',
    };
  } catch {
    return { name: '', phone: '', email: '', address: '' };
  }
}

export function CartDrawer({
  open,
  items,
  books,
  combos,
  writerNameById,
  siteInfo,
  siteContent,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  userId,
  userEmail,
  onOrderPlaced,
  onOpenTracking,
  onOpenPolicy,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState(() => loadSavedCustomerInfo().name);
  const [customerPhone, setCustomerPhone] = useState(() => loadSavedCustomerInfo().phone);
  const [customerEmail, setCustomerEmail] = useState(() => loadSavedCustomerInfo().email || userEmail || '');
  const [customerAddress, setCustomerAddress] = useState(() => loadSavedCustomerInfo().address);
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [zone, setZone] = useState<DeliveryZone>('outside');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [copied, setCopied] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState<PlacedOrderInfo | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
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

  const enriched = useMemo(() => {
    return items
      .map((item) => {
        if (item.kind === 'combo') {
          const combo = combos.find((c) => c.id === item.id);
          if (!combo) return null;
          return {
            ...item,
            title: combo.title,
            subtitle: `কম্বো প্যাকেজ (${toBengaliDigits(combo.bookIds.length)}টি বই)`,
            color: '#0f3b30',
            coverUrl: '',
            unitPrice: parsePriceNumber(combo.price),
            origPrice: parsePriceNumber(combo.originalPrice),
          };
        }
        const book = books.find((b) => b.id === item.id);
        if (!book) return null;
        return {
          ...item,
          title: book.title,
          subtitle: writerNameById.get(book.writerId) ?? 'অজ্ঞাত লেখক',
          color: book.color,
          coverUrl: book.coverUrl ?? '',
          unitPrice: parsePriceNumber(book.price),
          origPrice: parsePriceNumber(book.originalPrice),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }, [items, books, combos, writerNameById]);

  const totalCount = useMemo(
    () => enriched.reduce((sum, entry) => sum + entry.quantity, 0),
    [enriched],
  );

  const subtotal = useMemo(
    () => enriched.reduce((sum, entry) => sum + (entry.unitPrice ?? 0) * entry.quantity, 0),
    [enriched],
  );

  const couponDiscount = useMemo(
    () => (appliedCoupon ? computeCouponDiscount(appliedCoupon, subtotal) : 0),
    [appliedCoupon, subtotal],
  );

  const totalSavings = useMemo(
    () =>
      enriched.reduce((sum, entry) => {
        if (!entry.unitPrice || !entry.origPrice || entry.origPrice <= entry.unitPrice) {
          return sum;
        }
        return sum + (entry.origPrice - entry.unitPrice) * entry.quantity;
      }, 0) + couponDiscount,
    [enriched, couponDiscount],
  );

  const qualifiesFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const freeDeliveryPct = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const deliveryFee =
    zone === 'pickup' ? 0 : qualifiesFreeDelivery ? 0 : DELIVERY_ZONES[zone].fee;
  const netSubtotal = Math.max(0, subtotal - couponDiscount);
  const grandTotal = netSubtotal + deliveryFee;
  const hasUnpriced = enriched.some((entry) => entry.unitPrice === null);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    setCouponMsg(null);
    try {
      const { coupon, discountAmount } = await validateCouponCode(couponInput, subtotal);
      setAppliedCoupon(coupon);
      setCouponInput(coupon.code);
      setCouponMsg({
        type: 'ok',
        text: `“${coupon.code}” প্রয়োগ হয়েছে — ${formatBDT(discountAmount)} ছাড়!`,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'প্রোমো কোডটি যাচাই করা যায়নি।',
      });
    } finally {
      setCouponBusy(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponMsg(null);
  };

  const buildOrderSummary = (orderCode?: string) => {
    const lines: string[] = [
      orderCode
        ? `আসসালামু আলাইকুম, আমি ওয়েবসাইটে একটি অর্ডার করেছি (অর্ডার কোড: ${orderCode}):`
        : 'আসসালামু আলাইকুম, আমি নিচের বই/প্যাকেজগুলো অর্ডার করতে চাই:',
    ];
    enriched.forEach((entry, idx) => {
      const priceLabel = entry.unitPrice ? ` — ${formatBDT(entry.unitPrice * entry.quantity)}` : '';
      lines.push(
        `${idx + 1}. ${entry.title} (${entry.subtitle}) × ${toBengaliDigits(entry.quantity)}${priceLabel}`,
      );
    });
    if (subtotal > 0) {
      lines.push('');
      lines.push(`বইয়ের মূল্য: ${formatBDT(subtotal)}${hasUnpriced ? ' (+ অনির্ধারিত)' : ''}`);
      if (couponDiscount > 0 && appliedCoupon) {
        lines.push(`প্রোমো ছাড় (${appliedCoupon.code}): -${formatBDT(couponDiscount)}`);
      }
      lines.push(
        `ডেলিভারি (${DELIVERY_ZONES[zone].label}): ${deliveryFee === 0 ? 'ফ্রি' : formatBDT(deliveryFee)}`,
      );
      lines.push(`সর্বমোট: ${formatBDT(grandTotal)}${hasUnpriced ? '+' : ''}`);
    }
    const hasPaymentRef =
      paymentMethod === 'bkash' || paymentMethod === 'nagad' || paymentMethod === 'card';
    lines.push(
      `পেমেন্ট: ${PAYMENT_LABELS[paymentMethod]}${
        hasPaymentRef && bkashTrxId.trim() ? ` (Ref/TrxID: ${bkashTrxId.trim()})` : ''
      }`,
    );
    if (customerName.trim()) lines.push(`নাম: ${customerName.trim()}`);
    if (customerPhone.trim()) lines.push(`ফোন: ${customerPhone.trim()}`);
    if (customerEmail.trim()) lines.push(`ইমেইল: ${customerEmail.trim()}`);
    if (customerAddress.trim()) lines.push(`ঠিকানা: ${customerAddress.trim()}`);
    if (orderNote.trim()) lines.push(`মন্তব্য: ${orderNote.trim()}`);
    return lines.join('\n');
  };

  const orderSummaryText = buildOrderSummary();

  const phoneDigits = (siteInfo.phone || '01330950771').replace(/[^\d]/g, '');
  const waNumber = phoneDigits.startsWith('880')
    ? phoneDigits
    : phoneDigits.startsWith('0')
      ? `88${phoneDigits}`
      : `880${phoneDigits}`;
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(orderSummaryText)}`;

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyWallet = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedWallet(true);
      window.setTimeout(() => setCopiedWallet(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!customerName.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setErrorMsg('অনুগ্রহ করে সঠিক মোবাইল নম্বর লিখুন।');
      return;
    }
    if (customerAddress.trim().length < 3) {
      setErrorMsg('অনুগ্রহ করে পূর্ণ ডেলিভারি ঠিকানা লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = customerName.trim();
      const cleanPhone = customerPhone.trim();
      const cleanEmail = customerEmail.trim();
      const cleanAddress = customerAddress.trim();
      const hasPaymentRef =
        paymentMethod === 'bkash' || paymentMethod === 'nagad' || paymentMethod === 'card';
      const orderItemsPayload = enriched.map((entry) => ({
        kind: entry.kind,
        id: entry.id,
        title: entry.title,
        qty: entry.quantity,
        unitPrice: entry.unitPrice ?? 0,
      }));
      const cleanTrx = hasPaymentRef ? bkashTrxId.trim() : '';
      const cleanCoupon = couponDiscount > 0 && appliedCoupon ? appliedCoupon.code : '';
      const cleanNote = orderNote.trim();

      const res = await submitOrder({
        userId,
        customerName: cleanName,
        phone: cleanPhone,
        customerEmail: cleanEmail || userEmail || '',
        address: cleanAddress,
        deliveryZone: zone,
        deliveryCharge: deliveryFee,
        paymentMethod,
        bkashTrxId: cleanTrx,
        couponCode: cleanCoupon,
        discountAmount: couponDiscount,
        note: cleanNote,
        items: orderItemsPayload,
        subtotal,
        total: grandTotal,
      });
      if (userId) onOrderPlaced?.();

      const createdAtIso = new Date().toISOString();
      try {
        window.localStorage.setItem(
          CUSTOMER_INFO_STORAGE_KEY,
          JSON.stringify({
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            address: cleanAddress,
          }),
        );
      } catch {
        // Ignore storage errors
      }

      saveRecentLocalOrder({
        orderCode: res.orderCode,
        createdAt: createdAtIso,
        customerName: cleanName,
        phone: cleanPhone,
        customerEmail: cleanEmail,
        address: cleanAddress,
        deliveryZone: zone,
        deliveryCharge: deliveryFee,
        paymentMethod,
        bkashTrxId: cleanTrx,
        couponCode: cleanCoupon,
        discountAmount: couponDiscount,
        note: cleanNote,
        items: orderItemsPayload,
        subtotal,
        total: grandTotal,
      });

      const finalSummary = buildOrderSummary(res.orderCode);
      setPlacedOrder({
        orderCode: res.orderCode,
        total: grandTotal,
        paymentMethod,
        summaryText: finalSummary,
        whatsappUrl: `https://wa.me/${waNumber}?text=${encodeURIComponent(finalSummary)}`,
        invoice: {
          orderCode: res.orderCode,
          customerName: cleanName,
          phone: cleanPhone,
          customerEmail: cleanEmail || undefined,
          address: cleanAddress,
          deliveryZone: zone,
          paymentMethod,
          bkashTrxId: cleanTrx || undefined,
          couponCode: cleanCoupon || undefined,
          discountAmount: couponDiscount,
          items: orderItemsPayload,
          subtotal,
          deliveryCharge: deliveryFee,
          total: grandTotal,
          status: 'new',
          note: cleanNote || undefined,
          createdAtText: new Date(createdAtIso).toLocaleDateString('bn-BD'),
        },
      });
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMsg(null);
      setBkashTrxId('');
      setOrderNote('');
      onClearCart();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'অর্ডার জমা দিতে সমস্যা হয়েছে। চাইলে নিচের WhatsApp বাটনে পাঠাতে পারেন।',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setInvoiceOpen(false);
    if (placedOrder) setPlacedOrder(null);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={handleClose}
    >
      <div
        className="modal-panel w-full max-w-md h-full bg-[var(--surface)] text-[var(--ink)] flex flex-col border-l border-[var(--line)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[var(--deep)] text-[#f1f5f2] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[var(--gold)]" />
            <h2 id="cart-drawer-title" className="font-display text-xl">
              {placedOrder ? 'অর্ডার সম্পন্ন হয়েছে' : `আমার বইয়ের ব্যাগ (${toBengaliDigits(totalCount)})`}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 text-[#d6e3dc] hover:text-[var(--gold)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {placedOrder ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-[#1f5a47] dark:text-[#8fd1b5] mx-auto" />
              <div>
                <h3 className="font-display text-2xl text-[var(--ink)] mb-1">
                  ধন্যবাদ! আপনার অর্ডার জমা হয়েছে
                </h3>
                <p className="text-sm text-[var(--muted)]">
                  শীঘ্রই আমাদের প্রতিনিধি আপনার নম্বরে যোগাযোগ করে অর্ডারটি নিশ্চিত করবেন।
                </p>
              </div>

              <div className="p-4 bg-[var(--surface-subtle)] border border-[var(--line)] text-left space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--muted)]">অর্ডার কোড:</span>
                  <span className="font-semibold tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                    {placedOrder.orderCode}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--muted)]">পেমেন্ট ধরন:</span>
                  <span>{PAYMENT_LABELS[placedOrder.paymentMethod]}</span>
                </div>
                {placedOrder.total > 0 && (
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--line)]">
                    <span className="font-medium">মোট প্রদেয়:</span>
                    <span className="font-semibold tabular-nums">{formatBDT(placedOrder.total)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--gold)] text-[#14231e] hover:brightness-95 rounded-[2px] font-semibold text-sm transition cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  অটো-ইনভয়েস / চালান দেখুন
                </button>

                {onOpenTracking && (
                  <button
                    type="button"
                    onClick={() => {
                      const code = placedOrder.orderCode;
                      setPlacedOrder(null);
                      onClose();
                      onOpenTracking(code);
                    }}
                    className="w-full py-2.5 px-4 bg-[var(--bg)] border border-[var(--gold)] text-[var(--ink)] hover:bg-[var(--gold)]/10 rounded-[2px] font-medium text-sm transition cursor-pointer"
                  >
                    অর্ডারের অবস্থা ট্র্যাক করুন
                  </button>
                )}

                <a
                  href={placedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] font-medium text-sm transition-colors"
                >
                  হোয়াটসঅ্যাপেও পাঠান
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText(placedOrder.summaryText)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'কপি হয়েছে' : 'বিবরণ কপি করুন'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="py-2 px-3 text-xs border border-[var(--line)] bg-[var(--bg)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                  >
                    বই দেখা চালিয়ে যান
                  </button>
                </div>
              </div>
            </div>
          ) : enriched.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-[var(--muted)]/50 mx-auto mb-3" />
              <p className="text-[var(--muted)] text-sm mb-4">আপনার ব্যাগে এখনো কোনো বই নেই।</p>
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer"
              >
                বই দেখুন
              </button>
            </div>
          ) : (
            <form id="direct-order-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {/* Free Delivery Progress Indicator */}
              {subtotal > 0 && (
                <div
                  className={`p-3 border rounded-[2px] text-xs space-y-2 ${
                    qualifiesFreeDelivery
                      ? 'border-[#2e7a5e]/45 bg-[#eef7f3] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                      : 'border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 shrink-0 text-[#1f5a47] dark:text-[#8fd1b5]" />
                    <span>
                      {qualifiesFreeDelivery
                        ? 'অভিনন্দন! আপনার অর্ডারে সারা দেশে ফ্রি হোম ডেলিভারি চালু হয়েছে।'
                        : `আর ${formatBDT(remainingForFreeDelivery)}-এর বই নিলে সারা দেশে ফ্রি হোম ডেলিভারি!`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[var(--line)]/60 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1f5a47] dark:bg-[#8fd1b5] transition-all duration-300"
                      style={{ width: `${freeDeliveryPct}%` }}
                    />
                  </div>
                </div>
              )}

              <ul className="divide-y divide-[var(--line)]">
                {enriched.map((entry) => (
                  <li key={`${entry.kind}-${entry.id}`} className="py-3.5 flex gap-3.5 items-start">
                    <div
                      className="w-12 aspect-[2/3] shrink-0 rounded-[2px] border border-[var(--gold)]/80 overflow-hidden flex items-center justify-center p-1 text-center text-[9px] leading-tight text-[#fdfaf2] font-display"
                      style={{ backgroundColor: entry.color }}
                    >
                      {entry.coverUrl ? (
                        <img
                          src={entry.coverUrl}
                          alt={entry.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : entry.kind === 'combo' ? (
                        <Package className="w-5 h-5 text-[var(--gold)]" />
                      ) : (
                        <span className="line-clamp-3">{entry.title}</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-base leading-snug truncate">{entry.title}</h3>
                      <p className="text-xs text-[var(--muted)] truncate mb-2">{entry.subtitle}</p>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[var(--line)] rounded-[2px]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.kind, entry.id, -1)}
                            aria-label="পরিমাণ কমান"
                            className="p-1.5 hover:bg-[var(--surface-subtle)] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-sm tabular-nums font-medium">
                            {toBengaliDigits(entry.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.kind, entry.id, 1)}
                            aria-label="পরিমাণ বাড়ান"
                            className="p-1.5 hover:bg-[var(--surface-subtle)] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          {entry.unitPrice ? (
                            <div className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                              {formatBDT(entry.unitPrice * entry.quantity)}
                              {entry.origPrice && entry.origPrice > entry.unitPrice && (
                                <span className="block text-[11px] font-normal text-[var(--muted)] line-through">
                                  {formatBDT(entry.origPrice * entry.quantity)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-[var(--muted)]">মূল্য আলোচনা সাপেক্ষে</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(entry.kind, entry.id)}
                      aria-label="সরিয়ে ফেলুন"
                      className="p-1 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] underline cursor-pointer"
                >
                  ব্যাগ খালি করুন
                </button>
              </div>

              {/* Promo Code / Coupon Box */}
              {subtotal > 0 && (
                <div className="border-t border-[var(--line)] pt-4 space-y-2">
                  <p className="text-xs font-medium text-[var(--muted)] inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[var(--gold-ink)]" />
                    প্রোমো কোড বা কুপন (যদি থাকে)
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="যেমন: BORNO10"
                      value={couponInput}
                      disabled={Boolean(appliedCoupon)}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-1.5 text-xs sm:text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] uppercase focus:border-[var(--gold)] focus:outline-none disabled:opacity-70"
                    />
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="px-3 py-1.5 text-xs border border-[#8a2323]/40 text-[#8a2323] dark:text-[#f2a3a3] hover:bg-[#8a2323]/10 rounded-[2px] cursor-pointer"
                      >
                        বাদ দিন
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={couponBusy || !couponInput.trim()}
                        onClick={handleApplyCoupon}
                        className="px-4 py-1.5 text-xs font-medium bg-[var(--deep)] text-white hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-50"
                      >
                        {couponBusy ? 'যাচাই…' : 'প্রয়োগ'}
                      </button>
                    )}
                  </div>
                  {appliedCoupon && subtotal < appliedCoupon.minSubtotal && (
                    <p className="text-[11px] text-[#8a2323] dark:text-[#f2a3a3]">
                      এই কুপনের জন্য অন্তত {formatBDT(appliedCoupon.minSubtotal)}-এর বই প্রয়োজন।
                    </p>
                  )}
                  {couponMsg && (
                    <p
                      className={`text-[11px] ${
                        couponMsg.type === 'ok'
                          ? 'text-[#1f5a47] dark:text-[#8fd1b5]'
                          : 'text-[#8a2323] dark:text-[#f2a3a3]'
                      }`}
                    >
                      {couponMsg.text}
                    </p>
                  )}
                </div>
              )}

              {/* Delivery Area */}
              <div className="border-t border-[var(--line)] pt-4 space-y-2.5">
                <p className="text-xs font-medium text-[var(--muted)]">ডেলিভারি এলাকা নির্বাচন করুন</p>
                <div className="space-y-2">
                  {(Object.keys(DELIVERY_ZONES) as DeliveryZone[]).map((key) => {
                    const opt = DELIVERY_ZONES[key];
                    const active = zone === key;
                    const isFreeByThreshold = qualifiesFreeDelivery && key !== 'pickup';
                    return (
                      <label
                        key={key}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-xs border rounded-[2px] cursor-pointer transition-colors ${
                          active
                            ? 'border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--ink)]'
                            : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <input
                            type="radio"
                            name="delivery-zone"
                            checked={active}
                            onChange={() => setZone(key)}
                            className="accent-[var(--deep)]"
                          />
                          <span>{opt.label}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--ink)]">
                          {isFreeByThreshold ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span className="line-through font-normal text-[var(--muted)]">
                                {formatBDT(opt.fee)}
                              </span>
                              <span className="text-[#1f5a47] dark:text-[#8fd1b5]">ফ্রি</span>
                            </span>
                          ) : (
                            formatBDT(opt.fee)
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method */}
              <div className="border-t border-[var(--line)] pt-4 space-y-2.5">
                <p className="text-xs font-medium text-[var(--muted)]">পেমেন্টের মাধ্যম</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2 px-2 text-xs border rounded-[2px] font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-[var(--gold)] bg-[var(--deep)] text-white'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    ক্যাশ অন ডেলিভারি
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bkash')}
                    className={`py-2 px-2 text-xs border rounded-[2px] font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'bkash'
                        ? 'border-[var(--gold)] bg-[#b82d63] text-white'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    বিকাশ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('nagad')}
                    className={`py-2 px-2 text-xs border rounded-[2px] font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'nagad'
                        ? 'border-[var(--gold)] bg-[#c94a1a] text-white'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    নগদ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 px-2 text-xs border rounded-[2px] font-medium cursor-pointer transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[var(--gold)] bg-[#1b4673] text-white'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]'
                    }`}
                  >
                    কার্ড / ব্যাংক
                  </button>
                </div>

                {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && (
                  <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--line)] text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[var(--muted)]">
                        {paymentMethod === 'nagad' ? 'নগদ' : 'বিকাশ'} নম্বর:{' '}
                        <strong className="text-[var(--ink)] tabular-nums">
                          {siteInfo.phone || '01330-950771'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyWallet((siteInfo.phone || '01330950771').replace(/[^\d]/g, ''))
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                      >
                        {copiedWallet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedWallet ? 'কপি হয়েছে' : 'নম্বর কপি'}
                      </button>
                    </div>
                    <p className="text-[11px] text-[var(--muted)]">
                      Send Money করে TrxID লিখুন, অথবা কনফার্মেশন কলে পাঠাতে পারবেন।
                    </p>
                    <input
                      type="text"
                      placeholder={`${paymentMethod === 'nagad' ? 'নগদ' : 'বিকাশ'} TrxID (ঐচ্ছিক)`}
                      value={bkashTrxId}
                      onChange={(e) => setBkashTrxId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--line)] text-xs space-y-2">
                    <p className="text-[var(--ink)] font-medium">কার্ড ও ব্যাংক পেমেন্ট নির্দেশনা</p>
                    <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                      অর্ডার কনফার্ম করার পর আমাদের প্রতিনিধি কল/WhatsApp-এ আপনার সাথে ব্যাংক বা অনলাইন কার্ড পেমেন্ট লিঙ্ক শেয়ার করবেন। ব্যাংক/কার্ড ট্রান্সফার করে থাকলে রেফারেন্স নম্বর নিচে দিতে পারেন।
                    </p>
                    <input
                      type="text"
                      placeholder="ব্যাংক / কার্ড রেফারেন্স নম্বর (ঐচ্ছিক)"
                      value={bkashTrxId}
                      onChange={(e) => setBkashTrxId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[var(--surface)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Order Info */}
              <div className="border-t border-[var(--line)] pt-4 space-y-2.5">
                <p className="text-xs font-medium text-[var(--muted)]">ডেলিভারি তথ্য</p>
                {errorMsg && (
                  <p className="text-xs text-[var(--accent)] bg-[var(--accent)]/10 px-3 py-2 border border-[var(--accent)]/30">
                    {errorMsg}
                  </p>
                )}
                <input
                  type="text"
                  required
                  placeholder="আপনার নাম *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="মোবাইল নম্বর *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="ইমেইল (অটো-ইনভয়েস ও আপডেটের জন্য, ঐচ্ছিক)"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="পূর্ণ ডেলিভারি ঠিকানা (জেলা/থানা/বাসা) *"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="বিশেষ মন্তব্য (ঐচ্ছিক)"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer Checkout Summary */}
        {!placedOrder && enriched.length > 0 && (
          <div className="border-t border-[var(--line)] bg-[var(--bg)] px-5 py-4 space-y-2.5 shrink-0">
            <div className="space-y-1 text-sm">
              {subtotal > 0 && (
                <>
                  <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                    <span>বইয়ের মোট মূল্য</span>
                    <span className="tabular-nums">
                      {formatBDT(subtotal)}
                      {hasUnpriced ? '+' : ''}
                    </span>
                  </div>
                  {couponDiscount > 0 && appliedCoupon && (
                    <div className="flex items-center justify-between text-xs text-[#1f5a47] dark:text-[#8fd1b5]">
                      <span>প্রোমো ছাড় ({appliedCoupon.code})</span>
                      <span className="tabular-nums font-medium">-{formatBDT(couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                    <span>ডেলিভারি চার্জ ({DELIVERY_ZONES[zone].label})</span>
                    <span className="tabular-nums">
                      {deliveryFee === 0 && zone !== 'pickup' ? 'ফ্রি' : formatBDT(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[var(--line)]">
                    <span className="font-medium">সর্বমোট প্রদেয়</span>
                    <span className="font-semibold text-base tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                      {formatBDT(grandTotal)}
                      {hasUnpriced ? '+' : ''}
                    </span>
                  </div>
                </>
              )}
              {totalSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-[#1f5a47] dark:text-[#8fd1b5]">
                  <span>মোট সাশ্রয়</span>
                  <span className="tabular-nums font-medium">{formatBDT(totalSavings)}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              form="direct-order-form"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[var(--gold)] text-[#14231e] hover:brightness-95 border border-[var(--gold)] rounded-[2px] font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'অর্ডার জমা হচ্ছে…' : 'অর্ডার কনফার্ম করুন'}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--deep)] rounded-[2px] font-medium text-xs transition-colors"
            >
              অথবা হোয়াটসঅ্যাপে পাঠান
            </a>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(orderSummaryText)}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'কপি হয়েছে' : 'অর্ডার কপি করুন'}
              </button>

              <a
                href={`tel:${phoneDigits}`}
                className="inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--gold)] rounded-[2px]"
              >
                <Phone className="w-3.5 h-3.5" />
                কল করুন
              </a>
            </div>
            {onOpenPolicy && (
              <p className="text-[11px] text-center text-[var(--muted)] pt-0.5">
                অর্ডার কনফার্ম করলে{' '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy('return')}
                  className="underline hover:text-[var(--gold-ink)] cursor-pointer"
                >
                  রিটার্ন ও ডেলিভারি শর্তাবলী
                </button>{' '}
                প্রযোজ্য হবে।
              </p>
            )}
          </div>
        )}
      </div>

      <InvoiceModal
        invoice={invoiceOpen && placedOrder ? placedOrder.invoice : null}
        siteContent={siteContent}
        siteInfo={siteInfo}
        onClose={() => setInvoiceOpen(false)}
      />
    </div>
  );
}
