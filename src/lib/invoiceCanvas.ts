import type { InvoiceData } from '../components/InvoiceModal';
import { formatBDT, toBengaliDigits } from './price';

const DELIVERY_ZONE_LABELS: Record<string, string> = {
  dhaka: 'ঢাকার ভেতরে',
  outside: 'ঢাকার বাইরে / সারা দেশ',
  pickup: 'সরাসরি সংগ্রহ',
  inside_dhaka: 'ঢাকার ভেতরে',
  outside_dhaka: 'ঢাকার বাইরে / সারা দেশ',
};

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'ক্যাশ অন ডেলিভারি',
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  card: 'কার্ড / ব্যাংক',
};

const STATUS_LABELS: Record<string, string> = {
  new: 'নতুন',
  confirmed: 'কনফার্মড',
  shipped: 'পাঠানো হয়েছে',
  done: 'সম্পন্ন',
  cancelled: 'বাতিল',
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(current);
  if (lines.length === maxLines) {
    const consumed = lines.join(' ').split(/\s+/).length;
    if (consumed < words.length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
    }
  }
  return lines;
}

/**
 * Renders a crisp, high-resolution invoice PNG directly on an HTML5 Canvas
 * and triggers a Blob download that works cleanly in desktop, mobile, and iframes.
 */
