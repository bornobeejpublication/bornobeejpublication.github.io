import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  Heart,
  Bookmark as BookmarkIcon,
  PackageSearch,
  Search,
  X,
} from 'lucide-react';
import type { Book, Order, OrderStatus, SiteContent, SiteInfo, Writer } from '../types';
import { formatBDT, toBengaliDigits } from '../lib/price';
import type { LibraryTabKey } from '../lib/writerUrl';
import { BookCover } from './BookCover';
import { type InvoiceData, InvoiceModal } from './InvoiceModal';
import { loadRecentLocalOrders, type RecentLocalOrder } from './OrderTrackingModal';

interface CategoryEntry {
  label: string;
  count: number;
}

interface CategoriesPageViewProps {
  categories: CategoryEntry[];
  allCategoryLabel: string;
  activeCategory: string;
  books: Book[];
  filteredBooks: Book[];
  search: string;
  sortOrder: 'default' | 'price-asc' | 'price-desc';
  bindingFilter: 'all' | 'hardcover' | 'paperback';
  inStockOnly: boolean;
  discountOnly: boolean;
  publisherPickOnly: boolean;
  loading: boolean;
  renderBookCard: (book: Book) => React.ReactNode;
  onBackHome: () => void;
  onSelectCategory: (label: string) => void;
  onSearchChange: (value: string) => void;
  onSortChange: (value: 'default' | 'price-asc' | 'price-desc') => void;
  onBindingChange: (value: 'all' | 'hardcover' | 'paperback') => void;
  onToggleInStock: () => void;
  onToggleDiscount: () => void;
  onTogglePublisherPick: () => void;
  onResetFilters: () => void;
}

