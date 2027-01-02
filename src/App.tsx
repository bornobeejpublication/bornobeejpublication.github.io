import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Feather,
  Heart,
  Megaphone,
  Menu,
  Moon,
  PackageSearch,
  Phone,
  Search,
  Settings2,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AdminStudioModal } from './components/AdminStudioModal';
import { BestsellerBanner } from './components/BestsellerBanner';
import { BookCard } from './components/BookCard';
import { BookDetailModal } from './components/BookDetailModal';
import { BookShelfCarousel } from './components/BookShelfCarousel';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { CategoryLeaderboard } from './components/CategoryLeaderboard';
import { CategoryVisualStrip } from './components/CategoryVisualStrip';
import { HeroSlider } from './components/HeroSlider';
import { LookInsideModal } from './components/LookInsideModal';
import { ManuscriptModal } from './components/ManuscriptModal';
import { MobileBottomNav, type MobilePage } from './components/MobileBottomNav';
import { CategoriesPageView, ELibraryPageView } from './components/MobileSectionViews';
import { NewsEventsSection } from './components/NewsEventsSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { PolicyModal, type PolicyTab } from './components/PolicyModal';
import { PublicationHeritageStrip } from './components/PublicationHeritageStrip';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StoreFooter } from './components/StoreFooter';
import { WriterProfilePage } from './components/WriterProfilePage';
import { useAuth } from './context/AuthContext';
import {
  fetchAllBannersForAdmin,
  fetchAllBooksForAdmin,
  fetchAllCombosForAdmin,
  fetchAllNewsEventsForAdmin,
  fetchAllWritersForAdmin,
  fetchApprovedReviews,
  fetchPublishedBookQuestions,
  fetchPublicBanners,
  fetchPublicBooks,
  fetchPublicCombos,
  fetchPublicNewsEvents,
  fetchPublicWriters,
  fetchSiteContent,
  fetchSiteInfo,
  fetchStorefrontConfig,
  fetchUserBookmarks,
  fetchUserOrders,
  setUserWishlistItem,
  syncLocalWishlistToCloud,
  toggleUserBookmark,
} from './lib/catalogService';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from './lib/defaultSiteContent';
import { formatBDT, getDiscountPercent, parsePriceNumber, toBengaliDigits } from './lib/price';
import { SITE_ORIGIN, updateDocumentSeo } from './lib/seo';
import {
  getBookIdFromLocation,
  getBookPath,
  getCategoryFromLocation,
  getLibraryTabFromLocation,
  getMobilePageFromLocation,
  getMobilePagePath,
  getWriterIdFromLocation,
  getWriterPath,
  isBookRouteActive,
  isWriterRouteActive,
  type LibraryTabKey,
} from './lib/writerUrl';
import {
  DEFAULT_STOREFRONT_CONFIG,
  STARTER_BOOKS,
  STARTER_COMBOS,
  STARTER_NEWS_EVENTS,
  STARTER_SITE_INFO,
  STARTER_WRITERS,
} from './lib/seedData';
import type {
  Book,
  BookQuestion,
  Bookmark,
  Combo,
  HeroBanner,
  NewsEvent,
  Order,
  Review,
  SiteContent,
  SiteInfo,
  StorefrontConfig,
  Writer,
} from './types';
import type { AdminTab } from './components/AdminStudioModal';

const CART_STORAGE_KEY = 'bornobeej-cart';
const WISHLIST_STORAGE_KEY = 'bornobeej-wishlist';
const RECENT_BOOKS_STORAGE_KEY = 'bornobeej-recent-books';

type SortOrder = 'default' | 'price-asc' | 'price-desc';

function loadStoredStringList(key: string, maxItems?: number): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const clean = parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
    return maxItems ? clean.slice(0, maxItems) : clean;
  } catch {
    return [];
  }
}

function loadStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized: CartItem[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry.quantity !== 'number' || entry.quantity <= 0) continue;
      if (
        (entry.kind === 'book' || entry.kind === 'combo') &&
        typeof entry.id === 'string'
      ) {
        normalized.push({
          kind: entry.kind,
          id: entry.id,
          quantity: Math.floor(entry.quantity),
        });
      } else if (typeof entry.bookId === 'string') {
        // Backward compatibility with previous cart shape
        normalized.push({
          kind: 'book',
          id: entry.bookId,
          quantity: Math.floor(entry.quantity),
        });
      }
    }
    return normalized;
  } catch {
    return [];
  }
}

function SectionHeading({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <h2 id={id} className="font-display text-2xl sm:text-[1.95rem] text-[var(--ink)] shrink-0">
        {title}
      </h2>
      <span className="flex-1 h-px bg-[var(--gold)]/70" aria-hidden="true" />
    </div>
  );
}

