import { useEffect, useState } from 'react';
import {
  Bookmark,
  FileText,
  Heart,
  LogOut,
  Moon,
  PackageSearch,
  Settings2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AccessRoleType,
  Book,
  Bookmark as BookmarkRecord,
  Order,
  OrderStatus,
  SiteContent,
  SiteInfo,
} from '../types';
import { formatBDT, toBengaliDigits } from '../lib/price';
import { type InvoiceData, InvoiceModal } from './InvoiceModal';
import { loadRecentLocalOrders, type RecentLocalOrder } from './OrderTrackingModal';

const ORDER_STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'নতুন', cls: 'bg-[#eef4fc] text-[#1c4b8f] dark:bg-[#142a42] dark:text-[#93b9f5]' },
  confirmed: { label: 'নিশ্চিত', cls: 'bg-[#fef6e4] text-[#9a6300] dark:bg-[#3a2b10] dark:text-[#f5c76b]' },
  shipped: { label: 'পাঠানো হয়েছে', cls: 'bg-[#eaf5f6] text-[#135c64] dark:bg-[#143034] dark:text-[#8fd3da]' },
  done: { label: 'ডেলিভার্ড', cls: 'bg-[#edf7ee] text-[#1d6327] dark:bg-[#14301a] dark:text-[#90d89a]' },
  cancelled: { label: 'বাতিল', cls: 'bg-[#fdf2f2] text-[#8a2323] dark:bg-[#3a1a1a] dark:text-[#f2a3a3]' },
};

function formatOrderDate(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return new Date(value).toLocaleDateString('bn-BD');
  const ts = value as { toDate?: () => Date };
  if (typeof ts.toDate === 'function') return ts.toDate().toLocaleDateString('bn-BD');
  return '';
}

interface AccountModalProps {
  open: boolean;
  user: User | null;
  role: AccessRoleType | null;
  content: SiteContent;
  siteInfo?: SiteInfo;
  books?: Book[];
  wishlistIds?: string[];
  isPrimaryAdmin: boolean;
  signingIn: boolean;
  authError: string | null;
  bookmarks: BookmarkRecord[];
  cloudOrders?: Order[];
  darkMode: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onLogOut: () => void;
  onOpenAdmin: () => void;
  onToggleTheme: () => void;
  onSelectBookmark: (bookId: string) => void;
  onRemoveBookmark: (bookId: string) => void;
  onToggleWishlist?: (bookId: string) => void;
  onOpenTracking?: (orderCode: string) => void;
}

