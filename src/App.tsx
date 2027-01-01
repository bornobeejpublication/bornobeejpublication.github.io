import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Moon, Search, Settings2, Sun } from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AdminStudioModal } from './components/AdminStudioModal';
import { BookCover } from './components/BookCover';
import { BookDetailModal } from './components/BookDetailModal';
import { WriterPortrait } from './components/WriterPortrait';
import { WriterProfilePage } from './components/WriterProfilePage';
import { useAuth } from './context/AuthContext';
import {
  fetchAllBooksForAdmin,
  fetchAllWritersForAdmin,
  fetchPublicBooks,
  fetchPublicWriters,
  fetchSiteContent,
  fetchSiteInfo,
  fetchUserBookmarks,
  toggleUserBookmark,
} from './lib/catalogService';
import { DEFAULT_SITE_CONTENT, mergeSiteContent } from './lib/defaultSiteContent';
import { STARTER_BOOKS, STARTER_SITE_INFO, STARTER_WRITERS } from './lib/seedData';
import type { Book, Bookmark, SiteContent, SiteInfo, Writer } from './types';
import type { AdminTab } from './components/AdminStudioModal';

function SectionHeading({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <h2 id={id} className="font-display text-3xl sm:text-[2.15rem] text-[var(--ink)] shrink-0">
        {title}
      </h2>
      <span className="flex-1 h-px bg-[var(--gold)]/75" aria-hidden="true" />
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
  const [siteInfo, setSiteInfo] = useState<SiteInfo>(STARTER_SITE_INFO);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [hasLiveData, setHasLiveData] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');

  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedWriterId, setSelectedWriterId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const match = window.location.hash.match(/^#writer\/(.+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('books');
  const [adminEditBook, setAdminEditBook] = useState<Book | null>(null);
  const [adminEditWriter, setAdminEditWriter] = useState<Writer | null>(null);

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
      const [fetchedWriters, fetchedBooks, fetchedInfo, fetchedContent] = await Promise.all([
        isStaff ? fetchAllWritersForAdmin() : fetchPublicWriters(),
        isStaff ? fetchAllBooksForAdmin() : fetchPublicBooks(),
        fetchSiteInfo(),
        fetchSiteContent().catch(() => null),
      ]);

      const liveExists = fetchedWriters.length > 0 || fetchedBooks.length > 0;
      setHasLiveData(liveExists);
      setWriters(liveExists ? fetchedWriters : STARTER_WRITERS);
      setBooks(liveExists ? fetchedBooks : STARTER_BOOKS);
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

  useEffect(() => {
    if (siteContent.brand.pageTitle) {
      document.title = siteContent.brand.pageTitle;
    }
  }, [siteContent.brand.pageTitle]);

  useEffect(() => {
    const syncFromHash = () => {
      const match = window.location.hash.match(/^#writer\/(.+)$/);
      setSelectedWriterId(match ? decodeURIComponent(match[1]) : null);
    };
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setBookmarks([]);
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
    return () => {
      active = false;
    };
  }, [authReady, uid]);

  const publicWriters = useMemo(() => writers.filter((w) => w.isPublic), [writers]);
  const publicBooks = useMemo(() => books.filter((b) => b.isPublic), [books]);

  const writerById = useMemo(() => {
    const map = new Map<string, Writer>();
    for (const w of writers) map.set(w.id, w);
    return map;
  }, [writers]);

  const allCatLabel = siteContent.books.allCategoryLabel || 'সব';
  const effectiveCategory = activeCategory || allCatLabel;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(publicBooks.map((b) => b.type).filter(Boolean)));
    return [allCatLabel, ...unique];
  }, [publicBooks, allCatLabel]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publicBooks.filter((b) => {
      const matchesCat = effectiveCategory === allCatLabel || b.type === effectiveCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const wName = writerById.get(b.writerId)?.name ?? '';
      return `${b.title} ${wName} ${b.type}`.toLowerCase().includes(q);
    });
  }, [publicBooks, effectiveCategory, allCatLabel, search, writerById]);

  const savedBookIds = useMemo(() => new Set(bookmarks.map((bm) => bm.bookId)), [bookmarks]);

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
      // Fall back to direct deletion using bookmark snapshot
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
    setSelectedWriterId(writerId);
    const nextHash = `#writer/${encodeURIComponent(writerId)}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeWriterProfile = (scrollToWriters = true) => {
    setSelectedWriterId(null);
    if (window.location.hash.startsWith('#writer/')) {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
    }
    if (scrollToWriters) {
      window.setTimeout(() => {
        document.getElementById('writers')?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateHomeSection = (sectionId: string) => {
    if (selectedWriter) {
      setSelectedWriterId(null);
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#${sectionId}`);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    }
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
    return siteContent.brand.moderatorButton;
  }, [user, isAdmin, siteContent.brand]);

  const navLinks = useMemo(
    () =>
      [
        siteContent.toggles.showBooksSection
          ? { id: 'books', label: siteContent.brand.navBooks }
          : null,
        siteContent.toggles.showWritersSection
          ? { id: 'writers', label: siteContent.brand.navWriters }
          : null,
        siteContent.toggles.showAboutSection
          ? { id: 'about', label: siteContent.brand.navAbout }
          : null,
        siteContent.toggles.showContactSection
          ? { id: 'contact', label: siteContent.brand.navContact }
          : null,
      ].filter((item): item is { id: string; label: string } => Boolean(item)),
    [siteContent.brand, siteContent.toggles],
  );

  const { brand, hero, books: bookCopy, writers: writerCopy, contact: contactCopy, ui, toggles } =
    siteContent;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      {/* Deep Green Library Header & Hero */}
      <div className="bg-[var(--deep)] text-[#f1f5f2]">
        <header className="max-w-[68rem] mx-auto px-5 sm:px-6 pt-5 pb-4 flex items-center justify-between gap-6">
          {/* Zone 1: Official Seal + Brand Wordmark */}
          <a
            href="#top"
            id="top"
            onClick={(e) => {
              if (selectedWriter) {
                e.preventDefault();
                closeWriterProfile(false);
              }
            }}
            className="inline-flex items-center gap-3 font-display text-[1.45rem] sm:text-[1.68rem] text-[var(--gold)] whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            {toggles.showLogoInHeader && (
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-1 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
                <img
                  src={brand.logoUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain"
                />
              </span>
            )}
            <span>{brand.brandName}</span>
          </a>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-7 text-[0.98rem] text-[#e6eee9]"
          >
            {navLinks.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => navigateHomeSection(item.id)}
                className="whitespace-nowrap shrink-0 hover:text-[var(--gold)] underline-offset-4 hover:underline transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              setAccountOpen(true);
            }}
            className="px-4 py-1.5 text-sm border border-[var(--gold)] text-[#f1f5f2] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loginLabel}
          </button>
        </header>

        {/* Mobile compact single-line nav row */}
        <nav
          aria-label="মোবাইল নেভিগেশন"
          className="md:hidden max-w-[68rem] mx-auto px-5 pb-3 flex items-center gap-5 overflow-x-auto text-sm text-[#d6e3dc]"
        >
          {navLinks.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => navigateHomeSection(item.id)}
              className="whitespace-nowrap shrink-0 hover:text-[var(--gold)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {!selectedWriter && (
        <div
          className={`max-w-[68rem] mx-auto px-5 sm:px-6 pt-12 sm:pt-16 pb-16 sm:pb-20 grid grid-cols-1 gap-12 items-center ${
            toggles.showHeroStack ? 'md:grid-cols-2' : 'md:grid-cols-1 max-w-[46rem]'
          }`}
        >
          <div className="text-left">
            <h1 className="font-display text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.2] text-[#f7f9f7] mb-5">
              {hero.headlineLine1}
              {hero.headlineLine2 && (
                <>
                  <br />
                  {hero.headlineLine2}
                </>
              )}
            </h1>
            <p className="text-[#c5d6ce] text-[1.08rem] max-w-[32rem] mb-8 leading-relaxed">
              {hero.subtitle}
            </p>
            {hero.ctaLabel && (
              <a
                href={toggles.showBooksSection ? '#books' : toggles.showWritersSection ? '#writers' : '#contact'}
                className="inline-block px-6 py-2.5 bg-[var(--gold)] text-[#14231e] font-semibold rounded-[2px] border border-[var(--gold)] hover:brightness-95 transition whitespace-nowrap"
              >
                {hero.ctaLabel}
              </a>
            )}
          </div>

          {/* Iconic Fanned Trio of Cloth-Bound Covers */}
          {toggles.showHeroStack && (
            <div
              className="flex justify-center items-center h-[18rem] sm:h-[20rem] select-none"
              aria-hidden="true"
            >
              <div
                className="hero-stack-card w-[8.5rem] sm:w-[9.2rem] h-[13rem] sm:h-[14rem] -mr-5 -rotate-[9deg] rounded-[2px] hover:-rotate-[12deg] hover:-translate-y-1"
                style={{ backgroundColor: hero.stack1Color }}
              >
                <div className="hero-stack-inner font-display text-xl sm:text-[1.4rem] text-[#fdfaf2]">
                  <span className="w-6 h-px bg-[#d9a93a]/70 mb-4" />
                  <span>{hero.stack1Label}</span>
                  <span className="w-6 h-px bg-[#d9a93a]/70 mt-4" />
                </div>
              </div>

              <div
                className="hero-stack-card w-[9.8rem] sm:w-[10.8rem] h-[15.2rem] sm:h-[16.4rem] z-10 rounded-[2px] hover:-translate-y-2"
                style={{ backgroundColor: hero.stack2Color }}
              >
                <div className="hero-stack-inner font-display text-2xl sm:text-[1.6rem] text-[#fdfaf2]">
                  <span className="w-8 h-px bg-[#d9a93a]/75 mb-5" />
                  <span>{hero.stack2Label}</span>
                  <span className="w-8 h-px bg-[#d9a93a]/75 mt-5" />
                </div>
              </div>

              <div
                className="hero-stack-card w-[8.5rem] sm:w-[9.2rem] h-[13rem] sm:h-[14rem] -ml-5 rotate-[9deg] rounded-[2px] hover:rotate-[12deg] hover:-translate-y-1"
                style={{ backgroundColor: hero.stack3Color }}
              >
                <div className="hero-stack-inner font-display text-xl sm:text-[1.4rem] text-[#fdfaf2]">
                  <span className="w-6 h-px bg-[#d9a93a]/70 mb-4" />
                  <span>{hero.stack3Label}</span>
                  <span className="w-6 h-px bg-[#d9a93a]/70 mt-4" />
                </div>
              </div>
            </div>
          )}
        </div>
        )}
      </div>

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
            onSelectBook={(book) => setSelectedBook(book)}
            onEditWriter={openWriterEdit}
          />
        </main>
      ) : (
      <main className="flex-1 max-w-[68rem] w-full mx-auto px-5 sm:px-6 pb-16">
        {catalogNotice && (
          <div className="mt-8 px-4 py-3 text-sm border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
            {catalogNotice}
          </div>
        )}

        {/* Books Catalogue Section */}
        {toggles.showBooksSection && (
          <section id="books" aria-labelledby="books-heading" className="pt-16 sm:pt-20">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 id="books-heading" className="font-display text-3xl sm:text-[2.15rem] text-[var(--ink)]">
                {bookCopy.heading}
              </h2>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openAdmin('books')}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Settings2 className="w-4 h-4" />
                  {bookCopy.manageButton}
                </button>
              )}
            </div>
            <div className="w-full h-px bg-[var(--gold)]/75 mb-7" aria-hidden="true" />

            {/* Search & Interactive Category Filters */}
            <div className="flex flex-wrap items-center gap-2.5 mb-9">
              <div className="relative flex-1 min-w-[14rem] max-w-xs">
                <Search
                  className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={bookCopy.searchPlaceholder}
                  aria-label={bookCopy.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="বিভাগ অনুযায়ী ফিল্টার">
                {categories.map((cat) => {
                  const active = effectiveCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-4 py-2 text-sm rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {loadingCatalog ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 gap-y-10">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[2/3] w-full bg-[var(--line)]/50 rounded-[2px]" />
                    <div className="h-4 w-3/4 bg-[var(--line)]/50 mt-3" />
                    <div className="h-3 w-1/2 bg-[var(--line)]/40 mt-2" />
                  </div>
                ))}
              </div>
            ) : filteredBooks.length === 0 ? (
              <div className="py-12 text-center border border-[var(--line)] bg-[var(--surface)]">
                <p className="text-[var(--muted)] mb-4">{bookCopy.emptyMessage}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActiveCategory('');
                  }}
                  className="px-4 py-2 text-sm border border-[var(--gold)] text-[var(--gold-ink)] rounded-[2px] hover:bg-[var(--gold)]/10 cursor-pointer"
                >
                  {bookCopy.resetFilterLabel}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-6 sm:gap-x-7 gap-y-10">
                {filteredBooks.map((book) => {
                  const wName = writerById.get(book.writerId)?.name ?? 'অজ্ঞাত লেখক';
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => setSelectedBook(book)}
                      className="group text-left bg-transparent border-0 p-0 cursor-pointer focus-visible:outline-[var(--gold)]"
                    >
                      <BookCover title={book.title} writerName={wName} color={book.color} size="md" />
                      <div className="pt-3.5">
                        <h3 className="font-display text-[1.22rem] text-[var(--ink)] leading-snug group-hover:text-[var(--gold-ink)] transition-colors">
                          {book.title}
                        </h3>
                        <p className="text-sm text-[var(--muted)] mt-0.5 leading-snug">
                          {wName}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {book.type}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {!hasLiveData && isStaff && !loadingCatalog && (
              <p className="mt-8 text-sm text-[var(--muted)]">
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

        {/* Writers Directory Section */}
        {toggles.showWritersSection && (
          <section id="writers" aria-labelledby="writers-heading" className="pt-20 sm:pt-24">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <h2 id="writers-heading" className="font-display text-3xl sm:text-[2.15rem] text-[var(--ink)]">
                {writerCopy.heading}
              </h2>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => openAdmin('writers')}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-sm border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Settings2 className="w-4 h-4" />
                  {writerCopy.manageButton}
                </button>
              )}
            </div>
            <div className="w-full h-px bg-[var(--gold)]/75 mb-8" aria-hidden="true" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {publicWriters.map((writer) => {
                const writerBooks = publicBooks.filter((b) => b.writerId === writer.id);
                const metaLine = [writer.era, writer.birthPlace].filter(Boolean).join(' · ');
                return (
                  <article
                    key={writer.id}
                    className="bg-[var(--surface)] border border-[var(--line)] p-6 flex flex-col sm:flex-row gap-5 items-start transition-colors hover:border-[var(--gold)]/70"
                  >
                    <button
                      type="button"
                      onClick={() => openWriterProfile(writer.id)}
                      aria-label={`${writer.name} — ${writerCopy.viewProfileLabel}`}
                      className="shrink-0 cursor-pointer border-0 bg-transparent p-0"
                    >
                      <WriterPortrait name={writer.name} photoUrl={writer.photoUrl} size="md" />
                    </button>

                    <div className="min-w-0 flex-1 flex flex-col h-full">
                      <div className="mb-1">
                        <button
                          type="button"
                          onClick={() => openWriterProfile(writer.id)}
                          className="text-left font-display text-2xl text-[var(--ink)] hover:text-[var(--gold-ink)] transition-colors cursor-pointer leading-snug"
                        >
                          {writer.name}
                        </button>
                        {writer.englishName && (
                          <p className="text-xs tracking-wide text-[var(--muted)] mt-0.5">
                            {writer.englishName}
                          </p>
                        )}
                      </div>

                      {metaLine && (
                        <p className="text-xs text-[var(--muted)] tabular-nums mb-2.5">{metaLine}</p>
                      )}

                      <p className="text-[var(--ink)]/90 text-[0.96rem] leading-relaxed mb-3.5">
                        {writer.bio}
                      </p>

                      <div className="mt-auto pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="text-[var(--muted)] min-w-0 truncate">
                          {writerBooks.length > 0 ? (
                            <>
                              <span>{writerCopy.booksPrefix} </span>
                              {writerBooks.map((wb, idx) => (
                                <span key={wb.id}>
                                  {idx > 0 && ', '}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedBook(wb)}
                                    className="text-[var(--ink)] hover:text-[var(--gold-ink)] hover:underline cursor-pointer"
                                  >
                                    {wb.title}
                                  </button>
                                </span>
                              ))}
                            </>
                          ) : (
                            <span>{writerCopy.noBooksLabel}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openWriterProfile(writer.id)}
                          className="inline-flex items-center gap-1 text-[var(--gold-ink)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0 font-medium"
                        >
                          {writerCopy.viewProfileLabel}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* About Section */}
        {toggles.showAboutSection && (
          <section id="about" aria-labelledby="about-heading" className="pt-20 sm:pt-24">
            <SectionHeading id="about-heading" title={contactCopy.aboutHeading} />

            <div
              className={`bg-[var(--surface)] border border-[var(--line)] border-t-2 border-t-[var(--gold)] p-6 sm:p-9 grid grid-cols-1 gap-7 sm:gap-10 items-center ${
                toggles.showLogoInAbout ? 'md:grid-cols-[15rem_1fr]' : 'md:grid-cols-1'
              }`}
            >
              {toggles.showLogoInAbout && (
                <div className="bg-white border border-[#e3e8e5] p-5 flex items-center justify-center max-w-[15rem] w-full mx-auto md:mx-0">
                  <img
                    src={brand.logoUrl}
                    alt={`${brand.brandName} — ${brand.tagline}`}
                    className="w-full aspect-square object-contain"
                  />
                </div>
              )}
              <div>
                <p className="text-[1.05rem] leading-[1.9] text-[var(--ink)] whitespace-pre-line">
                  {siteInfo.about}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Contact Section */}
        {toggles.showContactSection && (
          <section id="contact" aria-labelledby="contact-heading" className="pt-20 sm:pt-24">
            <SectionHeading id="contact-heading" title={contactCopy.contactHeading} />

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-start">
              <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-6 text-[0.98rem]">
                <div className="pt-4 border-t border-[var(--line)]">
                  <dt className="text-xs text-[var(--muted)] mb-1">{contactCopy.addressLabel}</dt>
                  <dd className="text-[var(--ink)]">{siteInfo.address}</dd>
                </div>

                <div className="pt-4 border-t border-[var(--line)]">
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

                <div className="pt-4 border-t border-[var(--line)]">
                  <dt className="text-xs text-[var(--muted)] mb-1">{contactCopy.phoneLabel}</dt>
                  <dd className="tabular-nums">
                    {/[0-9]/.test(siteInfo.phone) ? (
                      <a
                        href={`tel:${siteInfo.phone.replace(/[^\d+]/g, '')}`}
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
                  <div className="pt-4 border-t border-[var(--line)] sm:col-span-2 md:col-span-2">
                    <dt className="text-xs text-[var(--muted)] mb-1">
                      প্রতিষ্ঠাতা-পরিচালক &amp; প্রকাশক
                    </dt>
                    <dd className="text-[var(--ink)] font-medium">{siteInfo.founder}</dd>
                  </div>
                )}

                {siteInfo.facebookName?.trim() && (
                  <div className="pt-4 border-t border-[var(--line)]">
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
                <div className="pt-4 border-t border-[var(--line)] lg:border-t-0 lg:pt-4">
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
      </main>
      )}

      {/* Footer */}
      <footer className="mt-8 bg-[var(--deep)] text-[#c5d6ce]">
        <div className="max-w-[68rem] mx-auto px-5 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {toggles.showLogoInFooter && (
              <span className="w-10 h-10 rounded-full bg-white p-1 border border-[var(--gold)]/60 shrink-0 flex items-center justify-center overflow-hidden">
                <img
                  src={brand.logoUrl}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain"
                />
              </span>
            )}
            <div>
              <div className="font-display text-lg text-[var(--gold)] leading-tight">
                {brand.brandName}
              </div>
              <p className="text-xs text-[#c5d6ce]/85 mt-0.5">
                {brand.copyrightText || brand.tagline}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-sm">
            {isAdmin && (
              <button
                type="button"
                onClick={() => openAdmin('cms-brand')}
                className="hover:text-[var(--gold)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {ui.footerEditLabel}
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[var(--gold)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {darkMode ? ui.lightModeLabel : ui.darkModeLabel}
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <BookDetailModal
        book={selectedBook}
        writer={selectedBook ? writerById.get(selectedBook.writerId) ?? null : null}
        content={siteContent}
        isSaved={selectedBook ? savedBookIds.has(selectedBook.id) : false}
        isAdmin={isStaff}
        isSignedIn={Boolean(user)}
        bookmarkBusy={bookmarkBusy}
        onClose={() => setSelectedBook(null)}
        onToggleBookmark={handleToggleBookmark}
        onEditBook={openBookEdit}
        onViewWriter={openWriterProfile}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        role={role}
        content={siteContent}
        isPrimaryAdmin={isPrimaryAdmin}
        signingIn={signingIn}
        authError={authError}
        bookmarks={bookmarks}
        darkMode={darkMode}
        onClose={() => setAccountOpen(false)}
        onSignIn={signInWithGoogle}
        onLogOut={logOut}
        onOpenAdmin={() => openAdmin('books')}
        onToggleTheme={toggleTheme}
        onSelectBookmark={(bookId) => {
          const found = books.find((b) => b.id === bookId);
          if (found) setSelectedBook(found);
        }}
        onRemoveBookmark={handleRemoveBookmark}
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
