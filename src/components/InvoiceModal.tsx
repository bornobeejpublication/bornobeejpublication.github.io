import { useState, useEffect } from 'react';
import { Download, FileImage, Printer, X } from 'lucide-react';
import type {
  DeliveryZone,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  SiteContent,
  SiteInfo,
} from '../types';
import { formatBDT, toBengaliDigits } from '../lib/price';
import { downloadInvoiceImage } from '../lib/invoiceCanvas';

export interface InvoiceData {
  orderCode: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  address: string;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  bkashTrxId?: string;
  couponCode?: string;
  discountAmount?: number;
  courierName?: string;
  courierTrackingCode?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  status?: OrderStatus;
  note?: string;
  createdAtText?: string;
}

interface InvoiceModalProps {
  invoice: InvoiceData | null;
  siteContent?: SiteContent;
  siteInfo?: SiteInfo;
  onClose: () => void;
}

const DELIVERY_ZONE_LABELS: Record<DeliveryZone, string> = {
  dhaka: 'ঢাকার ভেতরে',
  outside: 'ঢাকার বাইরে / সারা দেশ',
  pickup: 'সরাসরি সংগ্রহ',
};

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  card: 'কার্ড / ব্যাংক',
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'নতুন',
  confirmed: 'কনফার্মড',
  shipped: 'পাঠানো হয়েছে',
  done: 'সম্পন্ন',
  cancelled: 'বাতিল',
};

