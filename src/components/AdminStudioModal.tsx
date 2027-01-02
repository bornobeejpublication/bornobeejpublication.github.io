import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Feather,
  Inbox,
  LayoutDashboard,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { ImagePickerField } from './ImagePickerField';
import {
  AccessRole,
  AccessRoleType,
  ADMIN_EMAIL,
  Book,
  BookQuestion,
  BookRequest,
  Combo,
  Coupon,
  COVER_COLORS,
  DEFAULT_CATEGORIES,
  HeroBanner,
  LIMITS,
  Manuscript,
  NewsEvent,
  Order,
  Review,
  SiteContent,
  SiteInfo,
  StorefrontConfig,
  Writer,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  bulkUpdateBooks,
  fetchAccessRoles,
  fetchAllBannersForAdmin,
  fetchAllBookQuestionsForAdmin,
  fetchAllBookRequests,
  fetchAllCombosForAdmin,
  fetchAllCouponsForAdmin,
  fetchAllManuscripts,
  fetchAllNewsEventsForAdmin,
  fetchAllOrders,
  fetchAllReviewsForAdmin,
  fetchStorefrontConfig,
  removeAccessRole,
  removeBook,
  removeWriter,
  saveAccessRole,
  saveBook,
  saveSiteContent,
  saveSiteInfo,
  saveWriter,
  seedStarterCatalog,
} from '../lib/catalogService';
import { DEFAULT_LOGO_URL } from '../lib/defaultSiteContent';
import { exportOrdersToCsv } from '../lib/exportOrdersCsv';
import { DEFAULT_STOREFRONT_CONFIG } from '../lib/seedData';
import { formatBDT, toBengaliDigits } from '../lib/price';
import { AdminExtrasTabs } from './AdminExtrasTabs';
import { AdminStorefrontTabs } from './AdminStorefrontTabs';
import {
  type CmsSectionTab,
  resetCmsSectionDraft,
  SiteContentEditor,
} from './SiteContentEditor';

export type AdminTab =
  | 'overview'
  | 'books'
  | 'writers'
  | 'orders'
  | 'combos'
  | 'coupons'
  | 'reviews'
  | 'questions'
  | 'requests'
  | 'manuscripts'
  | 'news'
  | 'banners'
  | CmsSectionTab
  | 'access';

type MainSection = 'overview' | 'books' | 'writers' | 'inbox' | 'settings';
type InboxSubTab =
  | 'orders'
  | 'combos'
  | 'coupons'
  | 'reviews'
  | 'questions'
  | 'requests'
  | 'manuscripts'
  | 'news'
  | 'banners';
type SettingsSubTab = 'cms-contact' | 'cms-editor' | 'access';

interface AdminStudioModalProps {
  open: boolean;
  isAdmin: boolean;
  initialTab?: AdminTab;
  initialEditBook?: Book | null;
  initialEditWriter?: Writer | null;
  books: Book[];
  writers: Writer[];
  siteInfo: SiteInfo;
  siteContent: SiteContent;
  hasLiveData: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}

const emptyBookForm = {
  id: '',
  title: '',
  writerId: '',
  type: 'উপন্যাস',
  color: COVER_COLORS[0].hex as string,
  year: '',
  pages: '',
  isbn: '',
  readUrl: '',
  price: '',
  originalPrice: '',
  inStock: true,
  coverUrl: '',
  sampleExcerpt: '',
  samplePages: [] as string[],
  samplePdfUrl: '',
  binding: '',
  edition: '',
  paperQuality: '',
  isNewRelease: false,
  isBestseller: false,
  isPreOrder: false,
  isPublisherPick: false,
  about: '',
  note: '',
  editorName: '',
  isPublic: true,
};

const emptyWriterForm = {
  id: '',
  name: '',
  englishName: '',
  role: '',
  photoUrl: '',
  birthDate: '',
  birthPlace: '',
  deathDate: '',
  era: '',
  bio: '',
  longBio: '',
  awards: '',
  notableWorks: '',
  isPublic: true,
};

const CMS_SUB_LABELS: Array<{ key: CmsSectionTab; label: string }> = [
  { key: 'cms-brand', label: 'লোগো ও নাম' },
  { key: 'cms-hero', label: 'হিরো ব্যানার' },
  { key: 'cms-books', label: 'বইয়ের লেখা' },
  { key: 'cms-writers', label: 'লেখক পাতা' },
  { key: 'cms-ui', label: 'লগইন ও টগল' },
];