export function AccountModal({
  open,
  user,
  role,
  content,
  siteInfo,
  books = [],
  wishlistIds = [],
  isPrimaryAdmin,
  signingIn,
  authError,
  bookmarks,
  cloudOrders = [],
  darkMode,
  onClose,
  onSignIn,
  onLogOut,
  onOpenAdmin,
  onToggleTheme,
  onSelectBookmark,
  onRemoveBookmark,
  onToggleWishlist,
  onOpenTracking,
}: AccountModalProps) {
  const [recentOrders, setRecentOrders] = useState<RecentLocalOrder[]>([]);
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);

  useEffect(() => {
    if (!open) return;
    setRecentOrders(loadRecentLocalOrders());
    setInvoiceData(null);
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

  const isStaffUser = role === 'admin' || role === 'moderator';
  const ui = content.ui;
  const initial = (user?.displayName || user?.email || 'অ')[0].toUpperCase();
  const roleLabel = isPrimaryAdmin
    ? ui.primaryAdminLabel
    : role === 'admin'
      ? ui.adminRoleLabel
      : role === 'moderator'
        ? ui.moderatorRoleLabel
        : 'পাঠক অ্যাকাউন্ট (অর্ডার ও পছন্দ সংরক্ষিত)';
  const displayError =
    authError && authError.includes('প্রবেশাধিকার নেই')
      ? ui.unauthorizedMessage
      : authError;

  const wishlistBooks = wishlistIds
    .map((id) => books.find((b) => b.id === id))
    .filter((b): b is Book => Boolean(b));

  const cloudCodes = new Set(cloudOrders.map((o) => o.orderCode));
  const mergedOrders: Array<
    | { kind: 'cloud'; order: Order }
    | { kind: 'local'; order: RecentLocalOrder }
  > = [
    ...cloudOrders.map((order) => ({ kind: 'cloud' as const, order })),
    ...recentOrders
      .filter((entry) => !cloudCodes.has(entry.orderCode))
      .map((order) => ({ kind: 'local' as const, order })),
  ];

  const openCloudInvoice = (order: Order) => {
    setInvoiceData({
      orderCode: order.orderCode,
      customerName: order.customerName,
      phone: order.phone,
      customerEmail: order.customerEmail,
      address: order.address,
      deliveryZone: order.deliveryZone,
      paymentMethod: order.paymentMethod,
      bkashTrxId: order.bkashTrxId,
      couponCode: order.couponCode,
      discountAmount: order.discountAmount,
      items: order.items,
      subtotal: order.subtotal,
      deliveryCharge: order.deliveryCharge,
      total: order.total,
      note: order.note,
      status: order.status,
      courierName: order.courierName,
      courierTrackingCode: order.courierTrackingCode,
      createdAtText: formatOrderDate(order.createdAt),
    });
  };

  const openOrderInvoice = (entry: RecentLocalOrder) => {
    if (!entry.items || entry.items.length === 0) return;
    setInvoiceData({
      orderCode: entry.orderCode,
      customerName: entry.customerName || 'গ্রাহক',
      phone: entry.phone || '',
      customerEmail: entry.customerEmail,
      address: entry.address || '',
      deliveryZone: entry.deliveryZone || 'outside',
      paymentMethod: entry.paymentMethod || 'cod',
      bkashTrxId: entry.bkashTrxId,
      couponCode: entry.couponCode,
      discountAmount: entry.discountAmount,
      items: entry.items,
      subtotal: entry.subtotal ?? entry.total ?? 0,
      deliveryCharge: entry.deliveryCharge ?? 0,
      total: entry.total ?? 0,
      note: entry.note,
      createdAtText: new Date(entry.createdAt).toLocaleDateString('bn-BD'),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={onClose}
    >
      <div
        className="modal-panel relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 sm:p-7 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={content.books.closeLabel}
          className="absolute top-4 right-4 p-2 text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!user ? (
          <div>
            <div className="w-20 h-20 mx-auto mb-3 p-2 bg-white border border-[var(--line)] rounded-[2px] flex items-center justify-center">
              <img
                src={content.brand.logoUrl}
                alt={content.brand.brandName}
                className="w-full h-full object-contain"
              />
            </div>
            <h2 id="account-modal-title" className="font-display text-2xl mb-1.5 text-center">
              আমার অ্যাকাউন্ট ও পছন্দ
            </h2>
            <p className="text-[var(--muted)] text-xs leading-relaxed mb-4 text-center">
              Google দিয়ে লগইন করলে ব্রাউজারের ক্যাশ, কুকি বা হিস্ট্রি মুছে গেলেও আপনার পছন্দের তালিকা,
              সংরক্ষিত বই ও অর্ডার হিস্ট্রি নিরাপদে সংরক্ষিত থাকবে এবং যেকোনো সময় অর্ডার ট্র্যাক করতে পারবেন।
            </p>

            {displayError && (
              <p
                role="alert"
                className="text-sm text-[#8a2323] dark:text-[#f2a3a3] bg-[#fdf2f2] dark:bg-[#3a1a1a] border border-[#ebcaca] dark:border-[#632b2b] px-4 py-3 mb-4 leading-relaxed"
              >
                {displayError}
              </p>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={onSignIn}
              className="w-full py-2.5 px-5 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] rounded-[2px] border border-[var(--gold)] transition-colors cursor-pointer disabled:opacity-60 font-medium text-sm"
            >
              {signingIn ? ui.verifyingLoginLabel : ui.googleLoginButton}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4 pb-4 border-b border-[var(--line)] pr-8">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'ব্যবহারকারী'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full object-cover border border-[var(--line)] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[var(--deep)] text-[var(--gold)] grid place-items-center font-display text-xl shrink-0">
                  {initial}
                </div>
              )}
              <div className="min-w-0">
                <h2 id="account-modal-title" className="font-display text-xl truncate">
                  {user.displayName || roleLabel}
                </h2>
                <p className="text-xs text-[var(--muted)] truncate">{user.email}</p>
                <p className="text-xs text-[var(--gold-ink)] mt-0.5">{roleLabel}</p>
              </div>
            </div>

            {isStaffUser && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--gold)] text-[#14231e] font-medium rounded-[2px] hover:brightness-95 transition cursor-pointer"
              >
                <Settings2 className="w-4 h-4" />
                {role === 'admin' ? ui.adminPanelButton : ui.moderatorPanelButton}
              </button>
            )}
          </div>
        )}

        {/* Reader Wishlist */}
        <div className="pt-4 border-t border-[var(--line)]">
          <div className="flex items-center gap-2 mb-2.5">
            <Heart className="w-4 h-4 text-[var(--accent)]" />
            <h3 className="font-display text-lg">
              আমার উইশলিস্ট ({toBengaliDigits(wishlistBooks.length)})
            </h3>
          </div>
          {wishlistBooks.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              পছন্দের বইয়ে হৃদয় (♥) চিহ্নে ক্লিক করে এখানে সংরক্ষণ করুন।
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {wishlistBooks.slice(0, 6).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectBookmark(b.id);
                    }}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1 hover:text-[var(--gold-ink)] cursor-pointer"
                  >
                    <span
                      className="w-4 h-6 shrink-0 border border-[var(--gold)]/70"
                      style={{ backgroundColor: b.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium truncate">{b.title}</span>
                      {b.price && (
                        <span className="block text-xs text-[var(--muted)] tabular-nums">
                          ৳{b.price}
                        </span>
                      )}
                    </span>
                  </button>
                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(b.id)}
                      aria-label="উইশলিস্ট থেকে সরান"
                      className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Reader Order History */}
        <div className="pt-4 border-t border-[var(--line)]">
          <div className="flex items-center gap-2 mb-2.5">
            <PackageSearch className="w-4 h-4 text-[var(--gold-ink)]" />
            <h3 className="font-display text-lg">
              আমার অর্ডার হিস্ট্রি ({toBengaliDigits(mergedOrders.length)})
            </h3>
          </div>
          {mergedOrders.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              {user
                ? 'আপনার অ্যাকাউন্ট থেকে এখনো কোনো অর্ডার করা হয়নি। অর্ডার করলে তা এখানে স্থায়ীভাবে সংরক্ষিত থাকবে।'
                : 'অর্ডার হিস্ট্রি স্থায়ীভাবে সংরক্ষণ ও ট্র্যাক করতে উপরে Google দিয়ে লগইন করুন।'}
            </p>
          ) : (
            <ul className="space-y-2">
              {mergedOrders.map((item) => {
                const isCloud = item.kind === 'cloud';
                const code = item.order.orderCode;
                const dateText = isCloud
                  ? formatOrderDate(item.order.createdAt)
                  : new Date(item.order.createdAt).toLocaleDateString('bn-BD');
                const itemsList = item.order.items || [];
                const totalAmount = item.order.total;
                const statusMeta = isCloud ? ORDER_STATUS_META[item.order.status] : null;
                const courierText = isCloud && item.order.courierName
                  ? `${item.order.courierName}${item.order.courierTrackingCode ? ` · ${item.order.courierTrackingCode}` : ''}`
                  : '';

                return (
                  <li
                    key={code}
                    className="p-3 bg-[var(--bg)] border border-[var(--line)] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                        {code}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {statusMeta && (
                          <span className={`px-1.5 py-0.5 rounded-[2px] text-[10px] font-medium ${statusMeta.cls}`}>
                            {statusMeta.label}
                          </span>
                        )}
                        <span className="text-[var(--muted)] tabular-nums">{dateText}</span>
                      </div>
                    </div>
                    {itemsList.length > 0 && (
                      <p className="text-[var(--muted)] truncate">
                        {itemsList.map((it) => `${it.title} ×${toBengaliDigits(it.qty)}`).join(', ')}
                      </p>
                    )}
                    {courierText && (
                      <p className="text-[11px] text-[var(--ink)]/80">কুরিয়ার: {courierText}</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {typeof totalAmount === 'number' && totalAmount > 0 ? (
                        <span className="font-semibold tabular-nums">{formatBDT(totalAmount)}</span>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-1.5">
                        {onOpenTracking && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenTracking(code);
                            }}
                            className="px-2.5 py-1 border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                          >
                            ট্র্যাক করুন
                          </button>
                        )}
                        {itemsList.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              isCloud ? openCloudInvoice(item.order) : openOrderInvoice(item.order)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[var(--deep)] text-white border border-[var(--gold)] rounded-[2px] cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-[var(--gold)]" />
                            ইনভয়েস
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

        {/* Staff Bookmarks (only when signed in) */}
        {user && (
          <div className="pt-4 border-t border-[var(--line)]">
            <div className="flex items-center gap-2 mb-2.5">
              <Bookmark className="w-4 h-4 text-[var(--gold-ink)]" />
              <h3 className="font-display text-lg">{ui.savedBooksHeading}</h3>
            </div>

            {bookmarks.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">{ui.emptyBookmarksMessage}</p>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {bookmarks.map((bm) => (
                  <li key={bm.id} className="flex items-center justify-between gap-3 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectBookmark(bm.bookId);
                      }}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1 hover:text-[var(--gold-ink)] transition-colors cursor-pointer"
                    >
                      <span
                        className="w-4 h-6 shrink-0 border border-[#d9a93a]/80"
                        style={{ backgroundColor: bm.color }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium truncate">{bm.bookTitle}</span>
                        <span className="block text-xs text-[var(--muted)] truncate">
                          {bm.writerName}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.bookId)}
                      aria-label="তালিকা থেকে সরান"
                      className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] dark:hover:text-[#f2a3a3] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-[var(--line)] rounded-[2px] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? ui.lightModeLabel : ui.darkModeLabel}
          </button>

          {user && (
            <button
              type="button"
              onClick={async () => {
                await onLogOut();
                onClose();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm border border-[var(--line)] text-[var(--ink)] rounded-[2px] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              {ui.logoutLabel}
            </button>
          )}
        </div>
      </div>

      <InvoiceModal
        invoice={invoiceData}
        siteContent={content}
        siteInfo={siteInfo}
        onClose={() => setInvoiceData(null)}
      />
    </div>
  );
}
