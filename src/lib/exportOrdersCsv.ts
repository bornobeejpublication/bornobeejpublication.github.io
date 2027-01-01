import type { DeliveryZone, Order, OrderStatus, PaymentMethod } from '../types';

const STATUS_EXPORT_LABELS: Record<OrderStatus, string> = {
  new: 'নতুন',
  confirmed: 'কনফার্মড',
  shipped: 'পাঠানো হয়েছে',
  done: 'সম্পন্ন',
  cancelled: 'বাতিল',
};

const ZONE_EXPORT_LABELS: Record<DeliveryZone, string> = {
  dhaka: 'ঢাকার ভেতরে',
  outside: 'ঢাকার বাইরে / সারা দেশ',
  pickup: 'সরাসরি সংগ্রহ',
};

const PAYMENT_EXPORT_LABELS: Record<PaymentMethod, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  card: 'কার্ড / ব্যাংক',
};

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, csvRows: string[]): void {
  const csvContent = `\uFEFF${csvRows.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportOrdersToCsv(orders: Order[]): void {
  const headers = [
    'অর্ডার কোড',
    'অবস্থা',
    'গ্রাহকের নাম',
    'মোবাইল নম্বর',
    'ইমেইল',
    'ঠিকানা',
    'ডেলিভারি এলাকা',
    'পেমেন্ট মাধ্যম',
    'TrxID',
    'কুরিয়ার',
    'কুরিয়ার ট্র্যাকিং কোড',
    'প্রোমো কোড',
    'ছাড় (৳)',
    'বইয়ের মূল্য (৳)',
    'ডেলিভারি চার্জ (৳)',
    'মোট প্রদেয় (৳)',
    'বইসমূহ',
    'মন্তব্য',
  ];

  const rows = orders.map((o) => {
    const itemsText = o.items.map((it) => `${it.title} x${it.qty}`).join(' | ');
    return [
      o.orderCode,
      STATUS_EXPORT_LABELS[o.status] ?? o.status,
      o.customerName,
      o.phone,
      o.customerEmail ?? '',
      o.address,
      ZONE_EXPORT_LABELS[o.deliveryZone] ?? o.deliveryZone,
      PAYMENT_EXPORT_LABELS[o.paymentMethod] ?? o.paymentMethod,
      o.bkashTrxId ?? '',
      o.courierName ?? '',
      o.courierTrackingCode ?? '',
      o.couponCode ?? '',
      o.discountAmount ?? 0,
      o.subtotal,
      o.deliveryCharge,
      o.total,
      itemsText,
      o.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const today = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`bornobeej-orders-${today}.csv`, [
    headers.map(escapeCsvCell).join(','),
    ...rows,
  ]);
}

export function exportSteadfastBulkCsv(orders: Order[]): void {
  const headers = ['Invoice', 'Name', 'Address', 'Phone', 'Amount', 'Note'];

  const rows = orders
    .filter((o) => o.status !== 'cancelled' && o.deliveryZone !== 'pickup')
    .map((o) => {
      const itemsSummary = o.items.map((it) => `${it.title} x${it.qty}`).join(', ');
      const noteText = [itemsSummary, o.note].filter(Boolean).join(' | ');
      const codAmount = o.paymentMethod === 'cod' ? o.total : 0;
      return [o.orderCode, o.customerName, o.address, o.phone, codAmount, noteText]
        .map(escapeCsvCell)
        .join(',');
    });

  const today = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`steadfast-bulk-${today}.csv`, [
    headers.map(escapeCsvCell).join(','),
    ...rows,
  ]);
}
