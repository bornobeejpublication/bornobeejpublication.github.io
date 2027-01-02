import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AccessRole,
  AccessRoleType,
  ADMIN_EMAIL,
  ASSET_OR_IMAGE_PATTERN,
  Book,
  Bookmark,
  BookQuestion,
  BookRequest,
  BookRequestStatus,
  BookRequestType,
  Combo,
  Coupon,
  CouponDiscountType,
  DeliveryZone,
  EMAIL_PATTERN,
  HeroBanner,
  HEX_COLOR_PATTERN,
  ID_PATTERN,
  LIMITS,
  MAX_IMAGE_DATA_URL_LENGTH,
  Manuscript,
  ManuscriptStatus,
  NewsCategory,
  NewsEvent,
  OperationType,
  Order,
  OrderItem,
  OrderStatus,
  OrderTracking,
  PaymentMethod,
  Review,
  SiteContent,
  SiteInfo,
  StorefrontConfig,
  URL_PATTERN,
  Writer,
} from '../types';
import { DEFAULT_LOGO_URL, DEFAULT_SITE_CONTENT, mergeSiteContent } from './defaultSiteContent';
import { slugifyAscii } from './writerUrl';
import { auth, db, handleFirestoreError } from './firebase';
import {
  STARTER_BOOKS,
  STARTER_COMBOS,
  STARTER_NEWS_EVENTS,
  STARTER_SITE_INFO,
  STARTER_WRITERS,
} from './seedData';

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
  const cleaned = `${prefix}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 128);
}

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function normalizeWebUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function validateUrl(url: string): string {
  const trimmed = clamp(normalizeWebUrl(url), LIMITS.readUrl);
  if (!trimmed) return '';
  if (!URL_PATTERN.test(trimmed)) {
    throw new Error('লিঙ্কটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।');
  }
  return trimmed;
}

export function validateImageUrl(url: string): string {
  const trimmed = clamp(url, MAX_IMAGE_DATA_URL_LENGTH);
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) {
    if (!/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
      throw new Error('অনুগ্রহ করে JPG, PNG বা WebP ছবি নির্বাচন করুন।');
    }
    return trimmed;
  }
  if (trimmed.length > LIMITS.readUrl || !URL_PATTERN.test(trimmed)) {
    throw new Error('ছবির লিঙ্কটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।');
  }
  return trimmed;
}

function validateNavOrUrl(url: string): string {
  const trimmed = clamp(url, LIMITS.readUrl);
  if (!trimmed) return '';
  if (!/^(https:\/\/.*|http:\/\/.*|#.*|\/.*|)$/.test(trimmed)) {
    throw new Error('লিঙ্কটি https://, http://, / অথবা # দিয়ে শুরু হতে হবে।');
  }
  return trimmed;
}

async function resolveUniqueSlugId(
  collectionName: 'writers' | 'books',
  preferredSource: string,
  fallbackPrefix: string,
): Promise<string> {
  const base = slugifyAscii(preferredSource);
  if (!base || !ID_PATTERN.test(base)) {
    return makeSafeId(fallbackPrefix);
  }
  for (let i = 0; i < 8; i += 1) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    try {
      const snap = await getDoc(doc(db, collectionName, candidate));
      if (!snap.exists()) return candidate;
    } catch {
      return makeSafeId(fallbackPrefix);
    }
  }
  return makeSafeId(fallbackPrefix);
}

export async function fetchPublicWriters(): Promise<Writer[]> {
  const path = 'writers';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Writer, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllWritersForAdmin(): Promise<Writer[]> {
  const path = 'writers';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Writer, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicBooks(): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Book, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBooksForAdmin(): Promise<Book[]> {
  const path = 'books';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Book, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSiteInfo(): Promise<SiteInfo | null> {
  const path = 'siteInfo/main';
  try {
    const snap = await getDoc(doc(db, 'siteInfo', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as SiteInfo;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchSiteContent(): Promise<SiteContent | null> {
  const path = 'siteInfo/content';
  try {
    const snap = await getDoc(doc(db, 'siteInfo', 'content'));
    if (!snap.exists()) return null;
    return mergeSiteContent(snap.data() as Partial<SiteContent>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserBookmarks(userId: string): Promise<Bookmark[]> {
  if (!userId || !ID_PATTERN.test(userId)) return [];
  const path = `users/${userId}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', userId, 'bookmarks'),
      where('userId', '==', userId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Bookmark, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleUserBookmark(
  userId: string,
  book: Book,
  writerName: string,
  currentlySaved: boolean,
): Promise<boolean> {
  const path = `users/${userId}/bookmarks/${book.id}`;
  const ref = doc(db, 'users', userId, 'bookmarks', book.id);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
      return false;
    }
    const payload = {
      userId,
      bookId: book.id,
      bookTitle: clamp(book.title, LIMITS.bookTitle) || 'অনামা বই',
      writerName: clamp(writerName, LIMITS.writerName) || 'অজ্ঞাত লেখক',
      color: HEX_COLOR_PATTERN.test(book.color) ? book.color : '#1f5a47',
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, currentlySaved ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export async function fetchUserWishlist(userId: string): Promise<string[]> {
  if (!userId || !ID_PATTERN.test(userId)) return [];
  const path = `users/${userId}/wishlist`;
  try {
    const q = query(
      collection(db, 'users', userId, 'wishlist'),
      where('userId', '==', userId),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setUserWishlistItem(
  userId: string,
  bookId: string,
  wishlisted: boolean,
): Promise<void> {
  if (!userId || !ID_PATTERN.test(userId) || !bookId || !ID_PATTERN.test(bookId)) return;
  const path = `users/${userId}/wishlist/${bookId}`;
  const ref = doc(db, 'users', userId, 'wishlist', bookId);
  try {
    if (!wishlisted) {
      await deleteDoc(ref);
      return;
    }
    await setDoc(ref, {
      userId,
      bookId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, wishlisted ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function syncLocalWishlistToCloud(
  userId: string,
  localBookIds: string[],
  validBookIds: Set<string>,
): Promise<string[]> {
  if (!userId || !ID_PATTERN.test(userId)) return localBookIds;
  const cloudIds = await fetchUserWishlist(userId);
  const cloudSet = new Set(cloudIds);
  const toUpload = localBookIds.filter(
    (id) => ID_PATTERN.test(id) && validBookIds.has(id) && !cloudSet.has(id),
  );
  if (toUpload.length > 0) {
    const batch = writeBatch(db);
    for (const bookId of toUpload.slice(0, 50)) {
      batch.set(doc(db, 'users', userId, 'wishlist', bookId), {
        userId,
        bookId,
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/wishlist`);
    }
  }
  return Array.from(new Set([...cloudIds, ...toUpload]));
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  if (!userId || !ID_PATTERN.test(userId)) return [];
  const path = `users/${userId}/orders`;
  try {
    const q = query(
      collection(db, 'users', userId, 'orders'),
      where('userId', '==', userId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }))
      .sort((a, b) => {
        const aMs = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const bMs = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface WriterInput {
  id?: string;
  name: string;
  englishName?: string;
  role?: string;
  photoUrl?: string;
  birthDate?: string;
  birthPlace?: string;
  deathDate?: string;
  era?: string;
  bio: string;
  longBio?: string;
  awards?: string;
  notableWorks?: string;
  isPublic: boolean;
}

export async function saveWriter(input: WriterInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const name = clamp(input.name, LIMITS.writerName);
  const englishName = clamp(input.englishName ?? '', LIMITS.writerEnglishName);
  const role = clamp(input.role ?? '', LIMITS.writerRole);
  const photoUrl = validateImageUrl(input.photoUrl ?? '');
  const birthDate = clamp(input.birthDate ?? '', LIMITS.writerBirthDate);
  const birthPlace = clamp(input.birthPlace ?? '', LIMITS.writerBirthPlace);
  const deathDate = clamp(input.deathDate ?? '', LIMITS.writerDeathDate);
  const era = clamp(input.era ?? '', LIMITS.writerEra);
  const bio = clamp(input.bio, LIMITS.writerBio);
  const longBio = clamp(input.longBio ?? '', LIMITS.writerLongBio);
  const awards = clamp(input.awards ?? '', LIMITS.writerAwards);
  const notableWorks = clamp(input.notableWorks ?? '', LIMITS.writerNotableWorks);

  if (!name || !bio) {
    throw new Error('লেখকের নাম ও সংক্ষিপ্ত পরিচিতি দেওয়া আবশ্যক।');
  }

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id =
    isUpdate && input.id
      ? input.id
      : await resolveUniqueSlugId('writers', englishName || name, 'w');
  const path = `writers/${id}`;

  const fields = {
    name,
    englishName,
    role,
    photoUrl,
    birthDate,
    birthPlace,
    deathDate,
    era,
    bio,
    longBio,
    awards,
    notableWorks,
    isPublic: Boolean(input.isPublic),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'writers', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'writers', id), {
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeWriter(writerId: string): Promise<void> {
  const path = `writers/${writerId}`;
  try {
    await deleteDoc(doc(db, 'writers', writerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface BookInput {
  id?: string;
  title: string;
  writerId: string;
  type: string;
  color: string;
  about: string;
  note: string;
  editorName?: string;
  year?: string;
  pages?: string;
  isbn?: string;
  readUrl?: string;
  price?: string;
  originalPrice?: string;
  inStock?: boolean;
  coverUrl?: string;
  sampleExcerpt?: string;
  samplePages?: string[];
  samplePdfUrl?: string;
  binding?: string;
  edition?: string;
  paperQuality?: string;
  isNewRelease?: boolean;
  isBestseller?: boolean;
  isPreOrder?: boolean;
  isPublisherPick?: boolean;
  isPublic: boolean;
}

export async function saveBook(input: BookInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const title = clamp(input.title, LIMITS.bookTitle);
  const writerId = input.writerId.trim();
  const type = clamp(input.type, LIMITS.bookType);
  const color = input.color.trim();
  const about = clamp(input.about, LIMITS.bookAbout);
  const note = clamp(input.note, LIMITS.bookNote);
  const editorName = clamp(input.editorName ?? '', LIMITS.bookEditorName);
  const year = clamp(input.year ?? '', LIMITS.bookYear);
  const pages = clamp(input.pages ?? '', LIMITS.bookPages);
  const isbn = clamp(input.isbn ?? '', LIMITS.bookIsbn);
  const readUrl = validateUrl(input.readUrl ?? '');
  const price = clamp(input.price ?? '', LIMITS.bookPrice);
  const originalPrice = clamp(input.originalPrice ?? '', LIMITS.bookOriginalPrice);
  const inStock = input.inStock !== false;
  const coverUrl = validateImageUrl(input.coverUrl ?? '');
  const sampleExcerpt = clamp(input.sampleExcerpt ?? '', LIMITS.bookSampleExcerpt);
  const samplePages = (input.samplePages ?? [])
    .map((url) => validateImageUrl(url))
    .filter((url) => url.length > 0)
    .slice(0, 4);
  const samplePdfUrl = validateUrl(input.samplePdfUrl ?? '');
  const binding = clamp(input.binding ?? '', LIMITS.bookBinding);
  const edition = clamp(input.edition ?? '', LIMITS.bookEdition);
  const paperQuality = clamp(input.paperQuality ?? '', LIMITS.bookPaperQuality);
  const isNewRelease = Boolean(input.isNewRelease);
  const isBestseller = Boolean(input.isBestseller);
  const isPreOrder = Boolean(input.isPreOrder);
  const isPublisherPick = Boolean(input.isPublisherPick);

  if (!title) throw new Error('বইয়ের নাম লিখুন।');
  if (!writerId || !ID_PATTERN.test(writerId)) throw new Error('একজন লেখক নির্বাচন করুন।');
  if (!type) throw new Error('বইয়ের ধরন লিখুন।');
  if (!HEX_COLOR_PATTERN.test(color)) throw new Error('সঠিক রঙ নির্বাচন করুন।');
  if (!about) throw new Error('বইয়ের সংক্ষিপ্ত বিবরণ লিখুন।');
  if (!note) throw new Error('সম্পাদকের নোট লিখুন।');

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id =
    isUpdate && input.id ? input.id : await resolveUniqueSlugId('books', title, 'b');
  const path = `books/${id}`;

  const fields = {
    title,
    writerId,
    type,
    color,
    about,
    note,
    editorName,
    year,
    pages,
    isbn,
    readUrl,
    price,
    originalPrice,
    inStock,
    coverUrl,
    sampleExcerpt,
    samplePages,
    samplePdfUrl,
    binding,
    edition,
    paperQuality,
    isNewRelease,
    isBestseller,
    isPreOrder,
    isPublisherPick,
    isPublic: Boolean(input.isPublic),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'books', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'books', id), {
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeBook(bookId: string): Promise<void> {
  const path = `books/${bookId}`;
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface BookQuickPatch {
  id: string;
  price: string;
  originalPrice: string;
  inStock: boolean;
  isNewRelease: boolean;
  isBestseller: boolean;
  isPreOrder: boolean;
}

export async function bulkUpdateBooks(patches: BookQuickPatch[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');
  if (patches.length === 0) return;

  const path = 'books/bulk-update';
  try {
    const batch = writeBatch(db);
    for (const patch of patches.slice(0, 100)) {
      if (!ID_PATTERN.test(patch.id)) continue;
      batch.update(doc(db, 'books', patch.id), {
        price: clamp(patch.price ?? '', LIMITS.bookPrice),
        originalPrice: clamp(patch.originalPrice ?? '', LIMITS.bookOriginalPrice),
        inStock: Boolean(patch.inStock),
        isNewRelease: Boolean(patch.isNewRelease),
        isBestseller: Boolean(patch.isBestseller),
        isPreOrder: Boolean(patch.isPreOrder),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveSiteInfo(input: Omit<SiteInfo, 'updatedBy' | 'updatedAt' | 'isPreview'>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const about = clamp(input.about, LIMITS.siteAbout);
  const email = clamp(input.email, LIMITS.siteEmail);
  const phone = clamp(input.phone, LIMITS.sitePhone);
  const address = clamp(input.address, LIMITS.siteAddress);
  const blogUrl = validateUrl(input.blogUrl);
  const founder = clamp(input.founder ?? '', LIMITS.siteFounder);
  const facebookName = clamp(input.facebookName ?? '', LIMITS.siteFacebookName);
  const facebookUrl = validateUrl(input.facebookUrl ?? '');

  if (!about) throw new Error('প্রকাশনীর পরিচিতি লিখুন।');

  const path = 'siteInfo/main';
  try {
    await setDoc(doc(db, 'siteInfo', 'main'), {
      about,
      email,
      phone,
      address,
      blogUrl,
      founder,
      facebookName,
      facebookUrl,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function clampCmsHex(hex: string, fallback: string): string {
  const trimmed = hex.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : fallback;
}

export async function saveSiteContent(input: SiteContent): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const logoUrl = clamp(input.brand.logoUrl, LIMITS.cmsLogoUrl);
  if (logoUrl && !ASSET_OR_IMAGE_PATTERN.test(logoUrl)) {
    throw new Error('লোগোর লিঙ্কটি https://, http://, /assets/ অথবা ডিভাইস থেকে নেওয়া ছবি হতে হবে।');
  }
  if (!logoUrl.startsWith('data:image/') && logoUrl.length > LIMITS.readUrl) {
    throw new Error('লোগোর লিঙ্কটি ৩০০ অক্ষরের মধ্যে হতে হবে।');
  }

  const d = DEFAULT_SITE_CONTENT;
  const payload = {
    brand: {
      brandName: clamp(input.brand.brandName, LIMITS.cmsBrandName),
      tagline: clamp(input.brand.tagline, LIMITS.cmsTagline),
      logoUrl: logoUrl || DEFAULT_LOGO_URL,
      pageTitle: clamp(input.brand.pageTitle, LIMITS.cmsPageTitle),
      copyrightText: clamp(input.brand.copyrightText, LIMITS.cmsCopyright),
      navBooks: clamp(input.brand.navBooks, LIMITS.cmsNavLabel),
      navWriters: clamp(input.brand.navWriters, LIMITS.cmsNavLabel),
      navAbout: clamp(input.brand.navAbout, LIMITS.cmsNavLabel),
      navContact: clamp(input.brand.navContact, LIMITS.cmsNavLabel),
      loginButton: clamp(input.brand.loginButton, LIMITS.cmsNavLabel),
      adminButton: clamp(input.brand.adminButton, LIMITS.cmsNavLabel),
      moderatorButton: clamp(input.brand.moderatorButton, LIMITS.cmsNavLabel),
      devCreditText: clamp(input.brand.devCreditText ?? '', LIMITS.cmsDevCredit),
      devCreditUrl: clamp(normalizeWebUrl(input.brand.devCreditUrl ?? ''), LIMITS.cmsDevUrl),
    },
    hero: {
      headlineLine1: clamp(input.hero.headlineLine1, LIMITS.cmsHeroLine),
      headlineLine2: clamp(input.hero.headlineLine2, LIMITS.cmsHeroLine),
      subtitle: clamp(input.hero.subtitle, LIMITS.cmsHeroSubtitle),
      ctaLabel: clamp(input.hero.ctaLabel, LIMITS.cmsCta),
      stack1Label: clamp(input.hero.stack1Label, LIMITS.cmsStackLabel),
      stack1Color: clampCmsHex(input.hero.stack1Color, d.hero.stack1Color),
      stack2Label: clamp(input.hero.stack2Label, LIMITS.cmsStackLabel),
      stack2Color: clampCmsHex(input.hero.stack2Color, d.hero.stack2Color),
      stack3Label: clamp(input.hero.stack3Label, LIMITS.cmsStackLabel),
      stack3Color: clampCmsHex(input.hero.stack3Color, d.hero.stack3Color),
    },
    books: {
      heading: clamp(input.books.heading, LIMITS.cmsHeading),
      manageButton: clamp(input.books.manageButton, LIMITS.cmsManageButton),
      searchPlaceholder: clamp(input.books.searchPlaceholder, LIMITS.cmsPlaceholder),
      allCategoryLabel: clamp(input.books.allCategoryLabel, LIMITS.cmsShortLabel),
      emptyMessage: clamp(input.books.emptyMessage, LIMITS.cmsEmptyLong),
      resetFilterLabel: clamp(input.books.resetFilterLabel, LIMITS.cmsMedLabel),
      editorNoteHeading: clamp(input.books.editorNoteHeading, LIMITS.cmsLongLabel),
      readMoreLabel: clamp(input.books.readMoreLabel, LIMITS.cmsMedLabel),
      saveBookmarkLabel: clamp(input.books.saveBookmarkLabel, LIMITS.cmsMedLabel),
      savedBookmarkLabel: clamp(input.books.savedBookmarkLabel, LIMITS.cmsMedLabel),
      closeLabel: clamp(input.books.closeLabel, LIMITS.cmsShortLabel),
      pagesSuffix: clamp(input.books.pagesSuffix, LIMITS.cmsShortLabel),
      isbnLabel: clamp(input.books.isbnLabel, LIMITS.cmsShortLabel),
      editBookLabel: clamp(input.books.editBookLabel, LIMITS.cmsMedLabel),
    },
    writers: {
      heading: clamp(input.writers.heading, LIMITS.cmsHeading),
      manageButton: clamp(input.writers.manageButton, LIMITS.cmsManageButton),
      viewProfileLabel: clamp(input.writers.viewProfileLabel, LIMITS.cmsMedLabel),
      booksPrefix: clamp(input.writers.booksPrefix, LIMITS.cmsShortLabel),
      noBooksLabel: clamp(input.writers.noBooksLabel, LIMITS.cmsLongLabel),
      backLabel: clamp(input.writers.backLabel, LIMITS.cmsLongLabel),
      copyLinkLabel: clamp(input.writers.copyLinkLabel, LIMITS.cmsShortLabel),
      copiedLinkLabel: clamp(input.writers.copiedLinkLabel, LIMITS.cmsMedLabel),
      editProfileLabel: clamp(input.writers.editProfileLabel, LIMITS.cmsMedLabel),
      summaryHeading: clamp(input.writers.summaryHeading, LIMITS.cmsLongLabel),
      birthDateLabel: clamp(input.writers.birthDateLabel, LIMITS.cmsMedLabel),
      birthPlaceLabel: clamp(input.writers.birthPlaceLabel, LIMITS.cmsMedLabel),
      deathDateLabel: clamp(input.writers.deathDateLabel, LIMITS.cmsMedLabel),
      eraLabel: clamp(input.writers.eraLabel, LIMITS.cmsMedLabel),
      roleLabel: clamp(input.writers.roleLabel, LIMITS.cmsMedLabel),
      publishedCountLabel: clamp(input.writers.publishedCountLabel, LIMITS.cmsMedLabel),
      bioHeading: clamp(input.writers.bioHeading, LIMITS.cmsHeading),
      expandBioLabel: clamp(input.writers.expandBioLabel, LIMITS.cmsMedLabel),
      collapseBioLabel: clamp(input.writers.collapseBioLabel, LIMITS.cmsMedLabel),
      awardsHeading: clamp(input.writers.awardsHeading, LIMITS.cmsLongLabel),
      notableWorksHeading: clamp(input.writers.notableWorksHeading, LIMITS.cmsLongLabel),
      writerBooksHeading: clamp(input.writers.writerBooksHeading, LIMITS.cmsHeading),
      emptyWriterBooksMessage: clamp(input.writers.emptyWriterBooksMessage, LIMITS.cmsEmptyMed),
      searchHeading: clamp(input.writers.searchHeading, LIMITS.cmsLongLabel),
      searchPlaceholder: clamp(input.writers.searchPlaceholder, LIMITS.cmsPlaceholder),
      emptySearchMessage: clamp(input.writers.emptySearchMessage, LIMITS.cmsEmptyShort),
      sideNoteText: clamp(input.writers.sideNoteText, LIMITS.cmsSideNote),
      sideNoteLinkLabel: clamp(input.writers.sideNoteLinkLabel, LIMITS.cmsLongLabel),
    },
    contact: {
      aboutHeading: clamp(input.contact.aboutHeading, LIMITS.cmsHeading),
      contactHeading: clamp(input.contact.contactHeading, LIMITS.cmsHeading),
      emailLabel: clamp(input.contact.emailLabel, LIMITS.cmsShortLabel),
      phoneLabel: clamp(input.contact.phoneLabel, LIMITS.cmsShortLabel),
      addressLabel: clamp(input.contact.addressLabel, LIMITS.cmsShortLabel),
      blogButtonLabel: clamp(input.contact.blogButtonLabel, LIMITS.cmsLongLabel),
    },
    ui: {
      loginModalTitle: clamp(input.ui.loginModalTitle, LIMITS.cmsHeading),
      loginModalSubtitle: clamp(input.ui.loginModalSubtitle, LIMITS.cmsModalSubtitle),
      googleLoginButton: clamp(input.ui.googleLoginButton, LIMITS.cmsLongLabel),
      verifyingLoginLabel: clamp(input.ui.verifyingLoginLabel, LIMITS.cmsMedLabel),
      unauthorizedMessage: clamp(input.ui.unauthorizedMessage, LIMITS.cmsUnauthorized),
      adminPanelButton: clamp(input.ui.adminPanelButton, LIMITS.cmsLongLabel),
      moderatorPanelButton: clamp(input.ui.moderatorPanelButton, LIMITS.cmsLongLabel),
      savedBooksHeading: clamp(input.ui.savedBooksHeading, LIMITS.cmsLongLabel),
      emptyBookmarksMessage: clamp(input.ui.emptyBookmarksMessage, LIMITS.cmsEmptyMed),
      lightModeLabel: clamp(input.ui.lightModeLabel, LIMITS.cmsShortLabel),
      darkModeLabel: clamp(input.ui.darkModeLabel, LIMITS.cmsShortLabel),
      logoutLabel: clamp(input.ui.logoutLabel, LIMITS.cmsShortLabel),
      footerEditLabel: clamp(input.ui.footerEditLabel, LIMITS.cmsMedLabel),
      primaryAdminLabel: clamp(input.ui.primaryAdminLabel, LIMITS.cmsMedLabel),
      adminRoleLabel: clamp(input.ui.adminRoleLabel, LIMITS.cmsShortLabel),
      moderatorRoleLabel: clamp(input.ui.moderatorRoleLabel, LIMITS.cmsShortLabel),
    },
    toggles: {
      showHeroStack: Boolean(input.toggles.showHeroStack),
      showBooksSection: Boolean(input.toggles.showBooksSection),
      showWritersSection: Boolean(input.toggles.showWritersSection),
      showAboutSection: Boolean(input.toggles.showAboutSection),
      showContactSection: Boolean(input.toggles.showContactSection),
      showBlogButton: Boolean(input.toggles.showBlogButton),
      showLogoInHeader: Boolean(input.toggles.showLogoInHeader),
      showLogoInAbout: Boolean(input.toggles.showLogoInAbout),
      showLogoInFooter: Boolean(input.toggles.showLogoInFooter),
      showAwardsAndNotable: Boolean(input.toggles.showAwardsAndNotable),
    },
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  const path = 'siteInfo/content';
  try {
    await setDoc(doc(db, 'siteInfo', 'content'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Explicit one-click admin action to seed the starter catalog into Firestore (never auto-runs on mount). */
export async function seedStarterCatalog(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  try {
    // Write writers first so book exists() checks in Firestore rules succeed atomically or sequentially
    const writerBatch = writeBatch(db);
    for (const w of STARTER_WRITERS) {
      writerBatch.set(doc(db, 'writers', w.id), {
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
        isPublic: true,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writerBatch.commit();

    const bookAndSiteBatch = writeBatch(db);
    for (const b of STARTER_BOOKS) {
      bookAndSiteBatch.set(doc(db, 'books', b.id), {
        title: b.title,
        writerId: b.writerId,
        type: b.type,
        color: b.color,
        about: b.about,
        note: b.note,
        year: b.year ?? '',
        pages: b.pages ?? '',
        isbn: b.isbn ?? '',
        readUrl: b.readUrl ?? '',
        price: b.price ?? '',
        originalPrice: b.originalPrice ?? '',
        inStock: b.inStock !== false,
        coverUrl: b.coverUrl ?? '',
        sampleExcerpt: b.sampleExcerpt ?? '',
        isNewRelease: Boolean(b.isNewRelease),
        isBestseller: Boolean(b.isBestseller),
        isPreOrder: Boolean(b.isPreOrder),
        isPublic: true,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const c of STARTER_COMBOS) {
      bookAndSiteBatch.set(doc(db, 'combos', c.id), {
        title: c.title,
        description: c.description ?? '',
        bookIds: c.bookIds,
        price: c.price,
        originalPrice: c.originalPrice ?? '',
        isPublic: true,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const ev of STARTER_NEWS_EVENTS) {
      bookAndSiteBatch.set(doc(db, 'newsEvents', ev.id), {
        title: ev.title,
        category: ev.category,
        dateText: ev.dateText,
        location: ev.location ?? '',
        summary: ev.summary,
        imageUrl: '',
        isPublic: true,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    bookAndSiteBatch.set(doc(db, 'siteInfo', 'main'), {
      about: STARTER_SITE_INFO.about,
      email: STARTER_SITE_INFO.email,
      phone: STARTER_SITE_INFO.phone,
      address: STARTER_SITE_INFO.address,
      blogUrl: STARTER_SITE_INFO.blogUrl,
      founder: STARTER_SITE_INFO.founder ?? '',
      facebookName: STARTER_SITE_INFO.facebookName ?? '',
      facebookUrl: STARTER_SITE_INFO.facebookUrl ?? '',
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    await bookAndSiteBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'writers+books+siteInfo');
  }
}

export async function fetchAccessRoles(): Promise<AccessRole[]> {
  const path = 'accessRoles';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AccessRole);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAccessRole(input: {
  email: string;
  role: AccessRoleType;
  displayName?: string;
  isUpdate?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const email = clamp(input.email.toLowerCase(), LIMITS.accessEmail);
  const displayName = clamp(input.displayName ?? '', LIMITS.accessDisplayName);

  if (!EMAIL_PATTERN.test(email)) {
    throw new Error('একটি সঠিক ইমেইল ঠিকানা লিখুন।');
  }
  if (email === ADMIN_EMAIL.toLowerCase()) {
    throw new Error('প্রধান অ্যাডমিনের অনুমতি পরিবর্তন করা যাবে না।');
  }

  const ref = doc(db, 'accessRoles', email);
  const path = `accessRoles/${email}`;
  try {
    if (input.isUpdate) {
      await updateDoc(ref, {
        role: input.role,
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          role: input.role,
          displayName,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          email,
          role: input.role,
          displayName,
          addedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, input.isUpdate ? OperationType.UPDATE : OperationType.WRITE, path);
  }
}

export async function removeAccessRole(emailRaw: string): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  if (email === ADMIN_EMAIL.toLowerCase()) {
    throw new Error('প্রধান অ্যাডমিনের অ্যাক্সেস সরানো যাবে না।');
  }
  const path = `accessRoles/${email}`;
  try {
    await deleteDoc(doc(db, 'accessRoles', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Combo Packages ----
export async function fetchPublicCombos(): Promise<Combo[]> {
  const path = 'combos';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Combo, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCombosForAdmin(): Promise<Combo[]> {
  const path = 'combos';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Combo, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ComboInput {
  id?: string;
  title: string;
  description?: string;
  bookIds: string[];
  price: string;
  originalPrice?: string;
  isPublic: boolean;
}

export async function saveCombo(input: ComboInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const title = clamp(input.title, LIMITS.comboTitle);
  const description = clamp(input.description ?? '', LIMITS.comboDesc);
  const price = clamp(input.price, LIMITS.bookPrice);
  const originalPrice = clamp(input.originalPrice ?? '', LIMITS.bookOriginalPrice);
  const bookIds = Array.from(new Set(input.bookIds.filter((id) => ID_PATTERN.test(id)))).slice(0, 10);

  if (!title) throw new Error('প্যাকেজের নাম লিখুন।');
  if (!price) throw new Error('প্যাকেজের মূল্য লিখুন।');
  if (bookIds.length === 0) throw new Error('প্যাকেজে অন্তত একটি বই নির্বাচন করুন।');

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id = isUpdate && input.id ? input.id : makeSafeId('c');
  const path = `combos/${id}`;

  const fields = {
    title,
    description,
    bookIds,
    price,
    originalPrice,
    isPublic: Boolean(input.isPublic),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'combos', id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'combos', id), {
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeCombo(comboId: string): Promise<void> {
  const path = `combos/${comboId}`;
  try {
    await deleteDoc(doc(db, 'combos', comboId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Reader Reviews ----
export async function fetchApprovedReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('approved', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Review, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReviewsForAdmin(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Review, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReview(input: {
  bookId: string;
  bookTitle: string;
  reviewerName: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const reviewerName = clamp(input.reviewerName, LIMITS.reviewName);
  const comment = clamp(input.comment, LIMITS.reviewComment);
  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  if (!ID_PATTERN.test(input.bookId)) throw new Error('অবৈধ বইয়ের তথ্য।');
  if (!reviewerName) throw new Error('আপনার নাম লিখুন।');
  if (!comment) throw new Error('মতামত লিখুন।');

  const id = makeSafeId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      bookId: input.bookId,
      bookTitle: clamp(input.bookTitle, LIMITS.bookTitle),
      reviewerName,
      rating,
      comment,
      approved: false,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setReviewApproved(reviewId: string, approved: boolean): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Restock & Pre-Order Requests ----
export async function submitBookRequest(input: {
  bookId: string;
  bookTitle: string;
  requestType: BookRequestType;
  readerName: string;
  phone: string;
  note?: string;
}): Promise<string> {
  const readerName = clamp(input.readerName, LIMITS.requestName);
  const phone = clamp(input.phone, LIMITS.requestPhone);
  const note = clamp(input.note ?? '', LIMITS.requestNote);
  if (!ID_PATTERN.test(input.bookId)) throw new Error('অবৈধ বইয়ের তথ্য।');
  if (!readerName) throw new Error('আপনার নাম লিখুন।');
  if (phone.length < 6) throw new Error('সঠিক মোবাইল নম্বর লিখুন।');

  const id = makeSafeId('req');
  const path = `bookRequests/${id}`;
  try {
    await setDoc(doc(db, 'bookRequests', id), {
      bookId: input.bookId,
      bookTitle: clamp(input.bookTitle, LIMITS.bookTitle),
      requestType: input.requestType,
      readerName,
      phone,
      note,
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllBookRequests(): Promise<BookRequest[]> {
  const path = 'bookRequests';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookRequest, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateBookRequestStatus(
  requestId: string,
  status: BookRequestStatus,
): Promise<void> {
  const path = `bookRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'bookRequests', requestId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeBookRequest(requestId: string): Promise<void> {
  const path = `bookRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'bookRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Manuscript Submissions ----
export async function submitManuscript(input: {
  authorName: string;
  phone: string;
  email?: string;
  bookTitle: string;
  category: string;
  synopsis: string;
  sampleUrl?: string;
}): Promise<string> {
  const authorName = clamp(input.authorName, LIMITS.manuscriptAuthor);
  const phone = clamp(input.phone, LIMITS.requestPhone);
  const email = clamp(input.email ?? '', LIMITS.siteEmail);
  const bookTitle = clamp(input.bookTitle, LIMITS.manuscriptTitle);
  const category = clamp(input.category, LIMITS.bookType);
  const synopsis = clamp(input.synopsis, LIMITS.manuscriptSynopsis);
  const sampleUrl = validateUrl(input.sampleUrl ?? '');

  if (!authorName) throw new Error('লেখকের নাম লিখুন।');
  if (phone.length < 6) throw new Error('সঠিক মোবাইল নম্বর লিখুন।');
  if (!bookTitle) throw new Error('পাণ্ডুলিপির নাম লিখুন।');
  if (!synopsis) throw new Error('পাণ্ডুলিপির সারসংক্ষেপ লিখুন।');

  const id = makeSafeId('ms');
  const path = `manuscripts/${id}`;
  try {
    await setDoc(doc(db, 'manuscripts', id), {
      authorName,
      phone,
      email,
      bookTitle,
      category: category || 'উপন্যাস',
      synopsis,
      sampleUrl,
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllManuscripts(): Promise<Manuscript[]> {
  const path = 'manuscripts';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Manuscript, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateManuscriptStatus(
  manuscriptId: string,
  status: ManuscriptStatus,
): Promise<void> {
  const path = `manuscripts/${manuscriptId}`;
  try {
    await updateDoc(doc(db, 'manuscripts', manuscriptId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeManuscript(manuscriptId: string): Promise<void> {
  const path = `manuscripts/${manuscriptId}`;
  try {
    await deleteDoc(doc(db, 'manuscripts', manuscriptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Direct Customer Orders + PII-Free Order Tracking ----
function generateOrderCode(): string {
  const d = new Date();
  const ym = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const tail = String(Math.floor(1000 + Math.random() * 9000));
  return `BB-${ym}-${tail}`;
}

export function normalizePhoneForLookup(rawPhone: string): string {
  const bnToEn: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  let digits = rawPhone
    .replace(/[০-৯]/g, (ch) => bnToEn[ch] ?? ch)
    .replace(/[^\d]/g, '');
  if (digits.startsWith('880') && digits.length >= 13) {
    digits = `0${digits.slice(3)}`;
  }
  return digits;
}

export async function computeOrderTrackingId(orderCode: string, phone: string): Promise<string> {
  const normalizedCode = orderCode.trim().toUpperCase();
  const normalizedPhone = normalizePhoneForLookup(phone);
  const input = `${normalizedCode}:${normalizedPhone}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('আপনার ব্রাউজার নিরাপদ অর্ডার ট্র্যাকিং সমর্থন করে না।');
}

export async function submitOrder(input: {
  userId?: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  address: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  paymentMethod: PaymentMethod;
  bkashTrxId?: string;
  couponCode?: string;
  discountAmount?: number;
  note?: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
}): Promise<{ id: string; orderCode: string }> {
  const customerName = clamp(input.customerName, LIMITS.writerName);
  const phone = clamp(input.phone, LIMITS.requestPhone);
  const customerEmail = clamp(input.customerEmail ?? '', LIMITS.siteEmail);
  const address = clamp(input.address, LIMITS.orderAddress);
  const bkashTrxId = clamp(input.bkashTrxId ?? '', LIMITS.orderBkashTrx);
  const couponCode = clamp((input.couponCode ?? '').toUpperCase(), LIMITS.orderCode);
  const discountAmount = Math.max(0, Math.min(1000000, Math.round(input.discountAmount ?? 0)));
  const note = clamp(input.note ?? '', LIMITS.requestNote);
  const safeUserId =
    input.userId && ID_PATTERN.test(input.userId) && auth.currentUser?.uid === input.userId
      ? input.userId
      : undefined;
  const items = input.items.slice(0, 25).map((item) => ({
    kind: item.kind === 'combo' ? ('combo' as const) : ('book' as const),
    id: clamp(item.id, 128),
    title: clamp(item.title, 160),
    qty: Math.max(1, Math.min(99, Math.round(item.qty))),
    unitPrice: Math.max(0, Math.min(100000, Math.round(item.unitPrice))),
  }));

  if (!customerName) throw new Error('আপনার নাম লিখুন।');
  if (phone.length < 6) throw new Error('সঠিক মোবাইল নম্বর লিখুন।');
  if (address.length < 3) throw new Error('পূর্ণ ডেলিভারি ঠিকানা লিখুন।');
  if (items.length === 0) throw new Error('ব্যাগে কোনো বই নেই।');

  const deliveryCharge = Math.max(0, Math.min(5000, Math.round(input.deliveryCharge)));
  const subtotal = Math.max(0, Math.min(1000000, Math.round(input.subtotal)));
  const total = Math.max(0, Math.min(1005000, Math.round(input.total)));
  const itemCount = items.reduce((sum, entry) => sum + entry.qty, 0);
  const id = makeSafeId('ord');
  const orderCode = generateOrderCode();
  const path = `orders/${id}`;

  try {
    const trackingId = await computeOrderTrackingId(orderCode, phone);
    const batch = writeBatch(db);
    const orderPayload = {
      orderCode,
      ...(safeUserId ? { userId: safeUserId } : {}),
      customerName,
      phone,
      customerEmail,
      address,
      deliveryZone: input.deliveryZone,
      deliveryCharge,
      paymentMethod: input.paymentMethod,
      bkashTrxId,
      couponCode,
      discountAmount,
      note,
      items,
      subtotal,
      total,
      status: 'new' as const,
      createdAt: serverTimestamp(),
    };
    batch.set(doc(db, 'orders', id), orderPayload);
    if (safeUserId) {
      batch.set(doc(db, 'users', safeUserId, 'orders', id), orderPayload);
    }
    batch.set(doc(db, 'orderTracking', trackingId), {
      orderCode,
      status: 'new',
      deliveryZone: input.deliveryZone,
      paymentMethod: input.paymentMethod,
      total,
      itemCount: Math.max(1, Math.min(500, itemCount)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { id, orderCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function trackOrderStatus(
  orderCode: string,
  phone: string,
): Promise<OrderTracking | null> {
  const cleanCode = orderCode.trim().toUpperCase();
  const cleanPhone = normalizePhoneForLookup(phone);
  if (cleanCode.length < 4) throw new Error('সঠিক অর্ডার কোড লিখুন (যেমন BB-2701-1234)।');
  if (cleanPhone.length < 6) throw new Error('অর্ডার করার সময় দেওয়া মোবাইল নম্বর লিখুন।');

  const trackingId = await computeOrderTrackingId(cleanCode, cleanPhone);
  const path = `orderTracking/${trackingId}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', trackingId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<OrderTracking, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(order: Order, status: OrderStatus): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await updateDoc(doc(db, 'orders', order.id), { status });
    if (order.userId && ID_PATTERN.test(order.userId)) {
      try {
        await updateDoc(doc(db, 'users', order.userId, 'orders', order.id), { status });
      } catch {
        // Customer copy mirror sync shouldn't block staff update
      }
    }
    try {
      const trackingId = await computeOrderTrackingId(order.orderCode, order.phone);
      const trackingRef = doc(db, 'orderTracking', trackingId);
      const existingTracking = await getDoc(trackingRef);
      if (existingTracking.exists()) {
        await updateDoc(trackingRef, { status, updatedAt: serverTimestamp() });
      } else {
        const itemCount = order.items.reduce((sum, entry) => sum + (entry.qty || 1), 0);
        await setDoc(trackingRef, {
          orderCode: order.orderCode,
          status,
          deliveryZone: order.deliveryZone,
          paymentMethod: order.paymentMethod,
          total: order.total,
          itemCount: Math.max(1, Math.min(500, itemCount)),
          ...(order.courierName ? { courierName: order.courierName } : {}),
          ...(order.courierTrackingCode ? { courierTrackingCode: order.courierTrackingCode } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Tracking mirror sync failure shouldn't block staff status update
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderCourier(
  order: Order,
  courierNameInput: string,
  courierTrackingCodeInput: string,
): Promise<void> {
  const courierName = clamp(courierNameInput, LIMITS.orderCourierName);
  const courierTrackingCode = clamp(courierTrackingCodeInput, LIMITS.orderCourierCode);
  const path = `orders/${order.id}`;
  try {
    await updateDoc(doc(db, 'orders', order.id), {
      courierName,
      courierTrackingCode,
    });
    if (order.userId && ID_PATTERN.test(order.userId)) {
      try {
        await updateDoc(doc(db, 'users', order.userId, 'orders', order.id), {
          courierName,
          courierTrackingCode,
        });
      } catch {
        // Customer copy mirror sync shouldn't block courier save
      }
    }
    try {
      const trackingId = await computeOrderTrackingId(order.orderCode, order.phone);
      const trackingRef = doc(db, 'orderTracking', trackingId);
      const existingTracking = await getDoc(trackingRef);
      if (existingTracking.exists()) {
        await updateDoc(trackingRef, {
          courierName,
          courierTrackingCode,
          updatedAt: serverTimestamp(),
        });
      } else {
        const itemCount = order.items.reduce((sum, entry) => sum + (entry.qty || 1), 0);
        await setDoc(trackingRef, {
          orderCode: order.orderCode,
          status: order.status,
          deliveryZone: order.deliveryZone,
          paymentMethod: order.paymentMethod,
          total: order.total,
          itemCount: Math.max(1, Math.min(500, itemCount)),
          courierName,
          courierTrackingCode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Tracking mirror sync failure shouldn't block courier save
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeOrder(
  orderId: string,
  orderCode?: string,
  phone?: string,
  userId?: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
    if (userId && ID_PATTERN.test(userId)) {
      try {
        await deleteDoc(doc(db, 'users', userId, 'orders', orderId));
      } catch {
        // Ignore if mirror didn't exist
      }
    }
    if (orderCode && phone) {
      try {
        const trackingId = await computeOrderTrackingId(orderCode, phone);
        await deleteDoc(doc(db, 'orderTracking', trackingId));
      } catch {
        // Ignore if mirror didn't exist
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- News & Events ----
export async function fetchPublicNewsEvents(): Promise<NewsEvent[]> {
  const path = 'newsEvents';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NewsEvent, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllNewsEventsForAdmin(): Promise<NewsEvent[]> {
  const path = 'newsEvents';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NewsEvent, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveNewsEvent(input: {
  id?: string;
  title: string;
  category: NewsCategory;
  dateText: string;
  location?: string;
  summary: string;
  imageUrl?: string;
  isPublic: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const title = clamp(input.title, LIMITS.newsTitle);
  const dateText = clamp(input.dateText, LIMITS.newsDateText);
  const location = clamp(input.location ?? '', LIMITS.newsLocation);
  const summary = clamp(input.summary, LIMITS.newsSummary);
  const imageUrl = validateImageUrl(input.imageUrl ?? '');

  if (!title) throw new Error('শিরোনাম লিখুন।');
  if (!dateText) throw new Error('তারিখ বা সময় লিখুন।');
  if (!summary) throw new Error('সংক্ষিপ্ত বিবরণ লিখুন।');

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id = isUpdate && input.id ? input.id : makeSafeId('ev');
  const path = `newsEvents/${id}`;
  const fields = {
    title,
    category: input.category,
    dateText,
    location,
    summary,
    imageUrl,
    isPublic: Boolean(input.isPublic),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'newsEvents', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'newsEvents', id), {
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeNewsEvent(eventId: string): Promise<void> {
  const path = `newsEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'newsEvents', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Custom Hero Banners ----
export async function fetchPublicBanners(): Promise<HeroBanner[]> {
  const path = 'banners';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HeroBanner, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBannersForAdmin(): Promise<HeroBanner[]> {
  const path = 'banners';
  try {
    const q = query(collection(db, path), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HeroBanner, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveHeroBanner(input: {
  id?: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaLink?: string;
  imageUrl: string;
  sortOrder?: number;
  isPublic: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const title = clamp(input.title, LIMITS.bannerTitle);
  const subtitle = clamp(input.subtitle ?? '', LIMITS.bannerSubtitle);
  const ctaLabel = clamp(input.ctaLabel ?? '', LIMITS.bannerCtaLabel);
  const ctaLink = validateNavOrUrl(input.ctaLink ?? '');
  const imageUrl = validateImageUrl(input.imageUrl ?? '');
  const sortOrder = Math.max(0, Math.min(100, Math.round(input.sortOrder ?? 0)));

  if (!title) throw new Error('ব্যানারের শিরোনাম লিখুন।');
  if (!imageUrl) throw new Error('ব্যানারের জন্য একটি ছবি নির্বাচন করুন।');

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id = isUpdate && input.id ? input.id : makeSafeId('bn');
  const path = `banners/${id}`;
  const fields = {
    title,
    subtitle,
    ctaLabel,
    ctaLink,
    imageUrl,
    sortOrder,
    isPublic: Boolean(input.isPublic),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'banners', id), { ...fields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(doc(db, 'banners', id), {
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeHeroBanner(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Top Announcement Bar (siteInfo/storefront) ----
export async function fetchStorefrontConfig(): Promise<StorefrontConfig | null> {
  const path = 'siteInfo/storefront';
  try {
    const snap = await getDoc(doc(db, 'siteInfo', 'storefront'));
    if (!snap.exists()) return null;
    return snap.data() as StorefrontConfig;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStorefrontConfig(input: {
  announcementEnabled: boolean;
  announcementText: string;
  announcementLink?: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const announcementText = clamp(input.announcementText, LIMITS.announcementText);
  const announcementLink = validateNavOrUrl(input.announcementLink ?? '');
  const path = 'siteInfo/storefront';

  try {
    await setDoc(doc(db, 'siteInfo', 'storefront'), {
      announcementEnabled: Boolean(input.announcementEnabled),
      announcementText,
      announcementLink,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Promotional Coupons ----
const COUPON_CODE_REGEX = /^[A-Z0-9_-]{3,24}$/;

export function computeCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (!coupon.active || subtotal <= 0 || subtotal < coupon.minSubtotal) return 0;
  if (coupon.discountType === 'percent') {
    return Math.min(subtotal, Math.round((subtotal * coupon.discountValue) / 100));
  }
  return Math.min(subtotal, Math.round(coupon.discountValue));
}

export async function validateCouponCode(
  rawCode: string,
  subtotal: number,
): Promise<{ coupon: Coupon; discountAmount: number }> {
  const code = rawCode.trim().toUpperCase();
  if (!COUPON_CODE_REGEX.test(code)) {
    throw new Error('প্রোমো কোডটি ৩–২৪ অক্ষরের ইংরেজি বর্ণ বা সংখ্যা হতে হবে (যেমন BORNO10)।');
  }

  let coupon: Coupon | null = null;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (snap.exists()) {
      coupon = {
        id: snap.id,
        ...(snap.data() as Omit<Coupon, 'id'>),
      };
    }
  } catch {
    coupon = null;
  }

  if (!coupon || !coupon.active) {
    throw new Error('এই প্রোমো কোডটি সঠিক নয় বা বর্তমানে সক্রিয় নেই।');
  }
  if (subtotal < coupon.minSubtotal) {
    throw new Error(
      `এই কুপনটি ব্যবহার করতে কমপক্ষে ৳${coupon.minSubtotal} টাকার বই থাকতে হবে।`,
    );
  }

  return {
    coupon,
    discountAmount: computeCouponDiscount(coupon, subtotal),
  };
}

export async function fetchAllCouponsForAdmin(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Coupon, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCoupon(input: {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotal: number;
  description?: string;
  active: boolean;
  isUpdate?: boolean;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('প্রথমে লগইন করুন।');

  const code = clamp(input.code.toUpperCase().replace(/\s+/g, ''), LIMITS.couponCode);
  if (!COUPON_CODE_REGEX.test(code)) {
    throw new Error('কুপন কোডটি ৩–২৪ অক্ষরের ইংরেজি বড় হাতের বর্ণ, সংখ্যা, - বা _ হতে হবে।');
  }

  const discountValue = Math.round(Number(input.discountValue));
  if (input.discountType === 'percent' && (discountValue < 1 || discountValue > 90)) {
    throw new Error('শতাংশ ছাড় ১% থেকে ৯০%-এর মধ্যে হতে হবে।');
  }
  if (input.discountType === 'fixed' && (discountValue < 1 || discountValue > 50000)) {
    throw new Error('নির্দিষ্ট ছাড় ৳১ থেকে ৳৫০,০০০-এর মধ্যে হতে হবে।');
  }

  const minSubtotal = Math.max(0, Math.min(100000, Math.round(Number(input.minSubtotal) || 0)));
  const description = clamp(input.description ?? '', LIMITS.couponDesc);
  const path = `coupons/${code}`;

  const fields = {
    discountType: input.discountType,
    discountValue,
    minSubtotal,
    description,
    active: Boolean(input.active),
  };

  try {
    const ref = doc(db, 'coupons', code);
    if (input.isUpdate) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          ...fields,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          code,
          ...fields,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, input.isUpdate ? OperationType.UPDATE : OperationType.WRITE, path);
  }
}

export async function removeCoupon(couponCode: string): Promise<void> {
  const code = couponCode.trim().toUpperCase();
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Reader Book Q&A ----
export async function fetchPublishedBookQuestions(): Promise<BookQuestion[]> {
  const path = 'bookQuestions';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookQuestion, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBookQuestionsForAdmin(): Promise<BookQuestion[]> {
  const path = 'bookQuestions';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookQuestion, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitBookQuestion(input: {
  bookId: string;
  bookTitle: string;
  askerName: string;
  question: string;
}): Promise<string> {
  const askerName = clamp(input.askerName, LIMITS.questionName);
  const question = clamp(input.question, LIMITS.questionText);
  if (!ID_PATTERN.test(input.bookId)) throw new Error('অবৈধ বইয়ের তথ্য।');
  if (!askerName) throw new Error('আপনার নাম লিখুন।');
  if (question.length < 2) throw new Error('আপনার প্রশ্নটি লিখুন।');

  const id = makeSafeId('qa');
  const path = `bookQuestions/${id}`;
  try {
    await setDoc(doc(db, 'bookQuestions', id), {
      bookId: input.bookId,
      bookTitle: clamp(input.bookTitle, LIMITS.bookTitle),
      askerName,
      question,
      published: false,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function answerBookQuestion(
  questionId: string,
  answerInput: string,
  published: boolean,
): Promise<void> {
  const answer = clamp(answerInput, LIMITS.questionAnswer);
  const path = `bookQuestions/${questionId}`;
  try {
    await updateDoc(doc(db, 'bookQuestions', questionId), {
      answer,
      published: Boolean(published),
      answeredAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeBookQuestion(questionId: string): Promise<void> {
  const path = `bookQuestions/${questionId}`;
  try {
    await deleteDoc(doc(db, 'bookQuestions', questionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