export function AdminStudioModal({
  open,
  isAdmin,
  initialTab = 'overview',
  initialEditBook = null,
  initialEditWriter = null,
  books,
  writers,
  siteInfo,
  siteContent,
  hasLiveData,
  onClose,
  onRefresh,
}: AdminStudioModalProps) {
  const { user } = useAuth();
  const [section, setSection] = useState<MainSection>('overview');
  const [inboxSub, setInboxSub] = useState<InboxSubTab>('orders');
  const [settingsSub, setSettingsSub] = useState<SettingsSubTab>('cms-contact');
  const [cmsSub, setCmsSub] = useState<CmsSectionTab>('cms-brand');

  const [showBookExtras, setShowBookExtras] = useState(false);
  const [showWriterExtras, setShowWriterExtras] = useState(false);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'book' | 'writer' | 'access'; id: string; label: string } | null
  >(null);

  const [accessRoles, setAccessRoles] = useState<AccessRole[]>([]);
  const [adminCombos, setAdminCombos] = useState<Combo[]>([]);
  const [adminReviews, setAdminReviews] = useState<Review[]>([]);
  const [adminQuestions, setAdminQuestions] = useState<BookQuestion[]>([]);
  const [adminRequests, setAdminRequests] = useState<BookRequest[]>([]);
  const [adminManuscripts, setAdminManuscripts] = useState<Manuscript[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminNews, setAdminNews] = useState<NewsEvent[]>([]);
  const [adminBanners, setAdminBanners] = useState<HeroBanner[]>([]);
  const [adminCoupons, setAdminCoupons] = useState<Coupon[]>([]);
  const [storefrontCfg, setStorefrontCfg] = useState<StorefrontConfig>(DEFAULT_STOREFRONT_CONFIG);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkDrafts, setBulkDrafts] = useState<
    Record<
      string,
      {
        price: string;
        originalPrice: string;
        inStock: boolean;
        isNewRelease: boolean;
        isBestseller: boolean;
        isPreOrder: boolean;
      }
    >
  >({});
  const [accessForm, setAccessForm] = useState<{
    email: string;
    displayName: string;
    role: AccessRoleType;
  }>({ email: '', displayName: '', role: 'moderator' });

  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [customWriterMode, setCustomWriterMode] = useState(false);
  const [customWriterName, setCustomWriterName] = useState('');
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [writerForm, setWriterForm] = useState(emptyWriterForm);
  const [infoForm, setInfoForm] = useState({
    about: siteInfo.about,
    email: siteInfo.email,
    phone: siteInfo.phone,
    address: siteInfo.address,
    blogUrl: siteInfo.blogUrl,
    founder: siteInfo.founder ?? '',
    facebookName: siteInfo.facebookName ?? '',
    facebookUrl: siteInfo.facebookUrl ?? '',
  });
  const [cmsDraft, setCmsDraft] = useState<SiteContent>(siteContent);

  const liveWriters = writers.filter((w) => !w.isPreview);
  const liveBooks = books.filter((b) => !b.isPreview);
  const categoryOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const b of liveBooks) {
      if (b.type?.trim()) set.add(b.type.trim());
    }
    return Array.from(set);
  }, [liveBooks]);
  const outOfStockBooks = liveBooks.filter((b) => b.inStock === false);

  const newOrdersCount = adminOrders.filter((o) => o.status === 'new').length;
  const pendingReviewsCount = adminReviews.filter((r) => !r.approved).length;
  const pendingQuestionsCount = adminQuestions.filter((q) => !q.published || !q.answer?.trim()).length;
  const newRequestsCount = adminRequests.filter((r) => r.status === 'new').length;
  const newManuscriptsCount = adminManuscripts.filter((m) => m.status === 'new').length;
  const totalAttentionCount =
    newOrdersCount + pendingReviewsCount + pendingQuestionsCount + newRequestsCount + newManuscriptsCount;

  const salesAnalytics = useMemo(() => {
    const activeOrders = adminOrders.filter((o) => o.status !== 'cancelled');
    const totalRevenue = activeOrders.reduce(
      (sum, o) => sum + (Number.isFinite(o.total) ? o.total : 0),
      0,
    );
    const completedRevenue = adminOrders
      .filter((o) => o.status === 'done')
      .reduce((sum, o) => sum + (Number.isFinite(o.total) ? o.total : 0), 0);
    const avgOrderValue =
      activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;

    const dhakaCount = activeOrders.filter((o) => o.deliveryZone === 'dhaka').length;
    const outsideCount = activeOrders.filter((o) => o.deliveryZone === 'outside').length;

    const bookTally = new Map<string, { title: string; qty: number; revenue: number }>();
    for (const order of activeOrders) {
      for (const item of order.items ?? []) {
        const key = item.id || item.title;
        const unit = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
        const qty = Number.isFinite(item.qty) ? item.qty : 0;
        const prev = bookTally.get(key) ?? { title: item.title, qty: 0, revenue: 0 };
        bookTally.set(key, {
          title: item.title || prev.title,
          qty: prev.qty + qty,
          revenue: prev.revenue + unit * qty,
        });
      }
    }
    const topBooks = Array.from(bookTally.values())
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalOrders: adminOrders.length,
      activeCount: activeOrders.length,
      totalRevenue,
      completedRevenue,
      avgOrderValue,
      dhakaCount,
      outsideCount,
      topBooks,
    };
  }, [adminOrders]);

  const refreshStorefrontExtras = async () => {
    const [c, r, qa, req, ms, ord, news, bn, cp, sf] = await Promise.all([
      fetchAllCombosForAdmin().catch(() => [] as Combo[]),
      fetchAllReviewsForAdmin().catch(() => [] as Review[]),
      fetchAllBookQuestionsForAdmin().catch(() => [] as BookQuestion[]),
      fetchAllBookRequests().catch(() => [] as BookRequest[]),
      fetchAllManuscripts().catch(() => [] as Manuscript[]),
      fetchAllOrders().catch(() => [] as Order[]),
      fetchAllNewsEventsForAdmin().catch(() => [] as NewsEvent[]),
      fetchAllBannersForAdmin().catch(() => [] as HeroBanner[]),
      fetchAllCouponsForAdmin().catch(() => [] as Coupon[]),
      fetchStorefrontConfig().catch(() => null),
    ]);
    setAdminCombos(c);
    setAdminReviews(r);
    setAdminQuestions(qa);
    setAdminRequests(req);
    setAdminManuscripts(ms);
    setAdminOrders(ord);
    setAdminNews(news);
    setAdminBanners(bn);
    setAdminCoupons(cp);
    if (sf) setStorefrontCfg(sf);
  };

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setPendingDelete(null);
    setShowBookExtras(false);
    setShowWriterExtras(false);
    setBulkMode(false);
    setCustomWriterMode(liveWriters.length === 0);
    setCustomWriterName('');
    setCustomCategoryMode(false);

    setInfoForm({
      about: siteInfo.about,
      email: siteInfo.email,
      phone: siteInfo.phone,
      address: siteInfo.address,
      blogUrl: siteInfo.blogUrl,
      founder: siteInfo.founder ?? '',
      facebookName: siteInfo.facebookName ?? '',
      facebookUrl: siteInfo.facebookUrl ?? '',
    });
    setCmsDraft({
      brand: { ...siteContent.brand },
      hero: { ...siteContent.hero },
      books: { ...siteContent.books },
      writers: { ...siteContent.writers },
      contact: { ...siteContent.contact },
      ui: { ...siteContent.ui },
      toggles: { ...siteContent.toggles },
    });

    if (initialEditBook && !initialEditBook.isPreview) {
      setSection('books');
      setBookForm({
        id: initialEditBook.id,
        title: initialEditBook.title,
        writerId: initialEditBook.writerId,
        type: initialEditBook.type,
        color: initialEditBook.color,
        year: initialEditBook.year ?? '',
        pages: initialEditBook.pages ?? '',
        isbn: initialEditBook.isbn ?? '',
        readUrl: initialEditBook.readUrl ?? '',
        price: initialEditBook.price ?? '',
        originalPrice: initialEditBook.originalPrice ?? '',
        inStock: initialEditBook.inStock !== false,
        coverUrl: initialEditBook.coverUrl ?? '',
        sampleExcerpt: initialEditBook.sampleExcerpt ?? '',
        samplePages: initialEditBook.samplePages ?? [],
        samplePdfUrl: initialEditBook.samplePdfUrl ?? '',
        binding: initialEditBook.binding ?? '',
        edition: initialEditBook.edition ?? '',
        paperQuality: initialEditBook.paperQuality ?? '',
        isNewRelease: Boolean(initialEditBook.isNewRelease),
        isBestseller: Boolean(initialEditBook.isBestseller),
        isPreOrder: Boolean(initialEditBook.isPreOrder),
        isPublisherPick: Boolean(initialEditBook.isPublisherPick),
        about: initialEditBook.about,
        note: initialEditBook.note,
        editorName: initialEditBook.editorName ?? '',
        isPublic: initialEditBook.isPublic,
      });
    } else if (initialEditWriter && !initialEditWriter.isPreview) {
      setSection('writers');
      setWriterForm({
        id: initialEditWriter.id,
        name: initialEditWriter.name,
        englishName: initialEditWriter.englishName ?? '',
        role: initialEditWriter.role ?? '',
        photoUrl: initialEditWriter.photoUrl ?? '',
        birthDate: initialEditWriter.birthDate ?? '',
        birthPlace: initialEditWriter.birthPlace ?? '',
        deathDate: initialEditWriter.deathDate ?? '',
        era: initialEditWriter.era ?? '',
        bio: initialEditWriter.bio,
        longBio: initialEditWriter.longBio ?? '',
        awards: initialEditWriter.awards ?? '',
        notableWorks: initialEditWriter.notableWorks ?? '',
        isPublic: initialEditWriter.isPublic,
      });
    } else {
      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
      setWriterForm(emptyWriterForm);

      if (initialEditBook?.isPreview) {
        setSection('books');
        setNotice({
          type: 'err',
          text: 'এটি নমুনা বই। পরিবর্তন করতে আগে “নমুনা তালিকা সেভ করুন” বোতামে ক্লিক করে ডেটাবেসে সংরক্ষণ করুন।',
        });
      } else if (initialEditWriter?.isPreview) {
        setSection('writers');
        setNotice({
          type: 'err',
          text: 'এটি নমুনা লেখক। পরিবর্তন করতে আগে “নমুনা তালিকা সেভ করুন” বোতামে ক্লিক করে ডেটাবেসে সংরক্ষণ করুন।',
        });
      } else if (initialTab === 'books') {
        setSection('books');
      } else if (initialTab === 'writers') {
        setSection('writers');
      } else if (
        initialTab === 'orders' ||
        initialTab === 'combos' ||
        initialTab === 'coupons' ||
        initialTab === 'reviews' ||
        initialTab === 'questions' ||
        initialTab === 'requests' ||
        initialTab === 'manuscripts' ||
        initialTab === 'news' ||
        initialTab === 'banners'
      ) {
        setSection('inbox');
        setInboxSub(initialTab);
      } else if (isAdmin && initialTab === 'access') {
        setSection('settings');
        setSettingsSub('access');
      } else if (isAdmin && initialTab === 'cms-contact') {
        setSection('settings');
        setSettingsSub('cms-contact');
      } else if (isAdmin && initialTab.startsWith('cms-')) {
        setSection('settings');
        setSettingsSub('cms-editor');
        setCmsSub(initialTab as CmsSectionTab);
      } else {
        setSection('overview');
      }
    }

    if (isAdmin) {
      fetchAccessRoles()
        .then(setAccessRoles)
        .catch(() => setAccessRoles([]));
    }
    void refreshStorefrontExtras();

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialEditBook, initialEditWriter, initialTab, isAdmin]);

  if (!open) return null;

  const extractMessage = (err: unknown): string => {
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
    return 'সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleSeed = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await seedStarterCatalog();
      await Promise.all([onRefresh(), refreshStorefrontExtras()]);
      setNotice({ type: 'ok', text: 'নমুনা বই, লেখক ও প্যাকেজ ডেটাবেসে সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBook = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      let resolvedWriterId = bookForm.writerId;
      if (customWriterMode || !resolvedWriterId) {
        const trimmedName = customWriterName.trim();
        if (!trimmedName) {
          throw new Error('লেখকের নাম লিখুন অথবা তালিকা থেকে নির্বাচন করুন।');
        }
        const existingWriter = liveWriters.find((w) => w.name.trim() === trimmedName);
        if (existingWriter) {
          resolvedWriterId = existingWriter.id;
        } else {
          resolvedWriterId = await saveWriter({
            name: trimmedName,
            bio: `${trimmedName} — বর্ণবীজ প্রকাশনীর লেখক।`,
            isPublic: true,
          });
        }
      }

      const trimmedType = bookForm.type.trim();
      if (!trimmedType) {
        throw new Error('বইয়ের বিভাগ লিখুন বা নির্বাচন করুন।');
      }

      await saveBook({
        id: bookForm.id || undefined,
        title: bookForm.title,
        writerId: resolvedWriterId,
        type: trimmedType,
        color: bookForm.color,
        year: bookForm.year,
        pages: bookForm.pages,
        isbn: bookForm.isbn,
        readUrl: bookForm.readUrl,
        price: bookForm.price,
        originalPrice: bookForm.originalPrice,
        inStock: bookForm.inStock,
        coverUrl: bookForm.coverUrl,
        sampleExcerpt: bookForm.sampleExcerpt,
        samplePages: bookForm.samplePages,
        samplePdfUrl: bookForm.samplePdfUrl,
        binding: bookForm.binding,
        edition: bookForm.edition,
        paperQuality: bookForm.paperQuality,
        isNewRelease: bookForm.isNewRelease,
        isBestseller: bookForm.isBestseller,
        isPreOrder: bookForm.isPreOrder,
        isPublisherPick: bookForm.isPublisherPick,
        about: bookForm.about,
        note: bookForm.note,
        editorName: bookForm.editorName,
        isPublic: bookForm.isPublic,
      });
      await onRefresh();
      setBookForm({ ...emptyBookForm, writerId: resolvedWriterId || liveWriters[0]?.id || '' });
      setCustomWriterMode(false);
      setCustomWriterName('');
      setCustomCategoryMode(false);
      setShowBookExtras(false);
      setNotice({ type: 'ok', text: 'বইটি সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const openBulkEdit = () => {
    if (bulkMode) {
      setBulkMode(false);
      return;
    }
    const drafts: Record<
      string,
      {
        price: string;
        originalPrice: string;
        inStock: boolean;
        isNewRelease: boolean;
        isBestseller: boolean;
        isPreOrder: boolean;
      }
    > = {};
    for (const b of liveBooks) {
      drafts[b.id] = {
        price: b.price ?? '',
        originalPrice: b.originalPrice ?? '',
        inStock: b.inStock !== false,
        isNewRelease: Boolean(b.isNewRelease),
        isBestseller: Boolean(b.isBestseller),
        isPreOrder: Boolean(b.isPreOrder),
      };
    }
    setBulkDrafts(drafts);
    setBulkMode(true);
    setNotice(null);
  };

  const handleSaveBulkBooks = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const patches = Object.entries(bulkDrafts).map(([id, d]) => ({
        id,
        price: d.price,
        originalPrice: d.originalPrice,
        inStock: d.inStock,
        isNewRelease: d.isNewRelease,
        isBestseller: d.isBestseller,
        isPreOrder: d.isPreOrder,
      }));
      await bulkUpdateBooks(patches);
      await onRefresh();
      setBulkMode(false);
      setNotice({
        type: 'ok',
        text: `${toBengaliDigits(patches.length)}টি বইয়ের দাম ও স্টক একসাথে হালনাগাদ হয়েছে।`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWriter = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await saveWriter({
        id: writerForm.id || undefined,
        name: writerForm.name,
        englishName: writerForm.englishName,
        role: writerForm.role,
        photoUrl: writerForm.photoUrl,
        birthDate: writerForm.birthDate,
        birthPlace: writerForm.birthPlace,
        deathDate: writerForm.deathDate,
        era: writerForm.era,
        bio: writerForm.bio,
        longBio: writerForm.longBio,
        awards: writerForm.awards,
        notableWorks: writerForm.notableWorks,
        isPublic: writerForm.isPublic,
      });
      await onRefresh();
      setWriterForm(emptyWriterForm);
      setShowWriterExtras(false);
      setNotice({ type: 'ok', text: 'লেখকের তথ্য সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setNotice(null);
    try {
      if (pendingDelete.kind === 'book') {
        await removeBook(pendingDelete.id);
        await onRefresh();
        if (bookForm.id === pendingDelete.id) {
          setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
        }
        setNotice({ type: 'ok', text: 'বইটি মুছে ফেলা হয়েছে।' });
      } else if (pendingDelete.kind === 'writer') {
        await removeWriter(pendingDelete.id);
        await onRefresh();
        if (writerForm.id === pendingDelete.id) setWriterForm(emptyWriterForm);
        setNotice({ type: 'ok', text: 'লেখকের পরিচিতি মুছে ফেলা হয়েছে।' });
      } else if (pendingDelete.kind === 'access') {
        if (!isAdmin) {
          setNotice({ type: 'err', text: 'দুঃখিত, শুধুমাত্র অ্যাডমিন প্রবেশাধিকার পরিবর্তন করতে পারবেন।' });
          setPendingDelete(null);
          setBusy(false);
          return;
        }
        await removeAccessRole(pendingDelete.id);
        setAccessRoles(await fetchAccessRoles());
        setNotice({ type: 'ok', text: 'অনুমতি বাতিল করা হয়েছে।' });
      }
      setPendingDelete(null);
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteWriter = (writer: Writer) => {
    if (liveBooks.some((b) => b.writerId === writer.id)) {
      setNotice({
        type: 'err',
        text: 'এই লেখকের বই আছে। আগে বইগুলো মুছুন বা অন্য লেখকের নামে দিন।',
      });
      return;
    }
    setPendingDelete({ kind: 'writer', id: writer.id, label: writer.name });
  };

  const handleSaveCmsContent = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setNotice({ type: 'err', text: 'দুঃখিত, শুধুমাত্র অ্যাডমিন ওয়েবসাইটের লেখা ও সেটিংস পরিবর্তন করতে পারবেন।' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await saveSiteContent(cmsDraft);
      await onRefresh();
      setNotice({ type: 'ok', text: 'ওয়েবসাইটের লেখা ও সেটিংস সংরক্ষিত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveContactAndInfo = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setNotice({ type: 'err', text: 'দুঃখিত, শুধুমাত্র অ্যাডমিন পরিচিতি ও যোগাযোগের তথ্য পরিবর্তন করতে পারবেন।' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await Promise.all([saveSiteInfo(infoForm), saveSiteContent(cmsDraft)]);
      await onRefresh();
      setNotice({ type: 'ok', text: 'পরিচিতি ও যোগাযোগের তথ্য হালনাগাদ হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleResetCmsSection = (target: CmsSectionTab) => {
    setCmsDraft((prev) => resetCmsSectionDraft(prev, target));
    setNotice({
      type: 'ok',
      text: 'ডিফল্ট লেখায় ফিরিয়ে আনা হয়েছে। স্থায়ী করতে “সংরক্ষণ করুন” চাপুন।',
    });
  };

  const handleSaveAccess = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setNotice({ type: 'err', text: 'দুঃখিত, শুধুমাত্র অ্যাডমিন নতুন টিম সদস্যের অনুমতি যুক্ত করতে পারবেন।' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await saveAccessRole({
        email: accessForm.email,
        displayName: accessForm.displayName,
        role: accessForm.role,
      });
      setAccessRoles(await fetchAccessRoles());
      setAccessForm({ email: '', displayName: '', role: 'moderator' });
      setNotice({ type: 'ok', text: 'নতুন অনুমতি যুক্ত হয়েছে।' });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAccessRole = async (entry: AccessRole) => {
    if (!isAdmin) {
      setNotice({ type: 'err', text: 'দুঃখিত, শুধুমাত্র অ্যাডমিন প্রবেশাধিকার পরিবর্তন করতে পারবেন।' });
      return;
    }
    const nextRole: AccessRoleType = entry.role === 'admin' ? 'moderator' : 'admin';
    setBusy(true);
    setNotice(null);
    try {
      await saveAccessRole({
        email: entry.email,
        displayName: entry.displayName,
        role: nextRole,
        isUpdate: true,
      });
      setAccessRoles(await fetchAccessRoles());
      setNotice({
        type: 'ok',
        text: `${entry.email}-এর দায়িত্ব এখন ${nextRole === 'admin' ? 'অ্যাডমিন' : 'মডারেটর'}।`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: extractMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-[var(--bg)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1';

  // Clean 5-item navigation
  const navItems: Array<{
    key: MainSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { key: 'overview', label: 'এক নজরে', icon: LayoutDashboard },
    { key: 'books', label: 'বই', icon: BookOpen, badge: liveBooks.length || undefined },
    { key: 'writers', label: 'লেখক', icon: Feather, badge: liveWriters.length || undefined },
    { key: 'inbox', label: 'অফার ও বার্তা', icon: Inbox, badge: totalAttentionCount || undefined },
    ...(isAdmin ? [{ key: 'settings' as MainSection, label: 'সেটিংস ও টিম', icon: Settings2 }] : []),
  ];

  const switchSection = (next: MainSection) => {
    setSection(next);
    setNotice(null);
    setPendingDelete(null);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col bg-[var(--bg)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
    >
      {/* Clean Top Bar */}
      <header className="bg-[var(--deep)] text-[#f1f5f2] border-b border-[var(--gold)]/40 px-4 sm:px-6 h-15 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-full bg-white p-0.5 border border-[var(--gold)]/70 shrink-0 flex items-center justify-center overflow-hidden">
            <img
              src={siteContent.brand.logoUrl || DEFAULT_LOGO_URL}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <h2
              id="admin-studio-title"
              className="font-display text-lg text-[var(--gold)] leading-tight truncate"
            >
              অ্যাডমিন প্যানেল
            </h2>
            <p className="text-[11px] text-[#c5d6ce] leading-tight truncate">
              {isAdmin ? 'অ্যাডমিন' : 'মডারেটর'} · {user?.email || siteContent.brand.brandName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm border border-[var(--gold)] text-[#f1f5f2] hover:bg-[var(--gold)] hover:text-[#14231e] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          সাইটে ফিরুন
        </button>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="অ্যাডমিন মেনু"
        className="lg:hidden bg-[var(--surface)] border-b border-[var(--line)] px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => switchSection(item.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[2px] border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                  : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="opacity-80 tabular-nums">({toBengaliDigits(item.badge)})</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Clean 5-Item Sidebar */}
        <aside className="hidden lg:flex flex-col w-56 bg-[var(--surface)] border-r border-[var(--line)] shrink-0 py-5 px-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => switchSection(item.key)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm rounded-[2px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--deep)] text-[#f1f5f2] font-medium'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-xs tabular-nums ${
                      active ? 'text-[var(--gold)]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {toBengaliDigits(item.badge)}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 pb-28 sm:pb-8">
          <div className="max-w-5xl mx-auto space-y-6">
            {!hasLiveData && isAdmin && (
              <div className="p-4 border border-[var(--gold)]/60 bg-[var(--gold)]/10 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-[var(--ink)]">
                  ডেটাবেস এখনো খালি। শুরু করতে নিচের বোতামে ক্লিক করে নমুনা বই ও লেখক সংরক্ষণ করুন।
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeed}
                  className="px-4 py-2 text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  নমুনা তালিকা সেভ করুন
                </button>
              </div>
            )}

            {notice && (
              <div
                role="status"
                aria-live="polite"
                className={`sticky top-2 z-20 flex items-start justify-between gap-3 px-4 py-3 text-sm border shadow-md ${
                  notice.type === 'ok'
                    ? 'border-[#b9d4c7] dark:border-[#2e5a47] bg-[#eef6f2] dark:bg-[#132b22] text-[#144734] dark:text-[#b6e4ce]'
                    : 'border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] text-[#8a2323] dark:text-[#f2a3a3]'
                }`}
              >
                <span className="leading-relaxed">{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="বার্তা বন্ধ করুন"
                  className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {pendingDelete && (
              <div
                role="alert"
                className="p-4 border border-[#ebcaca] dark:border-[#632b2b] bg-[#fdf2f2] dark:bg-[#3a1a1a] flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-sm text-[#8a2323] dark:text-[#f2a3a3]">
                  “{pendingDelete.label}” মুছে ফেলবেন?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmDelete}
                    className="px-3.5 py-1.5 text-xs bg-[#8a2323] text-white rounded-[2px] cursor-pointer disabled:opacity-60"
                  >
                    হ্যাঁ, মুছুন
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPendingDelete(null)}
                    className="px-3.5 py-1.5 text-xs border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] rounded-[2px] cursor-pointer"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            )}

            {/* 1. OVERVIEW */}
            {section === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl text-[var(--ink)]">
                    স্বাগতম! আজ কী করতে চান?
                  </h3>
                  <p className="text-sm text-[var(--muted)] mt-1">
                    সবকিছু সহজে সাজানো আছে—নিচের যেকোনো কার্ডে ক্লিক করুন।
                  </p>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <button
                    type="button"
                    onClick={() => switchSection('books')}
                    className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] p-5 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[var(--muted)]">মোট বই</p>
                    <p className="font-display text-3xl text-[var(--ink)] mt-1 tabular-nums">
                      {toBengaliDigits(liveBooks.length)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchSection('writers')}
                    className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] p-5 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[var(--muted)]">মোট লেখক</p>
                    <p className="font-display text-3xl text-[var(--ink)] mt-1 tabular-nums">
                      {toBengaliDigits(liveWriters.length)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInboxSub('combos');
                      switchSection('inbox');
                    }}
                    className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] p-5 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[var(--muted)]">কম্বো প্যাকেজ</p>
                    <p className="font-display text-3xl text-[var(--ink)] mt-1 tabular-nums">
                      {toBengaliDigits(adminCombos.length)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInboxSub(
                        newRequestsCount > 0
                          ? 'requests'
                          : newManuscriptsCount > 0
                            ? 'manuscripts'
                            : 'reviews',
                      );
                      switchSection('inbox');
                    }}
                    className="bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] p-5 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[var(--muted)]">নতুন বার্তা ও রিভিউ</p>
                    <p className="font-display text-3xl text-[var(--gold-ink)] mt-1 tabular-nums">
                      {toBengaliDigits(totalAttentionCount)}
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
                      switchSection('books');
                    }}
                    className="p-5 bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] text-left rounded-[2px] hover:bg-[var(--deep-hover)] cursor-pointer transition-colors"
                  >
                    <BookOpen className="w-5 h-5 text-[var(--gold)] mb-2" />
                    <p className="font-medium text-base">+ নতুন বই যোগ করুন</p>
                    <p className="text-xs text-[#c5d6ce] mt-1">বইয়ের নাম, মূল্য, প্রচ্ছদ ও বিবরণ</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setWriterForm(emptyWriterForm);
                      switchSection('writers');
                    }}
                    className="p-5 bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] text-left rounded-[2px] cursor-pointer transition-colors"
                  >
                    <Feather className="w-5 h-5 text-[var(--gold-ink)] mb-2" />
                    <p className="font-medium text-base">+ নতুন লেখক যোগ করুন</p>
                    <p className="text-xs text-[var(--muted)] mt-1">নাম, ছবি ও সংক্ষিপ্ত জীবনী</p>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsSub('cms-contact');
                        switchSection('settings');
                      }}
                      className="p-5 bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] text-left rounded-[2px] cursor-pointer transition-colors"
                    >
                      <Settings2 className="w-5 h-5 text-[var(--gold-ink)] mb-2" />
                      <p className="font-medium text-base">ওয়েবসাইট ও যোগাযোগ</p>
                      <p className="text-xs text-[var(--muted)] mt-1">ঠিকানা, ফোন, লোগো ও টিম</p>
                    </button>
                  )}
                </div>

                {(outOfStockBooks.length > 0 || newRequestsCount > 0 || newOrdersCount > 0) && (
                  <section className="p-4 sm:p-5 border border-[var(--gold)]/60 bg-[var(--gold)]/10 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-[var(--ink)]">
                      <AlertTriangle className="w-4 h-4 text-[var(--gold-ink)] shrink-0" />
                      <span>স্টক ও অনুরোধ সতর্কতা</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      {outOfStockBooks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            switchSection('books');
                            openBulkEdit();
                          }}
                          className="px-3 py-1.5 bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer text-[var(--ink)]"
                        >
                          স্টক শেষ: {toBengaliDigits(outOfStockBooks.length)}টি বই (দ্রুত স্টক আপডেট করুন)
                        </button>
                      )}
                      {newRequestsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setInboxSub('requests');
                            switchSection('inbox');
                          }}
                          className="px-3 py-1.5 bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer text-[var(--ink)]"
                        >
                          পাঠকের নতুন বই অনুরোধ: {toBengaliDigits(newRequestsCount)}টি
                        </button>
                      )}
                      {newOrdersCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setInboxSub('orders');
                            switchSection('inbox');
                          }}
                          className="px-3 py-1.5 bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer text-[var(--ink)]"
                        >
                          নতুন অর্ডার অপেক্ষমাণ: {toBengaliDigits(newOrdersCount)}টি
                        </button>
                      )}
                    </div>
                  </section>
                )}

                <section className="bg-[var(--surface)] border border-[var(--line)] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
                    <div>
                      <h4 className="font-display text-xl text-[var(--ink)]">বিক্রয় ও অর্ডার বিশ্লেষণ</h4>
                      <p className="text-xs text-[var(--muted)] mt-0.5">
                        সক্রিয় অর্ডার থেকে মোট আয় ও সেরা বইয়ের হিসাব
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={adminOrders.length === 0}
                      onClick={() => exportOrdersToCsv(adminOrders)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs border border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10 rounded-[2px] cursor-pointer disabled:opacity-45"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Excel / CSV ডাউনলোড
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)]">
                      <p className="text-[11px] text-[var(--muted)]">মোট বিক্রি (বাতিল বাদে)</p>
                      <p className="font-display text-2xl text-[var(--ink)] mt-1 tabular-nums">
                        {formatBDT(salesAnalytics.totalRevenue)}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)]">
                      <p className="text-[11px] text-[var(--muted)]">সম্পন্ন বিক্রি</p>
                      <p className="font-display text-2xl text-[var(--gold-ink)] mt-1 tabular-nums">
                        {formatBDT(salesAnalytics.completedRevenue)}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)]">
                      <p className="text-[11px] text-[var(--muted)]">গড় অর্ডার মূল্য</p>
                      <p className="font-display text-2xl text-[var(--ink)] mt-1 tabular-nums">
                        {formatBDT(salesAnalytics.avgOrderValue)}
                      </p>
                    </div>
                    <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)]">
                      <p className="text-[11px] text-[var(--muted)]">মোট অর্ডার</p>
                      <p className="font-display text-2xl text-[var(--ink)] mt-1 tabular-nums">
                        {toBengaliDigits(salesAnalytics.totalOrders)}
                      </p>
                    </div>
                  </div>

                  {adminOrders.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)] space-y-2">
                        <p className="text-xs font-medium text-[var(--ink)]">বেশি অর্ডার হওয়া বই</p>
                        {salesAnalytics.topBooks.length === 0 ? (
                          <p className="text-xs text-[var(--muted)]">এখনো কোনো তথ্য নেই।</p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {salesAnalytics.topBooks.map((item) => (
                              <li key={item.title} className="flex items-center justify-between gap-2">
                                <span className="truncate text-[var(--ink)]">{item.title}</span>
                                <span className="shrink-0 text-[var(--muted)] tabular-nums">
                                  {toBengaliDigits(item.qty)} কপি · {formatBDT(item.revenue)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="p-3.5 bg-[var(--bg)] border border-[var(--line)] space-y-2">
                        <p className="text-xs font-medium text-[var(--ink)]">ডেলিভারি এলাকা অনুযায়ী অর্ডার</p>
                        <div className="space-y-1.5 text-xs text-[var(--ink)]">
                          <div className="flex items-center justify-between">
                            <span>ঢাকার ভেতরে</span>
                            <span className="tabular-nums text-[var(--muted)]">
                              {toBengaliDigits(salesAnalytics.dhakaCount)}টি
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>ঢাকার বাইরে</span>
                            <span className="tabular-nums text-[var(--muted)]">
                              {toBengaliDigits(salesAnalytics.outsideCount)}টি
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* 2. BOOKS (Clean Core + Collapsible Extras) */}
            {section === 'books' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-7 items-start">
                <form
                  onSubmit={handleSaveBook}
                  className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">
                      {bookForm.id ? 'বই সম্পাদনা' : 'নতুন বই যোগ করুন'}
                    </h3>
                    {bookForm.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setBookForm({ ...emptyBookForm, writerId: liveWriters[0]?.id ?? '' });
                          setCustomWriterMode(liveWriters.length === 0);
                          setCustomWriterName('');
                          setCustomCategoryMode(false);
                          setShowBookExtras(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        নতুন ফর্ম
                      </button>
                    )}
                  </div>

                  <>
                    <div>
                      <label htmlFor="book-title" className={labelClass}>বইয়ের নাম *</label>
                      <input
                        id="book-title"
                        required
                        maxLength={LIMITS.bookTitle}
                        value={bookForm.title}
                        onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor={customWriterMode ? 'book-custom-writer' : 'book-writer'}
                            className="text-xs font-medium text-[var(--muted)]"
                          >
                            লেখক *
                          </label>
                          {liveWriters.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setCustomWriterMode((prev) => !prev);
                                setCustomWriterName('');
                              }}
                              className="text-[11px] text-[var(--gold-ink)] hover:underline cursor-pointer"
                            >
                              {customWriterMode ? 'তালিকা থেকে বাছুন' : '+ নিজের মতো লিখুন'}
                            </button>
                          )}
                        </div>
                        {customWriterMode || liveWriters.length === 0 ? (
                          <input
                            id="book-custom-writer"
                            required
                            maxLength={LIMITS.writerName}
                            placeholder="লেখকের নাম লিখুন"
                            value={customWriterName}
                            onChange={(e) => setCustomWriterName(e.target.value)}
                            className={inputClass}
                          />
                        ) : (
                          <select
                            id="book-writer"
                            required
                            value={bookForm.writerId}
                            onChange={(e) => {
                              if (e.target.value === '__new__') {
                                setCustomWriterMode(true);
                                setCustomWriterName('');
                              } else {
                                setBookForm({ ...bookForm, writerId: e.target.value });
                              }
                            }}
                            className={inputClass}
                          >
                            <option value="">নির্বাচন করুন</option>
                            {liveWriters.map((w) => (
                              <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                            <option value="__new__">+ নতুন লেখকের নাম লিখুন...</option>
                          </select>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor="book-type"
                            className="text-xs font-medium text-[var(--muted)]"
                          >
                            বিভাগ *
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              if (customCategoryMode) {
                                setCustomCategoryMode(false);
                                if (!categoryOptions.includes(bookForm.type)) {
                                  setBookForm({
                                    ...bookForm,
                                    type: categoryOptions[0] ?? 'উপন্যাস',
                                  });
                                }
                              } else {
                                setCustomCategoryMode(true);
                                setBookForm({ ...bookForm, type: '' });
                              }
                            }}
                            className="text-[11px] text-[var(--gold-ink)] hover:underline cursor-pointer"
                          >
                            {customCategoryMode ? 'তালিকা থেকে বাছুন' : '+ নিজের মতো লিখুন'}
                          </button>
                        </div>
                        {customCategoryMode ? (
                          <input
                            id="book-type"
                            required
                            maxLength={LIMITS.bookType}
                            placeholder="বিভাগের নাম লিখুন (যেমন: ইতিহাস)"
                            value={bookForm.type}
                            onChange={(e) => setBookForm({ ...bookForm, type: e.target.value })}
                            className={inputClass}
                          />
                        ) : (
                          <select
                            id="book-type"
                            required
                            value={
                              categoryOptions.includes(bookForm.type)
                                ? bookForm.type
                                : '__custom__'
                            }
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setCustomCategoryMode(true);
                                setBookForm({ ...bookForm, type: '' });
                              } else {
                                setBookForm({ ...bookForm, type: e.target.value });
                              }
                            }}
                            className={inputClass}
                          >
                            {categoryOptions.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                            <option value="__custom__">+ নিজের মতো বিভাগ লিখুন...</option>
                          </select>
                        )}
                      </div>
                    </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="book-price" className={labelClass}>বিক্রয় মূল্য (৳)</label>
                          <input
                            id="book-price"
                            maxLength={LIMITS.bookPrice}
                            placeholder="২৫০"
                            value={bookForm.price}
                            onChange={(e) => setBookForm({ ...bookForm, price: e.target.value })}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label htmlFor="book-original-price" className={labelClass}>
                            পূর্বমূল্য (৳, ঐচ্ছিক)
                          </label>
                          <input
                            id="book-original-price"
                            maxLength={LIMITS.bookOriginalPrice}
                            placeholder="৩০০"
                            value={bookForm.originalPrice}
                            onChange={(e) =>
                              setBookForm({ ...bookForm, originalPrice: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <span className={labelClass}>প্রচ্ছদের রঙ</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {COVER_COLORS.map((swatch) => (
                            <button
                              key={swatch.hex}
                              type="button"
                              title={swatch.label}
                              aria-label={swatch.label}
                              aria-pressed={bookForm.color === swatch.hex}
                              onClick={() => setBookForm({ ...bookForm, color: swatch.hex })}
                              className={`w-7 h-7 rounded-[2px] border cursor-pointer transition-transform ${
                                bookForm.color === swatch.hex
                                  ? 'border-[var(--gold)] ring-2 ring-[var(--gold)] scale-110'
                                  : 'border-black/20'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="book-about" className={labelClass}>বই সম্পর্কে *</label>
                        <textarea
                          id="book-about"
                          required
                          rows={2}
                          maxLength={LIMITS.bookAbout}
                          value={bookForm.about}
                          onChange={(e) => setBookForm({ ...bookForm, about: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="book-editor-name" className={labelClass}>
                          সম্পাদকের নাম (ঐচ্ছিক)
                        </label>
                        <input
                          id="book-editor-name"
                          maxLength={LIMITS.bookEditorName}
                          placeholder="যেমন: মো. সারোয়ার হোসেন"
                          value={bookForm.editorName}
                          onChange={(e) => setBookForm({ ...bookForm, editorName: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="book-note" className={labelClass}>সম্পাদকের নোট *</label>
                        <textarea
                          id="book-note"
                          required
                          rows={2}
                          maxLength={LIMITS.bookNote}
                          value={bookForm.note}
                          onChange={(e) => setBookForm({ ...bookForm, note: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <ImagePickerField
                        id="book-cover-url"
                        label="বইয়ের প্রচ্ছদ ছবি (ঐচ্ছিক)"
                        value={bookForm.coverUrl}
                        onChange={(nextUrl) => setBookForm({ ...bookForm, coverUrl: nextUrl })}
                        preset="cover"
                        maxLength={LIMITS.bookCoverUrl}
                        helperText="ফোন গ্যালারি বা কম্পিউটার থেকে ছবি নিন। ফাঁকা রাখলে প্রচ্ছদের রঙে ডিজাইন দেখাবে।"
                      />

                      <div className="flex flex-wrap items-center gap-5">
                        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bookForm.isPublic}
                            onChange={(e) => setBookForm({ ...bookForm, isPublic: e.target.checked })}
                            className="accent-[var(--deep)]"
                          />
                          <span>ওয়েবসাইটে দেখান</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bookForm.inStock}
                            onChange={(e) => setBookForm({ ...bookForm, inStock: e.target.checked })}
                            className="accent-[var(--deep)]"
                          />
                          <span>স্টকে আছে</span>
                        </label>
                      </div>

                      {/* Collapsible Advanced Options */}
                      <div className="border-t border-[var(--line)] pt-3">
                        <button
                          type="button"
                          onClick={() => setShowBookExtras((prev) => !prev)}
                          className="w-full flex items-center justify-between text-xs font-medium text-[var(--gold-ink)] py-1 cursor-pointer"
                        >
                          <span>আরও অপশন (প্রচ্ছদ ছবি, নমুনা পাঠ, ব্যাজ, ISBN)</span>
                          {showBookExtras ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {showBookExtras && (
                          <div className="mt-3 space-y-3 pt-2">
                            <div className="grid grid-cols-3 gap-2.5">
                              <div>
                                <label htmlFor="book-year" className={labelClass}>প্রকাশকাল</label>
                                <input
                                  id="book-year"
                                  maxLength={LIMITS.bookYear}
                                  value={bookForm.year}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, year: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="book-pages" className={labelClass}>পৃষ্ঠা</label>
                                <input
                                  id="book-pages"
                                  maxLength={LIMITS.bookPages}
                                  value={bookForm.pages}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, pages: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="book-isbn" className={labelClass}>ISBN</label>
                                <input
                                  id="book-isbn"
                                  maxLength={LIMITS.bookIsbn}
                                  value={bookForm.isbn}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, isbn: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5">
                              <div>
                                <label htmlFor="book-binding" className={labelClass}>বাঁধাই</label>
                                <input
                                  id="book-binding"
                                  placeholder="হার্ডকভার"
                                  maxLength={LIMITS.bookBinding}
                                  value={bookForm.binding}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, binding: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="book-edition" className={labelClass}>সংস্করণ</label>
                                <input
                                  id="book-edition"
                                  placeholder="১ম সংস্করণ"
                                  maxLength={LIMITS.bookEdition}
                                  value={bookForm.edition}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, edition: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label htmlFor="book-paper" className={labelClass}>কাগজের মান</label>
                                <input
                                  id="book-paper"
                                  placeholder="৮০ গ্রাম অফসেট"
                                  maxLength={LIMITS.bookPaperQuality}
                                  value={bookForm.paperQuality}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, paperQuality: e.target.value })
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                            <div>
                              <label htmlFor="book-excerpt" className={labelClass}>
                                একটু পড়ে দেখুন — নমুনা পাঠাংশ
                              </label>
                              <textarea
                                id="book-excerpt"
                                rows={3}
                                maxLength={LIMITS.bookSampleExcerpt}
                                value={bookForm.sampleExcerpt}
                                onChange={(e) =>
                                  setBookForm({ ...bookForm, sampleExcerpt: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>

                            <div className="space-y-2.5 pt-1 border-t border-[var(--line)]">
                              <div className="flex items-center justify-between gap-2">
                                <span className={labelClass + ' mb-0'}>
                                  ভেতরের নমুনা পাতা — ছবি (সর্বোচ্চ ৪টি)
                                </span>
                                {bookForm.samplePages.length < 4 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBookForm({
                                        ...bookForm,
                                        samplePages: [...bookForm.samplePages, ''],
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    নমুনা পাতা যোগ করুন
                                  </button>
                                )}
                              </div>
                              {bookForm.samplePages.map((pageUrl, pageIndex) => (
                                <div key={`sample-page-${pageIndex}`} className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-[var(--muted)]">
                                      নমুনা পাতা {toBengaliDigits(pageIndex + 1)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setBookForm({
                                          ...bookForm,
                                          samplePages: bookForm.samplePages.filter(
                                            (_, idx) => idx !== pageIndex,
                                          ),
                                        })
                                      }
                                      className="text-[11px] text-[#8a2323] hover:underline cursor-pointer"
                                    >
                                      সরান
                                    </button>
                                  </div>
                                  <ImagePickerField
                                    id={`book-sample-page-${pageIndex}`}
                                    label=""
                                    value={pageUrl}
                                    onChange={(nextUrl) =>
                                      setBookForm({
                                        ...bookForm,
                                        samplePages: bookForm.samplePages.map((u, idx) =>
                                          idx === pageIndex ? nextUrl : u,
                                        ),
                                      })
                                    }
                                    preset="cover"
                                    maxLength={LIMITS.bookCoverUrl}
                                  />
                                </div>
                              ))}
                            </div>

                            <div>
                              <label htmlFor="book-sample-pdf" className={labelClass}>
                                একটু পড়ে দেখুন — PDF প্রিভিউ লিঙ্ক (ঐচ্ছিক)
                              </label>
                              <input
                                id="book-sample-pdf"
                                type="text"
                                inputMode="url"
                                maxLength={LIMITS.readUrl}
                                placeholder="https://drive.google.com/... বা সরাসরি PDF লিঙ্ক"
                                value={bookForm.samplePdfUrl}
                                onChange={(e) =>
                                  setBookForm({ ...bookForm, samplePdfUrl: e.target.value })
                                }
                                className={inputClass}
                              />
                              <p className="text-[11px] text-[var(--muted)] mt-1">
                                Google Drive শেয়ার লিঙ্ক বা যেকোনো HTTPS PDF লিঙ্ক দিলে রিডার সরাসরি প্রিভিউ দেখাবে।
                              </p>
                            </div>

                            <div>
                              <label htmlFor="book-url" className={labelClass}>
                                ব্লগ বা অতিরিক্ত লিঙ্ক
                              </label>
                              <input
                                id="book-url"
                                type="text"
                                inputMode="url"
                                maxLength={LIMITS.readUrl}
                                placeholder="https://..."
                                value={bookForm.readUrl}
                                onChange={(e) =>
                                  setBookForm({ ...bookForm, readUrl: e.target.value })
                                }
                                className={inputClass}
                              />
                            </div>

                            <div className="flex flex-wrap gap-4 pt-1">
                              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bookForm.isNewRelease}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, isNewRelease: e.target.checked })
                                  }
                                  className="accent-[var(--deep)]"
                                />
                                <span>নতুন প্রকাশনা</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bookForm.isBestseller}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, isBestseller: e.target.checked })
                                  }
                                  className="accent-[var(--deep)]"
                                />
                                <span>বেস্টসেলার</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bookForm.isPreOrder}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, isPreOrder: e.target.checked })
                                  }
                                  className="accent-[var(--deep)]"
                                />
                                <span>প্রি-অর্ডার</span>
                              </label>
                              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={bookForm.isPublisherPick}
                                  onChange={(e) =>
                                    setBookForm({ ...bookForm, isPublisherPick: e.target.checked })
                                  }
                                  className="accent-[var(--deep)]"
                                />
                                <span>বর্ণবীজ সংগ্রহ</span>
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-1">
                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                        >
                          {bookForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'বই যুক্ত করুন'}
                        </button>
                      </div>
                    </>
                </form>

                {/* Book List */}
                <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">
                      সব বই ({toBengaliDigits(liveBooks.length)})
                    </h3>
                    {liveBooks.length > 0 && (
                      <button
                        type="button"
                        onClick={openBulkEdit}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-[2px] border cursor-pointer transition-colors ${
                          bulkMode
                            ? 'border-[var(--deep)] bg-[var(--deep)] text-[#f1f5f2]'
                            : 'border-[var(--gold)] text-[var(--gold-ink)] hover:bg-[var(--gold)]/10'
                        }`}
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        {bulkMode ? 'সাধারণ তালিকা' : 'দ্রুত দাম ও স্টক'}
                      </button>
                    )}
                  </div>

                  {liveBooks.length === 0 ? (
                    <p className="text-sm text-[var(--muted)] py-4">এখনো কোনো বই নেই।</p>
                  ) : bulkMode ? (
                    <div className="space-y-3 pt-2">
                      <p className="text-xs text-[var(--muted)]">
                        নিচ থেকে একসাথে সব বইয়ের দাম, স্টক ও ব্যাজ পরিবর্তন করে সেভ করুন।
                      </p>
                      <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
                        {liveBooks.map((b) => {
                          const draft = bulkDrafts[b.id] ?? {
                            price: b.price ?? '',
                            originalPrice: b.originalPrice ?? '',
                            inStock: b.inStock !== false,
                            isNewRelease: Boolean(b.isNewRelease),
                            isBestseller: Boolean(b.isBestseller),
                            isPreOrder: Boolean(b.isPreOrder),
                          };
                          const patchDraft = (patch: Partial<typeof draft>) =>
                            setBulkDrafts((prev) => ({
                              ...prev,
                              [b.id]: { ...draft, ...patch },
                            }));
                          return (
                            <div
                              key={b.id}
                              className="p-3 bg-[var(--bg)] border border-[var(--line)] space-y-2"
                            >
                              <p className="font-medium text-sm text-[var(--ink)] truncate">{b.title}</p>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  maxLength={LIMITS.bookPrice}
                                  placeholder="বিক্রয় মূল্য"
                                  value={draft.price}
                                  onChange={(e) => patchDraft({ price: e.target.value })}
                                  className="px-2.5 py-1.5 text-xs bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                                />
                                <input
                                  type="text"
                                  maxLength={LIMITS.bookOriginalPrice}
                                  placeholder="পূর্বমূল্য"
                                  value={draft.originalPrice}
                                  onChange={(e) => patchDraft({ originalPrice: e.target.value })}
                                  className="px-2.5 py-1.5 text-xs bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink)]">
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.inStock}
                                    onChange={(e) => patchDraft({ inStock: e.target.checked })}
                                    className="accent-[var(--deep)]"
                                  />
                                  <span>স্টক</span>
                                </label>
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.isNewRelease}
                                    onChange={(e) => patchDraft({ isNewRelease: e.target.checked })}
                                    className="accent-[var(--deep)]"
                                  />
                                  <span>নতুন</span>
                                </label>
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.isBestseller}
                                    onChange={(e) => patchDraft({ isBestseller: e.target.checked })}
                                    className="accent-[var(--deep)]"
                                  />
                                  <span>বেস্টসেলার</span>
                                </label>
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.isPreOrder}
                                    onChange={(e) => patchDraft({ isPreOrder: e.target.checked })}
                                    className="accent-[var(--deep)]"
                                  />
                                  <span>প্রি-অর্ডার</span>
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSaveBulkBooks}
                        className="w-full py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                      >
                        সব পরিবর্তন সেভ করুন
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {liveBooks.map((b) => {
                        const wName = liveWriters.find((w) => w.id === b.writerId)?.name ?? 'অজ্ঞাত লেখক';
                        return (
                          <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-5 h-7 shrink-0 border border-[#d9a93a]/80"
                                style={{ backgroundColor: b.color }}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{b.title}</p>
                                <p className="text-xs text-[var(--muted)] truncate">
                                  {wName}
                                  {b.price?.trim() ? ` · ৳${b.price.trim()}` : ''}
                                  {b.inStock === false ? ' · স্টক নেই' : ''}
                                  {!b.isPublic ? ' · খসড়া' : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label="সম্পাদনা"
                                onClick={() => {
                                  setCustomWriterMode(false);
                                  setCustomWriterName('');
                                  setCustomCategoryMode(false);
                                  setBookForm({
                                    id: b.id,
                                    title: b.title,
                                    writerId: b.writerId,
                                    type: b.type,
                                    color: b.color,
                                    year: b.year ?? '',
                                    pages: b.pages ?? '',
                                    isbn: b.isbn ?? '',
                                    readUrl: b.readUrl ?? '',
                                    price: b.price ?? '',
                                    originalPrice: b.originalPrice ?? '',
                                    inStock: b.inStock !== false,
                                    coverUrl: b.coverUrl ?? '',
                                    sampleExcerpt: b.sampleExcerpt ?? '',
                                    samplePages: b.samplePages ?? [],
                                    samplePdfUrl: b.samplePdfUrl ?? '',
                                    binding: b.binding ?? '',
                                    edition: b.edition ?? '',
                                    paperQuality: b.paperQuality ?? '',
                                    isNewRelease: Boolean(b.isNewRelease),
                                    isBestseller: Boolean(b.isBestseller),
                                    isPreOrder: Boolean(b.isPreOrder),
                                    isPublisherPick: Boolean(b.isPublisherPick),
                                    about: b.about,
                                    note: b.note,
                                    editorName: b.editorName ?? '',
                                    isPublic: b.isPublic,
                                  });
                                }}
                                className="p-2 text-[var(--muted)] hover:text-[var(--gold-ink)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  aria-label="মুছুন"
                                  onClick={() =>
                                    setPendingDelete({ kind: 'book', id: b.id, label: b.title })
                                  }
                                  className="p-2 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* 3. WRITERS (Clean Core + Collapsible Bio/Awards) */}
            {section === 'writers' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-7 items-start">
                <form
                  onSubmit={handleSaveWriter}
                  className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                    <h3 className="font-display text-2xl">
                      {writerForm.id ? 'লেখক সম্পাদনা' : 'নতুন লেখক যোগ করুন'}
                    </h3>
                    {writerForm.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setWriterForm(emptyWriterForm);
                          setShowWriterExtras(false);
                        }}
                        className="inline-flex items-center gap-1 text-xs text-[var(--gold-ink)] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        নতুন ফর্ম
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="writer-name" className={labelClass}>লেখকের নাম *</label>
                    <input
                      id="writer-name"
                      required
                      maxLength={LIMITS.writerName}
                      value={writerForm.name}
                      onChange={(e) => setWriterForm({ ...writerForm, name: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="writer-role" className={labelClass}>পরিচয়</label>
                      <input
                        id="writer-role"
                        maxLength={LIMITS.writerRole}
                        placeholder="কবি, কথাসাহিত্যিক"
                        value={writerForm.role}
                        onChange={(e) => setWriterForm({ ...writerForm, role: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="writer-era" className={labelClass}>সময়কাল</label>
                      <input
                        id="writer-era"
                        maxLength={LIMITS.writerEra}
                        placeholder="১৯৪৯–২০২৪"
                        value={writerForm.era}
                        onChange={(e) => setWriterForm({ ...writerForm, era: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <ImagePickerField
                    id="writer-photo"
                    label="লেখকের ছবি (ঐচ্ছিক)"
                    value={writerForm.photoUrl}
                    onChange={(nextUrl) => setWriterForm({ ...writerForm, photoUrl: nextUrl })}
                    preset="portrait"
                    maxLength={LIMITS.writerPhotoUrl}
                    helperText="গ্যালারি বা ডিভাইস থেকে লেখকের ছবি যুক্ত করুন। ফাঁকা রাখলে নামের আদ্যক্ষর দেখাবে।"
                  />

                  <div>
                    <label htmlFor="writer-bio" className={labelClass}>সংক্ষিপ্ত পরিচিতি *</label>
                    <textarea
                      id="writer-bio"
                      required
                      rows={3}
                      maxLength={LIMITS.writerBio}
                      value={writerForm.bio}
                      onChange={(e) => setWriterForm({ ...writerForm, bio: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={writerForm.isPublic}
                      onChange={(e) => setWriterForm({ ...writerForm, isPublic: e.target.checked })}
                      className="accent-[var(--deep)]"
                    />
                    <span>ওয়েবসাইটে দেখান</span>
                  </label>

                  {/* Collapsible Writer Extras */}
                  <div className="border-t border-[var(--line)] pt-3">
                    <button
                      type="button"
                      onClick={() => setShowWriterExtras((prev) => !prev)}
                      className="w-full flex items-center justify-between text-xs font-medium text-[var(--gold-ink)] py-1 cursor-pointer"
                    >
                      <span>বিস্তারিত জীবনী, জন্ম-মৃত্যু ও পুরস্কার (ঐচ্ছিক)</span>
                      {showWriterExtras ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showWriterExtras && (
                      <div className="mt-3 space-y-3 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="writer-en-name" className={labelClass}>নাম (ইংরেজি)</label>
                            <input
                              id="writer-en-name"
                              maxLength={LIMITS.writerEnglishName}
                              value={writerForm.englishName}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, englishName: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label htmlFor="writer-birth-place" className={labelClass}>জন্মস্থান</label>
                            <input
                              id="writer-birth-place"
                              maxLength={LIMITS.writerBirthPlace}
                              value={writerForm.birthPlace}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, birthPlace: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="writer-birth-date" className={labelClass}>জন্ম তারিখ</label>
                            <input
                              id="writer-birth-date"
                              maxLength={LIMITS.writerBirthDate}
                              value={writerForm.birthDate}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, birthDate: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label htmlFor="writer-death-date" className={labelClass}>মৃত্যু তারিখ</label>
                            <input
                              id="writer-death-date"
                              maxLength={LIMITS.writerDeathDate}
                              value={writerForm.deathDate}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, deathDate: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="writer-long-bio" className={labelClass}>বিস্তারিত জীবনী</label>
                          <textarea
                            id="writer-long-bio"
                            rows={4}
                            maxLength={LIMITS.writerLongBio}
                            value={writerForm.longBio}
                            onChange={(e) =>
                              setWriterForm({ ...writerForm, longBio: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="writer-awards" className={labelClass}>পুরস্কার ও সম্মাননা</label>
                            <textarea
                              id="writer-awards"
                              rows={2}
                              maxLength={LIMITS.writerAwards}
                              value={writerForm.awards}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, awards: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label htmlFor="writer-notable" className={labelClass}>উল্লেখযোগ্য রচনা</label>
                            <textarea
                              id="writer-notable"
                              rows={2}
                              maxLength={LIMITS.writerNotableWorks}
                              value={writerForm.notableWorks}
                              onChange={(e) =>
                                setWriterForm({ ...writerForm, notableWorks: e.target.value })
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium bg-[var(--deep)] text-[#f1f5f2] hover:bg-[var(--deep-hover)] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                    >
                      {writerForm.id ? 'পরিবর্তন সংরক্ষণ করুন' : 'লেখক যুক্ত করুন'}
                    </button>
                  </div>
                </form>

                {/* Writer List */}
                <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                  <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
                    সব লেখক ({toBengaliDigits(liveWriters.length)})
                  </h3>
                  {liveWriters.length === 0 ? (
                    <p className="text-sm text-[var(--muted)] py-4">এখনো কোনো লেখক নেই।</p>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {liveWriters.map((w) => {
                        const count = liveBooks.filter((b) => b.writerId === w.id).length;
                        return (
                          <li key={w.id} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{w.name}</p>
                              <p className="text-xs text-[var(--muted)] truncate">
                                {toBengaliDigits(count)}টি বই
                                {!w.isPublic ? ' · খসড়া' : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label="সম্পাদনা"
                                onClick={() =>
                                  setWriterForm({
                                    id: w.id,
                                    name: w.name,
                                    englishName: w.englishName ?? '',
                                    role: w.role ?? '',
                                    photoUrl: w.photoUrl ?? '',
                                    birthDate: w.birthDate ?? '',
                                    birthPlace: w.birthPlace ?? '',
                                    deathDate: w.deathDate ?? '',
                                    era: w.era ?? '',
                                    bio: w.bio,
                                    longBio: w.longBio ?? '',
                                    awards: w.awards ?? '',
                                    notableWorks: w.notableWorks ?? '',
                                    isPublic: w.isPublic,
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
                                  onClick={() => requestDeleteWriter(w)}
                                  className="p-2 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* 4. INBOX & OFFERS (Single Tab with Simple Sub-Tabs) */}
            {section === 'inbox' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-3">
                  {(
                    [
                      { key: 'orders', label: 'অর্ডার', count: adminOrders.length },
                      { key: 'combos', label: 'কম্বো প্যাকেজ', count: adminCombos.length },
                      { key: 'coupons', label: 'কুপন ও ছাড়', count: adminCoupons.length },
                      { key: 'news', label: 'খবর ও ইভেন্ট', count: adminNews.length },
                      { key: 'banners', label: 'ব্যানার ও ঘোষণা', count: adminBanners.length },
                      { key: 'reviews', label: 'রিভিউ', count: adminReviews.length },
                      { key: 'questions', label: 'প্রশ্নোত্তর', count: adminQuestions.length },
                      { key: 'requests', label: 'অনুরোধ', count: adminRequests.length },
                      { key: 'manuscripts', label: 'পাণ্ডুলিপি', count: adminManuscripts.length },
                    ] as Array<{ key: InboxSubTab; label: string; count: number }>
                  ).map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => {
                        setInboxSub(sub.key);
                        setNotice(null);
                      }}
                      className={`px-3.5 py-2 text-xs sm:text-sm rounded-[2px] border cursor-pointer transition-colors ${
                        inboxSub === sub.key
                          ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                      }`}
                    >
                      {sub.label}{' '}
                      <span className="opacity-75 tabular-nums">
                        ({toBengaliDigits(sub.count)})
                      </span>
                    </button>
                  ))}
                </div>

                {inboxSub === 'orders' ||
                inboxSub === 'news' ||
                inboxSub === 'banners' ||
                inboxSub === 'coupons' ? (
                  <AdminExtrasTabs
                    tab={inboxSub}
                    isAdmin={isAdmin}
                    orders={adminOrders}
                    newsEvents={adminNews}
                    banners={adminBanners}
                    coupons={adminCoupons}
                    storefront={storefrontCfg}
                    siteContent={siteContent}
                    siteInfo={siteInfo}
                    onNotice={setNotice}
                    onRefreshAll={async () => {
                      await Promise.all([refreshStorefrontExtras(), onRefresh()]);
                    }}
                  />
                ) : (
                  <AdminStorefrontTabs
                    tab={inboxSub}
                    isAdmin={isAdmin}
                    books={books}
                    combos={adminCombos}
                    reviews={adminReviews}
                    questions={adminQuestions}
                    requests={adminRequests}
                    manuscripts={adminManuscripts}
                    onNotice={setNotice}
                    onRefreshAll={async () => {
                      await Promise.all([refreshStorefrontExtras(), onRefresh()]);
                    }}
                  />
                )}
              </div>
            )}

            {/* 5. SETTINGS & TEAM (Admin Only, 3 Clean Sub-Tabs) */}
            {section === 'settings' && isAdmin && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-3">
                  {(
                    [
                      { key: 'cms-contact', label: 'যোগাযোগ ও পরিচিতি' },
                      { key: 'cms-editor', label: 'লোগো ও লেখা' },
                      { key: 'access', label: `টিম ও অনুমতি (${toBengaliDigits(accessRoles.length + 1)})` },
                    ] as Array<{ key: SettingsSubTab; label: string }>
                  ).map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => {
                        setSettingsSub(sub.key);
                        setNotice(null);
                      }}
                      className={`px-4 py-2 text-xs sm:text-sm rounded-[2px] border cursor-pointer transition-colors ${
                        settingsSub === sub.key
                          ? 'bg-[var(--deep)] text-[#f1f5f2] border-[var(--deep)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                {settingsSub === 'cms-contact' && (
                  <SiteContentEditor
                    section="cms-contact"
                    draft={cmsDraft}
                    infoDraft={infoForm}
                    busy={busy}
                    onChangeDraft={setCmsDraft}
                    onChangeInfo={setInfoForm}
                    onSaveContent={handleSaveCmsContent}
                    onSaveContactAndInfo={handleSaveContactAndInfo}
                    onResetSection={handleResetCmsSection}
                  />
                )}

                {settingsSub === 'cms-editor' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {CMS_SUB_LABELS.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setCmsSub(item.key)}
                          className={`px-3 py-1.5 text-xs rounded-[2px] border cursor-pointer ${
                            cmsSub === item.key
                              ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--ink)] font-medium'
                              : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <SiteContentEditor
                      section={cmsSub}
                      draft={cmsDraft}
                      infoDraft={infoForm}
                      busy={busy}
                      onChangeDraft={setCmsDraft}
                      onChangeInfo={setInfoForm}
                      onSaveContent={handleSaveCmsContent}
                      onSaveContactAndInfo={handleSaveContactAndInfo}
                      onResetSection={handleResetCmsSection}
                    />
                  </div>
                )}

                {settingsSub === 'access' && (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-7 items-start">
                    <form
                      onSubmit={handleSaveAccess}
                      className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6 space-y-4"
                    >
                      <div className="pb-3 border-b border-[var(--line)]">
                        <h3 className="font-display text-2xl">নতুন অ্যাডমিন / মডারেটর</h3>
                        <p className="text-xs text-[var(--muted)] mt-1">
                          এখানে যুক্ত ইমেইলগুলোই লগইন করতে পারবে।
                        </p>
                      </div>

                      <div>
                        <label htmlFor="access-email" className={labelClass}>Google ইমেইল *</label>
                        <input
                          id="access-email"
                          type="email"
                          required
                          maxLength={LIMITS.accessEmail}
                          placeholder="name@gmail.com"
                          value={accessForm.email}
                          onChange={(e) => setAccessForm({ ...accessForm, email: e.target.value })}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="access-name" className={labelClass}>নাম (ঐচ্ছিক)</label>
                        <input
                          id="access-name"
                          maxLength={LIMITS.accessDisplayName}
                          value={accessForm.displayName}
                          onChange={(e) =>
                            setAccessForm({ ...accessForm, displayName: e.target.value })
                          }
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="access-role" className={labelClass}>দায়িত্ব *</label>
                        <select
                          id="access-role"
                          value={accessForm.role}
                          onChange={(e) =>
                            setAccessForm({ ...accessForm, role: e.target.value as AccessRoleType })
                          }
                          className={inputClass}
                        >
                          <option value="moderator">মডারেটর (বই ও লেখক)</option>
                          <option value="admin">অ্যাডমিন (সম্পূর্ণ নিয়ন্ত্রণ)</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="px-5 py-2.5 text-sm bg-[var(--deep)] text-[#f1f5f2] border border-[var(--gold)] rounded-[2px] cursor-pointer disabled:opacity-60"
                      >
                        অনুমতি যুক্ত করুন
                      </button>
                    </form>

                    <div className="bg-[var(--surface)] border border-[var(--line)] p-5 sm:p-6">
                      <h3 className="font-display text-2xl pb-3 mb-2 border-b border-[var(--line)]">
                        অনুমোদিত টিম ({toBengaliDigits(accessRoles.length + 1)})
                      </h3>
                      <ul className="divide-y divide-[var(--line)]">
                        <li className="py-3">
                          <p className="font-medium text-sm truncate">{ADMIN_EMAIL}</p>
                          <p className="text-xs text-[var(--gold-ink)]">প্রধান অ্যাডমিন</p>
                        </li>
                        {accessRoles.map((entry) => (
                          <li key={entry.email} className="flex items-center justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">
                                {entry.displayName ? `${entry.displayName} (${entry.email})` : entry.email}
                              </p>
                              <p className="text-xs text-[var(--muted)]">
                                {entry.role === 'admin' ? 'অ্যাডমিন' : 'মডারেটর'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleToggleAccessRole(entry)}
                                className="px-2.5 py-1 text-xs border border-[var(--line)] hover:border-[var(--gold)] rounded-[2px] cursor-pointer"
                              >
                                {entry.role === 'admin' ? 'মডারেটর' : 'অ্যাডমিন'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                aria-label="বাতিল করুন"
                                onClick={() =>
                                  setPendingDelete({
                                    kind: 'access',
                                    id: entry.email,
                                    label: entry.email,
                                  })
                                }
                                className="p-1.5 text-[var(--muted)] hover:text-[#8a2323] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