function AuthorCircle({
  name,
  photoUrl,
  size = 'md',
}: {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  const initial = name.trim()[0] || 'ল';
  const showPhoto = Boolean(photoUrl?.trim() && !failed);
  const frameCls =
    size === 'sm'
      ? 'w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full p-0.5 border-2 border-[var(--line)] group-hover:border-[var(--gold)] transition-colors bg-[var(--surface)] overflow-hidden'
      : 'w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-full p-1 border-2 border-[var(--line)] group-hover:border-[var(--gold)] transition-colors bg-[var(--surface)] overflow-hidden';

  return (
    <div className={frameCls}>
      <div className="w-full h-full rounded-full overflow-hidden bg-[var(--deep)] text-[var(--gold)] grid place-items-center">
        {showPhoto ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <span
            className={`font-display leading-none select-none ${
              size === 'sm' ? 'text-2xl' : 'text-4xl'
            }`}
          >
            {initial}
          </span>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const {
    user,
    authReady,
    role,
    isPrimaryAdmin,
    isAdmin,
    isStaff,
    signingIn,
    authError,
    signInWithGoogle,
    logOut,
    clearAuthError,
  } = useAuth();

  const [darkMode, setDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  const [writers, setWriters] = useState<Writer[]>(STARTER_WRITERS);
  const [books, setBooks] = useState<Book[]>(STARTER_BOOKS);
  const [combos, setCombos] = useState<Combo[]>(STARTER_COMBOS);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [bookQuestions, setBookQuestions] = useState<BookQuestion[]>([]);
  const [newsEvents, setNewsEvents] = useState<NewsEvent[]>(STARTER_NEWS_EVENTS);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>([]);
  const [storefrontConfig, setStorefrontConfig] =
    useState<StorefrontConfig>(DEFAULT_STOREFRONT_CONFIG);
  const [siteInfo, setSiteInfo] = useState<SiteInfo>(STARTER_SITE_INFO);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [hasLiveData, setHasLiveData] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadStoredStringList(WISHLIST_STORAGE_KEY),
  );
  const [wishlistFilterActive, setWishlistFilterActive] = useState(false);
  const [recentBookIds, setRecentBookIds] = useState<string[]>(() =>
    loadStoredStringList(RECENT_BOOKS_STORAGE_KEY, 8),
  );

  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [allCatOpen, setAllCatOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);

  const [activeCategory, setActiveCategory] = useState(() => getCategoryFromLocation());
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');
  const [bindingFilter, setBindingFilter] = useState<'all' | 'hardcover' | 'paperback'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [discountOnly, setDiscountOnly] = useState(false);
  const [publisherPickOnly, setPublisherPickOnly] = useState(false);

  const [cartItems, setCartItems] = useState<CartItem[]>(loadStoredCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartToast, setCartToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [pendingBookRouteId, setPendingBookRouteId] = useState<string | null>(() =>
    getBookIdFromLocation(),
  );
  const [lookInsideBook, setLookInsideBook] = useState<Book | null>(null);
  const [manuscriptOpen, setManuscriptOpen] = useState(false);
  const [orderTrackOpen, setOrderTrackOpen] = useState(false);
  const [orderTrackCode, setOrderTrackCode] = useState('');
  const [policyOpen, setPolicyOpen] = useState(false);
  const [policyTab, setPolicyTab] = useState<PolicyTab>('return');
  const [showAllCatalogBooks, setShowAllCatalogBooks] = useState(false);

  const [selectedWriterId, setSelectedWriterId] = useState<string | null>(() =>
    getWriterIdFromLocation(),
  );
  const [mobilePage, setMobilePage] = useState<MobilePage>(() => getMobilePageFromLocation());
  const [libraryTab, setLibraryTab] = useState<LibraryTabKey>(() => getLibraryTabFromLocation());
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('books');
  const [adminEditBook, setAdminEditBook] = useState<Book | null>(null);
  const [adminEditWriter, setAdminEditWriter] = useState<Writer | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_BOOKS_STORAGE_KEY, JSON.stringify(recentBookIds));
    } catch {
      // Ignore storage errors
    }
  }, [recentBookIds]);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const inDesktopSearch =
        searchContainerRef.current && searchContainerRef.current.contains(target);
      if (!inDesktopSearch) {
        setSearchFocused(false);
      }
      if (
        catDropdownRef.current &&
        !catDropdownRef.current.contains(event.target as Node)
      ) {
        setAllCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('bornobeej-theme', next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const loadCatalog = useCallback(async () => {
    if (!authReady) return;
    setLoadingCatalog(true);
    setCatalogNotice(null);
    try {
      const [
        fetchedWriters,
        fetchedBooks,
        fetchedCombos,
        fetchedReviews,
        fetchedQuestions,
        fetchedNews,
        fetchedBanners,
        fetchedStorefront,
        fetchedInfo,
        fetchedContent,
      ] = await Promise.all([
        isStaff ? fetchAllWritersForAdmin() : fetchPublicWriters(),
        isStaff ? fetchAllBooksForAdmin() : fetchPublicBooks(),
        (isStaff ? fetchAllCombosForAdmin() : fetchPublicCombos()).catch(() => [] as Combo[]),
        fetchApprovedReviews().catch(() => [] as Review[]),
        fetchPublishedBookQuestions().catch(() => [] as BookQuestion[]),
        (isStaff ? fetchAllNewsEventsForAdmin() : fetchPublicNewsEvents()).catch(
          () => [] as NewsEvent[],
        ),
        (isStaff ? fetchAllBannersForAdmin() : fetchPublicBanners()).catch(
          () => [] as HeroBanner[],
        ),
        fetchStorefrontConfig().catch(() => null),
        fetchSiteInfo(),
        fetchSiteContent().catch(() => null),
      ]);

      const liveExists = fetchedWriters.length > 0 || fetchedBooks.length > 0;
      setHasLiveData(liveExists);
      setWriters(liveExists ? fetchedWriters : STARTER_WRITERS);
      setBooks(liveExists ? fetchedBooks : STARTER_BOOKS);
      setCombos(liveExists ? fetchedCombos : STARTER_COMBOS);
      setReviews(fetchedReviews);
      setBookQuestions(fetchedQuestions);
      setNewsEvents(fetchedNews.length > 0 ? fetchedNews : STARTER_NEWS_EVENTS);
      setHeroBanners(fetchedBanners);
      setStorefrontConfig(
        fetchedStorefront
          ? { ...DEFAULT_STOREFRONT_CONFIG, ...fetchedStorefront }
          : DEFAULT_STOREFRONT_CONFIG,
      );
      const mergedInfo: SiteInfo = fetchedInfo
        ? {
            ...STARTER_SITE_INFO,
            ...fetchedInfo,
            email:
              !fetchedInfo.email || fetchedInfo.email === 'bornobijwebsite@gmail.com'
                ? STARTER_SITE_INFO.email
                : fetchedInfo.email,
            phone:
              !fetchedInfo.phone || fetchedInfo.phone === 'ফোন নম্বর যুক্ত করুন'
                ? STARTER_SITE_INFO.phone
                : fetchedInfo.phone,
            address:
              !fetchedInfo.address || fetchedInfo.address === 'অফিসের ঠিকানা যুক্ত করুন'
                ? STARTER_SITE_INFO.address
                : fetchedInfo.address,
            founder: fetchedInfo.founder?.trim()
              ? fetchedInfo.founder
              : STARTER_SITE_INFO.founder,
            facebookName: fetchedInfo.facebookName?.trim()
              ? fetchedInfo.facebookName
              : STARTER_SITE_INFO.facebookName,
            facebookUrl: fetchedInfo.facebookUrl ?? STARTER_SITE_INFO.facebookUrl,
            isPreview: false,
          }
        : STARTER_SITE_INFO;
      setSiteInfo(mergedInfo);
      setSiteContent(mergeSiteContent(fetchedContent));
    } catch {
      setHasLiveData(false);
      setWriters(STARTER_WRITERS);
      setBooks(STARTER_BOOKS);
      setCombos(STARTER_COMBOS);
      setReviews([]);
      setBookQuestions([]);
      setNewsEvents(STARTER_NEWS_EVENTS);
      setHeroBanners([]);
      setStorefrontConfig(DEFAULT_STOREFRONT_CONFIG);
      setSiteInfo(STARTER_SITE_INFO);
      setSiteContent(DEFAULT_SITE_CONTENT);
      setCatalogNotice('লাইভ তালিকা লোড করা যায়নি; বর্তমানে সংরক্ষিত নমুনা তালিকা দেখানো হচ্ছে।');
    } finally {
      setLoadingCatalog(false);
    }
  }, [authReady, isStaff]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const writerByIdForTitle = useMemo(() => {
    const map = new Map<string, Writer>();
    for (const w of writers) map.set(w.id, w);
    return map;
  }, [writers]);

  useEffect(() => {
    const brandName = siteContent.brand.brandName || 'বর্ণবীজ প্রকাশনী';
    if (selectedBook) {
      const wName = writerByIdForTitle.get(selectedBook.writerId)?.name ?? brandName;
      const numericPrice = parsePriceNumber(selectedBook.price);
      updateDocumentSeo({
        title: `${selectedBook.title} — ${wName} | ${brandName}`,
        description: selectedBook.about || `${selectedBook.title} — ${wName}, ${brandName}।`,
        path: getBookPath(selectedBook.id),
        image: selectedBook.coverUrl,
        ogType: 'book',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Book',
          name: selectedBook.title,
          author: { '@type': 'Person', name: wName },
          publisher: { '@type': 'Organization', name: brandName },
          inLanguage: 'bn',
          url: `${SITE_ORIGIN}${getBookPath(selectedBook.id)}`,
          ...(selectedBook.isbn ? { isbn: selectedBook.isbn } : {}),
          ...(selectedBook.about ? { description: selectedBook.about } : {}),
          ...(numericPrice
            ? {
                offers: {
                  '@type': 'Offer',
                  priceCurrency: 'BDT',
                  price: numericPrice,
                  availability:
                    selectedBook.inStock === false
                      ? 'https://schema.org/OutOfStock'
                      : 'https://schema.org/InStock',
                },
              }
            : {}),
        },
      });
      return;
    }
    if (selectedWriterId) {
      const w = writerByIdForTitle.get(selectedWriterId);
      if (w) {
        updateDocumentSeo({
          title: `${w.name} | ${brandName}`,
          description: w.bio || `${w.name} — ${brandName}-এর লেখক পরিচিতি ও বই।`,
          path: getWriterPath(w.id),
          image: w.photoUrl,
          ogType: 'profile',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: w.name,
            ...(w.englishName ? { alternateName: w.englishName } : {}),
            description: w.bio,
            url: `${SITE_ORIGIN}${getWriterPath(w.id)}`,
          },
        });
        return;
      }
    }
    updateDocumentSeo({
      title: siteContent.brand.pageTitle || brandName,
      description:
        siteContent.hero.subtitle ||
        'বর্ণবীজ প্রকাশনীর বই, লেখক পরিচিতি, সম্পাদকের নোট ও প্রকাশনা তালিকা।',
      path: '/',
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BookStore',
        name: brandName,
        url: `${SITE_ORIGIN}/`,
        description:
          siteContent.hero.subtitle ||
          'বর্ণ থেকে বীজ, বীজ থেকে বই — জ্ঞান ও সাহিত্যে প্রসারে।',
      },
    });
  }, [
    selectedBook,
    selectedWriterId,
    writerByIdForTitle,
    siteContent.brand.brandName,
    siteContent.brand.pageTitle,
    siteContent.hero.subtitle,
  ]);

  useEffect(() => {
    const syncFromLocation = () => {
      setSelectedWriterId(getWriterIdFromLocation());
      const bookId = getBookIdFromLocation();
      setPendingBookRouteId(bookId);
      if (!bookId) setSelectedBook(null);
      setMobilePage(getMobilePageFromLocation());
      const nextCat = getCategoryFromLocation();
      if (getMobilePageFromLocation() === 'categories') {
        setActiveCategory(nextCat);
      }
      if (getMobilePageFromLocation() === 'library') {
        setLibraryTab(getLibraryTabFromLocation());
      }
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, []);

  useEffect(() => {
    if (!pendingBookRouteId || loadingCatalog) return;
    const found = books.find((b) => b.id === pendingBookRouteId && (b.isPublic || isStaff));
    if (found) {
      setSelectedBook(found);
      setRecentBookIds((prev) => [found.id, ...prev.filter((id) => id !== found.id)].slice(0, 8));
      setPendingBookRouteId(null);
    }
  }, [pendingBookRouteId, books, loadingCatalog, isStaff]);

  const uid = user?.uid;
  const refreshUserOrders = useCallback(async (targetUid: string) => {
    try {
      const list = await fetchUserOrders(targetUid);
      setUserOrders(list);
    } catch {
      setUserOrders([]);
    }
  }, []);

  const syncedWishlistUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!authReady || !uid) {
      syncedWishlistUidRef.current = null;
      setBookmarks([]);
      setUserOrders([]);
      return;
    }
    let active = true;
    fetchUserBookmarks(uid)
      .then((list) => {
        if (active) setBookmarks(list);
      })
      .catch(() => {
        if (active) setBookmarks([]);
      });
    fetchUserOrders(uid)
      .then((list) => {
        if (active) setUserOrders(list);
      })
      .catch(() => {
        if (active) setUserOrders([]);
      });
    return () => {
      active = false;
    };
  }, [authReady, uid]);

  useEffect(() => {
    if (!authReady || !uid || loadingCatalog) return;
    if (syncedWishlistUidRef.current === uid) return;
    syncedWishlistUidRef.current = uid;
    const validIds = new Set(books.filter((b) => !b.isPreview).map((b) => b.id));
    let active = true;
    syncLocalWishlistToCloud(uid, wishlistIds, validIds)
      .then((merged) => {
        if (active) setWishlistIds(merged);
      })
      .catch(() => {
        // Leave local wishlist intact if sync fails
      });
    return () => {
      active = false;
    };
  }, [authReady, uid, loadingCatalog, books, wishlistIds]);

  const publicWriters = useMemo(() => writers.filter((w) => w.isPublic), [writers]);
  const publicBooks = useMemo(() => books.filter((b) => b.isPublic), [books]);
  const publicCombos = useMemo(() => combos.filter((c) => c.isPublic), [combos]);
  const publicNewsEvents = useMemo(() => newsEvents.filter((n) => n.isPublic), [newsEvents]);
  const publicHeroBanners = useMemo(() => heroBanners.filter((b) => b.isPublic), [heroBanners]);
  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const recentBooks = useMemo(
    () =>
      recentBookIds
        .map((id) => publicBooks.find((b) => b.id === id))
        .filter((b): b is Book => Boolean(b))
        .slice(0, 4),
    [recentBookIds, publicBooks],
  );

  const ratingByBookId = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const rev of reviews) {
      if (!rev.approved) continue;
      const cur = map.get(rev.bookId) ?? { sum: 0, count: 0 };
      map.set(rev.bookId, { sum: cur.sum + rev.rating, count: cur.count + 1 });
    }
    return map;
  }, [reviews]);

  const writerById = useMemo(() => {
    const map = new Map<string, Writer>();
    for (const w of writers) map.set(w.id, w);
    return map;
  }, [writers]);

  const writerNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const w of writers) map.set(w.id, w.name);
    return map;
  }, [writers]);

  const allCatLabel = siteContent.books.allCategoryLabel || 'সব';
  const effectiveCategory = activeCategory || allCatLabel;

  const categoryEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of publicBooks) {
      if (!b.type) continue;
      counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
    }
    return [
      { label: allCatLabel, count: publicBooks.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({ label, count })),
    ];
  }, [publicBooks, allCatLabel]);

  const publisherPickBooks = useMemo(
    () => publicBooks.filter((b) => b.isPublisherPick),
    [publicBooks],
  );
  const bestsellerBooks = useMemo(
    () => publicBooks.filter((b) => b.isBestseller),
    [publicBooks],
  );
  const newReleaseBooks = useMemo(
    () => publicBooks.filter((b) => b.isNewRelease),
    [publicBooks],
  );
  const preOrderBooks = useMemo(
    () => publicBooks.filter((b) => b.isPreOrder),
    [publicBooks],
  );

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = publicBooks.filter((b) => {
      if (wishlistFilterActive && !wishlistSet.has(b.id)) return false;
      if (inStockOnly && b.inStock === false) return false;
      if (discountOnly && getDiscountPercent(b.price, b.originalPrice) === null) return false;
      if (publisherPickOnly && !b.isPublisherPick) return false;
      if (bindingFilter !== 'all') {
        const bind = (b.binding ?? '').toLowerCase();
        if (bindingFilter === 'hardcover' && !/হার্ড|hard|বোর্ড|board/i.test(bind)) return false;
        if (bindingFilter === 'paperback' && !/পেপার|paper|soft/i.test(bind)) return false;
      }
      const matchesCat = effectiveCategory === allCatLabel || b.type === effectiveCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const wName = writerById.get(b.writerId)?.name ?? '';
      return `${b.title} ${wName} ${b.editorName ?? ''} ${b.type} ${b.isbn ?? ''} ${b.edition ?? ''} ${b.binding ?? ''}`
        .toLowerCase()
        .includes(q);
    });

    if (sortOrder === 'default') return list;
    return [...list].sort((a, b) => {
      const pa = parsePriceNumber(a.price);
      const pb = parsePriceNumber(b.price);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return sortOrder === 'price-asc' ? pa - pb : pb - pa;
    });
  }, [
    publicBooks,
    wishlistFilterActive,
    wishlistSet,
    inStockOnly,
    discountOnly,
    publisherPickOnly,
    bindingFilter,
    effectiveCategory,
    allCatLabel,
    search,
    writerById,
    sortOrder,
  ]);

  const bookCountByWriterId = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of publicBooks) {
      map.set(b.writerId, (map.get(b.writerId) ?? 0) + 1);
    }
    return map;
  }, [publicBooks]);

  const filteredWriters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [] as Writer[];
    return publicWriters.filter((w) =>
      `${w.name} ${w.englishName ?? ''} ${w.role ?? ''} ${w.era ?? ''} ${w.birthPlace ?? ''} ${w.bio} ${w.notableWorks ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [search, publicWriters]);

  const instantMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return { books: [] as Book[], writers: [] as Writer[] };
    const matchedBooks = publicBooks
      .filter((b) => {
        const wName = writerById.get(b.writerId)?.name ?? '';
        return `${b.title} ${wName} ${b.editorName ?? ''} ${b.type} ${b.isbn ?? ''} ${b.edition ?? ''} ${b.binding ?? ''}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 6);
    const matchedWriters = filteredWriters.slice(0, 4);
    return { books: matchedBooks, writers: matchedWriters };
  }, [search, publicBooks, filteredWriters, writerById]);

  const cartCount = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const exists =
          item.kind === 'combo'
            ? publicCombos.some((c) => c.id === item.id)
            : publicBooks.some((b) => b.id === item.id);
        return exists ? sum + item.quantity : sum;
      }, 0),
    [cartItems, publicBooks, publicCombos],
  );

  const showToast = (text: string) => {
    setCartToast(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setCartToast(null);
    }, 3000);
  };

  const toggleWishlist = (bookId: string) => {
    const exists = wishlistIds.includes(bookId);
    const nextWishlisted = !exists;
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== bookId) : [bookId, ...prev.filter((id) => id !== bookId)],
    );
    showToast(exists ? 'পছন্দের তালিকা থেকে সরানো হয়েছে' : 'পছন্দের তালিকায় যোগ হয়েছে');
    if (user?.uid && !books.find((b) => b.id === bookId)?.isPreview) {
      setUserWishlistItem(user.uid, bookId, nextWishlisted).catch(() => {
        // Ignore transient offline error; local state remains updated
      });
    }
  };

  const openBookDetail = (book: Book) => {
    setSelectedBook(book);
    setRecentBookIds((prev) => [book.id, ...prev.filter((id) => id !== book.id)].slice(0, 8));
    if (!book.isPreview && typeof window !== 'undefined') {
      const nextPath = getBookPath(book.id);
      if (window.location.pathname !== nextPath || window.location.hash) {
        window.history.pushState(null, '', nextPath);
      }
    }
  };

  const closeBookDetail = () => {
    setSelectedBook(null);
    setPendingBookRouteId(null);
    if (typeof window !== 'undefined' && isBookRouteActive()) {
      const fallback = selectedWriterId ? getWriterPath(selectedWriterId) : '/';
      window.history.pushState(null, '', fallback);
    }
  };

  const handleAddToCart = (book: Book) => {
    if (book.inStock === false) return;
    setCartItems((prev) => {
      const existing = prev.find((item) => item.kind === 'book' && item.id === book.id);
      if (existing) {
        return prev.map((item) =>
          item.kind === 'book' && item.id === book.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { kind: 'book', id: book.id, quantity: 1 }];
    });
    showToast(`“${book.title}” ব্যাগে যোগ হয়েছে`);
  };

  const handleAddComboToCart = (combo: Combo) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.kind === 'combo' && item.id === combo.id);
      if (existing) {
        return prev.map((item) =>
          item.kind === 'combo' && item.id === combo.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prev, { kind: 'combo', id: combo.id, quantity: 1 }];
    });
    showToast(`“${combo.title}” ব্যাগে যোগ হয়েছে`);
  };

  const handleUpdateCartQty = (kind: 'book' | 'combo', id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.kind === kind && item.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (kind: 'book' | 'combo', id: string) => {
    setCartItems((prev) => prev.filter((item) => !(item.kind === kind && item.id === id)));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const savedBookIds = useMemo(() => new Set(bookmarks.map((bm) => bm.bookId)), [bookmarks]);
  const wishlistBooks = useMemo(
    () => publicBooks.filter((b) => wishlistSet.has(b.id)),
    [publicBooks, wishlistSet],
  );
  const savedBooks = useMemo(
    () => publicBooks.filter((b) => savedBookIds.has(b.id)),
    [publicBooks, savedBookIds],
  );

  const handleToggleBookmark = async (book: Book, writerName: string) => {
    if (!user || book.isPreview) return;
    setBookmarkBusy(true);
    try {
      const currentlySaved = savedBookIds.has(book.id);
      await toggleUserBookmark(user.uid, book, writerName, currentlySaved);
      const updated = await fetchUserBookmarks(user.uid);
      setBookmarks(updated);
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleRemoveBookmark = async (bookId: string) => {
    if (!user) return;
    const book = books.find((b) => b.id === bookId);
    if (!book) {
      setBookmarks((prev) => prev.filter((bm) => bm.bookId !== bookId));
      await toggleUserBookmark(
        user.uid,
        {
          id: bookId,
          title: '',
          writerId: '',
          type: '',
          color: '#1f5a47',
          about: '',
          note: '',
          isPublic: true,
          createdBy: user.uid,
        },
        '',
        true,
      );
      return;
    }
    await handleToggleBookmark(book, writerById.get(book.writerId)?.name ?? 'অজ্ঞাত লেখক');
  };

  const selectedWriter = useMemo(
    () => (selectedWriterId ? writerById.get(selectedWriterId) ?? null : null),
    [selectedWriterId, writerById],
  );

  const openWriterProfile = (writerId: string) => {
    setSearchFocused(false);
    setSelectedWriterId(writerId);
    const nextPath = getWriterPath(writerId);
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeWriterProfile = (scrollToWriters = true) => {
    setSelectedWriterId(null);
    if (isWriterRouteActive()) {
      window.history.pushState(null, '', '/');
    }
    if (scrollToWriters) {
      window.setTimeout(() => {
        document.getElementById('writers')?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const switchMobilePage = (
    page: MobilePage,
    opts?: { cat?: string; tab?: LibraryTabKey },
  ) => {
    setWishlistFilterActive(false);
    if (selectedWriter) {
      setSelectedWriterId(null);
    }
    const nextCat = page === 'categories' ? opts?.cat ?? activeCategory : activeCategory;
    const nextTab = page === 'library' ? opts?.tab ?? libraryTab : libraryTab;
    if (page === 'categories' && opts?.cat !== undefined) setActiveCategory(opts.cat);
    if (page === 'library' && opts?.tab !== undefined) setLibraryTab(opts.tab);
    setMobilePage(page);
    if (typeof window !== 'undefined') {
      const targetUrl = getMobilePagePath(page, {
        cat: page === 'categories' ? nextCat : undefined,
        tab: page === 'library' ? nextTab : undefined,
      });
      if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
        window.history.pushState(null, '', targetUrl);
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateHomeSection = (sectionId: string) => {
    const resolvedId =
      sectionId === 'combos' && !document.getElementById('combos') ? 'offers' : sectionId;
    const needsSwitch = Boolean(selectedWriter) || mobilePage !== 'home';
    if (needsSwitch) {
      if (selectedWriter) {
        setSelectedWriterId(null);
        window.history.pushState(null, '', `/#${resolvedId}`);
      }
      setMobilePage('home');
      window.setTimeout(() => {
        const finalId =
          resolvedId === 'combos' && !document.getElementById('combos') ? 'offers' : resolvedId;
        document.getElementById(finalId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      document.getElementById(resolvedId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCategoryNav = (catLabel: string) => {
    setWishlistFilterActive(false);
    setActiveCategory(catLabel === allCatLabel ? '' : catLabel);
    if (window.innerWidth < 768) {
      switchMobilePage('categories');
      return;
    }
    navigateHomeSection('books');
  };

  const handleNavigateBannerLink = (href: string) => {
    const trimmed = href.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('#')) {
      navigateHomeSection(trimmed.slice(1));
      return;
    }
    if (trimmed.startsWith('/writer/')) {
      const id = decodeURIComponent(trimmed.slice('/writer/'.length).split(/[/?#]/)[0] || '');
      if (id) openWriterProfile(id);
      return;
    }
    if (trimmed.startsWith('/book/')) {
      const id = decodeURIComponent(trimmed.slice('/book/'.length).split(/[/?#]/)[0] || '');
      const found = publicBooks.find((b) => b.id === id);
      if (found) openBookDetail(found);
      return;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      window.location.href = trimmed;
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    navigateHomeSection('books');
  };

  const openBookEdit = (book: Book) => {
    setAdminEditWriter(null);
    setAdminEditBook(book);
    setAdminInitialTab('books');
    setAdminOpen(true);
  };

  const openWriterEdit = (writer: Writer) => {
    setAdminEditBook(null);
    setAdminEditWriter(writer);
    setAdminInitialTab('writers');
    setAdminOpen(true);
  };

  const openAdmin = (tab: AdminTab = 'books') => {
    setAdminEditBook(null);
    setAdminEditWriter(null);
    setAdminInitialTab(tab);
    setAdminOpen(true);
  };

  const loginLabel = useMemo(() => {
    if (!user) return siteContent.brand.loginButton;
    if (isAdmin) return siteContent.brand.adminButton;
    if (isStaff) return siteContent.brand.moderatorButton;
    return user.displayName?.trim().split(/\s+/)[0] || 'অ্যাকাউন্ট';
  }, [user, isAdmin, isStaff, siteContent.brand]);

  const { brand, books: bookCopy, writers: writerCopy, contact: contactCopy, ui, toggles } =
    siteContent;
  const phoneDigits = (siteInfo.phone || '').replace(/[^\d+]/g, '');

  const showDropdown =
    searchFocused &&
    search.trim().length > 0 &&
    (instantMatches.books.length > 0 || instantMatches.writers.length > 0);

  const isDefaultView =
    !search.trim() &&
    !wishlistFilterActive &&
    !inStockOnly &&
    !discountOnly &&
    !publisherPickOnly &&
    bindingFilter === 'all' &&
    effectiveCategory === allCatLabel &&
    sortOrder === 'default';

  const renderBookCard = (book: Book) => {
    const wName = writerById.get(book.writerId)?.name ?? 'অজ্ঞাত লেখক';
    const stats = ratingByBookId.get(book.id);
    return (
      <BookCard
        key={book.id}
        book={book}
        writerName={wName}
        ratingAvg={stats ? stats.sum / stats.count : null}
        ratingCount={stats?.count ?? 0}
        isWishlisted={wishlistSet.has(book.id)}
        onOpenDetail={openBookDetail}
        onOpenWriter={openWriterProfile}
        onAddToCart={handleAddToCart}
        onToggleWishlist={toggleWishlist}
      />
    );
  };

  const searchDropdownPanel = showDropdown ? (
    <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-[var(--surface)] border border-[var(--line)] shadow-xl rounded-lg overflow-hidden z-50 max-h-[75vh] overflow-y-auto">
      {instantMatches.writers.length > 0 && (
        <div>
          <p className="px-3.5 py-1.5 text-[11px] font-medium text-[var(--muted)] bg-[var(--surface-subtle)] border-b border-[var(--line)]">
            লেখক ও পরিচিতি
          </p>
          <ul className="divide-y divide-[var(--line)]">
            {instantMatches.writers.map((w) => {
              const count = bookCountByWriterId.get(w.id) ?? 0;
              const subLine = w.role || w.era || w.bio;
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      openWriterProfile(w.id);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    {w.photoUrl ? (
                      <img
                        src={w.photoUrl}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover border border-[var(--gold)]/70 shrink-0"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[var(--deep)] text-[var(--gold)] font-display text-sm grid place-items-center shrink-0">
                        {w.name.trim()[0] || 'ল'}
                      </span>
                    )}
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-sm text-[var(--ink)] truncate">
                        {w.name}
                      </span>
                      {subLine && (
                        <span className="block text-xs text-[var(--muted)] truncate">
                          {subLine}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-[var(--gold-ink)] shrink-0 whitespace-nowrap">
                      {count > 0 ? `${toBengaliDigits(count)}টি বই` : writerCopy.viewProfileLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {instantMatches.books.length > 0 && (
        <div>
          <p className="px-3.5 py-1.5 text-[11px] font-medium text-[var(--muted)] bg-[var(--surface-subtle)] border-y border-[var(--line)]">
            বই
          </p>
          <ul className="divide-y divide-[var(--line)]">
            {instantMatches.books.map((book) => {
              const wName = writerNameById.get(book.writerId) ?? 'অজ্ঞাত লেখক';
              const priceNum = parsePriceNumber(book.price);
              return (
                <li key={book.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      openBookDetail(book);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    <span
                      className="w-7 h-10 shrink-0 rounded-[2px] border border-[var(--gold)]/70"
                      style={{ backgroundColor: book.color }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-sm text-[var(--ink)] truncate">
                        {book.title}
                      </span>
                      <span className="block text-xs text-[var(--muted)] truncate">
                        {wName} · {book.type}
                      </span>
                    </span>
                    {priceNum && (
                      <span className="text-xs font-semibold tabular-nums text-[var(--deep)] dark:text-[var(--gold)] shrink-0">
                        {formatBDT(priceNum)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  ) : null;

  const showAnnouncement =
    storefrontConfig.announcementEnabled && Boolean(storefrontConfig.announcementText.trim());

  return (
    <div id="top" className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-[var(--bg)] text-[var(--ink)] pb-20 md:pb-0">
      {/* Slim Top Announcement Bar */}
      {showAnnouncement && (
        <div className="w-full bg-[var(--deep)] text-[#f3efe5] border-b border-[var(--gold)]/40 text-[11px] sm:text-[13px]">
          <div className="max-w-[78rem] mx-auto px-3 sm:px-6 min-h-8 py-1.5 flex items-center justify-center gap-2 text-center">
            <Megaphone className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" aria-hidden="true" />
            {storefrontConfig.announcementLink?.trim() ? (
              <button
                type="button"
                onClick={() => handleNavigateBannerLink(storefrontConfig.announcementLink || '')}
                className="hover:text-[var(--gold)] transition-colors cursor-pointer"
              >
                {storefrontConfig.announcementText}
              </button>
            ) : (
              <span>{storefrontConfig.announcementText}</span>
            )}
          </div>
        </div>
      )}

      {/* Slim Brand Top Utility Bar (Rokomari-Style) */}
      <div className="w-full bg-[var(--deep)] text-[#ecf3ef] text-xs border-b border-white/10">
        <div className="max-w-[78rem] mx-auto px-3 sm:px-6 h-8 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {phoneDigits ? (
              <a
                href={`tel:${phoneDigits}`}
                className="inline-flex items-center gap-1.5 hover:text-[var(--gold)] tabular-nums whitespace-nowrap font-medium text-[11px] sm:text-xs"
              >
                <Phone className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
                <span className="truncate">হটলাইন: {siteInfo.phone}</span>
              </a>
            ) : (
              <p className="truncate">{brand.tagline}</p>
            )}
            <span className="hidden lg:inline text-white/30" aria-hidden="true">|</span>
            <p className="hidden lg:block truncate text-[#d3e2da]">{brand.tagline}</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden sm:inline-flex">
              <PWAInstallButton variant="topbar" />
            </div>
            {publicNewsEvents.length > 0 && (
              <button
                type="button"
                onClick={() => navigateHomeSection('news')}
                className="hidden sm:inline-flex items-center gap-1 hover:text-[var(--gold)] cursor-pointer whitespace-nowrap"
              >
                খবর ও ইভেন্ট
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOrderTrackCode('');
                setOrderTrackOpen(true);
              }}
              className="inline-flex items-center gap-1 hover:text-[var(--gold)] cursor-pointer whitespace-nowrap"
            >
              <PackageSearch className="w-3.5 h-3.5 text-[var(--gold)]" />
              <span>অর্ডার ট্র্যাক</span>
            </button>
            <button
              type="button"
              onClick={() => setManuscriptOpen(true)}
              className="hidden md:inline-flex items-center gap-1 hover:text-[var(--gold)] cursor-pointer whitespace-nowrap"
            >
              <Feather className="w-3 h-3 text-[var(--gold)]" />
              পাণ্ডুলিপি জমা দিন
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? ui.lightModeLabel : ui.darkModeLabel}
              className="inline-flex items-center gap-1 hover:text-[var(--gold)] cursor-pointer whitespace-nowrap"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {darkMode ? ui.lightModeLabel : ui.darkModeLabel}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Crisp Sticky White Header with Pill Search Bar */}
      <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-sm border-b border-[var(--line)]/70 shadow-[0_2px_10px_-6px_rgba(15,59,48,0.12)]">
        <div className="max-w-[78rem] mx-auto px-3 sm:px-6 h-14 sm:h-[4.6rem] flex items-center justify-between gap-2 sm:gap-6">
          <a
            href="#top"
            onClick={(e) => {
              if (selectedWriter || mobilePage !== 'home') {
                e.preventDefault();
                switchMobilePage('home');
              }
            }}
            className="inline-flex items-center gap-2 sm:gap-3 font-display text-[1.1rem] sm:text-[1.5rem] text-[var(--deep)] dark:text-[var(--gold)] whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            {toggles.showLogoInHeader && (
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white p-0.5 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
                <img
                  src={brand.logoUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain"
                />
              </span>
            )}
            <span className="hidden xs:inline sm:inline">{brand.brandName}</span>
            <span className="xs:hidden sm:hidden">বর্ণবীজ</span>
          </a>

          {/* Rounded Pill Search Bar */}
          <div ref={searchContainerRef} className="flex-1 min-w-0 max-w-2xl relative">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center rounded-full border border-[var(--deep)]/45 dark:border-[var(--gold)]/55 bg-[var(--surface)] p-0.5 sm:p-1 focus-within:border-[var(--deep)] dark:focus-within:border-[var(--gold)] focus-within:ring-2 focus-within:ring-[var(--deep)]/15 transition-all"
            >
              <div className="relative flex-1 min-w-0">
                <input
                  type="search"
                  value={search}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder={bookCopy.searchPlaceholder}
                  aria-label={bookCopy.searchPlaceholder}
                  className="w-full h-8 sm:h-9 pl-3 sm:pl-4 pr-7 sm:pr-9 text-xs sm:text-sm bg-transparent text-[var(--ink)] border-0 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="খুঁজুন মুছে ফেলুন"
                    onClick={() => setSearch('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                aria-label="খুঁজুন"
                className="h-8 sm:h-9 px-2.5 sm:px-5 bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] rounded-full inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium cursor-pointer transition-colors shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">খুঁজুন</span>
              </button>
            </form>

            {searchDropdownPanel}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                setAccountOpen(true);
              }}
              className="inline-flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-2 text-sm text-[var(--ink)] hover:text-[var(--deep)] dark:hover:text-[var(--gold)] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={loginLabel}
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">{loginLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  switchMobilePage('library');
                  return;
                }
                setWishlistFilterActive((prev) => {
                  const next = !prev;
                  if (next) navigateHomeSection('books');
                  return next;
                });
              }}
              aria-pressed={wishlistFilterActive}
              aria-label={`পছন্দের তালিকা (${toBengaliDigits(wishlistIds.length)})`}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-sm border rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wishlistFilterActive
                  ? 'border-[#b83227] bg-[#b83227] text-white'
                  : 'border-[var(--line)] text-[var(--ink)] hover:border-[#b83227] hover:text-[#b83227]'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${
                  wishlistFilterActive ? 'fill-white' : 'text-[#b83227] dark:text-[#f0958b]'
                }`}
              />
              <span className="hidden lg:inline">পছন্দ</span>
              {wishlistIds.length > 0 && (
                <span
                  className={`min-w-[1.2rem] h-4.5 px-1 rounded-full text-[10.5px] font-semibold inline-flex items-center justify-center tabular-nums ${
                    wishlistFilterActive ? 'bg-white text-[#b83227]' : 'bg-[#b83227]/15 text-[#b83227] dark:text-[#f0958b]'
                  }`}
                >
                  {toBengaliDigits(wishlistIds.length)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`বইয়ের ব্যাগ (${toBengaliDigits(cartCount)})`}
              className="relative inline-flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-2 text-sm text-[var(--ink)] border border-[var(--line)] hover:border-[var(--deep)] dark:hover:border-[var(--gold)] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[var(--deep)] dark:text-[var(--gold)]" />
              <span className="hidden sm:inline">ব্যাগ</span>
              {cartCount > 0 && (
                <span className="min-w-[1.15rem] h-4.5 px-1 rounded-full bg-[#c9382b] text-white text-[10.5px] font-semibold inline-flex items-center justify-center tabular-nums">
                  {toBengaliDigits(cartCount)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Clean White Sub-Navigation Bar with "সকল ক্যাটাগরি" Dropdown */}
      <nav
        aria-label="বিভাগ ও মেনু"
        className="bg-[var(--surface)] text-[var(--ink)] border-b border-[var(--line)] relative z-30"
      >
        <div className="max-w-[78rem] mx-auto px-3 sm:px-6 h-11 sm:h-12 flex items-center gap-3 sm:gap-6 min-w-0">
          {toggles.showBooksSection && (
            <div ref={catDropdownRef} className="relative shrink-0">
              <button
                type="button"
                aria-expanded={allCatOpen}
                onClick={() => setAllCatOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--deep)] hover:text-white border border-[var(--line)] text-xs sm:text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Menu className="w-3.5 h-3.5" />
                <span>সকল ক্যাটাগরি</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${allCatOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {allCatOpen && (
                <div className="absolute left-0 top-[calc(100%+8px)] w-64 sm:w-80 bg-[var(--surface)] border border-[var(--line)] rounded-lg shadow-2xl p-3 z-50 grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {categoryEntries.map((cat) => {
                    const active = effectiveCategory === cat.label;
                    return (
                      <button
                        key={cat.label}
                        type="button"
                        onClick={() => {
                          setAllCatOpen(false);
                          handleSelectCategoryNav(cat.label);
                        }}
                        className={`px-3 py-2 rounded-md text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--deep)] text-white'
                            : 'hover:bg-[var(--surface-subtle)] text-[var(--ink)]'
                        }`}
                      >
                        <span className="truncate">{cat.label}</span>
                        <span
                          className={`text-[10.5px] tabular-nums ${
                            active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {toBengaliDigits(cat.count)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex-1 min-w-0 flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar text-[13px] sm:text-sm h-full">
            {toggles.showBooksSection &&
              categoryEntries.slice(0, 6).map((cat) => {
                const isSelected = !selectedWriter && effectiveCategory === cat.label;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => handleSelectCategoryNav(cat.label)}
                    className={`whitespace-nowrap shrink-0 h-full border-b-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[var(--deep)] dark:border-[var(--gold)] text-[var(--deep)] dark:text-[var(--gold)] font-semibold'
                        : 'border-transparent text-[var(--ink)]/85 hover:text-[var(--deep)] dark:hover:text-[var(--gold)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}

            <button
              type="button"
              onClick={() => navigateHomeSection('offers')}
              className="whitespace-nowrap shrink-0 h-full border-b-2 border-transparent text-[#7a2c24] dark:text-[#f0b4a9] font-medium hover:opacity-80 transition-opacity cursor-pointer"
            >
              বাক্স ভর্তি বই ও অফার
            </button>

            {toggles.showWritersSection && (
              <button
                type="button"
                onClick={() => navigateHomeSection('writers')}
                className="whitespace-nowrap shrink-0 h-full border-b-2 border-transparent text-[var(--ink)]/85 hover:text-[var(--deep)] dark:hover:text-[var(--gold)] transition-colors cursor-pointer"
              >
                {brand.navWriters}
              </button>
            )}

            <button
              type="button"
              onClick={() => setManuscriptOpen(true)}
              className="whitespace-nowrap shrink-0 h-full border-b-2 border-transparent text-[var(--gold-ink)] font-medium hover:opacity-80 transition-opacity cursor-pointer"
            >
              পাণ্ডুলিপি জমা
            </button>

            {toggles.showContactSection && (
              <button
                type="button"
                onClick={() => navigateHomeSection('contact')}
                className="whitespace-nowrap shrink-0 h-full border-b-2 border-transparent text-[var(--ink)]/85 hover:text-[var(--deep)] dark:hover:text-[var(--gold)] transition-colors cursor-pointer"
              >
                {brand.navContact}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      {selectedWriter ? (
        <main className="flex-1 w-full">
          <WriterProfilePage
            writer={selectedWriter}
            allWriters={publicWriters}
            books={publicBooks}
            content={siteContent}
            isAdmin={isStaff}
            onBack={() => closeWriterProfile(true)}
            onSelectWriter={openWriterProfile}
            onSelectBook={openBookDetail}
            onEditWriter={openWriterEdit}
            onAddToCart={handleAddToCart}
          />
        </main>
      ) : mobilePage === 'categories' ? (
        <CategoriesPageView
          categories={categoryEntries}
          allCategoryLabel={allCatLabel}
          activeCategory={activeCategory}
          books={publicBooks}
          filteredBooks={filteredBooks}
          search={search}
          sortOrder={sortOrder}
          bindingFilter={bindingFilter}
          inStockOnly={inStockOnly}
          discountOnly={discountOnly}
          publisherPickOnly={publisherPickOnly}
          loading={loadingCatalog}
          renderBookCard={renderBookCard}
          onBackHome={() => switchMobilePage('home')}
          onSelectCategory={(label) => {
            setWishlistFilterActive(false);
            const nextCat = label === allCatLabel ? '' : label;
            setActiveCategory(nextCat);
            if (typeof window !== 'undefined') {
              window.history.replaceState(
                null,
                '',
                getMobilePagePath('categories', { cat: nextCat || undefined }),
              );
            }
          }}
          onSearchChange={setSearch}
          onSortChange={setSortOrder}
          onBindingChange={setBindingFilter}
          onToggleInStock={() => setInStockOnly((prev) => !prev)}
          onToggleDiscount={() => setDiscountOnly((prev) => !prev)}
          onTogglePublisherPick={() => setPublisherPickOnly((prev) => !prev)}
          onResetFilters={() => {
            setSearch('');
            setWishlistFilterActive(false);
            setInStockOnly(false);
            setDiscountOnly(false);
            setPublisherPickOnly(false);
            setBindingFilter('all');
            setActiveCategory('');
            setSortOrder('default');
            if (typeof window !== 'undefined') {
              window.history.replaceState(null, '', '/categories');
            }
          }}
        />
      ) : mobilePage === 'library' ? (
        <ELibraryPageView
          wishlistBooks={wishlistBooks}
          savedBooks={savedBooks}
          recentBooks={recentBooks}
          cloudOrders={userOrders}
          activeTab={libraryTab}
          onTabChange={(nextTab) => {
            setLibraryTab(nextTab);
            if (typeof window !== 'undefined') {
              window.history.replaceState(null, '', getMobilePagePath('library', { tab: nextTab }));
            }
          }}
          writers={publicWriters}
          siteContent={siteContent}
          siteInfo={siteInfo}
          renderBookCard={renderBookCard}
          onBackHome={() => switchMobilePage('home')}
          onBrowseCategories={() => switchMobilePage('categories')}
          onOpenAccount={() => {
            clearAuthError();
            setAccountOpen(true);
          }}
          onOpenTracking={(code) => {
            setOrderTrackCode(code);
            setOrderTrackOpen(true);
          }}
          isSignedIn={Boolean(user)}
        />
      ) : (
        <main className="flex-1 w-full pb-16">
          {/* Dynamic Homepage Slider */}
          <HeroSlider
            content={siteContent}
            customBanners={publicHeroBanners}
            hasCombos={publicCombos.length > 0}
            hasNewReleases={newReleaseBooks.length > 0}
            onExploreBooks={() => navigateHomeSection('books')}
            onExploreWriters={() => navigateHomeSection('writers')}
            onExploreCombos={() => navigateHomeSection('offers')}
            onOpenManuscript={() => setManuscriptOpen(true)}
            onNavigateLink={handleNavigateBannerLink}
          />

          <div className="max-w-[78rem] mx-auto px-4 sm:px-6">
            {catalogNotice && (
              <div className="mt-6 px-4 py-3 text-sm border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
                {catalogNotice}
              </div>
            )}

            {/* Rokomari-Style Visual "বিভাগ অনুযায়ী খুঁজুন" Strip */}
            {isDefaultView && toggles.showBooksSection && (
              <CategoryVisualStrip
                categories={categoryEntries}
                allCategoryLabel={allCatLabel}
                books={publicBooks}
                onSelectCategory={handleSelectCategoryNav}
              />
            )}

            {/* "নতুন প্রকাশনা" (New Releases) section */}
            {isDefaultView && publicBooks.length > 0 && (
              <section aria-labelledby="new-release-heading" className="pt-6 sm:pt-8">
                <div className="flex items-center justify-between mb-3">
                  <h3
                    id="new-release-heading"
                    className="font-display font-bold text-lg sm:text-xl text-[var(--ink)]"
                  >
                    নতুন প্রকাশনা
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('');
                      navigateHomeSection('books');
                    }}
                    className="text-xs sm:text-sm font-semibold text-[var(--deep)] dark:text-[var(--gold)] hover:underline cursor-pointer inline-flex items-center gap-0.5"
                  >
                    <span>সব দেখুন</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-4">
                  {(newReleaseBooks.length >= 3 ? newReleaseBooks.slice(0, 6) : publicBooks.slice(0, 6)).map((b) => (
                    <BookCard
                      key={b.id}
                      book={b}
                      writerName={writerById.get(b.writerId)?.name ?? 'অজ্ঞাত লেখক'}
                      ratingAvg={ratingByBookId.get(b.id)?.sum ? (ratingByBookId.get(b.id)!.sum / ratingByBookId.get(b.id)!.count) : null}
                      ratingCount={ratingByBookId.get(b.id)?.count ?? 0}
                      isWishlisted={wishlistSet.has(b.id)}
                      size="compact"
                      onOpenDetail={openBookDetail}
                      onOpenWriter={openWriterProfile}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={toggleWishlist}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* "সেরা বিক্রিত বই" Bestseller Banner Card matching Image 2 */}
            {isDefaultView && (
              <BestsellerBanner books={publicBooks} onOpenBook={openBookDetail} />
            )}

            {/* "বিশেষ অফার ও প্যাকেজ" Tier Carousel matching Image 2 */}
            {isDefaultView && publicBooks.length > 0 && (
              <BookShelfCarousel
                books={publicBooks}
                combos={publicCombos}
                writerNameById={writerNameById}
                ratingByBookId={ratingByBookId}
                onOpenBook={openBookDetail}
                onAddBook={handleAddToCart}
                onAddCombo={handleAddComboToCart}
              />
            )}

            {/* Rokomari-Style Multi-Column Category Leaderboard */}
            {isDefaultView && toggles.showBooksSection && (
              <CategoryLeaderboard
                categories={categoryEntries}
                allCategoryLabel={allCatLabel}
                books={publicBooks}
                writers={publicWriters}
                ratingByBookId={ratingByBookId}
                onOpenBook={openBookDetail}
                onOpenWriter={openWriterProfile}
                onSeeMoreCategory={handleSelectCategoryNav}
              />
            )}

            {/* Publisher's Own Shelf (বর্ণবীজ প্রকাশনীর নিজস্ব সংগ্রহ) */}
            {publisherPickBooks.length > 0 && isDefaultView && toggles.showBooksSection && (
              <section aria-labelledby="publisher-shelf-heading" className="pt-12 sm:pt-14">
                <SectionHeading
                  id="publisher-shelf-heading"
                  title="বর্ণবীজ প্রকাশনীর নিজস্ব সংগ্রহ"
                />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                  {publisherPickBooks.slice(0, 4).map(renderBookCard)}
                </div>
              </section>
            )}

            {/* Bestseller Shelf (when tagged books exist on default view) */}
            {bestsellerBooks.length > 0 && isDefaultView && toggles.showBooksSection && (
              <section aria-labelledby="bestseller-heading" className="pt-12 sm:pt-14">
                <SectionHeading id="bestseller-heading" title="বেস্টসেলার বই" />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                  {bestsellerBooks.slice(0, 4).map(renderBookCard)}
                </div>
              </section>
            )}

            {/* Pre-order Shelf */}
            {preOrderBooks.length > 0 && isDefaultView && toggles.showBooksSection && (
              <section aria-labelledby="preorder-heading" className="pt-12 sm:pt-14">
                <SectionHeading id="preorder-heading" title="প্রি-অর্ডার চলছে" />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                  {preOrderBooks.slice(0, 4).map(renderBookCard)}
                </div>
              </section>
            )}

            {/* Main Filterable Books Catalog */}
            {toggles.showBooksSection && (
              <section id="books" aria-labelledby="books-heading" className="pt-12 sm:pt-14">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <h2
                    id="books-heading"
                    className="font-display text-2xl sm:text-[1.95rem] text-[var(--ink)]"
                  >
                    {bookCopy.heading}
                  </h2>

                  <div className="flex items-center gap-3">
                    <select
                      aria-label="বই সাজান"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                      className="h-9 px-3 text-xs sm:text-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none cursor-pointer"
                    >
                      <option value="default">সাধারণ ক্রম</option>
                      <option value="price-asc">দাম: কম থেকে বেশি</option>
                      <option value="price-desc">দাম: বেশি থেকে কম</option>
                    </select>

                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => openAdmin('books')}
                        className="inline-flex items-center gap-1.5 h-9 px-3 text-xs sm:text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Settings2 className="w-4 h-4" />
                        {bookCopy.manageButton}
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Category Row */}
                <div
                  className="flex flex-wrap items-center gap-2 mb-3 pb-3 border-b border-[var(--line)]"
                  role="group"
                  aria-label="বিভাগ অনুযায়ী ফিল্টার"
                >
                  {categoryEntries.map((cat) => {
                    const active = effectiveCategory === cat.label;
                    return (
                      <button
                        key={cat.label}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveCategory(cat.label === allCatLabel ? '' : cat.label)}
                        className={`px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
                          active
                            ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                            : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          ({toBengaliDigits(cat.count)})
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    aria-pressed={wishlistFilterActive}
                    onClick={() => setWishlistFilterActive((prev) => !prev)}
                    className={`px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                      wishlistFilterActive
                        ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        wishlistFilterActive ? 'fill-white' : 'text-[var(--accent)]'
                      }`}
                    />
                    <span>পছন্দ</span>
                    <span className="text-[11px] tabular-nums opacity-80">
                      ({toBengaliDigits(wishlistIds.length)})
                    </span>
                  </button>
                </div>

                {/* Compact Secondary Attribute Filters: Binding, Stock, Discount, Publisher Shelf */}
                <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-[var(--line)] text-xs sm:text-[13px]">
                  <select
                    aria-label="বাঁধাই অনুযায়ী ফিল্টার"
                    value={bindingFilter}
                    onChange={(e) =>
                      setBindingFilter(e.target.value as 'all' | 'hardcover' | 'paperback')
                    }
                    className="h-8 px-2.5 bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none cursor-pointer"
                  >
                    <option value="all">সব বাঁধাই</option>
                    <option value="hardcover">হার্ডকভার</option>
                    <option value="paperback">পেপারব্যাক</option>
                  </select>

                  <button
                    type="button"
                    aria-pressed={inStockOnly}
                    onClick={() => setInStockOnly((prev) => !prev)}
                    className={`h-8 px-3 border rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      inStockOnly
                        ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    স্টকে আছে
                  </button>

                  <button
                    type="button"
                    aria-pressed={discountOnly}
                    onClick={() => setDiscountOnly((prev) => !prev)}
                    className={`h-8 px-3 border rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      discountOnly
                        ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    ছাড়ের বই
                  </button>

                  <button
                    type="button"
                    aria-pressed={publisherPickOnly}
                    onClick={() => setPublisherPickOnly((prev) => !prev)}
                    className={`h-8 px-3 border rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                      publisherPickOnly
                        ? 'bg-[var(--deep)] text-white border-[var(--deep)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    বর্ণবীজ সংগ্রহ
                  </button>

                  {(search.trim() ||
                    wishlistFilterActive ||
                    inStockOnly ||
                    discountOnly ||
                    publisherPickOnly ||
                    bindingFilter !== 'all' ||
                    effectiveCategory !== allCatLabel) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setWishlistFilterActive(false);
                        setInStockOnly(false);
                        setDiscountOnly(false);
                        setPublisherPickOnly(false);
                        setBindingFilter('all');
                        setActiveCategory('');
                        setSortOrder('default');
                      }}
                      className="text-xs text-[var(--gold-ink)] hover:underline px-2 cursor-pointer"
                    >
                      {bookCopy.resetFilterLabel}
                    </button>
                  )}
                </div>

                {search.trim() && (
                  <p className="text-sm text-[var(--muted)] mb-5">
                    “{search.trim()}” — {toBengaliDigits(filteredWriters.length)}জন লেখক ও{' '}
                    {toBengaliDigits(filteredBooks.length)}টি বই পাওয়া গেছে
                  </p>
                )}

                {search.trim() && filteredWriters.length > 0 && (
                  <div className="mb-8 space-y-3">
                    <h3 className="font-display text-lg text-[var(--ink)] flex items-center gap-2">
                      <Feather className="w-4 h-4 text-[var(--gold-ink)]" />
                      <span>লেখক পরিচিতি ({toBengaliDigits(filteredWriters.length)})</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredWriters.map((writer) => {
                        const count = bookCountByWriterId.get(writer.id) ?? 0;
                        const subBits = [writer.role, writer.era, writer.birthPlace].filter(Boolean);
                        return (
                          <button
                            key={writer.id}
                            type="button"
                            onClick={() => openWriterProfile(writer.id)}
                            className="group bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] p-4 sm:p-5 text-left transition-colors cursor-pointer flex items-start gap-4"
                          >
                            <AuthorCircle name={writer.name} photoUrl={writer.photoUrl} size="sm" />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h4 className="font-display text-lg text-[var(--ink)] group-hover:text-[var(--gold-ink)] transition-colors">
                                  {writer.name}
                                </h4>
                                <span className="text-xs text-[var(--gold-ink)] shrink-0">
                                  {toBengaliDigits(count)}টি বই
                                </span>
                              </div>
                              {subBits.length > 0 && (
                                <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
                                  {subBits.join(' · ')}
                                </p>
                              )}
                              {writer.bio && (
                                <p className="text-xs sm:text-sm text-[var(--ink)]/85 mt-2 line-clamp-2 leading-relaxed">
                                  {writer.bio}
                                </p>
                              )}
                              <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--gold-ink)]">
                                বিস্তারিত জীবনী ও বই দেখুন
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {loadingCatalog ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse py-3">
                        <div className="aspect-[2/3] w-[82%] max-w-[11rem] mx-auto bg-[var(--line)]/50 rounded-[2px]" />
                        <div className="h-4 w-3/4 bg-[var(--line)]/50 mt-4 mx-auto" />
                        <div className="h-3 w-1/2 bg-[var(--line)]/40 mt-2 mx-auto" />
                      </div>
                    ))}
                  </div>
                ) : filteredBooks.length === 0 ? (
                  search.trim() && filteredWriters.length > 0 ? (
                    <p className="text-sm text-[var(--muted)] py-4 border-t border-[var(--line)]">
                      এই অনুসন্ধানে আলাদা কোনো বই তালিকাভুক্ত পাওয়া যায়নি—উপরের লেখক পরিচিতি দেখুন।
                    </p>
                  ) : (
                    <div className="py-12 text-center border border-[var(--line)] bg-[var(--surface)]">
                      <p className="text-[var(--muted)] mb-4">{bookCopy.emptyMessage}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setWishlistFilterActive(false);
                          setInStockOnly(false);
                          setDiscountOnly(false);
                          setPublisherPickOnly(false);
                          setBindingFilter('all');
                          setActiveCategory('');
                          setSortOrder('default');
                        }}
                        className="px-4 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] rounded-[2px] hover:bg-[var(--gold)]/10 cursor-pointer"
                      >
                        {bookCopy.resetFilterLabel}
                      </button>
                    </div>
                  )
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                      {(isDefaultView && !showAllCatalogBooks && filteredBooks.length > 12
                        ? filteredBooks.slice(0, 12)
                        : filteredBooks
                      ).map(renderBookCard)}
                    </div>

                    {isDefaultView && filteredBooks.length > 12 && (
                      <div className="mt-8 text-center">
                        <button
                          type="button"
                          onClick={() => setShowAllCatalogBooks((prev) => !prev)}
                          className="px-6 py-2.5 text-sm font-medium border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] transition-colors cursor-pointer"
                        >
                          {showAllCatalogBooks
                            ? 'সংক্ষেপে দেখুন'
                            : `আরও বই দেখুন (${toBengaliDigits(filteredBooks.length - 12)}টি)`}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {!hasLiveData && isStaff && !loadingCatalog && (
                  <p className="mt-6 text-sm text-[var(--muted)]">
                    দ্রষ্টব্য: বর্তমানে খসড়ার নমুনা তালিকা দেখানো হচ্ছে। স্থায়ীভাবে সংরক্ষণ ও সম্পাদনার জন্য{' '}
                    <button
                      type="button"
                      onClick={() => openAdmin('books')}
                      className="underline text-[var(--gold-ink)] cursor-pointer"
                    >
                      প্রকাশনী ব্যবস্থাপনা
                    </button>{' '}
                    খুলুন।
                  </p>
                )}
              </section>
            )}

            {/* Circular Authors Showcase Strip */}
            {toggles.showWritersSection && (
              <section id="writers" aria-labelledby="writers-heading" className="pt-16 sm:pt-20">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <h2
                    id="writers-heading"
                    className="font-display text-2xl sm:text-[1.95rem] text-[var(--ink)]"
                  >
                    {writerCopy.heading}
                  </h2>
                  {isStaff && (
                    <button
                      type="button"
                      onClick={() => openAdmin('writers')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Settings2 className="w-4 h-4" />
                      {writerCopy.manageButton}
                    </button>
                  )}
                </div>
                <div className="w-full h-px bg-[var(--gold)]/70 mb-7" aria-hidden="true" />

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
                  {publicWriters.map((writer) => {
                    const count = publicBooks.filter((b) => b.writerId === writer.id).length;
                    return (
                      <button
                        key={writer.id}
                        type="button"
                        onClick={() => openWriterProfile(writer.id)}
                        className="group bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] p-5 text-center transition-all hover:shadow-[0_10px_24px_-12px_rgba(15,59,48,0.2)] cursor-pointer flex flex-col items-center"
                      >
                        <AuthorCircle name={writer.name} photoUrl={writer.photoUrl} />
                        <h3 className="font-display text-lg text-[var(--ink)] group-hover:text-[var(--gold-ink)] transition-colors mt-3.5 leading-snug">
                          {writer.name}
                        </h3>
                        {(writer.role || writer.era) && (
                          <p className="text-xs text-[var(--muted)] mt-1 line-clamp-1">
                            {writer.role || writer.era}
                          </p>
                        )}
                        <p className="text-xs text-[var(--gold-ink)] mt-2 inline-flex items-center gap-1">
                          {count > 0 ? `${toBengaliDigits(count)}টি বই` : writerCopy.viewProfileLabel}
                          <ArrowRight className="w-3 h-3" />
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Recently Viewed Shelf */}
            {recentBooks.length > 0 && isDefaultView && toggles.showBooksSection && (
              <section aria-labelledby="recent-heading" className="pt-14 sm:pt-16">
                <SectionHeading id="recent-heading" title="সম্প্রতি দেখেছেন" />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7 sm:gap-y-12">
                  {recentBooks.map(renderBookCard)}
                </div>
              </section>
            )}

            {/* News & Events Section */}
            {publicNewsEvents.length > 0 && isDefaultView && (
              <div className="-mx-4 sm:-mx-6 pt-4">
                <NewsEventsSection items={publicNewsEvents} />
              </div>
            )}

            {/* About Section */}
            {toggles.showAboutSection && (
              <section id="about" aria-labelledby="about-heading" className="pt-16 sm:pt-20">
                <SectionHeading id="about-heading" title={contactCopy.aboutHeading} />

                <div
                  className={`bg-[var(--surface)] border border-[var(--line)] border-t-2 border-t-[var(--gold)] p-6 sm:p-8 grid grid-cols-1 gap-7 sm:gap-10 items-center ${
                    toggles.showLogoInAbout ? 'md:grid-cols-[14rem_1fr]' : 'md:grid-cols-1'
                  }`}
                >
                  {toggles.showLogoInAbout && (
                    <div className="bg-white border border-[#e3e8e5] p-5 flex items-center justify-center max-w-[14rem] w-full mx-auto md:mx-0">
                      <img
                        src={brand.logoUrl}
                        alt={`${brand.brandName} — ${brand.tagline}`}
                        className="w-full aspect-square object-contain"
                      />
                    </div>
                  )}
                  <div className="space-y-4">
                    <p className="text-[1.03rem] leading-[1.85] text-[var(--ink)] whitespace-pre-line">
                      {siteInfo.about}
                    </p>
                    <button
                      type="button"
                      onClick={() => setManuscriptOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors cursor-pointer"
                    >
                      <Feather className="w-4 h-4" />
                      আপনার পাণ্ডুলিপি জমা দিন
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Contact Section */}
            {toggles.showContactSection && (
              <section id="contact" aria-labelledby="contact-heading" className="pt-16 sm:pt-20">
                <SectionHeading id="contact-heading" title={contactCopy.contactHeading} />

                <div className="bg-[var(--surface)] border border-[var(--line)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-start">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-6 text-[0.96rem]">
                    <div className="pt-3 border-t border-[var(--line)]">
                      <dt className="text-xs text-[var(--muted)] mb-1">{contactCopy.addressLabel}</dt>
                      <dd className="text-[var(--ink)]">{siteInfo.address}</dd>
                    </div>

                    <div className="pt-3 border-t border-[var(--line)]">
                      <dt className="text-xs text-[var(--muted)] mb-1">{contactCopy.emailLabel}</dt>
                      <dd className="break-words">
                        {siteInfo.email.includes('@') ? (
                          <a
                            href={`mailto:${siteInfo.email}`}
                            className="text-[var(--ink)] hover:text-[var(--gold-ink)] transition-colors"
                          >
                            {siteInfo.email}
                          </a>
                        ) : (
                          <span className="text-[var(--muted)]">{siteInfo.email}</span>
                        )}
                      </dd>
                    </div>

                    <div className="pt-3 border-t border-[var(--line)]">
                      <dt className="text-xs text-[var(--muted)] mb-1">{contactCopy.phoneLabel}</dt>
                      <dd className="tabular-nums">
                        {/[0-9]/.test(siteInfo.phone) ? (
                          <a
                            href={`tel:${phoneDigits}`}
                            className="text-[var(--ink)] hover:text-[var(--gold-ink)] transition-colors"
                          >
                            {siteInfo.phone}
                          </a>
                        ) : (
                          <span className="text-[var(--ink)]">{siteInfo.phone}</span>
                        )}
                      </dd>
                    </div>

                    {siteInfo.founder?.trim() && (
                      <div className="pt-3 border-t border-[var(--line)] sm:col-span-2 md:col-span-2">
                        <dt className="text-xs text-[var(--muted)] mb-1">
                          প্রতিষ্ঠাতা-পরিচালক &amp; প্রকাশক
                        </dt>
                        <dd className="text-[var(--ink)] font-medium">{siteInfo.founder}</dd>
                      </div>
                    )}

                    {siteInfo.facebookName?.trim() && (
                      <div className="pt-3 border-t border-[var(--line)]">
                        <dt className="text-xs text-[var(--muted)] mb-1">ফেইসবুক</dt>
                        <dd className="text-[var(--ink)]">
                          {siteInfo.facebookUrl?.trim() ? (
                            <a
                              href={siteInfo.facebookUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 hover:text-[var(--gold-ink)] transition-colors"
                            >
                              {siteInfo.facebookName}
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span>{siteInfo.facebookName}</span>
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {toggles.showBlogButton && siteInfo.blogUrl && (
                    <div className="pt-3 border-t border-[var(--line)] lg:border-t-0">
                      <a
                        href={siteInfo.blogUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm border border-[var(--gold)] text-[var(--ink)] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors whitespace-nowrap shrink-0"
                      >
                        {contactCopy.blogButtonLabel}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              </section>
            )}
            {/* Publication House Heritage & Ledger Strip */}
            <PublicationHeritageStrip
              brandName={brand.brandName}
              siteInfo={siteInfo}
              bookCount={publicBooks.length}
              writerCount={publicWriters.length}
              categoryCount={Math.max(0, categoryEntries.length - 1)}
              onOpenManuscript={() => setManuscriptOpen(true)}
              onExploreWriters={() => navigateHomeSection('writers')}
            />
          </div>
        </main>
      )}

      {/* Rich Multi-Column Footer + Floating Quick Contact */}
      <StoreFooter
        siteContent={siteContent}
        siteInfo={siteInfo}
        categories={categoryEntries.map((c) => c.label)}
        darkMode={darkMode}
        isAdmin={isAdmin}
        onToggleTheme={toggleTheme}
        onOpenAdmin={() => openAdmin('cms-brand')}
        onSelectCategory={handleSelectCategoryNav}
        onNavigateSection={navigateHomeSection}
        onOpenManuscript={() => setManuscriptOpen(true)}
        onOpenOrderTrack={() => {
          setOrderTrackCode('');
          setOrderTrackOpen(true);
        }}
        onOpenPolicy={(tab) => {
          setPolicyTab(tab);
          setPolicyOpen(true);
        }}
      />

      {/* Offline / Online Network Status Indicator */}
      <OfflineIndicator />

      {/* Brief Add-to-Bag Toast */}
      {cartToast && (
        <div
          role="status"
          className="fixed bottom-[8.25rem] right-3.5 md:bottom-20 md:right-5 z-50 bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] px-4 py-3 shadow-xl rounded-[2px] flex items-center gap-4 text-sm modal-panel"
        >
          <span>{cartToast}</span>
          <button
            type="button"
            onClick={() => {
              setCartToast(null);
              setCartOpen(true);
            }}
            className="text-[var(--gold)] font-medium hover:underline cursor-pointer whitespace-nowrap"
          >
            ব্যাগ দেখুন
          </button>
        </div>
      )}

      {/* Rokomari-Style Mobile Bottom Navigation Bar */}
      {!adminOpen &&
        !cartOpen &&
        !accountOpen &&
        !orderTrackOpen &&
        !policyOpen &&
        !manuscriptOpen &&
        !selectedBook &&
        !lookInsideBook && (
          <MobileBottomNav
            cartCount={cartCount}
            wishlistCount={wishlistIds.length}
            activePage={mobilePage}
            onHome={() => switchMobilePage('home')}
            onCategories={() => switchMobilePage('categories')}
            onWishlist={() => switchMobilePage('library')}
            onCart={() => setCartOpen(true)}
            onAccount={() => {
              clearAuthError();
              setAccountOpen(true);
            }}
          />
        )}

      {/* Modals & Drawers */}
      <CartDrawer
        open={cartOpen}
        items={cartItems}
        books={publicBooks}
        combos={publicCombos}
        writerNameById={writerNameById}
        siteInfo={siteInfo}
        siteContent={siteContent}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        userId={user?.uid}
        userEmail={user?.email ?? undefined}
        onOrderPlaced={() => {
          if (user?.uid) {
            void refreshUserOrders(user.uid);
          }
        }}
        onOpenTracking={(code) => {
          setOrderTrackCode(code);
          setOrderTrackOpen(true);
        }}
        onOpenPolicy={(tab) => {
          setPolicyTab(tab);
          setPolicyOpen(true);
        }}
      />

      <OrderTrackingModal
        open={orderTrackOpen}
        initialOrderCode={orderTrackCode}
        siteContent={siteContent}
        siteInfo={siteInfo}
        onClose={() => setOrderTrackOpen(false)}
      />

      <PolicyModal
        open={policyOpen}
        initialTab={policyTab}
        siteContent={siteContent}
        siteInfo={siteInfo}
        onClose={() => setPolicyOpen(false)}
      />

      <BookDetailModal
        book={selectedBook}
        writer={selectedBook ? writerById.get(selectedBook.writerId) ?? null : null}
        allBooks={publicBooks}
        content={siteContent}
        reviews={reviews}
        questions={bookQuestions}
        isSaved={selectedBook ? savedBookIds.has(selectedBook.id) : false}
        isWishlisted={selectedBook ? wishlistSet.has(selectedBook.id) : false}
        isAdmin={isStaff}
        isSignedIn={Boolean(user)}
        bookmarkBusy={bookmarkBusy}
        onClose={closeBookDetail}
        onToggleBookmark={handleToggleBookmark}
        onToggleWishlist={toggleWishlist}
        onEditBook={openBookEdit}
        onViewWriter={openWriterProfile}
        onSelectBook={openBookDetail}
        onAddToCart={handleAddToCart}
        onOpenLookInside={(book) => setLookInsideBook(book)}
      />

      <LookInsideModal
        book={lookInsideBook}
        writerName={lookInsideBook ? writerNameById.get(lookInsideBook.writerId) ?? 'অজ্ঞাত লেখক' : ''}
        onClose={() => setLookInsideBook(null)}
        onAddToCart={handleAddToCart}
      />

      <ManuscriptModal open={manuscriptOpen} onClose={() => setManuscriptOpen(false)} />

      <AccountModal
        open={accountOpen}
        user={user}
        role={role}
        content={siteContent}
        siteInfo={siteInfo}
        books={publicBooks}
        wishlistIds={wishlistIds}
        isPrimaryAdmin={isPrimaryAdmin}
        signingIn={signingIn}
        authError={authError}
        bookmarks={bookmarks}
        cloudOrders={userOrders}
        darkMode={darkMode}
        onClose={() => setAccountOpen(false)}
        onSignIn={signInWithGoogle}
        onLogOut={logOut}
        onOpenAdmin={() => openAdmin('books')}
        onToggleTheme={toggleTheme}
        onSelectBookmark={(bookId) => {
          const found = books.find((b) => b.id === bookId);
          if (found) openBookDetail(found);
        }}
        onRemoveBookmark={handleRemoveBookmark}
        onToggleWishlist={toggleWishlist}
        onOpenTracking={(code) => {
          setOrderTrackCode(code);
          setOrderTrackOpen(true);
        }}
      />

      <AdminStudioModal
        open={adminOpen}
        isAdmin={isAdmin}
        initialTab={adminInitialTab}
        initialEditBook={adminEditBook}
        initialEditWriter={adminEditWriter}
        books={books}
        writers={writers}
        siteInfo={siteInfo}
        siteContent={siteContent}
        hasLiveData={hasLiveData}
        onClose={() => setAdminOpen(false)}
        onRefresh={loadCatalog}
      />
    </div>
  );
}