export async function downloadInvoiceImage(
  invoice: InvoiceData,
  brandName: string,
  brandPhone?: string,
  brandAddress?: string,
): Promise<boolean> {
  try {
    // Ensure Bengali webfonts are loaded if available
    if (typeof document !== 'undefined' && 'fonts' in document) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }

    const width = 800;
    const itemRowHeight = 38;
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const headerHeight = 135;
    const customerInfoHeight = 128;
    const tableHeaderHeight = 36;
    const itemsHeight = Math.max(1, items.length) * itemRowHeight;
    const discountRow = (invoice.discountAmount ?? 0) > 0 ? 24 : 0;
    const noteHeight = invoice.note ? 44 : 0;
    const summaryHeight = 130 + discountRow + noteHeight;
    const footerHeight = 76;
    const height =
      headerHeight +
      customerInfoHeight +
      tableHeaderHeight +
      itemsHeight +
      summaryHeight +
      footerHeight;

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.scale(scale, scale);

    const fontFamily = '"Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif';
    const displayFont = '"Noto Serif Bengali", "Noto Sans Bengali", Georgia, serif';

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Top brand accent bar
    ctx.fillStyle = '#003B8E';
    ctx.fillRect(0, 0, width, 8);

    // Header
    ctx.fillStyle = '#003B8E';
    ctx.font = `bold 26px ${displayFont}`;
    ctx.fillText(brandName || 'বর্ণবীজ প্রকাশনী', 40, 48);

    ctx.fillStyle = '#4B5563';
    ctx.font = `14px ${fontFamily}`;
    ctx.fillText('অর্ডার চালান ও ডেলিভারি রশিদ', 40, 74);

    if (brandPhone || brandAddress) {
      ctx.fillStyle = '#6B7280';
      ctx.font = `12px ${fontFamily}`;
      const contactText = [
        brandPhone ? `ফোন: ${brandPhone}` : '',
        brandAddress ? brandAddress : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      ctx.fillText(contactText, 40, 96);
    }

    // Order code & date (right)
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6B7280';
    ctx.font = `12px ${fontFamily}`;
    ctx.fillText('অর্ডার কোড', width - 40, 44);

    ctx.fillStyle = '#003B8E';
    ctx.font = `bold 18px monospace, ${fontFamily}`;
    ctx.fillText(invoice.orderCode || '—', width - 40, 68);

    if (invoice.createdAtText) {
      ctx.fillStyle = '#6B7280';
      ctx.font = `12px ${fontFamily}`;
      ctx.fillText(invoice.createdAtText, width - 40, 90);
    }
    ctx.textAlign = 'left';

    // Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 114);
    ctx.lineTo(width - 40, 114);
    ctx.stroke();

    // Customer & Delivery Info box
    let y = 132;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(40, y, width - 80, 104);
    ctx.strokeStyle = '#E2E8F0';
    ctx.strokeRect(40, y, width - 80, 104);

    // Left column
    ctx.fillStyle = '#003B8E';
    ctx.font = `bold 13px ${fontFamily}`;
    ctx.fillText('গ্রাহকের তথ্য', 56, y + 24);

    ctx.fillStyle = '#111827';
    ctx.font = `bold 14px ${fontFamily}`;
    ctx.fillText(invoice.customerName || '—', 56, y + 45);

    ctx.fillStyle = '#4B5563';
    ctx.font = `12px ${fontFamily}`;
    ctx.fillText(
      `মোবাইল: ${invoice.phone || '—'}${invoice.customerEmail ? ` · ${invoice.customerEmail}` : ''}`,
      56,
      y + 64,
    );
    const addrLines = wrapText(ctx, `ঠিকানা: ${invoice.address || '—'}`, 320, 2);
    addrLines.forEach((line, i) => {
      ctx.fillText(line, 56, y + 82 + i * 16);
    });

    // Right column
    const rightColX = width / 2 + 24;
    ctx.fillStyle = '#003B8E';
    ctx.font = `bold 13px ${fontFamily}`;
    ctx.fillText('ডেলিভারি ও পেমেন্ট', rightColX, y + 24);

    ctx.fillStyle = '#4B5563';
    ctx.font = `12px ${fontFamily}`;
    ctx.fillText(
      `এলাকা: ${DELIVERY_ZONE_LABELS[invoice.deliveryZone] || invoice.deliveryZone || '—'}`,
      rightColX,
      y + 45,
    );
    ctx.fillText(
      `পেমেন্ট: ${PAYMENT_LABELS[invoice.paymentMethod] || 'ক্যাশ অন ডেলিভারি'}${
        invoice.bkashTrxId ? ` (${invoice.bkashTrxId})` : ''
      }`,
      rightColX,
      y + 64,
    );
    const metaLine = [
      invoice.status ? `অবস্থা: ${STATUS_LABELS[invoice.status] || invoice.status}` : '',
      invoice.courierTrackingCode
        ? `${invoice.courierName || 'Steadfast'}: ${invoice.courierTrackingCode}`
        : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (metaLine) {
      ctx.fillText(metaLine, rightColX, y + 82);
    }

    // Items Table Header
    y += 124;
    ctx.fillStyle = '#003B8E';
    ctx.fillRect(40, y, width - 80, tableHeaderHeight);

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${fontFamily}`;
    ctx.fillText('নং', 54, y + 22);
    ctx.fillText('বই / প্যাকেজের নাম', 92, y + 22);
    ctx.textAlign = 'center';
    ctx.fillText('পরিমাণ', 525, y + 22);
    ctx.textAlign = 'right';
    ctx.fillText('একক মূল্য', 635, y + 22);
    ctx.fillText('মোট মূল্য', width - 56, y + 22);
    ctx.textAlign = 'left';

    y += tableHeaderHeight;

    // Items rows
    if (items.length === 0) {
      ctx.fillStyle = '#6B7280';
      ctx.font = `13px ${fontFamily}`;
      ctx.fillText('কোনো আইটেম নেই', 92, y + 24);
      y += itemRowHeight;
    } else {
      items.forEach((item, index) => {
        ctx.fillStyle = index % 2 === 0 ? '#ffffff' : '#F8FAFC';
        ctx.fillRect(40, y, width - 80, itemRowHeight);

        ctx.strokeStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.moveTo(40, y + itemRowHeight);
        ctx.lineTo(width - 40, y + itemRowHeight);
        ctx.stroke();

        ctx.fillStyle = '#6B7280';
        ctx.font = `12px ${fontFamily}`;
        ctx.fillText(`${toBengaliDigits(index + 1)}.`, 54, y + 23);

        ctx.fillStyle = '#111827';
        ctx.font = `13px ${fontFamily}`;
        const title = item.title || '—';
        const truncatedTitle = title.length > 44 ? `${title.slice(0, 42)}…` : title;
        ctx.fillText(truncatedTitle, 92, y + 23);

        const qty = Number(item.qty) || 1;
        const unitPrice = Number(item.unitPrice) || 0;

        ctx.textAlign = 'center';
        ctx.fillStyle = '#4B5563';
        ctx.fillText(`${toBengaliDigits(qty)}টি`, 525, y + 23);

        ctx.textAlign = 'right';
        ctx.fillText(unitPrice > 0 ? formatBDT(unitPrice) : '—', 635, y + 23);

        ctx.fillStyle = '#111827';
        ctx.font = `bold 13px ${fontFamily}`;
        ctx.fillText(unitPrice > 0 ? formatBDT(unitPrice * qty) : '—', width - 56, y + 23);
        ctx.textAlign = 'left';

        y += itemRowHeight;
      });
    }

    // Summary rows
    y += 26;
    const summaryRightX = width - 56;
    const summaryLabelX = width - 250;

    ctx.font = `13px ${fontFamily}`;
    ctx.fillStyle = '#4B5563';
    ctx.fillText('বইয়ের মোট:', summaryLabelX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.fillText(formatBDT(invoice.subtotal || 0), summaryRightX, y);
    ctx.textAlign = 'left';

    if ((invoice.discountAmount ?? 0) > 0) {
      y += 24;
      ctx.fillStyle = '#15803D';
      ctx.fillText(`প্রোমো ছাড় (${invoice.couponCode || 'কুপন'}):`, summaryLabelX, y);
      ctx.textAlign = 'right';
      ctx.fillText(`-${formatBDT(invoice.discountAmount ?? 0)}`, summaryRightX, y);
      ctx.textAlign = 'left';
    }

    y += 24;
    ctx.fillStyle = '#4B5563';
    ctx.fillText('ডেলিভারি চার্জ:', summaryLabelX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.fillText(
      (invoice.deliveryCharge ?? 0) === 0 ? 'ফ্রি' : formatBDT(invoice.deliveryCharge),
      summaryRightX,
      y,
    );
    ctx.textAlign = 'left';

    y += 14;
    ctx.strokeStyle = '#003B8E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(summaryLabelX - 16, y);
    ctx.lineTo(width - 40, y);
    ctx.stroke();

    y += 26;
    ctx.font = `bold 16px ${fontFamily}`;
    ctx.fillStyle = '#003B8E';
    ctx.fillText('সর্বমোট প্রদেয়:', summaryLabelX, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatBDT(invoice.total || 0), summaryRightX, y);
    ctx.textAlign = 'left';

    if (invoice.note) {
      y += 22;
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(40, y, width - 80, 32);
      ctx.fillStyle = '#334155';
      ctx.font = `12px ${fontFamily}`;
      ctx.fillText(`মন্তব্য: ${invoice.note.slice(0, 75)}`, 54, y + 20);
      y += 32;
    }

    // Footer
    y += 26;
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(40, y, width - 80, 50);

    ctx.fillStyle = '#1E293B';
    ctx.font = `bold 12px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${brandName || 'বর্ণবীজ প্রকাশনী'}-এর সাথে থাকার জন্য ধন্যবাদ!`, width / 2, y + 21);
    ctx.fillStyle = '#64748B';
    ctx.font = `11px ${fontFamily}`;
    ctx.fillText('যেকোনো তথ্যের জন্য আমাদের সাথে যোগাযোগ করুন।', width / 2, y + 38);

    // Export via Blob URL
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(false);
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoice.orderCode || 'order'}.png`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          resolve(true);
        }, 250);
      }, 'image/png');
    });
  } catch (err) {
    console.error('Direct canvas invoice generation error:', err);
    return false;
  }
}
