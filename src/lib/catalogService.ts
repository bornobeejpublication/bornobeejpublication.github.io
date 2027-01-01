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
  ASSET_OR_URL_PATTERN,
  Book,
  Bookmark,
  EMAIL_PATTERN,
  HEX_COLOR_PATTERN,
  ID_PATTERN,
  LIMITS,
  OperationType,
  SiteContent,
  SiteInfo,
  URL_PATTERN,
  Writer,
} from '../types';
import { DEFAULT_LOGO_URL, DEFAULT_SITE_CONTENT, mergeSiteContent } from './defaultSiteContent';
import { auth, db, handleFirestoreError } from './firebase';
import { STARTER_BOOKS, STARTER_SITE_INFO, STARTER_WRITERS } from './seedData';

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

export function validateUrl(url: string): string {
  const trimmed = clamp(url, LIMITS.readUrl);
  if (!trimmed) return '';
  if (!URL_PATTERN.test(trimmed)) {
    throw new Error('লিঙ্কটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।');
  }
  return trimmed;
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
  const photoUrl = validateUrl(input.photoUrl ?? '');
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
  const id = isUpdate && input.id ? input.id : makeSafeId('w');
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
  year?: string;
  pages?: string;
  isbn?: string;
  readUrl?: string;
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
  const year = clamp(input.year ?? '', LIMITS.bookYear);
  const pages = clamp(input.pages ?? '', LIMITS.bookPages);
  const isbn = clamp(input.isbn ?? '', LIMITS.bookIsbn);
  const readUrl = validateUrl(input.readUrl ?? '');

  if (!title) throw new Error('বইয়ের নাম লিখুন।');
  if (!writerId || !ID_PATTERN.test(writerId)) throw new Error('একজন লেখক নির্বাচন করুন।');
  if (!type) throw new Error('বইয়ের ধরন লিখুন।');
  if (!HEX_COLOR_PATTERN.test(color)) throw new Error('সঠিক রঙ নির্বাচন করুন।');
  if (!about) throw new Error('বইয়ের সংক্ষিপ্ত বিবরণ লিখুন।');
  if (!note) throw new Error('সম্পাদকের নোট লিখুন।');

  const isUpdate = Boolean(input.id && ID_PATTERN.test(input.id));
  const id = isUpdate && input.id ? input.id : makeSafeId('b');
  const path = `books/${id}`;

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'books', id), {
        title,
        writerId,
        type,
        color,
        about,
        note,
        year,
        pages,
        isbn,
        readUrl,
        isPublic: Boolean(input.isPublic),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'books', id), {
        title,
        writerId,
        type,
        color,
        about,
        note,
        year,
        pages,
        isbn,
        readUrl,
        isPublic: Boolean(input.isPublic),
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
  if (logoUrl && !ASSET_OR_URL_PATTERN.test(logoUrl)) {
    throw new Error('লোগোর লিঙ্ক অবশ্যই https://, http:// অথবা /assets/ দিয়ে শুরু হতে হবে।');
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