export function InvoiceModal({
  invoice,
  siteContent,
  siteInfo,
  onClose,
}: InvoiceModalProps) {
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!invoice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [invoice, onClose]);

  useEffect(() => {
    setDownloadSuccess(false);
    setDownloadError(null);
  }, [invoice]);

  if (!invoice) return null;

  const brandName = siteContent?.brand.brandName || 'বর্ণবীজ প্রকাশনী';
  const brandAddress = siteInfo?.address || '';
  const brandPhone = siteInfo?.phone || '';

  const handleDownloadTextReceipt = () => {
    const lines = [
      brandName,
      'অর্ডার চালান ও ডেলিভারি রশিদ',
      '==============================',
      `অর্ডার কোড: ${invoice.orderCode}`,
      invoice.createdAtText ? `তারিখ: ${invoice.createdAtText}` : '',
      `গ্রাহক: ${invoice.customerName}`,
      `মোবাইল: ${invoice.phone}`,
      invoice.customerEmail ? `ইমেইল: ${invoice.customerEmail}` : '',
      `ঠিকানা: ${invoice.address}`,
      `এলাকা: ${DELIVERY_ZONE_LABELS[invoice.deliveryZone] ?? invoice.deliveryZone}`,
      `পেমেন্ট: ${PAYMENT_LABELS[invoice.paymentMethod] ?? 'ক্যাশ অন ডেলিভারি'}${
        invoice.bkashTrxId ? ` (${invoice.bkashTrxId})` : ''
      }`,
      invoice.courierTrackingCode
        ? `কুরিয়ার: ${invoice.courierName || 'Steadfast Courier'} — ${invoice.courierTrackingCode}`
        : '',
      '',
      'বই / আইটেম তালিকা:',
      ...invoice.items.map(
        (it, idx) =>
          `${idx + 1}. ${it.title} × ${it.qty} = ${
            it.unitPrice > 0 ? formatBDT(it.unitPrice * it.qty) : '—'
          }`,
      ),
      '------------------------------',
      `বইয়ের মোট: ${formatBDT(invoice.subtotal)}`,
      (invoice.discountAmount ?? 0) > 0
        ? `প্রোমো ছাড় (${invoice.couponCode || 'কুপন'}): -${formatBDT(invoice.discountAmount ?? 0)}`
        : '',
      `ডেলিভারি চার্জ: ${invoice.deliveryCharge === 0 ? 'ফ্রি' : formatBDT(invoice.deliveryCharge)}`,
      `সর্বমোট প্রদেয়: ${formatBDT(invoice.total)}`,
      invoice.note ? `মন্তব্য: ${invoice.note}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([`\uFEFF${lines}`], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${invoice.orderCode}.txt`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 250);
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    setDownloadSuccess(false);
    setDownloadError(null);
    try {
      const ok = await downloadInvoiceImage(invoice, brandName, brandPhone, brandAddress);
      if (ok) {
        setDownloadSuccess(true);
        setTimeout(() => setDownloadSuccess(false), 3000);
        return;
      }

      // Fallback: html2canvas with Blob URL
      const el = document.getElementById('printable-invoice');
      if (el) {
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(el, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
        });
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png'),
        );
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `invoice-${invoice.orderCode}.png`;
          document.body.appendChild(link);
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }, 250);
          setDownloadSuccess(true);
          setTimeout(() => setDownloadSuccess(false), 3000);
          return;
        }
      }
      setDownloadError('ডাউনলোড করা যায়নি। দয়া করে "রশিদ ডাউনলোড" বা "প্রিন্ট / PDF সেভ" ব্যবহার করুন।');
    } catch (err) {
      console.error('PNG download error:', err);
      setDownloadError('ডাউনলোড করা যায়নি। দয়া করে "রশিদ ডাউনলোড" বা "প্রিন্ট / PDF সেভ" ব্যবহার করুন।');
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/70 print-invoice-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-title"
      onClick={onClose}
    >
      <div
        id="printable-invoice"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white text-[#14231e] border border-[#cfd9d3] border-t-4 border-t-[#0f3b30] p-6 sm:p-7 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#cfd9d3]">
          <div>
            <h3 id="invoice-title" className="font-display text-2xl text-[#0f3b30]">
              {brandName}
            </h3>
            <p className="text-xs text-[#40524b]">অর্ডার চালান ও ডেলিভারি রশিদ</p>
            {(brandPhone || brandAddress) && (
              <p className="text-[11px] text-[#556860] mt-1">
                {brandPhone ? `ফোন: ${brandPhone}` : ''}
                {brandPhone && brandAddress ? ' · ' : ''}
                {brandAddress}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-[#40524b]">অর্ডার কোড</p>
            <p className="font-semibold text-sm tabular-nums text-[#0f3b30]">
              {invoice.orderCode}
            </p>
            {invoice.createdAtText && (
              <p className="text-[11px] text-[#556860] mt-0.5 tabular-nums">
                {invoice.createdAtText}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-b border-[#cfd9d3] pb-4">
          <div className="space-y-1">
            <p className="font-semibold text-[#0f3b30]">গ্রাহকের তথ্য</p>
            <p className="font-medium text-sm">{invoice.customerName}</p>
            <p className="tabular-nums">মোবাইল: {invoice.phone}</p>
            {invoice.customerEmail && <p className="break-all">ইমেইল: {invoice.customerEmail}</p>}
            <p>ঠিকানা: {invoice.address}</p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="font-semibold text-[#0f3b30]">ডেলিভারি ও পেমেন্ট</p>
            <p>এলাকা: {DELIVERY_ZONE_LABELS[invoice.deliveryZone]}</p>
            <p>পেমেন্ট: {PAYMENT_LABELS[invoice.paymentMethod] ?? 'ক্যাশ অন ডেলিভারি'}</p>
            {invoice.bkashTrxId && <p className="tabular-nums">TrxID: {invoice.bkashTrxId}</p>}
            {invoice.status && (
              <p>অবস্থা: {STATUS_LABELS[invoice.status] ?? invoice.status}</p>
            )}
            {invoice.courierTrackingCode && (
              <p className="tabular-nums">
                {invoice.courierName || 'Steadfast'}: {invoice.courierTrackingCode}
              </p>
            )}
          </div>
        </div>

        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#cfd9d3] text-left text-[#40524b]">
              <th className="py-1.5 font-medium">বই / প্যাকেজ</th>
              <th className="py-1.5 font-medium text-center">পরিমাণ</th>
              <th className="py-1.5 font-medium text-right">মূল্য</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf1ed]">
            {invoice.items.map((item, idx) => (
              <tr key={`${item.id}-${idx}`}>
                <td className="py-2 pr-2">{item.title}</td>
                <td className="py-2 text-center tabular-nums">{toBengaliDigits(item.qty)}</td>
                <td className="py-2 text-right tabular-nums">
                  {item.unitPrice > 0 ? formatBDT(item.unitPrice * item.qty) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-[#cfd9d3] pt-3 space-y-1 text-xs">
          <div className="flex justify-between text-[#40524b]">
            <span>বইয়ের মোট</span>
            <span className="tabular-nums">{formatBDT(invoice.subtotal)}</span>
          </div>
          {(invoice.discountAmount ?? 0) > 0 && (
            <div className="flex justify-between text-[#144734]">
              <span>প্রোমো ছাড় ({invoice.couponCode || 'কুপন'})</span>
              <span className="tabular-nums">-{formatBDT(invoice.discountAmount ?? 0)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#40524b]">
            <span>ডেলিভারি চার্জ</span>
            <span className="tabular-nums">
              {invoice.deliveryCharge === 0 ? 'ফ্রি' : formatBDT(invoice.deliveryCharge)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-[#0f3b30] pt-1.5 border-t border-[#cfd9d3]">
            <span>সর্বমোট প্রদেয়</span>
            <span className="tabular-nums">{formatBDT(invoice.total)}</span>
          </div>
        </div>

        {invoice.note && (
          <p className="text-xs text-[#40524b] bg-[#f5f7f4] p-2.5 border border-[#cfd9d3]">
            গ্রাহকের মন্তব্য: {invoice.note}
          </p>
        )}

        {downloadError && (
          <p className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] p-2.5 rounded-[2px] print-hidden-controls">
            {downloadError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 print-hidden-controls">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#cfd9d3] text-[#14231e] rounded-[2px] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            বন্ধ করুন
          </button>
          <button
            type="button"
            onClick={handleDownloadTextReceipt}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[#cfd9d3] text-[#0f3b30] hover:bg-[#f5f7f4] rounded-[2px] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            রশিদ ডাউনলোড
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloadingPng}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs border rounded-[2px] cursor-pointer disabled:opacity-50 transition-colors ${
              downloadSuccess
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-[#cfd9d3] text-[#0f3b30] hover:bg-[#f5f7f4]'
            }`}
          >
            <FileImage className={`w-3.5 h-3.5 ${downloadSuccess ? 'text-white' : 'text-[#0f3b30]'}`} />
            {downloadingPng ? 'তৈরি হচ্ছে...' : downloadSuccess ? 'ডাউনলোড সম্পন্ন!' : 'PNG ডাউনলোড'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0f3b30] text-white rounded-[2px] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#d9a93a]" />
            প্রিন্ট / PDF সেভ
          </button>
        </div>
      </div>
    </div>
  );
}