export function CategoriesPageView({
  categories,
  allCategoryLabel,
  activeCategory,
  books,
  filteredBooks,
  search,
  sortOrder,
  bindingFilter,
  inStockOnly,
  discountOnly,
  publisherPickOnly,
  loading,
  renderBookCard,
  onBackHome,
  onSelectCategory,
  onSearchChange,
  onSortChange,
  onBindingChange,
  onToggleInStock,
  onToggleDiscount,
  onTogglePublisherPick,
  onResetFilters,
}: CategoriesPageViewProps) {
  const effectiveCategory = activeCategory || allCategoryLabel;
  const hasFilters =
    Boolean(search.trim()) ||
    inStockOnly ||
    discountOnly ||
    publisherPickOnly ||
    bindingFilter !== 'all' ||
    effectiveCategory !== allCategoryLabel;

  const realCategories = categories.filter((c) => c.label !== allCategoryLabel && c.count > 0);

  return (
    <main className="flex-1 w-full pb-12">
      <div className="max-w-[78rem] mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Top Page Bar */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] mb-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>হোমে ফিরুন</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink)] leading-tight">
              ক্যাটাগরি ও সকল বই
            </h1>
          </div>
          <span className="text-xs text-[var(--muted)] tabular-nums shrink-0 pt-5">
            {toBengaliDigits(filteredBooks.length)}টি বই
          </span>
        </div>

        {/* Category Thumbnail Cards Grid */}
        {realCategories.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3 mb-5">
            <button
              type="button"
              onClick={() => onSelectCategory(allCategoryLabel)}
              className={`rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                effectiveCategory === allCategoryLabel
                  ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                  : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{allCategoryLabel} বই</p>
                <p
                  className={`text-[11px] tabular-nums ${
                    effectiveCategory === allCategoryLabel ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {toBengaliDigits(books.length)}টি বই
                </p>
              </div>
              <BookOpen className="w-5 h-5 opacity-80 shrink-0" />
            </button>

            {realCategories.map((cat) => {
              const active = effectiveCategory === cat.label;
              const sampleBook = books.find((b) => b.type === cat.label);
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => onSelectCategory(cat.label)}
                  className={`rounded-md border px-3 py-2 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{cat.label}</p>
                    <p
                      className={`text-[11px] tabular-nums ${
                        active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {toBengaliDigits(cat.count)}টি বই
                    </p>
                  </div>
                  {sampleBook && (
                    <div className="w-8 shrink-0">
                      <BookCover
                        title={sampleBook.title}
                        color={sampleBook.color}
                        coverUrl={sampleBook.coverUrl}
                        size="xs"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Search & Filter Row */}
        <div className="bg-[var(--surface)] border border-[var(--line)] rounded-md p-3 mb-6 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="বই বা লেখকের নাম লিখুন"
                aria-label="বই বা লেখক খুঁজুন"
                className="w-full h-9 pl-9 pr-8 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="সার্চ মুছুন"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <select
              aria-label="বই সাজান"
              value={sortOrder}
              onChange={(e) => onSortChange(e.target.value as 'default' | 'price-asc' | 'price-desc')}
              className="h-9 px-2.5 text-xs bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none cursor-pointer shrink-0"
            >
              <option value="default">সাধারণ</option>
              <option value="price-asc">কম দাম</option>
              <option value="price-desc">বেশি দাম</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
            <select
              aria-label="বাঁধাই অনুযায়ী ফিল্টার"
              value={bindingFilter}
              onChange={(e) => onBindingChange(e.target.value as 'all' | 'hardcover' | 'paperback')}
              className="h-8 px-2 bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] cursor-pointer shrink-0"
            >
              <option value="all">সব বাঁধাই</option>
              <option value="hardcover">হার্ডকভার</option>
              <option value="paperback">পেপারব্যাক</option>
            </select>
            <button
              type="button"
              onClick={onToggleInStock}
              className={`h-8 px-2.5 border rounded-[2px] whitespace-nowrap cursor-pointer shrink-0 ${
                inStockOnly
                  ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              স্টকে আছে
            </button>
            <button
              type="button"
              onClick={onToggleDiscount}
              className={`h-8 px-2.5 border rounded-[2px] whitespace-nowrap cursor-pointer shrink-0 ${
                discountOnly
                  ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              ছাড়ের বই
            </button>
            <button
              type="button"
              onClick={onTogglePublisherPick}
              className={`h-8 px-2.5 border rounded-[2px] whitespace-nowrap cursor-pointer shrink-0 ${
                publisherPickOnly
                  ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              বর্ণবীজ সংগ্রহ
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="h-8 px-2.5 text-[var(--gold-ink)] underline whitespace-nowrap cursor-pointer shrink-0"
              >
                রিসেট
              </button>
            )}
          </div>
        </div>

        {/* Filtered Books Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse py-3">
                <div className="aspect-[2/3] w-[82%] max-w-[11rem] mx-auto bg-[var(--line)]/50 rounded-[2px]" />
                <div className="h-4 w-3/4 bg-[var(--line)]/50 mt-4 mx-auto" />
              </div>
            ))}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-12 px-4 text-center border border-[var(--line)] bg-[var(--surface)] rounded-md">
            <p className="text-sm text-[var(--muted)] mb-4">
              এই বিভাগে বা অনুসন্ধানে কোনো বই পাওয়া যায়নি।
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] rounded-[2px] hover:bg-[var(--gold)]/10 cursor-pointer"
            >
              সব বই দেখুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-9 sm:gap-x-7 sm:gap-y-12">
            {filteredBooks.map(renderBookCard)}
          </div>
        )}
      </div>
    </main>
  );
}

const LIB_ORDER_STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'নতুন', cls: 'bg-[#eef4fc] text-[#1c4b8f] dark:bg-[#142a42] dark:text-[#93b9f5]' },
  confirmed: { label: 'নিশ্চিত', cls: 'bg-[#fef6e4] text-[#9a6300] dark:bg-[#3a2b10] dark:text-[#f5c76b]' },
  shipped: { label: 'পাঠানো হয়েছে', cls: 'bg-[#eaf5f6] text-[#135c64] dark:bg-[#143034] dark:text-[#8fd3da]' },
  done: { label: 'ডেলিভার্ড', cls: 'bg-[#edf7ee] text-[#1d6327] dark:bg-[#14301a] dark:text-[#90d89a]' },
  cancelled: { label: 'বাতিল', cls: 'bg-[#fdf2f2] text-[#8a2323] dark:bg-[#3a1a1a] dark:text-[#f2a3a3]' },
};

function formatLibDate(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return new Date(value).toLocaleDateString('bn-BD');
  const ts = value as { toDate?: () => Date };
  if (typeof ts.toDate === 'function') return ts.toDate().toLocaleDateString('bn-BD');
  return '';
}

interface ELibraryPageViewProps {
  wishlistBooks: Book[];
  savedBooks: Book[];
  recentBooks: Book[];
  cloudOrders: Order[];
  activeTab: LibraryTabKey;
  onTabChange: (tab: LibraryTabKey) => void;
  writers: Writer[];
  siteContent: SiteContent;
  siteInfo: SiteInfo;
  renderBookCard: (book: Book) => React.ReactNode;
  onBackHome: () => void;
  onBrowseCategories: () => void;
  onOpenAccount: () => void;
  onOpenTracking: (orderCode: string) => void;
  isSignedIn: boolean;
}

export function ELibraryPageView({
  wishlistBooks,
  savedBooks,
  recentBooks,
  cloudOrders,
  activeTab,
  onTabChange,
  siteContent,
  siteInfo,
  renderBookCard,
  onBackHome,
  onBrowseCategories,
  onOpenAccount,
  onOpenTracking,
  isSignedIn,
}: ELibraryPageViewProps) {
  const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null);
  const localOrders = loadRecentLocalOrders();
  const cloudCodes = new Set(cloudOrders.map((o) => o.orderCode));
  const mergedOrders: Array<
    | { kind: 'cloud'; order: Order }
    | { kind: 'local'; order: RecentLocalOrder }
  > = [
    ...cloudOrders.map((order) => ({ kind: 'cloud' as const, order })),
    ...localOrders
      .filter((entry) => !cloudCodes.has(entry.orderCode))
      .map((order) => ({ kind: 'local' as const, order })),
  ];

  const activeList =
    activeTab === 'wishlist'
      ? wishlistBooks
      : activeTab === 'saved'
        ? savedBooks
        : recentBooks;

  const emptyText =
    activeTab === 'wishlist'
      ? 'আপনার পছন্দের তালিকায় এখনো কোনো বই যোগ করা হয়নি।'
      : activeTab === 'saved'
        ? isSignedIn
          ? 'আপনার সংরক্ষিত তালিকায় এখনো কোনো বই নেই।'
          : 'বই স্থায়ীভাবে সংরক্ষণ করতে আপনার Google অ্যাকাউন্টে লগইন করুন।'
        : 'আপনি এখনো কোনো বইয়ের বিস্তারিত দেখেননি।';

  return (
    <main className="flex-1 w-full pb-12">
      <div className="max-w-[78rem] mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {/* Header */}
        <div className="mb-5">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] mb-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>হোমে ফিরুন</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl text-[var(--ink)] leading-tight">
            ই-লাইব্রেরী ও অর্ডার
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
            {isSignedIn
              ? 'আপনার পছন্দ, অর্ডার হিস্ট্রি ও সংরক্ষিত বই ক্লাউডে নিরাপদে সংরক্ষিত আছে।'
              : 'ব্রাউজার ক্যাশ মুছে গেলেও পছন্দ ও অর্ডার হিস্ট্রি ধরে রাখতে Google দিয়ে লগইন করুন।'}
          </p>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-[var(--surface)] border border-[var(--line)] rounded-md mb-6">
          <button
            type="button"
            onClick={() => onTabChange('wishlist')}
            className={`py-2 px-1.5 rounded-[4px] text-[11px] sm:text-sm font-medium inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'wishlist'
                ? 'bg-[var(--deep)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Heart className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">পছন্দ ({toBengaliDigits(wishlistBooks.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('orders')}
            className={`py-2 px-1.5 rounded-[4px] text-[11px] sm:text-sm font-medium inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[var(--deep)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <PackageSearch className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">অর্ডার ({toBengaliDigits(mergedOrders.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('saved')}
            className={`py-2 px-1.5 rounded-[4px] text-[11px] sm:text-sm font-medium inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-[var(--deep)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <BookmarkIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">সংরক্ষিত ({toBengaliDigits(savedBooks.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('recent')}
            className={`py-2 px-1.5 rounded-[4px] text-[11px] sm:text-sm font-medium inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'recent'
                ? 'bg-[var(--deep)] text-white'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">সাম্প্রতিক ({toBengaliDigits(recentBooks.length)})</span>
          </button>
        </div>

        {/* Orders Tab */}
        {activeTab === 'orders' ? (
          mergedOrders.length === 0 ? (
            <div className="py-14 px-4 text-center border border-[var(--line)] bg-[var(--surface)] rounded-md space-y-4">
              <PackageSearch className="w-9 h-9 mx-auto text-[var(--gold-ink)] opacity-75" />
              <p className="text-sm text-[var(--muted)]">
                {isSignedIn
                  ? 'আপনার অ্যাকাউন্টে এখনো কোনো অর্ডার নেই।'
                  : 'পূর্বের সব অর্ডার ও ইনভয়েস নিরাপদে সংরক্ষণ করতে Google দিয়ে লগইন করুন।'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="px-4 py-2 text-sm font-medium bg-[var(--deep)] text-white rounded-[2px] cursor-pointer"
                  >
                    Google দিয়ে লগইন করুন
                  </button>
                )}
                <button
                  type="button"
                  onClick={onBrowseCategories}
                  className="px-4 py-2 text-sm font-medium border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] cursor-pointer"
                >
                  বই দেখুন
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {mergedOrders.map((item) => {
                const isCloud = item.kind === 'cloud';
                const code = item.order.orderCode;
                const dateText = isCloud
                  ? formatLibDate(item.order.createdAt)
                  : new Date(item.order.createdAt).toLocaleDateString('bn-BD');
                const itemsList = item.order.items || [];
                const totalAmount = item.order.total;
                const statusMeta = isCloud ? LIB_ORDER_STATUS_META[item.order.status] : null;
                const courierText = isCloud && item.order.courierName
                  ? `${item.order.courierName}${item.order.courierTrackingCode ? ` · ${item.order.courierTrackingCode}` : ''}`
                  : '';

                return (
                  <div
                    key={code}
                    className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-md space-y-2.5 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[var(--deep)] dark:text-[var(--gold)]">
                        {code}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {statusMeta && (
                          <span className={`px-2 py-0.5 rounded-[2px] text-[11px] font-medium ${statusMeta.cls}`}>
                            {statusMeta.label}
                          </span>
                        )}
                        <span className="text-xs text-[var(--muted)] tabular-nums">{dateText}</span>
                      </div>
                    </div>
                    {itemsList.length > 0 && (
                      <p className="text-xs sm:text-sm text-[var(--muted)]">
                        {itemsList.map((it) => `${it.title} ×${toBengaliDigits(it.qty)}`).join(', ')}
                      </p>
                    )}
                    {courierText && (
                      <p className="text-xs text-[var(--ink)]/85">কুরিয়ার: {courierText}</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                      <span className="font-bold tabular-nums text-[var(--ink)]">
                        {typeof totalAmount === 'number' && totalAmount > 0 ? formatBDT(totalAmount) : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenTracking(code)}
                          className="px-3 py-1.5 text-xs font-medium border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                        >
                          ট্র্যাক করুন
                        </button>
                        {itemsList.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setInvoiceData({
                                orderCode: item.order.orderCode,
                                customerName: item.order.customerName || 'গ্রাহক',
                                phone: item.order.phone || '',
                                customerEmail: item.order.customerEmail,
                                address: item.order.address || '',
                                deliveryZone: item.order.deliveryZone || 'outside',
                                paymentMethod: item.order.paymentMethod || 'cod',
                                bkashTrxId: item.order.bkashTrxId,
                                couponCode: item.order.couponCode,
                                discountAmount: item.order.discountAmount,
                                items: itemsList,
                                subtotal: item.order.subtotal ?? item.order.total ?? 0,
                                deliveryCharge: item.order.deliveryCharge ?? 0,
                                total: item.order.total ?? 0,
                                note: item.order.note,
                                status: isCloud ? item.order.status : undefined,
                                courierName: isCloud ? item.order.courierName : undefined,
                                courierTrackingCode: isCloud ? item.order.courierTrackingCode : undefined,
                                createdAtText: dateText,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[var(--deep)] text-white border border-[var(--gold)] rounded-[2px] cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[var(--gold)]" />
                            ইনভয়েস
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeList.length === 0 ? (
          <div className="py-14 px-4 text-center border border-[var(--line)] bg-[var(--surface)] rounded-md space-y-4">
            <BookOpen className="w-9 h-9 mx-auto text-[var(--gold-ink)] opacity-75" />
            <p className="text-sm text-[var(--muted)]">{emptyText}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {!isSignedIn && (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="px-4 py-2 text-sm font-medium bg-[var(--deep)] text-white rounded-[2px] cursor-pointer"
                >
                  লগইন করুন
                </button>
              )}
              <button
                type="button"
                onClick={onBrowseCategories}
                className="px-4 py-2 text-sm font-medium border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] cursor-pointer"
              >
                বই দেখুন
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-9 sm:gap-x-7 sm:gap-y-12">
            {activeList.map(renderBookCard)}
          </div>
        )}
      </div>

      <InvoiceModal
        invoice={invoiceData}
        siteContent={siteContent}
        siteInfo={siteInfo}
        onClose={() => setInvoiceData(null)}
      />
    </main>
  );
}
